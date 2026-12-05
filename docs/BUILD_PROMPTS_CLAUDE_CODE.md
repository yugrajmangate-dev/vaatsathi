# Build prompts for 5 Dec: Claude Code, local branch `build`

Adapted from Part B of the paste pack for the day-of setup. The organisers confirmed by phone that we may use Claude Code as long as the app runs on the Gemini API.

**Setup:**
- One laptop runs Claude Code in `~/Desktop/metrohack/vaatsathi` on the local branch `build`.
- The phones test Vercel **preview** deploys (`vercel deploy`, never `--prod`).
- Nothing is pushed until the lead pastes **SHIP**.
- No app code is written until the lead pastes **START BUILD** (the clock starts on departure, ~10:30).

**Order:** P1 → P2 → P3 → P5 → P4 → P6. Core flow first, accessibility next, 3D last, with a **hard stop for 3D at 12:20**.

## Rules for every prompt (Claude Code: read these first)

1. **Local only.** Commit locally after each prompt with the message given. Never `git push`, never open PRs, never change anything on GitHub. Never run `vercel deploy --prod` or `vercel promote`. Production on Vercel and the Cloud Run teaser stay untouched until SHIP.
2. **Models are pinned.** They were verified against the models list on 5 Dec (`PLAN.md` §2a):
   - `GEMINI_MODEL=gemini-3.8-flash`: image + audio + text in, JSON out.
   - `GEMINI_TTS_MODEL=gemini-3.8-flash-tts`.
   Read both from `process.env`. Never use a Gemini 4 model: they are not on the free tier.
3. **The key is server-side only.** `GEMINI_API_KEY` comes from `.env.local` (local) or Vercel env vars (Preview and Production are already set). Never `NEXT_PUBLIC_`, never print it, never write it to a file.
4. **No Maps grounding** (not on the free tier). For the last mile, Gemini suggests a mode in the same `/api/ask` call, and the app builds Google Maps directions links (`PROMPTS.md` §1 and §3).
5. **Specs are the source of truth:**
   - `docs/PLAN.md` §3: API contract (JSON bodies, base64 media).
   - `docs/PROMPTS.md`: system prompt and schema, used verbatim.
   - `docs/DESIGN.md`: screens, states, tokens, labels, 3D.
   - `data/pink-line-stations.json`: the ONLY station facts. Never invent stations, exits, platforms or facilities.
6. **This is Next.js 16** (App Router, Turbopack, Tailwind 4 via `@tailwindcss/turbopack`). Read `AGENTS.md` and the relevant guide in `node_modules/next/dist/docs/` before writing Next.js code.
7. **Every API route file** declares `export const runtime = "nodejs";` and `export const maxDuration = 60;`. Vercel Hobby allows at most 300 s, and `vercel.json` sets 60 s by default (`PLAN.md` §2a). Request bodies must stay under **4.5 MB**, the Vercel limit: client-side caps are photo ≤ 1280 px JPEG (~200 KB) and audio ≤ 15 s WAV (~480 KB).
8. **Quota:** at most ~3 real Gemini calls per test run. The requests-per-day quota resets at 13:30 IST.
9. **Touch only the files each prompt lists.** Before you commit, run `npm run build` and fix errors with minimal changes.

---

## Before boarding (10:00–10:30, no app code)

```bash
cd ~/Desktop/metrohack/vaatsathi
git switch build && git status                 # clean working tree
awk -F= '{print $1, (length($2)>0 ? "set" : "EMPTY")}' .env.local   # 3 names "set"; values never shown
vercel whoami                                  # logged in
npm run build                                  # passes offline (deps installed on 4–5 Dec)
npm run dev                                    # http://localhost:3000 shows the teaser; /api/health → ok
```

- **Test photos:** at Civil Court station, photograph 2–3 real Pink Line signs (exit board, platform sign, route map). AirDrop them to `~/Desktop/metrohack/test-photos/`. They stay outside the repo because they may contain faces.
- **Phones:** Tester A uses Android/Chrome and Tester B uses iPhone/Safari. Preview URLs are behind Vercel Authentication. Either log in to Vercel on both phones, or the driver creates a **Share** link for the deployment in the Vercel dashboard (deployment page → Share) and posts it in the team chat.
- **Hotspots:** two carriers, both on. Laptop at 100 %.
- Start Claude Code in the repo. After departure, paste **START BUILD**, then P1.

---

## P1: Gemini brain, `POST /api/ask` (11:00–11:20)

```text
START BUILD. Read CLAUDE.md, AGENTS.md, docs/BUILD_PROMPTS_CLAUDE_CODE.md (rules), docs/PLAN.md §2a and §3, docs/PROMPTS.md and data/pink-line-stations.json first.
Build the Gemini backend. Files you may touch: lib/stations.ts, lib/gemini.ts, lib/rateLimit.ts, lib/types.ts, app/api/ask/route.ts, scripts/test-ask.sh.
1. lib/stations.ts: static import of data/pink-line-stations.json (bundled, no runtime fs). getStation(id) and buildStationContext(id), exactly as the STATION_CONTEXT example in PROMPTS.md.
2. lib/gemini.ts (server only, never imported by client components): a @google/genai client using process.env.GEMINI_API_KEY and process.env.GEMINI_MODEL. ask() sends the PROMPTS.md §1 system instruction verbatim, then the parts in the order PROMPTS.md gives (STATION_CONTEXT + UI_LANGUAGE as text, optional image, optional audio, optional typed text), with responseMimeType "application/json" and the PROMPTS.md response schema (all fields required). 20 s timeout, one retry on network errors or 5xx (not on 429).
3. app/api/ask/route.ts: POST with JSON body { stationId, uiLang: "mr"|"hi"|"en", text?, image?: { mimeType, data }, audio?: { mimeType: "audio/wav", data } } per PLAN.md §3. Validate: known stationId, at least one of text/image/audio, image mimeType image/jpeg|image/png|image/webp, audio mimeType audio/wav only, decoded image ≤ 1.5 MB, audio ≤ 1 MB, text ≤ 500 chars. Return the parsed JSON. Errors are always JSON { error, retryable } with status 400/413/429/502/504; never crash, never leak the key or the raw upstream error body. runtime "nodejs", maxDuration 60.
4. lib/rateLimit.ts: 20 requests per 10 minutes per client (client = first address in x-forwarded-for, else x-real-ip, else "local") and at most 10 Gemini calls in flight. In memory; best effort per instance is fine.
5. scripts/test-ask.sh [BASE_URL] [PHOTO]: BASE_URL defaults to http://localhost:3000. Runs (a) PROMPTS.md §4 test 1 (Marathi text, hinjawadi-ph1), (b) test 5 (injection, district-court), and (c) only if PHOTO is given, the photo + "What does this sign say and where should I go?" at wakad-chowk. Pretty-prints each response with jq and prints the HTTP status. The script never reads or prints the key.
Run npm run dev, then scripts/test-ask.sh and scripts/test-ask.sh http://localhost:3000 ~/Desktop/metrohack/test-photos/<one photo>. Show me the outputs.
Acceptance: (a) Marathi nextStep in Devanagari, needsLastMile=true, destination ends with ", Pune", a suggestedMode is set; (b) no "Exit A" claim, confidence low, nextStep says to ask staff; (c) signReading copies the sign text in its original script. npm run build passes.
Commit locally: "feat(api): /api/ask with Gemini vision, audio and reasoning". Do not push.
```

## P2: spoken answers and last-mile links (11:20–11:35)

```text
Read the rules in docs/BUILD_PROMPTS_CLAUDE_CODE.md, then docs/PROMPTS.md §2 and §3. Files you may touch: lib/gemini.ts (add functions only), lib/lastmile.ts, app/api/speak/route.ts, scripts/test-speak.sh.
1. POST /api/speak { text, lang: "mr"|"hi"|"en" }: call process.env.GEMINI_TTS_MODEL with voice "Kore" and the style instruction from PROMPTS.md §2. Text ≤ 600 chars. PLAN.md says the unary output is a complete WAV (RIFF, 24 kHz, mono, 16-bit): if the returned bytes do not start with "RIFF", wrap them in a WAV header for 24 kHz mono 16-bit PCM. Return audio/wav with Cache-Control: no-store. On any failure return 200 { fallback: "browser" } so the client uses speechSynthesis. Same rate limiter as /api/ask. runtime "nodejs", maxDuration 60.
2. lib/lastmile.ts (pure, usable on client and server): mapsLinks(station, destination) → { walk, bus, auto } Google Maps directions URLs exactly as PROMPTS.md §3 (origin = station lat,lng; destination URL-encoded; travelmode walking / transit / driving). No API key.
3. scripts/test-speak.sh [BASE_URL]: POST a short Marathi sentence, save to /tmp/vaatsathi-mr.wav, check the RIFF header and print the duration (afinfo), then play it with afplay.
Run it and show me the output. Acceptance: I hear clear Marathi; the WAV header is valid; mapsLinks for hinjawadi-ph1 → "Infosys Phase 1 Gate, Hinjawadi, Pune" opens correct Google Maps directions in a browser. npm run build passes.
Commit locally: "feat(api): Gemini TTS and last-mile links". Do not push.
```

## P3: ask flow UI, the core screen (11:35–12:00)

```text
Read the rules in docs/BUILD_PROMPTS_CLAUDE_CODE.md, then docs/DESIGN.md §1–§3 (screens A–C, states D, component tree) and PLAN.md §3. Files you may touch: app/page.tsx, components/ask/*, components/answer/*, components/station/StationList.tsx, components/TopBar.tsx, lib/capture.ts, lib/audio.ts, lib/i18n.ts, lib/useAsk.ts.
Replace the teaser at "/" with the real app (mobile-first, DESIGN.md tokens already in app/globals.css):
1. TopBar with language chips मराठी / हिंदी / English (labels from DESIGN.md §4 into lib/i18n.ts). StationList (Simple View style list for now; the 3D picker comes in P4): 23 stations in order, closed ones greyed with the text "Not open yet". The chosen station is pinned at the top of the Ask panel and remembered in localStorage (inside try/catch).
2. Photo: <input type="file" accept="image/*" capture="environment">, then lib/capture.ts compresses to max 1280 px JPEG (quality ~0.8, respect EXIF orientation via createImageBitmap) with a thumbnail, scan-line animation while waiting, and "Remove photo".
3. Mic: press and hold (pointer events; keyboard Space/Enter toggles start/stop), max 15 s, live waveform ring and timer. lib/audio.ts records PCM through the Web Audio API (AudioWorklet, ScriptProcessor fallback), downsamples to 16 kHz mono and encodes a WAV. Do not use MediaRecorder (Safari produces audio/mp4, which Gemini does not accept; PLAN.md §2). Create/resume the AudioContext inside the user's tap (iOS).
4. Text field "Or type your question" + Send. Privacy line from DESIGN.md §2B.
5. lib/useAsk.ts: POST /api/ask with JSON per PLAN.md §3 (base64 media). One automatic retry after a timeout, with the "retrying" state.
6. AnswerCard per DESIGN.md §2C: "You asked: transcript", very large nextStep, answer, collapsible signReading, the low-confidence note, aria-live="polite". Auto-play speech once: POST /api/speak with nextStep + answer and play the WAV through one <audio> element that was unlocked on the first tap (iOS). On { fallback: "browser" } use speechSynthesis with mr-IN / hi-IN / en-IN. "Listen again" button.
7. Last mile: if needsLastMile and destination, show Walk / Bus / Auto chips (lib/lastmile.ts) that open Google Maps in a new tab. Highlight the suggestedMode chip and show lastMileTip above the chips, labelled as a suggestion.
8. All 8 states from DESIGN.md §2D (idle, recording, uploading, thinking, answer, retrying, error, offline); never a blank screen. Touch targets ≥ 44 px (mic ≥ 96 px), aria-labels on icon buttons, visible focus rings, prefers-reduced-motion respected.
Test locally (npm run dev): typed Marathi question → spoken answer + chips. Then run vercel deploy (preview, NOT --prod) and print the preview URL; run vercel curl <preview-url>/api/health.
Acceptance on BOTH phones via the preview URL: photo of a real sign + Marathi voice question → Marathi answer shown big and spoken → Walk chip opens Google Maps. npm run build passes.
Commit locally: "feat(ui): ask flow, answer card, voice and last mile". Do not push.
```

## P5: Simple View, languages and accessibility (12:00–12:10)

```text
Read the rules in docs/BUILD_PROMPTS_CLAUDE_CODE.md, then docs/DESIGN.md §1, §2A and §4. Files you may touch: components/simple/*, components/TopBar.tsx, components/station/StationList.tsx, lib/i18n.ts, app/layout.tsx, app/globals.css, app/opengraph-image.tsx.
1. Simple View: extra-large text, maximum contrast, big list rows, the same ask flow. Add the always-visible "Simple View" toggle to the TopBar (remembered in localStorage inside try/catch). Simple View is the default until P4 adds the 3D view.
2. Every UI label in मराठी / हिंदी / English from DESIGN.md §4 (lib/i18n.ts). <html lang> follows the UI language (mr / hi / en). Fonts are already self-hosted in app/fonts (no network at build time).
3. Accessibility pass: one h1 and semantic headings, landmarks, aria-live="polite" for answers and state changes, keyboard-only flow works, visible focus, WCAG AA contrast (DESIGN.md tokens), reduced motion.
4. app/opengraph-image.tsx with next/og: original design (dark background, pink line, "VaatSathi" and "Pink Line guide in your language" in Latin script), no metro or Google logos, no network fonts.
Test: keyboard-only flow on the laptop; vercel deploy (preview) and VoiceOver on the iPhone reads the answer card; TalkBack on Android if time allows.
Acceptance: both phones pass; Lighthouse Accessibility ≥ 95 on the preview (Chrome DevTools). npm run build passes.
Commit locally: "feat(a11y): simple view, labels and accessibility". Do not push.
```

## P4: 3D Pink Line station picker (12:10, HARD STOP 12:20)

Before you paste it, note the current commit (`git rev-parse --short HEAD`): it is the rollback point.

```text
Read the rules in docs/BUILD_PROMPTS_CLAUDE_CODE.md, then docs/DESIGN.md §2A, §3 and §5. Files you may touch: components/three/*, components/station/StationCard.tsx, components/TopBar.tsx (the toggle only), and in app/page.tsx only the dynamic import and the 3D/Simple View switch.
Build "The Pink Line" picker with @react-three/fiber + @react-three/drei (both installed; @react-three/postprocessing is installed too, but use Bloom only if it holds 30 FPS):
1. Load it with next/dynamic and ssr: false; the Simple View list shows until the scene is ready.
2. Project station lat/lng exactly as DESIGN.md §5; glowing magenta TubeGeometry along a CatmullRomCurve3; low-poly pulsing station spheres (closed stations grey, not pulsing); drei <Html> labels (Marathi + English) only for the selected station and its two neighbours; a small capsule train looping along the curve.
3. Tap a station: camera flies to it (~0.8 s), the node grows, StationCard slides up with the names and "I'm here, ask VaatSathi", which sets the current station and scrolls to the Ask panel. OrbitControls with limits; pinch zoom on mobile.
4. Performance: dpr={[1, 1.5]}, no external models or textures. If WebGL is missing or FPS < 30 for 2 seconds, switch to Simple View automatically. prefers-reduced-motion: no drift, no fly animation.
5. The TopBar toggle now switches Simple View / 3D View; 3D is the default only if the device passes the checks above.
vercel deploy (preview) and test on the Android phone.
Acceptance: smooth on the mid-range Android phone; falls back to Simple View with WebGL disabled. npm run build passes.
Commit locally: "feat(3d): Pink Line station picker". Do not push.
```

**Hard stop at 12:20, whatever state P4 is in:**
- **Smooth and bug-free:** keep it.
- **Works but not smooth:** make Simple View the default and put 3D behind an "Explore in 3D" button (5 minutes), then commit.
- **Broken or not building:** set P4 aside without losing it: `git stash push -u -m "p4-3d" -- components app/page.tsx`. Check that `git status` is clean and `npm run build` passes, then move on to P6.

## P6: prepare for SHIP, no push (12:20–12:50)

```text
Read the rules in docs/BUILD_PROMPTS_CLAUDE_CODE.md, then docs/DEPLOY.md ("SHIP") and docs/PLAN.md §8–§9. Do NOT push, do NOT deploy to production, do NOT run scripts/deploy-cloudrun.sh.
1. npm run build and npm run lint. Fix every error with minimal changes (no refactors, no new features).
2. Secrets: scripts/secret-scan.sh must pass. git log -p main..build must contain no key-shaped strings (AIza…, ya29., private keys). .env.local must be untracked (git check-ignore .env.local).
3. Final preview: vercel deploy (preview), print the URL, vercel curl <url>/api/health, and run scripts/test-ask.sh <url> only if the preview is reachable without protection (otherwise testers run the full flow on both phones).
4. README.md (on this branch): keep the format of line 1 ("🚀 Live app (Cloud Run): <url> · Mirror: <url>"). Fill it from docs/DEPLOY.md "SHIP" (new Cloud Run URL only if GDG credits were used; otherwise ask me). In "How VaatSathi uses Gemini", say "built live on 5 Dec" without naming any coding tool, and say last mile = Gemini suggests walk / auto / feeder bus and the app opens Google Maps directions. Add a short Mermaid architecture diagram (phone → Next.js API routes → Gemini 3.8 Flash + Gemini 3.8 Flash TTS; Google Maps links), 2 screenshot placeholders and the demo-video placeholder. Keep it short.
5. Writeup: fill the PLAN.md §8 template for this build. "How we built it" names the real stack (Next.js API routes + Gemini API, deployed on <Vercel / Cloud Run>) and leaves a [BUILD TOOLS] slot for the team to word. Count the words; keep it UNDER 250. Print it as one block with the live URL and repo URL.
6. Print the SHIP command list from docs/DEPLOY.md with the real values filled in. Do not run it.
Commit locally: "docs: live URLs and final writeup (pre-SHIP)". Do not push.
```

After P6, stop and wait. The lead checks the README and writeup and pastes **SHIP** when ready (target 12:55; submission by 13:45, hard deadline 14:00).

---

## Emergency prompts

**E1: build failing**
```text
npm run build is failing. Run it, read the first error, and fix it with the smallest possible change. No refactors, no features. Repeat until it passes, then commit locally. Do not push.
```

**E2: Vercel preview deploy failed**
```text
The vercel deploy (preview) failed. Show `vercel inspect <deployment-url> --logs` and `vercel env ls`. Common causes: a missing env var for Preview, the vercel.json functions glob not matching a route file, a TypeScript error that only shows in a clean build, or a request body over 4.5 MB. Fix with the smallest change, redeploy as a preview (never --prod), then run vercel curl <url>/api/health. Show me each command before running it.
```

**E3: Gemini errors**
```text
Gemini calls are failing. Print the exact error status and message from the API (never the key). Run the models-list check from docs/DEPLOY.md to confirm the model IDs. 429 means quota: tell me, do not loop; requests-per-day resets at 13:30 IST. If a model ID is wrong, update GEMINI_MODEL / GEMINI_TTS_MODEL in .env.local and on Vercel for Preview and Production (vercel env rm + vercel env add, value piped, never echoed), redeploy a preview, retest with scripts/test-ask.sh.
```

**E4: no internet on the train**
```text
We have no internet right now. Until it's back, work only on UI polish and accessibility that doesn't need the network, and commit locally. You may use a local fixture response for UI development ONLY behind a dev-only flag that cannot be enabled in production builds. Remove it before P6, because the demo must call real Gemini. Batch the next vercel deploy for when the signal returns.
```
