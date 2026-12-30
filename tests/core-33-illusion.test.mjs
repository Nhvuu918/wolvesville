import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {EngineService} from '../dist/backend/src/engine/service.js';
import {RuleRegistry} from '../dist/backend/src/engine/rules.js';
import {SqliteRepository} from '../dist/backend/src/persistence/sqlite.js';
import {registerS13Mechanics,s13UseCount} from '../dist/backend/src/official/s13-mechanics.js';
import {registerOfficialInspection,INSPECTION_SKILLS,SEER_AURA_RULE,officialSeerAura} from '../dist/backend/src/official/inspection-rules.js';
import {ILLUSION_SKILL,registerIllusionDev,applyInspectionWithIllusionDev} from '../dist/backend/src/official/deceiver-illusion.js';
import {REVENGE_SKIP} from '../dist/backend/src/official/post-hanging-revenge.js';
import {withKernel} from '../dist/backend/src/game/archive.js';

const id='illusion';
const seat=n=>'p'+n;
const deck=[25,33,74,84];
function setup(t,roles=deck,nativeDevelopment=true){
  const dir=mkdtempSync(join(tmpdir(),'wv33-'));
  const env=['WV_ARCHIVED_RULE_REGRESSION','NODE_ENV','WV_NATIVE_DEV_NORMAL'];
  const old=env.map(k=>process.env[k]);
  let repo;
  t.after(()=>{
    repo?.close();
    rmSync(dir,{recursive:true,force:true});
    env.forEach((key,i)=>{if(old[i]===undefined)delete process.env[key];else process.env[key]=old[i]});
  });
  delete process.env.WV_ARCHIVED_RULE_REGRESSION;
  process.env.NODE_ENV='test';
  process.env.WV_NATIVE_DEV_NORMAL='1';
  function open(){
    repo?.close();
    repo=new SqliteRepository(join(dir,'game.sqlite'));
    const registry=registerS13Mechanics(registerOfficialInspection(new RuleRegistry()));
    registerIllusionDev(registry);
    return new EngineService(repo,registry);
  }
  const engine=open();
  engine.createGame('room',roles.map(characterId=>({characterId,playerId:seat(characterId)})),
    {gameId:id,seed:'dev-33-fixed',nativeDevelopment});
  engine.transition(id,'ROLE_ASSIGNED');
  engine.transition(id,'NIGHT_COLLECT');
  return {engine,open};
}
function act(engine,role,skillId=role===33?ILLUSION_SKILL:INSPECTION_SKILLS[role],
             targets=role===33?[]:[33],suffix=''){
  const {ruleVersion,round,phase}=engine.getInternalState(id);
  const key=[role,skillId,round,suffix].join('-');
  return engine.submit({gameId:id,playerId:seat(role),skillId,actionId:key,idempotencyKey:key,
    phase,round,ruleVersion,timestamp:1,payload:{},targetIds:targets.map(seat)});
}
function dawn(e) {
  e.transition(id,'NIGHT_RESOLVE');
  e.resolve(id);
  e.transition(id,'NIGHT_FINALIZE');
  assert.equal(e.completeVerifiedKnightSolo(id).completed,false);
  e.transition(id,'DAY_DISCUSS');
}
function observations(engine,role,type) {
  return engine.projectVisibleEvents(id,seat(role)).filter(e=>e.eventType===type).map(e=>e.payload);
}
for(const roles of [deck,[25,28,33,74],[25,33,74,88]]){
  for(const first of [true,false]){
    test(`DEV #33 aura only, ${roles} illusion first=${first}`,t=>{
      const {engine,open}=setup(t,roles);
      for(const actor of first?[33,25,74]:[74,25,33])assert.equal(act(engine,actor).status,'ACCEPTED');
      const loaded=open();
      assert.ok(act(loaded,33).duplicate);
      assert.throws(()=>act(loaded,33,ILLUSION_SKILL,[],'again'),{code:'RESOURCE_INSUFFICIENT'});
      dawn(loaded);
      assert.throws(()=>act(loaded,33,ILLUSION_SKILL,[],'day'),{code:'OUT_OF_PHASE'});
      const resumed=open();
      assert.ok(resumed.replay(id).verified);
      for(const who of roles){
        assert.deepEqual(observations(resumed,who,'SEER_AURA_OBSERVED').map(p=>p.verdict),who===25?['Thiện']:[]);
        assert.deepEqual(observations(resumed,who,'ROLE_OBSERVED').map(p=>p.characterId),who===74?[33]:[]);
        assert.equal(observations(resumed,who,'DEV_ILLUSION_COMMITTED').length,0);
      }
      assert.equal(s13UseCount(resumed.getInternalState(id),seat(33),ILLUSION_SKILL),1);
      resumed.openVoting(id);
      resumed.closeVoting(id);
      assert.equal(resumed.getInternalState(id).phase,'NIGHT_COLLECT');
      assert.throws(()=>act(resumed,33),{code:'RESOURCE_INSUFFICIENT'});
      act(resumed,25);
      dawn(resumed);
      assert.deepEqual(observations(resumed,25,'SEER_AURA_OBSERVED').map(p=>p.verdict),['Thiện','Ác']);
      assert.ok(resumed.replay(id).verified);
    });
  }
}
test('DEV #33 action commits without a scan and does not prevent hanging or revenge closure',t=>{
  const {engine,open}=setup(t);
  assert.throws(()=>act(engine,25,ILLUSION_SKILL,[]),{code:'UNAUTHORIZED'});
  assert.throws(()=>act(engine,33,ILLUSION_SKILL,[25]),{code:'TARGET_INVALID'});
  act(engine,33);
  dawn(engine);
  assert.equal(s13UseCount(engine.getInternalState(id),seat(33),ILLUSION_SKILL),1);
  engine.openVoting(id);
  engine.submitVoteIntent(id,seat(25),seat(33),'ballot-illusion-01','vote-illusion-01',engine.getInternalState(id).revision);
  engine.closeVoting(id);
  assert.equal(engine.getInternalState(id).completed,false);
  const e=open();
  act(e,33,REVENGE_SKIP);
  assert.equal(e.getInternalState(id).completed,true);
  assert.deepEqual(e.getInternalState(id).winnerIds.sort(),[25,74,84].map(seat));
  assert.ok(e.replay(id).verified);
});
test('DEV #33 does not mask a different seat or disclose whether it was scanned',t=>{
  const {engine}=setup(t,[25,28,33,74]);
  act(engine,33);
  act(engine,25,INSPECTION_SKILLS[25],[28]);
  dawn(engine);
  assert.equal(observations(engine,33,'SEER_AURA_OBSERVED').length,0);
  assert.deepEqual(observations(engine,25,'SEER_AURA_OBSERVED').map(p=>p.verdict),['Không xác định']);
});
test('DEV #33 is absent from regular archive factory and denied without exact scope',t=>{
  const {engine}=setup(t,deck,false);
  assert.throws(()=>act(engine,33),{code:'RULE_UNRESOLVED'});
  const result=withKernel(undefined,false,e=>{
    e.createGame('room',deck.map(characterId=>({characterId,playerId:seat(characterId)})),
      {gameId:id,seed:'no-illusion',nativeDevelopment:true});
    e.transition(id,'ROLE_ASSIGNED');
    e.transition(id,'NIGHT_COLLECT');
    assert.throws(()=>act(e,33),{code:'RULE_UNRESOLVED'});
    act(e,25);
    dawn(e);
    assert.equal(observations(e,25,'SEER_AURA_OBSERVED')[0].verdict,'Ác');
  },true);
  assert.ok(result.replay.verified);
  process.env.NODE_ENV='production';
  assert.throws(()=>registerIllusionDev(new RuleRegistry()),{code:'RULE_UNRESOLVED'});
});
test('DEV #33 fails closed on disabled scope before debit and resumes from the same queue',t=>{
  const {engine,open}=setup(t);
  act(engine,33);
  act(engine,25);
  engine.transition(id,'NIGHT_RESOLVE');
  delete process.env.WV_NATIVE_DEV_NORMAL;
  assert.throws(()=>engine.resolve(id),{code:'RULE_UNRESOLVED'});
  assert.equal(s13UseCount(engine.getInternalState(id),seat(33),ILLUSION_SKILL),0);
  assert.equal(observations(engine,25,'SEER_AURA_OBSERVED').length,0);
  process.env.WV_NATIVE_DEV_NORMAL='1';
  const resumed=open();
  resumed.resolve(id);
  assert.equal(s13UseCount(resumed.getInternalState(id),seat(33),ILLUSION_SKILL),1);
  assert.equal(observations(resumed,25,'SEER_AURA_OBSERVED')[0].verdict,'Thiện');
  assert.ok(resumed.replay(id).verified);
});

test('DEV #33 only masks a validated private observation, never the source aura',t=>{
  const {engine}=setup(t);
  act(engine,33);
  engine.transition(id,'NIGHT_RESOLVE');
  engine.resolve(id);
  const s=engine.getInternalState(id);
  const a={gameId:id,skillId:INSPECTION_SKILLS[25],playerId:seat(25),targetIds:[seat(33)],
    phase:'NIGHT_COLLECT',round:s.round,ruleVersion:s.ruleVersion,actionId:'scan',idempotencyKey:'scan',timestamp:1,payload:{}};
  const e={type:'INFORMATION_RESULT',visibility:'PLAYER_PRIVATE',recipientId:seat(25),
    targetId:seat(33),key:SEER_AURA_RULE,value:'Ác'};
  assert.equal(officialSeerAura(s,seat(33)),'Ác');
  assert.throws(()=>applyInspectionWithIllusionDev(s,{...e,value:'Thiện'},a),{code:'RULE_UNRESOLVED'});
  assert.throws(()=>applyInspectionWithIllusionDev(s,{...e,recipientId:seat(74)},a),{code:'RULE_UNRESOLVED'});
  assert.equal(applyInspectionWithIllusionDev(s,e,a).payload.verdict,'Thiện');
  assert.equal(e.value,'Ác');
  assert.equal(officialSeerAura(s,seat(33)),'Ác');
});
