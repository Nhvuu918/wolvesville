import test from 'node:test';
import assert from 'node:assert/strict';
import {openPack,submitPack,lockPack,ownPack,PRIVATE_RESELECT_POLICY} from '../dist/backend/src/experimental/owner-bb-v2/pack.js';
const roster=[['w1',48,'soi'],['w2',76,'soi'],['w3',35,'soi'],['a',25,'dan'],['b',74,'dan'],['c',31,'dan']];
function state(){return {gameId:'privacy-47',roomId:'room',ruleVersion:'wolvesville-official-v1.3.3',characterHash:'test-hash',seed:'seed-privacy-47',revision:10,round:2,phase:'NIGHT_COLLECT',qaPackPrivacyPolicy:PRIVATE_RESELECT_POLICY,qaBbPolicyVersion:'WV-RD-BB-2026-01',participants:roster.map(([playerId,initialCharacterId,initialFaction])=>({playerId,initialCharacterId,currentCharacterId:initialCharacterId,initialFaction,currentFaction:initialFaction,life:'ALIVE',publicReportedDead:false,resources:{},effects:[],skillLocks:[],winLinks:[],groupIds:[]})),links:[],effects:[],randomCursor:0,completed:false,winnerIds:[]};}
const order=['w2','w1','w3','a','b','c'];
function context(s=state(),wolves=['w1','w2','w3']){return {state:s,blindTargetIntake:true,entitlement:{wolfIds:wolves,targetIds:s.participants.filter(p=>p.life==='ALIVE'&&p.currentFaction!=='soi').map(p=>p.playerId),maxTargets:2,representativeOrder:order,representativeId:order.find(x=>wolves.includes(x))??null}};}
const person=(s,id)=>s.participants.find(p=>p.playerId===id);
const put=(p,c,id,targets,key=`request-${id}-${p.revision}`)=>submitPack(p,c,id,{key,expectedRevision:p.revision,targets}).state;
const lock=(p,c)=>lockPack(p,c,p.revision);
const restart=p=>JSON.parse(JSON.stringify(p));
function converted(c){const s=structuredClone(c.state);person(s,'a').currentFaction='soi';s.revision++;return context(s,['w1','w2','w3','a']);}
function setup(){const c=context();let p=openPack(c);p=put(p,c,'w1',['a']);p=put(p,c,'w2',['b']);p=put(p,c,'w3',['b']);return {c,p};}

test('CORE01T 47-A: no pre-lock prompt; only affected selection receives generic private replacement at lock',()=>{
 const {c,p}=setup(),d=converted(c);
 for(const id of ['w1','w2','w3'])assert.deepEqual(ownPack(p,c,id),ownPack(p,d,id));
 const q=lock(p,d);assert.equal(q.result.kind,'WAITING_FOR_RESPONSES');assert.equal(q.result.candidateAttacks.length,0);assert(!q.locked);
 assert.equal(ownPack(q,d,'w1').replacementRequired,true);
 for(const id of ['w2','w3'])assert.deepEqual(ownPack(q,d,id),ownPack(p,d,id));
 assert.equal(ownPack(q,d,'a').replacementRequired,false);
 const view=ownPack(q,d,'w1');assert(!('pendingParticipantCount' in view));assert(!('blockers' in view));assert(!('revokedSelections' in view));assert(!('notifiedRevocations' in view));assert(!('final' in view));assert(view.ownEntries.every(e=>!('kind' in e)&&!('actorId' in e)));
 assert.throws(()=>ownPack(q,d,'b'),/FORBIDDEN/);
});
test('CORE01T 47-A: private request persists through restart, other submissions, blank, retry, secret rejection; valid replacement clears',()=>{
 const {c,p}=setup(),d=converted(c);let q=restart(lock(p,d));q=put(q,d,'a',['b']);assert(ownPack(q,d,'w1').replacementRequired);
 q=put(q,d,'w1',[]);assert(ownPack(q,d,'w1').replacementRequired);
 q=put(q,d,'w1',['a'],'invalid-choice-01');assert(ownPack(q,d,'w1').replacementRequired);assert.equal(q.entries.at(-1).kind,'SECRET_REJECTED');
 assert(submitPack(q,d,'w1',{key:'invalid-choice-01',expectedRevision:0,targets:['a']}).duplicate);
 q=lock(q,d);assert(!q.locked);assert.equal(q.result.candidateAttacks.length,0);
 q=put(q,d,'w1',['b']);assert(!ownPack(q,d,'w1').replacementRequired);q=lock(q,d);assert(q.locked);assert.equal(q.result.kind,'UNANIMOUS');assert.deepEqual(q.result.candidateAttacks.map(x=>[x.sourceId,x.targetId]),[['w2','b']]);
 assert.throws(()=>lock(q,d),/PACK_LOCKED/);assert.throws(()=>put(q,d,'w1',['c']),/PACK_LOCKED/);
});
test('CORE01T 47-A: revocation before lock remains silent and does not revive when target restores eligibility',()=>{
 const {c,p}=setup(),d=converted(c);let q=put(p,d,'w2',['b']);assert.equal(ownPack(q,d,'w1').replacementRequired,false);
 const restored=structuredClone(d.state);person(restored,'a').currentFaction='dan';restored.revision++;const e=context(restored);
 q=lock(restart(q),e);assert(!q.locked);assert(ownPack(q,e,'w1').replacementRequired);q=put(q,e,'w1',['b']);q=lock(q,e);assert(q.locked);assert.equal(q.result.kind,'UNANIMOUS');
});
test('CORE01T 47-A: no fallback on missing response, full disagreement produces no attack',()=>{
 const c=context();let p=openPack(c);p=put(p,c,'w1',['a']);p=put(p,c,'w2',['b']);p=lock(p,c);assert(!p.locked);assert.equal(p.result.kind,'WAITING_FOR_RESPONSES');assert.equal(p.result.candidateAttacks.length,0);assert(!ownPack(p,c,'w1').replacementRequired);p=put(p,c,'w3',['b']);p=lock(p,c);assert(p.locked);assert.equal(p.result.kind,'NO_CONSENSUS');assert.deepEqual(p.result.candidateAttacks,[]);
});
test('CORE01T 47-A: scope bound to persisted match; cannot retrofit archived packs or change policy mid-round',()=>{
 const c=context(),p=openPack(c);const archived=structuredClone(c);delete archived.state.qaPackPrivacyPolicy;assert.throws(()=>ownPack(p,archived,'w1'),/PRIVACY_POLICY_CHANGED/);const old=openPack(archived);assert.throws(()=>lock(old,c),/PRIVACY_POLICY_CHANGED/);assert.equal(old.privacyPolicy,undefined);assert.equal(ownPack(old,archived,'w1').replacementRequired,undefined);
});
