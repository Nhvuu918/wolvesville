import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {PostgresMultiplayerStore} from '../dist/backend/src/multiplayer/pg-store.js';
import {SqliteMultiplayerStore} from '../dist/backend/src/multiplayer/sqlite-store.js';
import {createMultiplayerServer} from '../dist/backend/src/multiplayer/server.js';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function wait(f){for(let i=0;i<300;i++){const x=f();if(x)return x;await sleep(10);}throw Error('WebSocket event missing');}
const ok=(r,status=200)=>{assert.equal(r.status,status,JSON.stringify(r));return r;};
const command=(skillId,targetIds)=>({skillId,targetIds,actionId:randomUUID(),idempotencyKey:randomUUID()});
const ballot=targetId=>({targetId,ballotId:randomUUID(),idempotencyKey:randomUUID()});
async function harness(work,postgres=false){
 const dir=mkdtempSync(join(tmpdir(),'wv-normal-')),file=join(dir,'lobby.sqlite');let app,base,sockets=[];
 const old=process.env.WV_ARCHIVED_RULE_REGRESSION;delete process.env.WV_ARCHIVED_RULE_REGRESSION;
 const schema='wv061_'+randomUUID().replaceAll('-','').slice(0,16);let admin;
 const newStore=()=>postgres?PostgresMultiplayerStore.connect(process.env.DATABASE_URL,schema):new SqliteMultiplayerStore(file);
 async function endTimestamp(gameId){if(postgres){const r=await admin.query("SELECT body_json->>'timestamp' AS t FROM wv_game_events WHERE game_id=$1 AND body_json->>'eventType'='MATCH_COMPLETED'",[gameId]);return Number(r.rows[0].t);}const db=new DatabaseSync(file,{readOnly:true});try{return db.prepare("SELECT json_extract(body_json,'$.timestamp') AS t FROM game_events WHERE game_id=? AND json_extract(body_json,'$.eventType')='MATCH_COMPLETED'").get(gameId).t;}finally{db.close();}}
 async function roomClock(id,at){if(postgres){if(at!==undefined)await admin.query('UPDATE wv_rooms SET last_activity_at=$1 WHERE room_id=$2',[at,id]);return Number((await admin.query('SELECT last_activity_at FROM wv_rooms WHERE room_id=$1',[id])).rows[0].last_activity_at);}const db=new DatabaseSync(file);try{if(at!==undefined)db.prepare('UPDATE lobby_rooms SET last_activity_at=? WHERE room_id=?').run(at,id);return db.prepare('SELECT last_activity_at FROM lobby_rooms WHERE room_id=?').get(id).last_activity_at;}finally{db.close();}}
 async function start(){app=createMultiplayerServer(await newStore(),{officialRuleTestMode:false,integrationTestMode:false,publicOrdinaryVote:true});base=`http://127.0.0.1:${await app.start()}`;}
 async function api(method,path,body,user){const res=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(user?{Authorization:'Bearer '+user.token}:{})},body:body===undefined?undefined:JSON.stringify(body)});return {status:res.status,...await res.json()};}
 async function account(name){const credentials={username:'normal_'+randomUUID().replaceAll('-','').slice(0,16),password:'NormalTestSecure_321',displayName:name};ok(await api('POST','/api/auth/register',credentials),201);return {...ok(await api('POST','/api/auth/login',credentials)),credentials};}
 async function socket(user,room){const ws=new WebSocket(base.replace('http','ws')+'/ws'),messages=[];sockets.push(ws);ws.addEventListener('message',e=>messages.push(JSON.parse(e.data)));await wait(()=>messages.find(m=>m.type==='connected'));ws.send(JSON.stringify({type:'auth',token:user.token}));await wait(()=>messages.find(m=>m.type==='auth.ok'));if(room){ws.send(JSON.stringify({type:'subscribe',roomId:room}));await wait(()=>messages.find(m=>m.type==='room.snapshot'));}return {ws,messages,subscribe:async(gameId)=>{ws.send(JSON.stringify({type:'game.subscribe',gameId}));return wait(()=>messages.find(m=>m.type==='game.snapshot'&&m.game.gameId===gameId));}};}
 async function restart(){for(const s of sockets)s.close();sockets=[];await app.close();app=undefined;await start();}
 try{if(postgres){if(!process.env.DATABASE_URL)throw Error('PostgreSQL required');const pg=await import('pg');admin=new pg.default.Client({connectionString:process.env.DATABASE_URL,connectionTimeoutMillis:8000});await admin.connect();await admin.query(`CREATE SCHEMA ${schema}`);await admin.query(`SET search_path TO ${schema}`);for(const f of ['002_multiplayer','004_game_sessions','005_official_rule_pack','006_demo_auth','007_normal_gameplay','008_normal_coordination','009_social','010_social_post_media','011_progression','012_account_workspace','013_room_idle'])await admin.query(readFileSync(new URL('../backend/src/persistence/migrations/'+f+'_postgresql.sql',import.meta.url),'utf8'));}await start();await work({api,account,socket,restart,file,newStore,endTimestamp,roomClock});}finally{for(const s of sockets)s.close();await app?.close();if(admin){try{await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);}finally{await admin.end();}}if(old===undefined)delete process.env.WV_ARCHIVED_RULE_REGRESSION;else process.env.WV_ARCHIVED_RULE_REGRESSION=old;rmSync(dir,{recursive:true,force:true});}
}

async function scenario(h){
 let a=await h.account('Host'),b=await h.account('Guest'),c=await h.account('Outsider');
 const newRoom=ok(await h.api('POST','/api/rooms',{name:'Recover me',capacity:3},a),201).room;
 const rid=newRoom.id,rp='/api/rooms/'+rid,listing=u=>h.api('GET','/api/rooms',undefined,u),alerts=u=>h.api('GET','/api/social/game-alerts',undefined,u),close=u=>h.api('POST',rp+'/close',{},u);
 assert.deepEqual(ok(await listing(a)).memberRoomIds,[rid]);assert.deepEqual(ok(await listing(c)).memberRoomIds,[]);assert(ok(await alerts(a)).alerts.some(x=>x.kind==='resume_room'));
 assert.equal((await close(a)).status,409);assert.equal((await close(c)).status,403);
 const loginAgain=async u=>{const old=u.token;ok(await h.api('POST','/api/auth/logout',{},u));assert.equal((await listing({token:old})).status,401);const v=ok(await h.api('POST','/api/auth/login',u.credentials));assert.equal(v.profile.id,u.profile.id);return {...v,credentials:u.credentials};};
 a=await loginAgain(a);assert.deepEqual(ok(await listing(a)).memberRoomIds,[rid]);assert.equal(ok(await h.api('GET',rp,undefined,a)).room.hostId,a.profile.id);
 ok(await h.api('POST',rp+'/join',{},b));const room=ok(await h.api('GET',rp,undefined,a)).room;ok(await h.api('POST',rp+'/lock',{finalizeRevision:room.revision},a));
 a=await loginAgain(a);await h.restart();assert.deepEqual(ok(await listing(a)).memberRoomIds,[rid]);assert.equal(ok(await h.api('GET',rp,undefined,a)).room.status,'LOCKED');assert.equal((await close(a)).status,409);
 let [sa,sb]=await Promise.all([h.socket(a,rid),h.socket(b,rid)]);ok(await h.api('POST',rp+'/configure',{deck:'knight'},a));for(const u of [a,b])ok(await h.api('POST',rp+'/ready',{ready:true,expectedRevision:ok(await h.api('GET',rp,undefined,u)).room.revision},u));
 const g=ok(await h.api('POST',rp+'/games/start',{mode:'NORMAL_GAMEPLAY',rulePack:'OFFICIAL_ROLE_INSPECTION_V1',characterIds:[8,25],idempotencyKey:randomUUID()},a),201).game,path='/api/games/'+g.gameId,detail='/api/social/history/detail?id='+g.gameId;
 const view=async u=>ok(await h.api('GET',path,undefined,u)).game;const initial=await view(a);assert.equal((await close(a)).status,409);assert.equal((await close(b)).status,403);
 a=await loginAgain(a);assert.equal(ok(await h.api('GET',rp,undefined,a)).room.gameId,g.gameId);assert.equal((await view(a)).players.find(p=>p.self).self.currentCharacterId,initial.players.find(p=>p.self).self.currentCharacterId);sa=await h.socket(a,rid);await Promise.all([sa.subscribe(g.gameId),sb.subscribe(g.gameId)]);
 for(const [u,t] of [[a,b],[b,a]])ok(await h.api('POST',path+'/actions',command((await view(u)).capabilities.find(x=>x.available).skillId,[t.profile.id]),u));const v=await view(a);ok(await h.api('POST',path+'/advance-night',{phaseId:v.hostProgress.phaseId,expectedRevision:v.revision},a));
 const before=ok(await h.api('GET',detail,undefined,a)).match;assert.equal(before.archived,false);assert(before.replay.verified);assert(ok(await alerts(a)).alerts.some(x=>x.kind==='completed_room'));assert.equal((await close(b)).status,403);assert.equal((await close(c)).status,403);
 const xp=async u=>ok(await h.api('GET','/api/social/progression',undefined,u)).progression.totalXp;const prev=[await xp(a),await xp(b)];
 const results=await Promise.all([close(a),close(a)]);for(const r of results)assert.equal(ok(r).room.status,'CLOSED');assert.equal(results[0].room.revision,results[1].room.revision);
 await wait(()=>sb.messages.find(m=>m.type==='room.updated'&&m.room.status==='CLOSED'));
 assert.deepEqual(ok(await listing(a)).memberRoomIds,[]);assert(!ok(await listing(b)).rooms.some(r=>r.id===rid));assert.deepEqual(ok(await alerts(a)).alerts,[]);
 await h.restart();const archived=ok(await h.api('GET',detail,undefined,b)).match;assert(archived.archived&&archived.replay.verified);assert.deepEqual(archived.players,before.players);assert.deepEqual(archived.periods,before.periods);assert.deepEqual([await xp(a),await xp(b)],prev);assert.equal((await h.api('GET',detail,undefined,c)).status,403);assert.equal(ok(await close(a)).room.revision,results[0].room.revision);
}
test('IMMERSIVE06.1 SQLite: account room recovery, durable host authority, close only after commit, idempotent archive, history and XP',async()=>harness(scenario));
test('IMMERSIVE06.1 PostgreSQL: same real lifecycle and ACL',{skip:!process.env.DATABASE_URL&&process.env.WV_REQUIRE_POSTGRES!=='1'&&'DATABASE_URL absent',timeout:90000},async()=>harness(scenario,true));

async function idleScenario(h){
 const a=await h.account('Idle Host'),b=await h.account('Idle Guest');
 const create=async(name)=>ok(await h.api('POST','/api/rooms',{name,capacity:2},a),201).room;
 const list=async()=>ok(await h.api('GET','/api/rooms',undefined,a));
 const detail=async(r)=>ok(await h.api('GET','/api/rooms/'+r.id,undefined,a)).room;
 const waiting=await create('Idle waiting'),locked=await create('Idle locked'),fresh=await create('Updated room'),active=await create('Active game');
 const rp=r=>'/api/rooms/'+r.id;
 ok(await h.api('POST',rp(locked)+'/lock',{},a));
 const ws=await h.socket(a,waiting.id);
 ok(await h.api('POST',rp(active)+'/join',{},b));const sa=await h.socket(a,active.id),sb=await h.socket(b,active.id);
 ok(await h.api('POST',rp(active)+'/lock',{},a));ok(await h.api('POST',rp(active)+'/configure',{deck:'knight'},a));
 for(const u of [a,b])ok(await h.api('POST',rp(active)+'/ready',{ready:true,expectedRevision:ok(await h.api('GET',rp(active),undefined,u)).room.revision},u));
 const g=ok(await h.api('POST',rp(active)+'/games/start',{mode:'NORMAL_GAMEPLAY',rulePack:'OFFICIAL_ROLE_INSPECTION_V1',characterIds:[8,25],idempotencyKey:randomUUID()},a),201).game;
 const now=Date.now();const old=now-1790000;
 for(const r of [waiting,locked,fresh,active])await h.roomClock(r.id,old);
 // Read-only access, subscription and retries do not extend the idle clock.
 await detail(waiting);await list();ok(await h.api('POST',rp(waiting)+'/join',{},a));assert.equal(await h.roomClock(waiting.id),old);
 ok(await h.api('PATCH',rp(fresh)+'/capacity',{capacity:3,expectedRevision:(await detail(fresh)).revision},a));assert((await h.roomClock(fresh.id))>old);
 const realNow=Date.now;try{
  Date.now=()=>old+1799999;assert((await list()).rooms.some(r=>r.id===waiting.id));assert((await list()).rooms.some(r=>r.id===locked.id));
  Date.now=()=>old+1800000;const expired=await list();for(const r of [waiting,locked]){assert(!expired.rooms.some(x=>x.id===r.id));assert(!expired.memberRoomIds.includes(r.id));}
  assert(expired.rooms.some(r=>r.id===fresh.id));assert(expired.rooms.some(r=>r.id===active.id));
  assert.equal((await detail(waiting)).status,'CLOSED');assert.equal((await detail(locked)).status,'CLOSED');
  assert.equal((await h.api('POST',rp(waiting)+'/join',{},a)).status,409);assert.equal((await h.api('POST',rp(locked)+'/unlock',{},a)).status,409);
  await wait(()=>ws.messages.find(m=>m.type==='room.updated'&&m.room.id===waiting.id&&m.room.status==='CLOSED'));
  const revision=(await detail(waiting)).revision;await list();assert.equal((await detail(waiting)).revision,revision);
 }finally{Date.now=realNow;}
 await h.restart();assert.equal((await detail(waiting)).status,'CLOSED');assert.equal((await detail(active)).status,'IN_GAME');assert.equal((await h.api('GET','/api/games/'+g.gameId,undefined,a)).status,200);
 const alerts=ok(await h.api('GET','/api/social/game-alerts',undefined,a)).alerts;assert(!alerts.some(x=>[waiting.id,locked.id].includes(x.roomId)));
 assert(!ok(await h.api('GET','/api/social/history',undefined,a)).matches.some(m=>[waiting.id,locked.id].includes(m.roomId)));
}
test('IMMERSIVE06.2 SQLite: exact 30-minute idle boundary, real updates reset clock, WS closure, restart, active game safe',async()=>harness(idleScenario));
test('IMMERSIVE06.2 PostgreSQL: idle lifecycle and active game protection',{skip:!process.env.DATABASE_URL&&process.env.WV_REQUIRE_POSTGRES!=='1'&&'DATABASE_URL absent',timeout:90000},async()=>harness(idleScenario,true));

test('IMMERSIVE06.2 SQLite: legacy room upgrade preserves members, closes untouched old room, grants one-time grace to previously edited room',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'wv062-upgrade-')),file=join(dir,'lobby.sqlite');let store;
 try{
  store=new SqliteMultiplayerStore(file);const id=randomUUID(),old=Date.now()-3600000;
  await store.createAccount({id,publicId:'WV-062-TEST',username:'legacy_062',displayName:'Legacy Owner',passwordHash:'test-only',createdAt:old});
  const untouched=await store.createRoom({id:randomUUID(),name:'Old untouched',hostId:id,capacity:3,createdAt:old});
  const edited=await store.createRoom({id:randomUUID(),name:'Old edited',hostId:id,capacity:3,createdAt:old});
  await store.setRoomLocked(edited.id,id,true);await store.close();store=undefined;
  // Reconstruct the precise 06.1 room schema, keeping all existing records.
  const db=new DatabaseSync(file);db.exec('DROP TRIGGER lobby_room_activity_insert; DROP TRIGGER lobby_room_activity_update; DROP INDEX idx_lobby_rooms_idle; ALTER TABLE lobby_rooms DROP COLUMN last_activity_at;');
  const oldRooms=db.prepare('SELECT * FROM lobby_rooms ORDER BY room_id').all(),oldMembers=db.prepare('SELECT * FROM lobby_members ORDER BY room_id,user_id').all();db.close();
  const upgradedAt=Date.now();store=new SqliteMultiplayerStore(file);
  const read=new DatabaseSync(file);const rooms=read.prepare('SELECT * FROM lobby_rooms ORDER BY room_id').all(),members=read.prepare('SELECT * FROM lobby_members ORDER BY room_id,user_id').all();read.close();
  assert.deepEqual(rooms.map(({last_activity_at,...row})=>row),oldRooms.map(r=>({...r})));assert.deepEqual(members,oldMembers);
  assert.equal(rooms.find(r=>r.room_id===untouched.id).last_activity_at,old);const editedClock=rooms.find(r=>r.room_id===edited.id).last_activity_at;assert(editedClock>=upgradedAt-2);
  assert.deepEqual(await store.archiveIdleRooms(upgradedAt-1800000),[untouched.id]);await store.close();store=new SqliteMultiplayerStore(file);
  assert.equal((await store.getRoom(untouched.id)).status,'CLOSED');assert.equal((await store.getRoom(edited.id)).status,'LOCKED');
  assert.deepEqual(await store.archiveIdleRooms(editedClock-1),[]);assert.deepEqual(await store.archiveIdleRooms(editedClock),[edited.id]);
 }finally{await store?.close();rmSync(dir,{recursive:true,force:true});}
});
