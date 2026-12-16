# O4 · village life

## Purpose

Find the people of Jonakipur as they go to work and head home.

## Context and orientation

Read [O4 in the roadmap](../ROADMAP.md) with [the design](../openworld/GAME_DESIGN.md). The starting point is `games/src/openworld/main.ts`. The original game stays at the site root.

## Steps

Advance a 24-minute clock and named schedules. Vary traffic, crowds and shop access by place and time.

Split authored roads at crossing points. Keep directions separate, place riders on the left, reserve junctions, and use shoulder paths for walkers. Include the bus stand and the ghat in daily routines. Keep streamable actors in the save and rebuild older traffic from the local district.

Bundle with `npm run build:site` in `games/`. Publish with the related milestones using [the shipping procedure](../SHIPPING.md). The owner requested a continuous build without test runs.

## Acceptance checklist

- [ ] Open `/openworld/?scene=play` on a phone. Follow a rickshaw on the left and return to a shuttered shop at dawn.
- [ ] After the testing waiver ends, run `npm run verify` and record evidence against O4 in [the roadmap](../ROADMAP.md).

## Owner's gate

Follow a rickshaw on the left and return to a shuttered shop at dawn. Feedback is deferred by request.

## Out of scope

Changes to the original game, new dependencies and automatic approval of artwork or music.

## Interfaces and dependencies

Keep the 60 Hz command stream in `games/src/engine/core/game.ts`. The renderer reads state from `games/src/openworld/sim/` and the browser sends commands through `games/src/engine/platform/input.ts`.

## Progress

- [x] 2026-12-16 02:07 Dhaka · GitHub Pages published `42df644`, build `28a7478`.

- [x] 2026-12-15 22:57 Dhaka · Scope recorded.
- [x] 2026-12-15 23:26 Dhaka · Published the development preview in `0a19411`, build `9ff58e2`.
- [ ] Review and acceptance evidence.

## Decision Log

2026-12-16 · Build pedestrian and traffic lanes from the same junctions that the map uses. Discard transient traffic when migrating old lane indices, retaining jobs, money, owned and parked vehicles. On the water use scheduled crossings calculated from the saved clock.

2026-12-15 · Use the documented defaults for unreviewed choices. Preserve the original Doto and Intel One Mono faces.

## Surprises and discoveries

No observations from playtests.

2026-12-16 · Source review showed traffic was confined to y=124 and people could wander across side streets. Move those routines to the authored street network and use small collision bodies only near the player.

## Outcomes and retrospective

2026-12-16 · Six boat services, a once-per-day dusk bonus for ferry work, new queues, Bangla signs in either interface language and code-drawn bus, rail, market, freight and park details. The river current eases at the bank and the canal flows south.

`openworld/sim/streets.ts` splits roads into directed lanes. Riders keep left, reserve junctions and slow near the school. Physics bodies follow nearby vehicles. `traffic.ts` handles shoulder paths, queues, bells and density by district. The ten residents have individual dialogue that varies with time, weather and standing. A setting shows both languages. River and cricket beds respond to place and time.

## Unverified

Runtime behaviour, phone performance, artwork approval and all machine acceptance checks for O4. The owner requested the test waiver on 2026-12-15.
