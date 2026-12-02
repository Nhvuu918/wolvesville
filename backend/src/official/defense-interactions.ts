/** CORE-01E: source-backed defense primitives for #1/#75. These are not
 * registered playable skills. Callers must establish attack eligibility and
 * apply lethal intents through the authoritative death/rescue pipeline.
 * Only native #31/#9 layers are supported here; trap, stolen-layer provider
 * attribution, transformations, links and other protection kinds are gated.
 */
import {isApprovedRuleVersion,type GameState,type Participant,type Status} from '../../../shared/contracts/index.js';
import {invariant} from '../common/errors.js';
import {participant} from '../engine/state.js';
import {GUARD_LAYER,SNOW_LAYER} from './support-rules.js';
export const THEFT_USED='CORE01E_THEFT_USED';
export const STOLEN_SHIELD='CORE01E_STOLEN_SHIELD';
export const FRENZY_USED='CORE01E_FRENZY_USED';
export const BEAST_TRAP='S15_77_TRAP';
/** CORE-01AB: closed resolver proof only, not a room/deck admission. The exact
 * two proof compositions contain one native defense provider and one opposing
 * independent attacker. No public API can create them via the DEFENSE gate.
 * A full game still needs accepted-action collision and victory-chain proof. */
export function stolenShieldAttackProofDomain(s:GameState):boolean{
 const ids=s.participants.map(p=>p.initialCharacterId).sort((a,b)=>a-b).join(',');
 return s.defenseDevelopmentScope==='DEFENSE-1-SINGLE-WOLF'&&isApprovedRuleVersion(s.ruleVersion)&&['1,8,9,25','1,8,25,31'].includes(ids)&&!s.links.length&&s.participants.every(p=>p.currentCharacterId===p.initialCharacterId&&p.initialFaction===(p.initialCharacterId===1?'soi':p.initialCharacterId===8?'phe3':'dan')&&p.currentFaction===p.initialFaction&&!p.winLinks.length&&!p.skillLocks.length&&['ALIVE','DEAD_FINAL'].includes(p.life)&&p.effects.every(e=>[GUARD_LAYER,SNOW_LAYER,'OFFICIAL_31_LAST_GUARD','OFFICIAL_9_USED_TARGET',THEFT_USED,STOLEN_SHIELD].includes(e.kind)));
}

/** CORE-01I: the sole defense in this admitted composition is #77. */
export function beastTrapScope(s:GameState):boolean{
 return s.defenseDevelopmentScope==='DEFENSE-1-SINGLE-WOLF'&&s.participants.length===4&&[25,74,75,77].every(id=>s.participants.some(p=>p.initialCharacterId===id&&p.currentCharacterId===id&&p.initialFaction===p.currentFaction))&&!s.links.length&&s.participants.every(p=>!p.winLinks.length&&['ALIVE','DEAD_FINAL'].includes(p.life));
}
export function activeBeastTrap(s:GameState,target:Participant):Status|undefined{
 invariant(beastTrapScope(s)&&s.phase==='NIGHT_RESOLVE'&&!s.completed,'RULE_UNRESOLVED','Unverified beast trap scope');
 const layers=target.effects.filter(e=>e.kind===BEAST_TRAP&&e.expiresAtRound===s.round);
 invariant(layers.length<=1&&layers.every(e=>e.payload?.startedAtRound===s.round&&s.participants.some(p=>p.playerId===e.sourceId&&p.currentCharacterId===77&&p.life==='ALIVE')),'RULE_UNRESOLVED','Invalid beast trap provenance');
 return layers[0];
}

/** Existing effects are appended in actual application order by support-rules.
 * Stable sort by start round preserves that order within a round (VH08/SK-04).
 * Fail closed on malformed active native layers rather than inventing provenance.
 */
export function activeNativeDefenseLayers(s:GameState,target:Participant):Status[]{
 if(!['NIGHT_RESOLVE','WITCH_WINDOW'].includes(s.phase))return [];
 const layers=target.effects.filter(e=>[GUARD_LAYER,SNOW_LAYER].includes(e.kind));
 for(const e of layers){
  const start=e.payload?.startedAtRound;
  invariant(typeof start==='number'&&Number.isSafeInteger(start)&&start>=1&&e.expiresAtRound===start+(e.kind===SNOW_LAYER?1:0),'RULE_UNRESOLVED','Invalid native defense duration');
  if(start<=s.round&&e.expiresAtRound>=s.round){
   invariant(s.participants.some(p=>p.playerId===e.sourceId&&p.currentCharacterId===(e.kind===SNOW_LAYER?9:31)),'RULE_UNRESOLVED','Invalid native defense provider');
  }
 }
 const active=layers.filter(e=>Number(e.payload?.startedAtRound)<=s.round&&e.expiresAtRound!>=s.round);
 invariant(new Set(active.map(e=>e.id)).size===active.length,'RULE_UNRESOLVED','Duplicate native defense layer');
 return active.sort((a,b)=>Number(a.payload?.startedAtRound)-Number(b.payload?.startedAtRound));
}
function checkDomain(s:GameState,role:number,actorId:string,targetId:string){
 invariant(s.phase==='NIGHT_RESOLVE'&&!s.completed,'OUT_OF_PHASE','Defense interaction requires night resolution');
 // Deliberately narrow: no claim about other sources of protection, immunity,
 // rescue, trap reflection or changing roles. Not a Normal admission policy.
 invariant(!s.links.length&&s.participants.every(p=>([1,9,25,31,74,75].includes(p.initialCharacterId)||role===1&&p.initialCharacterId===8&&stolenShieldAttackProofDomain(s)||role===1&&p.initialCharacterId===87||role===75&&p.initialCharacterId===77&&beastTrapScope(s))&&p.initialCharacterId===p.currentCharacterId&&p.initialFaction===p.currentFaction&&!p.winLinks.length&&['ALIVE','DEAD_FINAL'].includes(p.life)),'RULE_UNRESOLVED','Unverified defense interaction domain');
 const actor=participant(s,actorId),target=participant(s,targetId);
 invariant(actor.currentCharacterId===role&&actor.currentFaction==='soi'&&actor.life==='ALIVE','UNAUTHORIZED','Wrong defense interaction actor');
 invariant(actorId!==targetId&&target.life==='ALIVE','TARGET_INVALID','Invalid defense interaction target');
 return {actor,target};
}
/** VH72/SK-04: a failed search does not consume the one successful theft.
 * The replacement shield is a distinct one-hit, indefinite layer. Keep source
 * provenance for future provider-attribution work, never expose it publicly. */
export function stealNativeDefense(s:GameState,actorId:string,targetId:string,actionId:string):{stolen:boolean;layerId?:string}{
 const {actor,target}=checkDomain(s,1,actorId,targetId);
 invariant(!actor.effects.some(e=>e.kind===THEFT_USED||e.kind===STOLEN_SHIELD),'RESOURCE_INSUFFICIENT','One successful theft per match');
 invariant(!target.effects.some(e=>e.kind===STOLEN_SHIELD),'RULE_UNRESOLVED','Stolen-layer theft interaction unverified');
 const layer=activeNativeDefenseLayers(s,target)[0];
 if(!layer)return {stolen:false};
 target.effects=target.effects.filter(e=>e.id!==layer.id);
 actor.effects.push({id:`theft-used-${actionId}`,kind:THEFT_USED,payload:{actionId,round:s.round,sourceRule:'VH72/SK-04'}},
 {id:`stolen-shield-${actionId}`,kind:STOLEN_SHIELD,sourceId:layer.sourceId,payload:{originalLayerId:layer.id,originalKind:layer.kind,round:s.round,sourceRule:'VH72/SK-04'}});
 return {stolen:true,layerId:layer.id};
}
/** Caller must first establish that this is a covered, non-piercing night
 * attack. The primitive only consumes the stolen layer, not other defenses. */
export function consumeStolenNightShield(s:GameState,targetId:string):boolean{
 invariant(['NIGHT_RESOLVE','WITCH_WINDOW'].includes(s.phase)&&!s.completed,'OUT_OF_PHASE','Stolen shield requires a night attack');
 const target=participant(s,targetId),layers=target.effects.filter(e=>e.kind===STOLEN_SHIELD);
 if(!layers.length)return false;
 const used=target.effects.filter(e=>e.kind===THEFT_USED);
 invariant(target.life==='ALIVE'&&target.currentCharacterId===1&&layers.length===1&&used.length===1,'RULE_UNRESOLVED','Invalid stolen shield ledger');
 const layer=layers[0]!,receipt=used[0]!,actionId=receipt.payload?.actionId,round=receipt.payload?.round,original=layer.payload?.originalLayerId,kind=layer.payload?.originalKind;
 // CORE-01AC: verify the exact ledger written by stealNativeDefense before
 // consuming. A corrupt restored snapshot must not invent a survival or a
 // second charge. A dead original provider remains valid (VH72).
 invariant(typeof actionId==='string'&&actionId.length>0&&receipt.id===`theft-used-${actionId}`&&layer.id===`stolen-shield-${actionId}`&&
  typeof round==='number'&&Number.isSafeInteger(round)&&round>=1&&round<=s.round&&layer.payload?.round===round&&
  receipt.payload?.sourceRule==='VH72/SK-04'&&layer.payload?.sourceRule==='VH72/SK-04'&&layer.expiresAtRound===undefined&&
  (kind===GUARD_LAYER||kind===SNOW_LAYER)&&typeof original==='string'&&original.length>0&&
  s.participants.some(p=>p.playerId===layer.sourceId&&p.currentCharacterId===(kind===SNOW_LAYER?9:31))&&
  !s.participants.some(p=>p.effects.some(e=>e.id===original)),'RULE_UNRESOLVED','Invalid stolen shield provenance');
 target.effects=target.effects.filter(e=>e.id!==layer.id);
 return true;
}
/** VH42/Q13-10: build distinct lethal intents for the target and every living
 * provider of an eligible layer. Never directly mutate life, emit public events,
 * consume other shields, or evaluate winners here. A future transactional caller
 * must validate the chosen bite and settle the entire chain. */
export function prepareNativeFrenzy(s:GameState,actorId:string,targetId:string,actionId:string):{victimIds:string[];layerIds:string[]}{
 const {actor,target}=checkDomain(s,75,actorId,targetId);
 invariant(!actor.effects.some(e=>e.kind===FRENZY_USED),'RESOURCE_INSUFFICIENT','One frenzy activation per match');
 invariant(!target.effects.some(e=>e.kind===STOLEN_SHIELD),'RULE_UNRESOLVED','Stolen-layer provider attribution unverified');
 const layers=activeNativeDefenseLayers(s,target);
 const victims=new Set([targetId]);
 for(const layer of layers){const provider=participant(s,layer.sourceId!);if(provider.life==='ALIVE')victims.add(provider.playerId);}
 actor.effects.push({id:`frenzy-used-${actionId}`,kind:FRENZY_USED,payload:{actionId,round:s.round,sourceRule:'VH42/Q13-10'}});
 return {victimIds:[...victims],layerIds:layers.map(e=>e.id)};
}
