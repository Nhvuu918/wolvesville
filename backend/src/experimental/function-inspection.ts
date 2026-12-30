/** CORE-03-DEV-01. Explicit test registry only, never the live factory. */
import {RULESET_VERSION,isModernRuleVersion,type GameState} from '../../../shared/contracts/index.js';
import {invariant} from '../common/errors.js';
import type {RuleRegistry} from '../engine/rules.js';
import {participant} from '../engine/state.js';

export const FUNCTION_SCAN='fixture.3.inspect-function';
const MULTI='mục tiêu có đa kĩ năng'; // NV03, not a list of the actual skills.
const functions=new Map([
  [25,'soi'],[74,'soi'],[31,'bảo vệ'],[32,'giết người'],[33,MULTI],[36,MULTI]
]);

function testOnly(){
  invariant(process.env.NODE_ENV==='test','RULE_UNRESOLVED','Test-only function inspection');
}

function checkScope(s:GameState){
  testOnly();
  // Reject the whole unsupported combination before any target-specific work.
  const ids=s.participants.map(p=>p.initialCharacterId).sort((a,b)=>a-b);
  invariant(isModernRuleVersion(s.ruleVersion)&&!s.completed&&!s.qaProfile&&!s.nativeReleaseVersion&&
    ids.join(',')==='3,25,31,32,33,36,74'&&!s.links.length&&s.participants.every(p=>
      p.currentCharacterId===p.initialCharacterId&&p.currentFaction===p.initialFaction&&
      !p.winLinks.length&&!p.effects.length&&['ALIVE','DEAD_FINAL'].includes(p.life)),
    'RULE_UNRESOLVED','Unverified function inspection domain');
  // NV03 removes the skill immediately on becoming the last wolf. Do not
  // adjudicate queued actions across a conversion in this experiment.
  invariant(s.participants.some(p=>p.currentCharacterId===33&&p.currentFaction==='soi'&&p.life==='ALIVE'),
    'RULE_UNRESOLVED','Ordinary wolf conversion outside scope');
}

export function registerFunctionInspectionTest(registry:RuleRegistry):void {
  testOnly();
  registry.register({
    skillId:FUNCTION_SCAN,ruleId:'TEST_FIXTURE_CORE_03_FUNCTION',characterId:3,
    ruleVersion:RULESET_VERSION,priority:100,phases:['NIGHT_COLLECT'],maxUsesPerPhase:1,
    target:{min:1,max:1,aliveOnly:true,allowSelf:false},
    validateSubmission:checkScope,
    evaluate(s,a){
      checkScope(s);
      invariant(s.phase==='NIGHT_RESOLVE'&&a.phase==='NIGHT_COLLECT'&&a.round===s.round&&
        a.ruleVersion===s.ruleVersion&&a.gameId===s.gameId&&a.skillId===FUNCTION_SCAN,
        'OUT_OF_PHASE','Invalid function scan scope');
      const actor=participant(s,a.playerId);
      invariant(actor.currentCharacterId===3&&actor.currentFaction==='soi','UNAUTHORIZED','Not the wolf seer');
      invariant(a.targetIds.length===1&&a.targetIds[0]!==a.playerId,'TARGET_INVALID','Select one other player');
      const target=participant(s,a.targetIds[0]!);
      const value=functions.get(target.currentCharacterId);
      invariant(target.life==='ALIVE'&&value,'RULE_UNRESOLVED','No verified function result');
      return [{type:'INFORMATION_RESULT',key:'FUNCTION_CATEGORY',targetId:target.playerId,
        visibility:'PLAYER_PRIVATE',recipientId:actor.playerId,value}];
    }
  });
}
