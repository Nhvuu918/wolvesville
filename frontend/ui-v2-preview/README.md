# Wolvesville — Game UI V2 Prototype (`frontend/ui-v2-preview/`)

Bản prototype độc lập thuộc nhiệm vụ **WV-UI-001 / WV-UI-001R** (Issue #7, Draft PR #9), đề xuất hướng thẩm mỹ **Dark Fantasy Việt Nam nguyên bản** theo `AGENTS.md` và `docs/coordination/DESIGN_SYSTEM.md`.

> **Phạm vi cô lập tuyệt đối**: Toàn bộ tệp chỉ nằm trong `frontend/ui-v2-preview/`. Không sửa backend, game engine, hợp đồng API/WS, luật chơi, bộ 97 vai trò hay giao diện production hiện tại. Các thẻ phòng/deck trong sảnh đều là **fixture minh họa** — không hàm ý mở khóa hay thay đổi admission thật.

## Đã hoàn tất các sửa đổi theo Master Review (`6553497908` & `6561785025` / `WV-UI-001R`)
1. **Cách ly tuyệt đối `PLAYER_PRIVATE`, bản nháp, và `ROOM_PUBLIC`**:
   - Tách riêng `publicJournalByGame`, `privateReceiptsByContext` (`gameId:viewerId:authority`), `messagesByGameChannel` (`gameId:channel`), và `chatDraftsByContext` (`gameId:viewerId:authority:channel`) — không còn `state.chatDraft` toàn cục.
   - Tách bucket `publicAlertsByGame` / `privateAlertsByContext` (cap độc lập) cùng `alertReadReceiptsByContext` riêng từng ngữ cảnh — không còn `state.unreadAlerts` toàn cục; hành động riêng của A không làm đổi badge, `aria-label`, drawer hay DOM của B hoặc Quản trò.
   - Đổi người xem tự thoát khỏi tab `private`, dọn toast tạm thời và chặn hoàn toàn stale draft/tampered submit tại handler.
2. **Tách cứng quyền Quản trò & boolean `allReceived` + `command`**:
   - Tách `authority: 'player' | 'coordinator'`; đổi viewer khỏi `moderator` tự thoát kịch bản; chặn URL/hash override `#scenario=moderator&viewer=viewerA` lẫn `#viewer=viewerA`.
   - `authorizeModeratorCommand()` kiểm tra đủ 9 điều kiện trên cả UI lẫn handler (allowlist lệnh theo `phaseType`, khớp `phaseId`, `allReceived === true`); tuyệt đối **không** fallback sang `'advance-night'` khi `command` là `null`/thiếu.
   - Đã loại bỏ hoàn toàn các con số giả lập (`7/7`, `totalEligible`, `submitted`, `pending`).
3. **Bám sát hợp đồng projection cho Chat, Thời gian, Biểu quyết & Kết thúc**:
   - **Public Chat ACL** (`backend/src/official/public-chat-access.ts`): điều khiển hoàn toàn bởi `{ enabled, canSend, muted }` — hỗ trợ chat công khai mở cả pha Đêm (`night-select`), bị cấm ngôn (`muted: true`), và chỉ đọc sau khi kết thúc (`canSend: false`).
   - **Manual Phase Timing** (`backend/src/game/experience.ts`): mặc định `MANUAL_PHASE_NO_DEADLINE` (`deadlineAt: null`, `remainingTime: null`) với vòng tròn tĩnh & nhãn trạng thái `Chờ điều phối`; chỉ hiện đồng hồ khi bật fixture deadline tùy chọn.
   - **Public Voting**: chỉ hiển thị số phiếu đã khai báo và `blankCount` khi có `publicVoting` (`DECLARED_ORDINARY_V1`).
   - **Endgame Outcome**: ánh xạ trực tiếp từ `officialOutcome.outcome` (`FACTION_WIN`) và `winnerIds` (kể cả thành viên đã bị loại nhưng vẫn thắng theo phe — không suy diễn từ ghế đang sống).
4. **Co giãn số ghế & Khả năng tiếp cận**:
   - Hỗ trợ **4, 6, 8 ghế** trên vòng tròn chiêm tinh và tự chuyển sang lưới đáp ứng (**grid fallback**) cho **12 ghế** cũng như trên mobile `390px`.
   - Bảo toàn **bản nháp & focus khung chat** khi có toast cập nhật/tự đóng; giữ **focus trap** (`Tab`/`Shift+Tab`) và trả focus khi đóng dialog bằng `Escape`.
   - Đã kiểm chứng ghế cuối (`Ghế 8`) cuộn được và nằm phía trên thanh hành động cố định ở `390×844`.
5. **QA tái lập được trong repo**: Commit trực tiếp `tests/qa_verify.py`, `tests/README.md`, và kết quả `tests/last-results.json`.

## Cách chạy xem thử cục bộ
```bash
cd frontend/ui-v2-preview
python3 -m http.server 4173
```
Mở `http://127.0.0.1:4173/`.

### URL Hash nhanh theo kịch bản
- `#view=landing` — Màn hình chào
- `#view=lobby` — Sảnh chờ (fixture minh họa)
- `#view=match&scenario=night-select&viewer=viewerA` — Đêm · Chọn mục tiêu + chat công khai mở theo ACL
- `#view=match&scenario=night-waiting&tab=chat` — Đêm · Chờ + trạng thái `muted: true`
- `#view=match&scenario=day-discuss` — Ngày · Thảo luận
- `#view=match&scenario=day-vote&role=oracle` — Ngày · Biểu quyết (`DECLARED_ORDINARY_V1` + `blankCount`)
- `#view=match&scenario=moderator&modReady=1` (hoặc `modReady=0`) — Quản trò boolean `allReceived`
- `#view=match&scenario=eliminated` — Trạng thái công bố bị loại
- `#view=match&scenario=endgame` — Kết quả chính thức (`FACTION_WIN`, `winnerIds`)
- Tham số phụ: `&roster=4|6|8|12`, `&deadline=1`, `&long=1`, `&toast=1`, `&tab=chat|events|private`, `&sheet=role|chat|events|private|alerts|preview`.

## Bảng ánh xạ hợp đồng chuẩn bị cho `WV-UI-002` (Issue #10)
| Thành phần UI V2 | Nguồn dữ liệu thực ở Backend / Integration | Quy tắc an toàn bắt buộc |
| --- | --- | --- |
| Lobby Room Cards | Danh sách phòng công khai + trạng thái admission thực từ server | Không dùng fixture tĩnh; unknown/pending fail-closed |
| Seat Ring / Grid (`4–12+`) | Projection công khai từng ghế (`playerId`, `seatNo`, `online`, `publicReportedDead`) | Không gắn vai bí mật hay trạng thái ẩn của ghế khác |
| Role Card (`renderRoleCard`) | `own` role projection được ủy quyền riêng cho viewer | Chỉ đọc, không suy diễn từ UI |
| `publicJournal` (`Nhật ký`) | `journalSummaries().summaries` (`ROOM_PUBLIC` only) | Tuyệt đối không ghi mục tiêu kỹ năng/phiếu riêng |
| `privateReceipts` (`Riêng`) | `journalSummaries().privateResults` + `ownVoteJournal()` (`PLAYER_PRIVATE`) | Scoped theo `viewerId:gameId`; xóa/đổi khi đổi phiên |
| Coordinator Block | `moderatorProgress()` (`{ phaseId, allReceived, command }`) + `nightReadiness().own` tách riêng | Cấm hiển thị số đếm tổng/ghế chờ/danh tính |
| Public Chat | `publicChatView(s, playerId)` (`{ enabled, canSend, muted }`) | Không suy đoán mở/đóng theo ngày/đêm/còn sống |
| Phase Timing | `phaseTiming()` (`timingPolicy`, `deadlineAt`, `remainingTime`, `phaseStatus`) | Không tự sinh đếm ngược khi `deadlineAt === null` |
| Vote Counts | `publicVoting()` (`DECLARED_ORDINARY_V1`: `targets`, `blankCount`, `totalDeclared`) | Ẩn khi `undefined`; không suy diễn trọng số ẩn |
| Endgame | Kết quả chính thức (`outcome`, `winnerIds`, `winnerFaction`) | Không suy từ danh sách ghế đang sống |

> **Trạng thái `WV-UI-002` (Issue #10)**: **BLOCKED** cho tới khi Master review duyệt `WV-UI-001R`, chủ dự án duyệt thẩm mỹ, CI xanh và PR #9 được hợp nhất. Tích hợp thực tế phải nằm sau opt-in flag mặc định tắt kèm fallback về V1.

## Tài liệu kèm theo
- [docs/ASSET_PROVENANCE.md](docs/ASSET_PROVENANCE.md) — Nguồn gốc và SHA-256 của 7 tranh minh họa nguyên bản.
- [docs/VISUAL_REVIEW_AND_ART_BRIEF.md](docs/VISUAL_REVIEW_AND_ART_BRIEF.md) — Gói duyệt thẩm mỹ 8 màn hình đại diện, WCAG contrast, kế hoạch self-host font & pipeline art 94 vai còn lại.
- [docs/QA_REPORT.md](docs/QA_REPORT.md) — Báo cáo kiểm thử hồi quy, kết quả tự động, CI run và mục `NOT RUN`.
- [docs/WV_UI_002_INTEGRATION_PLAN.md](docs/WV_UI_002_INTEGRATION_PLAN.md) — Kiểm kê API/WS/projection, ma trận đa phiên, kịch bản reconnect/race condition và kế hoạch rollback cho `WV-UI-002` (Issue #10).
- [tests/README.md](tests/README.md) — Hướng dẫn chạy lại `tests/qa_verify.py`.
