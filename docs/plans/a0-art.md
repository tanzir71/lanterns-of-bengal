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
- [x] 2026-12-15 23:26 Dhaka · Published the development preview in `0a19411`, build `9ff58e2`.
- [x] 2026-12-15 23:51 Dhaka · The owner approved cells 1 and 2 of the [anchor sheet](../../games/art-src/_review/scroller-anchor-2026-12-15.png). Repacked with both painted rows selected.
- [ ] Review and acceptance evidence.

## Decision Log

2026-12-16 · Use the approved master directly for the moving carrier, the polygon and joint approach in route 3. This avoids generating a second likeness. The requested testing waiver leaves the geometry measurements open. No exploded-sheet comparison was made.

2026-12-15 · Use the documented defaults for unreviewed choices. Preserve the original Doto and Intel One Mono faces.

## Surprises and discoveries

Four generations of the boy and three of the rickshaw. The magenta versions tripped the framing guard. Green worked for both. A gap between the model’s front carrier and handlebar produced a partly transparent seam in the overhead bake. Extending the actual carrier fixed it. The painted rickshaw has a 3.7% margin and a 12.3% difference in aspect. No limits changed.

## Outcomes and retrospective

The ruling was “Approve the boy and painted rickshaw”. Both original masters, prompts and hashes are catalogued in the [manifest](../../games/art-src/manifest.json). One three.js model supplied the side and top comparisons. The runtime atlas contains the approved paintings. The player uses the full painting at rest. On the move, the renderer masks nine sections of the same portrait and draws only the hidden joint overlaps, retaining the older brushes as a fallback. The contact sheet preserves the model comparison.

## Unverified

Runtime behaviour, phone performance, background smoke series, parts and joint measurements and formal acceptance. The owner requested the test waiver on 2026-12-15.
