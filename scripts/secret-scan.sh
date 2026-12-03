#!/usr/bin/env bash
# Secret scan for a PUBLIC repo with a billed Gemini key. Run before every push:
#   scripts/secret-scan.sh
# The .githooks/pre-push hook runs it automatically once enabled (once per clone):
#   git config core.hooksPath .githooks
# Scans (1) the index (tracked + staged files), (2) tracked .env files, (3) every commit not yet on a remote.
# Exit 1 on any finding. Bypass ONLY for a confirmed false positive: git push --no-verify
set -uo pipefail

cd "$(git rev-parse --show-toplevel)" || exit 2

# Extended regexes. Each is written so it cannot match its own definition here.
PATTERNS=(
  'AIza[0-9A-Za-z_-]{35}'                       # Google API key (Gemini / Maps)
  'ya29\.[0-9A-Za-z_-]{20,}'                     # Google OAuth access token
  '-----BEGIN ([A-Z]+ )*PRIVATE KEY-----'        # PEM private key
  '"private_key_id": *"[0-9a-f]{20,}"'          # Service-account JSON
  'gh[pousr]_[A-Za-z0-9]{36,}'                   # GitHub token
  'github_pat_[A-Za-z0-9_]{40,}'                 # GitHub fine-grained token
  'sk-ant-[A-Za-z0-9_-]{20,}'                    # Anthropic key
  'sk-proj-[A-Za-z0-9_-]{20,}'                   # OpenAI project key
  'GEMINI_API_KEY *[:=] *["'\'']?[A-Za-z0-9_-]{20,}'  # filled-in env assignment
)
REGEX="$(IFS='|'; echo "${PATTERNS[*]}")"
SELF=':(exclude)scripts/secret-scan.sh'
found=0

echo "secret-scan: tracked and staged files (the index, i.e. what gets committed)"
if git grep --cached -I -n -E "$REGEX" -- . "$SELF"; then found=1; fi

echo "secret-scan: env files that must never be tracked"
bad_env="$(git ls-files --cached | grep -E '(^|/)\.env' | grep -v -E '(^|/)\.env\.example$' || true)"
if [ -n "$bad_env" ]; then echo "Tracked env file(s):"; echo "$bad_env"; found=1; fi

echo "secret-scan: commits not yet pushed to any remote"
commits="$(git rev-list HEAD --not --remotes 2>/dev/null || true)"
if [ -n "$commits" ]; then
  for c in $commits; do
    # Only lines ADDED by the commit, excluding this script.
    hits="$(git show --format= --no-color -p "$c" -- . "$SELF" | grep -E '^\+' | grep -E "$REGEX" || true)"
    if [ -n "$hits" ]; then echo "commit $(git rev-parse --short "$c"):"; echo "$hits"; found=1; fi
  done
  echo "  checked $(echo "$commits" | wc -l | tr -d ' ') unpushed commit(s)"
else
  echo "  no unpushed commits"
fi

if [ "$found" -ne 0 ]; then
  echo
  echo "secret-scan: FAILED. Remove the secret, rotate the key in Google AI Studio if it was ever pushed, and retry."
  exit 1
fi
echo "secret-scan: clean"
