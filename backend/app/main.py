"""SmartSpend FastAPI application.

Run from the backend/ folder:
    uvicorn app.main:app --reload
"""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import Settings, get_settings
from .ml.model_service import ModelLoadError, ModelService
from .routers import health, predict

logger = logging.getLogger("smartspend")


def create_app(
    settings: Settings | None = None,
    model_service: ModelService | None = None,
) -> FastAPI:
    """Build the app. Tests pass their own settings and model_service."""
    settings = settings or get_settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        if app.state.model_service is None:
            try:
                app.state.model_service = ModelService.from_path(
                    settings.model_path,
                    settings.model_info_path,
                    threshold=settings.confidence_threshold,
                    top_k=settings.top_k,
                )
                logger.info("Loaded model from %s", settings.model_path)
            except ModelLoadError as exc:
                # Start anyway so /api/health can explain what is wrong.
                app.state.model_error = str(exc)
                logger.error("Model not loaded: %s", exc)
        yield

    app = FastAPI(
        title="SmartSpend API",
        description="Personal finance API with ML expense categorization.",
        version="0.1.0",
        lifespan=lifespan,
    )
    app.state.settings = settings
    app.state.model_service = model_service
    app.state.model_error = None

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
        allow_headers=["Content-Type"],
    )

    @app.get("/", tags=["system"])
    def root() -> dict:
        return {"application": "SmartSpend", "docs": "/docs"}

    app.include_router(health.router)
    app.include_router(predict.router)
    return app


logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
app = create_app()
