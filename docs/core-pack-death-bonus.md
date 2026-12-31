# WV-CORE-ROLE-001 · Quyền cắn sau tử vong của #21 và #86

## Phạm vi nguồn

- **SOURCE** · [Sói Khát Máu và Sói Con](../data/character.json) · [VH03, VH33, VH74, LIFE-03](../data/rules/official_merged_118.json). Ngày N gồm thảo luận và treo cổ. Nếu từ hai người chết trong ngày, #21 cho phép bầy cắn hai mục tiêu vào Đêm N+1. Khi #86 chết trong Đêm N hoặc Ngày N, đêm kế tiếp cũng có trần hai. Không cộng dồn với nhau hoặc với quyền của #48. Không dùng số người còn sống để suy ra số người chết trong ngày.
- **DERIVED · CORE-DEATH-BITE-01** · Tính lại trong một giao dịch đọc từ replay SQLite và thời điểm của từng lần loại người. Dùng pha trước giao dịch vì khi treo cổ, engine có thể chuyển thẳng sang đêm kế tiếp trong cùng lần ghi. Phải khép chuỗi tử vong trước khi mở đêm. Cách này tránh ghi thêm bộ đếm lên bản lưu và tránh cấp lại khi khởi động lại.
- **TEST ONLY** · Chỉ gọi trực tiếp trong môi trường test. Tái sử dụng packContext, lệnh đồng thuận và phân giải B/B. Chỉ thay maxTargets, giữ nguyên danh sách thành viên, thứ tự đại diện, ưu tiên bảo vệ và quyền xem. Không nhận số người chết từ client. Không đăng ký trong factory, không tạo endpoint hoặc thay luật đang chạy.
- **UNVERIFIED** · Chỉ xét các vai Sói 21, 48, 76, 86 và Dân 5, 9, 25, 31, 74, 77, luôn cần #21 hoặc #86. Từ chối tổ hợp có #46 để không cấp sai quyền theo VH23. Từ chối khi không có Sói đủ điều kiện, khi #21 chết hoặc bị khóa, khi có chuyển phe, liên kết, hồi sinh hay chuỗi chưa khép. Chưa xử lý các tương tác này, chưa xét chiến thắng, chưa chứng nhận vai hoặc tổ hợp.

## Kiểm chứng

Phần kiểm thử dựng lịch sử tử vong giả lập trong kho SQLite riêng, dùng dữ liệu nhân vật gốc, máy trạng thái, EventLedger và replay thật. Các ca chọn mục tiêu dùng openPack, submitPack, lockPack, ownPack và commitCandidatePack trên bản sao. Đã phân biệt giới hạn hai mục tiêu với việc từng thành viên phải đồng thuận và từng đòn vẫn chịu bảo vệ của #31. Đây chưa phải một hành trình chơi qua trình duyệt.

```sh
npm run verify:source
npm run build
WV_ARCHIVED_RULE_REGRESSION=1 node --test tests/core-pack-death-bonus.test.mjs tests/sprint15-owner-bb-v2.test.mjs tests/sprint15-bb-live.test.mjs
```

Hoàn tác bằng cách revert commit của nhánh. Không thay dữ liệu hoặc phiên bản, không cần migration.

## CORE-DEATH-BITE-02 · #78 trên cùng lịch sử

Trong lab, `astronomerDeathBiteSnapshot` lấy sổ sự kiện đã replay, trạng thái và hàng đợi đã nhận trong một giao dịch đọc. Chỉ dùng bộ Sói ở trên cùng các vai Dân #25, #74, #78, bắt buộc có #78 sống, không dùng hồ sơ QA hoặc bản phát hành Normal. Thứ tự đại diện được tái tạo từ bản lưu ban đầu theo BB-REP-NEW-01-B. Trước khi phân giải, truyền lại lựa chọn đã khóa từ journal. Bộ xử lý chạy lại các lựa chọn theo quyền từ lịch sử và đối chiếu toàn bộ kết quả khóa, gồm phiên bản trạng thái và trần mục tiêu.

Nhánh này kiểm tra nguồn quyền độc lập. Muốn chạy xuyên suốt với Trăng non và Mưa sao băng, ghép thêm PR #20 (413dfec) trong worktree thử nghiệm rồi chạy

```sh
npm run build
WV_TEST_CORE_78_HISTORY=1 WV_ARCHIVED_RULE_REGRESSION=1 node --test tests/core-pack-death-bonus.test.mjs
```

Các ca ghép dùng lệnh thật của registry #78, ghi kết quả vào journal thử nghiệm riêng và kiểm tra sau khi khởi động lại. Tử vong trước đó vẫn do fixture ghi vào EventLedger. Hai kho không thực hiện giao dịch ghi phân tán. Không ghi kết quả thử nghiệm trở lại trận nguồn. Theo VH43 hai quyền có thể dùng cùng đêm. Việc Trăng non chặn cả hai đòn là giả thiết NV81 trong lab, chưa được kích hoạt. Không đưa snapshot chứa dữ liệu riêng vào API hoặc WS.
