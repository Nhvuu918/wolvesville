# Wolvesville IMMERSIVE-06 — Owner Release Review

Bản tích hợp A (Core & Performance), B (Game Room Revolution), C (Community & Rankings), D (Immersive Experience), E (Final Integration). Owner đã duyệt A–D; E chờ Owner. FULL-5/FULL-50 đóng băng. Không tự push hay deploy. Không thay đổi Game Engine, luật nhân vật, schema migration 012, Reward Policy hoặc dữ liệu người dùng.

## Cập nhật repository đang chạy IMMERSIVE-05.1
1. Chọn thời điểm không có trận đang diễn ra. Sao lưu PostgreSQL bằng tính năng backup của Railway hoặc quy trình `pg_dump` bảo mật; kiểm tra khả năng khôi phục trước khi cập nhật. Không xóa Postgres, volume, domain, DATABASE_URL hoặc đưa secrets/database lên GitHub.
2. Tải **Wolvesville_IMMERSIVE06_Release_From_05_1.patch** vào Downloads. Mở Terminal tại đúng thư mục Git đang dùng, `git status` (working tree sạch), `git branch --show-current` (main). `git pull --ff-only origin main` để lấy commit hiện tại. Bản vá dành riêng cho 05.1 đã bao gồm CI hotfix. Nếu bạn vẫn ở 05.0, áp dụng bản vá 05.1 trước; nếu đã áp dụng A–D hoặc có sửa riêng, không ép apply.
3. Kiểm tra `git apply --check --index ~/Downloads/Wolvesville_IMMERSIVE06_Release_From_05_1.patch`. Nếu lỗi, dừng và đối chiếu phiên bản; không dùng `--force`, không tự xóa file.
4. `git apply --index ~/Downloads/Wolvesville_IMMERSIVE06_Release_From_05_1.patch`, `git diff --cached --stat`, `npm install`, `npm run build`, `npm run verify:source`. Kiểm tra không stage secrets, database, node_modules. Lockfile mới có thể commit riêng nếu dependency hợp lệ.
5. `git commit -m "Release Wolvesville IMMERSIVE-06"` và `git push origin main`. Không force push.
6. GitHub Actions phải PASS toàn bộ, bao gồm PostgreSQL bắt buộc (`WV_REQUIRE_POSTGRES=1`). Đừng tắt Wait for CI nếu có lỗi. Railway Pre-deploy `npm run db:migrate`, Start `npm start`, Healthcheck `/ready`, Timeout 120s, 1 Replica, Serverless OFF. Giữ nguyên các 8 biến hiện có; không bật cờ QA/DEV/Demo trên cloud. Không sửa schema thủ công.
7. Xác nhận deployment mới ACTIVE, `/ready` trả HTTP 200, không có lỗi migration hoặc restart lặp. Đăng nhập tài khoản cũ, kiểm tra Player ID, avatar, bạn bè, XP, bộ vai, bảng xếp hạng, lịch sử. Hai trình duyệt/thiết bị chơi một trận Normal chính thức, kiểm tra WSS, thông báo, âm thanh, hồ sơ và tự đóng phòng. Xác minh sau restart. Chỉ sau đó mở rộng chơi thử.

## Rollback
Nếu CI FAIL: chưa deploy commit mới, giữ nguyên service. Nếu Railway đã deploy mà có lỗi: dùng rollback tới deployment trước đang hoạt động hoặc `git revert` đúng commit cập nhật và push, giữ Wait for CI. Không reset DB. Migration 012 và cấu trúc DB không đổi; bản cũ có thể không hiểu một số trạng thái phòng mới (sức chứa được chốt khác trước). Kiểm tra không có ván đang diễn ra trước rollback. Backup là phương án khôi phục cuối, không tự restore ghi đè dữ liệu mới.

## Chạy thử độc lập trên Mac
Giải nén Full Source vào folder khác: `npm install && npm run build && npm run verify:source`. `WV_PUBLIC_ORDINARY_VOTE=1 WV_GROUP_CHAT_DAY_NIGHT=1 WV_LIFE_MODULES_DEV_NORMAL=1 npm run dev:demo`. URL mặc định http://127.0.0.1:3212. Không trỏ đến DB cloud thật. Normal DEV không nhận XP chính thức. Có thể chạy kiểm thử upgrade riêng: `node scripts/verify-immersive06-upgrade.mjs /path/to/built-05.1` (script tự tạo SQLite tạm, không dùng DB thật). Backend hồi quy: `WV_ARCHIVED_RULE_REGRESSION=1 node --test --test-concurrency=4 tests/*.test.mjs`.

## Giới hạn
PostgreSQL live, Docker fresh install, Railway/WSS Internet, Mac native, room đông, FPS/CPU, tải nhiều tài khoản/lịch sử, kiểm toán bảo mật/WCAG đầy đủ, chất lượng âm thanh thực tế và mọi link trong mode đặc biệt còn cần nghiệm thu. Đây là Release Candidate chờ Owner và GitHub CI cloud, không phải competitive production certificate.
