/** CORE-20-DEV-01. Only a kernel test may opt into the T-COV-20 roster.
 * The pinned Seer adapter checks IDs alone. Keep that exception local to
 * the caller, never add a deck to the ordinary S13 or Normal catalogues.
 */
import {AsyncLocalStorage} from 'node:async_hooks';
import {isApprovedRuleVersion,type GameAction,type GameState,type Participant} from '../../../shared/contracts/index.js';
import {invariant} from '../common/errors.js';
import {participant} from '../engine/state.js';
import {SOI_GAI_DOC_ID,SOI_GAI_DOC_INJURY} from './reactive-rules.js';

const testGame=new AsyncLocalStorage<{gameId:string;size:number}>();
export const SHOT_INJURY_RULE='CORE-20-DEV-01';

function roster(ids:readonly number[]){
  // With only #20 present the village wins immediately. The second
  // roster retains another wolf to exercise the following night.
  return (ids.length===3 || ids.length===4 && ids.includes(48)) &&
    ids.includes(SOI_GAI_DOC_ID) && ids.includes(25) && ids.includes(32);
}

function supported(s:GameState){
  return process.env.NODE_ENV==='test' && isApprovedRuleVersion(s.ruleVersion) &&
    !s.qaProfile && !s.nativeDevelopmentScope && !s.nativeReleaseVersion && !s.links.length &&
    roster(s.participants.map(p=>p.initialCharacterId)) &&
    s.participants.every(p=>p.initialCharacterId===p.currentCharacterId &&
      p.currentFaction===p.initialFaction && !p.winLinks.length && !p.cultMembership &&
      (p.life==='ALIVE'||p.life==='DEAD_FINAL'));
}

export function withShotInjuryTest<T>(s:GameState,run:()=>T):T {
  invariant(supported(s),'RULE_UNRESOLVED','Isolated #20 shot test required');
  return testGame.run({gameId:s.gameId,size:s.participants.length},run);
}

export function shotInspectionTestIds(ids:readonly number[]):boolean {
  return testGame.getStore()?.size===ids.length && process.env.NODE_ENV==='test' && roster(ids);
}

export function shotInjuryTest(s:GameState):boolean {
  const scope=testGame.getStore();
  return !!scope && scope.gameId===s.gameId && scope.size===s.participants.length && supported(s);
}

/** Schedule only after the existing attack has actually eliminated #20.
 * Use the existing private injury kind so capability/lock checks are identical
 * to a scan. Distinguish its provenance from the pinned inspection rule. */
export function afterShot(s:GameState,a:GameAction,victim:Participant):void {
  if(victim.currentCharacterId!==SOI_GAI_DOC_ID)return;
  const shooter=participant(s,a.playerId);
  invariant(shotInjuryTest(s) && s.phase==='NIGHT_RESOLVE' && a.phase==='NIGHT_COLLECT' &&
    shooter.currentCharacterId===32 && a.round===s.round && a.ruleVersion===s.ruleVersion &&
    a.gameId===s.gameId && a.targetIds.length===1 && a.targetIds[0]===victim.playerId &&
    victim.life==='DEAD_FINAL','RULE_UNRESOLVED','Invalid shot injury provenance');
  const id='shot20-'+a.actionId;
  if(!shooter.effects.some(e=>e.id===id))shooter.effects.push({
    id,kind:SOI_GAI_DOC_INJURY,sourceId:victim.playerId,expiresAtRound:s.round+1,
    payload:{sourceRule:SHOT_INJURY_RULE,triggerActionId:a.actionId}
  });
}
