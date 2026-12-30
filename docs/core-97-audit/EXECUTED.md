# Bằng chứng đã chạy trên bản nền

Bản nền [4b3fc9a](https://github.com/Nhvuu918/wolvesville/commit/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb) dùng Node 24.22.3, SQLite và PostgreSQL 16 cục bộ. Hai lần migration thành công. Bộ backend có **847 ca đạt, 0 lỗi, 0 bỏ qua**. Đối chiếu thêm [CI của PR kiểm toán tại 28c81fe](https://github.com/Nhvuu918/wolvesville/actions/runs/52647194147). Các sửa đổi sau bản nền có bằng chứng riêng trên [Issue 8](https://github.com/Nhvuu918/wolvesville/issues/8).

Lệnh tái hiện sau khi cấu hình cơ sở dữ liệu thử nghiệm và build

```sh
WV_ARCHIVED_RULE_REGRESSION=1 WV_REQUIRE_POSTGRES=1 node --test --test-reporter=tap tests/*.test.mjs
```

Mỗi hàng dẫn tới một ca đã chạy cho vai có ánh xạ. Số TAP thuộc lần chạy này, có thể thay đổi theo phiên bản. Dùng tên ca và đường dẫn cố định để tra cứu. Bộ hồi quy gồm cả luật lưu trữ, QA, DEV và các trận có phiên bản cụ thể. Một ca đạt chỉ chứng minh các assertion của ca đó. Ví dụ, #3 đã kiểm tra hào quang thụ động, #20 đã kiểm tra phản thương khi bị soi, #78 đã kiểm tra Mưa sao băng. Soi phân loại của #3, phản thương khi bị bắn của #20 và Trăng non của #78 vẫn thiếu bằng chứng tại đây. Xem [ma trận gốc](MATRIX.md) cho các nhánh còn lại và phạm vi kích hoạt.

Vai | TAP | Ca kiểm thử và mã nguồn
---|---:|---
1 · Sói Đạo Tặc | 719 | [CORE01F failed theft keeps right, shield persists to next round, and village victory](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/wv-core01f-defense-api.test.mjs#L72)
2 · Dorothy | — | Chưa xác định bộ xử lý hoặc ca phù hợp
3 · Sói Tiên Tri | 350 | [S15 accelerated #3 passive aura concealment does not distort exact-role #74](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-accelerated.test.mjs#L63)
4 · Người Buôn Bí | — | Chưa xác định bộ xử lý hoặc ca phù hợp
5 · Thẩm Phán Linh Hồn | 295 | [S10-01 #5 source VH84 returns private unmodified verdict; #20 injures investigator in following night](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint10-judgment.test.mjs#L45)
6 · Đạo Diễn Tử Thần | — | Chưa xác định bộ xử lý hoặc ca phù hợp
7 · Diễn Viên Sát Nhân | — | Chưa xác định bộ xử lý hoặc ca phù hợp
8 · Kỵ Sĩ Không Đầu | 752 | [CORE01M Knight hanging immunity while wolf lives, then sole survivor](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/wv-core01m-native.test.mjs#L71)
9 · Thiên Sứ Tuyết | 425 | [S15 closure snow shield persists after owner dies and is consumed once](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-closure.test.mjs#L81)
10 · Sói Kỹ Sư | 435 | [Deep engineer #10: first-night trap on 74, typed inspection, private RNG and durable replay](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-deep-engineer.test.mjs#L50)
11 · Thợ Rèn Cơ Khí | 323 | [S13-01 #11 maintenance protects #25 from #76 nightmare in a real game session](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint13-character-implementation.test.mjs#L47)
12 · Búp Bê Nguyền Rủa | — | Chưa xác định bộ xử lý hoặc ca phù hợp
13 · Fan Cuồng | — | Chưa xác định bộ xử lý hoặc ca phù hợp
14 · Ông Kệ Noel | — | Chưa xác định bộ xử lý hoặc ca phù hợp
15 · Thần Tình Yêu Hắc Ám | 449 | [S15 deep #15 secret link once per target, vote death chain closes before sole winner](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-deep.test.mjs#L105)
16 · Phù Thủy Cấm Kỵ | 324 | [S13-02 #16 antidote absorbs real #8 night attack; poison triggers next-night skill lock](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint13-character-implementation.test.mjs#L65)
17 · Nữ Tu Huyết Thệ | 345 | [S14 #17 judgment on villager causes persistent public-chat mute but no vote denial](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint14-batch01.test.mjs#L150)
18 · Sói Biến Hình | — | Chưa xác định bộ xử lý hoặc ca phù hợp
19 · Kẻ Mặc Cả Bóng Tối | 420 | [S15 breakthrough #19 anonymous ballot contract uses final valid ballot; #28 survives fulfilled contract then wins by real hanging](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-breakthrough.test.mjs#L104)
20 · Sói Gai Độc | 201 | [S04 OFF20 inspected by both official seers: aura/role results private and next-night injury for each investigator](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/official-reactive.test.mjs#L43)
21 · Sói Khát Máu | — | Chưa xác định bộ xử lý hoặc ca phù hợp
22 · Người Giao Dịch | — | Chưa xác định bộ xử lý hoặc ca phù hợp
23 · Xạ Thủ Linh Hồn | 750 | [CORE01M secret soul revival and two bullets, mage shield, privacy](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/wv-core01m-native.test.mjs#L62)
24 · Quản Ngục | 332 | [CORE01Y VH79 jail chat: anonymous two-party session, idempotency, privacy, closes at dawn](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint13-character-implementation.test.mjs#L217)
25 · Tiên Tri | 205 | [02C official pack: server assigns 25 and 74; each skill reveals only its approved aura or exact role to actor](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/official-rules.test.mjs#L32)
26 · Thầy Đồng | 592 | [S22 VH73 #26: third faction #28 night death, revival, real hanging victory and closed death ledger](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint22-dual-swap.test.mjs#L74)
27 · Cupid | 41 | [FULL50 M1: linked death puts seeded partner to sleep; both revive next night and publish once](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/full50-cupid-candidate.test.mjs#L56)
28 · Thằng Ngố | 454 | [S15 deep #28 PH-02 cancelled leading ballot cannot win; actual later hanging can win](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-deep.test.mjs#L124)
29 · Phù Thủy | 445 | [S15 deep #29 preliminary rescue + poison in same night, private notice and exact-once resources](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-deep.test.mjs#L73)
30 · Sói Trắng | — | Chưa xác định bộ xử lý hoặc ca phù hợp
31 · Bảo Vệ | 549 | [Play #31 regular wolf bite actually blocked, cooldown, different recipient, Village victory and durable privacy](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-play-guard.test.mjs#L89)
32 · Xạ Thủ | 341 | [S14 #32 day shot permitted, night shot in same round denied after shielded shot](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint14-batch01.test.mjs#L101)
33 · Sói Lừa Gạt | 368 | [QD02 valid revenge after hanging, Hunter follow completes before dead Village teammates win](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-approved.test.mjs#L98)
34 · Sói Mộng Du | 211 | [S05-01 #34 blocks accepted #9 action but not #25 Tiên Tri or #31 Bảo Vệ (VH10/VH24)](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/official-support.test.mjs#L49)
35 · Sói Gương | 602 | [S26 normal mirror: private reflection, guard, second scan, both victory routes, restart and replay](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint26-mirror-normal.test.mjs#L26)
36 · Pháp Sư | 550 | [S15 #36 shield absorbs knight attack, role feedback private, once per match](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-roles.test.mjs#L51)
37 · Ảo Thuật Gia | 753 | [CORE01M swap changes actual hanging victim and only actual hanging wins](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/wv-core01m-native.test.mjs#L74)
38 · Nhà Sưu Tầm Linh Hồn | — | Chưa xác định bộ xử lý hoặc ca phù hợp
39 · Kẻ Trộm Chó | 479 | [Growth #39 real QA miss, exact one-night loss, restart, third miss death, wolf victory](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-growth-dog-thief.test.mjs#L102)
40 · Hoàng Hậu | — | Chưa xác định bộ xử lý hoặc ca phù hợp
41 · Cupid Hắc Ám | — | Chưa xác định bộ xử lý hoặc ca phù hợp
42 · Cặp Đôi Ngoại Tình | — | Chưa xác định bộ xử lý hoặc ca phù hợp
43 · Sói Bắn Tỉa | 553 | [S15 #43 two rounds two bullets, blocked then day shot, retry privacy restart](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-roles.test.mjs#L77)
44 · Sói Cuồng Yêu | — | Chưa xác định bộ xử lý hoặc ca phù hợp
45 · Người Cầu Nguyện | — | Chưa xác định bộ xử lý hoặc ca phù hợp
46 · Hắc Tinh | — | Chưa xác định bộ xử lý hoặc ca phù hợp
47 · Bạch Sát | — | Chưa xác định bộ xử lý hoặc ca phù hợp
48 · Sói Thủ Lĩnh | 372 | [QD01 #48 two victims via shared pack, retry, target limits, authorized projection and replay](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-approved.test.mjs#L112)
49 · Sói Ảo Ảnh | 379 | [S15 aura expansion #49 private distortion, expiry, duplicate and restart](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-aura-expansion.test.mjs#L51)
50 · Sói Gây Tê | 822 | [CORE01X guard lock cancels queued protection; cooldown bite protected; numb becomes available again](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/wv-core01m-native.test.mjs#L411)
51 · Người Lái Đò | 37 | [FULL5 F01: Ferryman anonymous night channel, reported-dead address without sleeper delivery, retry and replay](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/full5-prolongation.test.mjs#L74)
52 · Chó Canh Gác | 338 | [S14 #52 solo dog consumes protection and expires](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint14-batch01.test.mjs#L67)
53 · Thiên Thần | — | Chưa xác định bộ xử lý hoặc ca phù hợp
54 · Người Canh Gác | 555 | [S15 #54 true role reveal only after first completed vote; once, public minimal payload, replay](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-roles.test.mjs#L105)
55 · Sói Thạch | 751 | [CORE01M stone protects Jester once, actual hanging earns co-win](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/wv-core01m-native.test.mjs#L68)
56 · Kỹ Nữ | — | Chưa xác định bộ xử lý hoặc ca phù hợp
57 · Kẻ Biến Hình | — | Chưa xác định bộ xử lý hoặc ca phù hợp
58 · Thám Tử Ác Ma | 450 | [S15 deep #58 two other factions die, Jester killed at night does not win](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-deep.test.mjs#L110)
59 · Ná Thủ | 349 | [S14 #59 second stone kills and reveals Ná Thủ only after second hit](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint14-batch01.test.mjs#L176)
60 · Người Gọi Hồn | — | Chưa xác định bộ xử lý hoặc ca phù hợp
61 · Thiện Xạ | — | Chưa xác định bộ xử lý hoặc ca phù hợp
62 · Kẻ Xúi Giục | — | Chưa xác định bộ xử lý hoặc ca phù hợp
63 · Người Gắn Cờ | 755 | [CORE01N flag no-hit free, successful redirect consumes resource, cooldown; Knight victory](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/wv-core01m-native.test.mjs#L83)
64 · Người Rung Chuông | 561 | [Scale #64 two simultaneous pack deaths reveal both once before victory](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-scaleup.test.mjs#L94)
65 · Sói Độc Tố | — | Chưa xác định bộ xử lý hoặc ca phù hợp
66 · Người Gác Đêm | 552 | [S15 #66 sees only other protection recipients, not source or own protection](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-roles.test.mjs#L70)
67 · Thợ Rèn | 342 | [S14 #67 shield and sword both accepted in same night, valid shield blocks sword](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint14-batch01.test.mjs#L108)
68 · Sói Trẻ | 346 | [S14 #68 death-follow chain commits before certified knight victory](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint14-batch01.test.mjs#L159)
69 · Sói Mèo | — | Chưa xác định bộ xử lý hoặc ca phù hợp
70 · Sói Lừa Đảo | — | Chưa xác định bộ xử lý hoặc ca phù hợp
71 · Sát Nhân Ảnh Thuật | 359 | [S15 #71 persistent disguise on living target changes aura only, next night still active](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-accelerated.test.mjs#L118)
72 · Sói Pháp Sư | 380 | [S15 aura expansion #72 private distortion, expiry, duplicate and restart](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-aura-expansion.test.mjs#L51)
73 · Sói Lửa | — | Chưa xác định bộ xử lý hoặc ca phù hợp
74 · Tiên Tri Huyền Bí | 567 | [Scale QA [8,74] independent optional inspection on fatal night, both orders, exact-role privacy](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-scaleup.test.mjs#L118)
75 · Sói Điên Cuồng | 724 | [CORE01G frenzy kills target and both protection providers, dual=false](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/wv-core01f-defense-api.test.mjs#L95)
76 · Sói Ác Mộng | 297 | [S10-03 #76 current-night nightmare cancels queued skills, privately informs victim, consumes only two match uses](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint10-judgment.test.mjs#L97)
77 · Thợ Săn Quái Thú | 362 | [S15 #77 VH51 trap absorbs one lethal attack and counter kills knight without public cause](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-accelerated.test.mjs#L130)
78 · Nhà Thiên Văn Học | 337 | [S14 #78 authoritative attack, retry, privacy and restart](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint14-batch01.test.mjs#L48)
79 · Sói Hòa Bình | 595 | [S23 #79 accepted cancellation survives restart; private role, no elimination, once per match, replay](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint23-role-closure.test.mjs#L103)
80 · Nghệ Sĩ Vĩ Cầm | 557 | [S15 #80 Tiếc Thương, previous-night death only, private relation, restart](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-roles.test.mjs#L117)
81 · Sói Mù | — | Chưa xác định bộ xử lý hoặc ca phù hợp
82 · Nhà Giả Kim | — | Chưa xác định bộ xử lý hoặc ca phù hợp
83 · Sói Chiêu Hồn | — | Chưa xác định bộ xử lý hoặc ca phù hợp
84 · Phù Thủy Câm | 343 | [S14 #84 public chat mute, WS/HTTP ACL, restart, expiry](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint14-batch01.test.mjs#L123)
85 · Thầy Thôi Miên | 447 | [S15 deep #85 redirect actual victim, consecutive target forbidden, durable winner](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-deep.test.mjs#L91)
86 · Sói Con | — | Chưa xác định bộ xử lý hoặc ca phù hợp
87 · Dược Sĩ | 554 | [S15 #87 sedative denies chat and ballot intake, expires next day, blank tally is official](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-roles.test.mjs#L88)
88 · Thợ Săn | 369 | [QD03 pin expires at next night before no-repin death, replay and retry](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-approved.test.mjs#L101)
89 · Người Khai Mệnh | — | Chưa xác định bộ xử lý hoặc ca phù hợp
90 · Giáo Chủ | 605 | [S27 cult gameplay: same-night recruitment before sacrifice, final deaths, no membership restoration or fabricated winner](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint27-cult-runtime.test.mjs#L65)
91 · Huyết Chủ | — | Chưa xác định bộ xử lý hoặc ca phù hợp
92 · Huyết Bộc | — | Chưa xác định bộ xử lý hoặc ca phù hợp
93 · Sói Lưu Đày | 352 | [S15 accelerated #93 seal and #94 passive concealment, lock expiry and vote/chat enforcement](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-accelerated.test.mjs#L85)
94 · Kẻ Giải Nguyền | 417 | [S15 breakthrough #94 redirect to actual victim, private alignment transition on subsequent #94 death](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint15-breakthrough.test.mjs#L92)
95 · Người Hái Thuốc | — | Chưa xác định bộ xử lý hoặc ca phù hợp
96 · Thầy Thuốc | — | Chưa xác định bộ xử lý hoặc ca phù hợp
97 · Thần Thảo Hồi Sinh | 613 | [RC01 LIFE-02: seed limits, self-target rejection, hanging sleep, second seed and true death](https://github.com/Nhvuu918/wolvesville/blob/4b3fc9a30882a9ce262f37ff8d2350afdf342ddb/tests/sprint29-life02.test.mjs#L55)
