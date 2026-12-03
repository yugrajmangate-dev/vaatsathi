# Project status

_Last updated: Fri 4 Dec 2026, pre-event setup. No feature code before 5 Dec._

## Done
- [x] Scaffold: Next.js 16.5 + TS + Tailwind 4, all build-day deps installed, standalone output, Dockerfile (node:26-slim), `.dockerignore`, `.gcloudignore`, self-hosted Devanagari font
- [x] Static teaser at `/` and `GET /api/health`, verified on the local standalone server and in Chrome
- [x] Deploy tooling: `scripts/deploy-cloudrun.sh`, `scripts/secret-scan.sh` + pre-push hook, `scripts/smoke.sh`, `docs/DEPLOY.md`

## In progress / blocked on humans
- [ ] GitHub repo `yugrajmangate-dev/vaatsathi` (public) does not exist yet
- [ ] GCP project + billing + budget alert; `gcloud auth login` on the deploying Mac
- [ ] Required Cloud Run test deploy (`vaatsathi`, asia-south1)
- [ ] Gemini API key (AI Studio) → Secret Manager; model ID check via `/v1beta/models`
- [ ] Continuous deployment (Cloud Build trigger) + Vercel import (`vaatsathi-x007`)

## Next (docs, in order)
- [ ] `PLAN.md` (verified model IDs, audio MIME, JSON + Maps decision, day plan, risks, demo outline)
- [ ] `docs/DESIGN.md`, `docs/PROMPTS.md`
- [ ] `CLAUDE.md` + `docs/BUILD_PROMPTS.md` (verbatim PART B)
- [ ] `data/pink-line-stations.json` (sourced; unverified fields flagged)
- [ ] README skeleton, `docs/FINAL_WRITEUP_TEMPLATE.md`, `docs/DEMO_SCRIPT.md`
- [ ] Secret scan → push → tag `pre-event-setup`

## Known issues
- None in code. Native-speaker check pending for the Marathi/Hindi teaser taglines.
