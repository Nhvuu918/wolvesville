# IMMERSIVE-06.1 — Room Lifecycle & Account Recovery

## Cập nhật website hiện có
Sao lưu PostgreSQL; chọn lúc không có ván đang diễn ra. Không đổi DATABASE_URL, domain, replica, migrations hay Wait for CI. Chỉ chọn **một** patch phù hợp:
- Nếu source hiện tại là IMMERSIVE-06 Final: `Wolvesville_IMMERSIVE061_Update_From_06.patch`.
- Nếu source hiện tại là IMMERSIVE-05.1 (đã gồm CI hotfix): `Wolvesville_IMMERSIVE061_Update_From_05_1.patch`.
- Không áp dụng cả hai; nếu check thất bại, dừng và đối chiếu phiên bản, không ép ghi đè.

Tại thư mục Git trên Mac:
```sh
git status
git pull --ff-only origin main
# Chọn đúng tên patch và sửa đường dẫn nếu đã lưu ở nơi khác.
PATCH="$HOME/Downloads/Wolvesville_IMMERSIVE061_Update_From_06.patch"
git apply --check --index "$PATCH"
git apply --index "$PATCH"
npm install
npm run build
npm run verify:source
git diff --cached --stat
git commit -m "Release Wolvesville IMMERSIVE-06.1"
git push origin main
```
Chỉ thực hiện bước kế tiếp khi bước trước thành công. Không commit file .env hoặc database. Giữ GitHub Actions mandatory PostgreSQL và Railway Wait for CI. Railway pre-deploy `npm run db:migrate`, start `npm start`, healthcheck `/ready`.

## Chơi thử local (Node >=22.13)
Giải nén Full Source riêng; `npm install`, `npm run build`, `npm run verify:source`. Chạy:
```sh
DB_PROVIDER=sqlite HOST=127.0.0.1 PORT=3212 WV_LOBBY_DB=./local/review061.sqlite WV_ENABLE_DEMO_AUTH=0 WV_OFFICIAL_RULE_TEST_MODE=0 WV_INTEGRATION_TEST_MODE=0 WV_PUBLIC_ORDINARY_VOTE=1 WV_GROUP_CHAT_DAY_NIGHT=1 npm run dev
```
Đăng ký hai tài khoản thật. Demo CTA đã bỏ; API legacy chỉ có thể bật ở môi trường không production, giữ cho QA, không xóa dữ liệu cũ.

## Nghiệm thu sau cập nhật
1. Đăng nhập tài khoản cũ, xác minh XP/bộ vai/lịch sử.
2. Chủ phòng tạo phòng chưa đầy, đăng xuất, đăng nhập lại (cả trình duyệt khác) → Sảnh làng → Phòng của tôi → mở phòng. Kiểm tra quản trò và chỉnh sức chứa.
3. Lặp lại khi phòng đầy/khóa; chọn bộ vai và ready. Lặp lại khi trận đang diễn ra; giữ đúng vai và pha. Quyền quản trò là hostId hiện tại trên server, không tự giành lại quyền đã được chuyển hợp lệ.
4. Kết thúc ván hợp lệ; chỉ chủ phòng có nút Đóng phòng & lưu lịch sử. Hủy xác nhận: phòng còn. Xác nhận: phòng rời sảnh, lịch sử và Replay vẫn xem được. Không cần đợi 15 phút; fallback tự động cũ vẫn giữ.
5. Kiểm tra người chơi khác không thể đóng phòng, không mở lại phòng đã đóng; tài khoản ngoài trận không xem lịch sử chi tiết.
6. Kiểm tra CI/PostgreSQL, Railway /ready và multiplayer Internet. Nếu có lỗi, dừng triển khai tiếp và xem log; rollback commit bằng git revert, không reset database.

Không có migration mới. Không tự push hoặc deploy từ ChatGPT. Chưa nghiệm thu Railway live trong checkpoint này.
