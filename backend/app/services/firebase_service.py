"""Optional Firebase Admin SDK verification with clean fallback to Local Demo tokens."""

from __future__ import annotations

from pathlib import Path
from typing import Any, Optional

from app.config import settings
from app.services.storage_service import verify_demo_token


class FirebaseAuthService:
    def __init__(self) -> None:
        self.enabled = False
        self._auth = None
        cred_path = settings.FIREBASE_CREDENTIALS_PATH
        if cred_path and Path(cred_path).exists():
            try:
                import firebase_admin
                from firebase_admin import auth, credentials

                if not firebase_admin._apps:
                    cred = credentials.Certificate(cred_path)
                    firebase_admin.initialize_app(cred)
                self._auth = auth
                self.enabled = True
            except Exception:
                self.enabled = False

    def verify_bearer_token(self, authorization_header: Optional[str]) -> Optional[dict[str, Any]]:
        if not authorization_header or not authorization_header.startswith("Bearer "):
            return None
        token = authorization_header.split(" ", 1)[1].strip()
        if not token:
            return None

        # Try Firebase Admin verification first if enabled
        if self.enabled and self._auth is not None:
            try:
                decoded = self._auth.verify_id_token(token)
                return {
                    "uid": decoded["uid"],
                    "email": decoded.get("email", ""),
                    "name": decoded.get("name", decoded.get("email", "Farmer")),
                    "auth_mode": "firebase",
                }
            except Exception:
                pass

        # Fallback: verify local demo HMAC-signed token
        return verify_demo_token(token)


firebase_auth_service = FirebaseAuthService()
