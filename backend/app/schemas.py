"""Request and response models for the prediction API."""

from __future__ import annotations

import datetime as dt

from pydantic import BaseModel, ConfigDict, Field, field_validator

from .ml.preprocessing import has_meaningful_text

SUPPORTED_CURRENCIES = {"USD"}


class ExpenseIn(BaseModel):
    """A single expense to categorize.

    `amount` is the positive size of the expense in USD, the same form the model
    was trained on. Signed amounts (income positive, expenses negative) belong to
    stored transactions; the import step converts them before calling the model.
    """

    model_config = ConfigDict(str_strip_whitespace=True)

    description: str = Field(min_length=1, max_length=255, examples=["UBER TRIP 8823"])
    amount: float = Field(gt=0, le=1_000_000, allow_inf_nan=False, examples=[18.40])
    date: dt.date = Field(examples=["2026-11-03"])
    currency: str = Field(default="USD", min_length=3, max_length=3, examples=["USD"])

    @field_validator("description")
    @classmethod
    def description_has_text(cls, value: str) -> str:
        if not has_meaningful_text(value):
            raise ValueError("description must contain at least one letter or digit")
        return value

    @field_validator("currency")
    @classmethod
    def currency_supported(cls, value: str) -> str:
        code = value.upper()
        if code not in SUPPORTED_CURRENCIES:
            raise ValueError(
                f"currency {code} is not supported yet: the model was trained on USD "
                "expenses only"
            )
        return code


class BatchIn(BaseModel):
    transactions: list[ExpenseIn] = Field(min_length=1)


class CategoryScoreOut(BaseModel):
    category: str
    probability: float


class PredictionOut(BaseModel):
    description: str
    clean_description: str
    amount: float
    currency: str
    date: dt.date
    predicted_category: str
    confidence: float = Field(ge=0, le=1)
    needs_review: bool = Field(
        description="True when confidence is below the threshold; ask the user to confirm."
    )
    alternatives: list[CategoryScoreOut]


class BatchOut(BaseModel):
    predictions: list[PredictionOut]
    confidence_threshold: float
    needs_review_count: int
