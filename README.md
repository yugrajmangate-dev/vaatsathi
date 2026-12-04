🚀 Live app (Cloud Run): https://vaatsathi-77383900431.asia-south1.run.app · Mirror: https://vaatsathi-x007.vercel.app

# VaatSathi (वाटसाथी)

A Marathi / Hindi / English companion for first-time, elderly, low-literacy and visually impaired riders on Pune Metro's Pink Line: photograph a sign, ask by voice, and hear one clear next step, plus Google Maps directions for the last mile.

**Why it matters:** the Pink Line averaged about 40,700 passenger journeys a day in its first 27 days of service ([Free Press Journal, 1 Dec 2026](https://www.freepressjournal.in/pune/pune-metro-line-3-crosses-11-lakh-journeys-19-stations-now-operational-4-await-opening)).

## How VaatSathi uses Gemini (built live on 5 Dec in Google AI Studio)

1. **Multimodal input:** one photo (sign / exit board / route map) + one spoken question in Marathi, Hindi or English, sent together to `gemini-3.8-flash`.
2. **Reasoning with context:** station context from `data/pink-line-stations.json` + photo + question → structured JSON (answer, nextStep, language, confidence). One clear next step; never invents exits or lift status.
3. **Spoken answers:** `gemini-3.8-flash-tts` reads the answer aloud in the rider's language (for visually impaired and low-literacy riders).
4. **Last mile:** Gemini picks out where the rider is heading, and the app opens Google Maps directions (walk / auto / feeder bus) from the exact station. Grounding with Google Maps is a stretch goal if event Google Cloud credits are available (it is not on the free tier).
5. **Accessibility:** Simple View with large text and high contrast, plus voice-first use.

## Demo plan on the Pink Line (5 Dec)

- 11:00–13:00: build in AI Studio Build mode, Republish to the same Cloud Run URL.
- Live demo: photograph a real Pink Line sign on the train, ask in Marathi by voice, hear the answer.

**Gemini API via Google AI Studio, deployed on Google Cloud Run.** Built live on 5 Dec 2026 on a moving Pink Line train at GDG Pune's *Build with Gemini: Pune Metro Edition*.

> **Pre-event state.** Until 5 Dec this repository holds only plans, specs, prompts, station data and deploy config. The tag `pre-event-setup` marks exactly what existed before the event.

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
