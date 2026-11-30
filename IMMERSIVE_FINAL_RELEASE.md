# WOLVESVILLE — IMMERSIVE FINAL

Bản hoàn thiện phạm vi trải nghiệm sản phẩm ngày 30/11/2026. Nền IMMERSIVE-06.1 Full Source (file do Owner cung cấp) + patch IMMERSIVE062 Idle Rooms (áp dụng sạch). Không đổi luật, bộ vai được phép chơi, điều kiện thắng, phần thưởng, cấu hình deploy, dữ liệu nguồn hay engine phân giải. FULL-5/FULL-50 vẫn đóng băng như checkpoint nền; 97 vai trong thư viện không đồng nghĩa mọi tổ hợp đều đã được chứng nhận Normal.

## Thay đổi
- Chuông bình minh ngân nhiều âm; tiếng mở biểu quyết, đóng biểu quyết, đêm xuống, tử vong, hồi sinh và kết quả cá nhân phân biệt. Tổng hợp tại client bằng Web Audio; chỉ phát với SFX bật, tab đang hiển thị và AudioContext đã mở bởi thao tác thật. Xếp hàng tối đa 12 cue để tránh cắt mất cảnh chính, gộp nhiều người chết trong cùng snapshot thành một cue nhưng giữ thông báo từng người; không phát trên trạng thái bí mật hoặc lịch sử reconnect. Phù Thủy không tạo cue đêm mới. Có nghe thử đóng phiếu trong Settings.
- Máy chủ cung cấp `winnerGroups` chỉ khi ván hoàn thành, từ `winnerIds` đã chốt, phe hiện tại và nhóm thắng hiện tại. Nhóm Cupid/Giáo Chủ có tên riêng; phe Ba độc lập hiển thị tên vai; nhóm liên kết khác dùng nhãn tổng quát, không tự suy diễn điều kiện thắng. Nhiều nhóm đồng thắng được liệt kê riêng. Không thay đổi winnerIds, nhật ký, replay, XP. UI nêu phe thắng ở modal, bảng kết quả còn lại và lịch sử. Nút Xem lại kết quả giữ kết quả có thể mở lại.
- Đọc tất cả sử dụng endpoint hiện có `POST /api/social/notifications/read` với `{}`; phạm vi recipient theo phiên xác thực. Không xóa thông báo, không chấp nhận lời mời. Thống kê unread toàn bộ dữ liệu nhìn thấy (kể cả trên 100), badge header/sidebar cập nhật, nút vô hiệu khi đang xử lý hoặc đã đọc hết. Sau write gửi `social.updated` cho các phiên của chính tài khoản. Request GET có token/sequence guard. Không có migration mới ngoài migration 013 của 06.2.
- 06.2 tiếp tục tự lưu trữ phòng WAITING/LOCKED không có ván sau 30 phút không hoạt động; không đóng ván đang chơi. Lịch sử vẫn giữ, không cấp XP cho phòng bỏ trống. Xem IMMERSIVE062_RELEASE.md.

## Chạy local độc lập (Mac/Linux; Node >=22.13)
Giải nén Full Source vào thư mục mới. Không trỏ vào DB production.
```sh
npm install
npm run verify:source
npm run test:immersive:final
DB_PROVIDER=sqlite HOST=127.0.0.1 PORT=3212 WV_LOBBY_DB=./local/final.sqlite WV_ENABLE_DEMO_AUTH=0 WV_OFFICIAL_RULE_TEST_MODE=0 WV_INTEGRATION_TEST_MODE=0 WV_PUBLIC_ORDINARY_VOTE=1 WV_GROUP_CHAT_DAY_NIGHT=1 npm run dev
```
Mở http://127.0.0.1:3212. Đăng ký tài khoản thật để test. Với bản local, cơ sở dữ liệu riêng tự khởi tạo; với bản Railway, giữ dữ liệu PostgreSQL hiện tại.

## Cập nhật GitHub/Railway hiện tại (chọn đúng MỘT patch)
- Nếu đã áp dụng 06.2: `Wolvesville_FINAL_From_06.2.patch`.
- Nếu mới ở 06.1, chưa có idle rooms: `Wolvesville_FINAL_From_06.1.patch` (đã gộp 06.2).
- Nếu có sửa khác, `git apply --check --index` phải qua; không ép apply hoặc force push. Nếu thất bại, đối chiếu commit và thay đổi trước khi thực hiện.

Chọn thời điểm không có ván đang diễn ra. Backup PostgreSQL và xác nhận có thể restore. Tại đúng folder repo trên Mac:
```sh
git status
git pull --ff-only origin main
PATCH="$HOME/Downloads/Wolvesville_FINAL_From_06.2.patch"
git apply --check --index "$PATCH"
git apply --index "$PATCH"
npm install
npm run verify:source
npm run test:immersive:final
git diff --cached --stat
git commit -m "Release Wolvesville IMMERSIVE FINAL"
git push origin main
```
Dừng nếu có lỗi. Đổi PATCH sang bản 06.1 nếu phù hợp. Không commit .env, database, node_modules. Giữ nguyên DATABASE_URL, dịch vụ Postgres, domain, cờ production và Wait for CI. Railway pre-deploy `npm run db:migrate`, start `npm start`, healthcheck `/ready`. Không xóa hoặc reset DB. CI PostgreSQL bắt buộc phải PASS trước deploy. Nếu lỗi production, rollback deployment/`git revert`, không restore DB đè lên dữ liệu mới.

## Checklist nghiệm thu thật
- Người chơi cũ đăng nhập, giữ Player ID, hồ sơ, XP, bạn bè, deck, lịch sử.
- Chơi Normal với ít nhất 2 thiết bị. Bật SFX, xác nhận chuông sáng/đóng phiếu/đêm xuống/chết công khai, không lộ chết sơ bộ. Tắt SFX, kiểm tra không phát. Refresh/reconnect không phát âm lịch sử.
- Kiểm tra cả người thắng và thua đều thấy tên cùng phe thắng. Thử Solo, Sói, Cupid/Giáo Chủ trong tổ hợp đã được phép; mở lại kết quả và xem lịch sử.
- Gửi 2 lời mời, dùng đọc tất cả trên một tab, kiểm tra badge cả hai phiên cùng tài khoản, vẫn còn lời mời cần chấp nhận, đăng nhập lại trạng thái vẫn đã đọc.
- Phòng nhàn rỗi tự đóng, phòng đang chơi không đóng, không cấp XP cho phòng bỏ trống.
- Kiểm tra CI, `/ready`, WebSocket Internet, thiết bị thật (Mac/Safari, điện thoại), nghe thử âm thanh thực tế trước mở rộng người chơi.

## Bằng chứng và giới hạn
Xem `reports/IMMERSIVE-FINAL/` cho log build, kiểm thử tập trung, trình duyệt và hình chụp. Không truy cập DB thật, không push hoặc deploy. PostgreSQL live, Railway, Safari/iOS, chất lượng âm qua loa thật và nghiệm thu tất cả tổ hợp vai chưa được chứng nhận trong phiên này. Các kiểm thử cũ có thể cần cờ archived như CI; tuyệt đối không bật QA/DEV trên production. Bản FINAL theo phạm vi ba yêu cầu và hotfix đã có, không phải chứng nhận rằng toàn bộ 97 vai đã được triển khai/chơi thử đầy đủ.

### Kết quả kiểm thử tại môi trường thực thi
- Node 22.16.0; TypeScript build PASS; verify:source PASS (97 nhân vật, 118 quyết định, 207 ca đặc tả; 105/107 file giao diện gốc nguyên vẹn, 2 entrypoint đã được phép thích nghi).
- Hồi quy toàn bộ `WV_ARCHIVED_RULE_REGRESSION=1 node --test --test-concurrency=4 tests/*.test.mjs`: 569 tests, 553 PASS, 0 FAIL, 16 SKIP. Không có DATABASE_URL PostgreSQL. Bản vá sidebar badge thực hiện sau khi bắt đầu bộ hồi quy; đã chạy riêng browser E2E sau thay đổi này.
- Tập trung `npm run test:immersive:final`: 12 tests, 10 PASS, 0 FAIL, 2 SKIP (PostgreSQL). Kiểm tra >100 thông báo, giới hạn quyền, khởi động lại, phân nhóm thắng, chuỗi cue, idle rooms.
- Browser Normal thật 4 client Chromium: PASS; thắng/thua đều nêu Phe Dân Làng, âm thanh Web Audio thực sự được gọi, mute không tạo thêm oscillator, reduced motion, hồi sinh và replay verified. Solo/Phe Sói/Cupid/Giáo Chủ được kiểm tra projection ở unit test; chưa chạy browser endgame riêng tất cả phe trong lượt này.
- Browser 2 phiên cùng tài khoản + 1 tài khoản gửi lời mời: PASS; badge header/sidebar ẩn khi hết unread, lời mời vẫn chờ chấp nhận. Đã phát hiện badge sidebar hiển thị số cũ khi xem screenshot lần đầu, sửa trực tiếp và kiểm thử lại PASS.
- Môi trường này có TypeScript, Node types, sharp sẵn; npm install offline không có cache đủ nên dùng dependency có sẵn để build/test. Chưa xác nhận fresh npm install trên máy khác. Không đóng gói node_modules.
- Hai patch chỉ chứa source, tests và tài liệu thay đổi; log/hình đầy đủ nằm trong Full Source.
