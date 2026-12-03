🚀 Live app (official, Cloud Run): _added after the pre-event test deployment_ · Mirror: https://vaatsathi-x007.vercel.app

# VaatSathi (वाटसाथी)

A Marathi / Hindi / English companion for first-time, elderly, low-literacy and visually impaired riders on Pune Metro's Pink Line: photograph a sign, ask by voice, and hear one clear next step, plus Google Maps directions for the last mile.

**Gemini API via Google AI Studio, deployed on Google Cloud Run.** The app is built live on 5 Dec 2026 on a moving Pink Line train at GDG Pune's *Build with Gemini: Pune Metro Edition*.

> **Pre-event state.** Until 5 Dec this repository holds only plans, specs, prompts, station data and deploy config. The tag `pre-event-setup` marks exactly what existed before the event.

## How Gemini is used (planned)

| Capability | Model | What it does |
|---|---|---|
| Vision | `gemini-3.8-flash` | Reads a photographed sign, exit board, route map or ticket screen |
| Audio understanding | `gemini-3.8-flash` | Understands the spoken question in Marathi, Hindi or English |
| Reasoning | `gemini-3.8-flash` | Combines photo + question + station context into ONE next step (structured JSON) |
| Speech | `gemini-3.8-flash-tts` | Speaks the answer in the rider's language |

Last mile: Google Maps directions links from the station to the rider's destination.

## Repository

| Path | Contents |
|---|---|
| `docs/PLAN.md` | Event rules, verified decisions, architecture, day plan, risks, demo script, writeup template |
| `docs/DESIGN.md` | Screens, states, component tree, accessibility, trilingual labels, 3D spec |
| `docs/PROMPTS.md` | Gemini system prompt, response schema, TTS settings, test inputs |
| `docs/AISTUDIO_BUILD_PROMPTS.md` | Ordered Google AI Studio Build prompts for 5 Dec, with acceptance checks |
| `docs/DEPLOY.md` | AI Studio Publish → Cloud Run, Vercel redirect mirror, rollback |
| `data/pink-line-stations.json` | 23 Pink Line stations (19 open): names, coordinates, status, sources |
| `scripts/secret-scan.sh` | Secret scan, run by `.githooks/pre-push` (`git config core.hooksPath .githooks`) |

Demo video: _added on 5 Dec_

## Team (I²IT Pune)

Ved Khairnar (Lead) · Yugraj Mangate · Rajesh Kakade · Gaurav Ghanwat

## Credits

- Event: GDG Pune, *Build with Gemini: Pune Metro Edition*, 5 Dec 2026 (DevFest Pune 2026).
- Station data: [Wikidata](https://www.wikidata.org/wiki/Q59155700) (CC0) and Wikipedia, ["Pink Line (Pune Metro)"](https://en.wikipedia.org/wiki/Pink_Line_(Pune_Metro)) (CC BY-SA 4.0). Not an official dataset.
- Original design; no Pune Metro, Maha-Metro, PMRDA or Google logos or artwork.
