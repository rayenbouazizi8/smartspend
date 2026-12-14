"""Compatibility entry point.

The application now lives in the app/ package. This file keeps
`uvicorn main:app --reload` working from the backend/ folder.
"""

from app.main import app  # noqa: F401
