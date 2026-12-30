# WV-CORE97-ACL-01 · Quyền xem sự kiện và thống kê replay

**DERIVED TECHNICAL** · Issue [#8](https://github.com/Nhvuu918/wolvesville/issues/8) · `fix/core-inspection-privacy` từ `4b3fc9a30882a9ce262f37ff8d2350afdf342ddb`.

## Nguồn và lỗi tái hiện

VH62 trong `data/rules/official_merged_118.json` giới hạn quyền xem lịch sử đầy đủ trong trận. S15-OWNER-SEER-01 phân biệt kết quả hào quang của #25 và vai chính xác của #74. Hai kết quả đều có phạm vi `PLAYER_PRIVATE` trong `backend/src/official/inspection-rules.ts`. Tiền lệ phân quyền khi đếm sự kiện có trong ca `v1.7.26 mixed privacy` của `tests/sprint15-bb-live.test.mjs`.

Trên bản nền, dù nội dung đã được lọc, chèn bốn sự kiện ẩn giữa hai lần chuyển pha làm số thứ tự công khai thứ hai tăng từ 2 lên 5. Trong trận SQLite DEV [25,50,74], sau khi máy chủ tiếp nhận ba hành động đêm riêng tư, người chơi #50 thấy thống kê replay tăng từ 4 lên 10 sự kiện và revision từ 2 lên 5 trước khi có kết quả.

## Quyết định

Dùng chung `usesViewerLedger` cho mã sự kiện, biên nhận phân giải và thống kê replay. Chỉ che nội dung vẫn để lộ số lượng hành động. Chỉ trừ những loại sự kiện đã biết dễ bỏ sót kết quả riêng mới. Vì vậy máy chủ đếm các sự kiện mà `canReadEvent` cho phép người xem nhận. Tập người nhận được chốt khi ghi sự kiện.

* Áp dụng cho mọi vai trong trận có `NATIVE-1-CLOSED-DOMAINS`, gồm DEV và các bản Normal đã được cấp phiên bản. Phạm vi được lưu cùng trận, không phụ thuộc cờ duyệt hiện tại. Thống kê replay của nhánh phòng vệ DEV cũng dùng đúng bộ lọc của danh sách sự kiện.
* Người chơi nhận `seq` liên tục, mã `gameId:visible:seq` và dạng replay `AUTHORIZED_VIEW` hiện có. Dạng này bỏ số lần rút RNG và revision nội bộ khỏi replay. Revision khi đọc trạng thái và gửi lệnh vẫn phục vụ kiểm soát ghi đồng thời.
* Giữ nguyên sổ sự kiện, hash, kiểm tra RNG, quyền quản trị, lịch sử sau trận và định dạng cũ của các trận ngoài phạm vi. Không thay đổi luật, giao diện, điều kiện thắng hay danh sách phát hành. Khi chuyển phiên bản, cần tải lại danh sách sự kiện nếu máy khách còn lưu mã chiếu cũ.

## Kiểm chứng

Chạy tại thư mục gốc với Node 24. Kiểm tra nguồn, biên dịch, 5 ca mới và 2 ca HTTP liên quan đã qua trên cây thay đổi.

```sh
npm run verify:source
npm run build
node --test tests/core97-inspection-privacy.test.mjs
node --test --test-name-pattern='CORE01X numb cancels|v1.7.26 mixed privacy' tests/wv-core01m-native.test.mjs tests/sprint15-bb-live.test.mjs
```

Ca chiếu dữ liệu kiểm tra 5 tổ hợp AL, 11 tổ hợp AM và một tổ hợp có phiên bản. Ca SQLite chạy thật hai thứ tự gửi của #25, #74 và #50, gửi lại, hủy soi do gây tê, phân quyền khi khởi động lại và một ca phòng vệ [1,9,25]. Kết quả không chứng nhận toàn bộ tương tác của các tổ hợp. PostgreSQL, Chromium và hồi quy đầy đủ được theo dõi riêng trên PR.

## Hoàn tác

Hoàn tác commit này qua PR, không di chuyển dữ liệu hay ghi lại lịch sử. Tải lại luồng sự kiện của khách đang kết nối. Bản nền sẽ lại để lộ khoảng trống số thứ tự và tổng sự kiện.
