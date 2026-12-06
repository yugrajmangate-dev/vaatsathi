# Technical notes and decisions

Newest first. Each entry: decision, why, and how to undo if needed.

## 5 Dec 2026 (afternoon): tickets, history, live location, camera, richer 3D (branch `mitra-base`)

- **Tickets:** VaatSathi does not sell tickets or take payments. It links to the official channels reported by Punekar News and Free Press Journal (Nov 2026): WhatsApp QR booking (+91 94201 01990, Line 3 and Lines 1 & 2), the Pune Metro app (store search links), and counters / TVMs / NCMC. To verify in the official app.
- **History:** `public/history.mjs` + `hub-extras.mjs`. Local-only activity log (max 300 entries): stations, auto-detection, questions and answers, photos (no image data), commutes, tickets, 3D, language, navigation. Filter, CSV export and clear. Nothing is sent to the server.
- **Live location:** `public/locate.mjs` (coarse fix, then watchPosition refinement). Auto-detect selects the station and line when within 330 m; a manual pick wins for 10 minutes.
- **Camera:** getUserMedia viewfinder dialog next to "Add a photo".
- **3D:** UnrealBloom (vendored three addons under `public/vendor/addons`, served by a locked-down route), fly-in, station light beams, street traffic, ride-the-train chase camera.
- **Service worker:** cache bumped to v3.2.0 so returning phones get the new files.

## 5 Dec 2026 (12:15): teammate's app becomes the base (local branch `mitra-base`)

- **Decision (lead):** use https://github.com/Mitra-2004/vaatsathi (MIT since `784eb8a`; latest `55dc243`) as the app base. Our work is added on top of it. The lead accepts the commit-time risk; GDG said it is allowed.
- **Replaced:** the Next.js app from `build` (still on branch `build`). docs/, data/, scripts/secret-scan.sh, .githooks, vercel.json and the deploy script are kept.
- **Our additions to his code:**
  - Model defaults `gemini-3.8-flash` (his `gemini-3.5-flash-lite` / `gemini-4-hydrogen` return 404 for our key).
  - Upstream timeout 90 s (was 22 s).
  - `/line-3d`: the night viaduct in vanilla three.js (vendored, MIT), linked from his sidebar and hero.
  - Our verified station JSON served for 3D.
  - Private docs excluded from Docker/gcloud uploads.
- **Tests:** his 12 tests pass.

## 5 Dec 2026 (build): Gemini free-tier limits found during P1

- **Quota:** the free tier allows **20 requests/day per model** for `gemini-3.8-flash` (`GenerateRequestsPerDayPerProjectPerModel-FreeTier`, quotaValue 20). It resets at 13:30 IST. Our own tests used it up by ~10:45.
- **Latency:** 3–30 s per call, with intermittent 503 "high demand" and empty 404s. Other listed models (3.5/3.7/flash-latest) return 404 for this key.
- **Server fix:** `thinkingLevel: LOW`, retry transient errors up to 3 attempts within a 52 s deadline, never retry real quota errors.
- **TTS:** goes through REST directly, because the SDK's `speechConfig` was rejected ("Unknown name speechConfig"). The output is a 24 kHz mono WAV; ~5 s of Marathi was verified.
- **Dev-only fixture:** `?fixture=1` in `next dev` only, so UI work continues without quota. Verified absent from the production bundle.

## 5 Dec 2026 (early morning): day-of setup, Next.js + Claude Code, local branch `build`

- **Decision:** build a Next.js app with Claude Code instead of AI Studio Build mode. The organisers confirmed by phone that Claude Code is allowed as long as the app runs on the Gemini API.
- **Why:** faster iterations than AI Studio's 3–6 min per prompt, full control of the code, and the scaffold already existed.
- **Scaffold:** restored from `fd0b9a1`, `cd2721b` and `b956f51` (Next.js 16.5, React 19.3, Tailwind 4.3, three / R3F / drei / framer-motion / @google/genai, Dockerfile, deploy and smoke scripts). `npm ci` installed 449 packages. `npm run build` passes, so nothing needs downloading on the train.
- **Local only until SHIP:** commits stay on `build`; GitHub, Vercel production and the Cloud Run teaser are untouched. `vercel.json` on `build` drops the redirect and sets `framework: nextjs` + `maxDuration: 60`. Merging it at SHIP turns `vaatsathi-x007.vercel.app` into the real app.
- **`.vercelignore` added:** `vercel deploy` uploads local files and does not read `.gitignore`, so `.env*`, `docs/PRIVATE_NOTES.md` and `docs/PASTE_PACK.md` are excluded explicitly. `docs/PRIVATE_NOTES.md` was also added to `.dockerignore` and `.gcloudignore`.
- **Last mile:** Gemini now suggests the mode (`suggestedMode`, `lastMileTip`) in the same `/api/ask` call, so there is no extra quota. Google Maps links give the real route, and there is still no Maps grounding (not on the free tier).
- **Audio:** always a 16 kHz mono WAV from the Web Audio API, never MediaRecorder (Safari's audio/mp4 is not an accepted Gemini input).
- **Cloud Run deploy script:** rewritten for a new project billed to GDG credits. It requires PROJECT explicitly, checks billing, puts the key in Secret Manager through a pipe and grants `roles/run.builder`. Prepared, not run.
- **Open risk:** the submission asks for a live Cloud Run URL. Without credits, the real app is only on Vercel (see `DEPLOY.md` §4).
- **Undo:** `git switch main` (the branch is local; `main` is unchanged).

## 4 Dec 2026 (night): findings from the AI Studio test

- **Starter tier eligibility:** our first account is not eligible (the panel offered only "Set up billing"). Per the docs, Workspace accounts and accounts with prior paid billing are excluded. Publish from an eligible teammate's personal account; that account also drives the 5 Dec build.
- **AI Studio's Build agent (Gemini 4 Neon) over-delivers:** asked for a "single-page teaser", it added a language switcher, a clickable station explorer and **invented station names** ("Megapolis Circle", "Wipro Circle", "Balewadi Stadium", "Civil Court" as codes P01–P23). Lesson for 5 Dec: give it the station JSON and say "never invent stations"; review every generation before publishing.
- **Timing:** first generation ~5 min, a follow-up edit ~2 min. Budget 3–6 min per build prompt.
- **Generated stack:** Vite + React + TypeScript; the template also ships Express and `@google/genai`.
- **Code export:** GitHub sync needs a GitHub sign-in inside AI Studio; we plan the ZIP export into `app/` instead.
- **Station data:** PMRDA and Pune Metro sites did not expose a Line 3 station list; Wikidata (CC0) has all 23 stations with coordinates, adjacency and status. Marathi names come from Wikipedia; Hindi names are unverified transliterations.

## 4 Dec 2026 (late): switch to the ₹0 plan (build in Google AI Studio)

- **Decision:** build the app on 5 Dec in Google AI Studio Build mode and publish from AI Studio to Cloud Run on the free Starter tier. No Google Cloud billing and no gcloud.
- **Why:** zero cost, and it matches the event's required tech ("Google AI Studio or Antigravity, Gemini at the core, deploy on Cloud Run") exactly.
- **Consequences:**
  - The self-managed Next.js + Dockerfile + Cloud Build pipeline was removed before the first push. It is still in git history (commits `fd0b9a1`–`00596c5`) if we ever need it.
  - This repo now holds docs, specs, prompts, station data, the Vercel redirect and the secret scan. On 5 Dec the AI Studio app code is exported here.
  - Vercel no longer hosts an app. `vercel.json` redirects every path to the Cloud Run URL, so the mirror link never 404s and needs no secrets.
  - Grounding with Google Maps is not used: it is not available on the free tier. Last mile = a Google Maps directions link built from the station's coordinates and the destination.
- **Undo:** restore the scaffold with `git checkout 00596c5 -- .`, then follow the old Cloud Run steps in the history of `docs/DEPLOY.md`.

## 4 Dec 2026: pre-event setup (Next.js scaffold, now superseded)

These applied to the removed Next.js scaffold and are kept for the record:
- Node 26 (Active LTS) in Docker; Node 20 is end-of-life. `@google/genai` 3.7 needs Node ≥ 22.
- Cache Components left off. Fonts self-hosted so builds work offline.
- `.gcloudignore` / `.dockerignore` kept `node_modules` and `.env*` out of uploads and images.
- Vercel Functions cap request bodies at 4.5 MB. Irrelevant now that Vercel only redirects.

## Still applies

- **Secrets:** `.env*` is gitignored. `scripts/secret-scan.sh` + `.githooks/pre-push` block pushes containing Google/GitHub/Anthropic keys, PEM keys, service-account JSON or tracked `.env` files. Tested: clean history passes, a planted key-shaped string and a tracked `.env` file both fail. Enable per clone: `git config core.hooksPath .githooks`.
- **Git identity** for this repo is set locally to the GitHub noreply address (`195638141+yugrajmangate-dev@users.noreply.github.com`), matching earlier public repos, so no personal email appears in public history.
- **No copied third-party app code.** Reference material from other repos is used only as facts and ideas, re-verified against the original public sources, with attribution for open data.

## 7 Dec: audit decisions
- **Client IP for rate limiting:**
  - On Vercel use `x-vercel-forwarded-for` / `x-real-ip`; Vercel sets these and drops client-supplied values.
  - On Cloud Run (`K_SERVICE` set) use the **last** `X-Forwarded-For` entry; Google's front end appends the real client, so the first entry is forgeable.
  - Locally, trust no header.
- **Security headers:** static files on Vercel never reach `server.mjs`, so the headers live in both the handler and `vercel.json`. No full CSP: Maps embeds, injected chat styles and inline styles would need a long allowlist, so only `frame-ancestors 'self'` is set.
- **Portrait 3D:** the overview camera looks from the east so the west–east network runs top to bottom. Fog near/far scales with camera distance so the far view isn't swallowed by fog.
