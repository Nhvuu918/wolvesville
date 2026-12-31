import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {EngineService} from '../dist/backend/src/engine/service.js';
import {RuleRegistry} from '../dist/backend/src/engine/rules.js';
import {canResolveAccepted} from '../dist/backend/src/engine/validate.js';
import {SqliteRepository} from '../dist/backend/src/persistence/sqlite.js';
import {registerOfficialInspection,INSPECTION_SKILLS,isApprovedInspectionDeck} from '../dist/backend/src/official/inspection-rules.js';
import {registerS13Mechanics,S13_SKILLS,S13_STATUS,s13UseCount,s14AttackAllowed} from '../dist/backend/src/official/s13-mechanics.js';
import {SOI_GAI_DOC_INJURY,SOI_GAI_DOC_RULE_ID,hasActiveSoiGaiDocInjury} from '../dist/backend/src/official/reactive-rules.js';
import {SHOT_INJURY_RULE,withShotInjuryTest} from '../dist/backend/src/official/shot-injury.js';
import {ownCapabilities} from '../dist/backend/src/official/capabilities.js';
import {hasClosedDeathLedger} from '../dist/backend/src/official/stable-death-proof.js';
import {resolveCustomDeck} from '../dist/backend/src/game/normal-decks.js';
import {RULESET_VERSION,APPROVED_RULESET_VERSION} from '../dist/shared/contracts/index.js';

const gameId='shot-test',roles=[32,20,25],seat=n=>'player-'+n;
const scan=INSPECTION_SKILLS[25],gun=S13_SKILLS.gun;
const player=(s,n)=>s.participants.find(p=>p.playerId===seat(n));
const injuries=(s,n)=>player(s,n).effects.filter(e=>e.kind===SOI_GAI_DOC_INJURY);
const spent=s=>s13UseCount(s,seat(32),gun);

function setup(t,roster=roles){
  const dir=mkdtempSync(join(tmpdir(),'wv-shot20-'));
  const keys=['NODE_ENV','WV_ARCHIVED_RULE_REGRESSION'],old=keys.map(k=>process.env[k]);
  let repo,engine;
  t.after(()=>{
    repo?.close();
    rmSync(dir,{recursive:true,force:true});
    keys.forEach((k,i)=>{if(old[i]===undefined)delete process.env[k];else process.env[k]=old[i]});
  });
  process.env.NODE_ENV='test';
  delete process.env.WV_ARCHIVED_RULE_REGRESSION;
  const registry=registerS13Mechanics(registerOfficialInspection(new RuleRegistry()));
  function reopen(){
    repo?.close();
    repo=new SqliteRepository(join(dir,'game.sqlite'));
    engine=new EngineService(repo,registry);
  }
  reopen();
  const state=()=>engine.getInternalState(gameId);
  const phase=p=>engine.transition(gameId,p);
  engine.createGame('testing',roster.map(characterId=>({characterId,playerId:seat(characterId)})),{gameId,seed:'shot20'});
  phase('ROLE_ASSIGNED');
  phase('NIGHT_COLLECT');
  const command=(n,target=20,skillId=n===32?gun:scan,key='a-'+n+'-'+state().round)=>({
    actionId:key,idempotencyKey:key,playerId:seat(n),targetIds:[seat(target)],gameId,skillId,
    timestamp:1,payload:{},phase:state().phase,round:state().round,ruleVersion:state().ruleVersion
  });
  return {state,reopen,phase,command,registry,get engine(){return engine},get repo(){return repo},
    resolve:()=>engine.resolve(gameId),submit:a=>engine.submit(a),
    events:()=>repo.events(gameId),run:f=>withShotInjuryTest(state(),f)};
}

for(const order of [[32,25],[25,32]])test('T-COV-20 independent scan and gun injury, '+order,t=>{
  const h=setup(t);
  h.run(()=>{
    const commands=order.map(n=>h.command(n));
    for(const a of commands)assert.equal(h.submit(a).status,'ACCEPTED');
    assert.equal(h.submit(commands[0]).duplicate,true);
    assert.throws(()=>h.submit(h.command(32,25,gun,'second')), {code:'RESOURCE_INSUFFICIENT'});
    assert.equal(spent(h.state()),0);
    h.reopen();
    h.phase('NIGHT_RESOLVE');
    assert.equal(h.resolve().resolved,2);
    assert.equal(h.resolve().resolved,0);
    const s=h.state(),events=h.events();
    assert.equal(spent(s),1);
    assert.equal(player(s,20).life,'DEAD_FINAL');
    assert.equal(hasClosedDeathLedger(s,events),true);
    const scanIndex=events.findIndex(e=>e.eventType==='SEER_AURA_OBSERVED');
    assert.ok(scanIndex>=0&&scanIndex<events.findIndex(e=>e.eventType==='PLAYER_ELIMINATED'));
    assert.equal(events.filter(e=>e.eventType==='POST_ELIMINATION_CHAIN_CLOSED').length,1);
    assert.deepEqual(injuries(s,20),[]);
    for(const n of [25,32]){
      const marks=injuries(s,n);
      assert.equal(marks.length,1);
      assert.equal(marks[0].sourceId,seat(20));
      assert.equal(marks[0].expiresAtRound,2);
      assert.equal(marks[0].payload.sourceRule,n===25?SOI_GAI_DOC_RULE_ID:SHOT_INJURY_RULE);
      assert.equal(marks[0].payload.triggerActionId,'a-'+n+'-1');
      assert.equal(hasActiveSoiGaiDocInjury(s,seat(n)),false);
    }
    for(const n of roles){
      const view=h.engine.projectVisibleEvents(gameId,seat(n));
      assert.deepEqual(view.filter(e=>e.eventType==='SEER_AURA_OBSERVED').map(e=>e.payload.verdict),n===25?['Ác']:[]);
      const deaths=view.filter(e=>e.eventType==='PLAYER_ELIMINATED');
      assert.equal(deaths.length,1);
      assert.deepEqual(deaths[0].payload,{playerId:seat(20)});
      assert.equal(deaths[0].actorId,undefined);
      const body=JSON.stringify([view,h.engine.project(gameId,seat(n))]);
      for(const secret of [gun,'OFFICIAL_INJURY_SCHEDULED',SHOT_INJURY_RULE,SOI_GAI_DOC_INJURY])assert.equal(body.includes(secret),false);
    }
    h.reopen();
    assert.deepEqual(h.state(),s);
    assert.equal(h.engine.replay(gameId).verified,true);
    for(const a of commands)assert.deepEqual(h.submit(a),{status:'RESOLVED',duplicate:true,actionId:a.actionId});
    assert.deepEqual(h.events(),events);
    h.phase('NIGHT_FINALIZE');
    const result=h.engine.completeVerifiedKnightSolo(gameId);
    assert.equal(result.completed,true);
    assert.deepEqual(result.winnerIds.sort(),[25,32].map(seat));
    h.reopen();
    assert.equal(h.engine.replay(gameId).verified,true);
    assert.equal(h.events().filter(e=>e.eventType==='MATCH_COMPLETED').length,1);
  });
  assert.equal(isApprovedInspectionDeck(roles),false);
});

test('CORE20 another wolf remains, so the following night runs with both actors injured',t=>{
  const roster=[...roles,48],h=setup(t,roster);
  h.run(()=>{
    assert.equal(resolveCustomDeck(roster),undefined);
    h.submit(h.command(32));
    h.submit(h.command(25));
    h.phase('NIGHT_RESOLVE');
    h.resolve();
    h.phase('NIGHT_FINALIZE');
    assert.equal(h.engine.completeVerifiedKnightSolo(gameId).completed,false);
    h.phase('DAY_DISCUSS');
    assert.equal(hasActiveSoiGaiDocInjury(h.state(),seat(32)),false);
    h.phase('DAY_RESOLVE');
    h.phase('NIGHT_COLLECT');
    h.reopen();
    for(const [n,target,skill] of [[32,25,gun],[25,32,scan]]){
      assert.equal(hasActiveSoiGaiDocInjury(h.state(),seat(n)),true);
      assert.equal(ownCapabilities(h.state(),seat(n)).find(c=>c.skillId===skill).available,false);
      const a=h.command(n,target);
      assert.throws(()=>h.submit(a),{code:'SKILL_LOCKED'});
      assert.equal(canResolveAccepted(h.state(),a,h.registry.get(skill,a.ruleVersion)),'LOCKED');
    }
    assert.equal(spent(h.state()),1);
    for(const p of ['NIGHT_RESOLVE','NIGHT_FINALIZE','DAY_DISCUSS','DAY_RESOLVE','NIGHT_COLLECT'])h.phase(p);
    for(const [n,target] of [[32,48],[25,32]]){
      assert.equal(hasActiveSoiGaiDocInjury(h.state(),seat(n)),false);
      assert.equal(h.submit(h.command(n,target)).status,'ACCEPTED');
    }
    h.phase('NIGHT_RESOLVE');
    assert.equal(h.resolve().resolved,2);
    assert.equal(spent(h.state()),2);
    assert.equal(injuries(h.state(),32).length,1);
    h.phase('NIGHT_FINALIZE');
    assert.deepEqual(h.engine.completeVerifiedKnightSolo(gameId).winnerIds.sort(),[25,32].map(seat));
    assert.equal(h.engine.replay(gameId).verified,true);
  });
  assert.equal(isApprovedInspectionDeck(roles),false);
});

for(const [n,target] of [[32,20],[32,25],[25,20],[25,32]])test('CORE20 isolated trigger '+n+' -> '+target,t=>{
  const h=setup(t);
  h.run(()=>{
    h.submit(h.command(n,target));
    h.phase('NIGHT_RESOLVE');
    h.resolve();
    const s=h.state();
    for(const actor of roles)assert.equal(injuries(s,actor).length,Number(n===actor&&target===20));
    assert.equal(spent(s),Number(n===32));
    assert.equal(player(s,target).life,n===32?'DEAD_FINAL':'ALIVE');
    assert.equal(h.engine.replay(gameId).verified,true);
  });
});

test('CORE20 shot refuses wrong actor, self target and day use in isolated test',t=>{
  const h=setup(t);
  h.run(()=>{
    assert.throws(()=>h.submit(h.command(25,20,gun)),{code:'UNAUTHORIZED'});
    assert.throws(()=>h.submit(h.command(32,32)),{code:'TARGET_INVALID'});
    for(const p of ['NIGHT_RESOLVE','NIGHT_FINALIZE','DAY_DISCUSS'])h.phase(p);
    assert.throws(()=>h.submit(h.command(32)),{code:'RULE_UNRESOLVED'});
    assert.equal(spent(h.state()),0);
  });
});

test('CORE20 rollback restores the shot, inspection and both reactions atomically',t=>{
  const h=setup(t);
  h.run(()=>{
    for(const n of [25,32])h.submit(h.command(n));
    h.phase('NIGHT_RESOLVE');
    const before=h.state(),events=h.events();
    h.repo.saveSnapshot=()=>{throw Error('forced snapshot failure')};
    assert.throws(h.resolve,/forced snapshot failure/);
    h.reopen();
    assert.deepEqual(h.state(),before);
    assert.deepEqual(h.events(),events);
    assert.equal(h.engine.replay(gameId).verified,true);
    assert.equal(h.resolve().resolved,2);
    assert.equal(spent(h.state()),1);
    for(const n of [25,32])assert.equal(injuries(h.state(),n).length,1);
  });
});

test('CORE20 private scope never adds an admitted Normal deck',t=>{
  const h=setup(t);
  assert.equal(h.state().ruleVersion,APPROVED_RULESET_VERSION);
  assert.equal(isApprovedInspectionDeck(roles),false);
  assert.throws(()=>h.submit(h.command(32)),{code:'RULE_UNRESOLVED'});
  h.run(()=>{
    assert.equal(resolveCustomDeck(roles),undefined);
    assert.equal(isApprovedInspectionDeck([...roles,74]),false);
    assert.equal(isApprovedInspectionDeck([...roles,48]),false);
  });
  for(const patch of [{ruleVersion:RULESET_VERSION},{nativeDevelopmentScope:'NATIVE-1-CLOSED-DOMAINS'},
    {participants:h.state().participants.slice(0,2)}])
    assert.throws(()=>withShotInjuryTest({...h.state(),...patch},()=>{}),{code:'RULE_UNRESOLVED'});
  process.env.NODE_ENV='production';
  assert.throws(()=>h.run(()=>{}),{code:'RULE_UNRESOLVED'});
  assert.throws(()=>h.submit(h.command(32)),{code:'RULE_UNRESOLVED'});
});

test('CORE20 a scan injury cannot protect the seer or transfer to a shooter targeting #25',t=>{
  const h=setup(t);
  h.run(()=>{
    h.submit(h.command(32,25));
    h.submit(h.command(25,20));
    h.phase('NIGHT_RESOLVE');
    assert.equal(h.resolve().resolved,2);
    const s=h.state();
    assert.equal(player(s,25).life,'DEAD_FINAL');
    assert.equal(injuries(s,25).length,1);
    assert.equal(injuries(s,32).length,0);
    assert.equal(hasClosedDeathLedger(s,h.events()),true);
    assert.equal(spent(s),1);
  });
});

test('CORE20 VH09 keeps the per-round and three-bullet checks on the scoped adapter',t=>{
  const h=setup(t);
  h.run(()=>{
    const s=h.state(),a=h.command(32);
    const record=round=>({id:'spent-'+round,kind:S13_STATUS.used,payload:{skillId:gun,round}});
    s.round=a.round=4;
    player(s,32).effects=[record(1),record(2)];
    assert.equal(s14AttackAllowed(s,a).max,3);
    player(s,32).effects.push(record(3));
    assert.throws(()=>s14AttackAllowed(s,a),{code:'RESOURCE_INSUFFICIENT'});
    player(s,32).effects=[record(4)];
    assert.throws(()=>s14AttackAllowed(s,a),{code:'RESOURCE_INSUFFICIENT'});
    assert.throws(()=>s14AttackAllowed({...s,gameId:'another'},{...a,gameId:'another'}),{code:'RULE_UNRESOLVED'});
  });
});
