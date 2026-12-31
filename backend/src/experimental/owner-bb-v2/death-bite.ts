/** LIFE-03 / #86 / VH74. Read-only test adapter for the existing BB reducer.
 * No live registration. Only server history can establish a bonus. */
import {isApprovedRuleVersion,type GameState} from '../../../../shared/contracts/index.js';
import {replay} from '../../engine/replay.js';
import {transition,validateState} from '../../engine/state.js';
import {hasClosedDeathLedger} from '../../official/stable-death-proof.js';
import type {GameRepository} from '../../persistence/sqlite.js';
import {candidateMatchBinding} from '../owner-bb/binding.js';
import {canonical} from '../../common/canonical.js';
import {LIVE_PACK,packContext,astronomerPackBase} from './live-profile.js';
import {BB_FINAL_POLICY} from './night-action-group.js';
import {ALL_PLAYER_POLICY} from './representative-order.js';
import {openPack,submitPack,lockPack,type PackContext,type PackState} from './pack.js';

function requireProof(condition:unknown):asserts condition {
  if(!condition)throw Error('UNVERIFIED_DEATH_BITE');
}

// Closing a ballot can commit DAY_RESOLVE and NIGHT_COLLECT atomically.
function verifyClock(before:GameState,after:GameState){
  if(before.phase==='DAY_VOTE_COLLECT'&&after.phase==='NIGHT_COLLECT')
    before=transition(before,'DAY_RESOLVE');
  const expected=before.phase===after.phase?before:transition(before,after.phase);
  requireProof(expected.round===after.round);
}

export function deathBiteContext(repo:GameRepository,gameId:string):PackContext {
  return verifiedSnapshot(repo,gameId,false).context;
}

/** Trusted lab only. Capture one consistent revision for the pack, #78 queue
 * and death provenance. Recheck a sealed journal against that exact revision
 * before deriving a commit command. No actor, quota or event input from UI. */
export function astronomerDeathBiteSnapshot(repo:GameRepository,gameId:string,sealed?:PackState){
  return verifiedSnapshot(repo,gameId,true,sealed);
}

function verifySeal(context:PackContext,sealed:PackState){
  let pack=openPack(context);
  for(const {actorId,key,targets} of sealed.entries){
    pack=submitPack(pack,context,actorId,{key,targets,expectedRevision:pack.revision}).state;
  }
  requireProof(sealed.locked&&canonical(sealed)===canonical(lockPack(pack,context,pack.revision)));
}

function verifiedSnapshot(repo:GameRepository,gameId:string,moon:boolean,sealed?:PackState){
  if(process.env.NODE_ENV!=='test'||(moon&&process.env.WV_OWNER_BB_LAB!=='1'))throw Error('TEST_ONLY_DEATH_BITE');
  return repo.transaction(()=>{
    const {state}=replay(repo,gameId);
    const {initial}=repo.get(gameId),events=repo.events(gameId);
    requireProof(isApprovedRuleVersion(state.ruleVersion)&&
      state.phase==='NIGHT_COLLECT'&&!state.completed&&!state.nativeReleaseVersion&&
      (!state.resolutionGate||state.resolutionGate.status==='CONTINUE'));
    if(moon){
      requireProof(state.participants.some(p=>p.currentCharacterId===78&&p.life==='ALIVE')&&
        !Object.keys(state).some(k=>k.startsWith('qa')));
    }else{
      requireProof(state.qaProfile===LIVE_PACK&&state.qaBbPolicyVersion===BB_FINAL_POLICY&&
        state.qaRepresentativePolicy===ALL_PLAYER_POLICY);
    }
    const context=moon?astronomerPackBase(state,initial):packContext(state);
    const villagers=moon?[25,74,78]:[5,9,25,31,74,77];
    validateState(initial);
    // Limit to stable pack membership and the existing BB defense subset.
    // In particular VH23 (#46) and other third-party powers are out of scope.
    requireProof(initial.phase==='ROLE_LOCKED'&&initial.round===1&&context.entitlement.wolfIds.length>0&&
      initial.participants.every(p=>p.life==='ALIVE'&&(
        (p.initialFaction==='soi'&&[21,48,76,86].includes(p.initialCharacterId))||
        (p.initialFaction==='dan'&&villagers.includes(p.initialCharacterId)))));
    requireProof(hasClosedDeathLedger(state,events));
    const binding=candidateMatchBinding(initial);
    const blood=initial.participants.find(p=>p.initialCharacterId===21);
    const cub=initial.participants.find(p=>p.initialCharacterId===86);
    requireProof(blood||cub);
    // A dead/locked #21, conversions, links and revival cycles need separate
    // rulings. Do not infer ongoing passive entitlement from those histories.
    if(blood)requireProof(context.entitlement.wolfIds.includes(blood.playerId));
    let before=initial,cubDied=false,dayDeaths=0;
    const dead=new Set<string>(),pending=new Set<string>();
    for(const e of events){
      requireProof(e.gameId===gameId&&e.eventType!=='PLAYER_REVIVED');
      if(e.eventType==='PLAYER_ELIMINATED'){
        const id=e.payload.playerId;
        requireProof(typeof id==='string'&&!dead.has(id)&&before.participants.some(p=>p.playerId===id));
        dead.add(id);
        pending.add(id);
        const day=['DAY_DISCUSS','DAY_VOTE_COLLECT','DAY_RESOLVE'].includes(before.phase);
        requireProof(day||['NIGHT_RESOLVE','WITCH_WINDOW','NIGHT_FINALIZE'].includes(before.phase));
        if(before.round===state.round-1){
          if(day)dayDeaths++;
          if(id===cub?.playerId)cubDied=true;
        }
      }
      if(e.eventType==='POST_ELIMINATION_CHAIN_PENDING'||e.eventType==='POST_ELIMINATION_CHAIN_CLOSED'){
        const id=e.payload.victimId;
        requireProof(typeof id==='string'&&pending.has(id));
        if(e.eventType==='POST_ELIMINATION_CHAIN_CLOSED'){
          requireProof(e.payload.pendingEffects===0);
          pending.delete(id);
        }
      }
      if(e.eventType!=='STATE_COMMITTED')continue;
      const next=e.payload.state as GameState;
      verifyClock(before,next);
      if(next.phase==='NIGHT_COLLECT')requireProof(!pending.size);
      requireProof(candidateMatchBinding(next)===binding&&!next.completed&&!next.links.length&&
        next.participants.every(p=>p.currentCharacterId===p.initialCharacterId&&p.currentFaction===p.initialFaction&&
          !p.winLinks.length&&!p.cultMembership&&p.life===(dead.has(p.playerId)?'DEAD_FINAL':'ALIVE')&&
          p.publicReportedDead===dead.has(p.playerId)));
      before=next;
    }
    requireProof(before.revision===state.revision);
    // Preserve #48's existing allowance, membership, representative and ACL.
    if(cubDied||(blood&&dayDeaths>=2))context.entitlement.maxTargets=2;
    if(sealed)verifySeal(context,sealed);
    return {context,history:events,queued:moon?repo.queued(gameId):[]};
  });
}
