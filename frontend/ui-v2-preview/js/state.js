/* ==========================================================================
   Wolvesville UI V2 Preview — Isolated Context Store & Authorization Layer
   Security invariants (WV-UI-001R):
     1. Zero global mutable private drafts, unread counters, or flat mixed alert arrays.
     2. Principal context is strictly keyed by (gameId, viewerId, authority).
     3. Chat drafts are strictly keyed by (gameId, viewerId, authority, channel)
        and re-validated against ACL + context metadata at write & submit time.
     4. Public and private alerts live in separate capped buckets with isolated
        per-context read receipts (private activity never changes public metadata
        or another viewer's unread count / eviction / DOM / aria-label).
     5. Coordinator authority is strictly separated from player context and
        fails closed unless authority, viewer, scenario, gameId, phaseId,
        explicit command allowlist, and readiness all pass.
   ========================================================================== */

import {
  MOCK_VIEWERS,
  MOCK_ROLES,
  SCENARIOS,
  INITIAL_MESSAGES,
  INITIAL_PUBLIC_JOURNAL,
  INITIAL_PRIVATE_RECEIPTS,
  INITIAL_ALERTS,
  VALID_ROSTER_SIZES,
  buildSeats,
} from './mock-data.js';

export const AUTHORITY = Object.freeze({
  PLAYER: 'player',
  COORDINATOR: 'coordinator',
});

export const ALLOWED_CHAT_CHANNELS = new Set(['public', 'team']);
export const ALLOWED_GAMES = new Set(['demo-game-01', 'demo-game-02']);

// Explicit coordinator command allowlist per phaseType — NEVER fall back to 'advance-night'!
export const ALLOWED_MODERATOR_COMMANDS = Object.freeze({
  NIGHT_COLLECT: new Set(['advance-night']),
  DAY_DISCUSS: new Set(['voting-open']),
  DAY_VOTE_COLLECT: new Set(['voting-close']),
});

const VIEWER_SCOPED_SHEETS = new Set(['alerts', 'private', 'role', 'chat']);
const MAX_ALERTS_PER_BUCKET = 20;

let toastTimer = null;

export function getActiveScenario(state) {
  return SCENARIOS[state.scenarioId] || SCENARIOS['night-select'];
}

export function getActiveGameId(state) {
  return state.gameId || getActiveScenario(state).gameId;
}

export function getActiveChatChannel(state) {
  return ALLOWED_CHAT_CHANNELS.has(state.activeChatChannel) ? state.activeChatChannel : 'public';
}

export function getActiveAuthority(state) {
  const viewer = MOCK_VIEWERS[state.viewerKey];
  const sc = getActiveScenario(state);
  if (state.authority === AUTHORITY.COORDINATOR || viewer?.isCoordinator === true || sc.isModerator === true) {
    return AUTHORITY.COORDINATOR;
  }
  return AUTHORITY.PLAYER;
}

export function isCoordinatorContext(state) {
  return getActiveAuthority(state) === AUTHORITY.COORDINATOR;
}

export function makeViewerContextKey(state) {
  return `${getActiveGameId(state)}:${state.viewerId}:${getActiveAuthority(state)}`;
}

export function makePhaseId(state, sc = getActiveScenario(state)) {
  const gameId = getActiveGameId(state);
  const raw = sc.phaseTiming?.phaseId || '';
  if (!raw) return `${gameId}:${sc.id}`;
  if (raw.startsWith(`${gameId}:`)) return raw;
  return `${gameId}:mismatch:${raw}`;
}

export function makeScopeKey(state) {
  return `${makeViewerContextKey(state)}:${makePhaseId(state)}`;
}

export function makeViewerGameKey(state) {
  return makeViewerContextKey(state);
}

export function makeDraftScopeKey(state, channel = getActiveChatChannel(state)) {
  const safeChannel = ALLOWED_CHAT_CHANNELS.has(channel) ? channel : 'public';
  return `${makeViewerContextKey(state)}:${safeChannel}`;
}

function seedPublicAlerts(gameId) {
  return INITIAL_ALERTS.map((a) => ({
    id: `pub-alert-${gameId}-${a.key}`,
    key: a.key,
    scope: 'ROOM_PUBLIC',
    gameId,
    ownerViewerId: null,
    ownerAuthority: null,
    tone: a.tone,
    title: a.title,
    detail: a.detail,
    count: a.count || 1,
    version: 1,
    time: a.time,
  }));
}

function seedPrivateReceipts(gameId) {
  const out = {};
  for (const [legacyKey, items] of Object.entries(INITIAL_PRIVATE_RECEIPTS)) {
    const [viewerId, gId] = legacyKey.split(':');
    if (gId !== gameId) continue;
    out[`${gId}:${viewerId}:${AUTHORITY.PLAYER}`] = structuredClone(items);
  }
  return out;
}

export function createInitialState() {
  const sc = SCENARIOS['night-select'];
  const gameId = sc.gameId;
  const initCtx = `${gameId}:${MOCK_VIEWERS.viewerA.id}:${AUTHORITY.PLAYER}`;
  const initPhaseScope = `${initCtx}:${sc.phaseTiming.phaseId}`;

  return {
    route: 'landing',              // 'landing' | 'lobby' | 'match'
    gameId,
    scenarioId: sc.id,
    viewerKey: 'viewerA',          // 'viewerA' | 'viewerB' | 'coordinator'
    viewerId: MOCK_VIEWERS.viewerA.id,
    authority: AUTHORITY.PLAYER,   // 'player' | 'coordinator'
    activeChatChannel: 'public',   // 'public' | 'team'
    roleKeyByViewerGame: {},       // { [`${gameId}:${viewerId}`]: roleKey }
    rosterSize: 8,                 // 4 | 6 | 8 | 12
    moderatorReadyOverrideByPhase: {}, // { [phaseId]: boolean }
    showOptionalDeadline: false,   // false by default (MANUAL_PHASE_NO_DEADLINE)
    longLabels: false,
    reducedMotion: false,
    previewBarOpen: true,
    activeFeedTab: 'chat',         // 'chat' | 'events' | 'private'
    selectedSeatIdsByScope: {
      [initPhaseScope]: [...sc.defaultSelected],
    },
    confirmedByScope: {},          // { [gameId:viewerId:authority:phaseId]: boolean }
    publicJournalByGame: {
      [gameId]: structuredClone(INITIAL_PUBLIC_JOURNAL),
    },
    privateReceiptsByContext: seedPrivateReceipts(gameId), // PLAYER_PRIVATE scoped strictly by gameId:viewerId:authority
    messagesByGameChannel: {
      [`${gameId}:public`]: structuredClone(INITIAL_MESSAGES),
    },
    chatDraftsByContext: {},       // { [`${gameId}:${viewerId}:${authority}:${channel}`]: string }
    publicAlertsByGame: {
      [gameId]: seedPublicAlerts(gameId),
    },
    privateAlertsByContext: {},    // { [`${gameId}:${viewerId}:${authority}`]: Alert[] }
    alertReadReceiptsByContext: {}, // { [`${gameId}:${viewerId}:${authority}`]: { [alertId]: seenVersion } }
    activeToast: null,             // single non-occluding pill, context-tagged & filtered on render
    activeSheet: null,             // null | 'role' | 'chat' | 'events' | 'private' | 'alerts' | 'preview'
    roomCodeInput: '',
    lastFocusSelector: null,
  };
}

export function clearToastTimerOnly() {
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }
}

function clearTransientContextUI(state, { closeViewerSheets = true } = {}) {
  clearToastTimerOnly();
  state.activeToast = null;
  state.roomCodeInput = '';
  if (closeViewerSheets && state.activeSheet && VIEWER_SCOPED_SHEETS.has(state.activeSheet)) {
    state.activeSheet = null;
    state.lastFocusSelector = null;
  }
}

/* ---------- Role card preference (isolated per viewer & game) ---------- */

export function getRoleKeyForViewer(state) {
  const viewer = MOCK_VIEWERS[state.viewerKey];
  if (!viewer || isCoordinatorContext(state)) return null;
  const key = `${getActiveGameId(state)}:${state.viewerId}`;
  const stored = state.roleKeyByViewerGame[key];
  if (stored && MOCK_ROLES[stored]) return stored;
  return viewer.roleKey && MOCK_ROLES[viewer.roleKey] ? viewer.roleKey : 'bell';
}

export function setRoleKeyForViewer(state, roleKey) {
  if (isCoordinatorContext(state)) return false;
  if (!MOCK_ROLES[roleKey]) return false;
  const key = `${getActiveGameId(state)}:${state.viewerId}`;
  state.roleKeyByViewerGame[key] = roleKey;
  return true;
}

/* ---------- Seat selection & confirmation (strictly scoped) ---------- */

export function getSelectedSeatIds(state) {
  const sc = getActiveScenario(state);
  if (isCoordinatorContext(state) || sc.isModerator) return [];
  return state.selectedSeatIdsByScope[makeScopeKey(state)] || [];
}

export function setSelectedSeatIds(state, ids) {
  const sc = getActiveScenario(state);
  if (isCoordinatorContext(state) || sc.isModerator || isScopeConfirmed(state)) return false;
  state.selectedSeatIdsByScope[makeScopeKey(state)] = [...ids];
  return true;
}

export function clearSelectedSeats(state) {
  const sc = getActiveScenario(state);
  if (isCoordinatorContext(state) || sc.isModerator || isScopeConfirmed(state)) return false;
  state.selectedSeatIdsByScope[makeScopeKey(state)] = [];
  return true;
}

export function isScopeConfirmed(state) {
  return !!state.confirmedByScope[makeScopeKey(state)];
}

/* ---------- Public journal & Private receipts (strictly separated) ---------- */

export function getPublicJournal(state) {
  return state.publicJournalByGame[getActiveGameId(state)] || [];
}

export function getViewerPrivateReceipts(state) {
  const viewer = MOCK_VIEWERS[state.viewerKey];
  const sc = getActiveScenario(state);
  // Defense-in-depth: coordinator role OR moderator scenario OR invalid viewer NEVER sees private receipts
  if (
    state.authority !== AUTHORITY.PLAYER ||
    !viewer ||
    viewer.isCoordinator === true ||
    state.viewerId === MOCK_VIEWERS.coordinator.id ||
    sc.isModerator === true
  ) {
    return [];
  }
  const key = makeViewerContextKey(state);
  return state.privateReceiptsByContext[key] || [];
}

export function addViewerPrivateReceipt(state, receipt) {
  const viewer = MOCK_VIEWERS[state.viewerKey];
  const sc = getActiveScenario(state);
  if (
    state.authority !== AUTHORITY.PLAYER ||
    !viewer ||
    viewer.isCoordinator === true ||
    state.viewerId === MOCK_VIEWERS.coordinator.id ||
    sc.isModerator === true
  ) {
    return false;
  }
  const key = makeViewerContextKey(state);
  if (!state.privateReceiptsByContext[key]) {
    state.privateReceiptsByContext[key] = [];
  }
  state.privateReceiptsByContext[key].unshift(receipt);
  return true;
}

/* ---------- Authorization helpers (defense-in-depth for BOTH UI & handlers) ---------- */

export function authorizeModeratorCommand(
  state,
  sc = getActiveScenario(state),
  { ignoreConfirmed = false, ignoreReady = false } = {},
) {
  const viewer = MOCK_VIEWERS[state.viewerKey];
  const activeGameId = getActiveGameId(state);

  if (state.authority !== AUTHORITY.COORDINATOR) {
    return { allowed: false, command: null, allReceived: false, reason: 'AUTHORITY_NOT_COORDINATOR' };
  }
  if (!viewer || viewer.isCoordinator !== true || state.viewerId !== MOCK_VIEWERS.coordinator.id) {
    return { allowed: false, command: null, allReceived: false, reason: 'VIEWER_NOT_COORDINATOR' };
  }
  if (!sc || sc.isModerator !== true || sc.canAct !== true) {
    return { allowed: false, command: null, allReceived: false, reason: 'SCENARIO_NOT_MODERATOR' };
  }
  if (sc.gameId !== activeGameId) {
    return { allowed: false, command: null, allReceived: false, reason: 'GAME_MISMATCH' };
  }
  const mp = sc.moderatorProgress;
  if (!mp || typeof mp !== 'object') {
    return { allowed: false, command: null, allReceived: false, reason: 'MISSING_PROJECTION' };
  }
  const expectedPhaseId = sc.phaseTiming?.phaseId;
  if (!expectedPhaseId || typeof mp.phaseId !== 'string' || mp.phaseId !== expectedPhaseId) {
    return { allowed: false, command: null, allReceived: false, reason: 'PHASE_MISMATCH' };
  }
  const allowedForPhase = ALLOWED_MODERATOR_COMMANDS[sc.phaseType];
  if (
    typeof mp.command !== 'string' ||
    mp.command.length === 0 ||
    !allowedForPhase ||
    !allowedForPhase.has(mp.command)
  ) {
    return { allowed: false, command: null, allReceived: false, reason: 'COMMAND_NOT_ALLOWED' };
  }

  const hasOverride = Object.prototype.hasOwnProperty.call(state.moderatorReadyOverrideByPhase, expectedPhaseId);
  const allReceived = hasOverride
    ? state.moderatorReadyOverrideByPhase[expectedPhaseId] === true
    : mp.allReceived === true;

  if (!ignoreReady && !allReceived) {
    return { allowed: false, command: mp.command, allReceived: false, reason: 'NOT_READY' };
  }
  if (!ignoreConfirmed && isScopeConfirmed(state)) {
    return { allowed: false, command: mp.command, allReceived, reason: 'ALREADY_CONFIRMED' };
  }
  return { allowed: true, command: mp.command, allReceived, reason: 'OK' };
}

export function toggleModeratorReady(state, sc = getActiveScenario(state)) {
  const auth = authorizeModeratorCommand(state, sc, { ignoreConfirmed: true, ignoreReady: true });
  if (!auth.allowed) return { ok: false, reason: auth.reason };
  const phaseId = sc.phaseTiming.phaseId;
  state.moderatorReadyOverrideByPhase[phaseId] = !auth.allReceived;
  return { ok: true, allReceived: state.moderatorReadyOverrideByPhase[phaseId] };
}

export function setModeratorReadyOverride(state, phaseId, ready) {
  if (!phaseId) return false;
  state.moderatorReadyOverrideByPhase[phaseId] = ready === true;
  return true;
}

export function dispatchModeratorCommand(state, sc = getActiveScenario(state)) {
  const auth = authorizeModeratorCommand(state, sc);
  if (!auth.allowed) return { ok: false, reason: auth.reason };

  const scopeKey = makeScopeKey(state);
  state.confirmedByScope[scopeKey] = true;

  const gameId = getActiveGameId(state);
  if (!state.publicJournalByGame[gameId]) state.publicJournalByGame[gameId] = [];
  // Coordinator logs ONLY the verified allowlisted public command — never fallback or private data!
  state.publicJournalByGame[gameId].unshift({
    id: `pub-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    type: 'PHASE',
    phase: sc.roundLabel,
    time: currentShortTime(),
    tone: 'brass',
    title: 'Lệnh điều phối đã gửi (mô phỏng)',
    detail: `Lệnh ${auth.command} (ROOM_PUBLIC). Không kèm dữ liệu hành động riêng.`,
  });
  return { ok: true, command: auth.command };
}

export function authorizePlayerAction(state, sc = getActiveScenario(state)) {
  const viewer = MOCK_VIEWERS[state.viewerKey];
  const activeGameId = getActiveGameId(state);

  if (state.authority !== AUTHORITY.PLAYER) {
    return { allowed: false, reason: 'AUTHORITY_NOT_PLAYER', selectedIds: [] };
  }
  if (!viewer || viewer.isCoordinator === true || state.viewerId === MOCK_VIEWERS.coordinator.id) {
    return { allowed: false, reason: 'VIEWER_NOT_PLAYER', selectedIds: [] };
  }
  if (!sc || sc.isModerator === true || sc.canAct !== true || sc.isEliminated === true) {
    return { allowed: false, reason: 'ACTION_NOT_ALLOWED', selectedIds: [] };
  }
  if (sc.gameId !== activeGameId) {
    return { allowed: false, reason: 'GAME_MISMATCH', selectedIds: [] };
  }
  if (isScopeConfirmed(state)) {
    return { allowed: false, reason: 'ALREADY_CONFIRMED', selectedIds: [] };
  }
  const allowedRoster = new Set(Array.from({ length: state.rosterSize }, (_, i) => `s${i + 1}`));
  const selectedIds = getSelectedSeatIds(state).filter(
    (id) => sc.selectableIds.includes(id) && allowedRoster.has(id),
  );
  if (selectedIds.length < sc.minTargets || selectedIds.length > sc.maxTargets) {
    return { allowed: false, reason: 'INVALID_TARGET_COUNT', selectedIds };
  }
  return { allowed: true, reason: 'OK', selectedIds };
}

export function dispatchPlayerAction(state, sc = getActiveScenario(state)) {
  const auth = authorizePlayerAction(state, sc);
  if (!auth.allowed) return { ok: false, reason: auth.reason };

  state.confirmedByScope[makeScopeKey(state)] = true;

  // CRITICAL PRIVACY BOUNDARY: selected targets go ONLY to PLAYER_PRIVATE receipt for this viewer!
  const chosenSeats = buildSeats({
    longLabels: false,
    rosterSize: state.rosterSize,
    viewerId: state.viewerId,
  }).filter((s) => auth.selectedIds.includes(s.id));

  const chosenLabel = chosenSeats.map((s) => `Ghế ${s.seatNo} (${s.name})`).join(', ');
  addViewerPrivateReceipt(state, {
    id: `priv-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    round: sc.round,
    phaseLabel: sc.roundLabel,
    status: 'RECORDED',
    title: sc.id === 'day-vote' ? 'Biên nhận phiếu biểu quyết (riêng)' : 'Biên nhận hành động riêng',
    detail: chosenLabel
      ? `Chỉ bạn thấy: đã ghi nhận lựa chọn ${chosenLabel}.`
      : 'Đã ghi nhận xác nhận riêng của bạn.',
  });

  state.activeFeedTab = 'private';
  return { ok: true, selectedIds: auth.selectedIds };
}

/* ---------- Scoped Chat Drafts, Messages & ACL ---------- */

function checkChatAcl(state, sc = getActiveScenario(state), meta = {}) {
  const viewer = MOCK_VIEWERS[state.viewerKey];
  const activeGameId = getActiveGameId(state);
  const activeAuthority = getActiveAuthority(state);
  const activeChannel = getActiveChatChannel(state);

  if (activeAuthority !== AUTHORITY.PLAYER) {
    return { allowed: false, reason: 'AUTHORITY_NOT_PLAYER' };
  }
  if (!viewer || viewer.isCoordinator === true || state.viewerId === MOCK_VIEWERS.coordinator.id) {
    return { allowed: false, reason: 'VIEWER_NOT_PLAYER' };
  }
  if (!sc || sc.isModerator === true) {
    return { allowed: false, reason: 'SCENARIO_IS_MODERATOR' };
  }
  if (sc.gameId !== activeGameId) {
    return { allowed: false, reason: 'GAME_MISMATCH' };
  }
  const chat = sc.publicChat || { enabled: false, canSend: false, muted: false };
  if (!chat.enabled) return { allowed: false, reason: 'CHAT_DISABLED' };
  if (chat.muted) return { allowed: false, reason: 'CHAT_MUTED' };
  if (!chat.canSend) return { allowed: false, reason: 'CHAT_READONLY' };

  const requestedChannel = meta.channel ?? activeChannel;
  if (!ALLOWED_CHAT_CHANNELS.has(requestedChannel) || requestedChannel !== activeChannel) {
    return { allowed: false, reason: 'CHANNEL_MISMATCH' };
  }
  if (meta.gameId !== undefined && meta.gameId !== activeGameId) {
    return { allowed: false, reason: 'GAME_MISMATCH' };
  }
  if (meta.viewerId !== undefined && meta.viewerId !== state.viewerId) {
    return { allowed: false, reason: 'VIEWER_MISMATCH' };
  }
  if (meta.authority !== undefined && meta.authority !== activeAuthority) {
    return { allowed: false, reason: 'AUTHORITY_MISMATCH' };
  }

  const activeDraftKey = makeDraftScopeKey(state, activeChannel);
  if (meta.draftKey !== undefined && meta.draftKey !== activeDraftKey) {
    return { allowed: false, reason: 'DRAFT_SCOPE_MISMATCH' };
  }
  return { allowed: true, reason: 'OK', draftKey: activeDraftKey, channel: activeChannel };
}

export function canComposeChat(state, sc = getActiveScenario(state)) {
  return checkChatAcl(state, sc).allowed;
}

export function getChatDraft(state, channel = getActiveChatChannel(state)) {
  const key = makeDraftScopeKey(state, channel);
  return state.chatDraftsByContext[key] || '';
}

export function setChatDraft(state, text, meta = {}) {
  const sc = getActiveScenario(state);
  const acl = checkChatAcl(state, sc, meta);
  if (!acl.allowed) return { ok: false, reason: acl.reason };
  state.chatDraftsByContext[acl.draftKey] = String(text ?? '').slice(0, 180);
  return { ok: true, draftKey: acl.draftKey };
}

export function getVisibleMessages(state, channel = getActiveChatChannel(state)) {
  const safeChannel = ALLOWED_CHAT_CHANNELS.has(channel) ? channel : 'public';
  const bucketKey = `${getActiveGameId(state)}:${safeChannel}`;
  return state.messagesByGameChannel[bucketKey] || [];
}

export function submitChatMessage(state, meta = {}) {
  const sc = getActiveScenario(state);
  const acl = checkChatAcl(state, sc, meta);
  if (!acl.allowed) return { ok: false, reason: acl.reason };

  const text = (state.chatDraftsByContext[acl.draftKey] || '').trim();
  if (!text) return { ok: false, reason: 'EMPTY' };

  const viewer = MOCK_VIEWERS[state.viewerKey];
  const bucketKey = `${getActiveGameId(state)}:${acl.channel}`;
  if (!state.messagesByGameChannel[bucketKey]) {
    state.messagesByGameChannel[bucketKey] = [];
  }
  const msg = {
    id: `m-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    author: `${viewer.name} (Bạn)`,
    seatNo: viewer.seatId ? Number(viewer.seatId.slice(1)) : 0,
    time: currentShortTime(),
    text,
    isSystem: false,
  };
  state.messagesByGameChannel[bucketKey].push(msg);
  delete state.chatDraftsByContext[acl.draftKey];
  return { ok: true, message: msg, draftKey: acl.draftKey };
}

/* ---------- Isolated Alert Buckets, Per-Context Read Receipts & Toasts ---------- */

export function canDisplayToast(state, toast) {
  if (!toast || typeof toast !== 'object') return false;
  const activeGameId = getActiveGameId(state);
  if (toast.gameId && toast.gameId !== activeGameId) return false;
  if (toast.scope === 'ROOM_PUBLIC') return true;
  if (toast.scope === 'PLAYER_PRIVATE') {
    if (isCoordinatorContext(state)) return false;
    return (
      toast.ownerViewerId === state.viewerId &&
      toast.ownerAuthority === getActiveAuthority(state)
    );
  }
  if (toast.scope === 'LOCAL_UI') {
    return (
      toast.ownerViewerId === state.viewerId &&
      toast.ownerAuthority === getActiveAuthority(state)
    );
  }
  return false;
}

export function getVisibleAlerts(state) {
  const gameId = getActiveGameId(state);
  const pub = state.publicAlertsByGame[gameId] || [];
  if (isCoordinatorContext(state)) {
    return [...pub];
  }
  const priv = state.privateAlertsByContext[makeViewerContextKey(state)] || [];
  return [...priv, ...pub];
}

export function getUnreadAlertCount(state) {
  const ctxKey = makeViewerContextKey(state);
  const receipts = state.alertReadReceiptsByContext[ctxKey] || {};
  return getVisibleAlerts(state).filter((a) => (receipts[a.id] || 0) < (a.version || 1)).length;
}

export function markVisibleAlertsRead(state) {
  const ctxKey = makeViewerContextKey(state);
  const next = { ...(state.alertReadReceiptsByContext[ctxKey] || {}) };
  for (const a of getVisibleAlerts(state)) {
    next[a.id] = a.version || 1;
  }
  state.alertReadReceiptsByContext[ctxKey] = next;
}

export function setLocalEphemeralToast(state, { key, tone = 'moon', text }, onUpdate) {
  state.activeToast = {
    key,
    scope: 'LOCAL_UI',
    gameId: getActiveGameId(state),
    ownerViewerId: state.viewerId,
    ownerAuthority: getActiveAuthority(state),
    tone,
    text,
    count: 1,
  };
  clearToastTimerOnly();
  if (onUpdate) {
    toastTimer = setTimeout(() => {
      state.activeToast = null;
      onUpdate();
    }, 3600);
    onUpdate();
  }
}

export function pushDedupToast(
  state,
  {
    key,
    tone = 'brass',
    text,
    scope = 'ROOM_PUBLIC',
    ownerViewerId = null,
    ownerAuthority = null,
    gameId = null,
  },
  onUpdate,
) {
  const targetGameId = gameId || getActiveGameId(state);
  const normalizedScope = scope === 'ROOM_PUBLIC' ? 'ROOM_PUBLIC' : 'PLAYER_PRIVATE';
  const targetViewerId = normalizedScope === 'PLAYER_PRIVATE' ? (ownerViewerId || state.viewerId) : null;
  const targetAuthority = normalizedScope === 'PLAYER_PRIVATE' ? (ownerAuthority || getActiveAuthority(state)) : null;

  // Coordinator never accumulates player private alerts
  if (normalizedScope === 'PLAYER_PRIVATE' && targetAuthority === AUTHORITY.COORDINATOR) {
    return null;
  }

  let bucket;
  if (normalizedScope === 'ROOM_PUBLIC') {
    if (!state.publicAlertsByGame[targetGameId]) state.publicAlertsByGame[targetGameId] = [];
    bucket = state.publicAlertsByGame[targetGameId];
  } else {
    const ctxKey = `${targetGameId}:${targetViewerId}:${targetAuthority}`;
    if (!state.privateAlertsByContext[ctxKey]) state.privateAlertsByContext[ctxKey] = [];
    bucket = state.privateAlertsByContext[ctxKey];
  }

  let alert = bucket.find((a) => a.key === key);
  if (alert) {
    alert.count += 1;
    alert.version = (alert.version || 1) + 1;
    alert.time = currentShortTime();
  } else {
    alert = {
      id:
        normalizedScope === 'ROOM_PUBLIC'
          ? `pub-alert-${targetGameId}-${key}`
          : `priv-alert-${targetGameId}-${targetViewerId}-${key}`,
      key,
      scope: normalizedScope,
      gameId: targetGameId,
      ownerViewerId: targetViewerId,
      ownerAuthority: targetAuthority,
      tone,
      title: text,
      detail:
        normalizedScope === 'ROOM_PUBLIC'
          ? 'Sự kiện công khai đã gom nhóm để không che khuất thao tác chính.'
          : 'Thông báo riêng theo đúng ngữ cảnh người xem (ẩn với người xem khác và Quản trò).',
      count: 1,
      version: 1,
      time: currentShortTime(),
    };
    bucket.unshift(alert);
    // Independent bucket cap: private alerts can NEVER evict public alerts!
    if (bucket.length > MAX_ALERTS_PER_BUCKET) bucket.pop();
  }

  const toastObj = {
    key,
    scope: normalizedScope,
    gameId: targetGameId,
    ownerViewerId: targetViewerId,
    ownerAuthority: targetAuthority,
    tone,
    text,
    count: alert.count,
  };

  if (canDisplayToast(state, toastObj)) {
    state.activeToast = toastObj;
    clearToastTimerOnly();
    if (onUpdate) {
      toastTimer = setTimeout(() => {
        state.activeToast = null;
        onUpdate();
      }, 4200);
    }
  }

  if (onUpdate) onUpdate();
  return alert;
}

export function clearToast(state, onUpdate) {
  clearToastTimerOnly();
  state.activeToast = null;
  if (onUpdate) onUpdate();
}

/* ---------- Context Transitions (strictly bidirectional & fail-closed) ---------- */

export function switchViewer(state, viewerKey) {
  const viewer = MOCK_VIEWERS[viewerKey];
  if (!viewer) return false;

  clearTransientContextUI(state, { closeViewerSheets: true });

  // Reset viewer-private tab across viewer switches so B cannot infer A was viewing private receipts!
  if (state.activeFeedTab === 'private') {
    state.activeFeedTab = viewer.isCoordinator ? 'events' : 'chat';
  }

  const currentSc = getActiveScenario(state);
  if (viewer.isCoordinator) {
    state.viewerKey = viewerKey;
    state.viewerId = viewer.id;
    state.authority = AUTHORITY.COORDINATOR;
  } else {
    // Leaving coordinator role to a player viewer ALWAYS exits moderator scenario cleanly!
    if (currentSc.isModerator) {
      const nextSc = SCENARIOS['night-select'];
      state.scenarioId = nextSc.id;
      state.gameId = nextSc.gameId;
    }
    state.viewerKey = viewerKey;
    state.viewerId = viewer.id;
    state.authority = AUTHORITY.PLAYER;
  }
  return true;
}

export function setScenario(state, scenarioId) {
  const sc = SCENARIOS[scenarioId];
  if (!sc) return false;

  clearTransientContextUI(state, { closeViewerSheets: true });
  state.scenarioId = scenarioId;
  state.gameId = sc.gameId;

  // Coordinator scenario strictly binds coordinator authority and principal
  if (sc.isModerator) {
    state.viewerKey = 'coordinator';
    state.viewerId = MOCK_VIEWERS.coordinator.id;
    state.authority = AUTHORITY.COORDINATOR;
    state.activeFeedTab = 'events';
  } else if (state.viewerKey === 'coordinator' || state.authority === AUTHORITY.COORDINATOR) {
    state.viewerKey = 'viewerA';
    state.viewerId = MOCK_VIEWERS.viewerA.id;
    state.authority = AUTHORITY.PLAYER;
  } else {
    state.authority = AUTHORITY.PLAYER;
  }

  const scopeKey = makeScopeKey(state);
  if (!(scopeKey in state.selectedSeatIdsByScope) && !sc.isModerator && state.authority === AUTHORITY.PLAYER) {
    state.selectedSeatIdsByScope[scopeKey] = [...(sc.defaultSelected || [])];
  }

  if (sc.id === 'day-discuss' || sc.id === 'day-vote') {
    state.activeFeedTab = 'chat';
  } else if (sc.id === 'night-waiting' || sc.id === 'moderator') {
    state.activeFeedTab = 'events';
  }

  state.route = 'match';
  return true;
}

export function setGameContext(state, gameId) {
  if (!ALLOWED_GAMES.has(gameId)) return false;
  clearTransientContextUI(state, { closeViewerSheets: true });
  state.gameId = gameId;
  return true;
}

export function setChatChannel(state, channel) {
  if (!ALLOWED_CHAT_CHANNELS.has(channel)) return false;
  state.activeChatChannel = channel;
  return true;
}

export function setRosterSize(state, size) {
  const n = Number(size);
  if (VALID_ROSTER_SIZES.includes(n)) {
    state.rosterSize = n;
    const allowed = new Set(Array.from({ length: n }, (_, i) => `s${i + 1}`));
    for (const key of Object.keys(state.selectedSeatIdsByScope)) {
      state.selectedSeatIdsByScope[key] = state.selectedSeatIdsByScope[key].filter((id) => allowed.has(id));
    }
  }
}

export function toggleSeat(state, seatId) {
  const sc = getActiveScenario(state);
  const viewer = MOCK_VIEWERS[state.viewerKey];
  if (
    !sc ||
    !sc.canAct ||
    sc.isModerator ||
    state.authority !== AUTHORITY.PLAYER ||
    !viewer ||
    viewer.isCoordinator ||
    isScopeConfirmed(state)
  ) {
    return false;
  }
  if (!sc.selectableIds.includes(seatId)) return false;

  const allowedRoster = new Set(Array.from({ length: state.rosterSize }, (_, i) => `s${i + 1}`));
  if (!allowedRoster.has(seatId)) return false;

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
  return true;
}

export function currentShortTime() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
