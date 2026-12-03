# Project status

_Last updated: Fri 4 Dec 2026, end of pre-event setup (₹0 plan). No feature code before 5 Dec._

## Done
- [x] Public repo https://github.com/yugrajmangate-dev/vaatsathi; pre-push secret scan active
- [x] **Required Cloud Run test deployment:** static teaser live at https://vaatsathi-77383900431.asia-south1.run.app (also https://vaatsathi.ai.studio), published from AI Studio app "VaatSathi" on the publishing account (see private notes; Starter tier, project `ambient-lantern-dg33w`)
- [x] Vercel mirror `vaatsathi-x007` redirects every path to the Cloud Run URL (`vercel.json`)
- [x] `docs/PLAN.md`, `docs/DESIGN.md`, `docs/PROMPTS.md`, `docs/AISTUDIO_BUILD_PROMPTS.md`, `docs/DEPLOY.md`
- [x] `data/pink-line-stations.json`: 23 stations, 19 open; Wikidata (CC0) + Wikipedia (CC BY-SA)
- [x] Tag `pre-event-setup` on the final pre-event commit

## Next (5 Dec)
- [ ] Build in the SAME AI Studio app and republish (`AISTUDIO_BUILD_PROMPTS.md` P1–P7)
- [ ] Export ZIP → `app/`, README live sections, writeup, submit before 14:00

## Known issues / to verify
- Hindi station names and the Marathi/Hindi UI labels need a native-speaker check.
- Coordinates for Shivaji Nagar and District Court are shared with Line 1 station complexes (flagged in the data).
- Prompts in `PROMPTS.md` §4 not yet run in AI Studio.
