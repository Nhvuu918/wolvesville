import test from 'node:test';
import assert from 'node:assert/strict';
import {withKernel} from '../dist/backend/src/game/archive.js';
import {REDIRECT_SKILLS,redirectUses} from '../dist/backend/src/official/deep-redirect.js';
import {KNIGHT_SKILL} from '../dist/backend/src/official/solo-rules.js';
import {APPROVED_RULESET_VERSION} from '../dist/shared/contracts/index.js';

const gameId='flag-closure';
const seat=role=>'player-'+role;
function command(role,skillId,targets) {
  const key='night-2-'+role;
  return {gameId,actionId:key,idempotencyKey:key,playerId:seat(role),targetIds:targets.map(seat),
    phase:'NIGHT_COLLECT',round:2,skillId,ruleVersion:APPROVED_RULESET_VERSION,timestamp:1,payload:{}};
}

function dawn(engine) {
  engine.transition(gameId,'NIGHT_RESOLVE');
  engine.resolve(gameId);
  engine.transition(gameId,'NIGHT_FINALIZE');
  return engine.completeVerifiedKnightSolo(gameId);
}

function start(roles,hang) {
  const old={WV_ARCHIVED_RULE_REGRESSION:process.env.WV_ARCHIVED_RULE_REGRESSION,
    WV_NATIVE_DEV_NORMAL:process.env.WV_NATIVE_DEV_NORMAL,NODE_ENV:process.env.NODE_ENV};
  try {
    delete process.env.WV_ARCHIVED_RULE_REGRESSION;
    process.env.WV_NATIVE_DEV_NORMAL='1';
    process.env.NODE_ENV='test';
    return withKernel(undefined,false,engine=>{
      engine.createGame('flag-room',roles.map(characterId=>({playerId:seat(characterId),characterId})),
        {gameId,seed:'fixed-flag-closure',nativeDevelopment:true});
      engine.transition(gameId,'ROLE_ASSIGNED');
      engine.transition(gameId,'NIGHT_COLLECT');
      assert.equal(dawn(engine).completed,false);
      engine.transition(gameId,'DAY_DISCUSS');
      engine.openVoting(gameId);
      if(hang)engine.submitVoteIntent(gameId,seat(8),seat(25),'flag-ballot','flag-vote');
      engine.closeVoting(gameId);
    },true);
  } finally {
    for(const [key,value] of Object.entries(old)) {
      if(value===undefined)delete process.env[key];
      else process.env[key]=value;
    }
  }
}

for(const variant of ['redirect first','attack first','Knight sole survivor','no previous gate']) {
  test('CORE97 #63 final state after night two, '+variant,()=>{
    const direct=variant==='Knight sole survivor',hang=variant!=='no previous gate';
    const roles=direct?[8,25,63]:[8,25,63,74];
    const expected=(direct?[8]:[25,63,74]).map(seat);
    const night=start(roles,hang);
    assert.equal(night.replay.verified,true);
    assert.equal(night.state.phase,'NIGHT_COLLECT');
    assert.equal(night.state.round,2);
    assert.deepEqual(night.state.resolutionGate,hang?{status:'CONTINUE',round:1}:undefined);
    const actions=[command(8,KNIGHT_SKILL,[direct?63:74])];
    if(!direct)actions.push(command(63,REDIRECT_SKILLS.flag,[74,8]));
    if(variant==='redirect first')actions.reverse();
    const queued=withKernel(night.archive,false,engine=>{
      for(const action of actions)assert.equal(engine.submit(action).status,'ACCEPTED');
    },true);
    const end=withKernel(queued.archive,false,engine=>{
      assert.equal(engine.submit(actions[0]).duplicate,true);
      assert.equal(dawn(engine).completed,true);
    },true);
    assert.equal(end.replay.verified,true);
    assert.deepEqual(end.state.winnerIds,expected);
    assert.equal(redirectUses(end.state,seat(63)),direct?0:1);
    assert.deepEqual(end.state.resolutionGate,hang?{status:'GAME_COMPLETED',round:2}:undefined);
    const reopened=withKernel(end.archive,false,engine=>{
      for(const action of actions)assert.deepEqual(engine.submit(action),
        {duplicate:true,status:'RESOLVED',actionId:action.actionId});
      for(const viewer of roles.map(seat)) {
        const view=engine.project(gameId,viewer);
        assert.equal(view.completed,true);
        assert.equal(view.phase,'GAME_COMPLETED');
        assert.equal(view.resolutionStatus,hang?'GAME_COMPLETED':undefined);
        assert.deepEqual(view.winnerIds,expected);
        const events=engine.projectVisibleEvents(gameId,viewer);
        assert.equal(events.filter(e=>e.eventType==='MATCH_COMPLETED').length,1);
        assert.ok(!events.some(e=>['RESOLUTION_GATE','MATCH_COMPLETION_AUDIT','S15_DEEP_REDIRECT_PLACED'].includes(e.eventType)));
      }
    },true);
    assert.equal(reopened.replay.verified,true);
    assert.deepEqual(reopened.state,end.state);
    assert.deepEqual(reopened.events,end.events);
  });
}
