# O0 · camera

## Purpose

Explore a block of shops from above, at a tilt or in isometric projection.

## Context and orientation

Read [O0 in the roadmap](../ROADMAP.md) with [the design](../openworld/GAME_DESIGN.md). The starting point is `games/src/openworld/main.ts`. The original game stays at the site root.

## Steps

Build a street in metres with moving traffic. Connect projection, field of view, height and scale to live controls.

Bundle with `npm run build:site` in `games/`. Publish with the related milestones using [the shipping procedure](../SHIPPING.md). The owner requested a continuous build without test runs.

## Acceptance checklist

- [ ] Open `/openworld/?scene=look` on a phone. Toggle all three views and follow a vehicle through the junction.
- [ ] After the testing waiver ends, run `npm run verify` and record evidence against O0 in [the roadmap](../ROADMAP.md).

## Owner's gate

Toggle all three views and follow a vehicle through the junction. Feedback is deferred by request.

## Out of scope

Changes to the original game, new dependencies and automatic approval of artwork or music.

## Interfaces and dependencies

Keep the 60 Hz command stream in `games/src/engine/core/game.ts`. The renderer reads state from `games/src/openworld/sim/` and the browser sends commands through `games/src/engine/platform/input.ts`.

## Progress

- [x] 2026-12-16 · Set the on-foot camera height to 34 and added saved zoom from 75 to 140 percent. Dragging a camera slider previews the street while the simulation stays paused.

- [x] 2026-12-15 22:57 Dhaka · Scope recorded.
- [x] 2026-12-15 23:26 Dhaka · Published the development preview in `0a19411`, build `9ff58e2`.
- [ ] Review and acceptance evidence.

## Decision Log

2026-12-16 · Keep the straight-down camera by default. Let zoom and tilt persist independently of campaign saves. Ease height changes while riding.

2026-12-15 · Use the documented defaults for unreviewed choices. Preserve the original Doto and Intel One Mono faces.

## Surprises and discoveries

A fixed six-metre lead can exceed the half-width of a portrait view. Limit the lead on each axis to 30 percent of the visible half-span. Use the projected corners for visibility and rain coverage.

The earlier 21-unit height enlarged walkers but hid too much of the street. The owner asked for more context.

No observations from playtests.

## Outcomes and retrospective

The camera lab in `engine/platform/lab.ts` has overhead, tilt and isometric views with height, angle, field of view and block scaling. The village keeps a vertical view with optional tilt.

## Unverified

Runtime behaviour, phone performance, artwork approval and all machine acceptance checks for O0. The owner requested the test waiver on 2026-12-15.
