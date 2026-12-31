import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {applyOfficialSupport,GUARD_LAYER,SUPPORT_SKILLS} from "../dist/backend/src/official/support-rules.js";
import {EngineService} from '../dist/backend/src/engine/service.js';
import {RuleRegistry} from '../dist/backend/src/engine/rules.js';
import {transition} from '../dist/backend/src/engine/state.js';
import {EventLedger} from '../dist/backend/src/engine/events.js';
import {SqliteRepository} from '../dist/backend/src/persistence/sqlite.js';
import {deathBiteContext,astronomerDeathBiteSnapshot} from '../dist/backend/src/experimental/owner-bb-v2/death-bite.js';
import {LIVE_PACK,liveDeck,packContext} from '../dist/backend/src/experimental/owner-bb-v2/live-profile.js';
import {BB_FINAL_POLICY} from '../dist/backend/src/experimental/owner-bb-v2/night-action-group.js';
import {ALL_PLAYER_POLICY,allPlayerRepresentativeTape} from '../dist/backend/src/experimental/owner-bb-v2/representative-order.js';
import {openPack,submitPack,lockPack,ownPack} from '../dist/backend/src/experimental/owner-bb-v2/pack.js';
import {commitCandidatePack} from '../dist/backend/src/experimental/owner-bb-v2/runtime.js';

const id='bonus',seat=n=>'p'+n;
function fixture(t,wolves=[21,86,76],moon=false,registry=()=>new RuleRegistry()){
  const dir=mkdtempSync(join(tmpdir(),'wv-death-bite-'));
  let repo,engine;
  const keys=['NODE_ENV','WV_ARCHIVED_RULE_REGRESSION','WV_OWNER_BB_LAB'],saved=keys.map(k=>process.env[k]);
  t.after(()=>{
    repo?.close();
    rmSync(dir,{recursive:true,force:true});
    keys.forEach((k,i)=>{if(saved[i]===undefined)delete process.env[k];else process.env[k]=saved[i]});
  });
  process.env.NODE_ENV='test';
  delete process.env.WV_ARCHIVED_RULE_REGRESSION;
  if(moon)process.env.WV_OWNER_BB_LAB='1';
  function reopen(){
    repo?.close();
    repo=new SqliteRepository(join(dir,'test.db'));
    engine=new EngineService(repo,registry());
  }
  reopen();
  const roles=moon?[...wolves,25,74,78]:[...wolves,5,9,25,31,74,77];
  assert.equal(liveDeck(LIVE_PACK,roles),false);
  // Test-only archive with genuine role data and representative tape. No
  // change to the live factory or admission list.
  const initial=engine.createGame('room',roles.map(characterId=>({characterId,playerId:seat(characterId)})),
    {gameId:moon?id:'source',seed:'fixed-bonus'});
  if(!moon){
    Object.assign(initial,{gameId:id,qaProfile:LIVE_PACK,qaBbPolicyVersion:BB_FINAL_POLICY,
      qaRepresentativePolicy:ALL_PLAYER_POLICY});
    const {order,tape}=allPlayerRepresentativeTape(initial);
    repo.transaction(()=>repo.create({...initial,qaRepresentativeOrder:order,qaRepresentativeTape:tape}));
  }
  const phase=p=>engine.transition(id,p);
  phase('ROLE_ASSIGNED');
  phase('NIGHT_COLLECT');

  // Fixtures supply day/night deaths. The history uses real SQLite, event
  // ledger, phase transitions and replay. No claim of a live day adjudication.
  function commit(change){
    repo.transaction(()=>{
      const {state}=repo.get(id),events=[];
      const emit=(eventType,payload)=>events.push({eventType,payload,visibility:'SERVER_INTERNAL',correlationId:'fixture'});
      change(state,emit);
      const old=state.revision++;
      emit('STATE_COMMITTED',{state});
      new EventLedger(repo).append(id,state.ruleVersion,events);
      repo.update(state,old);
    });
  }
  function death(n,{close=true,atomic=false,duplicate=false}={}){
    commit((s,emit)=>{
      const playerId=seat(n),p=s.participants.find(x=>x.playerId===playerId);
      if(p)Object.assign(p,{life:'DEAD_FINAL',publicReportedDead:true});
      emit('PLAYER_ELIMINATED',{playerId});
      if(duplicate)emit('PLAYER_ELIMINATED',{playerId});
      if(close)emit('POST_ELIMINATION_CHAIN_CLOSED',{victimId:playerId,pendingEffects:0});
      if(atomic)Object.assign(s,transition(transition(s,'DAY_RESOLVE'),'NIGHT_COLLECT'));
    });
  }
  function cycle({night=[],discuss=[],hang,atomic=false}={}){
    phase('NIGHT_RESOLVE');
    for(const n of night)death(n);
    phase('NIGHT_FINALIZE');
    phase('DAY_DISCUSS');
    for(const n of discuss)death(n);
    phase('DAY_VOTE_COLLECT');
    if(!atomic)phase('DAY_RESOLVE');
    if(hang)death(hang,{atomic});
    if(!atomic)phase('NIGHT_COLLECT');
  }
  return {phase,commit,death,cycle,reopen,dir,submit:a=>engine.submit(a),
    snapshot:sealed=>astronomerDeathBiteSnapshot(repo,id,sealed),context:()=>deathBiteContext(repo,id),
    events:()=>repo.events(id),read:()=>repo.get(id)};
}

for(const [label,wolves,history,limit,next] of [
  ['discussion and hanging',[21,76],{discuss:[5],hang:9,atomic:true},2,1],
  ['two during discussion',[21,76],{discuss:[9,5]},2,1],
  ['at least two',[21,76],{discuss:[5,9],hang:77},2,1],
  ['night before discussion does not count',[21,76],{night:[9],discuss:[5]},1,1],
  ['one hanging',[21,76],{hang:5},1,1],
  ['no blood wolf',[86,76],{discuss:[5,9]},1,1],
  ['cub dies at night',[86,76],{night:[86]},2,1],
  ['cub dies by hanging',[86,76],{hang:86,atomic:true},2,1],
  ['cub dies during discussion',[86,76],{discuss:[86]},2,1],
  ['cub plus blood wolf',[21,86,76],{discuss:[5],hang:86},2,1],
  ['leader keeps its own allowance',[48,86],{hang:86},2,2]
]){
  test('CORE97 LIFE-03 / VH74 '+label,t=>{
    const f=fixture(t,wolves);
    assert.equal(f.context().entitlement.maxTargets,1);
    f.cycle(history);
    const before=f.read(),c=f.context();
    assert.equal(c.entitlement.maxTargets,limit);
    const base=packContext(before.state);
    base.entitlement.maxTargets=limit;
    assert.deepEqual(c,base);
    assert.deepEqual(f.read(),before);
    f.reopen();
    assert.deepEqual(f.context(),c);
    const p=openPack(c);
    const invalid=(limit===2?[31,25,74]:[25,74]).map(seat);
    assert.throws(()=>submitPack(p,c,c.entitlement.wolfIds[0],
      {targets:invalid,key:'excess-000',expectedRevision:0}),/INVALID_TARGET/);
    f.cycle();
    assert.equal(f.context().entitlement.maxTargets,next);
    assert.throws(()=>lockPack(p,f.context(),0),/SCOPE_MISMATCH/);
  });
}

for(const reverse of [false,true])test('CORE97 sealed double bite, reversed='+reverse,t=>{
  const f=fixture(t);
  f.cycle({discuss:[5],hang:86,atomic:true});
  const c=f.context(),before=f.read(),actors=[seat(21),seat(76)];
  if(reverse)actors.reverse();
  let p=openPack(c);
  for(const [i,actor] of actors.entries()){
    const cmd={expectedRevision:p.revision,key:'choice-00'+i,targets:(i?[74,25]:[25,74]).map(seat)};
    p=submitPack(p,c,actor,cmd).state;
    assert.equal(submitPack(p,c,actor,cmd).duplicate,true);
    if(!i)assert.equal(lockPack(p,c,p.revision).result.kind,'WAITING_FOR_RESPONSES');
  }
  assert.throws(()=>ownPack(p,c,seat(86)),/FORBIDDEN/);
  const view=ownPack(p,c,actors[0]);
  assert.equal(view.ownEntries.length,1);
  for(const secret of [actors[1],seat(86),'representative','candidateAttacks'])
    assert.ok(!JSON.stringify(view).includes(secret));
  const locked=lockPack(p,c,p.revision);
  assert.equal(locked.result.candidateAttacks.length,2);
  const result=commitCandidatePack(locked,transition(c.state,'NIGHT_RESOLVE'),f.events());
  assert.deepEqual(result.events.filter(e=>e.eventType==='PLAYER_ELIMINATED').map(e=>e.payload.playerId),[25,74].map(seat));
  assert.equal(result.winnerEvaluated,false);
  assert.deepEqual(f.read(),before);
});

test('CORE97 entitlement does not grant consensus',t=>{
  const f=fixture(t);
  f.cycle({night:[86]});
  const c=f.context();
  let p=openPack(c);
  for(const [n,targets] of [[21,[25,74]],[76,[25]]])
    p=submitPack(p,c,seat(n),{key:'different',targets:targets.map(seat),expectedRevision:p.revision}).state;
  assert.deepEqual(lockPack(p,c,p.revision).result.candidateAttacks,[]);
});
for(const [name,inject] of [
  ['missing closure',f=>f.death(9,{close:false})],
  ['duplicate',f=>f.death(9,{duplicate:true})],
  ['foreign victim',f=>f.death(1000)],
  ['dead #21',f=>f.death(21)],
  ['revival',f=>f.commit((s,emit)=>emit('PLAYER_REVIVED',{playerId:seat(9)}))],
  ['conversion',f=>f.commit(s=>{s.participants[0].currentFaction='dan'})],
  ['skipped round',f=>f.commit(s=>{s.round++})],
  ['lock',f=>f.commit(s=>{s.participants[0].skillLocks=['*']})]
])test('CORE97 no death bite proof for '+name,t=>{
  const f=fixture(t);
  for(const p of ['NIGHT_RESOLVE','NIGHT_FINALIZE','DAY_DISCUSS'])f.phase(p);
  f.death(5);
  inject(f);
  f.phase('DAY_RESOLVE');
  f.phase('NIGHT_COLLECT');
  assert.throws(f.context,/UNVERIFIED_DEATH_BITE/);
});
test('CORE97 no live or wrong phase access',t=>{
  const f=fixture(t);
  process.env.NODE_ENV='production';
  assert.throws(f.context,/TEST_ONLY_DEATH_BITE/);
  process.env.NODE_ENV='test';
  f.phase('NIGHT_RESOLVE');
  assert.throws(f.context,/UNVERIFIED_DEATH_BITE/);
});

test('CORE97 VH23 no bite on an unsupported Black Star death',t=>{
  const f=fixture(t,[21,76,46]);
  f.cycle({discuss:[46],hang:5});
  assert.throws(f.context,/UNVERIFIED_DEATH_BITE/);
});
test('CORE97 cub bonus cannot create pack membership',t=>{
  const f=fixture(t,[86]);
  f.cycle({hang:86});
  assert.throws(f.context,/UNVERIFIED_DEATH_BITE/);
});
test('CORE97 a pending effect after closure invalidates proof',t=>{
  const f=fixture(t);
  f.cycle({night:[86]});
  f.commit((s,emit)=>emit('POST_ELIMINATION_CHAIN_PENDING',{victimId:seat(86),pendingEffects:1}));
  assert.throws(f.context,/UNVERIFIED_DEATH_BITE/);
});
test('CORE97 victim behind #31 is protected from only its own attack',t=>{
  const f=fixture(t,[86,76]);
  f.cycle({night:[86]});
  const c=f.context();
  const {state:p}=submitPack(openPack(c),c,seat(76),{expectedRevision:0,key:'both-choices',targets:[25,74].map(seat)});
  const locked=lockPack(p,c,p.revision);
  const next=transition(structuredClone(c.state),'NIGHT_RESOLVE');
  applyOfficialSupport(next,{type:'PROTECTION',key:GUARD_LAYER,targetId:seat(25),causeId:seat(31)},
    {skillId:SUPPORT_SKILLS[31],playerId:seat(31),actionId:'guard-25',targetIds:[seat(25)]});
  const result=commitCandidatePack(locked,next,f.events());
  assert.equal(result.state.participants.find(x=>x.playerId===seat(25)).life,'ALIVE');
  assert.equal(result.state.participants.find(x=>x.playerId===seat(74)).life,'DEAD_FINAL');
  assert.equal(result.events.find(e=>e.eventType==='CANDIDATE_ATTACK_BLOCKED').visibility,'SERVER_INTERNAL');
});
test('CORE97 no retroactive bonus after night has already opened',t=>{
  const f=fixture(t);
  for(const p of ['NIGHT_RESOLVE','NIGHT_FINALIZE','DAY_DISCUSS'])f.phase(p);
  f.death(5);
  f.death(9,{close:false});
  f.phase('DAY_RESOLVE');
  f.phase('NIGHT_COLLECT');
  f.commit((s,emit)=>emit('POST_ELIMINATION_CHAIN_CLOSED',{victimId:seat(9),pendingEffects:0}));
  assert.throws(f.context,/UNVERIFIED_DEATH_BITE/);
});

test('CORE97 deaths on adjacent days do not accumulate for #21',t=>{
  const f=fixture(t,[21,76]);
  f.cycle({hang:5});
  f.cycle({discuss:[9]});
  assert.equal(f.context().entitlement.maxTargets,1);
});
test('CORE97 closed death count cannot replace replay verification',t=>{
  const f=fixture(t);
  f.cycle({discuss:[5,9]});
  f.commit(s=>{s.qaRepresentativeOrder.reverse()});
  assert.throws(f.context,/Invalid state revision sequence/);
});

for(const [label,wolves,history,limit] of [
  ['blood day',[21,48,76],{discuss:[48],hang:76,atomic:true},2],
  ['split night and day',[21,48,76],{night:[48],hang:76},1],
  ['cub night',[86,76],{night:[86]},2],
  ['both sources capped',[21,86,76],{discuss:[76],hang:86},2]
])test('CORE97 #78 death archive '+label,t=>{
  const f=fixture(t,wolves,true);
  f.cycle(history);
  assert.throws(f.context,/UNVERIFIED_DEATH_BITE/);
  const snap=f.snapshot(),c=snap.context;
  assert.equal(c.entitlement.maxTargets,limit);
  assert.deepEqual(c.entitlement.representativeOrder,allPlayerRepresentativeTape(f.read().initial).order);
  assert.deepEqual(snap.history,f.events());
  assert.deepEqual(snap.queued,[]);
  f.reopen();
  assert.deepEqual(f.snapshot(),snap);
  const cmd={key:'both-targets',expectedRevision:0,targets:[25,74].map(seat)};
  const pick=()=>submitPack(openPack(c),c,c.entitlement.representativeId,cmd).state;
  if(limit===1)return assert.throws(pick,/INVALID_TARGET/);
  const sealed=lockPack(pick(),c,1);
  assert.deepEqual(f.snapshot(sealed),snap);
  for(const change of [p=>p.gameRevision--,p=>p.final.maxTargets=1,
    p=>p.result.candidateAttacks.pop(),p=>p.entries[0].actorId=seat(78)]){
    const copy=structuredClone(sealed);
    change(copy);
    assert.throws(()=>f.snapshot(copy),/UNVERIFIED_DEATH_BITE|FORBIDDEN/);
  }
  f.cycle();
  assert.equal(f.snapshot().context.entitlement.maxTargets,1);
  assert.throws(()=>f.snapshot(sealed),/INVALID_TARGET|UNVERIFIED_DEATH_BITE/);
});
test('CORE97 #78 requires explicit lab and living astronomer',t=>{
  const f=fixture(t,[86,76],true);
  delete process.env.WV_OWNER_BB_LAB;
  assert.throws(()=>f.snapshot(),/TEST_ONLY_DEATH_BITE/);
  process.env.WV_OWNER_BB_LAB='1';
  process.env.NODE_ENV='production';
  assert.throws(()=>f.snapshot(),/TEST_ONLY_DEATH_BITE/);
  process.env.NODE_ENV='test';
  f.cycle({night:[78],hang:86});
  assert.throws(()=>f.snapshot(),/UNVERIFIED_DEATH_BITE/);
});
test('CORE97 #78 cannot use a cub death with no closure',t=>{
  const f=fixture(t,[86,76],true);
  f.phase('NIGHT_RESOLVE');
  f.death(86,{close:false});
  for(const p of ['NIGHT_FINALIZE','DAY_DISCUSS','DAY_RESOLVE','NIGHT_COLLECT'])f.phase(p);
  assert.throws(()=>f.snapshot(),/UNVERIFIED_DEATH_BITE/);
});

// Integration deliberately requires both draft branches, including the real
// #78 registry. Opting in without that dependency must fail loudly.
if(process.env.WV_TEST_CORE_78_HISTORY==='1'){
  const {registerAstronomerHistory}=await import('../scripts/core-78-integrated-lab.mjs');
  registerAstronomerHistory(fixture);
}
