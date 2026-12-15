# Island · town

## Purpose

Open the town east of the bus stand and add battery rickshaws.

## Data, systems and art

Use town roads, station, launch ghat, vehicle table. Draw or reuse the following assets in code until replacements are approved — veh-easybike. Persist only serialisable state under the game’s own save prefix.

## Acceptance

- [ ] Ride between the market and the station.
- [ ] Open an older save and confirm that the feature defaults do not alter completed work.

## Removal

Disable the entry point for town, remove its data and keep unknown save fields optional. Leave the village, original walk and prototype accessible.

## Progress and unverified work

2026-12-16 · Local passenger jobs link nine stops, including the new bus yard, clinic, printers and tailors. Pick up saris and paper along the way. Battery rickshaws draw charge by distance and retain a low-speed reserve. A charging stop costs 25 game minutes. Calling for a replacement costs 55 minutes. No cash cost. Try ?scene=battery, ?scene=weavers or ?scene=coach.

2026-12-15 23:53 Dhaka · Implemented in development build `3f82583`. The owner waived testing and playtesting. Acceptance remains unverified.

The town has a motor yard, market, launch terminal, weavers’ lane and station. Enter with ?scene=town. The street grid and architecture are a first pass.
