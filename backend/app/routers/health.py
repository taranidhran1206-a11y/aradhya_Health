from fastapi import APIRouter

from app import __version__

router = APIRouter(tags=["service"])


@router.get("/health")
def health() -> dict[str, str]:
    """Liveness check the app uses to show whether Aradhya is reachable."""
    return {"status": "ok", "version": __version__}
