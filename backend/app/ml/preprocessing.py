"""Feature preparation for the saved SmartSpend classifier.

The model was trained on four columns:
    clean_description  lowercase description with normalized whitespace
    amount             positive USD expense amount
    month              1-12
    day                1-31

This module must stay in sync with the preprocessing in
ml/notebooks/smartspend_ml.ipynb. If the notebook cleaning changes (e.g. it
starts stripping digits or punctuation), change clean_description here too,
or the model will see text it was never trained on.
"""

from __future__ import annotations

import datetime as dt
import re
from collections.abc import Sequence

import pandas as pd

FEATURE_COLUMNS = ["clean_description", "amount", "month", "day"]

_WHITESPACE = re.compile(r"\s+")


def clean_description(text: str) -> str:
    """Lowercase and collapse all runs of whitespace to a single space."""
    return _WHITESPACE.sub(" ", text.lower()).strip()


def has_meaningful_text(text: str) -> bool:
    """True when the description contains at least one letter or digit."""
    return any(ch.isalnum() for ch in text)


def build_features(
    descriptions: Sequence[str],
    amounts: Sequence[float],
    dates: Sequence[dt.date],
) -> pd.DataFrame:
    """Build the model input frame, one row per expense."""
    if not (len(descriptions) == len(amounts) == len(dates)):
        raise ValueError("descriptions, amounts and dates must have the same length")

    return pd.DataFrame(
        {
            "clean_description": [clean_description(d) for d in descriptions],
            "amount": [float(a) for a in amounts],
            "month": [d.month for d in dates],
            "day": [d.day for d in dates],
        },
        columns=FEATURE_COLUMNS,
    )
