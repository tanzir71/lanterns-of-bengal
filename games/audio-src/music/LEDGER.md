# Music ledger

The record of every Suno run and every download. Codex writes this file during a run and edits nothing else while the run is open. It is the resume point: a new session reads it first. Never overwrite or reorder rows; append notes.

Status values: `todo`, `running`, `generated` (four takes recorded), `kept` (the owner chose a take), `downloaded`, `stopped` (with the reason), `dropped` (the owner rejected every take).

## Runs

| Cue | Batch | Status | Workspace | Click 1: clip links and lengths | Click 2: clip links and lengths | Credits before, after | Lyrics field used | Notes |
|---|---|---|---|---|---|---|---|---|
| mus-nw-title | nw-1 | generated | Lanterns of Bengal - nw-1 | [1 · 2:30](https://suno.com/song/e203ddb5-f805-47c9-927c-044cb3409789) [2 · 2:43](https://suno.com/song/a012330d-3959-4dda-8807-e299a25b3be0) | [3 · 2:57](https://suno.com/song/c4a68472-4cff-41e0-ba2a-a50eeae0a53b) [4 · 2:55](https://suno.com/song/7a616ed4-4bda-481f-9ca2-20983a020653) | 1300 → 1290 → 1280 | No | Advanced v6 instructs leaving Lyrics empty for instrumental. |
| mus-nw-ch1 | nw-1 | generated | Lanterns of Bengal - nw-1 | [1 · 2:27](https://suno.com/song/3ec84769-9d85-4101-ad5a-b73bea1f64b8) [2 · 2:33](https://suno.com/song/a6b8d844-2e85-4b29-bc39-3657eaa94550) | [3 · 2:39](https://suno.com/song/882690d8-0ec2-4586-9dba-5684994fea39) [4 · 2:18](https://suno.com/song/5c58c4a9-b335-40e7-b00d-adf6152817b5) | 1280 → 1270 → 1260 | No | Advanced v6 instructs leaving Lyrics empty for instrumental. |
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
