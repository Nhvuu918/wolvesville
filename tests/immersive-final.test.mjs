import test from 'node:test';
import assert from 'node:assert/strict';
import {completedWinnerGroups} from '../dist/backend/src/game/result-summary.js';
import {SqliteMultiplayerStore} from '../dist/backend/src/multiplayer/sqlite-store.js';
import {createMultiplayerServer} from '../dist/backend/src/multiplayer/server.js';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
const person=(playerId,currentFaction,currentCharacterId,currentWinGroup)=>({playerId,currentFaction,currentCharacterId,currentWinGroup});
const role=id=>({8:'Kỵ Sĩ Không Đầu',28:'Chán Đời'})[id]||'Vai khác';
const state=(participants,winnerIds,links=[])=>({completed:true,phase:'GAME_COMPLETED',participants,winnerIds,links});
test('FINAL: result groups only describe committed winner IDs, preserve dead and converted winners, and never expose ongoing roles',()=>{
 const s=state([person('a','dan',25),person('b','dan',31),person('c','soi',74)],['a','b']);assert.deepEqual(completedWinnerGroups(s,role),[{kind:'village',label:'Phe Dân Làng',winnerIds:['a','b']}]);
 assert.equal(completedWinnerGroups({...s,completed:false},role),undefined);assert.equal(completedWinnerGroups({...s,phase:'DAY_DISCUSS'},role),undefined);
 assert.deepEqual(completedWinnerGroups({...s,winnerIds:['c','c']},role),[{kind:'wolves',label:'Phe Sói',winnerIds:['c']}]);assert.deepEqual(completedWinnerGroups({...s,winnerIds:[]},role),[]);
 const joint=state([person('a','dan',25),person('b','phe3',28),person('c','phe3',8)],['a','b','c']);assert.deepEqual(completedWinnerGroups(joint,role).map(g=>g.label),['Phe Dân Làng','Phe Ba — Chán Đời','Phe Ba — Kỵ Sĩ Không Đầu']);
 const couple=state([person('a','phe3',25,'private-link-id'),person('b','phe3',74,'private-link-id')],['a','b'],[{id:'private-link-id',type:'RC01_CUPID_PAIR',active:true}]);assert.deepEqual(completedWinnerGroups(couple,role),[{kind:'couple',label:'Phe Cặp đôi Cupid',winnerIds:['a','b']}]);
 const cult=state([person('a','cult',90,'cult-secret'),person('b','cult',25,'cult-secret')],['a','b']);assert.deepEqual(completedWinnerGroups(cult,role),[{kind:'cult',label:'Phe Giáo Chủ',winnerIds:['a','b']}]);
});
test('FINAL: authenticated read-all preserves notification rows, marks >100, isolates recipients, persists restart, rejects invalid ID',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'wv-final-')),db=join(dir,'test.sqlite');let app,store,base;
 async function start(){store=new SqliteMultiplayerStore(db);app=createMultiplayerServer(store);base='http://127.0.0.1:'+await app.start(0,'127.0.0.1');}
 async function request(method,path,token,body){const r=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});return {status:r.status,...await r.json()};}
 const account=async name=>{const b={username:name,displayName:name,password:'Long-Password-123'};assert.equal((await request('POST','/api/auth/register',null,b)).status,201);return request('POST','/api/auth/login',null,b);};
 try{await start();const a=await account('FinalAlice'),b=await account('FinalBob');const room=(await request('POST','/api/rooms',a.token,{name:'Final room',capacity:3})).room;
  for(let i=1;i<=105;i++)await store.social.roomNotice([a.profile.id],room.id,i,'room_ready');await store.social.roomNotice([b.profile.id],room.id,106,'room_ready');
  const get=t=>request('GET','/api/social/notifications',t),read=(t,body)=>request('POST','/api/social/notifications/read',t,body);
  let n=await get(a.token);assert.equal(n.notifications.length,100);assert.equal(n.unreadCount,105);assert.equal((await read(a.token,{id:''})).status,400);assert.equal((await get(a.token)).unreadCount,105);
  assert.equal((await read(null,{})).status,401);assert.equal((await read(a.token,{})).ok,true);assert.equal((await read(a.token,{})).ok,true);n=await get(a.token);assert.equal(n.unreadCount,0);assert.equal(n.notifications.length,100);assert.ok(n.notifications.every(x=>x.read));assert.equal((await get(b.token)).unreadCount,1);
  await app.close();app=null;await start();assert.equal((await get(a.token)).unreadCount,0);await store.social.roomNotice([a.profile.id],room.id,107,'room_ready');assert.equal((await get(a.token)).unreadCount,1);
 }finally{if(app)await app.close();rmSync(dir,{recursive:true,force:true});}
});
