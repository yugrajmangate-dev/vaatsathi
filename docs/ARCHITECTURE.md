# VaatSathi: architecture

A Marathi / Hindi / English companion for Pune Metro Pink Line riders, built live on 5 Dec 2026 at GDG Pune's *Build with Gemini: Pune Metro Edition*. The app must run on the **Gemini API**.

## Stack (since 5 Dec 12:15, branch `mitra-base`)

- Base: the teammate's VaatSathi 3.0 app (MIT). Zero-dependency Node 22+ server `server.mjs` + vanilla ES modules in `public/` (no build step). Tests: `node --test test/*.test.mjs`.
- Gemini via REST from `server.mjs` (`GEMINI_MODEL` / `GEMINI_MAPS_MODEL` default `gemini-3.8-flash`, `GEMINI_TTS_MODEL` `gemini-3.8-flash-tts`).
- Our additions: `public/locate.mjs` (live GPS), `public/history.mjs` + `public/hub-extras.mjs` (tickets, history), `/line-3d` (three.js vendored in `public/vendor`).
- **Deploy:**
  - **Now:** Vercel free (`vercel.json`; `api/server.mjs` wraps the `server.mjs` handler; pushing `main` deploys production).
  - **Paused:** Cloud Run (`Dockerfile`, `scripts/deploy-cloudrun.sh`, project `gdp-event-acst5j`). The GDG credit ended.
- The earlier Next.js app is kept on branch `build`.

## Where things are

| What | File |
|---|---|
| Event rules, verified facts, Vercel limits, API contract, day plan | `docs/PLAN.md` |
| Screens, states, tokens, labels, 3D spec | `docs/DESIGN.md` |
| Gemini system prompt, response schema, TTS settings, test inputs | `docs/PROMPTS.md` |
| The only source of station facts | `data/pink-line-stations.json` |
| Preview, SHIP and Cloud Run commands | `docs/DEPLOY.md` |
| Status and decision log | `docs/PROJECT_STATUS.md`, `docs/NOTES.md` |

## Commands

```bash
PORT=8787 node --env-file=.env.local server.mjs   # http://localhost:8787
node --test test/*.test.mjs                        # must pass before every commit
scripts/secret-scan.sh # also runs in the pre-push hook
```

## Secrets

- **Where secrets live:** `GEMINI_API_KEY`, `GEMINI_MODEL` and `GEMINI_TTS_MODEL` are in `.env.local` (gitignored) and in Vercel env vars.
- **Server-side only:** never `NEXT_PUBLIC_`; never print, log or commit the key.
- **Kept out of uploads:** `.env*` and `docs/PRIVATE_NOTES.md` are excluded via `.gitignore`, `.vercelignore`, `.dockerignore` and `.gcloudignore`.
- **No personal email addresses** in tracked files. Refer to "the publishing account (see private notes)".
