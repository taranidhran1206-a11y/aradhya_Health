"""Turn report text into a plain-words explanation.

`Explainer` is the seam where the language model will plug in. Until then,
`RuleBasedExplainer` checks each result against the healthy range printed on the
report and writes short, careful sentences. It does not interpret patterns across
results: that needs the model, and wording reviewed by clinicians.
"""

import re
from typing import Protocol

from app.schemas import ExplainResponse, LabResult, ResultStatus
from app.services.lab_parser import ParsedResult, parse_report

DISCLAIMER = (
    "Aradhya explains results. She doesn't diagnose, and your doctor knows your full "
    "history. In an emergency, call 999."
)

# Friendly name and what the test measures, keyed by the names labs commonly print.
_TESTS: dict[str, tuple[str, str]] = {
    "haemoglobin": ("Haemoglobin", "the protein in red blood cells that carries oxygen"),
    "mcv": ("Red cell size (MCV)", "the average size of your red blood cells"),
    "white cells": ("White cells", "the cells that fight infection"),
    "platelets": ("Platelets", "the cells that help your blood clot"),
    "hba1c": ("HbA1c", "your average blood sugar over the last two to three months"),
    "glucose": ("Blood sugar (glucose)", "the sugar in your blood at the time of the test"),
    "total cholesterol": ("Total cholesterol", "all the cholesterol in your blood"),
    "ldl": ("LDL cholesterol", "the cholesterol that can build up in blood vessels"),
    "hdl": ("HDL cholesterol", "the cholesterol that helps clear other cholesterol away"),
    "triglycerides": ("Triglycerides", "a type of fat in your blood"),
    "creatinine": ("Creatinine", "a waste product your kidneys filter out"),
    "alt": ("ALT", "an enzyme that shows how your liver is doing"),
    "ferritin": ("Ferritin", "how much iron your body has stored"),
}

_ALIASES: dict[str, str] = {
    "hemoglobin": "haemoglobin",
    "hb": "haemoglobin",
    "hgb": "haemoglobin",
    "mean cell volume": "mcv",
    "mean corpuscular volume": "mcv",
    "wbc": "white cells",
    "white blood cells": "white cells",
    "white cell count": "white cells",
    "total white cell count": "white cells",
    "plt": "platelets",
    "platelet count": "platelets",
    "platelet": "platelets",
    "fasting glucose": "glucose",
    "fasting blood sugar": "glucose",
    "fbs": "glucose",
    "fasting plasma glucose": "glucose",
    "cholesterol": "total cholesterol",
    "ldl cholesterol": "ldl",
    "ldl-c": "ldl",
    "hdl cholesterol": "hdl",
    "hdl-c": "hdl",
    "tg": "triglycerides",
    "serum creatinine": "creatinine",
    "alanine aminotransferase": "alt",
    "alt (sgpt)": "alt",
    "sgpt": "alt",
    "serum ferritin": "ferritin",
}


def _lookup(reported_name: str) -> tuple[str, str] | None:
    lowered = reported_name.lower().strip()
    outside = re.sub(r"\s*\(.*?\)\s*", " ", lowered).strip()
    inside = re.findall(r"\((.*?)\)", lowered)
    for candidate in (lowered, outside, *inside):
        key = _ALIASES.get(candidate, candidate)
        if key in _TESTS:
            return _TESTS[key]
    return None


def _status(result: ParsedResult) -> ResultStatus:
    low, high, value = result.range_low, result.range_high, result.value
    if low is None and high is None:
        return {"H": ResultStatus.HIGH, "L": ResultStatus.LOW}.get(
            result.flag or "", ResultStatus.UNKNOWN
        )
    if low is not None and (value < low or (result.range_exclusive and value <= low)):
        return ResultStatus.LOW
    if high is not None and (value > high or (result.range_exclusive and value >= high)):
        return ResultStatus.HIGH
    return ResultStatus.NORMAL


def _fmt(number: float) -> str:
    return f"{number:g}"


def _range_text(result: ParsedResult) -> str:
    unit = f" {result.unit}" if result.unit else ""
    if result.range_low is not None and result.range_high is not None:
        return f"{_fmt(result.range_low)}–{_fmt(result.range_high)}{unit}"
    if result.range_high is not None:
        return f"below {_fmt(result.range_high)}{unit}"
    if result.range_low is not None:
        return f"above {_fmt(result.range_low)}{unit}"
    return ""


def _sentence(name: str, measures: str | None, result: ParsedResult, status: ResultStatus) -> str:
    what = f"{name} measures {measures}. " if measures else ""
    healthy = _range_text(result)
    if status is ResultStatus.NORMAL:
        return f"{what}Yours is within the healthy range on your report ({healthy})."
    if status in (ResultStatus.LOW, ResultStatus.HIGH):
        side = "below" if status is ResultStatus.LOW else "above"
        if healthy:
            return f"{what}Yours is {side} the healthy range on your report ({healthy})."
        return f"{what}Your lab marked it as {status.value}."
    return (
        f"{what}No healthy range was printed next to this result, so I can't say "
        "whether it's in range."
    )


class Explainer(Protocol):
    engine: str

    def explain(self, text: str) -> ExplainResponse: ...


class RuleBasedExplainer:
    engine = "rules"

    def explain(self, text: str) -> ExplainResponse:
        results: list[LabResult] = []
        for parsed in parse_report(text):
            known = _lookup(parsed.reported_name)
            has_range = parsed.range_low is not None or parsed.range_high is not None
            # Skip lines that merely look like "word number" (ages, ref numbers, dates).
            if not (known or has_range or parsed.flag):
                continue
            name, measures = known if known else (parsed.reported_name, None)
            status = _status(parsed)
            results.append(
                LabResult(
                    name=name,
                    reported_name=parsed.reported_name,
                    value=parsed.value,
                    unit=parsed.unit,
                    range_low=parsed.range_low,
                    range_high=parsed.range_high,
                    status=status,
                    explanation=_sentence(name, measures, parsed, status),
                )
            )

        return ExplainResponse(
            engine=self.engine,
            results=results,
            summary=_summary(results),
            questions_for_doctor=_questions(results),
            disclaimer=DISCLAIMER,
        )


def _summary(results: list[LabResult]) -> str:
    if not results:
        return (
            "I couldn't find any test results in this text. Try pasting the results table, "
            "one test per line, with the healthy range next to each result."
        )
    flagged = [r for r in results if r.status in (ResultStatus.LOW, ResultStatus.HIGH)]
    unknown = [r for r in results if r.status is ResultStatus.UNKNOWN]
    checked = len(results) - len(unknown)

    if flagged:
        parts = ", ".join(f"{r.name} is {r.status.value}" for r in flagged)
        summary = f"{len(flagged)} of {checked} results are outside the healthy range: {parts}."
    elif checked:
        summary = f"All {checked} results are within the healthy ranges on your report."
    else:
        summary = ""
    if unknown:
        plural = "result" if len(unknown) == 1 else "results"
        summary += (
            f" I couldn't check {len(unknown)} {plural}, because no healthy range "
            "was printed next to them."
        )
    return summary.strip()


def _questions(results: list[LabResult]) -> list[str]:
    questions = []
    for r in results:
        if r.status in (ResultStatus.LOW, ResultStatus.HIGH):
            unit = f" {r.unit}" if r.unit else ""
            questions.append(
                f"My {r.name} is {r.status.value} ({_fmt(r.value)}{unit}). What could cause "
                "that, and do I need any follow-up tests?"
            )
    if results:
        questions.append("When should I repeat these tests?")
    return questions


def get_explainer() -> Explainer:
    """FastAPI dependency. Swap in the language-model explainer here when it's ready."""
    return RuleBasedExplainer()
