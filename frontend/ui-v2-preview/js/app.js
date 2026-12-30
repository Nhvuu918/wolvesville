/* ==========================================================================
   Wolvesville UI V2 Preview — Application Controller
   Standalone client-side controller: zero API/WS calls, full keyboard support.
   ========================================================================== */

import { MOCK_ROLES, SCENARIOS, buildSeats } from './mock-data.js';
import {
  createInitialState,
  pushDedupToast,
  clearToast,
  clearToastTimerOnly,
  setScenario,
  toggleSeat,
  currentShortTime,
} from './state.js';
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
  if (state.route === 'lobby') {
    backdropImg.style.filter = 'blur(3px) brightness(0.62)';
  } else {
    backdropImg.style.filter = 'none';
  }
}

/* Position 8 seats around an ellipse without overlapping the center medallion */
function updateSeatGeometry() {
  const arena = document.getElementById('councilArena');
  if (!arena) return;
  const slots = arena.querySelectorAll('.seat-slot');
  if (!slots.length) return;

  if (window.innerWidth <= 760) {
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

function render() {
  const prevSeatId = document.activeElement?.getAttribute?.('data-seat-id') || null;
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

  if (prevSeatId && !state.activeSheet) {
    const restored = document.querySelector(`[data-seat-id="${prevSeatId}"]`);
    restored?.focus();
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
  state.activeSheet = null;
  render();
  if (state.lastFocusSelector) {
    document.querySelector(state.lastFocusSelector)?.focus();
    state.lastFocusSelector = null;
  }
}

/* URL hash param helper for deterministic QA screenshots */
function applyHashPreset() {
  const hash = window.location.hash.replace(/^#/, '');
  if (!hash) return;
  const params = new URLSearchParams(hash);
  const view = params.get('view');
  const scenario = params.get('scenario');
  const sheet = params.get('sheet');
  const role = params.get('role');
  const long = params.get('long');
  const bar = params.get('bar');

  clearToastTimerOnly();
  state.roleKey = role && MOCK_ROLES[role] ? role : 'bell';
  state.longLabels = long === '1';
  state.previewBarOpen = bar !== '0';
  state.activeSheet = sheet || null;
  state.activeToast = params.get('toast') === '1'
    ? {
        key: 'sync-demo',
        tone: 'brass',
        text: 'Máy chủ đã đồng bộ trạng thái vòng chơi (đã gộp).',
        count: 3,
      }
    : null;

  if (view === 'lobby') state.route = 'lobby';
  if (view === 'landing') state.route = 'landing';
  if (view === 'match' || scenario) {
    state.route = 'match';
    if (scenario && SCENARIOS[scenario]) {
      setScenario(state, scenario);
    }
  }
}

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
      pushDedupToast(state, { key: 'room-enter', tone: 'moon', text: 'Đã vào phòng mô phỏng (dữ liệu giả lập).' }, render);
      break;
    case 'create-room-mock':
      setScenario(state, 'night-select');
      pushDedupToast(state, { key: 'room-create', tone: 'brass', text: 'Đã mở phòng xem thử UI V2 (chưa tạo trên server).' }, render);
      break;
    case 'set-scenario': {
      const scId = target.getAttribute('data-scenario');
      setScenario(state, scId);
      state.activeSheet = null;
      render();
      break;
    }
    case 'cycle-role': {
      const keys = Object.keys(MOCK_ROLES);
      const next = keys[(keys.indexOf(state.roleKey) + 1) % keys.length];
      state.roleKey = next;
      pushDedupToast(state, { key: 'role-swap', tone: 'moon', text: `Đang xem thử thẻ vai: ${MOCK_ROLES[next].name}` }, render);
      break;
    }
    case 'toggle-long-labels':
      state.longLabels = !state.longLabels;
      render();
      break;
    case 'toggle-motion':
      state.reducedMotion = !state.reducedMotion;
      pushDedupToast(
        state,
        {
          key: 'motion-pref',
          tone: 'moon',
          text: state.reducedMotion ? 'Đã bật chế độ giảm chuyển động.' : 'Đã bật lại chuyển động dịu.',
        },
        render,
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
      // Preserve keyboard focus on the clicked seat button
      const btn = document.querySelector(`[data-seat-id="${seatId}"]`);
      btn?.focus();
      break;
    }
    case 'clear-selection':
      state.selectedSeatIds = [];
      render();
      break;
    case 'confirm-action': {
      const sc = SCENARIOS[state.scenarioId];
      if (!sc) break;
      state.confirmedByScenario[sc.id] = true;
      const chosenNames = buildSeats(false)
        .filter((s) => state.selectedSeatIds.includes(s.id))
        .map((s) => `Ghế ${s.seatNo}`)
        .join(', ');
      state.events.unshift({
        id: `e-${Date.now()}`,
        phase: sc.roundLabel,
        time: currentShortTime(),
        tone: 'brass',
        title: sc.isModerator ? 'Đã xác nhận chuyển pha (mô phỏng)' : 'Máy chủ đã tiếp nhận yêu cầu',
        detail: sc.isModerator
          ? 'Chỉ ghi nhận lệnh điều phối tổng hợp.'
          : chosenNames
            ? `Đã ghi nhận lựa chọn giả lập (${chosenNames}). Chờ kết quả lượt.`
            : 'Đã ghi nhận trạng thái chờ.',
      });
      pushDedupToast(
        state,
        { key: `confirm-${sc.id}`, tone: 'success', text: 'Đã tiếp nhận yêu cầu (giả lập).' },
        render,
      );
      break;
    }
    case 'fire-dup-toast':
      pushDedupToast(
        state,
        { key: 'sync-demo', tone: 'brass', text: 'Thông báo đồng bộ lặp lại đã được gom nhóm' },
        render,
      );
      break;
    case 'dismiss-toast':
      clearToast(state, render);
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
      pushDedupToast(state, { key: 'code-empty', tone: 'danger', text: 'Vui lòng nhập mã phòng mẫu (vd: TRANG-04).' }, render);
      return;
    }
    setScenario(state, 'night-select');
    pushDedupToast(state, { key: 'code-join', tone: 'moon', text: `Đã mở xem thử mã phòng ${val}.` }, render);
  }

  if (kind === 'chat') {
    const input = form.querySelector('input[name="message"]');
    const text = (input?.value || '').trim();
    if (!text) return;
    state.messages.push({
      id: `m-${Date.now()}`,
      author: 'Minh Anh (Bạn)',
      seatNo: 3,
      time: currentShortTime(),
      text,
      isSystem: false,
    });
    render();
    const body = document.querySelector('.feed-body');
    if (body) body.scrollTop = body.scrollHeight;
  }
});

/* Keyboard support: Escape closes sheets/toast, Arrow keys cycle valid seats */
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (state.activeSheet) {
      event.preventDefault();
      closeSheet();
    } else if (state.activeToast) {
      clearToast(state, render);
    }
    return;
  }

  if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(event.key)) {
    const active = document.activeElement;
    if (!active || !active.classList.contains('seat-card')) return;
    const enabled = Array.from(document.querySelectorAll('.seat-card:not(:disabled)'));
    if (enabled.length < 2) return;
    event.preventDefault();
    const idx = enabled.indexOf(active);
    const delta = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1;
    const next = enabled[(idx + delta + enabled.length) % enabled.length];
    next?.focus();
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
