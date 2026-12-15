---
name: lob-sfx
description: Find, check the licence of, download and ingest sound effects and ambience for the Lanterns of Bengal games from open-licensed libraries (Kenney, OpenGameArt, Freesound) through Codex's built-in browser. Use whenever a game needs a new sound, a replacement, or its credits list.
---

# lob-sfx

Sound effects and ambience come only from libraries with an open licence, found and downloaded by you in the built-in browser. The reference is `docs/AUDIO.md` section 3; read it once per session. The built-in browser exists only in the Codex desktop app: if you are running in the CLI or an IDE extension, stop and say so.

## Licences

Allowed: CC0 1.0, and CC-BY 3.0 or 4.0 (credited). Refused: anything non-commercial (NC), no-derivatives (ND), share-alike (SA), Sampling Plus, "free for personal use", site licences such as Pixabay or Mixkit, royalty-free bundles not named by the owner, and any page that does not state a licence. When in doubt, skip the sound.

## For each sound

1. Know what you need: the sound list for the milestone (id, what it is, length, mono or stereo, loop or one-shot).
2. Search in this order: Kenney packs (all CC0), OpenGameArt (filter CC0 or CC-BY), Freesound (filter CC0 or Attribution; downloading originals needs the owner signed in).
3. Listen in the page. Read the licence on that sound's own page, not a list or a search result.
4. Download one file (or one pack). Packs: `tar -xf <pack>.zip` into `games/audio-src/masters/`.
5. Ingest with the audio pipeline, copying the page URL, author, title and licence from the page: `node tools/audio/run.mjs ingest id=<id> from=<file> source=<site> url=<page> author=<name> licence=<CC0-1.0|CC-BY-4.0|CC-BY-3.0>`. Then `check id=<id>` and look at the report.
6. Edits (trim, fade, layering, pitch for spirit signatures) are made by the pipeline and recorded in the row, never by hand in another program.

## Care

- The distant call to prayer: a real, respectful recording at low level, never edited for effect, never under comedy or danger; flag it for the Bangladeshi reader.
- No horror-library screams; spirits are built from ordinary sounds.
- Bangla voices are the owner's decision; do not substitute other languages.

## Stop and hand over

On a sign-in page, a verification screen, a paywall, or a site that asks for an account. Never create an account, bulk-download, scrape or use a site's API.

## Output

For each sound: the file in masters, a complete manifest row with its licence, a passing `check`, and, for CC-BY sounds, a credits line (`node tools/audio/run.mjs credits`).
