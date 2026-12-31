/* ==========================================================================
   Wolvesville UI V2 Preview — Contract-Aligned Scene-First Renderers
   Projection-only:
     - Public journal renders ROOM_PUBLIC events ONLY (never action targets).
     - Private receipts render PLAYER_PRIVATE scoped strictly to current viewer.
     - Moderator readiness renders boolean allReceived + command ONLY (no counts).
     - Public chat renders from publicChat { enabled, canSend, muted }.
     - Phase timing respects MANUAL_PHASE_NO_DEADLINE (no fake default countdown).
     - Endgame winners come strictly from officialOutcome.winnerIds.
   ========================================================================== */

import { icons } from './icons.js';
import {
  MOCK_VIEWERS,
  MOCK_ROLES,
  MOCK_USER,
  MOCK_ROOMS,
  SCENARIOS,
  VALID_ROSTER_SIZES,
  buildSeats,
} from './mock-data.js';
import {
  getActiveGameId,
  getActiveAuthority,
  getActiveChatChannel,
  isCoordinatorContext,
  makeDraftScopeKey,
  getRoleKeyForViewer,
  getSelectedSeatIds,
  isScopeConfirmed,
  getPublicJournal,
  getViewerPrivateReceipts,
  getVisibleMessages,
  getChatDraft,
  canComposeChat,
  authorizeModeratorCommand,
  canDisplayToast,
  getVisibleAlerts,
  getUnreadAlertCount,
} from './state.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function renderMotes() {
  const dots = [
    { left: '12%', top: '68%', dur: '10s', delay: '0s' },
    { left: '24%', top: '42%', dur: '13s', delay: '-3s' },
    { left: '72%', top: '58%', dur: '11s', delay: '-5s' },
    { left: '84%', top: '34%', dur: '14s', delay: '-2s' },
    { left: '46%', top: '76%', dur: '9s', delay: '-6s' },
    { left: '61%', top: '26%', dur: '12s', delay: '-4s' },
  ];
  return `<div class="wv-motes" aria-hidden="true">${dots
    .map(
      (d) =>
        `<span class="wv-mote" style="left:${d.left};top:${d.top};--mote-dur:${d.dur};--mote-delay:${d.delay}"></span>`,
    )
    .join('')}</div>`;
}

export function getBackdropSrc(state) {
  if (state.route === 'landing' || state.route === 'lobby') {
    return 'assets/village-hero.jpg';
  }
  const sc = SCENARIOS[state.scenarioId];
  if (sc.phaseTheme === 'endgame') return 'assets/victory-dawn.jpg';
  if (sc.phaseTheme === 'day') return 'assets/council-day.jpg';
  return 'assets/council-night.jpg';
}

function getTimingDisplay(sc, state) {
  const timing = sc.phaseTiming || {};
  if (state.showOptionalDeadline) {
    return {
      isDeadline: true,
      badge: '00:45 · Mẫu',
      sub: 'Mô phỏng khi server cấp deadlineAt',
      progress: 0.62,
    };
  }
  const statusMap = {
    WAITING: 'Chờ điều phối',
    RESOLUTION_CHECKPOINT: 'Chờ chốt kết quả',
    COMPLETED: 'Đã hoàn tất',
  };
  return {
    isDeadline: false,
    badge: statusMap[timing.phaseStatus] || 'Thủ công',
    sub: 'Không có đồng hồ đếm ngược',
    // Static full calm ring under MANUAL_PHASE_NO_DEADLINE (never implies ticking countdown)
    progress: 1,
  };
}

function getVoteCountForPlayer(sc, playerId) {
  if (!sc.publicVoting || !Array.isArray(sc.publicVoting.targets)) return 0;
  const hit = sc.publicVoting.targets.find((t) => t.playerId === playerId);
  return hit ? hit.count : 0;
}

export function renderLanding(state) {
  return `
    <section class="view-landing" aria-label="Màn hình chào Wolvesville V2">
      <header class="landing-header">
        <a href="#top" class="brand-mark" data-action="go-landing">
          <span class="brand-crest">${icons.moon()}</span>
          <span>WOLVESVILLE</span>
        </a>
        <div class="landing-header-actions">
          <button type="button" class="btn btn-ghost" data-action="go-lobby">
            Vào sảnh chờ
          </button>
        </div>
      </header>

      <div class="landing-hero-copy">
        <span class="landing-eyebrow">${icons.sparkle()} Giao diện V2 · Bản xem trước</span>
        <h1 class="landing-title font-display">Đêm Xuống Trên<br>Làng Sương Mù</h1>
        <p class="landing-subtitle">
          Ngồi quanh vòng tròn ánh trăng, lắng nghe từng lời biện hộ giữa sương lạnh và giữ bí mật thân phận đến bình minh.
        </p>
        <div class="landing-cta-group">
          <button type="button" class="btn btn-brass btn-lg" data-action="go-lobby">
            Bước vào hội đồng ${icons.arrowRight()}
          </button>
          <button type="button" class="btn btn-ghost btn-lg" data-action="enter-match-demo">
            ${icons.eye()} Xem thẳng sân khấu
          </button>
        </div>
        <p class="landing-footnote">
          Prototype độc lập sử dụng fixture giả lập · Không gọi API/WS, không thay đổi luật chơi hay admission
        </p>
      </div>
    </section>
  `;
}

export function renderLobby(state) {
  const userName = state.longLabels ? MOCK_USER.longName : MOCK_USER.name;
  const scopeClass = (tone) => {
    if (tone === 'certified') return 'pill-success';
    if (tone === 'gated') return 'pill-moon';
    return 'pill-warning';
  };

  return `
    <div class="view-lobby">
      <header class="wv-topbar">
        <div class="topbar-left">
          <button type="button" class="brand-mark" data-action="go-landing" aria-label="Quay về màn hình chào">
            <span class="brand-crest">${icons.moon()}</span>
            <span>WOLVESVILLE</span>
          </button>
          <span class="pill pill-brass hide-sm">UI V2 · Fixture minh họa</span>
        </div>
        <div class="topbar-right">
          <button
            type="button"
            class="btn-icon"
            data-action="toggle-long-labels"
            aria-pressed="${state.longLabels}"
            aria-label="Bật tắt kiểm thử nhãn tiếng Việt dài"
            title="Kiểm thử nhãn tiếng Việt dài"
          >${icons.card()}</button>
          <button
            type="button"
            class="btn-icon"
            data-action="toggle-motion"
            aria-pressed="${state.reducedMotion}"
            aria-label="${state.reducedMotion ? 'Bật lại chuyển động' : 'Giảm chuyển động'}"
            title="Giảm chuyển động"
          >${icons.compass()}</button>
          <div class="account-pill" title="${escapeHtml(userName)}">
            <span class="avatar-circle" aria-hidden="true">${escapeHtml(MOCK_USER.monogram)}</span>
            <span class="account-meta hide-sm">
              <span class="account-name">${escapeHtml(userName)}</span>
              <span class="account-xp">${escapeHtml(MOCK_USER.xp)}</span>
            </span>
          </div>
        </div>
      </header>

      <main id="mainContent" class="lobby-shell" tabindex="-1">
        <section class="lobby-hero-band" aria-labelledby="lobbyHeading">
          <div class="lobby-welcome">
            <div>
              <span class="pill pill-moon" style="margin-bottom:10px">${icons.sparkle()} Sảnh Hội Đồng Ánh Trăng</span>
              <h1 id="lobbyHeading" class="font-display">Chọn bàn chơi hoặc mở hội đồng mới</h1>
              <p>
                Các thẻ phòng dưới đây là <strong>dữ liệu minh họa (fixture)</strong> chỉ nhằm kiểm chứng bố cục. Không hàm ý mở khóa hay thay đổi danh mục admission thực tế của backend.
              </p>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px">
              <span class="pill pill-success">${icons.shield()} Dữ liệu minh họa</span>
              <span class="pill">Projection-only · Không gọi API</span>
              <span class="pill pill-warning">Trạng thái admission thật do server quyết định</span>
            </div>
          </div>

          <div class="lobby-actions-card">
            <button type="button" class="btn btn-brass btn-lg" data-action="create-room-mock">
              ${icons.plus()} Mở phòng xem thử (Mẫu)
            </button>
            <form class="join-code-row" data-form="join-code">
              <label for="roomCodeInput" class="sr-only">Mã phòng mẫu</label>
              <input
                id="roomCodeInput"
                name="roomCode"
                class="wv-input"
                placeholder="Nhập mã phòng mẫu (vd: DEMO-01)"
                value="${escapeHtml(state.roomCodeInput)}"
                maxlength="16"
              >
              <button type="submit" class="btn btn-ghost">
                ${icons.key()} Xem
              </button>
            </form>
            <p class="public-disclaimer" style="text-align:left">
              Chế độ xem thử UI V2: không tạo phòng thật trên máy chủ.
            </p>
          </div>
        </section>

        <section aria-labelledby="roomListTitle">
          <div class="lobby-section-head">
            <h2 id="roomListTitle">Danh sách phòng minh họa (Fixture)</h2>
            <button type="button" class="btn btn-subtle" data-action="enter-match-demo">
              Xem sân khấu trận đấu ${icons.arrowRight()}
            </button>
          </div>

          <div class="room-grid" style="margin-top:12px">
            ${MOCK_ROOMS.map((room) => {
              const title = state.longLabels ? room.longTitle : room.title;
              const pct = Math.round((room.players / room.capacity) * 100);
              const isDisabled = room.actionType === 'disabled';
              return `
                <article class="room-card">
                  <div class="room-card-top">
                    <div style="min-width:0">
                      <h3 class="room-title">${escapeHtml(title)}</h3>
                      <div class="room-meta" style="margin-top:4px">
                        <span>Mã mẫu: <strong>${escapeHtml(room.code)}</strong></span>
                        <span>Chủ phòng: ${escapeHtml(room.host)}</span>
                        <span>${room.hasModerator ? 'Có điều phối' : 'Chưa có điều phối'}</span>
                      </div>
                    </div>
                    <span class="pill ${scopeClass(room.deckTone)}">${escapeHtml(room.deckScope)}</span>
                  </div>

                  <div class="room-fill-row">
                    <div class="progress-track" aria-hidden="true">
                      <div class="progress-fill" style="width:${pct}%"></div>
                    </div>
                    <span style="font-size:0.82rem;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap">
                      ${room.players} / ${room.capacity} ghế
                    </span>
                  </div>

                  <div class="room-card-top" style="align-items:center">
                    <span class="pill">${escapeHtml(room.phaseText)}</span>
                    <button
                      type="button"
                      class="btn ${room.actionType === 'join' ? 'btn-brass' : 'btn-ghost'}"
                      data-action="open-room"
                      data-room-id="${escapeHtml(room.id)}"
                      ${isDisabled ? 'disabled aria-disabled="true"' : ''}
                    >
                      ${escapeHtml(room.joinLabel)}
                    </button>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        </section>
      </main>
    </div>
  `;
}

function renderRoleCard(state) {
  const sc = SCENARIOS[state.scenarioId];
  const viewer = MOCK_VIEWERS[state.viewerKey] || MOCK_VIEWERS.viewerA;

  if (sc.isModerator || isCoordinatorContext(state)) {
    const auth = authorizeModeratorCommand(state, sc, { ignoreConfirmed: true });
    const allReceived = auth.allReceived;
    return `
      <aside class="role-card" aria-label="Quyền điều phối hội đồng">
        <div class="role-art-frame">
          <img src="assets/council-night.jpg" alt="Sân hội đồng ánh trăng ban đêm">
          <span class="pill pill-brass role-card-badge">Quản trò</span>
        </div>
        <div class="role-card-body">
          <h2 class="role-card-name font-display">Điều Phối Hội Đồng</h2>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            <span class="pill pill-brass">Chỉ boolean allReceived</span>
            <span class="pill">Không lộ danh tính</span>
          </div>
          <div class="role-resource">
            <span>Trạng thái thu lệnh</span>
            <strong>${allReceived ? 'allReceived: true' : 'allReceived: false'}</strong>
          </div>
          <details class="role-details" open>
            <summary>Hợp đồng backend ${icons.lock()}</summary>
            <p>Chỉ nhận <code>phaseId</code>, <code>allReceived</code> và <code>command</code> từ <code>moderatorProgress()</code>. Không có số đếm tổng, số ghế chờ hay hành động riêng của người chơi. Nếu Quản trò giữ một ghế hợp lệ, quyền ghế cá nhân luôn được hiển thị tách biệt.</p>
          </details>
        </div>
      </aside>
    `;
  }

  const roleKey = getRoleKeyForViewer(state) || 'bell';
  const role = MOCK_ROLES[roleKey] || MOCK_ROLES.bell;
  const roleName = state.longLabels ? role.longName : role.name;
  const lifeText = sc.isEliminated ? 'Đã công bố loại' : role.lifeStatus;
  const lifeClass = sc.isEliminated ? 'pill-danger' : role.factionTone === 'wolf' ? 'pill-danger' : 'pill-success';

  return `
    <aside class="role-card" aria-label="Thẻ vai trò của riêng bạn">
      <div class="role-art-frame">
        <img src="${escapeHtml(role.art)}" alt="Minh họa vai ${escapeHtml(roleName)}">
        <span class="pill ${lifeClass} role-card-badge">${escapeHtml(lifeText)}</span>
      </div>
      <div class="role-card-body">
        <h2 class="role-card-name font-display">${escapeHtml(roleName)}</h2>
        <div style="display:flex;flex-wrap:wrap;gap:6px">
          <span class="pill ${role.factionTone === 'wolf' ? 'pill-danger' : 'pill-moon'}">${escapeHtml(role.faction)}</span>
          <span class="pill">Chỉ ${escapeHtml(viewer.name)} thấy</span>
        </div>
        <div class="role-resource">
          <span>${escapeHtml(role.resourceLabel)}</span>
          <strong>${escapeHtml(role.resourceValue)}</strong>
        </div>
        <details class="role-details">
          <summary>Mô tả minh họa ${icons.scroll()}</summary>
          <p>${escapeHtml(role.summary)}</p>
        </details>
      </div>
    </aside>
  `;
}

function renderSeat(seat, state, sc) {
  const isConfirmed = isScopeConfirmed(state);
  const selectedIds = getSelectedSeatIds(state);
  const viewer = MOCK_VIEWERS[state.viewerKey] || MOCK_VIEWERS.viewerA;
  const blockedByMod = sc.isModerator || isCoordinatorContext(state) || viewer.isCoordinator;
  const isSelectable = sc.canAct && !blockedByMod && !isConfirmed && sc.selectableIds.includes(seat.id);
  const isSelected = !blockedByMod && selectedIds.includes(seat.id);
  const votes = getVoteCountForPlayer(sc, seat.playerId);

  let statusText = seat.online ? 'Trong ván' : 'Mất kết nối';
  let statusCls = '';
  if (seat.publicReportedDead) {
    statusText = 'Đã loại';
    statusCls = 'eliminated';
  } else if (seat.isSelf) {
    statusText = 'Bạn';
    statusCls = 'self';
  } else if (isSelected) {
    statusText = isConfirmed ? 'Đã gửi (riêng)' : 'Đang chọn';
    statusCls = 'selected';
  }

  const classes = [
    'seat-card',
    seat.isSelf ? 'is-self' : '',
    seat.publicReportedDead ? 'is-eliminated' : '',
    isSelected ? 'selected' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const ariaLabel = `Ghế ${seat.seatNo}: ${seat.name}, ${statusText}${votes ? `, ${votes} phiếu công khai đã khai báo` : ''}`;

  return `
    <div class="seat-slot" data-seat-index="${seat.seatNo - 1}">
      <button
        type="button"
        class="${classes}"
        data-action="toggle-seat"
        data-seat-id="${escapeHtml(seat.id)}"
        aria-label="${escapeHtml(ariaLabel)}"
        aria-pressed="${isSelected ? 'true' : 'false'}"
        title="${escapeHtml(seat.name)}"
        ${isSelectable ? '' : 'disabled'}
      >
        <span class="seat-avatar" style="--seat-hue:${seat.hue}">
          <span class="seat-no" aria-hidden="true">${seat.seatNo}</span>
          ${escapeHtml(seat.initials)}
          <span class="seat-online-dot ${seat.online ? '' : 'off'}" aria-hidden="true"></span>
        </span>
        <span class="seat-name">${escapeHtml(seat.name)}</span>
        <span class="seat-status ${statusCls}">
          ${isSelected ? icons.check() : ''}
          ${escapeHtml(statusText)}
        </span>
        ${votes > 0 ? `<span class="vote-pips">${icons.scales()} ${votes} phiếu</span>` : ''}
      </button>
    </div>
  `;
}

function renderActionDock(state, sc, seats) {
  const isConfirmed = isScopeConfirmed(state);
  const selectedIds = getSelectedSeatIds(state);

  if (sc.isEliminated) {
    return `
      <div class="action-dock" role="region" aria-label="Trạng thái người chơi">
        <div class="dock-info">
          <div class="eliminated-banner">
            ${icons.skull()}
            <span>Bạn đã được công bố rời hội đồng. Quyền thao tác lấy theo projection từ máy chủ.</span>
          </div>
        </div>
        <div class="dock-controls">
          <button type="button" class="btn btn-ghost" data-action="go-lobby">
            ${icons.arrowLeft()} Về sảnh
          </button>
        </div>
      </div>
    `;
  }

  if (sc.isModerator) {
    const auth = authorizeModeratorCommand(state, sc);
    const toggleAuth = authorizeModeratorCommand(state, sc, { ignoreConfirmed: true, ignoreReady: true });
    const allReceived = auth.allReceived;
    const hasValidCommand = auth.command !== null;
    const commandLabel = hasValidCommand ? auth.command : 'Không có lệnh hợp lệ';
    const disabledReason = isConfirmed
      ? 'Đã gửi lệnh cho pha hiện tại.'
      : !toggleAuth.allowed
        ? `Bị khóa an toàn (${auth.reason}). Không thể gửi lệnh điều phối từ ngữ cảnh hiện tại.`
        : !allReceived
          ? 'Vẫn còn yêu cầu chưa hoàn tất theo trạng thái tổng hợp boolean. Không hiển thị ai chưa gửi hay số ghế chờ.'
          : '';
    return `
      <div class="action-dock" role="region" aria-label="Điều phối hội đồng">
        <div class="dock-info">
          <div class="dock-title" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span class="pill ${allReceived ? 'pill-success' : 'pill-warning'}" data-testid="moderator-readiness-pill">
              ${allReceived ? icons.check() : icons.clock()}
              ${allReceived ? 'Tất cả đã phản hồi (allReceived: true)' : 'Đang chờ phản hồi (allReceived: false)'}
            </span>
          </div>
          <p class="dock-sub">
            ${disabledReason
              ? escapeHtml(disabledReason)
              : `Hợp đồng <code>moderatorProgress</code> cho phép lệnh <code>${escapeHtml(commandLabel)}</code>. Không hiển thị số lượng hay danh tính hành động riêng.`}
          </p>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px">
            <span class="pill">Lệnh cấp phép: <strong>${escapeHtml(commandLabel)}</strong></span>
            ${sc.coordinatorOwnSlot?.own ? `<span class="pill pill-moon">Vai cá nhân: tách riêng quyền điều phối</span>` : ''}
            ${toggleAuth.allowed ? `
              <button type="button" class="chip chip-tool" data-action="toggle-moderator-ready" aria-pressed="${allReceived}">
                Đổi trạng thái: ${allReceived ? 'Đủ' : 'Chưa đủ'}
              </button>
            ` : ''}
          </div>
        </div>
        <div class="dock-controls">
          <button
            type="button"
            class="btn btn-brass"
            data-action="confirm-action"
            ${!auth.allowed ? 'disabled' : ''}
          >
            ${isConfirmed ? `${icons.check()} Đã gửi lệnh` : `${icons.sparkle()} Chuyển pha`}
          </button>
        </div>
      </div>
    `;
  }

  const viewerIsCoord = isCoordinatorContext(state);
  const chosenSeats = viewerIsCoord ? [] : seats.filter((s) => selectedIds.includes(s.id));
  const enoughTargets = !viewerIsCoord && sc.canAct && selectedIds.length >= sc.minTargets && selectedIds.length <= sc.maxTargets;
  const dockTitle = viewerIsCoord
    ? 'Chế độ Quản trò (chỉ quan sát công khai)'
    : isConfirmed
      ? 'Đã ghi nhận phiếu riêng'
      : sc.isWaiting
        ? 'Đang chờ khép pha'
        : sc.canAct
          ? `Chọn mục tiêu (${selectedIds.length} / ${sc.maxTargets})`
          : sc.phaseTitle;

  const dockSub = viewerIsCoord
    ? 'Ngữ cảnh điều phối bị tách khỏi ghế chơi và biên nhận riêng.'
    : isConfirmed
      ? sc.confirmedLabel
      : sc.canAct
        ? 'Lựa chọn chỉ hiển thị với bạn · Không bao giờ ghi vào nhật ký công khai'
        : sc.publicNote;

  return `
    <div class="action-dock" role="region" aria-label="Hành động chính">
      <div class="dock-info">
        <div class="dock-title" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <span>${escapeHtml(dockTitle)}</span>
          ${isConfirmed ? `<span class="pill pill-success">${icons.check()} Đã lưu riêng</span>` : ''}
          ${sc.publicVoting ? `<span class="pill pill-moon">Phiếu trắng công khai: ${sc.publicVoting.blankCount}</span>` : ''}
        </div>
        <p class="dock-sub">${escapeHtml(dockSub)}</p>
        ${chosenSeats.length > 0 ? `
          <div class="dock-chips">
            ${chosenSeats
              .map(
                (s) =>
                  `<span class="pill pill-brass">Ghế ${s.seatNo}: ${escapeHtml(s.name)}</span>`,
              )
              .join('')}
          </div>
        ` : ''}
      </div>
      <div class="dock-controls">
        ${!viewerIsCoord && sc.canAct && !isConfirmed && selectedIds.length > 0 ? `
          <button type="button" class="btn btn-subtle" data-action="clear-selection">Bỏ chọn</button>
        ` : ''}
        ${!viewerIsCoord && sc.canAct ? `
          <button
            type="button"
            class="btn btn-brass"
            data-action="confirm-action"
            ${isConfirmed || !enoughTargets ? 'disabled' : ''}
          >
            ${isConfirmed ? `${icons.check()} Đã gửi` : escapeHtml(sc.ctaLabel)}
          </button>
        ` : `
          <button type="button" class="btn btn-ghost" data-action="open-sheet" data-sheet="events">
            ${icons.scroll()} Nhật ký
          </button>
        `}
      </div>
    </div>
  `;
}

function renderFeedContent(state, sc, tab, contextPrefix = 'desk') {
  const viewer = MOCK_VIEWERS[state.viewerKey] || MOCK_VIEWERS.viewerA;

  if (tab === 'events') {
    const journal = getPublicJournal(state);
    return `
      <div class="feed-body wv-scroll" aria-label="Nhật ký công khai hội đồng" data-testid="public-journal-feed">
        <div class="feed-scope-note">${icons.eye()}<span>Chỉ sự kiện công khai (<code>ROOM_PUBLIC</code>). Không chứa mục tiêu kỹ năng hay phiếu riêng.</span></div>
        ${journal.length === 0
          ? '<p class="public-disclaimer" style="padding:18px 8px">Chưa có sự kiện công khai trong trận này.</p>'
          : journal
              .map(
                (ev) => `
            <article class="event-item ${escapeHtml(ev.tone)}">
              <div style="min-width:0;flex:1">
                <div class="msg-meta" style="margin-bottom:2px">
                  <span class="pill">${escapeHtml(ev.phase)}</span>
                  <span class="msg-time">${escapeHtml(ev.time)}</span>
                </div>
                <h4>${escapeHtml(ev.title)}</h4>
                <p>${escapeHtml(ev.detail)}</p>
              </div>
            </article>
          `,
              )
              .join('')}
      </div>
    `;
  }

  if (tab === 'private') {
    const receipts = getViewerPrivateReceipts(state);
    const blocked = isCoordinatorContext(state) || sc.isModerator || viewer.isCoordinator;
    return `
      <div class="feed-body wv-scroll" aria-label="Biên nhận riêng của bạn" data-testid="private-receipt-feed">
        <div class="feed-scope-note private">${icons.lock()}<span>Phạm vi: <strong>${escapeHtml(viewer.shortName)}</strong> (<code>PLAYER_PRIVATE</code>). Tự tách/ẩn khi đổi người xem.</span></div>
        ${blocked ? `
          <div class="chat-closed">${icons.shield()} <span>Chế độ Quản trò không xem biên nhận hành động riêng của bất kỳ người chơi nào.</span></div>
        ` : receipts.length === 0 ? `
          <p class="public-disclaimer" style="padding:18px 8px">Chưa có biên nhận riêng nào trong phiên của ${escapeHtml(viewer.name)}.</p>
        ` : receipts
          .map(
            (r) => `
            <article class="event-item brass">
              <div style="min-width:0;flex:1">
                <div class="msg-meta" style="margin-bottom:2px">
                  <span class="pill pill-brass">${escapeHtml(r.phaseLabel)} · ${escapeHtml(r.status)}</span>
                </div>
                <h4>${escapeHtml(r.title)}</h4>
                <p>${escapeHtml(r.detail)}</p>
              </div>
            </article>
          `,
          )
          .join('')}
      </div>
    `;
  }

  const chat = sc.publicChat || { enabled: false, canSend: false, muted: false, note: '' };
  const channel = getActiveChatChannel(state);
  const activeGameId = getActiveGameId(state);
  const activeAuthority = getActiveAuthority(state);
  const draftKey = makeDraftScopeKey(state, channel);
  const draftValue = getChatDraft(state, channel);
  const composeAllowed = canComposeChat(state, sc);
  const messages = getVisibleMessages(state, channel);
  const inputId = `chatInput-${contextPrefix}`;

  return `
    <div class="feed-body wv-scroll" aria-label="Tin nhắn hội đồng">
      ${chat.note ? `<div class="feed-scope-note">${icons.chat()}<span>${escapeHtml(chat.note)}</span></div>` : ''}
      ${messages.length === 0
        ? '<p class="public-disclaimer" style="padding:18px 8px">Chưa có tin nhắn trong kênh này.</p>'
        : messages
            .map(
              (m) => `
          <article class="msg-item ${m.isSystem ? 'system' : ''}">
            <div class="msg-meta">
              <span class="msg-author">${m.seatNo ? `Ghế ${m.seatNo} · ` : ''}${escapeHtml(m.author)}</span>
              <span class="msg-time">${escapeHtml(m.time)}</span>
            </div>
            <p>${escapeHtml(m.text)}</p>
          </article>
        `,
            )
            .join('')}
    </div>
    <div class="feed-footer">
      ${!chat.enabled ? `
        <div class="chat-closed">${icons.lock()} <span>Kênh công khai chưa được server kích hoạt.</span></div>
      ` : chat.muted ? `
        <div class="chat-closed">${icons.warning()} <span>Đang bị cấm ngôn công khai (<code>muted: true</code>). Chỉ đọc.</span></div>
      ` : !chat.canSend || !composeAllowed ? `
        <div class="chat-closed">${icons.lock()} <span>${isCoordinatorContext(state) || sc.isModerator ? 'Ngữ cảnh Quản trò chỉ đọc kênh công khai (không gửi thay người chơi).' : 'Kênh công khai đang ở chế độ chỉ đọc (<code>canSend: false</code>).'}</span></div>
      ` : `
        <form
          class="chat-compose"
          data-form="chat"
          data-draft-key="${escapeHtml(draftKey)}"
          data-game-id="${escapeHtml(activeGameId)}"
          data-viewer-id="${escapeHtml(state.viewerId)}"
          data-authority="${escapeHtml(activeAuthority)}"
          data-channel="${escapeHtml(channel)}"
        >
          <label for="${escapeHtml(inputId)}" class="sr-only">Nhập tin nhắn giả lập</label>
          <input
            id="${escapeHtml(inputId)}"
            name="message"
            class="wv-input"
            data-chat-input="true"
            data-draft-key="${escapeHtml(draftKey)}"
            data-game-id="${escapeHtml(activeGameId)}"
            data-viewer-id="${escapeHtml(state.viewerId)}"
            data-authority="${escapeHtml(activeAuthority)}"
            data-channel="${escapeHtml(channel)}"
            placeholder="Gửi tin nhắn thử (giả lập)..."
            value="${escapeHtml(draftValue)}"
            maxlength="180"
          >
          <button type="submit" class="btn btn-brass" aria-label="Gửi tin nhắn">${icons.send()}</button>
        </form>
      `}
    </div>
  `;
}

function renderPreviewStrip(state) {
  if (!state.previewBarOpen) return '';
  return `
    <div class="preview-strip" role="region" aria-label="Bộ chuyển kịch bản xem trước">
      <div class="preview-strip-inner">
        <span class="preview-strip-label">Kịch bản:</span>
        ${Object.values(SCENARIOS)
          .map(
            (sc) => `
            <button
              type="button"
              class="chip ${state.scenarioId === sc.id ? 'active' : ''}"
              data-action="set-scenario"
              data-scenario="${escapeHtml(sc.id)}"
              aria-pressed="${state.scenarioId === sc.id}"
            >${escapeHtml(sc.shortLabel)}</button>
          `,
          )
          .join('')}
        <button
          type="button"
          class="chip chip-tool"
          data-action="cycle-viewer"
          title="Chuyển người xem để kiểm tra cách ly phiếu riêng"
        >Xem: ${escapeHtml(MOCK_VIEWERS[state.viewerKey]?.shortName || 'A')}</button>
        <button
          type="button"
          class="chip chip-tool"
          data-action="cycle-roster"
          title="Đổi số ghế (4, 6, 8, 12)"
        >Số ghế: ${state.rosterSize}</button>
        <button
          type="button"
          class="chip chip-tool"
          data-action="toggle-deadline-fixture"
          aria-pressed="${state.showOptionalDeadline}"
          title="Chuyển giữa MANUAL_PHASE_NO_DEADLINE và fixture deadline"
        >${state.showOptionalDeadline ? 'Deadline mẫu' : 'Thủ công'}</button>
        <button
          type="button"
          class="chip chip-tool"
          data-action="toggle-long-labels"
          aria-pressed="${state.longLabels}"
        >Nhãn dài</button>
        <button
          type="button"
          class="chip chip-tool"
          data-action="fire-dup-toast"
        >Gộp thông báo</button>
      </div>
    </div>
  `;
}

function renderEndgame(state, sc) {
  const out = sc.officialOutcome;
  const renderEndgameTopbar = () => `
      <header class="wv-topbar">
        <div class="topbar-left">
          <button type="button" class="btn-icon" data-action="go-lobby" aria-label="Quay về sảnh chờ" title="Về sảnh chờ">
            ${icons.arrowLeft()}
          </button>
          <span class="pill pill-brass" style="min-width:0;overflow:hidden;text-overflow:ellipsis"><span class="hide-sm">Kết thúc · </span>${escapeHtml(out.outcome)}</span>
        </div>
        <div class="topbar-right">
          <button type="button" class="btn btn-ghost" data-action="set-scenario" data-scenario="night-select">
            <span class="hide-sm">Xem lại </span>Sân khấu
          </button>
        </div>
      </header>`;
  return `
    <div class="view-endgame">
      ${renderEndgameTopbar()}
      ${renderPreviewStrip(state)}
      <main id="mainContent" class="endgame-stage" tabindex="-1">
        <article class="endgame-card">
          <div class="endgame-crest">${icons.crown()}</div>
          <span class="pill pill-success">${escapeHtml(out.outcome)} · ${escapeHtml(out.winnerFaction)}</span>
          <h1 class="endgame-title font-display">${escapeHtml(out.winnerHeadline)}</h1>
          <p style="color:var(--wv-text-soft);max-width:50ch">${escapeHtml(out.winnerSubtitle)}</p>

          <div class="endgame-stats">
            ${out.stats
              .map(
                (st) => `
                <div class="endgame-stat">
                  <strong>${escapeHtml(st.value ?? String(out.winnerIds.length))}</strong>
                  <span>${escapeHtml(st.label)}</span>
                </div>
              `,
              )
              .join('')}
          </div>

          <div style="width:100%">
            <p style="font-size:0.78rem;color:var(--wv-text-muted);margin-bottom:8px">Người chiến thắng chính thức (<code>winnerIds</code>)</p>
            <div class="survivor-list">
              ${out.winnerLabels
                .filter((w) => out.winnerIds.includes(w.playerId))
                .map(
                  (w) =>
                    `<span class="pill ${w.note.includes('Đã loại') ? 'pill-moon' : 'pill-brass'}" title="${escapeHtml(w.playerId)}">${escapeHtml(w.name)} · <small>${escapeHtml(w.note)}</small></span>`,
                )
                .join('')}
            </div>
          </div>

          <div class="endgame-actions">
            <button type="button" class="btn btn-brass btn-lg" data-action="open-sheet" data-sheet="events">
              ${icons.scroll()} Nhật ký công khai
            </button>
            <button type="button" class="btn btn-ghost btn-lg" data-action="go-lobby">
              Về sảnh chờ
            </button>
            <button type="button" class="btn btn-ghost btn-lg" data-action="set-scenario" data-scenario="night-select">
              Xem kịch bản đêm
            </button>
          </div>
        </article>
      </main>
    </div>
  `;
}

export function renderMatch(state) {
  const sc = SCENARIOS[state.scenarioId] || SCENARIOS['night-select'];
  if (sc.id === 'endgame') return renderEndgame(state, sc);

  const seats = buildSeats({
    longLabels: state.longLabels,
    rosterSize: state.rosterSize,
    viewerId: state.viewerId,
  });
  const roomTitle = state.longLabels ? MOCK_ROOMS[0].longTitle : MOCK_ROOMS[0].title;
  const phaseIcon = sc.phaseTheme === 'day' ? icons.dawn() : icons.moon();
  const timing = getTimingDisplay(sc, state);
  const useGridMode = state.rosterSize > 8;
  const radius = 114;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - timing.progress);

  const unreadAlerts = getUnreadAlertCount(state);
  return `
    <div class="view-match">
      <header class="wv-topbar">
        <div class="topbar-left">
          <button type="button" class="btn-icon" data-action="go-lobby" aria-label="Quay về sảnh chờ" title="Về sảnh chờ">
            ${icons.arrowLeft()}
          </button>
          <div class="topbar-title-group">
            <span class="topbar-room-name" title="${escapeHtml(roomTitle)}">${escapeHtml(roomTitle)}</span>
            <span class="pill ${sc.phaseTheme === 'day' ? 'pill-brass' : 'pill-moon'} hide-sm">
              ${phaseIcon} ${escapeHtml(sc.roundLabel)} · ${escapeHtml(sc.shortLabel)}
            </span>
          </div>
        </div>
        <div class="topbar-right">
          <span class="pill hide-sm" title="Fixture mô phỏng">
            <span class="sync-dot" aria-hidden="true"></span> ${escapeHtml(MOCK_VIEWERS[state.viewerKey]?.shortName || 'Viewer')}
          </span>
          <button
            type="button"
            class="btn-icon"
            data-action="open-sheet"
            data-sheet="alerts"
            aria-label="Mở hộp thông báo (${unreadAlerts} mới)"
            title="Thông báo đã gom nhóm"
          >
            ${icons.bell()}
            ${unreadAlerts > 0 ? `<span class="icon-badge">${Math.min(unreadAlerts, 99)}</span>` : ''}
          </button>
          <button
            type="button"
            class="btn-icon"
            data-action="toggle-motion"
            aria-pressed="${state.reducedMotion}"
            aria-label="${state.reducedMotion ? 'Bật lại chuyển động' : 'Giảm chuyển động'}"
            title="Giảm chuyển động"
          >${icons.compass()}</button>
          <button
            type="button"
            class="btn-icon"
            data-action="toggle-preview-bar"
            aria-pressed="${state.previewBarOpen}"
            aria-label="Ẩn hiện thanh chọn kịch bản xem trước"
            title="Chọn kịch bản xem trước"
          >${icons.sliders()}</button>
        </div>
      </header>

      ${renderPreviewStrip(state)}

      <main id="mainContent" class="match-layout" tabindex="-1">
        <!-- Left column: Own role / Coordinator card (desktop) -->
        <div class="match-col-role">
          ${renderRoleCard(state)}
        </div>

        <!-- Center stage: Council Ring (4-8) or Responsive Grid Fallback (12 / mobile) -->
        <section class="match-col-stage" aria-label="Sân khấu hội đồng">
          <div class="mobile-phase-strip ${useGridMode ? 'always-visible' : ''}">
            <div class="mobile-phase-top">
              <span class="mobile-phase-title">
                ${phaseIcon} ${escapeHtml(sc.roundLabel)} · ${escapeHtml(sc.phaseTitle)}
              </span>
              <span class="pill ${timing.isDeadline ? 'pill-brass' : 'pill-moon'}" style="font-variant-numeric:tabular-nums" data-testid="phase-timing-badge">
                ${icons.clock()} ${escapeHtml(timing.badge)}
              </span>
            </div>
            <p class="mobile-phase-prompt">${escapeHtml(sc.phasePrompt)}</p>
          </div>

          <div class="council-arena ${useGridMode ? 'is-grid-mode' : ''}" id="councilArena">
            <svg class="council-astrolabe" viewBox="0 0 560 560" aria-hidden="true">
              <circle cx="280" cy="280" r="244" fill="none" stroke="rgba(213,174,104,0.22)" stroke-width="1.2" stroke-dasharray="4 7"/>
              <circle cx="280" cy="280" r="204" fill="none" stroke="rgba(213,174,104,0.28)" stroke-width="1.5"/>
              <circle cx="280" cy="280" r="144" fill="none" stroke="rgba(142,182,232,0.20)" stroke-width="1"/>
              <path d="M280 28v32M280 500v32M28 280h32M500 280h32" stroke="rgba(213,174,104,0.34)" stroke-width="1.4"/>
            </svg>

            <div class="council-center">
              <svg class="center-ring-svg" viewBox="0 0 240 240" aria-hidden="true">
                <circle cx="120" cy="120" r="${radius}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="3"/>
                <circle
                  cx="120" cy="120" r="${radius}"
                  fill="none"
                  stroke="${sc.phaseTheme === 'day' ? '#E8CA8C' : '#8EB6E8'}"
                  stroke-width="3"
                  stroke-linecap="round"
                  stroke-dasharray="${circumference.toFixed(1)}"
                  stroke-dashoffset="${offset.toFixed(1)}"
                />
              </svg>
              <span class="center-round">${escapeHtml(sc.roundLabel)}</span>
              <span class="center-icon">${phaseIcon}</span>
              <h1 class="center-title font-display">${escapeHtml(sc.phaseTitle)}</h1>
              <span class="center-timer ${timing.isDeadline ? 'is-deadline' : ''}">${escapeHtml(timing.badge)}</span>
              <p class="center-prompt">${escapeHtml(sc.phasePrompt)}</p>
            </div>

            <div class="seat-ring" id="seatRing" role="group" aria-label="Danh sách ${seats.length} ghế trong hội đồng">
              ${seats.map((s) => renderSeat(s, state, sc)).join('')}
            </div>
          </div>

          ${renderActionDock(state, sc, seats)}
          <p class="public-disclaimer">${escapeHtml(sc.publicNote)}</p>
        </section>

        <!-- Right column: 3-tab Feed (Public Chat / Public Journal / Private Receipts) -->
        <aside class="match-col-feed" aria-label="Trò chuyện, nhật ký và phiếu riêng">
          <div class="feed-panel">
            <div class="feed-tabs feed-tabs-3" role="tablist" aria-label="Kênh thông tin">
              <button
                type="button"
                id="feedTab-chat"
                role="tab"
                class="feed-tab"
                aria-selected="${state.activeFeedTab === 'chat'}"
                aria-controls="feedPanel-desk"
                tabindex="${state.activeFeedTab === 'chat' ? '0' : '-1'}"
                data-action="set-feed-tab"
                data-tab="chat"
              >${icons.chat()} <span>Chat</span></button>
              <button
                type="button"
                id="feedTab-events"
                role="tab"
                class="feed-tab"
                aria-selected="${state.activeFeedTab === 'events'}"
                aria-controls="feedPanel-desk"
                tabindex="${state.activeFeedTab === 'events' ? '0' : '-1'}"
                data-action="set-feed-tab"
                data-tab="events"
              >${icons.scroll()} <span>Nhật ký</span></button>
              <button
                type="button"
                id="feedTab-private"
                role="tab"
                class="feed-tab"
                aria-selected="${state.activeFeedTab === 'private'}"
                aria-controls="feedPanel-desk"
                tabindex="${state.activeFeedTab === 'private' ? '0' : '-1'}"
                data-action="set-feed-tab"
                data-tab="private"
              >${icons.lock()} <span>Riêng</span></button>
            </div>
            <div
              id="feedPanel-desk"
              role="tabpanel"
              aria-labelledby="feedTab-${escapeHtml(state.activeFeedTab)}"
              style="display:contents"
            >
              ${renderFeedContent(state, sc, state.activeFeedTab, 'desk')}
            </div>
          </div>
        </aside>
      </main>

      <!-- Tablet / Mobile Bottom Sheet Triggers -->
      <nav class="mobile-bottom-bar mobile-bottom-bar-5" aria-label="Bảng thông tin trận đấu">
        <button type="button" class="bottom-nav-btn ${state.activeSheet === 'role' ? 'active' : ''}" data-action="open-sheet" data-sheet="role">
          ${icons.card()}<span>Vai tôi</span>
        </button>
        <button type="button" class="bottom-nav-btn ${state.activeSheet === 'chat' ? 'active' : ''}" data-action="open-sheet" data-sheet="chat">
          ${icons.chat()}<span>Chat</span>
        </button>
        <button type="button" class="bottom-nav-btn ${state.activeSheet === 'events' ? 'active' : ''}" data-action="open-sheet" data-sheet="events">
          ${icons.scroll()}<span>Nhật ký</span>
        </button>
        <button type="button" class="bottom-nav-btn ${state.activeSheet === 'private' ? 'active' : ''}" data-action="open-sheet" data-sheet="private">
          ${icons.lock()}<span>Riêng</span>
        </button>
        <button type="button" class="bottom-nav-btn ${state.activeSheet === 'preview' ? 'active' : ''}" data-action="open-sheet" data-sheet="preview">
          ${icons.sliders()}<span>Mẫu</span>
        </button>
      </nav>
    </div>
  `;
}

export function renderSheet(state) {
  if (!state.activeSheet) return '';
  const sc = SCENARIOS[state.scenarioId] || SCENARIOS['night-select'];
  let title = '';
  let body = '';
  let isDrawer = false;

  if (state.activeSheet === 'role') {
    title = (sc.isModerator || isCoordinatorContext(state)) ? 'Quyền điều phối' : 'Vai trò của riêng bạn';
    body = renderRoleCard(state);
  } else if (state.activeSheet === 'chat') {
    title = 'Trò chuyện công khai';
    body = renderFeedContent(state, sc, 'chat', 'sheet');
  } else if (state.activeSheet === 'events') {
    title = 'Nhật ký công khai (ROOM_PUBLIC)';
    body = renderFeedContent(state, sc, 'events', 'sheet');
  } else if (state.activeSheet === 'private') {
    title = 'Phiếu riêng (PLAYER_PRIVATE)';
    body = renderFeedContent(state, sc, 'private', 'sheet');
  } else if (state.activeSheet === 'alerts') {
    title = 'Thông báo đã gom nhóm';
    isDrawer = true;
    const visibleAlerts = getVisibleAlerts(state);
    body = visibleAlerts.length
      ? visibleAlerts
          .map(
            (a) => `
            <article class="alert-item ${escapeHtml(a.tone)}">
              <div class="alert-item-top">
                <span>${escapeHtml(a.title)}</span>
                ${a.count > 1 ? `<span class="toast-count">×${a.count}</span>` : ''}
              </div>
              <p style="font-size:0.78rem;color:var(--wv-text-muted)">${escapeHtml(a.detail)}</p>
              <span class="msg-time">${escapeHtml(a.time)}</span>
            </article>
          `,
          )
          .join('')
      : '<p class="public-disclaimer">Chưa có thông báo nào.</p>';
  } else if (state.activeSheet === 'preview') {
    title = 'Chuyển kịch bản & người xem';
    body = `
      <div style="display:flex;flex-wrap:wrap;gap:8px">
        ${Object.values(SCENARIOS)
          .map(
            (item) => `
            <button
              type="button"
              class="chip ${state.scenarioId === item.id ? 'active' : ''}"
              data-action="set-scenario"
              data-scenario="${escapeHtml(item.id)}"
            >${escapeHtml(item.label)}</button>
          `,
          )
          .join('')}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;padding-top:10px;border-top:1px solid var(--wv-border)">
        <button type="button" class="btn btn-ghost" data-action="cycle-viewer">
          Người xem: ${escapeHtml(MOCK_VIEWERS[state.viewerKey]?.shortName || 'A')}
        </button>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${VALID_ROSTER_SIZES.map(
            (sz) =>
              `<button type="button" class="chip ${state.rosterSize === sz ? 'active' : ''}" data-action="set-roster-size" data-size="${sz}">${sz} ghế</button>`,
          ).join('')}
        </div>
        <button type="button" class="btn btn-ghost" data-action="toggle-deadline-fixture" aria-pressed="${state.showOptionalDeadline}">
          ${state.showOptionalDeadline ? '✓ ' : ''}Deadline mẫu
        </button>
        <button type="button" class="btn btn-ghost" data-action="toggle-long-labels" aria-pressed="${state.longLabels}">
          ${state.longLabels ? '✓ ' : ''}Nhãn tiếng Việt dài
        </button>
        <button type="button" class="btn btn-ghost" data-action="fire-dup-toast">
          Gộp thông báo
        </button>
      </div>
    `;
  }

  return `
    <div class="sheet-backdrop ${isDrawer ? 'drawer-mode' : ''}" data-action="close-sheet-backdrop" role="dialog" aria-modal="true" aria-labelledby="sheetTitle">
      <div class="sheet-panel" data-sheet-panel>
        <div class="sheet-header">
          <h3 id="sheetTitle">${escapeHtml(title)}</h3>
          <button type="button" class="btn-icon" data-action="close-sheet" aria-label="Đóng bảng">${icons.close()}</button>
        </div>
        <div class="sheet-body wv-scroll">${body}</div>
      </div>
    </div>
  `;
}

export function renderToast(state) {
  if (!canDisplayToast(state, state.activeToast)) return '';
  const t = state.activeToast;
  return `
    <div class="toast-pill ${escapeHtml(t.tone)}" role="status" aria-live="polite">
      <span class="toast-text" title="${escapeHtml(t.text)}">${escapeHtml(t.text)}</span>
      ${t.count > 1 ? `<span class="toast-count">×${t.count}</span>` : ''}
      <button type="button" class="btn-icon" style="min-width:34px;min-height:34px;border:0;background:transparent" data-action="dismiss-toast" aria-label="Đóng thông báo">
        ${icons.close()}
      </button>
    </div>
  `;
}
