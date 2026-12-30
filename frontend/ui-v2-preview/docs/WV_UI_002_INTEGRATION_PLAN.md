# WV-UI-002 — Kế hoạch tích hợp tăng dần (Preparation Blueprint · Issue #10)

> **Trạng thái**: **BLOCKED** — Chưa sửa `frontend/` production, backend, API/WS, DB hoặc admission. Chỉ mở khóa nhánh `feat/ui-v2-integration` sau khi:
> 1. Codex Master re-review **PR #9** (`WV-UI-001R`) → duyệt kỹ thuật.
> 2. Chủ dự án phê duyệt hướng thẩm mỹ từ 24 ảnh chụp.
> 3. CI xanh trên commit cuối & PR #9 được hợp nhất.

Tài liệu này được lập từ đối chiếu **chỉ đọc** trên nhánh nền `main` (`4b3fc9a30882a9ce262f37ff8d2350afdf342ddb`) và các Draft PR đang mở của Codex (đặc biệt **PR #14** `fix/core-inspection-privacy` và **PR #17** `fix/core-victory-closure`).

---

## 1. Kiểm kê giao tiếp thực tế (API, WebSocket & Modules)

### Backend modules trọng yếu (chỉ đọc)
- `backend/src/multiplayer/server.ts` — HTTP API + WebSocket fan-out.
- `backend/src/game/night-readiness.ts` — `nightReadiness()`, `nightPhaseId()`, `jailShotCapability()`.
- `backend/src/game/experience.ts` — `publicVoting()`, `phaseTiming()`, `ownVoteJournal()`, `moderatorProgress()`, `journalSummaries()`.
- `backend/src/game/result-summary.ts` — `completedWinnerGroups()` (`WinnerGroup`: `'village' | 'wolves' | 'cult' | 'couple' | 'independent' | 'other'`).
- `backend/src/official/public-chat-access.ts` — `requestedChatChannel()`, `publicChatEnabled()`, `publicChatMember()`, `publicChatView()`.
- `shared/contracts/index.ts` — `Phase`, `LifeState`, `Visibility`, `ActionStatus`, `GameState`, `EngineEvent`.

### HTTP Routes hiện dùng bởi `frontend/integration.js`
- Auth & Profile: `/api/auth/{demo,login,logout,me,register}`, `/api/profile/me`, `/api/social/{media,profile,progression}`.
- Rooms: `/api/rooms`, `/api/rooms/${id}`, `/api/rooms/${id}/join`, `/api/rooms/${id}/game`.
- Games: `/api/games/${gid}`, `/api/games/${gid}/${command}`, `/api/games/${gid}/chat`, `/api/games/${gid}/event`, `/api/games/${gid}/journal`, `/api/games/${gid}/night-confirm`.

### WebSocket Event Types (`backend/src/multiplayer/server.ts`)
- Connection & Auth: `connected`, `auth.ok`, `pong`, `error`, `unsubscribed`.
- Room & Account: `account.room_changed`, `room.snapshot`, `room.access_revoked`, `profile.updated`, `social.updated`.
- Game Match: `game.created`, `game.snapshot`, `game.events`, `game.action_accepted`, `game.chat_accepted`, `game.ready_notice`, `game.skill_feedback`, `game.access_revoked`, `game.unsubscribed`.

---

## 2. Ánh xạ View Adapter (`UI V2 ← Projection chính thức`)

Nguyên tắc bắt buộc: **adapter thuần chiếu (projection-only)**. Mọi trường thiếu / `undefined` / không rõ đều **bị ẩn hoặc fallback an toàn**, tuyệt đối không lấy từ mock fixture hay suy diễn từ CSS/client state.

| Thành phần UI V2 | Nguồn Projection / Control thực tế | Quy tắc fail-closed & ghi chú đặc biệt |
| --- | --- | --- |
| Landing / Auth | `frontend/integration.js` (luồng auth/demo hiện có) | Không thay đổi cookie/token/redirect |
| Lobby Room Card | `/api/rooms` + `room.snapshot` | Giữ nguyên trạng thái admission `16` mặc định / `24` gated; unknown/pending fail-closed |
| Match Top Bar / Phase Crest | `game.snapshot` + `phaseTiming()` | Mặc định `MANUAL_PHASE_NO_DEADLINE` (`deadlineAt === null` → ẩn countdown, vòng tĩnh) |
| Seat Ring / Grid (`4–12+`) | `participants[]` (`playerId`, `seatNo`, `online`, `publicReportedDead`) | `4–8` ghế dùng orbital ring; `>8` hoặc `<=760px` dùng grid fallback; không gắn vai bí mật ghế khác |
| Own Role Card | Viewer-authorized `own` role/life/capabilities | Không suy đoán từ `publicReportedDead` hoặc CSS |
| Action Dock & Targets | `ownCapabilities` + `jailShotCapability` + `game.action_accepted` | Gửi qua `/api/games/${gid}/${command}` hoặc `night-confirm`; giữ nguyên `idempotencyKey` |
| Moderator Block | `moderatorProgress()` (`{ phaseId, allReceived, command }`) | **Chỉ** render boolean `allReceived` và lệnh hợp lệ; **cấm** đếm tổng/số ghế chờ/danh tính |
| Coordinator Own Slot | `nightReadiness().own` + `pendingSkills` | Hiển thị **tách biệt** khỏi bảng điều phối nếu Quản trò đồng thời giữ ghế |
| Tab `Chat` | `publicChatView(s, playerId)` (`{ enabled, canSend, muted }`) + `chat` API | Không suy đoán đóng/mở theo ngày/đêm/còn sống; giữ nguyên `GROUP`/`JAIL`/`MEDIUM` hiện có |
| Tab `Nhật ký` | `journalSummaries().summaries` (`ROOM_PUBLIC`) | Tuyệt đối không chèn mục tiêu kỹ năng hoặc phiếu riêng |
| Tab `Riêng` | `journalSummaries().privateResults` + `ownVoteJournal()` + `game.skill_feedback` | Scoped theo `viewerId:gameId`; **xóa sạch** khi đổi phiên / nhận `game.access_revoked` |
| Vote Pips & Blank Count | `publicVoting()` (`DECLARED_ORDINARY_V1`: `targets`, `blankCount`, `totalDeclared`) | Ẩn hoàn toàn khi `publicVoting === undefined` |
| Notification Pill & Drawer | Dedup key + `scope` (`ROOM_PUBLIC` vs `viewerId`) | Tối đa 1 pill hiển thị ở vùng an toàn, không đè CTA; không lộ `PLAYER_PRIVATE` qua alert chung |
| Endgame | `completedWinnerGroups(state, roleName)` (`WinnerGroup[]`) + `state.winnerIds` | Nhóm đúng theo `village/wolves/cult/couple/independent/other`; **không** suy từ ghế đang sống |
| **Lưu ý PR #14 (Codex)** | `eventId` là giá trị riêng của từng người xem, hỗ trợ `AUTHORIZED_VIEW` | **Không** dùng `eventId` làm khóa dedup toàn phòng; tải lại luồng sự kiện khi đổi phiên bản/view |

---

## 3. Các điểm tích hợp dự kiến (Allowlist đề xuất cho `WV-UI-002`)

Khi được mở khóa trên nhánh mới `feat/ui-v2-integration`:
- Thêm feature flag **mặc định tắt** (ví dụ query `?ui=v2` hoặc opt-in setting phía client, mặc định **V1**).
- Tạo adapter cô lập mới (ví dụ `frontend/ui-v2/adapter.js` + CSS riêng có tiền tố `.wv2-*` để không va chạm `style.css` / `immersive.css`).
- Không sửa `frontend/integration.js` ở phần auth/API/WS nếu có thể đọc qua subscriber/state hook tối thiểu; mọi thay đổi điểm nối nhỏ trong `frontend/index.html` / `integration.js` cần **chốt allowlist** trên Issue #10 trước khi sửa.
- Giữ nguyên `105/107` tệp frontend đã duyệt để `npm run verify:source` luôn **PASS**.

---

## 4. Ma trận kiểm thử đa phiên (Multi-Session Test Matrix)

| Hồ sơ phiên | Kịch bản chính cần kiểm chứng | Điều kiện PASS bắt buộc |
| --- | --- | --- |
| **Player A (Alive)** | Đêm chọn mục tiêu → confirm → `Riêng` → `Nhật ký` → `Chat` | Thấy biên nhận riêng của A; không thấy trong `ROOM_PUBLIC`; không mất draft chat khi nhận `game.events` |
| **Player B (Alive)** | Đồng thời mở cùng phòng, đổi tab `Riêng` & drawer thông báo | Tuyệt đối không thấy mục tiêu, biên nhận, hoặc thông báo riêng của A |
| **Muted Player** | `publicChatView.muted === true` | Khóa gửi kênh `PUBLIC`, vẫn giữ quyền hợp lệ khác (không tự suy đoán khóa kênh nhóm/JAIL nếu server cho phép) |
| **Pending Death / Eliminated** | Chưa công bố chết vs đã `publicReportedDead` | Không lộ `PENDING_DEATH` qua thay đổi nút chat trước khi công bố; sau công bố hiển thị read-only theo ACL |
| **Spectator / Unauthorized** | Truy cập phòng hoặc nhận `game.access_revoked` | Xóa sạch `PLAYER_PRIVATE` khỏi DOM và state trong bộ nhớ; chặn gửi thao tác |
| **Coordinator-only** | `moderatorProgress()` với `allReceived: false/true` | Chỉ thấy cờ boolean & `command` được phép; không thấy số đếm hay danh tính hành động riêng |
| **Coordinator + Player Seat** | Vừa giữ ghế hợp lệ vừa điều phối | Quyền ghế cá nhân tách rõ khỏi bảng điều phối, không trộn state |

---

## 5. Kịch bản Reconnect, Stale State & Race Conditions

1. **Out-of-order WS snapshot / event**: Gắn `revision` (concurrency revision giữ nguyên theo lưu ý PR #14) — bỏ qua snapshot có `revision` cũ hơn bản đã render; khi nhận `AUTHORIZED_VIEW` / đổi phiên bản, tải lại stream từ `/api/games/${gid}/journal` và `/api/games/${gid}/event`.
2. **Duplicate click / Retry khi mất mạng**: Khóa nút trong lúc gửi, giữ `idempotencyKey` nhất quán, chỉ chuyển sang `Đã ghi nhận` sau khi server trả `game.action_accepted` / HTTP 2xx — không tự ghi optimistic private receipt giả.
3. **Đổi pha khi đang gõ chat hoặc đang chọn ghế**: Xóa selection cũ khi `phaseId` thay đổi; bảo toàn draft chat nếu `publicChat.canSend` vẫn `true` (hiển thị banner cảnh báo nếu bị khóa giữa chừng thay vì xóa mất chữ vừa gõ).
4. **Reconnect sau khi bị loại / bị cấm ngôn / kết thúc**: Khi WS nối lại, reset tạm toast cũ, đồng bộ lại `publicChatView`, `publicVoting`, `officialOutcome` từ snapshot mới nhất của server.
5. **Chuyển đổi V2 ↔ V1 mid-match**: Tắt opt-in flag phải lập tức trả lại V1 nguyên vẹn mà không mất session hay dữ liệu phòng.
6. **Quyền xem replay & sự kiện riêng (PR #14)**: Không hiển thị tổng replay hay vị trí sự kiện riêng ngoài phạm vi server cấp; tránh cache chéo giữa hai tài khoản trên cùng trình duyệt (clear cache khi `auth.logout` hoặc đổi `userId`).

---

## 6. Kế hoạch tích hợp, hồi quy & hoàn tác (Rollback)

1. **Tích hợp từng chặng**:
   - Chặng 1: Read-only shell + Lobby opt-in (`?ui=v2`).
   - Chặng 2: Match Council Stage + `publicJournal` + `publicChatView`.
   - Chặng 3: Action dock + `PLAYER_PRIVATE` receipts + Coordinator boolean + `publicVoting` + `completedWinnerGroups`.
   - Chặng 4: Full parity check (audio, codex, fate-wheel, group/JAIL/MEDIUM chat, replay/history, profile/social).
2. **Hồi quy bắt buộc trước khi gỡ draft**:
   - `npm run verify:source`, `npm run build`, PostgreSQL CI toàn bộ (`Wolvesville quality gates`).
   - Toàn bộ browser journeys hiện có của V1 (không được hỏng) + Playwright V2 adapter suite (mở rộng từ `tests/qa_verify.py`).
   - Kiểm tra thủ công VoiceOver/NVDA và native browser `Ctrl + Plus` 200% zoom.
3. **Rollback an toàn**:
   - Vì V2 nằm sau opt-in flag mặc định **tắt**, hoàn tác tức thời bằng cách tắt flag (hoặc revert PR adapter). Không có migration DB, không đổi dữ liệu người chơi hay contract API.

---

## 7. Dependencies & Blockers hiện tại

| Hạng mục | Chủ sở hữu | Trạng thái | Tác động tới `WV-UI-002` |
| --- | --- | --- | --- |
| Master re-review **PR #9** (`WV-UI-001R`) | Codex | **Pending** (chờ hồi token) | **Blocker** — không mở `feat/ui-v2-integration` trước khi duyệt |
| Phê duyệt hướng thẩm mỹ UI V2 | Chủ dự án | **Pending** | **Blocker** — cần xác nhận bố cục & art direction |
| Merge **PR #9** sau review | Codex / Chủ dự án | **Pending** | **Blocker** — phải rebase từ `main` đã xác minh |
| **PR #14** (`fix/core-inspection-privacy`) | Codex | Draft mở | Dependency hợp đồng: `eventId` per-viewer + `AUTHORIZED_VIEW` |
| **PR #17** (`fix/core-victory-closure`) & **#11–#18** | Codex | Draft mở | Độc lập, không chặn preview; theo dõi thay đổi outcome khi tích hợp |
| Minh họa 94 vai trò còn lại & self-host font | Anti / Chủ dự án | Backlog | Không chặn tích hợp giai đoạn 1 (có thể fallback gọn) |
