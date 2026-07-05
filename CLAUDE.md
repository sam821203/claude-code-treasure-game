# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm install       # install dependencies
npm run dev       # start Vite dev server (:3000) AND the Express API (:4000) together, auto-opens browser
npm run dev:client  # Vite dev server only
npm run dev:server  # Express API only (node server/index.js)
npm run build     # production build → output goes to build/ (not dist/)
npm start         # run the built app: node server/index.js (serves build/ + API from one process/port)
```

There is no lint, typecheck, or test script configured.

## Architecture

This is a React + TypeScript SPA (Vite) with a small Express + SQLite backend for accounts and score persistence.

**Game mechanics** (`src/App.tsx`): Three treasure chests are displayed; one randomly holds treasure. Clicking a chest opens it — treasure gives +$100, skeleton gives -$50. The game ends when the treasure is found or all boxes are opened.

**Key state** (`App.tsx`):
- `boxes: Box[]` — array of `{ id, isOpen, hasTreasure }`
- `score: number` — running score
- `gameEnded: boolean` — gates further clicks and shows the Game Over panel

### Auth & persistence

- **Backend** (`server/`, plain CommonJS `.js`, no TypeScript/build step): Express app in `server/index.js`; `server/db.js` opens a `better-sqlite3` connection to `server/data/game.db` (gitignored, created on first run) and defines the `users` table (`id, username, password_hash, high_score, created_at`) plus parameterized query helpers. Routes: `server/routes/auth.js` (`/api/auth/signup|login|logout|me`) and `server/routes/scores.js` (`POST /api/scores`, behind `server/middleware/requireAuth.js`). Sessions are a signed `cookie-session` cookie (`{ userId, username }`), not JWTs/localStorage. Passwords hashed with `bcryptjs`.
- **Dev wiring**: `vite.config.ts`'s `server.proxy` forwards `/api/*` to `http://localhost:4000` so the browser only ever talks to `:3000` (same-origin, no CORS needed). In production, `server/index.js` also statically serves `build/` and falls back to `index.html` for non-`/api` routes, so `npm start` alone serves everything from one origin.
- **Frontend**: `src/lib/api.ts` is the fetch wrapper (`credentials: 'include'`, relative `/api/...` paths). `src/contexts/AuthContext.tsx` provides `useAuth()` (`user`, `isGuest`, `signIn`, `signUp`, `signOut`, `continueAsGuest`, `exitGuestMode`, `updateUser`); it restores the session via `GET /api/auth/me` on mount. `src/components/AuthGate.tsx` is a non-dismissable dialog (sign in / sign up tabs + "Continue as Guest") shown whenever `!user && !isGuest`. Guest mode is a purely client-side flag — that code path never calls `/api`, so guest games never persist anything. `App.tsx` submits the final score via `submitScore()` only when `user && !isGuest`, and the server only raises `high_score` (never lowers it).

### Frontend conventions

**UI library:** `src/components/ui/` contains pre-installed shadcn/ui components (Radix UI primitives + Tailwind CSS). Import from there rather than installing additional component libraries.

**shadcn components in this repo may not forward refs.** `Input` was a plain function component until it was converted to `React.forwardRef` to work with `react-hook-form`'s `register()` — without that, RHF's ref-based validation fails *silently* (form submit fires, but `handleSubmit`'s valid-callback never runs, no console error). If a new form uses another `components/ui/*` field component (Textarea, Select, Checkbox, ...) with `react-hook-form` and submission mysteriously does nothing, check whether that component forwards its ref before debugging anything else.

**Tailwind here is a frozen, precompiled stylesheet, not a live build.** `src/index.css` is a static Tailwind v4 output file — there is no `tailwindcss` package, no PostCSS config, and no Tailwind Vite plugin in this project (only the unrelated `tailwind-merge` helper is installed). Any utility class that wasn't already present in the original generated CSS has **zero effect, with no error or warning** — it silently fails to style anything. Before using an unfamiliar-looking utility class, grep for it in `src/index.css` (e.g. `grep -cF ".grid-cols-2" src/index.css`); if it's missing, either reuse a class already used elsewhere in the app/shadcn components (guaranteed present) or restructure the markup to avoid needing it.

**Path alias:** `@` resolves to `src/` (configured in `vite.config.ts` and usable in imports).

**Assets:**
- `src/assets/` — chest images: `treasure_closed.png`, `treasure_opened.png` (gold), `treasure_opened_skeleton.png`
- `src/audios/` — `chest_open.mp3`, `chest_open_with_evil_laugh.mp3`
- `src/results/key_hover.png` — key cursor image for hover states

**Animations:** Uses `motion/react` (the Motion library); import as `import { motion } from 'motion/react'`.

**Styling:** Tailwind CSS with amber color palette for the pirate/treasure theme. Global styles in `src/styles/globals.css` and `src/index.css` (see the static-CSS caveat above).

**Vite config note:** `vite.config.ts` includes version-pinned aliases for all frontend dependencies — this is intentional scaffolding and should not be removed.
