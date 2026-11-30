/** Normal gameplay night readiness. Only the coordinator gets the aggregate boolean;
 * every participant receives their own confirmation state. No role, target, count
 * or list of pending participants is exposed to the coordinator. */
import type {GameState,EngineEvent} from '../../../shared/contracts/index.js';
import type {EngineService} from '../engine/service.js';
import type {SqliteRepository} from '../persistence/sqlite.js';
import {ownCapabilities} from '../official/capabilities.js';
import {liveSkillAllowed} from '../experimental/owner-bb-v2/live-profile.js';
import {pharmacistWindow} from '../official/final-pack.js';

export function nightPhaseId(s:GameState){return `${s.gameId}:${s.round}:${s.phase}`;}
export function nightConfirmedSkills(events:readonly EngineEvent[],phaseId:string,playerId:string):Set<string>{
 return new Set(events.filter(e=>e.eventType==='NIGHT_PLAYER_CONFIRMED'&&e.actorId===playerId&&e.payload.phaseId===phaseId).flatMap(e=>Array.isArray(e.payload.skillIds)?e.payload.skillIds.filter((id):id is string=>typeof id==='string'):[]));
}
export function nightReadiness(state:GameState,engine:EngineService,repo:SqliteRepository,viewerId:string){
 if(state.completed||!(state.phase==='NIGHT_COLLECT'||state.phase==='WITCH_WINDOW'&&pharmacistWindow(state)))return undefined;
 const phaseId=nightPhaseId(state),events=repo.events(state.gameId);
 const pendingFor=(id:string)=>{
  const skipped=nightConfirmedSkills(events,phaseId,id);
  const caps=ownCapabilities(state,id);
  const used=new Set(caps.filter(c=>repo.skillUsage(state.gameId,id,c.skillId,state.round,state.phase)>0).map(c=>c.skillId));
  const pending=ownCapabilities(state,id,used).filter(c=>c.phase===state.phase&&c.available&&liveSkillAllowed(state,c.skillId)&&!skipped.has(c.skillId)&&engine.nightSkillHasLegalSubmission(state,id,c.skillId,c.eligibleTargetIds)).map(c=>c.skillId);
  return {pending:[...new Set(pending)],confirmed:pending.length===0&&(used.size>0||skipped.size>0)};
 };
 const own=pendingFor(viewerId);
 return {allReceived:own.pending.length===0&&state.participants.every(p=>p.playerId===viewerId||pendingFor(p.playerId).pending.length===0),
  own:{phaseId,canConfirm:own.pending.length>0,confirmed:own.confirmed},pendingSkills:own.pending};
}
