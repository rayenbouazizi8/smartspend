from __future__ import annotations

from fastapi import HTTPException, Request, status

from .ml.model_service import ModelService


def get_model_service(request: Request) -> ModelService:
    service: ModelService | None = getattr(request.app.state, "model_service", None)
    if service is None:
        error = getattr(request.app.state, "model_error", None) or "Model is not loaded."
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=error)
    return service
