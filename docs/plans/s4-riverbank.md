# S4 · riverbank

## Purpose

Walk from the village to the ghat past lit huts, palms and water.

## Context and orientation

Read [S4 in the roadmap](../ROADMAP.md) with [the design](../scroller/DESIGN.md). The starting point is `games/src/scroller/main.ts`. The original game stays at the site root.

## Steps

Layer sky, river and foreground in the sprite batch. Keep art and sound references replaceable until approval.

Prepare side-view anchors for the tin house, banana plant, firefly jar and grassy bank. Keep the placeholders until the owner chooses from the contact sheet.

Bundle with `npm run build:site` in `games/`. Publish with the related milestones using [the shipping procedure](../SHIPPING.md). The owner requested a continuous build without test runs.

## Acceptance checklist

- [ ] Open `/scroller/?scene=play` on a phone. Walk past a lamp and follow its reflection while crossing the bamboo.
- [ ] After the testing waiver ends, run `npm run verify` and record evidence against S4 in [the roadmap](../ROADMAP.md).

## Owner's gate

Walk past a lamp and follow its reflection while crossing the bamboo. Feedback is deferred by request.

## Out of scope

Changes to the original game, new dependencies and automatic approval of artwork or music.

## Interfaces and dependencies

Keep the 120 Hz command stream in `games/src/engine/core/game.ts`. The renderer reads state from `games/src/scroller/sim/` and the browser sends commands through `games/src/engine/platform/input.ts`.

## Progress

- [x] 2026-12-16 · Prepared three additional terrain pieces, a stone step, a tied bamboo crossing and its upright post. Extend each split strip by its transparent border to close the joins.

- [x] 2026-12-16 13:15 Dhaka · GitHub Pages published `ecb4211`, build `aab62f5`.

- [x] 2026-12-16 · Integrated six approved ground and platform pieces and the darker hooded drifter. Added a moon, distant village silhouettes and varied homesteads with clear stretches of river.

- [x] 2026-12-16 12:37 Dhaka · GitHub Pages published `a1468f3`, build `35bd446`.

- [x] 2026-12-16 · The owner approved the mango basket and brass lantern. Preserve their proportions at both atlas resolutions.

- [x] 2026-12-16 01:48 Dhaka · GitHub Pages published `031d4bc`, build `97fddde`.

2026-12-16 · The basket and lantern took four generations each. The final objects were split by connected shape from basket v3 and lantern v4. Both have narrow margins. The aspect differences are +14.8% and −15.5%. Keep the fitted frame ratio. These await owner approval. Low-resolution screens use the 1x sheet at up to 720 device lines. The larger pack serves the other screens.

- [x] 2026-12-16 01:28 Dhaka · GitHub Pages published `d844a86`, build `e064677`.

- [x] 2026-12-16 · Nine runtime masks reuse the approved portrait at the same height when the boy walks, jumps, swings and poles the nouka. The hidden parts of the joints are drawn beneath the portrait. The lamp’s glow tracks its handle.

- [x] 2026-12-16 · The owner approved the banana plant, house, jar and riverbank in cells 1, 4, 5 and 2. All four now use their atlas aspect ratios in the scene.

- [x] 2026-12-16 00:57 Dhaka · Development preview `c343c88`, build `ee2268a`, live on GitHub Pages.

- [x] 2026-12-15 22:57 Dhaka · Scope recorded.
- [x] 2026-12-15 23:26 Dhaka · Published the development preview in `0a19411`, build `9ff58e2`.
- [ ] Review and acceptance evidence.
- [x] 2026-12-16 00:00 Dhaka · Generated four Suno v6 instrumentals each for the title and Shondha, 40 credits in total. The form instructs leaving Lyrics empty for instrumentals. Eight links and durations are in the music ledger. The owner delegated selection. Both second takes shipped.

## Decision Log

2026-12-16 · Keep stone steps and hollow bamboo bridges on their existing collision lines. Use the shape splitter to preserve both ends of each repeating strip.

2026-12-16 · Use the darker version from the owner’s second review. Its garment ripples along shared edges of 24 bands with UVs confined to the painted frame.

2026-12-15 · Use the documented defaults for unreviewed choices. Preserve the original Doto and Intel One Mono faces.

## Surprises and discoveries

The first stone face failed the seam limit at one resolution. A retry with even grain tiled successfully. The edge softness warning remains.

The first drifter had a ground line. The darker slanted take failed its base measurement. The final upright version needed the shape splitter and has a tight margin. The brick has a soft-edge warning.

No observations from playtests.

## Outcomes and retrospective

The riverbank uses layers of sky, water, palms, houses, grass and paths. The painted boy appears on the title screen, in the notebook and at rest. The approved rickshaw appears in the notebook and along the path. The house and banana plant frame the path, the bank follows each solid platform and the firefly jars use the approved painting. Both selected trial themes shipped in `ac6cbbc`.

## Unverified

Runtime behaviour, phone performance, remaining production artwork and all machine acceptance checks for S4. The owner requested the test waiver on 2026-12-15.
