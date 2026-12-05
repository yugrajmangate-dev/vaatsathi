# VaatSathi: project instructions

A Marathi / Hindi / English companion for Pune Metro Pink Line riders, built live on 5 Dec 2026 at GDG Pune's *Build with Gemini: Pune Metro Edition*. The app must run on the **Gemini API**.

## Session rules (5 Dec)

- **Work on the local branch `build` only.** Commit locally after each step. No `git push`, no PRs and no GitHub changes until the lead pastes **SHIP**. `main` and the tag `pre-event-setup` stay as they are.
- **Setup only until START BUILD.** Until the lead pastes **START BUILD** (the clock starts on departure, ~10:30), write no Gemini calls in app code and no UI features.
- **Deploys before SHIP:** only `vercel deploy`, which is a preview. Never use `--prod`, `vercel promote` or `scripts/deploy-cloudrun.sh`.
- **Ask first** before anything that needs a sign-in or costs money.
- **No AI-tool attribution** in commits, the README or repo metadata.

## Stack

- Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind 4 (`@tailwindcss/turbopack`).
- three, @react-three/fiber, @react-three/drei, framer-motion, @google/genai.
- **Next.js 16 differs from older versions.** Read `AGENTS.md` and `node_modules/next/dist/docs/` before writing Next.js code.
- **Deploy targets:**
  - Vercel project `vaatsathi-x007` (`vercel.json`: framework nextjs, `maxDuration` 60).
  - Cloud Run only if GDG credits arrive (`Dockerfile`, standalone output, `scripts/deploy-cloudrun.sh`).

## Where things are

| What | File |
|---|---|
| Build prompts (P1 → P2 → P3 → P5 → P4 → P6, E1–E4) | `docs/BUILD_PROMPTS_CLAUDE_CODE.md` |
| Event rules, verified facts, Vercel limits, API contract, day plan | `docs/PLAN.md` |
| Screens, states, tokens, labels, 3D spec | `docs/DESIGN.md` |
| Gemini system prompt, response schema, TTS settings, test inputs | `docs/PROMPTS.md` |
| The only source of station facts | `data/pink-line-stations.json` |
| Preview, SHIP and Cloud Run commands | `docs/DEPLOY.md` |
| Status and decision log | `docs/PROJECT_STATUS.md`, `docs/NOTES.md` |

## Commands

```bash
npm run dev            # http://localhost:3000
npm run build          # must pass before every commit
npm run lint
scripts/secret-scan.sh # also runs in the pre-push hook
```

## Secrets

- **Where secrets live:** `GEMINI_API_KEY`, `GEMINI_MODEL` and `GEMINI_TTS_MODEL` are in `.env.local` (gitignored) and in Vercel env vars.
- **Server-side only:** never `NEXT_PUBLIC_`; never print, log or commit the key.
- **Kept out of uploads:** `.env*` and `docs/PRIVATE_NOTES.md` are excluded via `.gitignore`, `.vercelignore`, `.dockerignore` and `.gcloudignore`.
- **No personal email addresses** in tracked files. Refer to "the publishing account (see private notes)".
