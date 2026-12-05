# Project status

_Last updated: Sat 5 Dec 2026, 09:45 IST. Day-of setup done on the local branch `build`. Nothing has been pushed; app code starts after START BUILD._

## Done
- [x] Public repo https://github.com/yugrajmangate-dev/vaatsathi (`main` + tag `pre-event-setup`, unchanged today)
- [x] Required Cloud Run test deployment: static teaser at https://vaatsathi-77383900431.asia-south1.run.app (AI Studio, publishing account; untouched)
- [x] Local branch `build`:
  - Next.js 16 scaffold restored; all dependencies installed (offline-ready).
  - `npm run build` and `npm run lint` pass; secret scan clean.
- [x] Gemini key in `.env.local` (gitignored, mode 600). Models verified: `gemini-3.8-flash`, `gemini-3.8-flash-tts` (`PLAN.md` §2a)
- [x] Vercel CLI logged in and linked to `vaatsathi-x007`:
  - `GEMINI_API_KEY`, `GEMINI_MODEL` and `GEMINI_TTS_MODEL` set for Preview + Production (sensitive).
  - Preview deploy Ready; `/api/health` ok.
  - Production still redirects to Cloud Run.
- [x] Vercel Hobby limits recorded (`PLAN.md` §2a); `maxDuration` 60 s on `app/api/**`
- [x] `scripts/deploy-cloudrun.sh` + `DEPLOY.md` §5 prepared for GDG credits (not run)
- [x] `docs/BUILD_PROMPTS_CLAUDE_CODE.md` (P1 → P2 → P3 → P5 → P4 → P6, E1–E4)

## Live (5 Dec, 12:00)
- [x] **Cloud Run (real app):** https://vaatsathi-785491220359.asia-south1.run.app, project `gdp-event-acst5j` (GDG event credit, temporary billing until 23:47 tonight), service `vaatsathi`, `asia-south1`, revision `vaatsathi-00001-dq5`. Real Marathi question answered in ~10 s.
- [x] Gemini key from the event project in `.env.local`, Vercel (Preview + Production) and Secret Manager (`gemini-api-key`).
- [x] Vercel preview with the real key: Hindi question answered in ~18 s.

## Next
- [ ] Before boarding: photos of real signs → `~/Desktop/metrohack/test-photos/`; phones logged in to Vercel (or a Share link)
- [ ] Ask GDG at check-in: Google Cloud credits for Cloud Run? Is the teammate's friend's early repo a problem?
- [ ] After departure: START BUILD → P1 … P6; then SHIP (`DEPLOY.md` §4)

## Known issues / to verify
- **Cloud Run URL:** the submission asks for one. Without GDG credits, the real app is only on Vercel (decide at SHIP).
- **Unverified wording:** Hindi station names and the Marathi/Hindi labels need a native-speaker check.
- **Coordinates:** Shivaji Nagar and District Court share coordinates with the Line 1 station complexes.
- **Friend's repo:** https://github.com/Mitra-2004/vaatsathi (all rights reserved, built before the clock). Reference only; none of its code is used.
