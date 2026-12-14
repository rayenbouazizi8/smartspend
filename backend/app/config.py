"""Application settings, read from environment variables (and backend/.env if present)."""

from __future__ import annotations

import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
PROJECT_ROOT = BACKEND_DIR.parent

try:  # python-dotenv is optional: plain environment variables work without it
    from dotenv import load_dotenv

    load_dotenv(BACKEND_DIR / ".env")
except ImportError:  # pragma: no cover
    pass


def _path_env(name: str, default: Path) -> Path:
    raw = os.getenv(name)
    if not raw:
        return default
    path = Path(raw)
    return path if path.is_absolute() else (PROJECT_ROOT / path).resolve()


def _float_env(name: str, default: float) -> float:
    raw = os.getenv(name)
    return float(raw) if raw else default


def _int_env(name: str, default: int) -> int:
    raw = os.getenv(name)
    return int(raw) if raw else default


def _list_env(name: str, default: list[str]) -> list[str]:
    raw = os.getenv(name)
    if not raw:
        return default
    return [item.strip() for item in raw.split(",") if item.strip()]


@dataclass(frozen=True)
class Settings:
    model_path: Path
    model_info_path: Path
    # None = use recommended_confidence_threshold from model_info.json
    confidence_threshold: float | None
    top_k: int
    max_batch_size: int
    cors_origins: list[str]


@lru_cache
def get_settings() -> Settings:
    raw_threshold = os.getenv("CONFIDENCE_THRESHOLD")
    threshold = float(raw_threshold) if raw_threshold else None
    if threshold is not None and not 0.0 <= threshold <= 1.0:
        raise ValueError("CONFIDENCE_THRESHOLD must be between 0 and 1")

    return Settings(
        model_path=_path_env("MODEL_PATH", PROJECT_ROOT / "ml" / "models" / "smartspend_model.joblib"),
        model_info_path=_path_env("MODEL_INFO_PATH", PROJECT_ROOT / "ml" / "models" / "model_info.json"),
        confidence_threshold=threshold,
        top_k=_int_env("PREDICTION_TOP_K", 3),
        max_batch_size=_int_env("MAX_BATCH_SIZE", 500),
        cors_origins=_list_env(
            "CORS_ORIGINS", ["http://localhost:5173", "http://127.0.0.1:5173"]
        ),
    )
