# WV-CORE-ROLE-001 · baseline review

Scope is main 4b3fc9a30882a9ce262f37ff8d2350afdf342ddb. See [97 roles and 118-rule reverse index](MATRIX.md) and [executed cases by role](EXECUTED.md). No role gets a new FULL or CERTIFIED rating here. Existing certificates and saved games remain unchanged.

## Reproduce

Run from the repository root with dependencies installed. The script temporarily observes registration in a standalone process using the real SQLite archive factory with fixtures off. It restores the prototype before reading source records. It never starts a match or enables a release.

```sh
npm run verify:source
npm run build
node docs/core-97-audit/audit.mjs | diff -u docs/core-97-audit/MATRIX.md -
node docs/core-97-audit/audit.mjs --json > /tmp/core97.json
```

The JSON export retains each original skill excerpt, activation, invalidation, resources, effect, visibility, victory and historical gaps, plus current adapter phase, priority, target policy, usage limit, rule ID, module and literal test references. Module names resolve under backend/src/official, tests under tests/. Blank charge metadata requires checking adapter validation and persisted effects. Source fields can be generic. A historical blocker is a review lead only. Dependencies in the tracker are related roles, not a precedence graph.

* **EXECUTABLE/PARTIAL** means the registry resolves at least one associated adapter for 1.3.3. A pack bite or single branch does not establish every effect of a composite entry. The #19 accept and decline adapters are responses by the recipient.
* **HELPER/PARTIAL** covers passives, chat, and scoped QA, including #3's observed aura, #20 inspection injury and #28 actual hanging. None of these three has its own action adapter. #3 category scanning and #20 shot injury remain unverified.
* **UNMAPPED** means no direct handler or identified helper for this entry. There are 38 whole roles in this group. For other roles check individual gaps such as #5 justice, #17 blessing, #33 illusion, #78 new moon and the non-ballot contracts of #19.
* 145 rows include 54 unsplit descriptions. A literal reference is a search pointer, possibly setup or a negative test. 207 inherited specs, 52 historical atomic branches and earlier browser reports are separate from executed assertions. Dynamic names, indirect fixture use and assertions on individual effects require further review. No exact end-to-end acceptance is inferred for uncovered branches.

## Authority and outstanding boundaries

SOURCE compares character data with the frontend copy, all 118 merged records with OWNER_DECISIONS_MASTER and skill test IDs with tests_207. 101 rules have direct skill references. The remaining 17 include lifecycle, visibility, AFK, room and closure requirements. P05, V02 and W04 are legacy anchors outside the merged ID list. See reference/official_rule_sources_v1_3_1 and docs/SOURCE_ACTION_RESOLUTION_PIPELINE.md for historical context.

Apply the effective registry supplements with their pinned versions. S11 vote rules cover invalidation, ties and closure. S15-OWNER-SEER-01 supersedes the #25 role text for modern games, returning private aura only. #74 returns exact role. QD-01 requires a countable current villager and includes dead teammates, QD-02 governs #33 invalid revenge, QD-03 covers #88 mark expiry. VH03 requires closure before co-winners. Never recalculate legacy archives using current rules.

The export checks 25 prior owner choices against their decision files and 48 Full50 choices against the master. Two clarifications govern failed #26 revivals and faction changes during pack selection. BB-REP-NEW-01 supersedes BB-PENDING-02 for representation. New Full50 cult revival choices supersede DC-CULT-REVIVAL-01 only in their scope. DELEGATED DEV includes five director decisions. Owner and DEV links are context for review, never activation instructions. The 1.3.4 preview remains inactive. UNRESOLVED examples include how #33 consumes illusion before a scan versus automatically on inspection and which category #3 returns for multi-function roles. Keep these outside Normal.

## DERIVED engineering priorities

| Domain | Existing path or fixture | Required check |
|---|---|---|
| Validation and ordering | engine/validate, queue, service | PH-01 preserves accepted work after actor death. VH08 checks dependencies before skill priority, valid activation and pre-pinned ties. Current lexical fallback cannot establish a universal order. In the final pack, #93 seal can sort after its target #84 or #87 at 8. Test both arrivals and unspent use. |
| Locks, maintenance, traps | s13-mechanics, engineer-trap, wv-core01m-native.test.mjs lines 198–207 and 399–431 | #11 at 6 precedes #50 at 8 or #76 at 9, guard at 30, scan at 100 and bite at 150. Do not treat maintenance as damage protection. #17 on [17,25,76] rejects villager submission but accepts wolf, revealing alignment before judgment. |
| Information and ACL | inspection-rules, engine/visibility, game/coordinator | Private scan must not shift visible event positions or replay counts. Reproduced a skipped ordinal for observer #74 in [25,50,74]. DC-INSPECTION-ORDER-01 stays candidate. Preserve VH84 and Q13-06/11 by result type. |
| Damage and protection | protection-consumption, deep-redirect, defense-interactions, wv-core01m-native.test.mjs lines 77–93 | SK-04 earliest eligible layer, VH56 no redirect loop, #63 spends on success. Test piercing separately from SK-06 trap retaliation. |
| Life and links | preliminary-death, life02, bell-rules, full50-universal-normal.test.mjs | Q13-12 rescue before seed, Q13-07 prolong before seed. Recursive pair deaths duplicate #27 conversion in [8,25,27,64,97]. Check counted hibernating Cupid and delayed #64 observations. |
| Vote, pack, victory | final-pack, swap-rules, victory-resolver, wv-core01m-native.test.mjs lines 68–76 and 103 | PH-02 cancellation first, #37 swap once, #55 absorption and #28 actual hanging distinct. Check changes of side, chat membership and victory only after effects settle. |

The 40 exact compositions in the export separate 16 defaults, 8 gated releases, 5 pending additions from #2 (5c6a33a) and 11 DEV cases from #4 (213164e). #5 admission stays separate. See issue #8 and individual PRs for post-baseline fixes and execution results. Outstanding work includes exhaustive semantic review of composite branches, permutations and role-specific browser, persistence and privacy evidence.
