# CORE-93-SEAL-01 · targeted lock dependency

**SOURCE** · data/character.json #93 removes the selected player's skills that night. VH08 puts dependencies first, VH10 cancels pending work under a lock. F14 concerns public chat only and does not override the vote or night lock. No preview rule is enabled.

**DERIVED** · On 4b3fc9a, seal, silence and sedative all have priority 8. Lexical ordering let the targeted action finish before the seal. In the two existing non-QA-profile final pack rosters [74,84,93,94] and [74,84,87,93,94], the unconverted exile has at most one seal and its target has at most one affected action. Move just that tied pending action immediately after the seal. A blanket numeric priority change would also reorder unrelated actors. A pairwise sort comparator could be non-transitive. Preserve PH-02, other ties and older rulesets. Existing validation rejects post-conversion seal. EngineService still owns lock rechecks, cancellation, private events and resource accounting.

**Tests** · Build and run `node --test tests/core-93-seal.test.mjs`. Seven failures and one archived control pass on base. Eight passes after the fix. Both arrivals, restored SQLite queues, duplicate seal, invalid targets and phases, private cancellation, public mute and vote block, no debit, next-night reuse, unrelated actor and replay. No new deck admission or universal ordering claim.

**Rollback** · Revert this batch before rollout. No schema, stored event or replay migration. Avoid switching code during an unresolved night.
