# CORE-78-DEV-01 · Trăng non trong phòng thử nghiệm

## Nguồn và giới hạn

- **Đã xác nhận** · [#78](../data/character.json) có một lượt Trăng non và một lượt Mưa sao băng. [VH43](../data/rules/official_merged_118.json#L339) cho phép dùng cả hai trong cùng đêm. VH74 giới hạn bầy ở hai mục tiêu. Theo VH10, VH41 và PH-01, khóa có hiệu lực trước khi thực thi hủy đúng kỹ năng, người đã nộp lệnh hợp lệ rồi bị giết vẫn thực hiện lệnh.
- **Thử nghiệm được giao** · [NV81](full50-handover/FULL_ROLE_TRACKER.json#L11375) có câu trả lời chưa đánh dấu chốt. Trong thử nghiệm này Trăng non ngăn toàn bộ lượt cắn đã thống nhất, kể cả lượt thứ hai. Phương án chỉ ngăn một đòn sẽ khiến mục tiêu thứ hai chết ở ca có hai đòn. [T-COV-78](../data/rules/tests_207.json#L1400) mô tả trường hợp phân biệt này. Không sửa trạng thái lịch sử của đặc tả.
- **Thử nghiệm được giao** · Khi đã thực thi, Trăng non tiêu lượt ngay cả khi bầy không đạt đồng thuận. Nếu chỉ tiêu khi có đòn, tài nguyên còn lại có thể tiết lộ lựa chọn bí mật của bầy. Hủy do khóa không trừ lượt. Không suy rộng sang sát thương cá nhân của mọi vai Sói.

## Cách chạy

Chỉ có registry thử nghiệm đăng ký thủ công với NODE_ENV=test và WV_OWNER_BB_LAB=1. EngineService nhận lệnh vào hàng đợi SQLite. Nhật ký B/B riêng đọc lệnh đã nhận, xác minh vòng và dấu vân tay lệnh, kiểm tra khóa, lưu hai lượt dùng theo từng skillId trên bản sao. Trăng non phải có hiệu lực trước bước cắn. Mức ưu tiên ngay trước Meteor chỉ có nghĩa trong hai lệnh ở đây. Quyền đại diện và mục tiêu do luồng B/B hiện hữu xác định. Nhật ký không ghi ngược vào trận. Không thêm endpoint, bộ vai Normal hoặc quyền XP.

```sh
npm run verify:source
npm run build
WV_ARCHIVED_RULE_REGRESSION=1 node --test tests/core-78-new-moon.test.mjs tests/sprint15-owner-bb-v2.test.mjs tests/sprint15-owner-bb-v2-gateway.test.mjs tests/sprint14-batch01.test.mjs
```

Kiểm thử hai thứ tự gửi, một hoặc hai mục tiêu, bầy không cắn, từng loại khóa, gửi lại, khởi động lại, quyền xem, trạng thái không hợp lệ và rollback. Giới hạn hai đòn trong ca #21 là đầu vào tin cậy giả lập của phòng thử. Chưa nối với lịch sử chết #21/#86 của PR #18. Trình thử chỉ nhận các vai Sói 21, 48, 76, 86 và Dân 25, 74, 78. Mưa sao băng chỉ kết thúc đích nằm trong tập không có phản ứng tử vong của B/B. Chặn đích chưa biết, bảo vệ chưa xác minh hoặc va chạm hai đòn chí tử trên cùng đích. Chưa xác minh điều kiện thắng hay trình duyệt cho lệnh mới.

Hoàn tác bằng revert commit của nhánh và giữ nhật ký thử nghiệm mới cùng bản build thử nghiệm. Lệnh PACK_COMMIT cũ và bản lưu chính thức không cần chuyển đổi.
