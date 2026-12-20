"""Soil health evaluation and improvement recommendation service."""

from __future__ import annotations

from typing import Any

from app.services.crop_ml import crop_ml_service


def _classify_nutrient(name: str, value: float, low_t: float, opt_high: float) -> dict[str, Any]:
    if value < low_t:
        status = "Low"
        advice = f"{name} is below general arable targets. Incorporate organic compost/manure and consider targeted {name.lower()}-focused replenishment guided by a local soil lab."
        score = max(25.0, round(40.0 + (value / max(low_t, 1.0)) * 30.0, 1))
    elif value <= opt_high:
        status = "Optimal"
        advice = f"{name} falls within a healthy balanced range for most seasonal field crops."
        score = 92.0
    else:
        status = "High"
        advice = f"{name} is elevated. Avoid adding extra {name.lower()} inputs right now to prevent nutrient imbalance, salt stress, or runoff."
        score = max(55.0, round(88.0 - min(30.0, (value - opt_high) / max(opt_high, 1.0) * 35.0), 1))

    return {
        "nutrient": name,
        "value": round(float(value), 2),
        "target_min": low_t,
        "target_max": opt_high,
        "status": status,
        "score": score,
        "advice": advice,
    }


def analyze_soil(
    nitrogen: float,
    phosphorus: float,
    potassium: float,
    ph: float,
    moisture: float | None = None,
    organic_carbon: float | None = None,
    ec: float | None = None,
    soil_texture: str = "Loam",
    temperature: float = 25.0,
    humidity: float = 65.0,
    rainfall: float = 100.0,
) -> dict[str, Any]:
    # Macro nutrient classification (aligned with standard Crop Recommendation units 0–140/200)
    n_info = _classify_nutrient("Nitrogen (N)", nitrogen, 50.0, 100.0)
    p_info = _classify_nutrient("Phosphorus (P)", phosphorus, 30.0, 70.0)
    k_info = _classify_nutrient("Potassium (K)", potassium, 30.0, 80.0)

    # Soil pH classification
    if ph < 5.0:
        ph_status = "Strongly Acidic"
        ph_score = 42.0
        ph_advice = "Strongly acidic soil restricts phosphorus, calcium, and molybdenum availability. Consult a local soil lab regarding agricultural lime incorporation."
    elif ph < 5.8:
        ph_status = "Moderately Acidic"
        ph_score = 68.0
        ph_advice = "Slightly to moderately acidic soil suits coffee, tea, kidney beans, and apples, though many cereals prefer neutral pH."
    elif ph <= 7.5:
        ph_status = "Neutral (Ideal)"
        ph_score = 96.0
        ph_advice = "Soil pH is in the optimal biological window for maximizing nutrient availability across most crops."
    elif ph <= 8.2:
        ph_status = "Slightly Alkaline"
        ph_score = 72.0
        ph_advice = "Mildly alkaline soils can limit iron and zinc availability. Adding organic matter and sulfur-friendly compost helps buffer pH gradually."
    else:
        ph_status = "Strongly Alkaline"
        ph_score = 45.0
        ph_advice = "High alkalinity may cause micronutrient lockup. Consult a local extension service regarding gypsum/organic remediation and drainage checks."

    # Optional secondary metrics
    extra_metrics = []
    score_components = [n_info["score"], p_info["score"], k_info["score"], ph_score]

    if moisture is not None:
        if moisture < 25:
            m_status, m_score = "Dry", 58.0
            m_advice = "Increase mulching and organic matter to improve moisture retention; consider scheduled drip irrigation."
        elif moisture <= 65:
            m_status, m_score = "Optimal", 92.0
            m_advice = "Soil moisture is favorable for root oxygenation and nutrient transport."
        else:
            m_status, m_score = "Saturated / Wet", 60.0
            m_advice = "High moisture risks root suffocation and fungal disease; verify field drainage channels."
        extra_metrics.append({"metric": "Moisture", "value": round(moisture, 1), "unit": "%", "status": m_status, "advice": m_advice})
        score_components.append(m_score)

    if organic_carbon is not None:
        if organic_carbon < 0.5:
            oc_status, oc_score = "Low", 50.0
            oc_advice = "Add well-rotted compost, green manure, or crop residue mulching to rebuild humus and microbial life."
        elif organic_carbon <= 1.5:
            oc_status, oc_score = "Moderate", 82.0
            oc_advice = "Healthy baseline organic carbon. Maintain cover cropping and minimal tillage."
        else:
            oc_status, oc_score = "Rich", 96.0
            oc_advice = "Excellent organic matter content supporting strong soil structure and water buffering."
        extra_metrics.append({"metric": "Organic Carbon", "value": round(organic_carbon, 2), "unit": "%", "status": oc_status, "advice": oc_advice})
        score_components.append(oc_score)

    if ec is not None:
        if ec <= 2.0:
            ec_status, ec_score = "Non-Saline (Safe)", 94.0
            ec_advice = "Electrical conductivity indicates safe low salinity suitable for virtually all crops."
        elif ec <= 4.0:
            ec_status, ec_score = "Slightly Saline", 68.0
            ec_advice = "Mild salt buildup; monitor irrigation water quality and avoid excessive soluble salts."
        else:
            ec_status, ec_score = "High Salinity", 38.0
            ec_advice = "High salinity severely limits water uptake. Improve deep drainage and seek specialist leaching guidance."
        extra_metrics.append({"metric": "EC (Salinity)", "value": round(ec, 2), "unit": "dS/m", "status": ec_status, "advice": ec_advice})
        score_components.append(ec_score)

    health_score = round(sum(score_components) / len(score_components), 1)
    if health_score >= 82:
        overall_condition = "Healthy & Balanced"
        condition_badge = "healthy"
    elif health_score >= 65:
        overall_condition = "Moderate — Needs Targeted Care"
        condition_badge = "moderate"
    else:
        overall_condition = "Stressed — Soil Improvement Recommended"
        condition_badge = "attention"

    improvements: list[str] = []
    for item in [n_info, p_info, k_info]:
        if item["status"] != "Optimal":
            improvements.append(item["advice"])
    if ph_status != "Neutral (Ideal)":
        improvements.append(ph_advice)
    for em in extra_metrics:
        if em["status"] not in ("Optimal", "Non-Saline (Safe)", "Rich"):
            improvements.append(em["advice"])

    # Texture-specific tips
    texture_tips = {
        "Sandy": "Sandy soils drain quickly and leach nitrogen — use split feeding, heavy organic mulching, and frequent light irrigation.",
        "Clay": "Clay soils retain water tightly — avoid working wet fields, add coarse organic matter, and create drainage furrows.",
        "Loam": "Loam offers ideal aeration and moisture retention; sustain it with crop rotation and seasonal compost.",
        "Silt": "Silty soils compact easily — minimize heavy tillage and maintain living cover crops.",
        "Peaty": "Peaty soils are organic-rich but often acidic — monitor pH closely and ensure drainage.",
    }
    improvements.append(texture_tips.get(soil_texture, texture_tips["Loam"]))

    # Cross-check with real trained ML crop model if available
    suitable_crops = []
    ml_used = False
    if crop_ml_service.is_ready:
        ml_res = crop_ml_service.predict(
            nitrogen=nitrogen,
            phosphorus=phosphorus,
            potassium=potassium,
            temperature=temperature,
            humidity=humidity,
            ph=ph,
            rainfall=rainfall,
        )
        suitable_crops = ml_res["top_predictions"][:4]
        ml_used = True

    return {
        "health_score": health_score,
        "overall_condition": overall_condition,
        "condition_badge": condition_badge,
        "soil_texture": soil_texture,
        "ph_analysis": {
            "value": round(float(ph), 2),
            "status": ph_status,
            "score": ph_score,
            "advice": ph_advice,
        },
        "nutrients": [n_info, p_info, k_info],
        "extra_metrics": extra_metrics,
        "improvement_suggestions": improvements,
        "suitable_crops": suitable_crops,
        "crop_model_used": ml_used,
        "disclaimer": (
            "Soil health index is an educational agronomic screening metric based on standard general "
            "ranges. Confirm exact amendments and liming needs with a certified local soil testing laboratory."
        ),
    }
