# Wolvesville — Game UI V2 Prototype (`frontend/ui-v2-preview/`)

Bản prototype độc lập thuộc nhiệm vụ **WV-UI-001** (Issue #7), đề xuất hướng thẩm mỹ **Dark Fantasy Việt Nam nguyên bản** cho Wolvesville theo `AGENTS.md` và `docs/coordination/DESIGN_SYSTEM.md`.

> **Phạm vi cô lập tuyệt đối**: Toàn bộ tệp chỉ nằm trong `frontend/ui-v2-preview/`. Không sửa backend, game engine, hợp đồng API/WS, luật chơi, bộ 97 vai trò hay giao diện production hiện tại (`frontend/index.html`, `app.js`, `integration.js`, `style.css`, `immersive.css`, ...).

## Điểm cải tiến nổi bật so với giao diện V1
1. **Scene-first thay cho dashboard phẳng**: Bầu không khí làng sương mù chuyển cảnh động giữa `council-night.jpg` (đêm trăng), `council-day.jpg` (bình minh xám-vàng), `victory-dawn.jpg` (thả đèn trời chiến thắng).
2. **Sân hội đồng vòng tròn chiêm tinh (Desktop/Tablet)**: 8 ghế người chơi xếp quanh vòng tròn đồng cổ (`council-astrolabe`), ở giữa là huy hiệu pha/đồng hồ/hướng dẫn ngắn gọn; tự chuyển thành lưới 2 cột sắc nét trên mobile `390px`.
3. **Loại bỏ hoàn toàn chồng lấp thông báo (Toast Avalanche)**: Chỉ hiển thị tối đa **1 thông báo dạng pill gọn nhẹ** ở vùng an toàn phía trên sân khấu, tự động gom nhóm thông báo trùng (`×3`) kèm hộp lịch sử thông báo (`🔔`), không bao giờ che nút hành động hay thanh điều hướng.
4. **Thẻ vai trò dạng Tarot gọn gàng**: Trình bày tranh minh họa nguyên bản (*Người Rung Chuông*, *Tiên Tri*, *Sói Đạo Tặc*), trạng thái công khai và phần mô tả kỹ năng đóng/mở bằng `<details>`.
5. **Tối ưu di động (`390px`) & khả năng tiếp cận**:
   - Header 1 hàng duy nhất (không rớt 4 dòng như V1).
   - Các vùng phụ (`Vai tôi`, `Trò chuyện`, `Nhật ký`, `Kịch bản`) thu gọn vào bottom sheet (`Escape` để đóng, khôi phục focus).
   - Mục tiêu chạm `>= 44px`, vòng focus rõ nét bằng sắc đồng sáng, hỗ trợ phím mũi tên chuyển ghế, `prefers-reduced-motion` và nút tắt chuyển động thủ công.
6. **Không phụ thuộc thư viện ngoài & Zero Network**: HTML/CSS/ES Modules thuần, kèm Content-Security-Policy nghiêm ngặt `connect-src 'none'` bảo đảm không thể gọi API hay WebSocket.

## Cách chạy xem thử cục bộ
```bash
cd frontend/ui-v2-preview
python3 -m http.server 4173
```
Mở `http://127.0.0.1:4173/`.

### Đường dẫn nhanh theo kịch bản (URL Hash)
- `#view=landing` — Màn hình chào
- `#view=lobby` — Sảnh chờ hội đồng
- `#view=match&scenario=night-select&role=bell` — Đêm · Chọn mục tiêu (2/2)
- `#view=match&scenario=night-waiting&role=wolf` — Đêm · Đang chờ kết quả
- `#view=match&scenario=day-discuss` — Ngày · Thảo luận (mở chat)
- `#view=match&scenario=day-vote&role=oracle` — Ngày · Mở biểu quyết công khai
- `#view=match&scenario=moderator` — Quản trò · Tổng hợp sẵn sàng (chỉ số lượng, không lộ danh tính hành động)
- `#view=match&scenario=eliminated` — Trạng thái đã công bố bị loại
- `#view=match&scenario=endgame` — Kết thúc trận đấu
- Tham số bổ sung: `&long=1` (stress-test nhãn tiếng Việt dài), `&toast=1` (xem thông báo gom nhóm), `&sheet=role` (mở sẵn bottom sheet), `&bar=0` (ẩn thanh chuyển kịch bản).

## Gợi ý ánh xạ tích hợp cho `WV-UI-002` (sau khi duyệt)
| Thành phần V2 | Nguồn dữ liệu / Contract phía ứng dụng thật |
| --- | --- |
| `renderLobby` / room cards | Danh sách phòng công khai từ REST/WS hiện có (giữ nguyên trạng thái admission `16` / `24` / fail-closed) |
| `renderSeat` / `seat-ring` | Projection công khai từng ghế (`seatNo`, `displayName`, `online`, `eliminated`, `voteCount`) — **không** truyền/suy luận vai bí mật của ghế khác |
| `renderRoleCard` | Dữ liệu vai trò riêng được server ủy quyền cho chính viewer |
| `renderActionDock` | Quyền hành động, `minTargets`/`maxTargets`, trạng thái `submitted`/`waiting` và kết quả receipt từ backend |
| Moderator aggregate block | Chỉ nhận số đếm tổng hợp (`totalEligible`, `submitted`, `pending`, `allReady`) từ server |
| `toast-slot` & Alert drawer | Hàng đợi thông báo gom trùng theo `eventKey`, đặt ở vùng an toàn không đè thanh thao tác |
| `renderEndgame` | Kết quả chính thức từ server khi ván kết thúc |

## Tài liệu kèm theo
- [docs/ASSET_PROVENANCE.md](docs/ASSET_PROVENANCE.md) — Nguồn gốc, kích thước, SHA-256 của 7 tranh minh họa nguyên bản.
- [docs/QA_REPORT.md](docs/QA_REPORT.md) — Báo cáo kiểm thử Playwright tự động và danh mục ảnh chụp ở `390px`, `768px`, `1440px`.
