# SPEC: Lanterns of Bengal, the open-world game

One of two new games in this repository; `docs/PROJECT.md` explains how they relate. This game is built second, on the engine the night walk proves, in milestones O0 to O6 (`docs/ROADMAP.md`).

Status: stable. Changing a pillar, a non-goal or a hard constraint needs the owner's approval recorded in `docs/STATUS.md`.

## One sentence

A top-down open-world game in the style of the first two Grand Theft Auto games, set in a fictional river region of Bangladesh, where the player earns a living by day with rickshaws, boats and errands, and walks a lantern-lit, folklore-haunted night when they choose to stay out.

## Where it comes from

The prototype at the repository root is a quiet Canvas 2D side-scroller: a boy with a hurricane lantern, country boats, ghosts, a village at night. Its owner wrote that the next step is an open-world direction with a "GTA meets The Sims" mood, grounded in daily life rather than spectacle, with operable boats, rickshaws, buses and motorcycles and a life-sim layer of routines, relationships and small economies. This game is that step. The prototype stays where it is, untouched; its lantern, ghosts, boats and collectibles are carried over as ideas, not as code.

## The player fantasy

You know this place. You know which tea stall opens before dawn, which ghat floods first, who pays fairly and who haggles, which path nobody takes after dark and why. You started on foot with a borrowed lantern; now you own your rickshaw, people call you by name, and the river is a road you can read.

## Pillars

1. **Work is the game.** Jobs are done by hand first (pedal, steer, carry, haggle) and become smoother with skill and better equipment. Nothing is a menu when it could be an action.
2. **A small place learned by heart.** Density over size. One village a player can map in their head beats a city they cannot. Every new place has to earn its square metres.
3. **Day is generous, night is strange.** Daytime is safe, social and forgiving. Night is optional, better paid and runs on different rules: light, oil, and spirits that each obey a rule the player can learn.
4. **Standing with people, never a score against them.** Progress is measured in how a neighbourhood treats you. Harming bystanders is never rewarded.
5. **Bangladesh lives in the details.** A bell code, a bus helper's call, a shutter going up at dawn, a signboard in Bangla. Texture comes from sound, text and small behaviours, not from new systems.

## Loops

- **Moment to moment (seconds):** walk, pedal or steer, carry, haggle, shine the lantern.
- **Session (10 to 20 minutes):** pick a gig at the tea stall or ghat, do it by hand, get paid, spend on rent, repairs or the next vehicle. Decide whether to go home at dusk or work the night.
- **Long (hours):** raise standing in each neighbourhood, climb the vehicle ladder, follow a few authored story chains to prestige goals such as recovering the family's land deed.

## First release: the vertical slice

One village (working name Jonakipur) with its river ghat, a char reachable only by boat, and the first bazaar street of the neighbouring haat town (working name Lonthonganj). On foot, bicycle, cycle rickshaw and a small country boat. A day and night clock. Four gig types (load carrying, fare, delivery, ferry). Taka, the first rungs of the vehicle ladder (bicycle, rickshaw rented then owned, nouka), neighbourhood standing, the first two trouble levels. About ten named people with daily schedules and an ambient crowd. The night layer with lantern, oil, three rule-driven spirits (ordinary bhoot, aleya, mechho bhoot) and the story-only skondhokata. One authored story chain of five steps. Local save with export. Bangla and English. Target length for the slice: two to three hours to own a rickshaw and finish the story chain; target for the finished game: three to six hours.

Everything after the slice is added as self-contained "islands" (see `docs/ROADMAP.md`), each of which can be cut without breaking the rest.

## Non-goals

These are out of scope. Do not build toward them without a recorded decision.

- Weapons, lethal combat, gore, or any reward for harming people or animals.
- A drug, alcohol or gambling economy.
- Real political parties, leaders, slogans, or dated real events. The region and all institutions are fictional.
- Mechanics that mock, damage or loot religious buildings, clergy or worshippers. Mosque, temple, church and vihara appear as ordinary neighbours.
- Jinn or other beings that are matters of living religious belief. The night layer uses shared Bengali folk spirits only.
- Bribery as a mechanic (open decision tied to distribution; out of the slice).
- Needs meters (hunger, sleep, hygiene) and refuelling chores.
- Needs-driven NPC AI, per-NPC memory, procedural city generation.
- Property empires with employees (revisit only after money sinks are proven).
- Multiplayer, accounts, servers, analytics, ads.
- A WebGPU renderer, real-time shadow maps, physically based lighting.
- Isometric multi-direction sprite sets (see ADR-001 in `docs/ARCHITECTURE.md`).

## Hard constraints

The constraints shared by both new games (platform and delivery, performance budgets, simulation, saves) and the content guardrails are in `docs/PROJECT.md`, sections 3 and 4. They all apply here. Specific to the open world:

- Published at `/openworld/` on the site, next to the prototype at the root and the night walk at `/scroller/`.
- Fixed 60 Hz simulation step.
- Touch input is a virtual stick plus two buttons; keyboard and gamepad reach every action too.
- Live population after spawn-ring culling: about 60 vehicles and 150 pedestrians at most, by device tier.
- No level restarts: the world is continuous and autosaved.
- Poor characters have names, goals and agency: no comic relief at their expense, and no reward for hurting rickshaw pullers, hawkers or beggars.

## Glossary

Terms for the open world. Shared terms (milestone, gate, tick, command, light buffer, test hook, anchor) are in `docs/PROJECT.md` section 5. Working names are placeholders for the owner to replace. Romanisation is pronunciation-based without diacritics.

| Term | Meaning |
|---|---|
| Legacy, prototype | The Canvas 2D game at the repository root. Frozen. |
| Slice | The first releasable build defined above. |
| Island | A self-contained feature card added after the slice. |
| Tick | One fixed simulation step, 1/60 s. |
| Command | One player or AI input for one tick; the only way input enters the sim. |
| Cell | A 2 m by 2 m square of the world grid. |
| Chunk | 32 by 32 cells, 64 m on a side; the unit of streaming and meshing. |
| Zone | A named area with rules and density tables (a para, a bazaar, a ghat). |
| Para | A neighbourhood or hamlet; the unit of standing. |
| Standing | How a para regards the player, 0 to 100. |
| Trouble (jhamela) | The non-lethal consequence ladder that replaces GTA's wanted level. |
| Gig | A repeatable job built from a JSON template (fare, delivery, ferry). |
| Chain | A short authored story of four to six steps. |
| Taka | The currency, shown with the sign ৳. |
| Tong | A roadside tea stall; the main place gigs are offered. |
| Ghat | A river landing; where boat gigs are offered. |
| Haat | A periodic open-air market. |
| Char | A river island of silt, reachable only by boat. |
| Beel | A low marsh that fills in the monsoon. |
| Bandh | A raised embankment that carries the village road. |
| Khal | A small canal. |
| Sako | A bamboo footbridge. |
| Nouka | A country boat. |
| Majhi | A boatman. |
| CNG | A green three-wheeled auto-rickshaw. |
| Bhoot | A ghost or spirit; individual kinds are described in `docs/openworld/GAME_DESIGN.md` and share their rules with the night walk (`docs/scroller/DESIGN.md` section 9). |
| Light buffer | The low-resolution render target that holds all lights and darkens or lights the unlit art. |
| Test hook | `window.__lob`, the test-only API used by automated checks. |
| Anchor | An owner-approved reference image that fixes the art style. |
