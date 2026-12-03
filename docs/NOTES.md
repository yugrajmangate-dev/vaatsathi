# Technical notes and decisions

Newest first. Each entry: decision, why, and how to undo if needed.

## 4 Dec 2026: pre-event setup

- **Node 26 everywhere.** Node 26 is the Active LTS (nodejs.org/dist/index.json, 4 Dec 2026); Node 20 is end-of-life. `@google/genai` 3.7 requires Node ≥ 22. Dockerfile `node:26-slim`, `.nvmrc` = 26, `engines.node` = `>=22` (Vercel resolves this to 26.x). Teammates on Node 22 or 24 still work.
- **`node:*-slim` instead of alpine.** glibc matches the prebuilt native binaries (`@next/swc`, `lightningcss`, `@tailwindcss/oxide`, `sharp`) that the lockfile already lists for linux-x64-gnu. Fewer musl surprises.
- **No BuildKit cache mounts in the Dockerfile** (the official Next.js example has them). Cloud Build's default builder may not enable BuildKit, and a fresh build VM has no cache to reuse anyway.
- **Cache Components / Partial Prefetching OFF.** create-next-app 16.5 enables them by default, but they are opt-in in Next 16 ("enabled everywhere in the next major"). The app is client-heavy with POST route handlers, so it gains nothing, and the classic model is what coding agents know. Re-enable by adding `cacheComponents: true, partialPrefetching: true` to `next.config.ts`.
- **Fonts are committed, not fetched.** `next/font/google` downloads at dev/build time, which fails offline on the train. Noto Sans Devanagari (SIL OFL 1.1) Latin + Devanagari variable woff2 subsets (146 KB) from `@fontsource-variable/noto-sans-devanagari` 5.3.0, loaded with `next/font/local` as two families (`--font-latin`, `--font-deva`) so each glyph uses the right file.
- **`.gcloudignore` is explicit.** Without it gcloud would generate one from `.gitignore`. Explicit is safer: `node_modules` must never be uploaded over a hotspot.
- **Secrets.** `.env*` is gitignored except `.env.example`. Standalone output copies `.env`/`.env.production` into the build, so `.dockerignore` excludes `.env*`. Key lives in Secret Manager (`gemini-api-key`) for Cloud Run. The pre-push hook runs `scripts/secret-scan.sh`.
- **Cloud Run flags:** use `--update-env-vars` / `--update-secrets` (the `--set-*` variants wipe existing values). `--max-instances 3` caps cost/abuse. Judging day uses service-level `--min=1` (no new revision).
- **Vercel limits that shape the API spec:** 4.5 MB request body, 300 s max duration on Hobby. Client must compress images (≤ 1280 px JPEG) and cap audio at 15 s.
- **Git identity** for this repo is set locally to the GitHub noreply address (`195638141+yugrajmangate-dev@users.noreply.github.com`), matching earlier public repos, so no personal email appears in public history.

## Lessons / gotchas
- Port 8080 on the main dev Mac is used by an unrelated local Java service. Test the standalone server with another port: `PORT=8787 npm run start:standalone`.
- Next renames its process to `next-server (vX)`, so `pkill -f "node server.js"` misses it. Stop it by PID (`lsof -t -iTCP:8787 -sTCP:LISTEN`).
- npm 11 skips `protobufjs`'s postinstall (allowScripts warning). It's a tooling check, not needed at runtime; the warning is expected.
