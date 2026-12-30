# Main 4b3fc9a · role and skill crosswalk

See [method and exceptions](README.md). Numbers are adapter priorities. Fixture pointers are literal references only.

    {"roles":97,"adapters":75,"adapterRoles":56,"unmappedRoles":38,"entries":{"EXECUTABLE/PARTIAL":66,"UNMAPPED":71,"HELPER/PARTIAL":8}}

## 1 · Sói Đạo Tặc · Phe Sói

Mỗi đêm bạn có thể chọn một người chơi. Nếu người chơi này được bảo vệ, bạn sẽ cướp đi lớp bảo vệ đó và sống sót qua một đòn tấn công lên bản thân mình. Bạn chỉ có thể cướp đi một lớp bảo vệ duy nhất.

Dependencies (tracker) 9, 31, 75, 77 · Owner candidate WV-GUARD-MULTIHIT-01, DEC-BT-01, DC-PACK-KEEP, FULL50-CLARIFY-47 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH01-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · SK-04 VH72 T-SC-07 TC-11 TC-35
  - `official.1.steal-defense` s13-mechanics.ts · NIGHT_COLLECT @40 · targets 1–1 other living · phase cap 1 · no literal fixture
  - `official.1.pack-bite` s13-mechanics.ts · NIGHT_COLLECT @150 · targets 1–1 other living · phase cap 1 · no literal fixture

## 2 · Dorothy · Phe Dân Làng

Mỗi đêm, Dorothy đến thăm một người chơi để thu thập một trong ba đặc điểm: trí tuệ từ người chơi có khả năng thu thập thông tin (vd: Tri, Vĩ Cầm), trái tim từ người chơi có khả năng bảo vệ, hoặc lòng dũng cảm từ người chơi có khả năng giết chóc. Khi Dorothy đã có đủ cả ba, họ có thể ném một xô nước vào bất kỳ người chơi nào bất cứ lúc nào. Nếu người chơi đó là kẻ xấu, họ sẽ bị giết, nếu không thì nước sẽ bị lãng phí. Trong khi đến thăm, Dorothy không thể bị giết trực tiếp, nhưng nếu mục tiêu của họ chết, họ cũng sẽ chết theo. Lưu ý: Khi Dorothy ghé thăm char thuần giết/ soi/ vệ mới được tính thành công, nghĩa là char chỉ có một chức năng giết/ soi/ vệ không trộn lẫn chức năng khác. Ví dụ Tri thuần soi, Phù thuần giết dù có 2 bình vừa giết vừa cứu, nhưng bình cứu không tính là bảo vệ

Dependencies (tracker) 5, 25, 29, 31, 36, 87 · Owner candidate WV-DOROTHY-PURE-01 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH02-S01 UNMAPPED** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · T-COV-02

## 3 · Sói Tiên Tri · Phe Sói

Mỗi đêm, bạn có thể chọn một người chơi để xem vai trò thuộc chức năng soi/ giết người/ bảo vệ,... Nếu bạn là ma sói cuối cùng hoặc bạn từ bỏ khả năng của mình, bạn sẽ trở thành ma sói thường. Tiên Tri soi Sói Tiên Tri ra hào quang 'Thiện'

Dependencies (tracker) — · Owner candidate DC-INSPECTION-ORDER-01, DEC-BT-01, DC-PACK-KEEP, FULL50-CLARIFY-47 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH03-S01 HELPER/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · T-COV-03 passive:inspection-rules

## 4 · Người Buôn Bí · Phe Dân Làng

Mỗi đêm, bạn có thể đưa ra một thỏa thuận cho một người chơi khác. Họ có thể chấp nhận hoặc từ chối đề nghị của bạn vào ngày hôm sau. Nếu họ chấp nhận, một trong các kết quả ngẫu nhiên sau sẽ xảy ra: 10% chết ngay lập tức, 30% được bảo vệ khỏi các cuộc tấn công trong đêm tiếp theo, 20% nhận được một viên đạn để giết một người chơi khác, 20% bị chặn kỹ năng trong đêm tiếp theo hoặc 20% không có gì xảy ra.

Dependencies (tracker) — · Owner candidate WV-PUMPKIN-BULLET-01 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH04-S01 UNMAPPED** Mô tả kỹ năng gốc (chưa phân tách) · MULTI_PHASE (đọc đúng từng nhánh) · VH83 T-COV-55 T-MC-23 T131-B15

## 5 · Thẩm Phán Linh Hồn · Phe Dân Làng

Cân Phán Quyết: Hai lần trong trò chơi, mỗi đêm TPLH có thể chọn một người chơi và đặt linh hồn của họ lên bàn cân đã có sẵn Lông Vũ Phán Quyết. Nếu linh hồn người đó nhẹ hơn lông vũ → thiện, nếu nặng hơn → ác/không xác định. Kỹ năng này không bị nhiễu bởi bất kì char nào, soi đúng 100%. Công Lý Tuyệt Đối: Với mỗi người soi ra thiện, TPLH có khả năng bảo vệ họ khỏi mọi tác động khiến người đó bị đổi sang phe ác/không xác định. Tuy nhiên, TPLH có thể bị kéo sang phe khác, khi đó TPLH có quyền quyết định muốn bảo vệ người soi ra thiện không bị đổi phe hay không.

Dependencies (tracker) 2, 25, 29, 31, 36, 87 · Owner candidate WV-JUDGE-CHANGE-01, WV-DOROTHY-PURE-01 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH05-S01 EXECUTABLE/PARTIAL** Cân Phán Quyết · NIGHT (theo nguồn) · VH84 T-COV-49 T-MC-05 T-SC-02 T131-B08
  - `official.5.weigh-soul` judgment-rules.ts · NIGHT_COLLECT @95 · targets 1–1 other living · phase cap 1 · browser_s15_deep_engineer_e2e.py:53 postgres-s10.test.mjs:41
- **WV-CH05-S02 UNMAPPED** Công Lý Tuyệt Đối · UNRESOLVED · VH84 T-COV-49 T-MC-05 T-SC-02 T131-B08

## 6 · Đạo Diễn Tử Thần · Phe Ba

Đi chung với Diễn Viên Sát Nhân. Kỹ năng Đạo Diễn Sân Khấu: - Mỗi đêm, ĐDTT được chọn 2 người chơi khác nhau và gán cho mỗi người một vai diễn. Người được chọn sẽ được thông báo riêng rằng mình đang có một vai diễn nhưng không biết bản thân được giao vai gì. - Một người chơi không được nhận vai diễn trong 2 đêm liên tiếp. Các vai diễn: - Vai Kẻ Vu Khống: Người được giao vai bắt buộc phải là người đầu tiên thực hiện hành động vote hợp lệ vào sáng hôm sau. - Vai Kẻ Chết Thay: Người được giao vai phải nhận >= 2 lượt vote trong buổi bỏ phiếu sáng hôm sau Cơ chế Oscar: - Nếu một người diễn sai vai được giao, ĐDTT nhận 1 giải Oscar từ người đó. - Nếu cả hai người đều diễn sai, ĐDTT nhận tổng cộng 2 giải Oscar. - Nếu một trong hai người được gán vai chết trong đêm, ĐDTT nhận 1 giải Oscar từ người còn lại. - Hai người được giao vai có thể công khai trao đổi và bàn bạc với nhau trong group chung. Ghi chú: - Nếu ĐDTT chết, các giải Oscar đã tích lũy vẫn được giữ nguyên để Diễn Viên Sát Nhân có thể tiếp tục sử dụng.

Dependencies (tracker) 7, 79 · Owner candidate WV-DIRECTOR-DEAD-WIN-01, F04 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH06-S01 UNMAPPED** Đạo Diễn Sân Khấu · NIGHT (theo nguồn) · PH-02 Q13-09 VH01 PROP-16 PROP-20 T-COV-28 T-COV-38 T-MC-21 T-MC-22 T-MC-27 T-MC-30 T-MC-36 T-SC-12 T-SC-15 T-SC-16 T131-09-01 T131-09-02 T131-09-03 T131-B11 TC-03
- **WV-CH06-S02 UNMAPPED** Kẻ Vu Khống · DAY (theo nguồn) · PH-02 Q13-09 VH01 PROP-16 PROP-20 T-COV-28 T-COV-38 T-MC-21 T-MC-22 T-MC-27 T-MC-30 T-MC-36 T-SC-12 T-SC-15 T-SC-16 T131-09-01 T131-09-02 T131-09-03 T131-B11 TC-03
- **WV-CH06-S03 UNMAPPED** Kẻ Chết Thay · DAY (theo nguồn) · PH-02 Q13-09 VH01 PROP-16 PROP-20 T-COV-28 T-COV-38 T-MC-21 T-MC-22 T-MC-27 T-MC-30 T-MC-36 T-SC-12 T-SC-15 T-SC-16 T131-09-01 T131-09-02 T131-09-03 T131-B11 TC-03
- **WV-CH06-S04 UNMAPPED** Oscar · DAY (theo nguồn) · PH-02 Q13-09 VH01 PROP-16 PROP-20 T-COV-28 T-COV-38 T-MC-21 T-MC-22 T-MC-27 T-MC-30 T-MC-36 T-SC-12 T-SC-15 T-SC-16 T131-09-01 T131-09-02 T131-09-03 T131-B11 TC-03

## 7 · Diễn Viên Sát Nhân · Phe Ba

Đi chung với Đạo Diễn Tử Thần. Kỹ năng Đóng Thế: - 1 lần sử dụng trong trò chơi, Diễn Viên có thể kích hoạt kỹ năng để bảo vệ ĐDTT khỏi một lần tấn công trong đêm, đòn tấn công sẽ bị vô hiệu hóa và người thực hiện hành động tấn công sẽ chết do phản đòn - Kỹ năng không có tác dụng đối với việc ĐDTT bị treo cổ thông qua bỏ phiếu. Kỹ năng Huyết Tế Sân Khấu: - Khi ĐDTT có ít nhất 1 giải Oscar, mỗi đêm Diễn Viên có thể sử dụng 1 giải Oscar để ám sát một người chơi đã từng diễn sai vai do ĐDTT giao. - Mỗi lần sử dụng sẽ tiêu hao 1 giải Oscar, bất kể mục tiêu có bị giết thành công hay không. Điều kiện thắng: - Thắng khi toàn bộ người chơi thuộc phe Dân Làng bị loại bỏ - Nếu ĐDTT chết trước khi điều kiện thắng trên xảy ra, Diễn Viên Sát Nhân vẫn có thể giành chiến thắng bằng cách hoàn thành đủ 3 phân cảnh sau: + Cảnh 1: Có ít nhất một người chơi chết do kỹ năng Huyết Tế Sân Khấu của Diễn Viên Sát Nhân. + Cảnh 2: Có ít nhất một người chơi chết do bị phản đòn từ kỹ năng Đóng Thế khi thực hiện tấn công ĐDTT. + Cảnh 3: Có ít nhất một người từng được giao vai Kẻ Chết Thay chết vào ban ngày, bao gồm cả trường hợp bị treo cổ thông qua bỏ phiếu. - Các phân cảnh được ghi nhận ngay từ đầu trò chơi, kể cả khi ĐDTT chưa chết. Tuy nhiên, điều kiện chiến thắng bằng 3 phân cảnh chỉ được kích hoạt và xét sau khi ĐDTT chết.

Dependencies (tracker) 6, 79 · Owner candidate WV-DIRECTOR-DEAD-WIN-01, F04 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH07-S01 UNMAPPED** Đóng Thế · MULTI_PHASE (đọc đúng từng nhánh) · T-COV-38 T-MC-30 T-MC-36
- **WV-CH07-S02 UNMAPPED** Huyết Tế Sân Khấu · MULTI_PHASE (đọc đúng từng nhánh) · T-COV-38 T-MC-30 T-MC-36

## 8 · Kỵ Sĩ Không Đầu · Phe Ba

Mỗi đêm, bạn có thể lấy mạng một người chơi. Vì bạn không có đầu nên bạn không thể bị treo cổ cho đến khi tất cả ma sói đều bị giết. Ma sói có thể giết bạn. Bạn thắng nếu bạn là người chơi cuối cùng.

Dependencies (tracker) 23, 36, 64, 97 · Owner candidate WV-SOUL-DOMAIN-01, WV-HIBERNATION-ATTACK-01 · DEV GD-LIFE-GUARD-01, GD-LIFE-COMPOSITION-01, GD-DEFENSE-STACK-01

default knight / s15-mystic-knight / s15-knight-dual-seer / s28-bell-revival / s15-deep-knight-snow / s15-deep-knight-snow-aura / s15-deep-knight-snow-role / s15-deep-knight-snow-dual · gated WV-NORMAL-JAIL-KNIGHT-01 / WV-NORMAL-JAIL-OBSERVERS-01 · pending29 — · pending40 8,28,74 / 8,9,28 / 8,9,28,74 / 8,25,28,74 / 8,9,25,28,74 / 8,25,28 / 8,9,25,28 / 8,25,63 / 8,25,63,74

- **WV-CH08-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · T-COV-08 T-COV-56 related:victory-predicates
  - `official.8.night-kill` solo-rules.ts · NIGHT_COLLECT @150 · targets 1–1 other living · phase cap 1 · browser_core01r_normal_e2e.py:97 browser_s07_e2e.py:38

## 9 · Thiên Sứ Tuyết · Phe Dân Làng

Mỗi đêm, bạn có thể chọn một người chơi để bảo vệ khỏi một lần tấn công trong hai đêm liên tiếp. Hiệu lực bảo vệ vẫn tiếp tục ngay cả khi bạn bị giết. Bạn có thể bảo vệ tối đa 3 người chơi khác nhau trong một ván, và không thể bảo vệ cùng một người hai lần.

Dependencies (tracker) 1, 31, 35, 48, 75, 77, 79, 87, 93 · Owner candidate DC-PACK-PRIVACY-BOUNDARY, WV-GUARD-MULTIHIT-01 · DEV GD-DEFENSE-STACK-01

default s15-scale-leader-rescue / s15-deep-leader-snow / s15-deep-knight-snow / s15-deep-knight-snow-aura / s15-deep-knight-snow-role / s15-deep-knight-snow-dual · gated WV-NORMAL-SNOW-NIGHTMARE-01 · pending29 9,25,50,74 · pending40 8,9,28 / 8,9,28,74 / 8,9,25,28,74 / 8,9,25,28

- **WV-CH09-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · T-COV-09
  - `official.9.snow-protection` support-rules.ts · NIGHT_COLLECT @30 · targets 1–1 incl self living · phase cap 1 · browser_core01r_normal_e2e.py:82 browser_s15_scale_rescue_e2e.py:53

## 10 · Sói Kỹ Sư · Phe Sói

Chức năng: Hai lần trong trò chơi, sói có quyền chọn một người chơi để "Đặt bẫy". Lưu ý chỉ được bẫy mỗi người một lần trong cả ván. Cơ chế: Nếu sói đặt bẫy lên char nào, char đó sẽ bị lỗi và phản tác dụng lên chính người sử dụng Vd: Sói bẫy Tiên tri nhận kết quả ngược, nhưng bẫy người bị Tri soi không ảnh hưởng kết quả soi nhưng sẽ ảnh hưởng chức năng của chính người đó Sói bẫy Vệ nếu vệ ai sẽ làm mục tiêu chết Phù thủy dính bẫy ném độc không chết nhưng cứu lại khiến người đó chết

Dependencies (tracker) 34, 64, 76, 84 · Owner candidate WV-BELL-TRAP-01, WV-TRAP84-INVERT-01, F02, F05, WV-BELL-LOCK-01, DEC-BT-02, DC-TRAP-02, DEC-BT-01, DC-PACK-KEEP, FULL50-CLARIFY-47 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH10-S01 EXECUTABLE/PARTIAL** Đặt bẫy · UNRESOLVED · Q13-06 Q13-11 SK-05 PROP-08 T-COV-61 T-COV-81 T-MC-04 T-MC-05 T-MC-06 T-MC-37 T-SC-01 T-SC-02 T131-06-01 T131-06-02 T131-06-03 T131-11-01 T131-11-02 T131-11-03 T131-B08 T131-B14 TC-12 TC-13
  - `official.10.trap` engineer-trap.ts · NIGHT_COLLECT @50 · targets 1–1 other living · phase cap 1 · browser_s15_deep_engineer_e2e.py:51 browser_s17_trap_revival_e2e.py:54

## 11 · Thợ Rèn Cơ Khí · Phe Dân Làng

Chức năng: Mỗi đêm, chọn 1 người chơi để "Nâng cấp" hoặc "Bảo trì". Cơ chế: - Nâng cấp: Có 2 lần giúp chức năng của người được chọn x2 lần - Bảo trì: Giúp mục tiêu miễn nhiễm với mọi hiệu ứng làm nhiễu hoặc chặn chức năng trong đêm đó. Ghi chú: Không thể nâng cấp cho chính mình.

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 11,25,76 / 11,25,50,74 · pending40 —

- **WV-CH11-S01 HELPER/PARTIAL** Nâng cấp · NIGHT (theo nguồn) · Q13-01 SK-01 SK-02 PROP-14 T-COV-34 T-COV-76 T-MC-01 T-MC-04 T-MC-29 T-MC-37 T-SC-05 T131-01-01 T131-01-02 T131-01-03 T131-B01 T131-B02 TC-07 TC-08 TC-09 TC-33 qa:upgrade-inspection-window
- **WV-CH11-S02 EXECUTABLE/PARTIAL** Bảo trì · NIGHT (theo nguồn) · Q13-01 SK-01 SK-02 PROP-14 T-COV-34 T-COV-76 T-MC-01 T-MC-04 T-MC-29 T-MC-37 T-SC-05 T131-01-01 T131-01-02 T131-01-03 T131-B01 T131-B02 TC-07 TC-08 TC-09 TC-33
  - `official.11.maintenance` s13-mechanics.ts · NIGHT_COLLECT @6 · targets 1–1 incl self living · phase cap 1 · browser_core01r_normal_e2e.py:93 wv-core01m-native.test.mjs:426

## 12 · Búp Bê Nguyền Rủa · Không rõ

Chức năng: Búp bê bắt đầu ở một người chơi ngẫu nhiên được random. Người bị nguyền rủa sẽ được thông báo đang giữ Búp Bê Mỗi đêm, người giữ búp bê phải chuyển nó cho người khác. Đồng thời Búp Bê Nguyền Rủa cũng được thông báo riêng bản thân đã được chuyền cho những ai Cơ chế: Nếu người đang giữ búp bê bị chết, búp bê sẽ "ám" người đó (tính vào mục tiêu thắng). Búp Bê có thể được chuyền lại cho người đã từng bị nguyền rủa. Khi tất cả người từng bị nguyền rủa đều chết hoặc chỉ duy nhất người bị nguyền gần nhất còn sống, Búp Bê Nguyền Rủa thắng

Dependencies (tracker) — · Owner candidate WV-DOLL-FIRST-WIN-01 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH12-S01 UNMAPPED** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · T-COV-12

## 13 · Fan Cuồng · Không rõ

Mục tiêu: Vào đêm đầu tiên, Fan Cuồng phải chọn một người chơi làm "Thần Tượng". Mục tiêu của Fan Cuồng là cùng Thần Tượng sinh tồn đến cuối ván đấu, trở thành hai người chơi cuối cùng còn sống. Chức năng: Mỗi đêm, Fan Cuồng có thể lựa chọn một trong hai hành động sau: - Khiên bảo vệ: có 2 lần bảo vệ Thần Tượng khỏi tấn công trong đêm đó. Khiên chỉ có tác dụng bảo vệ Thần Tượng, không thể bảo vệ bản thân Fan Cuồng và không có tác dụng vào ban ngày. - Súng trừng phạt: Không giới hạn số lần sử dụng, nhưng mỗi lần sử dụng chỉ có 50% tỷ lệ thành công, hệ thống sẽ random và đưa ra kết quả có thành công hay không. Ghi chú: - Mỗi đêm, Fan Cuồng chỉ được lựa chọn một trong hai hành động Khiên bảo vệ hoặc Súng trừng phạt - Vào đêm đầu tiên, Fan Cuồng và Thần Tượng sẽ được đưa vào chung một group để có thể trao đổi và hợp tác với nhau. - Thần Tượng được giữ nguyên toàn bộ chức năng, phe và hào quang ban đầu trong thời gian Fan Cuồng còn sống. - Nếu Fan Cuồng chết, Thần Tượng lập tức trở về phe ban đầu, đồng thời giữ nguyên toàn bộ chức năng và hào quang. Fan Cuồng chết không kéo theo Thần Tượng và ngược lại. - Nếu Thần Tượng chết, Fan Cuồng lập tức mất toàn bộ chức năng ban đầu và chuyển thành Chán Đời, thắng khi bị treo cổ vào ban ngày. Điều kiện thắng: - Phe Fan Cuồng: Chiến thắng khi Fan Cuồng và Thần Tượng là hai người chơi cuối cùng còn sống. - Chán Đời: Nếu Thần Tượng chết, Fan Cuồng chuyển thành Chán Đời và chiến thắng khi bị treo cổ vào ban ngày.

Dependencies (tracker) 28 · Owner candidate WV-FAN-IDOL-SAMEDEATH-01 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH13-S01 UNMAPPED** Thần Tượng · MULTI_PHASE (đọc đúng từng nhánh) · T-MC-24 T-MC-25
- **WV-CH13-S02 UNMAPPED** Khiên bảo vệ · MULTI_PHASE (đọc đúng từng nhánh) · T-MC-24 T-MC-25
- **WV-CH13-S03 UNMAPPED** Súng trừng phạt · MULTI_PHASE (đọc đúng từng nhánh) · T-MC-24 T-MC-25
- **WV-CH13-S04 UNMAPPED** Chán Đời · DAY (theo nguồn) · T-MC-24 T-MC-25

## 14 · Ông Kệ Noel · Phe Ba

Vào ban ngày, bạn có thể chọn hai người chơi để tham gia trao quà vào ban đêm. Họ sẽ bí mật quyết định có gửi cho nhau một món quà chí tử hay không Kết quả: - Cả hai gửi quà, cả hai chết. - Chỉ một người gửi quà, người nhận chết. - Không ai gửi quà, một người sẽ bị random giết ngẫu nhiên. Nếu một trong hai mục tiêu bị giết bằng bất kỳ cách nào khác trong đêm, người còn lại sẽ tự động chết. Bạn có thể chọn bản thân làm một trong hai mục tiêu để đảm bảo người còn lại sẽ chết. Hai người chơi được chọn ngẫu nhiên cho đêm đầu tiên. Bạn không thể bị giết bởi ma sói. Bạn thắng nếu bạn là người chơi cuối cùng.

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH14-S01 UNMAPPED** trao quà · MULTI_PHASE (đọc đúng từng nhánh) · T-MC-24

## 15 · Thần Tình Yêu Hắc Ám · Phe Ba

Mỗi đêm, bạn có thể chọn lên đến hai người chơi để kết tơ hồng. - Nếu bạn chọn một người chơi, họ sẽ chết. - Nếu bạn chọn hai người, họ sẽ bị ràng buộc với nhau, nếu một người chết, người kia cũng sẽ chết theo. Những người chơi được kết tơ hồng sẽ không biết rằng họ bị ràng buộc. Bạn chỉ có thể kết tơ hồng với mỗi người một lần. Bạn không thể bị giết bởi ma sói. Bạn thắng nếu bạn là người chơi cuối cùng.

Dependencies (tracker) — · Owner candidate — · DEV —

default s28-bell-linked · gated — · pending29 — · pending40 —

- **WV-CH15-S01 EXECUTABLE/PARTIAL** kết tơ hồng · NIGHT (theo nguồn) · T-MC-25 T-MC-39 related:deep-links
  - `official.15.single-kill` s13-mechanics.ts · NIGHT_COLLECT @150 · targets 1–2 other living · phase cap 1 · sprint28-bell-normal.test.mjs:40

## 16 · Phù Thủy Cấm Kỵ · Phe Dân Làng

Kỹ năng Đài Phun Thuốc Độc: - Có 2 lần sử dụng trong trò chơi. Vào ban đêm, PTCK có thể kích hoạt kỹ năng và chọn tối đa 2 người chơi để gieo độc. - Người được chọn sẽ nhận trạng thái Nhiễm Độc, nhưng không chết ngay lập tức và bản thân họ cũng không biết mình đã bị nhiễm độc. - Vào đêm kế tiếp, nếu người nhiễm độc thuộc phe Sói hoặc phe thứ ba, họ sẽ bị vô hiệu hóa toàn bộ kỹ năng trong đêm đó - Nếu người nhiễm độc thuộc phe Dân, họ sẽ không bị ảnh hưởng. - Sau khi hiệu ứng phát tác, trạng thái Nhiễm Độc sẽ tự động biến mất. Kỹ năng Bình Thuốc Giải: - Có 2 lần sử dụng trong trò chơi. Vào ban đêm, PTCK có thể sử dụng thuốc giải lên một người chơi bất kỳ, bao gồm cả bản thân. - Người được sử dụng thuốc giải sẽ được bảo vệ khỏi một lần tấn công gây chết trong đêm đó. - Thuốc giải chỉ có hiệu lực trong đêm sử dụng và sẽ tự động biến mất vào sáng hôm sau. - Người nhận thuốc giải sẽ không biết bản thân đã được sử dụng thuốc.

Dependencies (tracker) — · Owner candidate WV-FORBIDDEN-POISON-01 · DEV —

default — · gated WV-NORMAL-FORBIDDEN-NIGHTMARE-01 · pending29 — · pending40 —

- **WV-CH16-S01 EXECUTABLE/PARTIAL** Đài Phun Thuốc Độc · NIGHT (theo nguồn) · T-COV-16
  - `official.16.delayed-poison` s13-mechanics.ts · NIGHT_COLLECT @15 · targets 1–2 other living · phase cap 1 · browser_core01r_normal_e2e.py:135
- **WV-CH16-S02 EXECUTABLE/PARTIAL** Bình Thuốc Giải · NIGHT (theo nguồn) · T-COV-16
  - `official.16.antidote` s13-mechanics.ts · NIGHT_COLLECT @25 · targets 1–1 incl self living · phase cap 1 · browser_core01r_normal_e2e.py:135 browser_s13_skills_e2e.py:35

## 17 · Nữ Tu Huyết Thệ · Phe Dân Làng

Kỹ năng Ánh Sao Báo Thù: mỗi đêm NTHT có thể chọn một người để ban phước cho họ, sau khi được ban phước, người đó được +1 lần giết/vệ/soi trong đêm đó. Lưu ý những ai đã được ban phước sẽ không ban phước lần nữa Ví dụ: Bình thường Vệ mỗi đêm vệ 1 người, nếu được ban phước sẽ vệ 2 người. Nhưng nếu ban phước trúng phe 3 hoặc sói thì đêm đó họ có thể cắn/giết/ảo ảnh nhiều hơn 1 người so với bình thường Kỹ năng Thiêng Khí Phán Xét: một lần duy nhất vào ban ngày NTHT có thể công khai danh tính bản thân để phán xét một người. Nếu người đó là sói/phe 3 sẽ bị mất chức năng vĩnh viễn, nếu là dân NTHT sẽ bị câm suốt ván

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH17-S01 UNMAPPED** Ánh Sao Báo Thù · NIGHT (theo nguồn) · Q13-01 VH85 PROP-14 PROP-20 T-MC-29 T-MC-37 T-SC-05 T131-01-01 T131-01-02 T131-01-03 T131-B01 T131-B02
- **WV-CH17-S02 EXECUTABLE/PARTIAL** Thiêng Khí Phán Xét · DAY (theo nguồn) · Q13-01 VH85 PROP-14 PROP-20 T-MC-29 T-MC-37 T-SC-05 T131-01-01 T131-01-02 T131-01-03 T131-B01 T131-B02
  - `official.17.day-judgment` s13-mechanics.ts · DAY_DISCUSS @10 · targets 1–1 other living · phase cap 1 · no literal fixture

## 18 · Sói Biến Hình · Phe Sói

Mỗi đêm chọn một người để sao chép vai trò – sáng hôm sau nếu người đó chết, SBH sẽ nhận vai trò của họ đến hết ván. Nếu biến hình thành công thì không được sao chép nữa.

Dependencies (tracker) — · Owner candidate DEC-BT-01, DC-PACK-KEEP, FULL50-CLARIFY-47 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH18-S01 UNMAPPED** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · Q13-04 SK-03 VH71 PROP-18 T-MC-26 T-SC-06 T131-04-01 T131-04-02 T131-04-03 T131-B06 TC-10

## 19 · Kẻ Mặc Cả Bóng Tối · Phe Ba

Kỹ năng 'GIAO DỊCH ẨN DANH': Mỗi đêm chọn một người và gửi một trong các giao kèo cụ thể sau (mỗi loại tối đa 1 lần): - Giao kèo Im Lặng: Nếu bạn KHÔNG dùng kỹ năng đêm nay, bạn sẽ được bất tử trong đêm nay. - Giao kèo Lá Phiếu: Nếu ngày mai bạn bỏ phiếu theo chỉ định của tôi, bạn sẽ được miễn nhiễm treo cổ vào ngày mai. - Giao kèo Che Giấu: Nếu bạn KHÔNG phát biểu hoặc nhắc tên tôi vào ngày mai, đêm sau bạn sẽ biết được phe của 1 người bất kỳ. - Giao kèo Thao Túng: Nếu bạn chấp nhận bị tôi đổi hướng mục tiêu kỹ năng vào đêm nay, đêm sau bạn sẽ được chọn xem vai trò chính xác của 1 người chết. Nếu có 3 giao kèo thành công, KMCBT thắng. Kỹ năng 'TRỪNG PHẠT NGẦM': Khi có người đồng ý nhưng lại phá giao kèo, có thể chọn trừng phạt bằng cách khiến người đó không thể dùng kỹ năng 2 đêm tiếp theo và mất quyền vote trong 2 ngày đó. Kỹ năng 'GIAO DỊCH BẢN THÂN': Kích hoạt khi 2 đêm liên tiếp không có giao dịch thành công, KMCBT có thể chọn: 1. Gia nhập một phe khác và thắng cùng họ. 2. Chọn 1 trong 3 nhiệm vụ đơn độc (nếu hoàn thành, KMCBT thắng một mình): - Nhiệm vụ 1: Sống sót cho đến khi trò chơi còn đúng 3 người tính cả KMCBT. - Nhiệm vụ 2: Khiến 1 người chơi do quản trò chỉ định bị treo cổ vào Ban Ngày. - Nhiệm vụ 3: Bảo vệ 1 người chơi cụ thể sống sót từ đầu đến hết game.

Dependencies (tracker) — · Owner candidate WV-PACT-MISSION-01, WV-PACT-SURVIVOR-01, WV-PACT-SURVIVOR-WIN-01, WV-PACT-SILENCE-01 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH19-S01 EXECUTABLE/PARTIAL** GIAO DỊCH ẨN DANH · MULTI_PHASE (đọc đúng từng nhánh) · T-SC-13
  - `official.19.ballot-offer` s13-mechanics.ts · NIGHT_COLLECT @25 · targets 2–2 incl self living · phase cap 1 · no literal fixture
- **WV-CH19-S02 UNMAPPED** Giao kèo Im Lặng · MULTI_PHASE (đọc đúng từng nhánh) · T-SC-13
- **WV-CH19-S03 EXECUTABLE/PARTIAL** Giao kèo Lá Phiếu · MULTI_PHASE (đọc đúng từng nhánh) · T-SC-13
  - `official.19.ballot-offer` s13-mechanics.ts · NIGHT_COLLECT @25 · targets 2–2 incl self living · phase cap 1 · no literal fixture
  - `official.19.ballot-accept` s13-mechanics.ts · NIGHT_COLLECT @25 · targets 0–0 incl self living · phase cap 1 · browser_s15_break_contract_e2e.py:44
  - `official.19.ballot-decline` s13-mechanics.ts · NIGHT_COLLECT @25 · targets 0–0 incl self living · phase cap 1 · no literal fixture
- **WV-CH19-S04 UNMAPPED** Giao kèo Che Giấu · MULTI_PHASE (đọc đúng từng nhánh) · T-SC-13
- **WV-CH19-S05 UNMAPPED** Giao kèo Thao Túng · MULTI_PHASE (đọc đúng từng nhánh) · T-SC-13
- **WV-CH19-S06 UNMAPPED** TRỪNG PHẠT NGẦM · UNRESOLVED · T-SC-13
- **WV-CH19-S07 UNMAPPED** GIAO DỊCH BẢN THÂN · DAY (theo nguồn) · T-SC-13

## 20 · Sói Gai Độc · Phe Sói

Nếu bị bắn hoặc soi, người thực hiện hành động bị thương, mất khả năng 1 đêm tiếp theo.

Dependencies (tracker) — · Owner candidate DEC-BT-01, DC-PACK-KEEP, FULL50-CLARIFY-47 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH20-S01 HELPER/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · EVENT_TRIGGERED (theo nguồn) · T-COV-20 passive:reactive-rules

## 21 · Sói Khát Máu · Phe Sói

Nếu trong một buổi sáng có 2 người trở lên chết đi, vào đêm kế tiếp bầy sói có thể cắn 2 mạng.

Dependencies (tracker) — · Owner candidate DEC-BT-01, DC-PACK-KEEP, FULL50-CLARIFY-47 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH21-S01 UNMAPPED** Mô tả kỹ năng gốc (chưa phân tách) · MULTI_PHASE (đọc đúng từng nhánh) · LIFE-03 VH74 PROP-15 T-COV-78 T-COV-93 T-MC-07 T-SC-10 T131-B02 TC-19 TC-34

## 22 · Người Giao Dịch · Phe Dân Làng

Một lần duy nhất, NGD có thể trao đổi chức năng của mình cho người khác. NGD sẽ không biết chức năng của người đó cho tới khi trao đổi thành công Nếu người đó nhận sẽ trở thành NGD nhưng không còn chức năng trao đổi mà được cấp 2 viên đạn chỉ bắn được vào ban đêm. Bản thân NGD sẽ lấy char của người vừa đồng ý trao đổi, sử dụng hết số tài nguyên còn lại. Nếu NGD chọn trúng sói hoặc phe 3, giao dịch thành công sẽ -1 viên đạn. Nếu sau 2 lần đều chọn trúng sói hoặc phe 3, NGD mất quyền trao đổi.

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH22-S01 UNMAPPED** trao đổi chức năng · NIGHT (theo nguồn) · VH75 VH80 VH81 T-COV-22

## 23 · Xạ Thủ Linh Hồn · Phe Dân Làng

Khi còn sống, XTLH có 1 lần dùng khiên để bảo vệ chính mình hoặc người khác Nếu chết, quản thông báo với toàn dân, đồng thời vào đêm tiếp theo XTLH được cấp 2 viên đạn và bí mật hồi sinh để cùng dân giết sói và phe 3, không ai biết XTLH là ai và đã hồi sinh hay chưa XTLH có thể bị giết lần 2 nếu dân làng nghi ngờ là BBMA hoặc bị sói/ phe 3 giết XTLH không thể vote sau khi đã chết Nếu chết lần 2 mới chết thật sự

Dependencies (tracker) 8, 36, 64, 97 · Owner candidate WV-SOUL-DOMAIN-01, WV-HIBERNATION-ATTACK-01, DC-SOUL-01, DC-SOUL-02 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH23-S01 EXECUTABLE/PARTIAL** khiên · NIGHT (theo nguồn) · LIFE-01 VH82 T-MC-13 T-MC-14 T-MC-40 T-SC-08 TC-17
  - `official.23.shield` s13-mechanics.ts · NIGHT_COLLECT @25 · targets 1–1 incl self living · phase cap 1 · sprint17-soul-lifecycle.test.mjs:139
- **WV-CH23-S02 HELPER/PARTIAL** hồi sinh · NIGHT (theo nguồn) · LIFE-01 VH82 T-MC-13 T-MC-14 T-MC-40 T-SC-08 TC-17 passive:soul-shooter
- **WV-CH23-S03 EXECUTABLE/PARTIAL** 2 viên đạn · NIGHT (theo nguồn) · LIFE-01 VH82 T-MC-13 T-MC-14 T-MC-40 T-SC-08 TC-17
  - `official.23.shoot` s13-mechanics.ts · NIGHT_COLLECT @150 · targets 1–1 other living · phase cap 1 · browser_s17_soul_e2e.py:68 browser_s20_owner_soul_e2e.py:68

## 24 · Quản Ngục · Phe Dân Làng

Vào ban đêm, bạn có thể chọn một người chơi để giam vào ngục. Bạn có thể nói chuyện ẩn danh với người chơi bị giam vào ban đêm. Người đó không thể sử dụng khả năng của họ và sẽ không bị tấn công. Bạn có một viên đạn để giết người chơi bị giam vào ngục trong đêm.

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated WV-NORMAL-JAIL-KNIGHT-01 / WV-NORMAL-JAIL-OBSERVERS-01 · pending29 — · pending40 —

- **WV-CH24-S01 EXECUTABLE/PARTIAL** giam · NIGHT (theo nguồn) · SK-07 VH79 PROP-05 T-MC-03 T-SC-04 T131-B03 TC-15 TC-16
  - `official.24.jail` s13-mechanics.ts · NIGHT_COLLECT @7 · targets 1–1 other living · phase cap 1 · browser_core01r_normal_e2e.py:97
  - `official.24.shoot-prisoner` s13-mechanics.ts · NIGHT_COLLECT @160 · targets 1–1 other living · phase cap 1 · browser_core01r_normal_e2e.py:108 browser_core01y_jail_e2e.py:47
- **WV-CH24-S02 HELPER/PARTIAL** nói chuyện · NIGHT (theo nguồn) · SK-07 VH79 PROP-05 T-MC-03 T-SC-04 T131-B03 TC-15 TC-16 passive:jail-chat

## 25 · Tiên Tri · Phe Dân Làng

Mỗi đêm bạn có thể xem vai trò của người chơi khác.

Dependencies (tracker) 2, 5, 29, 31, 36, 87 · Owner candidate F02, WV-DOROTHY-PURE-01, DC-INSPECTION-ORDER-01 · DEV GD-LIFE-GUARD-01, GD-LIFE-COMPOSITION-01

default knight / s15-knight-dual-seer / s15-play-guard / s26-mirror-guard / s28-bell-leader / s28-bell-linked / s28-bell-revival / s15-scale-leader-rescue / s15-growth-guard-rescue / s15-deep-leader / s15-deep-leader-snow / s15-deep-knight-snow-aura / s15-deep-knight-snow-dual · gated WV-NORMAL-PEACE-JESTER-01 / WV-NORMAL-FORBIDDEN-NIGHTMARE-01 / WV-NORMAL-PEACE-OBSERVERS-01 / WV-NORMAL-NIGHTMARE-OBSERVERS-01 / WV-NORMAL-JAIL-KNIGHT-01 / WV-NORMAL-JAIL-OBSERVERS-01 / WV-NORMAL-GUARD-NIGHTMARE-01 / WV-NORMAL-SNOW-NIGHTMARE-01 · pending29 11,25,76 / 25,50,74 / 11,25,50,74 / 25,31,50,74 / 9,25,50,74 · pending40 8,25,28,74 / 8,9,25,28,74 / 8,25,28 / 8,9,25,28 / 8,25,63 / 8,25,63,74 / 25,28,55 / 25,28,37

- **WV-CH25-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · P05 T-COV-03 T-COV-34 T-COV-35 T-COV-61 T-COV-76 T-COV-93 T-MC-04 T-MC-06 T-MC-33 T-SC-18
  - `official.25.inspect-role` inspection-rules.ts · NIGHT_COLLECT @100 · targets 1–1 other living · phase cap 1 · browser_core01r_normal_e2e.py:68 browser_s15_deep_engineer_e2e.py:53

## 26 · Thầy Đồng · Phe Dân Làng

Vào buổi đêm bạn có thể trò chuyện ẩn danh với người chết. Bạn có khả năng chọn một dân làng đã chết trong đêm và hồi sinh họ khi đêm kết thúc một lần trong ván đấu.

Dependencies (tracker) 46, 47, 51, 53, 60, 83, 90 · Owner candidate WV-REVIVAL-PRIVACY-01, WV-REVIVAL-FAILED-COST-01, WV-CULT-REVIVAL-FACTION-01, WV-CULT-RECRUIT-AGAIN-01, WV-MEDIUM60-CHAT-01, FULL50-CLARIFY-08 · DEV GD-FERRY-CHAT-01

default s28-bell-revival · gated — · pending29 — · pending40 —

- **WV-CH26-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · UNRESOLVED · VH73 VH76 VH77 T-MC-16 T-MC-34 related:medium-chat
  - `official.26.revive` revival.ts · NIGHT_COLLECT @200 · targets 1–1 other custom · phase cap 1 · browser_s15_breakthrough_medium_e2e.py:52 browser_s15_deep_medium_e2e.py:53

## 27 · Cupid · Phe Ba

Vào đêm đầu tiên, Cupid sẽ chọn ra hai người ghép cặp với nhau, họ sẽ biết được mặt và vai trò của nhau, đồng thời giữ nguyên hào quang cũ của họ. Nếu một người chết, người kia cũng chết theo. Bất kể phe cũ của họ là gì thì hiện tại họ phải loại tất cả những người chơi còn lại để thắng cùng Cupid, hoặc nếu cặp này chết, Cupid thành dân thường Cupid có thể tự ghép chính mình.

Dependencies (tracker) 29, 44, 62, 64, 97 · Owner candidate WV-LIFE02-LINK-01, WV-LIFE02-LINK-02, NV30, WV-CUPID-WIN-DEAD-01, NV100, F03, WV-EXILE-PAIR-01 · DEV GD-LIFE-GUARD-01, GD-LIFE-COMPOSITION-01, GD-DEFENSE-STACK-01, GD-FERRY-01

default — · gated — · pending29 — · pending40 —

- **WV-CH27-S01 EXECUTABLE/PARTIAL** ghép cặp · NIGHT (theo nguồn) · Q13-03 REL-01 REL-02 REL-03 T-COV-42 T-COV-64 T-MC-10 T-MC-11 T-MC-12 T-MC-17 T-MC-25 T-MC-28 T-MC-39 T-SC-09 T-SC-20 T131-03-01 T131-03-02 T131-03-03 T131-B05 TC-20 TC-21 TC-22 TC-23 TC-24 related:life02
  - `official.27.pair` life02.ts · NIGHT_COLLECT @15 · targets 2–2 incl self living · phase cap 1 · full5-prolongation.test.mjs:86 full50-cupid-candidate.test.mjs:48

## 28 · Thằng Ngố · Phe Ba

Bạn phải lừa dân làng treo cổ bạn. Nếu họ treo cổ bạn, bạn thắng.

Dependencies (tracker) 13 · Owner candidate WV-FAN-IDOL-SAMEDEATH-01 · DEV —

default — · gated WV-NORMAL-PEACE-JESTER-01 · pending29 — · pending40 8,28,74 / 8,9,28 / 8,9,28,74 / 8,25,28,74 / 8,9,25,28,74 / 8,25,28 / 8,9,25,28 / 25,28,55 / 25,28,37

- **WV-CH28-S01 HELPER/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · UNRESOLVED · T-COV-08 T-COV-28 passive:victory-predicates

## 29 · Phù Thủy · Phe Dân Làng

Sở hữu hai bình thuốc, một bình để cứu một người, một bình để giết một người. Phù thuỷ chỉ được sử dụng mỗi bình một lần trong cả ván chơi và có thể sử dụng cả hai bình trong một đêm. Mỗi đêm, quản trò gọi Phù thuỷ dậy và cho Phù thuỷ biết hôm qua ai đã bị giết vào đêm đó và Phù thuỷ có quyền quyết định có cứu người đó hay không. Sau đó, quản trò sẽ hỏi Phù thuỷ có muốn dùng bình "giết" giết ai đó không.

Dependencies (tracker) 2, 5, 25, 27, 31, 36, 64, 87, 97 · Owner candidate F03, WV-DUOCSI-RESCUE-ORDER-01, WV-DOROTHY-PURE-01 · DEV GD-LIFE-GUARD-01, GD-LIFE-COMPOSITION-01, GD-DEFENSE-STACK-01, GD-FERRY-01

default — · gated — · pending29 — · pending40 —

- **WV-CH29-S01 EXECUTABLE/PARTIAL** bình để cứu · NIGHT (theo nguồn) · Q13-12 VH05 VH60 W04 T-COV-36 T-COV-43 T-COV-55 T-COV-82 T-COV-85 T-MC-19 T-MC-37 T-MC-39 T131-12-01 T131-12-02 T131-12-03 T131-B01 T131-B07 T131-B09 T131-B15
  - `official.29.rescue` s13-mechanics.ts · WITCH_WINDOW @10 · targets 1–1 incl self custom · phase cap 1 · browser_s15_bb_live_witch_e2e.py:52 browser_s15_deep_rescue_e2e.py:47
- **WV-CH29-S02 EXECUTABLE/PARTIAL** bình để giết · NIGHT (theo nguồn) · Q13-12 VH05 VH60 W04 T-COV-36 T-COV-43 T-COV-55 T-COV-82 T-COV-85 T-MC-19 T-MC-37 T-MC-39 T131-12-01 T131-12-02 T131-12-03 T131-B01 T131-B07 T131-B09 T131-B15
  - `official.29.poison` s13-mechanics.ts · WITCH_WINDOW @150 · targets 1–1 other living · phase cap 1 · browser_full50_guard_e2e.py:47 browser_s15_bb_live_witch_e2e.py:62

## 30 · Sói Trắng · Phe Ba

Sói trắng cũng thức dậy chung với Sói thường. Nhưng cứ hai đêm một lần hắn có quyền giết một con Sói thường khác. Nhiệm vụ của Sói trắng là trở thành Sói duy nhất còn sống.

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH30-S01 UNMAPPED** Mô tả kỹ năng gốc (chưa phân tách) · UNRESOLVED · T-COV-30

## 31 · Bảo Vệ · Phe Dân Làng

Mỗi đêm, Bảo Vệ có quyền chọn một người để bảo vệ nhưng không được vệ một người hai đêm liên tiếp, có thể vệ cùng một người nhưng cách ngày.

Dependencies (tracker) 1, 2, 5, 9, 25, 29, 35, 36, 48, 75, 77, 79, 87, 93 · Owner candidate WV-GUARD-MULTIHIT-01, DC-PACK-PRIVACY-BOUNDARY, WV-DOROTHY-PURE-01 · DEV GD-LIFE-GUARD-01, GD-LIFE-COMPOSITION-01, GD-DEFENSE-STACK-01, GD-FERRY-01

default s15-play-guard / s26-mirror-guard / s15-growth-guard-rescue · gated WV-NORMAL-GUARD-NIGHTMARE-01 · pending29 25,31,50,74 · pending40 —

- **WV-CH31-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · Q13-10 T-COV-09 T-COV-36 T-COV-52 T-COV-58 T-SC-14 T131-10-01 T131-10-02 T131-10-03 T131-B12 T131-B13
  - `official.31.guard` support-rules.ts · NIGHT_COLLECT @30 · targets 1–1 incl self living · phase cap 1 · browser_core01r_normal_e2e.py:74 browser_s15_play_guard_e2e.py:51

## 32 · Xạ Thủ · Phe Dân Làng

Xạ Thủ có 3 viên đạn, có quyền bắn cả ngày hoặc đêm với điều kiện chỉ chọn bắn ngày hoặc đêm trong hôm đó.

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH32-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · UNRESOLVED · VH09 T-COV-08 T-COV-43 T-COV-55 T-MC-22 T-MC-29
  - `official.32.shoot` s13-mechanics.ts · NIGHT_COLLECT/DAY_DISCUSS @150 · targets 1–1 other living · phase cap 1 · no literal fixture

## 33 · Sói Lừa Gạt · Phe Sói

Ảo ảnh: Một lần trong ván có thể hiện lên là dân làng khi bị tiên tri soi Thao túng: Một lần trong ván có khả năng ép buộc một người bỏ phiếu theo mình vào ban ngày (quản vẫn cho người bị thao túng tự vote nhưng sẽ hỏi ý Sói Lừa Gạt muốn vote ai. Vd. A bị thao túng, A vote B. Sói Lừa Gạt vote C thì phiếu bầu của A theo SLG) Báo thù: Nếu bị treo cổ, được chọn một dân làng để kéo chết theo.

Dependencies (tracker) — · Owner candidate DEC-BT-01, DC-PACK-KEEP, FULL50-CLARIFY-47 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH33-S01 UNMAPPED** Ảo ảnh · DAY (theo nguồn) · VH08 PROP-01 PROP-08 PROP-19 T-COV-16 T-MC-08 T-MC-09 T-MC-18 T-MC-21 T-MC-36 T-SC-11 T-SC-15
- **WV-CH33-S02 EXECUTABLE/PARTIAL** Thao túng · DAY (theo nguồn) · VH08 PROP-01 PROP-08 PROP-19 T-COV-16 T-MC-08 T-MC-09 T-MC-18 T-MC-21 T-MC-36 T-SC-11 T-SC-15
  - `official.33.force-vote` vote-control-rules.ts · DAY_VOTE_COLLECT @4 · targets 1–1 other living · phase cap 1 · browser_s09_e2e.py:47 postgres-s09.test.mjs:44
  - `official.33.hanging-revenge` s13-mechanics.ts · DAY_RESOLVE @1 · targets 1–1 other living · phase cap 1 · browser_s15_approved_revenge_e2e.py:53 browser_s15_closure_revenge_e2e.py:48
  - `official.33.hanging-revenge-skip` s13-mechanics.ts · DAY_RESOLVE @1 · targets 0–0 other living · phase cap 1 · sprint15-approved.test.mjs:124 sprint15-final-breakthrough.test.mjs:93

## 34 · Sói Mộng Du · Phe Sói

Mỗi đêm sẽ đi lang thang và chọn một người, nếu chọn trúng dân làng sẽ làm mất chức năng trong đêm của người đó

Dependencies (tracker) 10, 64, 76 · Owner candidate WV-BELL-LOCK-01, DEC-BT-01, DC-PACK-KEEP, FULL50-CLARIFY-47 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH34-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · VH10 T-COV-34
  - `official.34.night-block` support-rules.ts · NIGHT_COLLECT @10 · targets 1–1 incl self living · phase cap 1 · rule-expansion-knowledge.test.mjs:19

## 35 · Sói Gương · Phe Sói

Mỗi đêm có thể phản chiếu hào quang của người cuối cùng bị bầy sói giết (nghĩa là Tri soi Sói Gương ra hào quang người bị bầy sói giết từ đêm trước). Nếu bị soi 2 lần sẽ lộ nguyên hình Sói

Dependencies (tracker) 9, 31, 48, 77, 79, 87, 93 · Owner candidate DC-PACK-PRIVACY-BOUNDARY, DC-MIRROR-MULTIVICTIM-01, DEC-BT-01, DC-PACK-KEEP, FULL50-CLARIFY-47 · DEV —

default s26-mirror-guard · gated — · pending29 — · pending40 —

- **WV-CH35-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · VH11 T-COV-35 related:mirror-investigation
  - `official.35.pack-bite` s13-mechanics.ts · NIGHT_COLLECT @150 · targets 1–1 other living · phase cap 1 · sprint26-mirror-normal.test.mjs:40 wv-core01d-mirror.test.mjs:67

## 36 · Pháp Sư · Phe Dân Làng

Có hai quả cầu lửa và một khiên hộ vệ, mỗi đêm Pháp Sư sẽ ném một quả cầu vào một người Một lần duy nhất, Pháp Sư có thể nâng khiên hộ vệ bảo vệ một người, khi bảo vệ thành công, vai trò của người đó sẽ được quản tiết lộ cho bạn Lượt bảo vệ bị trừ kể cả khi người được bảo vệ không bị tấn công, Pháp Sư không thể tự bảo vệ mình

Dependencies (tracker) 2, 5, 8, 23, 25, 29, 31, 64, 87, 97 · Owner candidate WV-SOUL-DOMAIN-01, WV-HIBERNATION-ATTACK-01, WV-DOROTHY-PURE-01 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH36-S01 EXECUTABLE/PARTIAL** cầu lửa · NIGHT (theo nguồn) · VH12 VH13 T-COV-36
  - `official.36.fireball` s13-mechanics.ts · NIGHT_COLLECT @150 · targets 1–1 other living · phase cap 1 · browser_s15_mage_target_e2e.py:53 browser_s17_soul_e2e.py:54
- **WV-CH36-S02 EXECUTABLE/PARTIAL** khiên hộ vệ · NIGHT (theo nguồn) · VH12 VH13 T-COV-36
  - `official.36.shield` s13-mechanics.ts · NIGHT_COLLECT @25 · targets 1–1 other living · phase cap 1 · browser_s15_mage_target_e2e.py:53 browser_s15_protection_e2e.py:43

## 37 · Ảo Thuật Gia · Phe Ba

Khả năng: Mỗi đêm có thể chọn hai người chơi và tráo đổi trạng thái của họ. Các hiệu ứng có thể bao gồm: Nếu một trong hai người bị giết, người kia sẽ chết thay. Nếu một trong hai người bị soi, người kia sẽ bị nhận nhầm danh tính. Nếu một trong hai người bị bỏ phiếu chết vào ban ngày, người kia sẽ bị treo cổ thay thế.

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 25,28,37

- **WV-CH37-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · MULTI_PHASE (đọc đúng từng nhánh) · VH14 VH15 VH56 PROP-09 T-MC-08 T-MC-09 T-MC-38 T-SC-11 related:swap-rules
  - `official.37.swap` s13-mechanics.ts · NIGHT_COLLECT @25 · targets 2–2 incl self living · phase cap 1 · browser_s22_dual_swap_e2e.py:53 sprint22-dual-swap.test.mjs:50

## 38 · Nhà Sưu Tầm Linh Hồn · Phe Ba

Khả năng: Mỗi khi một người chơi chết, Nhà Sưu Tầm Linh Hồn có thể chọn hút linh hồn của họ để tích lũy. Tùy thuộc vào loại linh hồn đã hút, nhận được kỹ năng sử dụng một lần: - Linh hồn Sói: Đêm tiếp theo, có thể chọn một người để cắn. - Linh hồn Tiên Tri: Đêm tiếp theo, có thể soi chính xác vai trò của một người. - Linh hồn Bảo Vệ: Đêm tiếp theo, tự bảo vệ bản thân khỏi 1 lần tấn công - Linh hồn Dân Khác: Trong ngày tiếp theo, được quyền đổi phiếu bầu của mình thành 2 phiếu trong một lần treo cổ. - Linh hồn Phe Thứ Ba: Đêm tiếp theo, khóa kỹ năng của một người bất kỳ khiến họ không thể dùng chức năng. Miễn nhiễm với hiệu ứng cắn của Sói. Hào quang của Nhà Sưu Tầm Linh Hồn sẽ hiển thị giống với vai trò của linh hồn gần nhất mà nhân vật đang lưu trữ.

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH38-S01 UNMAPPED** hút linh hồn · UNRESOLVED · VH16 T-COV-38
- **WV-CH38-S02 UNMAPPED** Linh hồn Sói · UNRESOLVED · VH16 T-COV-38
- **WV-CH38-S03 UNMAPPED** Linh hồn Tiên Tri · UNRESOLVED · VH16 T-COV-38
- **WV-CH38-S04 UNMAPPED** Linh hồn Bảo Vệ · UNRESOLVED · VH16 T-COV-38
- **WV-CH38-S05 UNMAPPED** Linh hồn Dân Khác · UNRESOLVED · VH16 T-COV-38
- **WV-CH38-S06 UNMAPPED** Linh hồn Phe Thứ Ba · UNRESOLVED · VH16 T-COV-38

## 39 · Kẻ Trộm Chó · Phe Ba

Nếu còn Exciter, mỗi đêm Kẻ Trộm Chó có thể dùng Exciter để bắt 1 người. Nếu người đó là sói, sói đó chết. Nếu người đó là dân, Kẻ Trộm Chó bị dân đập túi bụi và bị tịch thu xe vào đêm tiếp theo. Nếu Kẻ Trộm Chó bị đập 3 lần, Kẻ Trộm Chó chết ngay trong đêm. Kẻ Trộm Chó thắng sau khi có nhiều hơn một nửa số sói trong đàn bị Kẻ Trộm Chó giết, hoặc thắng cùng các phe ba khác nếu điều kiện đầu tiên không được đáp ứng

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH39-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · VH17 VH18 T-COV-39
  - `official.39.capture` s13-mechanics.ts · NIGHT_COLLECT @150 · targets 1–1 other living · phase cap 1 · browser_s15_growth_dog_thief_e2e.py:52 sprint15-growth-dog-thief.test.mjs:92

## 40 · Hoàng Hậu · Phe Ba

Mỗi đêm chọn 1 người và hỏi câu hỏi với đáp án A/B. Người bị chọn sẽ được quản trò gọi dậy riêng, và đưa ra câu trả lời, khác với đáp án của Hoàng Hậu người bị chọn sẽ chết. Hoàng Hậu phe 3, thắng vòng 3 người. Sói không cắn được.

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH40-S01 UNMAPPED** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · VH19 T-COV-40

## 41 · Cupid Hắc Ám · Phe Ba

Cupid sau khi ghép đôi, Cupid hắc ám sẽ thức dậy và chọn 1 người trong cặp đôi để ghép đôi với người khác để trở thành Cặp Đôi Ngoại Tình

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH41-S01 UNMAPPED** Mô tả kỹ năng gốc (chưa phân tách) · UNRESOLVED · T-COV-42

## 42 · Cặp Đôi Ngoại Tình · Phe Ba

Cặp Đôi Ngoại Tình sẽ trở thành phe thứ ba bất kể trước đó từng là phe nào. Cặp Đôi ngoại tình sẽ chết nếu một trong hai chết. Nếu người còn lại trong Cặp Đôi cũ phát hiện có Cặp Đôi Ngoại Tình, họ có thể nhắn riêng với quản để xác nhận. Nếu xác nhận sai, người đó chết 1 mình. Nếu xác nhận đúng, Cặp Đôi Ngoại Tình cùng chết.

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH42-S01 UNMAPPED** Mô tả kỹ năng gốc (chưa phân tách) · UNRESOLVED · VH20 T-COV-42

## 43 · Sói Bắn Tỉa · Phe Sói

Sói bắn tỉa có 2 viên đạn, vào ban đêm hoặc ban ngày có thể bắn một viên vào người chơi bất kì, lưu ý chỉ chọn bắn ngày hoặc đêm, không được bắn 2 viên vào cùng một ngày

Dependencies (tracker) — · Owner candidate DEC-BT-01, DC-PACK-KEEP, FULL50-CLARIFY-47 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH43-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · MULTI_PHASE (đọc đúng từng nhánh) · T-COV-43
  - `official.43.shoot` s13-mechanics.ts · NIGHT_COLLECT/DAY_DISCUSS @150 · targets 1–1 other living · phase cap 1 · no literal fixture

## 44 · Sói Cuồng Yêu · Phe Ba

Ma sói không biết bạn. Ban đêm, bạn có thể làm bánh hoặc tặng bánh cho người chơi khác. Sau khi làm bánh, bạn có thể đưa bánh cho người chơi khác. Người chơi nhận bánh có thể lựa chọn đáp lại tình yêu hoặc không! Khi được đáp lại tình cảm, bạn và họ sẽ trở thành một phe mới (giống couple) và tiết lộ vai trò cho nhau. Bạn có thể tối đa tặng bánh cho ba người chơi. Nếu quá ba người chơi không một ai đáp lại tình cảm của bạn, bạn sẽ từ bỏ chức năng của mình trở thành một Ma sói thường (khi đó quản add sói cuồng yêu vào box sói) Lưu ý: Mỗi đêm sói cuồng yêu báo quản sẽ tặng bánh cho ai, quản sẽ chuyển thay bánh tới người đó và thông báo người kia có đáp lại tình cảm không Khi trở thành một phe với ai đó, sói cuồng yêu có thể cắn một người khác vào mỗi đêm như bầy sói (có thể cắn cả sói nhưng không thể cắn solo) Người cùng phe với sói cuồng yêu giữ nguyên chức năng

Dependencies (tracker) 27, 62 · Owner candidate WV-EXILE-PAIR-01 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH44-S01 UNMAPPED** làm bánh · NIGHT (theo nguồn) · VH21 T-MC-39
- **WV-CH44-S02 UNMAPPED** tặng bánh · NIGHT (theo nguồn) · VH21 T-MC-39

## 45 · Người Cầu Nguyện · Phe Dân Làng

Vào ban đêm, bạn có thể chọn một người chơi để cầu nguyện. Nếu họ chết, khả năng cầu nguyện của bạn sẽ được thay thế bằng một khả năng mới dựa trên hào quang của họ: Hào quang tốt: Cứu một người chơi đó vào ban đêm Hào quang tà ác: Bạn có thể giết bất kỳ người chơi nào ở bất kỳ giai đoạn nào của trò chơi. Hào quang không xác định: Có thể sử dụng vào ban ngày để khám phá vai trò thực sự của một ai đó.

Dependencies (tracker) — · Owner candidate WV-PRAYER-TRIGGER-01, WV-PRAYER-CHARGE-01 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH45-S01 UNMAPPED** cầu nguyện · MULTI_PHASE (đọc đúng từng nhánh) · T-COV-45

## 46 · Hắc Tinh · Phe Ba

Là 1 phần của Hắc Bạch Sát Tinh. Khi Hắc Tinh chết, tất cả phe sói sẽ mất hết chức năng và Bạch Sát được quyền chọn 1 người để giết mỗi đêm Thầy Đồng không thể hồi sinh. Khi Bạch Sát chết, Hắc Tinh được quyền chọn 1 người để giết mỗi đêm

Dependencies (tracker) 26, 47, 53 · Owner candidate WV-REVIVAL-PRIVACY-01, WV-REVIVAL-FAILED-COST-01, WV-BLACKWHITE-WIN-01 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH46-S01 UNMAPPED** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · VH23 VH76 T-COV-30 T-COV-73 T-MC-15 T-MC-16 T-SC-17

## 47 · Bạch Sát · Phe Ba

Là 1 phần của Hắc Bạch Sát Tinh. Khi Bạch Sát chết tất cả phe dân sẽ mất hết chức năng trừ Tiên tri, Bảo vệ/Hộ vệ và Hắc Tinh được quyền chọn 1 người để giết mỗi đêm Thầy Đồng không thể hồi sinh bạn Khi Hắc Tinh chết, Bạch Sát được quyền chọn 1 người để giết mỗi đêm

Dependencies (tracker) 26, 46, 53 · Owner candidate WV-REVIVAL-PRIVACY-01, WV-REVIVAL-FAILED-COST-01, WV-BLACKWHITE-WIN-01 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH47-S01 UNMAPPED** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · VH24 VH76 T-MC-15 T-MC-16 T-SC-18

## 48 · Sói Thủ Lĩnh · Phe Sói

Khi chỉ còn mình sói thủ lĩnh còn sống, vào mỗi đêm nó có thể cắn hai mạng

Dependencies (tracker) 9, 31, 35, 77, 79, 87, 93 · Owner candidate DC-PACK-PRIVACY-BOUNDARY, DEC-BT-01, DC-PACK-KEEP, FULL50-CLARIFY-47 · DEV —

default s15-play-guard / s28-bell-leader / s15-scale-leader-rescue / s15-growth-guard-rescue / s15-deep-leader / s15-deep-leader-snow · gated — · pending29 — · pending40 —

- **WV-CH48-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · VH74 PROP-15 T-COV-78 T-COV-93 T-MC-07 T-SC-10 T131-B02 related:final-pack
  - `official.48.pack-bite` s13-mechanics.ts · NIGHT_COLLECT @150 · targets 1–2 other living · phase cap 1 · browser_s15_approved_leader_e2e.py:51 browser_s15_play_guard_e2e.py:51

## 49 · Sói Ảo Ảnh · Phe Sói

Hai lần trong đêm được phép bật chức năng ảo ảnh, khi đó Tiên Tri soi một người bất kì đều cho ra phe sói

Dependencies (tracker) — · Owner candidate DEC-BT-01, DC-PACK-KEEP, FULL50-CLARIFY-47 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH49-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · UNRESOLVED · VH25 T-COV-49
  - `official.49.aura-illusion` s13-mechanics.ts · NIGHT_COLLECT @15 · targets 0–0 other living · phase cap 1 · no literal fixture

## 50 · Sói Gây Tê · Phe Sói

Ban đêm bạn có thể sử dụng kỹ năng của mình để khiến 1 người chơi không thể dùng chức năng vào ban đêm và bị câm vào sáng hôm sau. Lưu ý: sau khi sử dụng chức năng phải nghỉ ngơi 1 đêm mới dùng lại được

Dependencies (tracker) — · Owner candidate WV-NUMB-LOCK-SILENCE-01, DEC-BT-01, DC-PACK-KEEP, FULL50-CLARIFY-47 · DEV —

default — · gated — · pending29 25,50,74 / 11,25,50,74 / 25,31,50,74 / 9,25,50,74 · pending40 —

- **WV-CH50-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · T-COV-50
  - `official.50.pack-bite` s13-mechanics.ts · NIGHT_COLLECT @150 · targets 1–1 other living · phase cap 1 · browser_core01r_normal_e2e.py:90 wv-core01m-native.test.mjs:398
  - `official.50.numb` s13-mechanics.ts · NIGHT_COLLECT @8 · targets 1–1 other living · phase cap 1 · browser_core01r_normal_e2e.py:88 wv-core01m-native.test.mjs:398

## 51 · Người Lái Đò · Phe Dân Làng

Người lái đò có thể nói chuyện ẩn danh với người chết vào ban đêm . Họ có thể chở một hoặc hai người chơi vào ban đêm . Nếu một trong những người chơi này bị giết vào đêm đó , người chơi đó sẽ vẫn hoạt động trong suốt giai đoạn Thảo luận và Biểu quyết tiếp theo , sau đó các mục tiêu sẽ chết và trở lại nghĩa địa. Người lái đò có thể kéo dài tuổi thọ của tối đa hai người chơi bằng khả năng này.

Dependencies (tracker) 26, 60 · Owner candidate F01, WV-MEDIUM60-CHAT-01 · DEV GD-FERRY-01, GD-FERRY-CHAT-01

default — · gated — · pending29 — · pending40 —

- **WV-CH51-S01 HELPER/PARTIAL** nói chuyện ẩn danh · MULTI_PHASE (đọc đúng từng nhánh) · Q13-07 VH26 VH57 T-COV-40 T-COV-50 T-MC-20 T-MC-21 T-MC-31 T-MC-38 T-MC-40 T-SC-13 T131-07-01 T131-07-02 T131-07-03 T131-B09 passive:medium-chat
- **WV-CH51-S02 EXECUTABLE/PARTIAL** chở · MULTI_PHASE (đọc đúng từng nhánh) · Q13-07 VH26 VH57 T-COV-40 T-COV-50 T-MC-20 T-MC-21 T-MC-31 T-MC-38 T-MC-40 T-SC-13 T131-07-01 T131-07-02 T131-07-03 T131-B09
  - `official.51.ferry` life02.ts · NIGHT_COLLECT @35 · targets 1–2 other living · phase cap 1 · browser_full5_prolongation_e2e.py:45 full5-prolongation.test.mjs:48

## 52 · Chó Canh Gác · Phe Dân Làng

Mỗi đêm, bạn có thể chỉ định hai chú chó bảo vệ của mình để bảo vệ những người chơi khác. Một chú chó chặn các cuộc tấn công của người sói, trong khi chú chó kia chặn các cuộc tấn công của kẻ giết người solo. Bạn có thể bảo vệ tối đa hai đêm

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH52-S01 EXECUTABLE/PARTIAL** chó bảo vệ · NIGHT (theo nguồn) · Q13-10 VH27 T-COV-52 T-COV-66 T131-10-01 T131-10-02 T131-10-03 T131-B12 T131-B13
  - `official.52.solo-dog` s13-mechanics.ts · NIGHT_COLLECT @25 · targets 1–1 other living · phase cap 1 · no literal fixture

## 53 · Thiên Thần · Phe Dân Làng

Chọn 1 người để bảo vệ mỗi đêm, bạn chết người đó sẽ chết theo Nếu bảo vệ thành công 1 người, vào sáng hôm sau bạn có quyền chọn để giết 1 người nhưng sẽ bị lộ chức năng Thầy đồng không thể hồi sinh bạn

Dependencies (tracker) 26, 46, 47 · Owner candidate WV-REVIVAL-PRIVACY-01, WV-REVIVAL-FAILED-COST-01 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH53-S01 UNMAPPED** bảo vệ · NIGHT (theo nguồn) · VH76 T-COV-45 T-MC-16
- **WV-CH53-S02 UNMAPPED** giết 1 người · UNRESOLVED · VH76 T-COV-45 T-MC-16

## 54 · Người Canh Gác · Phe Dân Làng

Kể từ sau giai đoạn bỏ phiếu ngày thứ nhất, Người Canh Gác có thể bắn hoặc tiết lộ người chơi khác. Cả hai hành động có thể được thực hiện một lần, nhưng không thể làm cả hai một ngày.

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH54-S01 EXECUTABLE/PARTIAL** bắn · DAY (theo nguồn) · VH28 T-COV-54
  - `official.54.shoot` s13-mechanics.ts · DAY_DISCUSS @150 · targets 1–1 other living · phase cap 1 · no literal fixture
- **WV-CH54-S02 EXECUTABLE/PARTIAL** tiết lộ · DAY (theo nguồn) · VH28 T-COV-54
  - `official.54.reveal` s13-mechanics.ts · DAY_VOTE_COLLECT @10 · targets 1–1 other living · phase cap 1 · no literal fixture

## 55 · Sói Thạch · Phe Sói

Vào ban đêm, Sói Thạch có thể lựa chọn một người chơi sẽ được bảo vệ một lần khỏi dân làng vào ngày và đêm tiếp theo, bao gồm cả chức năng giết người và treo cổ. Chức năng giết người đó sẽ bị tiêu hao. Khi Sói Thạch cứu thành công một người chơi, Sói Thạch sẽ mất đi chức năng và trở thành một ma sói bình thường.

Dependencies (tracker) — · Owner candidate WV-STONE-TRANSFORM-01, WV-STONE-VOTE-01, DEC-BT-01, DC-PACK-KEEP, FULL50-CLARIFY-47 · DEV —

default — · gated — · pending29 — · pending40 25,28,55

- **WV-CH55-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · MULTI_PHASE (đọc đúng từng nhánh) · T-COV-55 related:breakthrough-rules
  - `official.55.stone-protection` s13-mechanics.ts · NIGHT_COLLECT @25 · targets 1–1 incl self living · phase cap 1 · no literal fixture

## 56 · Kỹ Nữ · Phe Dân Làng

Vào ban đêm bạn có thể ghé thăm người chơi khác. Nếu bạn bị tấn công vào lúc đó, bạn sẽ không chết. Tuy nhiên, nếu bạn ghé thăm một người chơi bị tấn công hoặc ghé thăm ma sói hay kẻ giết người solo, bạn chắc chắn sẽ chết!

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH56-S01 UNMAPPED** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · VH29 T-COV-56

## 57 · Kẻ Biến Hình · Phe Ba

Mỗi đêm bạn có thể giết một người chơi và biến thành vai trò của họ. Người chơi kiểm tra thông tin khi kiểm tra bạn sẽ thấy vai trò của bạn là người chơi cuối cùng mà bạn giết.

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH57-S01 UNMAPPED** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · —

## 58 · Thám Tử Ác Ma · Phe Ba

Mỗi đêm bạn có thể lựa chọn hai người chơi, bao gồm bản thân bạn. Nếu hai người chơi đó ở hai phe khác nhau, cả hai bọn họ sẽ chết, còn không thì phe của họ sẽ bị tiết lộ với bạn. Nếu bạn lựa chọn bản thân thì chỉ người còn lại sẽ chết. Bạn không thể bị giết bởi ma sói. Bạn thắng nếu bạn là người chơi cuối cùng.

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH58-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · VH30 T-COV-58
  - `official.58.compare` s13-mechanics.ts · NIGHT_COLLECT @150 · targets 2–2 incl self living · phase cap 1 · no literal fixture

## 59 · Ná Thủ · Phe Dân Làng

Vào ban ngày, bạn có thể ném viên đá vào một người chơi khác, khiến họ chấn thương và ngăn chặn họ hành động trong phiên hiện tại và kế tiếp. Ném viên đá vào một người chơi đã bị chấn thương trước đó sẽ giết chết họ và tiết lộ vai trò của bạn cho ngôi làng. Bạn chỉ có thể giết hai người chơi trong một game.

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH59-S01 EXECUTABLE/PARTIAL** ném viên đá · DAY (theo nguồn) · VH31 T-COV-40 T-MC-22
  - `official.59.stone` s13-mechanics.ts · DAY_DISCUSS @20 · targets 1–1 other living · phase cap 1 · no literal fixture

## 60 · Người Gọi Hồn · Phe Dân Làng

Trong giai đoạn thảo luận, lựa chọn một dân làng đã chết để biến đổi thành vai trò của họ khi giai đoạn bỏ phiếu bắt đầu. Bạn sẽ quay trở về Người Gọi Hồn khi đến giai đoạn bỏ phiếu kế tiếp. Bạn có thể nói chuyện với người chết vào ban đêm khi còn là Người Gọi Hồn.

Dependencies (tracker) 26, 51 · Owner candidate WV-MEDIUM60-CHAT-01, WV-MEDIUM60-COPY-01 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH60-S01 UNMAPPED** lựa chọn một dân làng đã chết · MULTI_PHASE (đọc đúng từng nhánh) · Q13-04 VH32 T-MC-26 T131-04-01 T131-04-02 T131-04-03 T131-B06
- **WV-CH60-S02 UNMAPPED** nói chuyện với người chết · MULTI_PHASE (đọc đúng từng nhánh) · Q13-04 VH32 T-MC-26 T131-04-01 T131-04-02 T131-04-03 T131-B06

## 61 · Thiện Xạ · Phe Dân Làng

Vào ban đêm, bạn có thể đánh dấu một người chơi là mục tiêu của bạn. Sau ngày hôm sau, bạn có thể giết hoặc thay đổi mục tiêu của mình. Nếu bạn cố gắng giết một dân làng, phát bắn của bạn sẽ gây tác dụng ngược và giết chết bạn. Bạn có hai mũi tên.

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH61-S01 UNMAPPED** đánh dấu · NIGHT (theo nguồn) · VH33 T-COV-61 T-SC-10
- **WV-CH61-S02 UNMAPPED** giết · UNRESOLVED · VH33 T-COV-61 T-SC-10

## 62 · Kẻ Xúi Giục · Phe Ba

Khi bắt đầu trò chơi, hai người chơi sẽ gia nhập đội của bạn với vai trò là hội viên: một người là dân làng và một người là sói hoặc vai trò solo giết người. Các hội viên trong phe của bạn chỉ có thể thắng cùng nhau và không thể thắng với phe ban đầu của họ nữa. Với vai trò là Kẻ Xúi Giục bạn có thể gửi các tin nhắn riêng tư đến họ. Hai hội viên sẽ bị liên kết với nhau, điều đó có nghĩa nếu một trong hai người chết, người còn lại cũng sẽ chết. Nếu cả hai hội viên của bạn chết, bạn có thể giết một người mỗi đêm.

Dependencies (tracker) 27, 44 · Owner candidate WV-EXILE-PAIR-01 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH62-S01 UNMAPPED** hội viên · NIGHT (theo nguồn) · Q13-08 REL-01 VH02 T-MC-10 T-MC-11 T-MC-17 T-MC-25 T-MC-28 T-MC-39 T-SC-20 T131-08-01 T131-08-02 T131-08-03 T131-B05 T131-B10 TC-20 TC-21
- **WV-CH62-S02 UNMAPPED** giết · NIGHT (theo nguồn) · Q13-08 REL-01 VH02 T-MC-10 T-MC-11 T-MC-17 T-MC-25 T-MC-28 T-MC-39 T-SC-20 T131-08-01 T131-08-02 T131-08-03 T131-B05 T131-B10 TC-20 TC-21

## 63 · Người Gắn Cờ · Phe Dân Làng

Vào đêm thứ hai, Người Gắn Cờ có thể chọn một người chơi để bảo vệ khỏi một cuộc tấn công và người chơi khác sẽ chuyển hướng cuộc tấn công. Người Gắn Cờ có thể chuyển hướng tấn công 2 lần. Sau khi thành công chuyển hướng, Người Gắn Cờ sẽ không thể sử dụng khả năng vào đêm tiếp theo.

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 8,25,63 / 8,25,63,74

- **WV-CH63-S01 EXECUTABLE/PARTIAL** bảo vệ · NIGHT (theo nguồn) · VH56 VH61 PROP-09 T-MC-08 T-MC-09 T-SC-11
  - `official.63.redirect` s13-mechanics.ts · NIGHT_COLLECT @25 · targets 2–2 other living · phase cap 1 · no literal fixture
- **WV-CH63-S02 EXECUTABLE/PARTIAL** chuyển hướng · NIGHT (theo nguồn) · VH56 VH61 PROP-09 T-MC-08 T-MC-09 T-SC-11
  - `official.63.redirect` s13-mechanics.ts · NIGHT_COLLECT @25 · targets 2–2 other living · phase cap 1 · no literal fixture

## 64 · Người Rung Chuông · Phe Dân Làng

Vào ban đêm, Người Rung Chuông có thể chọn hai người chơi. Sự lựa chọn có thể thay đổi miễn là một trong hai người chơi được lựa chọn không chết. Nếu một trong hai người chơi chết, vai trò của người chơi còn lại sẽ bị tiết lộ cho Người Rung Chuông.

Dependencies (tracker) 3, 8, 10, 15, 18, 23, 26, 27, 29, 31, 34, 36, 51, 57, 76, 88, 95, 97 · Owner candidate WV-LIFE02-LINK-01, WV-LIFE02-LINK-02, WV-BELL-TRAP-01, WV-BELL-LOCK-01, F02, NV100, F03, NV30, WV-CUPID-WIN-DEAD-01, WV-HIBERNATION-ATTACK-01 · DEV GD-LIFE-GUARD-01, GD-LIFE-COMPOSITION-01, GD-DEFENSE-STACK-01, GD-FERRY-01

default s28-bell-leader / s28-bell-linked / s28-bell-revival · gated — · pending29 — · pending40 —

- **WV-CH64-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · T-COV-64 related:bell-rules
  - `official.64.pair` s13-mechanics.ts · NIGHT_COLLECT @20 · targets 2–2 other living · phase cap 1 · browser_s15_scale_bell_e2e.py:51 full5-prolongation.test.mjs:54

## 65 · Sói Độc Tố · Phe Sói

Sau đêm đầu tiên, hai lần mỗi trò chơi, bạn có thể hạ độc một người chơi vào ban đêm. Vào đêm hôm sau, đòn tấn công của sói lên người chơi này sẽ xuyên qua lớp bảo vệ.

Dependencies (tracker) — · Owner candidate DEC-BT-01, DC-PACK-KEEP, FULL50-CLARIFY-47 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH65-S01 UNMAPPED** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · T-SC-14

## 66 · Người Gác Đêm · Phe Dân Làng

Ba lần trong một trò chơi, người gác đêm có thể bảo vệ một người chơi khỏi sự tấn công vào ban đêm. Lượt bảo vệ sẽ bị tiêu hao kể cả khi họ không bị tấn công. Thêm vào đó, người gác đêm có thể quan sát ai đang được bảo vệ bởi người khác vào ban đêm.

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH66-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · VH34 T-COV-66
  - `official.66.night-guard` s13-mechanics.ts · NIGHT_COLLECT @25 · targets 1–1 incl self living · phase cap 1 · no literal fixture

## 67 · Thợ Rèn · Phe Dân Làng

Thợ rèn có thể rèn hai chiếc khiên và một thanh kiếm. Chiếc khiên sẽ bảo vệ người chơi khỏi bị tấn công vào ban đêm. Thanh kiếm có thể dùng để giết một người chơi khác.

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH67-S01 EXECUTABLE/PARTIAL** khiên · NIGHT (theo nguồn) · Q13-10 VH35 VH70 T-COV-67 T131-10-01 T131-10-02 T131-10-03 T131-B12 T131-B13
  - `official.67.shield` s13-mechanics.ts · NIGHT_COLLECT @25 · targets 1–1 incl self living · phase cap 1 · browser_s15_protection_e2e.py:48
- **WV-CH67-S02 EXECUTABLE/PARTIAL** kiếm · NIGHT (theo nguồn) · Q13-10 VH35 VH70 T-COV-67 T131-10-01 T131-10-02 T131-10-03 T131-B12 T131-B13
  - `official.67.sword` s13-mechanics.ts · NIGHT_COLLECT @150 · targets 1–1 other living · phase cap 1 · no literal fixture

## 68 · Sói Trẻ · Phe Sói

Chọn một người chơi để kéo theo khi bạn chết

Dependencies (tracker) — · Owner candidate DEC-BT-01, DC-PACK-KEEP, FULL50-CLARIFY-47 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH68-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · UNRESOLVED · VH36 T-MC-32 related:hanging-follow
  - `official.68.mark` s13-mechanics.ts · NIGHT_COLLECT @5 · targets 1–1 other living · phase cap 1 · no literal fixture

## 69 · Sói Mèo · Phe Sói

Có thể biến đổi một dân làng sang đội ma sói. Người chơi không phải là dân làng sẽ ở nguyên phe của họ

Dependencies (tracker) — · Owner candidate DEC-BT-01, DC-PACK-KEEP, FULL50-CLARIFY-47 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH69-S01 UNMAPPED** Mô tả kỹ năng gốc (chưa phân tách) · UNRESOLVED · VH37 T-COV-16 T-COV-58

## 70 · Sói Lừa Đảo · Phe Sói

Bạn có thể chọn một người chơi vào ban ngày. Khi người chơi đó chết bởi bất cứ tác động nào ngoài Ma sói, bạn sẽ giả danh là vai trò người đó, họ sẽ bị xem như là Sói Lừa Đảo và bạn sẽ được xem như vai trò của người đó khi bị kiểm tra.

Dependencies (tracker) — · Owner candidate DEC-BT-01, DC-PACK-KEEP, FULL50-CLARIFY-47 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH70-S01 UNMAPPED** giả danh · DAY (theo nguồn) · T-COV-54 T-SC-19

## 71 · Sát Nhân Ảnh Thuật · Phe Ba

Mỗi đêm bạn có thể ngụy trang một người chơi và người chơi này sẽ bị Tiên Tri soi thành Sát Nhân Ảnh Thuật. Bạn có thể giết tất cả người chơi bị dính ảo ảnh trong giai đoạn thảo luận. Bạn không thể bị giết bởi Ma Sói.

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH71-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · MULTI_PHASE (đọc đúng từng nhánh) · VH38 T-COV-35 T-MC-06 T-MC-33
  - `official.71.disguise` s13-mechanics.ts · NIGHT_COLLECT @15 · targets 1–1 other living · phase cap 1 · no literal fixture

## 72 · Sói Pháp Sư · Phe Sói

Vào ban đêm, Sói Pháp Sư chọn một người để yểm, người đấy sẽ bị coi là Ma Sói (Ác) bởi Tiên Tri vào ban đêm.

Dependencies (tracker) — · Owner candidate DEC-BT-01, DC-PACK-KEEP, FULL50-CLARIFY-47 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH72-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · VH39 T-MC-05
  - `official.72.aura-curse` s13-mechanics.ts · NIGHT_COLLECT @15 · targets 1–1 incl self living · phase cap 1 · no literal fixture

## 73 · Sói Lửa · Phe Sói

Khi có ít nhất 1 sói chết, vào Đêm tiếp theo, Sói lửa có thể chọn một người. Người được chọn sẽ bị mất năng lực vĩnh viễn. Khi có ít nhất 2 sói chết, có thể thực hiện chức năng này thêm 1 lần nữa.

Dependencies (tracker) — · Owner candidate DEC-BT-01, DC-PACK-KEEP, FULL50-CLARIFY-47 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH73-S01 UNMAPPED** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · VH40 T-COV-73

## 74 · Tiên Tri Huyền Bí · Phe Dân Làng

Thuộc phe Dân làng. Mỗi đêm, Tiên tri Huyền bí sẽ tỉnh dậy và chỉ định một người. Quản trò sẽ cho Tiên tri Huyền bí biết chính xác người chơi này là Chức năng gì. Đây là một lá bài cực kì mạnh, đem đến lợi thế lớn cho Phe dân làng.

Dependencies (tracker) — · Owner candidate F02, DC-INSPECTION-ORDER-01 · DEV GD-LIFE-COMPOSITION-01

default s15-mystic-knight / s15-knight-dual-seer / s15-play-guard / s26-mirror-guard / s28-bell-leader / s28-bell-linked / s15-scale-leader-rescue / s15-growth-guard-rescue / s15-deep-leader / s15-deep-leader-snow / s15-deep-knight-snow-role / s15-deep-knight-snow-dual · gated WV-NORMAL-PEACE-OBSERVERS-01 / WV-NORMAL-NIGHTMARE-OBSERVERS-01 / WV-NORMAL-JAIL-OBSERVERS-01 / WV-NORMAL-GUARD-NIGHTMARE-01 / WV-NORMAL-SNOW-NIGHTMARE-01 · pending29 25,50,74 / 11,25,50,74 / 25,31,50,74 / 9,25,50,74 · pending40 8,28,74 / 8,9,28,74 / 8,25,28,74 / 8,9,25,28,74 / 8,25,63,74

- **WV-CH74-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · P05 Q13-06 SK-05 PROP-08 T-COV-03 T-COV-35 T-COV-54 T-COV-81 T-MC-06 T-SC-01 T-SC-19 T131-06-01 T131-06-02 T131-06-03 T131-B08 T131-B14 TC-12 TC-13
  - `official.74.inspect-role` inspection-rules.ts · NIGHT_COLLECT @100 · targets 1–1 other living · phase cap 1 · browser_core01r_normal_e2e.py:68 browser_s15_breakthrough_medium_e2e.py:74

## 75 · Sói Điên Cuồng · Phe Sói

Một lần trong trò chơi, bạn có thể kích hoạt trạng thái "điên cuồng". Nếu trong đêm nạn nhân được chọn của bạn đang được bảo vệ, nạn nhân của bạn và tất cả những người bảo vệ nạn nhân đó sẽ chết.

Dependencies (tracker) 1, 9, 31, 77 · Owner candidate WV-GUARD-MULTIHIT-01, DEC-BT-01, DC-PACK-KEEP, FULL50-CLARIFY-47 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH75-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · UNRESOLVED · Q13-10 SK-06 VH42 T-COV-09 T-COV-52 T-COV-66 T-COV-85 T-MC-01 T-MC-02 T-SC-03 T-SC-12 T131-10-01 T131-10-02 T131-10-03 T131-B12 T131-B13 TC-14
  - `official.75.pack-bite` s13-mechanics.ts · NIGHT_COLLECT @150 · targets 1–1 other living · phase cap 1 · no literal fixture
  - `official.75.frenzy-bite` s13-mechanics.ts · NIGHT_COLLECT @150 · targets 1–1 other living · phase cap 1 · no literal fixture

## 76 · Sói Ác Mộng · Phe Sói

Hai lần trong trò chơi, bạn có thể khiến một người chơi trong ngày "chìm vào cơn ác mộng" trong một đêm. Người chơi đó sẽ không thể sử dụng bất kỳ khả năng nào trong một đêm.

Dependencies (tracker) 10, 34, 64 · Owner candidate WV-BELL-LOCK-01, DEC-BT-01, DC-PACK-KEEP, FULL50-CLARIFY-47 · DEV —

default — · gated WV-NORMAL-FORBIDDEN-NIGHTMARE-01 / WV-NORMAL-NIGHTMARE-OBSERVERS-01 / WV-NORMAL-GUARD-NIGHTMARE-01 / WV-NORMAL-SNOW-NIGHTMARE-01 · pending29 11,25,76 · pending40 —

- **WV-CH76-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · UNRESOLVED · VH41 T-COV-76
  - `official.76.nightmare` nightmare-rules.ts · NIGHT_COLLECT @9 · targets 1–1 other living · phase cap 1 · browser_core01r_normal_e2e.py:70 postgres-s10.test.mjs:43
  - `official.76.pack-bite` s13-mechanics.ts · NIGHT_COLLECT @150 · targets 1–1 other living · phase cap 1 · browser_core01r_normal_e2e.py:74 wv-core01ae-upgrade-window.test.mjs:43

## 77 · Thợ Săn Quái Thú · Phe Dân Làng

Vào ban đêm, bạn có thể đặt bẫy lên một người chơi, người này không thể bị giết vào ban đêm. Nếu người chơi bị giết, người đã giết đó sẽ chết. Có thể tự đặt bẫy để tự vệ.

Dependencies (tracker) 1, 9, 31, 35, 48, 75, 79, 87, 93 · Owner candidate DC-PACK-PRIVACY-BOUNDARY, WV-GUARD-MULTIHIT-01 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH77-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · SK-06 VH51 VH54 PROP-10 T-MC-02 T-SC-03 T131-B12 TC-14
  - `official.77.trap` s13-mechanics.ts · NIGHT_COLLECT @25 · targets 1–1 incl self living · phase cap 1 · sprint15-bb-live.test.mjs:41 wv-core01f-defense-api.test.mjs:161

## 78 · Nhà Thiên Văn Học · Phe Dân Làng

Bạn có quyền năng triệu hồi trăng non để ngăn chặn lũ ma sói giết chóc vào ban đêm, và triệu hồi cơn mưa sao băng để giết một người chơi khác. Cả hai quyền năng này chỉ có thể sử dụng một lần duy nhất.

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH78-S01 UNMAPPED** trăng non · NIGHT (theo nguồn) · VH43 T-COV-78
- **WV-CH78-S02 EXECUTABLE/PARTIAL** mưa sao băng · NIGHT (theo nguồn) · VH43 T-COV-78
  - `official.78.meteor` s13-mechanics.ts · NIGHT_COLLECT @150 · targets 1–1 other living · phase cap 1 · no literal fixture

## 79 · Sói Hòa Bình · Phe Sói

Một lần trong mỗi trận đấu, bạn có thể tiết lộ vai trò của người chơi và ngăn chặn cuộc bỏ phiếu trong ngày đó. Chỉ có bạn và những ma sói khác mới có thể nhìn thấy vai trò của người chơi đã được tiết lộ.

Dependencies (tracker) 6, 7, 9, 31, 35, 48, 77, 87, 93 · Owner candidate F04, DC-PACK-PRIVACY-BOUNDARY, DEC-BT-01, DC-PACK-KEEP, FULL50-CLARIFY-47 · DEV —

default — · gated WV-NORMAL-PEACE-JESTER-01 / WV-NORMAL-PEACE-OBSERVERS-01 · pending29 — · pending40 —

- **WV-CH79-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · DAY (theo nguồn) · PH-02 Q13-09 PROP-16 T-COV-28 T-MC-21 T-MC-22 T-MC-36 T-SC-12 T-SC-16 T131-09-01 T131-09-02 T131-09-03 T131-B11 TC-03
  - `official.79.cancel-vote-reveal` peace-rules.ts · DAY_VOTE_COLLECT @5 · targets 1–1 other living · phase cap 1 · browser_core01r_normal_e2e.py:64 browser_s06_e2e.py:78
  - `official.79.pack-bite` s13-mechanics.ts · NIGHT_COLLECT @150 · targets 1–1 other living · phase cap 1 · wv-core01m-native.test.mjs:157

## 80 · Nghệ Sĩ Vĩ Cầm · Phe Dân Làng

Mỗi đêm, người sở hữu kỹ năng có thể chọn 1 người chơi còn sống để kiểm tra, đối chiếu với 1 người chơi đã chết vào đêm trước đó. - Nếu cả hai người thuộc cùng một phe, kết quả sẽ là Tiếc Thương. - Nếu cả hai người thuộc hai phe khác nhau, kết quả sẽ là Không Tiếc Thương. Kết quả chỉ phản ánh mối quan hệ cùng phe hoặc khác phe giữa hai người, không tiết lộ cụ thể phe phái của họ. Kết quả Tiếc Thương không đồng nghĩa với việc người được kiểm tra thuộc phe Dân; chỉ cần hai người cùng phe là có kết quả Tiếc Thương.

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH80-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · VH49 VH53 T-MC-14 T-MC-34 T-MC-40
  - `official.80.compare` s13-mechanics.ts · NIGHT_COLLECT @100 · targets 2–2 other custom · phase cap 1 · no literal fixture

## 81 · Sói Mù · Phe Sói

Mỗi đêm, bạn có thể chọn ngẫu nhiên hai người chơi để khám phá vai trò của họ. Các khả năng bao gồm: dân làng thường, dân làng mạnh, vai trò bỏ phiếu, solo giết người hoặc vai trò khác.

Dependencies (tracker) — · Owner candidate DEC-BT-01, DC-PACK-KEEP, FULL50-CLARIFY-47 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH81-S01 UNMAPPED** Mô tả kỹ năng gốc (chưa phân tách) · MULTI_PHASE (đọc đúng từng nhánh) · Q13-11 T-COV-81 T131-11-01 T131-11-02 T131-11-03 T131-B08 T131-B14

## 82 · Nhà Giả Kim · Phe Ba

Bạn có hai lọ thuốc, đỏ và đen. Mỗi đêm, bạn có thể đưa chúng cho hai người chơi khác nhau. Cả hai sẽ được cảnh báo rằng họ có thể chết vào cuối ngày, nhưng chỉ người nhận lọ thuốc đen mới thực sự chết. Người chơi không biết họ đã nhận lọ thuốc nào.

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH82-S01 UNMAPPED** đỏ · NIGHT (theo nguồn) · T-COV-82
- **WV-CH82-S02 UNMAPPED** đen · NIGHT (theo nguồn) · T-COV-82

## 83 · Sói Chiêu Hồn · Phe Sói

Vào ban đêm, bạn có thể ngay lập tức hồi sinh một con sói đã chết trở lại với vai trò là Ma Sói thường.

Dependencies (tracker) 26, 90 · Owner candidate WV-CULT-REVIVAL-FACTION-01, DEC-BT-01, DC-PACK-KEEP, FULL50-CLARIFY-47 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH83-S01 UNMAPPED** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · VH44 VH52 T-MC-15 T-SC-17

## 84 · Phù Thủy Câm · Phe Dân Làng

Mỗi đêm, Phù Thủy Câm sẽ được phép chỉ định 1 người bị câm vào hôm sau. Người này vào ngày hôm sau sẽ không được nói.

Dependencies (tracker) 10, 90, 93 · Owner candidate WV-TRAP84-INVERT-01, WV-CULT-DEAD-WIN-01, F14 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH84-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · MULTI_PHASE (đọc đúng từng nhánh) · VH57 T-COV-40 T-COV-50 T-MC-20 T-MC-21 T-SC-13
  - `official.84.silence` s13-mechanics.ts · NIGHT_COLLECT @8 · targets 1–1 other living · phase cap 1 · sprint23-role-closure.test.mjs:50 sprint27-cult-runtime.test.mjs:47

## 85 · Thầy Thôi Miên · Phe Ba

Mỗi đêm, Thầy Thôi Miên có thể chọn một người chơi để thôi miên. Nếu Thầy Thôi Miên bị giết trong đêm đó, người bị thôi miên cũng sẽ chết thay. Thầy Thôi Miên không được chọn cùng một người chơi để thôi miên hai đêm liên tiếp

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH85-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · VH45 T-COV-85
  - `official.85.hypnotize` s13-mechanics.ts · NIGHT_COLLECT @25 · targets 1–1 other living · phase cap 1 · no literal fixture

## 86 · Sói Con · Phe Sói

Giống Sói thường, nhưng khi Sói con chết, đêm hôm sau Sói sẽ được cắn hai người liên tục.

Dependencies (tracker) — · Owner candidate DEC-BT-01, DC-PACK-KEEP, FULL50-CLARIFY-47 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH86-S01 UNMAPPED** Mô tả kỹ năng gốc (chưa phân tách) · UNRESOLVED · VH74 PROP-15 T-COV-73 T-COV-78 T-COV-93 T-MC-07 T-SC-10 T131-B02

## 87 · Dược Sĩ · Phe Dân Làng

Dược sĩ có 2 Bình: Bình thuốc mê và Bình hồi phục. - Bình Thuốc mê: dùng để làm cho một người chơi mất quyền biểu quyết và không được nói chuyện gì vào ngày hôm sau. - Bình Hồi phục: Dược sĩ biết ai bị Sói cắn và có thể chọn dùng thuốc cứu người đó. Mỗi chức năng chỉ được sử dụng một lần duy nhất.

Dependencies (tracker) 2, 5, 9, 25, 29, 31, 35, 36, 48, 77, 79, 93, 97 · Owner candidate WV-DUOCSI-RESCUE-ORDER-01, DC-PACK-PRIVACY-BOUNDARY, WV-DOROTHY-PURE-01 · DEV —

default s15-scale-leader-rescue / s15-growth-guard-rescue · gated — · pending29 — · pending40 —

- **WV-CH87-S01 EXECUTABLE/PARTIAL** Bình Thuốc mê · DAY (theo nguồn) · VH64 T-MC-20
  - `official.87.sedative` s13-mechanics.ts · NIGHT_COLLECT @8 · targets 1–1 other living · phase cap 1 · sprint15-five-player-completion.test.mjs:22 sprint15-five-player-snow-completion.test.mjs:22
- **WV-CH87-S02 EXECUTABLE/PARTIAL** Bình Hồi phục · DAY (theo nguồn) · VH64 T-MC-20
  - `official.87.rescue` s13-mechanics.ts · WITCH_WINDOW @10 · targets 1–1 incl self custom · phase cap 1 · browser_s15_final_pack_e2e.py:50 browser_s15_normal_guard_rescue_e2e.py:41

## 88 · Thợ Săn · Phe Dân Làng

Mỗi đêm, Thợ Săn có quyền ghim một người. Nếu Thợ Săn bị giết hay bị treo cổ, người này chết theo.

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH88-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · NIGHT (theo nguồn) · VH65 T-MC-13 T-MC-32 T-SC-08 related:hanging-follow
  - `official.88.pin` s13-mechanics.ts · NIGHT_COLLECT @5 · targets 1–1 other living · phase cap 1 · no literal fixture

## 89 · Người Khai Mệnh · Phe Dân Làng

Bạn có hai thẻ bài mà có thể đưa cho người chơi khác vào ban đêm. Họ có thể sử dụng thẻ bài của họ để tiết lộ vai trò của mình. Những người chơi không thuộc phe dân làng có thể lựa chọn tiết lộ vai trò của mình thành một vai trò khác. Khi bạn bị giết, những người chơi với những thẻ bài chưa được sử dụng sẽ bị tiết lộ vai trò thật sự của họ.

Dependencies (tracker) — · Owner candidate WV-ROLE89-DEATH-REVEAL-01 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH89-S01 UNMAPPED** thẻ bài · NIGHT (theo nguồn) · VH47 VH69 T-COV-89

## 90 · Giáo Chủ · Phe Ba

Mỗi đêm, bạn có thể chọn một người chơi để họ gia nhập giáo phái của bạn. Họ vẫn giữ nguyên vai trò ban đầu của mình. Ngoài ra, bạn có thể hiến tế một thành viên trong giáo phái để giết một người chơi khác. Bạn chỉ có thể có tối đa 5 thành viên giáo phái còn sống cùng lúc, và bạn không thể biến đổi ma sói hoặc những kẻ giết người. Vào ban ngày, bạn có thể gửi tin nhắn riêng cho các thành viên trong giáo phái của mình. Nếu Giáo chủ chết, tất cả thành viên giáo phái sẽ chết theo.

Dependencies (tracker) 26, 83, 84 · Owner candidate WV-CULT-DEAD-WIN-01, WV-CULT-REVIVAL-FACTION-01, WV-CULT-RECRUIT-AGAIN-01, DC-CULT-WIN-01, DC-CULT-RIGHTS-01, DC-CULT-FAILED-01, DC-CULT-KILLER-DOMAIN-01, DC-CULT-REVIVAL-01 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH90-S01 EXECUTABLE/PARTIAL** gia nhập giáo phái · MULTI_PHASE (đọc đúng từng nhánh) · Q13-08 VH50 VH55 VH59 VH78 T-MC-17 T-MC-18 T-MC-35 T-SC-20 T131-08-01 T131-08-02 T131-08-03 T131-B10
  - `official.90.recruit` cult-recruitment.ts · NIGHT_COLLECT @120 · targets 1–1 other living · phase cap 1 · browser_s27_cult_e2e.py:47 full50-cult-candidate.test.mjs:45
- **WV-CH90-S02 EXECUTABLE/PARTIAL** hiến tế · DAY (theo nguồn) · Q13-08 VH50 VH55 VH59 VH78 T-MC-17 T-MC-18 T-MC-35 T-SC-20 T131-08-01 T131-08-02 T131-08-03 T131-B10
  - `official.90.sacrifice` cult-recruitment.ts · NIGHT_COLLECT @150 · targets 2–2 other living · phase cap 1 · full50-cult-candidate.test.mjs:45 sprint27-cult-runtime.test.mjs:67

## 91 · Huyết Chủ · Phe Ba

Đi chung với Huyết Bộc. Kỹ năng Huyết Ấn: Mỗi đêm, Huyết Chủ thức dậy và chọn 1 người chơi để khắc Huyết Ấn. Người bị đánh dấu hoàn toàn không biết bản thân mang Huyết Ấn và vẫn chơi bình thường. Tuy nhiên, vào ban ngày, phiếu vote của họ sẽ bí mật bị điều khiển theo phiếu vote của Huyết Chủ. Quản trò âm thầm cộng phiếu, không công khai. Nếu Huyết Bộc chết: - Những người đang mang Huyết Ấn vẫn giữ dấu ấn nhưng không còn bị điều khiển phiếu vote. - Huyết Chủ vẫn có thể tiếp tục sử dụng Huyết Ấn. Điều kiện thắng: Phe Huyết Tộc chiến thắng khi trở thành phe duy nhất còn người chơi sống sót.

Dependencies (tracker) — · Owner candidate WV-BLOOD-MARK-REVIVAL-01 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH91-S01 UNMAPPED** Huyết Ấn · MULTI_PHASE (đọc đúng từng nhánh) · V02 T-MC-20 T-MC-21 T-MC-27 T-MC-35 T-MC-36

## 92 · Huyết Bộc · Phe Ba

Đi chung với Huyết Chủ. Mỗi đêm, Huyết Bộc chọn một trong hai kỹ năng: - Kỹ năng Huyết Thuẫn: 2 lần trong trò chơi, Huyết Bộc có thể kích hoạt Huyết Thuẫn để bảo vệ Huyết Chủ khỏi 1 đòn tấn công gây chết trong đêm đó - Kỹ năng Huyết Cảm: Mỗi đêm, Huyết Bộc có thể chọn 1 người đang mang Huyết Ấn để kiểm tra, kết quả chỉ trả về Dân hoặc Không phải Dân, không tiết lộ vai trò cụ thể. Sau khi kiểm tra, người bị chọn có 25% khả năng tử vong. Quản trò ngẫu nhiên quyết định kết quả theo tỷ lệ 1 chết, 3 sống. Nếu Huyết Chủ chết: - Kể từ đêm tiếp theo, Huyết Bộc biến thành Kẻ Đồ Sát, mỗi đêm, Kẻ Đồ Sát được quyền chọn 1 người chơi để giết. - Kẻ Đồ Sát chiến thắng độc lập khi trở thành người chơi sống sót cuối cùng.

Dependencies (tracker) — · Owner candidate WV-BLOOD-MARK-REVIVAL-01, WV-BLOOD-INSPECTION-01 · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH92-S01 UNMAPPED** Huyết Thuẫn · NIGHT (theo nguồn) · T-MC-27 T-MC-33
- **WV-CH92-S02 UNMAPPED** Huyết Cảm · NIGHT (theo nguồn) · T-MC-27 T-MC-33
- **WV-CH92-S03 UNMAPPED** Kẻ Đồ Sát · NIGHT (theo nguồn) · T-MC-27 T-MC-33

## 93 · Sói Lưu Đày · Phe Ba

Đi chung với Kẻ Giải Nguyền Sói Lưu Đày không thức dậy cùng bầy sói. Mỗi đêm, Sói Lưu Đày chọn một người, người này sẽ mất toàn bộ chức năng trong đêm đó và hoàn toàn bị cấm chat, cấm bỏ phiếu vào ban ngày. Nếu Kẻ Giải Nguyền chết, phong ấn vỡ, Sói Lưu Đày hóa điên, gia nhập bầy sói cũ và bầy sói được cắn 2 người mỗi đêm.

Dependencies (tracker) 9, 31, 35, 48, 77, 79, 84, 87 · Owner candidate F14, DC-PACK-PRIVACY-BOUNDARY · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH93-S01 EXECUTABLE/PARTIAL** Mô tả kỹ năng gốc (chưa phân tách) · MULTI_PHASE (đọc đúng từng nhánh) · VH57 T-COV-40 T-COV-50 T-COV-93 T-MC-20 T-MC-21 T-SC-13 related:final-pack
  - `official.93.pack-bite` s13-mechanics.ts · NIGHT_COLLECT @150 · targets 1–2 other living · phase cap 1 · browser_s15_final_pack_e2e.py:48 sprint15-final-breakthrough.test.mjs:102
  - `official.93.seal` s13-mechanics.ts · NIGHT_COLLECT @8 · targets 1–1 other living · phase cap 1 · no literal fixture

## 94 · Kẻ Giải Nguyền · Phe Ba

Đi chung với Sói Lưu Đày Kỹ năng Hình Nhân Thế Mạng: Mỗi đêm, bạn chọn một người chơi bất kỳ để làm "Hình Nhân". Nếu trong đêm đó Sói Lưu Đày bị giết, toàn bộ sát thương sẽ bí mật chuyển hướng sang Hình Nhân. Kỹ năng Che Giấu Khí Tức: Khi Kẻ Giải Nguyền còn sống, nếu Tiên Tri soi trúng Sói Lưu Đày, kết quả luôn bị bóp méo và trả về là "Thiện".

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH94-S01 EXECUTABLE/PARTIAL** Hình Nhân Thế Mạng · NIGHT (theo nguồn) · VH56 PROP-09 T-COV-93 T-MC-08 T-MC-09 T-SC-11
  - `official.94.effigy` s13-mechanics.ts · NIGHT_COLLECT @25 · targets 1–1 incl self living · phase cap 1 · no literal fixture
- **WV-CH94-S02 HELPER/PARTIAL** Che Giấu Khí Tức · UNRESOLVED · VH56 PROP-09 T-COV-93 T-MC-08 T-MC-09 T-SC-11 passive:inspection-rules

## 95 · Người Hái Thuốc · Phe Dân Làng

Đi chung với Thầy Thuốc nhưng không biết đối phương là ai Mỗi đêm thức dậy chọn 1 người. Nếu người đó thuộc phe Dân, thu được 1 'Thảo dược'. Nếu là Sói hoặc phe 3, thu được 1 'Nọc độc'. Nếu Thầy Thuốc chết, mỗi đêm Người Hái Thuốc chọn 1 người để 'Đắp thuốc'. Nếu người đó bị tấn công trong đêm, họ sẽ không chết ngay mà thoi thóp sống thêm được 1 ban ngày (vẫn được phát biểu và bỏ phiếu), sau đó sẽ đột tử chết ngay khi cuộc bỏ phiếu ban ngày kết thúc.

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH95-S01 UNMAPPED** Thảo dược · MULTI_PHASE (đọc đúng từng nhánh) · Q13-07 VH66 VH67 T-COV-45 T-MC-18 T-MC-19 T-MC-31 T-MC-35 T131-07-01 T131-07-02 T131-07-03 T131-B09
- **WV-CH95-S02 UNMAPPED** Nọc độc · MULTI_PHASE (đọc đúng từng nhánh) · Q13-07 VH66 VH67 T-COV-45 T-MC-18 T-MC-19 T-MC-31 T-MC-35 T131-07-01 T131-07-02 T131-07-03 T131-B09
- **WV-CH95-S03 UNMAPPED** Đắp thuốc · MULTI_PHASE (đọc đúng từng nhánh) · Q13-07 VH66 VH67 T-COV-45 T-MC-18 T-MC-19 T-MC-31 T-MC-35 T131-07-01 T131-07-02 T131-07-03 T131-B09

## 96 · Thầy Thuốc · Phe Dân Làng

Đi chung với Người Hái Thuốc nhưng không biết đối phương là ai Quản trò cho biết số nguyên liệu hiện có. Thầy Thuốc có quyền quyết định dùng 2 'Thảo dược' để chế thành Bình Giải, hoặc 2 'Nọc độc' để chế thành Bình Độc. Mỗi loại bình chỉ được chế 2 lần, Thầy Thuốc có thể tặng các bình này cho những người chơi khác hoặc tự giữ. Nếu Người Hái Thuốc chết khi chưa đủ nguyên liệu tạo bình, Thầy Thuốc sẽ vét sạch đồ nghề dự phòng để tạo ra 1 'Bình Khói' duy nhất với điều kiện chưa chế đủ 2 bình độc và 2 bình giải. Thầy Thuốc có quyền ném Bình Khói này vào 1 người bất kỳ để bảo vệ mục tiêu đó khỏi sát thương trong 1 đêm duy nhất.

Dependencies (tracker) — · Owner candidate — · DEV —

default — · gated — · pending29 — · pending40 —

- **WV-CH96-S01 UNMAPPED** Bình Giải · UNRESOLVED · VH46 VH48 VH67 T-MC-18 T-MC-19 T-MC-35
- **WV-CH96-S02 UNMAPPED** Bình Độc · UNRESOLVED · VH46 VH48 VH67 T-MC-18 T-MC-19 T-MC-35
- **WV-CH96-S03 UNMAPPED** Bình Khói · UNRESOLVED · VH46 VH48 VH67 T-MC-18 T-MC-19 T-MC-35

## 97 · Thần Thảo Hồi Sinh · Phe Dân Làng

Hai lần trong trò chơi, Thần Thảo có thể trồng mỗi lần 1 hạt giống lên người còn sống nhưng không thể trồng lên chính mình, người này sẽ không biết mình được trồng hạt giống Khi người mang hạt giống chết, quản sẽ thông báo người này chết như bình thường nhưng thực tế người này chỉ rơi vào trạng thái ngủ đông và sẽ hồi sinh lại vào sáng hôm sau.

Dependencies (tracker) 8, 23, 27, 29, 36, 64, 87 · Owner candidate NV100, F03, WV-LIFE02-LINK-01, WV-LIFE02-LINK-02, WV-HIBERNATION-ATTACK-01, NV30, WV-SOUL-DOMAIN-01, WV-DUOCSI-RESCUE-ORDER-01 · DEV GD-LIFE-GUARD-01, GD-LIFE-COMPOSITION-01, GD-DEFENSE-STACK-01, GD-FERRY-01, GD-FERRY-CHAT-01

default — · gated — · pending29 — · pending40 —

- **WV-CH97-S01 EXECUTABLE/PARTIAL** hạt giống · EVENT_TRIGGERED (theo nguồn) · Q13-05 Q13-07 Q13-12 VH63 T-COV-12 T-COV-64 T-COV-82 T-MC-12 T-MC-23 T-MC-32 T-SC-09 T131-05-01 T131-05-02 T131-05-03 T131-07-01 T131-07-02 T131-07-03 T131-12-01 T131-12-02 T131-12-03 T131-B07 T131-B09 T131-B15 T131-B16
  - `official.97.plant` life02.ts · NIGHT_COLLECT @30 · targets 1–1 other living · phase cap 1 · full5-prolongation.test.mjs:54 full50-cupid-candidate.test.mjs:58

## Baseline rule index

Rule | Direct inventory references | First literal test reference
---|---|---
VH01 | WV-CH06-S01 WV-CH06-S02 WV-CH06-S03 WV-CH06-S04 | —
VH02 | WV-CH62-S01 WV-CH62-S02 | —
VH03 | cross-cutting / no direct link | official-victory-facts.test.mjs:6
VH04 | cross-cutting / no direct link | —
VH05 | WV-CH29-S01 WV-CH29-S02 | wv-core01ad-upgrade-entitlement.test.mjs:36
VH06 | cross-cutting / no direct link | —
VH07 | cross-cutting / no direct link | —
VH08 | WV-CH33-S01 WV-CH33-S02 | sprint13-character-implementation.test.mjs:61
VH09 | WV-CH32-S01 | —
VH10 | WV-CH34-S01 | kernel.test.mjs:126
VH11 | WV-CH35-S01 | —
VH12 | WV-CH36-S01 WV-CH36-S02 | —
VH13 | WV-CH36-S01 WV-CH36-S02 | sprint17-soul-lifecycle.test.mjs:134
VH14 | WV-CH37-S01 | —
VH15 | WV-CH37-S01 | —
VH16 | WV-CH38-S01 WV-CH38-S02 WV-CH38-S03 WV-CH38-S04 WV-CH38-S05 WV-CH38-S06 | —
VH17 | WV-CH39-S01 | —
VH18 | WV-CH39-S01 | —
VH19 | WV-CH40-S01 | —
VH20 | WV-CH42-S01 | —
VH21 | WV-CH44-S01 WV-CH44-S02 | —
VH22 | cross-cutting / no direct link | —
VH23 | WV-CH46-S01 | —
VH24 | WV-CH47-S01 | official-support.test.mjs:48
VH25 | WV-CH49-S01 | —
VH26 | WV-CH51-S01 WV-CH51-S02 | full5-prolongation.test.mjs:46
VH27 | WV-CH52-S01 | —
VH28 | WV-CH54-S01 WV-CH54-S02 | —
VH29 | WV-CH56-S01 | —
VH30 | WV-CH58-S01 | —
VH31 | WV-CH59-S01 | sprint13-character-implementation.test.mjs:150
VH32 | WV-CH60-S01 WV-CH60-S02 | —
VH33 | WV-CH61-S01 WV-CH61-S02 | —
VH34 | WV-CH66-S01 | sprint13-character-implementation.test.mjs:119
VH35 | WV-CH67-S01 WV-CH67-S02 | sprint13-character-implementation.test.mjs:133
VH36 | WV-CH68-S01 | sprint14-batch01.test.mjs:172
VH37 | WV-CH69-S01 | —
VH38 | WV-CH71-S01 | —
VH39 | WV-CH72-S01 | —
VH40 | WV-CH73-S01 | —
VH41 | WV-CH76-S01 | kernel.test.mjs:126
VH42 | WV-CH75-S01 | wv-core01e-defense.test.mjs:16
VH43 | WV-CH78-S01 WV-CH78-S02 | —
VH44 | WV-CH83-S01 | —
VH45 | WV-CH85-S01 | —
VH46 | WV-CH96-S01 WV-CH96-S02 WV-CH96-S03 | —
VH47 | WV-CH89-S01 | —
VH48 | WV-CH96-S01 WV-CH96-S02 WV-CH96-S03 | —
VH49 | WV-CH80-S01 | —
VH50 | WV-CH90-S01 WV-CH90-S02 | —
VH51 | WV-CH77-S01 | sprint15-accelerated.test.mjs:130
VH52 | WV-CH83-S01 | —
VH53 | WV-CH80-S01 | —
VH54 | WV-CH77-S01 | sprint15-owner-bb-candidate.test.mjs:25
VH55 | WV-CH90-S01 WV-CH90-S02 | —
VH56 | WV-CH37-S01 WV-CH63-S01 WV-CH63-S02 WV-CH94-S01 WV-CH94-S02 | —
VH57 | WV-CH51-S01 WV-CH51-S02 WV-CH84-S01 WV-CH93-S01 | sprint13-character-implementation.test.mjs:167
VH58 | cross-cutting / no direct link | —
VH59 | WV-CH90-S01 WV-CH90-S02 | —
VH60 | WV-CH29-S01 WV-CH29-S02 | sprint15-accelerated.test.mjs:112
VH61 | WV-CH63-S01 WV-CH63-S02 | —
VH62 | cross-cutting / no direct link | —
VH63 | WV-CH97-S01 | —
VH64 | WV-CH87-S01 WV-CH87-S02 | wv-core01f-defense-api.test.mjs:189
VH65 | WV-CH88-S01 | immersive-social.test.mjs:4
VH66 | WV-CH95-S01 WV-CH95-S02 WV-CH95-S03 | —
VH67 | WV-CH95-S01 WV-CH95-S02 WV-CH95-S03 WV-CH96-S01 WV-CH96-S02 WV-CH96-S03 | —
VH68 | cross-cutting / no direct link | —
VH69 | WV-CH89-S01 | —
VH70 | WV-CH67-S01 WV-CH67-S02 | sprint13-character-implementation.test.mjs:133
VH71 | WV-CH18-S01 | —
VH72 | WV-CH01-S01 | wv-core01ab-stolen-attack.test.mjs:29
VH73 | WV-CH26-S01 | sprint21-revival.test.mjs:56
VH74 | WV-CH21-S01 WV-CH48-S01 WV-CH86-S01 | sprint15-owner-bb-candidate.test.mjs:25
VH75 | WV-CH22-S01 | —
VH76 | WV-CH26-S01 WV-CH46-S01 WV-CH47-S01 WV-CH53-S01 WV-CH53-S02 | —
VH77 | WV-CH26-S01 | sprint15-breakthrough-medium.test.mjs:60
VH78 | WV-CH90-S01 WV-CH90-S02 | —
VH79 | WV-CH24-S01 WV-CH24-S02 | sprint13-character-implementation.test.mjs:103
VH80 | WV-CH22-S01 | —
VH81 | WV-CH22-S01 | —
VH82 | WV-CH23-S01 WV-CH23-S02 WV-CH23-S03 | sprint17-soul-lifecycle.test.mjs:101
VH83 | WV-CH04-S01 | —
VH84 | WV-CH05-S01 WV-CH05-S02 | sprint10-judgment.test.mjs:45
VH85 | WV-CH17-S01 WV-CH17-S02 | —
PH-01 | cross-cutting / no direct link | kernel.test.mjs:113
PH-02 | WV-CH06-S01 WV-CH06-S02 WV-CH06-S03 WV-CH06-S04 WV-CH79-S01 | browser_s06_e2e.py:96
PH-03 | cross-cutting / no direct link | —
PH-04 | cross-cutting / no direct link | —
SK-01 | WV-CH11-S01 WV-CH11-S02 | wv-core01ad-upgrade-entitlement.test.mjs:33
SK-02 | WV-CH11-S01 WV-CH11-S02 | wv-core01ad-upgrade-entitlement.test.mjs:34
SK-03 | WV-CH18-S01 | —
SK-04 | WV-CH01-S01 | wv-core01e-defense.test.mjs:11
SK-05 | WV-CH10-S01 WV-CH74-S01 | —
SK-06 | WV-CH75-S01 WV-CH77-S01 | wv-core01f-defense-api.test.mjs:160
SK-07 | WV-CH24-S01 WV-CH24-S02 | wv-core01m-native.test.mjs:433
LIFE-01 | WV-CH23-S01 WV-CH23-S02 WV-CH23-S03 | sprint17-soul-lifecycle.test.mjs:92
LIFE-02 | cross-cutting / no direct link | sprint29-life02.test.mjs:55
LIFE-03 | WV-CH21-S01 | —
REL-01 | WV-CH27-S01 WV-CH62-S01 WV-CH62-S02 | —
REL-02 | WV-CH27-S01 | —
REL-03 | WV-CH27-S01 | —
ROOM-01 | cross-cutting / no direct link | —
ROOM-02 | cross-cutting / no direct link | —
ROOM-03 | cross-cutting / no direct link | sprint15-normal.test.mjs:64
PRIV-01 | cross-cutting / no direct link | —
Q13-01 | WV-CH11-S01 WV-CH11-S02 WV-CH17-S01 WV-CH17-S02 | wv-core01ad-upgrade-entitlement.test.mjs:35
Q13-02 | cross-cutting / no direct link | —
Q13-03 | WV-CH27-S01 | —
Q13-04 | WV-CH18-S01 WV-CH60-S01 WV-CH60-S02 | —
Q13-05 | WV-CH97-S01 | —
Q13-06 | WV-CH10-S01 WV-CH74-S01 | sprint15-bb-live.test.mjs:23
Q13-07 | WV-CH51-S01 WV-CH51-S02 WV-CH95-S01 WV-CH95-S02 WV-CH95-S03 WV-CH97-S01 | full5-prolongation.test.mjs:46
Q13-08 | WV-CH62-S01 WV-CH62-S02 WV-CH90-S01 WV-CH90-S02 | sprint25-visual.test.mjs:27
Q13-09 | WV-CH06-S01 WV-CH06-S02 WV-CH06-S03 WV-CH06-S04 WV-CH79-S01 | —
Q13-10 | WV-CH31-S01 WV-CH52-S01 WV-CH67-S01 WV-CH67-S02 WV-CH75-S01 | wv-core01e-defense.test.mjs:16
Q13-11 | WV-CH10-S01 WV-CH81-S01 | —
Q13-12 | WV-CH29-S01 WV-CH29-S02 WV-CH97-S01 | full5-prolongation.test.mjs:46
