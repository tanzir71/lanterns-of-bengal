# AUDIO

Where both games' sound comes from, how it is made, checked and catalogued, and how it plays. The procedures are packaged as the repo skills `lob-suno-music` and `lob-sfx`; this file is the reference behind them.

## 1. Sources

The owner's rule, 15 December 2026: "any music it needs should be generated via suno, and sound effects from open source resources", and "have it do it via built-in browser".

| Kind | Source | Who does it |
|---|---|---|
| Music | Suno, text prompts only, instrumental cues | Codex, in its built-in browser; the owner signs in and chooses the takes |
| Sound effects and ambience | Libraries with an open licence: CC0, or CC-BY with attribution | Codex, in its built-in browser; the owner signs in where a site needs it |
| Voices (the caller, barks) | Not covered by either source | The owner's decision (`docs/STATUS.md`) |

Nothing else is shipped. The prototype's six MP3 files have no recorded source or licence, so they stay in the prototype and are never copied into a new game. Sounds are not synthesised in code as final audio; a code-made blip is allowed only as a placeholder until the real sound exists.

**The built-in browser** exists only in the Codex desktop app (the ChatGPT desktop app), not in the Codex CLI or the IDE extension. It keeps its own sign-ins, separate from the owner's Chrome. Downloads go to the system Downloads folder unless the owner changes it in Settings > Browser, where he also sets which sites the agent may download from. The owner types every password himself, in the browser, never in the chat or a file.

## 2. Music from Suno

### What the owner needs

- **A paid Suno plan for anything that ships.** Since 3 September 2026, commercial rights attach only to songs downloaded through Suno on a paid plan: Pro allows 20 downloads a month, Premier 60. Free-plan and trial downloads are personal use only, and subscribing later does not license them. Rights in a permitted download survive cancelling the plan. Remixes are personal use only on every plan, so Remix, Cover and Extend are never used.
- **Suno signed in** inside Codex's built-in browser (once; the browser keeps it).
- **Download permission** for suno.com in Settings > Browser.

### The cues

`games/audio-src/music/cues.json` holds every cue for both games: title, Styles, Exclude, a lyric sheet made only of section tags (an empty tag is an instrumental section and gives the cue its shape), the settings, and which batch it belongs to. The fields are final once a batch starts.

| Batch | Cues | When | Cost |
|---|---|---|---|
| nw-1, the trial | Night-walk title; chapter 1 | Milestone S4 | 4 Create clicks, 40 credits, 2 downloads |
| nw-2 | Chapters 2 to 5 | S5 and S6 | 8 clicks, 80 credits, 4 downloads |
| nw-3 | Dawn ending | S7 | 2 clicks, 20 credits, 1 download |
| ow-1 | Open-world title; open-world night | O4 and O6 | 4 clicks, 40 credits, 2 downloads |

About how sure this is: the wording follows the owner's own Suno record (minor keys, the theme in the first seconds with no slow build, one instrument with a job, a lift, plain ASCII, no artist or song names). But instrumental game cues have no track record, and loops that sit under sound effects are a new use. So nw-1 is a trial of two, and its result decides whether the others keep this wording. The open-world title keeps his kept home-lane wording with the vocal and language sentences removed, so it is the safest cue in the set. Rewrites can be done with his songwriting skill outside Codex and dropped into `cues.json` before a batch starts.

### The run (one batch)

1. Read `games/audio-src/music/LEDGER.md`. If any row of the batch is not `todo`, resume from it; never restart.
2. Open suno.com in the built-in browser. If it shows a sign-in page, stop and ask the owner to sign in.
3. Read the credit balance and write it in the ledger.
4. Create the workspace `Lanterns of Bengal - <batch>` (for example `Lanterns of Bengal - nw-1`) and select it with `Save to...`. Check it before every click.
5. For each cue: the `Advanced` tab; model `v6` (not v6-wild, not v6-mini); Instrumental on; type Title, Styles, Exclude (under `More Options`) and, if the form shows a Lyrics field with Instrumental on, the tag sheet exactly, blank lines included. Check every setting in `cues.json` against the screen, Variety above all (it can default to `Normal (1)`; it must be `Off (0)`). Compare each field's length with Suno's counter and with `stylesChars` and `lyricsChars`. Record in the ledger whether the Lyrics field was used.
6. Click Create once. Wait for two new clips and a 10-credit drop. Record both clip links and lengths. Then the second click, the same way. Four takes per cue.
7. When the batch is done, ship a preview note (`docs/SHIPPING.md`) that lists every cue with its four clip links and asks the owner which take to keep, if any, and why the others failed.
8. The owner writes his choice in `docs/STATUS.md` (or Codex records his words there). Only then: open each kept take, use its Download menu, choose MP3, and record the download in the ledger's Downloads table. Then `ingest` (section 4).

**Stop and hand over** on a sign-in page, any CAPTCHA or "verify you are human" screen, a paywall, a rejection or moderation notice, a download limit, or any dialog this list does not describe. Never try to get past a verification screen.

**Never:** scripts in the page, Suno API calls or tokens, purchases, publishing, playlists, likes, deletions, Remix, Cover, Extend, Persona, Studio, audio uploads, or any download the owner did not ask for. While a run is open, edit `LEDGER.md` and nothing else.

### Writing a new cue

Copy the shape of the existing cues: sentence 1 names the genre, one signature instrument, tempo, key ("minor"), and "modal"; sentence 2 the bed, drums first; one clause for the instrument with a job; "Instrumental only, no vocals."; three or four mood words including the place and hour; the arrangement sentence (the theme in the first 5 seconds, no fade-in, even level with no big build for loops under play, "sits under sound effects"). Exclude what a lazy reading would drift into, plus `vocals`, `nature sounds` (sound effects carry the night) and `muddy mix`. Keep Styles under 1,000 characters, plain ASCII, no artist, film or song names. Add the cue with status `todo` to the ledger.

## 3. Sound effects and ambience from open libraries

### Licences

| Allowed | Condition |
|---|---|
| CC0 1.0 (public domain dedication) | None. Preferred |
| CC-BY 3.0 or 4.0 | Credit the author, title, source and licence in the game's credits, generated from the manifest |

Refused: CC-BY-NC (non-commercial), CC-BY-ND (no derivatives: trimming counts), CC-BY-SA (share-alike would reach the edited files), Sampling Plus, "free for personal use", and site licences that are not open licences even when free (Pixabay, Mixkit, and royalty-free bundles such as the Sonniss GDC archive, which the owner may add by name later). A sound whose page does not state its licence is never downloaded.

### Where to look, in order

1. **Kenney audio packs** (kenney.nl): all CC0, game-ready, downloaded as zip files. Good for interface clicks, impacts, footsteps, cloth and wood.
2. **OpenGameArt** (opengameart.org): filter by licence to CC0 or CC-BY; the licence is on each page. It can also generate a credits file for a collection.
3. **Freesound** (freesound.org): the largest library and the best for field recordings (crickets, rain on tin, river water, oars, a distant bell). Licences are per sound (CC0, CC-BY or CC-BY-NC), so filter to CC0 and Attribution and read each page. Downloading originals needs an account: the owner signs in.

### The run

One sound at a time, as a person would browse: search, listen, read the licence on the page, download, then `ingest` (section 4) with the page URL, author and licence copied from the page. Packs: extract with `tar -xf <pack>.zip` (built into Windows) into the git-ignored masters folder and ingest each file used. Stop on a sign-in page or a verification screen. Never create an account, never bulk-download, never use a site's API.

### Sounds that need care

- **The call to prayer** in the distance at the right hours (`docs/openworld/WORLD.md`): a real, respectful recording at low level, never edited for effect, never under comedy or danger, and checked by the Bangladeshi reader before release.
- **Spirit signatures** are built by editing ordinary sounds (wind, a hum, a creak, water) in the audio tool; no horror library screams.
- **Bangla speech** (barks, the caller) is not in open libraries in any useful amount: an owner decision.

## 4. The audio pipeline

Codex builds it in milestone S2, when the first real sounds arrive, as `games/tools/audio/` (plain `.mjs`, one `run.mjs` with `key=value` commands like the art pipeline). It needs FFmpeg, which the owner installs once before S2 (for example `winget install Gyan.FFmpeg`); it is called as a program, not added as an npm dependency. Once it passes its self-test, the owner pins it in `.codex/git-hooks/guards.txt` like the art pipeline.

**Folders.** `games/audio-src/manifest.json` (committed): one row per sound or cue. `games/audio-src/masters/` (git-ignored, backed up by the owner): files exactly as downloaded, never edited. `games/src/<game>/assets/audio/` (committed): what ships.

**Manifest row.** id (`sfx-`, `amb-` or `mus-` prefix), game, kind (`sfx`, `ambience`, `music`), source (`suno`, `kenney`, `opengameart`, `freesound`), page URL, author, licence and licence URL (for Suno: the plan and download date), title as listed, the file as downloaded and its SHA-256, edits (trim, fade, pitch, layering, each stated), measured loudness and peak, loop points, gain, and status (`candidate`, `approved`, `rejected`).

**Commands.**

| Command | Does |
|---|---|
| `ingest id=... from=<file> source=... url=... author=... licence=...` | Refuses a missing file, a repeat, or a licence not on the allow-list; copies the file into masters byte for byte; writes the row |
| `check id=...` | Measures integrated loudness and true peak (FFmpeg's EBU R128 meter), leading and trailing silence, clipping; for music proposes loop points (after the intro, before the outro, on bar lines from the cue's BPM) |
| `build` | SFX and ambience: trim, fade, convert to MP3 (mono 44.1 kHz 96 kbps for effects, stereo 128 kbps for ambience), record the decoder's leading offset. Music: copied unchanged (the Suno download is already MP3 and is never re-encoded). Writes `audio.json` per game with gain, offsets and loop points |
| `validate` | Manifest complete, every licence on the allow-list, every shipped file has a row and its hash matches, sizes within budget. Runs in `npm run verify` |
| `credits` | Writes the credits list (CC-BY authors in full; CC0 sources named as thanks; music credited as made with Suno) for the credits screen |

**Starting targets** (in a config file with a reason each, tuned at S7): music normalised by gain to about -20 LUFS integrated, ambience about -26, effects peak-normalised to -3 dBFS with a per-sound mix gain in data. Loudness is applied as a gain in `audio.json`, so files are not re-encoded to change level.

## 5. Runtime

- One mixer in `engine/platform` (`docs/ARCHITECTURE.md` section 11): buses for music, ambience, world and interface; unlocked on the first input.
- **Music streams.** Two media elements feed the music bus through the Web Audio graph and crossfade at the loop points from `audio.json` (the prototype's crossfaded loop, copied and adapted). A whole track is never decoded into memory, which would cost tens of megabytes on a phone. Music is excluded from the first-load budget.
- **Effects and ambience** are decoded once into buffers and pooled; each starts at its recorded offset so the encoder's leading silence is skipped.
- Gains, offsets and loop points come from `audio.json`, never from constants in code.
- MP3 plays in every target browser. Ogg Vorbis is not used because Safari on iOS played it only from 18.4; WebM Opus is not used because Safari's support has been uneven.

## 6. Credits and disclosure

- The credits screen lists every CC-BY sound with author, title, source and licence, generated by `credits`; CC0 sources are thanked by name.
- Music is credited as made with Suno, and the game discloses AI-generated music and art wherever a store or portal asks.
- The Suno downloads and their ledger rows are the licence record: keep the masters folder backed up.
- The repository is public: every manifest row and every shipped sound is public too.

## 7. Budgets

| Item | Budget |
|---|---|
| Effects and ambience in a game's first load | 1.5 MB or less |
| Music | Streamed; about 3 to 5 MB per cue as downloaded |
| Suno downloads | 9 for both games as planned, inside one month of a Pro plan |
| Suno credits | About 180 for the planned cues at two clicks each, before any reruns |
