# SmartSpend architecture

```
React (Vite, TS, Tailwind)  ──REST/JSON──▶  FastAPI  ──▶  ModelService ──▶ smartspend_model.joblib
      :5173  (/api proxied in dev)            :8000    └─▶  PostgreSQL (stage 3+)
```

## Repository layout

```
smartspend/
├── backend/
│   ├── app/
│   │   ├── main.py            create_app(): CORS, lifespan model loading, routers
│   │   ├── config.py          settings from environment / backend/.env
│   │   ├── schemas.py         Pydantic request and response models
│   │   ├── dependencies.py    get_model_service (503 when the model is missing)
│   │   ├── ml/
│   │   │   ├── preprocessing.py   clean_description, build_features
│   │   │   └── model_service.py   load, check, predict with confidence
│   │   └── routers/
│   │       ├── health.py      GET /api/health, GET /api/model
│   │       └── predict.py     POST /api/predict, POST /api/predict/batch
│   ├── tests/
│   ├── main.py                shim: from app.main import app
│   ├── requirements.txt / requirements-dev.txt / .env.example
├── frontend/
│   └── src/
│       ├── components/layout/AppShell.tsx   sidebar and mobile navigation
│       ├── components/ui/                   Button, Card, Alert, badges, meter
│       ├── lib/api.ts                       typed REST client and error handling
│       ├── lib/categories.ts                category colours (badges and charts)
│       └── pages/                           Dashboard, Categorize, Transactions, Import, Budgets
├── ml/
│   ├── models/          smartspend_model.joblib, model_info.json (unchanged)
│   ├── notebooks/       smartspend_ml.ipynb (unchanged)
│   └── sample_data/     example_transactions.csv (synthetic)
└── docs/
```

## Prediction flow

1. The request is validated by `ExpenseIn`: description has a letter or digit, `0 < amount ≤ 1,000,000`, a valid date, USD only.
2. `build_features` produces `clean_description` (lowercase, whitespace collapsed), `amount`, `month` and `day`.
3. `ModelService.predict` calls `predict_proba` once, ranks the classes, and returns the top category, its confidence, the next `top_k - 1` alternatives, and `needs_review = confidence < threshold`.
4. The UI shows the confidence against the threshold, asks for confirmation when `needs_review` is true, and always allows an override.

## API (stage 1)

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | `{status, model_loaded, model_error}` |
| GET | `/api/model` | Algorithm, classes, threshold, scikit-learn versions, warnings, `model_info.json` |
| POST | `/api/predict` | One expense → prediction |
| POST | `/api/predict/batch` | `{transactions: [...]}` (max `MAX_BATCH_SIZE`) → predictions + `needs_review_count` |

Interactive docs: http://127.0.0.1:8000/docs

Errors: **422** for validation (Pydantic detail list), **413** when the batch is too large, **503** when the model is not loaded, **500** when inference fails.

## Model boundaries

- The model was trained on **positive USD expenses**. Income, refunds and other currencies are not sent to it.
- At import (stage 5), rows with `amount > 0` are income and get no predicted category. Rows with `amount < 0` are sent as `abs(amount)`.
- Other currencies are rejected for now. Supporting them means converting to USD, then measuring accuracy on converted data before enabling it.

## Planned data model (stage 3)

- `users` (id, email, created_at)
- `categories` (id, name, is_income): seeded with the 10 model categories plus `Income`
- `transactions` (id, user_id, date, description, amount NUMERIC(12,2) signed, currency, category_id, predicted_category, prediction_confidence, category_source `model|user|rule`, import_batch_id, created_at)
- `budgets` (id, user_id, category_id, month DATE, amount), unique per (user, category, month)
- `import_batches` (id, user_id, filename, row_count, error_count, created_at)

Store money as `NUMERIC`, never float.

## Extension points for future AI features

`app/ml/` holds one service per model. Forecasting and anomaly detection get their own service and router (`/api/insights/...`), with the same pattern: load at startup, report status on `/api/model`, and stay hidden in the UI until they are evaluated.
