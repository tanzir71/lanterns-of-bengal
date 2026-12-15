# THE NIGHT WALK: art

The side-view art plan. The shared rules (identity, one object per image, the fixed prompt block, the pipeline, the manifest, provenance) are in `docs/ART_BIBLE.md` and the procedure is the `lob-art-forge` skill; this file adds what is specific to a side-scroller and explains what went wrong with the prototype's sprites so it is not repeated.

## 1. Why the prototype's sprites look pixelated and broken

Measured on the seven sheets and the prototype's cutting code. None of it is image compression.

| What you see | Cause | Measurement |
|---|---|---|
| Hard, ragged edges with a pale rim | The background is removed at runtime by a flood fill from the rectangle's border with a colour tolerance, which gives on-or-off transparency and leaves a rim of backdrop colour | Every cut sprite |
| The ghost in shreds | At the tolerance used, the fill eats the robe | Move frames keep 23% to 44% of their rectangle, in 18 to 207 fragments |
| Hollow palm trunks, grey patches inside wheels | Interior pixels that match the backdrop are eaten; enclosed backdrop is never reached | About 20,000 px of backdrop left inside the bus |
| A hard disc around the lantern | Glow, headlight beams and motion lines are painted into the sheets, so the cut turns soft light into a hard shape | All glowing sprites |
| Vehicles and boats cut off | The hand-typed crop rectangles miss the art | The bus rectangle holds 69% of the bus plus part of the CNG; the CNG rectangle holds 62% of it; 103 px of a boat's bow is lost |
| A sparkle on a sprite | The generator's corner mark sits inside a crop | The oil can |
| The boy hops as he runs | Run frames differ in scale and baseline | Feet rise 17 source px once per cycle; the idle frame is a different drawing |
| Stretched shapes | Width and height are set separately per sprite | Ghost frames stretched 4% to 16%, differently each frame; aspect errors up to 36% elsewhere |
| Everything soft on a phone | A fixed 960 by 540 canvas is enlarged by the browser, after sprites were shrunk 3 to 4.6 times | About 2.26 device pixels per canvas pixel in landscape; the hero has 0.62 source texels per device pixel |
| Slow first load | Whole sheets are loaded and mostly unused | 31.5 MB of PNG, 77.5 MB decoded; the game uses 5% to 42% of each sheet |

What replaces each cause:

| Cause | Rule from now on |
|---|---|
| Hand-typed rectangles | One object per generated image. Bounds come from the alpha channel after keying. The validator fails a sprite that touches its image border or contains a second large shape. |
| Runtime flood fill | Transparency is made at build time over the whole image (native alpha, or a soft chroma key with despill), so holes between spokes and stems clear and interiors cannot be eaten. |
| Backdrop rim | Edge colours are bled into transparent pixels before any resize; resizing is done once, at build time, in premultiplied space with a high-quality filter. |
| Painted glow, beams, shadows, motion lines | Banned in every prompt. Light, shadow blobs, mist and speed lines are drawn by the game. |
| Frames that drift | The boy is a cut-out rig: every frame reuses the same pixels (section 4). |
| Free width and height | Drawn size is trimmed pixel size times one global scale. A test asserts equal x and y scale. |
| Stretched canvas | The canvas is sized in device pixels (capped at 1,080 lines); art ships at two texels per world unit with a one-texel set built from the same masters for weaker phones. |
| Generator marks | New art is generated in Codex; the validator looks for a bright star shape in the corners. |
| Unused megabytes | Trimmed atlases at display size in lossy WebP, loaded per chapter. |

## 2. Projection, light and scale

- Everything in the play plane is a strict side elevation: no three-quarter views, no perspective, feet on one ground line. Three-quarter views are allowed only for pickup and HUD icons and notebook art.
- Art is painted in flat, neutral light with at most two tones per material, so joints and tiles meet without a shading break. The game supplies night.
- 80 world units per metre. Play-plane art ships at 2 texels per unit (160 per metre); far backdrops and very tall trees ship at 1.
- Typical sizes (real size, then world units): the boy 1.45 m, 116 tall; an adult 1.65 m, 132; a spirit 1.6 to 2.2 m, 130 to 176; an open boat 6 m, 480 by 80; a covered boat 480 by 150; a tin house 5 by 3.5 m, 400 by 280; a tong 240 by 200; a banana plant 240 tall; a coconut palm 720 tall; a pickup 32 to 40. Real sizes of vehicles and houses are working assumptions; the owner corrects them.

Fixed block for side-view art (appended to every prompt, unchanged; `[BACKGROUND]` as chosen by the smoke test in `docs/ART_BIBLE.md`):

    Hand-painted game asset in soft gouache with a clean, even, dark-brown outline and
    muted earthy colours, flat cel shading with at most two tones per material. Flat,
    even, neutral daylight. Strict side view (orthographic side elevation), facing right,
    no perspective, no three-quarter angle. A single object, entirely inside the frame
    with a clear margin on every side, its base resting on one straight horizontal ground
    line. Background: [BACKGROUND]. No text, letters, numbers, logos or watermarks. No
    ground, no cast shadow, no glow, no light beams, no motion lines, no mist, no
    background scene.

Fixed block for strips (ground tops and far backdrops, rows with `kind: "strip"`; a strip runs off both side edges, so it cannot use the side-view block's margin rule):

    Hand-painted game asset in soft gouache with a clean, even, dark-brown outline and
    muted earthy colours, flat cel shading with at most two tones per material. Flat,
    even, neutral daylight. Strict side view (orthographic side elevation), no perspective.
    One continuous horizontal band about three times as wide as it is tall, running off
    the left and right edges of the frame with no end caps, its base on one straight
    horizontal line, with a clear margin above and below. Background: [BACKGROUND]. No text,
    letters, numbers, logos or watermarks. No cast shadow, no glow, no light beams, no mist,
    no sky.

Both blocks are stored verbatim in `games/art-src/prompt-blocks.json`; `node tools/art/run.mjs prompt id=<id>` assembles every prompt from them, and the pipeline's self-test fails if the file and this document ever differ. Never retype a block by hand.

## 3. Order of work

The first two steps are the art spike, milestone A0, run before the night walk's code so that the rig decision is known in time. The rest is milestone S4. Art never blocks code; every id exists first as a flat-colour placeholder of the right size. Every step uses the commands in `games/tools/art/README.md`.

1. The shared smoke test (transparency route, a seamless strip), `docs/ART_BIBLE.md` section 3.
2. **The boy's side master and the parts spike** (section 4). It decides how the boy is animated. Do it before anything else is generated for him.
3. Style anchors: the boy's side master, a model sheet of the boy from the side, front and above (the same character serves both games), a tin house, a banana plant, a pickup, a ground-top strip. The owner approves these by eye.
4. Batches, each ending in validation and a contact sheet for the owner: the boy; ground and platform kit; chapter 1 backdrops; props; lamps and pickups; people; the drifter.
5. Later chapters add their own backdrops, props and spirit in the milestone that builds them.

## 4. The boy: a cut-out rig

Generating a run cycle frame by frame is what broke the prototype, and current image models still drift in scale and swap limbs across frames. The boy is therefore one drawing cut into parts and animated by code, so scale and baseline cannot drift.

**Parts (about 14).** Head; torso with vest; pelvis and upper lungi; front and back lungi panels, one tied to each thigh so the cloth opens with the stride; two upper arms; two forearm-and-hand units; two shins with foot and sandal; the lantern; an optional shoulder bag. Swaps: three heads (neutral, effort, hurt) and three hands (lantern grip, open, oar grip). The lungi hides the thighs, which removes the hardest joint.

**Spike (do first, record the result in the plan).**

1. Generate the side master: relaxed stance, the near arm slightly away from the torso, the lantern drawn beside the figure, stated in the prompt to be a reference for a cut-out puppet.
2. Route 1: one edit of the approved master into an exploded parts sheet on the key colour: each piece complete, same scale and angle, limb ends extended into a rounded stub that sits under its neighbour, hidden areas painted in, nothing overlapping, no labels.
3. Split with `node tools/art/run.mjs split from=<sheet> out=<dir>`: connected shapes on the keyed alpha, never typed rectangles. Name each piece by matching it back onto the master (a search over position, scale and a small rotation, scored by correlation); the match gives its rest position, and one global scale correction comes from the median of all pieces.
4. Master pixels win: wherever the master shows a piece, replace the generated pixels with the master's own, so only the joint stubs and the areas the master hides keep generated paint. The rest pose then matches the master by construction. Published reports of parts sheets from current image models (none of them in side view) agree that models redraw proportions and enlarge small parts; this step makes that harmless.
5. Pivots: at each joint, the centre of the largest circle that fits inside the overlap of the two pieces. If both pieces contain that whole circle and it is at least as wide as the limb, no gap can open at any angle (the geometry behind the usual advice to keep joint overlaps round).
6. Test, at shipped size with the game's own sampling: every expected piece found; global scale within 2% of the master; then each joint turned from -40 to +40 degrees in 5-degree steps with no gap pixel opening. Record the numbers in the plan.
7. If route 1 fails: route 2, one piece per image, each an edit of the master ("only the right forearm and hand, same size and angle, with a rounded stub at the elbow"). If that fails: route 3, cut the master itself with polygon masks and paint only the stubs.
8. If no route passes after a fair try, fall back to frames: one 4 by 2 or 4 by 3 grid per action (a single row of eight breaks the image tool's 3:1 aspect limit), the approved master attached to every request, a layout guide, and the words "the body does not move, lean or bob" (the one published test of this held frames within 1 px only with them). Split by shape, never by cell; normalise scale from the head matched against the master (figure height legitimately changes in a run); lock stance frames to the ground line; gate on a baseline spread of 1 px and a head-scale spread of 2%. Eight to twelve walk frames and eight run frames at this size. Keep the rig for the lantern and carried things. Say so in `docs/STATUS.md`; the owner should know which route shipped.

**Rig format.** A small JSON file per character in `src/scroller/content/rigs/`: bones (parent, pivot, rest transform, draw order) and clips (per-bone keyframes with easing, plus events for footsteps and light flashes). The runtime is a few hundred lines in `src/scroller/render/`. No animation product or its licence is needed.

**Clips.** Idle, walk, run-up to walk speed, jump (crouch, launch, tuck), fall, land, lantern swing (the lantern is a damped pendulum; the flare is light, not paint), raise lantern, carry, sit and row, hurt, wake. Stiffness is avoided with eased keys, anticipation and overshoot, a spring on the lantern, lungi hem and bag, and a little squash on the root.

Animation never changes collision: the boy's collision box is fixed.

## 5. Spirits and people

- **Spirits** are one body image each (unlit, no glow), at most one overlay (reaching arms, open mouth) and a small mask for eyes. Motion is the renderer's: a sideways ripple that grows toward the hem, a slow bob, a noise dissolve for appearing and vanishing, an additive rim, a stretch for the scare. Two or three images per spirit in place of thirty frames. Move vertices of a finely subdivided quad for sway, bob and stretch rather than warping texture coordinates: a coordinate warp samples outside the sprite and pulls neighbouring atlas frames in. Spirits that dissolve or ripple strongly get their own small texture. Aleya and the caller need no image at all: they are lights and sound.
- **People** (the grandmother, the tong owner, the boatman, a child) are single standing drawings with a breathing warp and a head turn. Only the boy is fully rigged.

## 6. Backdrops

Per chapter, back to front:

1. Sky: a gradient, stars and the moon's halo drawn in code; the moon disc is one small sprite.
2. Two far silhouette strips (a treeline, a roofline), generated wide (3:1) as a continuous band on the key colour with its base on a stated horizontal line; no sky, no ground, no lights.
3. A mid band made of ordinary props (houses, palms, bamboo) placed in the scene data at a depth of 0.5 to 0.7 with a scale and a haze tint. Placed props never show a repeat.
4. The play plane.
5. Foreground: three to six dark foliage or post sprites that scroll slightly faster than the play plane, kept sparse.

Strips are made seamless by script (roll by half, repair the join, roll back) and proven by a tiled contact sheet and a seam measure; a generator's claim of seamlessness is never trusted. Far strips are painted as neutral value studies and tinted by the game, so one set serves dusk, night and dawn. Strips are about twice a screen (2,000 units against a view of about 1,000) so nothing appears twice at once. At 1 texel per unit a 2,000-unit strip plus its padding still fits one 2,048-texel page; 2,048 units would not. Codex returns about 1.57 million pixels whatever the requested shape, so a 3:1 strip comes back near 2,170 by 720: wide enough for this, with nothing to spare.

## 7. Ground, platforms and water

- A modular kit on a common baseline: ground-top strips with left and right ends (earth path, brick embankment, grass bank, bazaar road), two ground fills, platform sets (cap and middle) in wood and bamboo, embankment steps, a bamboo bridge span and post, a ghat step, a jetty.
- Ground tops are generated as 3:1 strips and made tileable by the same script as the backdrops.
- Water is drawn by the game (a surface line, scrolling noise, reflections of lights from the light buffer). Generated water art is limited to hyacinth, lily pads and a reed clump.

## 8. Asset list

Ids use the prefixes in `docs/ART_BIBLE.md`, with `sv-` after the prefix for side-view art (for example `prop-sv-tin-house`).

**Slice (chapter 1), about 60 accepted images.**

- Anchors (6): as in section 3.
- The boy (4): parts sheet for the body; parts sheet for alternate heads and hands; a carried basket; one full pose for the notebook.
- Lantern (1): the body. The flame is drawn in code.
- People (3): grandmother, tong owner, a small child.
- Spirit (2): the drifter's body and overlay.
- Backdrops (8): two far strips, a reed strip, the moon, four foreground sprites.
- Kit (10): earth path top, brick embankment top, grass top, two fills, a wood platform set, embankment steps, a bamboo bridge span and post.
- Props (18): tin house, mud house, kitchen hut, tong, bench, haystack, tube well, bamboo fence, two banana plants, coconut palm, betel palm, mango tree, electric pole, clay oven, water pots, cow, goat.
- Lamps (3): a hurricane lamp on a post, a house window, the tong's bulb. Their light is drawn by the game.
- Pickups and memories (6): firefly jar, oil can, mango basket, clay toy, photograph, letter.

**Chapters 2 to 5, about 80 more:** boats (open, covered, fishing boat, raft, oar) and a ghat set; marsh and pond backdrops; the fish thief; the bamboo grove kit, the banyan and the headless walker; the bazaar street fronts and the flatbed rickshaw van; hilsa, clay pots and the remaining memories; and each chapter's far strips.

Drawn in code, never generated: light, glow, flame, fireflies, mist, ripples, splashes, dust, rain, the sky, HUD icons.

At two to three attempts per accepted image the slice is roughly 150 generations and the whole game about 350. Inside Codex each image uses the plan allowance three to five times faster than a text turn. Through the API-key route (gpt-image-2 class models, December 2026 prices) a generation costs about $0.04 to $0.05 at medium quality and $0.17 to $0.21 at high, half that through the Batch API: roughly $15 to $20 at medium for the whole night walk. The model behind Codex's image tool is changing, so treat costs as an order of magnitude.

## 9. Code-made assets

Some assets can instead be written as three.js code by the coding agent and rendered ("baked") by the pipeline into masters with exact alpha, exact scale and exact projection (`games/tools/art/README.md`, "Code-made models"). The independent evidence on how well current models author three.js assets is thin and only days old, and the test models built to prove the bake path look like clean diagrams, not like gouache. So code-made assets are a candidate route, not a default:

- Good candidates for the night walk: anything made of ruled shapes and repeats where exact scale matters more than brushwork, such as bamboo fences and bridges, platform sets, posts, the electric pole, water pots, and the van's flatbed.
- Keep painted: the boy, people, spirits, trees and plants, and anything that carries the look of a scene (far strips, the tong).
- Already drawn in code at runtime, not baked: light, flame, fireflies, mist, water, the sky.

At S4 the pipeline puts an image-made and a code-made candidate for the same id side by side on one contact sheet. The owner chooses the source per category from that sheet and the choice is recorded in `docs/STATUS.md`.

## 10. Two games, one look

The side-view boy and the top-down young man are the same person, and the two games share a palette, an outline weight, the item drawings (as icons) and the names of places. The model sheet in the anchors (side, front, above) is the reference for both. A top-down asset is never reused as a side-view asset or the reverse; what is shared is the bible, not the pixels.
