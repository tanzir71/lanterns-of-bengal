# Lanterns of Bengal: the two new games

One Vite project for both games that grow out of the Canvas 2D prototype at the repository root (which is left untouched):

- **The night walk** (`scroller/`): the prototype rebuilt as a phone side-scroller. Built first.
- **The open world** (`openworld/`): a top-down, GTA 1/2-style game in the same village. Built second.

Both use three.js and share the engine in `src/engine/`.

Status: not built yet. This folder holds the pinned dependency set, the finished check and site scripts, and the finished art pipeline. The games are built in milestones; see `../docs/ROADMAP.md`.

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
| `npm run dev`, `npm run typecheck`, `npm test`, `npm run test:e2e` | From milestone F1 and F2 |
| `npm run verify` | Everything in one command; nothing is pushed unless it passes (from F1) |
| `npm run art` | The art pipeline: bake, process, check, pack, encode, contact sheets (works today; `node tools/art/run.mjs help` for every command, and `tools/art/README.md`) |

`tools/check-legacy.mjs`, `tools/check-site.mjs`, `tools/site-lib.mjs`, the art pipeline in `tools/art/`, `art-src/art.config.json` and `art-src/prompt-blocks.json` are pinned: the pre-push hook in `../.codex/git-hooks/` refuses a push that changes any of them until the owner accepts the change in `guards.txt`.
