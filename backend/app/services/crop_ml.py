"""Real Scikit-learn Crop Recommendation inference service."""

from __future__ import annotations

import json
from typing import Any, Optional

import joblib
import pandas as pd

from app.config import settings
from app.data.crops_catalog import get_crop_info

FEATURE_COLUMNS = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]


class CropMLService:
    def __init__(self) -> None:
        self.model: Any = None
        self.meta: dict[str, Any] = {}
        self.load_error: Optional[str] = None
        self.reload()

    def reload(self) -> None:
        try:
            if not settings.CROP_MODEL_PATH.exists():
                self.model = None
                self.meta = {}
                self.load_error = f"Trained model file not found at {settings.CROP_MODEL_PATH}."
                return

            self.model = joblib.load(settings.CROP_MODEL_PATH)
            if settings.CROP_META_PATH.exists():
                with settings.CROP_META_PATH.open("r", encoding="utf-8") as f:
                    self.meta = json.load(f)
            else:
                self.meta = {
                    "model_name": type(self.model).__name__,
                    "classes": [str(c) for c in getattr(self.model, "classes_", [])],
                }
            self.load_error = None
        except Exception as exc:
            self.model = None
            self.load_error = f"Failed to load crop recommendation model: {exc}"

    @property
    def is_ready(self) -> bool:
        return self.model is not None

    def get_model_info(self) -> dict[str, Any]:
        return {
            "ready": self.is_ready,
            "error": self.load_error,
            "model_name": self.meta.get("model_name", "Unavailable"),
            "dataset_name": self.meta.get("dataset_name"),
            "dataset_rows": self.meta.get("dataset_rows"),
            "train_rows": self.meta.get("train_rows"),
            "test_rows": self.meta.get("test_rows"),
            "num_classes": self.meta.get("num_classes"),
            "classes": self.meta.get("classes", []),
            "features": self.meta.get("features", FEATURE_COLUMNS),
            "test_accuracy": self.meta.get("test_accuracy"),
            "test_macro_f1": self.meta.get("test_macro_f1"),
            "model_comparison": self.meta.get("model_comparison", []),
            "feature_importance": self.meta.get("feature_importance", {}),
            "trained_at": self.meta.get("trained_at"),
        }

    def predict(
        self,
        nitrogen: float,
        phosphorus: float,
        potassium: float,
        temperature: float,
        humidity: float,
        ph: float,
        rainfall: float,
    ) -> dict[str, Any]:
        if not self.is_ready:
            raise RuntimeError(
                self.load_error
                or "Crop recommendation model is not trained yet. Run python -m app.ml.train_crop_model."
            )

        sample = pd.DataFrame(
            [
                {
                    "N": float(nitrogen),
                    "P": float(phosphorus),
                    "K": float(potassium),
                    "temperature": float(temperature),
                    "humidity": float(humidity),
                    "ph": float(ph),
                    "rainfall": float(rainfall),
                }
            ],
            columns=FEATURE_COLUMNS,
        )

        classes = [str(c).lower() for c in self.model.classes_]
        confidence_supported = hasattr(self.model, "predict_proba")

        if confidence_supported:
            probs = self.model.predict_proba(sample)[0]
            ranked = sorted(
                zip(classes, [float(p) for p in probs]),
                key=lambda item: item[1],
                reverse=True,
            )
            best_crop, best_prob = ranked[0]
            top_list = ranked[:5]
        else:
            best_crop = str(self.model.predict(sample)[0]).lower()
            best_prob = 0.0
            top_list = [(best_crop, 0.0)]

        crop_info = get_crop_info(best_crop)
        opt = crop_info.get("optimal", {})

        user_vals = {
            "nitrogen": ("Nitrogen (N)", nitrogen, "mg/kg"),
            "phosphorus": ("Phosphorus (P)", phosphorus, "mg/kg"),
            "potassium": ("Potassium (K)", potassium, "mg/kg"),
            "temperature": ("Temperature", temperature, "°C"),
            "humidity": ("Humidity", humidity, "%"),
            "ph": ("Soil pH", ph, "pH"),
            "rainfall": ("Rainfall", rainfall, "mm"),
        }

        input_comparison = []
        for key, (label, val, unit) in user_vals.items():
            rng = opt.get(key, [0, 100])
            low, high = float(rng[0]), float(rng[1])
            mid = round((low + high) / 2.0, 1)
            status = "optimal"
            if val < low:
                status = "low"
            elif val > high:
                status = "high"
            input_comparison.append(
                {
                    "parameter": label,
                    "key": key,
                    "input_value": round(float(val), 2),
                    "optimal_min": low,
                    "optimal_max": high,
                    "optimal_mid": mid,
                    "unit": unit,
                    "status": status,
                }
            )

        top_predictions = [
            {
                "crop": crop_k,
                "display_name": get_crop_info(crop_k)["display_name"],
                "probability": round(prob * 100.0, 2),
                "category": get_crop_info(crop_k)["category"],
            }
            for crop_k, prob in top_list
        ]

        return {
            "recommended_crop": best_crop,
            "display_name": crop_info["display_name"],
            "confidence": round(best_prob * 100.0, 2),
            "confidence_supported": confidence_supported,
            "model_name": self.meta.get("model_name", type(self.model).__name__),
            "model_accuracy": self.meta.get("test_accuracy"),
            "top_predictions": top_predictions,
            "crop_info": crop_info,
            "input_comparison": input_comparison,
            "fertilizer_guidance": crop_info.get("fertilizer_notes", []),
            "growing_tips": crop_info.get("growing_tips", []),
            "prediction_mode": "real_ml",
        }


crop_ml_service = CropMLService()
