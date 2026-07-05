---
description: Deploy the Vite frontend to Vercel and report the live URL
allowed-tools: Bash(npx vercel:*), Bash(npm run build:*), Bash(cat:*), Read, Write
---

Deploy this project to Vercel and report back the URL where it's live.

## Context

This repo is a Vite + React SPA with a small Express + `better-sqlite3` backend
(see `server/`). Vercel's hosting for this command is **static-only**:

- `better-sqlite3` writes to `server/data/game.db` on local disk. Vercel's
  serverless filesystem is read-only outside `/tmp`, and `/tmp` doesn't
  persist across invocations/cold starts. Deploying `server/` as-is would
  crash on first request; deploying it against `/tmp` would silently reset
  all accounts and scores constantly. Neither is acceptable, so **do not**
  attempt to deploy `server/` to Vercel as part of this command.
- Only the frontend (`npm run build` → `build/`) is deployed. Guest Mode
  works fully since it never calls `/api`. Sign in/up and score persistence
  will not work on this deployment because there is no backend behind it.

## Steps

1. Ensure a `vercel.json` exists at the repo root configured for a static
   SPA build. If it doesn't exist, create it:
   ```json
   {
     "buildCommand": "npm run build",
     "outputDirectory": "build",
     "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
   }
   ```
   If it already exists, leave it alone unless it's missing `outputDirectory:
   "build"` or the SPA rewrite — this project's build output is `build/`,
   not Vite's default `dist/`.

2. Run the deploy non-interactively:
   ```bash
   npx --yes vercel --prod --yes
   ```
   - If this is the first deploy and the CLI prompts about linking to a
     Vercel account/project despite `--yes`, surface that prompt to the user
     instead of guessing — don't create or link projects on their behalf
     silently.
   - Let Vercel run `npm install` + `npm run build` itself; don't pre-build
     locally unless the deploy command fails and you need to debug the build
     independently.

3. The production URL is printed on the last line of `vercel --prod` output.
   Extract it and report it back verbatim.

4. Remind the user in your final message that this deployment serves the
   game in Guest Mode only — sign-in/sign-up/score-saving require the
   Express+SQLite backend, which isn't running on Vercel.
