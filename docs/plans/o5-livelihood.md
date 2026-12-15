# O5 · livelihood

## Purpose

Carry loads, haggle over fares and save up to own a vehicle.

## Context and orientation

Read [O5 in the roadmap](../ROADMAP.md) with [the design](../openworld/GAME_DESIGN.md). The starting point is `games/src/openworld/main.ts`. The original game stays at the site root.

## Steps

Use data for prices and pay. Persist money, standing, trouble and work through slots and autosave.

Give residents their own errands at the appropriate standing tiers. Include day and night rewards, protection for fragile cargo, local discounts, debt at the tea stall, and a way to work off impound fees.

Bundle with `npm run build:site` in `games/`. Publish with the related milestones using [the shipping procedure](../SHIPPING.md). The owner requested a continuous build without test runs.

## Acceptance checklist

- [ ] Open `/openworld/?scene=play` on a phone. Earn a fare, rent a boat and save to a named slot. Reopen it and inspect standing.
- [ ] After the testing waiver ends, run `npm run verify` and record evidence against O5 in [the roadmap](../ROADMAP.md).

## Owner's gate

Earn a fare, rent a boat and save to a named slot. Reopen it and inspect standing. Feedback is deferred by request.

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

The work board quotes fares, deliveries, ferry crossings and sack jobs. Rent and purchase, pay, tips, standing, complaints and fines use the village save. There are three manual slots plus autosave.

2026-12-16 · Neighbours unlock errands as standing grows. Late work and detours affect passenger mood. Players can wrap papers before a downpour, take a neighbour home after dark, buy tea on credit, make partial payments and work off a fine. Story progress preserves attained reputation tiers.

## Unverified

Runtime behaviour, phone performance, artwork approval and all machine acceptance checks for O5. The owner requested the test waiver on 2026-12-15.
