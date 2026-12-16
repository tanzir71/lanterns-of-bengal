# S3 · scenes

## Purpose

Follow three errands, keep a notebook and return to a checkpoint.

## Context and orientation

Read [S3 in the roadmap](../ROADMAP.md) with [the design](../scroller/DESIGN.md). The starting point is `games/src/scroller/main.ts`. The original game stays at the site root.

## Steps

Describe reusable terrain and scene order in data. Assemble it in the sim and expose placement and export in an editor.

Bundle with `npm run build:site` in `games/`. Publish with the related milestones using [the shipping procedure](../SHIPPING.md). The owner requested a continuous build without test runs.

## Acceptance checklist

- [ ] Open `/scroller/?scene=book` on a phone. Complete a handoff and revisit the memory from the notebook. Export an edited route and saved progress.
- [ ] After the testing waiver ends, run `npm run verify` and record evidence against S3 in [the roadmap](../ROADMAP.md).

## Owner's gate

Complete a handoff and revisit the memory from the notebook. Export an edited route and saved progress. Feedback is deferred by request.

## Out of scope

Changes to the original game, new dependencies and automatic approval of artwork or music.

## Interfaces and dependencies

Keep the 120 Hz command stream in `games/src/engine/core/game.ts`. The renderer reads state from `games/src/scroller/sim/` and the browser sends commands through `games/src/engine/platform/input.ts`.

## Progress

- [x] 2026-12-16 13:15 Dhaka · GitHub Pages published `ecb4211`, build `aab62f5`.

- [x] 2026-12-16 · Moved the first encounter to the fifth stretch. Placed items on the actual walkable tops, including the high route and the landing.

- [x] 2026-12-16 01:07 Dhaka · Published the editor and painting update, `33e4bb8`, build `8cf2842`.

- [x] 2026-12-15 22:57 Dhaka · Scope recorded.
- [x] 2026-12-15 23:26 Dhaka · Published the development preview in `0a19411`, build `9ff58e2`.
- [ ] Review and acceptance evidence.

## Decision Log

2026-12-16 · Choose a ledge before calculating each pickup height. Keep lamp approaches clear.

2026-12-15 · Use the documented defaults for unreviewed choices. Preserve the original Doto and Intel One Mono faces.

## Surprises and discoveries

One pickup offset had been reused even on uneven ground.

No observations from playtests.

## Outcomes and retrospective

Scene JSON, terrain templates and a schema feed `scroller/sim/world.ts`. `?scene=editor` adjusts terrain and drags objects between chunks. The notebook reads persistent wicks and memories. Choose individual jar or spirit instances, create new ones, set a safe introduction, scrub along the route and undo edits. The command driver in `games/tests/replay/walker.ts` covers the authored terrain and the island lamps. It has not been run.

## Unverified

Runtime behaviour, phone performance, artwork approval and all machine acceptance checks for S3. The owner requested the test waiver on 2026-12-15.
