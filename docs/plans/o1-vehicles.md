# O1 · vehicles

## Purpose

Travel on foot, bicycle, cycle rickshaw and boat.

## Context and orientation

Read [O1 in the roadmap](../ROADMAP.md) with [the design](../openworld/GAME_DESIGN.md). The starting point is `games/src/openworld/main.ts`. The original game stays at the site root.

## Steps

Apply vehicle data to steering and bumps. Couple speed to camera zoom and expose the driving yard.

Bundle with `npm run build:site` in `games/`. Publish with the related milestones using [the shipping procedure](../SHIPPING.md). The owner requested a continuous build without test runs.

## Acceptance checklist

- [ ] Open `/openworld/?scene=yard` on a phone. Compare stops and turning circles with cargo. Leave the boat by the bank.
- [ ] After the testing waiver ends, run `npm run verify` and record evidence against O1 in [the roadmap](../ROADMAP.md).

## Owner's gate

Compare stops and turning circles with cargo. Leave the boat by the bank. Feedback is deferred by request.

## Out of scope

Changes to the original game, new dependencies and automatic approval of artwork or music.

## Interfaces and dependencies

Keep the 60 Hz command stream in `games/src/engine/core/game.ts`. The renderer reads state from `games/src/openworld/sim/` and the browser sends commands through `games/src/engine/platform/input.ts`.

## Progress

- [x] 2026-12-15 22:57 Dhaka · Scope recorded.
- [x] 2026-12-15 23:26 Dhaka · Published the development preview in `0a19411`, build `9ff58e2`.
- [ ] Review and acceptance evidence.

## Decision Log

2026-12-15 · Use the documented defaults for unreviewed choices. Preserve the original Doto and Intel One Mono faces.

## Surprises and discoveries

No observations from playtests.

## Outcomes and retrospective

`openworld/sim/physics/port.ts` isolates Planck collisions. Shared vehicle handling uses data in `vehicles.json`. The yard includes a bike and rickshaw near the player, a boat at the ghat and editable tunings. Stress mode increases the traffic target.

## Unverified

Runtime behaviour, phone performance, artwork approval and all machine acceptance checks for O1. The owner requested the test waiver on 2026-12-15.
