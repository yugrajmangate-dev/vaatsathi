# app/api/

Only `health/` exists before the build clock starts. The other route handlers are specified in `docs/PLAN.md` §3 (API contract) and are built on 5 Dec 2026 with `docs/BUILD_PROMPTS_CLAUDE_CODE.md`.

| Route | Method | Built by |
|---|---|---|
| `/api/health` | GET | pre-event (test deployment) |
| `/api/ask` | POST (JSON, base64 media) | P1 |
| `/api/speak` | POST (JSON) → `audio/wav` | P2 |

All Gemini calls happen here, server-side. The API key never reaches the browser. Every route sets `runtime = "nodejs"` and `maxDuration = 120` (Vercel Hobby limits in `docs/PLAN.md` §2a).
