# O6 · dolil

## Purpose

Stay out at night to follow the trail of a lost family deed.

## Context and orientation

Read [O6 in the roadmap](../ROADMAP.md) with [the design](../openworld/GAME_DESIGN.md). The starting point is `games/src/openworld/main.ts`. The original game stays at the site root.

## Steps

Wire night spirits and courage to the clock. Advance the story through ferries, the island, a guide and the clerk.

Bundle with `npm run build:site` in `games/`. Publish with the related milestones using [the shipping procedure](../SHIPPING.md). The owner requested a continuous build without test runs.

## Acceptance checklist

- [ ] Open `/openworld/?scene=play` on a phone. Begin at home, complete five ferry jobs and track the letter to the old banyan.
- [ ] After the testing waiver ends, run `npm run verify` and record evidence against O6 in [the roadmap](../ROADMAP.md).

## Owner's gate

Begin at home, complete five ferry jobs and track the letter to the old banyan. Feedback is deferred by request.

## Out of scope

Changes to the original game, new dependencies and automatic approval of artwork or music.

## Interfaces and dependencies

Keep the 60 Hz command stream in `games/src/engine/core/game.ts`. The renderer reads state from `games/src/openworld/sim/` and the browser sends commands through `games/src/engine/platform/input.ts`.

## Progress

- [x] 2026-12-16 00:57 Dhaka · Development preview `c343c88`, build `ee2268a`, live on GitHub Pages.

- [x] 2026-12-15 22:57 Dhaka · Scope recorded.
- [x] 2026-12-15 23:26 Dhaka · Published the development preview in `0a19411`, build `9ff58e2`.
- [x] 2026-12-16 · Added a return passage from the char, a guide who waits and restarts after dawn, light and insects at real landings, a third-call answer and a stationary recovery at the crossroads.
- [ ] Review and acceptance evidence.

## Decision Log

2026-12-15 · Use the documented defaults for unreviewed choices. Preserve the original Doto and Intel One Mono faces.

## Surprises and discoveries

No observations from playtests.

## Outcomes and retrospective

The Dolil sequence uses Ink knots and a village state machine. Follow the story from home through five crossings, the letter, the guide and the clerk. The story cards include original SVG river, lantern, banyan and deed illustrations. The unrun Dolil replay uses route waypoints for travel, the mission transactions for the five fares and per-tick controls to follow the guide. It does not establish vehicle handling or phone playability. Portrait art and the Suno score remain outstanding.

## Unverified

Runtime behaviour, phone performance, artwork approval and all machine acceptance checks for O6. The owner requested the test waiver on 2026-12-15.
