"""Train and evaluate real Scikit-learn models for the Smart Crop AI System.

Usage:
    cd backend
    .venv/bin/python -m app.ml.train_crop_model
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import ExtraTreesClassifier, RandomForestClassifier
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.naive_bayes import GaussianNB
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

BASE_DIR = Path(__file__).resolve().parent
DATA_PATH = BASE_DIR / "data" / "Crop_recommendation.csv"
ARTIFACTS_DIR = BASE_DIR / "artifacts"
MODEL_OUT = ARTIFACTS_DIR / "crop_model.joblib"
META_OUT = ARTIFACTS_DIR / "crop_model_meta.json"

FEATURE_COLUMNS = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]


def train() -> dict:
    if not DATA_PATH.exists():
        raise FileNotFoundError(
            f"Dataset not found at {DATA_PATH}. Please place Crop_recommendation.csv there."
        )

    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    df = pd.read_csv(DATA_PATH)

    missing_cols = [c for c in FEATURE_COLUMNS + ["label"] if c not in df.columns]
    if missing_cols:
        raise ValueError(f"Dataset is missing required columns: {missing_cols}")

    df = df.dropna(subset=FEATURE_COLUMNS + ["label"]).copy()
    df["label"] = df["label"].astype(str).str.strip().str.lower()

    X = df[FEATURE_COLUMNS].astype(float)
    y = df["label"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    candidates = {
        "RandomForestClassifier": RandomForestClassifier(
            n_estimators=300,
            max_depth=None,
            min_samples_split=2,
            random_state=42,
            n_jobs=-1,
        ),
        "ExtraTreesClassifier": ExtraTreesClassifier(
            n_estimators=300,
            random_state=42,
            n_jobs=-1,
        ),
        "GaussianNB": Pipeline(
            [
                ("scaler", StandardScaler()),
                ("nb", GaussianNB()),
            ]
        ),
    }

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    comparison = []
    best_name = None
    best_model = None
    best_score = -1.0
    best_test_acc = 0.0
    best_test_f1 = 0.0

    for name, estimator in candidates.items():
        cv_scores = cross_val_score(estimator, X_train, y_train, cv=cv, scoring="accuracy")
        estimator.fit(X_train, y_train)
        preds = estimator.predict(X_test)
        acc = float(accuracy_score(y_test, preds))
        macro_f1 = float(f1_score(y_test, preds, average="macro"))

        entry = {
            "model_name": name,
            "cv_accuracy_mean": round(float(np.mean(cv_scores)), 4),
            "cv_accuracy_std": round(float(np.std(cv_scores)), 4),
            "test_accuracy": round(acc, 4),
            "test_macro_f1": round(macro_f1, 4),
        }
        comparison.append(entry)
        print(
            f"[{name}] CV={entry['cv_accuracy_mean']*100:.2f}% "
            f"(±{entry['cv_accuracy_std']*100:.2f}%) | "
            f"Test Acc={acc*100:.2f}% | Macro F1={macro_f1*100:.2f}%"
        )

        # Prefer RandomForest/tree ensemble when tied closely for smooth calibrated probabilities
        score_key = (acc + float(np.mean(cv_scores))) / 2.0
        if score_key > best_score:
            best_score = score_key
            best_name = name
            best_model = estimator
            best_test_acc = acc
            best_test_f1 = macro_f1

    assert best_model is not None and best_name is not None

    # Compute feature importance from the best model if supported,
    # otherwise fall back to the trained RandomForestClassifier Gini importances
    feature_importance: dict[str, float] = {}
    importance_source = best_model
    importance_model_name = best_name
    if not hasattr(importance_source, "feature_importances_") and "RandomForestClassifier" in candidates:
        importance_source = candidates["RandomForestClassifier"]
        importance_model_name = "RandomForestClassifier"

    if hasattr(importance_source, "feature_importances_"):
        importances = importance_source.feature_importances_
        for col, imp in zip(FEATURE_COLUMNS, importances):
            feature_importance[col] = round(float(imp), 4)

    # Save trained artifact
    joblib.dump(best_model, MODEL_OUT)

    # Compute dataset per-crop summary stats (used for validation & transparency)
    crop_stats = {}
    for crop, group in df.groupby("label"):
        crop_stats[str(crop)] = {
            "samples": int(len(group)),
            "mean": {col: round(float(group[col].mean()), 2) for col in FEATURE_COLUMNS},
        }

    meta = {
        "model_name": best_name,
        "dataset_name": "Crop Recommendation Dataset (N, P, K, temperature, humidity, ph, rainfall)",
        "dataset_rows": int(len(df)),
        "train_rows": int(len(X_train)),
        "test_rows": int(len(X_test)),
        "classes": sorted([str(c) for c in best_model.classes_]),
        "num_classes": int(len(best_model.classes_)),
        "features": FEATURE_COLUMNS,
        "test_accuracy": round(best_test_acc, 4),
        "test_macro_f1": round(best_test_f1, 4),
        "model_comparison": comparison,
        "feature_importance": feature_importance,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "crop_stats": crop_stats,
    }

    with META_OUT.open("w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)

    print(f"\nSaved best model ({best_name}) to {MODEL_OUT}")
    print(f"Saved model metadata to {META_OUT}")
    return meta


if __name__ == "__main__":
    train()
