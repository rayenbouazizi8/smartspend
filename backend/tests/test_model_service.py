import datetime as dt
import json

import joblib
import pytest

from app.ml.model_service import ModelLoadError, ModelService
from app.ml.preprocessing import build_features


def _features(*descriptions):
    n = len(descriptions)
    return build_features(list(descriptions), [10.0] * n, [dt.date(2026, 5, 4)] * n)


def test_predict_returns_ranked_probabilities(stub_model):
    service = ModelService(stub_model, threshold=0.0, top_k=3)
    [pred] = service.predict(_features("spotify premium"))
    assert pred.category in service.classes
    assert 0.0 <= pred.confidence <= 1.0
    assert len(pred.alternatives) == 2
    probs = [pred.confidence] + [a.probability for a in pred.alternatives]
    assert probs == sorted(probs, reverse=True)


def test_prediction_matches_model_predict(stub_model):
    service = ModelService(stub_model)
    frame = _features("uber trip", "netflix monthly", "starbucks coffee")
    ours = [p.category for p in service.predict(frame)]
    assert ours == list(stub_model.predict(frame))


def test_low_confidence_is_flagged(stub_model):
    strict = ModelService(stub_model, threshold=0.999)
    assert strict.predict(_features("zzqx unknown merchant"))[0].needs_review is True
    lenient = ModelService(stub_model, threshold=0.0)
    assert lenient.predict(_features("zzqx unknown merchant"))[0].needs_review is False


def test_missing_columns_rejected(stub_model):
    service = ModelService(stub_model)
    with pytest.raises(ValueError):
        service.predict(_features("uber").drop(columns=["day"]))


def test_unexpected_classes_produce_warning(stub_model):
    # The stub only knows 3 of the 10 categories.
    service = ModelService(stub_model)
    assert any("differ from the expected" in w for w in service.load_warnings)


def test_object_without_predict_proba_rejected():
    class NotAModel:
        classes_ = ["a"]

    with pytest.raises(ModelLoadError):
        ModelService(NotAModel())


def test_from_path_missing_file(tmp_path):
    with pytest.raises(ModelLoadError):
        ModelService.from_path(tmp_path / "missing.joblib")


def test_from_path_reads_metadata(tmp_path, stub_model):
    model_path = tmp_path / "model.joblib"
    joblib.dump(stub_model, model_path)
    info_path = tmp_path / "model_info.json"
    info_path.write_text(json.dumps({"algorithm": "Logistic Regression", "accuracy": 0.9048}))

    service = ModelService.from_path(model_path, info_path, threshold=0.5)
    info = service.info()
    assert info["metadata"]["accuracy"] == 0.9048
    assert info["confidence_threshold"] == 0.5


def test_threshold_from_metadata(tmp_path, stub_model):
    model_path = tmp_path / "model.joblib"
    joblib.dump(stub_model, model_path)
    info_path = tmp_path / "model_info.json"
    info_path.write_text(json.dumps({"recommended_confidence_threshold": 0.45}))

    assert ModelService.from_path(model_path, info_path).threshold == 0.45
    assert ModelService.from_path(model_path, info_path, threshold=0.7).threshold == 0.7
    assert ModelService.from_path(model_path).threshold == 0.60
