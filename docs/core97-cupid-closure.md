# #8 · CORE97-CUPID-01 · LIFE-02 pair closure

Base `4b3fc9a30882a9ce262f37ff8d2350afdf342ddb`, branch `fix/core-cupid-once`.
This change is limited to the existing LIFE-02 resolver for Cupid (#27).
It grants no new roster, action, release or ruleset permissions.

## Rule and implementation

- **SOURCE** — `data/character.json` #27 changes the surviving Cupid to a
  villager when both partners die. In `data/rules/official_merged_118.json`,
  VH65 permits protection against linked death, LIFE-02 excludes #97
  hibernation from true death, and VH03 requires causal closure before victory.
  Q13-05 counts hibernators and VH26 counts prolonged players (#51) toward
  their faction. The existing scoped WV-CUPID-WIN-DEAD-01 outcome for a dead
  Cupid and a surviving pair is unchanged.
- **DERIVED** — Recheck the link after the recursive partner death. Only its
  active-to-inactive transition can produce a villager status and private event.
  Deduplicating the message alone would leave duplicate status IDs in state.
  Use the same faction membership predicate as victory. Waiting for Cupid to
  wake would leave a stale win link during winner evaluation. Conversion
  preserves #27, life state, charges, wake and prolongation deadlines, and
  chat and action restrictions.

## Regression evidence

On the unmodified engine, both day and night recursive deaths wrote two
identical villager statuses. In the SQLite server case, #97 seeded Cupid and
#8 attacked Cupid. Hanging #25 killed partner #64, but the sleeping Cupid
retained faction `phe3`. The test now requires exactly one private conversion,
no early wake, verified replay after restart and village victory for #27 and
#97 after #8 is hanged. The server harness retries submissions and sends
the attack before pairing and seed placement.

Run the scoped checks from the repository root.

```sh
npm run verify:source
npm run build
node --test --test-name-pattern='CORE97|CORE01K Cupid Normal' tests/core97-cupid-closure.test.mjs tests/full50-universal-normal.test.mjs
```

The seven resolver cases cover both first victims in both phases, self-pair
death, seeded partner survival and prolonged Cupid expiry. Four HTTP/SQLite
cases include the existing guard and snow interactions. This is DEV evidence.
PostgreSQL, Chromium and release acceptance are outside these checks.

## Rollback

Revert this commit on the development branch before integration or release.
There is no database migration, archive rewrite or retroactive correction.
Previously committed duplicate records are preserved.
