import test from 'node:test';
import assert from 'node:assert/strict';
import {withKernel} from '../dist/backend/src/game/archive.js';
import {S13_SKILLS as skills, isS14PublicMuted, isS15VoteBlocked, s13UseCount} from '../dist/backend/src/official/s13-mechanics.js';
import {APPROVED_RULESET_VERSION, RULESET_VERSION} from '../dist/shared/contracts/index.js';
import {orderResolutionActions} from '../dist/backend/src/engine/queue.js';

const gameId = 'seal-test';
const seat = role => 'seat-' + role;
const commands = {84:skills.silence, 87:skills.sedative, 93:skills.exile};
function submit(engine, actor, target) {
  const state = engine.getInternalState(gameId);
  const key = [actor,target,state.round].join('-');
  return engine.submit({
    gameId, actionId:key, idempotencyKey:key, playerId:seat(actor), skillId:commands[actor],
    targetIds:[seat(target)], timestamp:1, payload:{},
    phase:state.phase, round:state.round, ruleVersion:state.ruleVersion
  });
}

function start(roles) {
  const old = process.env.WV_ARCHIVED_RULE_REGRESSION;
  try {
    delete process.env.WV_ARCHIVED_RULE_REGRESSION;
    return withKernel(undefined,false,engine=>{
      engine.createGame('seal',roles.map(characterId=>({characterId,playerId:seat(characterId)})),
        {gameId,seed:'vh08-seal'});
      engine.transition(gameId,'ROLE_ASSIGNED');
      engine.transition(gameId,'NIGHT_COLLECT');
    },true);
  } finally {
    if(old===undefined) delete process.env.WV_ARCHIVED_RULE_REGRESSION;
    else process.env.WV_ARCHIVED_RULE_REGRESSION=old;
  }
}
function step(previous,fn) {
  const result = withKernel(previous.archive,false,fn,true);
  assert.equal(result.replay.verified,true);
  assert.equal(result.state.ruleVersion,APPROVED_RULESET_VERSION);
  return result;
}
function resolve(engine) {
  engine.transition(gameId,'NIGHT_RESOLVE');
  engine.resolve(gameId);
  engine.transition(gameId,'NIGHT_FINALIZE');
  assert.equal(engine.completeVerifiedKnightSolo(gameId).completed,false);
  engine.transition(gameId,'DAY_DISCUSS');
}

for(const roles of [[74,84,93,94],[74,84,87,93,94]]) {
  for(const actor of roles.filter(id=>id===84||id===87)) {
    for(const reverse of [false,true]) {
      test(`VH08 #93 seals #${actor} in ${roles} with reversed submissions=${reverse}`,()=>{
        const queued=step(start(roles),engine=>{
          assert.throws(()=>submit(engine,93,93),{code:'TARGET_INVALID'});
          const actions=[[93,actor],[actor,74]];
          for(const [who,target] of reverse?actions.reverse():actions)
            assert.equal(submit(engine,who,target).status,'ACCEPTED');
        });
        const day=step(queued,engine=>{
          assert.equal(submit(engine,93,actor).duplicate,true);
          resolve(engine);
          assert.throws(()=>submit(engine,93,94),{code:'OUT_OF_PHASE'});
          for(const viewer of roles)
            assert.ok(!engine.projectVisibleEvents(gameId,seat(viewer)).some(e=>e.eventType==='ACTION_CANCELLED'));
        });
        const cancelled=day.events.filter(e=>e.eventType==='ACTION_CANCELLED');
        assert.deepEqual(cancelled.map(e=>[e.actorId,e.payload.reason]),[[seat(actor),'SKILL_LOCKED']]);
        assert.equal(s13UseCount(day.state,seat(actor),commands[actor]),0);
        assert.equal(s13UseCount(day.state,seat(93),skills.exile),1);
        for(const id of [actor,74]){
          assert.equal(isS14PublicMuted(day.state,seat(id)),id===actor);
          assert.equal(isS15VoteBlocked(day.state,seat(id)),id===actor);
        }
        const next=step(day,engine=>{
          engine.openVoting(gameId);
          engine.closeVoting(gameId);
          assert.equal(engine.getInternalState(gameId).phase,'NIGHT_COLLECT');
          submit(engine,actor,74);
          resolve(engine);
        });
        assert.ok(isS14PublicMuted(next.state,seat(74)));
        assert.equal(isS15VoteBlocked(next.state,seat(74)),actor===87);
        assert.equal(s13UseCount(next.state,seat(actor),commands[actor]),1);
        assert.ok(!isS14PublicMuted(next.state,seat(actor)));
      });
    }
  }
}

test('Seal does not cancel an unrelated equal-priority action',()=>{
  const day=step(start([74,84,87,93,94]),engine=>{
    submit(engine,87,74);
    submit(engine,84,94);
    submit(engine,93,84);
    resolve(engine);
  });
  assert.ok(isS15VoteBlocked(day.state,seat(74)));
  assert.equal(s13UseCount(day.state,seat(87),skills.sedative),1);
  assert.equal(s13UseCount(day.state,seat(84),skills.silence),0);
  assert.ok(!isS14PublicMuted(day.state,seat(94)));
});

test('Archived adapter ordering remains unchanged',()=>{
  const input=[93,84].map(id=>({rule:{priority:8},item:{action:{
    skillId:commands[id],playerId:seat(id),targetIds:[seat(id===93?84:74)]}}}));
  const ordered=orderResolutionActions({ruleVersion:RULESET_VERSION,phase:'NIGHT_RESOLVE'},input);
  assert.deepEqual(ordered,[input[1],input[0]]);
});
