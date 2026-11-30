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
 const schema='wv06a_'+randomUUID().replaceAll('-','').slice(0,16);let admin;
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
 const a=await h.account('Host'),b=await h.account('Guest'),c=await h.account('New player');
 const rp='/api/rooms/'+ok(await h.api('POST','/api/rooms',{name:'Flexible room',capacity:2},a),201).room.id;
 const roomId=rp.split('/').at(-1);ok(await h.api('POST',rp+'/join',{},b));const sa=await h.socket(a,roomId),sb=await h.socket(b,roomId);
 const room=async u=>ok(await h.api('GET',rp,undefined,u)).room;
 const resize=async(cap,u=a,rev)=>h.api('PATCH',rp+'/capacity',{capacity:cap,expectedRevision:rev??(await room(a)).revision},u);
 assert.equal((await resize(3,b)).status,403);assert.equal((await resize(1)).status,409);assert.equal((await resize(101)).status,400);
 const initial=await room(a),expanded=ok(await resize(4)).room;assert.equal(expanded.capacity,4);assert.equal(expanded.revision,initial.revision+1);await wait(()=>sb.messages.find(m=>m.type==='room.updated'&&m.room.capacity===4));
 assert.equal((await resize(3,a,initial.revision)).status,409);const reduced=ok(await resize(2)).room;assert.equal(reduced.capacity,2);await wait(()=>sb.messages.find(m=>m.type==='room.updated'&&m.room.revision===reduced.revision&&m.room.capacity===2));
 assert.equal(ok(await resize(2)).room.revision,reduced.revision);assert.equal((await h.api('POST',rp+'/join',{},c)).status,409);
 const expandedAgain=ok(await resize(3)).room;assert.equal((await h.api('POST',rp+'/lock',{finalizeRevision:initial.revision},a)).status,409);
 await h.restart();assert.equal((await room(a)).capacity,3);const r=ok(await h.api('POST',rp+'/lock',{finalizeRevision:expandedAgain.revision},a)).room;assert.equal(r.capacity,2);assert.equal(r.status,'LOCKED');assert.equal((await resize(3)).status,409);assert.equal((await h.api('POST',rp+'/configure',{deck:'knight-three'},a)).status,409);
 const rank=()=>h.api('GET','/api/social/ranking?limit=100',undefined,a);let before=ok(await rank());assert.equal(before.total,3);assert(before.players.every(p=>p.matches===0&&p.winRate===null));assert.equal((await h.api('GET','/api/social/ranking?limit=101',undefined,a)).status,400);assert.equal(ok(await h.api('GET','/api/social/ranking?limit=1&offset=1',undefined,a)).players.length,1);
 assert.equal(ok(await h.api('GET','/api/social/ranking?q=New',undefined,a)).players[0].id,c.profile.id);
 const [s1,s2]=await Promise.all([h.socket(a,roomId),h.socket(b,roomId)]);
 ok(await h.api('POST',rp+'/configure',{deck:'knight'},a));for(const u of [a,b])ok(await h.api('POST',rp+'/ready',{ready:true,expectedRevision:(await room(u)).revision},u));
 const g=ok(await h.api('POST',rp+'/games/start',{mode:'NORMAL_GAMEPLAY',rulePack:'OFFICIAL_ROLE_INSPECTION_V1',characterIds:[8,25],idempotencyKey:randomUUID()},a),201).game,path='/api/games/'+g.gameId;
 const view=async u=>ok(await h.api('GET',path,undefined,u)).game;
 assert(ok(await rank()).players.every(p=>p.matches===0));
 for(const [u,t] of [[a,b],[b,a]])ok(await h.api('POST',path+'/actions',command((await view(u)).capabilities.find(x=>x.available).skillId,[t.profile.id]),u));
 const v=await view(a);ok(await h.api('POST',path+'/advance-night',{phaseId:v.hostProgress.phaseId,expectedRevision:v.revision},a));
 const after=ok(await rank());assert.equal(after.total,3);assert.equal(after.players.reduce((n,p)=>n+p.matches,0),2);assert.equal(after.players.reduce((n,p)=>n+p.wins,0),1);assert.equal(after.players[0].wins,1);assert.equal(after.players[0].winRate,1);assert.equal(after.players[0].xp,460);assert(after.players[0].badgeCount>0);assert(!JSON.stringify(after).includes('password'));assert(!JSON.stringify(after).includes('initialCharacterId'));
 const profile=ok(await h.api('GET','/api/social/player-summary?id='+b.profile.id,undefined,a)).player;assert.equal(profile.id,b.profile.id);assert.equal(profile.matches,1);
 ok(await h.api('PATCH','/api/social/profile',{bio:'hidden bio',status:'secret',visibility:'private',avatar:42},b));const updated=ok(await h.api('GET','/api/social/player-summary?id='+b.profile.id,undefined,a)).player;assert.equal(updated.avatar,42);assert(!JSON.stringify(updated).includes('hidden bio'));
 ok(await h.api('POST','/api/social/relationship',{target:b.profile.id,action:'block'},a));assert.equal((await h.api('GET','/api/social/player-summary?id='+b.profile.id,undefined,a)).status,404);assert(!ok(await rank()).players.some(p=>p.id===b.profile.id));
 await h.restart();assert.equal(ok(await rank()).players.find(p=>p.id===a.profile.id).matches,1);
}
test('IMMERSIVE06-A SQLite: flexible capacity, revision ACL, actual lock, rankings from completed Normal and profile privacy',async()=>harness(scenario));
test('IMMERSIVE06-A PostgreSQL: same real integration',{skip:!process.env.DATABASE_URL&&process.env.WV_REQUIRE_POSTGRES!=='1'&&'DATABASE_URL absent',timeout:90000},async()=>harness(scenario,true));
