# Project state — verified snapshot 2026-12-29

This document is a dated GitHub inspection, not a deployment certificate. Refresh the actual branch heads and Actions before each task.

## Baseline
- Repository: Nhvuu918/wolvesville, public; default branch main.
- main: `4b3fc9a30882a9ce262f37ff8d2350afdf342ddb` (CORE-01AJ accepted RC). [CI run 46784355570](https://github.com/Nhvuu918/wolvesville/actions/runs/46784355570) SUCCESS: source verification, build, PG migration twice, immersive03, existing mandatory PG suites, cloud startup smoke, eight release browser journeys, SQLite/PG release batch, release config artifact (no deployment).
- `package.json`: 1.8.0-development-rc01; Node >=22.13, TypeScript backend, HTML/CSS/vanilla JS frontend, SQLite/PostgreSQL; Railway/Docker deployment configs.
- 97 role records, 118 historical decisions; do not equate data records with complete role runtime. Active official rules v1.3.3; v1.3.4 candidate not activated.
- Normal allowlist in `backend/src/game/normal-decks.ts`: 16 legacy decks. `normal-release.ts`: eight release versions; 24 enabled only with the approved environment configuration. Current live service and environment not inspected.
- Existing account/lobby/chat/group ACL, moderator coordination, role actions, voting, replay, history, XP and social features; product completeness varies. Historical reports are not new proof.

## Open work (verified)
| PR | Head | State | Evidence |
|---|---|---|---|
| [#5 CORE-01AN](https://github.com/Nhvuu918/wolvesville/pull/5) | 88c8de8a82150befeed83dc07cc176c898901c99 | Draft, unmerged | [CI success](https://github.com/Nhvuu918/wolvesville/actions/runs/46912491386); independent certified allowlist and two negative tests. Safety review first. |
| [#2 CORE-01AL](https://github.com/Nhvuu918/wolvesville/pull/2) | 5c6a33a54909c828fd5c0ff927198d802c685b4e | Draft, blocked | [CI failure](https://github.com/Nhvuu918/wolvesville/actions/runs/46789337539); immersive03 test CORE01T “rejects incomplete maintenance”, missing expected exception. Subsequent full PG/browser/release gates skipped. |
| [#4 CORE-01AM DEV](https://github.com/Nhvuu918/wolvesville/pull/4) | 213164ec12e280838133b116ba35950b22e0f8fb | Draft, DEV only | [Isolated DEV success](https://github.com/Nhvuu918/wolvesville/actions/runs/46891356190), 18 journeys; no production admission. |
| [#3 issue](https://github.com/Nhvuu918/wolvesville/issues/3) | — | Open | Backlog for 29 → 40 after AL accepted. |

## UI evidence and debt
- Existing screenshots `reports/IMMERSIVE-FINAL/{night-transition,victory,death-mobile}.png` and `evidence/FINAL_HOTFIX/moderator-receipt.png` (historical). Dense dashboard, overlapping toasts, excessive chrome/labels, mobile scrolling and uneven hierarchy. New live screenshots still needed.
- `frontend/app.js` and `integration.js` each ~160–176 KB, `style.css`/ `immersive.css` ~98/59 KB: avoid wholesale rewrite; isolate visual components and adapters. The existing DOM hooks and security boundaries must remain intact.
- Product acceptance detail remains in `docs/immersive-handover/PRODUCT_ACCEPTANCE.md`; previous reports are historical.
- Repo currently public although deployment guide recommended private. Do not change visibility without owner decision; ensure no sensitive material in any new public docs.
