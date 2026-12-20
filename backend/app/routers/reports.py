from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException

from app.schemas import ExplainRequest, ExplainResponse, IdentifiersFound
from app.services.explainer import Explainer, get_explainer
from app.services.identifiers import find_identifier_kinds

router = APIRouter(prefix="/reports", tags=["reports"])


@router.post(
    "/explain",
    response_model=ExplainResponse,
    responses={422: {"description": "The text still contains personal details."}},
)
def explain_report(
    body: ExplainRequest,
    explainer: Annotated[Explainer, Depends(get_explainer)],
) -> ExplainResponse:
    """Explain a lab report whose personal details were already removed on the phone."""
    kinds = find_identifier_kinds(body.text)
    if kinds:
        raise HTTPException(
            status_code=422,
            detail=IdentifiersFound(
                message=(
                    "This text still seems to contain personal details, so it wasn't "
                    "processed. Remove them on your phone and try again."
                ),
                kinds=kinds,
            ).model_dump(),
        )
    return explainer.explain(body.text)
