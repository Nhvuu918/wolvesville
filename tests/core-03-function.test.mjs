import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {APPROVED_RULESET_VERSION,RULESET_VERSION} from '../dist/shared/contracts/index.js';
import {SqliteRepository} from '../dist/backend/src/persistence/sqlite.js';
import {EngineService} from '../dist/backend/src/engine/service.js';
import {makeRuleContext,RuleRegistry} from '../dist/backend/src/engine/rules.js';
import {validateAction,canResolveAccepted} from '../dist/backend/src/engine/validate.js';
import {createFixtureRegistry} from '../dist/backend/src/fixtures/test-adapters.js';
import {FUNCTION_SCAN,registerFunctionInspectionTest} from '../dist/backend/src/experimental/function-inspection.js';
import {officialSeerAura,officialInspectedRole} from '../dist/backend/src/official/inspection-rules.js';

const id='function-03',roster=[3,25,31,32,33,36,74],seat=n=>'seat-'+roster.indexOf(n);
const multi='mục tiêu có đa kĩ năng';
function setup(t,fixtures=true,roles=roster){
  const path=mkdtempSync(join(tmpdir(),'function-03-'));
  const vars=['NODE_ENV','WV_ARCHIVED_RULE_REGRESSION'],old=vars.map(k=>process.env[k]);
  let repo,service;
  t.after(()=>{
    repo?.close();
    rmSync(path,{recursive:true,force:true});
    vars.forEach((k,i)=>{if(old[i]===undefined)delete process.env[k];else process.env[k]=old[i]});
  });
  process.env.NODE_ENV='test';
  delete process.env.WV_ARCHIVED_RULE_REGRESSION;
  const registry=createFixtureRegistry();
  registerFunctionInspectionTest(registry);
  function reopen(){
    repo?.close();
    repo=new SqliteRepository(join(path,'game.db'));
    service=new EngineService(repo,registry,undefined,fixtures);
  }
  reopen();
  service.createGame('room',roles.map(characterId=>({characterId,playerId:seat(characterId)})),{gameId:id,seed:'fixed-03'});
  const phase=p=>service.transition(id,p);
  phase('ROLE_ASSIGNED');
  phase('NIGHT_COLLECT');
  const state=()=>service.getInternalState(id);
  const command=(target,actor=3,skillId=FUNCTION_SCAN,payload={})=>{
    const key=[seat(actor),seat(target),skillId,state().round].join('-');
    return {gameId:id,actionId:key,idempotencyKey:key,playerId:seat(actor),skillId,targetIds:[seat(target)],
      ruleVersion:state().ruleVersion,phase:'NIGHT_COLLECT',round:state().round,timestamp:1,payload};
  };
  return {reopen,phase,command,state,registry,submit:a=>service.submit(a),resolve:()=>service.resolve(id),
    observations:n=>service.projectVisibleEvents(id,seat(n)).filter(e=>e.eventType==='PRIVATE_INFORMATION'),
    replay:()=>service.replay(id)};
}

for(const [role,value] of [[25,'soi'],[74,'soi'],[31,'bảo vệ'],[32,'giết người'],[33,multi],[36,multi]]){
  test('CORE03 fixture private function of #'+role,t=>{
    const f=setup(t);
    assert.equal(f.state().ruleVersion,RULESET_VERSION);
    const a=f.command(role,3,FUNCTION_SCAN,{recipientId:seat(33),value:'fake'});
    assert.equal(f.submit(a).status,'ACCEPTED');
    f.reopen();
    assert.equal(f.submit(a).duplicate,true);
    assert.throws(()=>f.submit({...a,targetIds:[seat(3)]}),{code:'IDEMPOTENCY_CONFLICT'});
    assert.throws(()=>f.submit(f.command(role===25?31:25)),{code:'RESOURCE_INSUFFICIENT'});
    f.phase('NIGHT_RESOLVE');
    assert.equal(f.resolve().resolved,1);
    f.reopen();
    assert.equal(f.replay().verified,true);
    assert.equal(f.submit(a).status,'RESOLVED');
    assert.equal(f.resolve().resolved,0);
    for(const viewer of roster){
      const observed=f.observations(viewer);
      assert.deepEqual(observed.map(e=>e.payload),viewer===3?[{observation:value,actionId:a.actionId}]:[]);
    }
    for(const phase of ['NIGHT_FINALIZE','DAY_DISCUSS','DAY_RESOLVE','NIGHT_COLLECT'])f.phase(phase);
    assert.equal(f.submit(f.command(role)).status,'ACCEPTED');
  });
}

for(const first of [true,false])test('CORE03 lock before scan, scan submitted first='+first,t=>{
  const f=setup(t);
  const a=f.command(36),lock=f.command(3,25,'fixture.block',{skill:FUNCTION_SCAN});
  for(const cmd of first?[a,lock]:[lock,a])f.submit(cmd);
  f.phase('NIGHT_RESOLVE');
  assert.equal(f.resolve().cancelled,1);
  assert.equal(f.submit(a).status,'CANCELLED');
  assert.deepEqual(f.observations(3),[]);
  assert.equal(f.replay().verified,true);
});

test('CORE03 refuses wrong actor, self, stale or multiple targets',t=>{
  const f=setup(t),a=f.command(25);
  assert.throws(()=>f.submit(f.command(25,33)),{code:'UNAUTHORIZED'});
  assert.throws(()=>f.submit(f.command(3)),{code:'TARGET_INVALID'});
  assert.throws(()=>f.submit({...a,targetIds:[seat(25),seat(31)]}),{code:'TARGET_INVALID'});
  assert.throws(()=>f.submit({...a,round:2}),{code:'OUT_OF_PHASE'});
});

test('CORE03 refuses unsupported deck for all targets without identifying #81',t=>{
  const other=setup(t,true,[3,25,31,32,33,36,81]);
  for(const role of [25,81])assert.throws(()=>other.submit(other.command(role)),{code:'RULE_UNRESOLVED'});
});

test('CORE03 PH-01 preserves an accepted scan after actor death',t=>{
  const f=setup(t),a=f.command(31);
  f.submit(a);
  for(const k of ['fixture.damage','fixture.finalize'])f.submit(f.command(3,25,k));
  f.phase('NIGHT_RESOLVE');
  f.resolve();
  assert.equal(f.state().participants.find(p=>p.playerId===seat(3)).life,'DEAD_FINAL');
  assert.equal(f.submit(a).status,'RESOLVED');
  assert.equal(f.observations(3)[0].payload.observation,'bảo vệ');
  assert.equal(f.replay().verified,true);
});

test('CORE03 refuses a new scan when #3 is the last wolf',t=>{
  const f=setup(t);
  for(const k of ['fixture.damage','fixture.finalize'])f.submit(f.command(33,25,k));
  f.phase('NIGHT_RESOLVE');
  f.resolve();
  assert.equal(f.state().participants.find(p=>p.playerId===seat(33)).life,'DEAD_FINAL');
  for(const phase of ['NIGHT_FINALIZE','DAY_DISCUSS','DAY_RESOLVE','NIGHT_COLLECT'])f.phase(phase);
  assert.throws(()=>f.submit(f.command(31)),{code:'RULE_UNRESOLVED'});
});

test('CORE03 rollback instead of guessing a queued conversion across PH-01',t=>{
  const f=setup(t);
  f.submit(f.command(36));
  for(const k of ['fixture.damage','fixture.finalize'])f.submit(f.command(33,25,k));
  f.phase('NIGHT_RESOLVE');
  const before=f.state();
  assert.throws(f.resolve,{code:'RULE_UNRESOLVED'});
  f.reopen();
  assert.deepEqual(f.state(),before);
  assert.deepEqual(f.observations(3),[]);
  assert.equal(f.replay().verified,true);
});

test('CORE03 1.3.3 contract differs from #25 aura and #74 identity, unavailable in normal service',t=>{
  const f=setup(t,false);
  const a=f.command(36),s=f.state();
  assert.equal(s.ruleVersion,APPROVED_RULESET_VERSION);
  assert.throws(()=>new RuleRegistry().get(FUNCTION_SCAN,s.ruleVersion),{code:'RULE_UNRESOLVED'});
  assert.throws(()=>f.submit(a),{code:'RULE_UNRESOLVED'});
  const rule=f.registry.get(FUNCTION_SCAN,s.ruleVersion);
  validateAction(s,a,rule);
  rule.validateSubmission(s,a);
  const night=f.phase('NIGHT_RESOLVE');
  assert.equal(canResolveAccepted(night,a,rule),'OK');
  const ctx=makeRuleContext(night,a,[]);
  assert.deepEqual(rule.evaluate(night,a,ctx),[{type:'INFORMATION_RESULT',key:'FUNCTION_CATEGORY',
    targetId:seat(36),recipientId:seat(3),visibility:'PLAYER_PRIVATE',value:multi}]);
  assert.equal(officialSeerAura(night,seat(36)),'Thiện');
  assert.equal(officialInspectedRole(night,seat(36)),36);
  process.env.NODE_ENV='production';
  assert.throws(()=>registerFunctionInspectionTest(new RuleRegistry()),{code:'RULE_UNRESOLVED'});
  assert.throws(()=>rule.evaluate(night,a,ctx),{code:'RULE_UNRESOLVED'});
});
