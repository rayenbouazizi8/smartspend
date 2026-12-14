"""Loads the saved scikit-learn pipeline and turns its probabilities into predictions.

The service never retrains or alters the model. It only:
  * loads smartspend_model.joblib once at startup,
  * checks it exposes predict_proba / classes_,
  * records version warnings (the model was trained with scikit-learn 1.6.1),
  * flags predictions below the confidence threshold for user review.
"""

from __future__ import annotations

import json
import logging
import warnings
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
import sklearn

from .preprocessing import FEATURE_COLUMNS

logger = logging.getLogger(__name__)

EXPECTED_CATEGORIES: tuple[str, ...] = (
    "Food & Dining",
    "Groceries",
    "Transportation",
    "Shopping",
    "Entertainment",
    "Bills & Utilities",
    "Health & Fitness",
    "Travel",
    "Subscriptions",
    "Miscellaneous",
)

TRAINED_SKLEARN_VERSION = "1.6.1"
DEFAULT_THRESHOLD = 0.60
_VERSION_KEYS = ("sklearn_version", "scikit_learn_version", "scikit-learn", "sklearn")


class ModelLoadError(RuntimeError):
    """Raised when the model file is missing or unusable."""


@dataclass(frozen=True)
class CategoryScore:
    category: str
    probability: float


@dataclass(frozen=True)
class Prediction:
    category: str
    confidence: float
    needs_review: bool
    alternatives: list[CategoryScore]


@dataclass
class ModelService:
    model: Any
    threshold: float = DEFAULT_THRESHOLD
    top_k: int = 3
    metadata: dict[str, Any] = field(default_factory=dict)
    load_warnings: list[str] = field(default_factory=list)

    def __post_init__(self) -> None:
        if not hasattr(self.model, "predict_proba"):
            raise ModelLoadError("Loaded model does not support predict_proba().")
        if not hasattr(self.model, "classes_"):
            raise ModelLoadError("Loaded model has no classes_; was it fitted?")

        unexpected = set(self.classes) - set(EXPECTED_CATEGORIES)
        missing = set(EXPECTED_CATEGORIES) - set(self.classes)
        if unexpected or missing:
            msg = (
                f"Model classes differ from the expected 10 categories "
                f"(unexpected={sorted(unexpected)}, missing={sorted(missing)})."
            )
            logger.warning(msg)
            self.load_warnings.append(msg)

    # ------------------------------------------------------------------ loading
    @classmethod
    def from_path(
        cls,
        model_path: Path,
        info_path: Path | None = None,
        *,
        threshold: float | None = None,
        top_k: int = 3,
    ) -> "ModelService":
        """threshold=None uses model_info.json's recommended_confidence_threshold (else 0.60)."""
        if not model_path.exists():
            raise ModelLoadError(f"Model file not found: {model_path}")

        collected: list[str] = []
        with warnings.catch_warnings(record=True) as caught:
            warnings.simplefilter("always")
            try:
                model = joblib.load(model_path)
            except Exception as exc:  # noqa: BLE001 - surface any unpickling failure
                raise ModelLoadError(f"Could not load model: {exc}") from exc
        for w in caught:
            text = str(w.message)
            if "version" in text.lower():
                collected.append(text)
                logger.warning("Model load warning: %s", text)

        metadata = _read_metadata(info_path)
        trained_version = _trained_version(metadata)
        if sklearn.__version__ != trained_version:
            msg = (
                f"Model was trained with scikit-learn {trained_version} but "
                f"{sklearn.__version__} is installed. Pin scikit-learn=={trained_version}."
            )
            logger.warning(msg)
            collected.append(msg)

        if threshold is None:
            threshold = float(metadata.get("recommended_confidence_threshold", DEFAULT_THRESHOLD))
        service = cls(model=model, threshold=threshold, top_k=top_k, metadata=metadata)
        service.load_warnings[:0] = collected
        return service

    # ---------------------------------------------------------------- inference
    @property
    def classes(self) -> list[str]:
        return [str(c) for c in self.model.classes_]

    def predict(self, features: pd.DataFrame) -> list[Prediction]:
        missing = [c for c in FEATURE_COLUMNS if c not in features.columns]
        if missing:
            raise ValueError(f"Missing feature columns: {missing}")
        if features.empty:
            return []

        # One pass: for logistic regression, argmax(predict_proba) == predict().
        probabilities = np.asarray(self.model.predict_proba(features[FEATURE_COLUMNS]))
        classes = self.classes
        k = max(1, min(self.top_k, len(classes)))

        results: list[Prediction] = []
        for row in probabilities:
            order = np.argsort(row)[::-1][:k]
            ranked = [CategoryScore(classes[i], round(float(row[i]), 4)) for i in order]
            best = ranked[0]
            results.append(
                Prediction(
                    category=best.category,
                    confidence=best.probability,
                    needs_review=best.probability < self.threshold,
                    alternatives=ranked[1:],
                )
            )
        return results

    def info(self) -> dict[str, Any]:
        return {
            "algorithm": self.metadata.get("algorithm", "Logistic Regression"),
            "categories": self.classes,
            "confidence_threshold": self.threshold,
            "trained_sklearn_version": _trained_version(self.metadata),
            "runtime_sklearn_version": sklearn.__version__,
            "warnings": list(self.load_warnings),
            "metadata": self.metadata,
        }


def _read_metadata(info_path: Path | None) -> dict[str, Any]:
    if info_path is None or not info_path.exists():
        return {}
    try:
        data = json.loads(info_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        logger.warning("Could not read %s: %s", info_path, exc)
        return {}
    return data if isinstance(data, dict) else {}


def _trained_version(metadata: dict[str, Any]) -> str:
    for key in _VERSION_KEYS:
        if metadata.get(key):
            return str(metadata[key])
    return TRAINED_SKLEARN_VERSION
