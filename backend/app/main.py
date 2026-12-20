"""FastAPI application entrypoint for Smart Crop AI System."""

from __future__ import annotations

from typing import Optional

import httpx
from fastapi import Depends, FastAPI, File, Header, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.data.crops_catalog import ALL_CROPS_LIST, get_crop_info
from app.schemas import (
    ContactRequest,
    CropPredictionRequest,
    DemoLoginRequest,
    DemoRegisterRequest,
    FertilizerRequest,
    HistoryCreateRequest,
    SoilAnalysisRequest,
)
from app.services.crop_ml import crop_ml_service
from app.services.disease_dl import disease_dl_service
from app.services.fertilizer_service import recommend_fertilizer
from app.services.firebase_service import firebase_auth_service
from app.services.soil_service import analyze_soil
from app.services.storage_service import storage_service
from app.services.weather_service import fetch_weather

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="AI-powered precision agriculture API providing crop recommendation, leaf disease detection, soil analysis, weather forecasts, and safe fertilizer guidance.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def require_user(authorization: Optional[str] = Header(default=None)) -> dict:
    user = firebase_auth_service.verify_bearer_token(authorization)
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required. Please sign in.")
    return user


def optional_user(authorization: Optional[str] = Header(default=None)) -> Optional[dict]:
    return firebase_auth_service.verify_bearer_token(authorization)


@app.get("/api/health")
def health_check() -> dict:
    return {
        "status": "ok",
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "crop_model_ready": crop_ml_service.is_ready,
        "disease_model_mode": disease_dl_service.mode,
        "firebase_admin_enabled": firebase_auth_service.enabled,
    }


@app.get("/api/model/info")
def model_info() -> dict:
    return {
        "crop_model": crop_ml_service.get_model_info(),
        "disease_model": disease_dl_service.get_status(),
    }


# ---------- Crop Recommendation (Real Scikit-learn) ----------
@app.post("/api/predict/crop")
def predict_crop(payload: CropPredictionRequest) -> dict:
    try:
        return crop_ml_service.predict(
            nitrogen=payload.nitrogen,
            phosphorus=payload.phosphorus,
            potassium=payload.potassium,
            temperature=payload.temperature,
            humidity=payload.humidity,
            ph=payload.ph,
            rainfall=payload.rainfall,
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Prediction failed: {exc}")


# ---------- Plant Disease Detection (TensorFlow or honest Demo Mode) ----------
@app.post("/api/predict/disease")
async def predict_disease(file: UploadFile = File(...)) -> dict:
    allowed_types = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
    if file.content_type and file.content_type.lower() not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file type. Please upload a JPG, PNG, or WebP leaf image.",
        )

    image_bytes = await file.read()
    if len(image_bytes) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(image_bytes) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image size exceeds 10 MB limit.")

    try:
        return disease_dl_service.predict(image_bytes, filename=file.filename or "leaf.jpg")
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Image analysis failed: {exc}")


# ---------- Soil Analysis ----------
@app.post("/api/analyze/soil")
def soil_analysis(payload: SoilAnalysisRequest) -> dict:
    try:
        return analyze_soil(
            nitrogen=payload.nitrogen,
            phosphorus=payload.phosphorus,
            potassium=payload.potassium,
            ph=payload.ph,
            moisture=payload.moisture,
            organic_carbon=payload.organic_carbon,
            ec=payload.ec,
            soil_texture=payload.soil_texture,
            temperature=payload.temperature or 25.0,
            humidity=payload.humidity or 65.0,
            rainfall=payload.rainfall or 100.0,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Soil analysis failed: {exc}")


# ---------- Fertilizer Recommendation ----------
@app.post("/api/recommend/fertilizer")
def fertilizer_recommendation(payload: FertilizerRequest) -> dict:
    try:
        return recommend_fertilizer(
            crop_key=payload.crop,
            nitrogen=payload.nitrogen,
            phosphorus=payload.phosphorus,
            potassium=payload.potassium,
            ph=payload.ph,
            soil_texture=payload.soil_texture,
            growth_stage=payload.growth_stage,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Fertilizer analysis failed: {exc}")


# ---------- Live Weather (Open-Meteo API) ----------
@app.get("/api/weather")
async def get_weather(location: str = Query(..., min_length=2, max_length=100)) -> dict:
    try:
        return await fetch_weather(location)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Unable to reach live weather service right now. Please try again shortly. ({exc.__class__.__name__})",
        )


# ---------- Crop Encyclopedia ----------
@app.get("/api/crops")
def list_crops(
    search: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
) -> dict:
    items = ALL_CROPS_LIST
    if category and category.lower() != "all":
        items = [c for c in items if c["category"].lower() == category.lower()]
    if search:
        q = search.strip().lower()
        items = [
            c
            for c in items
            if q in c["display_name"].lower()
            or q in c["scientific_name"].lower()
            or q in c["category"].lower()
            or q in c["season"].lower()
            or q in c["summary"].lower()
        ]
    categories = sorted({c["category"] for c in ALL_CROPS_LIST})
    return {"count": len(items), "categories": categories, "crops": items}


@app.get("/api/crops/{crop_key}")
def get_crop(crop_key: str) -> dict:
    return get_crop_info(crop_key)


# ---------- Contact Form ----------
@app.post("/api/contact")
def submit_contact(payload: ContactRequest) -> dict:
    record = storage_service.save_contact_message(
        name=payload.name,
        email=payload.email,
        subject=payload.subject,
        message=payload.message,
    )
    return {
        "message": "Thank you for contacting Smart Crop AI System. Your inquiry has been recorded.",
        **record,
    }


# ---------- Local Demo Auth Fallback (when Firebase client keys aren't configured) ----------
@app.post("/api/auth/register")
def demo_register(payload: DemoRegisterRequest) -> dict:
    if not settings.DEMO_AUTH_SECRET:
        raise HTTPException(status_code=503, detail="Demo authentication is not configured.")
    try:
        return storage_service.register_user(
            name=payload.name,
            email=payload.email,
            password=payload.password,
            farm_location=payload.farm_location or "",
        )
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc))


@app.post("/api/auth/login")
def demo_login(payload: DemoLoginRequest) -> dict:
    if not settings.DEMO_AUTH_SECRET:
        raise HTTPException(status_code=503, detail="Demo authentication is not configured.")
    try:
        return storage_service.login_user(email=payload.email, password=payload.password)
    except ValueError as exc:
        raise HTTPException(status_code=401, detail=str(exc))


@app.get("/api/auth/me")
def demo_me(user: dict = Depends(require_user)) -> dict:
    return {"user": user}


# ---------- Protected User History ----------
@app.get("/api/history")
def get_history(
    record_type: Optional[str] = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    user: dict = Depends(require_user),
) -> dict:
    items = storage_service.list_history(user_id=user["uid"], record_type=record_type, limit=limit)
    return {"count": len(items), "items": items}


@app.post("/api/history")
def create_history(payload: HistoryCreateRequest, user: dict = Depends(require_user)) -> dict:
    item = storage_service.add_history(
        user_id=user["uid"],
        record_type=payload.record_type,
        title=payload.title,
        summary=payload.summary,
        inputs=payload.inputs,
        result=payload.result,
        mode=payload.mode,
    )
    return item


@app.delete("/api/history/{record_id}")
def delete_history(record_id: str, user: dict = Depends(require_user)) -> dict:
    deleted = storage_service.delete_history_item(user_id=user["uid"], rec_id=record_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="History record not found.")
    return {"deleted": True, "id": record_id}


@app.delete("/api/history")
def clear_all_history(user: dict = Depends(require_user)) -> dict:
    count = storage_service.clear_history(user_id=user["uid"])
    return {"cleared": count}
