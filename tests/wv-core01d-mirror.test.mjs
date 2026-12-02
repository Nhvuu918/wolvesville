import {advanceConfirmedNight,confirmRemainingNight} from './normal-night-confirmation.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {withKernel} from '../dist/backend/src/game/archive.js';
import {SqliteMultiplayerStore} from '../dist/backend/src/multiplayer/sqlite-store.js';
import {createMultiplayerServer} from '../dist/backend/src/multiplayer/server.js';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function wait(f){for(let i=0;i<300;i++){const x=f();if(x)return x;await sleep(10);}throw Error('WebSocket event missing');}
const ok=(r,status=200)=>{assert.equal(r.status,status,JSON.stringify(r));return r;};
const command=(skillId,targetIds)=>({skillId,targetIds,actionId:randomUUID(),idempotencyKey:randomUUID()});
const ballot=targetId=>({targetId,ballotId:randomUUID(),idempotencyKey:randomUUID()});
async function harness(work){
 const dir=mkdtempSync(join(tmpdir(),'wv-normal-')),file=join(dir,'lobby.sqlite');let app,base,sockets=[];
 const oldDev=process.env.WV_MIRROR_DEV_NORMAL;process.env.WV_MIRROR_DEV_NORMAL='1';const oldFull50=process.env.WV_FULL50_QA;delete process.env.WV_FULL50_QA;const old=process.env.WV_ARCHIVED_RULE_REGRESSION,oldCult=process.env.WV_RC01_LIFE02_QA;delete process.env.WV_ARCHIVED_RULE_REGRESSION;delete process.env.WV_RC01_LIFE02_QA;
 async function start(){app=createMultiplayerServer(new SqliteMultiplayerStore(file),{officialRuleTestMode:false,integrationTestMode:false});base=`http://127.0.0.1:${await app.start()}`;}
 async function api(method,path,body,user){const res=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(user?{Authorization:'Bearer '+user.token}:{})},body:body===undefined?undefined:JSON.stringify(body)});return {status:res.status,...await res.json()};}
 async function account(name){const credentials={username:'normal_'+randomUUID().replaceAll('-','').slice(0,16),password:'NormalTestSecure_321',displayName:name};ok(await api('POST','/api/auth/register',credentials),201);return ok(await api('POST','/api/auth/login',credentials));}
 async function socket(user,room){const ws=new WebSocket(base.replace('http','ws')+'/ws'),messages=[];sockets.push(ws);ws.addEventListener('message',e=>messages.push(JSON.parse(e.data)));await wait(()=>messages.find(m=>m.type==='connected'));ws.send(JSON.stringify({type:'auth',token:user.token}));await wait(()=>messages.find(m=>m.type==='auth.ok'));if(room){ws.send(JSON.stringify({type:'subscribe',roomId:room}));await wait(()=>messages.find(m=>m.type==='room.snapshot'));}return {ws,messages,subscribe:async(gameId)=>{ws.send(JSON.stringify({type:'game.subscribe',gameId}));return wait(()=>messages.find(m=>m.type==='game.snapshot'&&m.game.gameId===gameId));}};}
 async function restart(){for(const s of sockets)s.close();sockets=[];await app.close();app=undefined;await start();}
 try{await start();await work({api,account,socket,restart,file});}finally{for(const s of sockets)s.close();await app?.close();if(old===undefined)delete process.env.WV_ARCHIVED_RULE_REGRESSION;else process.env.WV_ARCHIVED_RULE_REGRESSION=old;if(oldCult===undefined)delete process.env.WV_RC01_LIFE02_QA;else process.env.WV_RC01_LIFE02_QA=oldCult;if(oldFull50===undefined)delete process.env.WV_FULL50_QA;else process.env.WV_FULL50_QA=oldFull50;if(oldDev===undefined)delete process.env.WV_MIRROR_DEV_NORMAL;else process.env.WV_MIRROR_DEV_NORMAL=oldDev;rmSync(dir,{recursive:true,force:true});}
}

import {mirrorDevelopmentComposition,mirrorDevelopmentKey,listMirrorDevelopmentCompositions} from '../dist/backend/src/official/mirror-investigation.js';
import {listNormalDecks,validateNormalComposition,normalDeck} from '../dist/backend/src/game/normal-decks.js';
const self=async(c,u)=>(await c.view(u)).players.find(p=>p.self).self;
async function startNormal(h,roles){
 const users=await Promise.all(roles.map((_,i)=>h.account('Dev '+i))),host=users[0],id=u=>u.profile.id;
 const room=ok(await h.api('POST','/api/rooms',{name:'Development normal',capacity:roles.length},host),201).room.id,rp='/api/rooms/'+room;
 for(const u of users.slice(1))ok(await h.api('POST',rp+'/join',{},u));
 const sockets=await Promise.all(users.map(u=>h.socket(u,room)));ok(await h.api('POST',rp+'/lock',{},host));
 const deck=mirrorDevelopmentKey(roles);ok(await h.api('POST',rp+'/configure',{deck},host));
 const start={mode:'NORMAL_GAMEPLAY',rulePack:'OFFICIAL_ROLE_INSPECTION_V1',characterIds:roles,idempotencyKey:randomUUID()};
 assert.equal((await h.api('POST',rp+'/games/start',start,host)).status,409);
 for(const u of users)ok(await h.api('POST',rp+'/ready',{ready:true,expectedRevision:ok(await h.api('GET',rp,undefined,u)).room.revision},u));
 assert.equal((await h.api('POST',rp+'/games/start',{...start,life02Composition:true},host)).status,409);
 const game=ok(await h.api('POST',rp+'/games/start',start,host),201).game,path='/api/games/'+game.gameId;
 const view=async u=>ok(await h.api('GET',path,undefined,u)).game,post=(suffix,body={},u=host)=>h.api('POST',path+'/'+suffix,body,u),byRole={};
 for(const u of users){const v=await view(u);assert.equal(v.mode,'NORMAL_GAMEPLAY');assert.equal(v.developmentScope,'MIRROR-1-SINGLE-DEFENSE');assert.equal(v.canQaAdvanceDay,false);assert(v.players.every(p=>p.playerId===id(u)?!!p.self:!p.self));byRole[v.players.find(p=>p.self).self.currentCharacterId]=u;}
 await Promise.all(sockets.map(s=>s.subscribe(game.gameId)));
 const act=async(u,skill,ts)=>{const c=command(skill,ts.map(id));ok(await post('actions',c,u));assert.equal(ok(await post('actions',c,u)).action.duplicate,true);};
 const advance=()=>advanceConfirmedNight(users,view,post,host);
 const day=async(target,voter)=>{ok(await post('voting-open'));if(target)ok(await post('votes',{...ballot(id(target)),expectedRevision:(await view(voter)).revision},voter));ok(await post('voting-close'));};
 const events=async u=>ok(await h.api('GET',path+'/events',undefined,u)).events;
 const replay=async()=>{for(const u of users){const r=ok(await h.api('GET',path+'/replay',undefined,u)).replay;assert.equal(r.verified,true);assert.equal(r.roleAssignmentsVerified,true);}};
 return {users,host,id,room,game,path,view,post,byRole,act,advance,day,events,replay};
}

test('CORE01D mirror admission: default off, canonical key, no overlapping defense, production blocked',()=>{
 const old=process.env.WV_MIRROR_DEV_NORMAL,env=process.env.NODE_ENV,archived=process.env.WV_ARCHIVED_RULE_REGRESSION;
 try{delete process.env.WV_MIRROR_DEV_NORMAL;delete process.env.WV_ARCHIVED_RULE_REGRESSION;assert.equal(validateNormalComposition([9,25,35,74]).code,'DEV_SCOPE_DISABLED');process.env.WV_MIRROR_DEV_NORMAL='1';delete process.env.NODE_ENV;
 assert.equal(listMirrorDevelopmentCompositions().length,3);
 for(const {characterIds, key} of listMirrorDevelopmentCompositions()){assert.equal(validateNormalComposition([...characterIds].reverse()).deck.key,key);assert.deepEqual(normalDeck(key),characterIds);}
 for(const ids of [[9,25,31,35,74],[1,25,35],[25,35,75],[9,35,74]])assert.equal(validateNormalComposition(ids).ok,false);
 for(const key of ['dev-mirror:35,25,9','dev-mirror:09,25,35','dev-mirror:9,25,25,35'])assert.equal(normalDeck(key),undefined);
 process.env.NODE_ENV='production';assert.equal(listMirrorDevelopmentCompositions().length,0);assert.equal(validateNormalComposition([9,25,35,74]).ok,false);
 delete process.env.NODE_ENV;process.env.WV_ARCHIVED_RULE_REGRESSION='1';assert.equal(listMirrorDevelopmentCompositions().length,0);
 }finally{for(const [k,v] of [['WV_MIRROR_DEV_NORMAL',old],['NODE_ENV',env],['WV_ARCHIVED_RULE_REGRESSION',archived]]){if(v===undefined)delete process.env[k];else process.env[k]=v;}}
});
for(const defense of [9,31])for(const side of ['village','wolf'])test(`CORE01D 3-seat mirror + ${defense}, ${side}`,()=>harness(async h=>{
 const c=await startNormal(h,[defense,25,35].sort((a,b)=>a-b)),w=c.byRole[35],a=c.byRole[25],d=c.byRole[defense];
 const skill=defense===9?'official.9.snow-protection':'official.31.guard';
 await c.act(d,skill,[a]);await c.act(w,'official.35.pack-bite',[a]);await c.act(a,'official.25.inspect-role',[w]);await c.advance();assert.equal((await self(c,a)).life,'ALIVE');assert.equal((await c.events(a)).filter(e=>e.eventType==='SEER_AURA_OBSERVED').at(-1).payload.verdict,'Ác');assert(!(await c.events(w)).some(e=>e.eventType==='SEER_AURA_OBSERVED'));
 await c.day();await c.act(w,'official.35.pack-bite',[d]);if(side==='village'){await c.act(d,skill,[d]);await c.advance();assert.equal((await self(c,d)).life,'ALIVE');await c.day(w,a);}else{await c.advance();}
 const final=await c.view(a);assert.equal(final.completed,true);assert.deepEqual(new Set(final.winnerIds),new Set((side==='village'?[d,a]:[w]).map(c.id)));await c.replay();delete process.env.WV_MIRROR_DEV_NORMAL;await h.restart();assert.equal((await c.view(a)).completed,true);await c.replay();
}));
for(const side of ['village','wolf'])test(`CORE01D snow mirror + dual seer, ${side}`,()=>harness(async h=>{
 const c=await startNormal(h,[9,25,35,74]),w=c.byRole[35],a=c.byRole[25],n=c.byRole[9],m=c.byRole[74];
 const aura=async()=>(await c.events(a)).filter(e=>e.eventType==='SEER_AURA_OBSERVED').at(-1)?.payload.verdict;
 // Night 1: a legitimate kill provides reflected aura, exact inspection is not aura scan.
 await c.act(n,'official.9.snow-protection',[a]);await c.act(m,'official.74.inspect-role',[w]);await c.act(w,'official.35.pack-bite',[m]);await c.advance();assert.equal((await self(c,m)).life,'DEAD_FINAL');assert((await c.events(m)).some(e=>e.eventType==='ROLE_OBSERVED'&&e.payload.characterId===35));await c.day();
 // Night 2: shield from night 1 absorbs the bite, reflection still from last real victim.
 await c.act(w,'official.35.pack-bite',[a]);await c.act(a,'official.25.inspect-role',[w]);await c.advance();assert.equal((await self(c,a)).life,'ALIVE');assert.equal(await aura(),'Thiện');await c.replay();await h.restart();await c.day();
 // Night 3: consumed/expired shield cannot absorb another attack; second aura scan reveals real aura.
 await c.act(a,'official.25.inspect-role',[w]);if(side==='wolf')await c.act(w,'official.35.pack-bite',[a]);await c.advance();assert.equal(await aura(),'Ác');assert(!(await c.events(w)).some(e=>e.eventType==='SEER_AURA_OBSERVED'||e.eventType==='ROLE_OBSERVED'));
 if(side==='village')await c.day(w,a);else assert.equal((await self(c,a)).life,'DEAD_FINAL');const final=await c.view(n);assert.equal(final.completed,true);assert.deepEqual(new Set(final.winnerIds),new Set((side==='village'?[a,n,m]:[w]).map(c.id)));
 for(const u of c.users){assert(!JSON.stringify(await c.view(u)).includes('S26_MIRROR_'));assert(!JSON.stringify(await c.events(u)).includes('S26_MIRROR_'));}
 await c.replay();delete process.env.WV_MIRROR_DEV_NORMAL;await h.restart();assert.equal((await c.view(n)).completed,true);await c.replay();
 for(const u of c.users){assert.equal(ok(await h.api('GET','/api/social/career',undefined,u)).career.matches,0);assert.equal(ok(await h.api('GET','/api/social/career?scope=DEVELOPMENT',undefined,u)).career.matches,1);assert.equal(ok(await h.api('GET','/api/social/progression',undefined,u)).progression.totalXp,0);}

}));
