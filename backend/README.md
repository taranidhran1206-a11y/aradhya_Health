# Aradhya Health backend

A small FastAPI service that explains lab reports. It only ever receives text that was
de-identified on the phone first.

## Run it

Needs [uv](https://docs.astral.sh/uv/).

```sh
uv sync
uv run uvicorn app.main:app --reload
```

The API is at http://localhost:8000, with interactive docs at http://localhost:8000/docs.

```sh
uv run pytest            # tests
uv run ruff check .      # lint
uv run ruff format .     # format
```

## Endpoints

| Method | Path                  | What it does                                                    |
| ------ | --------------------- | --------------------------------------------------------------- |
| GET    | `/health`             | Liveness check the app uses.                                    |
| POST   | `/v1/reports/explain` | `{ "text": "..." }` in, results with plain-words explanations out. |

`/v1/reports/explain` refuses (422) any text that still looks like it identifies someone: a
MyKad or phone number, an email address, or a filled-in field such as `Patient:` or
`Address:`. The refusal says what kind of detail it found, never the detail itself.

## Layout

```
app/
  main.py               app setup, CORS, routers
  config.py             settings from ARADHYA_* environment variables
  schemas.py            request and response models
  routers/              health and reports endpoints
  services/
    identifiers.py      safety net: spots personal details that slipped through
    lab_parser.py       reads "Haemoglobin 11.2 L 12.0-15.5 g/dL"-style lines
    explainer.py        Explainer seam; RuleBasedExplainer until the language model is in
tests/
```

## Rules for this service

- Never log request bodies. They're health data, even when de-identified.
- Only compare a result with the healthy range printed on the report. Never make one up.
- `services/identifiers.py` and the app's `frontend/src/lib/deid.ts` use the same patterns.
  Change them together.
