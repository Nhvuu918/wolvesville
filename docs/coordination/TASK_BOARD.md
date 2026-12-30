# Shared task board

Proposed ownership, not running agents. Claim via issue/PR comment before work; update only own row and include branch/base SHA. A role label is not a real assignment. The owner may reprioritize. Initial snapshot: 2026-12-29.

| ID | Owner | Status | Scope / acceptance |
|---|---|---|---|
| WV-COORD-001 | Master | In review | Coordination docs only; no runtime/CI/deploy changes. |
| WV-CORE-AN | Codex backend | Ready for review | Existing draft #5; review diff/CI, verify current base and fail-closed production, admission, XP. Do not auto-merge. |
| WV-CORE-AL | Codex backend | Blocked by AN and failed CI | Existing #2; diagnose CORE01T; strict separate candidate vs certified boundary; 13 release journeys and PG/SQLite gates; do not weaken tests or activate. |
| WV-CORE-AM | Codex QA | DEV evidence only; blocked by AL | Existing #4 / #3; preserve 18 DEV journeys, certify exact new scope after AL; no production promotion from DEV results. |
| WV-CORE-ROLE-001 | Codex rules/engine | Authorized; read-only audit ready | [#8](https://github.com/Nhvuu918/wolvesville/issues/8): audit all 97 roles against original descriptions, active/owner decisions, priority/dependencies, runtime, tests; then implement independent source-grounded batches per RULE_DEVELOPMENT_MANDATE.md. Keep candidate work outside production; coordinate overlapping release files. |
| WV-UI-001 | Anti/UI | Ready to claim | Isolated UI V2 concept. Write only a new `frontend/ui-v2-preview/` subtree (no existing runtime file changes). Synthetic demo data, original visual design and responsive match/lobby concept, screenshots at 390/768/1440. |
| WV-UI-002 | Anti/UI | Blocked by UI-001 review | Integrate approved layout incrementally through frontend adapter, map existing DOM/ARIA/contract hooks; no server changes. |
| WV-QA-001 | QA/review agent | Ready to claim | Fresh baseline screenshots and walkthrough of existing UI; inventory actual DOM IDs, route/phase states, keyboard and overflow; no source changes except distinct evidence. |
| WV-OPS-001 | Master/ops | Requires deployment context | Confirm staging URL, current approved release config, backup/restore proof, actual health/ready and no active match before any deploy. No credentials in Git/chat. |

## Claim template
```
Task:
Agent/tool:
Branch:
Base SHA:
Write scope (paths):
Acceptance:
Dependencies / blockers:
Next handover:
```

Branch naming: `feat/ui-v2-<task>`, `fix/core-<task>`, `test/<task>`, `docs/<task>`. Existing release/test branches remain unchanged. Avoid duplicate work; if branch already claimed, ask master to delegate review instead. Never put two writers on the same branch.
