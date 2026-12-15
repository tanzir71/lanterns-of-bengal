# S6 · dawn

## Purpose

Cross the beel and bamboo grove. Complete the bazaar errands and watch the sunrise.

## Context and orientation

Read [S6 in the roadmap](../ROADMAP.md) with [the design](../scroller/DESIGN.md). The starting point is `games/src/scroller/main.ts`. The original game stays at the site root.

## Steps

Add fish, bamboo, a guide and the caller with separate rules. Connect the optional scenes and ending to the notebook.

Bundle with `npm run build:site` in `games/`. Publish with the related milestones using [the shipping procedure](../SHIPPING.md). The owner requested a continuous build without test runs.

## Acceptance checklist

- [ ] Open `/scroller/?scene=book` on a phone. Follow the guide, carry the fish, reach dawn and reopen the bonus scenes.
- [ ] After the testing waiver ends, run `npm run verify` and record evidence against S6 in [the roadmap](../ROADMAP.md).

## Owner's gate

Follow the guide, carry the fish, reach dawn and reopen the bonus scenes. Feedback is deferred by request.

## Out of scope

Changes to the original game, new dependencies and automatic approval of artwork or music.

## Interfaces and dependencies

Keep the 120 Hz command stream in `games/src/engine/core/game.ts`. The renderer reads state from `games/src/scroller/sim/` and the browser sends commands through `games/src/engine/platform/input.ts`.

## Progress

- [x] 2026-12-16 00:57 Dhaka · Development preview `c343c88`, build `ee2268a`, live on GitHub Pages.

- [x] 2026-12-15 22:57 Dhaka · Scope recorded.
- [x] 2026-12-15 23:26 Dhaka · Published the development preview in `0a19411`, build `9ff58e2`.
- [x] 2026-12-16 · Added lamp recovery for broken and wet items, a fish glint and guarded drop, a third-call cutoff with music ducking, a shorter Dark light radius and a moving rope.
- [ ] Review and acceptance evidence.

## Decision Log

2026-12-15 · Use the documented defaults for unreviewed choices. Preserve the original Doto and Intel One Mono faces.

## Surprises and discoveries

No observations from playtests.

## Outcomes and retrospective

The marsh, grove and bazaar add a thief, fallen bamboo, guide, rope, caller and van. Three routes per chapter plus five bonus routes are linked from the notebook. The last memory unlocks the dawn text after completion.

## Unverified

Runtime behaviour, phone performance, artwork approval and all machine acceptance checks for S6. The owner requested the test waiver on 2026-12-15.
