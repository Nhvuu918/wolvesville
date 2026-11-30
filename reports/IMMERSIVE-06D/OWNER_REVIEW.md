# OWNER REVIEW — IMMERSIVE-06D

Owner yêu cầu tiếp tục sau C. A/B/C đã được duyệt. Không push/deploy; E chờ Owner.

| ID | Tiêu chí | Tự kiểm tra | Bằng chứng / phạm vi | Owner Note |
|---|---|---|---|---|
| D01 | Âm thanh tương tác nút | PASS | Web Audio thực; click trong game, không thêm API/gameplay. | |
| D02 | Âm thanh thông báo quản trò | PASS | Banner receipt cũ + cue riêng; browser nhận receipt thật; chưa nghe bằng tai. | |
| D03 | Hiệu ứng chuyển ngày và đêm | PASS | Ván Normal 4 người qua 3 đêm; card chuyển pha. | |
| D04 | Thông báo tiếp nhận kỹ năng | PASS | REST đã xác nhận; nhiều vai gửi hành động thật; không đồng nghĩa thành công. | |
| D05 | Thông báo tất cả đã xác nhận | PARTIAL | Giữ banner và nối cue khi hostProgress chuyển allReceived; không có assertion browser riêng cho cue ready trên source D. | |
| D06 | Thông báo người chết theo quyền công bố | PASS | So sánh publicReportedDead; browser cá nhân + người khác; unit bảo mật trạng thái ngủ đông. | |
| D07 | Hiệu ứng người bị loại | PASS | Card đỏ + trạng thái riêng nổi bật; ghế giữ trạng thái B; không thay đổi quyền hành động. | |
| D08 | Hiệu ứng hồi sinh | PASS | Hồi sinh thật #26 -> #25; card xanh, trạng thái loại biến mất, reduced motion vẫn có chữ. | |
| D09 | Hiệu ứng biểu quyết | PASS | Mở, gửi phiếu, kết quả server; test dedup hủy phiếu, không suy ra trọng số. | |
| D10 | Victory và Defeat | PASS | Fullscreen kết quả thắng/thua thật, CSS vào cảnh, cue theo winnerIds; chưa ghi track âm thanh riêng. | |
| D11 | Cài đặt âm lượng và tắt hiệu ứng | PASS | Nút SFX nhanh, settings nghe thử, 0 oscillator mới sau mute; dùng giảm chuyển động để tắt animation. Chưa nghiệm thu lưu setting qua restart riêng D. | |
| D12 | Reduced Motion | PASS | Browser animationName none ở hồi sinh; CSS theo OS và setting. | |
| D13 | Tác động hiệu ứng đến hiệu năng | PARTIAL | 30 thao tác median 0.1ms, cùng DOM; chưa đo FPS/CPU dài hạn, 16 theme riêng D, WAN, phòng đông. | |

Quyết định: [ ] APPROVED — sang E; [ ] REVISION — sửa D; [ ] REJECTED.

NOTE hiệu ứng / bố cục:

NOTE âm thanh:

NOTE thông báo / logic:

NOTE hiệu năng / bổ sung:
