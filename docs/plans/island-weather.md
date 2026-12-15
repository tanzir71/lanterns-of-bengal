# Island · weather

## Purpose

Ride through fog and storms.

## Data, systems and art

Use weather cycle, visibility and traction modifiers. Draw or reuse the following assets in code until replacements are approved — glow. Persist only serialisable state under the game’s own save prefix.

## Acceptance

- [ ] Travel through changing weather and observe the handling.
- [ ] Open an older save and confirm that the feature defaults do not alter completed work.

## Removal

Disable the entry point for weather, remove its data and keep unknown save fields optional. Leave the village, original walk and prototype accessible.

## Progress and unverified work

2026-12-15 23:53 Dhaka · Implemented in development build `3f82583`. The owner waived testing and playtesting. Acceptance remains unverified.

The climate panel sets a season or weather override. Fog reduces visibility. Storms affect speed and grip. See the separate offline plan for installation.
