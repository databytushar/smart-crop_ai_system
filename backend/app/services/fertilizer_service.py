"""Safe fertilizer guidance service — avoids unsafe/unsupported exact chemical dosages."""

from __future__ import annotations

from typing import Any

from app.data.crops_catalog import get_crop_info


def recommend_fertilizer(
    crop_key: str,
    nitrogen: float,
    phosphorus: float,
    potassium: float,
    ph: float,
    soil_texture: str = "Loam",
    growth_stage: str = "Vegetative",
) -> dict[str, Any]:
    crop_info = get_crop_info(crop_key)
    opt = crop_info["optimal"]

    specs = [
        ("Nitrogen (N)", "N", nitrogen, opt["nitrogen"], "Urea, Ammonium Sulfate, or Calcium Ammonium Nitrate", "Well-rotted compost, vermicompost, legume green manure, neem cake"),
        ("Phosphorus (P)", "P", phosphorus, opt["phosphorus"], "Single Super Phosphate (SSP) or DAP (confirm with local lab)", "Bone meal, rock phosphate (acidic soils), phosphate-solubilizing biofertilizer (PSB)"),
        ("Potassium (K)", "K", potassium, opt["potassium"], "Muriate of Potash (MOP) or Sulfate of Potash (SOP)", "Wood ash (avoid on high-pH soils), kelp/seaweed meal, composted banana peels/crop residue"),
    ]

    gaps = []
    conventional_options = []
    organic_options = []

    for label, symbol, current, target_range, conv, org in specs:
        low, high = float(target_range[0]), float(target_range[1])
        target_mid = round((low + high) / 2.0, 1)

        if current < low:
            status = "Deficit"
            priority = "High" if (low - current) > 25 else "Moderate"
            summary = f"Current {label} ({current:.0f}) is below the reference range ({low:.0f}–{high:.0f}) for {crop_info['display_name']}."
            conventional_options.append({"nutrient": label, "examples": conv, "priority": priority})
            organic_options.append({"nutrient": label, "examples": org, "priority": priority})
        elif current > high:
            status = "Surplus"
            priority = "Hold Back"
            summary = f"Current {label} ({current:.0f}) exceeds the reference range ({low:.0f}–{high:.0f}). Skip additional {symbol} inputs this cycle."
        else:
            status = "Balanced"
            priority = "Maintain"
            summary = f"Current {label} ({current:.0f}) aligns well with the reference range ({low:.0f}–{high:.0f})."

        gaps.append(
            {
                "nutrient": label,
                "symbol": symbol,
                "current": round(float(current), 1),
                "target_min": low,
                "target_max": high,
                "target_mid": target_mid,
                "gap": round(target_mid - float(current), 1),
                "status": status,
                "priority": priority,
                "summary": summary,
            }
        )

    stage_guidance = {
        "Pre-Sowing / Basal": "Incorporate organic compost and phosphorus/potassium sources thoroughly into moist topsoil prior to planting; avoid high salt contact with seeds.",
        "Vegetative": "Prioritize balanced nitrogen availability in small split doses if deficient, paired with light irrigation so roots absorb nutrients effectively.",
        "Flowering / Fruit Set": "Scale back fast-release nitrogen and emphasize steady potassium and moisture balance to support blossoms, pods, or fruit quality.",
        "Maturation": "Hold off on new heavy nutrient applications so plants direct energy to ripening rather than fresh leafy growth.",
    }

    ph_warnings = []
    if ph < 5.5:
        ph_warnings.append("Acidic soil (pH < 5.5) reduces fertilizer efficiency — phosphorus and some nutrients bind tightly. Discuss agricultural lime testing with a local agronomist.")
    elif ph > 7.8:
        ph_warnings.append("Alkaline soil (pH > 7.8) may lower iron, zinc, and phosphorus uptake. Organic compost helps gently improve soil buffering.")

    general_practices = [
        stage_guidance.get(growth_stage, stage_guidance["Vegetative"]),
        "Always apply fertilizers to moist — not waterlogged or bone-dry — soil and avoid midday scorching conditions.",
        "Keep concentrated fertilizers off plant stems and foliage to prevent salt burn.",
        f"Because your soil texture is {soil_texture}, "
        + (
            "split feeding into smaller intervals to minimize leaching."
            if soil_texture == "Sandy"
            else "pair nutrition with good aeration and avoid working wet ground."
            if soil_texture == "Clay"
            else "maintain steady organic matter inputs each season."
        ),
        *crop_info.get("fertilizer_notes", [])[:2],
    ]

    return {
        "crop": crop_info["key"],
        "crop_display_name": crop_info["display_name"],
        "category": crop_info["category"],
        "growth_stage": growth_stage,
        "soil_texture": soil_texture,
        "ph": round(float(ph), 2),
        "nutrient_gaps": gaps,
        "conventional_options": conventional_options,
        "organic_options": organic_options,
        "application_guidance": general_practices,
        "ph_warnings": ph_warnings,
        "safety_notice": (
            "Dosage Safety Policy: This platform intentionally avoids prescribing fixed kg/hectare or "
            "per-acre chemical dosages because safe rates depend on laboratory soil tests, variety, "
            "regional rainfall, and local regulations. Always consult a certified local soil lab or "
            "agricultural extension officer before applying synthetic fertilizers."
        ),
    }
