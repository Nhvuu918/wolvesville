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
 const a=await h.account('Rank Alice'),b=await h.account('Rank Bob');
 const s=(m,p,u,body)=>h.api(m,'/api/social/'+p,body,u);
 for(let i=0;i<20;i++){if(i===10)await h.restart();await h.account('Rank New '+i);}
 let r=ok(await s('GET','ranking?limit=20',a));assert.equal(r.total,22);assert.equal(r.players.length,20);assert(r.players.every(p=>p.matches===0&&p.winRate===null));
 const second=ok(await s('GET','ranking?limit=20&offset=20',a));assert.equal(second.players.length,2);assert.equal(new Set([...r.players,...second.players].map(p=>p.id)).size,22);
 for(const sort of ['xp','wins','matches','winRate'])assert.equal(ok(await s('GET','ranking?sort='+sort+'&q=Rank%20Bob',a)).players[0].id,b.profile.id);
 assert.equal((await s('GET','ranking',null)).status,401);
 ok(await s('PATCH','profile',b,{bio:'Private bio',status:'Private status',avatar:64,visibility:'private'}));
 assert.equal(ok(await s('GET','profile?id='+b.profile.id,a)).profile.bio,'');
 const sharp=(await import('sharp')).default;
 for(const color of ['#224488','#778855']){const data=(await sharp({create:{width:400,height:400,channels:3,background:color}}).png().toBuffer()).toString('base64');ok(await s('POST','media',b,{slot:'avatar',position:'center',mime:'image/png',data}));const p=ok(await s('GET','player-summary?id='+b.profile.id,a)).player;assert.equal(p.hasAvatar,true);assert.equal(p.avatar,64);assert.equal(p.badges.length,0);const img=ok(await s('GET','media?slot=avatar&id='+b.profile.id,a)).media.avatar;assert(img.startsWith('data:image/webp;base64,'));if(color==='#224488')globalThis.oldAvatar=img;else assert.notEqual(img,globalThis.oldAvatar);}
 const post=ok(await s('POST','feed',b,{body:'A public post',visibility:'public'}),201);ok(await s('POST','posts/'+post.id+'/comment',a,{body:'Hello',requestId:randomUUID()}));const feed=ok(await s('GET','feed',a)).posts.find(p=>p.id===post.id);assert.equal(feed.author,b.profile.id);assert.equal(feed.comments[0].author,a.profile.id);assert(ok(await s('GET','notifications',b)).notifications.some(n=>n.kind==='post_comment'&&n.actorId===a.profile.id));
 ok(await s('POST','relationship',a,{target:b.profile.id,action:'block'}));assert.equal((await s('GET','profile?id='+b.profile.id,a)).status,404);assert.equal((await s('GET','media?slot=avatar&id='+b.profile.id,a)).status,404);assert.equal((await s('GET','player-summary?id='+b.profile.id,a)).status,404);assert.equal(ok(await s('GET','ranking?q=Rank%20Bob',a)).total,0);assert.equal(ok(await s('GET','feed',a)).posts.some(p=>p.author===b.profile.id),false);
 await h.restart();assert.equal(ok(await s('GET','ranking',a)).total,21);ok(await s('POST','relationship',a,{target:b.profile.id,action:'unblock'}));assert.equal(ok(await s('GET','ranking',a)).total,22);
}
test('IMMERSIVE06-C SQLite: directory pagination, profile privacy, avatar replacement, link IDs and restart',async()=>harness(scenario));
test('IMMERSIVE06-C PostgreSQL: directory, privacy and link IDs',{skip:!process.env.DATABASE_URL&&process.env.WV_REQUIRE_POSTGRES!=='1'&&'DATABASE_URL absent',timeout:90000},async()=>harness(scenario,true));
