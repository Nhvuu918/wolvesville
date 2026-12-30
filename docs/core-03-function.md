# CORE-03-DEV-01 · Sói Tiên Tri

**Nguồn.** [Nhân vật #3](../data/character.json), [NV03 đã chốt](full50-handover/FULL_ROLE_TRACKER.json#L185) và [WV-A03-FUNCTION-INSPECTION](../data/rules/s15_maturity_atomic_branch_registry.json#L1815) cho phép chọn một người khác còn sống mỗi đêm. Với người có nhiều kỹ năng, kết quả riêng là “mục tiêu có đa kĩ năng”. [S15-OWNER-SEER-01](../data/rules/sprint15_owner_seer_correction.json) quy định #25 soi hào quang và #74 soi vai chính xác. Dùng quyết định này để đối chiếu ba kiểu kết quả của T-COV-03 trên #36.

**Phạm vi thử.** Chỉ dùng bộ [3,25,31,32,33,36,74]. Từ mô tả nhân vật suy ra #25/#74 soi, #31 bảo vệ, #32 giết người, #33/#36 có nhiều kỹ năng. Giới hạn toàn bộ bộ vai từ đầu để không lộ vai qua phản hồi gửi lệnh. Chưa có bảng phân loại cho 97 vai. Không dùng bảng này cho #81 hoặc Dorothy. Mức 100 theo nhóm soi hiện có, thực thi sau khóa. VH10 và PH-01 do engine hiện có xử lý.

**Cách ly.** Đăng ký thủ công trong môi trường test với tên fixture.3.inspect-function. EngineService yêu cầu cho phép fixture ở cả bước nộp và phân giải. Không thêm đường dẫn API, giao diện, bộ vai Normal hay sửa bản lưu. Bỏ đăng ký và revert commit để hoàn tác.

**Kiểm chứng.** Chạy từ thư mục gốc.

```sh
npm run verify:source
npm run build
WV_ARCHIVED_RULE_REGRESSION=1 node --test tests/core-03-function.test.mjs tests/official-rules.test.mjs tests/official-reactive.test.mjs tests/rule-knowledge.test.mjs
```

EngineService với fixture tạo ván thử v1.3.2 trên SQLite. Kiểm tra lượng dùng, đổi đêm, gửi lại, khởi động lại, replay, khóa trước soi ở hai thứ tự gửi, chết sau khi nộp, quyền đọc của từng người và rollback. Trên v1.3.3 chỉ kiểm tra hợp đồng adapter, so sánh kết quả bằng hai hàm soi gốc và xác nhận dịch vụ thông thường từ chối. Chưa chạy đồng thời ba lệnh soi trong cùng ván. Chưa chứng minh quyền riêng tư của số thứ tự sự kiện qua mạng.

**Giới hạn.** Khi chỉ còn #3, NV03 yêu cầu chuyển thành Sói thường ngay. Thử nghiệm từ chối lệnh mới và rollback nếu xảy ra chuyển đổi trong lúc xếp hàng. Chưa cài chuyển đổi, từ bỏ, cắn bầy, điều kiện thắng hoặc nhiễu Q13-11. Bộ vai này không có #10. Chưa xác minh trình duyệt, PostgreSQL hay trận thật.
