# lib/

Empty until build day (5 Dec 2026). Server-only modules must never be imported from client components.

| File | Module | Built by | Notes |
|---|---|---|---|
| `lib/gemini.ts` | M1 Gemini backend | P1, P2 | `@google/genai` client; reads `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_TTS_MODEL` (server only) |
| `lib/rateLimit.ts` | M1 | P1 | In-memory per-IP limit, 20 requests / 10 min |
| `lib/stations.ts` | M1 | P1 | Static `import` of `data/pink-line-stations.json` (bundled; no runtime `fs` reads) |
| `lib/capture.ts` | M2 Capture + voice | P3 | Client-side JPEG compression, max 1280 px |
| `lib/audio.ts` | M2 | P3 | MediaRecorder MIME choice per `PLAN.md` |
| `lib/i18n.ts` | M3 UI | P3, P5 | मराठी / हिंदी / English labels from `docs/DESIGN.md` |
