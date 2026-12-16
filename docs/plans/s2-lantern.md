# S2 · lantern

## Purpose

Light the path, repel a drifter and recover oil at a lamp.

## Context and orientation

Read [S2 in the roadmap](../ROADMAP.md) with [the design](../scroller/DESIGN.md). The starting point is `games/src/scroller/main.ts`. The original game stays at the site root.

## Steps

Track the safe ground and lamp separately. Add swing phases, light pools, bilingual controls and the audio mixer.

Bundle with `npm run build:site` in `games/`. Publish with the related milestones using [the shipping procedure](../SHIPPING.md). The owner requested a continuous build without test runs.

## Acceptance checklist

- [ ] Open `/scroller/?scene=path` on a phone. Lose oil on contact, swing and light the next wick. Return from water without losing oil.
- [ ] After the testing waiver ends, run `npm run verify` and record evidence against S2 in [the roadmap](../ROADMAP.md).

## Owner's gate

Lose oil on contact, swing and light the next wick. Return from water without losing oil. Feedback is deferred by request.

## Out of scope

Changes to the original game, new dependencies and automatic approval of artwork or music.

## Interfaces and dependencies

Keep the 120 Hz command stream in `games/src/engine/core/game.ts`. The renderer reads state from `games/src/scroller/sim/` and the browser sends commands through `games/src/engine/platform/input.ts`.

## Progress

- [x] 2026-12-16 · Added a range cue on the lantern button, a landing puff and an arc of fireflies after pickups. The jar tally flashes briefly.

- [x] 2026-12-16 13:15 Dhaka · GitHub Pages published `ecb4211`, build `aab62f5`.

- [x] 2026-12-16 · Added low drifter patrols, a harmless first encounter that can be dispersed, pursuit and retreat, cloth motion, a visible swing arc and buffered input during hit-stop.

- [x] 2026-12-15 22:57 Dhaka · Scope recorded.
- [x] 2026-12-15 23:26 Dhaka · Published the development preview in `0a19411`, build `9ff58e2`.
- [ ] Review and acceptance evidence.

## Decision Log

2026-12-16 · Keep the response close to the point of contact. Disable the particle bursts and tally pulse under reduced motion.

2026-12-16 · Keep the hem 11 units above flat ground, with four units of movement either way. Follow the bank independently of the boy.

2026-12-15 · Use the documented defaults for unreviewed choices. Preserve the original Doto and Intel One Mono faces.

## Surprises and discoveries

A standing swing and the range indicator need the same horizontal reach, including last-second turns.

The harmless pass was fixed in place at a height of 188. A lamp could also pin an approaching ghost indefinitely.

No observations from playtests.

## Outcomes and retrospective

`scroller/sim/walk.ts` owns oil, lamp and spirit reactions. The path uses the shared light target. The audio tool builds licensed effects, ambience and credits. The mixer unlocks on input.

## Unverified

Runtime behaviour, phone performance, artwork approval and all machine acceptance checks for S2. The owner requested the test waiver on 2026-12-15.
