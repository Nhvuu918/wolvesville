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
async function harness(work,storeFactory){
 const dir=mkdtempSync(join(tmpdir(),'wv-normal-')),file=join(dir,'lobby.sqlite');let app,base,sockets=[];
 const oldDev=process.env.WV_NATIVE_DEV_NORMAL;process.env.WV_NATIVE_DEV_NORMAL='1';const oldFull50=process.env.WV_FULL50_QA;delete process.env.WV_FULL50_QA;const old=process.env.WV_ARCHIVED_RULE_REGRESSION,oldCult=process.env.WV_RC01_LIFE02_QA;delete process.env.WV_ARCHIVED_RULE_REGRESSION;delete process.env.WV_RC01_LIFE02_QA;
 async function start(){app=createMultiplayerServer(storeFactory?await storeFactory():new SqliteMultiplayerStore(file),{officialRuleTestMode:false,integrationTestMode:false,publicOrdinaryVote:true});base=`http://127.0.0.1:${await app.start()}`;}
 async function api(method,path,body,user){const res=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(user?{Authorization:'Bearer '+user.token}:{})},body:body===undefined?undefined:JSON.stringify(body)});return {status:res.status,...await res.json()};}
 async function account(name){const credentials={username:'normal_'+randomUUID().replaceAll('-','').slice(0,16),password:'NormalTestSecure_321',displayName:name};ok(await api('POST','/api/auth/register',credentials),201);return ok(await api('POST','/api/auth/login',credentials));}
 async function socket(user,room){const ws=new WebSocket(base.replace('http','ws')+'/ws'),messages=[];sockets.push(ws);ws.addEventListener('message',e=>messages.push(JSON.parse(e.data)));await wait(()=>messages.find(m=>m.type==='connected'));ws.send(JSON.stringify({type:'auth',token:user.token}));await wait(()=>messages.find(m=>m.type==='auth.ok'));if(room){ws.send(JSON.stringify({type:'subscribe',roomId:room}));await wait(()=>messages.find(m=>m.type==='room.snapshot'));}return {ws,messages,subscribe:async(gameId)=>{ws.send(JSON.stringify({type:'game.subscribe',gameId}));return wait(()=>messages.find(m=>m.type==='game.snapshot'&&m.game.gameId===gameId));}};}
 async function restart(){for(const s of sockets)s.close();sockets=[];await app.close();app=undefined;await start();}
 try{await start();await work({api,account,socket,restart,file});}finally{for(const s of sockets)s.close();await app?.close();if(old===undefined)delete process.env.WV_ARCHIVED_RULE_REGRESSION;else process.env.WV_ARCHIVED_RULE_REGRESSION=old;if(oldCult===undefined)delete process.env.WV_RC01_LIFE02_QA;else process.env.WV_RC01_LIFE02_QA=oldCult;if(oldFull50===undefined)delete process.env.WV_FULL50_QA;else process.env.WV_FULL50_QA=oldFull50;if(oldDev===undefined)delete process.env.WV_NATIVE_DEV_NORMAL;else process.env.WV_NATIVE_DEV_NORMAL=oldDev;rmSync(dir,{recursive:true,force:true});}
}

import {nativeDevelopmentComposition,nativeDevelopmentKey,listNativeDevelopmentCompositions} from '../dist/backend/src/official/native-development.js';
import {listNormalDecks,normalDeck,validateNormalComposition} from '../dist/backend/src/game/normal-decks.js';
const self=async(c,u)=>(await c.view(u)).players.find(p=>p.self).self;
async function startNormal(h,roles,releaseVersion){
 const users=await Promise.all(roles.map((_,i)=>h.account('Dev '+i))),host=users[0],id=u=>u.profile.id;
 const room=ok(await h.api('POST','/api/rooms',{name:'Development normal',capacity:roles.length},host),201).room.id,rp='/api/rooms/'+room;
 for(const u of users.slice(1))ok(await h.api('POST',rp+'/join',{},u));
 const sockets=await Promise.all(users.map(u=>h.socket(u,room)));ok(await h.api('POST',rp+'/lock',{},host));
 const deck=nativeDevelopmentKey(roles);ok(await h.api('POST',rp+'/configure',{characterIds:[...roles].reverse(),expectedRevision:ok(await h.api("GET",rp,undefined,host)).room.revision},host));
 const start={mode:'NORMAL_GAMEPLAY',rulePack:'OFFICIAL_ROLE_INSPECTION_V1',characterIds:roles,idempotencyKey:randomUUID()};
 assert.equal((await h.api('POST',rp+'/games/start',start,host)).status,409);
 for(const u of users)ok(await h.api('POST',rp+'/ready',{ready:true,expectedRevision:ok(await h.api('GET',rp,undefined,u)).room.revision},u));
 assert.equal((await h.api('POST',rp+'/games/start',{...start,life02Composition:true},host)).status,409);
 const game=ok(await h.api('POST',rp+'/games/start',start,host),201).game,path='/api/games/'+game.gameId;
 const view=async u=>ok(await h.api('GET',path,undefined,u)).game,post=(suffix,body={},u=host)=>h.api('POST',path+'/'+suffix,body,u),byRole={};
 for(const u of users){const v=await view(u);assert.equal(v.mode,'NORMAL_GAMEPLAY');assert.equal(v.developmentScope,releaseVersion?undefined:'NATIVE-1-CLOSED-DOMAINS');assert.equal(v.releaseVersion,releaseVersion);assert.equal(v.canQaAdvanceDay,false);assert(v.players.every(p=>p.playerId===id(u)?!!p.self:!p.self));byRole[v.players.find(p=>p.self).self.currentCharacterId]=u;}
 await Promise.all(sockets.map(s=>s.subscribe(game.gameId)));
 const act=async(u,skill,ts)=>{const c=command(skill,ts.map(id));ok(await post('actions',c,u));assert.equal(ok(await post('actions',c,u)).action.duplicate,true);};
 const advance=()=>advanceConfirmedNight(users,view,post,host);
 const day=async(target,voter)=>{ok(await post('voting-open'));if(target)ok(await post('votes',{...ballot(id(target)),expectedRevision:(await view(voter)).revision},voter));ok(await post('voting-close'));};
 const events=async u=>ok(await h.api('GET',path+'/events',undefined,u)).events;
 const replay=async()=>{for(const u of users){const r=ok(await h.api('GET',path+'/replay',undefined,u)).replay;assert.equal(r.verified,true);assert.equal(r.roleAssignmentsVerified,true);}};
 return {users,host,id,room,game,path,view,post,byRole,act,advance,day,events,replay};
}
import {S13_SKILLS} from '../dist/backend/src/official/s13-mechanics.js';
async function proof(c,h,winners){const v=await c.view(c.host);assert.equal(v.completed,true);assert.deepEqual(new Set(v.winnerIds),new Set(winners.map(c.id)));await c.replay();await h.restart();assert.deepEqual((await c.view(c.host)).winnerIds,v.winnerIds);delete process.env.WV_NATIVE_DEV_NORMAL;await c.replay();for(const u of c.users){assert.equal(ok(await h.api("GET","/api/social/career",undefined,u)).career.matches,0);assert.equal(ok(await h.api("GET","/api/social/career?scope=DEVELOPMENT",undefined,u)).career.matches,1);assert.equal(ok(await h.api("GET","/api/social/progression",undefined,u)).progression.totalXp,0);}}
test('CORE01M medium revives third faction Jester; actual hanging wins',()=>harness(async h=>{
 const c=await startNormal(h,[8,25,26,28]),k=c.byRole[8],a=c.byRole[25],m=c.byRole[26],j=c.byRole[28];
 assert.equal((await c.view(m)).nightConfirmation.canConfirm,false);
 await c.act(k,'official.8.night-kill',[j]);await c.advance();assert.equal((await self(c,j)).life,'DEAD_FINAL');await c.day();assert.equal((await c.view(m)).nightConfirmation.canConfirm,true);
 await c.act(m,'official.26.revive',[j]);await h.restart();await c.advance();assert.equal((await self(c,j)).life,'ALIVE');assert.equal((await self(c,j)).currentFaction,'phe3');
 for(const u of c.users){assert.deepEqual((await c.events(u)).filter(e=>e.eventType==='PLAYER_REVIVED').map(e=>e.payload),[{playerId:c.id(j)}]);assert(!(await c.events(u)).some(e=>e.eventType==='REVIVAL_SCHEDULED'));}
 await c.day(j,a);await proof(c,h,[j]);
}));
test('CORE01M secret soul revival and two bullets, mage shield, privacy',()=>harness(async h=>{
 const c=await startNormal(h,[8,23,25,36]),k=c.byRole[8],s=c.byRole[23],a=c.byRole[25],m=c.byRole[36];
 await c.act(m,'official.36.fireball',[s]);await c.advance();assert.equal((await self(c,s)).life,'PENDING_REVIVAL');await c.day();assert.equal((await self(c,s)).life,'ALIVE');
 for(const u of [k,a,m]){assert((await c.view(u)).players.find(p=>p.playerId===c.id(s)).publicReportedDead);assert(!(await c.events(u)).some(e=>e.eventType==='SOUL_SECRET_REVIVED'));}
 await c.act(m,'official.36.shield',[k]);await c.act(s,'official.23.shoot',[k]);await h.restart();await c.advance();assert.equal((await self(c,k)).life,'ALIVE');await c.day();await c.act(s,'official.23.shoot',[k]);await c.advance();await proof(c,h,[s,a,m]);
}));
test('CORE01M stone protects Jester once, actual hanging earns co-win',()=>harness(async h=>{
 const c=await startNormal(h,[25,28,55]),a=c.byRole[25],j=c.byRole[28],w=c.byRole[55];await c.act(w,S13_SKILLS.stoneProtection,[j]);await c.advance();await c.day(j,a);assert.equal((await self(c,j)).life,'ALIVE');assert.equal((await c.view(a)).completed,false);assert.equal((await c.view(w)).capabilities.find(x=>x.skillId===S13_SKILLS.stoneProtection).available,false);await c.advance();await c.day(j,a);await proof(c,h,[j,w]);
}));
test('CORE01M Knight hanging immunity while wolf lives, then sole survivor',()=>harness(async h=>{
 const c=await startNormal(h,[8,25,55]),k=c.byRole[8],a=c.byRole[25],w=c.byRole[55];await c.advance();await c.day(k,a);assert.equal((await self(c,k)).life,'ALIVE');await c.advance();await c.day(w,a);assert.equal((await self(c,w)).life,'DEAD_FINAL');await c.act(k,'official.8.night-kill',[a]);await c.advance();await proof(c,h,[k]);
}));
test('CORE01M swap changes actual hanging victim and only actual hanging wins',()=>harness(async h=>{
 const c=await startNormal(h,[25,28,37]),a=c.byRole[25],j=c.byRole[28],w=c.byRole[37];await c.act(w,S13_SKILLS.swap,[j,a]);await c.act(a,'official.25.inspect-role',[j]);await c.advance();await c.day(a,w);assert.equal((await self(c,j)).life,'DEAD_FINAL');await proof(c,h,[j]);
}));
test('CORE01N flag redirects a lethal attack to Knight, village victory',()=>harness(async h=>{
 const c=await startNormal(h,[8,25,63]),k=c.byRole[8],a=c.byRole[25],f=c.byRole[63];
 assert.equal((await c.view(f)).capabilities.find(x=>x.skillId===S13_SKILLS.flagRedirect).available,false);
 await c.advance();await c.day();await c.act(f,S13_SKILLS.flagRedirect,[a,k]);await c.act(k,'official.8.night-kill',[a]);await c.advance();
 assert.equal((await self(c,a)).life,'ALIVE');assert.equal((await self(c,k)).life,'DEAD_FINAL');await proof(c,h,[a,f]);
}));
test('CORE01N flag no-hit free, successful redirect consumes resource, cooldown; Knight victory',()=>harness(async h=>{
 const c=await startNormal(h,[8,25,63,74]),k=c.byRole[8],a=c.byRole[25],f=c.byRole[63],m=c.byRole[74];
 await c.advance();await c.day();await c.act(f,S13_SKILLS.flagRedirect,[a,m]);await c.advance();await c.day();
 assert.equal((await c.view(f)).capabilities.find(x=>x.skillId===S13_SKILLS.flagRedirect).remainingUses,2);
 await c.act(f,S13_SKILLS.flagRedirect,[a,m]);await c.act(k,'official.8.night-kill',[a]);await h.restart();await c.advance();assert.equal((await self(c,m)).life,'DEAD_FINAL');assert.equal((await self(c,a)).life,'ALIVE');await c.day();
 assert.equal((await c.view(f)).capabilities.find(x=>x.skillId===S13_SKILLS.flagRedirect).available,false);
 await c.act(k,'official.8.night-kill',[f]);await c.advance();await c.day();await c.act(k,'official.8.night-kill',[a]);await c.advance();await proof(c,h,[k]);
}));
test('CORE01N flag is night-only; day hanging ignores redirect and continues normally',()=>harness(async h=>{
 const c=await startNormal(h,[8,25,63,74]),k=c.byRole[8],a=c.byRole[25],f=c.byRole[63],m=c.byRole[74];await c.advance();await c.day();await c.act(f,S13_SKILLS.flagRedirect,[a,m]);await c.advance();await c.day(a,m);assert.equal((await self(c,a)).life,'DEAD_FINAL');assert.equal((await self(c,m)).life,'ALIVE');await c.advance();await c.day(k,m);await proof(c,h,[a,f,m]);
}));
test('CORE01N dark Cupid secret link closes both deaths before solo victory',()=>harness(async h=>{
 const c=await startNormal(h,[15,25,74]),d=c.byRole[15],a=c.byRole[25],m=c.byRole[74];await c.act(d,S13_SKILLS.darkCupid,[a,m]);await c.advance();await c.day(a,m);assert.equal((await self(c,a)).life,'DEAD_FINAL');assert.equal((await self(c,m)).life,'DEAD_FINAL');await proof(c,h,[d]);
}));
test('CORE01N dark Cupid and Jester co-win only when Jester actually hanged',()=>harness(async h=>{
 const c=await startNormal(h,[15,25,28]),d=c.byRole[15],a=c.byRole[25],j=c.byRole[28];await c.act(d,S13_SKILLS.darkCupid,[a,j]);await c.advance();await c.day(j,a);await proof(c,h,[d,j]);
}));
test('CORE01N demon attacks distinct factions; night-killed Jester does not win',()=>harness(async h=>{
 const c=await startNormal(h,[25,28,58]),a=c.byRole[25],j=c.byRole[28],d=c.byRole[58];await c.act(d,S13_SKILLS.demon,[a,j]);await c.advance();assert.equal((await self(c,j)).life,'DEAD_FINAL');await proof(c,h,[d]);
}));
test('CORE01N swap dual inspection privacy, expiry, actual hanging',()=>harness(async h=>{
 const c=await startNormal(h,[25,28,37,74]),a=c.byRole[25],j=c.byRole[28],w=c.byRole[37],m=c.byRole[74];await c.act(w,S13_SKILLS.swap,[j,a]);await c.act(a,'official.25.inspect-role',[j]);await c.act(m,'official.74.inspect-role',[j]);await c.advance();
 assert.deepEqual((await c.events(a)).filter(e=>e.eventType==='SEER_AURA_OBSERVED').map(e=>e.payload.verdict),['Thiện']);assert.deepEqual((await c.events(m)).filter(e=>e.eventType==='ROLE_OBSERVED').map(e=>e.payload.characterId),[25]);assert(!(await c.events(w)).some(e=>['SEER_AURA_OBSERVED','ROLE_OBSERVED'].includes(e.eventType)));await c.day();await c.act(m,'official.74.inspect-role',[j]);await c.advance();assert.deepEqual((await c.events(m)).filter(e=>e.eventType==='ROLE_OBSERVED').map(e=>e.payload.characterId),[25,28]);await c.day(j,w);await proof(c,h,[j]);
}));
test('CORE01AA admission 110 DEV decks unique; production 16, malformed native keys rejected',()=>{
 const keys=['WV_NATIVE_DEV_NORMAL','WV_LIFE_MODULES_DEV_NORMAL','WV_MIRROR_DEV_NORMAL','WV_DEFENSE_DEV_NORMAL','NODE_ENV','WV_ARCHIVED_RULE_REGRESSION'],old=keys.map(k=>process.env[k]);try{for(const k of keys.slice(0,4))process.env[k]='1';delete process.env.NODE_ENV;delete process.env.WV_ARCHIVED_RULE_REGRESSION;const decks=listNormalDecks();assert.equal(decks.length,126);assert.equal(new Set(decks.map(d=>d.key )).size,126);assert.equal(new Set(decks.map(d=>[...d.characterIds].sort((a,b)=>a-b).join(',') )).size,126);assert.equal(listNativeDevelopmentCompositions().length,42);for(const d of decks.filter(x=>x.developmentScope)){assert.deepEqual(normalDeck(d.key),d.characterIds);assert.equal(validateNormalComposition([...d.characterIds].reverse()).deck.key,d.key);}assert.equal(normalDeck("dev-native:28,25,8,26"),undefined);assert.equal(normalDeck("dev-native:8,25,26,28,28"),undefined);assert(!nativeDevelopmentComposition([8,25,26,28,37]));assert(!nativeDevelopmentComposition([8,25,85]));process.env.NODE_ENV='production';assert.equal(listNormalDecks().length,16);for(const d of decks.filter(x=>x.developmentScope)){assert.equal(normalDeck(d.key),undefined);assert.equal(validateNormalComposition(d.characterIds).ok,false);}}finally{keys.forEach((k,i)=>old[i]===undefined?delete process.env[k]:process.env[k]=old[i]);}
});

test('CORE01O Hunter hanging follows Jester without awarding Jester victory',()=>harness(async h=>{
 const c=await startNormal(h,[8,28,88]),k=c.byRole[8],j=c.byRole[28],r=c.byRole[88];
 await c.act(r,S13_SKILLS.hunterMark,[j]);await c.advance();await h.restart();await c.day(r,k);assert.equal((await self(c,j)).life,'DEAD_FINAL');assert.equal((await self(c,r)).life,'DEAD_FINAL');assert(!(await c.events(k)).some(e=>e.eventType==='S14_DEATH_FOLLOW_AUDIT'));await proof(c,h,[k]);
}));
test('CORE01O Hunter mark does not trigger when Jester alone is hanged',()=>harness(async h=>{
 const c=await startNormal(h,[25,28,88]),a=c.byRole[25],j=c.byRole[28],r=c.byRole[88];await c.act(r,S13_SKILLS.hunterMark,[j]);await c.advance();await c.day(j,a);assert.equal((await self(c,r)).life,'ALIVE');await proof(c,h,[a,j,r]);
}));
test('CORE01O Hunter already-dead target is not eliminated twice',()=>harness(async h=>{
 const c=await startNormal(h,[8,25,28,88]),k=c.byRole[8],a=c.byRole[25],j=c.byRole[28],r=c.byRole[88];await c.act(r,S13_SKILLS.hunterMark,[j]);await c.act(k,'official.8.night-kill',[j]);await c.advance();await c.day(r,a);assert.equal((await c.events(a)).filter(e=>e.eventType==='PLAYER_ELIMINATED'&&e.payload.playerId===c.id(j)).length,1);await c.act(k,'official.8.night-kill',[a]);await c.advance();await proof(c,h,[k]);
}));
test('CORE01O Hunter secondary death intercepted by snow shield',()=>harness(async h=>{
 const c=await startNormal(h,[8,9,28,88]),k=c.byRole[8],s=c.byRole[9],j=c.byRole[28],r=c.byRole[88];await c.act(s,'official.9.snow-protection',[j]);await c.act(r,S13_SKILLS.hunterMark,[j]);await c.act(k,'official.8.night-kill',[r]);await c.advance();assert.equal((await self(c,j)).life,'ALIVE');assert.equal((await self(c,r)).life,'DEAD_FINAL');await c.day(j,s);await proof(c,h,[j]);
}));
test('CORE01O revenge after hanging with public mute; private choice and dead village teammate victory',()=>harness(async h=>{
 const c=await startNormal(h,[25,33,74,84]),a=c.byRole[25],w=c.byRole[33],m=c.byRole[74],s=c.byRole[84];await c.act(s,S13_SKILLS.silence,[w]);await c.advance();assert.equal((await c.view(w)).chat.canSend,false);await c.day(w,a);assert.equal((await c.view(a)).completed,false);assert((await c.view(w)).capabilities.some(x=>x.skillId==='official.33.hanging-revenge'&&x.available));await h.restart();await c.act(w,'official.33.hanging-revenge',[a]);await proof(c,h,[a,m,s]);
}));
test('CORE01O revenge wrong faction consumes choice without exposing alignment',()=>harness(async h=>{
 const c=await startNormal(h,[25,28,33,74]),a=c.byRole[25],j=c.byRole[28],w=c.byRole[33],m=c.byRole[74];await c.advance();await c.day(w,a);await c.act(w,'official.33.hanging-revenge',[j]);assert.equal((await self(c,j)).life,'ALIVE');assert.equal((await c.view(a)).completed,false);await c.advance();await c.day(j,a);await proof(c,h,[a,m,j]);
}));
test('CORE01O revenge and Hunter chain resolve before village victory',()=>harness(async h=>{
 const c=await startNormal(h,[25,33,74,88]),a=c.byRole[25],w=c.byRole[33],m=c.byRole[74],r=c.byRole[88];await c.act(r,S13_SKILLS.hunterMark,[a]);await c.advance();await c.day(w,m);await h.restart();await c.act(w,'official.33.hanging-revenge',[r]);assert.equal((await self(c,a)).life,'DEAD_FINAL');assert.equal((await self(c,r)).life,'DEAD_FINAL');await proof(c,h,[a,m,r]);
}));
test('CORE01O anonymous ballot contract, valid final ballot and hanging immunity',()=>harness(async h=>{
 const c=await startNormal(h,[19,25,28]),g=c.byRole[19],a=c.byRole[25],j=c.byRole[28];await c.act(g,S13_SKILLS.contractOffer,[j,a]);const invite=(await c.events(j)).find(e=>e.eventType==='S15_BREAK_BALLOT_OFFER');assert(invite);assert(!invite.actorId&&!invite.payload.sourceId);assert(!(await c.events(a)).some(e=>e.eventType==='S15_BREAK_BALLOT_OFFER'));await c.act(j,S13_SKILLS.contractAccept,[]);await h.restart();await c.advance();ok(await c.post('voting-open'));for(const [v,t] of [[g,j],[a,j],[j,a]])ok(await c.post('votes',{...ballot(c.id(t)),expectedRevision:(await c.view(v)).revision},v));ok(await c.post('voting-close'));assert.equal((await self(c,j)).life,'ALIVE');assert((await c.events(g)).some(e=>e.eventType==='S15_BREAK_BALLOT_SETTLED'&&e.payload.status==='FULFILLED'));await c.advance();await c.day(j,a);await proof(c,h,[j]);
}));
for(const rescue of [false,true])test(`CORE01O Exile alignment conversion and double bite; rescue=${rescue}`,()=>harness(async h=>{
 const c=await startNormal(h,rescue?[74,84,87,93,94]:[74,84,93,94]),a=c.byRole[74],s=c.byRole[84],x=c.byRole[93],e=c.byRole[94],p=c.byRole[87];await c.advance();await c.day(e,a);assert.equal((await self(c,x)).currentFaction,'soi');assert.equal((await self(c,x)).currentCharacterId,93);assert(!(await c.events(a)).some(v=>v.eventType==='S15_BREAK_ALIGNMENT_CHANGED'));await h.restart();await c.act(x,'official.93.pack-bite',[a,s]);await c.advance();if(rescue){assert.equal((await c.view(p)).phase,'WITCH_WINDOW');await c.act(p,'official.87.rescue',[a]);await c.advance();assert.equal((await self(c,a)).life,'ALIVE');assert.equal((await self(c,s)).life,'DEAD_FINAL');await c.day();await c.act(x,'official.93.pack-bite',[a,p]);await c.advance();await c.advance();}await proof(c,h,[x]);
}));

test('CORE01P blocks unverified multi-wolf compositions',()=>{
 const old=process.env.WV_NATIVE_DEV_NORMAL;process.env.WV_NATIVE_DEV_NORMAL='1';try{for(const ids of [[25,28,74,79],[25,48,75,79],[25,35,48],[8,25,68]]){assert.equal(validateNormalComposition(ids).ok,false);assert.equal(normalDeck(nativeDevelopmentKey(ids)),undefined);}}finally{if(old===undefined)delete process.env.WV_NATIVE_DEV_NORMAL;else process.env.WV_NATIVE_DEV_NORMAL=old;}
});
for(const roles of [[8,28,74],[8,9,28],[8,9,28,74],[8,25,28,74],[8,9,25,28,74],[8,25,28],[8,9,25,28]])test(`CORE01P S12 ${roles.join(',')} actual hanging vs night attack, closed match`,()=>harness(async h=>{
 const c=await startNormal(h,roles),k=c.byRole[8],j=c.byRole[28],v=c.byRole[25]??c.byRole[74]??c.byRole[9];
 if(c.byRole[9])await c.act(c.byRole[9],'official.9.snow-protection',[j]);
 if(c.byRole[25])await c.act(c.byRole[25],'official.25.inspect-role',[k]);
 if(c.byRole[74])await c.act(c.byRole[74],'official.74.inspect-role',[k]);
 if(c.byRole[9])await c.act(k,'official.8.night-kill',[j]);
 await c.advance();assert.equal((await self(c,j)).life,'ALIVE');assert.equal((await c.view(v)).completed,false);await h.restart();await c.day(j,v);await proof(c,h,[j]);
}));

for(const roles of [[8,28,74],[8,9,28],[8,9,28,74],[8,25,28,74],[8,9,25,28,74],[8,25,28],[8,9,25,28]])test(`CORE01P S12 ${roles.join(',')} night-killed Jester does not win, village wins`,()=>harness(async h=>{
 const c=await startNormal(h,roles),k=c.byRole[8],j=c.byRole[28],villagers=roles.filter(r=>r!==8&&r!==28).map(r=>c.byRole[r]);
 await c.act(k,'official.8.night-kill',[j]);await c.advance();assert.equal((await self(c,j)).life,'DEAD_FINAL');assert.equal((await c.view(villagers[0])).completed,false);await h.restart();await c.day(k,villagers[0]);await proof(c,h,villagers);
}));

const PEACE='official.79.cancel-vote-reveal',PEACE_BITE='official.79.pack-bite';
test('CORE01Q Peace cancellation precedes hanging; private reveal, restart, once per game; wolf bite wins',()=>harness(async h=>{
 const c=await startNormal(h,[25,74,79]),a=c.byRole[25],m=c.byRole[74],w=c.byRole[79];
 assert((await c.view(w)).capabilities.some(x=>x.skillId===PEACE_BITE&&x.available));
 assert.equal((await c.view(w)).nightConfirmation.canConfirm,true);
 assert.equal((await c.post('actions',command(PEACE_BITE,[c.id(a),c.id(m)]),w)).status,409);
 await c.act(a,'official.25.inspect-role',[w]);await c.act(m,'official.74.inspect-role',[w]);await c.advance();
 await c.post('voting-open');ok(await c.post('votes',{...ballot(c.id(w)),expectedRevision:(await c.view(a)).revision},a));
 await c.act(w,PEACE,[m]);await h.restart();
 const v=await c.view(c.host);assert.equal((await c.post('voting-close',{expectedRevision:v.revision-1})).status,409);
 const nonHost=c.users.find(u=>c.id(u)!==c.id(c.host));assert.equal((await c.post('voting-close',{},nonHost)).status,403);
 ok(await c.post('voting-close',{expectedRevision:v.revision}));assert.equal((await c.view(a)).phase,'NIGHT_COLLECT');assert.equal((await self(c,w)).life,'ALIVE');
 for(const u of c.users){const ev=await c.events(u);assert.equal(ev.filter(x=>x.eventType==='VOTING_CANCELLED').length,1);assert.equal(ev.filter(x=>x.eventType==='ROLE_OBSERVED'&&x.payload.skillId===PEACE).length,u===w?1:0);assert(!ev.some(x=>x.eventType==='PLAYER_ELIMINATED'));}
 assert.equal((await c.view(w)).capabilities.find(x=>x.skillId===PEACE).remainingUses,0);
 await c.act(w,PEACE_BITE,[a]);await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');await proof(c,h,[w]);
}));
test('CORE01Q Peace ordinary vote kills wolf; village wins and unused skill stays unused',()=>harness(async h=>{
 const c=await startNormal(h,[25,74,79]),a=c.byRole[25],m=c.byRole[74],w=c.byRole[79];
 await c.advance();await c.day(w,a);assert.equal((await self(c,w)).life,'DEAD_FINAL');await proof(c,h,[a,m]);
}));
test('CORE01Q Peace once-per-match survives another day and no stale close',()=>harness(async h=>{
 const c=await startNormal(h,[25,74,79]),a=c.byRole[25],m=c.byRole[74],w=c.byRole[79];await c.advance();ok(await c.post('voting-open'));await c.act(w,PEACE,[a]);ok(await c.post('voting-close'));await c.advance();ok(await c.post('voting-open'));const v=await c.view(w);assert.equal(v.capabilities.find(x=>x.skillId===PEACE).available,false);assert((await c.post('actions',command(PEACE,[c.id(m)]),w)).status>=400);ok(await c.post('votes',ballot(c.id(w)),a));ok(await c.post('voting-close'));await proof(c,h,[a,m]);
}));

const NIGHTMARE='official.76.nightmare',NIGHTMARE_BITE='official.76.pack-bite';
for(const roles of [[25,74,76],[5,25,76]])test(`CORE01Q Nightmare ${roles.join(',')}: lock queued skill, two uses, private result, then wolf victory`,()=>harness(async h=>{
 const c=await startNormal(h,roles),a=c.byRole[25],w=c.byRole[76],other=c.byRole[74]??c.byRole[5],skill=c.byRole[74]?'official.74.inspect-role':'official.5.weigh-soul';
 assert((await c.view(w)).capabilities.some(x=>x.skillId===NIGHTMARE_BITE&&x.available));
 for(let i=0;i<2;i++){
  await c.act(other,skill,[w]);await c.act(w,NIGHTMARE,[other]);await c.act(a,'official.25.inspect-role',[w]);if(i===0)await h.restart();await c.advance();
  const ev=await c.events(other);assert(!ev.some(x=>['ROLE_OBSERVED','SOUL_JUDGMENT_OBSERVED'].includes(x.eventType)));assert.equal(ev.filter(x=>x.eventType==='SKILL_LOCK_NOTICE').length,i+1);
  assert(!(await c.events(a)).some(x=>x.eventType==='SKILL_LOCK_NOTICE'));assert.equal((await c.view(w)).capabilities.find(x=>x.skillId===NIGHTMARE).remainingUses,1-i);await c.day();
 }
 assert.equal((await c.view(w)).capabilities.find(x=>x.skillId===NIGHTMARE).available,false);assert((await c.post('actions',command(NIGHTMARE,[c.id(other)]),w)).status>=400);
 await c.act(other,skill,[w]);await c.act(w,NIGHTMARE_BITE,[a]);await c.advance();assert((await c.events(other)).some(x=>['ROLE_OBSERVED','SOUL_JUDGMENT_OBSERVED'].includes(x.eventType)));await proof(c,h,[w]);
}));
for(const roles of [[25,74,76],[5,25,76]])test(`CORE01Q Nightmare ${roles.join(',')}: day vote after lock yields village victory`,()=>harness(async h=>{
 const c=await startNormal(h,roles),w=c.byRole[76],a=c.byRole[25],other=c.byRole[74]??c.byRole[5];await c.act(w,NIGHTMARE,[a]);await c.advance();await c.day(w,other);await proof(c,h,[a,other]);
}));

// CORE-01R: maintenance priority 6 versus nightmare priority 9, source #11/VH41.
test('CORE01R maintenance resists nightmare regardless of arrival order; next night lock returns',()=>harness(async h=>{
 const c=await startNormal(h,[11,25,76]),m=c.byRole[11],a=c.byRole[25],w=c.byRole[76];
 await c.act(a,'official.25.inspect-role',[w]);await c.act(w,NIGHTMARE,[a]);await c.act(m,S13_SKILLS.maintenance,[a]);await h.restart();await c.advance();
 assert((await c.events(a)).some(x=>x.eventType==='SEER_AURA_OBSERVED'||x.eventType==='ROLE_OBSERVED'));assert(!(await c.events(a)).some(x=>x.eventType==='SKILL_LOCK_NOTICE'));assert(!(await c.events(w)).some(x=>x.eventType==='OFFICIAL_NIGHTMARE_RESISTED'));assert.equal((await c.view(w)).capabilities.find(x=>x.skillId===NIGHTMARE).remainingUses,1);
 await c.day();await c.act(a,'official.25.inspect-role',[w]);await c.act(w,NIGHTMARE,[a]);await c.advance();assert.equal((await c.events(a)).filter(x=>x.eventType==='SKILL_LOCK_NOTICE').length,1);assert.equal((await c.view(w)).capabilities.find(x=>x.skillId===NIGHTMARE).remainingUses,0);await c.day(w,m);await proof(c,h,[m,a]);
}));
test('CORE01R maintenance is not damage protection; ordinary bite ends match',()=>harness(async h=>{
 const c=await startNormal(h,[11,25,76]),m=c.byRole[11],a=c.byRole[25],w=c.byRole[76];await c.act(m,S13_SKILLS.maintenance,[a]);await c.act(w,NIGHTMARE_BITE,[a]);await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');await proof(c,h,[w]);
}));
test('CORE01R Peace cancels Jester hanging then actual hanging awards simultaneous wins',()=>harness(async h=>{
 const c=await startNormal(h,[25,28,79]),a=c.byRole[25],j=c.byRole[28],w=c.byRole[79];await c.advance();ok(await c.post('voting-open'));ok(await c.post('votes',ballot(c.id(j)),a));await c.act(w,PEACE,[j]);await h.restart();ok(await c.post('voting-close'));assert.equal((await self(c,j)).life,'ALIVE');assert.equal((await c.view(a)).completed,false);assert(!(await c.events(j)).some(x=>x.eventType==='ROLE_OBSERVED'));await c.advance();await c.day(j,a);await proof(c,h,[j,w]);
}));
test('CORE01R Peace wolf can bite Jester but no Jester victory',()=>harness(async h=>{
 const c=await startNormal(h,[25,28,79]),a=c.byRole[25],j=c.byRole[28],w=c.byRole[79];await c.act(w,PEACE_BITE,[j]);await c.advance();assert.equal((await self(c,j)).life,'DEAD_FINAL');await proof(c,h,[w]);
}));
test('CORE01R Peace wolf hanged with Jester alive; no premature win',()=>harness(async h=>{
 const c=await startNormal(h,[25,28,79]),a=c.byRole[25],j=c.byRole[28],w=c.byRole[79];await c.advance();await c.day(w,a);const v=await c.view(a);assert.equal((await self(c,w)).life,'DEAD_FINAL');assert.equal(v.completed,false);await c.advance();await c.day(j,a);await proof(c,h,[a,j]);
}));

test('CORE01R forbidden witch delayed poison affects wolf not villager; antidote absorbs current bite',()=>harness(async h=>{
 const c=await startNormal(h,[16,25,76]),p=c.byRole[16],a=c.byRole[25],w=c.byRole[76];await c.act(p,S13_SKILLS.poison,[w,a]);await c.act(p,S13_SKILLS.antidote,[a]);await c.act(w,NIGHTMARE_BITE,[a]);await c.advance();assert.equal((await self(c,a)).life,'ALIVE');assert(!(await c.events(w)).some(e=>e.eventType==='S13_OFFICIAL_EFFECT_APPLIED'));await c.day();
 const v=await c.view(w);assert(!v.capabilities.some(x=>x.available));assert.equal(v.nightConfirmation.canConfirm,false);assert.equal((await c.post('actions',command(NIGHTMARE_BITE,[c.id(a)]),w)).error.code,'SKILL_LOCKED');await c.act(a,'official.25.inspect-role',[w]);await h.restart();await c.advance();assert((await c.events(a)).some(e=>['ROLE_OBSERVED','SEER_AURA_OBSERVED'].includes(e.eventType)));await c.day();assert((await c.view(w)).capabilities.some(x=>x.skillId===NIGHTMARE_BITE&&x.available));await c.act(w,NIGHTMARE_BITE,[a]);await c.advance();await proof(c,h,[w]);
}));
test('CORE01R forbidden witch self antidote and two resource uses',()=>harness(async h=>{
 const c=await startNormal(h,[16,25,76]),p=c.byRole[16],a=c.byRole[25],w=c.byRole[76];for(let i=0;i<2;i++){await c.act(p,S13_SKILLS.antidote,[p]);await c.act(w,NIGHTMARE_BITE,[p]);await c.advance();assert.equal((await self(c,p)).life,'ALIVE');assert.equal((await c.view(p)).capabilities.find(x=>x.skillId===S13_SKILLS.antidote).remainingUses,1-i);await c.day();}assert((await c.post('actions',command(S13_SKILLS.antidote,[c.id(p)]),p)).status>=400);await c.act(w,NIGHTMARE_BITE,[p]);await c.advance();await proof(c,h,[w]);
}));

// CORE-01S: simulated owner activation in isolated process; default remains closed.
import {NATIVE_RELEASE_CANDIDATES,nativeReleaseKey} from '../dist/backend/src/game/normal-release.js';
const PEACE_RELEASE='WV-NORMAL-PEACE-JESTER-01',POISON_RELEASE='WV-NORMAL-FORBIDDEN-NIGHTMARE-01',OBSERVERS_RELEASE='WV-NORMAL-PEACE-OBSERVERS-01',NIGHTMARE_RELEASE='WV-NORMAL-NIGHTMARE-OBSERVERS-01',JAIL_RELEASE='WV-NORMAL-JAIL-KNIGHT-01',JAIL_OBSERVERS_RELEASE='WV-NORMAL-JAIL-OBSERVERS-01';
const GUARD_NIGHTMARE_RELEASE='WV-NORMAL-GUARD-NIGHTMARE-01',SNOW_NIGHTMARE_RELEASE='WV-NORMAL-SNOW-NIGHTMARE-01';
async function releaseEnv(work){
 const keys=['NODE_ENV','WV_APPROVED_NORMAL_RELEASES','WV_NATIVE_DEV_NORMAL','WV_ARCHIVED_RULE_REGRESSION'];const prior=keys.map(k=>process.env[k]);
 try{for(const k of keys)delete process.env[k];await work();}finally{keys.forEach((k,i)=>prior[i]===undefined?delete process.env[k]:process.env[k]=prior[i]);}
}
test('CORE01S exact versioned production admission defaults closed, rejects typo, no dev bypass',()=>releaseEnv(async()=>{
 process.env.NODE_ENV='production';process.env.WV_NATIVE_DEV_NORMAL='1';
 assert.equal(listNormalDecks().length,16);assert.equal(normalDeck(nativeReleaseKey(PEACE_RELEASE)),undefined);
 process.env.WV_APPROVED_NORMAL_RELEASES=PEACE_RELEASE+',typo';assert.equal(listNormalDecks().length,16);
 process.env.WV_APPROVED_NORMAL_RELEASES=PEACE_RELEASE;
 assert.equal(listNormalDecks().length,17);assert.equal(validateNormalComposition([79,28,25]).deck.key,nativeReleaseKey(PEACE_RELEASE));assert.equal(normalDeck(nativeDevelopmentKey([25,28,79])),undefined);
 assert.equal(validateNormalComposition([16,25,76]).ok,false);assert.equal(validateNormalComposition([25,28,74,79]).ok,false);
 process.env.WV_APPROVED_NORMAL_RELEASES=PEACE_RELEASE+','+POISON_RELEASE;
 assert.equal(listNormalDecks().length,18);process.env.WV_APPROVED_NORMAL_RELEASES=Object.keys(NATIVE_RELEASE_CANDIDATES).join(',');assert.equal(listNormalDecks().length,16+Object.keys(NATIVE_RELEASE_CANDIDATES).length);for(const [v,ids] of Object.entries(NATIVE_RELEASE_CANDIDATES)){assert.deepEqual(normalDeck(nativeReleaseKey(v)),ids);assert.equal(validateNormalComposition(ids).deck.releaseVersion,v);assert.equal(validateNormalComposition(ids).deck.developmentScope,undefined);}
 const previous=Object.keys(NATIVE_RELEASE_CANDIDATES).slice(0,8);process.env.WV_APPROVED_NORMAL_RELEASES=previous.join(',');assert.equal(listNormalDecks().length,24);for(const [v,ids] of Object.entries(NATIVE_RELEASE_CANDIDATES).slice(8)){assert.equal(normalDeck(nativeReleaseKey(v)),undefined);assert.equal(validateNormalComposition(ids).ok,false);}process.env.WV_APPROVED_NORMAL_RELEASES=Object.keys(NATIVE_RELEASE_CANDIDATES).join(',');assert.equal(listNormalDecks().length,29);
 process.env.WV_ARCHIVED_RULE_REGRESSION='1';assert.equal(listNormalDecks().length,16);assert.equal(normalDeck(nativeReleaseKey(PEACE_RELEASE)),undefined);
}));
async function releaseProof(c,h,winners,version){
 const v=await c.view(c.host);assert.equal(v.completed,true);assert.equal(v.releaseVersion,version);assert.equal(v.developmentScope,undefined);assert.deepEqual(new Set(v.winnerIds),new Set(winners.map(c.id)));await c.replay();
 const amounts=[];for(const u of c.users){assert.equal(ok(await h.api('GET','/api/social/career',undefined,u)).career.matches,1);assert.equal(ok(await h.api('GET','/api/social/career?scope=DEVELOPMENT',undefined,u)).career.matches,0);const xp=ok(await h.api('GET','/api/social/progression',undefined,u)).progression.totalXp;assert(xp>0);amounts.push(xp);const rank=ok(await h.api('GET','/api/social/player-summary?id='+c.id(u),undefined,u)).player;assert.equal(rank.matches,1);assert.equal(rank.wins,Number(winners.includes(u)));assert.equal(rank.xp,xp);}
 delete process.env.WV_APPROVED_NORMAL_RELEASES;await h.restart();assert.equal(listNormalDecks().length,16);await c.replay();assert.equal((await c.view(c.host)).releaseVersion,version);
 for(const [i,u] of c.users.entries())assert.equal(ok(await h.api('GET','/api/social/progression',undefined,u)).progression.totalXp,amounts[i]);
}
test('CORE01S production Peace: actual hanging after cancellation, XP once, replay after release disabled',()=>releaseEnv(async()=>{process.env.NODE_ENV='production';process.env.WV_APPROVED_NORMAL_RELEASES=PEACE_RELEASE;await harness(async h=>{
 const c=await startNormal(h,[25,28,79],PEACE_RELEASE),a=c.byRole[25],j=c.byRole[28],w=c.byRole[79];await c.advance();ok(await c.post('voting-open'));ok(await c.post('votes',ballot(c.id(j)),a));await c.act(w,PEACE,[j]);ok(await c.post('voting-close'));assert.equal((await self(c,j)).life,'ALIVE');await c.advance();await c.day(j,a);await releaseProof(c,h,[j,w],PEACE_RELEASE);
 });}));
test('CORE01S production Forbidden: poison and antidote, XP once, replay after release disabled',()=>releaseEnv(async()=>{process.env.NODE_ENV='production';process.env.WV_APPROVED_NORMAL_RELEASES=POISON_RELEASE;await harness(async h=>{
 const c=await startNormal(h,[16,25,76],POISON_RELEASE),p=c.byRole[16],a=c.byRole[25],w=c.byRole[76];await c.act(p,S13_SKILLS.poison,[w,a]);await c.act(p,S13_SKILLS.antidote,[a]);await c.act(w,NIGHTMARE_BITE,[a]);await c.advance();assert.equal((await self(c,a)).life,'ALIVE');await c.day();assert.equal((await c.view(w)).nightConfirmation.canConfirm,false);await c.advance();await c.day();await c.act(w,NIGHTMARE_BITE,[a]);await c.advance();await releaseProof(c,h,[w],POISON_RELEASE);
 });}));
test('CORE01S DEV history cannot become official XP after enabling the exact same composition',()=>releaseEnv(async()=>{await harness(async h=>{
 const c=await startNormal(h,[25,28,79]),a=c.byRole[25],j=c.byRole[28],w=c.byRole[79];await c.act(w,PEACE_BITE,[j]);await c.advance();await proof(c,h,[w]);
 process.env.NODE_ENV='production';process.env.WV_APPROVED_NORMAL_RELEASES=PEACE_RELEASE;await h.restart();await c.replay();for(const u of c.users){assert.equal(ok(await h.api('GET','/api/social/career',undefined,u)).career.matches,0);assert.equal(ok(await h.api('GET','/api/social/career?scope=DEVELOPMENT',undefined,u)).career.matches,1);assert.equal(ok(await h.api('GET','/api/social/progression',undefined,u)).progression.totalXp,0);assert.equal(ok(await h.api('GET','/api/social/player-summary?id='+c.id(u),undefined,u)).player.matches,0);}
 });}));

// Active matches retain their release admission after an operator rolls back new admissions.
test('CORE01S disable release before completion does not change rules or XP for existing match',()=>releaseEnv(async()=>{process.env.NODE_ENV='production';process.env.WV_APPROVED_NORMAL_RELEASES=PEACE_RELEASE;await harness(async h=>{
 const c=await startNormal(h,[25,28,79],PEACE_RELEASE),j=c.byRole[28],w=c.byRole[79];delete process.env.WV_APPROVED_NORMAL_RELEASES;await h.restart();assert.equal(listNormalDecks().length,16);assert.equal((await c.view(w)).releaseVersion,PEACE_RELEASE);await c.act(w,PEACE_BITE,[j]);await c.advance();await releaseProof(c,h,[w],PEACE_RELEASE);
 });}));

// PostgreSQL acceptance uses a fresh isolated schema and never touches existing tables.
import {PostgresMultiplayerStore} from '../dist/backend/src/multiplayer/pg-store.js';
const pgUrl=process.env.DATABASE_URL,requirePg=process.env.WV_REQUIRE_POSTGRES==='1';
test('CORE01S PostgreSQL release admission, all registered versions, DEV isolation and rollback',{skip:!pgUrl&&!requirePg&&'DATABASE_URL absent: not counted as PASS',timeout:240000},()=>releaseEnv(async()=>{
 if(!pgUrl)throw Error('PostgreSQL acceptance requires DATABASE_URL');
 const pg=(await import('pg')).default,schema='wv_release_test_'+randomUUID().replaceAll('-','').slice(0,16),admin=new pg.Client({connectionString:pgUrl,connectionTimeoutMillis:8000});let created=false;
 try{
  await admin.connect();await admin.query(`CREATE SCHEMA ${schema}`);created=true;await admin.query(`SET search_path TO ${schema}`);await admin.query('BEGIN');
  try{for(const file of ['002','004','005','006','007','008','009','010','011','012','013']){
   const names={ '002':'multiplayer','004':'game_sessions','005':'official_rule_pack','006':'demo_auth','007':'normal_gameplay','008':'normal_coordination','009':'social','010':'social_post_media','011':'progression','012':'account_workspace','013':'room_idle'};
   await admin.query(readFileSync(new URL(`../backend/src/persistence/migrations/${file}_${names[file]}_postgresql.sql`,import.meta.url),'utf8'));
  }await admin.query('COMMIT');}catch(e){await admin.query('ROLLBACK');throw e;}
  await releaseAcceptanceMatrix(()=>PostgresMultiplayerStore.connect(pgUrl,schema));
 }finally{if(created)await admin.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);await admin.end();}
}));

test('CORE01T production observers: private inspections and cancellation, then wolf victory, XP and rollback',()=>releaseEnv(async()=>{process.env.NODE_ENV='production';process.env.WV_APPROVED_NORMAL_RELEASES=OBSERVERS_RELEASE;await harness(async h=>{
 const c=await startNormal(h,[25,74,79],OBSERVERS_RELEASE),m=c.byRole[74],a=c.byRole[25],w=c.byRole[79];await c.act(a,'official.25.inspect-role',[w]);await c.act(m,'official.74.inspect-role',[w]);await c.advance();ok(await c.post('voting-open'));ok(await c.post('votes',ballot(c.id(w)),a));await c.act(w,PEACE,[m]);await h.restart();ok(await c.post('voting-close'));assert.equal((await self(c,w)).life,'ALIVE');for(const u of c.users){const ev=await c.events(u);assert.equal(ev.filter(x=>x.eventType==='VOTING_CANCELLED').length,1);assert.equal(ev.filter(x=>x.eventType==='ROLE_OBSERVED'&&x.payload.skillId===PEACE).length,u===w?1:0);assert(!ev.some(x=>x.eventType==='PLAYER_ELIMINATED'));}assert.equal((await c.view(w)).capabilities.find(x=>x.skillId===PEACE).remainingUses,0);await c.act(w,PEACE_BITE,[a]);await c.advance();await releaseProof(c,h,[w],OBSERVERS_RELEASE);
 });}));
test('CORE01T production observers: actual wolf hanging, both villagers win; incomplete mechanic not admitted',()=>releaseEnv(async()=>{process.env.NODE_ENV='production';process.env.WV_APPROVED_NORMAL_RELEASES=OBSERVERS_RELEASE;assert.equal(validateNormalComposition([11,25,76]).ok,false);await harness(async h=>{
 const c=await startNormal(h,[25,74,79],OBSERVERS_RELEASE),m=c.byRole[74],a=c.byRole[25],w=c.byRole[79];await c.advance();await c.day(w,a);assert.equal((await self(c,w)).life,'DEAD_FINAL');await releaseProof(c,h,[m,a],OBSERVERS_RELEASE);
 });}));

// CORE-01U: same exact matrix on SQLite and PostgreSQL; coverage cannot silently drift.
const RELEASE_ACCEPTANCE_CASES={
 [PEACE_RELEASE]:async(c)=>{const a=c.byRole[25],j=c.byRole[28],w=c.byRole[79];await c.advance();ok(await c.post('voting-open'));ok(await c.post('votes',ballot(c.id(j)),a));await c.act(w,PEACE,[j]);ok(await c.post('voting-close'));assert.equal((await self(c,j)).life,'ALIVE');await c.advance();await c.day(j,a);return [j,w];},
 [POISON_RELEASE]:async(c)=>{const p=c.byRole[16],a=c.byRole[25],w=c.byRole[76];await c.act(p,S13_SKILLS.antidote,[a]);await c.act(w,NIGHTMARE_BITE,[a]);await c.advance();assert.equal((await self(c,a)).life,'ALIVE');await c.day(w,a);return [p,a];},
 [OBSERVERS_RELEASE]:async(c)=>{const a=c.byRole[25],m=c.byRole[74],w=c.byRole[79];await c.act(m,'official.74.inspect-role',[w]);await c.advance();ok(await c.post('voting-open'));ok(await c.post('votes',ballot(c.id(w)),a));await c.act(w,PEACE,[m]);ok(await c.post('voting-close'));assert.equal((await self(c,w)).life,'ALIVE');await c.act(w,PEACE_BITE,[a]);await c.advance();return [w];},
 [NIGHTMARE_RELEASE]:async(c)=>{const a=c.byRole[25],m=c.byRole[74],w=c.byRole[76];await c.act(m,'official.74.inspect-role',[w]);await c.act(w,NIGHTMARE,[m]);await c.act(a,'official.25.inspect-role',[w]);await c.advance();assert(!(await c.events(m)).some(e=>e.eventType==='ROLE_OBSERVED'));assert((await c.events(m)).some(e=>e.eventType==='SKILL_LOCK_NOTICE'));assert(!(await c.events(a)).some(e=>e.eventType==='SKILL_LOCK_NOTICE'));await c.day(w,a);return [a,m];},
 [JAIL_RELEASE]:async(c)=>{const k=c.byRole[8],j=c.byRole[24],a=c.byRole[25];await c.act(k,'official.8.night-kill',[a]);await c.act(j,S13_SKILLS.jail,[k]);const session=(await c.view(j)).jailChat.sessionId;ok(await c.post('chat',{channel:'JAIL',sessionId:session,text:'private jail message',messageId:randomUUID()},j));assert(!(await c.events(a)).some(e=>e.eventType==='JAIL_CHAT_MESSAGE'));await c.act(j,S13_SKILLS.jailShot,[k]);await c.advance();assert.equal((await self(c,a)).life,'ALIVE');return [j,a];},
 [JAIL_OBSERVERS_RELEASE]:async(c)=>{const k=c.byRole[8],j=c.byRole[24],a=c.byRole[25],m=c.byRole[74];await c.act(m,'official.74.inspect-role',[k]);await c.act(a,'official.25.inspect-role',[k]);await c.act(k,'official.8.night-kill',[m]);await c.act(j,S13_SKILLS.jail,[m]);const session=(await c.view(j)).jailChat.sessionId;assert.deepEqual((await c.view(m)).jailChat,{kind:'PRISONER',roleLabel:'Quản Ngục',sessionId:session});ok(await c.post('chat',{channel:'JAIL',sessionId:session,text:'four-seat release',messageId:randomUUID()},m));for(const u of [k,a]){assert.equal((await c.view(u)).jailChat,undefined);assert(!(await c.events(u)).some(e=>e.eventType==='JAIL_CHAT_MESSAGE'));}await c.advance();assert.equal((await self(c,m)).life,'ALIVE');assert(!(await c.events(m)).some(e=>e.eventType==='ROLE_OBSERVED'));assert((await c.events(a)).some(e=>e.eventType==='SEER_AURA_OBSERVED'));await c.day();await c.act(m,'official.74.inspect-role',[k]);await c.act(j,S13_SKILLS.jail,[k]);await c.act(j,S13_SKILLS.jailShot,[k]);await c.advance();assert((await c.events(m)).some(e=>e.eventType==='ROLE_OBSERVED'&&e.payload.characterId===8));return [j,a,m];},
 [GUARD_NIGHTMARE_RELEASE]:async(c)=>{const a=c.byRole[25],g=c.byRole[31],m=c.byRole[74],w=c.byRole[76];await c.act(g,'official.31.guard',[a]);await c.act(a,'official.25.inspect-role',[w]);await c.act(w,NIGHTMARE,[a]);await c.act(w,NIGHTMARE_BITE,[a]);await c.advance();assert.equal((await self(c,a)).life,'ALIVE');assert(!(await c.events(a)).some(e=>e.eventType==='SEER_AURA_OBSERVED'));await c.day();assert(!(await c.view(g)).capabilities.find(x=>x.skillId==='official.31.guard').eligibleTargetIds.includes(c.id(a)));assert((await c.post('actions',command('official.31.guard',[c.id(a)]),g)).status>=400);await c.act(g,'official.31.guard',[m]);await c.act(w,NIGHTMARE_BITE,[m]);await c.advance();assert.equal((await self(c,m)).life,'ALIVE');await c.day(w,a);return [a,g,m];},
 [SNOW_NIGHTMARE_RELEASE]:async(c)=>{const s=c.byRole[9],a=c.byRole[25],m=c.byRole[74],w=c.byRole[76];await c.act(s,'official.9.snow-protection',[a]);await c.advance();await c.day();await c.act(s,'official.9.snow-protection',[m]);await c.act(w,NIGHTMARE,[s]);await c.act(w,NIGHTMARE_BITE,[a]);await c.advance();assert.equal((await self(c,a)).life,'ALIVE');await c.day();const cap=(await c.view(s)).capabilities.find(x=>x.skillId==='official.9.snow-protection');assert.equal(cap.remainingUses,2);assert(cap.eligibleTargetIds.includes(c.id(m)));assert(!cap.eligibleTargetIds.includes(c.id(a)));await c.act(w,NIGHTMARE_BITE,[a]);await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');await c.day(w,m);return [s,a,m];},

 ['WV-NORMAL-MAINTENANCE-NIGHTMARE-01']:async(c,h)=>{const r=c.byRole[11],a=c.byRole[25],w=c.byRole[76];await c.act(a,'official.25.inspect-role',[w]);await c.act(w,NIGHTMARE,[a]);await c.act(r,S13_SKILLS.maintenance,[a]);await h.restart();await c.advance();assert((await c.events(a)).some(e=>e.eventType==='SEER_AURA_OBSERVED'));assert(!(await c.events(a)).some(e=>e.eventType==='SKILL_LOCK_NOTICE'));assert(!(await c.events(w)).some(e=>e.eventType==='OFFICIAL_NIGHTMARE_RESISTED'));assert.equal((await c.view(w)).capabilities.find(x=>x.skillId===NIGHTMARE).remainingUses,1);await c.day();await c.act(a,'official.25.inspect-role',[w]);await c.act(w,NIGHTMARE,[a]);await c.advance();assert((await c.events(a)).some(e=>e.eventType==='SKILL_LOCK_NOTICE'));assert.equal((await c.view(w)).capabilities.find(x=>x.skillId===NIGHTMARE).remainingUses,0);await c.day(w,r);return [r,a];},
 ['WV-NORMAL-NUMB-OBSERVERS-01']:async(c,h)=>{const a=c.byRole[25],m=c.byRole[74],w=c.byRole[50];await c.act(m,'official.74.inspect-role',[w]);await c.act(w,'official.50.numb',[m]);await c.act(a,'official.25.inspect-role',[w]);await h.restart();await c.advance();assert(!(await c.events(m)).some(e=>e.eventType==='ROLE_OBSERVED'));assert((await c.events(m)).some(e=>e.eventType==='SKILL_LOCK_NOTICE'));assert(!(await c.events(a)).some(e=>e.eventType==='SKILL_LOCK_NOTICE'));assert((await c.events(a)).some(e=>e.eventType==='SEER_AURA_OBSERVED'));assert.equal((await c.view(m)).chat.canSend,false);assert.notEqual((await c.post('chat',{text:'muted',messageId:randomUUID()},m)).status,200);await c.day();assert.equal((await c.view(w)).capabilities.find(x=>x.skillId==='official.50.numb').available,false);assert.equal((await c.view(w)).capabilities.find(x=>x.skillId==='official.50.pack-bite').available,true);assert.equal((await c.view(m)).chat.canSend,true);await c.act(m,'official.74.inspect-role',[w]);await c.act(w,'official.50.pack-bite',[a]);await c.advance();assert((await c.events(m)).some(e=>e.eventType==='ROLE_OBSERVED'&&e.payload.characterId===50));return [w];},
 ['WV-NORMAL-NUMB-MAINTENANCE-01']:async(c,h)=>{const r=c.byRole[11],a=c.byRole[25],m=c.byRole[74],w=c.byRole[50];await c.act(a,'official.25.inspect-role',[w]);await c.act(w,'official.50.numb',[a]);await c.act(r,S13_SKILLS.maintenance,[a]);await h.restart();await c.advance();assert((await c.events(a)).some(e=>e.eventType==='SEER_AURA_OBSERVED'));assert(!(await c.events(a)).some(e=>e.eventType==='SKILL_LOCK_NOTICE'));assert.equal((await c.view(a)).chat.canSend,true);for(const u of c.users)assert(!(await c.events(u)).some(e=>e.eventType==='CORE01X_NUMB_RESISTED'));await c.day();assert.equal((await c.view(w)).capabilities.find(x=>x.skillId==='official.50.numb').available,false);await c.act(r,S13_SKILLS.maintenance,[a]);await c.act(w,'official.50.pack-bite',[a]);await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');await c.day(w,m);return [r,a,m];},
 ['WV-NORMAL-GUARD-NUMB-01']:async(c,h)=>{const a=c.byRole[25],g=c.byRole[31],m=c.byRole[74],w=c.byRole[50];await c.act(g,'official.31.guard',[a]);await c.act(w,'official.50.numb',[g]);await c.act(w,'official.50.pack-bite',[a]);await h.restart();await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');assert.equal((await c.view(g)).chat.canSend,false);assert(!(await c.events(m)).some(e=>e.eventType==='SKILL_LOCK_NOTICE'));await c.day();await c.act(g,'official.31.guard',[m]);await c.act(w,'official.50.pack-bite',[m]);await c.advance();assert.equal((await self(c,m)).life,'ALIVE');assert.equal((await c.view(g)).chat.canSend,true);await c.day();assert.equal((await c.view(w)).capabilities.find(x=>x.skillId==='official.50.numb').available,true);await c.act(w,'official.50.numb',[g]);await c.advance();assert.equal((await c.view(g)).chat.canSend,false);await c.day(w,g);return [a,g,m];},
 ['WV-NORMAL-SNOW-NUMB-01']:async(c,h)=>{const a=c.byRole[25],s=c.byRole[9],m=c.byRole[74],w=c.byRole[50];await c.act(s,'official.9.snow-protection',[a]);await c.act(w,'official.50.numb',[s]);await c.act(w,'official.50.pack-bite',[a]);await h.restart();await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');await c.day();assert.equal((await c.view(s)).capabilities.find(x=>x.skillId==='official.9.snow-protection').remainingUses,3);await c.act(s,'official.9.snow-protection',[m]);await c.act(w,'official.50.pack-bite',[m]);await c.advance();assert.equal((await self(c,m)).life,'ALIVE');await c.day();await c.act(w,'official.50.numb',[s]);await c.act(w,'official.50.pack-bite',[m]);await c.advance();assert.equal((await self(c,m)).life,'DEAD_FINAL');return [w];},
};
function assertReleaseMatrixCoverage(){assert.deepEqual(Object.keys(RELEASE_ACCEPTANCE_CASES).sort(),Object.keys(NATIVE_RELEASE_CANDIDATES).sort());}
async function releaseAcceptanceMatrix(storeFactory){
 assertReleaseMatrixCoverage();
 await harness(async h=>{
  const dev=await startNormal(h,[25,28,79]),j=dev.byRole[28],w=dev.byRole[79];await dev.act(w,PEACE_BITE,[j]);await dev.advance();await proof(dev,h,[w]);
  process.env.NODE_ENV='production';await h.restart();
  for(const [version,roles] of Object.entries(NATIVE_RELEASE_CANDIDATES)){
   // CORE-01AH: test every exact scope with the complete approved batch visible,
   // not only one version at a time. releaseProof disables admissions and restarts.
   process.env.WV_APPROVED_NORMAL_RELEASES=Object.keys(NATIVE_RELEASE_CANDIDATES).join(',');
   const health=await h.api('GET','/health');assert.equal(health.status,'ok');
   assert.equal(health.normalDecks.length,16+Object.keys(NATIVE_RELEASE_CANDIDATES).length);
   assert.equal(new Set(health.normalDecks.map(d=>[...d.characterIds].sort((a,b)=>a-b).join(','))).size,health.normalDecks.length);
   for(const [v,ids] of Object.entries(NATIVE_RELEASE_CANDIDATES)){
    const deck=health.normalDecks.find(d=>d.key===nativeReleaseKey(v));assert.deepEqual(deck?.characterIds,ids);assert.equal(deck.releaseVersion,v);assert.equal(deck.developmentScope,undefined);
   }
   assert.equal(validateNormalComposition([5,25,76]).ok,false);
   assert.equal(validateNormalComposition([1,8,9,25]).ok,false);
   const c=await startNormal(h,roles,version);const winners=await RELEASE_ACCEPTANCE_CASES[version](c,h);await releaseProof(c,h,winners,version);
  }
  for(const u of dev.users){assert.equal(ok(await h.api('GET','/api/social/progression',undefined,u)).progression.totalXp,0);assert.equal(ok(await h.api('GET','/api/social/player-summary?id='+dev.id(u),undefined,u)).player.matches,0);}
 },storeFactory);
}
test('CORE01U release acceptance registry has one scenario for every exact release',()=>assertReleaseMatrixCoverage());
test('CORE01U SQLite release matrix mirrors PostgreSQL acceptance',{timeout:240000},()=>releaseEnv(()=>releaseAcceptanceMatrix()));
test('CORE01U production Nightmare observers: two locks, expiry and wolf victory',()=>releaseEnv(async()=>{process.env.NODE_ENV='production';process.env.WV_APPROVED_NORMAL_RELEASES=NIGHTMARE_RELEASE;await harness(async h=>{
 const c=await startNormal(h,[25,74,76],NIGHTMARE_RELEASE),a=c.byRole[25],m=c.byRole[74],w=c.byRole[76];
 for(let i=0;i<2;i++){await c.act(m,'official.74.inspect-role',[w]);await c.act(w,NIGHTMARE,[m]);await c.act(a,'official.25.inspect-role',[w]);if(!i)await h.restart();await c.advance();assert.equal((await c.events(m)).filter(e=>e.eventType==='SKILL_LOCK_NOTICE').length,i+1);assert(!(await c.events(m)).some(e=>e.eventType==='ROLE_OBSERVED'));assert.equal((await c.view(w)).capabilities.find(x=>x.skillId===NIGHTMARE).remainingUses,1-i);await c.day();}
 assert((await c.post('actions',command(NIGHTMARE,[c.id(m)]),w)).status>=400);await c.act(m,'official.74.inspect-role',[w]);await c.act(w,NIGHTMARE_BITE,[a]);await c.advance();assert((await c.events(m)).some(e=>e.eventType==='ROLE_OBSERVED'&&e.payload.characterId===76));await releaseProof(c,h,[w],NIGHTMARE_RELEASE);
 });}));

test('CORE01U production Forbidden: both poison charges, one or two targets, third use denied',()=>releaseEnv(async()=>{process.env.NODE_ENV='production';process.env.WV_APPROVED_NORMAL_RELEASES=POISON_RELEASE;await harness(async h=>{
 const c=await startNormal(h,[16,25,76],POISON_RELEASE),p=c.byRole[16],a=c.byRole[25],w=c.byRole[76];
 const poisonUses=async()=> (await c.view(p)).capabilities.find(x=>x.skillId===S13_SKILLS.poison).remainingUses;
 assert.equal(await poisonUses(),2);await c.act(p,S13_SKILLS.poison,[a]);await c.advance();await c.day();assert.equal(await poisonUses(),1);
 assert((await c.view(a)).capabilities.some(x=>x.skillId==='official.25.inspect-role'&&x.available));await c.act(a,'official.25.inspect-role',[w]);await c.act(p,S13_SKILLS.poison,[w,a]);await c.act(p,S13_SKILLS.antidote,[a]);await c.act(w,NIGHTMARE_BITE,[a]);await c.advance();assert.equal((await self(c,a)).life,'ALIVE');await c.day();assert.equal(await poisonUses(),0);
 assert((await c.post('actions',command(S13_SKILLS.poison,[c.id(w)]),p)).status>=400);assert(!(await c.view(w)).capabilities.some(x=>x.available));assert((await c.view(a)).capabilities.some(x=>x.skillId==='official.25.inspect-role'&&x.available));await c.advance();await c.day();
 assert((await c.view(w)).capabilities.some(x=>x.skillId===NIGHTMARE_BITE&&x.available));await c.advance();await c.day(w,a);await releaseProof(c,h,[p,a],POISON_RELEASE);
 });}));

test('CORE01V Normal night closure fails closed until each participant confirms, no private counts in receipt',()=>releaseEnv(async()=>{
 process.env.NODE_ENV='production';process.env.WV_APPROVED_NORMAL_RELEASES=NIGHTMARE_RELEASE;
 await harness(async h=>{
  const c=await startNormal(h,[25,74,76],NIGHTMARE_RELEASE),a=c.byRole[25],m=c.byRole[74],w=c.byRole[76];
  const request=async()=>{const v=await c.view(c.host);return c.post('advance-night',{phaseId:v.hostProgress.phaseId,expectedRevision:v.revision});};
  const checkPending=async()=>{const before=await c.view(c.host),r=await request();assert.equal(r.status,409,JSON.stringify(r));assert.equal(r.error.code,'PENDING_ACTIONS');assert.equal(r.error.message,'Chưa tiếp nhận đầy đủ xác nhận cần thiết.');assert.equal((await c.view(c.host)).revision,before.revision);assert.equal((await c.view(c.host)).phase,'NIGHT_COLLECT');};
  await checkPending();await c.act(w,NIGHTMARE,[m]);await c.act(m,'official.74.inspect-role',[w]);await checkPending();
  await h.restart();await checkPending();await c.act(a,'official.25.inspect-role',[w]);await checkPending();
  const v=await c.view(w);assert(v.nightConfirmation.canConfirm);ok(await c.post('night-confirm',{phaseId:v.nightConfirmation.phaseId},w));
  assert.equal((await c.view(c.host)).hostProgress.allReceived,true);
  assert.equal((await c.post('advance-night',{expectedRevision:(await c.view(m)).revision},c.users.find(u=>u!==c.host))).status,403);
  const r=ok(await request());assert.deepEqual(Object.keys(r.resolution).sort(),['gameId','phase','revision','verified']);
  assert((await c.events(m)).some(e=>e.eventType==='SKILL_LOCK_NOTICE'));assert(!(await c.events(a)).some(e=>e.eventType==='SKILL_LOCK_NOTICE'));await c.day(w,a);await releaseProof(c,h,[a,m],NIGHTMARE_RELEASE);
 });
}));

// CORE-01W: one native shield provider with Nightmare. Accepted skills are
// resolved after the lock; no protection is manufactured by a cancelled action.
test('CORE01W guard locked after submission: no protection, actual death and wolf win',()=>harness(async h=>{
 const c=await startNormal(h,[25,31,74,76]),a=c.byRole[25],g=c.byRole[31],m=c.byRole[74],w=c.byRole[76];
 await c.act(g,'official.31.guard',[a]);await c.act(w,NIGHTMARE,[g]);await c.act(w,NIGHTMARE_BITE,[a]);await c.act(m,'official.74.inspect-role',[w]);await h.restart();await c.advance();
 assert.equal((await self(c,a)).life,'DEAD_FINAL');assert((await c.events(g)).some(e=>e.eventType==='SKILL_LOCK_NOTICE'));assert(!(await c.events(m)).some(e=>e.eventType==='SKILL_LOCK_NOTICE'));assert((await c.events(m)).some(e=>e.eventType==='ROLE_OBSERVED'&&e.payload.characterId===76));
 await c.day();await c.act(w,NIGHTMARE_BITE,[m]);await c.advance();await proof(c,h,[w]);
}));
test('CORE01W guard protects despite unrelated lock; consecutive target denied; village win',()=>harness(async h=>{
 const c=await startNormal(h,[25,31,74,76]),a=c.byRole[25],g=c.byRole[31],m=c.byRole[74],w=c.byRole[76];
 await c.act(g,'official.31.guard',[a]);await c.act(a,'official.25.inspect-role',[w]);await c.act(w,NIGHTMARE,[a]);await c.act(w,NIGHTMARE_BITE,[a]);await c.advance();assert.equal((await self(c,a)).life,'ALIVE');assert(!(await c.events(a)).some(e=>e.eventType==='SEER_AURA_OBSERVED'));
 await c.day();assert(!(await c.view(g)).capabilities.find(x=>x.skillId==='official.31.guard').eligibleTargetIds.includes(c.id(a)));assert((await c.post('actions',command('official.31.guard',[c.id(a)]),g)).status>=400);
 await c.act(g,'official.31.guard',[m]);await c.act(w,NIGHTMARE_BITE,[m]);await c.advance();assert.equal((await self(c,m)).life,'ALIVE');await c.day(w,a);await proof(c,h,[a,g,m]);
}));
test('CORE01W snow survives provider lock in second night, absorbs once, then expires',()=>harness(async h=>{
 const c=await startNormal(h,[9,25,74,76]),s=c.byRole[9],a=c.byRole[25],m=c.byRole[74],w=c.byRole[76];
 await c.act(s,'official.9.snow-protection',[a]);await c.advance();await c.day();
 await c.act(s,'official.9.snow-protection',[m]);await c.act(w,NIGHTMARE,[s]);await c.act(w,NIGHTMARE_BITE,[a]);await h.restart();await c.advance();assert.equal((await self(c,a)).life,'ALIVE');assert((await c.events(s)).some(e=>e.eventType==='SKILL_LOCK_NOTICE'));
 await c.day();const cap=(await c.view(s)).capabilities.find(x=>x.skillId==='official.9.snow-protection');assert.equal(cap.remainingUses,2);assert(cap.eligibleTargetIds.includes(c.id(m)));assert(!cap.eligibleTargetIds.includes(c.id(a)));
 await c.act(w,NIGHTMARE_BITE,[a]);await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');await c.day(w,m);await proof(c,h,[s,a,m]);
}));
test('CORE01W snow cancelled before application neither absorbs nor consumes resource',()=>harness(async h=>{
 const c=await startNormal(h,[9,25,74,76]),s=c.byRole[9],a=c.byRole[25],m=c.byRole[74],w=c.byRole[76];
 await c.act(w,NIGHTMARE,[s]);await c.act(s,'official.9.snow-protection',[a]);await c.act(w,NIGHTMARE_BITE,[a]);await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');await c.day();
 assert.equal((await c.view(s)).capabilities.find(x=>x.skillId==='official.9.snow-protection').remainingUses,3);await c.act(s,'official.9.snow-protection',[m]);await c.act(w,NIGHTMARE_BITE,[m]);await c.advance();assert.equal((await self(c,m)).life,'ALIVE');await c.day(w,m);await proof(c,h,[s,a,m]);
}));

test('CORE01W snow expires after its second night without a hit, does not restore spent placement',()=>harness(async h=>{
 const c=await startNormal(h,[9,25,74,76]),s=c.byRole[9],a=c.byRole[25],m=c.byRole[74],w=c.byRole[76];
 await c.act(s,'official.9.snow-protection',[a]);await c.advance();await c.day();
 await c.advance();await c.day();await h.restart();
 const cap=(await c.view(s)).capabilities.find(x=>x.skillId==='official.9.snow-protection');assert.equal(cap.remainingUses,2);assert(!cap.eligibleTargetIds.includes(c.id(a)));
 await c.act(w,NIGHTMARE_BITE,[a]);await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');await c.day(w,m);await proof(c,h,[s,a,m]);
}));
test('CORE01W cancelled guard does not create consecutive-target history',()=>harness(async h=>{
 const c=await startNormal(h,[25,31,74,76]),a=c.byRole[25],g=c.byRole[31],m=c.byRole[74],w=c.byRole[76];
 await c.act(g,'official.31.guard',[a]);await c.act(w,NIGHTMARE,[g]);await c.advance();await c.day();
 assert((await c.view(g)).capabilities.find(x=>x.skillId==='official.31.guard').eligibleTargetIds.includes(c.id(a)));
 await c.act(g,'official.31.guard',[a]);await c.act(w,NIGHTMARE_BITE,[a]);await c.advance();assert.equal((await self(c,a)).life,'ALIVE');await c.day(w,m);await proof(c,h,[a,g,m]);
}));

// CORE01X: character #50, recorded NV53, VH57. Cooldown is for numb only.
const NUMB='official.50.numb',NUMB_BITE='official.50.pack-bite';
test('CORE01X numb cancels queued inspection, private notice, public mute and ordinary bite on rest night',()=>harness(async h=>{
 const c=await startNormal(h,[25,50,74]),w=c.byRole[50],a=c.byRole[25],m=c.byRole[74];
 await c.act(m,'official.74.inspect-role',[w]);await c.act(w,NUMB,[m]);await c.act(a,'official.25.inspect-role',[w]);await h.restart();await c.advance();
 assert(!(await c.events(m)).some(e=>e.eventType==='ROLE_OBSERVED'));assert((await c.events(m)).some(e=>e.eventType==='SKILL_LOCK_NOTICE'));assert(!(await c.events(a)).some(e=>e.eventType==='SKILL_LOCK_NOTICE'));assert((await c.events(a)).some(e=>e.eventType==='SEER_AURA_OBSERVED'));
 assert.equal((await c.view(m)).chat.canSend,false);assert.equal((await c.view(a)).chat.canSend,true);assert.notEqual((await c.post('chat',{text:'muted',messageId:randomUUID()},m)).status,200);
 await c.day();await h.restart();const v=await c.view(w);assert.equal(v.capabilities.find(x=>x.skillId===NUMB).available,false);assert.equal(v.capabilities.find(x=>x.skillId===NUMB_BITE).available,true);
 assert((await c.post('actions',command(NUMB,[c.id(a)]),w)).status>=400);assert.equal((await c.view(m)).chat.canSend,true);
 await c.act(m,'official.74.inspect-role',[w]);await c.act(w,NUMB_BITE,[a]);await c.advance();assert((await c.events(m)).some(e=>e.eventType==='ROLE_OBSERVED'&&e.payload.characterId===50));await proof(c,h,[w]);
}));
test('CORE01X muted player can still vote to hang wolf',()=>harness(async h=>{
 const c=await startNormal(h,[25,50,74]),w=c.byRole[50],a=c.byRole[25],m=c.byRole[74];await c.act(w,NUMB,[a]);await c.advance();assert.equal((await c.view(a)).chat.canSend,false);await c.day(w,a);await proof(c,h,[a,m]);
}));
test('CORE01X guard lock cancels queued protection; cooldown bite protected; numb becomes available again',()=>harness(async h=>{
 const c=await startNormal(h,[25,31,50,74]),w=c.byRole[50],a=c.byRole[25],g=c.byRole[31],m=c.byRole[74];
 await c.act(g,'official.31.guard',[a]);await c.act(w,NUMB,[g]);await c.act(w,NUMB_BITE,[a]);await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');assert.equal((await c.view(g)).chat.canSend,false);await c.day();
 await c.act(g,'official.31.guard',[m]);await c.act(w,NUMB_BITE,[m]);await c.advance();assert.equal((await self(c,m)).life,'ALIVE');assert.equal((await c.view(g)).chat.canSend,true);await c.day();
 assert.equal((await c.view(w)).capabilities.find(x=>x.skillId===NUMB).available,true);await c.act(w,NUMB,[g]);await c.advance();assert.equal((await c.view(g)).chat.canSend,false);await c.day(w,g);await proof(c,h,[a,g,m]);
}));
test('CORE01X snow cancelled before placement, rest-night bite consumes actual shield, next lock cannot restore shield',()=>harness(async h=>{
 const c=await startNormal(h,[9,25,50,74]),w=c.byRole[50],a=c.byRole[25],s=c.byRole[9],m=c.byRole[74];
 await c.act(s,'official.9.snow-protection',[a]);await c.act(w,NUMB,[s]);await c.act(w,NUMB_BITE,[a]);await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');await c.day();assert.equal((await c.view(s)).capabilities.find(x=>x.skillId==='official.9.snow-protection').remainingUses,3);
 await c.act(s,'official.9.snow-protection',[m]);await c.act(w,NUMB_BITE,[m]);await c.advance();assert.equal((await self(c,m)).life,'ALIVE');await c.day();
 await c.act(w,NUMB,[s]);await c.act(w,NUMB_BITE,[m]);await c.advance();assert.equal((await self(c,m)).life,'DEAD_FINAL');await proof(c,h,[w]);
}));

test('CORE01X maintenance resists both numb components (owner decision B), not ordinary lethal bite',()=>harness(async h=>{
 const c=await startNormal(h,[11,25,50,74]),w=c.byRole[50],a=c.byRole[25],m=c.byRole[74],r=c.byRole[11];
 await c.act(a,'official.25.inspect-role',[w]);await c.act(w,NUMB,[a]);await c.act(r,'official.11.maintenance',[a]);await h.restart();await c.advance();
 assert((await c.events(a)).some(e=>e.eventType==='SEER_AURA_OBSERVED'));assert(!(await c.events(a)).some(e=>e.eventType==='SKILL_LOCK_NOTICE'));assert.equal((await c.view(a)).chat.canSend,true);
 for(const u of c.users)assert(!(await c.events(u)).some(e=>e.eventType==='CORE01X_NUMB_RESISTED'));
 await c.day();assert.equal((await c.view(w)).capabilities.find(x=>x.skillId===NUMB).available,false);
 await c.act(r,'official.11.maintenance',[a]);await c.act(w,NUMB_BITE,[a]);await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');await c.day(w,m);await proof(c,h,[r,a,m]);
}));

// CORE-01Z: exact Normal DEV scope [8,24,25], VH79/SK-07 and S11.
test('CORE01Z dynamic jail shot blocks close until explicit decision, chat privacy, restart and village victory',()=>harness(async h=>{
 const c=await startNormal(h,[8,24,25]),k=c.byRole[8],j=c.byRole[24],a=c.byRole[25];
 const shot=S13_SKILLS.jailShot,jail=S13_SKILLS.jail;
 assert(!(await c.view(j)).capabilities.some(x=>x.skillId===shot));
 assert.equal((await c.post('actions',command(shot,[c.id(k)]),j)).status,409);
 await c.act(k,'official.8.night-kill',[a]);await c.act(a,'official.25.inspect-role',[k]);await c.act(j,jail,[k]);
 let v=await c.view(j);assert(v.nightConfirmation.canConfirm);assert.deepEqual(v.capabilities.find(x=>x.skillId===shot).eligibleTargetIds,[c.id(k)]);
 const session=v.jailChat.sessionId;assert.deepEqual((await c.view(k)).jailChat,{kind:'PRISONER',roleLabel:'Quản Ngục',sessionId:session});assert.equal((await c.view(a)).jailChat,undefined);
 assert(!(await c.view(k)).nightConfirmation.canConfirm);
 const before=await c.events(a),rev=(await c.view(a)).revision;
 const msg={channel:'JAIL',sessionId:session,text:'Private jail message',messageId:randomUUID()};ok(await c.post('chat',msg,j));assert((await c.post('chat',{...msg,messageId:randomUUID()},a)).status>=400);
 assert.deepEqual(await c.events(a),before);assert.equal((await c.view(a)).revision,rev);
 v=await c.view(c.host);assert.equal(v.hostProgress.allReceived,false);assert.equal((await c.post('advance-night',{expectedRevision:v.revision,phaseId:v.hostProgress.phaseId})).status,409);
 await h.restart();v=await c.view(j);assert.equal(v.jailChat.sessionId,session);assert(v.nightConfirmation.canConfirm);
 assert.equal((await c.post('actions',command(shot,[c.id(a)]),j)).status,409);await c.act(j,shot,[k]);await c.advance();
 assert.equal((await self(c,a)).life,'ALIVE');assert.equal((await self(c,k)).life,'DEAD_FINAL');assert.equal((await c.view(k)).jailChat,undefined);await proof(c,h,[j,a]);
}));
test('CORE01Z skip shot preserves bullet, prevents late shot, jailed seer protected, ordinary hanging',()=>harness(async h=>{
 const c=await startNormal(h,[8,24,25]),k=c.byRole[8],j=c.byRole[24],a=c.byRole[25];
 await c.act(k,'official.8.night-kill',[a]);await c.act(j,S13_SKILLS.jail,[a]);
 assert.equal((await c.view(a)).nightConfirmation.canConfirm,false);
 assert.equal((await c.post('actions',command('official.25.inspect-role',[c.id(k)]),a)).status,409);
 const v=await c.view(j);assert.equal(v.capabilities.find(x=>x.skillId===S13_SKILLS.jailShot).remainingUses,1);ok(await c.post('night-confirm',{phaseId:v.nightConfirmation.phaseId},j));
 assert.equal((await c.post('actions',command(S13_SKILLS.jailShot,[c.id(a)]),j)).status,409);
 await c.advance();assert.equal((await self(c,a)).life,'ALIVE');assert.equal((await c.view(a)).jailChat,undefined);await c.day();
 await c.act(j,S13_SKILLS.jail,[k]);assert.equal((await c.view(j)).capabilities.find(x=>x.skillId===S13_SKILLS.jailShot).remainingUses,1);await c.advance();await c.day(k,a);await proof(c,h,[j,a]);
}));
test('CORE01Z Knight can kill unjailed jailer and last villager, sole-survivor and replay',()=>harness(async h=>{
 const c=await startNormal(h,[8,24,25]),k=c.byRole[8],j=c.byRole[24],a=c.byRole[25];
 await c.act(j,S13_SKILLS.jail,[a]);await c.act(k,'official.8.night-kill',[j]);await c.advance();assert.equal((await self(c,j)).life,'DEAD_FINAL');assert.equal((await self(c,a)).life,'ALIVE');await c.day();
 await c.act(k,'official.8.night-kill',[a]);await c.advance();await proof(c,h,[k]);
}));
test('CORE01Z jailer may skip jail; no phantom shot, village hanging and non-winner night',()=>harness(async h=>{
 const c=await startNormal(h,[8,24,25]),k=c.byRole[8],j=c.byRole[24],a=c.byRole[25];
 await c.advance();assert.equal((await c.view(j)).jailChat,undefined);await c.day(j,a);assert.equal((await self(c,j)).life,'DEAD_FINAL');assert.equal((await c.view(a)).phase,'NIGHT_COLLECT');await c.act(k,'official.8.night-kill',[a]);await c.advance();await proof(c,h,[k]);
}));
test('CORE01Z PH-01 accepted prisoner shot still resolves after jailer dies in the same night',()=>harness(async h=>{
 const c=await startNormal(h,[8,24,25]),k=c.byRole[8],j=c.byRole[24],a=c.byRole[25];
 await c.act(j,S13_SKILLS.jail,[a]);await c.act(j,S13_SKILLS.jailShot,[a]);await c.act(k,'official.8.night-kill',[j]);await c.advance();
 assert.equal((await self(c,j)).life,'DEAD_FINAL');assert.equal((await self(c,a)).life,'DEAD_FINAL');
 const deaths=(await c.events(k)).filter(e=>e.eventType==='PLAYER_ELIMINATED');assert.equal(deaths.length,2);assert(deaths.every(e=>!e.actorId&&Object.keys(e.payload).join(',')==='playerId'));await proof(c,h,[k]);
}));
test('CORE01Z exhausted bullet creates no pending shot; jailed Knight cannot submit, dead villager shares win',()=>harness(async h=>{
 const c=await startNormal(h,[8,24,25]),k=c.byRole[8],j=c.byRole[24],a=c.byRole[25];
 await c.act(k,'official.8.night-kill',[a]);await c.act(j,S13_SKILLS.jail,[a]);await c.act(j,S13_SKILLS.jailShot,[a]);await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');await c.day();
 await c.act(j,S13_SKILLS.jail,[k]);const v=await c.view(j);assert.equal(v.capabilities.find(x=>x.skillId===S13_SKILLS.jailShot).remainingUses,0);assert.equal(v.capabilities.find(x=>x.skillId===S13_SKILLS.jailShot).available,false);assert.equal(v.nightConfirmation.canConfirm,false);assert.equal((await c.view(k)).nightConfirmation.canConfirm,false);assert.equal((await c.post('actions',command('official.8.night-kill',[c.id(j)]),k)).status,409);assert.equal((await c.post('actions',command(S13_SKILLS.jailShot,[c.id(k)]),j)).status,409);await c.advance();await c.day(k,j);await proof(c,h,[j,a]);
}));

// CORE-01AA: one additional observer; no new jail protection ordering.
test('CORE01AA jail blocks queued exact-role inspection but not aura inspection; private chat and restart',()=>harness(async h=>{
 const c=await startNormal(h,[8,24,25,74]),k=c.byRole[8],j=c.byRole[24],a=c.byRole[25],m=c.byRole[74];
 await c.act(m,'official.74.inspect-role',[k]);await c.act(a,'official.25.inspect-role',[k]);await c.act(k,'official.8.night-kill',[m]);await c.act(j,S13_SKILLS.jail,[m]);
 const v=await c.view(j),session=v.jailChat.sessionId;assert.deepEqual((await c.view(m)).jailChat,{kind:'PRISONER',roleLabel:'Quản Ngục',sessionId:session});
 for(const u of [k,a])assert.equal((await c.view(u)).jailChat,undefined);
 const before=await c.events(a);ok(await c.post('chat',{channel:'JAIL',sessionId:session,text:'private',messageId:randomUUID()},m));assert.deepEqual(await c.events(a),before);
 await h.restart();await c.advance();assert.equal((await self(c,m)).life,'ALIVE');assert(!(await c.events(m)).some(e=>e.eventType==='ROLE_OBSERVED'));assert((await c.events(a)).some(e=>e.eventType==='SEER_AURA_OBSERVED'));
 await c.day();await c.act(m,'official.74.inspect-role',[k]);await c.act(j,S13_SKILLS.jail,[k]);await c.act(j,S13_SKILLS.jailShot,[k]);await c.advance();assert((await c.events(m)).some(e=>e.eventType==='ROLE_OBSERVED'&&e.payload.characterId===8));await proof(c,h,[j,a,m]);
}));
test('CORE01AA Knight may kill unjailed exact-role observer; dead teammate shares village win',()=>harness(async h=>{
 const c=await startNormal(h,[8,24,25,74]),k=c.byRole[8],j=c.byRole[24],a=c.byRole[25],m=c.byRole[74];
 await c.act(j,S13_SKILLS.jail,[a]);await c.act(k,'official.8.night-kill',[m]);await c.advance();assert.equal((await self(c,m)).life,'DEAD_FINAL');assert.equal((await self(c,a)).life,'ALIVE');await c.day(k,a);await proof(c,h,[j,a,m]);
}));
test('CORE01AA Knight sole survivor after legal kills and hanging in four-role jail deck',()=>harness(async h=>{
 const c=await startNormal(h,[8,24,25,74]),k=c.byRole[8],j=c.byRole[24],a=c.byRole[25],m=c.byRole[74];
 await c.act(j,S13_SKILLS.jail,[a]);await c.act(k,'official.8.night-kill',[j]);await c.advance();assert.equal((await self(c,j)).life,'DEAD_FINAL');await c.day(m,a);assert.equal((await self(c,m)).life,'DEAD_FINAL');await c.act(k,'official.8.night-kill',[a]);await c.advance();await proof(c,h,[k]);
}));
test('CORE01AA release jail exact composition, both night readiness and chat ACL, production village victory',()=>releaseEnv(async()=>{process.env.NODE_ENV='production';process.env.WV_APPROVED_NORMAL_RELEASES=JAIL_RELEASE;assert.equal(validateNormalComposition([8,24,25,74]).ok,false);await harness(async h=>{
 const c=await startNormal(h,[8,24,25],JAIL_RELEASE),k=c.byRole[8],j=c.byRole[24],a=c.byRole[25];await c.act(k,'official.8.night-kill',[a]);await c.act(j,S13_SKILLS.jail,[k]);const session=(await c.view(j)).jailChat.sessionId;assert.equal((await c.view(a)).jailChat,undefined);
 const msg={channel:'JAIL',sessionId:session,text:'jail release',messageId:randomUUID()};ok(await c.post('chat',msg,j));assert((await c.post('chat',{...msg,messageId:randomUUID()},a)).status>=400);assert(!(await c.events(a)).some(e=>e.eventType==='JAIL_CHAT_MESSAGE'));
 await h.restart();await c.act(j,S13_SKILLS.jailShot,[k]);await c.advance();await releaseProof(c,h,[j,a],JAIL_RELEASE);
 });}));
test('CORE01AA release jail Knight victory and disable release during an active match',()=>releaseEnv(async()=>{process.env.NODE_ENV='production';process.env.WV_APPROVED_NORMAL_RELEASES=JAIL_RELEASE;await harness(async h=>{
 const c=await startNormal(h,[8,24,25],JAIL_RELEASE),k=c.byRole[8],j=c.byRole[24],a=c.byRole[25];await c.act(j,S13_SKILLS.jail,[a]);await c.act(k,'official.8.night-kill',[j]);await c.advance();await c.day();delete process.env.WV_APPROVED_NORMAL_RELEASES;await h.restart();await c.act(k,'official.8.night-kill',[a]);await c.advance();await releaseProof(c,h,[k],JAIL_RELEASE);
 });}));
test('CORE01AA jail DEV never becomes official after release activation',()=>releaseEnv(async()=>{await harness(async h=>{
 const c=await startNormal(h,[8,24,25]),k=c.byRole[8],j=c.byRole[24],a=c.byRole[25];await c.act(j,S13_SKILLS.jail,[k]);await c.act(j,S13_SKILLS.jailShot,[k]);await c.advance();await proof(c,h,[j,a]);process.env.NODE_ENV='production';process.env.WV_APPROVED_NORMAL_RELEASES=JAIL_RELEASE;await h.restart();await c.replay();for(const u of c.users){assert.equal(ok(await h.api('GET','/api/social/progression',undefined,u)).progression.totalXp,0);assert.equal(ok(await h.api('GET','/api/social/career',undefined,u)).career.matches,0);}
 });}));

// CORE-01AB: separate version for four-seat jail; release approval remains external.
test('CORE01AB production four-seat jail exact release and both private inspections',()=>releaseEnv(async()=>{process.env.NODE_ENV='production';assert.equal(validateNormalComposition([8,24,25,74]).ok,false);process.env.WV_APPROVED_NORMAL_RELEASES=JAIL_OBSERVERS_RELEASE;assert.equal(validateNormalComposition([8,24,25]).ok,false);await harness(async h=>{const c=await startNormal(h,[8,24,25,74],JAIL_OBSERVERS_RELEASE);await releaseProof(c,h,await RELEASE_ACCEPTANCE_CASES[JAIL_OBSERVERS_RELEASE](c),JAIL_OBSERVERS_RELEASE);});}));
test('CORE01AB production four-seat jail Knight sole survivor after release rollback',()=>releaseEnv(async()=>{process.env.NODE_ENV='production';process.env.WV_APPROVED_NORMAL_RELEASES=JAIL_OBSERVERS_RELEASE;await harness(async h=>{const c=await startNormal(h,[8,24,25,74],JAIL_OBSERVERS_RELEASE),k=c.byRole[8],j=c.byRole[24],a=c.byRole[25],m=c.byRole[74];await c.act(j,S13_SKILLS.jail,[a]);await c.act(k,'official.8.night-kill',[j]);await c.advance();assert.equal((await self(c,j)).life,'DEAD_FINAL');await c.day(m,a);assert.equal((await self(c,m)).life,'DEAD_FINAL');delete process.env.WV_APPROVED_NORMAL_RELEASES;await h.restart();await c.act(k,'official.8.night-kill',[a]);await c.advance();await releaseProof(c,h,[k],JAIL_OBSERVERS_RELEASE);});}));

// CORE-01AC: both directions of victory; candidates remain inactive unless approved.
for(const [version,roles,provider,protection] of [[GUARD_NIGHTMARE_RELEASE,[25,31,74,76],31,'official.31.guard'],[SNOW_NIGHTMARE_RELEASE,[9,25,74,76],9,'official.9.snow-protection']]){
 test(`CORE01AC ${provider} production village victory and release rollback`,()=>releaseEnv(async()=>{process.env.NODE_ENV='production';assert.equal(validateNormalComposition(roles).ok,false);process.env.WV_APPROVED_NORMAL_RELEASES=version;await harness(async h=>{const c=await startNormal(h,roles,version);const winners=await RELEASE_ACCEPTANCE_CASES[version](c);await releaseProof(c,h,winners,version);});}));
 test(`CORE01AC ${provider} production wolf victory after protection cancelled`,()=>releaseEnv(async()=>{process.env.NODE_ENV='production';process.env.WV_APPROVED_NORMAL_RELEASES=version;await harness(async h=>{const c=await startNormal(h,roles,version),a=c.byRole[25],g=c.byRole[provider],m=c.byRole[74],w=c.byRole[76];await c.act(g,protection,[a]);await c.act(w,NIGHTMARE,[g]);await c.act(w,NIGHTMARE_BITE,[a]);await c.act(m,'official.74.inspect-role',[w]);await h.restart();await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');assert((await c.events(g)).some(e=>e.eventType==='SKILL_LOCK_NOTICE'));assert(!(await c.events(m)).some(e=>e.eventType==='SKILL_LOCK_NOTICE'));assert((await c.events(m)).some(e=>e.eventType==='ROLE_OBSERVED'&&e.payload.characterId===76));await c.day();if(provider===9)assert.equal((await c.view(g)).capabilities.find(x=>x.skillId===protection).remainingUses,3);else assert((await c.view(g)).capabilities.find(x=>x.skillId===protection).eligibleTargetIds.includes(c.id(m)));await c.act(w,NIGHTMARE_BITE,[m]);await c.advance();await releaseProof(c,h,[w],version);});}));
}
