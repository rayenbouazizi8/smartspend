# SmartSpend: implementation roadmap

## Review of the original `backend/main.py`

What already worked well:

- The model was loaded once, at startup, from `ml/models/`.
- Feature columns matched training (`clean_description`, `amount`, `month`, `day`).
- `amount > 0`, finite numbers only, and non-USD currencies rejected.
- CORS was limited to the Vite dev origins.

What stage 1 changes, and why:

| Issue | Change |
|---|---|
| Crash at import if the `.joblib` file is missing or fails to unpickle | Model loads in the FastAPI lifespan. On failure the API still starts, `/api/health` reports `degraded`, and prediction returns **503** with the reason |
| No low-confidence handling | Predictions below the review threshold (from `model_info.json`, or `CONFIDENCE_THRESHOLD` if set) return `needs_review: true` plus the top alternatives |
| `predict()` and `predict_proba()` both ran | One `predict_proba()` call. The prediction is its argmax, which is the same result for logistic regression (covered by a test) |
| `currency="usd"` rejected; descriptions like `"---"` accepted | Currency is upper-cased; descriptions must contain a letter or digit |
| No scikit-learn version check (trained on 1.6.1) | `requirements.txt` pins `scikit-learn==1.6.1`; a version mismatch is logged and shown on `/api/model` and the dashboard |
| No batch endpoint | `POST /api/predict/batch` for CSV import |
| Single file | `app/` package: config, schemas, ML service, routers. `backend/main.py` is now a two-line shim, so `uvicorn main:app` still works |
| CORS allowed only GET/POST | PUT/PATCH/DELETE added for the coming edit and delete endpoints. Origins come from `CORS_ORIGINS` |
| No tests | Pytest suites for preprocessing, the model service, the API, and a smoke test on the real model |

**Checked:** the rebuilt notebook uses the same `clean_description` as `backend/app/ml/preprocessing.py` (lowercase, collapse whitespace) and reproduces 90.48% accuracy / 90.09% macro F1. Keep the two in sync.

## Build order

| Stage | Scope | Status |
|---|---|---|
| 1 | Repo review, FastAPI app package, model service, `/api/predict` and `/api/predict/batch`, React shell, design system, working Categorize page, tests | **Done** |
| 2 | Rebuilt Colab notebook (EDA, CV, error analysis), review threshold set from validation data (0.50) and saved in `model_info.json`, which the API reads | **Done** |
| 3 | PostgreSQL with SQLAlchemy 2 and Alembic: `users`, `categories`, `transactions`, `budgets`, `import_batches`. Docker Compose for the database | Next |
| 4 | Transactions API: list with filters, search and pagination; PATCH category (stores the correction and the original prediction); DELETE | |
| 5 | CSV import: upload → column mapping → validation report → batch prediction for expenses only → review and correct → commit. Transactions and Import pages | |
| 6 | Dashboard aggregation endpoints and Recharts views: totals, monthly trend, by category, recent transactions | |
| 7 | Budgets: monthly budgets per category, progress, warnings at 80% and 100% | |
| 8 | Authentication (one user per account), test coverage in CI (GitHub Actions), frontend component tests | |
| 9 | Deployment: Dockerfiles, environment config, hosted Postgres, deployed frontend | |
| Later | Forecasting, anomaly detection, insights: designed for, but shown only once built and evaluated | |

Stages 3 to 5 deliver the core of the spec (persistent, importable, editable transactions), so they come before charts.

## Splitting work between two developers

- **ML / backend:** threshold calibration, database models and migrations, import service, aggregation queries.
- **Frontend / UX:** Transactions table, import wizard UI, dashboard charts, budgets UI.

The API contract in `docs/ARCHITECTURE.md` is the boundary between the two.

## User corrections as future training data

When a user overrides a category, keep `predicted_category`, `prediction_confidence` and `category_source = "user"` on the row. This gives a measured accuracy on real usage and a labelled set for a future retrain. The current model is never retrained automatically.

## ML findings (stage 2)

- About 10% of training labels disagree with the merchant's usual category; 88% of validation errors are those rows. ~90% accuracy is close to the ceiling on this synthetic data, so don't spend time on bigger models.
- Threshold 0.50: 96% of predictions auto-accepted (92.4% accurate); the 4% flagged are right only 42% of the time.
