from __future__ import annotations

from fastapi import APIRouter, Depends, Request

from ..dependencies import get_model_service
from ..ml.model_service import ModelService

router = APIRouter(prefix="/api", tags=["system"])


@router.get("/health")
def health(request: Request) -> dict:
    loaded = getattr(request.app.state, "model_service", None) is not None
    return {
        "status": "ok" if loaded else "degraded",
        "model_loaded": loaded,
        "model_error": getattr(request.app.state, "model_error", None),
    }


@router.get("/model")
def model_info(service: ModelService = Depends(get_model_service)) -> dict:
    return service.info()
