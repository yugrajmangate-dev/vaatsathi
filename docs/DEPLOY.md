# Deploy runbook (5 Dec 2026)

The app is a Next.js app built on the **local** branch `build`. Until the lead pastes **SHIP**:

- **No pushes and no production deploys.** Testing uses Vercel CLI preview deploys only.
- **Left as they are:** GitHub (`main` and the tag `pre-event-setup`), Vercel production (still redirecting to Cloud Run) and the AI Studio teaser on Cloud Run.

```mermaid
flowchart LR
  dev[Laptop: branch build<br/>.env.local] -->|vercel deploy, preview only| prev[Preview URL<br/>Vercel Authentication]
  dev -->|SHIP: merge to main + push| gh[GitHub main]
  gh -->|Vercel Git integration| prod[vaatsathi-x007.vercel.app<br/>production]
  dev -.->|only with GDG credits:<br/>scripts/deploy-cloudrun.sh| run[Cloud Run: new service URL]
  teaser[AI Studio teaser<br/>vaatsathi-77383900431...run.app] -.- note[stays live, untouched]
```

| Link | Role now | After SHIP |
|---|---|---|
| https://vaatsathi-77383900431.asia-south1.run.app (also https://vaatsathi.ai.studio) | Required Cloud Run test deployment (static teaser, AI Studio app "VaatSathi" on the publishing account, see private notes) | Unchanged, unless the lead decides otherwise |
| https://vaatsathi-x007.vercel.app | Redirects to the Cloud Run teaser (`vercel.json` on `main`) | Serves the real app (`vercel.json` on `build` has no redirect) |
| Vercel preview URLs | Phone testing during the build (behind Vercel Authentication) | n/a |
| https://github.com/yugrajmangate-dev/vaatsathi | Public repo; `main` = pre-event docs | `main` = the app |

## 1. Local secrets: `.env.local` (gitignored, never printed)

Run in **your own terminal** (zsh); the key is read silently:

```bash
cd ~/Desktop/metrohack/vaatsathi && read -rs "k?Gemini API key (hidden): " && echo && (umask 077; printf 'GEMINI_API_KEY=%s\nGEMINI_MODEL=gemini-3.8-flash\nGEMINI_TTS_MODEL=gemini-3.8-flash-tts\n' "$k" > .env.local) && unset k && echo "saved .env.local"
```

To check it without showing values: `awk -F= '{print $1, (length($2)>0 ? "set" : "EMPTY")}' .env.local`.

## 2. Models check (one call; the key never appears in a command line)

```bash
cd ~/Desktop/metrohack/vaatsathi
curl -sS -H @<(printf 'x-goog-api-key: %s\n' "$(grep '^GEMINI_API_KEY=' .env.local | cut -d= -f2-)") \
  "https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000" \
  | jq -r '.models[] | select(.name | test("gemini-3\\.8-flash")) | [.name, (.supportedGenerationMethods | join(",")), .inputTokenLimit, .outputTokenLimit] | @tsv'
```

Results are recorded in `PLAN.md` §2a. The models list does not report accepted audio MIME types. Those come from https://aistudio.google.com/docs/audio (`PLAN.md` §2).

## 3. Vercel CLI: link, env vars, preview deploys

The CLI is installed (`vercel --version` → 65.4.0). A person runs `vercel login` once. Then:

```bash
cd ~/Desktop/metrohack/vaatsathi
vercel link --yes --project vaatsathi-x007          # writes .vercel/ (gitignored)

# Env vars for Preview and Production. Values are piped from .env.local, never echoed or passed as flags.
for e in preview production; do
  grep '^GEMINI_API_KEY=' .env.local | cut -d= -f2- | tr -d '\n' | vercel env add GEMINI_API_KEY "$e" --sensitive --yes
  grep '^GEMINI_MODEL=' .env.local | cut -d= -f2- | tr -d '\n' | vercel env add GEMINI_MODEL "$e" --yes
  grep '^GEMINI_TTS_MODEL=' .env.local | cut -d= -f2- | tr -d '\n' | vercel env add GEMINI_TTS_MODEL "$e" --yes
done
vercel env ls                                        # names and environments only

vercel deploy                                        # PREVIEW from local files. Never add --prod before SHIP.
vercel curl <preview-url>/api/health                 # bypasses preview protection from the laptop
```

- **What gets uploaded:** `vercel deploy` uploads the working tree minus `.vercelignore`, which excludes `.env*`, `docs/PRIVATE_NOTES.md`, `docs/PASTE_PACK.md`, `.git`, `node_modules` and `.next`. Vercel builds it with the project's Preview env vars.
- **Build config:** `vercel.json` on `build` sets `"framework": "nextjs"` and `maxDuration` 60 s for `app/api/**`. The Hobby limits are in `PLAN.md` §2a.
- **Opening previews on a phone:** preview URLs are behind Vercel Authentication. Either log in to Vercel on the phone, or open the deployment in the Vercel dashboard → **Share** and send the link to the team chat.
- **Production is untouched:** adding Production env vars does not redeploy anything. Production changes only at SHIP.

## 4. SHIP (prepared; run only after the lead pastes "SHIP")

1. **Choose what line 1 of the README points to.** The submission asks for a live Cloud Run URL. Pick one:
   - **(a) GDG credits arrived:** run section 5 first and use the new Cloud Run URL.
   - **(b) No credits:** the real app is on https://vaatsathi-x007.vercel.app, and the Cloud Run test deployment is still the static teaser. Ask the organisers whether the Vercel URL is acceptable. Never enable billing without credits.
2. Then run:
   ```bash
   cd ~/Desktop/metrohack/vaatsathi
   scripts/secret-scan.sh
   git switch main && git merge --ff-only build
   git push origin main        # the pre-push hook re-runs the scan; Vercel builds production from main
   curl -fsS https://vaatsathi-x007.vercel.app/api/health && echo
   ```
3. **If Vercel does not build from the push** (Git integration off): run `vercel deploy --prod` from `main`.
4. **Rollback:** `vercel rollback` restores the previous production deployment, which was the redirect.

## 5. Cloud Run with GDG credits (prepared, NOT run)

Everything here creates cloud resources that are billed against the credits. Run it only after the lead confirms the credits are redeemed. **Never link a personal card.**

```bash
gcloud auth login                                    # a person signs in
gcloud billing accounts list                         # find the GDG credits billing account ID
# Use a NEW project for the credits. Do not link billing to ambient-lantern-dg33w (the AI Studio Starter-tier teaser).
gcloud projects create <project-id> --name="VaatSathi"
gcloud billing projects link <project-id> --billing-account=<BILLING_ACCOUNT_ID>
PROJECT=<project-id> scripts/deploy-cloudrun.sh      # first deploy: APIs, secret, IAM, build, deploy, health check
PROJECT=<project-id> SKIP_SETUP=1 scripts/deploy-cloudrun.sh   # later deploys
```

What `scripts/deploy-cloudrun.sh` does:

1. Runs the secret scan.
2. Checks that billing is enabled on the project.
3. Enables the Run, Cloud Build, Artifact Registry and Secret Manager APIs.
4. Stores `GEMINI_API_KEY` from `.env.local` in Secret Manager (`gemini-api-key`) through a pipe, so the value is never printed.
5. Grants the default compute service account two roles: secret access, and `roles/run.builder`, which source deploys need ([Cloud Run docs](https://docs.cloud.google.com/run/docs/configuring/services/build-service-account)).
6. Deploys:
   ```text
   gcloud run deploy vaatsathi --source . --region asia-south1 --allow-unauthenticated \
     --max-instances 3 --memory 512Mi --cpu 1 --timeout 60 \
     --update-secrets GEMINI_API_KEY=gemini-api-key:latest \
     --update-env-vars GEMINI_MODEL=...,GEMINI_TTS_MODEL=... --quiet
   ```
7. Curls `/api/health`.

Optional, for judging: keep one instance warm with `gcloud run services update vaatsathi --region asia-south1 --project <project-id> --min-instances 1`. It costs credits, so ask the lead first. Set it back to 0 after judging.

## 6. AI Studio teaser on Cloud Run (live, untouched)

This is the required pre-event Cloud Run test deployment. It was published from AI Studio's Starter tier on the publishing account (see private notes): app "VaatSathi", project `ambient-lantern-dg33w`, service `vaatsathi`, `asia-south1`.

- Our first account was **not eligible** for the Starter tier (https://aistudio.google.com/docs/aistudio-deploying). Workspace accounts and accounts with prior paid billing are excluded.
- **Do not republish it, and do not create new AI Studio apps**, unless the lead decides to. The Starter tier allows only 2 apps.
- To recreate or roll it back, see the history of this file (commit `980a10b`).

## Secret safety

- **The repo is public.** Enable the pre-push secret scan once per clone with `git config core.hooksPath .githooks`; `npm ci` does this too.
- **Where the key may live:** `.env.local` (gitignored), Vercel env vars (sensitive) and Secret Manager. Nowhere else.
- **Kept out of every upload:** `.env*` and `docs/PRIVATE_NOTES.md` are excluded via `.gitignore`, `.vercelignore`, `.dockerignore` and `.gcloudignore`.
- **If a key is ever exposed:** rotate it at https://aistudio.google.com/apikey on the publishing account, then update `.env.local`, Vercel and Secret Manager.
