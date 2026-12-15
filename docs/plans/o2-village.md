# O2 · village

## Purpose

Navigate the river, char, bazaar and neighbouring paras.

## Context and orientation

Read [O2 in the roadmap](../ROADMAP.md) with [the design](../openworld/GAME_DESIGN.md). The starting point is `games/src/openworld/main.ts`. The original game stays at the site root.

## Steps

Bake region features to chunks and transport graphs. Connect radar and selection to the same coordinates.

Bundle with `npm run build:site` in `games/`. Publish with the related milestones using [the shipping procedure](../SHIPPING.md). The owner requested a continuous build without test runs.

## Acceptance checklist

- [ ] Open `/openworld/?scene=map` on a phone. Move between home and the bazaar, cross to the char and export the region.
- [ ] After the testing waiver ends, run `npm run verify` and record evidence against O2 in [the roadmap](../ROADMAP.md).

## Owner's gate

Move between home and the bazaar, cross to the char and export the region. Feedback is deferred by request.

## Out of scope

Changes to the original game, new dependencies and automatic approval of artwork or music.

## Interfaces and dependencies

Keep the 60 Hz command stream in `games/src/engine/core/game.ts`. The renderer reads state from `games/src/openworld/sim/` and the browser sends commands through `games/src/engine/platform/input.ts`.

## Progress

- [x] 2026-12-16 01:07 Dhaka · Published the editor and painting update, `33e4bb8`, build `8cf2842`.

- [x] 2026-12-15 22:57 Dhaka · Scope recorded.
- [x] 2026-12-15 23:26 Dhaka · Published the development preview in `0a19411`, build `9ff58e2`.
- [ ] Review and acceptance evidence.

## Decision Log

2026-12-15 · Use the documented defaults for unreviewed choices. Preserve the original Doto and Intel One Mono faces.

## Surprises and discoveries

No observations from playtests.

## Outcomes and retrospective

`slice.region.json` feeds a deterministic region bake, a streamed building ring, passability by travel class, route finding and radar. The editor works on a private copy of the village. It moves destinations, homesteads and buildings, bends roads, adjusts opposite corners of water and zone rectangles, and undoes up to 40 edits. Export keeps the village separate from the estuary. Measured streaming budgets remain open.

## Unverified

Runtime behaviour, phone performance, artwork approval and all machine acceptance checks for O2. The owner requested the test waiver on 2026-12-15.
