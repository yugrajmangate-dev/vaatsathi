#!/usr/bin/env bash
# Manual Cloud Run deploy: the FALLBACK if the GitHub -> Cloud Build trigger fails.
# Builds the Dockerfile in Cloud Build (no local Docker needed), deploys, then curls /api/health.
#
#   scripts/deploy-cloudrun.sh                  # teaser/app only (keeps existing env vars and secrets)
#   WITH_GEMINI=1 GEMINI_MODEL=... GEMINI_TTS_MODEL=... scripts/deploy-cloudrun.sh
#                                               # also binds the gemini-api-key secret + model env vars
#
# Uses --update-* flags on purpose: --set-env-vars / --set-secrets would REMOVE all existing values first
# (gcloud run deploy --help, gcloud 594.0.1).
set -euo pipefail

SERVICE="${SERVICE:-vaatsathi}"
REGION="${REGION:-asia-south1}"
PROJECT="${PROJECT:-$(gcloud config get-value project 2>/dev/null || true)}"
MAX_INSTANCES="${MAX_INSTANCES:-3}"   # caps cost/abuse on a public URL with a billed key

if [ -z "$PROJECT" ]; then
  echo "No GCP project set. Run: gcloud config set project <PROJECT_ID>" >&2
  exit 1
fi

cd "$(git rev-parse --show-toplevel)"
scripts/secret-scan.sh

args=(run deploy "$SERVICE"
  --source .
  --project "$PROJECT"
  --region "$REGION"
  --allow-unauthenticated
  --max-instances "$MAX_INSTANCES"
  --memory 512Mi
  --timeout 60
)

if [ "${WITH_GEMINI:-0}" = "1" ]; then
  : "${GEMINI_MODEL:?set GEMINI_MODEL (value recorded in PLAN.md)}"
  : "${GEMINI_TTS_MODEL:?set GEMINI_TTS_MODEL (value recorded in PLAN.md)}"
  args+=(
    --update-secrets "GEMINI_API_KEY=gemini-api-key:latest"
    --update-env-vars "GEMINI_MODEL=${GEMINI_MODEL},GEMINI_TTS_MODEL=${GEMINI_TTS_MODEL}"
  )
fi

echo "+ gcloud ${args[*]}"
gcloud "${args[@]}"

URL="$(gcloud run services describe "$SERVICE" --project "$PROJECT" --region "$REGION" --format='value(status.url)')"
echo "Service URL: $URL"
curl -fsS --max-time 20 "$URL/api/health" && echo
