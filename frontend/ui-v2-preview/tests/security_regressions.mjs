#!/usr/bin/env node
/**
 * Handler- & store-level negative security regression tests for WV-UI-001R.
 * Tests js/state.js directly (outside UI clicks) to guarantee defense-in-depth ACL
 * across viewer, game, channel, phase, and player/coordinator authority boundaries.
 *
 * Run from repository root:
 *   node --test frontend/ui-v2-preview/tests/security_regressions.mjs
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { SCENARIOS, MOCK_VIEWERS } from '../js/mock-data.js';
import * as store from '../js/state.js';

function cloneScenario(id, patch = {}) {
  const base = structuredClone(SCENARIOS[id]);
  return { ...base, ...patch };
}

test('P0-1: chat draft is isolated by gameId, viewerId, authority, and channel', () => {
  const state = store.createInitialState();
  store.setScenario(state, 'night-select');
  assert.equal(state.viewerKey, 'viewerA');

  // Verify no global mutable chatDraft leak remains
  assert.equal('chatDraft' in state, false, 'global state.chatDraft must not exist');

  const keyA = store.makeDraftScopeKey(state, 'public');
  const wr = store.setChatDraft(state, 'PRIVATE_A_NOT_SENT', { draftKey: keyA, channel: 'public' });
  assert.equal(wr.ok, true);
  assert.equal(store.getChatDraft(state, 'public'), 'PRIVATE_A_NOT_SENT');

  // Switch viewer A -> B: B must NOT see A's draft
  store.switchViewer(state, 'viewerB');
  assert.equal(store.getChatDraft(state, 'public'), '');
  // Stale write using A's draftKey while B is active MUST be rejected
  const staleWrite = store.setChatDraft(state, 'INJECT_AS_A', { draftKey: keyA, channel: 'public' });
  assert.equal(staleWrite.ok, false);
  // Stale submit using A's draftKey while B is active MUST be rejected
  const staleSubmit = store.submitChatMessage(state, { draftKey: keyA, channel: 'public' });
  assert.equal(staleSubmit.ok, false);

  // Switch B -> Coordinator: Coordinator must NOT see or send A's draft
  store.switchViewer(state, 'coordinator');
  assert.equal(store.getChatDraft(state, 'public'), '');
  const modSubmit = store.submitChatMessage(state, { channel: 'public' });
  assert.equal(modSubmit.ok, false);
  assert.equal(modSubmit.reason, 'AUTHORITY_NOT_PLAYER');

  // Switch back to A: A's draft still intact in A's own game & channel
  store.switchViewer(state, 'viewerA');
  assert.equal(store.getChatDraft(state, 'public'), 'PRIVATE_A_NOT_SENT');

  // Different channel must NOT see public draft
  store.setChatChannel(state, 'team');
  assert.equal(store.getChatDraft(state, 'team'), '');
  const wrongChanSubmit = store.submitChatMessage(state, { draftKey: keyA, channel: 'public' });
  assert.equal(wrongChanSubmit.ok, false);
  store.setChatChannel(state, 'public');
  assert.equal(store.getChatDraft(state, 'public'), 'PRIVATE_A_NOT_SENT');

  // Different gameId must NOT see demo-game-01 draft
  store.setGameContext(state, 'demo-game-02');
  assert.equal(store.getChatDraft(state, 'public'), '');
  const wrongGameSubmit = store.submitChatMessage(state, { draftKey: keyA, channel: 'public' });
  assert.equal(wrongGameSubmit.ok, false);
  store.setGameContext(state, 'demo-game-01');
  assert.equal(store.getChatDraft(state, 'public'), 'PRIVATE_A_NOT_SENT');

  // ACL change (muted) must block submit even when draft exists
  store.setScenario(state, 'night-waiting');
  const mutedSubmit = store.submitChatMessage(state, { channel: 'public' });
  assert.equal(mutedSubmit.ok, false);
  assert.equal(mutedSubmit.reason, 'CHAT_MUTED');
});

test('P0-1: messages are isolated by gameId and channel, and ACL blocks unauthorized sends', () => {
  const state = store.createInitialState();
  store.setScenario(state, 'night-select');
  const msgCountGame1 = store.getVisibleMessages(state, 'public').length;
  store.setChatDraft(state, 'HELLO_GAME1', { channel: 'public' });
  const sent = store.submitChatMessage(state, { channel: 'public' });
  assert.equal(sent.ok, true);
  assert.equal(store.getChatDraft(state, 'public'), '');
  assert.equal(store.getVisibleMessages(state, 'public').length, msgCountGame1 + 1);

  // Another game must not see game1 messages
  store.setGameContext(state, 'demo-game-02');
  assert.equal(store.getVisibleMessages(state, 'public').some((m) => m.text === 'HELLO_GAME1'), false);

  // Another channel in game1 must not see public messages
  store.setGameContext(state, 'demo-game-01');
  assert.equal(store.getVisibleMessages(state, 'team').some((m) => m.text === 'HELLO_GAME1'), false);
});

test('P0-2: unread counts, read receipts, alert caps, and toasts are strictly isolated per viewer', () => {
  // Verify no global unreadAlerts counter exists
  const stateNoAction = store.createInitialState();
  assert.equal('unreadAlerts' in stateNoAction, false, 'global state.unreadAlerts must not exist');

  const stateWithAction = store.createInitialState();
  store.setScenario(stateNoAction, 'night-select');
  store.setScenario(stateWithAction, 'night-select');

  // Baseline unread counts equal across A, B, and coordinator
  assert.equal(store.getUnreadAlertCount(stateNoAction), 2);
  store.switchViewer(stateNoAction, 'viewerB');
  assert.equal(store.getUnreadAlertCount(stateNoAction), 2);
  store.setScenario(stateNoAction, 'moderator');
  assert.equal(store.getUnreadAlertCount(stateNoAction), 2);

  // Viewer A performs a private action alert
  store.pushDedupToast(stateWithAction, {
    key: 'confirm-night-select',
    scope: 'PLAYER_PRIVATE',
    ownerViewerId: MOCK_VIEWERS.viewerA.id,
    ownerAuthority: store.AUTHORITY.PLAYER,
    tone: 'success',
    text: 'Đã lưu biên nhận riêng của A.',
  });
  assert.equal(store.getUnreadAlertCount(stateWithAction), 3);

  // A's private alert MUST NOT change B's or Coordinator's unread count or alert list
  store.switchViewer(stateWithAction, 'viewerB');
  assert.equal(store.getUnreadAlertCount(stateWithAction), 2);
  assert.equal(
    store.getVisibleAlerts(stateWithAction).some((a) => a.scope === 'PLAYER_PRIVATE'),
    false,
  );
  // B marking read MUST NOT clear A's or Coordinator's unread count!
  store.markVisibleAlertsRead(stateWithAction);
  assert.equal(store.getUnreadAlertCount(stateWithAction), 0);

  store.setScenario(stateWithAction, 'moderator');
  assert.equal(store.getUnreadAlertCount(stateWithAction), 2);
  assert.deepEqual(
    store.getVisibleAlerts(stateWithAction).map((a) => a.id),
    store.getVisibleAlerts(stateNoAction).map((a) => a.id),
  );

  store.setScenario(stateWithAction, 'night-select');
  store.switchViewer(stateWithAction, 'viewerA');
  assert.equal(store.getUnreadAlertCount(stateWithAction), 3, 'B reading must not clear A unread count');

  // Eviction side-channel check: 25 private alerts from A MUST NOT evict ROOM_PUBLIC alerts
  for (let i = 0; i < 25; i++) {
    store.pushDedupToast(stateWithAction, {
      key: `priv-spam-${i}`,
      scope: 'PLAYER_PRIVATE',
      ownerViewerId: MOCK_VIEWERS.viewerA.id,
      ownerAuthority: store.AUTHORITY.PLAYER,
      text: `Private ${i}`,
    });
  }
  store.switchViewer(stateWithAction, 'viewerB');
  const bAlertIds = store.getVisibleAlerts(stateWithAction).map((a) => a.id);
  assert.ok(bAlertIds.some((id) => id.includes('eliminated-s6')), 'public alert a1 must not be evicted by A spam');
  assert.ok(bAlertIds.some((id) => id.includes('phase-night-2')), 'public alert a2 must not be evicted by A spam');
  assert.equal(bAlertIds.length, 2);
  // Toast privacy filter: A's private toast must never be displayable to B
  assert.equal(
    store.canDisplayToast(stateWithAction, {
      scope: 'PLAYER_PRIVATE',
      gameId: 'demo-game-01',
      ownerViewerId: MOCK_VIEWERS.viewerA.id,
      ownerAuthority: store.AUTHORITY.PLAYER,
    }),
    false,
  );
  // Cross-game alert isolation
  store.setGameContext(stateWithAction, 'demo-game-02');
  assert.equal(store.getVisibleAlerts(stateWithAction).length, 0);
});

test('P0-2: public alert version bump marks unread independently per viewer', () => {
  const state = store.createInitialState();
  store.setScenario(state, 'night-select');
  store.pushDedupToast(state, { key: 'sync-demo', scope: 'ROOM_PUBLIC', text: 'Sync 1' });
  assert.equal(store.getUnreadAlertCount(state), 3);

  // B reads Sync 1
  store.switchViewer(state, 'viewerB');
  store.markVisibleAlertsRead(state);
  assert.equal(store.getUnreadAlertCount(state), 0);

  // Sync 2 arrives (grouped, count=2, version=2): B gets 1 unread, A still has 3 unread
  store.pushDedupToast(state, { key: 'sync-demo', scope: 'ROOM_PUBLIC', text: 'Sync 2' });
  assert.equal(store.getUnreadAlertCount(state), 1);
  store.switchViewer(state, 'viewerA');
  assert.equal(store.getUnreadAlertCount(state), 3);
});

test('P0-3: coordinator authority is strictly separated and fails closed on missing/invalid commands', () => {
  const state = store.createInitialState();
  store.setScenario(state, 'moderator');
  assert.equal(state.authority, store.AUTHORITY.COORDINATOR);
  assert.equal(state.viewerKey, 'coordinator');

  // Valid moderator command succeeds
  const validAuth = store.authorizeModeratorCommand(state, SCENARIOS.moderator);
  assert.equal(validAuth.allowed, true);
  assert.equal(validAuth.command, 'advance-night');

  // Tampered viewerKey inside moderator scenario MUST fail closed (both auth & private receipts)
  const tampered = structuredClone(state);
  tampered.viewerKey = 'viewerA';
  tampered.viewerId = MOCK_VIEWERS.viewerA.id;
  assert.equal(store.authorizeModeratorCommand(tampered, SCENARIOS.moderator).allowed, false);
  assert.equal(store.dispatchModeratorCommand(tampered, SCENARIOS.moderator).ok, false);
  assert.deepEqual(store.getViewerPrivateReceipts(tampered), []);

  // Tampered authority inside moderator scenario MUST fail closed
  const tamperedAuth = structuredClone(state);
  tamperedAuth.authority = store.AUTHORITY.PLAYER;
  assert.equal(store.authorizeModeratorCommand(tamperedAuth, SCENARIOS.moderator).allowed, false);
  assert.equal(store.dispatchModeratorCommand(tamperedAuth, SCENARIOS.moderator).ok, false);

  // Missing moderatorProgress MUST fail closed (no advance-night fallback)
  const noMp = cloneScenario('moderator', { moderatorProgress: undefined });
  assert.equal(store.authorizeModeratorCommand(state, noMp).allowed, false);
  assert.equal(store.authorizeModeratorCommand(state, noMp).command, null);
  assert.equal(store.dispatchModeratorCommand(state, noMp).ok, false);

  // Null command MUST fail closed (no advance-night fallback!)
  const nullCmd = cloneScenario('moderator', {
    moderatorProgress: { phaseId: SCENARIOS.moderator.phaseTiming.phaseId, allReceived: true, command: null },
  });
  assert.equal(store.authorizeModeratorCommand(state, nullCmd).allowed, false);
  assert.equal(store.authorizeModeratorCommand(state, nullCmd).command, null);
  assert.equal(store.dispatchModeratorCommand(state, nullCmd).ok, false);

  // Wrong command for phaseType MUST fail closed
  const wrongCmd = cloneScenario('moderator', {
    moderatorProgress: { phaseId: SCENARIOS.moderator.phaseTiming.phaseId, allReceived: true, command: 'voting-close' },
  });
  assert.equal(store.authorizeModeratorCommand(state, wrongCmd).allowed, false);
  assert.equal(store.dispatchModeratorCommand(state, wrongCmd).ok, false);

  // Mismatched phaseId MUST fail closed
  const wrongPhase = cloneScenario('moderator', {
    moderatorProgress: { phaseId: 'demo-game-01:99:STALE_PHASE', allReceived: true, command: 'advance-night' },
  });
  assert.equal(store.authorizeModeratorCommand(state, wrongPhase).allowed, false);
  assert.equal(store.dispatchModeratorCommand(state, wrongPhase).ok, false);

  // Not ready (allReceived: false) MUST fail closed
  const notReady = cloneScenario('moderator', {
    moderatorProgress: { phaseId: SCENARIOS.moderator.phaseTiming.phaseId, allReceived: false, command: 'advance-night' },
  });
  assert.equal(store.authorizeModeratorCommand(state, notReady).allowed, false);
  assert.equal(store.dispatchModeratorCommand(state, notReady).ok, false);

  // Game mismatch MUST fail closed
  store.setGameContext(state, 'demo-game-02');
  assert.equal(store.authorizeModeratorCommand(state, SCENARIOS.moderator).allowed, false);
  store.setGameContext(state, 'demo-game-01');

  // Bidirectional transition: moderator -> viewerA exits moderator scenario and strips authority
  store.switchViewer(state, 'viewerA');
  assert.equal(state.authority, store.AUTHORITY.PLAYER);
  assert.equal(state.viewerKey, 'viewerA');
  assert.equal(state.scenarioId, 'night-select');
  assert.equal(store.authorizeModeratorCommand(state, SCENARIOS.moderator).allowed, false);
  assert.equal(store.dispatchModeratorCommand(state, SCENARIOS.moderator).ok, false);

  // Switching back night-select -> coordinator grants NO player action & NO moderator command on non-moderator phase
  store.switchViewer(state, 'coordinator');
  assert.equal(state.authority, store.AUTHORITY.COORDINATOR);
  assert.equal(store.authorizePlayerAction(state, SCENARIOS['night-select']).allowed, false);
  assert.equal(store.authorizeModeratorCommand(state, SCENARIOS['night-select']).allowed, false);
  assert.deepEqual(store.getViewerPrivateReceipts(state), []);
  assert.deepEqual(store.getSelectedSeatIds(state), []);
});
