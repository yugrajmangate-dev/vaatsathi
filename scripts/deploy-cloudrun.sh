#!/usr/bin/env bash
# Deploy the Next.js app to Google Cloud Run in a project paid for by GDG Pune's Google Cloud credits.
# Builds the Dockerfile in Cloud Build (no local Docker), deploys, then curls /api/health.
#
# DO NOT RUN until the GDG credits are redeemed and linked: once billing is on, builds and requests
# are charged (to the credits). Prerequisites a person does first (docs/DEPLOY.md, "Cloud Run with GDG credits"):
#   gcloud auth login                           # interactive sign-in
#   a project linked to the credits billing account
#   .env.local with GEMINI_API_KEY, GEMINI_MODEL, GEMINI_TTS_MODEL (gitignored)
#
# Usage:
#   PROJECT=<project-id> scripts/deploy-cloudrun.sh               # first deploy: APIs, secret, IAM, then deploy
#   PROJECT=<project-id> SKIP_SETUP=1 scripts/deploy-cloudrun.sh  # later deploys: build + deploy only
#
# The Gemini key goes from .env.local straight into Secret Manager through a pipe. It is never printed,
# never passed as a flag and never baked into the image (.dockerignore / .gcloudignore exclude .env*).
# Uses --update-* flags on purpose: --set-env-vars / --set-secrets would REMOVE all existing values first.
set -euo pipefail

PROJECT="${PROJECT:?set PROJECT=<project-id> (the project linked to the GDG credits billing account)}"
SERVICE="${SERVICE:-vaatsathi}"
REGION="${REGION:-asia-south1}"           # Mumbai, closest to Pune
MAX_INSTANCES="${MAX_INSTANCES:-3}"       # caps cost and abuse on a public URL
SECRET="${SECRET:-gemini-api-key}"
ENV_FILE="${ENV_FILE:-.env.local}"

cd "$(git rev-parse --show-toplevel)"

if [ ! -f "$ENV_FILE" ]; then
  echo "Missing $ENV_FILE (needs GEMINI_API_KEY, GEMINI_MODEL, GEMINI_TTS_MODEL)." >&2
  exit 1
fi
env_value() { grep -E "^$1=" "$ENV_FILE" | tail -1 | cut -d= -f2- | tr -d '\r\n'; }

GEMINI_MODEL="${GEMINI_MODEL:-$(env_value GEMINI_MODEL || true)}"
GEMINI_TTS_MODEL="${GEMINI_TTS_MODEL:-$(env_value GEMINI_TTS_MODEL || true)}"
: "${GEMINI_MODEL:?GEMINI_MODEL is empty (value recorded in docs/PLAN.md)}"
: "${GEMINI_TTS_MODEL:?GEMINI_TTS_MODEL is empty (value recorded in docs/PLAN.md)}"

scripts/secret-scan.sh

billing="$(gcloud billing projects describe "$PROJECT" --format='value(billingEnabled)' 2>/dev/null || true)"
if [ "$(printf '%s' "$billing" | tr '[:upper:]' '[:lower:]')" != "true" ]; then
  echo "Billing is not enabled on $PROJECT. Link the GDG credits billing account first (docs/DEPLOY.md)." >&2
  exit 1
fi

if [ "${SKIP_SETUP:-0}" != "1" ]; then
  echo "+ enabling APIs"
  gcloud services enable run.googleapis.com cloudbuild.googleapis.com \
    artifactregistry.googleapis.com secretmanager.googleapis.com --project "$PROJECT"

  if [ -z "$(env_value GEMINI_API_KEY || true)" ]; then
    echo "GEMINI_API_KEY is empty in $ENV_FILE." >&2
    exit 1
  fi
  if gcloud secrets describe "$SECRET" --project "$PROJECT" >/dev/null 2>&1; then
    echo "+ adding a new version of secret $SECRET (value not shown)"
    env_value GEMINI_API_KEY | gcloud secrets versions add "$SECRET" --project "$PROJECT" --data-file=- >/dev/null
  else
    echo "+ creating secret $SECRET (value not shown)"
    env_value GEMINI_API_KEY | gcloud secrets create "$SECRET" --project "$PROJECT" \
      --replication-policy=automatic --data-file=- >/dev/null
  fi

  PROJECT_NUMBER="$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')"
  COMPUTE_SA="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"
  # Runtime identity reads the key; the same default account builds source deploys and needs Cloud Run Builder.
  # https://docs.cloud.google.com/run/docs/configuring/services/build-service-account
  echo "+ granting $COMPUTE_SA secret access and roles/run.builder"
  gcloud secrets add-iam-policy-binding "$SECRET" --project "$PROJECT" \
    --member "serviceAccount:${COMPUTE_SA}" --role roles/secretmanager.secretAccessor >/dev/null
  gcloud projects add-iam-policy-binding "$PROJECT" \
    --member "serviceAccount:${COMPUTE_SA}" --role roles/run.builder --condition=None >/dev/null
  echo "  (IAM grants can take ~2 minutes to apply; if the first build fails on permissions, wait and rerun with SKIP_SETUP=1)"
fi

args=(run deploy "$SERVICE"
  --source .
  --project "$PROJECT"
  --region "$REGION"
  --allow-unauthenticated
  --max-instances "$MAX_INSTANCES"
  --memory 512Mi
  --cpu 1
  --timeout 120
  --update-secrets "GEMINI_API_KEY=${SECRET}:latest"
  --update-env-vars "GEMINI_MODEL=${GEMINI_MODEL},GEMINI_TTS_MODEL=${GEMINI_TTS_MODEL}"
  --quiet
)

echo "+ gcloud ${args[*]}"
gcloud "${args[@]}"

URL="$(gcloud run services describe "$SERVICE" --project "$PROJECT" --region "$REGION" --format='value(status.url)')"
echo "Service URL: $URL"
curl -fsS --max-time 20 "$URL/api/health" && echo
