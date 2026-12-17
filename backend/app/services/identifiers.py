"""Server-side safety net: refuse text that still looks like it identifies someone.

The real de-identification happens on the phone (frontend/src/lib/deid.ts), where the
person can see and change what is removed. This check is a second line of defence in
case something identifying slips through. It reports *what kind* of detail it found,
never the value, and the matching patterns here should stay in step with the app's.

Redaction tokens such as [NAME] or [MYKAD] are what the app puts in place of a removed
detail, so a labelled field holding only tokens is fine.
"""

import re

# MyKad: YYMMDD-PB-###G, with or without dashes.
_MYKAD = re.compile(r"(?<!\d)\d{6}-?\d{2}-?\d{4}(?!\d)")

# Malaysian mobile (01x-xxx xxxx) and landline (03-xxxx xxxx) numbers, or with +60 instead of 0.
_PHONE = re.compile(
    r"(?<![\d.])(?:\+?60[-\s]?|0)(?:1\d[-\s]?\d{3,4}|[3-9]\d?[-\s]?\d{3,4})[-\s]?\d{4}(?![\d.])"
)

_EMAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")

# "Label: value" lines (or label and value separated by a tab or 2+ spaces, as OCR gives).
_LABELLED = re.compile(
    r"""
    ^\s*
    (?P<label>
        patient(?:'s)?\s+name | patient | name | nama(?:\s+pesakit)?
      | address | alamat
      | i/?c(?:\s*no\.?)? | nric(?:\s*no\.?)? | mykad(?:\s*no\.?)?
      | passport(?:\s*no\.?)?
      | dob | date\s+of\s+birth | tarikh\s+lahir
      | tel(?:ephone)?(?:\s*no\.?)? | phone(?:\s*no\.?)? | mobile | h/?p
      | e-?mail
      | mrn | lab\s*(?:ref|no)\.?(?:\s*no\.?)? | ref(?:erence)?\s*no\.?
    )
    (?:\s*[:：]\s*|\t+|\s{2,})
    (?P<value>.*?)
    \s*$
    """,
    re.IGNORECASE | re.MULTILINE | re.VERBOSE,
)

_ONLY_TOKENS = re.compile(r"^(?:\[[A-Z][A-Z _]*\]\s*)*$")


def _label_kind(label: str) -> str:
    label = label.lower()
    if label.startswith(("patient", "name", "nama")):
        return "name"
    if label.startswith(("address", "alamat")):
        return "address"
    if label.startswith(("i/c", "ic", "nric", "mykad")):
        return "mykad"
    if label.startswith("passport"):
        return "passport"
    if label.startswith(("dob", "date", "tarikh")):
        return "date_of_birth"
    if label.startswith(("tel", "phone", "mobile", "h/p", "hp")):
        return "phone"
    if label.startswith(("e-mail", "email")):
        return "email"
    return "reference_number"


def find_identifier_kinds(text: str) -> list[str]:
    """Return the sorted kinds of identifying detail found in text (empty if none)."""
    kinds: set[str] = set()

    if _MYKAD.search(text):
        kinds.add("mykad")
    if _PHONE.search(text):
        kinds.add("phone")
    if _EMAIL.search(text):
        kinds.add("email")

    for match in _LABELLED.finditer(text):
        value = match.group("value").strip()
        if value and value not in {"-", "—"} and not _ONLY_TOKENS.match(value):
            kinds.add(_label_kind(match.group("label")))

    return sorted(kinds)
