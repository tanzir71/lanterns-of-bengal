# Foundation: F1, F2, F3

This is a living plan for three milestones, one session each. Keep Progress, the Decision Log, Surprises and Unverified current as you work. Convention: `docs/plans/PLANS.md`.

## Purpose

After F1, a commit pushed to `main` shows up on the owner's phone within minutes, next to the untouched prototype. After F2, any change to either game can be checked by one command without a human. After F3, both games have the renderer they will be built on, and the owner has read the frame rate on his own phone. No gameplay is built here.

## Context and orientation

- The repository root holds a frozen Canvas 2D prototype (`index.html`, `style.css`, `game.js`, `assets/`). Do not change it. `AGENTS.md` lists the frozen paths, the generated paths and the guard files.
- The site is the repository root on `main`, published by GitHub Pages from the branch. There is no CI and there must be no workflow file. `docs/SHIPPING.md` is the procedure; the skill `lob-ship` packages it.
- `games/` already contains: `package.json` and `package-lock.json` with every dependency pinned and install-tested; `.gitignore`; `site.config.json`; `preview-notes.json`; and finished, tested tools: `tools/check-legacy.mjs`, `tools/check-layers.mjs`, `tools/site-lib.mjs`, `tools/build-site.mjs`, `tools/check-site.mjs`, `tools/wait-for-deploy.mjs`. Three of them are pinned guard files; do not edit those.
- F1 supplies `tools/verify.mjs`. The handover already includes `tools/art/run.mjs`.
- The owner has done pre-flight (`docs/KICKOFF.md`): Pages set to the branch, the ruleset, `npm ci`, Playwright's Chromium, the old workflow removed, the hook enabled, the first push made. `docs/STATUS.md` says if any of that is missing.
- Contracts: `docs/ARCHITECTURE.md` sections 2 to 6 (layout, layers, shared engine, simulation core, rendering core), 14 (test hook), 15 (verify), 16 (build and site). Budgets: `docs/PROJECT.md` section 3.
- Facts measured while preparing this handover, with the pinned versions: a two-entry Vite build with `base: './'` and `assetsDir: '_app'` produces `dist/scroller/index.html`, `dist/openworld/index.html` and shared hashed files in `dist/_app/` referenced as `../_app/...`; the built pages load when the repository root is served under a subpath; three.js and shared code together were about 131 kB gzipped (531 kB raw); `tsc --noEmit` passes with TypeScript 7.0.2.
- The prototype's text files are stored with LF in git and checked out with CRLF on this Windows machine (`* text=auto`). Never renormalise.

## F1: Site and ship loop

**F1.1 Scaffold.** In `games/`: `vite.config.ts` (`base: './'`, `build.assetsDir: '_app'`, `build.rolldownOptions.input` with `scroller/index.html` and `openworld/index.html`, and a code-splitting group that puts three.js in its own chunk), `tsconfig.json` (strict, erasable syntax only, no unchecked indexed access), the two entry pages, `src/engine/{core,render,platform}`, `src/scroller/{content,sim,render,platform}` and the same four under `src/openworld`, each game with a `main.ts`. Each entry draws one quad with the three.js `WebGLRenderer` and shows its name and the build id (inject the id at build time from the same hash `site-lib` computes, or read `../version.json` at run time). Check: `npm run typecheck`, `npm run check:layers`, `npm run build`.

**F1.2 Verify, first version.** Write `tools/verify.mjs`: one foreground process that runs, in order, type-check, `check:layers`, `check:legacy`, unit tests (there may be none yet; an empty run passes), `build:site`, `check:site`; stops at the first failure; prints a summary table; writes `.verify/report.json`. Later steps (bundle checks, smoke, scene lint, assets) are added by the milestones that create them and may never be skipped once added.

**F1.3 Confirm the set-up.** Read-only checks; anything missing goes under Blockers in `docs/STATUS.md` for the owner, not fixed by you: `.github/workflows/` does not exist (if a workflow file is still tracked, remove it with `git rm` in this milestone's commit: the owner's rule is no GitHub Actions); `git config core.hooksPath` prints `.codex/git-hooks`; `git status` is clean under the frozen paths; `git ls-files --eol` for the frozen text files shows `i/lf` (record the output in Surprises if it does not).

**F1.4 First ship.** Add the F1 preview note, run the ship loop end to end, and record what happened at each step: did `git add` and `git commit -F` run without a prompt; did `git push origin main` run and did the hook print its checks; how long until `deploy:wait` reported the build live, or why it could not; does `/_app/` serve (the game pages load on the live site). This is the first real test of the route, so write the result into `docs/STATUS.md` and `docs/RISKS.md` (risks 3 and 16 to 18) whatever it is. If committing or pushing is refused, follow `docs/SHIPPING.md`: record "committed, not pushed" and stop; the owner pushes.

## F2: Engine core and test harness

**F2.1 Core.** `engine/core`: the fixed-step accumulator (step rate is a parameter: 120 Hz for the night walk, 60 Hz for the open world; frame time clamped to 0.25 s; catch-up capped), the seeded generator with serialisable state, a stable hash of plain data, typed events, command types. Each game gets a minimal sim: a tick counter, the generator, one test entity moved by commands. Unit tests for the generator and the accumulator; a replay test (600 ticks of a recorded command stream give the same hash three runs in a row); the tripwire test per game (the sim steps with `Math.random`, `Date` and `performance` replaced by functions that throw).

**F2.2 Platform.** `engine/platform`: the frame loop with interpolation and pause-when-hidden; the input map (keyboard, pointer-based touch, gamepad) producing one command per tick, with edge-triggered actions latched; the test hook core from `docs/ARCHITECTURE.md` section 14 (`game`, `ready`, `seed`, `reset`, `step`, `setInput`, `press`, `teleport`, `state`, `stats`, `hash`), present only with `?test=1` or in dev. Each stub now shows a square that follows the keys and the thumb.

**F2.3 Spike: headless WebGL smoke run.** `playwright.config.ts` so that Playwright itself starts and stops a static server for the repository root (no detached processes), launches headless Chromium with software WebGL, opens each built game at `/scroller/?test=1` and `/openworld/?test=1`, waits for the ready flag, asserts the renderer string from `stats()`, drives 300 ticks through the hook, asserts state and saves screenshots to `.verify/screens/`. Start from the flags `--use-gl=angle --use-angle=swiftshader-webgl --enable-unsafe-swiftshader` and record the set that works on this machine. The test must fail, not skip, without WebGL. Decision rule: if headless Chromium cannot launch or cannot create a WebGL 2 context inside the Codex sandbox, record the exact error, then try in this order: the same command outside the sandbox with the owner's approval; system Chrome through Playwright's channel option; WSL2. Write the outcome into `docs/RISKS.md` and the commands section of `AGENTS.md`.

**F2.4 Verify, complete.** Add to verify: the unit, property and replay tests; the bundle checks (JavaScript per game within the budget in `docs/PROJECT.md`; zod absent from runtime bundles); the smoke run. Ship.

## F3: Render core and benchmark

**F3.1 Canvas and tiers.** `engine/render`: renderer set-up; canvas sized in device pixels (`ResizeObserver` with the device-pixel box, with a fallback) and capped at 1,080 lines, 720 in the performance setting; pointer coordinates converted with the same ratio; a boot probe that picks the phone or laptop tier, with a manual override stored under `lob-shared-settings`.

**F3.2 Sprite batch.** The instanced quad of `docs/ARCHITECTURE.md` section 6 with its four modes, per-instance position, size, anchor, atlas frame, rotation, tint and flags, one premultiplied-alpha convention, cut-outs with `alphaTest`. A code-drawn test atlas. A pixel test in the smoke run: a known sprite lands on the expected device pixels at device-pixel ratios 1, 2 and 2.75.

**F3.3 Light buffer.** The half-resolution light target cleared to an ambient colour, instanced radial and cone lights, the multiply composite, the emissive mask. A day, dusk and night toggle.

**F3.4 Benchmark scenes.** `/scroller/?scene=bench`: an orthographic side view with scrolling layers, 400 sprites and 24 lights at the default load. `/openworld/?scene=bench`: the top-down perspective camera over flat ground with block buildings as merged meshes, 2,000 sprites and 80 lights. On-screen controls for sprite count, light count, resolution cap and tier; a readout large enough for a phone: average and worst frame time over the last 5 seconds, draw calls, triangles, canvas size, device-pixel ratio, renderer string, tier, build id. The smoke run logs the same numbers through `stats()` and asserts draw calls and triangles against the budgets. Ship with a preview note that links both benchmarks.

## Acceptance checklist

F1
- [x] Clean Windows clone of `cac1d91` with `npm ci`. `npm run check:site` passed before rebuilding and `npm run verify` exited 0 with six passes and three tests. A temporary type error stopped verify after one step and appeared in the JSON report. Removing the probe restored all six passes.
- [x] `npm run check:legacy` matched all seven paths to `15d13fc`. `git status --short -- index.html style.css game.js assets .htaccess .nojekyll .gitattributes` was empty.
- [x] `git ls-files .github/workflows` was empty and `Test-Path .github/workflows` returned false.
- [x] `npm run build` and `npm run check:site` passed. Both root game pages link only to existing `../_app/` resources, including a separate three.js chunk. The retro revision imports NearestFilter and emits `three-CKQDrRMH.js`.
- [x] `npm run deploy:wait` confirmed `cac1d91` / `01f6104` live in 21 s. `docs/STATUS.md` records the result.
- [x] `docs/RISKS.md` records the successful unattended commit and push, pre-push checks and browser evidence for risks 3 and 16–18.

F2
- [ ] Replay test: same hash three runs in a row. Tripwire test passes, and fails when a `Math.random()` call is added to a sim on purpose (try it, then remove it).
- [ ] Smoke run asserts a WebGL 2 renderer string for both games and saves screenshots under `.verify/screens/`; you have opened and looked at them.
- [ ] The chosen headless flags and any sandbox workaround are written into `docs/RISKS.md` and `AGENTS.md`.
- [ ] `check:layers` reports the pure files it checked; no source file exceeds 400 lines.

F3
- [ ] The sprite pixel test passes at ratios 1, 2 and 2.75.
- [ ] Both benchmarks show the readout; draw calls and triangles at the default load are within the budgets (smoke run, `.verify/report.json`).
- [ ] Day, dusk and night screenshots of both benchmarks are saved and looked at.
- [ ] The preview page links both benchmarks, and the build is live.

## Owner's gates

**After F1.** Open the preview page on your phone. The old game still plays at the site root. Both stubs open and show the same build id as the preview page.

**Gate F3.** Open each benchmark from the preview page on your phone. Read the frame rate at the default load, at the 1,080 and at the 720 cap. Thirty frames a second or better on both is a go. Say which cap felt right, and whether the night toggle looks like night on your screen.

## Out of scope

Gameplay of any kind. Collision, movement, physics. The world pipeline. Generated art (everything here is drawn in code). The HUD shell, audio and saves (each is built by the first milestone that needs it). The open world's camera look-test (O0) and the art spike (A0).

## Interfaces and dependencies

Creates: `tools/verify.mjs`; the Vite and TypeScript configuration; the Playwright configuration; `engine/core` (accumulator, generator, hash, events, commands); `engine/platform` (loop, input map, test hook core); `engine/render` (canvas sizing, tiers, sprite batch, light buffer); the two benchmark scenes. Everything in `engine/` is used unchanged by both entries from the start, which is the test of whether it belongs there. Uses only the dependencies already in `package.json`.

## Progress

- [x] 2026-12-15 22:26 Dhaka. Pre-flight commit `42d64cb`, preview build `474b6fd` live after 31 s. Live prototype matched.
- [x] 2026-12-15 22:30 Dhaka. F1.1 passed typecheck, layer check and Vite build. Both entries draw a single textured quad.
- [x] 2026-12-15 22:31 Dhaka. F1.2 ran all six steps in the foreground. See `games/.verify/report.json`.
- [x] 2026-12-15 22:34 Dhaka. F1.3 confirmed no workflow, hook path `.codex/git-hooks`, clean frozen paths and `i/lf w/crlf` for all six frozen text files.
- [x] 2026-12-15 22:37 Dhaka. F1.4 shipped `cac1d91`, build `01f6104`, live in 21 s. Chromium followed both live links and returned to the preview.
- [x] 2026-12-15 22:47 Dhaka. F1 visual revision `d034f9b`, build `c4ef078`, live in 31 s. A second clean clone passed `npm ci`, `npm run check:site` and all six steps of `npm run verify`. The live `node tests/e2e/titles.mjs` check confirmed both local fonts, languages, WebGL 2 and build IDs. Inspected the new captures and tested movement in the original again.
- [x] 2026-12-15 23:24 Dhaka. F2.1 Core source and replay harness added.
- [x] 2026-12-15 23:24 Dhaka. F2.2 Platform, input and deterministic hook added.
- [ ] F2.3 Headless WebGL spike
- [ ] F2.4 Verify complete; shipped
- [x] 2026-12-15 23:24 Dhaka. F3.1 Canvas and tiers implemented.
- [x] 2026-12-15 23:24 Dhaka. F3.2 Sprite batch implemented.
- [x] 2026-12-15 23:24 Dhaka. F3.3 Light buffer implemented.
- [ ] F3.4 Benchmarks; shipped
- [ ] Gate F3 decisions recorded in `docs/STATUS.md`

## Decision Log

- 2026-12-15 F2–F3. The owner waived tests and asked for continuous delivery. Added the smoke runner without executing it. The owner clarified that the retro effect belongs in the typography. Use linear filtering and device-resolution illustration in both games.

- 2026-12-15 F1. Vite injects the first seven characters of `computeSourceHash()`. The displayed ID identifies the loaded code even if a newer version is already available. The title art is drawn in code on resize. The labels use DOM text and bundled fonts.
- 2026-12-15 F1. `node tests/e2e/titles.mjs [project-root-URL]` follows the actual preview links and switches languages. F2 adds the deterministic hook and browser step to verify.
- 2026-12-15 F1. The owner requested the original retro look. Share a hashed stylesheet with the preview and use nearest filtering on the scenery. The title and controls remain full-resolution DOM text. Use Doto for the English title, Intel One Mono for labels and Consolas with a bundled fallback for the build ID.

- 2026-12-15 (handover): two games in one Vite project with a shared engine; the night walk first (ADR-016).
- 2026-12-15 (handover): no GitHub Actions; the built site is committed and served from the branch root (ADR-020, the owner's instruction).
- 2026-12-15 (handover): dependencies pinned and installed together; no ESLint because typescript-eslint 8.76.0 does not accept TypeScript 7.0.2 (ADR-008); in-house seeded generator (ADR-007).

## Surprises and discoveries

- The first phone screenshot hid the bow lamp behind a palm. The framing test in `games/tests/unit/titles.test.ts` failed at 360 × 800 before the fix. It now passes at four sizes. Inspected `games/.verify/screens/preview.png`, `scroller.png`, `openworld.png` and the `-bn`, `-844` and `-1366` variants of each game.
- Vite warns about the 524 kB minified three.js chunk. Its compressed size is well inside the 600 kB per-game JavaScript budget. The warning threshold is unchanged.
- The preview heading wrapped with Doto at 390 px. The browser check reproduced it, then passed after reducing the heading size. It now asserts that both original Latin fonts load.
- Vitest picked up a second copy of each test inside a temporary clone. `vitest.config.ts` excludes the ignored `tmp/` directory from discovery while retaining all project tests.

## Outcomes and retrospective

F1 proved branch publishing, including files under `_app/`. The title pages are static. F2 starts with the pure engine core and replaces the static presentation with its input exercise. The original game still responds to movement in Chromium, as seen in `games/.verify/screens/original-start.png` and `original-walk.png`.

## Unverified

The owner waived the phone check and further test runs. Runtime behaviour from F2 onward and the F3 hardware performance targets are unverified.
