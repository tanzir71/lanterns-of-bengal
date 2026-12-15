# WORLD: the open world's place

The place, how it is laid out, and how it is authored as data. Place names are working names for the owner to replace; before release, check them against real upazila and district names.

## 1. The region

A fictional stretch of a delta river, the Rupali, with four zones strung along it and three ways to travel between them. Settlement follows water: villages run in lines along the raised bank, homesteads sit on earth plinths around a courtyard, low land floods in the rains.

| Zone | Working name | What it is | Signature vehicle | Ships |
|---|---|---|---|---|
| A | Jonakipur ("firefly village") | Three paras on an embankment road, ponds, paddy, a ghat, a char, a marsh | Cycle rickshaw, nouka | Slice |
| B | Lonthonganj ("lantern market") | A haat town: bazaar street, bus stand, small station, launch ghat | Battery rickshaw, CNG | First street in the slice; rest as an island |
| C | Bhatirghat ("downstream landing") | River port and industrial fringe: pontoons, brick kilns, a garment strip | Truck, engine boat | Island |
| D | Jahanabad | A slice of the capital: an old town on the river, a commercial core | CNG, bus, motorbike | Island |

Links: a highway (buses and trucks; slow three-wheelers barred), the river (country boats locally, a launch to the port), and a rail line (station in B, terminus in D). In the slice the links exist only as believable closed edges: road works to the west, a bus stand with buses that do not yet take passengers to the east, open water to the south.

Sizing rule, borrowed from the original GTA design document: a zone should take about two minutes to cross in its signature vehicle. A cycle rickshaw at 14 km/h covers about 470 m in two minutes, so the village is about 450 m wide.

## 2. Units, axes and grid

- One world unit is one metre.
- Simulation plane: `x` points east, `y` points north. Heading 0 faces north, increasing clockwise. The renderer maps sim `(x, y)` to three.js `(x, height, -y)` so north is up on screen.
- Cell: 2 m by 2 m. Chunk: 32 by 32 cells, 64 m on a side. Chunks are addressed `(cx, cy)` from the south-west corner of the region.
- Height levels are whole metres. Level 0 is the dry-season water surface. Fields sit at 1 m, homestead plinths and the embankment road at 3 m, the bazaar at 3 m. The monsoon flood state (an island) raises water to 2 m, drowning fields and tracks and leaving plinths and the embankment dry.
- A building is a column of blocks on a cell footprint: wall tiles on the sides, a roof tile on top, height in metres (a tin house 3 m, a two-storey shop 6 m). Shapes are limited to: flat, full block, a ramp in each of four directions, and one diagonal half-block. Nothing else until a real need appears.
- Things that pass over other things (bridges, jetties, later flyovers) are a deck layer above the base grid, with its own collision layer.

## 3. The slice map

Region size: 9 chunks east-west by 7 chunks north-south (576 m by 448 m). Origin at the south-west corner. Coordinates below are approximate targets in metres; the owner corrects them in the debug editor.

South to north:

**The river (y 0 to 100).** The Rupali flows west to east, about 0.6 m/s mid-channel and slower near the banks. The north bank meanders gently around y = 100. The south edge of the map is open water fading into haze; the far bank is not reachable in the slice.

**Char Aleya (around x 190 to 310, y 30 to 60).** A low sand-and-grass island with banana clumps, one abandoned hut and a landing on its north side. Reachable only by boat. Story steps 2 and 3 happen here.

**Majhir Ghat (around x 110, y 100).** Brick steps into the water, four moorings, drying nets, a ferry line to the char. A small tong beside it. Ferry and load-carrying gigs start here.

**The bandh road (centreline y = 124, x 0 to 448).** A raised embankment with a 6 m brick road laid herringbone and earth shoulders. It is the village's spine and the rickshaw's main route. West of x = 0 it is closed for road works. A brick culvert carries it over the khal at x = 320.

**Three paras, north of the bandh (y 140 to 255), each on plinths:**

- Majhi Para, the boatmen's hamlet (x 80 to 180): six homesteads, net racks, the head boatman's house. The player's rented room is here at about (120, 180), on a courtyard shared with the grandmother.
- Modhdho Para, the middle hamlet (x 200 to 310): eight homesteads; a large pond with bathing steps at (255, 200); the primary school and its field at the north edge of the para, around (230, 240); a small mosque at (292, 152); a tube well; the main tong on the bandh at (250, 128).
- Pal Para, the potters' hamlet (x 335 to 405): six homesteads; a kiln yard with pots drying; a small temple at (390, 236); a second, smaller pond.

A homestead is a kit: two or three rooms around a swept courtyard, a separate kitchen on the west side, a cowshed or store, a haystack, fruit trees on the north and west edges, a bamboo fence. Bedrooms face south. Assemble homesteads from the kit with small variations; do not hand-place every wall.

**The khal.** A canal from the marsh in the north-east running south-west to the river, passing under the bandh at x = 320. A bamboo footbridge (sako) crosses it at about (330, 250) on the footpath between Modhdho Para and Pal Para: on foot only.

**Fields (y 260 to 448, except where the marsh takes over).** Paddy plots divided by ail, narrow raised field paths: walkable and cyclable, too narrow for a rickshaw. A dirt track leaves the bandh at x = 200 and runs north through the fields.

**The bamboo grove (around 150, 300) and the old banyan (around 200, 340).** The track passes the grove and meets a crossroads under the banyan, which has a low earth platform around its roots. West from the crossroads the track is closed at the map edge by dense grove; east it runs to the edge of the marsh.

**Nishir Beel, the marsh (x 380 to 448, y 330 to 448).** Dry-season grass and shallow pools. Aleya habitat at night.

**The haat ground (x 410 to 446, y 136 to 190).** An open field north of the bandh between Pal Para and the town. Empty on ordinary days (children play cricket), busy on haat days (island).

**Lonthonganj, first street (x 448 to 576, y 100 to 200).** The bandh road becomes Bazaar Road: ten to twelve shop fronts in tin and brick with roll-up shutters, a second tong, a pharmacy, a phone-recharge and mobile-money shop, the rickshaw garage (rent and buy), the fish seller, the union office where the clerk sits, and at the east edge a bus stand whose buses are scenery in the slice. A launch ghat stub on the river is fenced off.

**Behind the bazaar street (x 448 to 576, y 200 to 448).** A fenced mango orchard and paddy behind the shops: scenery in the slice, with one closed gate where the rest of the town will open later.

Edges are always natural or civic: water, dense grove, haze over the marsh, road works, a closed gate. Never an invisible wall in open ground.

## 4. Zones

A zone is a named polygon with rules. Zones are data in the region file; changing a zone never touches geometry.

| Zone id | Kind | Para (standing unit) | Trouble ceiling | Notes |
|---|---|---|---|---|
| `majhi-para` | para | Majhi Para | 3 | Player's home |
| `modhdho-para` | para | Modhdho Para | 3 | School zone: vehicles slow, bell etiquette matters |
| `pal-para` | para | Pal Para | 3 | Fragile goods everywhere |
| `ghat` | ghat | Majhi Para | 3 | Boat gigs, load carrying |
| `bandh` | road | by nearest para | 3 | Main rickshaw route |
| `fields` | open | none | 1 | Tracks and ail |
| `grove`, `banyan` | wild | none | 1 | Night habitats |
| `beel` | wild | none | 1 | Night habitat, floods later |
| `char` | wild | none | 1 | Boat only |
| `bazaar` | bazaar | Bazaar | 4 | Densest crowd, garage, clerk |
| `river` | water | none | 2 | Water lanes, current |

Each zone has a density table by day part: target counts of pedestrians and vehicles in view and the mix of types (for example, the bazaar at bikel: many shoppers, hawkers with baskets, rickshaws, a few bicycles, one battery rickshaw; the fields at dupur: two farmers and a cow).

## 5. Graphs

Three separate graphs, authored as polylines in the region file and never inferred from tiles. They feed AI, the radar, route lines and gig waypoints alike.

- **Road graph.** Nodes (junction, bend, dead end) and edges with a centreline, width, surface, class (`bandh`, `bazaar`, `track`, `ail`), and the vehicle classes allowed. Edges are divided into lateral strips about 0.7 m wide so vehicles of different widths can share them: mixed traffic that takes any gap, keeps left, and squeezes round a stopped rickshaw.
- **Footpath graph.** Where pedestrians walk: road shoulders, courtyards, ail, the sako, ghat steps. Includes named spots where people stand, sit, queue and work.
- **Water graph.** Lanes on the river and the khal, moorings, the ferry line, and a flow vector for the current.

## 6. Authoring: features first, cells baked

The map is authored as a list of features and baked deterministically into cells, meshes and graphs. Nobody paints 60,000 cells by hand, and an agent can write and diff features.

Source: `games/src/openworld/content/world/slice.region.json` (split into several files if it grows past a few hundred features). Every feature has a stable string `id`.

| Feature | Shape | Carries |
|---|---|---|
| `ground` | polygon | surface (paddy, grass, sand, courtyard, mud, market), level |
| `water` | polygon or polyline with width | kind (river, pond, khal, beel), flow vector, flood behaviour |
| `road` | polyline | width, surface, class, level, allowed vehicle classes; becomes road graph edges |
| `footpath` | polyline | becomes footpath graph edges |
| `waterLane` | polyline | becomes water graph edges |
| `building` | cell rectangle or kit reference | height, wall set, roof tile, door side, shop or home data |
| `kit` | point and rotation | homestead, tong, shop row, ghat steps: expands to buildings, props and spots |
| `prop` | point and rotation | type (palm, banana, bamboo, banyan, tube well, haystack, net rack, pole, bench) |
| `light` | point | colour, radius, when it is lit |
| `spot` | point | a named place used by schedules and gigs (tong counter, mooring 2, school gate) |
| `zone` | polygon | id, kind, para, trouble ceiling, density table |
| `habitat` | polygon | which spirit, at what hours |
| `deck` | polyline with width | bridges and jetties on the deck layer |

The bake step (`games/tools/` plus `games/src/openworld/sim/world/`) turns features into: per-chunk cell arrays (ground tile, level, block column, shape code, collision), per-chunk prop and light lists, the three graphs, and zone lookups. Baking is pure and deterministic; the same input always produces the same output, and a test asserts it.

The debug map editor inside the new app (a successor to the prototype's editor) edits features, not cells: drag a homestead kit, bend a road, move a spot, redraw a zone, then export the region file. Milestone O2 delivers it.

## 7. Living detail to draw on

Cheap, specific touches that make the place read as Bangladesh. Use them in barks, sounds, schedules and props.

- The rickshaw bell code: one ring for presence, two for warning, a held ring for move now.
- The day's rhythm: boatmen and the tong at dawn; the school run; a midday lull with shutters half down; the afternoon bazaar; lamps lit one by one at dusk; the last ferry; the night watchman's rounds.
- A tong has a kettle always on, a bench, a hanging row of snack packets, a small television or radio, and people who talk.
- Homesteads: swept earth courtyards, a separate kitchen, a pond with bathing steps, a tube well with a concrete apron, haystacks, a bamboo fence, fruit trees.
- Roads: herringbone brick on the embankment, tangled overhead wires in the bazaar, hand-painted signboards, a speed breaker outside the school.
- On the water: country boats poled or rowed, nets drying on racks, water hyacinth drifting with the current.
- Trees worth telling apart from above: coconut and betel-nut palms, banana clumps, bamboo groves, mango, jackfruit, a banyan with aerial roots, red shimul and krishnachura in spring.
- Animals as scenery: cattle, goats, ducks on ponds, street dogs, crows, a kingfisher on a post.
- Sounds: bell, oar, kettle, the call to prayer in the distance at the right hours, hawkers' calls, crickets, rain on tin.

## 8. Names and text

- Romanisation is pronunciation-based without diacritics (grishmo, borsha, shondha). Keep fixed English spellings as they are (Dhaka, taka, rickshaw, bazaar, CNG).
- Every place, shop and person has a Bangla name and a romanised name in the string table. Signboards show Bangla. The HUD shows whichever language is selected.
- Draft signboard strings for the owner to review and correct:

| Place | Bangla (draft) | Romanised |
|---|---|---|
| The village | জোনাকিপুর | Jonakipur |
| The town | লণ্ঠনগঞ্জ | Lonthonganj |
| The river | রূপালী নদী | Rupali Nodi |
| The ghat | মাঝির ঘাট | Majhir Ghat |
| Tea stall | চায়ের দোকান | Chayer Dokan |
| Primary school | প্রাথমিক বিদ্যালয় | Prathomik Bidyaloy |
| Pharmacy | ফার্মেসি | Pharmacy |
| Rickshaw garage | রিকশা গ্যারেজ | Rickshaw Garage |
| Union office | ইউনিয়ন পরিষদ | Union Porishod |
| Bazaar | বাজার | Bazaar |

- Fonts, all under the SIL Open Font License and bundled from the pinned `@fontsource` packages (no CDN): Hind Siliguri for Bangla body text and dialogue, Baloo Da 2 for Bangla titles and signboards, Inter and Space Grotesk for Latin text. Regular and bold weights only; no italics. Ship each font's licence file with the build.
