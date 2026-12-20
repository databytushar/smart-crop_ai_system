"""Reference plant disease profiles used by both the TensorFlow DL pipeline and Demo Mode."""

from typing import Any

DISEASE_CATALOG: dict[str, dict[str, Any]] = {
    "healthy": {
        "key": "healthy",
        "display_name": "Healthy Foliage",
        "plant": "General Crop Leaf",
        "severity": "None",
        "symptoms": [
            "Uniform vibrant green leaf lamina with no visible necrotic lesions or fungal halos.",
            "Firm turgor pressure and natural vein symmetry across the leaf blade.",
            "No abnormal powdery coating, rust pustules, or water-soaked margins observed.",
        ],
        "treatment": [
            "No corrective treatment is needed at this time.",
            "Continue routine weekly scouting, especially on leaf undersides and shaded lower canopy.",
        ],
        "prevention": [
            "Maintain balanced soil nutrition, steady drip irrigation, and proper plant spacing.",
            "Keep field tools sanitized and remove fallen debris between crop cycles.",
            "Rotate unrelated plant families season to season to reduce inoculum build-up.",
        ],
    },
    "early_blight": {
        "key": "early_blight",
        "display_name": "Early Blight (Alternaria)",
        "plant": "Tomato / Potato (Solanaceae)",
        "severity": "Moderate",
        "symptoms": [
            "Dark brown to black concentric ring spots ('target-board' pattern) on older lower leaves.",
            "Yellow chlorotic halo surrounding expanding necrotic lesions.",
            "Premature leaf yellowing and drop progressing upward during warm humid weather.",
        ],
        "treatment": [
            "Prune and safely dispose of severely affected lower foliage to reduce spore spread (avoid composting infected tissue).",
            "Consult a local agricultural extension officer regarding approved protective fungicides suitable for your crop.",
            "Switch from overhead watering to ground-level drip irrigation to keep leaves dry.",
        ],
        "prevention": [
            "Use certified disease-free seed or resistant cultivars.",
            "Apply organic mulch beneath plants to prevent soil spores from splashing onto lower leaves.",
            "Practice a 2–3 year crop rotation away from tomatoes, potatoes, and eggplants.",
        ],
    },
    "late_blight": {
        "key": "late_blight",
        "display_name": "Late Blight (Phytophthora)",
        "plant": "Tomato / Potato",
        "severity": "High",
        "symptoms": [
            "Large, irregular water-soaked pale green to dark brown patches starting near leaf tips or edges.",
            "Fuzzy white mold growth on leaf undersides during cool, wet mornings.",
            "Rapid collapse of foliage and dark leathery lesions on stems or fruits.",
        ],
        "treatment": [
            "Isolate or carefully remove severely infected plants promptly to limit wind-borne spore outbreaks.",
            "Seek immediate advice from a certified local agronomist for approved targeted control options.",
            "Avoid working inside the crop canopy while leaves are wet.",
        ],
        "prevention": [
            "Plant blight-resistant varieties where available in cool humid regions.",
            "Ensure wide row spacing and prune lower canopy for rapid morning drying.",
            "Eliminate volunteer potato/tomato plants and cull piles before new planting.",
        ],
    },
    "bacterial_spot": {
        "key": "bacterial_spot",
        "display_name": "Bacterial Leaf Spot",
        "plant": "Pepper / Tomato",
        "severity": "Moderate",
        "symptoms": [
            "Small, water-soaked circular spots that turn dark brown or greasy black with age.",
            "Tiny lesions sometimes develop slight yellow borders and shot-hole tearing as tissue dries.",
            "Clustered spotting near leaf margins where rain droplets accumulate.",
        ],
        "treatment": [
            "Remove heavily spotted leaves cleanly and sanitize shears between plants.",
            "Avoid overhead irrigation and keep field operations paused when foliage is wet.",
            "Consult local extension specialists for copper-based or biological bactericide guidance approved locally.",
        ],
        "prevention": [
            "Start with hot-water-treated or certified pathogen-free seeds and clean transplants.",
            "Avoid excessive nitrogen fertilization that produces overly soft, vulnerable foliage.",
            "Rotate fields out of solanaceous crops for at least two seasons.",
        ],
    },
    "powdery_mildew": {
        "key": "powdery_mildew",
        "display_name": "Powdery Mildew",
        "plant": "Cucurbits / Grapes / Pulses / Roses",
        "severity": "Low–Moderate",
        "symptoms": [
            "Talcum-like white or pale gray powdery patches on upper leaf surfaces and stems.",
            "Leaf curling, premature yellowing, and stunted new shoots under heavy pressure.",
            "Thrives in warm dry days paired with cool humid nights and poor airflow.",
        ],
        "treatment": [
            "Selectively remove heavily coated shoots to improve sunlight and wind penetration.",
            "Ask a local extension advisor about approved sulfur, potassium bicarbonate, or bio-fungicide options.",
            "Maintain consistent soil moisture since drought-stressed plants are often more susceptible.",
        ],
        "prevention": [
            "Choose mildew-tolerant varieties and avoid overcrowding vines or rows.",
            "Prune dense canopies regularly to lower trapped humidity.",
            "Avoid over-applying fast-release nitrogen.",
        ],
    },
    "leaf_rust": {
        "key": "leaf_rust",
        "display_name": "Leaf Rust",
        "plant": "Maize / Wheat / Coffee / Beans",
        "severity": "Moderate",
        "symptoms": [
            "Raised cinnamon-orange, reddish-brown, or yellowish powdery pustules scattered across leaves.",
            "Rusty dust rubs off lightly onto fingers when brushed.",
            "Heavy infection reduces photosynthesis and weakens grain or cherry fill.",
        ],
        "treatment": [
            "Remove heavily infected plant debris outside the field after harvest.",
            "Monitor nearby windward plots and consult local agricultural specialists if rust spreads rapidly before flowering.",
            "Support plant vigor through balanced potassium nutrition.",
        ],
        "prevention": [
            "Prioritize rust-resistant hybrids or shade-balanced planting systems.",
            "Sow at recommended regional spacing and seasonal timing.",
            "Scout early after consecutive dewy mornings.",
        ],
    },
}

DEFAULT_DISEASE_CLASSES = [
    "healthy",
    "early_blight",
    "late_blight",
    "bacterial_spot",
    "powdery_mildew",
    "leaf_rust",
]


def get_disease_info(disease_key: str) -> dict[str, Any]:
    key = disease_key.strip().lower().replace(" ", "_").replace("-", "_")
    if key in DISEASE_CATALOG:
        return DISEASE_CATALOG[key]
    for k, val in DISEASE_CATALOG.items():
        if k in key or key in k:
            return val
    return {
        "key": key,
        "display_name": disease_key.replace("_", " ").title(),
        "plant": "Detected Crop Leaf",
        "severity": "Moderate",
        "symptoms": [
            "Visible discoloration, spotting, or irregular texture pattern detected on the submitted leaf image.",
            "Verify against physical symptoms on both upper and lower leaf surfaces.",
        ],
        "treatment": [
            "Isolate affected plants from healthy rows where practical.",
            "Consult a certified local agronomist or plant pathology clinic with clear field samples before applying treatments.",
        ],
        "prevention": [
            "Maintain airflow, avoid overhead watering late in the day, and rotate crops annually.",
            "Use healthy certified planting materials and keep tools clean.",
        ],
    }
