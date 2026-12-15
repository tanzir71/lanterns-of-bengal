# AGENTS.md

Instructions for coding agents working in this repository. Keep this file short; depth lives in `docs/`.

## What this repository holds

1. **The prototype (frozen).** A Canvas 2D side-scroller at the repository root: `index.html`, `style.css`, `game.js`, `assets/`. It is live at the site root and must keep working exactly as it does today.
2. **The night walk** (`/scroller/`): the prototype rebuilt as a proper phone side-scroller. Built first.
3. **The open world** (`/openworld/`): a Bangladesh-set, GTA 1/2-style top-down game in the same village. Built second.

Both new games are three.js, live in one Vite project in `games/`, and share an engine. The repository is public and its root on `main` is the published site (GitHub Pages, deploy from branch). There is no CI: **never add or use GitHub Actions**.

## Frozen paths

Never edit, move, rename, delete, reformat, or add files inside:

    index.html   style.css   game.js   assets/   .htaccess   .nojekyll   .gitattributes

- Baseline: commit `15d13fcf88537b19602f14fdaf0f0ba857135ec6`.
- Enforced by `npm run check:legacy` (in `verify`), by the pre-push hook, and by `deploy:wait` against the live site. If it fails, restore the path from the baseline; do not edit the checker.
- To reuse anything from the prototype (the crossfaded audio loop, boat boarding, the editor idea, item names), copy it into `games/` and change the copy.
- Never save generated art into `assets/`.
- `README.md` at the root is the owner's file; leave it alone.

## Generated paths

    scroller/   openworld/   _app/   preview/   version.json      (at the repository root)

These are the built site. They are committed, but only `npm run build:site` writes them. Never edit them by hand, and never put source there: source entry pages are `games/scroller/index.html` and `games/openworld/index.html`.

## Guard files

    .codex/   games/tools/check-legacy.mjs   games/tools/check-site.mjs   games/tools/site-lib.mjs
    games/tools/art/   games/art-src/art.config.json   games/art-src/prompt-blocks.json

The pre-push hook in `.codex/git-hooks/` refuses a push in which any of these differs from the version pinned in `.codex/git-hooks/guards.txt`: the three guard scripts it runs, the whole art pipeline, its thresholds and its prompt blocks. Do not edit anything under `.codex/`. If one of the others truly must change (a bug, a threshold with a measured reason), make the change in its own commit, explain it under Blockers in `docs/STATUS.md`, and stop before pushing: the owner reviews it and updates the pin.

## Where to work

| Path | Purpose |
|---|---|
| `games/src/engine/core/` | Pure shared code: fixed step, seeded random, hashing, events |
| `games/src/engine/render/` | Shared three.js: canvas sizing, sprite batch, light buffer |
| `games/src/engine/platform/` | Shared browser code: loop, input, audio, saves, HUD shell, test hook |
| `games/src/scroller/` | The night walk: `content/`, `sim/`, `render/`, `platform/` |
| `games/src/openworld/` | The open world: same four folders |
| `games/art-src/` | Manifest, art config, prompt blocks, contact sheets; `masters/` is git-ignored |
| `games/tools/art/` | The art pipeline. Use it; do not rewrite it. Any change runs `selftest` |
| `games/audio-src/` | Audio manifest, the Suno cue sheet and its ledger; `masters/` is git-ignored |
| `games/tools/` | Build, check, ship and art scripts (plain `.mjs`) |
| `games/tests/` | Unit, replay and browser smoke tests |
| `docs/` | Design, architecture, shipping, art, roadmap, plans, status |

## Commands

Run npm commands from `games/` (Node 24 or later) and git commands from the repository root.

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run typecheck` | `tsc --noEmit`, strict |
| `npm test` | Vitest unit, property and replay tests (no browser) |
| `npm run test:e2e` | Playwright smoke run; starts and stops its own server |
| `npm run check:legacy` | Frozen paths identical to the baseline |
| `npm run check:layers` | Layer boundaries and pure-code rules |
| `npm run build:site` | Build both games and publish them into the generated paths |
| `npm run check:site` | The generated paths are built from the current source and complete |
| `npm run verify` | All of the above in one self-contained command; the definition of "checked" |
| `npm run deploy:wait` | Wait until the pushed build is live on GitHub Pages |
| `npm run art` | The art pipeline, finished and tested: `node tools/art/run.mjs <command> key=value` for one step (`games/tools/art/README.md`; the `lob-art-forge` skill) |
| `node tools/audio/run.mjs <command>` | The audio pipeline (built in milestone S2; `docs/AUDIO.md` section 4) |

`verify` must stay one foreground command with no detached processes; the Windows sandbox stops child processes when the foreground command exits.

## Milestones and shipping

- Work in the order in `docs/ROADMAP.md`. One milestone per session: read `docs/STATUS.md`, then the milestone's plan in `docs/plans/` (write it first if it does not exist, to `docs/plans/PLANS.md`).
- Every milestone ends with the ship loop in `docs/SHIPPING.md` (skill `lob-ship`): verify, preview note, build the site, stage by path, commit, fast-forward check, `git push origin main`, wait for live, record in `docs/STATUS.md`. Push earlier too whenever the owner would see something new.
- Source and the generated paths go in the same commit. Subject: `<milestone id>: <what the owner can now see>`.
- Pace: at most three or four pushes an hour (GitHub allows about ten branch builds an hour).
- Only ever fast-forward `main`. Never force-push, rebase, amend, reset `--hard`, pass `--no-verify`, delete a branch or tag, or run `git add --renormalize`. Roll back with `git revert`. Tags are the owner's.
- Run each git command by itself as a plain command (no `&&`, pipes or quoting tricks); commit messages go through `git commit -F games/tmp/commit-msg.txt`.
- If a commit or push is refused (sandbox, credentials, a non-fast-forward), do not work around it. Record "committed, not pushed" or the error in `docs/STATUS.md` and stop.
- Everything committed is public. Never commit secrets, `.env` files or `node_modules`; stage explicit paths, never `git add .`.

## Definition of done

1. `npm run verify` exits 0.
2. Every item in the milestone's acceptance list is ticked, with the command or screenshot that proves it.
3. You looked at the running game (the smoke run's screenshots) and played the changed part through the test hook.
4. Pushed, and live or reported; a preview note tells the owner what to try on his phone.
5. The plan's Progress, Decision Log and Surprises are current, and `docs/STATUS.md` is updated.

A passing build with an unverified screen is not done. If something could not be checked, list it under "Unverified".

## Working agreements

- **Stop and fix.** When verify fails, fix it before anything else. Never weaken or skip a check to make it pass.
- **Gates.** At a gate in the roadmap, push, write the question in `docs/STATUS.md`, and end the session. The owner answers there.
- **Decide alone:** file layout inside `games/src/`, internal APIs, algorithms, test design, placeholder art drawn in code, tuning values in data files.
- **Stop and ask the owner** (write it in `docs/STATUS.md` under Blockers, finish what is unblocked, push, end the session): adding or upgrading a dependency; anything touching frozen paths; changing a pillar, non-goal, hard constraint or guardrail; approving art (anchors and contact sheets are the owner's call); choosing which music take to keep, and which takes to download; anything that deletes outside `games/` and the generated paths; any git operation not in the ship loop.
- Art never blocks code: every asset is first a placeholder drawn in code with its final id and size.

## Hard rules for code

- **Layers.** `content` is data. `sim` and `engine/core` are pure and import only their own game's `sim/` and `content/` and `engine/core/` (plus planck in `sim/physics/`, inkjs in `sim/story/`). `render` and `platform` read sim state and send commands. The engine never imports a game; a game never imports the other. Enforced by `check:layers` and tripwire tests.
- **Determinism.** Fixed step (night walk 120 Hz, open world 60 Hz). Randomness only from the seeded generator in world state. Input enters a sim as per-tick commands.
- **three.js.** 0.187.0 (r187), `WebGLRenderer` only, for both games. Import from `three` and `three/addons/*`; never `three/webgpu` or `three/tsl`. No three.js lights, shadow maps or `THREE.Sprite`. Check `docs/ARCHITECTURE.md` section 17 before using an API from memory.
- **No physics engine in the night walk.** Its collision is hand-written.
- **Files stay small.** 400 lines is the ceiling for a source file.
- **Data, not constants.** Tunables and content live in each game's `content/` and are validated by tests.
- **Storage.** Names start with `lob-sc-` (night walk), `lob-ow-` (open world) or `lob-shared-`. Never read or write `river-lantern-*`.
- **URLs.** Assets come from imports, so filenames are hashed. Never an absolute `/assets/...` path. Nothing in Vite's `public/` with an image or audio extension.
- **Text.** All readable text is laid out by the browser, in Bangla and English from the string tables: DOM for the interface, Canvas 2D `fillText` for signboards in a scene. No lettering baked into generated images, no WebGL text library, no italics.
- **No service worker** during development.
- **Sound.** Music only from Suno (`lob-suno-music`); effects and ambience only from open-licensed libraries, CC0 or CC-BY (`lob-sfx`); every file catalogued with its licence. Never ship the prototype's audio files. In Suno: no Remix, Cover, Extend or purchases, and download only the takes the owner kept.
- **Content guardrails.** No weapons, no lethal combat, no real parties, leaders or dated events, nothing that mocks or damages religious buildings, no reward for hurting bystanders. Full list in `docs/PROJECT.md`.

## Docs index

| File | Read it when |
|---|---|
| `docs/STATUS.md` | Always first: current milestone, last pushed commit, blockers, the owner's decisions |
| `docs/ROADMAP.md` | You need the order, what a milestone must deliver, its checks and its gate |
| `docs/SHIPPING.md` | You are about to commit or push |
| `docs/PROJECT.md` | You need the shared constraints, budgets, guardrails or a term |
| `docs/ARCHITECTURE.md` | You are writing code: versions, layout, layers, contracts, test hook, decisions |
| `docs/scroller/DESIGN.md`, `docs/scroller/ART.md` | You are building the night walk |
| `docs/openworld/SPEC.md`, `GAME_DESIGN.md`, `WORLD.md`, `ART.md` | You are building the open world |
| `docs/ART_BIBLE.md` | You are generating, processing or placing art for either game |
| `docs/AUDIO.md` | You need music, a sound effect, ambience or the credits list |
| `docs/plans/PLANS.md` | You are writing or updating a milestone plan |
| `docs/RISKS.md` | A spike or a surprise changes a risk |
| `docs/KICKOFF.md` | Owner-facing: set-up, kickoff prompts, review gates |
| `docs/research/` | You want the evidence behind a decision. Where a research report and the other docs disagree, the docs win (`docs/STATUS.md` lists the known differences) |

## Skills

- `lob-ship`: verify, build the site, commit, push to `main`, confirm it is live.
- `lob-verify-loop`: build, test, screenshot and inspect the running games.
- `lob-art-forge`: generate or bake, check, catalogue and pack game art with the finished pipeline.
- `lob-suno-music`: generate music in Suno through the built-in browser and download the kept takes.
- `lob-sfx`: find, licence-check, download and ingest sound effects and ambience.
