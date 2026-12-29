# Game UI V2 — proposed visual direction

Design intent: a recognizable original Vietnamese social-deduction world, cinematic and legible, not a reproduction of a commercial game's interface. Preserve owner-approved gameplay and original/licensed source art; create fresh visual assets with clear provenance. This is a proposal to validate with the owner, not a finished redesign.

## Layout and hierarchy
- Landing: one atmospheric village image and one primary action. Minimize redundant badges, captions and headings.
- Lobby: compact account/navigation, room list and prominent create/join; show meaningful room state and roster without exposing private roles.
- Match: central council scene/player seats, primary phase + actionable decision, compact own-role panel; chat/event feed in a separate collapsible region. Current actionable target and confirmation always visible.
- Moderator: aggregate readiness only. No disclosure of who performed private actions. Use fixed, clearly titled control affordances and avoid competing buttons.
- Mobile: a single main scene, compact sticky phase/primary action, bottom sheets for role/chat/history, 44px minimum interactive target; no horizontal overflow, no auto-occluding toast stack.
- Endgame: results from authorized server response only; clear win/loss/faction and next meaningful action.

## Proposed token palette
- Deep ink #0B1120; surface #131E31; raised #1A2940
- Moonlight text #EDF1F7; muted #A8B5C8
- Warm brass accent #D5AE68; cool moon #8EB6E8
- Success #66C9A3; danger #E88B89; warning #E9C46A
- Spacing rhythm 4 / 8 / 12 / 16 / 24 / 32; content max width based on viewport.
- Vietnamese-readable interface typeface (existing Be Vietnam Pro where available; system fallback); atmospheric serif only for selected display headings. Verify contrast, long Vietnamese labels, 200% zoom and reduced motion.
- Media: original painted scene art, restrained background motion. Reuse only project-owned/licensed assets, track provenance. Clear loading, offline, reconnect and pending/blocked states. Do not use decorative icons instead of accessible labels.

## Functional contract
Decorative V2 rendering is not the game engine. No new client-derived private state or role inference. All enabled/disabled actions, target validity, role, phase, results and readiness must be derived from authorized server data. Never bypass admission. Toasts should group duplicates and avoid covering primary actions; keep accessible live regions. Support sound and reduced-motion preference.

## Prototype deliverable UI-001
Standalone synthetic lobby and match views; no API calls, no backend writes, no live players. Demonstrate day/night, vote, action, waiting and moderator aggregate readiness states. Capture 390px, 768px and 1440px views and get visual feedback before production integration. Do not connect the prototype to live data or modify the existing app shell.
