from __future__ import annotations

import logging

from fastapi import APIRouter, Depends, HTTPException, Request, status

from ..dependencies import get_model_service
from ..ml.model_service import ModelService
from ..ml.preprocessing import build_features, clean_description
from ..schemas import BatchIn, BatchOut, CategoryScoreOut, ExpenseIn, PredictionOut

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/predict", tags=["prediction"])


def _run(service: ModelService, items: list[ExpenseIn]) -> list[PredictionOut]:
    features = build_features(
        [t.description for t in items],
        [t.amount for t in items],
        [t.date for t in items],
    )
    try:
        predictions = service.predict(features)
    except Exception as exc:  # noqa: BLE001
        logger.exception("Prediction failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="The model could not categorize this input.",
        ) from exc

    return [
        PredictionOut(
            description=t.description,
            clean_description=clean_description(t.description),
            amount=t.amount,
            currency=t.currency,
            date=t.date,
            predicted_category=p.category,
            confidence=p.confidence,
            needs_review=p.needs_review,
            alternatives=[CategoryScoreOut(**vars(a)) for a in p.alternatives],
        )
        for t, p in zip(items, predictions, strict=True)
    ]


@router.post("", response_model=PredictionOut)
def predict_one(
    transaction: ExpenseIn, service: ModelService = Depends(get_model_service)
) -> PredictionOut:
    """Categorize one USD expense with the saved model."""
    return _run(service, [transaction])[0]


@router.post("/batch", response_model=BatchOut)
def predict_batch(
    payload: BatchIn,
    request: Request,
    service: ModelService = Depends(get_model_service),
) -> BatchOut:
    """Categorize several USD expenses in one call (used by CSV import)."""
    limit = request.app.state.settings.max_batch_size
    if len(payload.transactions) > limit:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"At most {limit} transactions per batch.",
        )
    results = _run(service, payload.transactions)
    return BatchOut(
        predictions=results,
        confidence_threshold=service.threshold,
        needs_review_count=sum(r.needs_review for r in results),
    )
