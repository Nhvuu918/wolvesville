/** CORE-01AG: isolated proof of two explicit #76 pack-bite instances under x2.
 * Not a registered adapter, HTTP command, or game coordinator path. Caller
 * supplies a trusted pre-attack snapshot and a resolved mechanical receipt.
 * Only the existing #11/#25/#76 composition, no protection, conversion or
 * simultaneous additional nightmare grant. Do not infer a global policy for
 * repeated targets or circular lock/grant dependencies from this proof.
 */
import {invariant} from '../common/errors.js';
import {clone,canonical} from '../common/canonical.js';
import type {GameState,GameAction,RandomRecord} from '../../../shared/contracts/index.js';
import {isApprovedRuleVersion} from '../../../shared/contracts/index.js';
import {RuleRegistry,makeRuleContext} from '../engine/rules.js';
import {validateAction,canResolveAccepted} from '../engine/validate.js';
import {participant} from '../engine/state.js';
import {NIGHTMARE_BITE,nightmareNormalDomain} from './peace-normal.js';
import {NIGHTMARE_STATUS,NIGHTMARE_USED} from './nightmare-rules.js';
import {registerS13Mechanics,applyS13Mechanic} from './s13-mechanics.js';
import {recordMechanicalChoice,mechanicalGrants,extraUseAllowance,type MechanicalChoice} from './upgrade-entitlement.js';

export function resolveUpgradedPackProof(state:GameState,prior:readonly MechanicalChoice[],grant:MechanicalChoice,base:GameAction,extra:GameAction){
 invariant(isApprovedRuleVersion(state.ruleVersion)&&nightmareNormalDomain(state)&&state.phase==='NIGHT_RESOLVE'&&!state.completed&&!state.nativeReleaseVersion&&!state.qaProfile&&!state.links.length&&!state.effects.length&&state.participants.map(p=>p.initialCharacterId).sort((a,b)=>a-b).join(',')==='11,25,76'&&state.participants.every(p=>p.life==='ALIVE'&&p.currentFaction===(p.currentCharacterId===76?'soi':'dan')&&!p.groupIds.length&&!p.winLinks.length&&p.effects.every(e=>e.kind===NIGHTMARE_STATUS||e.kind===NIGHTMARE_USED)),'RULE_UNRESOLVED','Isolated pre-attack upgrade proof only');
 const smith=participant(state,grant.actorId),wolf=participant(state,grant.targetId);
 invariant(smith.currentCharacterId===11&&wolf.currentCharacterId===76&&grant.kind==='UPGRADE','RULE_UNRESOLVED','Expected #11 -> #76 resolved grant');
 // A same-night nightmare use could itself require x2. Do not silently omit it.
 // Nor may a grant be accepted from a currently locked smith.
 invariant(!smith.skillLocks.length&&!smith.effects.some(e=>e.kind===NIGHTMARE_STATUS&&e.expiresAtRound===state.round)&&!wolf.effects.some(e=>e.kind===NIGHTMARE_USED&&e.payload?.round===state.round),'RULE_UNRESOLVED','Lock/grant dependency requires staged scheduler');
 invariant(prior.every(r=>r.round<state.round),'RULE_UNRESOLVED','Prior history must precede current grant');
 const history=recordMechanicalChoice(state,prior,grant);
 invariant([base,extra].every(a=>a.playerId===wolf.playerId&&a.skillId===NIGHTMARE_BITE&&a.gameId===state.gameId&&a.round===state.round&&a.phase==='NIGHT_COLLECT'&&a.ruleVersion===state.ruleVersion)&&base.actionId!==extra.actionId&&base.idempotencyKey!==extra.idempotencyKey&&![base.actionId,extra.actionId].includes(grant.actionId),'INVALID_ARGUMENT','Two distinct commands for this wolf and night required');
 // Same-target semantics and combined protection remain outside this proof.
 invariant(base.targetIds.length===1&&extra.targetIds.length===1&&base.targetIds[0]!==extra.targetIds[0],'RULE_UNRESOLVED','Proof requires two distinct targets');
 const registry=registerS13Mechanics(new RuleRegistry()),rule=registry.get(NIGHTMARE_BITE,state.ruleVersion),collect={...state,phase:'NIGHT_COLLECT' as const};
 validateAction(collect,base,rule,0,0);rule.validateSubmission?.(collect,base);
 invariant(extraUseAllowance(mechanicalGrants(history),{gameId:state.gameId,round:state.round,actorId:wolf.playerId,skillId:NIGHTMARE_BITE,baseResolved:true,extraAlreadyUsed:false,remainingCharges:null,kind:'PACK_BITE',packTargets:1})===1,'RESOURCE_INSUFFICIENT','No extra bite entitlement');
 validateAction(collect,extra,{...rule,maxUsesPerPhase:2},0,1);rule.validateSubmission?.(collect,extra);
 // Evaluate both intents on the same immutable pre-attack snapshot, before
 // applying either. No mid-batch victory or implicit third target.
 const working=clone(state), tape:RandomRecord[]=[];
 const effects=[base,extra].map(a=>{invariant(canResolveAccepted(working,a,rule)==='OK','SKILL_LOCKED','Bite locked');const e=rule.evaluate(working,a,makeRuleContext(working,a,tape));invariant(e.length===1&&e[0]!.type==='DEATH_TRANSITION'&&e[0]!.targetId===a.targetIds[0]&&e[0]!.causeId===a.playerId,'RULE_UNRESOLVED','Invalid bite effect');return e[0]!;});
 invariant(!tape.length&&canonical(working)===canonical(state),'RULE_UNRESOLVED','Unexpected pre-attack mutation');
 const outcomes=effects.map((effect,i)=>applyS13Mechanic(working,effect,[base,extra][i]!));
 invariant(outcomes.every(o=>o.type==='PLAYER_ELIMINATED'),'RULE_UNRESOLVED','Unexpected protection or reaction in isolated proof');
 return {state:working,history,outcomes};
}
