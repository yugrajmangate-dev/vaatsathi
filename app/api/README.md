# app/api/

Only `health/` exists before the event (it is part of the required Cloud Run test deployment).
The other route handlers are specified in `PLAN.md` (API contract) and are built on 5 Dec 2026.

| Route | Method | Module | Built by |
|---|---|---|---|
| `/api/health` | GET | M4 Ship | pre-event (test deployment) |
| `/api/ask` | POST (multipart) | M1 Gemini backend | P1 |
| `/api/lastmile` | POST (JSON) | M1 | P2 |
| `/api/speak` | POST (JSON) | M2 Capture + voice | P2 |

All Gemini calls happen here, server-side. The API key never reaches the browser.
