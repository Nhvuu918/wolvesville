# OWNER REVIEW — IMMERSIVE-06B
Baseline: IMMERSIVE-06A, A đã được Owner duyệt bằng yêu cầu chuyển B. Phạm vi chỉ Giai đoạn B. PASS theo phạm vi kiểm thử, không phải production certification.

| ID | Tiêu chí | Tự kiểm tra | Bằng chứng | Owner Note |
|---|---|---|---|---|
| B01 | Thiết kế lại phòng chờ | PASS | create-room, lobby-host, lobby-member, normal-config; ván 4 người + ván 2 người | |
| B02 | Dashboard quản trò | PASS | moderator-night, moderator-day, moderator-mobile-control; chỉ quyền hiện hữu | |
| B03 | Giao diện người chơi | PASS | player-night, player-day, player-mobile-action | |
| B04 | Background mới | PASS | SVG nền cũ bị bỏ khỏi live DOM; nền CSS tĩnh ngày/đêm; theme audit | |
| B05 | Danh sách người chơi | PASS | 4 ghế, đánh dấu bản thân/đã công bố loại; không lộ vai | |
| B06 | Khu vực sử dụng kỹ năng | PASS | Normal 2 và DEV Normal 4; kỹ năng 1 và 2 mục tiêu | |
| B07 | Khu vực biểu quyết | PASS | 2 vòng vote, phiếu thật, chuyển pha và kết quả | |
| B08 | Khu điều phối | PASS | nhận lệnh, tiếp nhận, xác nhận, chuyển pha; không thêm quyền | |
| B09 | Pha và trạng thái rõ | PASS | round bar, đồng hồ server, số liệu công bố, trạng thái người chơi | |
| B10 | Responsive desktop/mobile | PASS | 16 theme × 2 kích thước; 5 vùng màu chính ≥4.5:1, không tràn ngang; chưa nghiệm thu mọi thiết bị | |
| B11 | Bảo toàn Wheel of Fate | PASS | mở/đóng trong ván thật; mã Wheel giữ nguyên; chưa chạy toàn bộ browser Wheel ở B | |
| B12 | Chụp đầy đủ giao diện thực tế | PASS | 49 ảnh, gallery HTML, manifest, log; phạm vi giao diện B và 16 theme | |

Quyết định Owner: [ ] APPROVED — chuyển C; [ ] REVISION — sửa B; [ ] REJECTED.

- NOTE giao diện / nền / bố cục:
- NOTE quản trò / người chơi / biểu quyết:
- NOTE mobile / theme / hiệu năng:
- NOTE bổ sung:

Chưa deploy. Giai đoạn C (ranking + profile UI) và D (FX/SFX/death notification) chưa bắt đầu. Full regression, PostgreSQL Live, Mac native, thiết bị vật lý và WAN latency pending. B11 chỉ nghiệm thu mở/đóng trên UI mới; không chứng nhận lại toàn bộ vòng quay.
