---
name: lob-verify-loop
description: Build, test, screenshot and inspect the Lanterns of Bengal games in games/ (the night-walk side-scroller and the open-world game). Use after any change to either game or the shared engine, before calling a step done or shipping, and whenever a check fails.
---

# lob-verify-loop

The loop that turns "I changed the code" into "it demonstrably works". A passing build with an unlooked-at screen is not done, and nothing is pushed without this loop.

## When to use

- After every meaningful change under `games/`.
- Before ticking any acceptance item and before the `lob-ship` skill.
- When verify, a test or the smoke run fails.

Not for: the prototype at the repository root (frozen; never built or tested here).

## The loop

1. **Run verify.** From `games/`:

       npm run verify

   It is one foreground command: type-check, layer check, prototype freeze, unit, property and replay tests (with the scene lint and the completability bot once scenes exist), the site build into the generated paths and its bundle checks, the site check, the headless browser smoke for both games with screenshots, asset validation. Never start a dev server in one command and test in another; on Windows the sandbox stops child processes when the foreground command exits.

2. **If it fails, stop and fix.** Read `games/.verify/report.json` for the failing step and its output. Fix the cause. Do not skip a test, loosen a threshold or mark a step optional to get to green. If a check is wrong about correct code, fix the check in its own commit and say why in the plan's Decision Log and in `docs/STATUS.md`; never change a check so that incorrect code passes. Three scripts are pinned guard files (`check-legacy.mjs`, `check-site.mjs`, `site-lib.mjs`): do not edit them; raise it with the owner.

   - `check:legacy` failed: a frozen path changed. Restore it from the baseline commit named in `AGENTS.md` and move your change into `games/`.
   - `check:layers` failed: pure code (`sim/` or `engine/core/`) reached for the browser, three.js, wall-clock time or `Math.random`, or the engine imported a game, or one game imported the other. Move the code, or pass the value in.
   - `check:site` failed: the generated paths are not the build of the current source. Run `npm run build:site`; never edit them by hand.
   - The smoke run cannot create a WebGL context: use the flags and route recorded in `docs/RISKS.md` and `AGENTS.md`. Do not turn the failure into a skip.
   - A change for one game broke the other's tests: the shared code changed behaviour. Keep the engine's contract, or move the new behaviour into the game.

3. **Look.** Open the screenshots in `games/.verify/screens/` and compare them with what the step says should be on screen. Check at least: is the thing you changed visible, the right size, in the right place, facing the right way, lit as expected (the night walk is mostly dark: is the lantern's pool where the boy is?); is anything missing, doubled, flickering between frames, or drawn at the origin; are sprite edges clean with no halo.

4. **Play the part that changed.** Drive it through the test hook (`window.__lob`, `docs/ARCHITECTURE.md` section 14) in a short script: set a seed, set up the situation (`loadScene` or `teleport`, `spawn`, `setClock`), press inputs for an exact number of ticks, `step`, then assert on `state()`. Keep the script as a test under `games/tests/e2e/` or, if it needs no browser, `games/tests/replay/`.

5. **Save what you find.** Any bug found by looking becomes a replayable test before it is fixed.

6. **Record.** In the milestone plan: tick the acceptance item with the command or screenshot path that proves it, update Progress with the time, add anything unexpected to Surprises, and list what you could not check under Unverified.

## Rules

- State assertions (`state()`, `stats()`, `hash()`) are the hard gate. Screenshots are evidence and a soft check; software-rendered pixels differ between machines, so never fail a build on exact pixels (the sprite-placement pixel test is the one exception, and it tests positions, not colours).
- Budgets are checks: draw calls, triangles, texture pages, bundle size, sim step time, published size. A feature that breaks a budget is not done. Frame time on real hardware cannot be measured headless; log it and leave the judgement to the owner's phone.
- Replays must be deterministic: same seed and commands, same hash, three runs in a row.
- Movement constants are exact: jump height, time to apex and reach come out of `feel.json` and the tests assert them at 30, 60 and 120 rendered frames a second.
- You cannot judge fun, feel, or whether a place reads as home. Say so under Unverified, write the question into the preview note, and leave it to the owner's gate.

## Output

A green `npm run verify`, screenshots you have looked at, a saved test for the changed behaviour, and an updated plan. Then, if there is something for the owner to see, the `lob-ship` skill.
