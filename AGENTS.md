# Wolvesville — shared operating instructions

Applies to Codex, Anti/Antigravity (if used), and all sub-agents. GitHub is the single source of truth. The project is the owner's own Vietnamese social-deduction game; use original/licensed design assets and do not reproduce another game's proprietary presentation.

## Start every task
1. Read this file, `docs/coordination/PROJECT_STATE.md`, `docs/coordination/TASK_BOARD.md` and only the task-specific sources. Check actual default branch HEAD, open PRs, CI and task ownership; records are dated snapshots, not live authority.
2. Claim the task in a GitHub issue/PR and record the branch, base SHA, file allowlist, acceptance criteria. If another agent has claimed overlapping files, coordinate before editing. One agent per branch; sub-agents may read/review or edit disjoint files.
3. Work in a separate branch/worktree. Never force-push, change `main` directly, delete historical evidence, reset a DB, or deploy production without a separate reviewed release decision. No credentials, .env, local DBs, full ZIPs, generated dist or node_modules in Git.
4. Use minimal diffs. Preserve existing role data, 97 IDs, historical rules/decisions, locked rule semantics, release IDs, API/WS contracts and account data unless a specifically approved task changes one. The owner mandate dated 2026-12-30 authorizes autonomous source-grounded implementation, engineering decisions and scoped DEV experimentation. Follow `docs/coordination/RULE_DEVELOPMENT_MANDATE.md`; do not contradict confirmed laws or silently promote an unresolved/candidate gameplay policy to official rules.
5. Test fresh evidence on the exact resulting commit; report PASS/FAIL/SKIP/NOT RUN honestly. Failure is a blocker, not a reason to disable or weaken tests. Update only task-specific handover/board entries; coexist with other agents' updates.

## Ownership boundaries
- Codex/backend: `backend/`, `shared/`, `scripts/`, release/DB/rules tests and CI when declared in task. Role completion is delegated under WV-CORE-ROLE-001 (#8); source-grounded audit first, then independent small work packages. Normal release admission and XP remain server authoritative.
- Anti/UI: `frontend/` visual assets and UI tests only, with explicit file ownership. Start standalone UI V2 prototype, then integrate through a narrow view layer. No edits to authorization, role selection, game rules, hidden data, release settings or backend without a cross-team task.
- Integration/review: coordinate contracts, reconcile branches, verify full regression; request review and CI before merging. No production deploy by default. Owner can override non-safety planning preferences, not the requirement for accurate evidence.

## Security and release invariants
- Never expose private role/action data or infer hidden state in frontend; backend viewer projection/ACL is authoritative.
- Default Normal retains 16 legacy combinations; 24 is the latest gated release scope only when its eight approved release versions are activated. 29/40 are unapproved pending acceptance; QA/DEV excluded from production and official XP.
- Preserve the active ruleset v1.3.3; v1.3.4 candidate is not active. No certification from DEV-only tests.
- Avoid irreversible changes, costs, deployment, or access changes without owner decision; no secrets in chat, logs or commits.
- Read `docs/coordination/ACCEPTANCE_CRITERIA.md` and `HANDOVER.md` before opening a PR.
