# Project status

_Last updated: Sat 5 Dec 2026, 16:10 IST._

## Live
- **Cloud Run (the app):** https://vaatsathi-785491220359.asia-south1.run.app. Project `gdp-event-acst5j` (GDG event credit; temporary billing closes 5 Dec 23:47), service `vaatsathi`, `asia-south1`.
- **Mirror:** https://vaatsathi-x007.vercel.app redirects to Cloud Run (`vercel.json`).
- **Required pre-event Cloud Run test deployment** (AI Studio teaser): https://vaatsathi-77383900431.asia-south1.run.app. Kept as is.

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
