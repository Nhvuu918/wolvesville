# QA Report — UI V2 Isolated Prototype (`WV-UI-001R`)

- **Branch**: `feat/ui-v2-preview`
- **Base SHA**: `4b3fc9a30882a9ce262f37ff8d2350afdf342ddb`
- **Previous Review Target**: `f38e8aebeb6f4c07bb9f6ca21a2987fbada93613` (Master Review ID `6553497908`)
- **Runner tái lập**: `frontend/ui-v2-preview/tests/qa_verify.py` (kết quả JSON lưu ở `tests/last-results.json`, hướng dẫn chạy ở `tests/README.md`)
- **Môi trường**: Chromium (Playwright Python 3.13, `device_scale_factor=1`), HTTP tĩnh cục bộ `127.0.0.1`, CSP `connect-src 'none'`.

## Kết quả tự động đo được (`qa_verify.py` — Exit code `0`)

| Hạng mục | Kiểm chứng thực tế | Trạng thái |
| --- | --- | --- |
| Console / Page / Network errors | `0` console error, `0` page error, `0` external request, `0` failed request | **PASS** |
| Tài nguyên hình ảnh | `0` broken image (7/7 tranh nguyên bản) | **PASS** |
| Overflow (`390` / `768` / `1440` + 24 ảnh) | `0` lỗi overflow | **PASS** |
| Touch target mobile (`390px`) | `0` control hiển thị cao `< 44px` | **PASS** |
| Toast không đè nút hành động | `0` overlap giữa toast và `.action-dock`/`.btn-brass` | **PASS** |
| Vòng hội đồng (4/6/8 ghế) | `0` circle-vs-rect collision với vòng tròn trung tâm | **PASS** |
| **P0** Cách ly biên nhận riêng (`r1_*`) | Chọn `s1`,`s2` → xác nhận → hiện ở **Riêng** của Minh Anh (A); **không** có trong **Nhật ký công khai (`ROOM_PUBLIC`)**; đổi sang Lan Anh (B) và Quản trò → **không** thấy mục tiêu/biên nhận/thông báo riêng (`PLAYER_PRIVATE`) của A | **PASS** |
| **P0** Quản trò boolean (`r2_*`) | Không còn `7 / 7`, `totalEligible`, `submitted`, `pending`; kiểm chứng cả `allReceived: true` (mở `advance-night`) và `allReceived: false` (khóa nút) | **PASS** |
| **P1** Public Chat ACL (`r3_*`) | `night-select` chat mở theo ACL; `night-waiting&tab=chat` khóa gửi (`muted: true`); `endgame` hiển thị `FACTION_WIN` & thành viên đã loại vẫn thắng theo `winnerIds` | **PASS** |
| **P1** Manual Phase Timing (`r4_*`) | Mặc định không hiển thị đồng hồ `MM:SS` (`Chờ điều phối`); bật fixture deadline mới hiện giờ mẫu | **PASS** |
| **P1** Bảo toàn bản nháp chat & gộp toast (`r5_*`) | Bản nháp tiếng Việt giữ nguyên khi bắn toast; chỉ 1 pill `×3` | **PASS** |
| **P1** Điều hướng bàn phím, roving tabindex & dialog focus trap (`r6_*`) | `ArrowRight` chuyển `s1 → s2`; tablist `Chat/Nhật ký/Riêng` có roving `tabindex`, `aria-controls`, `role="tabpanel"`, `ArrowRight`/`End`/`Home`; `Shift+Tab` giữ focus trong dialog; `Escape` đóng dialog và trả focus về nút `Vai tôi` | **PASS** |
| **P1** Ghế cuối trên mobile (`r7_*`) | Cuộn xuống đáy ở `390×844`, `Ghế 8` nằm phía trên thanh `.action-dock` cố định | **PASS** |
| **P1** Co giãn số ghế, allowlist sheet, shrink prune & 200% zoom reflow (`r8_*`) | Test `4 / 6 / 8 / 12` ghế; `#sheet=bogus` bị từ chối; thu gọn `8 → 4` xóa `s8` đã chọn; viewport `720×450` (reflow 200% zoom) `0px` overflow; `reduced-motion` = `1e-05s` | **PASS** |
| `npm run verify:source` | 97 nhân vật, 118 quyết định, 207 spec, 105/107 tệp frontend cũ nguyên vẹn | **PASS** |

## Kiểm tra trực quan & phát hiện thủ công đã sửa
- **`.feed-scope-note` bị ngắt cột hẹp trên desktop** (khi các thẻ `<strong>`/`<code>` là con trực tiếp của `display: flex`): đã bọc văn bản trong `<span>` và thêm `flex-shrink: 0` cho icon — xác minh sắc nét trên `match-private-receipt-1440.png` và `match-moderator-1440.png`.
- **Toast xanh đáy màn hình chạm nhẹ dòng `.public-disclaimer`** trên `1440px`: đã tăng `padding-bottom: 74px` cho `.match-layout`.

## Mục từ Audit độc lập (`Contract Privacy Auditor`) đã khắc phục trước khi push
1. Chuyển `state.alerts` sang lọc theo `scope` (`ROOM_PUBLIC` hoặc `viewerId`) để tránh lộ sự kiện có hành động riêng sang viewer khác / Quản trò.
2. Chặn `#scenario=moderator&viewer=viewerA` ghi đè vai trò Quản trò và chặn Quản trò chọn ghế/xác nhận vai người chơi ở chế độ `night-select`/`day-vote`.
3. Thêm guard phòng vệ trong `confirm-action` & `chat` submit (kiểm tra lại `canAct`, `minTargets/maxTargets`, `moderatorAllReceived`, `publicChat` ACL).
4. Thu gọn `rosterSize` tự động loại bỏ ID ghế ngoài phạm vi khỏi `selectedSeatIdsByScope`.
5. Validate allowlist cho tham số hash `#sheet=...` và tách `phaseId` của `night-waiting` khỏi `night-select`.
6. Sửa focus/scroll khi gửi chat trong mobile bottom sheet (target đúng `sheetSlot` thay vì DOM ẩn desktop) và khóa focus trap khi focus rơi ra ngoài dialog.
7. Lọc `officialOutcome.winnerLabels` theo `winnerIds` và tính động `winnerIds.length`.
8. Giữ vòng tròn trung tâm tĩnh (đầy 100%) dưới `MANUAL_PHASE_NO_DEADLINE` để không gợi ý đếm ngược.

## Hạng mục `NOT RUN` (chưa thực thi / ngoài phạm vi prototype)
- **NOT RUN**: Kiểm tra trình đọc màn hình thực tế (VoiceOver / NVDA).
- **NOT RUN**: Kiểm tra thủ công `Ctrl + Plus` native 200% zoom trên trình duyệt thật (đã thay thế tự động bằng reflow `720×450`).
- **NOT RUN**: Kiểm thử tích hợp live backend, PostgreSQL, WebSocket, đa phiên tài khoản thật và rollback V1 (thuộc phạm vi `WV-UI-002` / Issue #10).

- **GitHub CI tại `3c15687`**: `Wolvesville quality gates` (`backend`) → **PASS** (12m05s, run [52701364131](https://github.com/Nhvuu918/wolvesville/actions/runs/52701364131/job/163101310473)). *(CI trước đó tại `0137b87` cũng **PASS**, run [52648556752](https://github.com/Nhvuu918/wolvesville/actions/runs/52648556752/job/162927844612).)*
- **Bản sửa lỗi khách quan cuối vòng polish**:
  - `match-endgame-390.png`: nút quay lại góc trái bị flex nén nhỏ do dùng `.btn-subtle` thiếu `flex-shrink: 0` → đã đổi sang `.btn-icon` (`flex-shrink: 0`, `>= 44×44px`), rút gọn nhãn phải trên mobile (`Sân khấu`) và thêm kiểm tra `width >= 32px` trong `tests/qa_verify.py` (**PASS**).
- **WCAG Contrast**: `12/12` cặp màu token chính đạt **AA (`>= 4.5:1`)** và `9/12` đạt **AAA (`>= 7.0:1`)** (chi tiết trong `docs/VISUAL_REVIEW_AND_ART_BRIEF.md`).

## Hạn chế nhỏ còn lại (ghi nhận cho `WV-UI-002`)
- Đang dùng system font tiếng Việt fallback để bảo đảm zero network request; khi tích hợp có thể tái dùng font tự host của app.
- Chỉ 3 vai trò có tranh minh họa đại diện (*Người Rung Chuông*, *Tiên Tri*, *Sói Đạo Tặc*); lộ trình minh họa 97 vai cần duyệt riêng.

## Danh mục ảnh chụp (`screenshots/` — 24 tệp)
- **Landing**: `landing-1440.png`, `landing-768.png`, `landing-390.png`
- **Lobby (Fixture)**: `lobby-1440.png`, `lobby-768.png`, `lobby-390.png`
- **Match Đêm (ACL chat mở + không đồng hồ giả)**: `match-night-1440.png`, `match-night-768.png`, `match-night-390.png`
- **Match Biên nhận riêng (`PLAYER_PRIVATE`)**: `match-private-receipt-1440.png`
- **Match Ngày · Bỏ phiếu (`DECLARED_ORDINARY_V1`)**: `match-day-vote-1440.png`, `match-day-vote-390.png`
- **Match Quản trò (`allReceived: true / false`)**: `match-moderator-1440.png`, `match-moderator-waiting-1440.png`, `match-moderator-390.png`
- **Match Chờ (`muted: true`) & Đã bị loại**: `match-waiting-1440.png`, `match-eliminated-390.png`
- **Match Kết thúc (`FACTION_WIN`, `winnerIds`)**: `match-endgame-1440.png`, `match-endgame-390.png`
- **Mobile Bottom Sheet & Nhãn dài + Toast gộp**: `match-mobile-sheet-390.png`, `match-long-labels-toast-1440.png`
- **Co giãn số ghế (4 / 12 grid fallback)**: `match-roster-4-1440.png`, `match-roster-12-1440.png`, `match-roster-12-390.png`
