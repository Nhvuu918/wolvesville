/** Shared single-layer resolver. The caller supplies the source-backed layer
 * domain and consumption policy; no generic priority between shields is invented. */
import type {GameState,Participant} from '../../../shared/contracts/index.js';
import {KernelError} from '../common/errors.js';
type Layer=Participant['effects'][number];
export function selectSingleDefense(layers:readonly Layer[],allowed:(layer:Layer)=>boolean,reason:string):Layer|undefined{
 if(layers.length>1||layers.some(layer=>!allowed(layer)))throw new KernelError('RULE_UNRESOLVED',reason);
 return layers[0];
}
export function consumeDefense(target:Participant,layer:Layer,consumable:boolean):string{
 if(!target.effects.some(x=>x.id===layer.id))throw new KernelError('RULE_UNRESOLVED','Protection layer is no longer active');
 if(consumable)target.effects=target.effects.filter(e=>e.id!==layer.id);
 return layer.id;
}

/** GD-DEFENSE-STACK-01: composed LIFE-02; CORE-01G reuses the same
 * native guard/snow consumption policy for bounded DEV ordinary pack bites. A renewable night guard
 * prevents the hit before a finite snow layer is consumed. A snow layer
 * persists after its provider dies, expires after its second night, and
 * is spent exactly once. Both apply to eligible night death-follow as
 * well as direct lethal roots, never to day hanging. */
import {GUARD_LAYER,SNOW_LAYER} from './support-rules.js';
import {activeNativeDefenseLayers} from './defense-interactions.js';
export function resolveNativeNightDefenseLayer(s:GameState,target:Participant):Layer|undefined{
 if(!['NIGHT_RESOLVE','WITCH_WINDOW'].includes(s.phase))return;
 const active=activeNativeDefenseLayers(s,target);
 const guard=selectSingleDefense(active.filter(e=>e.kind===GUARD_LAYER),()=>true,'Invalid composed guard layer');
 const layer=selectSingleDefense(active.filter(e=>e.kind===SNOW_LAYER),()=>true,'Invalid composed snow layer');
 if(guard)return guard;
 return layer;
}
export function resolveComposedNightDefense(s:GameState,target:Participant):'GUARD'|'SNOW'|undefined{
 const layer=resolveNativeNightDefenseLayer(s,target);
 if(layer){consumeDefense(target,layer,layer.kind===SNOW_LAYER);return layer.kind===GUARD_LAYER?'GUARD':'SNOW';}
}
