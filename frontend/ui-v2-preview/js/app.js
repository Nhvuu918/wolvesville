/* ==========================================================================
   Wolvesville UI V2 Preview — Application Controller (WV-UI-001R)
   Preserves:
     - Private receipt isolation across viewer/scenario switches
     - Keyboard arrow nav between valid seats
     - Chat draft text & focus/caret restoration across re-renders
     - Accessible dialog focus trap & return on Escape/backdrop close
   Zero API/WS calls (CSP connect-src 'none').
   ========================================================================== */

import { MOCK_VIEWERS, MOCK_ROLES, SCENARIOS, VALID_ROSTER_SIZES, buildSeats } from './mock-data.js';
import {
  createInitialState,
  getSelectedSeatIds,
  setSelectedSeatIds,
  isScopeConfirmed,
  addViewerPrivateReceipt,
  pushDedupToast,
  clearToast,
  clearToastTimerOnly,
  switchViewer,
  setScenario,
  setRosterSize,
  toggleSeat,
  currentShortTime,
} from './state.js';

const ALLOWED_SHEETS = new Set(['role', 'chat', 'events', 'private', 'alerts', 'preview']);
import {
  getBackdropSrc,
  renderMotes,
  renderLanding,
  renderLobby,
  renderMatch,
  renderSheet,
  renderToast,
} from './renderers.js';

const state = createInitialState();

const appEl = document.getElementById('wvApp');
const backdropImg = document.getElementById('wvBackdropImg');
const motesSlot = document.getElementById('wvMotesSlot');
const toastSlot = document.getElementById('wvToastSlot');
const sheetSlot = document.getElementById('wvSheetSlot');

motesSlot.innerHTML = renderMotes();

function applyThemeAttributes() {
  const sc = SCENARIOS[state.scenarioId] || SCENARIOS['night-select'];
  const theme = state.route === 'match' ? sc.phaseTheme : 'night';
  document.documentElement.setAttribute('data-phase-theme', theme);
  document.documentElement.setAttribute('data-reduced-motion', String(state.reducedMotion));

  const nextSrc = getBackdropSrc(state);
  if (backdropImg.getAttribute('src') !== nextSrc) {
    backdropImg.setAttribute('src', nextSrc);
  }
  backdropImg.style.filter = state.route === 'lobby' ? 'blur(3px) brightness(0.62)' : 'none';
}

/* Position 4–8 seats around ellipse; switch to responsive grid for 12 seats or mobile */
function updateSeatGeometry() {
  const arena = document.getElementById('councilArena');
  if (!arena) return;
  const slots = arena.querySelectorAll('.seat-slot');
  if (!slots.length) return;

  if (window.innerWidth <= 760 || arena.classList.contains('is-grid-mode')) {
    slots.forEach((slot) => {
      slot.style.removeProperty('--seat-x');
      slot.style.removeProperty('--seat-y');
    });
    return;
  }

  const w = arena.clientWidth || 720;
  const slotWidth = window.innerWidth <= 1120 ? 124 : 138;
  const maxRx = Math.max(210, (w - slotWidth - 20) / 2);
  const rx = Math.min(284, maxRx);
  const ry = window.innerWidth <= 1120 ? 186 : 212;
  const total = slots.length;

  slots.forEach((slot, i) => {
    const angle = (-Math.PI / 2) + (i * Math.PI * 2) / total;
    const x = Math.round(Math.cos(angle) * rx);
    const y = Math.round(Math.sin(angle) * ry);
    slot.style.setProperty('--seat-x', `${x}px`);
    slot.style.setProperty('--seat-y', `${y}px`);
  });
}

function captureFocusSnapshot() {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  if (el.getAttribute('data-chat-input') === 'true') {
    return {
      kind: 'chat-input',
      id: el.id,
      selStart: el.selectionStart ?? el.value.length,
      selEnd: el.selectionEnd ?? el.value.length,
    };
  }
  const seatId = el.getAttribute('data-seat-id');
  if (seatId) return { kind: 'seat', seatId };
  const feedTab = el.getAttribute('data-tab');
  if (feedTab && el.getAttribute('role') === 'tab') return { kind: 'feed-tab', tab: feedTab };
  return null;
}

function restoreFocusSnapshot(snap) {
  if (!snap || state.activeSheet) return;
  if (snap.kind === 'chat-input' && snap.id) {
    const next = document.getElementById(snap.id);
    if (next) {
      next.focus();
      try { next.setSelectionRange(snap.selStart, snap.selEnd); } catch {}
    }
  } else if (snap.kind === 'seat' && snap.seatId) {
    const next = document.querySelector(`[data-seat-id="${snap.seatId}"]`);
    if (next && !next.disabled) next.focus();
  } else if (snap.kind === 'feed-tab' && snap.tab) {
    document.getElementById(`feedTab-${snap.tab}`)?.focus();
  }
}

/* Preserve open sheet cleanly when only toast changes (avoids flicker / losing focus) */
function renderToastOnly() {
  toastSlot.innerHTML = renderToast(state);
}

function render() {
  const focusSnap = captureFocusSnapshot();
  applyThemeAttributes();

  if (state.route === 'landing') {
    appEl.innerHTML = renderLanding(state);
  } else if (state.route === 'lobby') {
    appEl.innerHTML = renderLobby(state);
  } else {
    appEl.innerHTML = renderMatch(state);
    updateSeatGeometry();
  }

  toastSlot.innerHTML = renderToast(state);
  sheetSlot.innerHTML = renderSheet(state);
  restoreFocusSnapshot(focusSnap);
}

function renderAfterToastUpdate() {
  // Update toast pill and alert badge count without blowing away active chat draft/focus or open sheets
  renderToastOnly();
  const badgeBtn = document.querySelector('[data-action="open-sheet"][data-sheet="alerts"]');
  if (badgeBtn) {
    let badge = badgeBtn.querySelector('.icon-badge');
    if (state.unreadAlerts > 0) {
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'icon-badge';
        badgeBtn.appendChild(badge);
      }
      badge.textContent = String(Math.min(state.unreadAlerts, 99));
    } else if (badge) {
      badge.remove();
    }
    badgeBtn.setAttribute('aria-label', `Mở hộp thông báo (${state.unreadAlerts} mới)`);
  }
}

function openSheet(sheetName, triggerEl) {
  state.lastFocusSelector = triggerEl?.getAttribute('data-sheet')
    ? `[data-action="open-sheet"][data-sheet="${triggerEl.getAttribute('data-sheet')}"]`
    : null;
  state.activeSheet = sheetName;
  if (sheetName === 'alerts') state.unreadAlerts = 0;
  render();
  const closeBtn = sheetSlot.querySelector('[data-action="close-sheet"]');
  closeBtn?.focus();
}

function closeSheet() {
  if (!state.activeSheet) return;
  const restoreSel = state.lastFocusSelector;
  state.activeSheet = null;
  state.lastFocusSelector = null;
  render();
  if (restoreSel) {
    // Prefer visible trigger (e.g. mobile bottom bar vs topbar)
    const candidates = Array.from(document.querySelectorAll(restoreSel));
    const visible = candidates.find((el) => el.offsetParent !== null) || candidates[0];
    visible?.focus();
  }
}

/* URL hash param helper for deterministic QA testing & screenshots */
function applyHashPreset() {
  const hash = window.location.hash.replace(/^#/, '');
  if (!hash) return;
  const params = new URLSearchParams(hash);
  const view = params.get('view');
  const scenario = params.get('scenario');
  const sheet = params.get('sheet');
  const role = params.get('role');
  const viewer = params.get('viewer');
  const roster = params.get('roster');
  const deadline = params.get('deadline');
  const modReady = params.get('modReady');
  const long = params.get('long');
  const bar = params.get('bar');
  const tab = params.get('tab');

  clearToastTimerOnly();
  state.longLabels = long === '1';
  state.previewBarOpen = bar !== '0';
  state.showOptionalDeadline = deadline === '1';
  state.moderatorAllReceived = modReady !== '0';
  state.activeSheet = sheet && ALLOWED_SHEETS.has(sheet) ? sheet : null;
  state.activeToast = params.get('toast') === '1'
    ? {
        key: 'sync-demo',
        tone: 'brass',
        text: 'Thông báo đồng bộ vòng chơi (đã gom nhóm).',
        count: 3,
      }
    : null;

  if (roster) setRosterSize(state, roster);
  if (viewer && MOCK_VIEWERS[viewer]) switchViewer(state, viewer);
  if (role && MOCK_ROLES[role]) state.roleKey = role;

  if (view === 'lobby') state.route = 'lobby';
  if (view === 'landing') state.route = 'landing';
  if (view === 'match' || scenario) {
    state.route = 'match';
    if (scenario && SCENARIOS[scenario]) {
      setScenario(state, scenario);
      // Only apply viewer override when scenario is NOT strictly coordinator mode
      if (!SCENARIOS[scenario].isModerator && viewer && MOCK_VIEWERS[viewer]) {
        switchViewer(state, viewer);
      }
    }
  }
  if (tab && ['chat', 'events', 'private'].includes(tab)) {
    state.activeFeedTab = tab;
  }
}

/* Preserve chat draft live without full re-render */
document.addEventListener('input', (event) => {
  if (event.target.getAttribute('data-chat-input') === 'true') {
    state.chatDraft = event.target.value;
  }
});

/* Global click delegation */
document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]');
  if (!target) return;

  const action = target.getAttribute('data-action');
  if (action === 'close-sheet-backdrop' && event.target !== target) return;

  switch (action) {
    case 'go-landing':
      event.preventDefault();
      state.route = 'landing';
      state.activeSheet = null;
      render();
      break;
    case 'go-lobby':
      state.route = 'lobby';
      state.activeSheet = null;
      render();
      break;
    case 'enter-match-demo':
      setScenario(state, state.scenarioId || 'night-select');
      state.activeSheet = null;
      render();
      break;
    case 'open-room':
      setScenario(state, 'night-select');
      pushDedupToast(state, { key: 'room-enter', tone: 'moon', text: 'Đã mở phòng fixture minh họa (chưa gọi API).' }, renderAfterToastUpdate);
      render();
      break;
    case 'create-room-mock':
      setScenario(state, 'night-select');
      pushDedupToast(state, { key: 'room-create', tone: 'brass', text: 'Đang xem thử sân khấu V2 (fixture).' }, renderAfterToastUpdate);
      render();
      break;
    case 'set-scenario': {
      const scId = target.getAttribute('data-scenario');
      setScenario(state, scId);
      state.activeSheet = null;
      render();
      break;
    }
    case 'cycle-viewer': {
      const keys = Object.keys(MOCK_VIEWERS);
      const next = keys[(keys.indexOf(state.viewerKey) + 1) % keys.length];
      switchViewer(state, next);
      render();
      pushDedupToast(
        state,
        { key: 'viewer-swap', tone: 'moon', text: `Chuyển ngữ cảnh xem: ${MOCK_VIEWERS[next].shortName}` },
        renderAfterToastUpdate,
      );
      break;
    }
    case 'cycle-roster': {
      const next = VALID_ROSTER_SIZES[(VALID_ROSTER_SIZES.indexOf(state.rosterSize) + 1) % VALID_ROSTER_SIZES.length];
      setRosterSize(state, next);
      render();
      break;
    }
    case 'set-roster-size':
      setRosterSize(state, target.getAttribute('data-size'));
      render();
      break;
    case 'toggle-deadline-fixture':
      state.showOptionalDeadline = !state.showOptionalDeadline;
      render();
      break;
    case 'toggle-moderator-ready':
      state.moderatorAllReceived = !state.moderatorAllReceived;
      render();
      break;
    case 'toggle-long-labels':
      state.longLabels = !state.longLabels;
      render();
      break;
    case 'toggle-motion':
      state.reducedMotion = !state.reducedMotion;
      render();
      pushDedupToast(
        state,
        {
          key: 'motion-pref',
          tone: 'moon',
          text: state.reducedMotion ? 'Đã bật giảm chuyển động.' : 'Đã bật lại chuyển động dịu.',
        },
        renderAfterToastUpdate,
      );
      break;
    case 'toggle-preview-bar':
      state.previewBarOpen = !state.previewBarOpen;
      render();
      break;
    case 'set-feed-tab':
      state.activeFeedTab = target.getAttribute('data-tab') || 'chat';
      render();
      break;
    case 'toggle-seat': {
      const seatId = target.getAttribute('data-seat-id');
      toggleSeat(state, seatId);
      render();
      document.querySelector(`[data-seat-id="${seatId}"]`)?.focus();
      break;
    }
    case 'clear-selection':
      setSelectedSeatIds(state, []);
      render();
      break;
    case 'confirm-action': {
      const sc = SCENARIOS[state.scenarioId];
      if (!sc || !sc.canAct || isScopeConfirmed(state)) break;
      const scopeKey = `${state.viewerId}:${sc.gameId}:${sc.phaseTiming?.phaseId || sc.id}`;

      if (sc.isModerator) {
        if (!state.moderatorAllReceived) break;
        state.confirmedByScope[scopeKey] = true;
        // Coordinator only logs public phase transition notice — NEVER private action targets!
        state.publicJournal.unshift({
          id: `pub-${Date.now()}`,
          type: 'PHASE',
          phase: sc.roundLabel,
          time: currentShortTime(),
          tone: 'brass',
          title: 'Lệnh điều phối đã gửi (mô phỏng)',
          detail: `Lệnh ${sc.moderatorProgress?.command || 'advance-night'} (ROOM_PUBLIC). Không kèm dữ liệu hành động riêng.`,
        });
        render();
        pushDedupToast(state, { key: 'mod-confirm', tone: 'success', text: 'Đã gửi lệnh chuyển pha mô phỏng.' }, renderAfterToastUpdate);
        break;
      }

      const viewer = MOCK_VIEWERS[state.viewerKey];
      if (viewer?.isCoordinator) break;
      const selectedIds = getSelectedSeatIds(state);
      if (selectedIds.length < sc.minTargets || selectedIds.length > sc.maxTargets) break;
      state.confirmedByScope[scopeKey] = true;

      // CRITICAL PRIVACY BOUNDARY: selected targets go ONLY to PLAYER_PRIVATE receipt for this viewer!
      const chosenSeats = buildSeats({
        longLabels: false,
        rosterSize: state.rosterSize,
        viewerId: state.viewerId,
      }).filter((s) => selectedIds.includes(s.id));

      const chosenLabel = chosenSeats.map((s) => `Ghế ${s.seatNo} (${s.name})`).join(', ');
      addViewerPrivateReceipt(state, {
        id: `priv-${Date.now()}`,
        round: sc.round,
        phaseLabel: sc.roundLabel,
        status: 'RECORDED',
        title: sc.id === 'day-vote' ? 'Biên nhận phiếu biểu quyết (riêng)' : 'Biên nhận hành động riêng',
        detail: chosenLabel
          ? `Chỉ bạn thấy: đã ghi nhận lựa chọn ${chosenLabel}.`
          : 'Đã ghi nhận xác nhận riêng của bạn.',
      });

      // Switch viewer feed to Private Receipts so user sees their receipt without touching Public Journal
      state.activeFeedTab = 'private';
      render();
      pushDedupToast(
        state,
        { key: `confirm-${sc.id}`, scope: state.viewerId, tone: 'success', text: 'Đã lưu biên nhận riêng của bạn (PLAYER_PRIVATE).' },
        renderAfterToastUpdate,
      );
      break;
    }
    case 'fire-dup-toast':
      pushDedupToast(
        state,
        { key: 'sync-demo', tone: 'brass', text: 'Thông báo lặp lại đã được gom nhóm' },
        renderAfterToastUpdate,
      );
      break;
    case 'dismiss-toast':
      clearToast(state, renderAfterToastUpdate);
      break;
    case 'open-sheet':
      openSheet(target.getAttribute('data-sheet'), target);
      break;
    case 'close-sheet':
    case 'close-sheet-backdrop':
      closeSheet();
      break;
    default:
      break;
  }
});

/* Form submissions (synthetic only) */
document.addEventListener('submit', (event) => {
  const form = event.target;
  const kind = form.getAttribute('data-form');
  if (!kind) return;
  event.preventDefault();

  if (kind === 'join-code') {
    const val = (form.querySelector('input[name="roomCode"]')?.value || '').trim().toUpperCase();
    state.roomCodeInput = val;
    if (!val) {
      pushDedupToast(state, { key: 'code-empty', tone: 'danger', text: 'Vui lòng nhập mã phòng mẫu (vd: DEMO-01).' }, renderAfterToastUpdate);
      return;
    }
    setScenario(state, 'night-select');
    render();
    pushDedupToast(state, { key: 'code-join', tone: 'moon', text: `Đã mở fixture mã ${val}.` }, renderAfterToastUpdate);
  }

  if (kind === 'chat') {
    const sc = SCENARIOS[state.scenarioId];
    if (!sc?.publicChat?.enabled || !sc.publicChat.canSend || sc.publicChat.muted) return;
    const text = (state.chatDraft || '').trim();
    if (!text) return;
    const inSheet = !!form.closest('[data-sheet-panel]');
    const viewer = MOCK_VIEWERS[state.viewerKey] || MOCK_VIEWERS.viewerA;
    state.messages.push({
      id: `m-${Date.now()}`,
      author: `${viewer.name} (Bạn)`,
      seatNo: viewer.isCoordinator ? 0 : (viewer.seatId ? Number(viewer.seatId.slice(1)) : 0),
      time: currentShortTime(),
      text,
      isSystem: false,
    });
    state.chatDraft = '';
    render();
    const root = inSheet ? sheetSlot : appEl;
    root.querySelector('[data-chat-input="true"]')?.focus();
    const body = root.querySelector('.feed-body');
    if (body) body.scrollTop = body.scrollHeight;
  }
});

/* Keyboard support: Escape closes dialog/toast, Tab traps focus in dialog, Arrows cycle seats */
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (state.activeSheet) {
      event.preventDefault();
      closeSheet();
    } else if (state.activeToast) {
      clearToast(state, renderAfterToastUpdate);
    }
    return;
  }

  if (event.key === 'Tab' && state.activeSheet) {
    const panel = sheetSlot.querySelector('[data-sheet-panel]');
    if (!panel) return;
    const focusable = Array.from(
      panel.querySelectorAll('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, [tabindex]:not([tabindex="-1"])'),
    ).filter((el) => el.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!panel.contains(document.activeElement)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    } else if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
    return;
  }

  if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
    const active = document.activeElement;
    if (!active) return;

    if (active.getAttribute('role') === 'tab') {
      const tabs = Array.from(document.querySelectorAll('[role="tablist"] [role="tab"]'));
      if (tabs.length < 2) return;
      const idx = tabs.indexOf(active);
      if (idx < 0) return;
      let nextIdx = idx;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIdx = (idx + 1) % tabs.length;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIdx = (idx - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') nextIdx = 0;
      else if (event.key === 'End') nextIdx = tabs.length - 1;
      else return;
      event.preventDefault();
      const nextTab = tabs[nextIdx];
      state.activeFeedTab = nextTab.getAttribute('data-tab') || 'chat';
      render();
      document.getElementById(`feedTab-${state.activeFeedTab}`)?.focus();
      return;
    }

    if (!active.classList.contains('seat-card') || event.key === 'Home' || event.key === 'End') return;
    const enabled = Array.from(document.querySelectorAll('.seat-card:not(:disabled)'));
    if (enabled.length < 2) return;
    event.preventDefault();
    const idx = enabled.indexOf(active);
    const delta = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1;
    enabled[(idx + delta + enabled.length) % enabled.length]?.focus();
  }
});

window.addEventListener('resize', () => {
  if (state.route === 'match') updateSeatGeometry();
});

window.addEventListener('hashchange', () => {
  applyHashPreset();
  render();
});

applyHashPreset();
render();
