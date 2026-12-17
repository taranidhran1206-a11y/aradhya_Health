"""Pull lab results out of report text, one test per line.

Handles the common layouts on Malaysian lab reports, for example:

    Haemoglobin 11.2 L 12.0-15.5 g/dL
    Haemoglobin: 11.2 g/dL (12.0 - 15.5)
    White cells 6.8 4.0-11.0 x10^9/L
    Total cholesterol 5.8 <5.2 mmol/L

This is a stand-in until the language model reads reports. It only reports a result
against the healthy range printed on the report itself: it never invents a range.
"""

import re
from dataclasses import dataclass

_NUMBER = r"\d+(?:\.\d+)?"

_LINE = re.compile(
    rf"""
    ^\s*
    (?P<name>[A-Za-z][A-Za-z0-9 ()/%,.'+-]*?)       # test name, as short as possible
    (?:\s*[:：]\s*|\s+)                          # separator
    (?P<value>{_NUMBER})
    (?:\s*(?P<flag>[HL])(?![A-Za-z]))?               # H / L flag some labs print
    (?:\s+(?P<unit_a>[^\s\d(<>≤≥][^\s(]*))?          # unit before the range
    (?:\s*\(?\s*
        (?:
            (?P<low>{_NUMBER})\s*(?:-|–|—|to)\s*(?P<high>{_NUMBER})
          | (?:<|≤|less\ than)\s*(?P<upper>{_NUMBER})
          | (?:>|≥|more\ than)\s*(?P<lower>{_NUMBER})
        )
    \s*\)?)?
    (?:\s+(?P<unit_b>[^\s\d][^\s]*))?                # unit after the range
    \s*$
    """,
    re.VERBOSE,
)

_NOT_UNITS = {"low", "high", "normal", "h", "l"}


@dataclass(frozen=True)
class ParsedResult:
    reported_name: str
    value: float
    unit: str | None
    range_low: float | None
    range_high: float | None
    # Upper limit is exclusive for "<5.2"-style ranges, lower limit for ">1.0"-style ones.
    range_exclusive: bool
    flag: str | None


def _float(text: str | None) -> float | None:
    return float(text) if text is not None else None


def parse_line(line: str) -> ParsedResult | None:
    match = _LINE.match(line)
    if not match:
        return None

    unit = match.group("unit_a") or match.group("unit_b")
    if unit and unit.lower() in _NOT_UNITS:
        unit = None

    low = _float(match.group("low"))
    high = _float(match.group("high"))
    exclusive = False
    if match.group("upper") is not None:
        high, exclusive = float(match.group("upper")), True
    elif match.group("lower") is not None:
        low, exclusive = float(match.group("lower")), True

    return ParsedResult(
        reported_name=match.group("name").strip(" .,:"),
        value=float(match.group("value")),
        unit=unit,
        range_low=low,
        range_high=high,
        range_exclusive=exclusive,
        flag=match.group("flag"),
    )


def parse_report(text: str) -> list[ParsedResult]:
    """Every line that looks like a test result. The caller decides which to keep."""
    results = []
    for line in text.splitlines():
        parsed = parse_line(line)
        if parsed is not None:
            results.append(parsed)
    return results
