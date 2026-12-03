# Technical notes and decisions

Newest first. Each entry: decision, why, and how to undo if needed.

## 4 Dec 2026 (late): switch to the ₹0 plan (build in Google AI Studio)

- **Decision:** build the app on 5 Dec in Google AI Studio Build mode and publish from AI Studio to Cloud Run on the free Starter tier. No Google Cloud billing and no gcloud.
- **Why:** zero cost, and it matches the event's required tech ("Google AI Studio or Antigravity, Gemini at the core, deploy on Cloud Run") exactly.
- **Consequences:**
  - The self-managed Next.js + Dockerfile + Cloud Build pipeline was removed before the first push. It is still in git history (commits `fd0b9a1`–`00596c5`) if we ever need it.
  - This repo now holds docs, specs, prompts, station data, the Vercel redirect and the secret scan. On 5 Dec the AI Studio app code is exported here.
  - Vercel no longer hosts an app. `vercel.json` redirects every path to the Cloud Run URL, so the mirror link never 404s and needs no secrets.
  - Grounding with Google Maps is not used: it is not available on the free tier. Last mile = a Google Maps directions link built from the station's coordinates and the destination.
- **Undo:** restore the scaffold with `git checkout 00596c5 -- .`, then follow the old Cloud Run steps in the history of `docs/DEPLOY.md`.

## 4 Dec 2026: pre-event setup (Next.js scaffold, now superseded)

These applied to the removed Next.js scaffold and are kept for the record:
- Node 26 (Active LTS) in Docker; Node 20 is end-of-life. `@google/genai` 3.7 needs Node ≥ 22.
- Cache Components left off. Fonts self-hosted so builds work offline.
- `.gcloudignore` / `.dockerignore` kept `node_modules` and `.env*` out of uploads and images.
- Vercel Functions cap request bodies at 4.5 MB. Irrelevant now that Vercel only redirects.

## Still applies

- **Secrets:** `.env*` is gitignored. `scripts/secret-scan.sh` + `.githooks/pre-push` block pushes containing Google/GitHub/Anthropic keys, PEM keys, service-account JSON or tracked `.env` files. Tested: clean history passes, a planted key-shaped string and a tracked `.env` file both fail. Enable per clone: `git config core.hooksPath .githooks`.
- **Git identity** for this repo is set locally to the GitHub noreply address (`195638141+yugrajmangate-dev@users.noreply.github.com`), matching earlier public repos, so no personal email appears in public history.
- **No copied third-party app code.** Reference material from other repos is used only as facts and ideas, re-verified against the original public sources, with attribution for open data.
