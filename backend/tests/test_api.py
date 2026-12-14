"""HTTP tests using the stub model injected into the app."""

from dataclasses import replace

import pytest

pytest.importorskip("fastapi")
pytest.importorskip("httpx")

from fastapi.testclient import TestClient  # noqa: E402

from app.config import get_settings  # noqa: E402
from app.main import create_app  # noqa: E402
from app.ml.model_service import ModelService  # noqa: E402

EXPENSE = {"description": "UBER   TRIP", "amount": 18.4, "date": "2026-11-03", "currency": "usd"}


@pytest.fixture
def client(stub_model):
    app = create_app(model_service=ModelService(stub_model, threshold=0.6))
    with TestClient(app) as c:
        yield c


def test_health(client):
    body = client.get("/api/health").json()
    assert body["status"] == "ok"
    assert body["model_loaded"] is True


def test_predict_one(client):
    res = client.post("/api/predict", json=EXPENSE)
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["clean_description"] == "uber trip"
    assert body["currency"] == "USD"
    assert 0 <= body["confidence"] <= 1
    assert isinstance(body["needs_review"], bool)
    assert len(body["alternatives"]) == 2


@pytest.mark.parametrize(
    "patch",
    [
        {"amount": 0},
        {"amount": -5},
        {"currency": "EUR"},
        {"description": "   "},
        {"description": "---"},
        {"date": "2026-13-01"},
    ],
)
def test_predict_validation_errors(client, patch):
    res = client.post("/api/predict", json={**EXPENSE, **patch})
    assert res.status_code == 422


def test_predict_batch(client):
    payload = {"transactions": [EXPENSE, {**EXPENSE, "description": "Netflix monthly"}]}
    res = client.post("/api/predict/batch", json=payload)
    assert res.status_code == 200, res.text
    body = res.json()
    assert len(body["predictions"]) == 2
    assert body["needs_review_count"] == sum(p["needs_review"] for p in body["predictions"])


def test_batch_limit(stub_model):
    settings = replace(get_settings(), max_batch_size=1)
    app = create_app(settings=settings, model_service=ModelService(stub_model))
    with TestClient(app) as c:
        res = c.post("/api/predict/batch", json={"transactions": [EXPENSE, EXPENSE]})
    assert res.status_code == 413


def test_missing_model_returns_503(tmp_path):
    settings = replace(get_settings(), model_path=tmp_path / "nope.joblib")
    with TestClient(create_app(settings=settings)) as c:
        assert c.get("/api/health").json()["model_loaded"] is False
        assert c.post("/api/predict", json=EXPENSE).status_code == 503
