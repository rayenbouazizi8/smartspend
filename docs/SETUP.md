# Running SmartSpend locally

Requirements: **Python 3.11–3.13** (scikit-learn 1.6.1 has prebuilt wheels for these) and **Node.js 20+**.

The trained model must be at `ml/models/smartspend_model.joblib`, with `ml/models/model_info.json` next to it. To retrain, see `ml/README.md`.

## 1. Backend (FastAPI)

### macOS / Linux

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env
uvicorn app.main:app --reload
```

### Windows (PowerShell)

```powershell
cd backend
py -3.12 -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
copy .env.example .env
uvicorn app.main:app --reload
```

If PowerShell blocks activation, run once: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

Check it works: http://127.0.0.1:8000/api/health should return `"model_loaded": true`. The API docs are at http://127.0.0.1:8000/docs.

## 2. Frontend (React)

In a second terminal (same on macOS and Windows):

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The Vite dev server forwards `/api` to the backend on port 8000.

## 3. Tests

```bash
cd backend && pytest          # backend
cd frontend && npm test       # frontend helpers
```

`tests/test_real_model.py` runs against your real `.joblib` file and is skipped if it is absent. The other backend tests use a small stand-in pipeline with the same structure, so they also run in CI without the model.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `InconsistentVersionWarning` or a version warning on the dashboard | `pip install scikit-learn==1.6.1` inside the venv |
| `/api/health` shows `degraded` | Read `model_error`; usually a wrong `MODEL_PATH` in `backend/.env` |
| Frontend shows "Cannot reach the SmartSpend API" | Start the backend; check it is on port 8000 |
| `pip` fails to build scikit-learn | Use Python 3.11–3.13, which have prebuilt 1.6.1 wheels |
