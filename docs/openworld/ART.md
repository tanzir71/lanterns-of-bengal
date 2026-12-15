# OPEN WORLD: art

The top-down art plan for the open-world game. The shared rules (identity, one object per image, the pipeline, the manifest, provenance) are in `docs/ART_BIBLE.md` and the procedure is the `lob-art-forge` skill. This file adds what is specific to a camera that looks down.

## 1. What the camera asks of the art

The camera looks down (ADR-001 in `docs/ARCHITECTURE.md`), so:

| Category | What is painted | How it is used |
|---|---|---|
| Vehicles, boats | One image seen from directly above, nose to the top | Flat quad rotated by heading; tint for colour variants |
| People, animals | One small figure from directly above, head to the top; walk frames as separate images or scripted offsets | Flat quad rotated by heading |
| Ground | Square, seamless, evenly lit swatches | Tiled on cells |
| Roofs | Square swatches from above | Top face of building blocks |
| Walls | Square frontal swatches, evenly lit | Side faces of blocks, seen at the screen edges through parallax |
| Trees | A canopy from directly above | Flat quad raised to canopy height, over a thin trunk |
| Props | From directly above | Flat quad at the prop's height |
| Decals | From above, with soft alpha edges | Blended quad just above the ground |
| Lights, glows, ripples, dust, rain | Not generated | Drawn in code |
| Icons and HUD shapes | Not generated | SVG and CSS |
| Card art (portraits, rickshaw panels, story stills) | Front or three-quarter illustrations | Shown in DOM cards; here the prototype's lantern-lit look is welcome |

The top-down view hides the painted backboard that Dhaka rickshaws are famous for. Put the folding hood and its appliqué, which face the sky, on the sprite, and show full panel art in DOM cards (the garage, a collection album).

## 2. Prompt blocks

Fixed block for top-down world art:

    Hand-painted game asset in soft gouache with a clean, even, dark-brown outline and
    muted earthy colours. Flat, even, neutral daylight from directly above. Seen from
    directly overhead: orthographic top-down view, camera looking straight down, no
    perspective, no horizon, no visible side faces. A single object, centred, with its
    front pointing to the top of the image, entirely inside the frame with a clear margin
    on every side. Background: [BACKGROUND]. No text, letters, numbers, logos or
    watermarks. No ground, no cast shadow, no glow, no light beams, no background scene.

`[BACKGROUND]` is whichever transparency route the smoke test in `docs/ART_BIBLE.md` selected.

Fixed block for tiles (ground, wall, roof):

    Hand-painted texture swatch in soft gouache, muted earthy colours, flat even neutral
    daylight, no shadows, no highlights, no vignette. The image is one continuous square
    surface filling the whole frame edge to edge, seen straight on, uniform in density so
    it can repeat seamlessly. No objects, no text, no borders, no perspective.

## 3. Scale

One global scale: 64 source pixels per metre, so a 2 m cell is a 128 px tile. Assets longer than 8 m may be authored at 32 px per metre and are marked in the manifest.

## 4. Order of work

Art for the open world is made in milestone O3 and card art in O6. By then the shared smoke test has been run (A0) and the pipeline exists (built for the night walk in S4), so O3 starts at anchors.

1. **Reference crops** from the prototype's sheets, cut by shape as described in `docs/ART_BIBLE.md` section 3.
2. **Style anchors (6 images):** a cycle rickshaw, a nouka, a person, a tin-roof tile, a paddy tile and a coconut palm canopy, all from above, generated against the crops and the night walk's approved model sheet of the boy seen from above. The owner approves anchors by eye.
3. **Category batches**, in this order: ground, roofs, walls, vehicles, people, trees and props, decals. Each ends with validation and a contact sheet; the owner approves or sends back by id.
4. **Pack and place:** swap placeholders for approved art by id and take day, dusk and night screenshots.

## 5. First-slice asset list

Sizes are real-world metres, length by width, as seen from above. Ids are final; art behind them is replaceable.

**Vehicles and boats (8).** `veh-bicycle` 1.8 x 0.6; `veh-rickshaw` 2.4 x 1.1 (cycle rickshaw, hood up, grey-neutral body for tinting); `veh-van-gari` 2.6 x 1.2 (flatbed rickshaw van); `veh-easybike` 2.8 x 1.3 (battery rickshaw, bazaar scenery); `veh-motorbike` 2.0 x 0.7 (scenery); `veh-bus` 10 x 2.5 (bus stand scenery, 32 px per metre); `veh-nouka` 6.0 x 1.4 (open country boat with oar); `veh-nouka-covered` 8.0 x 1.8 (boat with a woven hood).

**Rickshaw hood designs (3).** `hood-a`, `hood-b`, `hood-c`: flat appliqué patterns applied to the rickshaw's hood area as an overlay. Original designs in the spirit of the craft; never copies of a named painter's work.

**People (9 looks).** In a 1 m by 1 m frame, head to the top, idle pose; walk frames by scripted limb offsets first, generated frames only if that looks wrong. `ped-player` (a young adult with a hurricane lantern; the prototype's lantern boy a few years on), `ped-man-lungi`, `ped-man-panjabi`, `ped-woman-sari`, `ped-woman-kameez`, `ped-schoolchild`, `ped-elder`, `ped-boatman`, `ped-vendor` (basket on head).

**Ground tiles (15).** `gnd-paddy`, `gnd-paddy-stubble`, `gnd-grass`, `gnd-marsh-grass`, `gnd-courtyard-earth`, `gnd-mud-bank`, `gnd-sand`, `gnd-dirt-track`, `gnd-brick-herringbone`, `gnd-asphalt-worn`, `gnd-footpath-slab`, `gnd-market-ground`, `gnd-ghat-steps`, `gnd-water-river`, `gnd-water-pond` (the two water tiles are a base for the water shader).

**Roof tiles (6).** `roof-tin-new`, `roof-tin-rusty`, `roof-thatch`, `roof-concrete`, `roof-concrete-tank`, `roof-tarpaulin`.

**Wall tiles (11).** `wall-mud`, `wall-tin-grey`, `wall-tin-blue`, `wall-bamboo-mat`, `wall-plaster-white`, `wall-plaster-ochre`, `wall-brick`, `wall-shutter-closed`, `wall-shutter-open`, `wall-door-wood`, `wall-window-grille`.

**Trees and props (26).** `prop-coconut-palm`, `prop-betel-palm`, `prop-banana-clump`, `prop-bamboo-grove`, `prop-mango-tree`, `prop-banyan` (16 m canopy, 32 px per metre), `prop-krishnachura`, `prop-haystack`, `prop-tubewell`, `prop-bench`, `prop-tong-roof`, `prop-kettle-stove`, `prop-clay-pots`, `prop-fish-basket`, `prop-mango-basket`, `prop-sacks`, `prop-net-rack`, `prop-pole`, `prop-street-lamp`, `prop-fence-bamboo`, `prop-cow`, `prop-goat`, `prop-ducks`, `prop-dog`, `prop-stumps` (cricket), `prop-hyacinth` (floating).

**Decals (8).** `dec-speed-breaker`, `dec-puddle`, `dec-pothole`, `dec-ruts`, `dec-leaf-litter`, `dec-footprints`, `dec-chalk-court` (a children's game drawn on the ground), `dec-drying-paddy`.

**Card art (about 12, milestone O6).** Ten portraits of the named cast for dialogue cards, and two story stills. Front or three-quarter view, in the prototype's lantern-lit style.

**Drawn in code, never generated.** Lantern and lamp glows, headlight cones, window glow quads, blob shadows, water ripples, dust, smoke, rain, spirits' glows, overhead wires, lane markings, all icons.

Total: about 100 accepted images, roughly 250 to 300 generations at two to three attempts each. Inside Codex each image uses the plan allowance three to five times faster than a text turn; if the allowance runs short, the owner may authorise the API-key route in the image skill (about $0.04 to $0.05 a generation at medium quality, half that through the Batch API).

## 6. Code-made assets

A top-down view is where generated images struggle most: models drift toward three-quarter views, and a vehicle must point exactly nose-up to rotate correctly. A three.js model written by the agent and baked by the pipeline from directly above is exact in projection, heading and size by construction, and can be baked at several headings or poses with no drift (`games/tools/art/README.md`, "Code-made models"). Independent evidence on how well current models write such models is days old and thin; reports agree that hard-surface objects and buildings go well and characters do not.

- Worth trying as code: vehicles and boats (bodies and wheels, with the hood appliqué as a painted overlay or a texture drawn in code), the tong roof, poles, benches, tube well, sacks, net rack, and any prop made of boxes and cylinders.
- Keep painted: people and animals, trees and canopies, ground, roof and wall swatches, decals, hood designs and all card art.
- The choice is the owner's, per category, from a contact sheet that shows the painted and the code-made candidate for the same id side by side, made at the start of O3. It is recorded in `docs/STATUS.md`. Mixing a clean low-poly look with gouache in one view is a real risk; the sheet is where it is judged.
