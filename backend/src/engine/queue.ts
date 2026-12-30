import type {GameState} from '../../../shared/contracts/index.js';
import {isApprovedRuleVersion} from '../../../shared/contracts/index.js';
import {S13_SKILLS} from '../official/s13-mechanics.js';
import {isFinalPackDeck} from '../official/final-pack.js';
import type {StoredAction} from '../persistence/sqlite.js';
import type {RuleAdapter} from './rules.js';
export interface PreparedAction {item:StoredAction;rule:RuleAdapter}
// Stable priority key makes resolution independent from request/network arrival.
// This is a technical tie-break for fixtures, NOT a new Wolvesville role priority.
export function orderActions(prepared:PreparedAction[]):PreparedAction[]{
  return [...prepared].sort((a,b)=>a.rule.priority-b.rule.priority ||
    a.item.action.skillId.localeCompare(b.item.action.skillId) ||
    a.item.action.playerId.localeCompare(b.item.action.playerId) ||
    a.item.action.actionId.localeCompare(b.item.action.actionId));
}

// VH08, VH10 and character #93. Only the target's pending action
// depends on this seal. Preserve the relative order of all other actions.
// One seal and one action per affected actor in these two closed rosters.
function applySealDependency(state:GameState,ordered:PreparedAction[]):void {
  const sealIndex=ordered.findIndex(x=>x.item.action.skillId===S13_SKILLS.exile);
  if(sealIndex<1 || state.qaProfile || !isFinalPackDeck(state))return;
  const seal=ordered[sealIndex]!;
  const target=seal.item.action.targetIds[0];
  const blockedIndex=ordered.findIndex(({item,rule})=>
    item.action.playerId===target && rule.priority===seal.rule.priority &&
    (item.action.skillId===S13_SKILLS.silence || item.action.skillId===S13_SKILLS.sedative));
  if(blockedIndex<0 || blockedIndex>=sealIndex)return;
  // Revalidate in EngineService after the lock takes effect. Do not drop
  // the action here or debit a charge for a cancellation.
  const [blocked]=ordered.splice(blockedIndex,1);
  ordered.splice(sealIndex,0,blocked!);
}

// PH-02: pending day actions are not already executed events. Cancellation
// must be resolved first, independent of their ordinary numeric priority.
export function orderResolutionActions(state:GameState,prepared:PreparedAction[]):PreparedAction[]{
 const ordered=orderActions(prepared);
 if(!isApprovedRuleVersion(state.ruleVersion))return ordered;
 if(state.phase==='NIGHT_RESOLVE')applySealDependency(state,ordered);
 if(state.phase!=='DAY_VOTE_COLLECT'||state.voting?.status!=='OPEN')return ordered;
 const isPeace=(x:PreparedAction)=>x.item.action.skillId==='official.79.cancel-vote-reveal';
 return [...ordered.filter(isPeace),...ordered.filter(x=>!isPeace(x))];
}
export function cancelledByPeace(state:GameState):boolean{
 return isApprovedRuleVersion(state.ruleVersion)&&state.phase==='DAY_VOTE_COLLECT'&&state.voting?.status==='CANCELLED';
}
