# tools/ux: the measuring tools of UX round 2

They measure the built page; none of them is part of Cadence. Made-up data only (`test/fixture.js`, `test/exports.cjs`).
Each writes into `$UX_DIR` (default `ux-baseline/`; Phase 5 uses `ux-after/`), which stays out of git.

| Script | What it makes |
|---|---|
| `outputs.sh [page]` | every browser suite again, keeping each file its page downloads (`capture.cjs` is the preload), into `$UX_DIR/outputs/<suite>/files/` |
| `walk_jobs.cjs [page] [job]` | each role's jobs walked through the page (`walk_lib.cjs`): places, drawers, dialogs, clicks, keys, files, decisions, waits, trips out of Cadence; `$UX_DIR/walk/results.jsonl` and the jobs' files in `$UX_DIR/outputs/walk/` |
| `shots_matrix.cjs [page] [dir]` | every role and page, Light and Dark, at 1440, 1280, 768 and 390 px |
| `bar_measure.cjs [page] [dir]` | the top bar for every role from 768 to 1920 px and on phones, with and without two more buttons |
| `inventory.cjs`, `closures.cjs` | the toast Undos, `queueWrite` calls, other saves and browser keys; each undo closure and what it captures |

Run them with `NODE_PATH=$(npm root -g)` after `npm run build`. The round's report is `docs/UX-ROUND-2.md`.
