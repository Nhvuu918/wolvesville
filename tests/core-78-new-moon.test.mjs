import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {EngineService} from '../dist/backend/src/engine/service.js';
import {RuleRegistry} from '../dist/backend/src/engine/rules.js';
import {SqliteRepository} from '../dist/backend/src/persistence/sqlite.js';
import {S13_SKILLS,s13UseCount,registerS13Mechanics} from '../dist/backend/src/official/s13-mechanics.js';
import {astronomerLabRegistry,NEW_MOON} from '../dist/backend/src/experimental/owner-bb-v2/astronomer.js';
import {OwnerBBV2Journal} from '../dist/backend/src/experimental/owner-bb-v2/journal.js';
import {allPlayerRepresentativeTape,selectRepresentative} from '../dist/backend/src/experimental/owner-bb-v2/representative-order.js';

const meteor=S13_SKILLS.meteor,moon=NEW_MOON,id='moon-test',seat=n=>'p'+n;
const uses=(s,k)=>s13UseCount(s,seat(78),k);
const life=(s,n)=>s.participants.find(p=>p.playerId===seat(n)).life;
const stream='pack-v2:'+id+':1';
function setup(t,wolves=[48]){
  const dir=mkdtempSync(join(tmpdir(),'wv78-'));
  const keys=['NODE_ENV','WV_OWNER_BB_LAB','WV_ARCHIVED_RULE_REGRESSION'];
  const old=keys.map(k=>process.env[k]);
  let store,journal,engine;
  t.after(()=>{
    store?.close();journal?.close();
    rmSync(dir,{recursive:true,force:true});
    keys.forEach((k,i)=>{if(old[i]===undefined)delete process.env[k];else process.env[k]=old[i]});
  });
  process.env.NODE_ENV='test';process.env.WV_OWNER_BB_LAB='1';
  delete process.env.WV_ARCHIVED_RULE_REGRESSION;
  function restart(){
    store?.close();journal?.close();
    store=new SqliteRepository(join(dir,'engine.db'));
    journal=new OwnerBBV2Journal(join(dir,'lab.db'));
    engine=new EngineService(store,astronomerLabRegistry());
  }
  restart();
  const roles=[...wolves,25,74,78];
  engine.createGame('lab',roles.map(characterId=>({characterId,playerId:seat(characterId)})),
    {gameId:id,seed:'fixed-moon'});
  engine.transition(id,'ROLE_ASSIGNED');
  const state=engine.transition(id,'NIGHT_COLLECT');
  function action(skillId,targets=skillId===moon?[]:[25],suffix=''){
    const key=skillId+suffix;
    return {actionId:key,idempotencyKey:key,gameId:id,round:1,phase:'NIGHT_COLLECT',ruleVersion:state.ruleVersion,
      playerId:seat(78),skillId,targetIds:targets.map(seat),timestamp:1,payload:{}};
  }
  function lock(targets=[25,74],limit=2){
    const s=engine.getInternalState(id),wolfIds=wolves.map(seat);
    const {order}=allPlayerRepresentativeTape(s);
    const context={state:s,entitlement:{wolfIds,targetIds:[25,74,78].map(seat),maxTargets:limit,
      representativeId:selectRepresentative(order,wolfIds),representativeOrder:order}};
    journal.execute('open-pack',0,{kind:'PACK_OPEN',context});
    wolfIds.forEach((actorId,i)=>journal.execute('pack-pick-'+i,i+1,{kind:'PACK_SUBMIT',context,actorId,
      command:{key:'selection-'+i,targets:targets.map(seat),expectedRevision:i}}));
    journal.execute('pack-lock',wolfIds.length+1,{kind:'PACK_LOCK',context,expectedRevision:wolfIds.length});
    return context;
  }
  const command=()=>({kind:'PACK_ASTRONOMER_COMMIT',state:engine.getInternalState(id),history:store.events(id),queued:store.queued(id)});
  return {action,submit:a=>engine.submit(a),restart,lock,command,inspect:()=>journal.replay(stream),
    view:(c,role)=>journal.ownPackView(c,seat(role)),replay:()=>engine.replay(id),
    commit:(c=command(),key='resolve-night')=>journal.execute(key,wolves.length+2,c)};
}

for(const wolves of [[48],[21,76]])for(const reverse of [false,true]){
  test('CORE97 #78 separate uses, two sealed bites, wolves '+wolves+' reverse '+reverse,t=>{
    const f=setup(t,wolves),actions=[f.action(moon),f.action(meteor)];
    for(const a of reverse?actions.reverse():actions)assert.equal(f.submit(a).status,'ACCEPTED');
    f.restart();
    assert.equal(f.submit(actions[0]).duplicate,true);
    const c=f.lock(),command=f.command(),before=structuredClone(command),view=f.view(c,wolves[0]);
    assert.equal(f.inspect().aggregate.state.result.candidateAttacks.length,2);
    const {outcome:r}=f.commit(command);
    assert.deepEqual(command,before);
    assert.equal(r.candidateOnly,true);
    assert.equal(r.winnerEvaluated,false);
    assert.equal(uses(r.state,meteor),1);assert.equal(uses(r.state,moon),1);
    assert.equal(life(r.state,25),'DEAD_FINAL');assert.equal(life(r.state,74),'ALIVE');
    assert.deepEqual(r.events.filter(e=>e.eventType==='CANDIDATE_DEATH_PROVENANCE').map(e=>e.payload.sourceId),[seat(78)]);
    assert.deepEqual(r.events.filter(e=>e.visibility!=='SERVER_INTERNAL').map(e=>e.payload),[{playerId:seat(25)}]);
    assert.equal(r.events.filter(e=>e.eventType==='POST_ELIMINATION_CHAIN_CLOSED').length,1);
    assert.deepEqual(f.view(c,wolves[0]),view);
    assert.throws(()=>f.view(c,78),/FORBIDDEN/);
    f.restart();
    assert.equal(f.replay().verified,true);
    assert.deepEqual(f.inspect().aggregate.commit,r);
    assert.equal(f.commit(command).duplicate,true);
    assert.throws(()=>f.commit({...command,queued:command.queued.slice(1)}),/IDEMPOTENCY_CONFLICT/);
    assert.equal(uses(f.replay().state,moon),0);
    assert.equal(life(f.replay().state,25),'ALIVE');
  });
}
test('CORE97 #78 single bite blocked with no meteor charge',t=>{
  const f=setup(t,[76]);f.submit(f.action(moon));f.lock([78],1);
  const {outcome:r}=f.commit();
  assert.equal(life(r.state,78),'ALIVE');assert.equal(uses(r.state,moon),1);
  assert.equal(uses(r.state,meteor),0);
  assert.deepEqual(r.events.map(e=>e.visibility),['SERVER_INTERNAL']);
});
test('CORE97 #78 PH-01 a sealed attack on the astronomer cannot undo an accepted meteor',t=>{
  const f=setup(t);f.submit(f.action(meteor));f.lock([78,74]);
  const {outcome:r}=f.commit();
  for(const n of [25,74,78])assert.equal(life(r.state,n),'DEAD_FINAL');
  assert.equal(uses(r.state,meteor),1);assert.equal(uses(r.state,moon),0);
  assert.equal(r.events.filter(e=>e.eventType==='POST_ELIMINATION_CHAIN_CLOSED').length,3);
});
for(const blocked of [moon,meteor,'*'])test('CORE97 #78 recheck lock '+blocked,t=>{
  const f=setup(t);f.submit(f.action(meteor));f.submit(f.action(moon));f.lock([74,78]);
  const cmd=f.command();cmd.state.participants.find(p=>p.currentCharacterId===78).skillLocks=[blocked];
  const {outcome:r}=f.commit(cmd);
  assert.equal(uses(r.state,moon),Number(blocked===meteor));
  assert.equal(uses(r.state,meteor),Number(blocked===moon));
  assert.equal(life(r.state,25),blocked===moon?'DEAD_FINAL':'ALIVE');
  assert.equal(life(r.state,74),blocked===meteor?'ALIVE':'DEAD_FINAL');
  assert.equal(r.events.filter(e=>e.eventType==='ACTION_CANCELLED').length,blocked==='*'?2:1);
});
test('CORE97 #78 validate intake, limits and private registry',t=>{
  const f=setup(t);
  const a=f.action(moon);
  assert.throws(()=>f.submit(f.action(moon,[25])),{code:'TARGET_INVALID'});
  assert.throws(()=>f.submit(f.action(meteor,[78])),{code:'TARGET_INVALID'});
  assert.throws(()=>f.submit({...a,playerId:seat(74)}),{code:'UNAUTHORIZED'});
  assert.throws(()=>f.submit({...a,phase:'DAY_DISCUSS'}),{code:'OUT_OF_PHASE'});
  f.submit(a);
  assert.throws(()=>f.submit(f.action(moon,[],'another')),{code:'RESOURCE_INSUFFICIENT'});
  assert.throws(()=>registerS13Mechanics(new RuleRegistry()).get(moon,a.ruleVersion),{code:'RULE_UNRESOLVED'});
  delete process.env.WV_OWNER_BB_LAB;
  assert.throws(astronomerLabRegistry,{code:'RULE_UNRESOLVED'});
  process.env.WV_OWNER_BB_LAB='1';process.env.NODE_ENV='production';
  assert.throws(astronomerLabRegistry,{code:'RULE_UNRESOLVED'});
});
test('CORE97 #78 no charge restored in a later night while the other power stays available',t=>{
  const f=setup(t);f.submit(f.action(moon));f.lock();
  const {state}=f.commit().outcome;
  const next={...state,phase:'NIGHT_COLLECT',round:2};
  const registry=astronomerLabRegistry();
  const check=skill=>registry.get(skill,state.ruleVersion).validateSubmission(next,{...f.action(skill),round:2});
  assert.throws(()=>check(moon),{code:'RESOURCE_INSUFFICIENT'});
  assert.doesNotThrow(()=>check(meteor));
});
for(const [label,edit,reason] of [
  ['tampered',c=>{c.queued[0].action.targetIds=[seat(74)]},/Invalid night queue/],
  ['wrong game',c=>{c.state.gameId='other'},/STALE_JOURNAL_SEQUENCE/],
  ['duplicate',c=>c.queued.push(c.queued[0]),/distinct power/],
  ['unaccepted',c=>{c.queued[0].status='SUBMITTED'},/Invalid night queue/],
  ['unproven protection',c=>c.state.participants.find(p=>p.currentCharacterId===25).effects.push({kind:'unknown'}),/PENDING_/],
  ['wrong round',c=>{c.state.round=2},/STALE_JOURNAL_SEQUENCE/]
])test('CORE97 #78 reject '+label+' before journal commit',t=>{
  const f=setup(t);f.submit(f.action(meteor));f.submit(f.action(moon));f.lock([74]);
  const cmd=f.command(),before=f.inspect();edit(cmd);
  assert.throws(()=>f.commit(cmd),reason);
  assert.deepEqual(f.inspect(),before);
  assert.equal(uses(f.commit().outcome.state,moon),1);
});
test('CORE97 #78 unsupported simultaneous lethal collision leaves both journal and engine unchanged',t=>{
  const f=setup(t);f.submit(f.action(meteor));f.lock();
  const before=f.inspect();
  assert.throws(()=>f.commit(),/PENDING_METEOR_INTERACTION/);
  assert.deepEqual(f.inspect(),before);
  assert.equal(uses(f.replay().state,meteor),0);
});
test('CORE97 #78 wrong rule and stale queue cannot consume a use',t=>{
  const f=setup(t);f.submit(f.action(moon));f.lock();
  const cmd=f.command(),before=f.inspect();
  cmd.state.ruleVersion='wolvesville-official-v1.3.2';
  assert.throws(()=>f.commit(cmd),{code:'RULE_UNRESOLVED'});
  const stale=f.command();
  stale.queued[0].action.round=0;
  assert.throws(()=>f.commit(stale),/Invalid night queue/);
  assert.deepEqual(f.inspect(),before);
});
test('CORE97 #78 no attack still spends a committed moon without exposing choices',t=>{
  const f=setup(t,[76]);f.submit(f.action(moon));const c=f.lock([],1);
  assert.equal(f.inspect().aggregate.state.result.kind,'NO_CONSENSUS');
  const before=f.view(c,76);
  const {outcome:r}=f.commit();
  assert.equal(uses(r.state,moon),1);
  assert.equal(r.events.every(e=>e.visibility==='SERVER_INTERNAL'),true);
  assert.deepEqual(f.view(c,76),before);
});
