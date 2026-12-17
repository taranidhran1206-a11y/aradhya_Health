"""Request and response shapes shared by the API and the app."""

from enum import StrEnum

from pydantic import BaseModel, Field

MAX_REPORT_CHARS = 20_000


class ExplainRequest(BaseModel):
    text: str = Field(
        min_length=1,
        max_length=MAX_REPORT_CHARS,
        description="Report text with personal details already removed on the phone.",
    )


class ResultStatus(StrEnum):
    LOW = "low"
    NORMAL = "normal"
    HIGH = "high"
    UNKNOWN = "unknown"


class LabResult(BaseModel):
    name: str = Field(description="Friendly test name, e.g. 'Red cell size (MCV)'.")
    reported_name: str = Field(description="The test name exactly as it appeared on the report.")
    value: float
    unit: str | None = None
    range_low: float | None = None
    range_high: float | None = None
    status: ResultStatus
    explanation: str


class ExplainResponse(BaseModel):
    engine: str = Field(
        description="What wrote the explanation: 'rules' until the language model is wired in."
    )
    results: list[LabResult]
    summary: str
    questions_for_doctor: list[str]
    disclaimer: str


class IdentifiersFound(BaseModel):
    """Returned (as 422 detail) when text still looks like it identifies someone."""

    message: str
    kinds: list[str] = Field(description="What kind of detail was found, never the value itself.")
