# CORE-FLAG-CLOSURE-01 · close a carried vote gate on verified night victory

## Reproduction

At 4b3fc9a, start the existing DEV roster [8,25,63,74]. Skip night one, hang #25 and start night two. #63 redirects the attack from #74 to #8 while #8 attacks #74. The village wins, including the dead teammate. Every viewer sees the correct winners and phase GAME_COMPLETED alongside a stale CONTINUE status from round one. The same bug affects the Knight after hanging #25 then killing #63 in [8,25,63].

## Scope and decision

SOURCE · VH03 requires closure before final victory. Character #8 and QD-01 supply the winner predicates. Character #63 and VH61 govern the transfer. This change preserves those predicates, the existing charge rules and the event audience.

DERIVED · Only the approved NIGHT_FINALIZE → GAME_COMPLETED transition in engine/state.ts replaces a previous CONTINUE with GAME_COMPLETED and the current round. The service still verifies victory before transition and its classifier result takes precedence where supplied. No gate is created for a game that never had one. The committed SQLite snapshot and its replay now match the public terminal state. Hiding a stale value only in the view would leave inconsistent stored state.

KB-06 caught a source inventory mismatch in the first implementation. The final diff preserves engine/service.ts byte for byte and leaves the inventory untouched. A separate transition test checks earlier rulesets, daytime closure, other gate states and immutable input.

## Verification

Three of the four SQLite tests failed before the fix. The control has no prior gate. The new cases check both arrival orders, the direct solo victory, winner membership, all player views, successful charge count, retries before and after closure, and SQLite reopen with verified replay. Run from the repository root.

```sh
npm run verify:source
npm run build
WV_ARCHIVED_RULE_REGRESSION=1 node --test tests/core-flag-closure.test.mjs tests/rule-knowledge.test.mjs
WV_ARCHIVED_RULE_REGRESSION=1 node --test --test-name-pattern='CORE01N flag|S15 deep #63|S15 deep #85|CORE01Z Knight|CORE01AA Knight' tests/wv-core01m-native.test.mjs tests/sprint15-deep.test.mjs
```

The new tests isolate DEV room creation and restore the outer flags before resolving the final night. No changes to release gates, earlier archives, UI or production. Revert the complete PR to roll back. This is scoped regression evidence only.
