/** CORE-03-DEV-02. Isolated fixture registry, never an admission policy. */
import {RULESET_VERSION,type GameAction,type GameState,type Effect} from '../../../shared/contracts/index.js';
import {invariant} from '../common/errors.js';
import {RuleRegistry,type RuleAdapter} from '../engine/rules.js';
import {participant} from '../engine/state.js';
import type {EngineService} from '../engine/service.js';
import {createFixtureRegistry} from '../fixtures/test-adapters.js';
import type {GameRepository} from '../persistence/sqlite.js';
import {FUNCTION_SCAN,ORDINARY_LAST,ORDINARY_VOLUNTARY,checkFunctionScope,
  registerFunctionInspectionTest,wolfSeerRoster,wolfSeerTestOnly} from './function-inspection.js';

export const RENOUNCE='fixture.3.renounce';

// No fictional character ID. The permanent marker carries the cause, while
// the engine keeps both character IDs, faction and all prior action records.
function conversion(targetId:string,key:typeof ORDINARY_LAST|typeof ORDINARY_VOLUNTARY):Effect {
  return {type:'STATUS',targetId,key,visibility:'SERVER_INTERNAL'};
}

export function wolfSeerSelfView(s:GameState,authenticatedPlayerId:string){
  const seer=wolfSeerRoster(s);
  if(seer.playerId!==authenticatedPlayerId||!seer.effects.length)return undefined;
  return {roleNameOverride:'Sói thường'};
}

export function submitRenunciation(engine:EngineService,authenticatedPlayerId:string,a:GameAction){
  wolfSeerTestOnly();
  invariant(a.playerId===authenticatedPlayerId&&a.skillId===RENOUNCE,'UNAUTHORIZED','Self only');
  return engine.submit(a);
}

export function createWolfSeerLab(repo:GameRepository):RuleRegistry {
  wolfSeerTestOnly();
  const base=createFixtureRegistry(),registry=new RuleRegistry();
  registerFunctionInspectionTest(base);
  for(const skill of ['fixture.damage','fixture.heal','fixture.block'])
    registry.register(base.get(skill,RULESET_VERSION));

  // NV03 is phase independent. The fixture can finalize in day or night.
  // Apply the marker directly after the death in the same effect group.
  const finish=base.get('fixture.finalize',RULESET_VERSION);
  registry.register({...finish,evaluate(s,a,ctx){
    const target=participant(s,a.targetIds[0]!);
    const seer=wolfSeerRoster(s,target.playerId);
    const effects=finish.evaluate(s,a,ctx);
    if(target.currentCharacterId===33&&seer.life==='ALIVE'&&!seer.effects.length)
      effects.push(conversion(seer.playerId,ORDINARY_LAST));
    return effects;
  }});

  // Trial timing only. Reject the ambiguous combination at intake in either
  // order, leaving the first accepted command intact and retryable.
  function exclusive(rule:RuleAdapter,other:string){
    registry.register({...rule,validateSubmission(s,a){
      rule.validateSubmission?.(s,a);
      invariant(repo.skillUsage(s.gameId,a.playerId,other,s.round,s.phase)===0,
        'RULE_UNRESOLVED','Cannot combine inspection and renunciation');
    }});
  }
  exclusive(base.get(FUNCTION_SCAN,RULESET_VERSION),RENOUNCE);
  exclusive({
    characterId:3,skillId:RENOUNCE,ruleId:'TEST_FIXTURE_CORE_03_RENOUNCE',ruleVersion:RULESET_VERSION,
    phases:['NIGHT_COLLECT'],priority:15,maxUsesPerPhase:1,
    target:{min:0,max:0,allowSelf:false,aliveOnly:true},
    validateSubmission:checkFunctionScope,
    evaluate(s,a){
      checkFunctionScope(s);
      invariant(s.phase==='NIGHT_RESOLVE'&&a.phase==='NIGHT_COLLECT'&&a.gameId===s.gameId&&
        a.ruleVersion===s.ruleVersion&&a.round===s.round&&a.skillId===RENOUNCE&&
        !a.targetIds.length&&participant(s,a.playerId).currentCharacterId===3,
        'RULE_UNRESOLVED','Invalid renunciation');
      return [conversion(a.playerId,ORDINARY_VOLUNTARY)];
    }
  },FUNCTION_SCAN);
  return registry;
}
