# Wolvesville — Asset Provenance (`frontend/ui-v2-preview/assets/`)

Tất cả hình ảnh trong thư mục `frontend/ui-v2-preview/assets/` là **tác phẩm minh họa dark-fantasy nguyên bản** được tạo mới riêng cho bản prototype UI V2 (`WV-UI-001`) theo bảng màu đề xuất trong `docs/coordination/DESIGN_SYSTEM.md` (`#0B1120` deep ink, `#131E31` slate, `#D5AE68` warm brass, `#8EB6E8` cool moonlight).

- Không sử dụng hình ảnh bản quyền của trò chơi thương mại bên thứ ba.
- Không tái tạo giao diện độc quyền của sản phẩm khác.
- Không chứa chữ, logo, watermark hay dữ liệu người dùng thật.
- Được tạo bằng công cụ sinh ảnh tích hợp của Antigravity (`image-generator` / Nano Banana) và nén nhẹ bằng `sips` (JPEG quality `78`) để tối ưu dung lượng kho mã (tổng ~1,69 MB cho 7 ảnh độ phân giải cao).

| Tệp | Kích thước | Dung lượng | SHA-256 | Mô tả nội dung | Vai trò sử dụng |
| --- | --- | --- | --- | --- | --- |
| `village-hero.jpg` | 1344×756 | 311 KB | `d3baad99d5d1cc493c79cb46d045cc246c353eb2e1bb49a6b3b0c37aa7d2effc` | Làng cổ sương mù dưới trăng với cổng tam quan đá, mái ngói cong, cây đa/thông và đèn lồng đồng ấm | Nền Màn hình chào & Sảnh chờ |
| `council-night.jpg` | 1344×756 | 239 KB | `59f3b2211a48770ce21935ad027ab5a43ccd309f55ea57a4ed908767f90bef5d` | Sân hội đồng đá hình tròn ban đêm khắc vòng chiêm tinh bằng đồng, chậu than hồng giữa màn sương | Nền Trận đấu (pha Đêm & Quản trò) |
| `council-day.jpg` | 1344×756 | 274 KB | `4f20db09f7a88334294d7ae09f5c0a3bd0d5a1e8839dcf8f6c7e4fefd702bed5` | Sân hội đồng làng cổ lúc bình minh xám-vàng dịu, tia nắng chéo xuyên sương sớm | Nền Trận đấu (pha Ngày, Bỏ phiếu, Bị loại) |
| `victory-dawn.jpg` | 1344×756 | 179 KB | `fd5f6c059be8ef4f11293c2538ddd43a19661053643ddec93bbedccb2657f371` | Bình minh rực vàng trên dãy núi sương mù, đèn trời bay lên trên cổng làng đá | Nền Kết thúc trận đấu |
| `role-bell.jpg` | 864×1152 | 253 KB | `91a88b1a7a72f600611f305a85dd1e15a22a1daba298ddff909b2127e992dd0d` | Chân dung nguyên bản *Người Rung Chuông* cầm chuông đồng cổ dưới cổng đá sương đêm | Thẻ vai trò minh họa |
| `role-oracle.jpg` | 864×1152 | 210 KB | `e21725ca5e423f353ff4b305bbd82c02842bd3c965b78c5e1e85823cc59ef1a2` | Chân dung nguyên bản *Tiên Tri* choàng lụa xanh thẫm nâng gương đồng rạn phát sáng ánh trăng | Thẻ vai trò minh họa |
| `role-wolf.jpg` | 864×1152 | 225 KB | `d50c606bbe0e6f5f5479d0fca35c8bb97dba141c16ea026acf366dad0e73ccc1` | Chân dung nguyên bản *Sói Đạo Tặc* đeo nửa mặt nạ đồng cũ trong rừng sương đêm | Thẻ vai trò minh họa |

## Quyền sử dụng
Tất cả tệp trên được phát sinh dành riêng cho dự án Wolvesville và lưu trực tiếp trong nhánh đề xuất `feat/ui-v2-preview` để chủ dự án duyệt hướng thẩm mỹ trước khi tích hợp ở `WV-UI-002`.

## Biểu tượng giao diện (UI Icons)
Toàn bộ biểu tượng nhỏ (`moon`, `dawn`, `crown`, `bell`, `shield`, `scales`, `chat`, `scroll`, ...) trong `js/icons.js` là SVG hình học viết tay nguyên bản, không dùng thư viện biểu tượng hay CDN bên ngoài.
