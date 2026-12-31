import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {SqliteRepository} from '../dist/backend/src/persistence/sqlite.js';
import {EngineService} from '../dist/backend/src/engine/service.js';
import {FUNCTION_SCAN,ORDINARY_LAST,ORDINARY_VOLUNTARY} from '../dist/backend/src/experimental/function-inspection.js';
import {RENOUNCE,createWolfSeerLab,submitRenunciation,wolfSeerSelfView} from '../dist/backend/src/experimental/wolf-seer-conversion.js';

const id='nv03',roles=[3,25,31,32,33,36,74],seat=n=>'player-'+roles.indexOf(n);
const actor=s=>s.participants.find(p=>p.playerId===seat(3));
function lab(t){
  const dir=mkdtempSync(join(tmpdir(),'nv03-')),old=process.env.NODE_ENV;
  let repo,e;
  t.after(()=>{
    repo?.close();
    rmSync(dir,{recursive:true,force:true});
    if(old===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=old;
  });
  process.env.NODE_ENV='test';
  function reopen(){
    repo?.close();
    repo=new SqliteRepository(join(dir,'lab.sqlite'));
    e=new EngineService(repo,createWolfSeerLab(repo),undefined,true);
  }
  reopen();
  e.createGame('lab',roles.map(characterId=>({characterId,playerId:seat(characterId)})),{gameId:id,seed:'nv03'});
  const phase=(...steps)=>steps.forEach(p=>e.transition(id,p));
  phase('ROLE_ASSIGNED','NIGHT_COLLECT');
  const state=()=>e.getInternalState(id);
  function command(skillId=RENOUNCE,who=3,target){
    const {phase,round,ruleVersion}=state(),key=[skillId,who,target,round].join('-');
    return {gameId:id,ruleVersion,phase,round,timestamp:1,actionId:key,idempotencyKey:key,
      skillId,playerId:seat(who),targetIds:target?[seat(target)]:[],payload:{}};
  }
  function submit(a,who=3){
    return a.skillId===RENOUNCE?submitRenunciation(e,seat(who),a):e.submit(a);
  }
  function death(n,reverse=false){
    const skills=['fixture.damage','fixture.finalize'];
    for(const k of reverse?skills.reverse():skills)submit(command(k,25,n));
  }
  return {phase,state,command,submit,reopen,death,resolve:()=>e.resolve(id),replay:()=>e.replay(id),
    events:()=>repo.events(id),view:n=>e.projectVisibleEvents(id,seat(n)),
    normal:()=>new EngineService(repo,createWolfSeerLab(repo))};
}

function assertConverted(f,cause){
  const s=f.state(),p=actor(s);
  assert.deepEqual(p.effects.map(x=>x.kind),[cause]);
  assert.deepEqual([p.initialCharacterId,p.currentCharacterId,p.initialFaction,p.currentFaction],[3,3,'soi','soi']);
  for(const n of roles){
    assert.deepEqual(wolfSeerSelfView(s,seat(n)),n===3?{roleNameOverride:'Sói thường'}:undefined);
    assert.ok(!JSON.stringify(f.view(n)).includes(cause));
  }
  const markers=f.events().filter(e=>e.eventType==='STATUS_APPLIED'&&e.payload.kind===cause);
  assert.equal(markers.length,1);
  assert.equal(markers[0].visibility,'SERVER_INTERNAL');
  assert.equal(f.replay().verified,true);
  assert.deepEqual(f.replay().state,s);
}

for(const day of [false,true])test('NV03 immediate last wolf conversion at '+(day?'day':'night')+' death',t=>{
  const f=lab(t);
  if(day)f.phase('NIGHT_RESOLVE','NIGHT_FINALIZE','DAY_DISCUSS');
  f.death(33,day);
  f.reopen();
  f.phase(day?'DAY_RESOLVE':'NIGHT_RESOLVE');
  f.resolve();
  assert.equal(f.state().participants.find(p=>p.playerId===seat(33)).life,'DEAD_FINAL');
  const events=f.events(),at=events.findIndex(e=>e.eventType==='TRUE_DEATH');
  assert.ok(at>=0);
  assert.equal(events[at+1].payload.kind,ORDINARY_LAST);
  assert.equal(events[at+1].correlationId,events[at].correlationId);
  assertConverted(f,ORDINARY_LAST);
  f.reopen();
  assert.equal(f.resolve().resolved,0);
  if(!day)f.phase('NIGHT_FINALIZE','DAY_DISCUSS','DAY_RESOLVE');
  f.phase('NIGHT_COLLECT');
  assert.throws(()=>f.submit(f.command(FUNCTION_SCAN,3,36)),{code:'RULE_UNRESOLVED'});
  assert.throws(()=>f.submit(f.command()),{code:'RULE_UNRESOLVED'});
  assertConverted(f,ORDINARY_LAST);
});

test('NV03 renunciation survives retry, reopen and later pack death without changing past results',t=>{
  const f=lab(t);
  f.submit(f.command(FUNCTION_SCAN,3,31));
  f.phase('NIGHT_RESOLVE');
  f.resolve();
  const prior=f.events();
  f.phase('NIGHT_FINALIZE','DAY_DISCUSS','DAY_RESOLVE','NIGHT_COLLECT');
  const a=f.command();
  assert.equal(f.submit(a).status,'ACCEPTED');
  f.reopen();
  assert.equal(f.submit(a).duplicate,true);
  assert.throws(()=>f.submit({...a,payload:{different:true}}),{code:'IDEMPOTENCY_CONFLICT'});
  f.phase('NIGHT_RESOLVE');
  f.resolve();
  assertConverted(f,ORDINARY_VOLUNTARY);
  f.reopen();
  assert.deepEqual(f.submit(a),{actionId:a.actionId,duplicate:true,status:'RESOLVED'});
  f.phase('NIGHT_FINALIZE','DAY_DISCUSS');
  f.death(33);
  f.phase('DAY_RESOLVE');
  f.resolve();
  f.phase('NIGHT_COLLECT');
  assert.throws(()=>f.submit(f.command(FUNCTION_SCAN,3,36)),{code:'RULE_UNRESOLVED'});
  assertConverted(f,ORDINARY_VOLUNTARY);
  assert.deepEqual(f.events().slice(0,prior.length),prior);
  assert.deepEqual(f.view(3).filter(e=>e.eventType==='PRIVATE_INFORMATION').map(e=>e.payload.observation),['bảo vệ']);
});

test('NV03 self-only, phase, fixture and environment boundaries',t=>{
  const f=lab(t),a=f.command();
  assert.throws(()=>f.submit(a,33),{code:'UNAUTHORIZED'});
  assert.throws(()=>f.submit(f.command(RENOUNCE,33),33),{code:'UNAUTHORIZED'});
  assert.throws(()=>f.submit(f.command(RENOUNCE,3,31)),{code:'TARGET_INVALID'});
  assert.throws(()=>f.normal().submit(a),{code:'RULE_UNRESOLVED'});
  f.phase('NIGHT_RESOLVE','NIGHT_FINALIZE','DAY_DISCUSS');
  assert.throws(()=>f.submit(f.command()),{code:'OUT_OF_PHASE'});
  process.env.NODE_ENV='production';
  assert.throws(()=>f.normal(),{code:'RULE_UNRESOLVED'});
  assert.throws(()=>f.submit(a),{code:'RULE_UNRESOLVED'});
});

for(const first of [true,false])test('NV03 excludes two competing choices, scan first='+first,t=>{
  const f=lab(t),scan=f.command(FUNCTION_SCAN,3,36),leave=f.command();
  f.submit(first?scan:leave);
  f.reopen();
  assert.throws(()=>f.submit(first?leave:scan),{code:'RULE_UNRESOLVED'});
  f.phase('NIGHT_RESOLVE');
  assert.equal(f.resolve().resolved,1);
  if(first)assert.equal(actor(f.state()).effects.length,0);
  else assertConverted(f,ORDINARY_VOLUNTARY);
});

test('NV03 no conversion for healed wolf or unrelated death',t=>{
  const f=lab(t);
  for(const k of ['fixture.damage','fixture.heal'])f.submit(f.command(k,25,33));
  f.death(36);
  f.phase('NIGHT_RESOLVE');
  f.resolve();
  assert.deepEqual(actor(f.state()).effects,[]);
  f.phase('NIGHT_FINALIZE','DAY_DISCUSS','DAY_RESOLVE','NIGHT_COLLECT');
  assert.equal(f.submit(f.command(FUNCTION_SCAN,3,31)).status,'ACCEPTED');
});

test('NV03 lock prevents renunciation, not the passive transition',t=>{
  const f=lab(t),a=f.command();
  f.submit(a);
  f.submit({...f.command('fixture.block',25,3),payload:{skill:RENOUNCE}});
  f.death(33);
  f.phase('NIGHT_RESOLVE');
  assert.equal(f.resolve().cancelled,1);
  assert.equal(f.submit(a).status,'CANCELLED');
  assertConverted(f,ORDINARY_LAST);
});

test('NV03 PH-01 retains an accepted inspection if #3 dies',t=>{
  const f=lab(t),scan=f.command(FUNCTION_SCAN,3,31);
  f.submit(scan);
  f.death(3);
  f.phase('NIGHT_RESOLVE');
  f.resolve();
  assert.equal(f.submit(scan).status,'RESOLVED');
  assert.equal(actor(f.state()).life,'DEAD_FINAL');
  assert.deepEqual(actor(f.state()).effects,[]);
  assert.equal(f.replay().verified,true);
});

test('NV03 conversion during a queued scan remains unresolved and rolls back the entire transaction',t=>{
  const f=lab(t),scan=f.command(FUNCTION_SCAN,3,31);
  f.submit(scan);
  f.death(33);
  f.phase('NIGHT_RESOLVE');
  const events=f.events(),before=f.state();
  assert.throws(f.resolve,{code:'RULE_UNRESOLVED'});
  f.reopen();
  assert.deepEqual(f.events(),events);
  assert.deepEqual(f.replay().state,before);
  assert.equal(f.submit(scan).status,'ACCEPTED');
});
