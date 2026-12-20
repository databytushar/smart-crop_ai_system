"""Pydantic schemas for API requests and responses."""

from typing import Any, Literal, Optional
from pydantic import BaseModel, Field, field_validator


class CropPredictionRequest(BaseModel):
    nitrogen: float = Field(..., ge=0, le=200, description="Soil Nitrogen (N) ratio / mg/kg")
    phosphorus: float = Field(..., ge=0, le=200, description="Soil Phosphorus (P) ratio / mg/kg")
    potassium: float = Field(..., ge=0, le=250, description="Soil Potassium (K) ratio / mg/kg")
    temperature: float = Field(..., ge=-5, le=55, description="Ambient temperature in Celsius")
    humidity: float = Field(..., ge=1, le=100, description="Relative humidity in percent")
    ph: float = Field(..., ge=0, le=14, description="Soil pH level")
    rainfall: float = Field(..., ge=0, le=500, description="Rainfall in mm")


class CropCandidate(BaseModel):
    crop: str
    display_name: str
    probability: float
    category: str


class CropPredictionResponse(BaseModel):
    recommended_crop: str
    display_name: str
    confidence: float
    confidence_supported: bool
    model_name: str
    model_accuracy: Optional[float] = None
    top_predictions: list[CropCandidate]
    crop_info: dict[str, Any]
    input_comparison: list[dict[str, Any]]
    fertilizer_guidance: list[str]
    growing_tips: list[str]
    prediction_mode: Literal["real_ml", "unavailable"]


class SoilAnalysisRequest(BaseModel):
    nitrogen: float = Field(..., ge=0, le=250)
    phosphorus: float = Field(..., ge=0, le=250)
    potassium: float = Field(..., ge=0, le=300)
    ph: float = Field(..., ge=0, le=14)
    moisture: Optional[float] = Field(None, ge=0, le=100)
    organic_carbon: Optional[float] = Field(None, ge=0, le=10)
    ec: Optional[float] = Field(None, ge=0, le=20, description="Electrical conductivity dS/m")
    soil_texture: str = Field(default="Loam")
    temperature: Optional[float] = Field(default=25.0, ge=-5, le=55)
    humidity: Optional[float] = Field(default=65.0, ge=1, le=100)
    rainfall: Optional[float] = Field(default=100.0, ge=0, le=500)


class FertilizerRequest(BaseModel):
    crop: str = Field(..., min_length=2, max_length=60)
    nitrogen: float = Field(..., ge=0, le=250)
    phosphorus: float = Field(..., ge=0, le=250)
    potassium: float = Field(..., ge=0, le=300)
    ph: float = Field(..., ge=0, le=14)
    soil_texture: str = Field(default="Loam")
    growth_stage: str = Field(default="Vegetative")


class ContactRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., min_length=5, max_length=120)
    subject: str = Field(..., min_length=3, max_length=150)
    message: str = Field(..., min_length=10, max_length=2000)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        if "@" not in v or "." not in v.split("@")[-1]:
            raise ValueError("Please enter a valid email address.")
        return v.strip().lower()


class DemoRegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., min_length=5, max_length=120)
    password: str = Field(..., min_length=6, max_length=128)
    farm_location: Optional[str] = Field(default="", max_length=120)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        if "@" not in v or "." not in v.split("@")[-1]:
            raise ValueError("Please enter a valid email address.")
        return v.strip().lower()


class DemoLoginRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=120)
    password: str = Field(..., min_length=1, max_length=128)


class HistoryCreateRequest(BaseModel):
    record_type: Literal["crop_prediction", "disease_detection", "soil_analysis", "fertilizer_recommendation"]
    title: str = Field(..., min_length=1, max_length=160)
    summary: str = Field(..., min_length=1, max_length=500)
    inputs: dict[str, Any] = Field(default_factory=dict)
    result: dict[str, Any] = Field(default_factory=dict)
    mode: str = Field(default="real_ml")
