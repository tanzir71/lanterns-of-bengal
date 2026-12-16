# S1 · movement

## Purpose

Learn to jump from a bank, land on a moving platform and turn around in midair.

## Context and orientation

Read [S1 in the roadmap](../ROADMAP.md) with [the design](../scroller/DESIGN.md). The starting point is `games/src/scroller/main.ts`. The original game stays at the site root.

## Steps

Implement axis sweeps from feel.json and coyote timers. Frame the landing and expose tuning controls.

Bundle with `npm run build:site` in `games/`. Publish with the related milestones using [the shipping procedure](../SHIPPING.md). The owner requested a continuous build without test runs.

## Acceptance checklist

- [ ] Open `/scroller/?scene=yard` on a phone. Hold a jump across a 90-unit gap and compare a short tap. Ride the platform both ways.
- [ ] After the testing waiver ends, run `npm run verify` and record evidence against S1 in [the roadmap](../ROADMAP.md).

## Owner's gate

Hold a jump across a 90-unit gap and compare a short tap. Ride the platform both ways. Feedback is deferred by request.

## Out of scope

Changes to the original game, new dependencies and automatic approval of artwork or music.

## Interfaces and dependencies

Keep the 120 Hz command stream in `games/src/engine/core/game.ts`. The renderer reads state from `games/src/scroller/sim/` and the browser sends commands through `games/src/engine/platform/input.ts`.

## Progress

- [x] 2026-12-16 13:15 Dhaka · GitHub Pages published `ecb4211`, build `aab62f5`.

- [x] 2026-12-16 · Added a two-way thumb rocker, visible jump, pressed states and quicker stops. Added short hops ashore and reduced forward camera swing.

- [x] 2026-12-15 22:57 Dhaka · Scope recorded.
- [x] 2026-12-15 23:26 Dhaka · Published the development preview in `0a19411`, build `9ff58e2`.
- [ ] Review and acceptance evidence.

## Decision Log

2026-12-16 · Use the alternate 84-unit jump with a 0.36-second rise, carry at 96 percent speed, and preserve slide controls alongside the arrows.

2026-12-15 · Use the documented defaults for unreviewed choices. Preserve the original Doto and Intel One Mono faces.

## Surprises and discoveries

Jump used to be hidden unless the classic option was on. A finger captured by an arrow stayed locked to that direction.

No observations from playtests.

## Outcomes and retrospective

`scroller/sim/move.ts` applies buffered jumps, coyote time, one-way surfaces, step-up and moving ground. The yard opens the live feel controls and JSON export.

## Unverified

Runtime behaviour, phone performance, artwork approval and all machine acceptance checks for S1. The owner requested the test waiver on 2026-12-15.
