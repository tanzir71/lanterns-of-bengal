# A0 · art

## Purpose

Compare the proportions and animation of the side character with a rickshaw from two angles.

## Context and orientation

Read [A0 in the roadmap](../ROADMAP.md) with [the design](../scroller/DESIGN.md). The starting point is `games/src/scroller/main.ts`. The original game stays at the site root.

## Steps

Separate source masters from runtime art. Present candidates without promoting them to approved assets.

Bundle with `npm run build:site` in `games/`. Publish with the related milestones using [the shipping procedure](../SHIPPING.md). The owner requested a continuous build without test runs.

## Acceptance checklist

- [ ] Open `/scroller/?scene=art` on a phone. Review the side pose, pivot alignment and wheel shapes alongside the pipeline measurements.
- [ ] After the testing waiver ends, run `npm run verify` and record evidence against A0 in [the roadmap](../ROADMAP.md).

## Owner's gate

Review the side pose, pivot alignment and wheel shapes alongside the pipeline measurements. Feedback is deferred by request.

## Out of scope

Changes to the original game, new dependencies and automatic approval of artwork or music.

## Interfaces and dependencies

Keep the 120 Hz command stream in `games/src/engine/core/game.ts`. The renderer reads state from `games/src/scroller/sim/` and the browser sends commands through `games/src/engine/platform/input.ts`.

## Progress

- [x] 2026-12-15 22:57 Dhaka · Scope recorded.
- [ ] Review and acceptance evidence.

## Decision Log

2026-12-15 · Use the documented defaults for unreviewed choices. Preserve the original Doto and Intel One Mono faces.

## Surprises and discoveries

No observations from playtests.

## Outcomes and retrospective

The runtime study at `?scene=art` shows the boy beside a cycle rickshaw. The atlas uses linear filtering. The owner skipped testing, so the art smoke and joint experiments, generated side master and comparison sheets remain outstanding. No assets were promoted.

## Unverified

Runtime behaviour, phone performance, artwork approval and all machine acceptance checks for A0. The owner requested the test waiver on 2026-12-15.
