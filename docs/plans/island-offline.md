# Island · offline

## Purpose

Prepare an installable offline edition without caching development pages.

## Data, systems and art

Use opt-in production output and versioned asset list. Draw or reuse the following assets in code until replacements are approved — launcher icon. Persist only serialisable state under the game’s own save prefix.

## Acceptance

- [ ] Install the separate edition, close the tab and reopen it offline.
- [ ] Open an older save and confirm that the feature defaults do not alter completed work.

## Removal

Disable the entry point for offline, remove its data and keep unknown save fields optional. Leave the village, original walk and prototype accessible.

## Progress and unverified work

2026-12-16 02:07 Dhaka · Packaged build `28a7478` as `games/tmp/Lanterns-28a7478-offline.zip`. Installation was not tested.

2026-12-15 23:53 Dhaka · Implemented in development build `3f82583`. The owner waived testing and playtesting. Acceptance remains unverified.

Run `npm run build:site` and `npm run build:offline` in games. The local package in games/tmp/offline-28a7478 includes both games, an installable web manifest, a versioned cache and a localhost launcher. Start with `node start.mjs`, open http://127.0.0.1:4387/ and wait for the ready message before installing. This package is separate from the main site. Export saves from each game before changing origins.
