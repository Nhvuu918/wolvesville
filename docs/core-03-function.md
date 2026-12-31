# CORE-03-DEV-01 · Sói Tiên Tri

**Nguồn.** [Nhân vật #3](../data/character.json), [NV03 đã chốt](full50-handover/FULL_ROLE_TRACKER.json#L185) và [WV-A03-FUNCTION-INSPECTION](../data/rules/s15_maturity_atomic_branch_registry.json#L1815) cho phép chọn một người khác còn sống mỗi đêm. Với người có nhiều kỹ năng, kết quả riêng là “mục tiêu có đa kĩ năng”. [S15-OWNER-SEER-01](../data/rules/sprint15_owner_seer_correction.json) quy định #25 soi hào quang và #74 soi vai chính xác. Dùng quyết định này để đối chiếu ba kiểu kết quả của T-COV-03 trên #36.

**Phạm vi thử.** Chỉ dùng bộ [3,25,31,32,33,36,74]. Từ mô tả nhân vật suy ra #25/#74 soi, #31 bảo vệ, #32 giết người, #33/#36 có nhiều kỹ năng. Kiểm tra toàn bộ tổ hợp ngay từ đầu để không lộ vai qua phản hồi gửi lệnh. Chưa có bảng phân loại cho 97 vai. Không dùng bảng này cho #81 hoặc Dorothy. Mức 100 theo nhóm soi hiện có, thực thi sau khóa. VH10 và PH-01 do engine hiện có xử lý.

**Cách ly.** Đăng ký thủ công trong môi trường test với tên fixture.3.inspect-function. EngineService yêu cầu cho phép fixture ở cả bước nộp và phân giải. Không thêm đường dẫn API, giao diện, bộ vai Normal hay sửa bản lưu. Bỏ đăng ký và revert commit để hoàn tác.

## CORE-03-DEV-02 · Chuyển thành Sói thường

**Nguồn.** [NV03](full50-handover/FULL_ROLE_TRACKER.json#L185) chốt thời điểm tự động ngay khi những Sói khác đã chết. [Hai nhánh chuyển đổi](../data/rules/s15_maturity_atomic_branch_registry.json#L1847) và mô tả gốc #3 cũng cho phép tự từ bỏ chức năng. Không có ID riêng cho Sói thường trong tổ hợp này.

**Cơ chế.** `createWolfSeerLab(repo)` tạo bộ xử lý riêng trên cùng kho SQLite với EngineService. Trong tổ hợp cố định chỉ có hai Sói. Khi #33 chết chính thức và #3 còn sống, cùng giao dịch ghi trạng thái Sói thường ngay sau sự kiện tử vong. Dấu chuyển đổi tồn tại suốt ván, dùng một lần, giữ nguyên hai ID nhân vật, phe và lịch sử. Cơ chế này theo cách lưu trạng thái của #55 nhưng dùng dấu riêng. Sau đó máy chủ từ chối soi và từ bỏ lần nữa. Chỉ `wolfSeerSelfView` của chính người chơi đã xác thực trả về tên Sói thường. Hai nguyên nhân chuyển đổi có dấu nội bộ khác nhau.

**Thử nghiệm được ủy quyền.** Nguồn chưa ấn định cửa sổ tự từ bỏ. Lệnh `fixture.3.renounce` không nhận mục tiêu. Thử cho #3 chọn vào NIGHT_COLLECT, xử lý ở mức 15 sau khóa mức 5 và trước lượt soi. Chưa chấp nhận kết hợp soi và tự từ bỏ cùng đêm vì chưa có thứ tự được xác minh. Cách thử này ngăn việc từ bỏ sau khi đã nhận thông tin riêng. Không tự động cấp quyền cắn. Tháo bộ xử lý thử nghiệm để tắt cả hai nhánh.

**Ranh giới.** PH-01 bảo toàn lệnh soi đã nộp nếu chính #3 chết. Khi #33 chết lúc lệnh soi #3 chưa thực thi, PH-01 không quyết định số phận lệnh đó. Thử nghiệm trả RULE_UNRESOLVED và hoàn tác toàn bộ giao dịch. Mô phỏng cái chết đơn lẻ bằng fixture ở DAY_RESOLVE và NIGHT_RESOLVE. Chưa xử lý treo cổ và báo thù của #33, nhiều người cùng chờ chết, vòng hồi sinh, chiến thắng hay thay đổi quyền cắn.

## Kiểm chứng

Chạy từ thư mục gốc.

```sh
npm run verify:source
npm run build
WV_ARCHIVED_RULE_REGRESSION=1 node --test tests/core-03-function.test.mjs tests/core-03-conversion.test.mjs tests/official-rules.test.mjs tests/official-reactive.test.mjs tests/rule-knowledge.test.mjs
```

EngineService với fixture tạo ván thử v1.3.2 trên SQLite. Kiểm tra lượng dùng, đổi đêm, gửi lại, khởi động lại, replay, khóa trước soi ở hai thứ tự gửi, chết sau khi nộp, quyền đọc của từng người và rollback. Trên v1.3.3 chỉ kiểm tra hợp đồng adapter, so sánh kết quả bằng hai hàm soi gốc và xác nhận dịch vụ thông thường từ chối. Chưa chạy đồng thời ba lệnh soi trong cùng ván. Chưa chứng minh quyền riêng tư của số thứ tự sự kiện qua mạng.

Các ca chuyển đổi kiểm tra cả hai nguồn kích hoạt, từ chối giả danh, tránh xử lý trùng khi gửi lại, khóa lệnh tự nguyện, tính riêng tư và việc giữ kết quả soi cũ qua khởi động lại. Chưa kiểm chứng nhiễu Q13-11 vì bộ vai này không có #10. Chưa xác minh trình duyệt, PostgreSQL hay trận thật.
