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
| https://vaatsathi-77383900431.asia-south1.run.app (also https://vaatsathi.ai.studio) | Official live app for judges | AI Studio app "VaatSathi" on the publishing account (see private notes) → Publish (Starter tier, project `ambient-lantern-dg33w`, service `vaatsathi`, `asia-south1`) |
| https://vaatsathi-x007.vercel.app | Mirror link (redirects to Cloud Run) | `vercel.json` in this repo |
| https://github.com/yugrajmangate-dev/vaatsathi | Public source repo | This repo; the 5 Dec app code is exported here from AI Studio |

## Who can publish (Starter tier)

AI Studio's Starter tier publishes up to 2 apps with no Cloud project or billing, but **not** for Google Workspace accounts or accounts with prior paid billing (https://aistudio.google.com/docs/aistudio-deploying). On 4 Dec 2026, `yugrajmangate@gmail.com` showed "You are not eligible for the Starter Tier" (only "Set up billing" was offered, which we don't use). So **the app must live in, and be published from, an eligible teammate's personal Google account**, and that same account drives the build on 5 Dec. The published app uses that account's Gemini API key for all users.

### Recreate the teaser in the publishing account (about 7 minutes)

1. https://ai.studio/build → paste and send:
   ```text
   Single-page teaser for VaatSathi: a Marathi/Hindi/English guide for Pune Metro's Pink Line. Dark background, pink accent, big title, one-line description, badge 'Built live on 5 Dec 2026 at GDG Pune Build with Gemini', team: Ved Khairnar, Yugraj Mangate, Rajesh Kakade, Gaurav Ghanwat. No AI features yet.
   ```
2. When it finishes, send this follow-up. The first version invented station names and added interactive features, which we must not ship before 5 Dec:
   ```text
   Simplify this into a purely static teaser. Remove any station section entirely (no station names, codes or descriptions anywhere). Remove any language switcher and all state and interactivity; instead show the one-line description as three static lines in English, Marathi and Hindi. Remove any line statistics. Replace buttons and nav links with one link 'View on GitHub' to https://github.com/yugrajmangate-dev/vaatsathi (opens in a new tab). Keep the badge, big title, team section and footer. No AI features and no API calls.
   ```
3. Check the preview: no station names, no switcher, GitHub link works.

## Publish / republish (AI Studio)

1. Open the VaatSathi app in https://ai.studio/build (the publishing account).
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
