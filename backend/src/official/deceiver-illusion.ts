/** CORE-33-DEV-01. Opt-in engine experiment only. No Normal registration.
 * Character #33 grants one illusion. Night commitment, duration and the
 * aura-only interpretation of legacy NV36 are isolated DEV decisions. */
import type {GameAction,GameState,Effect,Participant} from '../../../shared/contracts/index.js';
import {APPROVED_RULESET_VERSION} from '../../../shared/contracts/index.js';
import {applyOfficialInspection} from './inspection-effects.js';
import {invariant} from '../common/errors.js';
import {participant} from '../engine/state.js';
import type {RuleRegistry} from '../engine/rules.js';
import {isFinalRevengeDeck} from './post-hanging-revenge.js';
import {NATIVE_DEV_SCOPE,nativeDevelopmentEnabled} from './native-development.js';
import {S13_STATUS,s13UseCount} from './s13-mechanics.js';

export const ILLUSION_SKILL='dev.33.illusion';
export const ILLUSION_RULE='CORE-33-DEV-01';

function inScope(s:GameState):boolean {
  return s.ruleVersion===APPROVED_RULESET_VERSION && s.nativeDevelopmentScope===NATIVE_DEV_SCOPE &&
    !s.nativeReleaseVersion && !s.qaProfile && isFinalRevengeDeck(s);
}

function check(s:GameState,a:GameAction):Participant {
  invariant(nativeDevelopmentEnabled() && inScope(s),'RULE_UNRESOLVED','Isolated illusion scope required');
  const actor=participant(s,a.playerId);
  invariant(actor.currentCharacterId===33 && a.skillId===ILLUSION_SKILL,'UNAUTHORIZED','Illusion unavailable');
  invariant(a.targetIds.length===0,'TARGET_INVALID','Illusion has no external target');
  invariant(s13UseCount(s,a.playerId,ILLUSION_SKILL)===0,'RESOURCE_INSUFFICIENT','Illusion spent');
  return actor;
}

// Register explicitly in an isolated server registry. The default archive
// factory never calls this function, even with native development enabled.
export function registerIllusionDev(registry:RuleRegistry):void {
  invariant(nativeDevelopmentEnabled(),'RULE_UNRESOLVED','Native development disabled');
  registry.register({
    skillId:ILLUSION_SKILL,ruleId:ILLUSION_RULE,characterId:33,ruleVersion:APPROVED_RULESET_VERSION,
    priority:15,phases:['NIGHT_COLLECT'],maxUsesPerPhase:1,
    target:{min:0,max:0,allowSelf:false,aliveOnly:true},
    validateSubmission:check,
    evaluate(s,a){
      check(s,a);
      return [{type:'STATUS',targetId:a.playerId,causeId:a.playerId,key:ILLUSION_RULE}];
    }
  });
}

export function applyIllusionDev(s:GameState,e:Effect,a:GameAction) {
  const actor=check(s,a);
  invariant(s.phase==='NIGHT_RESOLVE' && a.round===s.round && e.type==='STATUS' &&
    e.targetId===a.playerId && e.causeId===a.playerId && e.key===ILLUSION_RULE,
    'RULE_UNRESOLVED','Invalid illusion provenance');
  actor.effects.push({id:'illusion-'+a.actionId,kind:S13_STATUS.used,
    payload:{skillId:ILLUSION_SKILL,sourceRule:ILLUSION_RULE,round:s.round}});
  return {type:'DEV_ILLUSION_COMMITTED',targetId:a.playerId,payload:{ruleId:ILLUSION_RULE}};
}

function illusionMasksAura(s:GameState,target:Participant):boolean {
  // Once committed, derive the result from the stored scope and use record.
  return target.currentCharacterId===33 && s.phase==='NIGHT_RESOLVE' && inScope(s) &&
    target.effects.some(e=>e.kind===S13_STATUS.used && e.payload?.skillId===ILLUSION_SKILL &&
      e.payload.sourceRule===ILLUSION_RULE && e.payload.round===s.round);
}

// First validate the unmodified effect against the authoritative source.
// Only the scoped private outcome may differ from the actual aura.
export function applyInspectionWithIllusionDev(s:GameState,e:Effect,a:GameAction){
  const outcome=applyOfficialInspection(s,e,a);
  if(outcome.type!=='SEER_AURA_OBSERVED'||!s.nativeDevelopmentScope||
     !illusionMasksAura(s,participant(s,outcome.targetId)))return outcome;
  return {...outcome,payload:{...outcome.payload,verdict:'Thiện'}};
}
