# VaatSathi: plan for the 2-hour build (5 Dec 2026)

**One line:** VaatSathi (वाटसाथी, "companion for the way") lets a first-time, elderly, low-literacy or visually impaired rider on Pune Metro's Pink Line photograph a sign, ask by voice in Marathi, Hindi or English, and hear **one clear next step**, plus a Google Maps link for the last mile.

Built live on 5 Dec 2026 with the **Gemini API** (Next.js app; models and key from **Google AI Studio**). Deploy: **Vercel** (`vaatsathi-x007`), plus **Google Cloud Run** if GDG's Google Cloud credits arrive.

> **5 Dec change (supersedes the AI Studio build path in this file):** the organisers confirmed by phone that we may use Claude Code as long as the app runs on the Gemini API. We build a Next.js app on the **local** branch `build` with the prompts in `docs/BUILD_PROMPTS_CLAUDE_CODE.md`, test with Vercel CLI **preview** deploys, and push nothing until the lead says **SHIP**. Setup only until **START BUILD** (clock starts on departure, ~10:30).
>
> **Untouched until SHIP:** GitHub (`main` + tag `pre-event-setup`), Vercel production (still redirects to Cloud Run), and the AI Studio teaser on Cloud Run (https://vaatsathi-77383900431.asia-south1.run.app, app "VaatSathi" on the publishing account, see private notes). Do not republish or create AI Studio apps. Cloud Run for the real app only with GDG credits (`scripts/deploy-cloudrun.sh`, `DEPLOY.md`).

---

## 1. Event facts and rules (source: https://luma.com/p0js3216)

- **Build with Gemini: Pune Metro Edition**, GDG Pune (DevFest Pune 2026), Sat 5 Dec 2026.
  - 09:00–10:00 check-in at Civil Court (District Court) Metro Station (ID required) · 10:30 boarding, clock starts on departure.
  - **11:00–13:00 build sprint on a moving Pink Line train** (Civil Court ↔ Maan/Hinjawadi).
  - 13:00–13:15 walk to Metro Bhavan · 13:15–14:00 lunch · 14:00–16:00 presentations and judging · 16:00–17:00 winners.
- **Submit before 14:00 IST:** description **under 250 words**; **live Cloud Run URL** (public until judging ends); **public source repo**; optional 1–2 min demo video. Portal arrives by email.
- **Judging:** Impact 40 % · Technical depth and execution 30 % (Gemini multimodality, reasoning, context) · Creativity 20 % · Presentation 10 %. Technical pre-screen → rubric → jury. The live app must be real, not faked.
- **Rule:** "Plan and sketch beforehand, but the prototype must be built on 5 Dec." Before 5 Dec this repo holds only plans, specs, prompts, data, a static teaser and deploy config. Tag `pre-event-setup` marks that state.
- **Registration (do not contradict):** team Ved Khairnar (Lead), Yugraj Mangate, Rajesh Kakade, Gaurav Ghanwat (I²IT Pune). Track: Civic and Community Tools (Accessibility, Local languages).
- **Train conditions:** patchy mobile data, few charging points. Everything logged in and downloaded beforehand.

## 2. Verified facts and decisions (checked 4 Dec 2026)

Google's Gemini docs now live at `aistudio.google.com/docs` (the `ai.google.dev/gemini-api/docs` URLs redirect there).

| Topic | Verified fact | Decision | Source |
|---|---|---|---|
| Main model | `gemini-3.8-flash` is the newest **stable** Flash (Sept 2026). Inputs: text, image, video, audio, PDF. **Free tier.** Gemini 4 Carbon/Neon/Argon are **not** on the free tier | `GEMINI_MODEL = gemini-3.8-flash`. Pin it in every build prompt | https://aistudio.google.com/docs/models · https://aistudio.google.com/docs/pricing |
| Speech | `gemini-3.8-flash-tts` supports Marathi and Hindi. Unary output = complete WAV (RIFF header, 24 kHz, mono, 16-bit). Voices include Kore, Puck, Charon, Aoede | `GEMINI_TTS_MODEL = gemini-3.8-flash-tts`, voice Kore; play the WAV directly; browser `speechSynthesis` fallback | https://aistudio.google.com/docs/speech-generation |
| Audio input | Supported: wav, mp3, aiff, aac, ogg, flac, mpeg, m4a, l16, opus, alaw, mulaw, **webm**. `audio/mp4` (Safari's MediaRecorder default) is **not** listed. Max request 20 MB inline | **Always convert the recording to 16 kHz mono WAV in the browser** (one code path for Android Chrome and iPhone Safari). 15 s ≈ 480 KB | https://aistudio.google.com/docs/audio |
| Structured output | Gemini 3/4 can combine structured output with built-in tools such as Google Search (preview). Google Maps is not listed | Not needed: we don't use Maps grounding | https://aistudio.google.com/docs/structured-output |
| Maps grounding | **Not available on the free tier** for 3.8 Flash. Paid: 5,000/month free across Gemini 3+, then $14 / 1,000. English-only prompts and responses; strict source-display rules | **Not used.** Last mile = Google Maps directions links built from station lat/lng + destination (no key, no cost) | https://aistudio.google.com/docs/maps-grounding · /docs/pricing |
| Publishing | AI Studio Publish hosts the app on Cloud Run. **Starter tier:** up to 2 apps, no Cloud project or billing. Not for Workspace accounts or accounts with prior paid billing. API key injected server-side, never in client code; the published app uses the **owner's** key for all users | Our first account was **not eligible** on 4 Dec. The teaser was published from **the publishing account (see private notes)** (app "VaatSathi", project `ambient-lantern-dg33w`). Build and republish in that same app on 5 Dec | https://aistudio.google.com/docs/aistudio-deploying |
| Code export | AI Studio offers GitHub sync (needs GitHub sign-in) and ZIP export | Export ZIP at the end and commit it under `app/` in this repo (keeps docs intact, works on a weak network) | https://aistudio.google.com/docs/aistudio-deploying |
| Quotas | Limits are per Cloud project. Requests-per-day reset at **midnight Pacific = 13:30 IST** | Keep test calls few and small. Quota resets just before judging | https://aistudio.google.com/docs/rate-limits |
| Observed in AI Studio | The Build agent runs on Gemini 4 Neon. It generated a **Vite + React + TypeScript** app (template also includes Express and `@google/genai`). The first teaser took **~5 min**, an edit **~2 min** | Budget **3–6 min per build prompt** → at most ~7 prompts in the sprint, so prompts are big and precise | Observed 4 Dec 2026 |
| Station data | 23 Pink Line stations, 19 open (opened 3–4 Nov 2026; Balewadi High Street and Balewadi Phata on 25 Nov). Baner Gaon, Baner Pashan Link Road, Bhosale Nagar-RBI and Shivaji Nagar not yet open | `data/pink-line-stations.json` (Wikidata CC0 + Wikipedia CC BY-SA; Hindi names unverified) | https://www.wikidata.org/wiki/Q59155700 · https://en.wikipedia.org/wiki/Pink_Line_(Pune_Metro) |

## 2a. Day-of verification (5 Dec 2026)

**Gemini models list** (`GET https://generativelanguage.googleapis.com/v1beta/models` with the publishing account's AI Studio key; command in `DEPLOY.md`):

Checked 5 Dec 2026, 09:45 IST: the key works and the list returns 67 models.

| Model ID | Methods | Input / output token limits | Use |
|---|---|---|---|
| `models/gemini-3.8-flash` | generateContent, countTokens, createCachedContent, batchGenerateContent | 1,048,576 / 65,536 | `GEMINI_MODEL`: image + audio + text in, JSON out |
| `models/gemini-3.8-flash-tts` | generateContent, countTokens, batchGenerateContent | 8,192 / 16,384 | `GEMINI_TTS_MODEL` |
| `models/gemini-3.8-flash-lite-tts` | same as above | 8,192 / 16,384 | Fallback TTS if the main TTS model hits quota |

- **Audio input types:** the models list does not report MIME types. Per https://aistudio.google.com/docs/audio (§2), the accepted types are wav, mp3, aiff, aac, ogg, flac, mpeg, m4a, l16, opus, alaw, mulaw and webm; `audio/mp4` is not listed. We always send `audio/wav`.
- **Env vars:** both model IDs and the key are set in `.env.local` and in Vercel Preview + Production as sensitive values.

**Vercel Hobby limits that affect us** (checked 5 Dec 2026):

| Limit | Hobby value | What we do | Source |
|---|---|---|---|
| Request body | **4.5 MB** (the 20 MiB option is Pro/Enterprise only) | Photo ≤ 1280 px JPEG (~200 KB → ~270 KB base64) + ≤ 15 s 16 kHz WAV (~480 KB → ~640 KB base64): about 1 MB per `/api/ask`. Server rejects image > 1.5 MB, audio > 1 MB | https://vercel.com/docs/functions/limitations |
| Response body | **4.5 MB** (not for streamed responses) | TTS WAV is 24 kHz mono 16-bit = 48 KB/s, so a 20 s answer ≈ 0.96 MB. Cap TTS text at 600 chars | same |
| Function duration | Fluid compute (default for new projects): default **300 s**, max **300 s** | `maxDuration = 60` on every API route (`vercel.json` default + `export const maxDuration = 60`). Worst case 20 s timeout + 1 retry ≈ 40 s; matches Cloud Run `--timeout 60` | https://vercel.com/docs/functions/configuring-functions/duration |
| Memory / CPU | **2 GB / 1 vCPU** (fixed) | Enough: no image processing on the server | https://vercel.com/docs/functions/limitations |
| Preview protection | New projects: Standard Protection + Vercel Authentication on previews (production domain stays public) | Phones: log in to Vercel or use a **Share** link; laptop: `vercel curl` | https://vercel.com/docs/deployment-protection |

## 3. Architecture (built on 5 Dec)

```mermaid
flowchart LR
  phone[Rider's phone browser] -->|photo + WAV + text + stationId| srv[Next.js API routes<br/>Vercel; Cloud Run if credits]
  srv -->|system prompt + STATION_CONTEXT + parts, JSON schema| flash[Gemini 3.8 Flash<br/>vision + audio + reasoning]
  srv -->|nextStep text| tts[Gemini 3.8 Flash TTS<br/>Marathi / Hindi / English WAV]
  phone -->|tap Walk / Bus / Auto| maps[Google Maps directions link]
  data[(pink-line-stations.json<br/>bundled)] --> srv
  data --> phone
```

- **Key safety:** `GEMINI_API_KEY` is a server-only environment variable (`.env.local` locally, Vercel env vars, Secret Manager on Cloud Run); the browser only talks to our own `/api/*` routes.
- **API contract** (JSON bodies, base64 media; simpler than multipart for the generated code):
  - `POST /api/ask` `{ stationId, uiLang, text?, image?: { mimeType: "image/jpeg", data }, audio?: { mimeType: "audio/wav", data } }` → `{ detectedLang, transcript, signReading, answer, nextStep, needsLastMile, destination, suggestedMode, lastMileTip, confidence }` (schema in `PROMPTS.md`). At least one of text/image/audio.
  - `POST /api/speak` `{ text, lang }` → `audio/wav`, or `{ fallback: "browser" }` on failure.
  - Last mile: Gemini suggests walk / bus / auto in the same Ask call; the browser builds the Google Maps links (`PROMPTS.md` §3).
- **Patchy network:** 20 s timeout, one automatic retry, "Network weak, retrying…" state; images compressed to ≤ 1280 px JPEG (~200 KB); audio ≤ 15 s.
- **Abuse protection:** per-client limit of 20 requests / 10 min plus a cap of 10 calls in flight (in memory, best effort per instance). Behind Vercel and Cloud Run every request arrives through a proxy, so identify clients by the **first `x-forwarded-for` address**, not the socket address.
- **Performance:** first paint without 3D; 3D lazy-loaded; DPR ≤ 1.5; auto-fallback to Simple View (`DESIGN.md` §5).

## 4. What we build (scope)

Core flow (must work end to end; this is most of the score):
1. **Pick station** on the 3D Pink Line, or the list in Simple View. Sets location context.
2. **Show** (optional): photograph a sign, exit board, route map or ticket screen.
3. **Ask:** hold the mic and speak Marathi, Hindi or English, or type.
4. **Understand:** Gemini reads the photo, understands the question in its original language, and combines both with the station context.
5. **Answer:** one clear next step in the rider's language, big on screen **and** spoken.
6. **Last mile:** Walk / Bus / Auto chips open Google Maps directions from that station to the destination.

Accessibility (our track): Simple View, reduced motion, screen reader, spoken answers by default, step-by-step wording, Marathi/Hindi/English labels.
**Out of scope:** accounts, database, admin, crowd analytics, live train tracking, payments, fares, Maps grounding.

## 5. Day plan

**Roles (Ved assigns names; one driver laptop, nothing pushed until SHIP):**
- **Driver**: the laptop with Claude Code on the local branch `build`. Pastes the prompts in `BUILD_PROMPTS_CLAUDE_CODE.md`, runs the preview deploys, shares the preview link.
- **Tester A (Android/Chrome)** and **Tester B (iPhone/Safari)**: after every preview deploy, run that prompt's acceptance check on the preview URL; report each bug in one line in the team chat.
- **Ship**: README, final writeup, demo video, LinkedIn draft, submission.

| Time | Driver (Claude Code, branch `build`) | Others |
|---|---|---|
| 10:00–10:30 | `BUILD_PROMPTS_CLAUDE_CODE.md` "Before boarding" checks; test photos AirDropped; hotspots on | Phones charged and logged in to Vercel (or Share link ready); photograph real signs at Civil Court |
| 11:00–11:20 | **P1** `/api/ask` (Gemini vision + audio + reasoning) + `scripts/test-ask.sh` | Ship: README skeleton (local) |
| 11:20–11:35 | **P2** `/api/speak` (Gemini TTS) + last-mile links | |
| 11:35–12:00 | **P3** ask flow UI · **preview deploy #1** | Testers: full flow on both phones |
| 12:00–12:10 | **P5** Simple View + labels + accessibility · preview deploy #2 | Testers: Simple View + screen reader |
| 12:10–12:20 | **P4** 3D Pink Line picker (**hard stop 12:20**) | Ship: record demo shots on the train |
| 12:20–12:50 | **P6** build + lint + secret scan + final preview + README + writeup (no push) | Testers: final run on both phones |
| 12:50–12:55 | Lead reviews README and writeup → pastes **SHIP** | |
| 12:55–13:00 | SHIP: merge to `main`, push, production deploy, live check on mobile data | |
| 13:15–13:45 | Fixes only if production is broken · README live URL | **Submit by 13:45** (hard deadline 14:00) |

## 6. Risk register

| Risk | Fallback |
|---|---|
| No connectivity on the train | Two carriers' hotspots; prompts are pre-written so each connected window does one full prompt; Ship works offline on README/writeup; publish at stations with better signal |
| Behind schedule | Prompts are pre-written; one prompt in flight; P4 (3D) is cut first (hard stop 12:20) |
| A later prompt breaks working features | Every prompt ends in a local commit: `git restore`/`git stash` back to the last good commit, redeploy the preview |
| Generated code uses a Gemini 4 model (not free) | Models come only from `GEMINI_MODEL` / `GEMINI_TTS_MODEL`; E3 fixes it |
| Free-tier quota or 429 | Few, small test calls; RPD resets at 13:30 IST; show the friendly error state, never a blank screen |
| Audio rejected / iPhone recording issues | Always WAV; typed question still works |
| TTS fails or no Marathi browser voice | Big on-screen text always shown; `speechSynthesis` fallback |
| 3D too slow on phones | Auto-fallback; Simple View as default (P4 hard stop) |
| Preview or production deploy fails | E2; `vercel rollback` restores the previous production deployment; the Cloud Run teaser stays live |
| Submission needs a **Cloud Run** URL but no GDG credits arrive | Decide with the lead before SHIP (see `DEPLOY.md` "SHIP"): ask GDG at check-in; never enable billing without credits |
| Model invents exits/platforms | System prompt forbids it; `confidence=low` → "ask station staff"; demo uses real photographed signs |
| Starter tier: only 2 apps per account | Leave the AI Studio teaser app alone; never create a new app |
| Wrong station facts | Only `pink-line-stations.json`; closed stations flagged |

## 7. Demo script (3 minutes)

1. **Hook (0:00–0:20):** "On 4 November the Pink Line opened 19 stations from Maan to District Court. For an aaji from Wakad who reads only Marathi, the signs, exits and the last kilometre are a wall. VaatSathi is her companion for the way."
2. **Live demo on a phone (0:20–1:50):** open the Cloud Run URL → tap Hinjawadi Phase-I on the 3D line → photograph an exit sign → hold the mic, ask in Marathi "मला इन्फोसिस फेज १ च्या गेटला जायचं आहे" → the next step appears big and is **spoken in Marathi** → tap **Walk** → Google Maps opens with directions.
3. **Accessibility (1:50–2:15):** toggle Simple View → large text, high contrast → screen reader reads the answer. Ask a Hindi question by voice.
4. **Architecture (2:15–2:35), one slide:** phone → Next.js API routes → Gemini 3.8 Flash (vision + audio understanding + reasoning + last-mile suggestion in one JSON call) + Gemini 3.8 Flash TTS → deployed on Vercel (and Cloud Run if credits). Station data from Wikidata/Wikipedia. Built live on the moving train.
5. **Impact (2:35–2:50):** 19 open stations, 23 when complete; Marathi/Hindi speakers, elderly and visually impaired riders; Hinjawadi IT commuters' last mile. One real number from our train test (slot below).
6. **Close (2:50–3:00):** "VaatSathi: वाट दाखवणारा साथी." Thank GDG Pune.

**60-second video shot list (record on the train):** 0–5 s title card · 5–15 s rider at a sign, phone camera up · 15–30 s hold mic, Marathi question, spoken answer · 30–40 s Walk chip → Google Maps · 40–50 s Simple View + screen reader · 50–60 s team on the train + live URL on screen.

## 8. Final writeup template (must stay under 250 words; check with a word counter)

The template is 209 words before filling in, so keep the impact sentence under 25 words.

```text
VaatSathi (वाटसाथी, "companion for the way") helps first-time, elderly, low-literacy and visually impaired riders on Pune Metro's new Pink Line, in Marathi, Hindi or English.

A rider picks their station on a 3D Pink Line (or a high-contrast Simple View list), photographs a sign, exit board or route map, and asks by voice. Gemini 3.8 Flash reads the photo, understands the spoken question in its original language, and combines both with the station context to give ONE clear next step, shown in large text and spoken aloud with Gemini 3.8 Flash TTS. If the rider is heading beyond the station, VaatSathi opens Google Maps directions for walking, bus or auto. It never invents exits, platforms or facilities; when unsure it tells riders to ask station staff.

Impact: [ONE REAL NUMBER, e.g. "On the train, N of M riders we asked preferred Marathi or Hindi help"].

How we built it: built live on 5 Dec 2026 on a moving Pink Line train with [BUILD TOOLS]: a Next.js app whose API routes call the Gemini API (key from Google AI Studio); deployed on [Vercel / Google Cloud Run]. Station data: Wikidata and Wikipedia. Pre-event state: git tag pre-event-setup.

Live app: [URL decided at SHIP, see DEPLOY.md]
Source: https://github.com/yugrajmangate-dev/vaatsathi
Team (I²IT Pune): Ved Khairnar (Lead), Yugraj Mangate, Rajesh Kakade, Gaurav Ghanwat.
```

## 9. Submission checklist (13:15–13:45)

- [ ] The submitted live URL loads in an incognito window on mobile data (no sign-in prompt)
- [ ] https://vaatsathi-x007.vercel.app serves the app (production) and `/api/health` returns ok
- [ ] README first line = live Cloud Run URL; demo video link
- [ ] `build` merged to `main` and pushed at SHIP; `scripts/secret-scan.sh` clean
- [ ] Writeup filled, under 250 words, describes exactly how it was built
- [ ] Submitted: description + Cloud Run URL + repo URL (+ video)
