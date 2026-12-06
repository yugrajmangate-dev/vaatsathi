🚀 Live app: https://vaatsathi-x007.vercel.app · Source: https://github.com/yugrajmangate-dev/vaatsathi

# VaatSathi (वाटसाथी)

A Marathi / Hindi / English companion for first-time, elderly, low-literacy and visually impaired riders on Pune Metro's Pink Line. Point the camera at a sign, ask by voice, and hear **one clear next step**. The app also knows which station you are at, plans the trip, and opens Google Maps for the last mile.

**Why it matters:** the Pink Line averaged about 40,700 passenger journeys a day in its first 27 days ([Free Press Journal, 1 Dec 2026](https://www.freepressjournal.in/pune/pune-metro-line-3-crosses-11-lakh-journeys-19-stations-now-operational-4-await-opening)). On day one, District Court alone handled about 25,000 of its ~50,000 passenger movements ([Free Press Journal](https://www.freepressjournal.in/pune/pune-metro-line-3-records-50000-passenger-movements-on-day-one-district-court-sees-25000)).

**Gemini API via Google AI Studio.** Deployed on Google Cloud Run for the event (GDG credit); now hosted free on Vercel. Built on 5 Dec 2026 at GDG Pune's *Build with Gemini: Pune Metro Edition* (Civic and Community Tools track).

## Links and URLs

Every link we created or used during the hackathon (5–6 Dec 2026).

### What we built and deployed

| What | URL | Status |
|---|---|---|
| **VaatSathi live app** (Vercel, free Hobby plan) | https://vaatsathi-x007.vercel.app | Live |
| Pune Metro 3D, all three lines (inside the app) | https://vaatsathi-x007.vercel.app/line-3d | Live |
| Health check (shows platform + deployed commit) | https://vaatsathi-x007.vercel.app/api/health | Live |
| **Pink Line 3D showcase** (standalone React + three.js section) | https://pune-metro-pink-line.vercel.app | Live |
| Event-day deployment (Google Cloud Run, `asia-south1`) | https://vaatsathi-785491220359.asia-south1.run.app (also https://vaatsathi-5yhongdtbq-el.a.run.app) | **Offline** (shows "Server Error"): Google turned billing off when the GDG credit ended 5 Dec 23:47. Use the Vercel link above. |
| Required pre-event Cloud Run test deployment (AI Studio teaser) | https://vaatsathi-77383900431.asia-south1.run.app | Live |
| Same teaser on its AI Studio domain | https://vaatsathi.ai.studio | Live |

App API routes, all on the live host: `/api/assist` (sign, voice and text questions), `/api/speech` (spoken answers), `/api/chat` (chat assistant), `/api/journey`, `/api/mobility`, `/api/route-explanation`, `/api/network`, `/api/community`, `/api/status`, `/api/health`.

### Source code

| What | URL |
|---|---|
| VaatSathi source (this repository) | https://github.com/yugrajmangate-dev/vaatsathi |
| Base app: VaatSathi 3.0 by teammate Mitra-2004 (MIT) | https://github.com/Mitra-2004/vaatsathi |

### Event

| What | URL |
|---|---|
| Build with Gemini: Pune Metro Edition (event page) | https://luma.com/p0js3216 |
| GDG Pune (host) | https://luma.com/user/gdgpune |

### Gemini and Google AI Studio

| What | URL |
|---|---|
| Gemini API key (AI Studio) | https://aistudio.google.com/apikey |
| AI Studio Build (teaser app) | https://ai.studio/build |
| Deploying from AI Studio to Cloud Run | https://aistudio.google.com/docs/aistudio-deploying |
| Models | https://aistudio.google.com/docs/models · https://ai.google.dev/gemini-api/docs/models |
| Structured output (JSON answers) | https://aistudio.google.com/docs/structured-output |
| Audio understanding (voice questions) | https://aistudio.google.com/docs/audio |
| Speech generation (TTS spoken answers) | https://aistudio.google.com/docs/speech-generation |
| Grounding with Google Maps | https://aistudio.google.com/docs/maps-grounding · https://ai.google.dev/gemini-api/docs/generate-content/maps-grounding |
| Rate limits | https://aistudio.google.com/docs/rate-limits |
| Pricing | https://aistudio.google.com/docs/pricing |
| Gemini REST API (called by `server.mjs`) | https://generativelanguage.googleapis.com/v1beta · model list: https://generativelanguage.googleapis.com/v1beta/models |

### Google Maps

| What | URL |
|---|---|
| Routes API (optional last-mile estimates, server side; not configured: needs `GOOGLE_ROUTES_API_KEY`) | https://routes.googleapis.com/directions/v2:computeRoutes |
| Directions links (walk / transit / auto) | `https://www.google.com/maps/dir/?api=1&origin=…&destination=…&travelmode=…` |
| Place search links | `https://www.google.com/maps/search/?api=1&query=…` |
| Embedded station map | `https://maps.google.com/maps?q=…&output=embed` |

### Hosting documentation

| What | URL |
|---|---|
| Vercel function limits (request size, duration) | https://vercel.com/docs/functions/limitations |
| Vercel function duration (`maxDuration`) | https://vercel.com/docs/functions/configuring-functions/duration |
| Vercel deployment protection | https://vercel.com/docs/deployment-protection |
| `vercel.json` schema | https://openapi.vercel.sh/vercel.json |
| Cloud Run build service account | https://docs.cloud.google.com/run/docs/configuring/services/build-service-account |

### Official Pune Metro and government sources

| What | URL |
|---|---|
| Pune Metro customer care | https://punemetrorail.org/customer-care?lang=en-US |
| Pune Metro project profile | https://www.punemetrorail.org/project-profile?lang=en-US |
| PMRDA: Pune Metro Line 3 | https://www.pmrda.gov.in/en/pune-metro-line-3/ |
| Emergency number 112 (MHA, ERSS) | https://www.mha.gov.in/emergency-response-support-system-erss |

### News sources

| What | URL |
|---|---|
| Line 3 crosses 11 lakh journeys (Free Press Journal, 1 Dec 2026) | https://www.freepressjournal.in/pune/pune-metro-line-3-crosses-11-lakh-journeys-19-stations-now-operational-4-await-opening |
| Day one: 50,000 movements, 25,000 at District Court (Free Press Journal) | https://www.freepressjournal.in/pune/pune-metro-line-3-records-50000-passenger-movements-on-day-one-district-court-sees-25000 |
| WhatsApp QR tickets, NCMC cards, UPI (Free Press Journal) | https://www.freepressjournal.in/pune/pune-metro-line-3-to-offer-whatsapp-qr-tickets-ncmc-cards-upi-payments-heres-how-youll-travel |
| WhatsApp ticket number (Punekar News) | https://www.punekarnews.in/?p=248468 |

### Rider links inside the app

| What | URL |
|---|---|
| WhatsApp QR ticket booking (+91 94201 01990) | https://wa.me/919420101990 |
| Pune Metro official app (Google Play, Maha Metro) | https://play.google.com/store/apps/details?id=org.mahametro.punemobileapp |
| Pune Metro official app (App Store, Maha Metro) | https://apps.apple.com/in/app/pune-metro-official-app/id1571012648 |
| PMPML live buses (Chartr app) | https://play.google.com/store/apps/details?id=in.chartr.pmpml |

### Open data

| What | URL |
|---|---|
| Pink Line (Pune Metro) on Wikidata (CC0) | https://www.wikidata.org/wiki/Q59155700 |
| Pink Line (Pune Metro) on Wikipedia (CC BY-SA 4.0) | https://en.wikipedia.org/wiki/Pink_Line_(Pune_Metro) |
| OpenStreetMap copyright (station locations) | https://www.openstreetmap.org/copyright |
| How the three lines connect (used for the 3D map): Pune Metro overview | https://en.wikipedia.org/wiki/Pune_Metro |
| Civil Court / District Court interchange (Line 1 underground, Line 2 elevated) | https://en.wikipedia.org/wiki/Civil_Court_metro_station |
| Aqua / Blue Line (Line 2), fully elevated | https://en.wikipedia.org/wiki/Aqua_Line_(Pune_Metro) |
| Purple Line runs fully to Swargate (underground section) | https://www.constructionworld.in/transport-infrastructure/metro-rail-and-railways-infrastructure/pune-metro---s-purple-line-now-runs-fully-to-swargate/76354 |

<details>
<summary>All 23 Pink Line stations on Wikidata</summary>

| # | Station | Status | Wikidata |
|---|---|---|---|
| 01 | Maan | Open | https://www.wikidata.org/wiki/Q141988965 |
| 02 | Maan - MIDC Circle Phase-II | Open | https://www.wikidata.org/wiki/Q141993503 |
| 03 | Maan Bus Depot | Open | https://www.wikidata.org/wiki/Q141993574 |
| 04 | Hinjawadi Phase-II Circle-II | Open | https://www.wikidata.org/wiki/Q141993653 |
| 05 | Hinjawadi Phase-II Circle-I | Open | https://www.wikidata.org/wiki/Q141993708 |
| 06 | Padmabhushan Chowk | Open | https://www.wikidata.org/wiki/Q141993804 |
| 07 | Shree Shiv Chhatrapati Shivaji Maharaj Chowk Hinjawadi | Open | https://www.wikidata.org/wiki/Q141993897 |
| 08 | Hinjawadi Phase-I | Open | https://www.wikidata.org/wiki/Q141993948 |
| 09 | Wakad Chowk | Open | https://www.wikidata.org/wiki/Q142007073 |
| 10 | Shree Shiv Chhatrapati Sports Complex Mahalunge | Open | https://www.wikidata.org/wiki/Q142007969 |
| 11 | Mitcon Balewadi | Open | https://www.wikidata.org/wiki/Q142008919 |
| 12 | R K Laxman Museum Balewadi | Open | https://www.wikidata.org/wiki/Q142009629 |
| 13 | Balewadi High Street | Open | https://www.wikidata.org/wiki/Q142010465 |
| 14 | Balewadi Phata | Open | https://www.wikidata.org/wiki/Q142018889 |
| 15 | Baner Gaon | Not yet open | https://www.wikidata.org/wiki/Q142018998 |
| 16 | Baner Pashan Link Road | Not yet open | https://www.wikidata.org/wiki/Q142019136 |
| 17 | Aundh | Open | https://www.wikidata.org/wiki/Q142019387 |
| 18 | Sakal Nagar | Open | https://www.wikidata.org/wiki/Q142019467 |
| 19 | Savitribai Phule Pune University | Open | https://www.wikidata.org/wiki/Q142019497 |
| 20 | Bhosale Nagar - RBI | Not yet open | https://www.wikidata.org/wiki/Q142019589 |
| 21 | Agriculture College | Open | https://www.wikidata.org/wiki/Q141989122 |
| 22 | Shivaji Nagar | Not yet open | https://www.wikidata.org/wiki/Q121139922 |
| 23 | District Court | Open | https://www.wikidata.org/wiki/Q121139876 |

</details>

### Team

| Who | URL |
|---|---|
| Yugraj Mangate | https://yugraj.in |

## What a rider can do

**Ask (the core flow)**
- **Read a sign:** add a photo or use the live **camera** (back camera on phones), speak or type a question. Gemini reads the sign and answers with one short next step and a reason.
- **Hear it:** the next step is **read aloud automatically** in the rider's language (Gemini TTS, with the phone's own voice as a fallback). A switch turns this off.
- **Chat assistant:** a chat button in the bottom-right corner of every screen, including 3D. Ask anything about your trip in मराठी / हिंदी / English. It knows your station and line, and reads replies aloud.
- **Practice sign:** a labelled sample works without any API call.
- **Step-free:** "I need a step-free route" sends the need to Gemini, which is told never to certify a route as step-free and to point to station staff instead.

**Know where you are**
- **Auto-detect:** live location (fast network fix, then GPS refinement) selects your station and switches to its line. Between stations it picks the nearest open station and shows the distance. A station you tap yourself wins for 10 minutes.
- **"You are at" board:** on top of the assistant: station name in three languages, position on the line (e.g. 08/23), and the next stop in each direction.
- **Google Maps:** an embedded map of your station, a route map under last-mile answers, and Walk / Bus / Auto directions links.
- **Clear messages** when location permission is off or the device cannot find itself (laptops often have no GPS).

**Plan the trip**
- **Commute planner and route copilot:** across the Purple, Blue and Pink lines, with the District Court interchange. Includes "missed the train" replanning, saved trips and share-with-family links.
- **Last mile:** Google Maps directions from the station or the rider's exit (walk / transit / auto). Grounding with Google Maps is tried first, capped at 15 s, with a links fallback.
- **Tickets:** VaatSathi does not sell tickets. It opens the official channels reported for Pune Metro: WhatsApp QR booking (+91 94201 01990), the Pune Metro app, and counters / ticket machines / NCMC card. Confirm in the official app before paying.

**See the network**
- **Pink Line 3D:**
  - **Scene:** all three lines as built, through a night city with glow, station light beams, traffic and a train on each line:
    - **Pink Line:** elevated.
    - **Purple Line:** elevated from PCMC to Khadki, then a ramp (Range Hill, under construction) into a tunnel, underground through Shivajinagar, District Court, Kasba Peth, Mandai and Swargate.
    - **Blue / Aqua Line:** fully elevated.
    - **District Court:** the marked three-line interchange.
    - Every station on every line is tappable.
  - **Controls:** a "Go to station" picker, "Tour the line" (station by station), "Ride the train", and tap-to-fly.
  - **Line strip:** shows every stop and the train moving.
  - **Station card:** the next stops in each direction, linked back to the assistant for that station.
- **Crowd heatmap:** Pune Metro publishes no live crowd feed, so the heatmap shows **demo data, clearly labelled**. It follows a typical weekday pattern (peaks around 09:15 and 18:30), busiest at District Court and the Hinjawadi IT stops. Real rider reports from the last 45 minutes take precedence, and an operator feed can be connected (`VAATSATHI_CROWD_FEED_URL`).
- **Data and simulator dashboard:** live status of every data source (Gemini, operator feed, crowd data, community, location, station data). Plus a **time machine** slider to rehearse any hour of the day, scenario cards (morning peak, delay, suspension, crowd spike, lift incident) and a simulation log. Simulation never touches real data.
- **Safety and station support:** issue logging and a community board (lost and found, travel buddies), with personal data filtered out.

**Everything else**
- **Languages:** मराठी, हिंदी and English throughout.
- **Display:** light and dark themes (3D stays dark), an animated home screen, and installable app icons.
- **My history:** a timeline of what you did in each section, stored only on your phone, with filter, CSV export and clear.
- **Offline shell:** a service worker keeps the core screens available on weak train signal.

## How VaatSathi uses Gemini

| Call | Model | What it does |
|---|---|---|
| Sign / voice assistant | `gemini-3.8-flash` | Photo + 16 kHz WAV voice + text + station context → structured JSON (`next`, `detail`, `transcript`, `signText`). Low thinking level for speed. Inputs are treated as data (prompt-injection safe). Never invents exits, platforms, lifts, fares or timings. |
| Spoken answers | `gemini-3.8-flash-tts` | Reads the next step aloud (voice *Kore*); browser speech as fallback. |
| Last mile | `gemini-3.8-flash` + Google Maps grounding | Transliterates Marathi/Hindi places for Maps, looks for sourced nearby stops; falls back to Google Maps directions links. |
| Route explanation | `gemini-3.8-flash` | Explains a planned itinerary in plain language. |

The key stays on the server (a Vercel environment variable; Secret Manager on Cloud Run). The server retries once when Google returns a "busy" error or the connection drops, and shows a clear message instead of hanging.

```mermaid
flowchart LR
  phone[Rider's phone<br/>camera · mic · GPS] -->|photo + WAV + question + station| srv[server.mjs handler<br/>Vercel function · Cloud Run]
  srv -->|structured JSON| flash[Gemini 3.8 Flash]
  srv -->|next step text| tts[Gemini 3.8 Flash TTS]
  srv -.->|grounding, 15 s cap| maps[Google Maps]
  phone -->|embeds + directions links| gmaps[Google Maps]
  phone --> local[(This device only:<br/>history, saved trips)]
```

## Tech stack

- **Server:** Node 22+ `server.mjs` with no runtime dependencies. Gemini is called over REST, with rate limiting, a payload allowlist and an Origin check.
- **Front end:** vanilla ES modules in `public/` with no build step, so it loads fast on weak signal. three.js is vendored (MIT) for `/line-3d`.
- **Hosting:**
  - **Now:** Vercel (free Hobby plan). Static pages come from `public/`, and `/api/*` runs the same request handler as a Vercel function (`api/server.mjs`, `vercel.json`).
  - **During the event:** Google Cloud Run (`asia-south1`) on the GDG credit (`Dockerfile`, `scripts/deploy-cloudrun.sh`). It is paused since the credit ended and can be restarted with one command if billing returns.
- **Data:** `data/pink-line-stations.json` holds 23 Pink Line stations, 19 open (Wikidata CC0 + Wikipedia CC BY-SA). `public/network.mjs` covers the three lines.

## Run locally

```bash
git clone https://github.com/yugrajmangate-dev/vaatsathi.git && cd vaatsathi
cp .env.example .env.local          # add GEMINI_API_KEY (never commit it)
PORT=8787 node --env-file=.env.local server.mjs
# open http://localhost:8787
node --test test/*.test.mjs         # tests
scripts/secret-scan.sh              # also runs in the pre-push hook: git config core.hooksPath .githooks
```

Without a key, the practice sign, station tools, 3D, tickets, history and Maps links still work.

## How it was built (5 Dec 2026)

1. **Before the event:**
   - Plans, specs, prompts, station data and the required Cloud Run test deployment. Tag `pre-event-setup` marks exactly that state.
   - The app base is a teammate's VaatSathi 3.0 (Node server + multi-line planner, MIT): https://github.com/Mitra-2004/vaatsathi.
2. **On the day, on top of that base:**
   - Working Gemini model setup and timeouts for today's load.
   - Live location with automatic station and line detection.
   - Live camera capture, and automatic spoken next steps.
   - The "You are at" board and Google Maps embeds.
   - Official ticket links and local activity history.
   - The Pink Line 3D viaduct.
   - Labelled demo crowd data.
   - The teammate's later themes, icons, home animation and heatmap, merged in.
   - Security fixes from a code review (Origin check, per-client throttle, camera permission race).
   - Deployment to Cloud Run on the GDG event credit.
3. **After the event (6 Dec):** moved to free Vercel hosting when the credit ended. Added a chat assistant with computed trip facts, the Gemini fallback model, and all three lines in 3D.

Decisions and findings are logged in [`docs/NOTES.md`](docs/NOTES.md); status in [`docs/PROJECT_STATUS.md`](docs/PROJECT_STATUS.md).

## Repository

| Path | Contents |
|---|---|
| `server.mjs`, `community.mjs`, `feeds.mjs`, `network-feed.mjs` | Server, Gemini and Maps calls, community and data feeds |
| `public/` | The app: `app.js` (assistant, voice, camera), `mobility.mjs` (stations, auto-detect, planner), `metro-hub.mjs` (hub, heatmap), `hub-extras.mjs` (tickets, history, "You are at"), `locate.mjs`, `line-3d.*` |
| `data/pink-line-stations.json` | Verified Pink Line station list with sources |
| `docs/` | Plan, design, prompts, deploy runbook, decision log |
| `test/` | Node tests (routing, feeds, moderation, mocked Gemini/Maps) |

## Team (I²IT Pune)

Ved Khairnar (Lead) · Yugraj Mangate · Rajesh Kakade · Gaurav Ghanwat

## Credits and licence

- **Event:** GDG Pune, *Build with Gemini: Pune Metro Edition*, 5 Dec 2026 (DevFest Pune 2026).
- **Base app:** VaatSathi 3.0 by Mitra-2004 (MIT).
- **Station data:** [Wikidata](https://www.wikidata.org/wiki/Q59155700) (CC0); Wikipedia ["Pink Line (Pune Metro)"](https://en.wikipedia.org/wiki/Pink_Line_(Pune_Metro)) (CC BY-SA 4.0); station locations © OpenStreetMap contributors. Not an official dataset and not an official Pune Metro app.
- **Ticket channels:** as reported by [Punekar News](https://www.punekarnews.in/?p=248468) and [Free Press Journal](https://www.freepressjournal.in/pune/pune-metro-line-3-to-offer-whatsapp-qr-tickets-ncmc-cards-upi-payments-heres-how-youll-travel).
- **Libraries:** three.js (MIT, vendored).
- **Licence:** MIT (see `LICENSE`).
