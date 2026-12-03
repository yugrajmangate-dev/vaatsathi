# Deploy runbook: Cloud Run (official) + Vercel (mirror)

One codebase, two deploys. A `git push` to `main` updates both, so on the train a single small push ships everything.

```mermaid
flowchart LR
  dev[Laptop: git push main] --> gh[GitHub: yugrajmangate-dev/vaatsathi]
  gh -->|Cloud Build trigger, builds Dockerfile| run[Cloud Run: vaatsathi, asia-south1<br/>OFFICIAL app for judges]
  gh -->|Vercel Git integration| vc[Vercel: vaatsathi-x007.vercel.app<br/>mirror]
  sm[(Secret Manager: gemini-api-key)] --> run
```

| | Cloud Run (official) | Vercel (mirror) |
|---|---|---|
| URL | `[CLOUD_RUN_URL]` (recorded after the test deploy) | https://vaatsathi-x007.vercel.app |
| Build | `Dockerfile` → `.next/standalone/server.js` on `$PORT` | Vercel's Next.js builder (ignores the Dockerfile) |
| Secrets | `GEMINI_API_KEY` from Secret Manager | Project env var |
| Manual fallback | `scripts/deploy-cloudrun.sh` | Redeploy in the dashboard |

Check either one at any time: `npm run smoke` (/ must be 200, `/api/health` must be ok). `/api/health` also returns `platform` and `revision`, so you can see whether the latest push is live.

---

## Environment variables

| Name | Where | Value |
|---|---|---|
| `GEMINI_API_KEY` | Cloud Run (secret `gemini-api-key`), Vercel (Production), local `.env.local` | Key from https://aistudio.google.com/apikey. Server-only: never `NEXT_PUBLIC_`, never committed |
| `GEMINI_MODEL` | Cloud Run env var, Vercel, `.env.local` | Recorded in `PLAN.md` after the `/v1beta/models` check |
| `GEMINI_TTS_MODEL` | Cloud Run env var, Vercel, `.env.local` | Recorded in `PLAN.md` |

Cloud Run sets `PORT` (8080) and `K_REVISION` itself. Never set `PORT` manually.

---

## One-time setup (before 5 Dec)

Replace `[GCP_PROJECT_ID]` everywhere. Ask before running anything that creates resources or costs money.

1. **Project + billing + budget** (console.cloud.google.com): create project `vaatsathi`, link billing, then Billing → Budgets & alerts → budget ₹500 with alerts at 50 / 90 / 100 %.
2. **CLI login** on the deploying Mac:
   ```bash
   brew install --cask gcloud-cli      # the old cask name google-cloud-sdk also works
   gcloud auth login
   gcloud config set project [GCP_PROJECT_ID]
   ```
3. **Enable APIs:**
   ```bash
   gcloud services enable run.googleapis.com cloudbuild.googleapis.com \
     artifactregistry.googleapis.com secretmanager.googleapis.com
   ```
4. **Build permission.** Source deploys build as the Compute Engine default service account. In new projects it may need Cloud Run Builder. If the first deploy fails with a permission error, run:
   ```bash
   PROJECT_NUMBER=$(gcloud projects describe [GCP_PROJECT_ID] --format='value(projectNumber)')
   gcloud projects add-iam-policy-binding [GCP_PROJECT_ID] \
     --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
     --role="roles/run.builder"
   ```
   The grant takes a couple of minutes to apply.
5. **Test deploy (the REQUIRED pre-event deployment):**
   ```bash
   gcloud run deploy vaatsathi --source . --region asia-south1 --allow-unauthenticated \
     --max-instances 3 --memory 512Mi --timeout 60
   ```
   The first run asks to create the Artifact Registry repository for source deploys: answer yes. Then `npm run smoke`.
   `.gcloudignore` keeps `node_modules`, `.next` and `.env*` out of the upload (a few hundred KB instead of hundreds of MB).
6. **Gemini key into Secret Manager**, without it touching disk, chat or shell history:
   ```bash
   read -rs KEY && printf '%s' "$KEY" | gcloud secrets create gemini-api-key \
     --replication-policy=automatic --data-file=- ; unset KEY
   PROJECT_NUMBER=$(gcloud projects describe [GCP_PROJECT_ID] --format='value(projectNumber)')
   gcloud secrets add-iam-policy-binding gemini-api-key \
     --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
     --role="roles/secretmanager.secretAccessor"
   ```
   Bind it to the service. The teaser ignores it, so the app finds it ready on 5 Dec:
   ```bash
   gcloud run services update vaatsathi --region asia-south1 \
     --update-secrets GEMINI_API_KEY=gemini-api-key:latest \
     --update-env-vars GEMINI_MODEL=<from PLAN.md>,GEMINI_TTS_MODEL=<from PLAN.md>
   ```
7. **Continuous deployment from GitHub** (console, needs a browser): Cloud Run → `vaatsathi` → **Connect to repo / Set up continuous deployment** → Cloud Build → GitHub → **Authenticate** (installs the Cloud Build GitHub app; grant it only `vaatsathi`) → select the repo → branch `^main$` → build type **Dockerfile**, source location `/Dockerfile` → Save. Then push a trivial commit and confirm that `revision` in `/api/health` changes. Also confirm the secret is still bound: `gcloud run services describe vaatsathi --region asia-south1`.
8. **Vercel mirror** (vercel.com → Add New → Project): import `yugrajmangate-dev/vaatsathi`, project name `vaatsathi-x007`, framework Next.js (auto-detected), root `./`, no build overrides → Deploy. Confirm https://vaatsathi-x007.vercel.app shows the teaser (if Vercel assigned another domain, add this one under Settings → Domains). Add `GEMINI_API_KEY`, `GEMINI_MODEL` and `GEMINI_TTS_MODEL` under Settings → Environment Variables (Production), then redeploy.

---

## Build day (5 Dec)

- **Every push to `main`** auto-deploys both. Cloud Build takes a few minutes; watch it in Cloud Build → History, or run `gcloud builds list --limit 3`.
- **Before judging (~13:30):** keep one warm instance. Service-level setting, no new revision:
  ```bash
  gcloud run services update vaatsathi --region asia-south1 --min=1
  ```
  **After the event (17:00): set it back** with `--min=0`.
- **If the trigger doesn't fire:** `scripts/deploy-cloudrun.sh`. It runs the secret scan, deploys from source and curls `/api/health`.

## Rollback

- **Cloud Run:**
  ```bash
  gcloud run revisions list --service vaatsathi --region asia-south1
  gcloud run services update-traffic vaatsathi --region asia-south1 --to-revisions=<GOOD_REVISION>=100
  # after a fix is deployed, send traffic back to the newest revision:
  gcloud run services update-traffic vaatsathi --region asia-south1 --to-latest
  ```
- **Vercel:** Dashboard → Deployments → previous good deployment → Instant Rollback. Afterwards, check that new pushes are promoted to production again.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Container failed to start / port timeout | Server not on `$PORT` or not on `0.0.0.0` | The Dockerfile sets `HOSTNAME=0.0.0.0`; `server.js` reads `PORT`. Don't override `CMD` |
| `.next/standalone` missing in build | `output: "standalone"` removed from `next.config.ts` | Restore it |
| Permission denied during build | Build service account lacks a role | Step 4 above |
| App says key missing on Cloud Run | Secret not bound, or accessor role missing | Step 6, then `gcloud run services describe` |
| `413` / upload fails only on Vercel | Vercel Functions accept request bodies up to 4.5 MB | Keep image + audio under 4 MB (client compresses to 1280 px JPEG, clips ≤ 15 s) |
| Push blocked by the pre-push hook | Secret scan found something | Remove it. If a real key was ever pushed, rotate it in AI Studio. `--no-verify` only for confirmed false positives |

## Verified facts (4 Dec 2026)

- `gcloud run deploy --help` (gcloud 594.0.1): `--source` builds the Dockerfile when present, else buildpacks, and honours `.gcloudignore`. `--set-env-vars` / `--set-secrets` remove all existing values first; `--update-env-vars` / `--update-secrets` merge. `--min` / `--max` are service-level and need no new revision. `--cpu-boost` is on by default for new services.
- `gcloud run services update-traffic --help`: rollback with `--to-revisions=REV=100`; `--to-latest` restores routing to the newest revision.
- Build service account and `roles/run.builder`: https://docs.cloud.google.com/run/docs/configuring/services/build-service-account
- Continuous deployment: https://docs.cloud.google.com/run/docs/continuous-deployment-with-cloud-build. The console labels came from a search summary, so confirm them on screen.
- Vercel Functions: request body limit 4.5 MB; Hobby duration 300 s default and max (https://vercel.com/docs/functions/limitations).
- Vercel Node.js: 26.x (default), 24.x and 22.x; `engines.node` overrides the project setting, and `>=22` resolves to the latest 26.x (https://vercel.com/docs/functions/runtimes/node-js/node-js-versions).
- Next.js standalone output: `node_modules/next/dist/docs/app/api-reference/config/next-config-js/output.md`. `.env` / `.env.production` are copied into the standalone folder, which is why `.dockerignore` excludes `.env*`.
