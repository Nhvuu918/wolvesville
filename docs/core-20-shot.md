# CORE-20-DEV-01 · Sói Gai Độc và đạn của Xạ Thủ

## Căn cứ và giới hạn

- **SOURCE** · [Nhân vật #20, #25 và #32](../data/character.json), [VH03, VH08, VH09, PH-01](../data/rules/official_merged_118.json). Người bắn hoặc soi #20 mất khả năng trong đêm tiếp theo. #32 có ba viên đạn. Giữ nguyên kiểm tra đạn, giới hạn lượt và điều kiện thắng hiện có.
- **DELEGATED DEV** · [NV23](full50-handover/FULL_ROLE_TRACKER.json) có câu trả lời chưa đánh dấu chốt. Thử cách xử lý từng người sau khi tác động thực tế đã thành công theo [T-COV-20](../data/rules/tests_207.json). Trừ lượt và giải quyết đòn bắn trước khi ghi thương tích. Ghi lúc nộp lệnh có thể phạt cả lệnh bị hủy. Trong hai bộ vai không có chuyển hướng hoặc lớp bảo vệ này, giữ thứ tự soi #25 ở 100 trước đạn #32 ở 150. Kết quả soi vẫn đến riêng #25, hai phản ứng độc lập, không sắp theo thời điểm gửi.
- **DERIVED** · Dùng cùng loại trạng thái thương tích và cùng mốc đêm N+1 với cơ chế soi. Ghi nguồn riêng của phát bắn vào trạng thái nội bộ. Không tạo thông báo tiết lộ vai, nguyên nhân hoặc người bắn. Lỗi ghi SQLite hoàn tác cả lượt và kết quả. Lịch sử và mã kiểm tra của reactive-rules.ts, inspection-rules.ts và service.ts được giữ nguyên.

## Miền thử nghiệm

Chỉ mã kiểm thử gọi trực tiếp withShotInjuryTest với NODE_ENV=test. AsyncLocalStorage giữ ngoại lệ kiểm tra bộ vai của hàm soi trong ngữ cảnh gọi riêng. Phát bắn cần khớp ID trận, luật đã duyệt, bộ vai ổn định và pha đêm. Không đăng ký tổ hợp chơi Normal, thêm endpoint hoặc thay cơ chế kích hoạt.

- [20,25,32] kiểm tra cả hai thứ tự nộp, phân quyền kết quả, một lần chết, một viên đạn, hai người bị thương. Khi #20 chết, phe Dân thắng ngay sau khi chuỗi khép.
- [20,25,32,48] giữ một Sói khác còn sống để kiểm tra đêm N+1 thật. #48 không hành động. Cả #25 và #32 bị khóa, khôi phục ở đêm N+2. Đạn bắn #48 khép trận với hai người thắng phe Dân.

Chưa xét bắn ban ngày trúng #20, đòn bị chặn, xạ thủ khác, hồi sinh, bầy cắn hoặc tổ hợp rộng hơn. Kiểm tra nguồn riêng tư tập trung vào nội dung và người nhận. Chưa chứng nhận kênh suy đoán từ số thứ tự sự kiện, UI, PostgreSQL hoặc bộ vai hoàn chỉnh.

## Tái hiện

```sh
npm run verify:source
npm run build
WV_ARCHIVED_RULE_REGRESSION=1 node --test tests/core-20-shot.test.mjs tests/core-17-judgment.test.mjs tests/official-reactive.test.mjs tests/sprint14-batch01.test.mjs tests/rule-knowledge.test.mjs
```

Các ca mới tạo trận v1.3.3 bằng EngineService trên SQLite, khôi phục biến môi trường sau từng ca. Riêng phép kiểm tra giới hạn đạn dùng bản sao trạng thái. Hoàn tác bằng cách bỏ lần gọi thử và revert commit này trên nhánh xếp sau PR #12. Không cần migration.
