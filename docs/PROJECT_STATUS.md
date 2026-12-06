# Project status

_Last updated: Sat 5 Dec 2026, 16:10 IST._

## Live (6 Dec)
- **App:** https://vaatsathi-x007.vercel.app. Vercel Hobby (free): static `public/` plus `api/server.mjs`, which wraps the `server.mjs` handler. Env vars: `GEMINI_API_KEY` (Default Gemini Project key), `GEMINI_MODEL`, `GEMINI_TTS_MODEL`, `NODEJS_HELPERS=0`.
- **Cloud Run** (`gdp-event-acst5j`): paused. The GDG credit ended 5 Dec 23:47 and billing is off. Restart with `PROJECT=gdp-event-acst5j SKIP_SETUP=1 scripts/deploy-cloudrun.sh` once billing is back.
- **AI Studio teaser** (pre-event test deployment): https://vaatsathi-77383900431.asia-south1.run.app, still up.

## Built
- **App base:** a teammate's VaatSathi 3.0 (MIT), merged twice, the second time with his themes, icons, home animation and heatmap.
- **Ours:**
  - Gemini model setup and timeouts.
  - Live location with automatic station and line detection.
  - Camera capture, and the spoken next step.
  - "You are at" board, Google Maps embeds, ticket links and history.
  - Pink Line 3D.
  - Labelled demo crowd data.
  - Review fixes.
- **Tests:** 12 Node tests pass; secret scan clean.

## Known issues
- `gemini-3.8-flash` is slow or overloaded on 5 Dec: answers in 2–27 s, with some timeouts. The server retries once (40 s + 35 s). The free-tier quota is 20 requests/day per model; the event project is still on the free tier.
- **Crowd heatmap:** demo data only. No public live crowd feed exists for Pune Metro.
- **Laptops** without Wi-Fi location cannot detect the station; phones work.
- **Naming:** the app shows "VaatSarthi 3.0" (teammate's branding); registration and README say VaatSathi.
- **Translations:** Marathi/Hindi labels and Hindi station names need a native-speaker check. Metro Hub 3.0 text is mostly English.
