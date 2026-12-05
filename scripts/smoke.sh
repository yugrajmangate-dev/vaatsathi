#!/usr/bin/env bash
# Smoke-test the live deployments: / must be 200 and /api/health must return ok.
#   scripts/smoke.sh                       # Cloud Run URL from gcloud + the Vercel mirror
#   scripts/smoke.sh https://some-url ...  # explicit URLs
set -uo pipefail

VERCEL_URL="https://vaatsathi-x007.vercel.app"
if [ "$#" -gt 0 ]; then
  urls=("$@")
else
  run_url="$(gcloud run services describe vaatsathi --region asia-south1 --format='value(status.url)' 2>/dev/null || true)"
  urls=()
  [ -n "$run_url" ] && urls+=("$run_url")
  urls+=("$VERCEL_URL")
fi

fail=0
for u in "${urls[@]}"; do
  code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$u/")"
  health="$(curl -s --max-time 20 "$u/api/health")"
  if [ "$code" = "200" ] && echo "$health" | grep -q '"ok":true'; then
    echo "OK    $u  (/ $code)  $health"
  else
    echo "FAIL  $u  (/ $code)  ${health:-no response}"; fail=1
  fi
done
exit "$fail"
