# Deploy runbook (₹0 plan): Google AI Studio → Cloud Run, Vercel redirect mirror

No Google Cloud billing, no gcloud. The app is built in Google AI Studio Build mode and published from there to Cloud Run on the free Starter tier. Vercel only redirects to the Cloud Run URL, so the mirror link never 404s.

```mermaid
flowchart LR
  ais[Google AI Studio Build mode<br/>app code + Gemini API] -->|Publish, Starter tier| run[Cloud Run: OFFICIAL live app]
  gh[GitHub: yugrajmangate-dev/vaatsathi<br/>docs, data, vercel.json] -->|Vercel Git integration| vc[vaatsathi-x007.vercel.app]
  vc -->|redirect every path, vercel.json| run
```

| Link | Role | Source of truth |
|---|---|---|
| `[CLOUD_RUN_URL]` | Official live app for judges | AI Studio → Publish |
| https://vaatsathi-x007.vercel.app | Mirror link (redirects to Cloud Run) | `vercel.json` in this repo |
| https://github.com/yugrajmangate-dev/vaatsathi | Public source repo | This repo; the 5 Dec app code is exported here from AI Studio |

## Publish / republish (AI Studio)

1. Open the VaatSathi app in https://ai.studio/build (account that owns the app).
2. **Publish** → keep the same app and URL → confirm. Never choose an option that asks for billing.
3. Open the run.app URL in a signed-out (incognito) window on mobile data. It must load without a Google sign-in.

## Vercel mirror

`vercel.json` redirects every path to the Cloud Run URL (temporary redirect, so it can change without browsers caching it). A push to `main` redeploys it automatically. If the Cloud Run URL ever changes, update `vercel.json` and `README.md` in one commit and push.

## Source code on 5 Dec

The submission needs a public source repo. At the end of the build, export the AI Studio app code into this repo (AI Studio's GitHub/download option). Run `scripts/secret-scan.sh` before pushing; no key may appear in the exported code.

## Rollback

AI Studio keeps checkpoints of the app: restore the last good one, then Publish again. Vercel needs no rollback (it only redirects).

## Secret safety

- The repo is public. Enable the pre-push secret scan once per clone: `git config core.hooksPath .githooks`.
- If a key is ever pushed: rotate it at https://aistudio.google.com/apikey immediately, then remove it from the code.
