# Owner Review — IMMERSIVE-06A
PASS = scoped evidence exists; PARTIAL = wider acceptance missing. All functional PASS below are SQLite/local only; PostgreSQL and Mac/Internet acceptance pending.

| ID | Checklist | Self-check | Evidence | Owner Note |
|---|---|---|---|---|
| A01 | Tăng sức chứa trước khi khóa | PASS | API + browser 2→3→4 | |
| A02 | Giảm sức chứa trước khi khóa | PASS | API 4→2; browser 3→2 | |
| A03 | Không giảm thấp hơn số người | PASS | HTTP 409; disabled button | |
| A04 | Đồng bộ realtime | PASS | Guest WS + browser | |
| A05 | Không sửa sau khóa | PASS | HTTP 409; UI controls removed; final roster 2 | |
| A06 | Kiểm tra bộ vai theo số chốt | PASS | Invalid 3-role deck rejected; 2-role Normal played | |
| A07 | Giảm render toàn Game Room | PASS (single-target Normal) | Preserved stage node, 0/30 full rebuilds | |
| A08 | Giảm API dư | PASS (room list) | Adapter asserts zero directory reads inside game on room messages | |
| A09 | Tối ưu WebSocket/event handling | PASS (client) | Duplicate + clock-only skip; coalesced frame | |
| A10 | Giữ trạng thái lựa chọn | PASS (tested scope) | same-revision & new same-phase; clear only on phase change; real skill | |
| A11 | Benchmark trước/sau | PARTIAL | 10.3ms vs 0.1ms median JS, 30 each; WAN/FPS/multi-target/large room pending | |
| A12 | Backend bảng xếp hạng dữ liệu thật | PASS (tested official scope) | 3 accounts, zero games, real official win and XP, pagination/search, no active role; scale/DEV/DEMO live acceptance pending | |
| A13 | Backend hồ sơ đúng quyền | PASS (tested scope) | Player ID, avatar catalog, private bio excluded, block returns 404; UI in C | |

**Review decision:** [ ] APPROVED (move to B) [ ] REVISION (stay in A) [ ] REJECTED

- NOTE 01 — Room capacity: 
- NOTE 02 — Performance: 
- NOTE 03 — Ranking policy / privacy: 
- NOTE 04 — Other changes:

No deploy without Owner decision. Review may use the isolated Full Source; apply the patch only to exact 05.1 baseline in a review branch; avoid active matches and back up before any future production update.
