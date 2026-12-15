# S5 · crossing

## Purpose

Pole a boat across the current. Watch for an inviting light without a reflection.

## Context and orientation

Read [S5 in the roadmap](../ROADMAP.md) with [the design](../scroller/DESIGN.md). The starting point is `games/src/scroller/main.ts`. The original game stays at the site root.

## Steps

Move the boat as ground. Restrict unloading to banks and teach the raised lantern.

Bundle with `npm run build:site` in `games/`. Publish with the related milestones using [the shipping procedure](../SHIPPING.md). The owner requested a continuous build without test runs.

## Acceptance checklist

- [ ] Open `/scroller/?scene=play` on a phone. Cross both ways and step off safely. Compare a true lamp and an aleya.
- [ ] After the testing waiver ends, run `npm run verify` and record evidence against S5 in [the roadmap](../ROADMAP.md).

## Owner's gate

Cross both ways and step off safely. Compare a true lamp and an aleya. Feedback is deferred by request.

## Out of scope

Changes to the original game, new dependencies and automatic approval of artwork or music.

## Interfaces and dependencies

Keep the 120 Hz command stream in `games/src/engine/core/game.ts`. The renderer reads state from `games/src/scroller/sim/` and the browser sends commands through `games/src/engine/platform/input.ts`.

## Progress

- [x] 2026-12-15 22:57 Dhaka · Scope recorded.
- [x] 2026-12-15 23:26 Dhaka · Published the development preview in `0a19411`, build `9ff58e2`.
- [ ] Review and acceptance evidence.

## Decision Log

2026-12-15 · Use the documented defaults for unreviewed choices. Preserve the original Doto and Intel One Mono faces.

## Surprises and discoveries

No observations from playtests.

## Outcomes and retrospective

Boats carry the player and follow the current. Pole toward the opposite bank, then step off using the contextual action. The false light omits the pool. The upgraded lantern can be raised after chapter two.

## Unverified

Runtime behaviour, phone performance, artwork approval and all machine acceptance checks for S5. The owner requested the test waiver on 2026-12-15.
