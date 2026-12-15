# Island · endless

## Purpose

Continue through shuffled terrain after dawn.

## Data, systems and art

Use seeded routes, terrain bags and per-spirit costs. Draw or reuse the following assets in code until replacements are approved — ground, spirit. Persist only serialisable state under the game’s own save prefix.

## Acceptance

- [ ] Finish one walk and begin the next.
- [ ] Open an older save and confirm that the feature defaults do not alter completed work.

## Removal

Disable the entry point for endless, remove its data and keep unknown save fields optional. Leave the village, original walk and prototype accessible.

## Progress and unverified work

2026-12-16 · Endless legs cycle through five settings with their own cargo, terrain bag and threats. Each uses the same six-point threat budget as the authored scenes. The next leg retains difficulty, and endless play remains separate from the campaign save.

2026-12-15 23:53 Dhaka · Implemented in development build `3f82583`. The owner waived testing and playtesting. Acceptance remains unverified.

A seeded shuffle of ten terrain types and five drifters generates the next route after each delivery. Accessible from the notebook after dawn or directly at ?scene=endless. The chunks have not been playtested.
