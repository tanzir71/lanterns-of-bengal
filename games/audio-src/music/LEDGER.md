# Music ledger

The record of every Suno run and every download. Codex writes this file during a run and edits nothing else while the run is open. It is the resume point: a new session reads it first. Never overwrite or reorder rows; append notes.

Status values: `todo`, `running`, `generated` (four takes recorded), `kept` (the owner chose a take), `downloaded`, `stopped` (with the reason), `dropped` (the owner rejected every take).

## Runs

| Cue | Batch | Status | Workspace | Click 1: clip links and lengths | Click 2: clip links and lengths | Credits before, after | Lyrics field used | Notes |
|---|---|---|---|---|---|---|---|---|
| mus-nw-title | nw-1 | downloaded | Lanterns of Bengal - nw-1 | [1 · 2:30](https://suno.com/song/e203ddb5-f805-47c9-927c-044cb3409789) [2 · 2:43](https://suno.com/song/a012330d-3959-4dda-8807-e299a25b3be0) | [3 · 2:57](https://suno.com/song/c4a68472-4cff-41e0-ba2a-a50eeae0a53b) [4 · 2:55](https://suno.com/song/7a616ed4-4bda-481f-9ca2-20983a020653) | 1300 → 1290 → 1280 | No | Take 2. Owner delegated selection. Advanced v6 instructs leaving Lyrics empty for instrumental. |
| mus-nw-ch1 | nw-1 | downloaded | Lanterns of Bengal - nw-1 | [1 · 2:27](https://suno.com/song/3ec84769-9d85-4101-ad5a-b73bea1f64b8) [2 · 2:33](https://suno.com/song/a6b8d844-2e85-4b29-bc39-3657eaa94550) | [3 · 2:39](https://suno.com/song/882690d8-0ec2-4586-9dba-5684994fea39) [4 · 2:18](https://suno.com/song/5c58c4a9-b335-40e7-b00d-adf6152817b5) | 1280 → 1270 → 1260 | No | Take 2. Owner delegated selection. Advanced v6 instructs leaving Lyrics empty for instrumental. |
| mus-nw-ch2 | nw-2 | kept | Lanterns of Bengal - nw-2 | [1 · 2:57](https://suno.com/song/e1bff978-5a63-4883-b192-3bec0a642600) [2 · 2:31](https://suno.com/song/7a343850-fdd3-44b7-a4d2-4fc7e79af9a9) | [3 · 2:30](https://suno.com/song/1e57cba5-f071-4304-bdd1-3982530c5d7a) [4 · 3:03](https://suno.com/song/df92e815-eaef-4542-85fe-f0b97d0f3d7e) | 1260 → 1250 → 1240 | No | Take 3. Owner delegated selection. Advanced v6 instructs leaving Lyrics empty for instrumental. |
| mus-nw-ch3 | nw-2 | kept | Lanterns of Bengal - nw-2 | [1 · 3:19](https://suno.com/song/0c8dbbc5-a010-4511-9455-d9e6bcec8f28) [2 · 3:24](https://suno.com/song/c7874a99-1674-4ddc-b8c7-15b99fdf474f) | [3 · 3:10](https://suno.com/song/f402fcc0-52e1-4585-9211-19d577ed8e33) [4 · 3:18](https://suno.com/song/33453f10-1929-4ca0-bec2-b03e26139c9a) | 1240 → 1230 → 1220 | No | Take 1. Owner delegated selection. Advanced v6 instructs leaving Lyrics empty for instrumental. |
| mus-nw-ch4 | nw-2 | kept | Lanterns of Bengal - nw-2 | [1 · 1:00](https://suno.com/song/53e049f8-4a64-432b-a3b2-8597cb271fea) [2 · 1:02](https://suno.com/song/3dc57bf4-6920-4417-80e3-9801d173aa49) | [3 · 3:15](https://suno.com/song/a89a3ca2-c5a5-4ed5-a6fa-712b351a0a60) [4 · 1:03](https://suno.com/song/d67a59ff-3c40-48d0-a1db-a8c6f923bf1b) | 1220 → 1210 → 1200 | No | Take 3. Owner delegated selection. Advanced v6 instructs leaving Lyrics empty for instrumental. |
| mus-nw-ch5 | nw-2 | stopped | Lanterns of Bengal - nw-2 | [1 · 1:32](https://suno.com/song/38b9cfe1-b1f0-4d84-ac02-1c7c8c8a66e8) [2 · 1:50](https://suno.com/song/9bf09a7b-1c59-4849-b745-898fa26012ea) | Pending human verification | 1200 → 1190 | No | Suno showed a human verification challenge during pair 2. Handed over to owner. Inspect saved clips and balance after handoff before any further generation. |
| mus-nw-dawn | nw-3 | todo | | | | | | |
| mus-ow-title | ow-1 | todo | | | | | | |
| mus-ow-night | ow-1 | todo | | | | | | |

## Downloads

One row per download. Each uses one of the plan's monthly downloads, and the download is the commercial licence (docs/AUDIO.md section 2), so download only takes the owner has named as kept in `docs/STATUS.md`.

| Date | Cue | Take (clip link) | Owner's words (from STATUS) | Plan at download | File as saved | SHA-256 | Downloads left this month |
|---|---|---|---|---|---|---|---|
| 2026-12-16 | mus-nw-title | [2](https://suno.com/song/a012330d-3959-4dda-8807-e299a25b3be0) | “you decide” | Pro | Night Walk Title.mp3 | 0b828a0092ff1cb19f689259441a14639cc416e004caf2affed7eba62099b37e | 9 |
| 2026-12-16 | mus-nw-ch1 | [2](https://suno.com/song/a6b8d844-2e85-4b29-bc39-3657eaa94550) | “you decide” | Pro | Night Walk 1 Shondha.mp3 | 9842b3bfaf2350d5a4143ab820eac2d859295230bb8a5fe8dd209539b0ebf00d | 8 |
