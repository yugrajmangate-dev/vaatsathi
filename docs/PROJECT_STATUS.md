# Project status

_Last updated: Sun 6 Dec 2026._

## Live (6 Dec)
- **App:** https://vaatsathi-x007.vercel.app. Vercel Hobby (free): static `public/` plus `api/server.mjs`, which wraps the `server.mjs` handler. Env vars: `GEMINI_API_KEY` (Default Gemini Project key), `GEMINI_MODEL`, `GEMINI_TTS_MODEL`, `NODEJS_HELPERS=0`.
- **Cloud Run** (`gdp-event-acst5j`): paused. The GDG credit ended 5 Dec 23:47 and billing is off. Restart with `PROJECT=gdp-event-acst5j SKIP_SETUP=1 scripts/deploy-cloudrun.sh` once billing is back.
- **AI Studio teaser** (pre-event test deployment): https://vaatsathi-77383900431.asia-south1.run.app, still up.
- **Pink Line 3D showcase** (separate React + three.js project): https://pune-metro-pink-line.vercel.app.
- **All hackathon links:** README → "Links and URLs".

## Verified on the live Vercel app (6 Dec)
- `/api/health`: `live: true`, platform `vercel`, revision `25c0e16`.
- Typed question (`/api/assist`): 200 in 5.3 s; declines to invent a platform number.
- Chat in Marathi (`/api/chat`): 200, correct route reply in Marathi.
- Spoken answer (`/api/speech`, Gemini TTS): 200 in 3.5 s, 24 kHz mono WAV.
- Voice question (`/api/assist` with a WAV recording): 200 in 26.5 s; transcript matched the spoken question word for word.
- Not checked: a real photo of a sign.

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
- **Voice questions are slow:** 26.5 s on the live app versus about 5 s for the same question typed (6 Dec).
- **Rate limiting is per server instance** (in memory). On Vercel each warm function keeps its own count, so a determined caller could exceed 48 requests/min. The Gemini key is on the free tier, so abuse can only use up the daily quota, not cost money. A shared limiter needs a store such as Upstash Redis (a sign-in).
- **Crowd heatmap:** demo data only. No public live crowd feed exists for Pune Metro.
- **Laptops** without Wi-Fi location cannot detect the station; phones work.
- **Naming:** the app shows "VaatSarthi 3.0" (teammate's branding); registration and README say VaatSathi.
- **Translations:** Marathi/Hindi labels and Hindi station names need a native-speaker check. Metro Hub 3.0 text is mostly English.

## 7 Dec: mobile 3D and full audit
- **3D on phones:**
  - Controls form a compact bar under the header.
  - The station card has a close button and replaces the strip while open; the chat button moves above the strip.
  - Tour and Ride show "Stop …" while running.
  - Strip dots are evenly spaced when too tight to tap.
  - "Whole network" fits portrait screens (east-side view, fog follows zoom).
  - Checked at 390×844 (EN and MR), 820×1100 and desktop.
- **Security:**
  - Frame, permissions and nosniff headers on every page (handler and `vercel.json`).
  - The rate-limit key comes from the platform's own client-IP header, so a forged `X-Forwarded-For` no longer resets the count.
  - Checks: 403 for a foreign or malformed Origin, 415 for the wrong type, 413 for a large body, 400 for bad JSON or an unknown station, 404 for path traversal.
  - Secret scan and history clean.
- **Frontend:**
  - Chat times out after 115 s; its voice falls back to the device voice after 25 s.
  - Large photos are re-encoded under Vercel's 4.5 MB request limit.
  - Ticket links go to the official Pune Metro app on Google Play and the App Store.
- **Tests:** 12/12 pass. No horizontal overflow in any of the 17 sections at 390 px. Live chat answer correct (District Court → Swargate, Purple Line, 3 stops).
- **Real-phone follow-up (7 Dec):**
  - The camera no longer pulls back to a station every frame; it flies there once, and any drag or pinch takes over.
  - "Whole network" is a 1.4 s glide instead of the 4.5 s fly-in that blocked input.
  - The station picker uses 16 px text, so iPhones no longer zoom the page.
  - Buttons tap instantly (`touch-action: manipulation`).
  - Phones render lighter: pixel ratio 1.25, glow at half resolution, glow off if still slow.
- **Ride on phones (7 Dec):** in portrait the chase camera looked down through the nearest solid station roof, so the train was hidden. Now, while riding on a portrait screen only:
  - the camera uses a wider lens (62° instead of 42°);
  - station roofs within reach of the train fade to glass;
  - only labels near the train show.
  Desktop riding is unchanged. Checked at 360×640 (Pink and Purple) and 1150×700.
