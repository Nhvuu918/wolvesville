/** CORE-01AD: bounded x2 policy primitives, not a registered playable skill.
 * Q13-01 / SK-01 / SK-02: a resolved grant is scoped to its night; no
 * extra use without a valid base use and sufficient independent resources.
 * Call only with server-verified records (never a client payload). The future
 * window must persist these records, reserve charges and validate each target.
 */
import {invariant} from '../common/errors.js';
import {isApprovedRuleVersion,type GameState,type GameAction,type AcceptedAction} from '../../../shared/contracts/index.js';
import type {RuleAdapter} from '../engine/rules.js';
import {validateAction} from '../engine/validate.js';
import {participant} from '../engine/state.js';

export interface MechanicalChoice {
 readonly gameId:string; readonly round:number; readonly actorId:string;
 readonly targetId:string; readonly actionId:string; readonly kind:'UPGRADE'|'MAINTENANCE';
}
/** Record only after the engine has adjudicated locks/interference and the
 * choice has resolved. Separate from phase collection: no speculative buff. */
export function recordMechanicalChoice(s:GameState,history:readonly MechanicalChoice[],choice:MechanicalChoice):MechanicalChoice[]{
 invariant(!s.completed&&s.phase==='NIGHT_RESOLVE'&&choice.gameId===s.gameId&&choice.round===s.round,'OUT_OF_PHASE','Mechanical choice must resolve in its own night');
 invariant(isApprovedRuleVersion(s.ruleVersion),'RULE_UNRESOLVED','Upgrade proof requires the approved ruleset');
 const actor=participant(s,choice.actorId),target=participant(s,choice.targetId);
 invariant(actor.currentCharacterId===11&&actor.initialCharacterId===11,'UNAUTHORIZED','Mechanical choice requires role 11');
 invariant(target.life==='ALIVE'||target.life==='PROLONGED','TARGET_INVALID','Mechanical target is not alive');
 invariant(choice.kind==='UPGRADE'||choice.kind==='MAINTENANCE','INVALID_ARGUMENT','Invalid mechanical choice');
 invariant(typeof choice.actionId==='string'&&choice.actionId.length>0,'INVALID_ARGUMENT','Missing mechanical action ID');
 invariant(choice.kind!=='UPGRADE'||choice.actorId!==choice.targetId,'TARGET_INVALID','Self upgrade forbidden');
 invariant(history.every(h=>h.gameId===s.gameId&&Number.isSafeInteger(h.round)&&h.round>=1&&h.round<=s.round),'RULE_UNRESOLVED','Mechanical history belongs to another game or round');
 invariant(new Set(history.map(h=>h.actionId)).size===history.length&&new Set(history.map(h=>JSON.stringify([h.actorId,h.round]))).size===history.length&&history.every(h=>typeof h.actionId==='string'&&h.actionId.length>0&&s.participants.some(p=>p.playerId===h.actorId&&p.initialCharacterId===11)&&s.participants.some(p=>p.playerId===h.targetId)&&(h.kind==='MAINTENANCE'||h.kind==='UPGRADE'&&h.actorId!==h.targetId)),'RULE_UNRESOLVED','Corrupt mechanical history');
 invariant(history.filter(h=>h.actorId===choice.actorId&&h.kind==='UPGRADE').length<=2,'RULE_UNRESOLVED','Corrupt upgrade count');
 const duplicate=history.find(h=>h.actionId===choice.actionId);
 if(duplicate){invariant(duplicate.actorId===choice.actorId&&duplicate.targetId===choice.targetId&&duplicate.round===choice.round&&duplicate.kind===choice.kind,'IDEMPOTENCY_CONFLICT','Mechanical action ID reused');return history.map(h=>({...h}));}
 invariant(!history.some(h=>h.actorId===choice.actorId&&h.round===choice.round),'RESOURCE_INSUFFICIENT','Choose only maintenance or upgrade each night');
 invariant(choice.kind!=='UPGRADE'||history.filter(h=>h.actorId===choice.actorId&&h.kind==='UPGRADE').length<2,'RESOURCE_INSUFFICIENT','Two upgrades per match');
 return [...history.map(h=>({...h})),{...choice}];
}

export interface ResolvedX2Grant {readonly gameId:string;readonly round:number;readonly recipientId:string;readonly actionId:string}
/** Convert resolved #11 choices into grants. No mutation and no resource creation. */
export function mechanicalGrants(history:readonly MechanicalChoice[]):ResolvedX2Grant[]{
 return history.filter(h=>h.kind==='UPGRADE').map(h=>({gameId:h.gameId,round:h.round,recipientId:h.targetId,actionId:h.actionId}));
}
export interface ExtraUseRequest {
 readonly gameId:string;readonly round:number;readonly actorId:string;readonly skillId:string;
 /** This primitive handles only one-base-use skills. The caller must verify
  * the base action was resolved, belonged to this actor/skill/night, and was
  * not merely queued, skipped or cancelled. */
 readonly baseResolved:boolean; readonly extraAlreadyUsed:boolean;
 /** Remaining independent uses after the base action and all reservations.
  * null means an unlimited skill, not an unknown resource policy. */
 readonly remainingCharges:number|null;
 readonly kind:'ORDINARY'|'WITCH_RESCUE'|'PACK_BITE';
 /** Required for the VH05 exception: one rescue potion charged on the base use. */
 readonly baseRescuePotionCharged?:boolean;
 /** Required for VH74: total committed pack targets in this night, including base. */
 readonly packTargets?:number;
}
/** Returns 0 or 1; does not submit an action, spend a charge, choose a target,
 * open a window, or change the ordinary adapter's maxUsesPerPhase. Multiple
 * grants are an OR, never a multiplier (SK-01). */
export function extraUseAllowance(grants:readonly ResolvedX2Grant[],q:ExtraUseRequest):0|1{
 invariant(typeof q.gameId==='string'&&q.gameId.length>0&&typeof q.actorId==='string'&&q.actorId.length>0&&typeof q.skillId==='string'&&q.skillId.length>0&&Number.isSafeInteger(q.round)&&q.round>=1,'INVALID_ARGUMENT','Invalid extra use scope');
 invariant(typeof q.baseResolved==='boolean'&&typeof q.extraAlreadyUsed==='boolean','INVALID_ARGUMENT','Invalid extra use history');
 invariant(q.remainingCharges===null||Number.isSafeInteger(q.remainingCharges)&&q.remainingCharges>=0,'INVALID_ARGUMENT','Invalid charge balance');
 invariant(q.kind==='ORDINARY'||q.kind==='WITCH_RESCUE'||q.kind==='PACK_BITE','INVALID_ARGUMENT','Unknown x2 policy');
 if(q.kind==='PACK_BITE')invariant(Number.isSafeInteger(q.packTargets)&&q.packTargets!>=0&&q.packTargets!<=2,'RULE_UNRESOLVED','Missing or invalid pack target count');
 if(q.kind==='WITCH_RESCUE')invariant(q.skillId==='official.29.rescue','RULE_UNRESOLVED','VH05 applies only to the witch rescue');
 if(!q.baseResolved||q.extraAlreadyUsed||!grants.some(g=>g.gameId===q.gameId&&g.round===q.round&&g.recipientId===q.actorId))return 0;
 if(q.kind==='PACK_BITE'){invariant(q.packTargets!>0,'RULE_UNRESOLVED','Resolved base bite must have a committed target');if(q.packTargets===2)return 0;}
 if(q.kind==='WITCH_RESCUE'){invariant(q.baseRescuePotionCharged===true,'RULE_UNRESOLVED','Missing charged base rescue provenance');return 1;}
 return q.remainingCharges===null||q.remainingCharges>0?1:0;
}

/** Proof of the extra-action validator with the existing #25 adapter. Not
 * called by EngineService yet: its current night collection has no staged
 * upgrade/extra-choice window. Do not register this as a client entrypoint. */
export function validateUpgradedInspectionProof(s:GameState,rule:RuleAdapter,history:readonly MechanicalChoice[],base:GameAction,extra:GameAction,committedUses:number):AcceptedAction{
 invariant(isApprovedRuleVersion(s.ruleVersion)&&s.participants.map(p=>p.initialCharacterId).sort((a,b)=>a-b).join(',')==='11,25,76'&&s.participants.every(p=>p.initialCharacterId===p.currentCharacterId&&p.initialFaction===p.currentFaction)&&!s.links.length&&rule.characterId===25&&rule.skillId==='official.25.inspect-role'&&rule.maxUsesPerPhase===1&&rule.cost===undefined,'RULE_UNRESOLVED','Unverified upgraded inspection adapter or composition');
 invariant(base.gameId===s.gameId&&base.ruleVersion===s.ruleVersion&&base.round===s.round&&base.phase==='NIGHT_COLLECT'&&base.playerId===extra.playerId&&base.skillId===extra.skillId&&extra.skillId===rule.skillId&&base.actionId!==extra.actionId&&base.idempotencyKey!==extra.idempotencyKey,'INVALID_ARGUMENT','Extra use must follow its own distinct base action');
 invariant(committedUses===1,'RESOURCE_INSUFFICIENT','Exactly one authoritative base use required');
 let verified:MechanicalChoice[]=[];
 for(const h of [...history].sort((a,b)=>a.round-b.round)){
  // This proof has fixed roles; earlier resolved records may have targets now dead,
  // so validate the structural ledger separately from current live-target rules.
  invariant(h.gameId===s.gameId&&Number.isSafeInteger(h.round)&&h.round>=1&&h.round<=s.round&&h.actorId===s.participants.find(p=>p.initialCharacterId===11)?.playerId&&s.participants.some(p=>p.playerId===h.targetId)&&typeof h.actionId==='string'&&h.actionId.length>0&&(h.kind==='MAINTENANCE'||h.kind==='UPGRADE'&&h.actorId!==h.targetId),'RULE_UNRESOLVED','Invalid mechanical receipt');
  invariant(!verified.some(v=>v.actionId===h.actionId||v.round===h.round),'RULE_UNRESOLVED','Duplicate mechanical receipt');
  verified.push(h);
 }
 invariant(verified.filter(h=>h.kind==='UPGRADE').length<=2,'RULE_UNRESOLVED','Corrupt upgrade count');
 const grants=mechanicalGrants(verified);
 invariant(extraUseAllowance(grants,{gameId:s.gameId,round:s.round,actorId:extra.playerId,skillId:extra.skillId,baseResolved:true,extraAlreadyUsed:false,remainingCharges:null,kind:'ORDINARY'})===1,'RESOURCE_INSUFFICIENT','No extra use entitlement');
 // Both commands must satisfy the original adapter, not merely the extra one.
 validateAction(s,base,rule,0,0);
 rule.validateSubmission?.(s,base);
 const scopedRule={...rule,maxUsesPerPhase:2};
 const accepted=validateAction(s,extra,scopedRule,0,committedUses);
 scopedRule.validateSubmission?.(s,extra);
 return accepted;
}
