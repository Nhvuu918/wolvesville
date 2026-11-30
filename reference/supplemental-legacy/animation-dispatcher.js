/**
 * Wolvesville — Central Event-Driven Animation & State Machine Dispatcher
 *
 * Layer 1 (Flow chung):
 *   - Day/Night transition overlay (Moon / Sun)
 *   - 3D CSS Role Reveal Card Flip Modal
 *   - Target selection highlight pulse
 *   - Voting Open / Closed / Cancelled banners
 *   - Player Eliminated stamp / Peaceful Night banner
 *   - Victory / Defeat Endgame overlay with authorized role reveal
 *
 * Layer 2 (Skill VFX Hooks):
 *   - playSkillEffect(skillType, sourceId, targetId, options)
 *   - Base Dark Fantasy effects: 'attack' (crimson claw), 'protect' (gold/emerald aura), 'inspect' (purple eye/mist)
 *   - Extensible SKILL_EFFECT_REGISTRY via registerSkillEffect(key, config)
 *
 * Strict Contract Safeguards:
 *   - Never computes gameplay, winners, roles, valid targets, cause of death, or factions.
 *   - Never reveals raw action IDs, seeds, or unauthorized roles.
 *   - On reconnect/hydration, updates state silently without replaying historical animations.
 *   - Respects prefers-reduced-motion: content & text appear immediately; controls are never blocked.
 */
(() => {
  'use strict';

  const encode = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const EVENT_CATALOG = Object.freeze({
    PHASE_CHANGED: 'PHASE_CHANGED',
    ROLE_ASSIGNED: 'ROLE_ASSIGNED',
    ACTION_ACCEPTED: 'ACTION_ACCEPTED',
    ROLE_OBSERVED: 'ROLE_OBSERVED',
    VOTING_OPENED: 'VOTING_OPENED',
    VOTE_INTENT_RECORDED: 'VOTE_INTENT_RECORDED',
    VOTING_CANCELLED: 'VOTING_CANCELLED',
    VOTING_CLOSED_PENDING_RULES: 'VOTING_CLOSED_PENDING_RULES',
    VOTING_CLOSED: 'VOTING_CLOSED',
    PLAYER_ELIMINATED: 'PLAYER_ELIMINATED',
    MATCH_COMPLETED: 'MATCH_COMPLETED',
    GAME_COMPLETED: 'GAME_COMPLETED',
    CONNECTION_CHANGED: 'CONNECTION_CHANGED'
  });

  // Layer 2: Base Dark Fantasy skill VFX registry (easily extended later with custom assets)
  const SKILL_EFFECT_REGISTRY = {
    attack: {
      type: 'attack',
      label: 'Đòn tấn công',
      durationMs: 900,
      renderMarkup: () => `
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <path d="M18 96 Q54 52 98 18" fill="none" stroke="#ff4d63" stroke-width="8" stroke-linecap="round"/>
          <path d="M28 106 Q64 64 106 32" fill="none" stroke="#ffd0d6" stroke-width="4.5" stroke-linecap="round"/>
          <path d="M10 80 Q44 42 84 10" fill="none" stroke="#c81d35" stroke-width="6" stroke-linecap="round"/>
        </svg>`
    },
    protect: {
      type: 'protect',
      label: 'Hào quang bảo vệ',
      durationMs: 1100,
      renderMarkup: () => `<div class="wv-vfx-ring" aria-hidden="true">🛡️</div>`
    },
    inspect: {
      type: 'inspect',
      label: 'Soi thân phận',
      durationMs: 1100,
      renderMarkup: () => `<div class="wv-vfx-eye" aria-hidden="true">👁️</div>`
    }
  };

  // Mapping from known backend skillId / characterId to base Layer 2 effect keys
  const SKILL_ALIAS_MAP = new Map([
    ['attack', 'attack'],
    ['bite', 'attack'],
    ['kill', 'attack'],
    ['knight_attack', 'attack'],
    ['OFFICIAL_8_KILL', 'attack'],
    ['protect', 'protect'],
    ['heal', 'protect'],
    ['shield', 'protect'],
    ['OFFICIAL_9_PROTECT', 'protect'],
    ['OFFICIAL_31_PROTECT', 'protect'],
    ['OFFICIAL_34_WALK', 'protect'],
    ['inspect', 'inspect'],
    ['seer', 'inspect'],
    ['investigate', 'inspect'],
    ['OFFICIAL_25_INSPECT', 'inspect'],
    ['OFFICIAL_74_INSPECT', 'inspect'],
    ['OFFICIAL_79_PEACE', 'inspect']
  ]);

  const machine = {
    gameId: null,
    phase: null,
    round: 0,
    revision: -1,
    votingStatus: null,
    eliminatedIds: new Set(),
    completed: false,
    roleRevealedForGameId: null,
    seenEventIds: new Set(),
    hydrating: false,
    speedMultiplier: 1,
    reducedMotionOverride: null,
    listeners: new Set()
  };

  function isReducedMotion() {
    if (typeof machine.reducedMotionOverride === 'boolean') return machine.reducedMotionOverride;
    return typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function scaledMs(ms) {
    if (isReducedMotion()) return 0;
    return Math.max(80, Math.round(ms / (machine.speedMultiplier || 1)));
  }

  function ensureRoot() {
    let root = document.getElementById('wv-animator-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'wv-animator-root';
      root.className = 'wv-animator-root';
      root.setAttribute('aria-live', 'polite');
      document.body.appendChild(root);
    }
    let stack = document.getElementById('wv-flow-banner-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'wv-flow-banner-stack';
      stack.className = 'wv-flow-banner-stack';
      root.appendChild(stack);
    }
    return { root, stack };
  }

  function setSpeed(multiplier) {
    const val = Number(multiplier);
    if (!Number.isFinite(val) || val <= 0) return;
    machine.speedMultiplier = val;
    document.documentElement.style.setProperty('--wv-anim-speed', String(val));
  }

  function setReducedMotion(enabled) {
    machine.reducedMotionOverride = enabled === null ? null : Boolean(enabled);
    document.body.classList.toggle('wv-reduced-motion', isReducedMotion());
  }

  // =========================================================================
  // LAYER 1: GENERAL FLOW ANIMATIONS
  // =========================================================================

  function playPhaseTransition(phase, round) {
    const isNight = String(phase || '').startsWith('NIGHT');
    window.WolvesSFX?.setInGameMusic(isNight ? 'night' : 'day');
    window.WolvesSFX?.play(isNight ? 'sfx_night_fall' : 'sfx_morning_wakeup');
    if (isReducedMotion()) {
      showBanner({
        tone: isNight ? 'vote-closed' : 'vote-open',
        icon: isNight ? '☾' : '🔔',
        title: isNight ? `Đêm thứ ${Number(round || 1)} buông xuống` : `Bình minh ngày ${Number(round || 1)} — Cả làng thức dậy họp`,
        subtitle: isNight ? 'Cả làng nhắm mắt. Các vai có kỹ năng đêm hãy hành động.' : 'Ánh sáng trở lại. Mời cả làng họp thảo luận và xem thông báo buổi sáng.'
      });
      return;
    }
    const { root } = ensureRoot();
    root.querySelectorAll('.wv-phase-overlay').forEach((el) => el.remove());

    const overlay = document.createElement('div');
    overlay.className = `wv-phase-overlay ${isNight ? 'is-night' : 'is-day'}`;
    overlay.setAttribute('aria-hidden', 'true');
    overlay.innerHTML = `
      <div class="wv-phase-emblem">
        <div class="wv-phase-icon">${isNight ? '☾' : '🔔'}</div>
        <h3 class="wv-phase-title">${isNight ? `Đêm thứ ${Number(round || 1)}` : `Bình Minh Ngày ${Number(round || 1)}`}</h3>
        <p class="wv-phase-sub">${isNight ? 'Cả làng nhắm mắt · Kẻ đêm thức giấc…' : 'Chuông sáng ngân vang — Cả làng thức dậy họp!'}</p>
      </div>`;
    root.appendChild(overlay);
    setTimeout(() => overlay.remove(), scaledMs(1750));
  }

  function showBanner({ tone = 'vote-open', icon = '✦', title = '', subtitle = '', duration = 4200 } = {}) {
    const { stack } = ensureRoot();
    while (stack.children.length >= 3) {
      stack.firstElementChild?.remove();
    }
    const banner = document.createElement('div');
    banner.className = 'wv-flow-banner';
    banner.dataset.tone = tone;
    banner.setAttribute('role', 'status');
    banner.innerHTML = `
      <div class="wv-flow-banner-icon" aria-hidden="true">${icon}</div>
      <div class="wv-flow-banner-body">
        <strong>${encode(title)}</strong>
        ${subtitle ? `<span>${encode(subtitle)}</span>` : ''}
      </div>
      <button type="button" class="wv-flow-banner-close" aria-label="Đóng thông báo">✕</button>`;

    const close = () => {
      if (!banner.isConnected) return;
      if (isReducedMotion()) {
        banner.remove();
        return;
      }
      banner.classList.add('is-leaving');
      setTimeout(() => banner.remove(), scaledMs(280));
    };
    banner.querySelector('.wv-flow-banner-close')?.addEventListener('click', close);
    stack.appendChild(banner);
    if (duration > 0) {
      setTimeout(close, isReducedMotion() ? Math.max(duration, 2500) : Math.round(duration / (machine.speedMultiplier || 1)));
    }
    return banner;
  }

  function renderRevealTarotFrameSvg() {
    return `
      <svg class="wv-reveal-tarot-frame" viewBox="0 0 180 260" preserveAspectRatio="none" aria-hidden="true">
        <rect x="7" y="7" width="166" height="246" rx="10" fill="none" stroke="currentColor" stroke-width="1.35" opacity="0.72"/>
        <rect x="13" y="24" width="154" height="202" rx="6" fill="none" stroke="currentColor" stroke-width="0.95" opacity="0.5"/>
        <g fill="currentColor" opacity="0.92">
          <path d="M22 10 L24 17 L30 13 L26 19 L33 21 L26 23 L30 29 L24 25 L22 32 L20 25 L14 29 L18 23 L11 21 L18 19 L14 13 L20 17 Z"/>
          <path d="M158 10 L160 17 L166 13 L162 19 L169 21 L162 23 L166 29 L160 25 L158 32 L156 25 L150 29 L154 23 L147 21 L154 19 L150 13 L156 17 Z"/>
        </g>
        <path d="M36 22 Q56 9 76 19 Q90 28 104 19 Q124 9 144 22" fill="none" stroke="currentColor" stroke-width="1.4" opacity="0.88"/>
        <path d="M16 56 Q16 28 42 25 Q28 34 32 46 Q20 42 18 68" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.72"/>
        <path d="M164 56 Q164 28 138 25 Q152 34 148 46 Q160 42 162 68" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.72"/>
        <polygon points="90,8 101,19 90,30 79,19" fill="#171128" stroke="currentColor" stroke-width="1.5"/>
        <polygon points="90,12 96,19 90,26 84,19" fill="currentColor" opacity="0.35"/>
        <path d="M16 190 Q24 214 42 222 Q28 228 20 244" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.72"/>
        <path d="M164 190 Q156 214 138 222 Q152 228 160 244" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.72"/>
        <path d="M24 246 L28 232 Q90 208 152 232 L156 246 Z" fill="rgba(14,10,26,0.94)" stroke="currentColor" stroke-width="1.5"/>
        <polygon points="90,211 95,219 90,227 85,219" fill="#171128" stroke="currentColor" stroke-width="1.3"/>
      </svg>`;
  }

  function showRoleReveal(roleData, { autoFlip = true, onClose } = {}) {
    if (!roleData) return null;
    const { root } = ensureRoot();
    root.querySelectorAll('.wv-role-modal-backdrop').forEach((el) => el.remove());

    const teamClass = roleData.team === 'soi' ? 'team-soi' : roleData.team === 'dan' ? 'team-dan' : 'team-phe3';
    const portraitSrc = roleData.portrait || (roleData.id ? `assets/portraits/${roleData.id}.svg` : 'assets/redhood.png');
    const instantFlip = isReducedMotion();

    const backdrop = document.createElement('div');
    backdrop.className = 'wv-modal-backdrop wv-role-modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Nhận vai trò của bạn');

    backdrop.innerHTML = `
      <div class="wv-role-modal-shell wv-role-tarot-layout">
        <div class="wv-role-card-scene wv-tarot-flip-scene">
          <div class="wv-role-card wv-tarot-flip-card ${teamClass} ${instantFlip ? 'is-flipped' : ''}" id="wvRoleFlipCard" tabindex="0" role="button" aria-label="Lật thẻ vai trò">
            <div class="wv-role-card-face wv-role-card-back">
              ${renderRevealTarotFrameSvg()}
              <div class="wv-role-card-crest" aria-hidden="true">☾</div>
              <strong style="font-family:'Charm','Cormorant Garamond',cursive;font-size:22px;color:var(--wv-gold);position:relative;z-index:4">Lá Bài Định Mệnh</strong>
              <span style="font-size:12.5px;color:#d6c7b4;position:relative;z-index:4">Chạm để lật mở thân phận</span>
            </div>
            <div class="wv-role-card-face wv-role-card-front wv-tarot-front">
              ${renderRevealTarotFrameSvg()}
              <div class="wv-tarot-front-art">
                <img class="wv-tarot-portrait wv-chibi-alive" src="${encode(portraitSrc)}" alt="${encode(roleData.name)}" onerror="this.src='assets/redhood.png'">
              </div>
              <div class="wv-tarot-front-name">${encode(roleData.name)}</div>
            </div>
          </div>
        </div>

        <div class="wv-role-dossier">
          <div class="wv-role-badges">
            <span class="wv-pill ${teamClass}">${encode(roleData.teamName || 'Chưa rõ phe')}</span>
            ${roleData.aura ? `<span class="wv-pill">Hào quang: ${encode(roleData.aura)}</span>` : ''}
            <span class="wv-pill" style="opacity:.88">🔒 Chỉ mình bạn thấy</span>
          </div>
          <p class="wv-role-desc">${encode(roleData.desc || 'Hãy giữ kín thân phận này và hành động khi đến lượt.')}</p>
          <div class="wv-role-modal-actions">
            <button type="button" class="btn-secondary" id="wvRoleFlipToggle">↻ Lật thẻ</button>
            <button type="button" class="btn-secondary" id="wvRolePlaySfx">🔊 Hiệu ứng vai</button>
            <button type="button" class="btn-gold" id="wvRoleConfirmBtn">✦ Đã hiểu · Vào sân khấu</button>
          </div>
        </div>
      </div>`;

    const card = backdrop.querySelector('#wvRoleFlipCard');
    const toggleFlip = () => {
      const flipped = card?.classList.toggle('is-flipped');
      window.WolvesSFX?.play('sfx_card_flip');
      if (flipped && roleData.id) {
        setTimeout(() => window.WolvesSFX?.playCharacter(roleData.id, roleData.team), 160);
      }
    };
    card?.addEventListener('click', toggleFlip);
    card?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleFlip();
      }
    });
    backdrop.querySelector('#wvRoleFlipToggle')?.addEventListener('click', toggleFlip);
    backdrop.querySelector('#wvRolePlaySfx')?.addEventListener('click', () => {
      const fx = window.WolvesSFX?.getCharacterFX(roleData.id, roleData.team);
      window.WolvesSFX?.playCharacter(roleData.id, roleData.team);
      playSkillEffect(fx?.vfx || 'inspect', null, null, { label: roleData.name, characterId: roleData.id, team: roleData.team, silentSfx: true });
    });

    const close = () => {
      backdrop.remove();
      if (typeof onClose === 'function') onClose();
    };
    backdrop.querySelector('#wvRoleConfirmBtn')?.addEventListener('click', close);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });

    root.appendChild(backdrop);

    if (autoFlip && !instantFlip) {
      setTimeout(() => {
        card?.classList.add('is-flipped');
        window.WolvesSFX?.play('sfx_card_flip');
        if (roleData.id) setTimeout(() => window.WolvesSFX?.playCharacter(roleData.id, roleData.team), 180);
      }, scaledMs(420));
    } else if (roleData.id) {
      window.WolvesSFX?.playCharacter(roleData.id, roleData.team);
    }
    backdrop.querySelector('#wvRoleConfirmBtn')?.focus();
    return backdrop;
  }

  function highlightTarget(targetIdOrElement) {
    if (isReducedMotion()) return;
    const el =
      typeof targetIdOrElement === 'string'
        ? document.querySelector(`[data-player-id="${CSS.escape(targetIdOrElement)}"]`)
        : targetIdOrElement;
    if (!el) return;
    el.classList.remove('wv-target-pulse');
    void el.offsetWidth;
    el.classList.add('wv-target-pulse');
    setTimeout(() => el.classList.remove('wv-target-pulse'), scaledMs(700));
  }

  function markSeatEliminated(playerId) {
    if (!playerId) return;
    const seat = document.querySelector(`[data-player-id="${CSS.escape(String(playerId))}"]`);
    if (!seat) return;
    seat.classList.add('wv-eliminated');
    if (!seat.querySelector('.wv-eliminated-stamp')) {
      const stamp = document.createElement('span');
      stamp.className = 'wv-eliminated-stamp';
      stamp.textContent = 'ĐÃ BỊ LOẠI';
      seat.appendChild(stamp);
    }
  }

  function playKilledCinematic(displayName = 'Một cư dân') {
    if (isReducedMotion()) return null;
    const { root } = ensureRoot();
    root.querySelectorAll('.wv-killed-overlay').forEach((el) => el.remove());

    const overlay = document.createElement('div');
    overlay.className = 'wv-killed-overlay';
    overlay.setAttribute('role', 'status');
    overlay.setAttribute('aria-label', `${displayName} đã bị loại`);
    overlay.innerHTML = `
      <div class="wv-killed-card">
        <svg class="wv-killed-svg" viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <!-- Vũng chất lỏng đỏ loang rộng ở giữa -->
          <g class="wv-ketchup-puddle">
            <ellipse cx="152" cy="146" rx="108" ry="30" fill="#7a0e22" opacity="0.92"/>
            <ellipse cx="148" cy="144" rx="92" ry="23" fill="#b81632"/>
            <ellipse cx="130" cy="138" rx="34" ry="7" fill="#e6455d" opacity="0.45"/>
            <circle cx="248" cy="154" r="10" fill="#a8142e"/>
            <circle cx="62" cy="156" r="8" fill="#8f1127"/>
          </g>

          <!-- Hồn ma nhỏ bay lên dễ thương -->
          <g class="wv-killed-soul" opacity="0.86">
            <path d="M138 56 Q138 30 156 30 Q174 30 174 56 L174 74 Q168 68 162 74 Q156 68 150 74 Q144 68 138 74 Z" fill="#f4eeff" stroke="#23162d" stroke-width="2"/>
            <circle cx="150" cy="48" r="2.3" fill="#23162d"/>
            <circle cx="162" cy="48" r="2.3" fill="#23162d"/>
            <ellipse cx="156" cy="56" rx="2.8" ry="3.4" fill="#d9778b"/>
          </g>

          <!-- Chibi nằm gục giữa vũng đỏ -->
          <g class="wv-killed-chibi" stroke="#1b1122" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">
            <!-- Chân & bốt duỗi ngang -->
            <rect x="66" y="132" width="26" height="11" rx="5" transform="rotate(10 79 137)" fill="#ece4dc"/>
            <rect x="74" y="142" width="26" height="11" rx="5" transform="rotate(-6 87 147)" fill="#ece4dc"/>
            <ellipse cx="64" cy="135" rx="7" ry="5" fill="#1b1122"/>
            <ellipse cx="72" cy="148" rx="7" ry="5" fill="#1b1122"/>
            <!-- Thân áo choàng Gothic nằm sấp/nghiêng -->
            <path d="M90 124 Q124 110 154 126 Q152 150 120 152 Q92 152 90 124 Z" fill="#3a294f"/>
            <path d="M108 122 L124 148 M124 120 L138 148" stroke="#f3d38b" stroke-width="1.6" opacity="0.65"/>
            <!-- Cánh tay duỗi ra giữa vũng -->
            <path d="M138 140 Q158 154 176 152" fill="none" stroke="#3a294f" stroke-width="9"/>
            <circle cx="178" cy="152" r="5" fill="#fceee6"/>
            <!-- Đầu Chibi nằm nghiêng -->
            <ellipse cx="168" cy="118" rx="31" ry="27" fill="#fceee6"/>
            <!-- Tóc mái Gothic -->
            <path d="M139 112 Q148 86 174 90 Q198 94 198 118 Q186 106 174 112 Q162 102 152 114 Z" fill="#463559"/>
            <!-- Mắt X_X xỉu & má hồng -->
            <path d="M153 118 L161 124 M161 118 L153 124 M174 118 L182 124 M182 118 L174 124" stroke="#1b1122" stroke-width="2.4"/>
            <ellipse cx="151" cy="129" rx="5" ry="2.8" fill="#e88d9c" opacity="0.6"/>
            <ellipse cx="184" cy="129" rx="5" ry="2.8" fill="#e88d9c" opacity="0.6"/>
            <!-- Miệng ngoe nguẩy xỉu -->
            <path d="M164 131 Q168 135 172 131" fill="none" stroke="#6e404e" stroke-width="2"/>
          </g>

          <!-- Chai tương cà mini đổ nghiêng bên cạnh vũng đỏ -->
          <g transform="translate(232, 118) rotate(-62)" stroke="#1b1122" stroke-width="2.2" stroke-linejoin="round">
            <rect x="-12" y="-22" width="24" height="40" rx="7" fill="#d92b3a"/>
            <rect x="-9" y="-6" width="18" height="16" rx="2.5" fill="#fff5e6" stroke="#b81632" stroke-width="1.3"/>
            <circle cx="0" cy="2" r="4" fill="#d92b3a" stroke="none"/>
            <path d="M-6 -22 L-4 -32 L4 -32 L6 -22 Z" fill="#f5ede4"/>
            <rect x="-5" y="-36" width="10" height="5" rx="2" fill="#9e1928"/>
          </g>
          <!-- Giọt tương cà nhỏ từ miệng chai xuống vũng -->
          <path class="wv-ketchup-drop" d="M204 128 Q208 135 204 139 Q200 135 204 128 Z" fill="#e02438"/>
        </svg>
        <h3 class="wv-killed-title">☠ ${encode(displayName)} đã bị loại!</h3>
        <p class="wv-killed-sub">Hiện trường chỉ còn lại một vũng chất lỏng đỏ và chai tương cà mini… (nhấn để đóng)</p>
      </div>`;

    const dismiss = () => overlay.remove();
    overlay.addEventListener('click', dismiss);
    root.appendChild(overlay);
    setTimeout(dismiss, scaledMs(3200));
    return overlay;
  }

  function showEndgameOverlay({ isWinner = false, title, subtitle, players = [], onReturnLobby } = {}) {
    const { root } = ensureRoot();
    root.querySelectorAll('.wv-endgame-backdrop').forEach((el) => el.remove());

    const backdrop = document.createElement('div');
    backdrop.className = 'wv-modal-backdrop wv-endgame-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', 'Tổng kết ván đấu');

    const rolesHtml = players.length
      ? `<div class="wv-endgame-roles-grid">${players
          .map((p, idx) => {
            const delay = isReducedMotion() ? 0 : idx * 90;
            const roleLabel = p.roleName || 'Vai bí mật';
            const teamLabel = p.teamName || '';
            const portraitSrc = p.portrait || (p.characterId ? `assets/portraits/${p.characterId}.svg` : 'assets/redhood.png');
            return `
              <article class="wv-endgame-role-item ${p.isWinner ? 'is-winner' : ''} ${p.isDead ? 'is-dead' : ''}" style="animation-delay:${delay}ms">
                <div class="wv-endgame-role-head">
                  <img src="${encode(portraitSrc)}" alt="${encode(roleLabel)}" onerror="this.src='assets/redhood.png'">
                  <div>
                    <strong style="display:block;font-size:13.5px;color:var(--wv-gold)">${encode(p.displayName)}</strong>
                    <small style="color:#d8c8b4">${p.isWinner ? '👑 Chiến thắng' : p.isDead ? '☠ Đã bị loại' : 'Sống sót'}</small>
                  </div>
                </div>
                <div style="font-size:13px;font-weight:600;color:#fff2d6">${encode(roleLabel)}</div>
                ${teamLabel ? `<span class="wv-pill" style="align-self:flex-start">${encode(teamLabel)}</span>` : ''}
              </article>`;
          })
          .join('')}</div>`
      : '';

    backdrop.innerHTML = `
      <div class="wv-endgame-card ${isWinner ? 'is-victory' : 'is-defeat'}">
        <div class="wv-endgame-crest" aria-hidden="true">${isWinner ? '👑' : '🕯️'}</div>
        <h2 class="wv-endgame-title">${encode(title || (isWinner ? 'CHIẾN THẮNG' : 'KẾT THÚC VÁN ĐẤU'))}</h2>
        <p class="wv-endgame-sub">${encode(subtitle || (isWinner ? 'Bạn đã giành chiến thắng được máy chủ xác nhận.' : 'Ván đấu đã khép lại với kết quả được xác nhận bởi máy chủ.'))}</p>
        ${rolesHtml}
        <div class="wv-role-modal-actions">
          <button type="button" class="btn-secondary" id="wvEndgameClose">Xem lại sân khấu</button>
          <button type="button" class="btn-gold" id="wvEndgameLobby">Trở về Sảnh</button>
        </div>
      </div>`;

    const close = () => backdrop.remove();
    backdrop.querySelector('#wvEndgameClose')?.addEventListener('click', close);
    backdrop.querySelector('#wvEndgameLobby')?.addEventListener('click', () => {
      close();
      if (typeof onReturnLobby === 'function') onReturnLobby();
      else if (typeof window.go === 'function') window.go('rooms');
    });

    root.appendChild(backdrop);
    backdrop.querySelector('#wvEndgameLobby')?.focus();
    return backdrop;
  }

  // =========================================================================
  // LAYER 2: CHARACTER SKILL VFX HOOKS
  // =========================================================================

  function registerSkillEffect(key, config) {
    if (!key || !config) return;
    const normalized = String(key).trim();
    if (typeof config === 'string') {
      SKILL_ALIAS_MAP.set(normalized, config);
    } else {
      SKILL_EFFECT_REGISTRY[normalized] = config;
      SKILL_ALIAS_MAP.set(normalized, normalized);
    }
  }

  function resolveSkillEffectKey(skillType) {
    const raw = String(skillType || '').trim();
    if (SKILL_EFFECT_REGISTRY[raw]) return raw;
    if (SKILL_ALIAS_MAP.has(raw)) return SKILL_ALIAS_MAP.get(raw);
    const lower = raw.toLowerCase();
    if (lower.includes('kill') || lower.includes('attack') || lower.includes('bite') || lower.includes('slash')) return 'attack';
    if (lower.includes('protect') || lower.includes('shield') || lower.includes('heal') || lower.includes('save') || lower.includes('walk')) return 'protect';
    return 'inspect';
  }

  /**
   * Play Layer 2 Dark Fantasy skill effect on target seat (or viewport center fallback).
   * @param {string} skillType - 'attack' | 'protect' | 'inspect' | backend skillId
   * @param {string|null} sourceId - Actor playerId (reserved for future projectile/beam assets)
   * @param {string|null} targetId - Target playerId
   * @param {object} [options] - Optional { label, targetElement }
   */
  function playSkillEffect(skillType, sourceId, targetId, options = {}) {
    const key = resolveSkillEffectKey(skillType);
    const entry = SKILL_EFFECT_REGISTRY[key] || SKILL_EFFECT_REGISTRY.inspect;
    if (!options.silentSfx) {
      window.WolvesSFX?.play('sfx_skill_cast');
      if (options.characterId) {
        setTimeout(() => window.WolvesSFX?.playCharacter(options.characterId, options.team), 90);
      } else {
        const fallbackSfx = key === 'attack' ? 'sfx_wolf_claw' : key === 'protect' ? 'sfx_shield_up' : 'sfx_seer_inspect';
        setTimeout(() => window.WolvesSFX?.play(fallbackSfx), 90);
      }
    }
    if (isReducedMotion()) {
      showBanner({
        tone: key === 'attack' ? 'eliminated' : key === 'protect' ? 'peaceful' : 'inspect',
        icon: key === 'attack' ? '🩸' : key === 'protect' ? '🛡️' : '👁️',
        title: options.label || entry.label,
        subtitle: targetId ? 'Kỹ năng đã được thi triển lên mục tiêu.' : 'Kỹ năng đã được kích hoạt.',
        duration: 2600
      });
      return;
    }

    const { root } = ensureRoot();
    const targetEl =
      options.targetElement ||
      (targetId ? document.querySelector(`[data-player-id="${CSS.escape(String(targetId))}"]`) : null);
    const sourceEl =
      (sourceId ? document.querySelector(`[data-player-id="${CSS.escape(String(sourceId))}"]`) : null) ||
      document.querySelector('.dialogue-portrait-box');

    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    if (targetEl) {
      const rect = targetEl.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    }

    // Arcane trajectory beam from caster to target
    if (sourceEl && targetEl && sourceEl !== targetEl) {
      const sr = sourceEl.getBoundingClientRect();
      const sx = sr.left + sr.width / 2;
      const sy = sr.top + sr.height / 2;
      const dist = Math.hypot(x - sx, y - sy);
      if (dist > 24) {
        const angleDeg = (Math.atan2(y - sy, x - sx) * 180) / Math.PI;
        const beam = document.createElement('div');
        beam.className = `wv-skill-beam beam-${entry.type || key}`;
        beam.style.left = `${Math.round(sx)}px`;
        beam.style.top = `${Math.round(sy)}px`;
        beam.style.width = `${Math.round(dist)}px`;
        beam.style.setProperty('--beam-angle', `${angleDeg.toFixed(2)}deg`);
        beam.setAttribute('aria-hidden', 'true');
        root.appendChild(beam);
        setTimeout(() => beam.remove(), scaledMs(700));
      }
    }

    // Subtle micro-shake on attack impact
    if (key === 'attack') {
      const stage = document.querySelector('.ingame-stage-wrap') || document.getElementById('stageCanvas');
      if (stage) {
        stage.classList.remove('wv-stage-shake');
        void stage.offsetWidth;
        stage.classList.add('wv-stage-shake');
        setTimeout(() => stage.classList.remove('wv-stage-shake'), scaledMs(450));
      }
    }

    const burst = document.createElement('div');
    burst.className = `wv-skill-vfx-burst vfx-${entry.type || key}`;
    burst.style.left = `${Math.round(x)}px`;
    burst.style.top = `${Math.round(y)}px`;
    burst.setAttribute('aria-hidden', 'true');
    burst.dataset.sourceId = sourceId || '';
    burst.dataset.targetId = targetId || '';
    burst.innerHTML = `${entry.renderMarkup()}<span class="wv-skill-vfx-label">${encode(options.label || entry.label)}</span>`;

    root.appendChild(burst);
    setTimeout(() => burst.remove(), scaledMs(entry.durationMs || 1100));
  }

  // =========================================================================
  // CENTRAL EVENT DISPATCHER & STATE MACHINE
  // =========================================================================

  function notifyListeners(event) {
    for (const fn of machine.listeners) {
      try {
        fn(event, getState());
      } catch {
        // Keep dispatcher resilient if an observer throws.
      }
    }
  }

  function dispatch(event) {
    if (!event || typeof event.type !== 'string') return false;
    if (event.eventId && machine.seenEventIds.has(event.eventId)) return false;
    if (Number.isInteger(event.revision) && event.revision < machine.revision && !event.force) return false;
    if (event.eventId) machine.seenEventIds.add(event.eventId);
    if (Number.isInteger(event.revision)) machine.revision = event.revision;

    const payload = event.payload || {};
    notifyListeners(event);

    // During reconnect hydration, update state silently without replaying animations.
    if (machine.hydrating && !event.force) return true;

    switch (event.type) {
      case EVENT_CATALOG.ROLE_ASSIGNED: {
        if (payload.role) {
          showRoleReveal(payload.role, { autoFlip: true, onClose: payload.onClose });
        }
        break;
      }

      case EVENT_CATALOG.PHASE_CHANGED: {
        const nextPhase = payload.phase || payload.to || 'NIGHT_COLLECT';
        const round = payload.round || machine.round || 1;
        machine.phase = nextPhase;
        machine.round = round;
        playPhaseTransition(nextPhase, round);
        if (String(nextPhase).startsWith('DAY')) {
          if (payload.peacefulNight) {
            setTimeout(() => {
              showBanner({
                tone: 'peaceful',
                icon: '🕊️',
                title: 'Thông báo buổi sáng · Đêm bình yên',
                subtitle: 'Không có cư dân nào bị loại trong đêm qua. Mời cả làng họp thảo luận!'
              });
            }, isReducedMotion() ? 0 : 750);
          } else {
            setTimeout(() => {
              showBanner({
                tone: 'vote-open',
                icon: '🔔',
                title: `Bình minh ngày ${Number(round)} — Mở phiên họp làng`,
                subtitle: 'Cả làng thức dậy trao đổi thông tin và chuẩn bị bỏ phiếu.'
              });
            }, isReducedMotion() ? 0 : 750);
          }
        }
        break;
      }

      case EVENT_CATALOG.ACTION_ACCEPTED: {
        showBanner({
          tone: 'inspect',
          icon: '✦',
          title: 'Đã ghi nhận hành động',
          subtitle: payload.label ? `Kỹ năng "${payload.label}" đang chờ phân giải cuối lượt.` : 'Kết quả sẽ có sau khi lượt được xử lý.',
          duration: 3000
        });
        if (payload.skillType || payload.skillId) {
          playSkillEffect(payload.skillType || payload.skillId, payload.sourceId || null, payload.targetId || null, {
            label: payload.label,
            characterId: payload.characterId
          });
        }
        break;
      }

      case EVENT_CATALOG.ROLE_OBSERVED: {
        const targetLabel = payload.targetName ? `${payload.targetName} là ${payload.roleName}` : payload.roleName || 'Đã có kết quả soi riêng tư';
        showBanner({
          tone: 'inspect',
          icon: '👁️',
          title: 'Kết quả soi riêng tư',
          subtitle: targetLabel,
          duration: 5200
        });
        playSkillEffect('inspect', payload.actorId || null, payload.targetId || null, { label: 'Soi thân phận' });
        break;
      }

      case EVENT_CATALOG.VOTING_OPENED: {
        machine.votingStatus = 'OPEN';
        window.WolvesSFX?.play('sfx_vote_open');
        showBanner({
          tone: 'vote-open',
          icon: '⚖️',
          title: 'Mở phiên bỏ phiếu',
          subtitle: 'Hội đồng làng đã mở hòm phiếu. Chọn người chơi và gửi phiếu của bạn.'
        });
        break;
      }

      case EVENT_CATALOG.VOTE_INTENT_RECORDED: {
        window.WolvesSFX?.play('sfx_vote_cast');
        showBanner({
          tone: 'peaceful',
          icon: '✓',
          title: 'Đã gửi phiếu',
          subtitle: payload.targetName ? `Phiếu của bạn cho ${payload.targetName} đã được máy chủ ghi nhận.` : 'Phiếu của bạn đã được máy chủ ghi nhận.',
          duration: 2800
        });
        break;
      }

      case EVENT_CATALOG.VOTING_CANCELLED: {
        machine.votingStatus = 'CANCELLED';
        window.WolvesSFX?.play('sfx_bell_chime');
        showBanner({
          tone: 'vote-cancelled',
          icon: '🌫️',
          title: 'Phiên bỏ phiếu đã bị hủy',
          subtitle: 'Khung bỏ phiếu đã đóng lại theo hiệu ứng đặc biệt từ máy chủ.'
        });
        break;
      }

      case EVENT_CATALOG.VOTING_CLOSED_PENDING_RULES:
      case EVENT_CATALOG.VOTING_CLOSED: {
        machine.votingStatus = 'CLOSED_UNRESOLVED';
        window.WolvesSFX?.play('sfx_vote_end');
        showBanner({
          tone: 'vote-closed',
          icon: '🔒',
          title: 'Kết thúc bỏ phiếu · Đã khóa hòm phiếu',
          subtitle: 'Phiên bỏ phiếu đã kết thúc. Không có người chơi nào bị loại trong lượt này.'
        });
        break;
      }

      case EVENT_CATALOG.PLAYER_ELIMINATED: {
        const pid = payload.playerId;
        if (pid) {
          machine.eliminatedIds.add(pid);
          markSeatEliminated(pid);
          window.WolvesSFX?.play('sfx_kill_strike');
          playKilledCinematic(payload.displayName || 'Một cư dân');
          showBanner({
            tone: 'eliminated',
            icon: '☠',
            title: 'Người chơi đã bị loại',
            subtitle: `${payload.displayName || 'Một cư dân'} đã rời khỏi sân khấu.`,
            duration: 5000
          });
        } else {
          window.WolvesSFX?.play('sfx_angel_bless');
          showBanner({
            tone: 'peaceful',
            icon: '🕊️',
            title: 'Đêm bình yên',
            subtitle: 'Không có cư dân nào bị loại.'
          });
        }
        break;
      }

      case EVENT_CATALOG.MATCH_COMPLETED:
      case EVENT_CATALOG.GAME_COMPLETED: {
        machine.completed = true;
        const winnerFaction = payload.winnerFaction || (payload.players || []).find((p) => p.isWinner && p.team)?.team || null;
        if (payload.isWinner || winnerFaction) {
          window.WolvesSFX?.playVictoryMusic(winnerFaction || 'dan');
        } else {
          window.WolvesSFX?.setInGameMusic('off');
          window.WolvesSFX?.play('sfx_defeat');
        }
        showEndgameOverlay({
          isWinner: Boolean(payload.isWinner),
          title: payload.title,
          subtitle: payload.subtitle,
          players: payload.players || [],
          onReturnLobby: payload.onReturnLobby
        });
        break;
      }

      case EVENT_CATALOG.CONNECTION_CHANGED: {
        const status = payload.status;
        if (status === 'offline') {
          showBanner({
            tone: 'eliminated',
            icon: '⚡',
            title: 'Mất kết nối máy chủ',
            subtitle: 'Đang giữ nguyên trạng thái cuối. Không thao tác cho đến khi kết nối lại.',
            duration: 3800
          });
        } else if (status === 'online') {
          showBanner({
            tone: 'peaceful',
            icon: '✦',
            title: 'Đã kết nối lại & đồng bộ',
            subtitle: 'Trạng thái ván đấu được khôi phục từ snapshot máy chủ (không lặp animation cũ).',
            duration: 3200
          });
        }
        break;
      }

      default:
        break;
    }
    return true;
  }

  /**
   * Reconcile a full server game snapshot into the state machine.
   * On reconnect (isReconnect: true), hydrates silently without replaying animations.
   */
  function syncSnapshot(gameView, { isReconnect = false, myPlayerId = null, roleResolver = null, memberNameResolver = null, onReturnLobby = null } = {}) {
    if (!gameView || !gameView.gameId) return;
    const isNewGame = machine.gameId !== gameView.gameId;
    const prevPhase = machine.phase;
    const prevVotingStatus = machine.votingStatus;
    const prevCompleted = machine.completed;
    const prevEliminated = new Set(machine.eliminatedIds);

    if (isNewGame) {
      machine.gameId = gameView.gameId;
      machine.phase = gameView.phase;
      machine.round = gameView.round || 1;
      machine.revision = Number.isInteger(gameView.revision) ? gameView.revision : -1;
      machine.votingStatus = gameView.voting?.status || null;
      machine.eliminatedIds = new Set((gameView.players || []).filter((p) => p.publicReportedDead).map((p) => p.playerId));
      machine.completed = Boolean(gameView.completed);
      machine.seenEventIds.clear();
    }

    if (isReconnect) {
      machine.hydrating = true;
      machine.phase = gameView.phase;
      machine.round = gameView.round || machine.round;
      if (Number.isInteger(gameView.revision)) machine.revision = gameView.revision;
      machine.votingStatus = gameView.voting?.status || null;
      machine.eliminatedIds = new Set((gameView.players || []).filter((p) => p.publicReportedDead).map((p) => p.playerId));
      machine.completed = Boolean(gameView.completed);
      machine.hydrating = false;
      return;
    }

    // 1. Role Reveal Modal — once per match on initial entry (not on reconnect)
    if (isNewGame && !gameView.completed && machine.roleRevealedForGameId !== gameView.gameId) {
      const me = (gameView.players || []).find((p) => p.playerId === myPlayerId)?.self;
      if (me && typeof roleResolver === 'function') {
        const role = roleResolver(me.currentCharacterId);
        if (role) {
          machine.roleRevealedForGameId = gameView.gameId;
          dispatch({
            type: EVENT_CATALOG.ROLE_ASSIGNED,
            audience: 'PLAYER_PRIVATE',
            revision: gameView.revision,
            payload: { role }
          });
        }
      }
    }

    // 2. Newly publicly reported deaths (only when server marks publicReportedDead)
    const newlyDead = (gameView.players || []).filter((p) => p.publicReportedDead && !prevEliminated.has(p.playerId));
    for (const deadPlayer of newlyDead) {
      const displayName = typeof memberNameResolver === 'function' ? memberNameResolver(deadPlayer.playerId) : 'Một cư dân';
      dispatch({
        type: EVENT_CATALOG.PLAYER_ELIMINATED,
        audience: 'ROOM_PUBLIC',
        revision: gameView.revision,
        payload: { playerId: deadPlayer.playerId, displayName }
      });
    }

    // 3. Phase change (Night <-> Day)
    if (!isNewGame && prevPhase && gameView.phase !== prevPhase) {
      const enteredDayFromNight = String(prevPhase).startsWith('NIGHT') && String(gameView.phase).startsWith('DAY');
      dispatch({
        type: EVENT_CATALOG.PHASE_CHANGED,
        audience: 'ROOM_PUBLIC',
        revision: gameView.revision,
        payload: {
          from: prevPhase,
          phase: gameView.phase,
          round: gameView.round,
          peacefulNight: enteredDayFromNight && newlyDead.length === 0
        }
      });
    }

    // 4. Voting state transitions
    const nextVotingStatus = gameView.voting?.status || (gameView.phase === 'DAY_VOTE_COLLECT' ? 'OPEN' : null);
    if (!isNewGame && nextVotingStatus !== prevVotingStatus) {
      if (nextVotingStatus === 'OPEN') {
        dispatch({ type: EVENT_CATALOG.VOTING_OPENED, audience: 'ROOM_PUBLIC', revision: gameView.revision, payload: {} });
      } else if (nextVotingStatus === 'CANCELLED') {
        dispatch({ type: EVENT_CATALOG.VOTING_CANCELLED, audience: 'ROOM_PUBLIC', revision: gameView.revision, payload: {} });
      } else if (nextVotingStatus === 'CLOSED_UNRESOLVED') {
        dispatch({ type: EVENT_CATALOG.VOTING_CLOSED_PENDING_RULES, audience: 'ROOM_PUBLIC', revision: gameView.revision, payload: {} });
      }
    }
    machine.votingStatus = nextVotingStatus;

    // 5. Match completed transition
    if (gameView.completed && (!prevCompleted || isNewGame)) {
      const winnerIds = Array.isArray(gameView.winnerIds) ? gameView.winnerIds : [];
      const isWinner = Boolean(myPlayerId && winnerIds.includes(myPlayerId));
      const playersSummary = (gameView.players || []).map((p) => {
        const revealedId = p.revealedCharacterId ?? p.self?.currentCharacterId ?? null;
        const roleObj = revealedId && typeof roleResolver === 'function' ? roleResolver(revealedId) : null;
        return {
          playerId: p.playerId,
          displayName: typeof memberNameResolver === 'function' ? memberNameResolver(p.playerId) : 'Cư dân',
          isWinner: winnerIds.includes(p.playerId),
          isDead: Boolean(p.publicReportedDead),
          characterId: revealedId,
          team: roleObj?.team || null,
          roleName: roleObj?.name || 'Vai bí mật',
          teamName: roleObj?.teamName || '',
          portrait: revealedId ? `assets/portraits/${revealedId}.svg` : 'assets/redhood.png'
        };
      });
      dispatch({
        type: EVENT_CATALOG.MATCH_COMPLETED,
        audience: 'ROOM_PUBLIC',
        revision: gameView.revision,
        payload: {
          isWinner,
          title: isWinner ? 'CHIẾN THẮNG' : 'VÁN ĐẤU ĐÃ KẾT THÚC',
          subtitle: isWinner ? 'Bạn đã chiến thắng!' : 'Ván đấu đã có người chiến thắng được máy chủ xác nhận.',
          players: playersSummary,
          onReturnLobby
        }
      });
    }

    machine.phase = gameView.phase;
    machine.round = gameView.round || machine.round;
    if (Number.isInteger(gameView.revision)) machine.revision = gameView.revision;
    machine.completed = Boolean(gameView.completed);
  }

  function reset() {
    machine.gameId = null;
    machine.phase = null;
    machine.round = 0;
    machine.revision = -1;
    machine.votingStatus = null;
    machine.eliminatedIds.clear();
    machine.completed = false;
    machine.roleRevealedForGameId = null;
    machine.seenEventIds.clear();
    machine.hydrating = false;
    const root = document.getElementById('wv-animator-root');
    if (root) {
      root.querySelectorAll('.wv-modal-backdrop, .wv-phase-overlay, .wv-skill-vfx-burst').forEach((el) => el.remove());
    }
  }

  function getState() {
    return {
      gameId: machine.gameId,
      phase: machine.phase,
      round: machine.round,
      revision: machine.revision,
      votingStatus: machine.votingStatus,
      eliminatedIds: [...machine.eliminatedIds],
      completed: machine.completed,
      reducedMotion: isReducedMotion(),
      speedMultiplier: machine.speedMultiplier
    };
  }

  function subscribe(listener) {
    if (typeof listener !== 'function') return () => {};
    machine.listeners.add(listener);
    return () => machine.listeners.delete(listener);
  }

  window.WolvesAnimator = Object.freeze({
    EVENT_CATALOG,
    SKILL_EFFECT_REGISTRY,
    dispatch,
    syncSnapshot,
    playPhaseTransition,
    showRoleReveal,
    highlightTarget,
    showBanner,
    markSeatEliminated,
    playKilledCinematic,
    showEndgameOverlay,
    playSkillEffect,
    registerSkillEffect,
    setSpeed,
    setReducedMotion,
    subscribe,
    getState,
    reset
  });
})();
