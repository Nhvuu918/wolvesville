import test from 'node:test';
import assert from 'node:assert/strict';
import {APPROVED_RULESET_VERSION} from '../dist/shared/contracts/index.js';
import {RuleRegistry,makeRuleContext} from '../dist/backend/src/engine/rules.js';
import {resolveEffectRoute} from '../dist/backend/src/engine/effect-dispatch.js';
import {registerOfficialKnight,KNIGHT_SKILL} from '../dist/backend/src/official/solo-rules.js';
import {registerOfficialSupport,SUPPORT_SKILLS,GUARD_LAYER,SNOW_LAYER} from '../dist/backend/src/official/support-rules.js';
import {stolenShieldAttackProofDomain,STOLEN_SHIELD,THEFT_USED} from '../dist/backend/src/official/defense-interactions.js';
import {validateNormalComposition,listNormalDecks} from '../dist/backend/src/game/normal-decks.js';
import {registerS13Mechanics} from '../dist/backend/src/official/s13-mechanics.js';
import {THEFT_SKILL,THIEF_BITE} from '../dist/backend/src/official/defense-development.js';
const registry=new RuleRegistry();registerOfficialKnight(registry);registerOfficialSupport(registry);registerS13Mechanics(registry);
const player=role=>({playerId:`p${role}`,initialCharacterId:role,currentCharacterId:role,initialFaction:role===1?'soi':role===8?'phe3':'dan',currentFaction:role===1?'soi':role===8?'phe3':'dan',life:'ALIVE',publicReportedDead:false,resources:{},effects:[],skillLocks:[],winLinks:[],groupIds:[]});
const state=provider=>({gameId:'proof',roomId:'proof',ruleVersion:APPROVED_RULESET_VERSION,characterHash:'proof',seed:'proof',revision:0,phase:'NIGHT_RESOLVE',round:1,participants:[1,8,25,provider].map(player),links:[],effects:[],randomCursor:0,completed:false,winnerIds:[],defenseDevelopmentScope:'DEFENSE-1-SINGLE-WOLF'});
const p=(s,n)=>s.participants.find(x=>x.playerId===`p${n}`);
function apply(s,actor,target,skill,suffix=''){
 const actionId=`${actor}-${target}-${s.round}-${suffix}`,a={actionId,gameId:s.gameId,playerId:`p${actor}`,skillId:skill,targetIds:[`p${target}`],phase:'NIGHT_COLLECT',round:s.round,timestamp:1,payload:{},idempotencyKey:actionId,ruleVersion:s.ruleVersion};
 const r=registry.get(skill,s.ruleVersion),route=resolveEffectRoute(r,a);
 r.validateSubmission?.(s,a);const effects=r.evaluate(s,a,makeRuleContext(s,a,[]));assert.equal(effects.length,1);return route.apply(s,effects[0],a);
}
const hit=(s,target,suffix)=>apply(s,8,target,KNIGHT_SKILL,suffix);
const protect=(s,provider,target)=>apply(s,provider,target,SUPPORT_SKILLS[provider]);
const steal=(s,target,suffix)=>{const result=apply(s,1,target,THEFT_SKILL,suffix);assert.equal(result.type,'CORE01F_THEFT_RESOLVED');return result.payload;};
for(const provider of [9,31])test(`CORE01AB ${provider}: actual Knight adapter spends stolen shield once; later hit kills`,()=>{
 let s=state(provider);assert(stolenShieldAttackProofDomain(s));protect(s,provider,25);assert.equal(steal(s,25,'steal').stolen,true);
 assert.equal(p(s,25).effects.filter(e=>[GUARD_LAYER,SNOW_LAYER].includes(e.kind)).length,0);
 // Stolen shield persists beyond the original layer expiry and provider death.
 p(s,provider).life='DEAD_FINAL';p(s,provider).publicReportedDead=true;s.round=4;s=JSON.parse(JSON.stringify(s));
 const first=hit(s,1);assert.equal(first.type,'OFFICIAL_ATTACK_BLOCKED');assert(first.payload.sourceRules.includes('VH72'));assert.equal(p(s,1).life,'ALIVE');assert(!p(s,1).publicReportedDead);assert(!p(s,1).effects.some(e=>e.kind===STOLEN_SHIELD));assert(p(s,1).effects.some(e=>e.kind===THEFT_USED));
 assert.throws(()=>steal(s,25,'again'),{code:'RESOURCE_INSUFFICIENT'});
 s.round++;assert.equal(hit(s,1).type,'PLAYER_ELIMINATED');assert.equal(p(s,1).life,'DEAD_FINAL');assert(p(s,1).publicReportedDead);
});
for(const provider of [9,31])test(`CORE01AB ${provider}: theft transfers protection away from original recipient`,()=>{
 const s=state(provider);protect(s,provider,25);assert(steal(s,25,'steal').stolen);assert.equal(hit(s,25).type,'PLAYER_ELIMINATED');assert(p(s,1).effects.some(e=>e.kind===STOLEN_SHIELD));
});
test('CORE01AB no successful theft: no extra shield is invented',()=>{const s=state(9);assert.equal(steal(s,25,'miss').stolen,false);assert.equal(hit(s,1).type,'PLAYER_ELIMINATED');});
test('CORE01AB native protection without theft follows existing guard/snow rules',()=>{for(const provider of [9,31]){const s=state(provider);protect(s,provider,1);assert.equal(hit(s,1).type,'OFFICIAL_ATTACK_BLOCKED');assert.equal(p(s,1).effects.some(e=>[GUARD_LAYER,SNOW_LAYER].includes(e.kind)),provider===31);}});
test('CORE01AB overlapping native and stolen layer stays fail-closed; no mutation',()=>{for(const provider of [9,31]){const s=state(provider);protect(s,provider,25);steal(s,25,'steal');s.round++;protect(s,provider,1);const before=structuredClone(s);assert.throws(()=>hit(s,1),{code:'RULE_UNRESOLVED'});assert.deepEqual(s,before);}});
test('CORE01AB proof scope rejects other role, changed faction, unknown effect and old version',()=>{for(const change of [s=>s.participants.push(player(74)),s=>p(s,1).currentFaction='dan',s=>p(s,1).effects.push({id:'x',kind:'UNKNOWN'}),s=>s.ruleVersion='wolvesville-official-v1.3.2']){const s=state(9);change(s);assert.equal(stolenShieldAttackProofDomain(s),false);const before=structuredClone(s);assert.throws(()=>hit(s,1),{code:'RULE_UNRESOLVED'});assert.deepEqual(s,before);}});
test('CORE01AB proof compositions not admitted even with all development flags; no production leak',()=>{const keys=['WV_NATIVE_DEV_NORMAL','WV_LIFE_MODULES_DEV_NORMAL','WV_MIRROR_DEV_NORMAL','WV_DEFENSE_DEV_NORMAL','NODE_ENV','WV_ARCHIVED_RULE_REGRESSION','WV_APPROVED_NORMAL_RELEASES'];const old=keys.map(k=>process.env[k]);try{for(const k of keys.slice(0,4))process.env[k]='1';for(const k of keys.slice(4))delete process.env[k];assert.equal(listNormalDecks().length,126);for(const ids of [[1,8,9,25],[1,8,25,31]])assert.equal(validateNormalComposition(ids).ok,false);process.env.NODE_ENV='production';assert.equal(listNormalDecks().length,16);for(const ids of [[1,8,9,25],[1,8,25,31]])assert.equal(validateNormalComposition(ids).ok,false);}finally{keys.forEach((k,i)=>old[i]===undefined?delete process.env[k]:process.env[k]=old[i]);}});

test('CORE01AB proof enables only theft and Knight attack, not pack bite in unadmitted composition',()=>{const s=state(9);const before=structuredClone(s);assert.throws(()=>apply(s,1,25,THIEF_BITE),{code:'RULE_UNRESOLVED'});assert.deepEqual(s,before);});

// CORE-01AC: an invalid persisted ledger must not turn into a free shield.
for(const [label,corrupt] of [
 ['missing source',(_s,l)=>{delete l.sourceId;}],
 ['incorrect source',(_s,l)=>{l.sourceId='p25';}],
 ['mismatched action',(_s,l)=>{l.id='stolen-shield-unrelated';}],
 ['duplicate receipt',(s,_l,r)=>{p(s,1).effects.push({...r});}],
 ['future round',(_s,l,r)=>{l.payload.round=99;r.payload.round=99;}],
 ['mismatched round',(_s,l)=>{l.payload.round=0;}],
 ['unexpected expiry',(_s,l)=>{l.expiresAtRound=2;}],
 ['duplicate original layer',(s,l)=>{p(s,25).effects.push({id:l.payload.originalLayerId,kind:SNOW_LAYER,sourceId:'p9',expiresAtRound:2,payload:{startedAtRound:1}});}],
 ['incorrect original kind',(_s,l)=>{l.payload.originalKind=GUARD_LAYER;}]
])test(`CORE01AC corrupted stolen shield ${label}: fail closed without mutation`,()=>{let s=state(9);protect(s,9,25);steal(s,25,'steal');s=JSON.parse(JSON.stringify(s));const l=p(s,1).effects.find(e=>e.kind===STOLEN_SHIELD),r=p(s,1).effects.find(e=>e.kind===THEFT_USED);corrupt(s,l,r);const before=structuredClone(s);assert.throws(()=>hit(s,1),{code:'RULE_UNRESOLVED'});assert.deepEqual(s,before);});
