/** Trusted direct coordinator harness, intentionally NOT an HTTP/WS mode.
 * Role lookup by the test driver is required for the restricted #11 -> #25
 * proof. Do not interpret this as a blind-player or production test. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,randomBytes,createHash} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {GameCoordinator} from '../dist/backend/src/game/coordinator.js';
import {withKernel} from '../dist/backend/src/game/archive.js';
import {SqliteMultiplayerStore} from '../dist/backend/src/multiplayer/sqlite-store.js';
import {createMultiplayerServer} from '../dist/backend/src/multiplayer/server.js';
import {UPGRADE_PROOF_SKILL} from '../dist/backend/src/official/upgrade-inspection-window.js';
import {INSPECTION_SKILLS} from '../dist/backend/src/official/inspection-rules.js';
import {NIGHTMARE_SKILL} from '../dist/backend/src/official/nightmare-rules.js';
import {NIGHTMARE_BITE} from '../dist/backend/src/official/peace-normal.js';
const envKeys=['NODE_ENV','WV_NATIVE_DEV_NORMAL','WV_UPGRADE_INSPECTION_QA','WV_ARCHIVED_RULE_REGRESSION','WV_RC01_LIFE02_QA','WV_FULL50_QA'];
const opts={testMode:false,officialTestMode:true,upgradeInspectionHarness:true};
const body=()=>({mode:'INTEGRATION_TEST',rulePack:'OFFICIAL_ROLE_INSPECTION_V1',characterIds:[11,25,76],idempotencyKey:randomUUID(),qaUpgradeInspection:true});
async function setup(work){
 const old=Object.fromEntries(envKeys.map(k=>[k,process.env[k]]));delete process.env.NODE_ENV;process.env.WV_NATIVE_DEV_NORMAL='1';process.env.WV_UPGRADE_INSPECTION_QA='1';for(const k of envKeys.slice(3))delete process.env[k];
 const dir=mkdtempSync(join(tmpdir(),'wv-af-')),db=join(dir,'lobby.db');let store=new SqliteMultiplayerStore(db),coordinator=new GameCoordinator(store,opts);
 const users=[];for(let i=0;i<4;i++){const id=randomUUID();await store.createAccount({id,publicId:`af${i}`,username:`af${i}`,displayName:`AF ${i}`,passwordHash:'not-login-test-only',createdAt:i});users.push(id);}
 const host=users[0],room=randomUUID();await store.createRoom({id:room,name:'Internal AF QA',hostId:host,capacity:3,createdAt:0});for(const u of users.slice(1,3))await store.joinRoom(room,u,1);await store.setRoomLocked(room,host,true);
 const h={get store(){return store},get c(){return coordinator},users,host,room,async restart(){await store.close();store=new SqliteMultiplayerStore(db);coordinator=new GameCoordinator(store,opts);},async restartAfterClosed(){store=new SqliteMultiplayerStore(db);coordinator=new GameCoordinator(store,opts);},async start(){const r=await coordinator.start(room,host,body());assert.equal(r.mode,'INTEGRATION_TEST');const id=r.gameId,by={};for(const u of users.slice(0,3)){const v=await coordinator.view(id,u);by[v.players.find(p=>p.self).self.currentCharacterId]=u;}return {id,by,view:u=>coordinator.view(id,u),act:(actor,skill,target)=>coordinator.submit(id,by[actor],{skillId:skill,targetIds:[by[target]],actionId:randomUUID(),idempotencyKey:randomUUID()}),resolve:()=>coordinator.resolve(id,host),events:u=>coordinator.visibleEvents(id,u),replay:u=>coordinator.replay(id,u),finish:(u,b)=>coordinator.finishUpgradeInspection(id,u,b)};}};
 try{await work(h);}finally{await store.close();for(const k of envKeys){if(old[k]===undefined)delete process.env[k];else process.env[k]=old[k];}rmSync(dir,{recursive:true,force:true});}
}
test('AF coordinator: persisted window, private prompt, no raw counts, restart, retry, complete',()=>setup(async h=>{
 const m=await h.start(),seer=m.by[25],wolf=m.by[76],smith=m.by[11];
 await m.act(11,UPGRADE_PROOF_SKILL,25);await m.act(25,INSPECTION_SKILLS[25],76);await m.act(76,NIGHTMARE_BITE,11);
 const opened=await m.resolve();assert.equal(opened.phase,'NIGHT_RESOLVE');for(const k of ['resolved','cancelled','randomDraws'])assert.equal(opened[k],undefined);
 assert.equal((await m.view(seer)).upgradeInspection.round,1);assert.equal((await m.view(wolf)).upgradeInspection,undefined);assert.equal((await m.view(smith)).upgradeInspection,undefined);
 assert.equal((await m.events(seer)).filter(e=>e.eventType==='SEER_AURA_OBSERVED').length,0);
 const before=await m.events(wolf),audit=await m.replay(wolf);assert.equal(audit.eventCountScope,'AUTHORIZED_VIEW');assert.equal(audit.draws,undefined);
 await h.restart();assert.equal((await m.view(seer)).upgradeInspection.round,1);assert.equal((await m.resolve()).phase,'NIGHT_RESOLVE');assert.deepEqual(await m.events(wolf),before);
 const snapshot=await h.store.gameById(m.id);await assert.rejects(m.finish(wolf,{round:1,key:'foreign-1',targetId:smith}),{code:'UNAUTHORIZED'});await assert.rejects(m.finish(h.users[3],{round:1,key:'outside-1'}),{code:'FORBIDDEN'});await assert.rejects(m.finish(seer,{round:2,key:'stale-001'}),{code:'OUT_OF_PHASE'});await assert.rejects(m.finish(seer,{round:1,key:'self-0001',targetId:seer}),{code:'TARGET_INVALID'});assert.deepEqual((await h.store.gameById(m.id)).archive,snapshot.archive);
 const choice={round:1,key:'extra-001',targetId:smith};assert.deepEqual(await m.finish(seer,choice),{duplicate:false});await h.restart();assert.deepEqual(await m.finish(seer,choice),{duplicate:true});await assert.rejects(m.finish(seer,{...choice,targetId:wolf}),{code:'IDEMPOTENCY_CONFLICT'});
 assert.equal((await m.view(seer)).upgradeInspection,undefined);assert.deepEqual(await m.events(wolf),before);assert.deepEqual(await m.replay(wolf),audit);
 const results=(await m.events(seer)).filter(e=>e.eventType==='SEER_AURA_OBSERVED');assert.deepEqual(results.map(e=>[e.targetId,e.payload.verdict]),[[wolf,'Ác'],[smith,'Thiện']]);
 const end=await m.resolve();assert.equal((await m.view(wolf)).completed,true);assert.equal(end.verified,true);assert.equal((await m.replay(seer)).roleAssignmentsVerified,true);
 await assert.rejects(m.finish(seer,choice),{code:'OUT_OF_PHASE'});
}));
test('AF coordinator: explicit skip, no extra result, locked recipient never opens',()=>setup(async h=>{
 const m=await h.start(),seer=m.by[25],wolf=m.by[76],smith=m.by[11];
 await m.act(11,UPGRADE_PROOF_SKILL,25);await m.act(25,INSPECTION_SKILLS[25],76);assert.equal((await m.resolve()).phase,'NIGHT_RESOLVE');await m.finish(seer,{round:1,key:'skip-001'});assert.equal((await m.resolve()).phase,'DAY_DISCUSS');assert.equal((await m.events(seer)).filter(e=>e.eventType==='SEER_AURA_OBSERVED').length,1);
 // Use the existing official voting path, not an invented QA phase shortcut.
 await h.c.openVoting(m.id,h.host);await h.c.closeVoting(m.id,h.host);if((await m.view(seer)).phase==='DAY_RESOLVE')await m.resolve();assert.equal((await m.view(seer)).phase,'NIGHT_COLLECT');
 await m.act(11,UPGRADE_PROOF_SKILL,25);await m.act(25,INSPECTION_SKILLS[25],76);await m.act(76,NIGHTMARE_SKILL,25);assert.equal((await m.resolve()).phase,'DAY_DISCUSS');assert.equal((await m.view(seer)).upgradeInspection,undefined);assert.equal((await m.events(seer)).filter(e=>e.eventType==='SEER_AURA_OBSERVED').length,1);
 assert.equal((await m.replay(wolf)).verified,true);assert.equal((await m.replay(smith)).verified,true);
}));
test('AF harness: ordinary coordinator, Normal, wrong composition and production cannot opt in',()=>setup(async h=>{
 const regular=new GameCoordinator(h.store,{testMode:false,officialTestMode:true});
 await assert.rejects(regular.start(h.room,h.host,body()),{code:'RULE_UNRESOLVED'});
 await assert.rejects(h.c.start(h.room,h.host,{...body(),mode:'NORMAL_GAMEPLAY'}),{code:'RULE_UNRESOLVED'});
 await assert.rejects(h.c.start(h.room,h.host,{...body(),characterIds:[11,74,76]}),{code:'RULE_UNRESOLVED'});
 process.env.NODE_ENV='production';await assert.rejects(h.c.start(h.room,h.host,body()),{code:'RULE_UNRESOLVED'});delete process.env.NODE_ENV;
 const m=await h.start();const persisted=await h.store.gameById(m.id);
 assert.throws(()=>withKernel(persisted.archive,false,e=>e.getInternalState(m.id),true),{code:'RULE_UNRESOLVED'});
 await assert.rejects(regular.view(m.id,h.host),{code:'RULE_UNRESOLVED'});await assert.rejects(regular.finishUpgradeInspection(m.id,m.by[25],{round:1,key:'skip-001'}),{code:'FORBIDDEN'});
 delete process.env.WV_UPGRADE_INSPECTION_QA;await assert.rejects(h.c.view(m.id,h.host),{code:'RULE_UNRESOLVED'});process.env.WV_UPGRADE_INSPECTION_QA='1';assert.equal((await m.view(h.host)).phase,'NIGHT_COLLECT');
}));

test('AF coordinator: locked grantor, no extra prompt, normal base still resolves',()=>setup(async h=>{
 const m=await h.start(),seer=m.by[25],wolf=m.by[76],smith=m.by[11];
 await m.act(11,UPGRADE_PROOF_SKILL,25);await m.act(25,INSPECTION_SKILLS[25],76);await m.act(76,NIGHTMARE_SKILL,11);
 assert.equal((await m.resolve()).phase,'DAY_DISCUSS');assert.equal((await m.view(seer)).upgradeInspection,undefined);assert.equal((await m.events(seer)).filter(e=>e.eventType==='SEER_AURA_OBSERVED').length,1);
 assert.equal((await m.replay(wolf)).verified,true);
 const game=await h.store.gameById(m.id);const evidence=withKernel(game.archive,false,(e,r)=>({receipts:r.events(m.id).filter(x=>x.eventType==='AE_X2_MECHANICAL_RECEIPT').length}),true,true);assert.equal(evidence.value.receipts,0);
}));

test('AF HTTP/WS server rejects hidden harness opt-in and existing harness archive',()=>setup(async h=>{
 // Server uses its ordinary constructor, even when both environment flags are set.
 const token=randomBytes(32).toString('base64url');await h.store.createSession(createHash('sha256').update(token).digest('hex'),h.host,Date.now()+60000);
 const app=createMultiplayerServer(h.store,{officialRuleTestMode:true});const port=await app.start();const base=`http://127.0.0.1:${port}`;let ws;
 // app.close owns the store; reopen for the enclosing fixture cleanup.
 try{
 const request=(method,path,payload)=>fetch(base+path,{method,headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json',Connection:'close'},body:payload?JSON.stringify(payload):undefined});
 const denied=await request('POST',`/api/rooms/${h.room}/games/start`,body());assert.equal(denied.status,409);assert.equal((await denied.json()).error.code,'RULE_UNRESOLVED');
 assert.equal(await h.store.gameForRoom(h.room),undefined);
 const m=await h.start();const resp=await request('GET',`/api/games/${m.id}`);assert.equal(resp.status,409);assert.equal((await resp.json()).error.code,'RULE_UNRESOLVED');
 ws=new WebSocket(base.replace('http','ws')+'/ws');const messages=[];ws.addEventListener('message',e=>messages.push(JSON.parse(e.data)));
 const until=async f=>{for(let i=0;i<300;i++){const x=f();if(x)return x;await new Promise(r=>setTimeout(r,10));}throw Error('WebSocket wait expired');};
 await until(()=>messages.find(x=>x.type==='connected'));ws.send(JSON.stringify({type:'auth',token}));await until(()=>messages.find(x=>x.type==='auth.ok'));ws.send(JSON.stringify({type:'game.subscribe',gameId:m.id}));const err=await until(()=>messages.find(x=>x.type==='error'));assert.equal(err.error.code,'RULE_UNRESOLVED');assert(!messages.some(x=>x.type==='game.snapshot'));
 }finally{ws?.close();await app.close();await h.restartAfterClosed();}
}));
