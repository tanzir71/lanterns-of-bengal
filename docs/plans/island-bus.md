# Island · bus

## Purpose

Run a scheduled bus route as driver or conductor.

## Data, systems and art

Use passenger stops, fares and sound choices. Draw or reuse the following assets in code until replacements are approved — bus. Persist only serialisable state under the game’s own save prefix.

## Acceptance

- [ ] Board at the terminus and complete the stops.
- [ ] Open an older save and confirm that the feature defaults do not alter completed work.

## Removal

Disable the entry point for bus, remove its data and keep unknown save fields optional. Leave the village, original walk and prototype accessible.

## Progress and unverified work

2026-12-16 · The village, town yard and central station offer scheduled departures. The motor route is shared with the radar. The conductor calls a stop within 48 m, collects the fares at rest and signals the driver. The star gives an optional tip. The phone shows the remaining stops. Test runs remain waived.

2026-12-16 · The phone switches the vehicle radio between two kept instrumentals or a schedule that changes at 06:00 and 18:00. The recordings are credited in each game. Each vehicle now uses its own boarding and movement mix from the catalogued effects. Specific engine recordings and listening review remain open.

2026-12-15 23:53 Dhaka · Implemented in development build `3f82583`. The owner waived testing and playtesting. Acceptance remains unverified.

Start at ?scene=bus. Drive between stops or collect fares as a conductor while the bus follows the route. Vehicle bells use pitch variants and the phone carries a written bulletin. A recorded broadcast and full separate vehicle sound sets are outstanding.
