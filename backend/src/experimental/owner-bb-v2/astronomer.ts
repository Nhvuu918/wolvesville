/** VH43 + CORE-78-DEV-01. Lab intake only. Neither this registry nor the
 * packed night command is installed on the live service. */
import {APPROVED_RULESET_VERSION,type GameAction,type GameState} from '../../../../shared/contracts/index.js';
import {clone,hash} from '../../common/canonical.js';
import {invariant} from '../../common/errors.js';
import {orderResolutionActions} from '../../engine/queue.js';
import {RuleRegistry} from '../../engine/rules.js';
import {participant,transition,validateState} from '../../engine/state.js';
import {canResolveAccepted,validateAction} from '../../engine/validate.js';
import {registerS13Mechanics,S13_SKILLS,S13_STATUS,s13UseCount} from '../../official/s13-mechanics.js';
import type {StoredAction} from '../../persistence/sqlite.js';

export const NEW_MOON='dev.78.new-moon';

function lab(){
  invariant(process.env.NODE_ENV==='test'&&process.env.WV_OWNER_BB_LAB==='1',
    'RULE_UNRESOLVED','Astronomer requires the isolated test journal');
}

function scope(s:GameState){
  lab();
  validateState(s);
  invariant(s.ruleVersion===APPROVED_RULESET_VERSION&&s.phase==='NIGHT_COLLECT'&&!s.completed&&
    !s.nativeReleaseVersion&&!s.qaProfile&&!s.links.length&&
    (!s.resolutionGate||s.resolutionGate.status==='CONTINUE')&&
    s.participants.some(p=>p.currentCharacterId===78&&p.life==='ALIVE')&&
    s.participants.some(p=>p.currentFaction==='soi'&&p.life==='ALIVE')&&
    s.participants.every(p=>p.currentCharacterId===p.initialCharacterId&&p.currentFaction===p.initialFaction&&
      !p.winLinks.length&&!p.cultMembership&&['ALIVE','DEAD_FINAL'].includes(p.life)&&
      p.publicReportedDead===(p.life==='DEAD_FINAL')&&
      (p.currentFaction==='soi'?[21,48,76,86].includes(p.currentCharacterId):
       p.currentFaction==='dan'&&[25,74,78].includes(p.currentCharacterId))),
    'RULE_UNRESOLVED','Unverified astronomer interaction');
}

function validateUse(s:GameState,a:GameAction){
  scope(s);
  invariant(!s13UseCount(s,a.playerId,a.skillId),'RESOURCE_INSUFFICIENT','Power already used');
}

// Keep the registered Meteor's intake metadata. Official evaluation admits
// only its existing decks. Mixed execution requires the sealed BB journal.
export function astronomerLabRegistry(){
  lab();
  const registry=new RuleRegistry();
  const base=registerS13Mechanics(new RuleRegistry()).get(S13_SKILLS.meteor,APPROVED_RULESET_VERSION);
  const evaluate=():never=>{throw Error('ASTRONOMER_REQUIRES_SEALED_PACK');};
  registry.register({...base,validateSubmission:validateUse,evaluate});
  registry.register({skillId:NEW_MOON,ruleId:'CORE-78-DEV-01',characterId:78,
    ruleVersion:APPROVED_RULESET_VERSION,phases:['NIGHT_COLLECT'],priority:base.priority-1,
    maxUsesPerPhase:1,target:{min:0,max:0,aliveOnly:true,allowSelf:false},
    validateSubmission:validateUse,evaluate});
  return registry;
}

/** Recheck accepted server actions after locks. Work on a clone so a later
 * unsafe meteor, invalid pack or incomplete death chain cannot spend a use. */
export function prepareAstronomerNight(original:GameState,queued:readonly StoredAction[]){
  scope(original);
  invariant(queued.length>0&&queued.length<=2&&
    new Set(queued.map(i=>i.action.skillId)).size===queued.length&&
    new Set(queued.map(i=>i.action.actionId)).size===queued.length&&
    new Set(queued.map(i=>i.action.idempotencyKey)).size===queued.length,
    'INVALID_ARGUMENT','Expected one command per distinct power');
  const registry=astronomerLabRegistry();
  const prepared=queued.map(item=>{
    const a=item.action,rule=registry.get(a.skillId,original.ruleVersion);
    invariant(item.status==='ACCEPTED'&&item.fingerprint===hash(a)&&a.gameId===original.gameId&&
      a.round===original.round&&a.phase===original.phase&&a.ruleVersion===original.ruleVersion&&
      participant(original,a.playerId).currentCharacterId===78,'INVALID_ARGUMENT','Invalid night queue');
    validateUse(original,a);
    return {rule,item};
  });
  const state=transition(clone(original),'NIGHT_RESOLVE');
  const cancelled:string[]=[];
  let suppress=false,shot:GameAction|undefined;
  for(const {item,rule} of orderResolutionActions(original,prepared)){
    const a=item.action;
    if(canResolveAccepted(state,a,rule)==='LOCKED'){cancelled.push(a.actionId);continue;}
    validateAction(original,a,rule);
    participant(state,a.playerId).effects.push({id:'s13-use-'+a.actionId,kind:S13_STATUS.used,
      payload:{skillId:a.skillId,round:state.round,sourceRule:'character.json'}});
    if(a.skillId===NEW_MOON)suppress=true;
    else shot=a;
  }
  return {state,suppress,shot,cancelled};
}
