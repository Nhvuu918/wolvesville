# Roadmap — parallel delivery, gated integration

## Phase 0 — coordination / baseline
Shared operating rules, scoped work items, ownership and acceptance. Verify GitHub head/CI, keep branch history. A docs-only PR does not alter runtime.

## Phase 1 — backend safety
1. Review CORE-01AN (#5), re-run CI if base/head changes. Confirm the eight certified versions and strict rejection of all pending entries from cloud, admission and XP. Review/merge only in development/release-safe workflow; no production activation.
2. Integrate its protection into CORE-01AL without treating pending proposals as certified. Investigate the failed CORE01T test; preserve it. A candidate test harness must prove pending combinations separately from production activation.
3. Require explicit evidence gate for all 13 release versions (SQLite, PG, 13 Chromium journeys, old scopes, privacy, XP, replay/restart, unknown fail-closed). Only then authorize 29 release scope.
4. Use #4 DEV evidence for #3 after AL closure; regenerate tests for current source and certify 11 exact new compositions. No automatic 40 activation.

## Phase 2 — UI V2 (in parallel)
Original Vietnamese dark-fantasy visual identity, scene-first hierarchy, match HUD and mobile layout. Begin with isolated standalone mock/prototype (synthetic data; no backend changes), approve visual direction, then migrate lobby/match components incrementally on a feature branch. Keep old UI usable, existing IDs/WS/API/ACL intact. No new dependencies unless justified and reviewed. Avoid unlicensed art or copying a commercial game's UI.

## Phase 3 — integrated experience
Landing/auth/lobby → room/deck/ready → night/day/vote/confirmation → results/history. Responsive 390/768/1440 and keyboard acceptance, reduced motion and notification dedup, true multiplayer with isolated test accounts.

## Phase 4 — Normal expansion to 40
Contingent on Phase 1 gates and current-source evidence. Cross-team UI must correctly communicate admitted/DEV/unverified compositions without opening unavailable actions.

## Phase 5+ — role completion and social
Exact role contracts + golden fixtures + server-side privacy; grow accomplishments one certified domain at a time. Replay, profile, achievements, group ACL, AI source retrieval, performance and production recovery each require their own acceptance. No competitive or public rollout until current requirements are met.

## Integration principle
Frontend and backend can advance simultaneously; do not mix UI redesign with release registry changes in one PR. Merge only scoped, reviewed, green commits; staging first, production separate.
