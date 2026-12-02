/** Full HTTP -> GameCoordinator -> Kernel -> persisted SQLite archive -> replay.
 * Tests have no pre-filled resolved effects and do not bypass the Engine. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {SqliteMultiplayerStore} from '../dist/backend/src/multiplayer/sqlite-store.js';
import {createMultiplayerServer} from '../dist/backend/src/multiplayer/server.js';
import {withKernel} from '../dist/backend/src/game/archive.js';
import {S13_SKILLS,S13_STATUS} from '../dist/backend/src/official/s13-mechanics.js';

async function setup(path=':memory:'){
 const store=new SqliteMultiplayerStore(path),app=createMultiplayerServer(store,{officialRuleTestMode:true});
 const port=await app.start(),base=`http://127.0.0.1:${port}`;
 const call=async(method,url,body,token)=>{const resp=await fetch(base+url,{method,headers:{'content-type':'application/json',connection:'close',...(token?{authorization:`Bearer ${token}`}:{})},body:body===undefined?undefined:JSON.stringify(body)});return {http:resp.status,...await resp.json()};};
 const user=async()=>{const name=`s13${randomUUID().replaceAll('-','').slice(0,16)}`;
  assert.equal((await call('POST','/api/auth/register',{username:name,password:'S13Strong2026Pass!'})).http,201);
  const u=await call('POST','/api/auth/login',{username:name,password:'S13Strong2026Pass!'});assert.equal(u.http,200);return u;};
 return {store,app,call,user};
}
async function match(c,roles){
 const users=await Promise.all(roles.map(()=>c.user())),host=users[0];
 const room=(await c.call('POST','/api/rooms',{name:'S13 Official Character Tests',capacity:roles.length},host.token)).room;
 for(const u of users.slice(1))assert.equal((await c.call('POST',`/api/rooms/${room.id}/join`,{},u.token)).http,200);
 assert.equal((await c.call('POST',`/api/rooms/${room.id}/lock`,{},host.token)).http,200);
 const r=await c.call('POST',`/api/rooms/${room.id}/games/start`,{rulePack:'OFFICIAL_ROLE_INSPECTION_V1',characterIds:roles,idempotencyKey:`start-${randomUUID()}`},host.token);
 assert.equal(r.http,201,JSON.stringify(r));
 const gameId=r.game.gameId,byRole={};
 for(const u of users){const v=await c.call('GET',`/api/games/${gameId}`,undefined,u.token);
  assert.equal(v.http,200);const role=v.game.players.find(x=>x.playerId===u.profile.id).self.currentCharacterId;byRole[role]=u;}
 return {gameId,host,users,byRole};
}
async function action(c,m,role,target,skill){
 return c.call('POST',`/api/games/${m.gameId}/actions`,{skillId:skill,targetIds:[m.byRole[target].profile.id],actionId:`act-${randomUUID()}`,idempotencyKey:`key-${randomUUID()}`},m.byRole[role].token);
}
async function resolve(c,m){return c.call('POST',`/api/games/${m.gameId}/resolve`,{},m.host.token);}
async function state(c,m){const game=await c.store.gameById(m.gameId);
 return withKernel(game.archive,false,(e,repo)=>({state:e.getInternalState(m.gameId),events:repo.events(m.gameId)}),true).value;
}
async function nextNight(c,m){const r=await resolve(c,m);assert.equal(r.http,200,JSON.stringify(r));assert.equal(r.resolution.phase,'NIGHT_COLLECT');}
async function checkReplay(c,m){for(const u of m.users){const r=await c.call('GET',`/api/games/${m.gameId}/replay`,undefined,u.token);assert.equal(r.http,200);assert.equal(r.replay.verified,true);}}
const life=(s,m,id)=>s.participants.find(p=>p.playerId===m.byRole[id].profile.id).life;
function evidence(characterIds,source,skill){console.log('# S13_CHARACTER_EVIDENCE '+JSON.stringify({characterIds,source,skill,authoritative:true,replay:true}));}

test('S13-01 #11 maintenance protects #25 from #76 nightmare in a real game session',{timeout:65000},async()=>{
 const c=await setup();try{
  const m=await match(c,[11,25,76]);
  assert.equal((await action(c,m,25,76,'official.25.inspect-role')).http,200);
  assert.equal((await action(c,m,76,25,'official.76.nightmare')).http,200);
  assert.equal((await action(c,m,11,25,S13_SKILLS.maintenance)).http,200);
  const r=await resolve(c,m);assert.equal(r.http,200,JSON.stringify(r));assert.equal(r.resolution.resolved,3);assert.equal(r.resolution.cancelled,0);
  const snapshot=await state(c,m);
  assert.equal(snapshot.events.filter(e=>e.eventType==='OFFICIAL_NIGHTMARE_RESISTED').length,1);
  assert.equal(snapshot.state.participants.find(p=>p.playerId===m.byRole[25].profile.id).effects.some(e=>e.kind===S13_STATUS.maintenance),true);
  const feedback=(await c.call('GET',`/api/games/${m.gameId}/feedback`,undefined,m.byRole[25].token)).feedback;
  assert.equal(feedback.items[0].resultType,'AURA_INFORMATION');assert.deepEqual(feedback.items[0].resultPayload,{verdict:'Ác',targetId:m.byRole[76].profile.id,context:'SEER_AURA'});
  const wrong=(await c.call('GET',`/api/games/${m.gameId}/events`,undefined,m.byRole[76].token)).events;
  assert.equal(wrong.some(e=>e.eventType==='OFFICIAL_NIGHTMARE_RESISTED'),false);
  await checkReplay(c,m);evidence([11],'character.json#11, VH08','maintenance-vs-nightmare');
 }finally{await c.app.close();}
});

test('S13-02 #16 antidote absorbs real #8 night attack; poison triggers next-night skill lock',{timeout:90000},async()=>{
 const c=await setup();try{
  let m=await match(c,[8,16,25]);
  assert.equal((await action(c,m,16,25,S13_SKILLS.antidote)).http,200);
  assert.equal((await action(c,m,8,25,'official.8.night-kill')).http,200);
  const r=await resolve(c,m);assert.equal(r.http,200,JSON.stringify(r));assert.equal(life((await state(c,m)).state,m,25),'ALIVE');
  assert.equal((await state(c,m)).events.some(e=>e.eventType==='OFFICIAL_ATTACK_BLOCKED'),true);
  await checkReplay(c,m);
  // Second night, without a new antidote, damage is committed; victory remains unresolved.
  await nextNight(c,m);assert.equal((await action(c,m,8,25,'official.8.night-kill')).http,200);
  const r2=await resolve(c,m);assert.equal(r2.http,200,JSON.stringify(r2));
  const now=await state(c,m);assert.equal(life(now.state,m,25),'DEAD_FINAL');assert.equal(now.state.completed,false);
  assert.equal(now.events.filter(e=>e.eventType==='PLAYER_ELIMINATED').length,1);
  evidence([16],'character.json#16','antidote');
  m=await match(c,[16,25,76]);
  assert.equal((await action(c,m,16,76,S13_SKILLS.poison)).http,200);
  assert.equal((await resolve(c,m)).http,200);
  assert.equal((await state(c,m)).state.participants.find(p=>p.playerId===m.byRole[76].profile.id).effects.some(e=>e.kind===S13_STATUS.poison),true);
  await nextNight(c,m);
  const denied=await action(c,m,76,25,'official.76.nightmare');assert.equal(denied.http,409,JSON.stringify(denied));assert.equal(denied.error.code,'SKILL_LOCKED');
  await checkReplay(c,m);evidence([16],'character.json#16','delayed-poison');
 }finally{await c.app.close();}
});

test('S13-03 #24 jail blocks inspection and absorbs a night attack; rule-private events',{timeout:70000},async()=>{
 const c=await setup();try{
  const m=await match(c,[8,24,25]);
  assert.equal((await action(c,m,25,8,'official.25.inspect-role')).http,200);
  assert.equal((await action(c,m,8,25,'official.8.night-kill')).http,200);
  assert.equal((await action(c,m,24,25,S13_SKILLS.jail)).http,200);
  const r=await resolve(c,m);assert.equal(r.http,200,JSON.stringify(r));
  const snap=await state(c,m);
  if(snap.state.ruleVersion==='wolvesville-official-v1.3.3'){for(const field of ['cancelled','resolved','randomDraws'])assert.equal(r.resolution[field],undefined);assert.equal(snap.events.filter(e=>e.eventType==='ACTION_CANCELLED'&&e.payload.reason==='SKILL_LOCKED').length,1);}else assert.equal(r.resolution.cancelled,1);
  assert.equal(life(snap.state,m,25),'ALIVE');
  const victimFeedback=(await c.call('GET',`/api/games/${m.gameId}/feedback`,undefined,m.byRole[25].token)).feedback;
  assert.equal(victimFeedback.items[0].resolutionStatus,'CANCELLED');
  for(const u of m.users){const events=(await c.call('GET',`/api/games/${m.gameId}/events`,undefined,u.token)).events;
   assert.equal(events.some(e=>e.eventType==='S13_OFFICIAL_EFFECT_APPLIED'),false);}
  await checkReplay(c,m);evidence([24],'character.json#24,VH79','jail-block-and-defense');
 }finally{await c.app.close();}
});

test('S13-04 #66 guard blocks lethal attack, persists and expires, uses 3 charges max',{timeout:70000},async()=>{
 const c=await setup();try{
  const m=await match(c,[8,25,66]);
  assert.equal((await action(c,m,66,25,S13_SKILLS.watch)).http,200);
  assert.equal((await action(c,m,8,25,'official.8.night-kill')).http,200);
  assert.equal((await resolve(c,m)).http,200);
  assert.equal(life((await state(c,m)).state,m,25),'ALIVE');
  await nextNight(c,m);assert.equal((await action(c,m,66,25,S13_SKILLS.watch)).http,200);
  assert.equal((await resolve(c,m)).http,200);
  await nextNight(c,m);assert.equal((await action(c,m,66,25,S13_SKILLS.watch)).http,200);
  assert.equal((await resolve(c,m)).http,200);
  await nextNight(c,m);const denied=await action(c,m,66,25,S13_SKILLS.watch);assert.equal(denied.http,409);assert.equal(denied.error.code,'RESOURCE_INSUFFICIENT');
  await checkReplay(c,m);evidence([66],'character.json#66,VH34','three-use-guard-attack-defense');
 }finally{await c.app.close();}
});

test('S13-05 #67 shield blocks real attack; exactly two shields per game',{timeout:70000},async()=>{
 const c=await setup();try{
  const m=await match(c,[8,25,67]);
  assert.equal((await action(c,m,67,25,S13_SKILLS.smith)).http,200);
  assert.equal((await action(c,m,8,25,'official.8.night-kill')).http,200);
  assert.equal((await resolve(c,m)).http,200);
  assert.equal(life((await state(c,m)).state,m,25),'ALIVE');
  await nextNight(c,m);assert.equal((await action(c,m,67,25,S13_SKILLS.smith)).http,200);
  assert.equal((await resolve(c,m)).http,200);
  await nextNight(c,m);const denied=await action(c,m,67,25,S13_SKILLS.smith);assert.equal(denied.http,409);assert.equal(denied.error.code,'RESOURCE_INSUFFICIENT');
  await checkReplay(c,m);evidence([67],'character.json#67,VH35,VH70','two-shield-defense');
 }finally{await c.app.close();}
});

test('S13-06 #59 day injury prevents next-night action and cannot silently kill on repeat',{timeout:70000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'wv-s13-stone-')),file=join(dir,'game.sqlite');let c,d;
 try{
  c=await setup(file);const m=await match(c,[25,59]);
  const r=await resolve(c,m);assert.equal(r.resolution.phase,'DAY_DISCUSS',JSON.stringify(r));
  assert.equal((await action(c,m,59,25,S13_SKILLS.stone)).http,200);
  assert.equal((await resolve(c,m)).resolution.phase,'NIGHT_COLLECT');
  assert.equal((await state(c,m)).state.round,2);
  const denied=await action(c,m,25,59,'official.25.inspect-role');assert.equal(denied.http,409,JSON.stringify(denied));assert.equal(denied.error.code,'SKILL_LOCKED');
  await checkReplay(c,m);
  const old=await state(c,m);await c.app.close();c=null;d=await setup(file);
  const after=await state(d,m);assert.deepEqual(after.state,old.state);
  await checkReplay(d,m);
  evidence([59],'character.json#59,VH31','day-injury-next-night-lock');
 }finally{await c?.app.close();await d?.app.close();rmSync(dir,{force:true,recursive:true});}
});

test('S13-07 #17 public judgment reveals only the certified wolf and permanently disables the skill',{timeout:70000},async()=>{
 const c=await setup();try{
  const m=await match(c,[17,25,76]);
  assert.equal((await resolve(c,m)).resolution.phase,'DAY_DISCUSS');
  assert.equal((await action(c,m,17,76,S13_SKILLS.judgment)).http,200);
  const r=await resolve(c,m);assert.equal(r.http,200,JSON.stringify(r));assert.equal(r.resolution.phase,'NIGHT_COLLECT');
  const s=await state(c,m);assert.equal(s.state.participants.find(p=>p.playerId===m.byRole[76].profile.id).skillLocks.includes('*'),true);
  const wolfAttempt=await action(c,m,76,25,'official.76.nightmare');assert.equal(wolfAttempt.http,409);assert.equal(wolfAttempt.error.code,'SKILL_LOCKED');
  for(const u of m.users){const events=(await c.call('GET',`/api/games/${m.gameId}/events`,undefined,u.token)).events;
   const notice=events.find(e=>e.eventType==='S13_DAY_JUDGMENT_REVEALED');assert(notice);
   assert.equal(notice.payload.revealedRole,'Sói Ác Mộng');assert.equal(notice.payload.sourceRole,'Nữ Tu Huyết Thệ');
   assert.equal(JSON.stringify(events).includes('S13_17_JUDGMENT_USED'),false);
  }
  await checkReplay(c,m);evidence([17],'character.json#17,SYS-10,VH57','public-day-judgment-wolf-permanent-lock');
 }finally{await c.app.close();}
});

test('CORE01Y jail bullet bypasses prison immunity, binds to current prisoner, and keeps cause private',{timeout:70000},async t=>{
 const archived=process.env.WV_ARCHIVED_RULE_REGRESSION;delete process.env.WV_ARCHIVED_RULE_REGRESSION;
 t.after(()=>{if(archived===undefined)delete process.env.WV_ARCHIVED_RULE_REGRESSION;else process.env.WV_ARCHIVED_RULE_REGRESSION=archived;});
 const c=await setup();try{
  const m=await match(c,[8,24,25]);
  assert.equal((await state(c,m)).state.ruleVersion,'wolvesville-official-v1.3.3');
  assert.equal((await action(c,m,24,25,S13_SKILLS.jailShot)).http,409);
  assert.equal((await action(c,m,24,25,S13_SKILLS.jail)).http,200);
  assert.equal((await action(c,m,24,8,S13_SKILLS.jailShot)).http,409);
  const unauthorized=await action(c,m,25,8,S13_SKILLS.jailShot);assert.equal(unauthorized.http,400);assert.equal(unauthorized.error.code,'UNAUTHORIZED');
  assert.equal((await action(c,m,25,8,'official.25.inspect-role')).http,200);
  assert.equal((await action(c,m,8,25,'official.8.night-kill')).http,200);
  assert.equal((await action(c,m,24,25,S13_SKILLS.jailShot)).http,200);
  assert.equal((await action(c,m,24,25,S13_SKILLS.jailShot)).http,409);
  const r=await resolve(c,m);assert.equal(r.http,200,JSON.stringify(r));
  const snap=await state(c,m);assert.equal(life(snap.state,m,25),'DEAD_FINAL');
  const ledger=snap.state.participants.find(p=>p.playerId===m.byRole[24].profile.id).effects;
  assert.equal(ledger.filter(e=>e.kind===S13_STATUS.used&&e.payload.skillId===S13_SKILLS.jailShot).length,1);
  assert.equal(snap.events.filter(e=>e.eventType==='OFFICIAL_ATTACK_BLOCKED').length,1);
  assert.equal(snap.events.filter(e=>e.eventType==='PLAYER_ELIMINATED').length,1);
  assert.equal(snap.events.filter(e=>e.eventType==='POST_ELIMINATION_CHAIN_CLOSED'&&e.payload.ruleId==='CORE01Y_CHAR_24_PRISON_SHOT').length,1);
  for(const u of m.users){const events=(await c.call('GET',`/api/games/${m.gameId}/events`,undefined,u.token)).events;
   const deaths=events.filter(e=>e.eventType==='PLAYER_ELIMINATED');assert.equal(deaths.length,1);assert.deepEqual(deaths[0].payload,{playerId:m.byRole[25].profile.id});assert.equal(deaths[0].actorId,undefined);assert(!events.some(e=>e.eventType==='OFFICIAL_ATTACK_BLOCKED'));}
  await checkReplay(c,m);
  await nextNight(c,m);assert.equal((await action(c,m,24,8,S13_SKILLS.jail)).http,200);
  const second=await action(c,m,24,8,S13_SKILLS.jailShot);assert.equal(second.http,409);assert.equal(second.error.code,'RESOURCE_INSUFFICIENT');
 }finally{await c.app.close();}
});

test('CORE01Y jailed Knight cannot attack; jailer can use single bullet on that prisoner',{timeout:70000},async t=>{
 const archived=process.env.WV_ARCHIVED_RULE_REGRESSION;delete process.env.WV_ARCHIVED_RULE_REGRESSION;
 t.after(()=>{if(archived===undefined)delete process.env.WV_ARCHIVED_RULE_REGRESSION;else process.env.WV_ARCHIVED_RULE_REGRESSION=archived;});
 const c=await setup();try{
  const m=await match(c,[8,24,25]);
  assert.equal((await action(c,m,8,25,'official.8.night-kill')).http,200);
  assert.equal((await action(c,m,24,8,S13_SKILLS.jail)).http,200);
  assert.equal((await action(c,m,24,8,S13_SKILLS.jailShot)).http,200);
  const r=await resolve(c,m);assert.equal(r.http,200,JSON.stringify(r));
  const snap=await state(c,m);assert.equal(life(snap.state,m,8),'DEAD_FINAL');assert.equal(life(snap.state,m,25),'ALIVE');
  assert.equal(snap.events.filter(e=>e.eventType==='PLAYER_ELIMINATED').length,1);
  assert.equal(snap.events.filter(e=>e.eventType==='ACTION_CANCELLED'&&e.payload.reason==='SKILL_LOCKED').length,1);
  await checkReplay(c,m);
  assert.equal(snap.state.completed,true);assert.deepEqual(new Set(snap.state.winnerIds),new Set([m.byRole[24].profile.id,m.byRole[25].profile.id]));
 }finally{await c.app.close();}
});

test('CORE01Y VH79 jail chat: anonymous two-party session, idempotency, privacy, closes at dawn',{timeout:70000},async t=>{
 const archived=process.env.WV_ARCHIVED_RULE_REGRESSION;delete process.env.WV_ARCHIVED_RULE_REGRESSION;
 t.after(()=>{if(archived===undefined)delete process.env.WV_ARCHIVED_RULE_REGRESSION;else process.env.WV_ARCHIVED_RULE_REGRESSION=archived;});
 const c=await setup();try{
  const m=await match(c,[8,24,25]),j=m.byRole[24],p=m.byRole[8],other=m.byRole[25],path=`/api/games/${m.gameId}`;
  const view=async u=>(await c.call('GET',path,undefined,u.token)).game;
  const events=async u=>(await c.call('GET',path+'/events',undefined,u.token)).events;
  const replay=async u=>(await c.call('GET',path+'/replay',undefined,u.token)).replay;
  assert.equal((await view(j)).jailChat,undefined);assert.equal((await view(p)).jailChat,undefined);
  assert.equal((await action(c,m,24,8,S13_SKILLS.jail)).http,200);
  const a=(await view(j)).jailChat,b=(await view(p)).jailChat;
  assert.equal(a.kind,'JAILER');assert.equal(a.prisonerId,p.profile.id);assert.deepEqual(b,{kind:'PRISONER',roleLabel:'Quản Ngục',sessionId:a.sessionId});assert.equal((await view(other)).jailChat,undefined);
  assert.deepEqual((await view(j)).capabilities.find(x=>x.skillId===S13_SKILLS.jailShot).eligibleTargetIds,[p.profile.id]);
  assert(!(await view(p)).capabilities.some(x=>x.skillId===S13_SKILLS.jailShot));
  const prevEvents=await events(other),prevReplay=await replay(other),rev=(await view(other)).revision;
  const msg={channel:'JAIL',sessionId:a.sessionId,text:'Hãy giải thích lựa chọn của bạn.',messageId:randomUUID()};
  const send=(u,m)=>c.call('POST',path+'/chat',m,u.token);
  assert.equal((await send(j,msg)).http,200);assert.equal((await send(j,msg)).chat.duplicate,true);
  assert.notEqual((await send(j,{...msg,text:'different'})).http,200);
  assert.notEqual((await send(other,{...msg,messageId:randomUUID()})).http,200);
  assert.notEqual((await send(p,{...msg,sessionId:'forged',messageId:randomUUID()})).http,200);
  assert.notEqual((await send(p,{...msg,targetId:j.profile.id,messageId:randomUUID()})).http,200);
  assert.equal((await send(p,{...msg,text:'Tôi đang trả lời.',messageId:randomUUID()})).http,200);
  for(const u of [j,p]){const messages=(await events(u)).filter(e=>e.eventType==='JAIL_CHAT_MESSAGE');assert.equal(messages.length,2);assert(messages.every(e=>!e.actorId&&!e.targetId&&!JSON.stringify(e.payload).includes(j.profile.id)));assert.deepEqual(messages.map(e=>e.payload.own),u===j?[true,false]:[false,true]);}
  assert.deepEqual(await events(other),prevEvents);assert.deepEqual(await replay(other),prevReplay);assert.equal((await view(other)).revision,rev);
  const resolved=await resolve(c,m);assert.equal(resolved.http,200,JSON.stringify(resolved));
  assert.equal((await view(j)).jailChat,undefined);assert.equal((await view(p)).jailChat,undefined);
  assert.notEqual((await send(p,{...msg,messageId:randomUUID()})).http,200);
  await nextNight(c,m);assert.equal((await action(c,m,24,25,S13_SKILLS.jail)).http,200);
  const second=(await view(j)).jailChat;assert.notEqual(second.sessionId,a.sessionId);assert.equal((await view(p)).jailChat,undefined);
  assert.notEqual((await send(p,{...msg,messageId:randomUUID()})).http,200);
  await checkReplay(c,m);
 }finally{await c.app.close();}
});

test('CORE01Y private jail session and bullet capability survive restart without exposing chat to outsider',{timeout:70000},async t=>{
 const archived=process.env.WV_ARCHIVED_RULE_REGRESSION;delete process.env.WV_ARCHIVED_RULE_REGRESSION;
 t.after(()=>{if(archived===undefined)delete process.env.WV_ARCHIVED_RULE_REGRESSION;else process.env.WV_ARCHIVED_RULE_REGRESSION=archived;});
 const dir=mkdtempSync(join(tmpdir(),'wv-jail-restart-')),db=join(dir,'game.sqlite');let c=await setup(db);
 try{
  const m=await match(c,[8,24,25]),j=m.byRole[24],p=m.byRole[8],other=m.byRole[25],path=`/api/games/${m.gameId}`;
  assert.equal((await action(c,m,24,8,S13_SKILLS.jail)).http,200);
  const session=(await c.call('GET',path,undefined,j.token)).game.jailChat.sessionId;
  const msg={channel:'JAIL',sessionId:session,text:'Restart privacy test',messageId:randomUUID()};
  assert.equal((await c.call('POST',path+'/chat',msg,j.token)).http,200);
  await c.app.close();c=await setup(db);
  assert.equal((await c.call('GET',path,undefined,p.token)).game.jailChat.sessionId,session);
  assert.equal((await c.call('GET',path,undefined,other.token)).game.jailChat,undefined);
  const events=async u=>(await c.call('GET',path+'/events',undefined,u.token)).events;
  assert.equal((await events(p)).filter(e=>e.eventType==='JAIL_CHAT_MESSAGE').length,1);
  assert.equal((await events(other)).filter(e=>e.eventType==='JAIL_CHAT_MESSAGE').length,0);
  assert.equal((await c.call('POST',path+'/chat',msg,j.token)).chat.duplicate,true);
  assert.equal((await action(c,m,24,8,S13_SKILLS.jailShot)).http,200);
  assert.equal((await resolve(c,m)).http,200);assert.equal((await state(c,m)).state.completed,true);
  await checkReplay(c,m);
 }finally{await c.app.close();rmSync(dir,{recursive:true,force:true});}
});
