import type {GameState} from '../../../shared/contracts/index.js';
/** Versioned, exact release candidates. Activation is OFF until the owner approves
 * the named scope (WV-RELEASE-ACTIVATION-01). No rule handler is changed. */
export const NATIVE_RELEASE_CANDIDATES={
 'WV-NORMAL-PEACE-JESTER-01':[25,28,79],
 'WV-NORMAL-FORBIDDEN-NIGHTMARE-01':[16,25,76],
 'WV-NORMAL-PEACE-OBSERVERS-01':[25,74,79],
 'WV-NORMAL-NIGHTMARE-OBSERVERS-01':[25,74,76],
 'WV-NORMAL-JAIL-KNIGHT-01':[8,24,25],
 'WV-NORMAL-JAIL-OBSERVERS-01':[8,24,25,74],
 'WV-NORMAL-GUARD-NIGHTMARE-01':[25,31,74,76],
 'WV-NORMAL-SNOW-NIGHTMARE-01':[9,25,74,76],
 // CORE-01AL exact candidates; still disabled until separate release approval.
 'WV-NORMAL-MAINTENANCE-NIGHTMARE-01':[11,25,76],
 'WV-NORMAL-NUMB-OBSERVERS-01':[25,50,74],
 'WV-NORMAL-NUMB-MAINTENANCE-01':[11,25,50,74],
 'WV-NORMAL-GUARD-NUMB-01':[25,31,50,74],
 'WV-NORMAL-SNOW-NUMB-01':[9,25,50,74],
} as const;
export type NativeReleaseVersion=keyof typeof NATIVE_RELEASE_CANDIDATES;
const canonical=(ids:readonly number[])=>[...ids].sort((a,b)=>a-b).join(',');
export function nativeReleaseMatches(version:unknown,ids:readonly number[]):version is NativeReleaseVersion{
 return typeof version==='string'&&Object.hasOwn(NATIVE_RELEASE_CANDIDATES,version)&&canonical(ids)===canonical(NATIVE_RELEASE_CANDIDATES[version as NativeReleaseVersion]);
}
export function parseNativeReleaseConfig(raw:string|undefined):NativeReleaseVersion[]|undefined{
 const requested=(raw??'').split(',').map(x=>x.trim()).filter(Boolean);
 // Unknown version or typo fails closed for the entire configuration.
 if(requested.some(x=>!Object.hasOwn(NATIVE_RELEASE_CANDIDATES,x)))return undefined;
 return [...new Set(requested)] as NativeReleaseVersion[];
}
export function activeNativeReleases():NativeReleaseVersion[]{
 return process.env.WV_ARCHIVED_RULE_REGRESSION==='1'?[]:parseNativeReleaseConfig(process.env.WV_APPROVED_NORMAL_RELEASES)??[];
}
export function activeNativeRelease(ids:readonly number[]):NativeReleaseVersion|undefined{
 return activeNativeReleases().find(v=>nativeReleaseMatches(v,ids));
}
export const nativeReleaseKey=(version:NativeReleaseVersion)=>`normal-release:${version}`;
/** Immutable release admission, not current environment flags, determines XP.
 * Old DEV archives have no release version and remain DEVELOPMENT forever. */
export function developmentMatchScope(s:GameState):string|undefined{
 if(s.life02DevelopmentScope||s.mirrorDevelopmentScope||s.defenseDevelopmentScope)return s.life02DevelopmentScope||s.mirrorDevelopmentScope||s.defenseDevelopmentScope;
 if(s.nativeReleaseVersion!==undefined){
  if(s.nativeDevelopmentScope==='NATIVE-1-CLOSED-DOMAINS'&&s.ruleVersion==='wolvesville-official-v1.3.3'&&nativeReleaseMatches(s.nativeReleaseVersion,s.participants.map(p=>p.initialCharacterId)))return undefined;
  return 'INVALID-NORMAL-RELEASE';
 }
 return s.nativeDevelopmentScope;
}
