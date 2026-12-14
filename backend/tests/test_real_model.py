"""Smoke test against the real saved model. Skipped when the file is absent."""

import datetime as dt

import pytest

from app.config import get_settings
from app.ml.model_service import EXPECTED_CATEGORIES, ModelService
from app.ml.preprocessing import build_features

settings = get_settings()

pytestmark = pytest.mark.skipif(
    not settings.model_path.exists(), reason="smartspend_model.joblib not present"
)


def test_real_model_loads_and_predicts():
    service = ModelService.from_path(settings.model_path, settings.model_info_path)
    assert set(service.classes) == set(EXPECTED_CATEGORIES)

    frame = build_features(
        ["netflix monthly plan", "uber trip", "whole foods market"],
        [15.49, 18.40, 86.12],
        [dt.date(2026, 3, 1), dt.date(2026, 3, 2), dt.date(2026, 3, 3)],
    )
    predictions = service.predict(frame)
    assert len(predictions) == 3
    for p in predictions:
        assert p.category in EXPECTED_CATEGORIES
        assert 0.0 <= p.confidence <= 1.0
