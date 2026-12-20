"""Automated API tests for Smart Crop AI System."""

import io
from PIL import Image
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["crop_model_ready"] is True


def test_model_info():
    res = client.get("/api/model/info")
    assert res.status_code == 200
    data = res.json()
    assert data["crop_model"]["ready"] is True
    assert data["crop_model"]["num_classes"] == 22
    assert data["crop_model"]["test_accuracy"] > 0.9


def test_crop_prediction_rice():
    res = client.post(
        "/api/predict/crop",
        json={
            "nitrogen": 90,
            "phosphorus": 42,
            "potassium": 43,
            "temperature": 21.0,
            "humidity": 82.0,
            "ph": 6.5,
            "rainfall": 210.0,
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["recommended_crop"] == "rice"
    assert data["confidence_supported"] is True
    assert data["prediction_mode"] == "real_ml"
    assert len(data["top_predictions"]) >= 3


def test_crop_prediction_validation():
    res = client.post(
        "/api/predict/crop",
        json={
            "nitrogen": -10,
            "phosphorus": 40,
            "potassium": 40,
            "temperature": 25,
            "humidity": 60,
            "ph": 6.5,
            "rainfall": 100,
        },
    )
    assert res.status_code == 422


def test_disease_detection_honest_mode():
    img = Image.new("RGB", (128, 128), color=(40, 145, 55))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)

    res = client.post(
        "/api/predict/disease",
        files={"file": ("leaf.png", buf.getvalue(), "image/png")},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["mode"] in ("demo", "real_dl")
    assert len(data["symptoms"]) > 0
    assert data["image_metrics"]["width"] == 128
    if data["mode"] == "demo":
        assert data["is_demo"] is True
        assert data["confidence"] is None


def test_soil_analysis():
    res = client.post(
        "/api/analyze/soil",
        json={
            "nitrogen": 45,
            "phosphorus": 50,
            "potassium": 45,
            "ph": 6.4,
            "moisture": 48,
            "organic_carbon": 1.1,
            "ec": 0.8,
            "soil_texture": "Loam",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert 0 <= data["health_score"] <= 100
    assert len(data["nutrients"]) == 3
    assert len(data["suitable_crops"]) > 0


def test_fertilizer_recommendation():
    res = client.post(
        "/api/recommend/fertilizer",
        json={
            "crop": "rice",
            "nitrogen": 30,
            "phosphorus": 40,
            "potassium": 40,
            "ph": 6.2,
            "soil_texture": "Clay",
            "growth_stage": "Vegetative",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["crop"] == "rice"
    assert "Safety Policy" in data["safety_notice"]
    assert any(g["status"] == "Deficit" for g in data["nutrient_gaps"])


def test_crops_catalog():
    res = client.get("/api/crops?category=Pulse")
    assert res.status_code == 200
    data = res.json()
    assert data["count"] >= 5


def test_auth_and_history_protection():
    unauth = client.get("/api/history")
    assert unauth.status_code == 401

    email = "pytest_farmer@smartcrop.test"
    reg = client.post(
        "/api/auth/register",
        json={"name": "Test Farmer", "email": email, "password": "password123"},
    )
    if reg.status_code == 409:
        reg = client.post(
            "/api/auth/login",
            json={"email": email, "password": "password123"},
        )
    assert reg.status_code == 200
    token = reg.json()["token"]
    headers = {"Authorization": f"Bearer {token}"}

    created = client.post(
        "/api/history",
        headers=headers,
        json={
            "record_type": "crop_prediction",
            "title": "Rice",
            "summary": "N=90 P=42 K=43",
            "inputs": {"nitrogen": 90},
            "result": {"recommended_crop": "rice"},
            "mode": "real_ml",
        },
    )
    assert created.status_code == 200
    rec_id = created.json()["id"]

    listed = client.get("/api/history", headers=headers)
    assert listed.status_code == 200
    assert any(item["id"] == rec_id for item in listed.json()["items"])

    deleted = client.delete(f"/api/history/{rec_id}", headers=headers)
    assert deleted.status_code == 200
