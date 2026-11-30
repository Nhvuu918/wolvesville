# Wolvesville FINAL — Hotfix chat và xác nhận quản trò

## Nguồn và phạm vi
- Nền duy nhất: `Wolvesville_FINAL_Full_Source.zip` (5.115 file). Không sử dụng 06.1 làm nền.
- Hai nguồn bổ sung: `server.ts`, `frontend.zip`. FINAL thắng khi trùng hoặc xung đột. Không thay luật thắng, dữ liệu nhân vật, migration, giao diện/âm thanh ngoài phạm vi yêu cầu.

## 1. Xác nhận quản trò
- Tách trạng thái xác nhận riêng của mỗi người khỏi trạng thái tổng hợp của quản trò. Kỹ năng đã gửi hợp lệ tính là hoàn tất; kỹ năng tùy chọn còn lại có nút xác nhận bỏ qua. Bỏ qua không tiêu tài nguyên, không thực thi hiệu ứng; không thể gửi lại kỹ năng đã bỏ qua trong bước đó.
- Kiểm tra quyền dùng kỹ năng, pha hiện tại, tài nguyên, lượt dùng, trạng thái khóa, mục tiêu và validator của engine. Người không có yêu cầu khả dụng không làm hệ thống phải chờ. Trạng thái xác nhận lưu theo game/round/phase, không dùng lại ở đêm sau.
- Quản trò nhận popup và banner nổi bật khi mọi yêu cầu hợp lệ của bước hiện tại đã hoàn tất, không có thông báo tiếp nhận từng người; không tiết lộ ai thực hiện, vai hoặc mục tiêu. Bước cứu có điều kiện được xét riêng khi mở. Giữ quyền quản trò chủ động chuyển pha như FINAL, không bổ sung điều kiện bắt buộc khóa nút chuyển pha.
- Kiểm thử: 2 người thực, cả hai gửi kỹ năng; 2 người thực, xác nhận bỏ qua, retry, restart, đêm mới, ACL; bộ 4 vai có Thầy Đồng không có mục tiêu hồi sinh, người chết không phải xác nhận, có mục tiêu hồi sinh ở đêm sau. Đạt.

## 2. Chat chung
- Mở các pha ngày, đêm, bỏ phiếu, bước cứu đối với các ván official; đóng sau kết thúc. Giữ kiểm tra thành viên, câm, người đã chết chính thức, giới hạn tần suất, idempotency và quyền chat nhóm/Thầy Đồng. Không dùng quyền chat để làm lộ người chết sơ bộ chưa công bố.
- Chat ghi ledger sự kiện không tăng revision trạng thái chơi, tương tự chat nhóm. UI cập nhật quyền gửi và nội dung trạng thái. Không thay đổi giao diện chung.
- Kiểm thử HTTP, WebSocket, trình duyệt Chromium với hai tài khoản thật, lịch sử sau restart, quyền người ngoài, chat riêng Thầy Đồng, chat giáo phái, câm và các trạng thái sống/chết đặc biệt: đạt trong các kịch bản chạy.

## 3. Đối chiếu nguồn bổ sung
- server.ts: bản FINAL chứa các tuyến và cơ chế nâng cấp (social, room ready, coordination, group chat, bảo mật và static asset mới). Không ghi đè server FINAL bằng server cũ; giữ whitelist và CSP của FINAL. Hotfix được áp dụng lên chính server FINAL.
- frontend.zip: 118 file thực (bỏ metadata macOS); 9 giống hệt FINAL; 105 khác với file cùng đường dẫn, giữ nội dung FINAL; 4 chỉ có ở nguồn bổ sung. Thêm ảnh `frontend/assets/codex-hands.jpg` làm tài nguyên dự phòng chưa gắn vào UI; lưu 3 file animation-dispatcher.js/css và sfx-engine.js tại `reference/supplemental-legacy/`, không tải/chạy để tránh trùng cơ chế âm thanh, hiệu ứng FINAL. Đây là tích hợp bảo toàn nguồn và tài nguyên, không tuyên bố kích hoạt các tính năng legacy mới.

## 4. Kiểm thử và giới hạn
- `npm run build`: PASS.
- `npm run verify:source`: PASS (97 nhân vật, 118 quyết định, 207 đặc tả kiểm thử kế thừa).
- `node --check frontend/integration.js`: PASS.
- `node --test tests/immersive051-experience.test.mjs tests/sprint15-gameplay-ux.test.mjs tests/immersive04-group.test.mjs`: 5 PASS, 1 SKIP (không có PostgreSQL).
- `node --test tests/sprint15-breakthrough-medium.test.mjs tests/sprint15-deep-medium.test.mjs tests/sprint23-role-closure.test.mjs tests/sprint29-life02.test.mjs`: 10 PASS.
- `node --test --test-name-pattern='FINAL hotfix' tests/sprint28-bell-normal.test.mjs`: 1 PASS.
- `WV_SCREENSHOT_DIR=<folder> node scripts/run-browser-s06.mjs browser_immersive051_e2e.py`: PASS (trình duyệt thật, chat đêm, thông báo quản trò, kết thúc và lịch sử). Ảnh chụp kèm trong thư mục evidence.
- Chưa nghiệm thu toàn bộ bộ kiểm thử lịch sử, PostgreSQL/cloud, mọi bộ vai hoặc trên thiết bị người dùng. Không nâng phạm vi chứng nhận 97 vai từ FINAL. Không triển khai lên GitHub/Railway.

## 5. Chạy thử
Giải nén sang thư mục riêng, dùng Node.js >=22.13, `npm ci`, `npm run build`, `npm run dev` theo README và cấu hình .env của FINAL. Sao lưu dữ liệu thật trước khi triển khai. Không thay migration. Khuyến nghị tạo ván mới để nghiệm thu, tải lại trình duyệt sau khi triển khai. Kiểm tra chat ngày/đêm bằng 2 tài khoản; kiểm tra quản trò khi người cuối cùng xác nhận và chuyển sang đêm mới.

## 6. Kiểm tra phạm vi thay đổi

- 5101/5115 file gốc giữ nguyên byte-for-byte. 14 file gốc thay đổi (7 mã nguồn và các bài kiểm thử cập nhật). Không xóa file gốc.

- `backend/src/engine/service.ts`
- `backend/src/game/coordinator.ts`
- `backend/src/game/experience.ts`
- `backend/src/multiplayer/server.ts`
- `backend/src/official/public-chat-access.ts`
- `backend/src/official/s13-mechanics.ts`
- `frontend/integration.js`
- `tests/browser_immersive051_e2e.py`
- `tests/browser_immersive06_a_e2e.py`
- `tests/browser_immersive06_c_e2e.py`
- `tests/immersive04-group.test.mjs`
- `tests/immersive051-experience.test.mjs`
- `tests/sprint15-gameplay-ux.test.mjs`
- `tests/sprint28-bell-normal.test.mjs`

Các file thêm:
- `backend/src/game/night-readiness.ts`
- `frontend/assets/codex-hands.jpg`
- `reference/supplemental-legacy/animation-dispatcher.css`
- `reference/supplemental-legacy/animation-dispatcher.js`
- `reference/supplemental-legacy/sfx-engine.js`
- `FINAL_HOTFIX_REPORT.md`
- `evidence/FINAL_HOTFIX/exclusion-test.log`
- `evidence/FINAL_HOTFIX/build.log`
- `evidence/FINAL_HOTFIX/moderator-receipt.png`
- `evidence/FINAL_HOTFIX/browser-test.log`
- `evidence/FINAL_HOTFIX/private-chat-tests.log`
- `evidence/FINAL_HOTFIX/api-tests.log`
