import test from 'node:test';
import assert from 'node:assert/strict';
import {APPROVED_RULESET_VERSION} from '../dist/shared/contracts/index.js';
import {
  applyLife02Skill, CUPID_LINK, CUPID_SKILL, CUPID_USED, CUPID_VILLAGER,
  FULL50_LIFE02_M1_POLICY, resolveLife02Lethal, SEED_MARK, SLEEP_MARK,
  PROLONG_MARK, PROLONG_SKILL, expireLifeProlongations,
} from '../dist/backend/src/official/life02.js';
import {LIFE_COMPOSITION_VERSION} from '../dist/backend/src/official/lifecycle-composition.js';

// Deterministic LIFE-02 DEV roster. Use the real pairing path to derive group,
// audience and charge state. No repository fixtures or random role assignment.
function pair(targetIds = ['25', '64'], extra = []) {
  const participants = [8, 25, 27, 64, 97, ...extra].map(id => ({
    playerId: String(id), initialCharacterId: id, currentCharacterId: id,
    currentFaction: [8, 27].includes(id) ? 'phe3' : 'dan',
    life: 'ALIVE', publicReportedDead: false, winLinks: [], effects: [],
  }));
  const state = {
    gameId: 'cupid-closure', revision: 1, round: 1, phase: 'NIGHT_RESOLVE',
    ruleVersion: APPROVED_RULESET_VERSION, qaLife02Policy: FULL50_LIFE02_M1_POLICY,
    life02Composition: LIFE_COMPOSITION_VERSION, participants, links: [],
  };
  applyLife02Skill(state,
    {type: 'LINK_MODIFICATION', key: CUPID_LINK, targetId: targetIds[0], causeId: '27'},
    {actionId: 'match', playerId: '27', skillId: CUPID_SKILL, targetIds});
  return {state, cupid: participants.find(p => p.playerId === '27'), link: state.links[0]};
}

for (const phase of ['DAY_RESOLVE', 'NIGHT_RESOLVE']) {
  for (const first of ['25', '64']) {
    test(`CORE97 Cupid closes once, ${phase}, first death #${first}`, () => {
      const {state, cupid, link} = pair();
      state.phase = phase;
      const source = phase === 'DAY_RESOLVE' ? 'S11-V03' : 'OFFICIAL_CHAR_8_NIGHT_KILL';
      const events = resolveLife02Lethal(state, first, 'root', source);
      assert.equal(link.active, false);
      assert.equal(cupid.currentFaction, 'dan');
      assert.equal(cupid.currentCharacterId, 27);
      assert.equal(cupid.currentWinGroup, undefined);
      assert.deepEqual(cupid.winLinks, []);
      assert.equal(cupid.effects.filter(e => e.kind === CUPID_USED).length, 1);
      assert.equal(cupid.effects.filter(e => e.kind === CUPID_VILLAGER).length, 1);
      assert.deepEqual(events.filter(e => e.eventType === CUPID_VILLAGER), [{
        eventType: CUPID_VILLAGER, payload: {roleName: 'Dân thường'},
        visibility: 'PLAYER_PRIVATE', recipientId: '27', correlationId: 'root',
      }]);
      for (const id of link.memberIds) {
        assert.equal(events.filter(e => e.eventType === 'PLAYER_ELIMINATED' && e.payload.playerId === id).length, 1);
        assert.equal(events.filter(e => e.eventType === 'POST_ELIMINATION_CHAIN_CLOSED' && e.payload.victimId === id).length, 1);
        assert.deepEqual(resolveLife02Lethal(state, id, 'again', source), []);
      }
    });
  }
}

test('CORE97 Cupid never converts a dead member of a self-pair', () => {
  const {state, cupid, link} = pair(['27', '25']);
  const events = resolveLife02Lethal(state, '25', 'root', 'OFFICIAL_CHAR_8_NIGHT_KILL');
  assert.equal(link.active, false);
  assert.equal(cupid.life, 'DEAD_FINAL');
  assert.equal(cupid.currentFaction, 'phe3');
  assert(!events.some(e => e.eventType === CUPID_VILLAGER));
});

test('CORE97 a seeded partner keeps the link until actual death', () => {
  const {state, cupid, link} = pair();
  const partner = state.participants.find(p => p.playerId === '64');
  partner.effects.push({id: 'seed', sourceId: '97', kind: SEED_MARK});
  const events = resolveLife02Lethal(state, '25', 'root', 'OFFICIAL_CHAR_8_NIGHT_KILL');
  assert.equal(partner.life, 'HIBERNATING');
  assert(partner.effects.some(e => e.kind === SLEEP_MARK));
  assert.equal(link.active, true);
  assert.equal(cupid.currentWinGroup, link.id);
  assert(!events.some(e => e.eventType === CUPID_VILLAGER));
  state.round++;
  const final = resolveLife02Lethal(state, '64', 'second', 'OFFICIAL_CHAR_8_NIGHT_KILL');
  assert.equal(link.active, false);
  assert.equal(final.filter(e => e.eventType === CUPID_VILLAGER).length, 1);
  assert(!final.some(e => e.eventType === 'PLAYER_ELIMINATED'));
});

test('CORE97 VH26 prolonged outside Cupid retains life during conversion', () => {
  const {state, cupid} = pair(undefined, [51]);
  applyLife02Skill(state,
    {type: 'STATUS', key: PROLONG_MARK, targetId: '27', causeId: '51'},
    {actionId: 'ferry', playerId: '51', skillId: PROLONG_SKILL, targetIds: ['27']});
  resolveLife02Lethal(state, '27', 'root', 'OFFICIAL_CHAR_8_NIGHT_KILL');
  assert.equal(cupid.life, 'PROLONGED');
  state.phase = 'DAY_RESOLVE';
  const events = resolveLife02Lethal(state, '25', 'hang', 'S11-V03');
  assert.equal(cupid.life, 'PROLONGED');
  assert.equal(cupid.currentFaction, 'dan');
  assert.equal(events.filter(e => e.eventType === CUPID_VILLAGER).length, 1);
  assert(!expireLifeProlongations(state).some(e => e.eventType === CUPID_VILLAGER));
  assert.equal(cupid.life, 'DEAD_FINAL');
});
