import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {SqliteMultiplayerStore} from '../dist/backend/src/multiplayer/sqlite-store.js';
import {createMultiplayerServer} from '../dist/backend/src/multiplayer/server.js';
import {S13_SKILLS,isS14ChatDeck} from '../dist/backend/src/official/s13-mechanics.js';
import {NIGHTMARE_SKILL} from '../dist/backend/src/official/nightmare-rules.js';
import {APPROVED_RULESET_VERSION,LEGACY_RULESET_VERSION,RULESET_VERSION} from '../dist/shared/contracts/index.js';

test('judgment mute support stays pinned to the active mixed roster',()=>{
  const participants=[17,25,76].map(id=>({
    initialCharacterId:id,currentCharacterId:id,initialFaction:id===76?'soi':'dan',
    currentFaction:id===76?'soi':'dan',winLinks:[],life:'ALIVE'
  }));
  for(const ruleVersion of [LEGACY_RULESET_VERSION,RULESET_VERSION,APPROVED_RULESET_VERSION]){
    assert.equal(isS14ChatDeck({ruleVersion,participants,links:[]}),ruleVersion===APPROVED_RULESET_VERSION);
  }
});

async function start(t){
  const dir=mkdtempSync(join(tmpdir(),'core17-'));
  let app,base;
  const restart=async()=>{
    await app?.close();
    app=createMultiplayerServer(new SqliteMultiplayerStore(join(dir,'test.sqlite')),{officialRuleTestMode:true});
    base='http://127.0.0.1:'+await app.start();
  };
  t.after(async()=>{await app?.close();rmSync(dir,{recursive:true,force:true});});
  await restart();
  async function call(path,user,body){
    const response=await fetch(base+'/api/'+path,{
      method:body===undefined?'GET':'POST',
      headers:{'content-type':'application/json',connection:'close',...(user?{authorization:'Bearer '+user.token}:{})},
      body:JSON.stringify(body)
    });
    return response.json();
  }
  const roles=[17,25,76],users=[];
  for(const role of roles){
    const credentials={username:'judge'+role,password:randomUUID()+'Aa!'};
    await call('auth/register',null,credentials);
    const user=await call('auth/login',null,credentials);
    assert.ok(user.token);
    users.push(user);
  }
  const host=users[0];
  const {room}=await call('rooms',host,{name:'Judgment',capacity:roles.length});
  for(const u of users.slice(1))await call('rooms/'+room.id+'/join',u,{});
  await call('rooms/'+room.id+'/lock',host,{});
  const {game}=await call('rooms/'+room.id+'/games/start',host,{
    rulePack:'OFFICIAL_ROLE_INSPECTION_V1',characterIds:roles,idempotencyKey:randomUUID()
  });
  const request=(user,suffix='',body)=>call('games/'+game.gameId+suffix,user,body);
  const byRole={};
  for(const u of users){
    const view=(await request(u)).game;
    assert.equal(view.ruleVersion,APPROVED_RULESET_VERSION);
    byRole[view.players.find(p=>p.playerId===u.profile.id).self.currentCharacterId]=u;
  }
  const resolve=async phase=>assert.equal((await request(host,'/resolve',{})).resolution.phase,phase);
  return {byRole,request,host,users,resolve,restart,gameId:game.gameId};
}

for(const target of [25,76])test('VIS-02 #17 judgment in mixed roster against #'+target,async t=>{
  const archiveFlag=process.env.WV_ARCHIVED_RULE_REGRESSION;
  delete process.env.WV_ARCHIVED_RULE_REGRESSION;
  t.after(()=>{if(archiveFlag!==undefined)process.env.WV_ARCHIVED_RULE_REGRESSION=archiveFlag;});
  const {byRole,request,host,users,resolve,restart,gameId}=await start(t);
  const priest=byRole[17],wolf=byRole[76],id=role=>byRole[role].profile.id;
  const command=(role,skillId=S13_SKILLS.judgment)=>({skillId,targetIds:[id(role)],actionId:randomUUID(),idempotencyKey:randomUUID()});
  const submit=body=>request(priest,'/actions',body);
  assert.equal((await submit(command(target))).error.code,'OUT_OF_PHASE');
  await resolve('DAY_DISCUSS');
  assert.equal((await submit(command(17))).error.code,'TARGET_INVALID');
  const body=command(target);
  const {action,error}=await submit(body);
  assert.ifError(error);
  assert.deepEqual(action,{gameId,actionId:body.actionId,status:'ACCEPTED',duplicate:false,revision:action.revision});
  assert.equal((await submit(command(target===25?76:25))).error.code,'RESOURCE_INSUFFICIENT');
  await restart();
  assert.deepEqual((await submit(body)).action,{...action,duplicate:true});
  for(const u of users){
    const {events}=await request(u,'/events');
    assert.ok(!events.some(e=>['ACTION_ACCEPTED','S13_DAY_JUDGMENT_REVEALED'].includes(e.eventType)));
    assert.ok(!JSON.stringify(events).includes(body.actionId));
    const {game}=await request(u);
    assert.ok(game.players.filter(p=>p.playerId!==u.profile.id).every(p=>!p.self));
  }
  await resolve('NIGHT_COLLECT');
  await restart();
  assert.equal((await submit(body)).action.duplicate,true);
  for(const u of users){
    const notices=(await request(u,'/events')).events.filter(e=>e.eventType==='S13_DAY_JUDGMENT_REVEALED');
    assert.equal(notices.length,1);
    assert.equal(notices[0].targetId,id(target));
    assert.deepEqual(notices[0].payload,{
      actionId:body.actionId,sourcePlayerId:id(17),sourceRole:'Nữ Tu Huyết Thệ',revealedRole:target===25?'Tiên Tri':'Sói Ác Mộng'
    });
  }
  const nightmare=await request(wolf,'/actions',command(25,NIGHTMARE_SKILL));
  if(target===76)assert.equal(nightmare.error.code,'SKILL_LOCKED');
  else assert.equal(nightmare.action.status,'ACCEPTED');
  await resolve('DAY_DISCUSS');
  assert.equal((await submit(command(target))).error.code,'RESOURCE_INSUFFICIENT');
  assert.equal((await request(priest)).game.chat.muted,target===25);
  assert.equal((await request(byRole[25])).game.chat.muted,false);
  if(target===25){
    assert.equal((await request(priest,'/chat',{text:'mute',messageId:randomUUID()})).error.code,'UNAUTHORIZED');
    await request(host,'/voting-open',{});
    assert.ok((await request(priest,'/votes',{targetId:id(76),ballotId:randomUUID(),idempotencyKey:randomUUID()})).vote);
  }
  for(const u of users)assert.equal((await request(u,'/replay')).replay.verified,true);
});
