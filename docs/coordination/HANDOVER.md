# Agent handover template

Initial coordination snapshot 2026-12-29: no new runtime changes, no deployment, no active external agent. See PROJECT_STATE and TASK_BOARD for the baseline. External Anti/Antigravity must independently open this GitHub repo; ChatGPT cannot assume access to or start that external tool.

## Every handover
- Task/issue/PR:
- Agent and branch / base SHA:
- Latest commit SHA:
- Changed paths (and ownership release):
- Scope completed:
- Evidence commands, links, exact commit and PASS/FAIL/SKIP/NOT RUN:
- Known defects and unresolved decisions:
- Next task / blocked dependencies:
- Contract/API changes (normally none):
- Deployment performed? (default NO):
- Data/secret changes? (default NO):

## Prompt for Anti/UI agent (copy into that tool)
```
Repository: https://github.com/Nhvuu918/wolvesville
Read AGENTS.md and docs/coordination/{PROJECT_STATE,TASK_BOARD,DESIGN_SYSTEM,ACCEPTANCE_CRITERIA,HANDOVER}.md from the coordination PR/branch if not yet merged. Claim WV-UI-001 before coding. Work in your own feature branch based on the verified common baseline. Only add files under frontend/ui-v2-preview/; do not modify existing app, CSS, rules, contracts, DB or main. Deliver an original Vietnamese dark-fantasy lobby/match prototype with synthetic state, accessible responsive layout, and documented decisions plus 390/768/1440 screenshots. Open a draft PR and report changed files and tests. Do not deploy, merge, enable QA in production, or reuse proprietary art. Coordinate with the master before integrating into the real UI.
```

## Prompt for Codex backend agent
```
Repository: https://github.com/Nhvuu918/wolvesville
Read AGENTS.md, docs/coordination/RULE_DEVELOPMENT_MANDATE.md, TASK_BOARD and ACCEPTANCE_CRITERIA from PR #6 / branch docs/agent-coordination-v1 before acting. Claim #8 WV-CORE-ROLE-001 and audit all 97 character descriptions, confirmed owner decisions, priority/dependency and runtime/test evidence. You have owner-authorized autonomy to implement skills, shared mechanics, edge cases and tests without asking about each engineering detail, preserving all confirmed rules, IDs, semantics, ruleset versions and historical archives. Use sub-agents if supported, each with disjoint files; initial audit read-only. For ambiguous new gameplay policy, document the decision, test in isolated DEV, continue unrelated work; never promote it as confirmed law. Work through small draft PRs. Preserve #5 admission safety first, then #2 acceptance and #4 DEV scope; no overlap, no production activation or deployment, no FULL ZIP. Report actual evidence and update #8. UI agent owns #7 separately.
```
