/* ==========================================================================
   Wolvesville UI V2 Preview — Scoped Client-Side View Store
   Strictly separates ROOM_PUBLIC journal from PLAYER_PRIVATE receipts.
   Private receipts and selected targets are scoped by viewerId:gameId:phaseId
   and cleared / hidden when switching viewer or scenario context.
   ========================================================================== */

import {
  MOCK_VIEWERS,
  SCENARIOS,
  INITIAL_MESSAGES,
  INITIAL_PUBLIC_JOURNAL,
  INITIAL_PRIVATE_RECEIPTS,
  INITIAL_ALERTS,
  VALID_ROSTER_SIZES,
} from './mock-data.js';

export function makeScopeKey(state) {
  const sc = SCENARIOS[state.scenarioId] || SCENARIOS['night-select'];
  return `${state.viewerId}:${sc.gameId}:${sc.phaseTiming?.phaseId || sc.id}`;
}

export function makeViewerGameKey(state) {
  const sc = SCENARIOS[state.scenarioId] || SCENARIOS['night-select'];
  return `${state.viewerId}:${sc.gameId}`;
}

export function createInitialState() {
  const sc = SCENARIOS['night-select'];
  const privateReceiptsByViewerGame = structuredClone(INITIAL_PRIVATE_RECEIPTS);
  return {
    route: 'landing',              // 'landing' | 'lobby' | 'match'
    scenarioId: sc.id,
    viewerKey: 'viewerA',          // 'viewerA' | 'viewerB' | 'coordinator'
    viewerId: MOCK_VIEWERS.viewerA.id,
    roleKey: 'bell',               // 'bell' | 'oracle' | 'wolf'
    rosterSize: 8,                 // 4 | 6 | 8 | 12
    moderatorAllReceived: true,    // demo toggle for coordinator boolean readiness
    showOptionalDeadline: false,   // false by default (MANUAL_PHASE_NO_DEADLINE)
    longLabels: false,
    reducedMotion: false,
    previewBarOpen: true,
    activeFeedTab: 'chat',         // 'chat' | 'events' | 'private'
    selectedSeatIdsByScope: {
      [`${MOCK_VIEWERS.viewerA.id}:${sc.gameId}:${sc.phaseTiming.phaseId}`]: [...sc.defaultSelected],
    },
    confirmedByScope: {},          // { [viewerId:gameId:phaseId]: boolean }
    publicJournal: [...INITIAL_PUBLIC_JOURNAL], // ROOM_PUBLIC only! Never private targets
    privateReceiptsByViewerGame,   // PLAYER_PRIVATE scoped strictly by viewerId:gameId
    messages: [...INITIAL_MESSAGES],
    chatDraft: '',                 // preserved across re-renders/toasts!
    alerts: [...INITIAL_ALERTS],
    unreadAlerts: INITIAL_ALERTS.length,
    activeToast: null,             // single non-occluding pill { key, tone, text, count }
    activeSheet: null,             // null | 'role' | 'chat' | 'events' | 'private' | 'alerts' | 'preview'
    roomCodeInput: '',
    lastFocusSelector: null,
  };
}

let toastTimer = null;

export function getSelectedSeatIds(state) {
  return state.selectedSeatIdsByScope[makeScopeKey(state)] || [];
}

export function setSelectedSeatIds(state, ids) {
  state.selectedSeatIdsByScope[makeScopeKey(state)] = [...ids];
}

export function isScopeConfirmed(state) {
  return !!state.confirmedByScope[makeScopeKey(state)];
}

export function getViewerPrivateReceipts(state) {
  // Coordinator role view has NO access to other players' private receipts
  if (state.viewerId === MOCK_VIEWERS.coordinator.id) return [];
  const key = makeViewerGameKey(state);
  return state.privateReceiptsByViewerGame[key] || [];
}

export function addViewerPrivateReceipt(state, receipt) {
  if (state.viewerId === MOCK_VIEWERS.coordinator.id) return;
  const key = makeViewerGameKey(state);
  if (!state.privateReceiptsByViewerGame[key]) {
    state.privateReceiptsByViewerGame[key] = [];
  }
  state.privateReceiptsByViewerGame[key].unshift(receipt);
}

export function clearToastTimerOnly() {
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }
}

export function getVisibleAlerts(state) {
  return state.alerts.filter((a) => !a.scope || a.scope === 'ROOM_PUBLIC' || a.scope === state.viewerId);
}

export function pushDedupToast(state, { key, tone = 'brass', text, scope = 'ROOM_PUBLIC' }, onUpdate) {
  const existingAlert = state.alerts.find((a) => a.key === key && (a.scope || 'ROOM_PUBLIC') === scope);
  if (existingAlert) {
    existingAlert.count += 1;
    existingAlert.time = currentShortTime();
  } else {
    state.alerts.unshift({
      id: `a-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
      key,
      scope,
      tone,
      title: text,
      detail: scope === 'ROOM_PUBLIC'
        ? 'Sự kiện công khai đã gom nhóm để không che khuất thao tác chính.'
        : 'Thông báo riêng theo đúng viewer (không hiển thị cho người xem khác hoặc Quản trò).',
      count: 1,
      time: currentShortTime(),
    });
    if (state.alerts.length > 20) state.alerts.pop();
  }
  state.unreadAlerts += 1;

  if (state.activeToast && state.activeToast.key === key && state.activeToast.scope === scope) {
    state.activeToast.count += 1;
  } else {
    state.activeToast = { key, scope, tone, text, count: existingAlert ? existingAlert.count : 1 };
  }

  clearToastTimerOnly();
  toastTimer = setTimeout(() => {
    state.activeToast = null;
    onUpdate();
  }, 4200);

  onUpdate();
}

export function clearToast(state, onUpdate) {
  clearToastTimerOnly();
  state.activeToast = null;
  if (onUpdate) onUpdate();
}

export function switchViewer(state, viewerKey) {
  const viewer = MOCK_VIEWERS[viewerKey];
  if (!viewer) return;
  state.viewerKey = viewerKey;
  state.viewerId = viewer.id;
  if (viewer.roleKey) state.roleKey = viewer.roleKey;
  // Clear transient toast so previous viewer's receipt toast never carries over!
  clearToastTimerOnly();
  state.activeToast = null;
  // If switching away from private tab to coordinator without player slot, show events
  if (viewer.isCoordinator && state.activeFeedTab === 'private') {
    state.activeFeedTab = 'events';
  }
}

export function setScenario(state, scenarioId) {
  const sc = SCENARIOS[scenarioId];
  if (!sc) return;
  state.scenarioId = scenarioId;

  // Clear transient toast when crossing scenario/context boundaries
  clearToastTimerOnly();
  state.activeToast = null;

  // Coordinator scenario always switches viewer scope to coordinator so private player receipts stay isolated
  if (sc.isModerator) {
    state.viewerKey = 'coordinator';
    state.viewerId = MOCK_VIEWERS.coordinator.id;
    state.activeFeedTab = 'events';
  } else if (state.viewerKey === 'coordinator') {
    state.viewerKey = 'viewerA';
    state.viewerId = MOCK_VIEWERS.viewerA.id;
    state.roleKey = MOCK_VIEWERS.viewerA.roleKey;
  }

  const scopeKey = makeScopeKey(state);
  if (!(scopeKey in state.selectedSeatIdsByScope) && !sc.isModerator) {
    state.selectedSeatIdsByScope[scopeKey] = [...(sc.defaultSelected || [])];
  }

  if (sc.id === 'day-discuss' || sc.id === 'day-vote') {
    state.activeFeedTab = 'chat';
  } else if (sc.id === 'night-waiting' || sc.id === 'moderator') {
    state.activeFeedTab = 'events';
  }

  state.route = 'match';
}

export function setRosterSize(state, size) {
  const n = Number(size);
  if (VALID_ROSTER_SIZES.includes(n)) {
    state.rosterSize = n;
    // Prune out-of-range seat IDs from every scope so Confirm count stays accurate
    const allowed = new Set(Array.from({ length: n }, (_, i) => `s${i + 1}`));
    for (const key of Object.keys(state.selectedSeatIdsByScope)) {
      state.selectedSeatIdsByScope[key] = state.selectedSeatIdsByScope[key].filter((id) => allowed.has(id));
    }
  }
}

export function toggleSeat(state, seatId) {
  const sc = SCENARIOS[state.scenarioId];
  const viewer = MOCK_VIEWERS[state.viewerKey];
  if (!sc || !sc.canAct || sc.isModerator || viewer?.isCoordinator || isScopeConfirmed(state)) return;
  if (!sc.selectableIds.includes(seatId)) return;

  const current = [...getSelectedSeatIds(state)];
  const idx = current.indexOf(seatId);
  if (idx >= 0) {
    current.splice(idx, 1);
  } else if (sc.maxTargets === 1) {
    current.length = 0;
    current.push(seatId);
  } else if (current.length < sc.maxTargets) {
    current.push(seatId);
  } else {
    current.shift();
    current.push(seatId);
  }
  setSelectedSeatIds(state, current);
}

export function currentShortTime() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
