/* ==========================================================================
   Wolvesville UI V2 Preview — Client-Side Synthetic View Store
   Zero network persistence, zero backend calls, purely declarative state.
   ========================================================================== */

import {
  SCENARIOS,
  INITIAL_MESSAGES,
  INITIAL_EVENTS,
  INITIAL_ALERTS,
} from './mock-data.js';

export function createInitialState() {
  return {
    route: 'landing',           // 'landing' | 'lobby' | 'match'
    scenarioId: 'night-select', // key of SCENARIOS
    roleKey: 'bell',            // 'bell' | 'oracle' | 'wolf'
    longLabels: false,
    reducedMotion: false,
    soundMuted: true,
    previewBarOpen: true,
    activeFeedTab: 'chat',      // 'chat' | 'events'
    selectedSeatIds: [...SCENARIOS['night-select'].defaultSelected],
    confirmedByScenario: {},    // { [scenarioId]: boolean }
    messages: [...INITIAL_MESSAGES],
    events: [...INITIAL_EVENTS],
    alerts: [...INITIAL_ALERTS],
    unreadAlerts: INITIAL_ALERTS.length,
    activeToast: null,          // single non-occluding pill { key, tone, text, count }
    activeSheet: null,          // null | 'role' | 'chat' | 'events' | 'alerts' | 'preview'
    roomCodeInput: '',
    lastFocusSelector: null,
  };
}

let toastTimer = null;

export function pushDedupToast(state, { key, tone = 'brass', text }, onUpdate) {
  // Update alert history (dedup by key)
  const existingAlert = state.alerts.find((a) => a.key === key);
  if (existingAlert) {
    existingAlert.count += 1;
    existingAlert.time = currentShortTime();
  } else {
    state.alerts.unshift({
      id: `a-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
      key,
      tone,
      title: text,
      detail: 'Sự kiện giả lập đã được gom nhóm để không che khuất nút hành động.',
      count: 1,
      time: currentShortTime(),
    });
    if (state.alerts.length > 20) state.alerts.pop();
  }
  state.unreadAlerts += 1;

  // Update the SINGLE visible toast slot (never stack multiple toasts)
  if (state.activeToast && state.activeToast.key === key) {
    state.activeToast.count += 1;
  } else {
    state.activeToast = { key, tone, text, count: existingAlert ? existingAlert.count : 1 };
  }

  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    state.activeToast = null;
    onUpdate();
  }, 4200);

  onUpdate();
}

export function clearToast(state, onUpdate) {
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }
  state.activeToast = null;
  if (onUpdate) onUpdate();
}

export function clearToastTimerOnly() {
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }
}

export function setScenario(state, scenarioId) {
  const sc = SCENARIOS[scenarioId];
  if (!sc) return;
  state.scenarioId = scenarioId;
  state.selectedSeatIds = [...(sc.defaultSelected || [])];
  if (sc.id === 'day-discuss' || sc.id === 'day-vote') {
    state.activeFeedTab = 'chat';
  } else if (sc.id === 'night-waiting' || sc.id === 'moderator') {
    state.activeFeedTab = 'events';
  }
  // Automatically show match route when selecting a scenario
  state.route = 'match';
}

export function toggleSeat(state, seatId) {
  const sc = SCENARIOS[state.scenarioId];
  if (!sc || !sc.canAct || state.confirmedByScenario[sc.id]) return;
  if (!sc.selectableIds.includes(seatId)) return;

  const idx = state.selectedSeatIds.indexOf(seatId);
  if (idx >= 0) {
    state.selectedSeatIds.splice(idx, 1);
    return;
  }
  if (sc.maxTargets === 1) {
    state.selectedSeatIds = [seatId];
    return;
  }
  if (state.selectedSeatIds.length < sc.maxTargets) {
    state.selectedSeatIds.push(seatId);
  } else {
    // Rotate oldest selection for smooth UX
    state.selectedSeatIds.shift();
    state.selectedSeatIds.push(seatId);
  }
}

export function currentShortTime() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
