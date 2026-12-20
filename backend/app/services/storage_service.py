"""SQLite persistence service for local demo authentication, prediction history, and contact messages."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import secrets
import sqlite3
import time
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from typing import Any, Generator, Optional

from app.config import settings


def _hash_password(password: str, salt: Optional[str] = None) -> tuple[str, str]:
    salt_val = salt or secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt_val.encode("utf-8"), 120_000)
    return dk.hex(), salt_val


def _verify_password(password: str, expected_hash: str, salt: str) -> bool:
    computed, _ = _hash_password(password, salt)
    return hmac.compare_digest(computed, expected_hash)


def _create_token(user_id: str, email: str, name: str) -> str:
    if not settings.DEMO_AUTH_SECRET:
        raise ValueError("Demo authentication requires a configured signing secret.")
    payload = {
        "uid": user_id,
        "email": email,
        "name": name,
        "exp": int(time.time()) + 60 * 60 * 24 * 7,  # 7 days
        "mode": "local_demo",
    }
    raw = base64.urlsafe_b64encode(json.dumps(payload).encode("utf-8")).decode("utf-8").rstrip("=")
    sig = hmac.new(settings.DEMO_AUTH_SECRET.encode("utf-8"), raw.encode("utf-8"), hashlib.sha256).hexdigest()
    return f"{raw}.{sig}"


def verify_demo_token(token: str) -> Optional[dict[str, Any]]:
    if not settings.DEMO_AUTH_SECRET:
        return None
    try:
        parts = token.split(".")
        if len(parts) != 2:
            return None
        raw, sig = parts
        expected = hmac.new(
            settings.DEMO_AUTH_SECRET.encode("utf-8"), raw.encode("utf-8"), hashlib.sha256
        ).hexdigest()
        if not hmac.compare_digest(sig, expected):
            return None
        padded = raw + "=" * (-len(raw) % 4)
        payload = json.loads(base64.urlsafe_b64decode(padded.encode("utf-8")).decode("utf-8"))
        if int(payload.get("exp", 0)) < int(time.time()):
            return None
        return payload
    except Exception:
        return None


class StorageService:
    def __init__(self) -> None:
        settings.SQLITE_DB_PATH.parent.mkdir(parents=True, exist_ok=True)
        self._init_db()

    @contextmanager
    def _conn(self) -> Generator[sqlite3.Connection, None, None]:
        conn = sqlite3.connect(str(settings.SQLITE_DB_PATH))
        conn.row_factory = sqlite3.Row
        try:
            yield conn
            conn.commit()
        finally:
            conn.close()

    def _init_db(self) -> None:
        with self._conn() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS users (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    email TEXT UNIQUE NOT NULL,
                    password_hash TEXT NOT NULL,
                    password_salt TEXT NOT NULL,
                    farm_location TEXT DEFAULT '',
                    created_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS history (
                    id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    record_type TEXT NOT NULL,
                    title TEXT NOT NULL,
                    summary TEXT NOT NULL,
                    inputs_json TEXT NOT NULL,
                    result_json TEXT NOT NULL,
                    mode TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );
                CREATE INDEX IF NOT EXISTS idx_history_user ON history (user_id, created_at DESC);

                CREATE TABLE IF NOT EXISTS contact_messages (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    email TEXT NOT NULL,
                    subject TEXT NOT NULL,
                    message TEXT NOT NULL,
                    created_at TEXT NOT NULL
                );
                """
            )

    def register_user(self, name: str, email: str, password: str, farm_location: str = "") -> dict[str, Any]:
        email_clean = email.strip().lower()
        pw_hash, salt = _hash_password(password)
        user_id = f"demo-{uuid.uuid4().hex[:12]}"
        now = datetime.now(timezone.utc).isoformat()
        with self._conn() as conn:
            existing = conn.execute("SELECT id FROM users WHERE email = ?", (email_clean,)).fetchone()
            if existing:
                raise ValueError("An account with this email already exists.")
            conn.execute(
                "INSERT INTO users (id, name, email, password_hash, password_salt, farm_location, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (user_id, name.strip(), email_clean, pw_hash, salt, farm_location.strip(), now),
            )
        token = _create_token(user_id, email_clean, name.strip())
        return {
            "token": token,
            "user": {
                "uid": user_id,
                "name": name.strip(),
                "email": email_clean,
                "farm_location": farm_location.strip(),
                "auth_mode": "local_demo",
            },
        }

    def login_user(self, email: str, password: str) -> dict[str, Any]:
        email_clean = email.strip().lower()
        with self._conn() as conn:
            row = conn.execute("SELECT * FROM users WHERE email = ?", (email_clean,)).fetchone()
        if not row or not _verify_password(password, row["password_hash"], row["password_salt"]):
            raise ValueError("Invalid email or password.")
        token = _create_token(row["id"], row["email"], row["name"])
        return {
            "token": token,
            "user": {
                "uid": row["id"],
                "name": row["name"],
                "email": row["email"],
                "farm_location": row["farm_location"] or "",
                "auth_mode": "local_demo",
            },
        }

    def add_history(
        self,
        user_id: str,
        record_type: str,
        title: str,
        summary: str,
        inputs: dict[str, Any],
        result: dict[str, Any],
        mode: str = "real_ml",
    ) -> dict[str, Any]:
        rec_id = uuid.uuid4().hex
        now = datetime.now(timezone.utc).isoformat()
        with self._conn() as conn:
            conn.execute(
                """
                INSERT INTO history (id, user_id, record_type, title, summary, inputs_json, result_json, mode, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (rec_id, user_id, record_type, title, summary, json.dumps(inputs), json.dumps(result), mode, now),
            )
        return {
            "id": rec_id,
            "user_id": user_id,
            "record_type": record_type,
            "title": title,
            "summary": summary,
            "inputs": inputs,
            "result": result,
            "mode": mode,
            "created_at": now,
        }

    def list_history(self, user_id: str, record_type: Optional[str] = None, limit: int = 100) -> list[dict[str, Any]]:
        with self._conn() as conn:
            if record_type:
                rows = conn.execute(
                    "SELECT * FROM history WHERE user_id = ? AND record_type = ? ORDER BY created_at DESC LIMIT ?",
                    (user_id, record_type, limit),
                ).fetchall()
            else:
                rows = conn.execute(
                    "SELECT * FROM history WHERE user_id = ? ORDER BY created_at DESC LIMIT ?",
                    (user_id, limit),
                ).fetchall()
        return [
            {
                "id": r["id"],
                "user_id": r["user_id"],
                "record_type": r["record_type"],
                "title": r["title"],
                "summary": r["summary"],
                "inputs": json.loads(r["inputs_json"]),
                "result": json.loads(r["result_json"]),
                "mode": r["mode"],
                "created_at": r["created_at"],
            }
            for r in rows
        ]

    def delete_history_item(self, user_id: str, rec_id: str) -> bool:
        with self._conn() as conn:
            cur = conn.execute("DELETE FROM history WHERE id = ? AND user_id = ?", (rec_id, user_id))
            return cur.rowcount > 0

    def clear_history(self, user_id: str) -> int:
        with self._conn() as conn:
            cur = conn.execute("DELETE FROM history WHERE user_id = ?", (user_id,))
            return cur.rowcount

    def save_contact_message(self, name: str, email: str, subject: str, message: str) -> dict[str, Any]:
        msg_id = uuid.uuid4().hex[:12]
        now = datetime.now(timezone.utc).isoformat()
        with self._conn() as conn:
            conn.execute(
                "INSERT INTO contact_messages (id, name, email, subject, message, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                (msg_id, name.strip(), email.strip().lower(), subject.strip(), message.strip(), now),
            )
        return {"id": msg_id, "created_at": now, "status": "received"}


storage_service = StorageService()
