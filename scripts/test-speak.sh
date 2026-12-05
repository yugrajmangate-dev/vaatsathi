#!/usr/bin/env bash
# One real Gemini TTS call. scripts/test-speak.sh [BASE_URL]
set -uo pipefail
BASE="${1:-http://localhost:3000}"
OUT=/tmp/vaatsathi-mr.wav
jq -n '{text:"पुढे सरळ जा आणि उजवीकडे बाहेर पडण्याचा फलक पाहा.",lang:"mr"}' \
  | curl -sS -o "$OUT" -w 'HTTP %{http_code} %{content_type}\n' --max-time 60 -H 'Content-Type: application/json' -d @- "$BASE/api/speak"
if [ "$(head -c 4 "$OUT")" = "RIFF" ]; then
  afinfo "$OUT" | grep -E 'Data format|estimated duration'
  if [ "${PLAY:-1}" = "1" ]; then afplay "$OUT"; fi
else
  echo "Not a WAV (fallback?):"; cat "$OUT"; echo
fi
