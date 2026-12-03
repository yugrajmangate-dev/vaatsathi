# VaatSathi: plan for the 2-hour build (5 Dec 2026)

**One line:** VaatSathi (वाटसाथी, "companion for the way") lets a first-time, elderly, low-literacy or visually impaired rider on Pune Metro's Pink Line photograph a sign, ask by voice in Marathi, Hindi or English, and hear **one clear next step**, plus a Google Maps link for the last mile.

Built live on 5 Dec 2026 in **Google AI Studio** with the **Gemini API**, deployed on **Google Cloud Run** (AI Studio Publish).

> **Build in the SAME app, republish to the SAME URL.** On 5 Dec, build and Republish inside the existing AI Studio app **"VaatSathi"** on **the publishing account (see private notes)** (Starter tier, Cloud project `ambient-lantern-dg33w`, service `vaatsathi`, region `asia-south1`). The Cloud Run URL then stays **https://vaatsathi-77383900431.asia-south1.run.app** (also https://vaatsathi.ai.studio). **Do not create a new app:** the Starter tier allows only 2. The Vercel mirror https://vaatsathi-x007.vercel.app redirects to the same URL.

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
| Publishing | AI Studio Publish hosts the app on Cloud Run. **Starter tier:** up to 2 apps, no Cloud project or billing. Not for Workspace accounts or accounts with prior paid billing. API key injected server-side, never in client code; the published app uses the **owner's** key for all users | `yugrajmangate@gmail.com` was **not eligible** on 4 Dec. The teaser was published from **the publishing account (see private notes)** (app "VaatSathi", project `ambient-lantern-dg33w`). Build and republish in that same app on 5 Dec | https://aistudio.google.com/docs/aistudio-deploying |
| Code export | AI Studio offers GitHub sync (needs GitHub sign-in) and ZIP export | Export ZIP at the end and commit it under `app/` in this repo (keeps docs intact, works on a weak network) | https://aistudio.google.com/docs/aistudio-deploying |
| Quotas | Limits are per Cloud project. Requests-per-day reset at **midnight Pacific = 13:30 IST** | Keep test calls few and small. Quota resets just before judging | https://aistudio.google.com/docs/rate-limits |
| Observed in AI Studio | The Build agent runs on Gemini 4 Neon. It generated a **Vite + React + TypeScript** app (template also includes Express and `@google/genai`). The first teaser took **~5 min**, an edit **~2 min** | Budget **3–6 min per build prompt** → at most ~7 prompts in the sprint, so prompts are big and precise | Observed 4 Dec 2026 |
| Station data | 23 Pink Line stations, 19 open (opened 3–4 Nov 2026; Balewadi High Street and Balewadi Phata on 25 Nov). Baner Gaon, Baner Pashan Link Road, Bhosale Nagar-RBI and Shivaji Nagar not yet open | `data/pink-line-stations.json` (Wikidata CC0 + Wikipedia CC BY-SA; Hindi names unverified) | https://www.wikidata.org/wiki/Q59155700 · https://en.wikipedia.org/wiki/Pink_Line_(Pune_Metro) |

## 3. Architecture (built on 5 Dec)

```mermaid
flowchart LR
  phone[Rider's phone browser] -->|photo + WAV + text + stationId| srv[App server on Cloud Run<br/>AI Studio Publish]
  srv -->|system prompt + STATION_CONTEXT + parts, JSON schema| flash[Gemini 3.8 Flash<br/>vision + audio + reasoning]
  srv -->|nextStep text| tts[Gemini 3.8 Flash TTS<br/>Marathi / Hindi / English WAV]
  phone -->|tap Walk / Bus / Auto| maps[Google Maps directions link]
  data[(pink-line-stations.json<br/>bundled)] --> srv
  data --> phone
```

- **Key safety:** the Gemini key is injected server-side by AI Studio; the browser only talks to our own `/api/*` routes.
- **API contract** (JSON bodies, base64 media; simpler than multipart for the generated code):
  - `POST /api/ask` `{ stationId, uiLang, text?, image?: { mimeType: "image/jpeg", data }, audio?: { mimeType: "audio/wav", data } }` → `{ detectedLang, transcript, signReading, answer, nextStep, needsLastMile, destination, confidence }` (schema in `PROMPTS.md`). At least one of text/image/audio.
  - `POST /api/speak` `{ text, lang }` → `audio/wav`, or `{ fallback: "browser" }` on failure.
  - Last mile needs no API: links built in the browser (`PROMPTS.md` §3).
- **Patchy network:** 20 s timeout, one automatic retry, "Network weak, retrying…" state; images compressed to ≤ 1280 px JPEG (~200 KB); audio ≤ 15 s.
- **Abuse protection:** per-client limit of 20 requests / 10 min plus a cap of 10 calls in flight. Behind Cloud Run every request arrives from Google's proxy, so identify clients by the **first `x-forwarded-for` address**, not the socket address.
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

**Roles (Ved assigns names; AI Studio has one driver at a time):**
- **Driver**: the laptop signed in to AI Studio as **the publishing account (see private notes)**, with the existing app "VaatSathi" open. Pastes the prompts in `AISTUDIO_BUILD_PROMPTS.md`, republishes the same app, restores checkpoints.
- **Tester A (Android/Chrome)** and **Tester B (iPhone/Safari)**: after every publish, run that prompt's acceptance check on the live URL; report each bug in one line in the team chat.
- **Ship**: README, final writeup, demo video, ZIP export → GitHub, LinkedIn draft, submission.

| Time | Driver | Others |
|---|---|---|
| 10:00–10:30 | Laptop at 100 %, AI Studio open on the VaatSathi app, `pink-line-stations.json` saved locally, hotspots on | Phones charged; this doc open |
| 11:00–11:10 | **P1** shell + station data + Simple View list + language chips | Testers: open the live URL, ready |
| 11:10–11:25 | **P2** ask flow: photo + text → Gemini JSON → answer card | Ship: README skeleton → live sections |
| 11:25–11:40 | **P3** voice: hold-to-record WAV + spoken answer (TTS) | |
| 11:40–11:45 | **Publish #1** (core loop live) | Testers: P1–P3 checks on both phones |
| 11:45–11:55 | **P4** last-mile links, states, retry, privacy line | |
| 11:55–12:05 | **P5** accessibility + Marathi/Hindi labels | |
| 12:05–12:10 | **Publish #2** | Testers: Simple View + screen reader |
| 12:10–12:35 | **P6** 3D Pink Line picker (**hard stop 12:35**) | Ship: record demo shots on the train |
| 12:35–12:45 | Keep 3D, or P6-fallback (Simple View default) · **Publish #3** | Testers: full flow on both phones |
| 12:45–12:55 | Fixes only (E-prompts) · final publish · Export ZIP | Ship: video cut, writeup filled |
| 12:55–13:00 | **Freeze.** Check the live URL on mobile data | |
| 13:15–13:45 | Commit ZIP to `app/`, push · README live URL | **Submit by 13:45** (hard deadline 14:00) |

## 6. Risk register

| Risk | Fallback |
|---|---|
| No connectivity on the train | Two carriers' hotspots; prompts are pre-written so each connected window does one full prompt; Ship works offline on README/writeup; publish at stations with better signal |
| AI Studio generation slow (5 min per prompt observed) | Big, precise prompts; never more than one prompt in flight; skip P6 (3D) first if behind |
| A later prompt breaks working features | Versions panel: restore the last good checkpoint, publish, continue |
| Generated code uses a Gemini 4 model (not free) | Prompts pin `gemini-3.8-flash` / `gemini-3.8-flash-tts`; E2 fixes it |
| Free-tier quota or 429 | Few, small test calls; RPD resets at 13:30 IST; show the friendly error state, never a blank screen |
| Audio rejected / iPhone recording issues | Always WAV; typed question still works |
| TTS fails or no Marathi browser voice | Big on-screen text always shown; `speechSynthesis` fallback |
| 3D too slow on phones | Auto-fallback; Simple View as default (P6-fallback) |
| Publish fails | Retry once; the previous published version stays live; Vercel mirror redirects to the same URL |
| Model invents exits/platforms | System prompt forbids it; `confidence=low` → "ask station staff"; demo uses real photographed signs |
| Starter tier: only 2 apps per account | Build inside the existing "VaatSathi" app on the publishing account (see private notes) and republish it; never create a new app |
| Wrong station facts | Only `pink-line-stations.json`; closed stations flagged |

## 7. Demo script (3 minutes)

1. **Hook (0:00–0:20):** "On 4 November the Pink Line opened 19 stations from Maan to District Court. For an aaji from Wakad who reads only Marathi, the signs, exits and the last kilometre are a wall. VaatSathi is her companion for the way."
2. **Live demo on a phone (0:20–1:50):** open the Cloud Run URL → tap Hinjawadi Phase-I on the 3D line → photograph an exit sign → hold the mic, ask in Marathi "मला इन्फोसिस फेज १ च्या गेटला जायचं आहे" → the next step appears big and is **spoken in Marathi** → tap **Walk** → Google Maps opens with directions.
3. **Accessibility (1:50–2:15):** toggle Simple View → large text, high contrast → screen reader reads the answer. Ask a Hindi question by voice.
4. **Architecture (2:15–2:35), one slide:** AI Studio Build → Gemini 3.8 Flash (vision + audio understanding + reasoning in one JSON call) + Gemini 3.8 Flash TTS → Cloud Run. Station data from Wikidata/Wikipedia. Built live on the moving train.
5. **Impact (2:35–2:50):** 19 open stations, 23 when complete; Marathi/Hindi speakers, elderly and visually impaired riders; Hinjawadi IT commuters' last mile. One real number from our train test (slot below).
6. **Close (2:50–3:00):** "VaatSathi: वाट दाखवणारा साथी." Thank GDG Pune.

**60-second video shot list (record on the train):** 0–5 s title card · 5–15 s rider at a sign, phone camera up · 15–30 s hold mic, Marathi question, spoken answer · 30–40 s Walk chip → Google Maps · 40–50 s Simple View + screen reader · 50–60 s team on the train + live URL on screen.

## 8. Final writeup template (must stay under 250 words; check with a word counter)

The template is 209 words before filling in, so keep the impact sentence under 25 words.

```text
VaatSathi (वाटसाथी, "companion for the way") helps first-time, elderly, low-literacy and visually impaired riders on Pune Metro's new Pink Line, in Marathi, Hindi or English.

A rider picks their station on a 3D Pink Line (or a high-contrast Simple View list), photographs a sign, exit board or route map, and asks by voice. Gemini 3.8 Flash reads the photo, understands the spoken question in its original language, and combines both with the station context to give ONE clear next step, shown in large text and spoken aloud with Gemini 3.8 Flash TTS. If the rider is heading beyond the station, VaatSathi opens Google Maps directions for walking, bus or auto. It never invents exits, platforms or facilities; when unsure it tells riders to ask station staff.

Impact: [ONE REAL NUMBER, e.g. "On the train, N of M riders we asked preferred Marathi or Hindi help"].

How we built it: built live on 5 Dec 2026 on a moving Pink Line train in Google AI Studio (Build mode) with the Gemini API; deployed on Google Cloud Run via AI Studio Publish. Station data: Wikidata and Wikipedia. Pre-event state: git tag pre-event-setup.

Live app (Cloud Run): https://vaatsathi-77383900431.asia-south1.run.app
Source: https://github.com/yugrajmangate-dev/vaatsathi
Team (I²IT Pune): Ved Khairnar (Lead), Yugraj Mangate, Rajesh Kakade, Gaurav Ghanwat.
```

## 9. Submission checklist (13:15–13:45)

- [ ] Cloud Run URL loads in an incognito window on mobile data (no sign-in prompt)
- [ ] https://vaatsathi-x007.vercel.app redirects to it
- [ ] README first line = live Cloud Run URL; demo video link
- [ ] App code exported to `app/`, pushed; `scripts/secret-scan.sh` clean
- [ ] Writeup filled, under 250 words, describes exactly how it was built
- [ ] Submitted: description + Cloud Run URL + repo URL (+ video)
