# GAME DESIGN: the open world

How the game plays. This file fixes what each system does and how systems connect. Numbers are starting values that live in data files and are meant to be tuned by playing; behaviour described in words is the contract.

Read `docs/openworld/SPEC.md` first for pillars and non-goals. Source paths below are relative to `games/`. Evidence for these choices is in `docs/research/`.

## 1. What each GTA 1/2 system becomes

The game keeps the skeleton of GTA 1 and GTA 2 (free roam, vehicles you can step into, jobs handed out at fixed points, a consequence ladder, district-level reputation, density zones) and replaces what the skeleton carries.

| GTA 1/2 | Here | In the slice |
|---|---|---|
| Score and multiplier | Taka with sinks that are decisions; a permanent tip rate that story jobs raise | Yes |
| Wanted level | Trouble ladder: complaint, fine, arbitration, impound; never lethal; ceiling per zone | Levels 1 and 2 |
| Respect meter | Standing per para, 0 to 100, opening gigs and moving prices | Yes |
| Three gangs per district | Three civic groups per zone with mildly competing favour | Island |
| Colour-coded phone missions | Gig templates offered at the tong, the ghat and later a feature phone, tiered by standing | Load carrying, fare, delivery, ferry |
| Scripted missions | A few authored chains of four to six steps, each triggered by routine work | One chain |
| Pay-to-save, lives, level restart | Free autosave, no lives; failing ends the day, never progress | Yes |
| Car theft as progression | A vehicle ladder that also gates the map | First rungs |
| Kill frenzies, hidden packages | Timed rush-hour runs; trade goods and tokens found by exploring | Island |
| Vehicle radio | A sound identity per vehicle class | Island |
| Pedestrian and car density zones | Zone tables by time of day | Yes |
| Speed-zoom camera | Kept, with look-ahead so it never lags the vehicle | Yes |

## 2. Time

- One in-game day lasts 24 real minutes (one game hour per real minute). The clock is part of world state and advances with ticks.
- Day parts drive everything else (light, densities, schedules, gig availability):

| Day part | Game hours | What changes |
|---|---|---|
| Bhor (dawn) | 05:00 to 07:00 | Tong opens, boatmen arrive, mist on the river, low traffic |
| Shokal (morning) | 07:00 to 11:00 | School run, haat traders moving, most gigs available |
| Dupur (midday) | 11:00 to 15:00 | Lull, shutters half down, fewer fares, good time for deliveries |
| Bikel (afternoon) | 15:00 to 18:00 | Second rush, children playing, bazaar busiest |
| Shondha (dusk) | 18:00 to 19:30 | Lamps lit one by one, dusk sound cue, last ferries |
| Raat (night) | 19:30 to 05:00 | Night rules (section 9) |

- Sleeping at home skips to 05:00 and autosaves. The night is never forced on the player.
- Seasons are an island after the slice: two water levels (dry, flood), a fog toggle and a storm event.

## 3. Movement and vehicles

All vehicles use one handling function with a per-class parameter table in `src/openworld/content/vehicles.json` (see `docs/ARCHITECTURE.md`). The feel targets below are the contract; tests assert bands around them.

| Class | Top speed | Feel | Unlock |
|---|---|---|---|
| On foot | 6 km/h walk, 11 km/h run | Instant turn, short stamina-free run | Start |
| Bicycle | 18 km/h | Light, quick to stop, carries one small parcel | Cheap purchase |
| Cycle rickshaw | 14 km/h empty, 11 km/h loaded | Heavy to start, pedalling ramp, wide turn, passengers slow it and dislike bumps | Rent by the day, then own |
| Nouka (country boat) | 7 km/h plus current | Slides, steers only under way, no brakes, drifts with the river | Rent at the ghat, then own |
| Battery rickshaw | 25 km/h | Easy to drive, barred from highways, needs charging stops as a time cost only | Island |
| CNG auto-rickshaw | 55 km/h | Nippy, tight turning, tippy in hard turns | Island |
| Motorbike | 100 km/h | Fast, narrow, fits between vehicles, fragile | Island |
| Bus | 70 km/h | Long, slow to turn, stops for passengers, helper calls | Island |
| Engine boat | 18 km/h | More thrust and inertia than a nouka | Island |

Rules that hold for every vehicle:

- Entering and leaving is one button near the vehicle. Vehicles are rented, borrowed with permission, or owned. There is no theft mechanic in the slice; taking a vehicle without permission is a trouble trigger (section 7).
- Real access rules gate the map instead of invisible walls: slow three-wheelers are not allowed on the highway; the char and the far bank need a boat; the affluent city enclave bans slow vehicles.
- Collisions are bumps, spills and repair bills. Vehicles do not explode. People stumble, complain and recover.
- The rickshaw bell is a real control with three meanings NPCs react to: one ring (I am here), two rings (careful), held ring (move now).
- Traffic keeps left.

## 4. Taka: sources and sinks

The slice has one wallet: cash. A mobile-money wallet (a small cash-out fee, used to send money home) is an island.

Sources: gig pay, tips, story rewards; selling trade goods arrives with the haat island.

Sinks are decisions, not taxes:

| Sink | Decision it creates | When |
|---|---|---|
| Daily vehicle rent versus saving to own | Short-term income against long-term freedom | Slice |
| Repairs | Drive carefully or pay | Slice |
| Fines and compensation | Settle trouble now or carry it | Slice |
| Lantern oil | How long to stay out at night | Slice |
| A tea round at the tong | Standing in a para | Slice |
| Home upgrades (a better room, a shed for the rickshaw, a mooring) | Comfort, storage and a second save point | Island |
| Vehicle paint, bell and hood design | Pride, and a small tip bonus | Island |

Pacing targets come first and the numbers serve them: a rented rickshaw within the first ten minutes of play; a bicycle of your own by the end of the second game day; your own rickshaw around day six; your own nouka around day ten, sooner with night work. A steady daytime on a rented rickshaw should gross about ৳250 (six to eight gigs), which is ৳190 after rent.

Starting values (all in `src/openworld/content/economy.json`, to be tuned at Gate O5). These are game values chosen for pacing, not real prices. Keep them coherent as ratios: one short fare buys about one snack; a day's rickshaw rent is about two short fares; owning the rickshaw costs about twelve days of rent.

| Item | Taka |
|---|---|
| Starting cash | 40 |
| Short fare | 20 to 40 |
| Delivery | 30 to 80 |
| Ferry crossing, per passenger | 10 |
| Load carrying on foot, per sack | 8 |
| Night gig premium | 1.5 to 2 times |
| Rickshaw rent, per day | 60 |
| Nouka rent, per day | 40 |
| Bicycle | 300 |
| Own rickshaw | 750 |
| Own nouka | 1,000 |
| Lantern oil, one night | 25 |
| Tea round | 15 |
| Minor repair | 40 |
| Fine, trouble level 2 | 50 to 200 |

How the targets follow from the values: three sacks carried plus the starting cash pays the first day's rent; about ৳150 net on a short first day and ৳190 on the second buys the bicycle; four more days at ৳190 reach ৳750 on day six; with no rent to pay, four days at ৳250 reach ৳1,000 on day ten. The O5 economy bot checks exactly this.

The tip rate is the old score multiplier in friendlier clothes: it starts at 0%, each completed story step adds to it permanently, and a smooth ride (no bumps, no hard braking, arrived in good time) adds a per-trip bonus shown as the passenger's mood.

Guard against a dead end: carrying loads on foot at the ghat or bazaar is always available, pays little, needs no vehicle and no standing.

## 5. Gigs

A gig is an instance of a template in `src/openworld/content/gigs/`. Templates are data; the mission runner is generic.

Every gig has: a giver (place or person), conditions (day part, standing tier, vehicle class, weather), a pickup, a destination, a payload (passenger or goods), pay rules, a time expectation that affects tips but never fails the gig outright, and outcomes for success, abandonment and spoilage. Gigs are always retryable and can be abandoned from the pause menu at a small standing cost.

| Template | The hand-work | What makes it interesting | Slice |
|---|---|---|---|
| Fare | Pick up a passenger, ride smoothly to their stop | Haggle before the ride; passenger mood reacts to bumps, bell use and route | Yes |
| Delivery | Carry goods from giver to receiver | Goods have traits: fragile (clay pots), perishable (fish), heavy (bricks), wet-sensitive (paper) | Yes |
| Ferry | Row passengers across the river | Current, other boats, the last ferry at dusk | Yes |
| Load carrying | Carry sacks on foot at the ghat or bazaar | The always-available fallback | Yes |
| Haat trading | Buy goods in one place, sell in another on haat day | Prices differ by zone and day | Island |
| Fishing | Cast and haul from a boat | Night pays more; a seasonal ban creates a choice | Island |
| Bus conductor | Call stops, collect fares, signal the driver | Rhythm and calls | Island |
| Courier | Urgent small parcels by bicycle or motorbike | Routes through traffic | Island |

Haggling is a three-beat exchange: the passenger or the player names a price, the other side counters, and it settles. Standing with the para and the time of day shift the settle point. Refusing is always allowed. It must resolve in under ten seconds and be skippable with a "fair price" button.

Givers in the slice: the tong (a board of two or three current gigs), the ghat (ferry and load work), and named people who offer personal errands as standing rises.

## 6. Standing

One number per para, 0 to 100, shown as four tiers. Working names:

| Tier | Range | Effect |
|---|---|---|
| Ochena (stranger) | 0 to 24 | Basic gigs only, full prices, neutral barks |
| Chena mukh (known face) | 25 to 49 | More gigs, people greet you, haggling settles a little higher |
| Apon (one of us) | 50 to 79 | Personal errands, discounts, people warn you about trouble, credit at the tong |
| Shomman (respected) | 80 to 100 | Best gigs, story chain steps, others defer in traffic disputes |

Gains in the slice: completed gigs, smooth rides, apologising promptly, buying a tea round. Losses: bumping people or stalls, abandoning gigs, unsettled trouble, spoiled goods. Islands add more ways to earn standing (returning lost items, helping at village events). Standing never drops below the floor of a tier once a story step has cemented it.

Civic groups (island): each zone has three groups, for example a rickshaw garage owners' group, a ghat committee and a bazaar committee. Favour with one costs a little with another, hostility decays over time, and there is always a paid way to make peace.

## 7. Trouble (jhamela)

A data table in `src/openworld/content/trouble.json`. Each level adds a new responder and a new tactic, the level cap depends on the zone, and resolution is always a choice the player can afford.

| Level | Trigger examples | Who responds | How it resolves |
|---|---|---|---|
| 1. Complaint | Bump a stall, splash someone, ring the bell rudely, block a lane | The wronged person shouts, walks to where they last saw you, gives up | Apologise on the spot, or stay out of sight for a short while |
| 2. Fine | Hit a vehicle, repeat complaints, take a vehicle without asking, ride where barred | A traffic sergeant or the vehicle's owner flags you down | Pull over and pay a fine or compensation; fleeing raises the level |
| 3. Arbitration | Flee a fine, injure someone, serious damage | A crowd gathers; the para refuses service | Appear before the elders (a short scene), pay what they decide, lose standing |
| 4. Impound | Repeat arbitration, city traffic offences | Your vehicle is taken to the yard | Pay to release it, or work it off |

- Each zone has a ceiling, listed in `docs/openworld/WORLD.md` section 4: paras, the ghat and the bandh cap at level 3, the bazaar reaches level 4, open and wild zones stay low.
- In the slice no zone goes above level 2, whatever its ceiling: fleeing a fine leaves it outstanding and raises the amount; it does not open level 3.
- Level 1 decays by itself. From level 2 upward it does not decay; it must be settled.
- Trouble is local: it attaches to the zone and fades from memory in other zones.
- Nothing here is lethal, and no responder uses force beyond blocking the way.
- Only levels 1 and 2 ship in the slice.

## 8. People

- **The player** is the prototype's lantern boy a few years on: a young adult from Majhi Para, starting out with a borrowed lantern and no vehicle. (Open decision for the owner, listed in `docs/STATUS.md`.)
- **Named cast (about ten in the slice).** Each is a data row: name in both scripts, role, home, a daily schedule of places by day part, a few lines per standing tier, and the gigs or chain steps they give. Examples of roles: the tong owner, the head boatman, a potter, a school teacher, a fish seller, a rickshaw garage owner, a grandmother, a schoolchild, the union clerk, a night watchman.
- **Crowd.** Anonymous pedestrians and vehicles spawned in a ring outside the view from zone density tables by day part, removed when off-screen. They walk the footpath graph, stop at stalls, wait at the ghat and get out of the way of a bell.
- **Legible routines.** From above, routine must be readable at a glance: shutters open and closed, a queue at the ghat, lamps lit at dusk, a small icon over a person who has something for the player.
- **Barks.** One-line text bubbles keyed to day part, weather, standing tier and the player's recent deeds. Bangla first, English beneath when both are enabled. No voiced dialogue in the slice.
- No needs simulation and no per-person memory. Schedules plus standing are enough.

## 9. Night

Night is the prototype's ruleset reborn: the lantern, the swing, the ghosts.

- **Dusk is announced.** A sound cue and lamps lighting one by one. The light buffer's ambient level falls until, outside lit places, the player sees only what their lantern and other lights reveal.
- **The lantern.** Held on foot and hung on a vehicle. Its radius is the player's sight. It burns oil; oil is bought by day. When oil runs out the radius shrinks to almost nothing.
- **Courage, not health.** The prototype's three hearts become courage. Contact with a hostile spirit drains it. At zero the player faints and wakes at home at dawn, having lost the night's carried cargo and the time, never money, standing or story progress.
- **The swing.** One button swings the lantern. It banishes ordinary bhoot at close range, as in the prototype.
- **Night gigs** (late ferry, walking someone home, night deliveries) pay 1.5 to 2 times day rates.
- **Spirits obey rules.** Each kind has a habitat and a rule the player learns from stories told by day. Rules, not reflexes, are how the player wins. A spirit's rule is the same here as in the night walk (`docs/scroller/DESIGN.md` section 9); if the two documents ever disagree, fix both.

| Spirit | Habitat | What it does | The rule | When |
|---|---|---|---|---|
| Ordinary bhoot | Paths and groves | Drifts toward the player, drains courage on touch | Swing the lantern | Slice |
| Aleya | The beel and river at night | False lights that look like a lantern or a ghat lamp and lead into deep water | A true lamp lights the ground and water under it; aleya light nothing, flicker out of step and have no insects around them | Slice |
| Mechho bhoot | Ponds, kitchens, the fish seller's path | Follows anyone carrying fish and steals it | Drop one fish and walk on; the lantern keeps it at a distance | Slice |
| Skondhokata | Village paths | A harmless headless walker who carries a lantern | Do not swing at it; follow it (story) | Slice, story only |
| Besho bhoot | Bamboo groves | Lays a fallen bamboo across the path | Go around, never over | Island |
| Nishi | Anywhere, late | Calls the player by a familiar voice | Do not answer before the third call | Island |
| Brahmodoitto | The old banyan | Helps the lost if an offering was left | Leave an offering by day | Island |
| Mamdo bhoot | Crossroads | Scrambles the radar | Stand still until it passes | Island |

Spirits are glows and silhouettes in the light buffer more than sprites. They never appear by day.

## 10. The story chain in the slice

Working title: Dolil (The Deed). An outline for the owner to rewrite; all text is drafted for the owner's review, never final without it. It reuses the prototype's collectibles as story objects and only the spirits that ship in the slice.

1. The grandmother mentions that the family's land deed was lost in a flood year, and that the old head boatman kept papers for half the village.
2. After the player's fifth ferry run (in a rented nouka), the head boatman asks for a night crossing to the char. On the water the player first meets aleya and learns the rule.
3. On the char the player finds a boat letter (the prototype's letter with a boat stamp) in the abandoned hut and rows back.
4. On a later night, on the path out of Majhi Para, the skondhokata appears: a headless figure carrying a lantern, walking slowly north. Following him without swinging leads up the track to the old banyan, where he sets his lantern down by a hollow in the roots. The papers are inside, in a tin box.
5. The deed is carried to the union clerk at the bazaar by day. The family's claim is recorded and the tip rate rises.

The mechho bhoot is not part of the chain; the player meets it through a night gig (carrying the fish seller's late catch past the big pond).

Each step completes during normal play and never locks the player out of gigs.

## 11. Failure, saving and difficulty

- There is no death. The worst outcome of any situation is that the day ends: wake at home at dawn, carried cargo and the time lost.
- Autosave at home, at each completed gig, at checkpoints in chains and when the tab is hidden. Three manual slots. Export and import as a file.
- An assist menu from the start: slower traffic, wider time expectations, brighter night, hold-to-steer assistance on touch.

## 12. What the prototype contributes

| In the prototype | In this game |
|---|---|
| Boy with a hurricane lantern | The player and the night verb |
| Lantern swing that banishes ghosts | The swing against ordinary bhoot |
| Three hearts | Courage at night |
| Ghosts that patrol and spawn around the player | Spirits with habitats and rules; the spawn-ring idea reused for crowds |
| Boats you board and steer | The nouka and ferry gigs |
| Collectibles: cash bundle, coins, land deed, boat letter, mango basket, fish, spice bag, clay pots, rope, tools, oil can, building materials | Trade goods, delivery payloads with traits, story tokens, lantern oil, upgrade parts |
| Crossfaded ambient loops, cricket bed | The audio mixer's ambience layer |
| In-browser editor | The debug map editor inside the new app |
| Night palette with warm lights | The art direction and the light buffer |

## 13. After the slice

Everything else arrives as islands: self-contained cards with their own data, systems, art ids and acceptance checks, each removable without breaking the rest. The single list of islands and their suggested order is in `docs/ROADMAP.md` ("Islands"). This file's tables mark what is an island; when an island is built, its design is added here as a new section.
