import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {GameCoordinator} from '../dist/backend/src/game/coordinator.js';
import {SqliteMultiplayerStore} from '../dist/backend/src/multiplayer/sqlite-store.js';
import {projectEvents} from '../dist/backend/src/engine/visibility.js';
import {defenseDevelopmentKey} from '../dist/backend/src/official/defense-development.js';
import {NATIVE_DEV_SCOPE, nativeDevelopmentComposition, nativeDevelopmentKey} from '../dist/backend/src/official/native-development.js';
import {APPROVED_RULESET_VERSION, LEGACY_RULESET_VERSION} from '../dist/shared/contracts/index.js';

const pendingAL = [[11,25,76],[25,50,74],[11,25,50,74],[25,31,50,74],[9,25,50,74]];
const pendingAM = [[8,28,74],[8,9,28],[8,9,28,74],[8,25,28,74],[8,9,25,28,74],
  [8,25,28],[8,9,25,28],[8,25,63],[8,25,63,74],[25,28,55],[25,28,37]];
const stateFor = ids => ({
  gameId:'example', ruleVersion:APPROVED_RULESET_VERSION, nativeDevelopmentScope:NATIVE_DEV_SCOPE,
  links:[], participants:ids.map(id => ({
    playerId:String(id), initialCharacterId:id, currentCharacterId:id, life:'ALIVE', winLinks:[], effects:[]
  }))
});
const visible = {eventType:'PHASE_CHANGED',visibility:'ROOM_PUBLIC',payload:{phase:'DAY_DISCUSS'}};
const stream = (...events) => events.map((e,i) => ({...e,sequence:i+1}));

test('CORE97 private actions cannot change visible ordinals in 5 AL, 11 AM or persisted release projections', () => {
  const gated = {...stateFor([25,74,76]),nativeReleaseVersion:'WV-NORMAL-NIGHTMARE-OBSERVERS-01'};
  for (const s of [...pendingAL.map(stateFor), ...pendingAM.map(stateFor), gated]) {
    assert(nativeDevelopmentComposition(s.participants.map(p=>p.initialCharacterId)));
    const [actor,other] = s.participants;
    const viewer = {viewerId:other.playerId};
    const events = stream(visible,
      {eventType:'ACTION_ACCEPTED',visibility:'SERVER_INTERNAL'},
      {eventType:'VOTE_INTENT_RECORDED',visibility:'PLAYER_PRIVATE',recipientId:actor.playerId},
      {eventType:'GAME_GROUP_CHAT',visibility:'GROUP_RESTRICTED',audience:[actor.playerId]},
      {eventType:'PRIVATE_TEAM',visibility:'FACTION_RESTRICTED',audience:[actor.playerId]},
      visible);
    const view = projectEvents(s, events, viewer);
    assert.deepEqual(view, projectEvents(s, stream(visible,visible), viewer));
    assert.deepEqual(view.map(e=>e.seq),[1,2]);
    assert.deepEqual(projectEvents(s,events,{...viewer,admin:true}).map(e=>e.seq),[1,2,3,4,5,6]);
    assert.equal(events.at(-1).sequence,6);
  }
});

test('CORE97 archived unscoped ledger IDs remain stable', () => {
  const {nativeDevelopmentScope,...legacy} = stateFor([25,74]);
  legacy.ruleVersion = LEGACY_RULESET_VERSION;
  const events = stream(visible,{eventType:'ACTION_RESOLVED',visibility:'SERVER_INTERNAL'},visible);
  assert.deepEqual(projectEvents(legacy,events,{viewerId:'25'}).map(e=>e.eventId),['example:1','example:3']);
});

async function openMatch(t, ids=[25,50,74], deckKey=nativeDevelopmentKey, flag='WV_NATIVE_DEV_NORMAL') {
  const dir = mkdtempSync(join(tmpdir(),'core97-inspection-'));
  // CI defaults to archived rules. These rooms specifically require the
  // current native DEV registry. Restore the enclosing suite on failure too.
  const keys = [flag, 'WV_ARCHIVED_RULE_REGRESSION'];
  const previous = keys.map(k=>process.env[k]);
  delete process.env.WV_ARCHIVED_RULE_REGRESSION;
  process.env[flag] = '1';
  let store;
  t.after(async () => {
    keys.forEach((k,i)=>{
      if (previous[i]===undefined) delete process.env[k];
      else process.env[k] = previous[i];
    });
    await store?.close();
    rmSync(dir,{recursive:true,force:true});
  });
  async function restart() {
    await store?.close();
    store = new SqliteMultiplayerStore(join(dir,'test.sqlite'));
    return new GameCoordinator(store,{testMode:false,officialTestMode:false,publicOrdinaryVote:true});
  }
  const game = await restart();
  const users = ['alice-001','bravo-002','chloe-003'], host = users[0];
  for (const id of users) await store.createAccount({id,publicId:id,username:id,displayName:id,passwordHash:'unused',createdAt:1});
  const room = await store.createRoom({id:'privacy-room',name:'Privacy',hostId:host,capacity:users.length,createdAt:1});
  for (const id of users.slice(1)) await store.joinRoom(room.id,id,2);
  await store.setRoomLocked(room.id,host,true);
  let current = await store.configureNormalRoom(room.id,host,deckKey(ids));
  for (const id of users) current = await store.setRoomReady(room.id,id,true,current.revision);
  const {gameId} = await game.start(room.id,host,{
    mode:'NORMAL_GAMEPLAY',rulePack:'OFFICIAL_ROLE_INSPECTION_V1',characterIds:ids,idempotencyKey:'privacy-start'
  },new Set(users));
  const byRole = {};
  for (const id of users) {
    const view = await game.view(gameId,id);
    byRole[view.players.find(p=>p.self).self.currentCharacterId] = id;
  }
  return {game,gameId,byRole,users,host,restart};
}

for (const order of [[25,74,50],[50,74,25]]) {
  test('CORE97 SQLite replay protects aura and cancelled exact scan, submission '+order.join('/'), async t => {
    const {game,gameId,byRole,users,host,restart} = await openMatch(t);
    const wolf = byRole[50];
    const before = await game.replay(gameId,wolf);
    await assert.rejects(game.replay(gameId,'outsider'),{code:'FORBIDDEN'});
    for (const role of order) {
      const command = {
        skillId:role===50?'official.50.numb':'official.'+role+'.inspect-role',
        targetIds:[role===50?byRole[74]:wolf],
        actionId:'privacy-'+role,idempotencyKey:'request-'+role
      };
      assert.equal((await game.submit(gameId,byRole[role],command)).duplicate,false);
      assert.equal((await game.submit(gameId,byRole[role],command)).duplicate,true);
    }
    assert.deepEqual(await game.replay(gameId,wolf),before);
    for (const user of users) {
      const {nightConfirmation} = await game.view(gameId,user);
      if (nightConfirmation?.canConfirm) await game.confirmNight(gameId,user,{phaseId:nightConfirmation.phaseId});
    }
    const {hostProgress,revision} = await game.view(gameId,host);
    const result = await game.advanceNight(gameId,host,{phaseId:hostProgress.phaseId,expectedRevision:revision});
    assert.equal(result.phase,'DAY_DISCUSS');
    assert(!('cancelled' in result));
    const snapshots = new Map();
    for (const role of [25,50,74]) {
      const events = await game.visibleEvents(gameId,byRole[role]);
      const replay = await game.replay(gameId,byRole[role]);
      assert(replay.verified && replay.roleAssignmentsVerified);
      assert.equal(replay.eventCountScope,'AUTHORIZED_VIEW');
      assert.equal(replay.events,events.length);
      assert(!('draws' in replay || 'revision' in replay));
      assert(events.every((e,i)=>e.seq===i+1 && e.eventId===gameId+':visible:'+(i+1)));
      assert.deepEqual(events.filter(e=>e.eventType==='SEER_AURA_OBSERVED').map(e=>e.payload.verdict),role===25?['Ác']:[]);
      assert.equal(events.some(e=>e.eventType==='SKILL_LOCK_NOTICE'),role===74);
      assert(!events.some(e=>['ROLE_OBSERVED','ACTION_CANCELLED','ACTION_ACCEPTED'].includes(e.eventType)));
      snapshots.set(role,{events,replay});
    }
    delete process.env.WV_NATIVE_DEV_NORMAL;
    const reopened = await restart();
    for (const [role,{events,replay}] of snapshots) {
      assert.deepEqual(await reopened.visibleEvents(gameId,byRole[role]),events);
      assert.deepEqual(await reopened.replay(gameId,byRole[role]),replay);
    }
  });
}

test('CORE97 defense replay counts only the same events as the participant view',async t => {
  const {game,gameId,byRole} = await openMatch(t,[1,9,25],defenseDevelopmentKey,'WV_DEFENSE_DEV_NORMAL');
  const before = await game.replay(gameId,byRole[9]);
  await game.submit(gameId,byRole[25],{
    skillId:'official.25.inspect-role',targetIds:[byRole[1]],actionId:'aura-001',idempotencyKey:'aura-key-001'
  });
  assert.deepEqual(await game.replay(gameId,byRole[9]),before);
  assert.equal(before.eventCountScope,'AUTHORIZED_VIEW');
  assert.equal(before.events,(await game.visibleEvents(gameId,byRole[9])).length);
});
