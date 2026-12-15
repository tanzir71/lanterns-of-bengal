# Lanterns of Bengal: the two new games

One Vite project for both games that grow out of the Canvas 2D prototype at the repository root (which is left untouched):

- **The night walk** (`scroller/`): the prototype rebuilt as a phone side-scroller. Built first.
- **The open world** (`openworld/`): a top-down, GTA 1/2-style game in the same village. Built second.

Both use three.js and share the engine in `src/engine/`.

F1 gives each game a bilingual title screen and a build ID. Open `/scroller/` or `/openworld/` on the dev server. The generated preview links both screens and the playable prototype. See `../docs/ROADMAP.md` for the milestones.

## Start here

- Owner: `../docs/KICKOFF.md`
- Coding agents: `../AGENTS.md`, then `../docs/STATUS.md`

## Setup

Node 24 or later.

    npm ci
    npx playwright install chromium

## How it is published

There is no CI. `npm run build:site` builds both games and writes them into generated folders at the repository root (`/scroller/`, `/openworld/`, `/_app/`, `/preview/`, `/version.json`). Those are committed with the source, and GitHub Pages serves the repository root from `main`. Never edit the generated folders by hand. Procedure: `../docs/SHIPPING.md`.

## Commands

| Command | What it does |
|---|---|
| `npm run check:legacy` | Confirms the prototype at the repository root is identical to its baseline commit (works today) |
| `npm run check:layers` | Confirms the layer boundaries and that pure code stays pure (works today) |
| `npm run build:site` | Builds and publishes into the generated folders; before any game exists it writes the preview page only (works today) |
| `npm run check:site` | Confirms the generated folders are the build of the current source (works today) |
| `npm run deploy:wait` | Waits until the pushed build is live and checks the live prototype against the baseline (works today) |
| `npm run dev`, `npm run typecheck`, `npm test` | Start Vite, check strict TypeScript or run Vitest |
| `npm run verify` | Run type, layer, prototype, unit, build and site checks in order. See `.verify/report.json` for results and command output. |
| `node tests/e2e/titles.mjs` | After deployment, follow the preview links in Chromium, check the build IDs and language buttons, and capture `.verify/screens/`. Pass a served project root URL as the first argument for a local check. |
| `npm run test:e2e` | The simulation smoke tests start in F2. |
| `npm run art` | The art pipeline: bake, process, check, pack, encode, contact sheets (works today; `node tools/art/run.mjs help` for every command, and `tools/art/README.md`) |

`tools/check-legacy.mjs`, `tools/check-site.mjs`, `tools/site-lib.mjs`, the art pipeline in `tools/art/`, `art-src/art.config.json` and `art-src/prompt-blocks.json` are pinned: the pre-push hook in `../.codex/git-hooks/` refuses a push that changes any of them until the owner accepts the change in `guards.txt`.
