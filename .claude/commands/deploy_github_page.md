---
description: Deploy the Vite frontend to GitHub Pages, guiding the user through GitHub login/repo setup first
allowed-tools: Bash(gh:*), Bash(git:*), Bash(npx gh-pages:*), Bash(npm run build:*), Bash(npm install:*), Bash(cat:*), Read, Write, Edit
---

Deploy this project to GitHub Pages and report back the live URL.

## Context

This repo is a Vite + React SPA with a small Express + `better-sqlite3` backend
(see `server/`). GitHub Pages hosting for this command is **static-only**, same
constraint as the Vercel deploy:

- `better-sqlite3` needs a writable local disk and a long-running Node
  process. GitHub Pages only serves static files — there is no server runtime
  at all (not even serverless functions). **Do not** attempt to deploy
  `server/` to GitHub Pages.
- Only the frontend (`npm run build` → `build/`) is deployed. Guest Mode
  works fully since it never calls `/api`. Sign in/up and score persistence
  will not work on this deployment because there is no backend behind it.
- GitHub Pages project sites are served at
  `https://USERNAME.github.io/REPO/` (a subpath), not the domain root like
  Vercel. Vite's `base` config must match that subpath or all asset URLs
  will 404 in production even though the local build looks fine.

This project currently has no git repository and no GitHub remote, so this
command must walk through setup, not just assume it exists. **Do not silently
create accounts, log in, or create repos on the user's behalf** — surface
each prompt/confirmation instead of guessing.

## Steps

1. **Check the GitHub CLI is installed and authenticated.**
   ```bash
   gh --version
   gh auth status
   ```
   - If `gh` isn't installed, stop and tell the user to install it
     (`brew install gh` on macOS) — don't attempt to install it yourself.
   - If not authenticated, stop and tell the user to run `gh auth login`
     interactively (suggest they type `! gh auth login` in the session so
     the output lands in the conversation). Don't try to script around this.

2. **Check for a local git repo.**
   ```bash
   git status
   ```
   - If it's not a repo yet, run `git init` and create an initial commit of
     the current working tree (respect `.gitignore`; do not add
     `server/data/*.db` or `node_modules`).

3. **Check for a GitHub remote.**
   ```bash
   git remote -v
   ```
   - If there's no `origin`, ask the user (don't guess) for: the desired
     repo name, and whether it should be public or private. Then create it
     and wire up the remote in one step:
     ```bash
     gh repo create <REPO_NAME> --public --source=. --remote=origin --push
     ```
     (swap `--public` for `--private` per the user's answer). This also
     pushes the current branch.
   - If `origin` already exists, confirm it points at a GitHub repo the
     user expects (`gh repo view` on the remote) before continuing.

4. **Set Vite's `base` for the project subpath.** Read `vite.config.ts` and
   check the `base` field against `/<REPO_NAME>/` (derive `REPO_NAME` from
   the `origin` remote via `gh repo view --json name -q .name`).
   - If `base` is missing or doesn't match, set it:
     ```ts
     export default defineConfig({
       base: '/<REPO_NAME>/',
       // ...rest of existing config, unchanged
     })
     ```
   - Only touch the `base` line — the file has version-pinned dependency
     aliases that must not be disturbed (see project CLAUDE.md).

5. **Add an SPA fallback safety net.** After building, copy `build/index.html`
   to `build/404.html` so any deep link / refresh on GitHub Pages still
   serves the app shell instead of a GitHub 404 page.

6. **Build and deploy:**
   ```bash
   npm run build
   cp build/index.html build/404.html
   npx --yes gh-pages -d build
   ```
   `gh-pages` pushes the `build/` contents to a `gh-pages` branch on
   `origin` — it does not need to be a project dependency.

7. **Ensure GitHub Pages is enabled for the `gh-pages` branch.**
   ```bash
   gh api repos/:owner/:repo/pages -X POST -f "source[branch]=gh-pages" -f "source[path]=/" 2>&1 || true
   ```
   - If this returns "already exists" or similar, that's fine — Pages is
     already configured.
   - If it fails with a permissions/scope error, tell the user to enable
     Pages manually in the repo's Settings → Pages, selecting the
     `gh-pages` branch, and pause there — don't guess further.

8. **Report the live URL** as `https://USERNAME.github.io/REPO/` (get
   `USERNAME` via `gh api user -q .login`, `REPO` from step 4). Note that
   the first publish can take a minute or two to go live.

9. **Remind the user in your final message** that this deployment serves
   the game in Guest Mode only — sign-in/sign-up/score-saving require the
   Express+SQLite backend, which isn't running on GitHub Pages.
