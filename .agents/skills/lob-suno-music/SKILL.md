---
name: lob-suno-music
description: Generate the Lanterns of Bengal games' music in Suno through Codex's built-in browser from the fixed cue sheet, record every take in the ledger, and download only the takes the owner kept. Use for any music batch, a resumed run, or downloading kept takes.
---

# lob-suno-music

Music for both games comes from Suno, typed in by you through the built-in browser, from `games/audio-src/music/cues.json`. The reference is `docs/AUDIO.md` section 2; read it once per session. The built-in browser exists only in the Codex desktop app: if you are running in the CLI or an IDE extension, stop and say so.

## Before a run

1. Read `games/audio-src/music/LEDGER.md`. If a row of this batch is not `todo`, resume from it. Never restart a batch, and never edit a cue whose row is not `todo`.
2. Open suno.com in the built-in browser. A sign-in page means stop: the owner signs in himself.
3. Write the credit balance in the ledger. A batch of two cues needs 40 credits.

## For each cue in the batch

1. Workspace `Lanterns of Bengal - <batch>`: create it once, select it with `Save to...`, and check it before every click.
2. `Advanced` tab. Model `v6` (not v6-wild, not v6-mini). Instrumental on. Vocal gender not selected.
3. Type Title, Styles and Exclude (inside `More Options`) exactly as in `cues.json`. If a Lyrics field is shown with Instrumental on, type the tag sheet exactly, blank lines included; record in the ledger whether it was used.
4. Check every setting against the screen: Variety `Off (0)` (it can default to `Normal (1)`), Personalize off, Weirdness 50, Style Influence 50, Max Mode off, Duration Auto, no Voice or Persona. Compare field lengths with Suno's counter and with `stylesChars` and `lyricsChars`.
5. Click Create once. Wait for two new clips and a 10-credit drop. Record both clip links and lengths.
6. Click Create a second time the same way. Four takes per cue. Set the row to `generated`.

## After the batch

1. Ship a preview note (`lob-ship`) listing each cue with its four clip links, asking the owner which take to keep (or none) and why the others failed.
2. Wait. The owner's choice goes into `docs/STATUS.md` in his words.
3. For each kept take only: open it, Download, MP3. Record the download in the ledger's Downloads table (date, plan, file, SHA-256, downloads left). Then ingest it with the audio pipeline (`docs/AUDIO.md` section 4) and set the row to `downloaded`.

## Stop and hand over

On a sign-in page, any CAPTCHA or "verify you are human" screen, a paywall, a rejection or moderation notice, a download limit, or any dialog not described here. Write `stopped` with the reason in the ledger and tell the owner. Never try to get past a verification screen.

## Never

Scripts in the page, Suno API calls or tokens, purchases, publishing, playlists, likes, deletions, Remix, Cover, Extend, Persona, Studio, audio uploads, a download the owner did not ask for, or editing any file but `LEDGER.md` while a run is open. Remixes are personal-use only on every plan, and a download on a paid plan is the commercial licence, so both rules protect the game's right to use its music.
