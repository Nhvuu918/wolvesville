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
 const oldDev=process.env.WV_DEFENSE_DEV_NORMAL;process.env.WV_DEFENSE_DEV_NORMAL='1';const oldFull50=process.env.WV_FULL50_QA;delete process.env.WV_FULL50_QA;const old=process.env.WV_ARCHIVED_RULE_REGRESSION,oldCult=process.env.WV_RC01_LIFE02_QA;delete process.env.WV_ARCHIVED_RULE_REGRESSION;delete process.env.WV_RC01_LIFE02_QA;
 async function start(){app=createMultiplayerServer(new SqliteMultiplayerStore(file),{officialRuleTestMode:false,integrationTestMode:false});base=`http://127.0.0.1:${await app.start()}`;}
 async function api(method,path,body,user){const res=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(user?{Authorization:'Bearer '+user.token}:{})},body:body===undefined?undefined:JSON.stringify(body)});return {status:res.status,...await res.json()};}
 async function account(name){const credentials={username:'normal_'+randomUUID().replaceAll('-','').slice(0,16),password:'NormalTestSecure_321',displayName:name};ok(await api('POST','/api/auth/register',credentials),201);return ok(await api('POST','/api/auth/login',credentials));}
 async function socket(user,room){const ws=new WebSocket(base.replace('http','ws')+'/ws'),messages=[];sockets.push(ws);ws.addEventListener('message',e=>messages.push(JSON.parse(e.data)));await wait(()=>messages.find(m=>m.type==='connected'));ws.send(JSON.stringify({type:'auth',token:user.token}));await wait(()=>messages.find(m=>m.type==='auth.ok'));if(room){ws.send(JSON.stringify({type:'subscribe',roomId:room}));await wait(()=>messages.find(m=>m.type==='room.snapshot'));}return {ws,messages,subscribe:async(gameId)=>{ws.send(JSON.stringify({type:'game.subscribe',gameId}));return wait(()=>messages.find(m=>m.type==='game.snapshot'&&m.game.gameId===gameId));}};}
 async function restart(){for(const s of sockets)s.close();sockets=[];await app.close();app=undefined;await start();}
 try{await start();await work({api,account,socket,restart,file});}finally{for(const s of sockets)s.close();await app?.close();if(old===undefined)delete process.env.WV_ARCHIVED_RULE_REGRESSION;else process.env.WV_ARCHIVED_RULE_REGRESSION=old;if(oldCult===undefined)delete process.env.WV_RC01_LIFE02_QA;else process.env.WV_RC01_LIFE02_QA=oldCult;if(oldFull50===undefined)delete process.env.WV_FULL50_QA;else process.env.WV_FULL50_QA=oldFull50;if(oldDev===undefined)delete process.env.WV_DEFENSE_DEV_NORMAL;else process.env.WV_DEFENSE_DEV_NORMAL=oldDev;rmSync(dir,{recursive:true,force:true});}
}

import {defenseDevelopmentComposition,defenseDevelopmentKey,listDefenseDevelopmentCompositions} from '../dist/backend/src/official/defense-development.js';
import {listNormalDecks,validateNormalComposition,normalDeck} from '../dist/backend/src/game/normal-decks.js';
const self=async(c,u)=>(await c.view(u)).players.find(p=>p.self).self;
async function startNormal(h,roles){
 const users=await Promise.all(roles.map((_,i)=>h.account('Dev '+i))),host=users[0],id=u=>u.profile.id;
 const room=ok(await h.api('POST','/api/rooms',{name:'Development normal',capacity:roles.length},host),201).room.id,rp='/api/rooms/'+room;
 for(const u of users.slice(1))ok(await h.api('POST',rp+'/join',{},u));
 const sockets=await Promise.all(users.map(u=>h.socket(u,room)));ok(await h.api('POST',rp+'/lock',{},host));
 const deck=defenseDevelopmentKey(roles);ok(await h.api('POST',rp+'/configure',{deck},host));
 const start={mode:'NORMAL_GAMEPLAY',rulePack:'OFFICIAL_ROLE_INSPECTION_V1',characterIds:roles,idempotencyKey:randomUUID()};
 assert.equal((await h.api('POST',rp+'/games/start',start,host)).status,409);
 for(const u of users)ok(await h.api('POST',rp+'/ready',{ready:true,expectedRevision:ok(await h.api('GET',rp,undefined,u)).room.revision},u));
 assert.equal((await h.api('POST',rp+'/games/start',{...start,life02Composition:true},host)).status,409);
 const game=ok(await h.api('POST',rp+'/games/start',start,host),201).game,path='/api/games/'+game.gameId;
 const view=async u=>ok(await h.api('GET',path,undefined,u)).game,post=(suffix,body={},u=host)=>h.api('POST',path+'/'+suffix,body,u),byRole={};
 for(const u of users){const v=await view(u);assert.equal(v.mode,'NORMAL_GAMEPLAY');assert.equal(v.developmentScope,'DEFENSE-1-SINGLE-WOLF');assert.equal(v.canQaAdvanceDay,false);assert(v.players.every(p=>p.playerId===id(u)?!!p.self:!p.self));byRole[v.players.find(p=>p.self).self.currentCharacterId]=u;}
 await Promise.all(sockets.map(s=>s.subscribe(game.gameId)));
 const act=async(u,skill,ts)=>{const c=command(skill,ts.map(id));ok(await post('actions',c,u));assert.equal(ok(await post('actions',c,u)).action.duplicate,true);};
 const advance=()=>advanceConfirmedNight(users,view,post,host);
 const day=async(target,voter)=>{ok(await post('voting-open'));if(target)ok(await post('votes',{...ballot(id(target)),expectedRevision:(await view(voter)).revision},voter));ok(await post('voting-close'));};
 const events=async u=>ok(await h.api('GET',path+'/events',undefined,u)).events;
 const replay=async()=>{for(const u of users){const r=ok(await h.api('GET',path+'/replay',undefined,u)).replay;assert.equal(r.verified,true);assert.equal(r.roleAssignmentsVerified,true);}};
 return {users,host,id,room,game,path,view,post,byRole,act,advance,day,events,replay};
}


import {THEFT_SKILL,THIEF_BITE,FRENZY_BITE,FRENZY_NORMAL_BITE} from '../dist/backend/src/official/defense-development.js';
test('CORE01F admission disabled by default and in production, no mixed wolves or unverified attack roles',t=>{
 const archived=process.env.WV_ARCHIVED_RULE_REGRESSION;delete process.env.WV_ARCHIVED_RULE_REGRESSION;
 t.after(()=>{if(archived===undefined)delete process.env.WV_ARCHIVED_RULE_REGRESSION;else process.env.WV_ARCHIVED_RULE_REGRESSION=archived;});
 const old=process.env.WV_DEFENSE_DEV_NORMAL,env=process.env.NODE_ENV;
 try{delete process.env.WV_DEFENSE_DEV_NORMAL;assert.equal(validateNormalComposition([1,9,25]).ok,false);process.env.WV_DEFENSE_DEV_NORMAL='1';delete process.env.NODE_ENV;assert.equal(listDefenseDevelopmentCompositions().length,21);process.env.WV_ARCHIVED_RULE_REGRESSION='1';assert.equal(listDefenseDevelopmentCompositions().length,0);assert.equal(validateNormalComposition([1,9,25]).ok,false);delete process.env.WV_ARCHIVED_RULE_REGRESSION;for(const {characterIds,key} of listDefenseDevelopmentCompositions())assert.deepEqual(normalDeck(key),characterIds);for(const ids of [[1,9,25,75],[1,8,9,25],[75,25,31,77],[75,25,31,87]])assert.equal(validateNormalComposition(ids).ok,false);process.env.NODE_ENV='production';assert.equal(listDefenseDevelopmentCompositions().length,0);assert.equal(validateNormalComposition([9,25,75]).ok,false);}finally{if(old===undefined)delete process.env.WV_DEFENSE_DEV_NORMAL;else process.env.WV_DEFENSE_DEV_NORMAL=old;if(env===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=env;}
});
for(const defense of [9,31])for(const dual of [false,true])test(`CORE01F theft ${defense} dual=${dual}`,()=>harness(async h=>{
 const c=await startNormal(h,[1,defense,25,...(dual?[74]:[])]),w=c.byRole[1],a=c.byRole[25],d=c.byRole[defense];const skill=defense===9?'official.9.snow-protection':'official.31.guard';
 // Submit theft before shield and bite; resolution order must still be shield -> theft -> bite.
 await c.act(w,THEFT_SKILL,[a]);await c.act(w,THIEF_BITE,[a]);await c.act(d,skill,[a]);await c.act(a,'official.25.inspect-role',[w]);if(dual)await c.act(c.byRole[74],'official.74.inspect-role',[w]);assert.equal((await c.view(c.host)).hostProgress.allReceived,true);await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');assert(!(await c.events(d)).some(e=>e.eventType==='CORE01F_THEFT_RESOLVED'));assert(!(await c.events(w)).some(e=>e.eventType==='CORE01F_THEFT_RESOLVED'));await c.replay();
 if(dual){await c.day();assert.notEqual((await c.post('actions',command(THEFT_SKILL,[c.id(d)]),w)).status,200);await c.act(w,THIEF_BITE,[d]);await c.advance();}
 assert.equal((await c.view(w)).completed,true);assert.deepEqual((await c.view(w)).winnerIds,[c.id(w)]);await c.replay();assert.equal(ok(await h.api('GET','/api/social/progression',undefined,w)).progression.totalXp,0);assert.equal(ok(await h.api('GET','/api/social/career?scope=DEVELOPMENT',undefined,w)).career.matches,1);delete process.env.WV_DEFENSE_DEV_NORMAL;await h.restart();await c.replay();
}));
for(const defense of [9,31])for(const dual of [false,true])test(`CORE01F frenzy ${defense} dual=${dual}`,()=>harness(async h=>{
 const c=await startNormal(h,[defense,25,75,...(dual?[74]:[])]),w=c.byRole[75],a=c.byRole[25],d=c.byRole[defense];const skill=defense===9?'official.9.snow-protection':'official.31.guard';
 await c.act(w,FRENZY_BITE,[a]);assert.equal((await c.view(w)).nightConfirmation.canConfirm,false);assert.equal((await c.view(w)).capabilities.find(x=>x.skillId===FRENZY_NORMAL_BITE).available,false);assert.notEqual((await c.post('actions',command(FRENZY_NORMAL_BITE,[c.id(d)]),w)).status,200);await c.act(d,skill,[a]);await c.act(a,'official.25.inspect-role',[w]);if(dual)await c.act(c.byRole[74],'official.74.inspect-role',[w]);assert.equal((await c.view(c.host)).hostProgress.allReceived,true);await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');assert.equal((await self(c,d)).life,'DEAD_FINAL');assert.equal((await c.view(w)).completed,true);assert.deepEqual((await c.view(w)).winnerIds,[c.id(w)]);const deaths=(await c.events(w)).filter(e=>e.eventType==='PLAYER_ELIMINATED');assert.equal(deaths.length,2);assert(deaths.every(e=>!e.actorId&&Object.keys(e.payload).join(',')==='playerId'));await c.replay();assert.equal(ok(await h.api('GET','/api/social/progression',undefined,w)).progression.totalXp,0);assert.equal(ok(await h.api('GET','/api/social/career?scope=DEVELOPMENT',undefined,w)).career.matches,1);
}));
test('CORE01F failed theft keeps right, shield persists to next round, and village victory',()=>harness(async h=>{
 const c=await startNormal(h,[1,9,25,74]),w=c.byRole[1],a=c.byRole[25],d=c.byRole[9],m=c.byRole[74];await c.act(w,THEFT_SKILL,[m]);await c.act(d,'official.9.snow-protection',[a]);await c.act(w,THIEF_BITE,[a]);await c.advance();assert.equal((await self(c,a)).life,'ALIVE');await c.day();await c.act(w,THEFT_SKILL,[a]);await c.act(w,THIEF_BITE,[a]);await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');await c.day(w,d);assert.equal((await c.view(d)).completed,true);assert.equal((await c.view(d)).winnerIds.includes(c.id(w)),false);await c.replay();
}));

test('CORE01F frenzy spent on unprotected target, ordinary bite remains',()=>harness(async h=>{
 const c=await startNormal(h,[9,25,74,75]),w=c.byRole[75],a=c.byRole[25],d=c.byRole[9],m=c.byRole[74];await c.act(w,FRENZY_BITE,[m]);await c.advance();assert.equal((await self(c,m)).life,'DEAD_FINAL');await c.day();assert.equal((await c.view(w)).capabilities.find(x=>x.skillId===FRENZY_BITE).remainingUses,0);assert.notEqual((await c.post('actions',command(FRENZY_BITE,[c.id(a)]),w)).status,200);await c.act(w,FRENZY_NORMAL_BITE,[a]);await c.act(d,'official.9.snow-protection',[a]);await c.advance();assert.equal((await self(c,a)).life,'ALIVE');await c.day(w,d);assert.equal((await c.view(d)).completed,true);await c.replay();
}));
test('CORE01F regular bite choice disables frenzy, skip readiness and public chat',()=>harness(async h=>{
 const c=await startNormal(h,[9,25,74,75]),w=c.byRole[75],a=c.byRole[25],d=c.byRole[9],m=c.byRole[74];assert.equal((await c.view(c.host)).hostProgress.allReceived,false);await c.act(w,FRENZY_NORMAL_BITE,[a]);assert.notEqual((await c.post('actions',command(FRENZY_BITE,[c.id(a)]),w)).status,200);assert.equal((await c.view(w)).nightConfirmation.canConfirm,false);for(const u of [a,d,m]){const v=await c.view(u);ok(await c.post('night-confirm',{phaseId:v.nightConfirmation.phaseId},u));}assert.equal((await c.view(c.host)).hostProgress.allReceived,true);ok(await c.post('chat',{text:'night test',messageId:randomUUID()},a));await c.advance();ok(await c.post('chat',{text:'day test',messageId:randomUUID()},m));await c.day(w,d);assert.equal((await c.view(d)).completed,true);await c.replay();
}));

// CORE01G: same native defense policy as LIFE. Full Normal API with random roles.
for(const dual of [false,true])test(`CORE01G theft oldest snow leaves fresh guard, dual=${dual}`,()=>harness(async h=>{
 const c=await startNormal(h,[1,9,25,31,...(dual?[74]:[])]),w=c.byRole[1],a=c.byRole[25],g=c.byRole[31],n=c.byRole[9];
 await c.act(n,'official.9.snow-protection',[a]);await c.advance();await c.day();
 await c.act(w,THEFT_SKILL,[a]);await c.act(w,THIEF_BITE,[a]);await c.act(g,'official.31.guard',[a]);await c.advance();
 assert.equal((await self(c,a)).life,'ALIVE');assert.equal((await c.view(w)).completed,false);await c.day();
 assert.equal((await c.view(w)).capabilities.find(x=>x.skillId===THEFT_SKILL).remainingUses,0);
 assert.notEqual((await c.post('actions',command(THEFT_SKILL,[c.id(n)]),w)).status,200);
 await c.act(w,THIEF_BITE,[a]);await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');await c.day(w,g);
 assert.equal((await c.view(g)).completed,true);assert.equal((await c.view(g)).winnerIds.includes(c.id(w)),false);
 await c.replay();assert.equal(ok(await h.api('GET','/api/social/progression',undefined,w)).progression.totalXp,0);
}));
for(const dual of [false,true])test(`CORE01G frenzy kills target and both protection providers, dual=${dual}`,()=>harness(async h=>{
 const c=await startNormal(h,[9,25,31,75,...(dual?[74]:[])]),w=c.byRole[75],a=c.byRole[25],g=c.byRole[31],n=c.byRole[9];
 await c.act(w,FRENZY_BITE,[a]);await c.act(n,'official.9.snow-protection',[a]);await c.act(g,'official.31.guard',[a]);await c.advance();
 for(const u of [a,g,n])assert.equal((await self(c,u)).life,'DEAD_FINAL');assert.deepEqual((await c.view(w)).winnerIds,[c.id(w)]);
 const deaths=(await c.events(w)).filter(e=>e.eventType==='PLAYER_ELIMINATED');assert.equal(deaths.length,3);assert(deaths.every(e=>!e.actorId&&Object.keys(e.payload).join(',')==='playerId'));
 await c.replay();delete process.env.WV_DEFENSE_DEV_NORMAL;await h.restart();await c.replay();
}));
test('CORE01G ordinary bite keeps snow behind guard, snow blocks next night then expires',()=>harness(async h=>{
 const c=await startNormal(h,[9,25,31,74,75]),w=c.byRole[75],a=c.byRole[25],g=c.byRole[31],n=c.byRole[9];
 await c.act(w,FRENZY_NORMAL_BITE,[a]);await c.act(n,'official.9.snow-protection',[a]);await c.act(g,'official.31.guard',[a]);await c.advance();assert.equal((await self(c,a)).life,'ALIVE');await c.day();
 await c.act(w,FRENZY_NORMAL_BITE,[a]);await c.act(g,'official.31.guard',[n]);await c.advance();assert.equal((await self(c,a)).life,'ALIVE');await c.day();
 await c.act(w,FRENZY_NORMAL_BITE,[a]);await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');await c.day(w,g);assert.equal((await c.view(g)).completed,true);await c.replay();
}));
test('CORE01G frenzy deduplicates self-protecting victim and other provider',()=>harness(async h=>{
 const c=await startNormal(h,[9,25,31,75]),w=c.byRole[75],g=c.byRole[31],n=c.byRole[9];
 await c.act(w,FRENZY_BITE,[g]);await c.act(n,'official.9.snow-protection',[g]);await c.act(g,'official.31.guard',[g]);await c.advance();
 const deaths=(await c.events(w)).filter(e=>e.eventType==='PLAYER_ELIMINATED');assert.equal(deaths.length,2);assert.equal(new Set(deaths.map(e=>e.payload.playerId)).size,2);assert.deepEqual((await c.view(w)).winnerIds,[c.id(w)]);await c.replay();
}));
test('CORE01G same-night theft removes one layer only; host waits for both protectors',()=>harness(async h=>{
 const c=await startNormal(h,[1,9,25,31,74]),w=c.byRole[1],a=c.byRole[25],g=c.byRole[31],n=c.byRole[9],m=c.byRole[74];
 await c.act(w,THEFT_SKILL,[a]);await c.act(w,THIEF_BITE,[a]);await c.act(n,'official.9.snow-protection',[a]);await c.act(a,'official.25.inspect-role',[w]);await c.act(m,'official.74.inspect-role',[w]);
 assert.equal((await c.view(c.host)).hostProgress.allReceived,false);
 await c.act(g,'official.31.guard',[a]);assert.equal((await c.view(c.host)).hostProgress.allReceived,true);
 ok(await c.post('chat',{text:'night test',messageId:randomUUID()},a));await c.advance();assert.equal((await self(c,a)).life,'ALIVE');ok(await c.post('chat',{text:'day test',messageId:randomUUID()},a));await c.day();
 assert.equal((await c.view(w)).capabilities.find(x=>x.skillId===THEFT_SKILL).remainingUses,0);await c.act(w,THIEF_BITE,[a]);await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');await c.day(w,g);assert.equal((await c.view(g)).completed,true);await c.replay();
}));

// CORE01H: #87 reuses the existing wolf-bite preliminary rescue transaction.
// Deliberately exclude frenzy: rescue eligibility of secondary providers is not inferred.
const RESCUE='official.87.rescue',SEDATIVE='official.87.sedative';
for(const protections of [[9],[31],[9,31]])for(const dual of [false,true])test(`CORE01H thief + pharmacist protections=${protections.join('+')} dual=${dual}`,()=>harness(async h=>{
 const c=await startNormal(h,[1,25,87,...protections,...(dual?[74]:[])]),w=c.byRole[1],a=c.byRole[25],p=c.byRole[87],d=c.byRole[protections[0]],skill=protections[0]===9?'official.9.snow-protection':'official.31.guard';
 // Theft removes the only shield from the bitten pharmacist, who may rescue self.
 await c.act(w,THEFT_SKILL,[p]);await c.act(w,THIEF_BITE,[p]);await c.act(d,skill,[p]);await c.act(p,SEDATIVE,[w]);await c.advance();
 assert.equal((await c.view(p)).phase,'WITCH_WINDOW');assert.equal((await self(c,p)).life,'PENDING_DEATH');
 const cap=(await c.view(p)).capabilities.find(x=>x.skillId===RESCUE);assert.equal(cap.available,true);assert.deepEqual(cap.eligibleTargetIds,[c.id(p)]);
 for(const u of c.users.filter(u=>u!==p)){const v=await c.view(u);assert(!v.players.some(x=>x.publicReportedDead));assert(!(await c.events(u)).some(e=>e.eventType==='S15_FINAL_PHARMACIST_PRELIMINARY'));assert(!v.capabilities.some(x=>x.skillId===RESCUE));}
 assert.notEqual((await c.post('actions',command(RESCUE,[c.id(a)]),p)).status,200);
 await h.restart();assert.equal((await c.view(p)).phase,'WITCH_WINDOW');await c.act(p,RESCUE,[p]);await c.advance();assert.equal((await self(c,p)).life,'ALIVE');assert.equal((await c.view(p)).phase,'DAY_DISCUSS');
 assert.equal((await c.events(p)).filter(e=>e.eventType==='PLAYER_ELIMINATED').length,0);
 assert.notEqual((await c.post('chat',{text:'blocked by sedative',messageId:randomUUID()},w)).status,200);ok(await c.post('chat',{text:'day chat',messageId:randomUUID()},a));
 ok(await c.post('voting-open'));assert.notEqual((await c.post('votes',{...ballot(c.id(a)),expectedRevision:(await c.view(w)).revision},w)).status,200);ok(await c.post('voting-close'));
 assert.equal((await c.view(p)).phase,'NIGHT_COLLECT');ok(await c.post('chat',{text:'night chat restored',messageId:randomUUID()},w));
 await c.act(w,THIEF_BITE,[p]);await c.advance();assert.equal((await c.view(p)).phase,'WITCH_WINDOW');assert.equal((await c.view(p)).capabilities.find(x=>x.skillId===RESCUE).available,false);assert.notEqual((await c.post('actions',command(RESCUE,[c.id(p)]),p)).status,200);await c.advance();assert.equal((await self(c,p)).life,'DEAD_FINAL');
 if(!(await c.view(w)).completed){await c.day();await c.act(w,THIEF_BITE,[a]);await c.advance();assert.notEqual((await c.view(w)).phase,'WITCH_WINDOW');}
 if(!(await c.view(w)).completed)await c.day(w,d);
 assert.equal((await c.view(w)).completed,true);await c.replay();assert.equal(ok(await h.api('GET','/api/social/progression',undefined,w)).progression.totalXp,0);
}));
test('CORE01H intact guard blocks ordinary bite; no phantom rescue readiness; second night rescue of another player',()=>harness(async h=>{
 const c=await startNormal(h,[1,9,25,31,74,87]),w=c.byRole[1],a=c.byRole[25],g=c.byRole[31],n=c.byRole[9],p=c.byRole[87],m=c.byRole[74];
 await c.act(g,'official.31.guard',[a]);await c.act(n,'official.9.snow-protection',[a]);await c.act(w,THIEF_BITE,[a]);await c.advance();
 assert.equal((await c.view(p)).phase,'WITCH_WINDOW');assert.equal((await c.view(p)).capabilities.find(x=>x.skillId===RESCUE).available,false);assert.equal((await c.view(p)).nightConfirmation.canConfirm,false);assert.equal((await c.view(c.host)).hostProgress.allReceived,true);assert.notEqual((await c.post('actions',command(RESCUE,[c.id(a)]),p)).status,200);await c.advance();await c.day();
 await c.act(w,THEFT_SKILL,[a]);await c.act(w,THIEF_BITE,[a]);await c.advance();assert.deepEqual((await c.view(p)).capabilities.find(x=>x.skillId===RESCUE).eligibleTargetIds,[c.id(a)]);assert.equal((await c.view(c.host)).hostProgress.allReceived,false);await c.act(p,RESCUE,[a]);assert.equal((await c.view(c.host)).hostProgress.allReceived,true);await c.advance();assert.equal((await self(c,a)).life,'ALIVE');await c.day(w,m);assert.equal((await c.view(p)).completed,true);assert.equal((await c.view(p)).winnerIds.includes(c.id(w)),false);await c.replay();
}));
test('CORE01H rescue may be skipped explicitly; no automatic rescue and private eligibility',()=>harness(async h=>{
 const c=await startNormal(h,[1,25,31,87]),w=c.byRole[1],a=c.byRole[25],g=c.byRole[31],p=c.byRole[87];
 await c.act(w,THIEF_BITE,[a]);await c.advance();const v=await c.view(p);assert.equal(v.phase,'WITCH_WINDOW');assert.equal(v.nightConfirmation.canConfirm,true);assert.equal((await c.view(c.host)).hostProgress.allReceived,false);
 for(let attempt=0;attempt<2;attempt++){
  const before=await c.view(c.host),r=await c.post('advance-night',{expectedRevision:before.revision,phaseId:before.hostProgress.phaseId});
  assert.equal(r.status,409,JSON.stringify(r));assert.equal((await c.view(c.host)).revision,before.revision);
  if(!attempt)await h.restart();
 }
 ok(await c.post('night-confirm',{phaseId:v.nightConfirmation.phaseId},p));assert.equal((await c.view(c.host)).hostProgress.allReceived,true);assert.notEqual((await c.post('actions',command(RESCUE,[c.id(a)]),p)).status,200);await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');await c.day(w,g);assert.equal((await c.view(p)).completed,true);await c.replay();
}));

// CORE01I: SK-06 + VH51/VH54 + Q13-10. Actual Normal API, random role assignment.
const BEAST_TRAP_SKILL='official.77.trap';
for(const frenzy of [false,true])for(const selfTrap of [false,true])test(`CORE01I trap counter frenzy=${frenzy} self=${selfTrap}`,()=>harness(async h=>{
 const c=await startNormal(h,[25,74,75,77]),w=c.byRole[75],a=c.byRole[25],m=c.byRole[74],t=c.byRole[77],target=selfTrap?t:a;
 await c.act(w,frenzy?FRENZY_BITE:FRENZY_NORMAL_BITE,[target]);await c.act(a,'official.25.inspect-role',[w]);await c.act(m,'official.74.inspect-role',[w]);assert.equal((await c.view(c.host)).hostProgress.allReceived,false);
 await c.act(t,BEAST_TRAP_SKILL,[target]);assert.equal((await c.view(c.host)).hostProgress.allReceived,true);await h.restart();await c.advance();
 const v=await c.view(m);assert.equal(v.completed,true);assert.deepEqual(new Set(v.winnerIds),new Set([a,m,t].map(c.id)));assert.equal((await self(c,w)).life,'DEAD_FINAL');assert.equal((await self(c,target)).life,frenzy?'DEAD_FINAL':'ALIVE');assert.equal((await self(c,t)).life,frenzy?'DEAD_FINAL':'ALIVE');
 const dead=(await c.events(m)).filter(e=>e.eventType==='PLAYER_ELIMINATED');assert.equal(dead.length,frenzy?(selfTrap?2:3):1);assert.equal(new Set(dead.map(e=>e.payload.playerId)).size,dead.length);assert(dead.every(e=>!e.actorId&&Object.keys(e.payload).join(',')==='playerId'));assert(!(await c.events(m)).some(e=>e.eventType==='CORE01I_BEAST_TRAP_RESOLVED'));await c.replay();assert.equal(ok(await h.api('GET','/api/social/progression',undefined,m)).progression.totalXp,0);
}));
test('CORE01I trap on another target does not protect bitten villager; stale trap expires and wolf wins',()=>harness(async h=>{
 const c=await startNormal(h,[25,74,75,77]),w=c.byRole[75],a=c.byRole[25],m=c.byRole[74],t=c.byRole[77];await c.act(t,BEAST_TRAP_SKILL,[m]);await c.act(w,FRENZY_NORMAL_BITE,[a]);await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');assert.equal((await self(c,m)).life,'ALIVE');await c.day();await c.act(w,FRENZY_NORMAL_BITE,[m]);await c.advance();assert.equal((await self(c,m)).life,'DEAD_FINAL');assert.deepEqual((await c.view(w)).winnerIds,[c.id(w)]);await c.replay();
}));
test('CORE01I trap scope rejects stacked protection, thief/trap, and three-seat all-dead ambiguity',t=>{
 const archived=process.env.WV_ARCHIVED_RULE_REGRESSION;delete process.env.WV_ARCHIVED_RULE_REGRESSION;
 t.after(()=>{if(archived===undefined)delete process.env.WV_ARCHIVED_RULE_REGRESSION;else process.env.WV_ARCHIVED_RULE_REGRESSION=archived;});
 const old=process.env.WV_DEFENSE_DEV_NORMAL;try{process.env.WV_DEFENSE_DEV_NORMAL='1';assert.equal(validateNormalComposition([25,74,75,77]).ok,true);for(const ids of [[25,75,77],[25,74,75,77,9],[1,25,74,77],[25,74,75,77,87]])assert.equal(validateNormalComposition(ids).ok,false);}finally{if(old===undefined)delete process.env.WV_DEFENSE_DEV_NORMAL;else process.env.WV_DEFENSE_DEV_NORMAL=old;}
});

test('CORE01I trap not triggered by day hanging; confirmed skip keeps host progress valid',()=>harness(async h=>{
 const c=await startNormal(h,[25,74,75,77]),w=c.byRole[75],a=c.byRole[25],m=c.byRole[74],t=c.byRole[77];
 await c.act(t,BEAST_TRAP_SKILL,[a]);for(const u of [w,a,m]){const v=await c.view(u);ok(await c.post('night-confirm',{phaseId:v.nightConfirmation.phaseId},u));}
 assert.equal((await c.view(c.host)).hostProgress.allReceived,true);await c.advance();await c.day(w,a);
 assert.equal((await c.view(m)).completed,true);assert.equal((await self(c,w)).life,'DEAD_FINAL');assert.equal((await self(c,a)).life,'ALIVE');assert.equal((await c.events(m)).filter(e=>e.eventType==='PLAYER_ELIMINATED').length,1);await c.replay();
}));
test('CORE01I explicit production and default-closed admission for trap composition',()=>{
 const old=process.env.WV_DEFENSE_DEV_NORMAL,env=process.env.NODE_ENV;try{delete process.env.WV_DEFENSE_DEV_NORMAL;assert.equal(validateNormalComposition([25,74,75,77]).ok,false);process.env.WV_DEFENSE_DEV_NORMAL='1';process.env.NODE_ENV='production';assert.equal(validateNormalComposition([25,74,75,77]).ok,false);}finally{if(old===undefined)delete process.env.WV_DEFENSE_DEV_NORMAL;else process.env.WV_DEFENSE_DEV_NORMAL=old;if(env===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=env;}
});

// CORE01J: sole Leader's two distinct bites with both native protections,
// and optional pharmacist's one-victim rescue (JSON#48, VH74, VH64).
const LEADER='official.48.pack-bite';
test('CORE01J leader admission scoped and default/production closed',t=>{
 const archived=process.env.WV_ARCHIVED_RULE_REGRESSION;delete process.env.WV_ARCHIVED_RULE_REGRESSION;
 t.after(()=>{if(archived===undefined)delete process.env.WV_ARCHIVED_RULE_REGRESSION;else process.env.WV_ARCHIVED_RULE_REGRESSION=archived;});
 const old=process.env.WV_DEFENSE_DEV_NORMAL,env=process.env.NODE_ENV;
 try{process.env.WV_DEFENSE_DEV_NORMAL='1';delete process.env.NODE_ENV;for(const ids of [[9,25,31,48,74],[9,25,31,48,74,87]]){assert.equal(validateNormalComposition(ids).ok,true);assert.deepEqual(normalDeck(defenseDevelopmentKey(ids)),ids);}for(const ids of [[9,25,31,48],[1,9,25,31,48,74],[9,25,31,48,74,77]])assert.equal(validateNormalComposition(ids).ok,false);process.env.NODE_ENV='production';assert.equal(validateNormalComposition([9,25,31,48,74,87]).ok,false);delete process.env.NODE_ENV;delete process.env.WV_DEFENSE_DEV_NORMAL;assert.equal(validateNormalComposition([9,25,31,48,74]).ok,false);}finally{if(old===undefined)delete process.env.WV_DEFENSE_DEV_NORMAL;else process.env.WV_DEFENSE_DEV_NORMAL=old;if(env===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=env;}
});
test('CORE01J leader two bites stack guard before snow and settle independent target',()=>harness(async h=>{
 const c=await startNormal(h,[9,25,31,48,74]),w=c.byRole[48],a=c.byRole[25],g=c.byRole[31],n=c.byRole[9],m=c.byRole[74];
 assert.equal((await c.view(w)).capabilities.find(x=>x.skillId===LEADER).maxTargets,2);
 assert.notEqual((await c.post('actions',command(LEADER,[c.id(a),c.id(a)]),w)).status,200);
 assert.notEqual((await c.post('actions',command(LEADER,[c.id(a),c.id(n),c.id(m)]),w)).status,200);
 await c.act(w,LEADER,[a,m]);await c.act(g,'official.31.guard',[a]);await c.act(n,'official.9.snow-protection',[a]);await c.act(a,'official.25.inspect-role',[w]);await c.act(m,'official.74.inspect-role',[w]);
 assert.equal((await c.view(c.host)).hostProgress.allReceived,true);await c.advance();assert.equal((await self(c,a)).life,'ALIVE');assert.equal((await self(c,m)).life,'DEAD_FINAL');await c.day();
 await c.act(w,LEADER,[a,g]);await c.advance();assert.equal((await self(c,a)).life,'ALIVE');assert.equal((await self(c,g)).life,'DEAD_FINAL');await c.day();
 await c.act(w,LEADER,[a]);await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');assert.deepEqual((await c.view(w)).winnerIds,[c.id(w)]);await c.replay();
 assert.equal(ok(await h.api('GET','/api/social/progression',undefined,w)).progression.totalXp,0);
}));
for(const saveSelf of [false,true])test(`CORE01J leader two victims pharmacist one rescue self=${saveSelf}`,()=>harness(async h=>{
 const c=await startNormal(h,[9,25,31,48,74,87]),w=c.byRole[48],a=c.byRole[25],g=c.byRole[31],n=c.byRole[9],m=c.byRole[74],p=c.byRole[87];
 // Both shields protect a third seat. The direct bite recipients remain independently pending.
 await c.act(w,LEADER,[a,p]);await c.act(g,'official.31.guard',[m]);await c.act(n,'official.9.snow-protection',[m]);await c.advance();
 assert.equal((await c.view(p)).phase,'WITCH_WINDOW');assert.equal((await self(c,p)).life,'PENDING_DEATH');
 const cap=(await c.view(p)).capabilities.find(x=>x.skillId===RESCUE);assert.equal(cap.available,true);assert.deepEqual(new Set(cap.eligibleTargetIds),new Set([c.id(a),c.id(p)]));
 const notice=(await c.events(p)).find(e=>e.eventType==='S15_FINAL_PHARMACIST_PRELIMINARY');assert.deepEqual(new Set(notice.payload.playerIds),new Set([c.id(a),c.id(p)]));
 for(const u of c.users.filter(u=>u!==p)){assert(!(await c.events(u)).some(e=>e.eventType==='S15_FINAL_PHARMACIST_PRELIMINARY'));assert(!(await c.view(u)).players.some(x=>x.publicReportedDead));}
 assert.equal((await c.view(c.host)).hostProgress.allReceived,false);assert.notEqual((await c.post('actions',command(RESCUE,[c.id(a),c.id(p)]),p)).status,200);
 await h.restart();const saved=saveSelf?p:a,dead=saveSelf?a:p;await c.act(p,RESCUE,[saved]);assert.equal((await c.view(c.host)).hostProgress.allReceived,true);assert.notEqual((await c.post('actions',command(RESCUE,[c.id(dead)]),p)).status,200);
 await c.advance();assert.equal((await self(c,saved)).life,'ALIVE');assert.equal((await self(c,dead)).life,'DEAD_FINAL');assert.equal((await c.view(p)).phase,'DAY_DISCUSS');
 assert.deepEqual((await c.events(m)).filter(e=>e.eventType==='PLAYER_ELIMINATED').map(e=>e.payload.playerId),[c.id(dead)]);await c.day(w,m);assert.equal((await c.view(m)).completed,true);await c.replay();
}));
