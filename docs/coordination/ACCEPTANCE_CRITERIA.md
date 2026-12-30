# Acceptance criteria

## All PRs
- Scope/owner/base SHA declared; no unrelated edits; no secrets/local DB/artifacts; no renamed/removed legacy role IDs or historical evidence.
- Fresh diff reviewed, commits stable, actual CI link and results. PASS is evidence on the tested commit; SKIP/NOT RUN explicitly recorded. Do not waive old requirements or enable QA in production.
- `npm run verify:source`, `npm run build`, relevant tests. For runtime/release PRs follow the existing CI full regression including real PostgreSQL, migration twice, cloud smoke and required browser suites. Docs-only work: inspect docs and diff, and keep required repository CI unchanged. No stale status claims.
- Controlled staging and separate release/activation decision; never reset production DB. Backup/restore and no ongoing match before deployment; rollback application safely.

## UI
- At 390, 768, 1440 CSS px: no horizontal scroll, clipping, overlapping toast on primary controls, unreadable text, inconsistent active states. Vietnamese long labels, zoom, reduced motion, keyboard/focus and target sizes.
- Preview synthetic data only. For integrated work exercise actual room create/join, ready, start, role/action, night/day, vote, coordinator confirmation, reconnect, chat, endgame and replay. Confirm frontend is projection-only and no private information hidden by CSS alone.
- Original/authorized visual assets; no reuse of third-party proprietary game interface or assets without permission.

## Backend release
- Keep 16 default legacy, 24 gated release, existing release IDs and old archives/XP classification stable. Unknown/pending config fail closed. No DEV archive earns official XP.
- CORE-01AL: new 5 candidate scopes must meet 13 release version / 29 deck batch with SQLite+PG and all 13 Chromium journeys, privacy, restart/replay, idempotency, backward compatibility. Existing failing CORE01T must pass with intended safety semantics preserved, not weakened.
- CORE-01AM: 11 exact candidates are DEV until AL passes; require complete 40 set acceptance before changing runtime admission. No FULL ZIP. New role completeness claims require their own evidence; do not infer from deck success.
