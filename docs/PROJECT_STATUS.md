# Project status

_Last updated: Fri 4 Dec 2026, pre-event setup (₹0 plan). No feature code before 5 Dec._

## Done
- [x] Repo cut down to docs, data, secret scan and the Vercel redirect (the Next.js/Cloud Run scaffold remains in history)
- [x] Public repo https://github.com/yugrajmangate-dev/vaatsathi; pre-push secret scan active
- [x] Static teaser generated in AI Studio (account yugrajmangate@gmail.com), with invented station names and interactivity removed
- [x] `vercel.json`: temporary redirect to the GitHub repo (so the mirror never 404s)
- [x] `docs/PLAN.md`, `docs/DESIGN.md`, `docs/PROMPTS.md`, `docs/AISTUDIO_BUILD_PROMPTS.md`
- [x] `data/pink-line-stations.json`: 23 stations, 19 open; Wikidata (CC0) + Wikipedia (CC BY-SA)

## Blocked on humans
- [ ] **Cloud Run test deployment (required before 5 Dec):** yugrajmangate@gmail.com is not eligible for AI Studio's Starter tier. An eligible teammate's personal Google account must recreate the teaser (`DEPLOY.md`) and Publish.
- [ ] **Vercel project `vaatsathi-x007`:** vercel.com needs a sign-in.
- [ ] After the URL exists: put it on README line 1 and in `vercel.json`, push, then tag `pre-event-setup`.

## Known issues / to verify
- Hindi station names and the Marathi/Hindi UI labels need a native-speaker check.
- Coordinates for Shivaji Nagar and District Court are shared with Line 1 station complexes (flagged in the data).
- Prompts in `PROMPTS.md` §4 not yet run in AI Studio (needs the publishing account's key).
