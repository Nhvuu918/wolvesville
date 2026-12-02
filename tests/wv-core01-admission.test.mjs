import test from 'node:test';
import assert from 'node:assert/strict';
import {NORMAL_DECKS,normalDeck,listNormalDecks,resolveCustomDeck,validateNormalComposition} from '../dist/backend/src/game/normal-decks.js';
import {lifeDevelopmentKey} from '../dist/backend/src/official/lifecycle-composition.js';
function environment(fn){
 const keys=['WV_LIFE_MODULES_DEV_NORMAL','NODE_ENV','WV_ARCHIVED_RULE_REGRESSION'];
 const before=keys.map(k=>process.env[k]); 
 try {for(const k of keys)delete process.env[k];fn();}
 finally{keys.forEach((k,i)=>before[i]===undefined?delete process.env[k]:process.env[k]=before[i]);}
}
test('CORE01 preserves all 16 legacy deck keys and unordered custom admission',()=>environment(()=>{
 assert.equal(listNormalDecks().length,16);
 for(const [key,ids] of Object.entries(NORMAL_DECKS)){
  assert.deepEqual(normalDeck(key),ids);
  assert.equal(resolveCustomDeck([...ids].reverse()).key,key);
 }
}));
test('CORE01 diagnoses invalid selections and fails closed',()=>environment(()=>{
 for(const [ids,code] of [[null,'INVALID_SELECTION'],[[],'INVALID_SELECTION'],[['8',25],'INVALID_SELECTION'],[[8,98],'UNKNOWN_ROLE'],[[8,8],'DUPLICATE_ROLE'],[[8,25,97],'UNVERIFIED_COMPOSITION'],[[8,31,25],'DEV_SCOPE_DISABLED']]){
  const r=validateNormalComposition(ids);assert.equal(r.ok,false);assert.equal(r.code,code);assert.ok(r.message);
  assert.equal(resolveCustomDeck(ids),undefined);
 }
 for(const key of [null,'__proto__','dev-life-modules:8,25,31','dev-life-modules:08,25,31'])assert.equal(normalDeck(key),undefined);
}));
test('CORE01 bounded composition validator is order independent and canonical keys cannot bypass it',()=>environment(()=>{
 process.env.WV_LIFE_MODULES_DEV_NORMAL='1';
 const scope=[[8,25,31],[8,31,74],[8,25,31,74],[8,25,31,64],[8,31,64,74],[8,25,31,64,74]];
 assert.equal(listNormalDecks().length,60);
 for(const ids of scope){
  const key=lifeDevelopmentKey(ids),r=validateNormalComposition([...ids].reverse());
  assert.equal(r.ok,true);assert.equal(r.deck.key,key);
  assert.deepEqual(normalDeck(key),ids);
 }
 for(const key of ['dev-life-modules:31,25,8','dev-life-modules:8,25,31,97','dev-life-modules:8,8,25,31','dev-life-modules:8,25,31,','dev-life-modules:8,25,031'])assert.equal(normalDeck(key),undefined);
 process.env.NODE_ENV='production';assert.equal(validateNormalComposition([8,25,31]).code,'DEV_SCOPE_DISABLED');
 assert.equal(normalDeck(lifeDevelopmentKey([8,25,31])),undefined);
 delete process.env.NODE_ENV;process.env.WV_ARCHIVED_RULE_REGRESSION='1';assert.equal(normalDeck(lifeDevelopmentKey([8,25,31])),undefined);
}));

import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {SqliteMultiplayerStore} from '../dist/backend/src/multiplayer/sqlite-store.js';
import {createMultiplayerServer} from '../dist/backend/src/multiplayer/server.js';
test('CORE01 custom configuration returns concrete reasons without changing room on rejection',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'wv-core01-'));let app;
 const keys=['WV_LIFE_MODULES_DEV_NORMAL','NODE_ENV','WV_ARCHIVED_RULE_REGRESSION'],before=keys.map(k=>process.env[k]);
 try{
  for(const k of keys)delete process.env[k];
  app=createMultiplayerServer(new SqliteMultiplayerStore(join(dir,'db.sqlite')),{officialRuleTestMode:false,integrationTestMode:false});
  const base='http://127.0.0.1:'+await app.start();let token;
  async function api(method,path,body){const r=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});return {status:r.status,...await r.json()};}
  const credentials={username:'core01_test',displayName:'Core Test',password:'CoreTestPassword_123'};
  assert.equal((await api('POST','/api/auth/register',credentials)).status,201);
  token=(await api('POST','/api/auth/login',credentials)).token;
  const created=await api('POST','/api/rooms',{name:'CORE01 test',capacity:3});assert.equal(created.status,201);
  const path='/api/rooms/'+created.room.id,initial=(await api('GET',path)).room;
  for(const ids of [[8,8,25],[8,25,97],[8,25,31]]){
   const result=await api('POST',path+'/configure',{characterIds:ids,expectedRevision:initial.revision});
   assert.equal(result.status,409);assert.equal(result.error.code,'INVALID_ROLES');
   assert.equal(result.error.message,validateNormalComposition(ids).message);
   assert.equal((await api('GET',path)).room.revision,initial.revision);
  }
 }finally{await app?.close();keys.forEach((k,i)=>before[i]===undefined?delete process.env[k]:process.env[k]=before[i]);rmSync(dir,{recursive:true,force:true});}
});

test('CORE01L all 68 DEV decks are unique and round-trip; production remains 16',()=>{
 const keys=['WV_LIFE_MODULES_DEV_NORMAL','WV_MIRROR_DEV_NORMAL','WV_DEFENSE_DEV_NORMAL','NODE_ENV','WV_ARCHIVED_RULE_REGRESSION'];const old=keys.map(k=>process.env[k]);
 try{delete process.env.NODE_ENV;delete process.env.WV_ARCHIVED_RULE_REGRESSION;for(const k of keys.slice(0,3))process.env[k]='1';
 const decks=listNormalDecks(),dev=decks.filter(d=>d.developmentScope);assert.equal(dev.length,68);assert.equal(decks.length,84);assert.equal(new Set(decks.map(d=>d.key)).size,84);assert.equal(new Set(decks.map(d=>[...d.characterIds].sort((a,b)=>a-b).join(','))).size,84);
 for(const d of dev){assert.deepEqual(normalDeck(d.key),d.characterIds);assert.equal(validateNormalComposition([...d.characterIds].reverse()).deck.key,d.key);}
 assert.equal(validateNormalComposition([8,25,27,29,97]).ok,false);assert.equal(validateNormalComposition([8,25,27,29,51,74]).ok,false);
 process.env.NODE_ENV='production';assert.equal(listNormalDecks().length,16);for(const d of dev){assert.equal(normalDeck(d.key),undefined);assert.equal(validateNormalComposition(d.characterIds).ok,false);}
 }finally{keys.forEach((k,i)=>old[i]===undefined?delete process.env[k]:process.env[k]=old[i]);}
});
