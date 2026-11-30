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
 const schema='wv051_'+randomUUID().replaceAll('-','').slice(0,16);let admin;
 const newStore=()=>postgres?PostgresMultiplayerStore.connect(process.env.DATABASE_URL,schema):new SqliteMultiplayerStore(file);
 async function endTimestamp(gameId){if(postgres){const r=await admin.query("SELECT body_json->>'timestamp' AS t FROM wv_game_events WHERE game_id=$1 AND body_json->>'eventType'='MATCH_COMPLETED'",[gameId]);return Number(r.rows[0].t);}const db=new DatabaseSync(file,{readOnly:true});try{return db.prepare("SELECT json_extract(body_json,'$.timestamp') AS t FROM game_events WHERE game_id=? AND json_extract(body_json,'$.eventType')='MATCH_COMPLETED'").get(gameId).t;}finally{db.close();}}
 async function start(){app=createMultiplayerServer(await newStore(),{officialRuleTestMode:false,integrationTestMode:false,publicOrdinaryVote:true});base=`http://127.0.0.1:${await app.start()}`;}
 async function api(method,path,body,user){const res=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(user?{Authorization:'Bearer '+user.token}:{})},body:body===undefined?undefined:JSON.stringify(body)});return {status:res.status,...await res.json()};}
 async function account(name){const credentials={username:'normal_'+randomUUID().replaceAll('-','').slice(0,16),password:'NormalTestSecure_321',displayName:name};ok(await api('POST','/api/auth/register',credentials),201);return {...ok(await api('POST','/api/auth/login',credentials)),credentials};}
 async function socket(user,room){const ws=new WebSocket(base.replace('http','ws')+'/ws'),messages=[];sockets.push(ws);ws.addEventListener('message',e=>messages.push(JSON.parse(e.data)));await wait(()=>messages.find(m=>m.type==='connected'));ws.send(JSON.stringify({type:'auth',token:user.token}));await wait(()=>messages.find(m=>m.type==='auth.ok'));if(room){ws.send(JSON.stringify({type:'subscribe',roomId:room}));await wait(()=>messages.find(m=>m.type==='room.snapshot'));}return {ws,messages,subscribe:async(gameId)=>{ws.send(JSON.stringify({type:'game.subscribe',gameId}));return wait(()=>messages.find(m=>m.type==='game.snapshot'&&m.game.gameId===gameId));}};}
 async function restart(){for(const s of sockets)s.close();sockets=[];await app.close();app=undefined;await start();}
 try{if(postgres){if(!process.env.DATABASE_URL)throw Error('PostgreSQL required');const pg=await import('pg');admin=new pg.default.Client({connectionString:process.env.DATABASE_URL,connectionTimeoutMillis:8000});await admin.connect();await admin.query(`CREATE SCHEMA ${schema}`);await admin.query(`SET search_path TO ${schema}`);for(const f of ['002_multiplayer','004_game_sessions','005_official_rule_pack','006_demo_auth','007_normal_gameplay','008_normal_coordination','009_social','010_social_post_media','011_progression','012_account_workspace','013_room_idle'])await admin.query(readFileSync(new URL('../backend/src/persistence/migrations/'+f+'_postgresql.sql',import.meta.url),'utf8'));}await start();await work({api,account,socket,restart,file,newStore,endTimestamp});}finally{for(const s of sockets)s.close();await app?.close();if(admin){try{await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);}finally{await admin.end();}}if(old===undefined)delete process.env.WV_ARCHIVED_RULE_REGRESSION;else process.env.WV_ARCHIVED_RULE_REGRESSION=old;rmSync(dir,{recursive:true,force:true});}
}


async function scenario(h){
 const a=await h.account('Host'),b=await h.account('Guest'),c=await h.account('Outsider');
 const rp='/api/rooms/'+ok(await h.api('POST','/api/rooms',{name:'Chronicle',capacity:2},a),201).room.id;
 const roomId=rp.split('/').at(-1);ok(await h.api('POST',rp+'/join',{},b));
 const [sa,sb,sc]=await Promise.all([h.socket(a,roomId),h.socket(b,roomId),h.socket(c)]);
 ok(await h.api('POST',rp+'/lock',{},a));ok(await h.api('POST',rp+'/configure',{deck:'knight'},a));
 for(const u of [a,b])ok(await h.api('POST',rp+'/ready',{ready:true,expectedRevision:ok(await h.api('GET',rp,undefined,u)).room.revision},u));
 const g=ok(await h.api('POST',rp+'/games/start',{mode:'NORMAL_GAMEPLAY',rulePack:'OFFICIAL_ROLE_INSPECTION_V1',characterIds:[8,25],idempotencyKey:randomUUID()},a),201).game;
 const path='/api/games/'+g.gameId,detail='/api/social/history/detail?id='+g.gameId;
 const view=async u=>ok(await h.api('GET',path,undefined,u)).game;
 await Promise.all([sa.subscribe(g.gameId),sb.subscribe(g.gameId)]);
 assert.equal((await h.api('GET',detail,undefined,a)).status,409);assert.equal((await h.api('GET',detail,undefined,c)).status,403);
 const first=command((await view(b)).capabilities.find(x=>x.available).skillId,[a.profile.id]);
 ok(await h.api('POST',path+'/actions',first,b));await sleep(100);assert.equal((await view(a)).hostProgress.allReceived,false);
 assert.equal(ok(await h.api('POST',path+'/actions',first,b)).action.duplicate,true);await sleep(100);
 assert(!sa.messages.some(m=>m.type==='game.receipt_notice'||m.type==='game.ready_notice'));
 // An old room that still has an active game cannot be archived.
 const store=await h.newStore();try{assert.deepEqual(await store.archiveCompletedRooms(Date.now()+3600000),[]);}finally{await store.close();}
 const second=command((await view(a)).capabilities.find(x=>x.available).skillId,[b.profile.id]);ok(await h.api('POST',path+'/actions',second,a));const notice=await wait(()=>sa.messages.find(m=>m.type==='game.ready_notice'));assert.deepEqual(Object.keys(notice).sort(),['gameId','phaseId','type']);assert.equal(notice.gameId,g.gameId);assert.equal((await view(a)).hostProgress.allReceived,true);assert(!sb.messages.some(m=>m.type==='game.ready_notice'||m.type==='game.receipt_notice'));assert(!sc.messages.some(m=>m.type==='game.ready_notice'));assert(!sa.messages.some(m=>m.type==='game.receipt_notice'));
 const v=await view(a);ok(await h.api('POST',path+'/advance-night',{phaseId:v.hostProgress.phaseId,expectedRevision:v.revision},a));
 const match=ok(await h.api('GET',detail,undefined,b)).match;assert.equal(match.players.length,2);assert.deepEqual(match.players.map(p=>p.initialCharacterId).sort((a,b)=>a-b),[8,25]);assert.equal(match.players.filter(p=>p.won).length,1);assert(match.periods.some(p=>p.period==='Đêm'&&p.round===1&&p.entries.filter(x=>x.type==='ACTION').length===2));assert(match.periods.some(p=>p.entries.some(e=>e.type==='PLAYER_ELIMINATED')));assert.equal(match.archived,false);assert(match.replay.verified);assert(!JSON.stringify(match).includes('STATE_COMMITTED'));assert.equal((await h.api('GET',detail,undefined,c)).status,403);
 const end=await h.endTimestamp(g.gameId);assert(Number.isFinite(end));
 const now=Date.now;try{Date.now=()=>end+899999;assert(ok(await h.api('GET','/api/rooms',undefined,a)).rooms.some(r=>r.id===roomId));Date.now=()=>end+900000;assert(!ok(await h.api('GET','/api/rooms',undefined,a)).rooms.some(r=>r.id===roomId));}finally{Date.now=now;}
 assert.equal(ok(await h.api('GET',rp,undefined,b)).room.status,'CLOSED');assert.equal(ok(await h.api('GET',detail,undefined,b)).match.archived,true);assert(ok(await h.api('GET','/api/social/history',undefined,b)).matches.some(m=>m.gameId===g.gameId&&m.archived));
 await h.restart();const archived=ok(await h.api('GET',detail,undefined,a)).match;assert(archived.archived&&archived.replay.verified);assert.deepEqual(archived.players,match.players);assert.deepEqual(archived.periods,match.periods);
 assert.equal((await h.api('GET',detail,undefined,c)).status,403);
}
test('IMMERSIVE05.1 SQLite: receipt ACL, chronicle, 15-minute archival and restart',async()=>harness(scenario));
test('IMMERSIVE05.1 PostgreSQL: receipt ACL, chronicle, 15-minute archival and restart',{skip:!process.env.DATABASE_URL&&process.env.WV_REQUIRE_POSTGRES!=='1'&&'DATABASE_URL absent; not counted as PASS',timeout:90000},async()=>harness(scenario,true));

test('FINAL hotfix: explicit skip, aggregate notification, private ACL, restart, new night and public chat',async()=>harness(async h=>{
 const a=await h.account('Host'),b=await h.account('Guest'),o=await h.account('Outsider');
 const rp='/api/rooms/'+ok(await h.api('POST','/api/rooms',{name:'Confirm night',capacity:2},a),201).room.id,room=rp.split('/').at(-1);
 ok(await h.api('POST',rp+'/join',{},b));const sa=await h.socket(a,room),sb=await h.socket(b,room);ok(await h.api('POST',rp+'/lock',{},a));ok(await h.api('POST',rp+'/configure',{deck:'knight'},a));
 for(const u of [a,b])ok(await h.api('POST',rp+'/ready',{ready:true,expectedRevision:ok(await h.api('GET',rp,undefined,u)).room.revision},u));
 const g=ok(await h.api('POST',rp+'/games/start',{mode:'NORMAL_GAMEPLAY',rulePack:'OFFICIAL_ROLE_INSPECTION_V1',characterIds:[8,25],idempotencyKey:randomUUID()},a),201).game;
 const path='/api/games/'+g.gameId,view=async u=>ok(await h.api('GET',path,undefined,u)).game,post=(s,d,u=a)=>h.api('POST',path+'/'+s,d,u);
 await sa.subscribe(g.gameId);await sb.subscribe(g.gameId);const phaseId=(await view(a)).nightConfirmation.phaseId;
 assert.equal((await view(a)).hostProgress.allReceived,false);assert.equal((await view(b)).hostProgress,undefined);
 const msg={channel:'PUBLIC',text:'Night realtime',messageId:randomUUID()},rev=(await view(a)).revision;ok(await post('chat',msg,b));assert.equal((await view(a)).revision,rev);await wait(()=>sa.messages.some(m=>m.type==='game.events'&&m.events.some(e=>e.payload.text===msg.text)));
 assert.equal((await post('night-confirm',{phaseId},o)).status,403);ok(await post('night-confirm',{phaseId},b));assert.equal((await view(b)).nightConfirmation.confirmed,true);assert.equal((await view(a)).hostProgress.allReceived,false);
 assert.equal(ok(await post('night-confirm',{phaseId},b)).confirmation.duplicate,true);assert.equal((await view(b)).capabilities.some(c=>c.available),false);
 ok(await post('night-confirm',{phaseId},a));await wait(()=>sa.messages.some(m=>m.type==='game.ready_notice'));assert.equal((await view(a)).hostProgress.allReceived,true);assert(!sb.messages.some(m=>m.type==='game.ready_notice'));assert.equal(sa.messages.filter(m=>m.type==='game.ready_notice').length,1);
 assert(!(ok(await h.api('GET',path+'/events',undefined,b)).events.some(e=>e.eventType==='NIGHT_PLAYER_CONFIRMED')));
 await h.restart();assert.equal((await view(a)).hostProgress.allReceived,true);assert.equal((await view(b)).nightConfirmation.confirmed,true);
 let v=await view(a);ok(await post('advance-night',{phaseId:v.hostProgress.phaseId,expectedRevision:v.revision}));assert.equal((await view(a)).phase,'DAY_DISCUSS');ok(await post('chat',{...msg,text:'Day chat',messageId:randomUUID()},a));ok(await post('voting-open',{}));ok(await post('chat',{...msg,text:'Voting chat',messageId:randomUUID()},b));ok(await post('voting-close',{}));v=await view(a);assert.equal(v.round,2);assert.equal(v.hostProgress.allReceived,false);assert.equal(v.nightConfirmation.canConfirm,true);assert.notEqual((await post('night-confirm',{phaseId},b)).status,200);assert((ok(await h.api('GET',path+'/replay',undefined,a))).replay.verified);
}));
