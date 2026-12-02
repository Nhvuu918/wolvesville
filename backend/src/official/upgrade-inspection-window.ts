/** CORE-01AE: persisted, isolated QA proof for the #11 -> #25 extra inspection.
 * Internal EngineService QA only, not registered by the ordinary archive factory
 * or exposed by HTTP/WS/Normal. Stages are limited to the exact #11/#25/#76
 * composition, one normal bite and the #25 extra inspection. Other recipients,
 * skills, and cross-role interactions remain closed.
 */
import {invariant,KernelError} from '../common/errors.js';
import {canonical,clone,hash} from '../common/canonical.js';
import type {GameRepository} from '../persistence/sqlite.js';
import type {GameState,GameAction,EngineEvent,RandomRecord} from '../../../shared/contracts/index.js';
import {RULESET_VERSION,isApprovedRuleVersion} from '../../../shared/contracts/index.js';
import {EventLedger,type PendingEvent} from '../engine/events.js';
import {RuleRegistry,makeRuleContext,type RuleAdapter} from '../engine/rules.js';
import {validateAction,canResolveAccepted} from '../engine/validate.js';
import {participant} from '../engine/state.js';
import {INSPECTION_SKILLS} from './inspection-rules.js';
import {NIGHTMARE_BITE} from './peace-normal.js';
import {applyOfficialInspection} from './inspection-effects.js';
import {recordMechanicalChoice,validateUpgradedInspectionProof,type MechanicalChoice} from './upgrade-entitlement.js';
export const UPGRADE_PROOF_SKILL='official.11.upgrade';
export const UPGRADE_QA_POLICY='WV-CORE-01AE-INSPECTION-QA-1' as const;
export function upgradeInspectionQA(s:GameState){return s.qaUpgradeInspectionPolicy===UPGRADE_QA_POLICY&&s.nativeDevelopmentScope==='NATIVE-1-CLOSED-DOMAINS'&&!s.nativeReleaseVersion&&isApprovedRuleVersion(s.ruleVersion)&&s.participants.map(p=>p.initialCharacterId).sort((a,b)=>a-b).join(',')==='11,25,76'&&!s.links.length&&s.participants.every(p=>p.currentCharacterId===p.initialCharacterId&&p.currentFaction===p.initialFaction&&!p.winLinks.length);}
/** Not registered by the production archive factory. An internal QA harness opts in. */
export function upgradeProofAdapter():RuleAdapter{return {characterId:11,skillId:UPGRADE_PROOF_SKILL,ruleId:'CORE01AE_UPGRADE_PROOF',ruleVersion:RULESET_VERSION,priority:10,phases:['NIGHT_COLLECT'],target:{min:1,max:1,allowSelf:false,aliveOnly:true},maxUsesPerPhase:1,validateSubmission:(s,a)=>{invariant(upgradeInspectionQA(s)&&participant(s,a.targetIds[0]!).currentCharacterId===25,'RULE_UNRESOLVED','Only #11 -> #25 upgrade is admitted in isolated QA');},evaluate:()=>{throw new KernelError('RULE_UNRESOLVED','Upgrade QA requires the staged resolver');}};}
export function registerUpgradeInspectionQA(r:RuleRegistry){r.register(upgradeProofAdapter());return r;}
const OPEN='AE_X2_WINDOW_OPENED', CLOSE='AE_X2_WINDOW_CLOSED', RECEIPT='AE_X2_MECHANICAL_RECEIPT';
interface WindowReceipt {round:number;actorId:string;baseId:string;upgradeId:string;stateHash:string;deferredHash:string;}
interface Choice {key:string;targetId?:string;}
interface Closing {round:number;key:string;targetId?:string;extraId?:string;}
function scoped(s:GameState){
 invariant(isApprovedRuleVersion(s.ruleVersion)&&s.phase==='NIGHT_RESOLVE'&&!s.completed&&(!s.nativeDevelopmentScope&&!s.qaUpgradeInspectionPolicy||upgradeInspectionQA(s))&&!s.nativeReleaseVersion&&!s.qaProfile&&s.participants.map(p=>p.initialCharacterId).sort((a,b)=>a-b).join(',')==='11,25,76'&&!s.links.length&&s.participants.every(p=>p.currentCharacterId===p.initialCharacterId&&p.currentFaction===p.initialFaction&&p.life==='ALIVE'&&!p.winLinks.length&&!p.groupIds.length&&p.effects.every(e=>['OFFICIAL_76_NIGHTMARE_LOCK','OFFICIAL_76_NIGHTMARE_USED'].includes(e.kind)||e.kind==='S13_11_MAINTENANCE'&&typeof e.expiresAtRound==='number'&&e.expiresAtRound<s.round)), 'RULE_UNRESOLVED','Isolated pre-attack x2 proof scope required');
}
function one<T>(es:EngineEvent[],kind:string,round:number):T|undefined{
 const found=es.filter(e=>e.eventType===kind&&e.payload.round===round);
 invariant(found.length<=1&&found.every(e=>e.visibility==='SERVER_INTERNAL'),'RULE_UNRESOLVED','Invalid window ledger');
 return found[0]?.payload as T|undefined;
}
function getHistory(es:EngineEvent[]):MechanicalChoice[]{return es.filter(e=>e.eventType===RECEIPT).map(e=>{invariant(e.visibility==='SERVER_INTERNAL','RULE_UNRESOLVED','Mechanical receipts must be internal');return e.payload as unknown as MechanicalChoice;});}
function actionMatches(s:GameState,a:GameAction){return a.gameId===s.gameId&&a.ruleVersion===s.ruleVersion&&a.round===s.round&&a.phase==='NIGHT_COLLECT';}
function deferredHash(s:GameState,repo:GameRepository,except:string[]){const pending=repo.queued(s.gameId).filter(i=>!except.includes(i.action.actionId));invariant(pending.length<=(upgradeInspectionQA(s)?1:0)&&pending.every(i=>i.action.skillId===NIGHTMARE_BITE&&actionMatches(s,i.action)&&participant(s,i.action.playerId).currentCharacterId===76),'RULE_UNRESOLVED','Other pending actions require full scheduler');return hash(pending.map(i=>({action:i.action,fingerprint:i.fingerprint})));}
function choiceValid(c:Choice){invariant(typeof c?.key==='string'&&c.key.length>0&&c.key.length<=128&&(c.targetId===undefined||typeof c.targetId==='string'&&c.targetId.length>0),'INVALID_ARGUMENT','Invalid extra choice');}
export class UpgradeInspectionWindowProof {
 constructor(private readonly repo:GameRepository,private readonly registry:RuleRegistry){}
 private read(gameId:string){const s=this.repo.get(gameId).state;scoped(s);const es=this.repo.events(gameId);const w=one<WindowReceipt>(es,OPEN,s.round),closed=one<Closing>(es,CLOSE,s.round);invariant(!closed||!!w,'RULE_UNRESOLVED','Unbound close receipt');return {s,es,w,closed};}
 private history(gameId:string,es:EngineEvent[]){
  const h=getHistory(es),s=this.repo.get(gameId).state;
  invariant(h.length<=2&&new Set(h.map(r=>r.actionId)).size===h.length&&new Set(h.map(r=>r.round)).size===h.length,'RULE_UNRESOLVED','Duplicate or excessive upgrade receipts');
  for(const rec of h){const a=this.repo.actionById(gameId,rec.actionId);invariant(rec.gameId===gameId&&Number.isSafeInteger(rec.round)&&rec.round>=1&&rec.round<=s.round&&s.participants.some(p=>p.initialCharacterId===11&&p.playerId===rec.actorId)&&s.participants.some(p=>p.initialCharacterId===25&&p.playerId===rec.targetId)&&a?.status==='RESOLVED'&&a.action.gameId===gameId&&a.action.ruleVersion===s.ruleVersion&&a.action.phase==='NIGHT_COLLECT'&&a.action.round===rec.round&&a.action.playerId===rec.actorId&&a.action.skillId===UPGRADE_PROOF_SKILL&&a.action.targetIds.length===1&&a.action.targetIds[0]===rec.targetId&&rec.kind==='UPGRADE','RULE_UNRESOLVED','Missing resolved upgrade provenance');}return h;
 }
 private observation(s:GameState,a:GameAction):PendingEvent {
  const rule=this.registry.get(INSPECTION_SKILLS[25],s.ruleVersion),copy=clone(s),tape:RandomRecord[]=[];
  const effects=rule.evaluate(copy,a,makeRuleContext(copy,a,tape));
  invariant(effects.length===1&&!tape.length&&canonical(copy)===canonical(s),'RULE_UNRESOLVED','Inspection proof must be read-only');
  const outcome=applyOfficialInspection(copy,effects[0]!,a);
  invariant(outcome.type==='SEER_AURA_OBSERVED'&&canonical(copy)===canonical(s),'RULE_UNRESOLVED','Unsupported observation side effect');
  return {eventType:outcome.type,payload:{...outcome.payload,actionId:a.actionId},visibility:'PLAYER_PRIVATE',actorId:a.playerId,targetId:outcome.targetId,recipientId:a.playerId,correlationId:a.actionId};
 }
 /** Atomically commit the resolved grant and base use, but defer both results
  * until explicit extra choice/skip. This is a technical proof of no early result
  * leakage, not an assertion of a new rule about all skills' prompt timing. */
 open(gameId:string,upgradeId:string,baseId:string){return this.repo.transaction(()=>{
  const {s,es,w}=this.read(gameId);
  if(w){invariant(w.upgradeId===upgradeId&&w.baseId===baseId,'IDEMPOTENCY_CONFLICT','Window already exists');return;}
  const u=this.repo.actionById(gameId,upgradeId),b=this.repo.actionById(gameId,baseId);
  invariant(u?.status==='ACCEPTED'&&b?.status==='ACCEPTED'&&u.costAmount===0&&b.costAmount===0&&actionMatches(s,u.action)&&actionMatches(s,b.action)&&u.action.skillId===UPGRADE_PROOF_SKILL&&b.action.skillId===INSPECTION_SKILLS[25]&&u.action.targetIds.length===1&&u.action.targetIds[0]===b.action.playerId&&participant(s,b.action.playerId).currentCharacterId===25,'RULE_UNRESOLVED','Missing accepted upgrade/base pair');
  const deferred=deferredHash(s,this.repo,[upgradeId,baseId]);
  invariant(this.repo.skillUsage(gameId,b.action.playerId,b.action.skillId,s.round,'NIGHT_COLLECT')===1,'RULE_UNRESOLVED','Expected one base use');
  const upgradeRule=upgradeProofAdapter(),collectState={...s,phase:'NIGHT_COLLECT' as const};
  validateAction(collectState,u.action,upgradeRule,0,0);
  invariant(canResolveAccepted(s,u.action,upgradeRule)==='OK','SKILL_LOCKED','Upgrade actor locked');
  const h=this.history(gameId,es),choice:MechanicalChoice={gameId,round:s.round,actorId:u.action.playerId,targetId:b.action.playerId,actionId:upgradeId,kind:'UPGRADE'};
  recordMechanicalChoice(s,h,choice);
  const rule=this.registry.get(b.action.skillId,s.ruleVersion),collect={...s,phase:'NIGHT_COLLECT' as const};
  validateAction(collect,b.action,rule,0,0);rule.validateSubmission?.(collect,b.action);
  invariant(canResolveAccepted(s,b.action,rule)==='OK','SKILL_LOCKED','Base skill locked');
  this.observation(s,b.action); // validate now; result is not published yet
  const receipt:WindowReceipt={round:s.round,actorId:b.action.playerId,baseId,upgradeId,stateHash:hash(s),deferredHash:deferred};
  const seq=new EventLedger(this.repo).append(gameId,s.ruleVersion,[
   {eventType:RECEIPT,payload:{...choice},visibility:'SERVER_INTERNAL',correlationId:upgradeId},
   ...[u.action,b.action].map(a=>({eventType:'ACTION_RESOLVED',payload:{actionId:a.actionId},visibility:'SERVER_INTERNAL' as const,actorId:a.playerId,correlationId:a.actionId})),
   {eventType:OPEN,payload:{...receipt},visibility:'SERVER_INTERNAL',correlationId:upgradeId}
  ]);
  this.repo.markAction(gameId,upgradeId,'RESOLVED',seq);this.repo.markAction(gameId,baseId,'RESOLVED',seq);
 });}
 /** Only the authorized recipient sees the prompt. No source role, ledger count,
  * or base observation is returned. Not wired into general game projections. */
 view(gameId:string,viewerId:string){const current=this.repo.get(gameId).state;participant(current,viewerId);if(current.qaUpgradeInspectionPolicy){if(current.phase!=='NIGHT_RESOLVE'||current.completed||current.participants.some(p=>p.life!=='ALIVE'))return undefined;const es=this.repo.events(gameId);if(!one<WindowReceipt>(es,OPEN,current.round)||one<Closing>(es,CLOSE,current.round))return undefined;}const {s,w,closed}=this.read(gameId);participant(s,viewerId);if(!w||w.actorId!==viewerId||closed)return undefined;invariant(w.stateHash===hash(s),'REVISION_CONFLICT','State changed during extra choice');return {round:s.round,skillId:INSPECTION_SKILLS[25],eligibleTargetIds:s.participants.filter(p=>p.playerId!==viewerId&&p.life==='ALIVE').map(p=>p.playerId)};}
 pending(gameId:string){const {state:s}=this.repo.get(gameId),es=this.repo.events(gameId);const w=one<WindowReceipt>(es,OPEN,s.round),closed=one<Closing>(es,CLOSE,s.round);invariant(!closed||!!w,'RULE_UNRESOLVED','Unbound close receipt');return !!w&&!closed;}
 assertClosed(gameId:string){const {state:s}=this.repo.get(gameId),es=this.repo.events(gameId);const w=one<WindowReceipt>(es,OPEN,s.round),closed=one<Closing>(es,CLOSE,s.round);invariant(!closed||!!w,'RULE_UNRESOLVED','Unbound close receipt');invariant(!w||!!closed,'PENDING_ACTIONS','Extra choice is pending');}
 /** A grant can resolve even if the recipient skipped the skill or was locked.
  * No extra action is invented and the original base stays in the engine queue. */
 settleWithoutWindow(gameId:string,upgradeId:string){return this.repo.transaction(()=>{const {s,es,w}=this.read(gameId);invariant(upgradeInspectionQA(s)&&!w,'RULE_UNRESOLVED','QA only without an opened window');const u=this.repo.actionById(gameId,upgradeId);invariant(u?.status==='ACCEPTED'&&actionMatches(s,u.action)&&u.action.skillId===UPGRADE_PROOF_SKILL&&u.action.targetIds.length===1&&participant(s,u.action.targetIds[0]!).currentCharacterId===25,'RULE_UNRESOLVED','Missing accepted upgrade');const rule=upgradeProofAdapter(),check=canResolveAccepted(s,u.action,rule);const events:PendingEvent[]=[];if(check==='LOCKED'){events.push({eventType:'ACTION_CANCELLED',payload:{actionId:upgradeId,reason:'SKILL_LOCKED'},visibility:'SERVER_INTERNAL',actorId:u.action.playerId,correlationId:upgradeId});}else{validateAction({...s,phase:'NIGHT_COLLECT'},u.action,rule,0,0);const b=this.repo.queued(gameId).find(i=>i.action.playerId===u.action.targetIds[0]&&i.action.skillId===INSPECTION_SKILLS[25]);invariant(!b||canResolveAccepted(s,b.action,this.registry.get(b.action.skillId,s.ruleVersion))==='LOCKED','PENDING_ACTIONS','A valid base requires the extra-choice window');const c:MechanicalChoice={gameId,round:s.round,actorId:u.action.playerId,targetId:u.action.targetIds[0]!,actionId:upgradeId,kind:'UPGRADE'};recordMechanicalChoice(s,this.history(gameId,es),c);events.push({eventType:RECEIPT,payload:{...c},visibility:'SERVER_INTERNAL',correlationId:upgradeId},{eventType:'ACTION_RESOLVED',payload:{actionId:upgradeId},visibility:'SERVER_INTERNAL',actorId:u.action.playerId,correlationId:upgradeId});}const seq=new EventLedger(this.repo).append(gameId,s.ruleVersion,events);this.repo.markAction(gameId,upgradeId,check==='LOCKED'?'CANCELLED':'RESOLVED',seq);});}
 remainingUpgrades(gameId:string,actorId:string){return 2-this.history(gameId,this.repo.events(gameId)).filter(r=>r.actorId===actorId).length;}
 finish(gameId:string,actorId:string,c:Choice){choiceValid(c);return this.repo.transaction(()=>{
  const {s,es,w,closed}=this.read(gameId);invariant(w&&w.actorId===actorId,'UNAUTHORIZED','No private extra choice');
  if(closed){invariant(closed.key===c.key&&closed.targetId===c.targetId,'IDEMPOTENCY_CONFLICT','Extra choice already closed');return {duplicate:true};}
  invariant(w.stateHash===hash(s)&&w.deferredHash===deferredHash(s,this.repo,[]),'REVISION_CONFLICT','State changed during extra choice');
  const base=this.repo.actionById(gameId,w.baseId),h=this.history(gameId,es),rule=this.registry.get(INSPECTION_SKILLS[25],s.ruleVersion);
  invariant(base?.status==='RESOLVED'&&base.action.playerId===actorId&&actionMatches(s,base.action)&&this.repo.skillUsage(gameId,actorId,rule.skillId,s.round,'NIGHT_COLLECT')===1&&h.some(r=>r.actionId===w.upgradeId&&r.round===s.round&&r.targetId===actorId),'RULE_UNRESOLVED','Missing resolved base/grant');
  invariant(!this.repo.actionByKey(gameId,actorId,c.key),'IDEMPOTENCY_CONFLICT','Extra choice key reused');
  const events:PendingEvent[]=[this.observation(s,base.action)];let extra:GameAction|undefined;
  if(c.targetId!==undefined){
   const id=`ae-x2-${hash([gameId,s.round,actorId,c.key]).slice(0,48)}`;
   extra={...base.action,actionId:id,idempotencyKey:c.key,targetIds:[c.targetId]};
   invariant(!this.repo.actionByKey(gameId,actorId,c.key)&&!this.repo.actionById(gameId,id),'IDEMPOTENCY_CONFLICT','Extra action ID/key reused');
   validateUpgradedInspectionProof({...s,phase:'NIGHT_COLLECT'},rule,h,base.action,extra,1);
   invariant(canResolveAccepted(s,extra,rule)==='OK','SKILL_LOCKED','Extra action locked');
   events.push(this.observation(s,extra),{eventType:'ACTION_RESOLVED',payload:{actionId:id},visibility:'SERVER_INTERNAL',actorId,correlationId:id});
   this.repo.storeAction(extra,hash(extra));
  }
  const result:Closing={round:s.round,key:c.key,...(extra?{targetId:c.targetId,extraId:extra.actionId}:{})};
  events.push({eventType:CLOSE,payload:{...result},visibility:'SERVER_INTERNAL',correlationId:w.baseId});
  const seq=new EventLedger(this.repo).append(gameId,s.ruleVersion,events);if(extra)this.repo.markAction(gameId,extra.actionId,'RESOLVED',seq);
  return {duplicate:false};
 });}
}
