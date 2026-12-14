"""Shared fixtures.

`stub_model` is a tiny pipeline with the same shape as the real one
(TF-IDF + StandardScaler in a ColumnTransformer, then LogisticRegression).
It exists ONLY so tests can run in CI without the real .joblib file.
The application itself always loads ml/models/smartspend_model.joblib.
"""

from __future__ import annotations

import pandas as pd
import pytest
from sklearn.compose import ColumnTransformer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

_ROWS = [
    ("starbucks coffee", 5.5, "Food & Dining"),
    ("mcdonalds restaurant", 9.2, "Food & Dining"),
    ("pizza hut dinner", 22.0, "Food & Dining"),
    ("chipotle burrito", 12.4, "Food & Dining"),
    ("uber trip", 18.4, "Transportation"),
    ("lyft ride downtown", 14.0, "Transportation"),
    ("shell gas station", 45.0, "Transportation"),
    ("metro transit card", 30.0, "Transportation"),
    ("netflix monthly", 15.49, "Subscriptions"),
    ("spotify premium", 10.99, "Subscriptions"),
    ("hulu subscription", 7.99, "Subscriptions"),
    ("icloud storage plan", 2.99, "Subscriptions"),
]


@pytest.fixture(scope="session")
def stub_model() -> Pipeline:
    frame = pd.DataFrame(
        [
            {"clean_description": d, "amount": a, "month": (i % 12) + 1, "day": (i % 28) + 1}
            for i, (d, a, _) in enumerate(_ROWS)
        ]
    )
    labels = [label for *_, label in _ROWS]
    pipeline = Pipeline(
        [
            (
                "preprocess",
                ColumnTransformer(
                    [
                        ("text", TfidfVectorizer(ngram_range=(1, 2)), "clean_description"),
                        ("num", StandardScaler(), ["amount", "month", "day"]),
                    ]
                ),
            ),
            ("clf", LogisticRegression(max_iter=1000)),
        ]
    )
    pipeline.fit(frame, labels)
    return pipeline
