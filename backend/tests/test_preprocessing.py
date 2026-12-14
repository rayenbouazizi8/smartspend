import datetime as dt

import pytest

from app.ml.preprocessing import (
    FEATURE_COLUMNS,
    build_features,
    clean_description,
    has_meaningful_text,
)


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("UBER   TRIP", "uber trip"),
        ("  Netflix\tMonthly\n", "netflix monthly"),
        ("Café  Paris", "café paris"),
        ("already clean", "already clean"),
    ],
)
def test_clean_description(raw, expected):
    assert clean_description(raw) == expected


def test_has_meaningful_text():
    assert has_meaningful_text("a")
    assert has_meaningful_text("7-11")
    assert not has_meaningful_text("  --- ")


def test_build_features_columns_and_values():
    frame = build_features(["UBER  Trip"], [18.4], [dt.date(2026, 11, 3)])
    assert list(frame.columns) == FEATURE_COLUMNS
    row = frame.iloc[0]
    assert row["clean_description"] == "uber trip"
    assert row["amount"] == pytest.approx(18.4)
    assert (row["month"], row["day"]) == (11, 3)


def test_build_features_length_mismatch():
    with pytest.raises(ValueError):
        build_features(["a", "b"], [1.0], [dt.date(2026, 1, 1)])
