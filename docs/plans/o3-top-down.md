# O3 · top down

## Purpose

Read houses, roofs, paths and river traffic through the day.

## Context and orientation

Read [O3 in the roadmap](../ROADMAP.md) with [the design](../openworld/GAME_DESIGN.md). The starting point is `games/src/openworld/main.ts`. The original game stays at the site root.

## Steps

Use flat sprites for road users and mesh buildings with shaded faces. Drive illumination from the clock.

Bundle with `npm run build:site` in `games/`. Publish with the related milestones using [the shipping procedure](../SHIPPING.md). The owner requested a continuous build without test runs.

## Acceptance checklist

- [ ] Open `/openworld/?scene=play` on a phone. Look for occlusion at the tong and compare dusk with night.
- [ ] After the testing waiver ends, run `npm run verify` and record evidence against O3 in [the roadmap](../ROADMAP.md).

## Owner's gate

Look for occlusion at the tong and compare dusk with night. Feedback is deferred by request.

## Out of scope

Changes to the original game, new dependencies and automatic approval of artwork or music.

## Interfaces and dependencies

Keep the 60 Hz command stream in `games/src/engine/core/game.ts`. The renderer reads state from `games/src/openworld/sim/` and the browser sends commands through `games/src/engine/platform/input.ts`.

## Progress

- [x] 2026-12-16 · Integrated nine approved overhead paintings in 14 generations including the vendor with her basket held forward. Retained separate footsteps for walking and set the boat crew and passengers on separate seats.

- [x] 2026-12-16 13:15 Dhaka · GitHub Pages published `ecb4211`, build `aab62f5`.

- [x] 2026-12-16 · Integrated all eleven approved wall finishes. Added nine distinct costume placeholders, footsteps driven by distance, and a closer camera on foot.

- [x] 2026-12-16 12:37 Dhaka · GitHub Pages published `a1468f3`, build `35bd446`.

- [x] 2026-12-16 · The owner approved concrete, weathered concrete, tarpaulin, thatch and both tin finishes. The map keeps separate water tanks, ridges and roof edges.

- [x] 2026-12-16 01:48 Dhaka · GitHub Pages published `031d4bc`, build `97fddde`.

2026-12-16 · Six roof materials await the owner's review. Houses and shop fronts draw side walls, windows and shutters on the visible faces. The renderer samples the packed WebP pages at native density, including the two smaller mip levels for distant surfaces.

- [x] 2026-12-16 01:28 Dhaka · GitHub Pages published `d844a86`, build `e064677`.

- [x] 2026-12-16 · Fifteen generations produced fourteen ground paintings. The owner approved the full sheet. Use a two-metre tile repeat, restrict marsh to the wet side of the shore, and draw wakes as the player rows.

- [x] 2026-12-16 01:07 Dhaka · Published the editor and painting update, `33e4bb8`, build `8cf2842`.

- [x] 2026-12-16 00:57 Dhaka · Development preview `c343c88`, build `ee2268a`, live on GitHub Pages.

- [x] 2026-12-15 22:57 Dhaka · Scope recorded.
- [x] 2026-12-15 23:26 Dhaka · Published the development preview in `0a19411`, build `9ff58e2`.
- [x] 2026-12-16 · Assigned the six overhead reference slots to the village player, rickshaw, nouka, paddy, tin and palm. Each has a procedural fallback.
- [x] 2026-12-16 · Made the six paintings in eleven generations. All went through the release packer. The owner subsequently approved all six for use. The player faces north and the vehicles keep their metre dimensions.
- [ ] Review and acceptance evidence.

## Decision Log

2026-12-16 · The owner approved all nine then flagged the vendor’s head. The hip carry made her wrist look twisted. The owner approved the new forward grip. Use it in the atlas and match its silhouette in the fallback.

2026-12-16 · The player and people retain their clothing colours. Assign the named residents their own outfits. Use painted replacements as the owner approves them.

2026-12-15 · Use the documented defaults for unreviewed choices. Preserve the original Doto and Intel One Mono faces.

## Surprises and discoveries

Bina’s scheduled place at the fish market overlapped the original signboard. Move signs north of the standing area and fade them when anyone walks beneath. Open `?scene=vendor` for a morning visit without touching campaign saves.

The first boatman wore an unintended crown. The first teacher had green spill. The shape splitter isolated the boatman, clerk, pupil, vendor and potter without hand cropping. The villager has a colour warning on the lungi.

The street crowd, crews and neighbours previously shared one tinted static figure.

No observations from playtests.

## Outcomes and retrospective

The village uses six approved anchors, nine people, fourteen ground finishes, six roofs and eleven wall finishes. The renderer resolves frame bounds from the packed maps and retains a fallback for each object. The approved surfaces cover dry paths, courtyards, market, fields, landing steps and water. Time of day controls the light buffer. Other category batches remain open.

## Unverified

Runtime behaviour, phone performance, remaining category approvals and all machine acceptance checks for O3. The owner requested the test waiver on 2026-12-15.
