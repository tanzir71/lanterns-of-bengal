# Music ledger

The record of every Suno run and every download. Codex writes this file during a run and edits nothing else while the run is open. It is the resume point: a new session reads it first. Never overwrite or reorder rows; append notes.

Status values: `todo`, `running`, `generated` (four takes recorded), `kept` (the owner chose a take), `downloaded`, `stopped` (with the reason), `dropped` (the owner rejected every take).

## Runs

| Cue | Batch | Status | Workspace | Click 1: clip links and lengths | Click 2: clip links and lengths | Credits before, after | Lyrics field used | Notes |
|---|---|---|---|---|---|---|---|---|
| mus-nw-title | nw-1 | todo | | | | | | |
| mus-nw-ch1 | nw-1 | todo | | | | | | |
| mus-nw-ch2 | nw-2 | todo | | | | | | |
| mus-nw-ch3 | nw-2 | todo | | | | | | |
| mus-nw-ch4 | nw-2 | todo | | | | | | |
| mus-nw-ch5 | nw-2 | todo | | | | | | |
| mus-nw-dawn | nw-3 | todo | | | | | | |
| mus-ow-title | ow-1 | todo | | | | | | |
| mus-ow-night | ow-1 | todo | | | | | | |

## Downloads

One row per download. Each uses one of the plan's monthly downloads, and the download is the commercial licence (docs/AUDIO.md section 2), so download only takes the owner has named as kept in `docs/STATUS.md`.

| Date | Cue | Take (clip link) | Owner's words (from STATUS) | Plan at download | File as saved | SHA-256 | Downloads left this month |
|---|---|---|---|---|---|---|---|
