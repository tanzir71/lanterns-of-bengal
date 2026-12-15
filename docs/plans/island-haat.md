# Island · haat

## Purpose

Trade rice, mangoes and jute at the weekly haat.

## Data, systems and art

Use market prices, quantities, day cycle. Draw or reuse the following assets in code until replacements are approved — basket. Persist only serialisable state under the game’s own save prefix.

## Acceptance

- [ ] Buy at the bazaar and sell at a busy haat.
- [ ] Open an older save and confirm that the feature defaults do not alter completed work.

## Removal

Disable the entry point for haat, remove its data and keep unknown save fields optional. Leave the village, original walk and prototype accessible.

## Progress and unverified work

2026-12-15 23:53 Dhaka · Implemented in development build `3f82583`. The owner waived testing and playtesting. Acceptance remains unverified.

The haat opens every third game day, beginning on day one. Buy at the bazaar and carry up to twelve bags to sell at the haat, town or port.
