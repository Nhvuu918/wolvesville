# Reproducible QA Runner (`frontend/ui-v2-preview/tests/`)

Chạy độc lập toàn bộ kiểm thử tự động, kiểm tra hồi quy privacy/contract và chụp ảnh `390px` / `768px` / `1440px` cho bản prototype UI V2 (**WV-UI-001R**).

## Yêu cầu
- Python `>= 3.10`
- Gói `playwright` cùng Chromium:
  ```bash
  python3 -m pip install playwright
  python3 -m playwright install chromium
  ```

## Lệnh chạy
```bash
# Chạy full assertions + cập nhật toàn bộ ảnh chụp trong ../screenshots/
python3 frontend/ui-v2-preview/tests/qa_verify.py

# Chỉ chạy assertions (không ghi đè ảnh chụp)
python3 frontend/ui-v2-preview/tests/qa_verify.py --no-screenshots
```

Script tự mở HTTP server tĩnh cục bộ tại `127.0.0.1:<random-port>`, chạy toàn bộ kiểm thử trên Chromium và ghi tóm tắt JSON vào `last-results.json`. Trả mã thoát `0` khi toàn bộ assertion **PASS**, `1` nếu có bất kỳ lỗi nào.
