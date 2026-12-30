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
 const oldDev=process.env.WV_LIFE_MODULES_DEV_NORMAL;process.env.WV_LIFE_MODULES_DEV_NORMAL='1';const oldFull50=process.env.WV_FULL50_QA;delete process.env.WV_FULL50_QA;const old=process.env.WV_ARCHIVED_RULE_REGRESSION,oldCult=process.env.WV_RC01_LIFE02_QA;delete process.env.WV_ARCHIVED_RULE_REGRESSION;delete process.env.WV_RC01_LIFE02_QA;
 async function start(){app=createMultiplayerServer(new SqliteMultiplayerStore(file),{officialRuleTestMode:false,integrationTestMode:false});base=`http://127.0.0.1:${await app.start()}`;}
 async function api(method,path,body,user){const res=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(user?{Authorization:'Bearer '+user.token}:{})},body:body===undefined?undefined:JSON.stringify(body)});return {status:res.status,...await res.json()};}
 async function account(name){const credentials={username:'normal_'+randomUUID().replaceAll('-','').slice(0,16),password:'NormalTestSecure_321',displayName:name};ok(await api('POST','/api/auth/register',credentials),201);return ok(await api('POST','/api/auth/login',credentials));}
 async function socket(user,room){const ws=new WebSocket(base.replace('http','ws')+'/ws'),messages=[];sockets.push(ws);ws.addEventListener('message',e=>messages.push(JSON.parse(e.data)));await wait(()=>messages.find(m=>m.type==='connected'));ws.send(JSON.stringify({type:'auth',token:user.token}));await wait(()=>messages.find(m=>m.type==='auth.ok'));if(room){ws.send(JSON.stringify({type:'subscribe',roomId:room}));await wait(()=>messages.find(m=>m.type==='room.snapshot'));}return {ws,messages,subscribe:async(gameId)=>{ws.send(JSON.stringify({type:'game.subscribe',gameId}));return wait(()=>messages.find(m=>m.type==='game.snapshot'&&m.game.gameId===gameId));}};}
 async function restart(){for(const s of sockets)s.close();sockets=[];await app.close();app=undefined;await start();}
 try{await start();await work({api,account,socket,restart,file});}finally{for(const s of sockets)s.close();await app?.close();if(old===undefined)delete process.env.WV_ARCHIVED_RULE_REGRESSION;else process.env.WV_ARCHIVED_RULE_REGRESSION=old;if(oldCult===undefined)delete process.env.WV_RC01_LIFE02_QA;else process.env.WV_RC01_LIFE02_QA=oldCult;if(oldFull50===undefined)delete process.env.WV_FULL50_QA;else process.env.WV_FULL50_QA=oldFull50;if(oldDev===undefined)delete process.env.WV_LIFE_MODULES_DEV_NORMAL;else process.env.WV_LIFE_MODULES_DEV_NORMAL=oldDev;rmSync(dir,{recursive:true,force:true});}
}

import {lifeDevelopmentComposition,lifeDevelopmentKey,listLifeDevelopmentCompositions} from '../dist/backend/src/official/lifecycle-composition.js';
import {listNormalDecks} from '../dist/backend/src/game/normal-decks.js';
const self=async(c,u)=>(await c.view(u)).players.find(p=>p.self).self;
async function startNormal(h,roles){
 const users=await Promise.all(roles.map((_,i)=>h.account('Dev '+i))),host=users[0],id=u=>u.profile.id;
 const room=ok(await h.api('POST','/api/rooms',{name:'Development normal',capacity:roles.length},host),201).room.id,rp='/api/rooms/'+room;
 for(const u of users.slice(1))ok(await h.api('POST',rp+'/join',{},u));
 const sockets=await Promise.all(users.map(u=>h.socket(u,room)));ok(await h.api('POST',rp+'/lock',{},host));
 const deck=lifeDevelopmentKey(roles);ok(await h.api('POST',rp+'/configure',{deck},host));
 const start={mode:'NORMAL_GAMEPLAY',rulePack:'OFFICIAL_ROLE_INSPECTION_V1',characterIds:roles,idempotencyKey:randomUUID()};
 assert.equal((await h.api('POST',rp+'/games/start',start,host)).status,409);
 for(const u of users)ok(await h.api('POST',rp+'/ready',{ready:true,expectedRevision:ok(await h.api('GET',rp,undefined,u)).room.revision},u));
 assert.equal((await h.api('POST',rp+'/games/start',{...start,life02Composition:true},host)).status,409);
 const game=ok(await h.api('POST',rp+'/games/start',start,host),201).game,path='/api/games/'+game.gameId;
 const view=async u=>ok(await h.api('GET',path,undefined,u)).game,post=(suffix,body={},u=host)=>h.api('POST',path+'/'+suffix,body,u),byRole={};
 for(const u of users){const v=await view(u);assert.equal(v.mode,'NORMAL_GAMEPLAY');assert.equal(v.developmentScope,'LIFE-MODULES-1-GUARD-OBSERVATION');assert.equal(v.canQaAdvanceDay,false);assert(v.players.every(p=>p.playerId===id(u)?!!p.self:!p.self));byRole[v.players.find(p=>p.self).self.currentCharacterId]=u;}
 await Promise.all(sockets.map(s=>s.subscribe(game.gameId)));
 const act=async(u,skill,ts)=>{const c=command(skill,ts.map(id));ok(await post('actions',c,u));assert.equal(ok(await post('actions',c,u)).action.duplicate,true);};
 const advance=()=>advanceConfirmedNight(users,view,post,host);
 const day=async(target,voter)=>{ok(await post('voting-open'));if(target)ok(await post('votes',{...ballot(id(target)),expectedRevision:(await view(voter)).revision},voter));ok(await post('voting-close'));};
 const events=async u=>ok(await h.api('GET',path+'/events',undefined,u)).events;
 const replay=async()=>{for(const u of users){const r=ok(await h.api('GET',path+'/replay',undefined,u)).replay;assert.equal(r.verified,true);assert.equal(r.roleAssignmentsVerified,true);}};
 return {users,host,id,room,game,path,view,post,byRole,act,advance,day,events,replay};
}
const rolesets=[[8,25,31],[8,31,74],[8,25,31,74],[8,25,31,64],[8,31,64,74],[8,25,31,64,74]];
for(const roles of rolesets)test('Universal DEV normal: '+roles.join(',')+' guard, observer, real vote, restart and ACL',async()=>harness(async h=>{
 const c=await startNormal(h,roles),k=c.byRole[8],g=c.byRole[31],b=c.byRole[64],a=c.byRole[25]??c.byRole[74];
 assert.equal((await c.post('resolve',{},c.host)).status,403);
 if(b)await c.act(b,'official.64.pair',[a,g]);await c.act(g,'official.31.guard',[a]);await c.act(k,'official.8.night-kill',[a]);
 for(const r of [25,74].filter(r=>roles.includes(r)))await c.act(c.byRole[r],`official.${r}.inspect-role`,[k]);
 await c.advance();assert.equal((await self(c,a)).life,'ALIVE');assert.equal((await c.view(a)).phase,'DAY_DISCUSS');
 for(const r of [25,74].filter(r=>roles.includes(r))){const event=r===25?'SEER_AURA_OBSERVED':'ROLE_OBSERVED';assert((await c.events(c.byRole[r])).some(e=>e.eventType===event));assert(!(await c.events(k)).some(e=>e.eventType===event));}
 if(b)assert(!(await c.events(b)).some(e=>e.eventType==='S15_SCALE_BELL_OBSERVED'));await c.replay();await h.restart();await c.day();
 await c.act(k,'official.8.night-kill',[a]);await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');if(b){assert((await c.events(b)).some(e=>e.eventType==='S15_SCALE_BELL_OBSERVED'&&e.payload.roleName==='Bảo Vệ'));assert(!(await c.events(g)).some(e=>e.eventType==='S15_SCALE_BELL_OBSERVED'));}
 await c.day(k,g);assert.equal((await c.view(g)).completed,true);assert((await c.view(g)).winnerIds.includes(c.id(g)));assert(!(await c.view(g)).winnerIds.includes(c.id(k)));await c.replay();await h.restart();assert.equal((await c.view(g)).completed,true);
 // rollback of admission is not a rewrite of a historical game.
 delete process.env.WV_LIFE_MODULES_DEV_NORMAL;assert.equal(listLifeDevelopmentCompositions().length,0);assert.equal((await c.view(g)).completed,true);await c.replay();
 console.log('LIFE_DEV_NORMAL_EVIDENCE '+JSON.stringify({roles,mode:'NORMAL_GAMEPLAY',scope:'LIFE-MODULES-1-GUARD-OBSERVATION',privacy:true,replay:true,restart:true,rollback:true}));
}));
test('Universal DEV admission defaults off, disabled in production, rejects unsupported roles',()=>{
 const old=process.env.WV_LIFE_MODULES_DEV_NORMAL,env=process.env.NODE_ENV,archived=process.env.WV_ARCHIVED_RULE_REGRESSION;try{delete process.env.WV_LIFE_MODULES_DEV_NORMAL;assert.equal(listNormalDecks().length,16);process.env.WV_LIFE_MODULES_DEV_NORMAL='1';delete process.env.WV_ARCHIVED_RULE_REGRESSION;assert.equal(listLifeDevelopmentCompositions().length,44);assert(!lifeDevelopmentComposition([8,25,31,97]));process.env.NODE_ENV='production';assert.equal(listLifeDevelopmentCompositions().length,0);assert.equal(listNormalDecks().length,16);}finally{if(old===undefined)delete process.env.WV_LIFE_MODULES_DEV_NORMAL;else process.env.WV_LIFE_MODULES_DEV_NORMAL=old;if(env===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=env;if(archived===undefined)delete process.env.WV_ARCHIVED_RULE_REGRESSION;else process.env.WV_ARCHIVED_RULE_REGRESSION=archived;}
});

// CORE-01B: use the real normal path rather than a QA-only fixture.
for(const baseRoles of rolesets)test('CORE01B snow + guard: '+baseRoles.join(','),async()=>harness(async h=>{
 const roles=[...baseRoles,9].sort((a,b)=>a-b);
 const c=await startNormal(h,roles),k=c.byRole[8],n=c.byRole[9],g=c.byRole[31],b=c.byRole[64],a=c.byRole[25]??c.byRole[74];
 if(b)await c.act(b,'official.64.pair',[a,g]);
 await c.act(n,'official.9.snow-protection',[a]);
 await c.act(g,'official.31.guard',[a]);
 await c.act(k,'official.8.night-kill',[a]);
 for(const r of [25,74].filter(r=>roles.includes(r)))await c.act(c.byRole[r],`official.${r}.inspect-role`,[k]);
 await c.advance();assert.equal((await self(c,a)).life,'ALIVE');
 if(b)assert(!(await c.events(b)).some(e=>e.eventType==='S15_SCALE_BELL_OBSERVED'));
 await c.replay();await h.restart();await c.day();
 // Guard did not spend snow. Night 2, snow alone blocks one attack.
 await c.act(k,'official.8.night-kill',[a]);await c.advance();
 assert.equal((await self(c,a)).life,'ALIVE');
 if(b)assert(!(await c.events(b)).some(e=>e.eventType==='S15_SCALE_BELL_OBSERVED'));
 await c.replay();await c.day();
 await c.act(k,'official.8.night-kill',[a]);await c.advance();
 assert.equal((await self(c,a)).life,'DEAD_FINAL');
 if(b){assert((await c.events(b)).some(e=>e.eventType==='S15_SCALE_BELL_OBSERVED'&&e.payload.roleName==='Bảo Vệ'));assert(!(await c.events(g)).some(e=>e.eventType==='S15_SCALE_BELL_OBSERVED'));}
 for(const u of c.users)assert(!(await c.events(u)).some(e=>['FULL50_LIFE_SNOW_PREVENTED','FULL50_LIFE_GUARD_PREVENTED'].includes(e.eventType)));
 await c.day(k,g);assert.equal((await c.view(g)).completed,true);assert((await c.view(g)).winnerIds.includes(c.id(g)));
 await c.replay();await h.restart();await c.replay();
 delete process.env.WV_LIFE_MODULES_DEV_NORMAL;assert.equal((await c.view(g)).completed,true);await c.replay();
}));

// CORE-01C: every new #51 combination uses the actual Normal API, not fixtures.
for(const baseRoles of rolesets)for(const snow of [false,true])test('CORE01C ferry + guard: '+[...baseRoles,...(snow?[9]:[]),51].sort((a,b)=>a-b).join(','),async()=>harness(async h=>{
 const roles=[...baseRoles,...(snow?[9]:[]),51].sort((a,b)=>a-b);
 const c=await startNormal(h,roles),k=c.byRole[8],g=c.byRole[31],f=c.byRole[51],b=c.byRole[64],n=c.byRole[9],a=c.byRole[25]??c.byRole[74];
 const ferry='official.51.ferry',cap=async()=> (await c.view(f)).capabilities.find(x=>x.skillId===ferry);
 assert.equal((await cap()).remainingUses,2);
 assert.notEqual((await c.post('actions',command(ferry,[c.id(f)]),f)).status,200);
 if(b)await c.act(b,'official.64.pair',[a,g]);
 if(n)await c.act(n,'official.9.snow-protection',[a]);
 await c.act(f,ferry,[a]);await c.act(g,'official.31.guard',[a]);await c.act(k,'official.8.night-kill',[a]);
 await c.advance();assert.equal((await self(c,a)).life,'ALIVE');assert.equal((await cap()).remainingUses,2);
 if(b)assert(!(await c.events(b)).some(e=>e.eventType==='S15_SCALE_BELL_OBSERVED'));
 await c.day();
 if(n){await c.act(f,ferry,[a]);await c.act(k,'official.8.night-kill',[a]);await c.advance();assert.equal((await self(c,a)).life,'ALIVE');assert.equal((await cap()).remainingUses,2);await c.day();}
 await c.act(f,ferry,[a]);await c.act(k,'official.8.night-kill',[a]);await c.advance();
 assert.equal((await self(c,a)).life,'PROLONGED');assert.equal((await cap()).remainingUses,1);assert.equal((await c.view(a)).chat.canSend,true);
 if(b)assert(!(await c.events(b)).some(e=>e.eventType==='S15_SCALE_BELL_OBSERVED'));
 ok(await c.post('chat',{channel:'PUBLIC',text:'Still alive today',messageId:randomUUID()},a));
 await c.replay();await h.restart();assert.equal((await self(c,a)).life,'PROLONGED');
 await c.day();assert.equal((await self(c,a)).life,'DEAD_FINAL');assert.equal((await cap()).remainingUses,1);
 assert(!(await cap()).eligibleTargetIds.includes(c.id(a)));
 if(b)assert((await c.events(b)).some(e=>e.eventType==='S15_SCALE_BELL_OBSERVED'&&e.payload.roleName==='Bảo Vệ'));
 for(const u of c.users)assert(!(await c.events(u)).some(e=>e.eventType==='FULL5_PROLONG_STARTED'));
 await c.advance();await c.day(k,g);assert.equal((await c.view(g)).completed,true);assert((await c.view(g)).winnerIds.includes(c.id(g)));await c.replay();
}));

test('CORE01C snow: three distinct targets, reject repeat, expire unused shield, exclude exhausted role from readiness',async()=>harness(async h=>{
 const c=await startNormal(h,[8,9,25,31,64,74]),k=c.byRole[8],n=c.byRole[9],a=c.byRole[25],g=c.byRole[31],m=c.byRole[74],b=c.byRole[64];
 const skill='official.9.snow-protection',cap=async()=> (await c.view(n)).capabilities.find(x=>x.skillId===skill);
 assert.equal((await cap()).remainingUses,3);
 await c.act(n,skill,[a]);await c.advance();await c.day();
 assert.equal((await cap()).remainingUses,2);assert(!(await cap()).eligibleTargetIds.includes(c.id(a)));
 assert.notEqual((await c.post('actions',command(skill,[c.id(a)]),n)).status,200);
 await c.act(n,skill,[g]);await c.advance();await c.day();
 assert.equal((await cap()).remainingUses,1);await c.act(n,skill,[m]);await c.act(k,'official.8.night-kill',[a]);await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');await c.day();
 assert.equal((await cap()).remainingUses,0);assert.equal((await cap()).available,false);assert.equal((await c.view(n)).nightConfirmation.canConfirm,false);
 assert.notEqual((await c.post('actions',command(skill,[c.id(b)]),n)).status,200);
 for(const u of c.users){const v=await c.view(u);if(v.nightConfirmation?.canConfirm)ok(await c.post('night-confirm',{phaseId:v.nightConfirmation.phaseId},u));}
 assert.equal((await c.view(c.host)).hostProgress.allReceived,true);
 await c.advance();await c.day(k,g);assert.equal((await c.view(g)).completed,true);await c.replay();
}));

test('CORE01C ferryman Normal: anonymous dead chat, no identity leak, two charges, host readiness',async()=>harness(async h=>{
 const c=await startNormal(h,[8,9,25,31,51,64,74]),k=c.byRole[8],f=c.byRole[51],a=c.byRole[25],g=c.byRole[31],b=c.byRole[64],m=c.byRole[74];
 const skill='official.51.ferry',cap=async()=> (await c.view(f)).capabilities.find(x=>x.skillId===skill);
 // A real extension consumes a charge at resolution, not submission.
 await c.act(f,skill,[a,m]);assert.equal((await cap()).remainingUses,2);
 await c.act(k,'official.8.night-kill',[a]);await c.advance();assert.equal((await cap()).remainingUses,1);assert.equal((await self(c,a)).life,'PROLONGED');
 await c.day();assert.equal((await self(c,a)).life,'DEAD_FINAL');
 const v=await c.view(f);assert.equal(v.mediumChat.roleLabel,'Người Lái Đò');assert(v.mediumChat.targets.some(t=>t.playerId===c.id(a)));
 const msg={channel:'MEDIUM',targetId:c.id(a),text:'anonymous hello',messageId:randomUUID()};ok(await c.post('chat',msg,f));ok(await c.post('chat',msg,f));
 const dv=(await c.view(a)).mediumChat;assert.equal(dv.kind,'DEAD');assert(!JSON.stringify(dv).includes(c.id(f)));
 const ev=(await c.events(a)).filter(e=>e.payload.text===msg.text);assert.equal(ev.length,1);assert(!JSON.stringify(ev).includes(c.id(f)));assert(!(await c.events(k)).some(e=>e.payload.text===msg.text));
 ok(await c.post('chat',{channel:'MEDIUM',sessionId:dv.sessionId,text:'dead reply',messageId:randomUUID()},a));assert((await c.events(f)).some(e=>e.payload.text==='dead reply'));
 assert.notEqual((await c.post('chat',{channel:'MEDIUM',sessionId:dv.sessionId,text:'unauthorized',messageId:randomUUID()},k)).status,200);
 await h.restart();assert.equal((await c.view(a)).mediumChat.sessionId,dv.sessionId);
 assert.notEqual((await c.post('actions',command(skill,[c.id(g),c.id(m)]),f)).status,200);
 await c.act(f,skill,[m]);await c.act(k,'official.8.night-kill',[m]);await c.advance();assert.equal((await self(c,m)).life,'PROLONGED');assert.equal((await cap()).remainingUses,0);assert.equal((await c.view(f)).mediumChat,undefined);
 await c.day();assert.equal((await self(c,m)).life,'DEAD_FINAL');assert.equal((await cap()).available,false);assert.equal((await c.view(f)).nightConfirmation.canConfirm,false);
 for(const u of c.users){const x=await c.view(u);if(x.nightConfirmation?.canConfirm)ok(await c.post('night-confirm',{phaseId:x.nightConfirmation.phaseId},u));}
 assert.equal((await c.view(c.host)).hostProgress.allReceived,true);await c.advance();await c.day(k,b);assert.equal((await c.view(g)).completed,true);await c.replay();
}));

// CORE-01K: new Normal families, no QA flags or forced roles.
for(const roles of [[8,25,27,64,74],[8,9,25,27,64],[8,25,27,31,64,74]])test('CORE01K Cupid Normal '+roles.join(','),async()=>harness(async h=>{
 const c=await startNormal(h,roles),k=c.byRole[8],a=c.byRole[25],p=c.byRole[27],b=c.byRole[64],g=c.byRole[31],n=c.byRole[9],m=c.byRole[74];
 await c.act(p,'official.27.pair',[a,b]);
 if(n){await c.act(n,'official.9.snow-protection',[a]);await c.act(k,'official.8.night-kill',[n]);}
 else if(g){await c.act(g,'official.31.guard',[a]);await c.act(k,'official.8.night-kill',[b]);}
 else {await c.act(k,'official.8.night-kill',[a]);}
 if(m)await c.act(m,'official.74.inspect-role',[p]);
 await c.advance();
 if(n||g){assert.equal((await self(c,a)).life,'ALIVE');await c.replay();await h.restart();await c.day();if(n){await c.act(k,'official.8.night-kill',[b]);await c.advance();assert.equal((await self(c,b)).life,'DEAD_FINAL');assert.equal((await self(c,a)).life,'ALIVE');await c.day();}await c.act(k,'official.8.night-kill',[a]);await c.advance();}
 assert.equal((await self(c,a)).life,'DEAD_FINAL');assert.equal((await self(c,b)).life,'DEAD_FINAL');assert.equal((await self(c,p)).roleNameOverride,'Dân thường');
 assert.equal((await c.events(p)).filter(e=>e.eventType==='RC01_CUPID_VILLAGER').length,1);
 assert(!(await c.events(k)).some(e=>e.eventType==='RC01_CUPID_VILLAGER'||e.eventType==='RC01_CUPID_PARTNER'));
 await c.replay();await h.restart();assert.equal((await self(c,p)).roleNameOverride,'Dân thường');
}));
for(const roles of [[8,25,29,31,64],[8,9,25,29,31,64],[8,25,29,31,64,74]])test('CORE01K Witch Normal '+roles.join(','),async()=>harness(async h=>{
 const c=await startNormal(h,roles),k=c.byRole[8],a=c.byRole[25],w=c.byRole[29],g=c.byRole[31],b=c.byRole[64],n=c.byRole[9];
 await c.act(b,'official.64.pair',[a,g]);await c.act(g,'official.31.guard',[a]);if(n)await c.act(n,'official.9.snow-protection',[a]);await c.act(k,'official.8.night-kill',[w]);await c.advance();
 assert.equal((await c.view(w)).phase,'WITCH_WINDOW');assert((await c.view(w)).nightConfirmation.canConfirm);assert.equal((await c.view(c.host)).hostProgress.allReceived,false);
 assert.deepEqual((await c.events(w)).filter(e=>e.eventType==='S15_DEEP_WITCH_PRELIMINARY').at(-1).payload.playerIds,[c.id(w)]);
 assert(!(await c.events(k)).some(e=>e.eventType==='S15_DEEP_WITCH_PRELIMINARY'));assert(!(await c.events(a)).some(e=>e.eventType==='PLAYER_ELIMINATED'));
 await h.restart();await c.act(w,'official.29.rescue',[w]);await c.act(w,'official.29.poison',[a]);assert.equal((await c.view(c.host)).hostProgress.allReceived,true);await c.advance();
 assert.equal((await self(c,w)).life,'ALIVE');assert.equal((await self(c,a)).life,'ALIVE');assert(!(await c.events(b)).some(e=>e.eventType==='S15_SCALE_BELL_OBSERVED'));await c.replay();await c.day();
 await c.act(k,'official.8.night-kill',[g]);await c.advance();assert.equal((await c.view(w)).nightConfirmation.canConfirm,false);assert.equal((await c.view(c.host)).hostProgress.allReceived,true);await c.advance();assert.equal((await self(c,g)).life,'DEAD_FINAL');assert((await c.events(b)).some(e=>e.eventType==='S15_SCALE_BELL_OBSERVED'));await c.replay();
}));
for(const roles of [[8,25,27,31,74],[8,9,25,27,74]])test('CORE01K Cupid pair victory '+roles.join(','),async()=>harness(async h=>{
 const c=await startNormal(h,roles),[k,a,p,m]=[8,25,27,74].map(r=>c.byRole[r]),d=c.byRole[31]??c.byRole[9];
 await c.act(p,'official.27.pair',[a,m]);await c.act(k,'official.8.night-kill',[p]);await c.advance();assert.equal((await self(c,p)).life,'DEAD_FINAL');
 await c.day();const group=(await c.view(a)).groupChat[0];assert.equal(group.canSend,true);const msg={channel:'GROUP',groupId:group.id,text:'pair private message',messageId:randomUUID()};
 assert.notEqual((await c.post('chat',msg,d)).status,200);assert.notEqual((await c.post('chat',msg,p)).status,200);ok(await c.post('chat',msg,a));assert((await c.events(m)).some(e=>e.payload.text===msg.text));assert(!(await c.events(d)).some(e=>e.payload.text===msg.text));await h.restart();await c.replay();
 await c.advance();await c.day(d,a);await c.advance();await c.day(k,a);const end=await c.view(a);assert.equal(end.completed,true);assert.deepEqual(new Set(end.winnerIds),new Set([c.id(a),c.id(m)]));await c.replay();
}));
for(const roles of [[8,25,27,29,74],[8,25,27,29,31,64,74]])test('CORE01K Cupid Witch rescue '+roles.join(','),async()=>harness(async h=>{
 const c=await startNormal(h,roles),[k,a,p,w,m]=[8,25,27,29,74].map(r=>c.byRole[r]),g=c.byRole[31];
 await c.act(p,'official.27.pair',[a,m]);if(g)await c.act(g,'official.31.guard',[w]);await c.act(k,'official.8.night-kill',[a]);await c.advance();
 assert.equal((await c.view(w)).phase,'WITCH_WINDOW');const notice=(await c.events(w)).filter(e=>e.eventType==='S15_DEEP_WITCH_PRELIMINARY').at(-1);assert.deepEqual(new Set(notice.payload.playerIds),new Set([c.id(a),c.id(m)]));
 await c.act(w,'official.29.rescue',[m]);const v=await c.view(w);assert(v.nightConfirmation.canConfirm);ok(await c.post('night-confirm',{phaseId:v.nightConfirmation.phaseId},w));assert.equal((await c.view(c.host)).hostProgress.allReceived,true);await c.advance();assert.equal((await self(c,a)).life,'ALIVE');assert.equal((await self(c,m)).life,'ALIVE');await h.restart();await c.replay();await c.day();
 await c.act(k,'official.8.night-kill',[a]);await c.advance();const next=await c.view(w);assert(!next.capabilities.find(x=>x.skillId==='official.29.rescue').available);ok(await c.post('night-confirm',{phaseId:next.nightConfirmation.phaseId},w));await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');assert.equal((await self(c,m)).life,'DEAD_FINAL');assert.equal((await self(c,p)).roleNameOverride,'Dân thường');await c.replay();
}));

// CORE-01L: bounded hibernation, rescue and prolonged life in real Normal rooms.
for(const roles of [[8,25,64,97],[8,74,97],[8,25,31,64,97],[8,9,25,64,97],[8,25,27,64,97],[8,25,27,74,97]])test('CORE01L seed Normal '+roles.join(','),async()=>harness(async h=>{
 const c=await startNormal(h,roles),k=c.byRole[8],s=c.byRole[97],a=c.byRole[25]??c.byRole[74],b=c.byRole[64],g=c.byRole[31],n=c.byRole[9],p=c.byRole[27];
 const seed='official.97.plant',cap=async()=> (await c.view(s)).capabilities.find(x=>x.skillId===seed);
 assert.equal((await cap()).remainingUses,2);assert.notEqual((await c.post('actions',command(seed,[c.id(s)]),s)).status,200);
 if(p)await c.act(p,'official.27.pair',[a,s]);if(b)await c.act(b,'official.64.pair',[a,s]);await c.act(s,seed,[a]);if(g)await c.act(g,'official.31.guard',[a]);if(n)await c.act(n,'official.9.snow-protection',[a]);await c.act(k,'official.8.night-kill',[a]);await c.advance();
 assert.equal((await cap()).remainingUses,1);
 if(g||n){assert.equal((await self(c,a)).life,'ALIVE');await c.day();assert(!(await cap()).eligibleTargetIds.includes(c.id(a)));await c.act(k,'official.8.night-kill',[a]);await c.advance();}
 assert.equal((await self(c,a)).life,'HIBERNATING');assert.equal((await c.view(a)).chat.canSend,false);assert(!(await c.events(k)).some(e=>e.eventType==='RC01_SEED_PLANTED'));if(b)assert(!(await c.events(b)).some(e=>e.eventType==='S15_SCALE_BELL_OBSERVED'));
 await h.restart();await c.replay();ok(await c.post('voting-open'));assert.notEqual((await c.post('votes',{...ballot(c.id(k)),expectedRevision:(await c.view(a)).revision},a)).status,200);ok(await c.post('voting-close'));assert.equal((await c.view(a)).nightConfirmation?.canConfirm,false);
 if(roles.length===3){await c.act(k,'official.8.night-kill',[a]);await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');assert(!(await c.events(s)).some(e=>e.eventType==='PLAYER_REVIVED'));}
 else {await c.advance();assert.equal((await self(c,a)).life,'ALIVE');assert.equal((await c.events(s)).filter(e=>e.eventType==='PLAYER_REVIVED'&&e.payload.playerId===c.id(a)).length,1);await c.day();await c.act(s,seed,[k]);await c.act(k,'official.8.night-kill',[a]);await c.advance();assert.equal((await self(c,a)).life,'DEAD_FINAL');assert.equal((await cap()).remainingUses,0);if(b)assert((await c.events(b)).some(e=>e.eventType==='S15_SCALE_BELL_OBSERVED'));if(p){assert.equal((await self(c,s)).life,'DEAD_FINAL');assert.equal((await self(c,p)).roleNameOverride,'Dân thường');}}
 await c.replay();await h.restart();assert.equal((await self(c,a)).life,'DEAD_FINAL');
}));
for(const roles of [[8,25,29,74,97],[8,25,27,29,31,64,97]])test('CORE01L seed rescue Normal '+roles.join(','),async()=>harness(async h=>{
 const c=await startNormal(h,roles),[k,a,w,s]=[8,25,29,97].map(r=>c.byRole[r]),p=c.byRole[27],b=c.byRole[64],g=c.byRole[31];
 if(p)await c.act(p,'official.27.pair',[a,s]);if(b)await c.act(b,'official.64.pair',[a,s]);if(g)await c.act(g,'official.31.guard',[w]);await c.act(s,'official.97.plant',[a]);await c.act(k,'official.8.night-kill',[a]);await c.advance();
 assert.equal((await c.view(w)).phase,'WITCH_WINDOW');assert((await c.events(w)).some(e=>e.eventType==='S15_DEEP_WITCH_PRELIMINARY'&&e.payload.playerIds.includes(c.id(a))));assert(!(await c.events(k)).some(e=>e.eventType==='S15_DEEP_WITCH_PRELIMINARY'));await h.restart();await c.act(w,'official.29.rescue',[a]);await c.advance();assert.equal((await self(c,a)).life,'ALIVE');await c.day();await c.act(k,'official.8.night-kill',[a]);await c.advance();await c.advance();assert.equal((await self(c,a)).life,'HIBERNATING');assert.equal((await self(c,s)).life,'ALIVE');await c.day();await c.advance();await c.advance();assert.equal((await self(c,a)).life,'ALIVE');await c.replay();
}));
for(const roles of [[8,25,29,51,64],[8,25,29,31,51,74]])test('CORE01L ferry rescue Normal '+roles.join(','),async()=>harness(async h=>{
 const c=await startNormal(h,roles),[k,a,w,f]=[8,25,29,51].map(r=>c.byRole[r]),b=c.byRole[64],g=c.byRole[31];const cap=async()=> (await c.view(f)).capabilities.find(x=>x.skillId==='official.51.ferry');
 if(b)await c.act(b,'official.64.pair',[a,f]);if(g)await c.act(g,'official.31.guard',[w]);await c.act(f,'official.51.ferry',[a]);await c.act(k,'official.8.night-kill',[a]);await c.advance();assert((await c.events(w)).some(e=>e.eventType==='S15_DEEP_WITCH_PRELIMINARY'&&e.payload.playerIds.includes(c.id(a))));await c.act(w,'official.29.rescue',[a]);await c.advance();assert.equal((await self(c,a)).life,'ALIVE');assert.equal((await cap()).remainingUses,2);await c.day();await c.act(f,'official.51.ferry',[a]);await c.act(k,'official.8.night-kill',[a]);await c.advance();await c.advance();assert.equal((await self(c,a)).life,'PROLONGED');assert.equal((await cap()).remainingUses,1);await h.restart();await c.day();assert.equal((await self(c,a)).life,'DEAD_FINAL');if(b)assert((await c.events(b)).some(e=>e.eventType==='S15_SCALE_BELL_OBSERVED'));await c.replay();
}));

test('CORE97 sleeping Cupid changes faction once after both partners die and wins after waking', () => harness(async h => {
  const c = await startNormal(h, [8,25,27,64,97]);
  const [knight, seer, cupid, bell, planter] = [8,25,27,64,97].map(id => c.byRole[id]);
  const changes = async user => (await c.events(user)).filter(e => e.eventType === 'RC01_CUPID_VILLAGER');

  // Reverse dependency order over HTTP. c.act also retries each command.
  await c.act(knight, 'official.8.night-kill', [cupid]);
  await c.act(planter, 'official.97.plant', [cupid]);
  await c.act(cupid, 'official.27.pair', [seer, bell]);
  await c.advance();
  assert.equal((await self(c, cupid)).life, 'HIBERNATING');
  assert.equal((await changes(cupid)).length, 0);
  await c.day(seer, planter);

  for (const partner of [seer, bell]) assert.equal((await self(c, partner)).life, 'DEAD_FINAL');
  const sleeping = await self(c, cupid);
  assert.equal(sleeping.life, 'HIBERNATING');
  assert.equal(sleeping.currentFaction, 'dan');
  assert.equal(sleeping.roleNameOverride, 'Dân thường');
  assert.equal((await c.view(cupid)).chat.canSend, false);
  assert.equal((await c.view(cupid)).nightConfirmation.canConfirm, false);
  assert.equal((await changes(cupid)).length, 1);
  for (const other of [knight, seer, bell, planter]) assert.equal((await changes(other)).length, 0);
  await h.restart();
  await c.replay();
  await c.advance();
  assert.equal((await self(c, cupid)).life, 'ALIVE');
  assert.equal((await c.events(planter)).filter(e => e.eventType === 'PLAYER_REVIVED' && e.payload.playerId === c.id(cupid)).length, 1);
  await c.day(knight, planter);
  const result = await c.view(cupid);
  assert.equal(result.completed, true);
  assert.deepEqual(new Set(result.winnerIds), new Set([c.id(cupid), c.id(planter)]));
  assert.equal((await changes(cupid)).length, 1);
  await c.replay();
}));
