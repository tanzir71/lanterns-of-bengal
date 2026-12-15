# S7 · night walk

## Purpose

Choose a difficulty, adjust the controls and revisit memories.

## Context and orientation

Read [S7 in the roadmap](../ROADMAP.md) with [the design](../scroller/DESIGN.md). The starting point is `games/src/scroller/main.ts`. The original game stays at the site root.

## Steps

Connect settings and presentation to the saved game. Offer photo pause, credits and links between games.

Bundle with `npm run build:site` in `games/`. Publish with the related milestones using [the shipping procedure](../SHIPPING.md). The owner requested a continuous build without test runs.

## Acceptance checklist

- [ ] Open `/scroller/?scene=settings` on a phone. Switch hands and language. Resume from a save and open the dawn card.
- [ ] After the testing waiver ends, run `npm run verify` and record evidence against S7 in [the roadmap](../ROADMAP.md).

## Owner's gate

Switch hands and language. Resume from a save and open the dawn card. Feedback is deferred by request.

## Out of scope

Changes to the original game, new dependencies and automatic approval of artwork or music.

## Interfaces and dependencies

Keep the 120 Hz command stream in `games/src/engine/core/game.ts`. The renderer reads state from `games/src/scroller/sim/` and the browser sends commands through `games/src/engine/platform/input.ts`.

## Progress

- [x] 2026-12-16 01:48 Dhaka · GitHub Pages published `031d4bc`, build `97fddde`.

2026-12-16 · Campaign fireflies persist across walks and return to the title. Imported saves gain the jars from each already-completed jar goal. Reduced motion leaves them still.

- [x] 2026-12-16 01:28 Dhaka · GitHub Pages published `d844a86`, build `e064677`.

- [x] 2026-12-16 · Day breaks over walks 13 to 15. The homecoming page uses the approved house, bank, banana and carrier. A deliberately placed or lost parcel persists at its own lamp if the player saves at another checkpoint.

- [x] 2026-12-15 22:57 Dhaka · Scope recorded.
- [x] 2026-12-15 23:26 Dhaka · Published the development preview in `0a19411`, build `9ff58e2`.
- [ ] Review and acceptance evidence.

## Decision Log

2026-12-15 · Use the documented defaults for unreviewed choices. Preserve the original Doto and Intel One Mono faces.

## Surprises and discoveries

No observations from playtests.

## Outcomes and retrospective

The title, controls, notebook, credit links, photo pause, accessibility options and three modes share the game shell. The owner has deferred playtesting. Release sign-off, music and language review remain open.

## Unverified

Runtime behaviour, phone performance, artwork approval and all machine acceptance checks for S7. The owner requested the test waiver on 2026-12-15.
