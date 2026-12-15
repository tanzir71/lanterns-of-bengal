# Island · courier

## Purpose

Take parcels through the commercial centre.

## Data, systems and art

Use CNG and motorbike handling, jobs, impound and arbitration. Draw or reuse the following assets in code until replacements are approved — veh-cng, veh-motorbike. Persist only serialisable state under the game’s own save prefix.

## Acceptance

- [ ] Deliver a parcel and settle trouble at the office.
- [ ] Open an older save and confirm that the feature defaults do not alter completed work.

## Removal

Disable the entry point for courier, remove its data and keep unknown save fields optional. Leave the village, original walk and prototype accessible.

## Progress and unverified work

2026-12-15 23:53 Dhaka · Implemented in development build `3f82583`. The owner waived testing and playtesting. Acceptance remains unverified.

The motor yard rents CNGs and motorbikes. The phone offers courier destinations based on region. Unresolved trouble can escalate to mediation and impound.
