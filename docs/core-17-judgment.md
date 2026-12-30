# WV-CORE-17-JUDGMENT-01

Issue #8 · base `4b3fc9a` · branch `fix/core-17-judgment` · integration tests only

## Rule and implementation

- **SOURCE** — [Nữ Tu Huyết Thệ #17](../data/character.json) can judge one other living player once during the day. A village target permanently mutes #17. A wolf target permanently loses its abilities. [VH57](../data/rules/official_merged_118.json) limits this mute to public chat. [VIS-02](../reference/VH01_VH85_original_source_reference.md#L1097) requires public disclosure of both true roles on judgment.
- **DERIVED** — In the existing v1.3.3 integration roster `[17,25,76]`, reuse the permanent mute and chat checks already used in `[17,25,74]`. Validate the roster's ability to handle both outcomes before consulting the selected player's faction. The existing resolver determines the outcome, consumes one use, and issues one public event. A generic rejection only on a villager would still reveal the faction through acceptance.
- No new composition, priority change, release, candidate, database, or client contract. Archived v1.3.1 and v1.3.2 scopes remain unchanged. Other #17 skills, third-party judgment, match closure and Normal certification are outside this patch.

## Reproduction

On `4b3fc9a`, the HTTP test against #25 returned `RULE_UNRESOLVED` before consuming a use. Against #76 it succeeded. Prior S13-07 and S14 #17 tests used distinct rosters and both passed.

```sh
npm run verify:source
npm run build
node --test tests/core-17-judgment.test.mjs
WV_ARCHIVED_RULE_REGRESSION=1 node --test tests/sprint13-character-implementation.test.mjs tests/sprint14-batch01.test.mjs
```

The new tests cover the version boundary and both targets over real HTTP and file-backed SQLite, with restarts before and after resolution. They check phase, self-target rejection, private receipts and projections, retry, the public reveal, resource exhaustion, lock enforcement, public mute, voting and replay for each participant. Local checks passed for all three new tests and all 27 archived S13 and S14 tests. CI and additional environment results are tracked in #8.

## Rollback

Allow any pending test judgment in the mixed roster to resolve, then revert this change as a unit. Keep the existing event history. No migration or configuration change is needed. Reverting restores the original faction leak, so keep the affected test scenario isolated.
