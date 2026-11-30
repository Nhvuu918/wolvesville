/** Isolated 05.1 -> 06 compatibility check. Requires a separately built 05.1 source directory. Never use a live database. */
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {randomUUID,createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {SqliteMultiplayerStore} from '../dist/backend/src/multiplayer/sqlite-store.js';
import {createMultiplayerServer} from '../dist/backend/src/multiplayer/server.js';
if(!process.argv[2])throw Error('Usage: node scripts/verify-immersive06-upgrade.mjs /path/to/built-05.1');
const oldRoot=resolve(process.argv[2]);const old=await import(pathToFileURL(join(oldRoot,'dist/backend/src/multiplayer/sqlite-store.js')));const oldServer=await import(pathToFileURL(join(oldRoot,'dist/backend/src/multiplayer/server.js')));
const dir=mkdtempSync(join(tmpdir(),'wv06-upgrade-')),file=join(dir,'test.sqlite');let app,base;const sockets=[];
const opts={officialRuleTestMode:false,integrationTestMode:false,publicOrdinaryVote:true};
async function start(legacy){app=(legacy?oldServer.createMultiplayerServer:createMultiplayerServer)(new (legacy?old.SqliteMultiplayerStore:SqliteMultiplayerStore)(file),opts);base='http://127.0.0.1:'+await app.start();}
async function close(){for(const ws of sockets.splice(0))ws.close();await app?.close();app=null;}
async function online(u,roomId){const ws=new WebSocket(base.replace("http","ws")+"/ws");sockets.push(ws);const msgs=[];ws.addEventListener("message",e=>msgs.push(JSON.parse(e.data)));async function wait(type){for(let i=0;i<300;i++){if(msgs.some(m=>m.type===type))return;await new Promise(r=>setTimeout(r,10));}throw Error("Missing "+type);}await wait("connected");ws.send(JSON.stringify({type:"auth",token:u.token}));await wait("auth.ok");ws.send(JSON.stringify({type:"subscribe",roomId}));await wait("room.snapshot");}
async function api(method,path,user,body,status=200){const r=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(user?{Authorization:'Bearer '+user.token}:{})},body:body===undefined?undefined:JSON.stringify(body)});const x=await r.json();assert.equal(r.status,status,JSON.stringify(x));return x;}
async function account(name){const c={username:'upgrade_'+randomUUID().replaceAll('-','').slice(0,14),displayName:name,password:'UpgradeTestOnly_1234'};await api('POST','/api/auth/register',null,c,201);return {...await api('POST','/api/auth/login',null,c),credentials:c};}
function inventory(){const db=new DatabaseSync(file,{readOnly:true});try{assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);const tables=db.prepare("SELECT name,sql FROM sqlite_master WHERE type='table' ORDER BY name").all();return Object.fromEntries(tables.map(({name,sql})=>{assert(/^[a-zA-Z0-9_]+$/.test(name));const rows=db.prepare(`SELECT * FROM "${name}"`).all().map(x=>JSON.stringify(x)).sort();return [name,{rows:rows.length,sha256:createHash('sha256').update(JSON.stringify([sql,rows])).digest('hex')}];}));}finally{db.close();}}
try{await start(true);const a=await account('Legacy Host'),b=await account('Legacy Guest');const social='/api/social/';
 const pref=await api('GET',social+'preferences',a);await api('PATCH',social+'preferences',a,{settings:{...pref.settings,theme:'sage',sfxVolume:22},expectedRevision:pref.revision});
 const deck=(await api('POST',social+'decks',a,{name:'Legacy deck',description:'Migration sample',characterIds:[8,25],capacity:2,ruleset:'1.3.3',favorite:true})).deck;
 await api('POST',social+'relationship',a,{target:b.profile.id,action:'request'});await api('POST',social+'relationship',b,{target:a.profile.id,action:'accept'});const post=await api('POST',social+'feed',a,{body:'Legacy post',visibility:'public'},201);
 const r=(await api('POST','/api/rooms',a,{name:'Legacy room',capacity:2},201)).room;const rp='/api/rooms/'+r.id;await api('POST',rp+'/join',b,{});await online(a,r.id);await online(b,r.id);await api('POST',rp+'/lock',a,{});await api('POST',rp+'/configure',a,{deck:'knight'});
 for(const u of [a,b])await api('POST',rp+'/ready',u,{ready:true,expectedRevision:(await api('GET',rp,u)).room.revision});
 const g=(await api('POST',rp+'/games/start',a,{mode:'NORMAL_GAMEPLAY',rulePack:'OFFICIAL_ROLE_INSPECTION_V1',characterIds:[8,25],idempotencyKey:randomUUID()},201)).game;const path='/api/games/'+g.gameId;
 for(const [u,t] of [[a,b],[b,a]]){const v=(await api('GET',path,u)).game;await api('POST',path+'/actions',u,{skillId:v.capabilities.find(x=>x.available).skillId,targetIds:[t.profile.id],actionId:randomUUID(),idempotencyKey:randomUUID()});}
 const v=(await api('GET',path,a)).game;await api('POST',path+'/advance-night',a,{phaseId:v.hostProgress.phaseId,expectedRevision:v.revision});
 const oldMatch=(await api('GET',social+'history/detail?id='+g.gameId,a)).match;const oldXP=(await api('GET',social+'progression',a)).progression.totalXp;assert(oldMatch.replay.verified);assert(oldXP>0);await close();
 const before=inventory();await start(false);await close();const after=inventory();assert.deepEqual(after,before,'opening existing database changes data or schema');
 await start(false);const login=await api('POST','/api/auth/login',null,a.credentials);assert.equal(login.profile.id,a.profile.id);assert.equal((await api('GET',social+'preferences',login)).settings.theme,'sage');assert.equal((await api('GET',social+'decks',login)).decks[0].id,deck.id);assert.equal((await api('GET',social+'progression',login)).progression.totalXp,oldXP);assert((await api('GET',social+'feed',login)).posts.some(p=>p.id===post.id));const detail=(await api('GET',social+'history/detail?id='+g.gameId,login)).match;assert.deepEqual(detail.players,oldMatch.players);assert.deepEqual(detail.periods,oldMatch.periods);assert(detail.replay.verified);assert.equal((await api('GET',social+'ranking',login)).total,2);
 console.log(JSON.stringify({result:'PASS',baseline:'05.1',tables:Object.keys(before).length,rows:Object.values(before).reduce((a,v)=>a+v.rows,0),allTablesEqual:true,integrity:true,login:true,preferences:true,decks:true,feed:true,xp:true,history:true,replay:true,ranking:true},null,2));
}finally{await close();rmSync(dir,{recursive:true,force:true});}
