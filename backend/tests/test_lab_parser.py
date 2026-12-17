import pytest

from app.schemas import ResultStatus
from app.services.explainer import RuleBasedExplainer
from app.services.lab_parser import parse_line


@pytest.mark.parametrize(
    ("line", "name", "value", "unit", "low", "high", "flag"),
    [
        ("Haemoglobin 11.2 L 12.0-15.5 g/dL", "Haemoglobin", 11.2, "g/dL", 12.0, 15.5, "L"),
        ("Haemoglobin: 11.2 g/dL (12.0 - 15.5)", "Haemoglobin", 11.2, "g/dL", 12.0, 15.5, None),
        ("Haemoglobin (Hb) 11.2 g/dL 12.0–15.5", "Haemoglobin (Hb)", 11.2, "g/dL", 12, 15.5, None),
        ("White cells 6.8 4.0-11.0 x10^9/L", "White cells", 6.8, "x10^9/L", 4.0, 11.0, None),
        ("HbA1c 6.1 % 4.0-5.6", "HbA1c", 6.1, "%", 4.0, 5.6, None),
        ("Vitamin B12 350 pmol/L 150 to 600", "Vitamin B12", 350, "pmol/L", 150, 600, None),
        ("Total cholesterol 5.8 <5.2 mmol/L", "Total cholesterol", 5.8, "mmol/L", None, 5.2, None),
        ("Glucose 7.9 H", "Glucose", 7.9, None, None, None, "H"),
    ],
)
def test_parse_line(line, name, value, unit, low, high, flag) -> None:
    parsed = parse_line(line)
    assert parsed is not None
    assert parsed.reported_name == name
    assert parsed.value == value
    assert parsed.unit == unit
    assert parsed.range_low == low
    assert parsed.range_high == high
    assert parsed.flag == flag


@pytest.mark.parametrize("line", ["Test Result Range", "Date 12/12/2026", "", "KLINIK KESIHATAN"])
def test_ignores_lines_that_are_not_results(line: str) -> None:
    assert parse_line(line) is None


def test_upper_limit_only_range() -> None:
    result = RuleBasedExplainer().explain("Total cholesterol 5.8 <5.2 mmol/L").results[0]
    assert result.status is ResultStatus.HIGH
    assert "below 5.2 mmol/L" in result.explanation


def test_result_without_range_is_unknown_not_guessed() -> None:
    response = RuleBasedExplainer().explain("Ferritin 12 ug/L")
    assert response.results[0].status is ResultStatus.UNKNOWN
    assert "couldn't check 1 result" in response.summary


def test_skips_word_number_lines_that_are_not_tests() -> None:
    assert RuleBasedExplainer().explain("Age 34\nRoom 12").results == []
