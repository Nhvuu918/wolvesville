# QA Report — UI V2 Isolated Prototype (`WV-UI-001`)

- **Branch**: `feat/ui-v2-preview`
- **Base SHA**: `4b3fc9a30882a9ce262f37ff8d2350afdf342ddb`
- **Môi trường kiểm thử**: Chromium (Playwright Python 3.13, `device_scale_factor=1`), phục vụ tĩnh qua `127.0.0.1` (cô lập hoàn toàn, không backend/API/WS).
- **Chính sách bảo mật**: `<meta http-equiv="Content-Security-Policy" content="... connect-src 'none' ...">`.

## Kết quả kiểm thử tự động & trực quan

| Hạng mục | Tiêu chí | Kết quả thực tế | Trạng thái |
| --- | --- | --- | --- |
| Console / Page errors | 0 lỗi | `0` console error, `0` page error | **PASS** |
| Network isolation | 0 yêu cầu ngoài / API / WS | `0` external request, `0` failed request | **PASS** |
| Tài nguyên hình ảnh | Tất cả `<img>` load đầy đủ | `0` broken image (7/7 tranh nguyên bản) | **PASS** |
| Horizontal overflow | `scrollWidth <= innerWidth + 1` ở 19 ảnh (`390`, `768`, `1440`) | `0` lỗi overflow | **PASS** |
| Zoom 200% proxy | Viewport `720×600` (tương đương `1440` ở mức zoom 200%) | `0px` horizontal overflow | **PASS** |
| Touch target mobile | Mọi nút/input hiển thị ở `390px` cao `>= 44px` | `0` control nhỏ hơn 44px | **PASS** |
| Toast không che nút chính | Toast không chồng lên `.action-dock` hay `.btn-brass` | `0` overlap | **PASS** |
| Toast deduplication | Gửi 3 lần cùng `key` chỉ hiển thị 1 pill có badge `×3` | `count=1`, `badge="×3"` | **PASS** |
| Vòng hội đồng Desktop/Tablet | Không ghế nào chồng vào vòng tròn trung tâm (kiểm tra circle-vs-rect) | `0` overlap (kể cả khi có badge phiếu bầu) | **PASS** |
| Luồng chọn mục tiêu & xác nhận | `Xác nhận` bị khóa khi `1/2`, mở khi `2/2`, hiện receipt sau xác nhận | `disabled→enabled→receipt` | **PASS** |
| Luồng điều hướng chính | Landing → Lobby → Match | Cả 2 chuyển cảnh thành công | **PASS** |
| Điều hướng bàn phím | Phím `ArrowRight` chuyển focus giữa ghế hợp lệ | `s1` → `s2` | **PASS** |
| Mobile bottom sheet | Mở `Vai tôi`, đóng bằng `Escape` | Mở `role="dialog"`, đóng bằng `Esc` | **PASS** |
| Reduced motion | `prefers-reduced-motion: reduce` triệt tiêu animation | `animationDuration = 1e-05s` | **PASS** |
| Kiểm tra nhãn tiếng Việt dài | `&long=1` không vỡ layout, cắt gọn bằng ellipsis | Đã xác minh trực quan ở `match-long-labels-toast-1440.png` | **PASS** |
| Toàn vẹn kho mã (`npm run verify:source`) | 97 vai, 118 luật, 207 test specs, manifest frontend cũ nguyên vẹn | Chưa sửa bất kỳ tệp nào ngoài `frontend/ui-v2-preview/` | **PASS** (xem PR check) |
| Kiểm thử backend / PG / multiplayer thật | Thuộc phạm vi tích hợp `WV-UI-002`, không áp dụng cho prototype cô lập | Không thực thi trên prototype dữ liệu giả lập | **NOT RUN** |

## Các lỗi đã phát hiện & khắc phục trong vòng QA
1. **`applyHashPreset()` không reset `activeSheet`/`activeToast`/`longLabels`** khi chuyển hash trong cùng phiên → Đã sửa để đồng bộ sạch theo URL hash và hủy timer toast cũ (`clearToastTimerOnly()`).
2. **Focus bàn phím bị mất nếu toast tự đóng gây re-render** → Đã lưu/khôi phục focus theo `data-seat-id` trong `render()`.
3. **Chồng nhẹ góc dưới badge phiếu bầu (Ghế 1) sát vòng tròn trung tâm ở `day-vote` 1440px** → Đã tăng bán kính dọc `ry` (`196px → 212px`), `council-arena min-height: 548px` và tinh chỉnh `council-center` (`244px`) → xác minh `0` collision.
4. **Copy không nhất quán ở màn Quản trò** (`6 / 7` ở footer vs `7 / 7` ở thẻ thống kê) → Đã đồng bộ về `7 / 7`.
5. **Toast ở desktop che một phần thanh chip kịch bản phía trên** → Đã chuyển vị trí toast desktop về `bottom: 16px` căn giữa (giữ `top` an toàn trên mobile để không chạm thanh hành động cố định dưới đáy).
6. **Khung ảnh vai trò trong mobile bottom sheet quá cao** khiến nhãn `Mô tả kỹ năng` bị đẩy xuống dưới → Đã thêm tỷ lệ riêng `.sheet-panel .role-art-frame` (`aspect-ratio: 4 / 3.1; max-height: 290px`).
7. **Thống nhất tên thương hiệu `WOLVESVILLE`** thay cho `WOLFVILLE` trên màn hình chào và sảnh chờ.

## Danh mục ảnh chụp (`screenshots/`)
| View | 1440px | 768px | 390px |
| --- | --- | --- | --- |
| Landing | `landing-1440.png` | `landing-768.png` | `landing-390.png` |
| Lobby | `lobby-1440.png` | `lobby-768.png` | `lobby-390.png` |
| Match · Đêm (Chọn mục tiêu) | `match-night-1440.png` | `match-night-768.png` | `match-night-390.png` |
| Match · Ngày (Bỏ phiếu) | `match-day-vote-1440.png` | — | `match-day-vote-390.png` |
| Match · Quản trò (Tổng hợp) | `match-moderator-1440.png` | — | `match-moderator-390.png` |
| Match · Đang chờ | `match-waiting-1440.png` | — | — |
| Match · Đã bị loại | — | — | `match-eliminated-390.png` |
| Match · Kết thúc | `match-endgame-1440.png` | — | `match-endgame-390.png` |
| Mobile Bottom Sheet (`Vai tôi`) | — | — | `match-mobile-sheet-390.png` |
| Stress-test nhãn dài + Toast gộp | `match-long-labels-toast-1440.png` | — | — |

## Hạn chế còn lại (cần giải quyết khi tích hợp `WV-UI-002`)
- Chưa kết nối API/WS/tài khoản thật, chưa có font `Be Vietnam Pro` / `Cormorant Garamond` self-host (đang dùng system fallback tiếng Việt sắc nét để bảo đảm zero outbound request).
- Chưa có minh họa chân dung riêng cho toàn bộ 97 nhân vật (prototype minh họa 3 vai tiêu biểu: *Người Rung Chuông*, *Tiên Tri*, *Sói Đạo Tặc*).
- Chưa chạy kiểm thử trình đọc màn hình thực tế (VoiceOver / NVDA) và kiểm thử đa phiên staging (thuộc giai đoạn tích hợp `WV-UI-002`).
