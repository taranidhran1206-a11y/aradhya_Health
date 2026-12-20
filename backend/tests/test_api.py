import pytest
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)

# The made-up full blood count from the concept screens, after the app has removed
# the personal details.
FBC = """\
KLINIK KESIHATAN · LAB REPORT        12/12/2026
Patient: [NAME]
IC no: [MYKAD]
Age / sex: 34 F
Tel: [PHONE]
Address: [ADDRESS]
Lab ref: [REF NO]

Test            Result   Range
Haemoglobin     11.2 L   12.0-15.5 g/dL
MCV             76 L     80-100 fL
White cells     6.8      4.0-11.0 x10^9/L
Platelets       265      150-400 x10^9/L
"""


def test_health() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_explains_full_blood_count() -> None:
    response = client.post("/v1/reports/explain", json={"text": FBC})
    assert response.status_code == 200, response.text
    body = response.json()

    assert body["engine"] == "rules"
    by_name = {r["name"]: r for r in body["results"]}
    assert list(by_name) == ["Haemoglobin", "Red cell size (MCV)", "White cells", "Platelets"]

    hb = by_name["Haemoglobin"]
    assert (hb["value"], hb["unit"], hb["range_low"], hb["range_high"]) == (11.2, "g/dL", 12, 15.5)
    assert hb["status"] == "low"
    assert by_name["Red cell size (MCV)"]["status"] == "low"
    assert by_name["White cells"]["status"] == "normal"
    assert by_name["Platelets"]["status"] == "normal"

    assert body["summary"].startswith("2 of 4 results are outside the healthy range")
    assert len(body["questions_for_doctor"]) == 3
    assert "999" in body["disclaimer"]


@pytest.mark.parametrize(
    ("text", "kind"),
    [
        ("IC: 900101-14-5678\nHaemoglobin 11.2 12.0-15.5 g/dL", "mykad"),
        ("Call 012-345 6789 for results", "phone"),
        ("Clinic line 03-1234 5678", "phone"),
        ("Clinic line +60 3-1234 5678", "phone"),
        ("WhatsApp +60123456789", "phone"),
        ("Contact siti@example.com", "email"),
        ("Patient: Siti binti Ahmad", "name"),
        ("Address   12 Jalan Mawar, Ipoh", "address"),
        ("DOB: 01/01/1990", "date_of_birth"),
        ("Lab ref: KK-2026-118", "reference_number"),
    ],
)
def test_refuses_text_with_personal_details(text: str, kind: str) -> None:
    response = client.post("/v1/reports/explain", json={"text": text})
    assert response.status_code == 422
    detail = response.json()["detail"]
    assert kind in detail["kinds"]
    # The refusal names the kind of detail, never the detail itself.
    assert text.split()[-1] not in response.text


def test_ranges_and_numbers_are_not_mistaken_for_phone_numbers() -> None:
    text = "Platelets 265 150-400 x10^9/L\nCreatinine 0.9 0.6-1.2 mg/dL\nDate: 05-12-2026"
    response = client.post("/v1/reports/explain", json={"text": text})
    assert response.status_code == 200, response.text


def test_rejects_empty_text() -> None:
    assert client.post("/v1/reports/explain", json={"text": ""}).status_code == 422
