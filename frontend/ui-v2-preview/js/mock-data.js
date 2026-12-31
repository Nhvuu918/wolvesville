/* ==========================================================================
   Wolvesville UI V2 Preview — Contract-Aligned Synthetic Fixtures ONLY
   Mirrors backend read-model projections WITHOUT modifying backend or rules:
     - backend/src/game/night-readiness.ts  (allReceived boolean, own, pendingSkills)
     - backend/src/game/experience.ts       (phaseTiming MANUAL_PHASE_NO_DEADLINE,
                                             publicVoting DECLARED_ORDINARY_V1,
                                             moderatorProgress { phaseId, allReceived, command },
                                             journalSummaries { summaries, privateResults },
                                             ownVoteJournal)
     - backend/src/official/public-chat-access.ts ({ enabled, canSend, muted })
   All records below are static DEMO FIXTURES — never live data or unlocked decks.
   ========================================================================== */

export const MOCK_VIEWERS = {
  viewerA: { id: 'p-minh-anh', seatId: 's3', name: 'Minh Anh', shortName: 'Minh Anh (A)', roleKey: 'bell', isCoordinator: false },
  viewerB: { id: 'p-lan-anh', seatId: 's2', name: 'Lan Anh', shortName: 'Lan Anh (B)', roleKey: 'oracle', isCoordinator: false },
  coordinator: { id: 'p-quan-tro', seatId: null, name: 'Quản Trò', shortName: 'Quản trò', roleKey: null, isCoordinator: true },
};

export const MOCK_ROLES = {
  bell: {
    id: 'bell-ringer',
    name: 'Người Rung Chuông',
    longName: 'Người Rung Chuông Gác Đêm (Dữ liệu minh họa)',
    faction: 'Phe Dân Làng',
    factionTone: 'village',
    art: 'assets/role-bell.jpg',
    lifeStatus: 'Đang sống',
    summary: 'Mô tả minh họa giao diện. Mô tả chuẩn và luật thực thi chính thức giữ nguyên tại nguồn dữ liệu backend.',
    resourceLabel: 'Tình trạng kỹ năng (mẫu)',
    resourceValue: 'Khả dụng',
  },
  oracle: {
    id: 'oracle',
    name: 'Tiên Tri',
    longName: 'Tiên Tri Ánh Trăng Cổ Tự (Dữ liệu minh họa)',
    faction: 'Phe Dân Làng',
    factionTone: 'village',
    art: 'assets/role-oracle.jpg',
    lifeStatus: 'Đang sống',
    summary: 'Mô tả minh họa giao diện. Kết quả riêng chỉ được hiển thị từ projection PLAYER_PRIVATE của đúng viewer.',
    resourceLabel: 'Tình trạng kỹ năng (mẫu)',
    resourceValue: 'Khả dụng',
  },
  wolf: {
    id: 'wolf-rogue',
    name: 'Sói Đạo Tặc',
    longName: 'Sói Đạo Tặc Dưới Màn Sương (Dữ liệu minh họa)',
    faction: 'Phe Sói',
    factionTone: 'wolf',
    art: 'assets/role-wolf.jpg',
    lifeStatus: 'Đang sống',
    summary: 'Mô tả minh họa giao diện. Giao diện không bao giờ suy đoán vai bí mật hay hành động riêng của ghế khác.',
    resourceLabel: 'Tình trạng kỹ năng (mẫu)',
    resourceValue: 'Khả dụng',
  },
};

export const MOCK_USER = {
  name: 'Minh Anh',
  longName: 'Lữ Khách Minh Anh — Hội Đồng Trăng Bạc',
  tag: 'Tài khoản minh họa',
  xp: 'Dữ liệu mẫu',
  monogram: 'MA',
};

/* Lobby fixtures — explicitly marked as preview fixtures; does NOT imply live unlock */
export const MOCK_ROOMS = [
  {
    id: 'room-01',
    code: 'DEMO-01',
    title: 'Đêm Hội Đồng Ánh Trăng',
    longTitle: 'Đêm Hội Đồng Ánh Trăng — Bàn Làng Sương Mù Miền Núi (Mẫu)',
    deckScope: 'Fixture · 16 cổ điển',
    deckTone: 'certified',
    phaseText: 'Minh họa · Đang chờ',
    players: 6,
    capacity: 8,
    host: 'Minh Quân',
    hasModerator: true,
    joinLabel: 'Xem sân khấu',
    actionType: 'join',
  },
  {
    id: 'room-02',
    code: 'DEMO-02',
    title: 'Thung Lũng Chuông Cổ',
    longTitle: 'Thung Lũng Chuông Cổ · Hội Đồng Tám Người (Fixture)',
    deckScope: 'Fixture · Chưa mở live',
    deckTone: 'gated',
    phaseText: 'Minh họa · Đang diễn ra',
    players: 8,
    capacity: 8,
    host: 'Thanh Hà',
    hasModerator: true,
    joinLabel: 'Xem sân khấu',
    actionType: 'spectate',
  },
  {
    id: 'room-03',
    code: 'DEMO-03',
    title: 'Xóm Đèn Lồng Phía Bắc',
    longTitle: 'Xóm Đèn Lồng Phía Bắc — Bộ vai đang khóa (Fixture)',
    deckScope: 'Fixture · Fail-closed',
    deckTone: 'pending',
    phaseText: 'Chưa được phép mở',
    players: 4,
    capacity: 8,
    host: 'Hoàng Nam',
    hasModerator: false,
    joinLabel: 'Đã khóa',
    actionType: 'disabled',
  },
  {
    id: 'room-04',
    code: 'DEMO-04',
    title: 'Bình Minh Cổng Đá',
    longTitle: 'Bình Minh Cổng Đá — Bàn nhỏ 4–6 người (Fixture)',
    deckScope: 'Fixture · 16 cổ điển',
    deckTone: 'certified',
    phaseText: 'Minh họa · Đang chờ',
    players: 4,
    capacity: 6,
    host: 'Lan Anh',
    hasModerator: true,
    joinLabel: 'Xem sân khấu',
    actionType: 'join',
  },
];

const BASE_ROSTER = [
  { id: 's1', playerId: 'p-minh-quan', seatNo: 1, short: 'Minh Quân', long: 'Nguyễn Hoàng Minh Quân (Khách)', initials: 'MQ', hue: 212, online: true, publicReportedDead: false },
  { id: 's2', playerId: 'p-lan-anh', seatNo: 2, short: 'Lan Anh', long: 'Trần Ngọc Lan Anh — Ghế số hai', initials: 'LA', hue: 36, online: true, publicReportedDead: false },
  { id: 's3', playerId: 'p-minh-anh', seatNo: 3, short: 'Minh Anh', long: 'Lữ Khách Minh Anh (Chủ thể xem)', initials: 'MA', hue: 162, online: true, publicReportedDead: false },
  { id: 's4', playerId: 'p-gia-huy', seatNo: 4, short: 'Gia Huy', long: 'Phạm Bảo Gia Huy (Bình minh)', initials: 'GH', hue: 268, online: true, publicReportedDead: false },
  { id: 's5', playerId: 'p-thao-vy', seatNo: 5, short: 'Thảo Vy', long: 'Lê Thảo Vy — Mất kết nối', initials: 'TV', hue: 350, online: false, publicReportedDead: false },
  { id: 's6', playerId: 'p-duc-trong', seatNo: 6, short: 'Đức Trọng', long: 'Vũ Đình Đức Trọng (Đã công bố loại)', initials: 'ĐT', hue: 194, online: true, publicReportedDead: true },
  { id: 's7', playerId: 'p-thanh-ha', seatNo: 7, short: 'Thanh Hà', long: 'Đặng Phương Thanh Hà', initials: 'TH', hue: 48, online: true, publicReportedDead: false },
  { id: 's8', playerId: 'p-quoc-bao', seatNo: 8, short: 'Quốc Bảo', long: 'Bùi Khánh Quốc Bảo', initials: 'QB', hue: 228, online: true, publicReportedDead: false },
  { id: 's9', playerId: 'p-nhat-minh', seatNo: 9, short: 'Nhật Minh', long: 'Hoàng Nhật Minh — Ghế chín', initials: 'NM', hue: 142, online: true, publicReportedDead: false },
  { id: 's10', playerId: 'p-my-duyen', seatNo: 10, short: 'Mỹ Duyên', long: 'Phan Thị Mỹ Duyên', initials: 'MD', hue: 312, online: true, publicReportedDead: false },
  { id: 's11', playerId: 'p-hoang-nam', seatNo: 11, short: 'Hoàng Nam', long: 'Đỗ Hoàng Nam — Ghế mười một', initials: 'HN', hue: 24, online: true, publicReportedDead: false },
  { id: 's12', playerId: 'p-khanh-vy', seatNo: 12, short: 'Khánh Vy', long: 'Võ Ngọc Khánh Vy', initials: 'KV', hue: 186, online: true, publicReportedDead: false },
];

export const VALID_ROSTER_SIZES = [4, 6, 8, 12];

/* Public seat projection ONLY — zero private role or action attributes for other seats */
export function buildSeats({ longLabels = false, rosterSize = 8, viewerId = 'p-minh-anh' } = {}) {
  const count = VALID_ROSTER_SIZES.includes(rosterSize) ? rosterSize : 8;
  return BASE_ROSTER.slice(0, count).map((p) => ({
    id: p.id,
    playerId: p.playerId,
    seatNo: p.seatNo,
    name: longLabels ? p.long : p.short,
    initials: p.initials,
    hue: p.hue,
    online: p.online,
    isSelf: p.playerId === viewerId,
    publicReportedDead: count <= 4 ? false : p.publicReportedDead,
  }));
}

/* Official-shaped phaseTiming default: MANUAL_PHASE_NO_DEADLINE (no fake countdown) */
export function makePhaseTiming({ phaseId, phaseType, phaseStatus = 'WAITING', deadlineAt = null, remainingTime = null }) {
  return {
    phaseId,
    phaseType,
    startedAt: Date.now() - 18000,
    deadlineAt,
    serverTime: Date.now(),
    remainingTime,
    timingPolicy: deadlineAt || remainingTime !== null ? 'OPTIONAL_SERVER_DEADLINE_FIXTURE' : 'MANUAL_PHASE_NO_DEADLINE',
    phaseStatus,
  };
}

export const SCENARIOS = {
  'night-select': {
    id: 'night-select',
    gameId: 'demo-game-01',
    round: 2,
    phaseType: 'NIGHT_COLLECT',
    label: 'Đêm · Chọn mục tiêu',
    shortLabel: 'Đêm (Chọn)',
    phaseTheme: 'night',
    roundLabel: 'Vòng 2',
    phaseTitle: 'Đêm · Chọn hành động',
    phasePrompt: 'Chọn 2 mục tiêu hợp lệ theo quyền từ máy chủ.',
    phaseTiming: makePhaseTiming({ phaseId: 'demo-game-01:2:NIGHT_COLLECT', phaseType: 'NIGHT_COLLECT', phaseStatus: 'WAITING' }),
    minTargets: 2,
    maxTargets: 2,
    canAct: true,
    isModerator: false,
    isWaiting: false,
    isEliminated: false,
    /* Public chat ACL projection (can legitimately be OPEN at night!) */
    publicChat: { enabled: true, canSend: true, muted: false, note: 'Ví dụ ACL: kênh công khai được server mở cả trong pha Đêm.' },
    publicVoting: undefined,
    ctaLabel: 'Xác nhận hành động',
    confirmedLabel: 'Máy chủ đã ghi nhận phiếu riêng của bạn. Không hiển thị trong nhật ký công khai.',
    selectableIds: ['s1', 's2', 's4', 's5', 's7', 's8', 's9', 's10', 's11', 's12'],
    defaultSelected: ['s1'],
    publicNote: 'Chế độ thời gian: thủ công theo điều phối (MANUAL_PHASE_NO_DEADLINE).',
  },
  'night-waiting': {
    id: 'night-waiting',
    gameId: 'demo-game-01',
    round: 2,
    phaseType: 'NIGHT_COLLECT',
    label: 'Đêm · Đang chờ',
    shortLabel: 'Đang chờ',
    phaseTheme: 'night',
    roundLabel: 'Vòng 2',
    phaseTitle: 'Đêm · Chờ khép pha',
    phasePrompt: 'Không có hành động khả dụng thêm trong bước này.',
    phaseTiming: makePhaseTiming({ phaseId: 'demo-game-01:2:NIGHT_WAITING_DEMO', phaseType: 'NIGHT_COLLECT', phaseStatus: 'WAITING' }),
    minTargets: 0,
    maxTargets: 0,
    canAct: false,
    isModerator: false,
    isWaiting: true,
    isEliminated: false,
    publicChat: { enabled: true, canSend: false, muted: true, note: 'ACL mẫu: bạn đang tạm bị cấm ngôn ở kênh công khai (muted: true).' },
    publicVoting: undefined,
    ctaLabel: 'Đang chờ',
    confirmedLabel: '',
    selectableIds: [],
    defaultSelected: [],
    publicNote: 'Đã tiếp nhận không phải kết quả cuối cùng của lượt đêm.',
  },
  'day-discuss': {
    id: 'day-discuss',
    gameId: 'demo-game-01',
    round: 2,
    phaseType: 'DAY_DISCUSS',
    label: 'Ngày · Thảo luận',
    shortLabel: 'Ngày',
    phaseTheme: 'day',
    roundLabel: 'Vòng 2',
    phaseTitle: 'Ngày · Thảo luận',
    phasePrompt: 'Trao đổi dữ kiện công khai trước khi Quản trò mở biểu quyết.',
    phaseTiming: makePhaseTiming({ phaseId: 'demo-game-01:2:DAY_DISCUSS', phaseType: 'DAY_DISCUSS', phaseStatus: 'WAITING' }),
    minTargets: 0,
    maxTargets: 0,
    canAct: false,
    isModerator: false,
    isWaiting: false,
    isEliminated: false,
    publicChat: { enabled: true, canSend: true, muted: false, note: '' },
    publicVoting: undefined,
    ctaLabel: 'Chờ mở biểu quyết',
    confirmedLabel: '',
    selectableIds: [],
    defaultSelected: [],
    publicNote: 'Không có bộ đếm ngược tự động · Quản trò chuyển pha thủ công.',
  },
  'day-vote': {
    id: 'day-vote',
    gameId: 'demo-game-01',
    round: 2,
    phaseType: 'DAY_VOTE_COLLECT',
    label: 'Ngày · Bỏ phiếu',
    shortLabel: 'Bỏ phiếu',
    phaseTheme: 'day',
    roundLabel: 'Vòng 2',
    phaseTitle: 'Ngày · Mở biểu quyết',
    phasePrompt: 'Chọn 1 ghế hợp lệ hoặc bỏ phiếu trắng (nếu được phép).',
    phaseTiming: makePhaseTiming({ phaseId: 'demo-game-01:2:DAY_VOTE_COLLECT', phaseType: 'DAY_VOTE_COLLECT', phaseStatus: 'WAITING' }),
    minTargets: 1,
    maxTargets: 1,
    canAct: true,
    isModerator: false,
    isWaiting: false,
    isEliminated: false,
    publicChat: { enabled: true, canSend: true, muted: false, note: '' },
    /* Contract-shaped publicVoting (DECLARED_ORDINARY_V1) — only counts declared choices */
    publicVoting: {
      policy: 'DECLARED_ORDINARY_V1',
      round: 2,
      targets: [
        { playerId: 'p-minh-quan', count: 2 },
        { playerId: 'p-gia-huy', count: 1 },
        { playerId: 'p-thanh-ha', count: 2 },
      ],
      blankCount: 1,
      totalDeclared: 6,
    },
    ctaLabel: 'Gửi phiếu bầu',
    confirmedLabel: 'Phiếu biểu quyết của bạn đã được máy chủ ghi nhận (ownVoteJournal).',
    selectableIds: ['s1', 's2', 's4', 's5', 's7', 's8', 's9', 's10', 's11', 's12'],
    defaultSelected: ['s4'],
    publicNote: 'Số liệu biểu quyết chỉ hiển thị khi server trả về publicVoting (DECLARED_ORDINARY_V1).',
  },
  moderator: {
    id: 'moderator',
    gameId: 'demo-game-01',
    round: 2,
    phaseType: 'NIGHT_COLLECT',
    label: 'Quản trò · Chờ xác nhận',
    shortLabel: 'Quản trò',
    phaseTheme: 'night',
    roundLabel: 'Vòng 2',
    phaseTitle: 'Điều phối · Sẵn sàng',
    phasePrompt: 'Chỉ hiển thị cờ allReceived và lệnh server cấp phép.',
    phaseTiming: makePhaseTiming({ phaseId: 'demo-game-01:2:NIGHT_COLLECT', phaseType: 'NIGHT_COLLECT', phaseStatus: 'WAITING' }),
    minTargets: 0,
    maxTargets: 0,
    canAct: true,
    isModerator: true,
    isWaiting: false,
    isEliminated: false,
    publicChat: { enabled: true, canSend: false, muted: false, note: 'ACL mẫu: chế độ điều phối chỉ đọc kênh công khai.' },
    publicVoting: undefined,
    /* Exact backend contract from moderatorProgress() — NO counts, NO pending list */
    moderatorProgress: {
      phaseId: 'demo-game-01:2:NIGHT_COLLECT',
      allReceived: true,
      command: 'advance-night',
    },
    /* Matches backend night-readiness.ts own shape */
    coordinatorOwnSlot: {
      own: { phaseId: 'demo-game-01:2:NIGHT_COLLECT', canConfirm: false, confirmed: true },
      pendingSkills: [],
      label: 'Vai trò cá nhân (tách riêng quyền điều phối)',
    },
    ctaLabel: 'Xác nhận chuyển pha (advance-night)',
    confirmedLabel: 'Đã gửi lệnh điều phối mô phỏng tới máy chủ.',
    selectableIds: [],
    defaultSelected: [],
    publicNote: 'Không hiển thị tổng số ghế, ai đã gửi hay mục tiêu hành động riêng.',
  },
  eliminated: {
    id: 'eliminated',
    gameId: 'demo-game-01',
    round: 2,
    phaseType: 'DAY_DISCUSS',
    label: 'Trạng thái · Đã bị loại',
    shortLabel: 'Đã loại',
    phaseTheme: 'day',
    roundLabel: 'Vòng 2',
    phaseTitle: 'Ngày · Theo dõi công khai',
    phasePrompt: 'Trạng thái công khai báo bạn đã rời hội đồng.',
    phaseTiming: makePhaseTiming({ phaseId: 'demo-game-01:2:DAY_DISCUSS', phaseType: 'DAY_DISCUSS', phaseStatus: 'WAITING' }),
    minTargets: 0,
    maxTargets: 0,
    canAct: false,
    isModerator: false,
    isWaiting: false,
    isEliminated: true,
    publicChat: { enabled: true, canSend: false, muted: false, note: 'ACL mẫu: máy chủ đặt canSend: false cho kênh công khai.' },
    publicVoting: undefined,
    ctaLabel: 'Đang theo dõi',
    confirmedLabel: '',
    selectableIds: [],
    defaultSelected: [],
    publicNote: 'Trạng thái quyền chat và hành động lấy từ projection, không tự suy diễn.',
  },
  endgame: {
    id: 'endgame',
    gameId: 'demo-game-01',
    round: 3,
    phaseType: 'COMPLETED',
    label: 'Kết thúc · Kết quả',
    shortLabel: 'Kết thúc',
    phaseTheme: 'endgame',
    roundLabel: 'Hoàn tất',
    phaseTitle: 'Kết quả chính thức',
    phaseTiming: makePhaseTiming({ phaseId: 'demo-game-01:3:COMPLETED', phaseType: 'COMPLETED', phaseStatus: 'COMPLETED' }),
    publicChat: { enabled: true, canSend: false, muted: false, note: 'Ván đấu đã khép lại — kênh trò chuyện chuyển sang chỉ đọc.' },
    /* Official outcome projection — winners come from winnerIds, NOT simply living seats! */
    officialOutcome: {
      outcome: 'FACTION_WIN',
      winnerFaction: 'Phe Dân Làng',
      winnerHeadline: 'Phe Dân Làng Chiến Thắng',
      winnerSubtitle: 'Danh sách người thắng được ánh xạ trực tiếp từ winnerIds chính thức của máy chủ (kể cả thành viên đã bị loại).',
      winnerIds: ['p-minh-quan', 'p-lan-anh', 'p-minh-anh', 'p-duc-trong', 'p-quoc-bao'],
      winnerLabels: [
        { playerId: 'p-minh-quan', name: 'Minh Quân', note: 'Đang sống' },
        { playerId: 'p-lan-anh', name: 'Lan Anh', note: 'Đang sống' },
        { playerId: 'p-minh-anh', name: 'Minh Anh', note: 'Đang sống' },
        { playerId: 'p-duc-trong', name: 'Đức Trọng', note: 'Đã loại · vẫn thắng theo phe' },
        { playerId: 'p-quoc-bao', name: 'Quốc Bảo', note: 'Đang sống' },
      ],
      stats: [
        { label: 'Mã kết quả', value: 'FACTION_WIN' },
        { label: 'Số winnerIds', value: null }, // derived dynamically in renderer from winnerIds.length
        { label: 'Nguồn dữ liệu', value: 'Fixture mẫu' },
      ],
    },
  },
};

export const INITIAL_MESSAGES = [
  { id: 'm1', author: 'Minh Quân', seatNo: 1, time: '21:14', text: 'Sáng nay cổng đá có tiếng chuông lạ, mọi người có dữ kiện công khai nào chia sẻ không?', isSystem: false },
  { id: 'm2', author: 'Thanh Hà', seatNo: 7, time: '21:15', text: 'Mình thấy chưa nên vội chốt phiếu sớm. Cứ đối chiếu nhật ký công khai trước.', isSystem: false },
  { id: 'm3', author: 'Hội đồng', seatNo: 0, time: '21:15', text: 'Đức Trọng (Ghế 6) được công bố rời hội đồng (ROOM_PUBLIC).', isSystem: true },
  { id: 'm4', author: 'Lan Anh', seatNo: 2, time: '21:16', text: 'Đồng ý, trao đổi rõ ràng rồi mọi người tự đưa ra phiếu của mình.', isSystem: false },
];

/* Strictly ROOM_PUBLIC events only (matches journalSummaries().summaries) */
export const INITIAL_PUBLIC_JOURNAL = [
  { id: 'pub-1', type: 'PHASE', phase: 'Đêm 2', time: '21:16', tone: 'moon', title: 'Chuyển sang Đêm 2', detail: 'Trạng thái công khai · Chờ bước thu lệnh.' },
  { id: 'pub-2', type: 'VOTE', phase: 'Ngày 1', time: '21:13', tone: 'brass', title: 'Kết quả biểu quyết Ngày 1', detail: 'Không đủ ngưỡng phiếu công khai — không ai rời làng.' },
  { id: 'pub-3', type: 'DEATH', phase: 'Bình minh', time: '21:08', tone: 'danger', title: 'Đức Trọng (Ghế 6) đã bị loại', detail: 'Sự kiện ROOM_PUBLIC từ máy chủ. Không suy diễn vai trò bí mật.' },
];

/* Viewer-private receipt fixtures (keyed by viewerId:gameId — NEVER shared!) */
export const INITIAL_PRIVATE_RECEIPTS = {
  'p-minh-anh:demo-game-01': [
    { id: 'priv-a1', round: 1, phaseLabel: 'Đêm 1', status: 'RECORDED', title: 'Biên nhận riêng (Mẫu)', detail: 'Đã ghi nhận yêu cầu riêng của Minh Anh (chỉ Minh Anh xem được).' },
  ],
  'p-lan-anh:demo-game-01': [
    { id: 'priv-b1', round: 1, phaseLabel: 'Đêm 1', status: 'RECORDED', title: 'Biên nhận riêng (Mẫu)', detail: 'Đã ghi nhận yêu cầu riêng của Lan Anh (chỉ Lan Anh xem được).' },
  ],
};

export const INITIAL_ALERTS = [
  { id: 'a1', key: 'eliminated-s6', scope: 'ROOM_PUBLIC', tone: 'danger', title: 'Đức Trọng (Ghế 6) đã rời hội đồng', detail: 'Sự kiện công khai ROOM_PUBLIC.', count: 1, time: '21:08' },
  { id: 'a2', key: 'phase-night-2', scope: 'ROOM_PUBLIC', tone: 'moon', title: 'Đêm 2 · Chờ điều phối', detail: 'MANUAL_PHASE_NO_DEADLINE.', count: 1, time: '21:16' },
];
