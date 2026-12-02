/** Normal gameplay night readiness. Only the coordinator gets the aggregate boolean;
 * every participant receives their own confirmation state. No role, target, count
 * or list of pending participants is exposed to the coordinator. */
import type {GameState,EngineEvent} from '../../../shared/contracts/index.js';
import type {EngineService} from '../engine/service.js';
import type {SqliteRepository} from '../persistence/sqlite.js';
import {ownCapabilities} from '../official/capabilities.js';
import {liveSkillAllowed} from '../experimental/owner-bb-v2/live-profile.js';
import {isS15WitchDeck,S13_SKILLS,s13UseCount} from '../official/s13-mechanics.js';
import {jailNormalDomain} from '../official/jail-chat.js';
import {pharmacistWindow} from '../official/final-pack.js';

export function nightPhaseId(s:GameState){return `${s.gameId}:${s.round}:${s.phase}`;}
export function nightConfirmedSkills(events:readonly EngineEvent[],phaseId:string,playerId:string):Set<string>{
 return new Set(events.filter(e=>e.eventType==='NIGHT_PLAYER_CONFIRMED'&&e.actorId===playerId&&e.payload.phaseId===phaseId).flatMap(e=>Array.isArray(e.payload.skillIds)?e.payload.skillIds.filter((id):id is string=>typeof id==='string'):[]));
}
/** Dynamic choice only after the authoritative, irrevocable jail action.
 * Keep the visible capability and the readiness gate on the same predicate. */
export function jailShotCapability(state:GameState,engine:EngineService,repo:SqliteRepository,id:string){
 const chat=engine.jailChatProjection(state.gameId,id);
 if(chat?.kind!=='JAILER')return undefined;
 const remainingUses=Math.max(0,1-s13UseCount(state,id,S13_SKILLS.jailShot));
 const used=repo.skillUsage(state.gameId,id,S13_SKILLS.jailShot,state.round,state.phase)>0;
 return {skillId:S13_SKILLS.jailShot,label:'Bắn tù nhân',phase:'NIGHT_COLLECT' as const,maxTargets:1,eligibleTargetIds:[chat.prisonerId],remainingUses,available:remainingUses>0&&!used,targetPolicy:engine.publicTargetPolicy(state.gameId,S13_SKILLS.jailShot)};
}
export function nightReadiness(state:GameState,engine:EngineService,repo:SqliteRepository,viewerId:string){
 if(state.completed||!(state.phase==='NIGHT_COLLECT'||state.phase==='WITCH_WINDOW'&&(pharmacistWindow(state)||!!state.life02DevelopmentScope&&isS15WitchDeck(state))))return undefined;
 const phaseId=nightPhaseId(state),events=repo.events(state.gameId);
 const pendingFor=(id:string)=>{
  const skipped=nightConfirmedSkills(events,phaseId,id);
  const caps=ownCapabilities(state,id);
  const used=new Set(caps.filter(c=>repo.skillUsage(state.gameId,id,c.skillId,state.round,state.phase)>0).map(c=>c.skillId));
  if(jailNormalDomain(state)&&engine.jailChatProjection(state.gameId,id)?.kind==='PRISONER')return {pending:[],confirmed:used.size>0||skipped.size>0};
  const pending=ownCapabilities(state,id,used).filter(c=>c.phase===state.phase&&c.available&&liveSkillAllowed(state,c.skillId)&&!skipped.has(c.skillId)&&engine.nightSkillHasLegalSubmission(state,id,c.skillId,c.eligibleTargetIds)).map(c=>c.skillId);
  const shot=jailNormalDomain(state)?jailShotCapability(state,engine,repo,id):undefined;
  if(shot?.available&&!skipped.has(shot.skillId))pending.push(shot.skillId);
  return {pending:[...new Set(pending)],confirmed:pending.length===0&&(used.size>0||skipped.size>0)};
 };
 const own=pendingFor(viewerId);
 return {allReceived:own.pending.length===0&&state.participants.every(p=>p.playerId===viewerId||pendingFor(p.playerId).pending.length===0),
  own:{phaseId,canConfirm:own.pending.length>0,confirmed:own.confirmed},pendingSkills:own.pending};
}
