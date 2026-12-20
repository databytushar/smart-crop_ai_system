"""Application configuration loaded from environment variables."""

import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


class Settings:
    APP_NAME: str = "Smart Crop AI System API"
    APP_VERSION: str = "1.0.0"

    CORS_ORIGINS: list[str] = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173",
        ).split(",")
        if origin.strip()
    ]

    # ML Artifacts
    CROP_MODEL_PATH: Path = BASE_DIR / os.getenv(
        "CROP_MODEL_PATH", "app/ml/artifacts/crop_model.joblib"
    )
    CROP_META_PATH: Path = BASE_DIR / os.getenv(
        "CROP_META_PATH", "app/ml/artifacts/crop_model_meta.json"
    )

    # DL Plant Disease Model (Optional TensorFlow/Keras weights)
    DISEASE_MODEL_PATH: Path = BASE_DIR / os.getenv(
        "DISEASE_MODEL_PATH", "app/ml/artifacts/plant_disease_model.keras"
    )
    DISEASE_LABELS_PATH: Path = BASE_DIR / os.getenv(
        "DISEASE_LABELS_PATH", "app/ml/artifacts/plant_disease_labels.json"
    )

    # Weather
    OPENWEATHER_API_KEY: str = os.getenv("OPENWEATHER_API_KEY", "").strip()

    # Firebase Admin (Optional server-side token verification)
    FIREBASE_CREDENTIALS_PATH: str = os.getenv("FIREBASE_CREDENTIALS_PATH", "").strip()

    # Local SQLite database for local demo auth, history persistence & contact inquiries
    SQLITE_DB_PATH: Path = BASE_DIR / os.getenv(
        "SQLITE_DB_PATH", "/tmp/smartcrop.db" if os.getenv("VERCEL") else "app/data/smartcrop.db"
    )

    # Local demo auth signing secret
    DEMO_AUTH_SECRET: str = os.getenv(
        "DEMO_AUTH_SECRET", "" if os.getenv("VERCEL") else "smart-crop-ai-local-demo-secret-change-in-production"
    )


settings = Settings()
