/* ==========================================================================
   Wolvesville UI V2 Preview — Declarative Scene-First Renderers
   Escapes all dynamic strings to keep rendering safe and predictable.
   ========================================================================== */

import { icons } from './icons.js';
import { MOCK_ROLES, MOCK_USER, MOCK_ROOMS, SCENARIOS, buildSeats } from './mock-data.js';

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
          Prototype độc lập sử dụng dữ liệu giả lập · Không gọi API, không dữ liệu tài khoản thật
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
          <span class="pill pill-brass hide-sm">UI V2 · Dữ liệu mẫu</span>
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
                Chỉ hiển thị thông tin công khai của phòng (trạng thái pha, số ghế, phạm vi bộ vai đã công bố). Không lộ vai trò bí mật.
              </p>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px">
              <span class="pill pill-success">${icons.shield()} 16 bộ cổ điển</span>
              <span class="pill pill-moon">${icons.users()} 23 người trực tuyến (mẫu)</span>
              <span class="pill">Quy tắc hiển thị: Projection-only</span>
            </div>
          </div>

          <div class="lobby-actions-card">
            <button type="button" class="btn btn-brass btn-lg" data-action="create-room-mock">
              ${icons.plus()} Tạo phòng hội đồng mới
            </button>
            <form class="join-code-row" data-form="join-code">
              <label for="roomCodeInput" class="sr-only">Mã phòng</label>
              <input
                id="roomCodeInput"
                name="roomCode"
                class="wv-input"
                placeholder="Nhập mã phòng (vd: TRANG-04)"
                value="${escapeHtml(state.roomCodeInput)}"
                maxlength="16"
              >
              <button type="submit" class="btn btn-ghost">
                ${icons.key()} Vào
              </button>
            </form>
            <p class="public-disclaimer" style="text-align:left">
              Chế độ xem thử UI V2: mọi thao tác đều mô phỏng tại trình duyệt.
            </p>
          </div>
        </section>

        <section aria-labelledby="roomListTitle">
          <div class="lobby-section-head">
            <h2 id="roomListTitle">Các phòng đang mở</h2>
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
                        <span>Mã: <strong>${escapeHtml(room.code)}</strong></span>
                        <span>Chủ phòng: ${escapeHtml(room.host)}</span>
                        <span>${room.hasModerator ? 'Có Quản trò' : 'Chưa có Quản trò'}</span>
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
  const role = MOCK_ROLES[state.roleKey] || MOCK_ROLES.bell;
  const roleName = state.longLabels ? role.longName : role.name;
  const lifeText = sc.isEliminated ? 'Đã công bố loại' : role.lifeStatus;
  const lifeClass = sc.isEliminated ? 'pill-danger' : role.factionTone === 'wolf' ? 'pill-danger' : 'pill-success';

  if (sc.isModerator) {
    return `
      <aside class="role-card" aria-label="Vai trò điều phối">
        <div class="role-art-frame">
          <img src="assets/council-night.jpg" alt="Cảnh hội đồng ánh trăng ban đêm">
          <span class="pill pill-brass role-card-badge">Quản trò</span>
        </div>
        <div class="role-card-body">
          <h2 class="role-card-name font-display">Điều Phối Hội Đồng</h2>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            <span class="pill pill-brass">Chỉ xem tổng hợp</span>
            <span class="pill">Trung lập</span>
          </div>
          <div class="role-resource">
            <span>Trạng thái sẵn sàng</span>
            <strong>${sc.aggregate.submitted} / ${sc.aggregate.totalEligible} ghế</strong>
          </div>
          <details class="role-details" open>
            <summary>Nguyên tắc bảo mật ${icons.lock()}</summary>
            <p>Quản trò không thấy chi tiết ai chọn ai trong pha Đêm. Chỉ xác nhận chuyển pha khi hệ thống báo đủ điều kiện.</p>
          </details>
        </div>
      </aside>
    `;
  }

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
          <span class="pill">Chỉ bạn thấy</span>
        </div>
        <div class="role-resource">
          <span>${escapeHtml(role.resourceLabel)}</span>
          <strong>${escapeHtml(role.resourceValue)}</strong>
        </div>
        <details class="role-details">
          <summary>Mô tả kỹ năng ${icons.scroll()}</summary>
          <p>${escapeHtml(role.summary)}</p>
        </details>
      </div>
    </aside>
  `;
}

function renderSeat(seat, state, sc) {
  const isConfirmed = !!state.confirmedByScenario[sc.id];
  const isSelectable = sc.canAct && !isConfirmed && sc.selectableIds.includes(seat.id);
  const isSelected = state.selectedSeatIds.includes(seat.id);
  const votes = sc.voteCounts?.[seat.id] || 0;

  let statusText = seat.online ? 'Trong ván' : 'Mất kết nối';
  let statusCls = '';
  if (seat.eliminated) {
    statusText = 'Đã loại';
    statusCls = 'eliminated';
  } else if (seat.isSelf) {
    statusText = 'Bạn';
    statusCls = 'self';
  } else if (isSelected) {
    statusText = isConfirmed ? 'Đã gửi' : 'Đang chọn';
    statusCls = 'selected';
  }

  const classes = [
    'seat-card',
    seat.isSelf ? 'is-self' : '',
    seat.eliminated ? 'is-eliminated' : '',
    isSelected ? 'selected' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const ariaLabel = `Ghế ${seat.seatNo}: ${seat.name}, ${statusText}${votes ? `, ${votes} phiếu công khai` : ''}`;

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
  const isConfirmed = !!state.confirmedByScenario[sc.id];

  if (sc.isEliminated) {
    return `
      <div class="action-dock" role="region" aria-label="Trạng thái người chơi">
        <div class="dock-info">
          <div class="eliminated-banner">
            ${icons.skull()}
            <span>Bạn đã được công bố rời hội đồng. Đang ở chế độ theo dõi công khai.</span>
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
    const agg = sc.aggregate;
    return `
      <div class="action-dock" role="region" aria-label="Điều phối hội đồng">
        <div class="dock-info">
          <div class="dock-title" style="display:flex;align-items:center;gap:8px">
            <span class="pill pill-success">${icons.check()} Tổng hợp sẵn sàng</span>
            <span>Không tiết lộ hành động riêng</span>
          </div>
          <p class="dock-sub">${escapeHtml(agg.note)}</p>
          <div class="mod-stats">
            <div class="mod-stat"><strong>${agg.totalEligible}</strong><span>Ghế cần phản hồi</span></div>
            <div class="mod-stat"><strong>${agg.submitted}</strong><span>Đã xác nhận</span></div>
            <div class="mod-stat"><strong>${agg.pending}</strong><span>Chưa phản hồi</span></div>
          </div>
        </div>
        <div class="dock-controls">
          <button
            type="button"
            class="btn btn-brass"
            data-action="confirm-action"
            ${isConfirmed ? 'disabled' : ''}
          >
            ${isConfirmed ? `${icons.check()} Đã chuyển pha` : `${icons.sparkle()} ${escapeHtml(sc.ctaLabel)}`}
          </button>
        </div>
      </div>
    `;
  }

  const chosenSeats = seats.filter((s) => state.selectedSeatIds.includes(s.id));
  const enoughTargets = sc.canAct && state.selectedSeatIds.length >= sc.minTargets && state.selectedSeatIds.length <= sc.maxTargets;
  const dockTitle = isConfirmed
    ? 'Đã tiếp nhận yêu cầu'
    : sc.isWaiting
      ? 'Đang chờ xử lý'
      : sc.canAct
        ? `Chọn mục tiêu (${state.selectedSeatIds.length} / ${sc.maxTargets})`
        : sc.phaseTitle;

  const dockSub = isConfirmed
    ? sc.confirmedLabel
    : sc.canAct
      ? `Chạm ghế hợp lệ trên sân khấu · Chỉ máy chủ xác nhận kết quả`
      : sc.publicNote;

  return `
    <div class="action-dock" role="region" aria-label="Hành động chính">
      <div class="dock-info">
        <div class="dock-title" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <span>${escapeHtml(dockTitle)}</span>
          ${isConfirmed ? `<span class="pill pill-success">${icons.check()} Đã xác nhận</span>` : ''}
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
        ${sc.canAct && !isConfirmed && state.selectedSeatIds.length > 0 ? `
          <button type="button" class="btn btn-subtle" data-action="clear-selection">Bỏ chọn</button>
        ` : ''}
        ${sc.canAct ? `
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
            ${icons.scroll()} Diễn biến
          </button>
        `}
      </div>
    </div>
  `;
}

function renderFeedContent(state, sc, tab) {
  if (tab === 'events') {
    return `
      <div class="feed-body wv-scroll" aria-label="Nhật ký công khai hội đồng">
        ${state.events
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

  return `
    <div class="feed-body wv-scroll" aria-label="Tin nhắn hội đồng">
      ${state.messages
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
      ${sc.chatOpen ? `
        <form class="chat-compose" data-form="chat">
          <label for="chatInput-${escapeHtml(tab)}" class="sr-only">Nhập tin nhắn giả lập</label>
          <input id="chatInput-${escapeHtml(tab)}" name="message" class="wv-input" placeholder="Gửi tin nhắn thử (giả lập)..." maxlength="180">
          <button type="submit" class="btn btn-brass" aria-label="Gửi tin nhắn">${icons.send()}</button>
        </form>
      ` : `
        <div class="chat-closed">${icons.lock()} <span>${escapeHtml(sc.chatNotice || 'Khung trò chuyện đang đóng.')}</span></div>
      `}
    </div>
  `;
}

function renderPreviewStrip(state) {
  if (!state.previewBarOpen) return '';
  return `
    <div class="preview-strip" role="region" aria-label="Bộ chuyển kịch bản xem trước">
      <div class="preview-strip-inner">
        <span class="preview-strip-label">Xem thử:</span>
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
          data-action="cycle-role"
          title="Đổi ảnh vai trò minh họa"
        >Vai: ${escapeHtml(MOCK_ROLES[state.roleKey].name)}</button>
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
        >Thử gộp thông báo</button>
      </div>
    </div>
  `;
}

function renderEndgame(state, sc) {
  return `
    <div class="view-endgame">
      <header class="wv-topbar">
        <div class="topbar-left">
          <button type="button" class="btn btn-subtle" data-action="go-lobby" aria-label="Quay về sảnh">
            ${icons.arrowLeft()} <span class="hide-sm">Sảnh chờ</span>
          </button>
          <span class="pill pill-brass">Kết thúc · Dữ liệu mẫu</span>
        </div>
        <div class="topbar-right">
          <button type="button" class="btn btn-ghost" data-action="set-scenario" data-scenario="night-select">
            Xem lại sân khấu
          </button>
        </div>
      </header>
      ${renderPreviewStrip(state)}
      <main id="mainContent" class="endgame-stage" tabindex="-1">
        <article class="endgame-card">
          <div class="endgame-crest">${icons.crown()}</div>
          <span class="pill pill-success">${escapeHtml(sc.winnerFaction)}</span>
          <h1 class="endgame-title font-display">${escapeHtml(sc.winnerHeadline)}</h1>
          <p style="color:var(--wv-text-soft);max-width:46ch">${escapeHtml(sc.winnerSubtitle)}</p>

          <div class="endgame-stats">
            ${sc.summaryStats
              .map(
                (st) => `
                <div class="endgame-stat">
                  <strong>${escapeHtml(st.value)}</strong>
                  <span>${escapeHtml(st.label)}</span>
                </div>
              `,
              )
              .join('')}
          </div>

          <div>
            <p style="font-size:0.78rem;color:var(--wv-text-muted);margin-bottom:8px">Cư dân còn sống công khai</p>
            <div class="survivor-list">
              ${sc.survivors.map((name) => `<span class="pill pill-brass">${escapeHtml(name)}</span>`).join('')}
            </div>
          </div>

          <div class="endgame-actions">
            <button type="button" class="btn btn-brass btn-lg" data-action="open-sheet" data-sheet="events">
              ${icons.scroll()} Xem biên niên sử
            </button>
            <button type="button" class="btn btn-ghost btn-lg" data-action="go-lobby">
              Về sảnh chờ
            </button>
            <button type="button" class="btn btn-ghost btn-lg" data-action="set-scenario" data-scenario="night-select">
              Chơi lại mô phỏng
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

  const seats = buildSeats(state.longLabels);
  const roomTitle = state.longLabels ? MOCK_ROOMS[0].longTitle : MOCK_ROOMS[0].title;
  const phaseIcon = sc.phaseTheme === 'day' ? icons.dawn() : icons.moon();
  const radius = 114;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - (sc.timerProgress || 0.6));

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
          <span class="pill hide-sm" title="Kết nối mô phỏng">
            <span class="sync-dot" aria-hidden="true"></span> Đồng bộ (mẫu)
          </span>
          <button
            type="button"
            class="btn-icon"
            data-action="open-sheet"
            data-sheet="alerts"
            aria-label="Mở hộp thông báo (${state.unreadAlerts} mới)"
            title="Thông báo đã gom nhóm"
          >
            ${icons.bell()}
            ${state.unreadAlerts > 0 ? `<span class="icon-badge">${Math.min(state.unreadAlerts, 99)}</span>` : ''}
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
        <!-- Left column: Own role card (desktop) -->
        <div class="match-col-role">
          ${renderRoleCard(state)}
        </div>

        <!-- Center stage: Council Ring + Primary Action Dock -->
        <section class="match-col-stage" aria-label="Sân khấu hội đồng">
          <!-- Compact phase header on mobile -->
          <div class="mobile-phase-strip">
            <div class="mobile-phase-top">
              <span class="mobile-phase-title">
                ${phaseIcon} ${escapeHtml(sc.roundLabel)} · ${escapeHtml(sc.phaseTitle)}
              </span>
              <span class="pill pill-brass" style="font-variant-numeric:tabular-nums">${icons.clock()} ${escapeHtml(sc.timerLabel)}</span>
            </div>
            <p class="mobile-phase-prompt">${escapeHtml(sc.phasePrompt)}</p>
          </div>

          <div class="council-arena" id="councilArena">
            <!-- Engraved antique-brass lunar astrolabe ring -->
            <svg class="council-astrolabe" viewBox="0 0 560 560" aria-hidden="true">
              <circle cx="280" cy="280" r="244" fill="none" stroke="rgba(213,174,104,0.22)" stroke-width="1.2" stroke-dasharray="4 7"/>
              <circle cx="280" cy="280" r="204" fill="none" stroke="rgba(213,174,104,0.28)" stroke-width="1.5"/>
              <circle cx="280" cy="280" r="144" fill="none" stroke="rgba(142,182,232,0.20)" stroke-width="1"/>
              <path d="M280 28v32M280 500v32M28 280h32M500 280h32" stroke="rgba(213,174,104,0.34)" stroke-width="1.4"/>
            </svg>

            <!-- Center Phase & Decision Medallion -->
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
              <span class="center-timer">${escapeHtml(sc.timerLabel)}</span>
              <p class="center-prompt">${escapeHtml(sc.phasePrompt)}</p>
            </div>

            <!-- 8 Seats orbiting around center (turns into 2-col grid on mobile) -->
            <div class="seat-ring" id="seatRing" role="group" aria-label="Danh sách 8 ghế trong hội đồng">
              ${seats.map((s) => renderSeat(s, state, sc)).join('')}
            </div>
          </div>

          ${renderActionDock(state, sc, seats)}
          <p class="public-disclaimer">${escapeHtml(sc.publicNote)}</p>
        </section>

        <!-- Right column: Tabbed Chat / Log panel (desktop) -->
        <aside class="match-col-feed" aria-label="Trò chuyện và nhật ký">
          <div class="feed-panel">
            <div class="feed-tabs" role="tablist" aria-label="Kênh thông tin">
              <button
                type="button"
                role="tab"
                class="feed-tab"
                aria-selected="${state.activeFeedTab === 'chat'}"
                data-action="set-feed-tab"
                data-tab="chat"
              >${icons.chat()} Trò chuyện</button>
              <button
                type="button"
                role="tab"
                class="feed-tab"
                aria-selected="${state.activeFeedTab === 'events'}"
                data-action="set-feed-tab"
                data-tab="events"
              >${icons.scroll()} Nhật ký</button>
            </div>
            ${renderFeedContent(state, sc, state.activeFeedTab)}
          </div>
        </aside>
      </main>

      <!-- Tablet / Mobile Bottom Sheet Triggers -->
      <nav class="mobile-bottom-bar" aria-label="Bảng thông tin trận đấu">
        <button type="button" class="bottom-nav-btn ${state.activeSheet === 'role' ? 'active' : ''}" data-action="open-sheet" data-sheet="role">
          ${icons.card()}<span>Vai tôi</span>
        </button>
        <button type="button" class="bottom-nav-btn ${state.activeSheet === 'chat' ? 'active' : ''}" data-action="open-sheet" data-sheet="chat">
          ${icons.chat()}<span>Trò chuyện</span>
        </button>
        <button type="button" class="bottom-nav-btn ${state.activeSheet === 'events' ? 'active' : ''}" data-action="open-sheet" data-sheet="events">
          ${icons.scroll()}<span>Nhật ký</span>
        </button>
        <button type="button" class="bottom-nav-btn ${state.activeSheet === 'preview' ? 'active' : ''}" data-action="open-sheet" data-sheet="preview">
          ${icons.sliders()}<span>Kịch bản</span>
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
    title = 'Vai trò của riêng bạn';
    body = renderRoleCard(state);
  } else if (state.activeSheet === 'chat') {
    title = 'Trò chuyện hội đồng';
    body = renderFeedContent(state, sc, 'chat');
  } else if (state.activeSheet === 'events') {
    title = 'Nhật ký công khai';
    body = renderFeedContent(state, sc, 'events');
  } else if (state.activeSheet === 'alerts') {
    title = 'Thông báo đã gom nhóm';
    isDrawer = true;
    body = state.alerts.length
      ? state.alerts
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
    title = 'Chuyển kịch bản xem trước';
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
      <div style="display:flex;flex-wrap:wrap;gap:8px;padding-top:8px;border-top:1px solid var(--wv-border)">
        <button type="button" class="btn btn-ghost" data-action="cycle-role">
          Đổi vai: ${escapeHtml(MOCK_ROLES[state.roleKey].name)}
        </button>
        <button type="button" class="btn btn-ghost" data-action="toggle-long-labels" aria-pressed="${state.longLabels}">
          ${state.longLabels ? '✓ ' : ''}Nhãn tiếng Việt dài
        </button>
        <button type="button" class="btn btn-ghost" data-action="fire-dup-toast">
          Thử gộp thông báo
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
  if (!state.activeToast) return '';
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
