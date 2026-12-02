/** VH79 / character #24: one-way anonymous night chat. CORE-01Y is
 * deliberately confined to the closed QA / Normal DEV jail decks (01Z and 01AA). In this domain an
 * accepted jail action is irrevocable and no role can prevent its placement.
 * The session is opened from that accepted action, not a client-supplied DM.
 * Never use this pre-resolution projection in domains with blockers. */
import {randomUUID} from 'node:crypto';
import {isApprovedRuleVersion,type GameState,type GameAction,type EngineEvent} from '../../../shared/contracts/index.js';
import {invariant} from '../common/errors.js';
import type {PendingEvent} from '../engine/events.js';
export const JAIL_OPEN='CORE01Y_JAIL_SESSION_INTERNAL';
export const JAIL_AUDIT='CORE01Y_JAIL_MESSAGE_INTERNAL';
export const JAIL_MESSAGE='JAIL_CHAT_MESSAGE';
export function jailComposition(ids:readonly number[]):boolean{
 const key=[...ids].sort((a,b)=>a-b).join(',');
 return key==='8,24,25'||key==='8,24,25,74';
}
export function jailPrivacyScope(s:GameState):boolean{
 return isApprovedRuleVersion(s.ruleVersion)&&jailComposition(s.participants.map(p=>p.initialCharacterId));
}
export function jailNormalDomain(s:GameState):boolean{
 return jailPrivacyScope(s)&&s.nativeDevelopmentScope==='NATIVE-1-CLOSED-DOMAINS'&&!s.links.length&&s.participants.every(p=>p.currentCharacterId===p.initialCharacterId&&p.currentFaction===p.initialFaction&&!p.winLinks.length&&['ALIVE','DEAD_FINAL'].includes(p.life));
}
function activeScope(s:GameState){return jailPrivacyScope(s)&&!s.completed&&s.phase==='NIGHT_COLLECT'&&!s.links.length&&s.participants.every(p=>p.currentCharacterId===p.initialCharacterId&&p.currentFaction===p.initialFaction&&!p.winLinks.length);}
export function jailSessionOpened(s:GameState,a:GameAction):PendingEvent|undefined{
 if(!activeScope(s)||a.skillId!=='official.24.jail')return;
 invariant(s.participants.some(p=>p.playerId===a.playerId&&p.currentCharacterId===24&&p.life==='ALIVE')&&a.targetIds.length===1&&a.targetIds[0]!==a.playerId&&s.participants.some(p=>p.playerId===a.targetIds[0]&&p.life==='ALIVE'),'RULE_UNRESOLVED','Invalid jail session provenance');
 return {eventType:JAIL_OPEN,visibility:'SERVER_INTERNAL',correlationId:a.actionId,payload:{sessionId:randomUUID(),round:s.round,jailerId:a.playerId,prisonerId:a.targetIds[0]}};
}
function activeSession(s:GameState,events:readonly EngineEvent[]){
 if(!activeScope(s))return;
 const sessions=events.filter(e=>e.eventType===JAIL_OPEN&&e.visibility==='SERVER_INTERNAL'&&e.payload.round===s.round);
 invariant(sessions.length<=1,'RULE_UNRESOLVED','Ambiguous jail session');
 const e=sessions[0];if(!e)return;
 const jailerId=String(e.payload.jailerId),prisonerId=String(e.payload.prisonerId),sessionId=String(e.payload.sessionId);
 if(!s.participants.some(p=>p.playerId===jailerId&&p.currentCharacterId===24&&p.life==='ALIVE')||!s.participants.some(p=>p.playerId===prisonerId&&p.life==='ALIVE'))return;
 return {jailerId,prisonerId,sessionId};
}
export function jailChatView(s:GameState,viewerId:string,events:readonly EngineEvent[]){
 const session=activeSession(s,events);if(!session)return;
 if(viewerId===session.jailerId)return {kind:'JAILER' as const,roleLabel:'Quản Ngục',sessionId:session.sessionId,prisonerId:session.prisonerId};
 if(viewerId===session.prisonerId)return {kind:'PRISONER' as const,roleLabel:'Quản Ngục',sessionId:session.sessionId};
}
export function prepareJailChat(s:GameState,events:readonly EngineEvent[],actorId:string,body:unknown):{duplicate:boolean;refresh:string[];events:PendingEvent[]}{
 const b=body as Record<string,unknown>;
 invariant(b&&typeof b.text==='string'&&b.text.trim().length>0&&b.text.length<=500&&typeof b.messageId==='string'&&/^[a-zA-Z0-9_-]{8,128}$/.test(b.messageId)&&typeof b.sessionId==='string'&&b.targetId===undefined&&b.recipientId===undefined&&b.groupId===undefined,'INVALID_ARGUMENT','Invalid jail chat message');
 const text=b.text.trim(),key=b.messageId,sessionId=b.sessionId;
 const prior=events.filter(e=>e.eventType===JAIL_AUDIT&&e.actorId===actorId&&e.visibility==='SERVER_INTERNAL');
 const retry=prior.find(e=>e.correlationId===key);
 if(retry){invariant(retry.payload.text===text&&retry.payload.sessionId===sessionId,'IDEMPOTENCY_CONFLICT','Chat key reused');return {duplicate:true,refresh:[actorId],events:[]};}
 const session=activeSession(s,events);
 invariant(session&&session.sessionId===sessionId&&[session.jailerId,session.prisonerId].includes(actorId),'UNAUTHORIZED','Private channel unavailable');
 invariant(prior.filter(e=>Date.now()-e.timestamp<10000).length<5,'RESOURCE_INSUFFICIENT','Chat rate limit');
 const asJailer=actorId===session.jailerId;
 const privateMessage=(recipientId:string,own:boolean):PendingEvent=>({eventType:JAIL_MESSAGE,visibility:'PLAYER_PRIVATE',recipientId,correlationId:key,payload:{sessionId,round:s.round,text,own}});
 return {duplicate:false,refresh:[session.jailerId,session.prisonerId],events:[{eventType:JAIL_AUDIT,visibility:'SERVER_INTERNAL',actorId,correlationId:key,payload:{sessionId,round:s.round,text,jailerId:session.jailerId,prisonerId:session.prisonerId}},privateMessage(session.jailerId,asJailer),privateMessage(session.prisonerId,!asJailer)]};
}
