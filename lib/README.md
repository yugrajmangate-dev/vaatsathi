# lib/

Empty until the build clock starts (5 Dec 2026). Server-only modules must never be imported from client components.

| File | Built by | Notes |
|---|---|---|
| `lib/gemini.ts` | P1, P2 | `@google/genai` client; reads `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_TTS_MODEL` (server only) |
| `lib/rateLimit.ts` | P1 | In-memory, 20 requests / 10 min per client (first `x-forwarded-for`), 10 in flight |
| `lib/stations.ts` | P1 | Static `import` of `data/pink-line-stations.json` (bundled; no runtime `fs` reads) |
| `lib/types.ts` | P1 | Shared request/response types (`docs/PROMPTS.md` schema) |
| `lib/lastmile.ts` | P2 | Google Maps directions links (walk / bus / auto); no key |
| `lib/capture.ts` | P3 | Client-side JPEG compression, max 1280 px |
| `lib/audio.ts` | P3 | Web Audio recording → 16 kHz mono WAV (no MediaRecorder; `docs/PLAN.md` §2) |
| `lib/i18n.ts` | P3, P5 | मराठी / हिंदी / English labels from `docs/DESIGN.md` §4 |
| `lib/useAsk.ts` | P3 | Client hook: `/api/ask` call, retry, states |
