# OWNER REVIEW — IMMERSIVE-06.1

| ID | Tiêu chí | Tự kiểm tra | Bằng chứng/phạm vi | Owner Note |
|---|---|---|---|---|
| R01 | Demo không xuất hiện trên login, topbar khách và CTA hồ sơ | PASS | Browser login, rà code; giữ API QA, production disabled | |
| R02 | Chủ phòng đóng trận đã kết thúc, xác nhận trước khi đóng | PASS | Browser cancel/confirm; SQLite API | |
| R03 | Không đóng khi chưa kết thúc; chặn người không phải host | PASS | API WAITING, LOCKED, IN_GAME, outsider/guest | |
| R04 | Gỡ phòng khỏi sảnh, đồng bộ WS, đóng lặp không đổi revision | PASS | API hai request đồng thời, browser guest CLOSED | |
| R05 | Giữ lịch sử, nhân vật, diễn biến, Replay và XP | PASS | SQLite restart, so sánh players/periods/XP | |
| R06 | Khôi phục phòng chưa đầy bằng phiên đăng nhập mới | PASS | API + browser độc lập | |
| R07 | Khôi phục phòng đã khóa và nút quản trò sử dụng được | PASS | Browser chọn deck/ready/start sau relogin | |
| R08 | Khôi phục đúng trận/nhân vật/quyền host đang có | PASS | Browser + SQLite API; không tự đảo quyền đã chuyển | |
| R09 | Phòng của tôi và cảnh báo quay lại phòng | PASS | Browser + API membership | |
| R10 | Xử lý phản hồi phiên cũ, tách context khi đổi phòng | PARTIAL | Đã triển khai guard/reset; chưa stress nhiều tab/race toàn bộ | |
| R11 | PostgreSQL live và nâng cấp dữ liệu thật | PENDING | Thêm test PostgreSQL mandatory CI; 4 PG SKIP | |
| R12 | Full regression trên bản 06.1 và Railway | PARTIAL | 46 PASS focused, 1 browser E2E; chưa monolithic/Railway | |

Quyết định: [ ] APPROVED — cập nhật staging/CI; [ ] REVISION; [ ] REJECTED.

NOTE giao diện:

NOTE chức năng:

NOTE bổ sung:
