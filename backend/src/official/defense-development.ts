import {isApprovedRuleVersion,type GameState,type GameAction} from '../../../shared/contracts/index.js';
import {invariant} from '../common/errors.js';
import {participant} from '../engine/state.js';
import {THEFT_USED,FRENZY_USED,STOLEN_SHIELD,BEAST_TRAP,stolenShieldAttackProofDomain} from './defense-interactions.js';
export const DEFENSE_DEV_SCOPE='DEFENSE-1-SINGLE-WOLF' as const;
export const THEFT_SKILL='official.1.steal-defense';
export const THIEF_BITE='official.1.pack-bite';
export const FRENZY_BITE='official.75.frenzy-bite';
export const FRENZY_NORMAL_BITE='official.75.pack-bite';
export const DEFENSE_EFFECTS=[THEFT_USED,FRENZY_USED,STOLEN_SHIELD,BEAST_TRAP];
export const defenseDevelopmentEnabled=()=>process.env.WV_DEFENSE_DEV_NORMAL==='1'&&process.env.NODE_ENV!=='production'&&process.env.WV_ARCHIVED_RULE_REGRESSION!=='1';
export function defenseDevelopmentComposition(ids:readonly number[]):boolean{
 const roles=new Set(ids);
 // CORE-01J: one Leader, both native defenses, both seers, optional pharmacist.
 if(roles.has(48))return roles.size===ids.length&&[9,25,31,48,74].every(id=>roles.has(id))&&ids.every(id=>[9,25,31,48,74,87].includes(id));
 // CORE-01I: only trap as a defense source; retain a surviving villager
 // even when frenzy kills the trapped target, provider and attacking wolf.
 if(roles.has(77))return ids.length===4&&[25,74,75,77].every(id=>roles.has(id));
 return roles.size===ids.length&&Number(roles.has(1))+Number(roles.has(75))===1&&roles.has(25)&&(roles.has(9)||roles.has(31))&&ids.every(id=>[1,9,25,31,74,75,87].includes(id))&&(!roles.has(87)||roles.has(1));
}
export const defenseDevelopmentKey=(ids:readonly number[])=>`dev-defense:${[...ids].sort((a,b)=>a-b).join(',')}`;
export function listDefenseDevelopmentCompositions(){if(!defenseDevelopmentEnabled())return [];return [...[1,75].flatMap(wolf=>[[9],[31],[9,31]].flatMap(defense=>(wolf===1?[[],[74],[87],[74,87]]:[[],[74]]).map(extra=>[wolf,...defense,25,...extra].sort((a,b)=>a-b)))),[25,74,75,77],[9,25,31,48,74],[9,25,31,48,74,87]].filter(defenseDevelopmentComposition).map(ids=>({key:defenseDevelopmentKey(ids),characterIds:ids,developmentScope:DEFENSE_DEV_SCOPE}));}
export function defenseDevelopmentDomain(s:GameState){return s.defenseDevelopmentScope===DEFENSE_DEV_SCOPE&&isApprovedRuleVersion(s.ruleVersion)&&defenseDevelopmentComposition(s.participants.map(p=>p.initialCharacterId))&&!s.links.length&&s.participants.every(p=>p.currentCharacterId===p.initialCharacterId&&p.currentFaction===p.initialFaction&&!p.winLinks.length&&(['ALIVE','DEAD_FINAL'].includes(p.life)||s.participants.some(x=>x.initialCharacterId===87)&&['NIGHT_RESOLVE','WITCH_WINDOW'].includes(s.phase)&&p.life==='PENDING_DEATH'&&p.effects.some(e=>e.kind==='S15_DEEP_PRELIMINARY_DEATH'&&e.expiresAtRound===s.round&&e.payload?.ruleId==='S15_FINAL_WOLF_PACK_BITE')));}
export function defenseBite(skill:string){return [THIEF_BITE,FRENZY_BITE,FRENZY_NORMAL_BITE].includes(skill);}
export function alternateFrenzySkill(skill:string){return skill===FRENZY_BITE?FRENZY_NORMAL_BITE:skill===FRENZY_NORMAL_BITE?FRENZY_BITE:undefined;}
export function validateDefenseAction(s:GameState,a:GameAction){
 invariant((defenseDevelopmentDomain(s)||a.skillId===THEFT_SKILL&&stolenShieldAttackProofDomain(s))&&!s.completed&&['NIGHT_COLLECT','NIGHT_RESOLVE'].includes(s.phase),'RULE_UNRESOLVED','Unverified defense development scope');
 const actor=participant(s,a.playerId),target=participant(s,a.targetIds[0]!);
 invariant(actor.life==='ALIVE'&&actor.currentFaction==='soi'&&actor.currentCharacterId===(a.skillId===THEFT_SKILL||a.skillId===THIEF_BITE?1:75),'UNAUTHORIZED','Invalid defense actor');
 invariant(a.targetIds.length===1&&actor.playerId!==target.playerId&&target.life==='ALIVE'&&(a.skillId===THEFT_SKILL||target.currentFaction==='dan'),'TARGET_INVALID','Invalid defense action target');
 if(a.skillId===THEFT_SKILL)invariant(!actor.effects.some(e=>e.kind===THEFT_USED),'RESOURCE_INSUFFICIENT','Theft already succeeded');
 if(a.skillId===FRENZY_BITE)invariant(!actor.effects.some(e=>e.kind===FRENZY_USED),'RESOURCE_INSUFFICIENT','Frenzy already used');
}
