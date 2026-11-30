# OWNER REVIEW — IMMERSIVE-06C

Baseline 06B; Owner duyệt B qua yêu cầu tiếp tục C. Chỉ giai đoạn C. Không push, không deploy.

| ID | Tiêu chí | Tự kiểm tra | Bằng chứng / phạm vi | Owner Note |
|---|---|---|---|---|
| C01 | Mục Bảng xếp hạng | PASS | Sidebar thật; render ranking từ API. | |
| C02 | Toàn bộ tài khoản hợp lệ | PASS | 22 đăng ký thật; 20 + 2 phân trang; không bỏ sót; loại Demo và tài khoản bị chặn. | |
| C03 | Avatar và tên đồng bộ | PASS | Media server thực tế, thay ảnh và kiểm tra chính xác bytes/URL; refresh khi mở trang hoặc bấm Làm mới. Poll 20s đã cài, chưa đo SLA tự động. | |
| C04 | XP, cấp độ, danh hiệu | PASS | 2 người chơi Normal chính thức; 460/200 XP; người mới 0 XP. | |
| C05 | Số trận, thắng, tỷ lệ | PASS | Một ván thật; người mới 0 trận, tỷ lệ —; API A và C. | |
| C06 | Huy hiệu nổi bật | PASS | Đọc huy hiệu mở khóa, ghim thật, hiển thị trong ranking và hồ sơ. | |
| C07 | Tìm kiếm, sắp xếp, phân trang | PASS | API 22 tài khoản và 4 bộ sắp xếp; UI tìm kiếm và lọc; nút phân trang có kiểm tra dữ liệu API; chưa click trang 2 browser. | |
| C08 | Thứ hạng cá nhân | PASS | Hiển thị rank theo phạm vi tài khoản người xem được phép thấy. | |
| C09 | Hồ sơ người chơi khác | PASS | Dialog đọc dữ liệu thật; bio/status theo ACL; avatar/cover, XP, badges; không công khai lịch sử riêng. | |
| C10 | Mở từ bảng xếp hạng | PASS | Click avatar/tên mở hồ sơ; đóng không mất trang. | |
| C11 | Mở từ lịch sử và biên niên sử | PASS | Roster trận đã hoàn tất; timeline có liên kết actor/target; click roster đã thử. | |
| C12 | Mở từ bạn bè và cộng đồng | PARTIAL | Browser đã click sảnh, ghế trong trận, bạn bè, feed, bình luận, thông báo, Sự nghiệp, biên niên sử, ranking. Public/group chat, journal, feedback, winner và room invite được gắn liên kết nhưng chưa nghiệm thu từng vị trí. Kênh ẩn danh không gắn ID; một số tên trong text log cũ chưa chuyển link. | |
| C13 | Quyền riêng tư và vai bí mật | PASS | API 401, block 404, private bio; không trả vai bí mật; giữ hành vi chat ẩn danh; không phải security audit toàn diện. | |

Quyết định: [ ] APPROVED — sang D; [ ] REVISION — sửa C; [ ] REJECTED.

NOTE giao diện bảng xếp hạng:

NOTE hồ sơ và liên kết:

NOTE thống kê / quyền riêng tư:

NOTE bổ sung:

