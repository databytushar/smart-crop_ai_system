# Smart Crop AI System

A commercial-grade, full-stack AI precision agriculture platform built with **React.js**, **Tailwind CSS**, **Recharts**, **Lucide React**, **FastAPI**, **Scikit-learn**, **TensorFlow (optional weights)**, **Open-Meteo Live Weather API**, and **Firebase (with automatic Local Demo DB fallback)**.

---

## Key Features & Pages (12 Complete Pages)

| # | Page | Route | Capabilities |
|---|------|-------|--------------|
| 1 | **Home Page** | `/` | Hero showcase, live ML metrics, module bento grid, visual splits, tech stack |
| 2 | **Login & Registration** | `/login`, `/register` | Firebase Auth (Email/Password + Google) or Local Demo Auth (SQLite w/ PBKDF2 hashing) |
| 3 | **Dashboard** | `/dashboard` | Protected KPIs, Recharts activity area chart, crop distribution pie, live weather widget, recent logs |
| 4 | **AI Crop Recommendation** | `/crop-recommendation` | Real trained Scikit-learn model (`2,200` samples, `22` crops), `predict_proba()` rankings, optimal vs input table |
| 5 | **Plant Disease Detection** | `/disease-detection` | Leaf image upload, TensorFlow/Keras inference pipeline, or clearly labelled **Demo Mode** when weights aren't present |
| 6 | **Soil Analysis** | `/soil-analysis` | Soil Health Index (0–100), pH scale bar, NPK & optional EC/OC/moisture evaluation, ML crop cross-check |
| 7 | **Weather Information** | `/weather` | Live **Open-Meteo** API (no key required!), hourly temp/rainfall chart, 7-day forecast, field advisories |
| 8 | **Fertilizer Recommendation** | `/fertilizer` | Nutrient gap chart, conventional & organic options, growth-stage tips, **dosage safety policy** |
| 9 | **Crop Information** | `/crops` | Searchable & filterable 22-crop encyclopedia with modal profiles & one-click AI recommender pre-fill |
| 10 | **Prediction History** | `/history` | Protected user history, category tabs, search, detail modal, CSV export, delete/clear |
| 11 | **About Us** | `/about` | Architecture layers, dynamic ML benchmarks & feature importance charts, responsible AI principles |
| 12 | **Contact Us** | `/contact` | Validated inquiry form persisted in FastAPI SQLite + interactive FAQ accordion |

---

## Machine Learning & Honesty Policy

### 1. Crop Recommendation (Real Trained Model)
- Trained on `backend/app/ml/data/Crop_recommendation.csv` (2,200 real rows, 22 crops, 7 features: `N, P, K, temperature, humidity, ph, rainfall`).
- Training script (`backend/app/ml/train_crop_model.py`) evaluates **RandomForestClassifier**, **ExtraTreesClassifier**, and **GaussianNB** with 5-fold stratified cross-validation and held-out 80/20 test split.
- Saved artifact: `backend/app/ml/artifacts/crop_model.joblib`
- Saved metrics & importances: `backend/app/ml/artifacts/crop_model_meta.json`

### 2. Plant Disease Detection (Real Keras Pipeline + Transparent Demo Mode)
- Includes `backend/app/ml/train_disease_model.py` (MobileNetV2 transfer learning for PlantVillage-style class folders).
- **Important Note on Python Version**: Official TensorFlow wheels support **Python 3.9–3.12**. On Python 3.15 (or when `plant_disease_model.keras` is absent), the API explicitly enters a **clearly labelled Demo Mode** (`is_demo: true`, `confidence: null`) reporting measured image pixel color statistics and educational disease profiles—never faking neural network predictions.

### 3. Fertilizer Safety
- Intentionally avoids prescribing unsupported fixed kg/hectare or per-acre chemical dosages; recommends nutrient types, organic alternatives, and safe practices while directing users to certified local soil labs.

---

## Project Structure

```text
├── backend/
│   ├── requirements.txt             # Core FastAPI + Scikit-learn dependencies
│   ├── requirements-optional.txt    # TensorFlow (Py 3.9–3.12) & Firebase Admin
│   ├── .env.example
│   ├── app/
│   │   ├── main.py                  # FastAPI app & REST endpoints
│   │   ├── config.py
│   │   ├── schemas.py
│   │   ├── data/                    # 22-crop & disease knowledge catalogs + SQLite DB
│   │   ├── services/                # ML, DL, Soil, Fertilizer, Weather, Storage, Firebase
│   │   └── ml/                      # Training scripts, CSV dataset, saved artifacts
│   └── tests/test_api.py            # Automated API tests
└── frontend/
    ├── package.json
    ├── .env.example
    ├── public/images/               # Generated editorial agriculture photography
    └── src/
        ├── firebase/config.js       # Firebase Auth/Firestore init w/ fallback
        ├── contexts/                # AuthContext & ToastContext
        ├── services/                # API client & unified history CRUD
        ├── components/              # Navbar, Sidebar, Topbar, Footer, reusable UI
        └── pages/                   # All 12 pages
```

---

## Quick Start (macOS / Linux)

### 1. Backend Setup (FastAPI + Scikit-learn)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# (Already trained, or re-run anytime to retrain on Crop_recommendation.csv)
python app/ml/train_crop_model.py

# Start FastAPI server on http://127.0.0.1:8000
uvicorn app.main:app --reload --port 8000
```

Interactive API docs: **http://127.0.0.1:8000/docs**

### 2. Frontend Setup (React + Vite + Tailwind)

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Visit: **http://localhost:5173**

*(Vite proxies `/api` requests straight to `http://127.0.0.1:8000` during local development.)*

### 3. Run Automated Tests

```bash
cd backend
source .venv/bin/activate
PYTHONPATH=. pytest -v
```

```bash
cd frontend
npm run build
```

---

## Optional: Connecting Real Firebase Auth & Firestore

Out of the box, the app runs smoothly using **Local Demo Auth** (PBKDF2 password hashing + HMAC-signed tokens + per-user SQLite history in `backend/app/data/smartcrop.db`).

To switch to **live Firebase**:
1. Create a project in [Firebase Console](https://console.firebase.google.com/).
2. Enable **Authentication → Email/Password** (and optionally **Google**).
3. Create a **Cloud Firestore** database with rules scoping `users/{uid}` and `prediction_history` to `request.auth.uid == resource.data.user_id`.
4. Copy `frontend/.env.example` to `frontend/.env` and paste your `VITE_FIREBASE_*` keys.
5. *(Optional backend verification)* Download a Firebase Admin service account JSON, copy `backend/.env.example` to `backend/.env`, and set `FIREBASE_CREDENTIALS_PATH`.
6. Restart both servers — the badge in the top bar will automatically switch to **Firebase Live**.

---

## Optional: Training the Real TensorFlow Disease Model

```bash
# Use Python 3.11 or 3.12 (TensorFlow wheel compatibility)
python3.11 -m venv backend/.venv-dl
source backend/.venv-dl/bin/activate
pip install -r backend/requirements.txt -r backend/requirements-optional.txt

# Dataset directory with class subfolders (e.g., PlantVillage color/)
python -m app.ml.train_disease_model --data-dir /path/to/plantvillage/color --epochs 10
```

Once `backend/app/ml/artifacts/plant_disease_model.keras` and `plant_disease_labels.json` exist, restart FastAPI and the UI banner switches automatically from **DEMO MODE** to **REAL DL MODEL**.
