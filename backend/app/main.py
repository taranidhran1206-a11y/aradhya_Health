"""FastAPI entry point.

Run locally with:  uv run uvicorn app.main:app --reload

Privacy rule for this service: it only ever receives report text that was de-identified
on the phone, and it never logs request bodies. Keep it that way when adding routes.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import __version__
from app.config import get_settings
from app.routers import health, reports


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title="Aradhya Health API",
        version=__version__,
        summary="Explains de-identified health reports in plain words.",
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type"],
    )

    app.include_router(health.router)
    app.include_router(reports.router, prefix="/v1")
    return app


app = create_app()
