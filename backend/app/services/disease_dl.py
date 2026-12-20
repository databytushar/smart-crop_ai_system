"""Plant Disease Detection service with TensorFlow/Keras inference and honest Demo Mode fallback."""

from __future__ import annotations

import io
import json
from typing import Any, Optional

import numpy as np
from PIL import Image

from app.config import settings
from app.data.diseases_catalog import get_disease_info


class DiseaseDLService:
    def __init__(self) -> None:
        self.model: Any = None
        self.labels: list[str] = []
        self.img_size: int = 224
        self.architecture: str = "MobileNetV2 (TensorFlow/Keras)"
        self.mode: str = "demo"
        self.status_reason: str = ""
        self.tf_available: bool = False
        self.reload()

    def reload(self) -> None:
        try:
            import tensorflow as tf  # noqa: F401
            self.tf_available = True
        except ImportError:
            self.tf_available = False
            self.model = None
            self.mode = "demo"
            self.status_reason = (
                "TensorFlow is not installed in the active Python environment "
                "(currently running Python 3.15; TensorFlow wheels require Python 3.9–3.12). "
                "Running in clearly labelled Demo Mode."
            )
            return

        if not settings.DISEASE_MODEL_PATH.exists():
            self.model = None
            self.mode = "demo"
            self.status_reason = (
                f"No trained Keras model weights found at {settings.DISEASE_MODEL_PATH.name}. "
                "Train a real PlantVillage model using app/ml/train_disease_model.py. "
                "Running in clearly labelled Demo Mode."
            )
            return

        try:
            import tensorflow as tf

            self.model = tf.keras.models.load_model(settings.DISEASE_MODEL_PATH)
            if settings.DISEASE_LABELS_PATH.exists():
                with settings.DISEASE_LABELS_PATH.open("r", encoding="utf-8") as f:
                    meta = json.load(f)
                self.labels = meta.get("classes", [])
                self.img_size = int(meta.get("img_size", 224))
                self.architecture = meta.get("architecture", "TensorFlow/Keras CNN")
            self.mode = "real_dl"
            self.status_reason = "Trained TensorFlow/Keras model loaded and active."
        except Exception as exc:
            self.model = None
            self.mode = "demo"
            self.status_reason = f"Failed to load Keras model ({exc}). Falling back to Demo Mode."

    def get_status(self) -> dict[str, Any]:
        return {
            "mode": self.mode,
            "is_real_model": self.mode == "real_dl",
            "tensorflow_installed": self.tf_available,
            "model_file_exists": settings.DISEASE_MODEL_PATH.exists(),
            "architecture": self.architecture if self.mode == "real_dl" else "Unavailable (Demo Mode Active)",
            "num_classes": len(self.labels) if self.mode == "real_dl" else 0,
            "classes": self.labels if self.mode == "real_dl" else [],
            "reason": self.status_reason,
        }

    def _measure_image_stats(self, image: Image.Image) -> dict[str, Any]:
        """Extract genuine descriptive color/luminance metrics from the uploaded image."""
        small = image.resize((160, 160))
        arr = np.asarray(small, dtype=np.float32) / 255.0
        r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]

        green_mask = (g > r * 1.08) & (g > b * 1.08) & (g > 0.2)
        yellow_mask = (r > 0.45) & (g > 0.42) & (b < 0.35) & (np.abs(r - g) < 0.22)
        brown_mask = (r > 0.22) & (r > g * 1.05) & (g > b * 1.05) & (r < 0.72) & (g < 0.55)
        pale_mask = (r > 0.78) & (g > 0.78) & (b > 0.75)

        total = float(arr.shape[0] * arr.shape[1])
        return {
            "width": image.width,
            "height": image.height,
            "green_pct": round(float(np.sum(green_mask) / total * 100), 1),
            "yellow_pct": round(float(np.sum(yellow_mask) / total * 100), 1),
            "brown_pct": round(float(np.sum(brown_mask) / total * 100), 1),
            "pale_pct": round(float(np.sum(pale_mask) / total * 100), 1),
            "mean_brightness": round(float(np.mean(arr) * 100), 1),
        }

    def predict(self, image_bytes: bytes, filename: str = "leaf.jpg") -> dict[str, Any]:
        try:
            image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
        except Exception as exc:
            raise ValueError(f"Invalid image file. Please upload a valid JPG, PNG, or WebP photo. ({exc})")

        if image.width < 32 or image.height < 32:
            raise ValueError("Image resolution is too small (minimum 32x32 pixels).")

        img_stats = self._measure_image_stats(image)

        # REAL TENSORFLOW MODEL PATH
        if self.mode == "real_dl" and self.model is not None and self.labels:
            resized = image.resize((self.img_size, self.img_size))
            batch = np.expand_dims(np.asarray(resized, dtype=np.float32), axis=0)
            probs = self.model.predict(batch, verbose=0)[0]
            ranked = sorted(
                zip(self.labels, [float(p) for p in probs]),
                key=lambda x: x[1],
                reverse=True,
            )
            top_label, top_prob = ranked[0]
            info = get_disease_info(top_label)

            return {
                "mode": "real_dl",
                "is_demo": False,
                "filename": filename,
                "predicted_class": top_label,
                "disease_name": info["display_name"],
                "plant": info["plant"],
                "severity": info["severity"],
                "confidence": round(top_prob * 100.0, 2),
                "confidence_supported": True,
                "top_predictions": [
                    {
                        "label": lbl,
                        "display_name": get_disease_info(lbl)["display_name"],
                        "probability": round(p * 100.0, 2),
                    }
                    for lbl, p in ranked[:4]
                ],
                "symptoms": info["symptoms"],
                "treatment": info["treatment"],
                "prevention": info["prevention"],
                "image_metrics": img_stats,
                "disclaimer": (
                    "AI predictions assist scouting only. Always confirm severe infections with "
                    "a local agricultural extension specialist or plant pathology lab."
                ),
            }

        # HONEST DEMO MODE FALLBACK (No TensorFlow weights loaded)
        # Uses measured color distribution ONLY to select a relevant illustrative catalog entry,
        # never presenting this as real deep learning inference or a fake neural confidence score.
        green = img_stats["green_pct"]
        brown = img_stats["brown_pct"]
        yellow = img_stats["yellow_pct"]
        pale = img_stats["pale_pct"]

        if brown >= 12 and yellow >= 5:
            demo_key = "early_blight"
            rationale = "High brown/dark and yellow pixel ratio observed in uploaded image (simple color heuristic for demo preview only)."
        elif brown >= 18:
            demo_key = "late_blight"
            rationale = "Substantial dark brown/necrotic pixel area detected (simple color heuristic for demo preview only)."
        elif pale >= 40 and green >= 10:
            demo_key = "powdery_mildew"
            rationale = "Elevated pale/white pixel ratio relative to green tones (simple color heuristic for demo preview only)."
        elif yellow >= 14:
            demo_key = "leaf_rust"
            rationale = "Elevated warm amber/yellow pixel ratio detected (simple color heuristic for demo preview only)."
        elif brown >= 7:
            demo_key = "bacterial_spot"
            rationale = "Moderate dark spot tones alongside green foliage (simple color heuristic for demo preview only)."
        else:
            demo_key = "healthy"
            rationale = "Predominantly green foliage with low brown/yellow discoloration (simple color heuristic for demo preview only)."

        info = get_disease_info(demo_key)

        return {
            "mode": "demo",
            "is_demo": True,
            "filename": filename,
            "predicted_class": demo_key,
            "disease_name": info["display_name"],
            "plant": info["plant"],
            "severity": info["severity"],
            "confidence": None,
            "confidence_supported": False,
            "top_predictions": [],
            "symptoms": info["symptoms"],
            "treatment": info["treatment"],
            "prevention": info["prevention"],
            "image_metrics": img_stats,
            "demo_notice": {
                "title": "Demo Mode Active — Not Real AI Diagnosis",
                "reason": self.status_reason,
                "rationale": rationale,
                "how_to_enable_real_model": (
                    "Create a Python 3.11/3.12 virtualenv, install backend/requirements-optional.txt, "
                    "and run: python -m app.ml.train_disease_model --data-dir /path/to/plantvillage"
                ),
            },
            "disclaimer": (
                "DEMO PREVIEW ONLY: Because no trained TensorFlow/Keras weights are currently loaded, "
                "this output illustrates the UI workflow and educational disease catalog using basic "
                "color pixel statistics. It is NOT a trained neural network diagnosis."
            ),
        }


disease_dl_service = DiseaseDLService()
