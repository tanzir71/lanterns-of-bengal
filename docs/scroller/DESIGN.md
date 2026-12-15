# THE NIGHT WALK: design of the upgraded side-scroller

Working title: Lanterns of Bengal: the night walk. Folder and URL: `scroller`. This file is the spec and the design in one. Numbers are starting values that live in data files and are tuned by playing; behaviour described in words is the contract. Evidence is in `docs/research/`.

## 1. What it is

A short, atmospheric side-scroller for phones: a boy carries a hurricane lantern through one village night, running small errands for people he knows, past spirits that each obey a rule. It is the prototype at the site root, rebuilt: same boy, same lantern, same boats and ghosts, same line ("carry a small light through a very old night"), with the things the prototype lacks: tight movement, touch controls that suit thumbs, a reason to walk, spirits worth learning, and art that is clean on a phone screen.

It is also the sister of the open-world game (`docs/openworld/`). Both are set in Jonakipur. The night walk is the boy's childhood at night, seen from the side; the open-world game is the same village years later, by day, seen from above. They share the palette, the items, the people and the spirits' rules.

## 2. Pillars

1. **The lantern is everything.** Light is sight, safety, health and the only tool. No second resource, no weapon.
2. **Less about winning, more about remembering.** Calm by default. Failure costs seconds, never progress. Every scene ends somewhere lit, with one line of story.
3. **One rule per spirit.** Each spirit is a rule the player learns by watching, first where it cannot hurt. Rules, not reflexes.
4. **Three inputs.** Move, jump, act. Everything in the game is reachable with two thumbs and no visible d-pad.
5. **Short scenes.** Three to five minutes each, complete in one sitting on a bus.

## 3. What changes from the prototype

| In the prototype | In the night walk | Why |
|---|---|---|
| Variable timestep; jump height changes with frame rate | Fixed 120 Hz simulation | Phones run at 60, 90 and 120 Hz |
| Floaty jump, no forgiveness, double-tap high jump | Tuned jump with coyote time, buffering, hold-for-height; no double tap | Section 5; none of the hit Android scrollers uses a double tap |
| Four on-screen buttons | A slide zone, a tap zone and one action button | Section 6 |
| Camera locked 330 px ahead | Look-ahead both ways, a dead zone, vertical snapping, gentle zoom on boats | Section 7 |
| Three hearts | Lantern oil: less oil, less light | Section 8 |
| One ghost that patrols | Five spirits and one guide, one rule each | Section 9 |
| Boats you snap onto | Boats are moving ground you stand on and steer | Section 10 |
| Walk right to the end | An errand in every scene, three optional goals, a memory to find | Sections 11 and 13 |
| Falling in water costs a heart | Water puts you back on the last safe ground, no cost | Section 12 |
| Flat ground at one height | Two or three ground heights per scene: embankment, road, deck, bridge | Section 13 |
| Sprites cut at runtime from hand-typed rectangles | One object per image, keyed at build time, sized by rule (`docs/scroller/ART.md`) | The cause of the pixelation and broken edges |
| A 960 by 540 canvas stretched by the browser | A canvas sized in device pixels; art at two texels per unit | Same |

## 4. Space, time and scale

- The world is measured in units. The view is always 540 units tall; its width follows the screen (960 units at 16:9, about 1,180 on a tall phone). Wider screens see more world; nothing stretches.
- 80 units are one metre. The boy is about 116 units tall.
- The simulation runs at a fixed 120 Hz so input is sampled twice per frame on a 60 Hz phone. Positions are whole units inside the sim.
- Everything snaps to a 16-unit grid when authored.

## 5. Movement feel

One data file, `src/scroller/content/feel.json`. Tests assert these as exact constants of the code.

| Parameter | Prototype | Start value |
|---|---|---|
| Walk speed, ground and air | 178 and 145 units/s | 180 units/s |
| Ground acceleration | 980 | 1,400 units/s2 (top speed in 0.13 s) |
| Ground deceleration, no input | not set | 1,800 units/s2 (stops in 0.10 s) |
| Turn-around acceleration | not set | 2,400 units/s2 |
| Air acceleration | 520 | 910 units/s2 |
| Jump, designer inputs | 74 units high, 0.41 s to apex | 80 units high, 0.40 s to apex |
| Rise gravity and launch speed | 860 and 356 | 1,000 units/s2 and 400 units/s (derived from the two inputs) |
| Fall gravity | 860 | 1,600 units/s2 |
| Max fall speed | not set | 520 units/s |
| Apex hang | none | Half gravity while jump is held and vertical speed is under 100 units/s |
| Variable height | none | Releasing while rising halves upward speed, after a 0.08 s minimum; a tap hops about 42 units |
| Coyote time | none | 0.12 s |
| Jump buffer, action buffer | none | 0.12 s each |
| Corner correction | none | 10 units |
| Ledge step-up | none | 8 units |
| Resulting reach | about 120 units | about 129 units |

Level rules that follow: no required gap wider than 90 units, no required step higher than 60 units. Higher places are reached with props, boats and bridges, never with a special jump.

Feedback, all switchable off under "reduce motion": a 60 ms pause on banishing a spirit and 90 ms on losing oil; a small shake that grows with the square of its trigger; a slight squash on landing. The lantern swing is 0.05 s wind-up, 0.12 s active arc, 0.10 s recovery, with a hit region a fifth larger than the drawn glow.

If the first tuning feels sluggish, the snappier alternative is 84 units at 0.36 s to apex.

## 6. Controls

Three inputs on touch, in landscape:

1. **Move.** The left 45% of the screen is a floating slide zone. Where the thumb lands is the origin; sliding past a 12-pixel dead zone walks, full speed at 40 pixels. The same input steers a boat.
2. **Jump.** A tap anywhere on the right side that is not the action button. Holding extends the jump.
3. **Act.** One visible button at the lower right, 76 to 88 CSS pixels across, whose icon follows context: swing the lantern by default; a hand near something to pick up, open or talk to; an oar to leave a boat.

Rules: nothing interactive under 48 CSS pixels; 16 pixels between targets; everything inside the safe-area insets; the lower corners stay free of anything the player must read. Options from the first build: classic visible buttons (left, right, jump, act), left-handed mirror, button scale, haptics on or off.

Keyboard: arrows or A and D, Space to jump, X or Enter to act. Gamepad: stick, A, X. Haptics through the Vibration API where it exists (Chrome on Android), always doubled by sound and a visual cue.

The game asks for landscape with a rotate prompt and offers fullscreen from a tap; it does not rely on orientation lock, which not every browser grants.

## 7. Camera

| Behaviour | Start value |
|---|---|
| Horizontal anchor | Player at 38% of the view when facing right, 62% when facing left |
| Turn hysteresis | The anchor flips only after 48 units of travel the new way |
| Flip speed | At most 360 units/s, eased |
| Dead zone | 64 units wide around the anchor |
| Smoothing | Exponential, rate 6 per second, frame-rate independent |
| Vertical | Moves only when the player lands at a new height, eased over 0.4 s; while airborne it holds unless the player leaves a 130-unit window |
| Edges | Clamped to the scene |
| On a boat | Centre on the boat and zoom to 0.9 over one second |
| Spirits and key props | Each can pull the target up to 60 units toward itself when within 400 units |
| Set pieces | Authored regions can set an anchor and a zoom between 0.8 and 1.1 |
| Reduce motion | No zoom changes, no shake |

Rendering rounds the camera to whole device pixels so painted art does not shimmer as it scrolls.

## 8. The lantern

- **Oil is light is health.** Oil runs from 0 to 100. The lit radius runs from 90 units (empty) to 220 units (full). There are no hearts and no separate health bar; the HUD shows a small oil gauge beside the action button and the world shows the rest.
- **Losing oil.** A hostile spirit's touch takes 25 oil, pushes the boy back and grants 0.6 s of safety. Oil does not drain over time in the default mode.
- **Out of oil.** The flame gutters, the screen closes to black, and the boy wakes at the last lit lamp with 50 oil. Nothing else is lost.
- **Gaining oil.** Oil cans (the prototype's can) add 25. A lit lamp refills fully.
- **Lamps.** Fixed lamps, tea stalls and house lights are checkpoints and safe pools: no hostile spirit enters their light. The boy lights an unlit lamp with the action button, and it stays lit for the rest of the scene.
- **The swing.** The action button swings the lantern. It banishes a drifter at close range and interrupts a thief's grab.
- **Raising the lantern** (earned at the end of chapter 2). Holding the action button lifts the lantern: the radius grows by a quarter, drifters cannot come closer, false lights gutter and show themselves. It costs 8 oil per second, for at most 2 seconds.

Three upgrades, one at each of the first three chapter ends, so there is no shop: a wider glass (radius up 15%), the raised lantern, a trimmed wick (swing recovery from 0.10 s to 0.06 s).

## 9. Spirits

Every spirit has one rule, a distinct silhouette, a distinct sound that starts before it is visible, and at least half a second of warning before it can cost anything. Its first appearance is behind a fence or across water. One new kind per chapter; at most two kinds on screen until the last chapter. Spirits are glows and silhouettes more than detailed figures, and they never appear in a lamp's light.

| Spirit | From chapter | Rule | How it reads from the side | The answer |
|---|---|---|---|---|
| Drifter (the prototype's ghost) | 1 | Floats slowly toward the boy; touch takes oil | Pale robe, a hum that rises as it nears | Swing |
| Aleya, the false light | 2 | A warm light over water or mud that looks like a ghat lamp; steering or walking to it ends in the water | Flickers out of step with real lamps, no insects around it, casts no light on the ground or the water | Trust lamps that light what is under them; later, raise the lantern and it gutters |
| Mechho bhoot, the fish thief | 3 | Ignores the boy and goes for carried fish | Long arms, sniffing; the fish glints 0.6 s before the grab | Swing during the glint, or set the fish down in lamp light and wait |
| Besho bhoot, of the bamboo grove | 4 | Lays a bamboo across the path; stepping or jumping over it springs it up | A bamboo lying where none should be; creaking and a gust | Go around by the high path, never over |
| Nishi, the caller | 5 | A familiar voice calls from behind; turning or stopping before the third call starts a chase | A speech mark at the screen edge; the music thins | Keep walking the same way until the third call has passed |
| Skondhokata, the headless walker | story | Harmless; carries his own lantern and walks slowly on | A lantern at shoulder height where a head should be | Do not swing; follow him |

Authoring rule: each scene has a dread budget of 6 points (drifter 1, false light 2, thief 2, bamboo 2, caller 3). The scene lint fails a scene that exceeds it.

Folklore notes for the owner: aleya, mechho bhoot, besho bhoot, nishi and skondhokata follow the rules these spirits carry in Bengali stories, and the same rules are used in the open-world game. A sixth idea, a spirit that moves only when it is unlit or behind the boy's back, is held back as an island because it is invented, not folklore; it needs your name for it or your veto. Female spirits, if added later, are told as wronged women, not monsters. A Bangladeshi reader reviews all spirit text before release.

## 10. Boats

A boat is moving ground. The boy walks onto its deck and is carried; there is no snapping. While he stands on a boat, the move input poles or rows it and the action button's icon becomes an oar for stepping off at a bank. The river has a gentle current. The camera pulls back a little. On water the spirits are aleya (false ghat lamps) and, later, a drifter that follows the wake. Ferry scenes are the game's pace-breaker, the way vehicles are in the hit runners: slower, wider, quieter.

## 11. Errands

Every scene has a reason to walk: someone at the first lamp asks for something to be taken to someone at the last. The carried thing is one of the prototype's collectibles and has a trait that shapes the scene:

| Carried | Trait |
|---|---|
| Mango basket | Nothing special; the first errand |
| Clay pots | Fragile: a fall of more than 60 units breaks one |
| Hilsa in a basket | Draws the fish thief |
| A letter | Must stay dry: no wading |
| An oil can for the far lamp | Can be spent on yourself, at the cost of the errand's goal |
| Nothing, but a younger child follows | The child stops when unlit |

While carrying, the boy walks at 85% speed. The lantern stays in his other hand and can still swing, except with clay pots. Anything carried can be set down in lamp light and picked up again.

## 12. Failing, and not failing

- No lives, no game over, no restart of a scene.
- Out of oil: wake at the last lit lamp (section 8). A lamp stands at every release beat and just before every test, so a failure costs under 20 seconds.
- Water: a short fade, then the boy stands on the last ground he stood on for 0.3 s. No oil lost. Water is a slip of the thumb, not a mistake to punish.
- A lost or broken carried item reappears at the last lamp.
- Three modes, chosen at the start and changeable any time: **Calm** (spirits cannot take oil below 25, false lights are faintly marked, no chase), **Story** (the default, as written here), **Dark** (smaller radius, oil drains slowly over time).

## 13. Structure

Five chapters of three scenes. A scene is three to five minutes; the whole walk is about an hour. Each chapter is a place and an hour of the night, adds one spirit and one way of getting about, and ends in a short set piece followed by the quietest stretch in the chapter.

| Chapter | Place (Jonakipur, from the side) | Hour | New spirit | New traversal |
|---|---|---|---|---|
| 1. Shondha | The path through Majhi Para to the tong on the embankment | Dusk | Drifter | Embankment steps, a bamboo bridge |
| 2. Ghat | The river landing and the crossing to the char | Early night | False light | Boats |
| 3. Beel | The marsh path, the ponds and the fields | Deep night | Fish thief | Wading shallows, raised field paths |
| 4. Bash bagan | The bamboo grove and the old banyan | Before the small hours | Besho bhoot; the headless walker (story) | High paths, a rope swing |
| 5. Bhor | The bazaar road, home by first light | The last dark, then dawn | The caller | A ride on a flatbed rickshaw van |

Every scene follows four beats: a quiet walk (40 to 60 s, no threat, one collectible a little off the path); a safe introduction of the scene's one new idea, where failing costs nothing; a test, then the same idea combined with an earlier one; a release at a lit place where the errand is handed over and one line of story is spoken.

The first release, the slice, is chapter 1 complete.

Teaching without text: the first use of each input is forced by the ground (a low log for jump, a gate latch for the action button); things that can be used catch the lantern's light on their rim; every danger is heard before it is seen. The only instruction on screen is the icon on the action button.

## 14. Goals, memories and reasons to return

- **Three goals per scene**, shown on the scene card and the pause screen: found every firefly jar; the lantern never went out; lit every lamp. Each goal earns a wick. Wicks open one bonus scene per chapter. There is no timer anywhere: a clock contradicts a slow night walk.
- **Fireflies** are the plentiful pickup, in jars slightly off the path. They count toward the first goal and light the title screen.
- **One memory per scene**: a clay toy, a photograph, a letter. Each adds a line to the boy's notebook; all fifteen open a short closing scene at dawn.
- **Photo pause**: hides the controls and HUD so the scene can be screenshotted.
- No currency, no shop, no timers, no daily rewards, no advertisements.

## 15. Screen, text and sound

- HUD: the action button with its oil gauge, a small errand icon, the pause button. Nothing else during play.
- All text is DOM, in Bangla and English from the string table, switchable at any time; no italics.
- Sound carries the night: crickets, water, the lantern's handle, each spirit's signature, a dusk cue, one quiet theme per chapter. Themes are generated in Suno and effects come from open-licensed libraries (`docs/AUDIO.md`); the cue sheet is `games/audio-src/music/cues.json`. Spirit signatures are made by editing ordinary sounds, never from horror libraries.
- A title screen with three entries: walk, notebook, settings; and a link to the original prototype and to the open-world game.

## 16. Scenes as data

- A scene is a JSON file in `src/scroller/content/scenes/` listing chunk ids in order, plus overrides. A chunk is a JSON file 480 to 960 units wide with: ground segments (x, width, height), platforms (with a one-way flag), water spans, moving solids (boats, with travel limits), props, lamps, entities (spirit kind, pickup, carried item, person, trigger region), camera regions, and a declared entry height and exit height so neighbours can be checked.
- Collision is hand-written: solids and actors on whole units, moved one axis at a time, one-way platforms by the "was fully above" rule, riders carried by moving solids. No physics engine for the boy. No slopes in the slice: steps of up to 8 units are climbed automatically.
- An in-game debug editor (the prototype's idea, rebuilt) places and drags chunk contents and exports the JSON.
- A scene lint and a completability bot run in `npm run verify`, headless, using the game's own movement code: every lamp and the exit reachable from the previous lamp; no required gap over 90 units or step over 60; a lamp at least every 600 units of travel and before every spirit; the dread budget respected; every collectible reachable; neighbouring chunks agree on height.

## 17. Not in this game

Combat beyond the swing; weapons; a second resource; a shop or currency; energy timers, advertisements, loot boxes or daily rewards; a double-tap or wall jump; procedural endless levels in the first release; slopes; voiced dialogue; anything from the open-world game's systems (taka, standing, trouble, gigs).

## 18. After the five chapters

Islands, one at a time, each removable: an endless night walk that shuffles tested chunks under the dread budget; a sixth chapter on the char with the unlit-mover spirit; an installable offline build; real rickshaw-panel art in the notebook.
