# Visual Review Package & Font / Art Direction Proposal (`WV-UI-001R`)

Tài liệu tổng hợp ngắn gọn phục vụ **chủ dự án duyệt hướng thẩm mỹ** (PR #9) và hoạch định **font self-host + pipeline art 97 vai** trước giai đoạn `WV-UI-002` (Issue #10). Không thay đổi role registry, luật chơi hay đưa tài nguyên mới vào production.

---

## 1. Visual Review Package (8 màn hình đại diện — không cần mở lẻ 24 ảnh)

Tất cả ảnh dưới đây nằm trong `frontend/ui-v2-preview/screenshots/` và phản ánh đúng giao diện hiện tại:

| Thứ tự | Màn hình đại diện | Tệp | Điểm cần duyệt |
| --- | --- | --- | --- |
| 1 | **Màn hình chào (Desktop)** | `landing-1440.png` | Bầu không khí làng cổ Việt sương đêm, tiêu điểm 1 nút chính `Bước vào hội đồng` |
| 2 | **Sảnh chờ (Desktop / Mobile)** | `lobby-1440.png`, `lobby-390.png` | Bố cục thẻ phòng thoáng, gắn nhãn fixture minh họa rõ ràng |
| 3 | **Trận đấu · Đêm (Desktop / Tablet / Mobile)** | `match-night-1440.png`, `match-night-768.png`, `match-night-390.png` | Vòng hội đồng đồng cổ (Desktop/Tablet) ↔ lưới 2 cột (Mobile), thanh `Chờ điều phối` không đếm ngược giả |
| 4 | **Trận đấu · Biên nhận riêng (`PLAYER_PRIVATE`)** | `match-private-receipt-1440.png` | Tab **Riêng** cách ly mục tiêu hành động khỏi **Nhật ký công khai** |
| 5 | **Trận đấu · Ngày Bỏ phiếu (`DECLARED_ORDINARY_V1`)** | `match-day-vote-1440.png` | Chuyển sắc bình minh xám-vàng dịu, huy hiệu số phiếu công khai rõ nét |
| 6 | **Quản trò (`allReceived: true / false`)** | `match-moderator-1440.png`, `match-moderator-waiting-1440.png` | Chỉ hiển thị cờ boolean + `command`, không số đếm hay danh tính hành động |
| 7 | **Đông người (12 ghế) & Mobile Sheet** | `match-roster-12-1440.png`, `match-mobile-sheet-390.png` | Tự động chuyển grid fallback 4 cột (desktop) / 2 cột (mobile), thẻ vai đọc trọn trong bottom sheet |
| 8 | **Kết thúc chính thức (`FACTION_WIN`)** | `match-endgame-1440.png`, `match-endgame-390.png` | Bình minh thả đèn trời, ánh xạ từ `winnerIds` (kể cả thành viên đã loại) |

### Phân biệt rõ kết quả rà soát
- **Lỗi giao diện khách quan đã tìm & sửa**:
  1. `match-endgame-390.png`: nút quay về sảnh ở góc trái bị co nhỏ do `flex` thiếu `flex-shrink: 0` và dùng `.btn-subtle` thay vì `.btn-icon` → **ĐÃ SỬA** (`min-width: 44px`, bổ sung kiểm tra `width >= 32px` trong `tests/qa_verify.py`).
  2. (Từ vòng trước) `.feed-scope-note` ngắt cột dọc hẹp, toast desktop sát dòng disclaimer, `match-day-vote` góc badge phiếu sát vòng trung tâm → **ĐÃ SỬA**.
- **Độ tương phản WCAG (đo trực tiếp trên `styles/tokens.css`)**:
  - **12/12 cặp màu đạt AA (`>= 4.5:1`)**; **9/12 cặp đạt AAA (`>= 7.0:1`)** (`#EDF1F7/#0B1120 = 16.61:1`, `#D5AE68/#131E31 = 8.02:1`, `#8EB6E8/#131E31 = 7.96:1`, `#66C9A3/#131E31 = 8.31:1`, `#0B1120/#D5AE68 = 9.04:1`). Các cặp phụ thấp nhất (`#7F90AA/#131E31 = 5.15:1`) vẫn đạt AA.
- **Đề xuất cải thiện thẩm mỹ (KHÔNG tự ý làm khi chưa duyệt)**:
  - Có thể thêm hiệu ứng vignette/viền sáng rất nhẹ khác biệt giữa 3 phe (`dan` / `soi` / `phe3`) ở khung ảnh vai trò trong `WV-UI-002`.
  - Khi tích hợp bản thật, bỏ thanh `Kịch bản:` ở đầu màn hình trận đấu → sân khấu sẽ thoáng hơn thêm ~48px.
- **Quyết định cần chủ dự án phê duyệt**:
  1. Chốt hướng mỹ thuật làng cổ Việt Nam Dark Fantasy (bảng màu `#0B1120 / #131E31 / #D5AE68 / #8EB6E8`).
  2. Chốt phong cách minh họa bán tả thực (thay cho vector chibi `frontend/assets/illustrated/*.svg` 4–5 KB hiện tại).
  3. Chốt ưu tiên đầu tư art cho bộ vai Normal trước hay giữ fallback vector tạm thời cho các vai chưa vẽ.

---

## 2. Accessibility Manual Checks — Trạng thái trung thực

| Hạng mục | Trạng thái | Ghi chú / Hướng dẫn kiểm thử ngắn |
| --- | --- | --- |
| Keyboard-only (ghế, tablist, dialog trap, `Esc`) | **PASS (automated)** | Đã xác minh bằng `tests/qa_verify.py` (`ArrowRight` ghế & tab, `Home/End`, `Shift+Tab` trap, focus return) |
| Focus visibility & WCAG contrast | **PASS (measured)** | Vòng `outline: 2px solid #E8CA8C` rõ nét; 12/12 cặp màu token đạt AA |
| `prefers-reduced-motion` | **PASS (automated)** | `animationDuration = 1e-05s` |
| **VoiceOver (macOS)** | **NOT RUN** | Môi trường tự động không nghe/điều khiển VoiceOver GUI. Hướng dẫn: bật `Cmd+F5` → mở preview → Tab qua `Bỏ qua đến nội dung chính`, ghế hội đồng (`aria-label` + `aria-pressed`), 3 tab `Chat/Nhật ký/Riêng` (`role="tabpanel"`), thông báo live (`role="status"`). |
| **NVDA (Windows)** | **NOT RUN** | Không có môi trường Windows. Hướng dẫn: chạy NVDA + Firefox/Chrome, kiểm tra đọc `aria-live="polite"` khi gom toast `×3` và `Esc` đóng dialog trả focus. |
| **Native browser zoom 200% (`Cmd/Ctrl +`)** | **NOT RUN** | Đã chạy automated reflow proxy `720×450` (`0px` overflow); cần kiểm tra thủ công trên Chrome/Safari ở `200%` để xác nhận font scaling & `sticky` dock không che nội dung. |

---

## 3. Kế hoạch Font Self-Host (READ-ONLY / PLANNING)

| Tiêu chí | `Be Vietnam Pro` (UI / Body) | `Cormorant Garamond` (Display / Heading) |
| --- | --- | --- |
| Giấy phép | **SIL OFL 1.1** (miễn phí thương mại, được self-host/subset) | **SIL OFL 1.1** (miễn phí thương mại, được self-host/subset) |
| Hỗ trợ tiếng Việt | Thiết kế gốc cho tiếng Việt, dấu kép (`ế, ộ, ử`) sắc nét ở cỡ nhỏ | Hỗ trợ đầy đủ khối ký tự tiếng Việt (cần test kỹ dấu chồng trên `<h1>`/`<h2>` cỡ lớn; giữ `line-height >= 1.15`) |
| Định dạng & subsetting | `WOFF2` subset `latin` + `vietnamese`, chỉ tải 4 weight cần (`400, 500, 600, 700`) | `WOFF2` subset `latin` + `vietnamese`, chỉ tải `600, 700` |
| Hiệu năng & offline | `font-display: swap`, `<link rel="preload">` cho weight `400/700`, cache dài hạn, **0 request tới Google Fonts CDN** (tương thích CSP `font-src 'self'`) | Tải lazy hoặc preload chỉ khi vào Landing/Endgame; vẫn an toàn offline |
| Fallback stack | `"Be Vietnam Pro", "SF Pro Text", "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif` | `"Cormorant Garamond", "Palatino Linotype", Georgia, serif` |

> **Thực thi đề xuất**: Chỉ thêm tệp `.woff2` (kèm tệp `OFL.txt` gốc) trong giai đoạn `WV-UI-002` sau khi chủ dự án duyệt. Giữ nguyên zero external requests trong prototype.

---

## 4. Định hướng hệ thống hình ảnh & Pipeline cho 94 vai còn lại (READ-ONLY)

### Hiện trạng dữ liệu đã xác minh (`data/character.json`)
- Tổng số nhân vật chính thức: **97 vai** (`dan`: **40**, `soi`: **26**, `phe3`: **31**).
- Tài nguyên hiện có trong production (`frontend/assets/`):
  - `illustrated/`: **97 tệp SVG** vector chibi (~3,9–4,8 KB/tệp).
  - `portraits/`: **101 tệp SVG** biểu tượng hình học (~656 B/tệp).
- Tài nguyên V2 preview đã tạo (để duyệt phong cách): **3/97** chân dung bán tả thực (*Người Rung Chuông*, *Tiên Tri*, *Sói Đạo Tặc*) + **4** cảnh nền (`village-hero`, `council-night`, `council-day`, `victory-dawn`).

### Pipeline đề xuất (tái sử dụng, kiểm soát chất lượng, chi phí thấp)
1. **Giữ nguyên Role ID**: Đặt tên file theo ID chính thức (`<id>.webp` / `<id>.jpg` cho thẻ 3:4, không đổi `character.json`).
2. **Triển khai theo đợt ưu tiên (Batch Gate)**:
   - **Đợt 1**: Các vai nằm trong 16 bộ cổ điển mặc định của Normal.
   - **Đợt 2**: Các vai bổ sung trong phạm vi 24 bộ đã duyệt.
   - **Đợt 3**: Các vai còn lại (tổng hợp đủ 97 vai khi sản phẩm mở rộng).
   - *(Mọi vai chưa có tranh V2 mới vẫn fallback an toàn về `frontend/assets/illustrated/<id>.svg` hiện có — không bao giờ gãy ảnh!)*
3. **Style Lock & Quy tắc prompt chuẩn hóa theo phe**:
   - **Dân làng (`dan`, 40)**: ánh trăng lạnh `#8EB6E8` + đồng ấm `#D5AE68`, chất liệu vải chàm/gỗ/đá Việt cổ, khí chất cảnh giác/bình tĩnh.
   - **Sói (`soi`, 26)**: sương tối `#0B1120` + viền đỏ rượu `#E88B89` + đồng xỉn, mặt nạ/áo choàng bóng tối.
   - **Phe Ba (`phe3`, 31)**: tương phản hổ phách/ngọc/xám khói độc lập, silhouette khác biệt rõ với 2 phe trên.
   - **Bắt buộc**: không text/watermark/logo, tỷ lệ `3:4` (`864×1152`), crop mặt vùng trên `20%–35%` để hiển thị tốt cả ở khung thẻ desktop và mobile bottom sheet (`4:3.1`).
4. **Cổng kiểm soát chất lượng (QA & Provenance Gate)**:
   - Nén chuẩn `WebP`/`JPEG` (~150–250 KB/ảnh → 97 ảnh ≈ 18–22 MB, lazy-load theo vai hiện tại thay vì preload toàn bộ!).
   - Duyệt mắt người theo lô (không chữ lạ, không méo tay/mặt, đồng nhất bảng màu).
   - Tự động cập nhật manifest `ASSET_PROVENANCE.md` (ID, prompt seed/notes, SHA-256, kích thước, license/origin) bằng script kiểm tra tự động trước khi commit.
