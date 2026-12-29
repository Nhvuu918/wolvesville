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
Read AGENTS.md and docs/coordination before acting. Claim WV-CORE-AN, inspect PR #5 and main head, verify the exact diff and CI. Preserve 16 default / 24 gated scope, pending proposals rejected in config/admission/XP. Report blockers and review; do not merge or activate production. Then coordinate WV-CORE-AL with master; investigate CORE01T failure without altering its safety expectation and require all acceptance gates. Keep changes separate from UI.
```
