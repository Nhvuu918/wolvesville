import {activeNativeRelease,activeNativeReleases,nativeReleaseKey,NATIVE_RELEASE_CANDIDATES} from './normal-release.js';
import {NATIVE_DEV_SCOPE,nativeDevelopmentEnabled,nativeDevelopmentComposition,nativeDevelopmentKey,listNativeDevelopmentCompositions} from '../official/native-development.js';
import {DEFENSE_DEV_SCOPE,defenseDevelopmentEnabled,defenseDevelopmentComposition,defenseDevelopmentKey,listDefenseDevelopmentCompositions} from '../official/defense-development.js';
import {MIRROR_DEV_SCOPE,mirrorDevelopmentEnabled,mirrorDevelopmentComposition,mirrorDevelopmentKey,listMirrorDevelopmentCompositions} from '../official/mirror-investigation.js';
import {LIFE_DEV_SCOPE,lifeDevelopmentEnabled,lifeDevelopmentComposition,lifeDevelopmentKey,listLifeDevelopmentCompositions} from '../official/lifecycle-composition.js';
/** ROOM-01/02: deployment allowlist, not an assertion that other decks are illegal.
 * Public composition metadata contains no per-player assignments or private state.
 * Keep historical keys stable. Rule version and evidence are recorded in QA reports.
 */
export const NORMAL_DECKS = {
 'knight':[8,25],
 's15-mystic-knight':[8,74],
 's15-knight-dual-seer':[8,25,74],
 's15-play-guard':[25,31,48,74],
 's26-mirror-guard':[25,31,35,74],
 's28-bell-leader':[25,48,64,74],
 's28-bell-linked':[15,25,64,74],
 's28-bell-revival':[8,25,26,64],
 's15-scale-leader-rescue':[9,25,48,74,87],
 's15-growth-guard-rescue':[25,31,48,74,87],
 's15-deep-leader':[25,48,74],
 's15-deep-leader-snow':[9,25,48,74],
 's15-deep-knight-snow':[8,9],
 's15-deep-knight-snow-aura':[8,9,25],
 's15-deep-knight-snow-role':[8,9,74],
 's15-deep-knight-snow-dual':[8,9,25,74],
} as const;
export type NormalAdmission =
 | {ok:true;deck:{key:string;characterIds:number[];developmentScope?:string;releaseVersion?:string}}
 | {ok:false;code:'INVALID_SELECTION'|'UNKNOWN_ROLE'|'DUPLICATE_ROLE'|'DEV_SCOPE_DISABLED'|'UNVERIFIED_COMPOSITION';message:string};

const legacyDecks=()=>Object.entries(NORMAL_DECKS).map(([key,ids])=>({key,characterIds:[...ids]}));

/** Fail closed: legacy release evidence or explicitly enabled, bounded LIFE scope.
 * A role having a handler does not establish composition compatibility. */
export function validateNormalComposition(ids:unknown):NormalAdmission {
 if(!Array.isArray(ids)||ids.length<1||ids.length>97||ids.some(id=>!Number.isInteger(id)))
  return {ok:false,code:'INVALID_SELECTION',message:'Cần danh sách ID nhân vật hợp lệ (1–97).'};
 if(ids.some(id=>id<1||id>97))
  return {ok:false,code:'UNKNOWN_ROLE',message:'Danh sách có ID nhân vật không tồn tại.'};
 if(new Set(ids).size!==ids.length)
  return {ok:false,code:'DUPLICATE_ROLE',message:'Không được chọn trùng nhân vật.'};
 const legacy=legacyDecks().find(d=>sameDeck(d.characterIds,ids));
 if(legacy)return {ok:true,deck:legacy};
 const release=activeNativeRelease(ids);
 if(release)return {ok:true,deck:{key:nativeReleaseKey(release),characterIds:[...NATIVE_RELEASE_CANDIDATES[release]],releaseVersion:release}};
 if(lifeDevelopmentComposition(ids)){
  if(!lifeDevelopmentEnabled())return {ok:false,code:'DEV_SCOPE_DISABLED',message:'Tổ hợp này mới được kiểm thử trong phạm vi phát triển, chưa phát hành Normal.'};
  return {ok:true,deck:{key:lifeDevelopmentKey(ids),characterIds:[...ids].sort((a,b)=>a-b),developmentScope:LIFE_DEV_SCOPE}};
 }
 if(defenseDevelopmentComposition(ids)){
  if(!defenseDevelopmentEnabled())return {ok:false,code:'DEV_SCOPE_DISABLED',message:'Tổ hợp phòng vệ mở rộng chỉ dành cho kiểm thử phát triển.'};
  return {ok:true,deck:{key:defenseDevelopmentKey(ids),characterIds:[...ids].sort((a,b)=>a-b),developmentScope:DEFENSE_DEV_SCOPE}};
 }
 if(mirrorDevelopmentComposition(ids)){
  if(!mirrorDevelopmentEnabled())return {ok:false,code:'DEV_SCOPE_DISABLED',message:'Tổ hợp Sói Gương mới chỉ dành cho kiểm thử phát triển.'};
  return {ok:true,deck:{key:mirrorDevelopmentKey(ids),characterIds:[...ids].sort((a,b)=>a-b),developmentScope:MIRROR_DEV_SCOPE}};
 }
 if(nativeDevelopmentComposition(ids)){
  if(!nativeDevelopmentEnabled())return {ok:false,code:'DEV_SCOPE_DISABLED',message:'Tổ hợp cơ chế mở rộng chỉ dành cho kiểm thử phát triển.'};
  return {ok:true,deck:{key:nativeDevelopmentKey(ids),characterIds:[...ids].sort((a,b)=>a-b),developmentScope:NATIVE_DEV_SCOPE}};
 }
 return {ok:false,code:'UNVERIFIED_COMPOSITION',message:'Tổ hợp chưa có bằng chứng kiểm thử tương thích đủ để chơi Normal.'};
}
export function normalDeck(key:unknown):readonly number[]|undefined {
 if(typeof key!=='string')return undefined;
 if(Object.hasOwn(NORMAL_DECKS,key))return NORMAL_DECKS[key as keyof typeof NORMAL_DECKS];
 const release=activeNativeReleases().find(v=>nativeReleaseKey(v)===key);
 if(release)return NATIVE_RELEASE_CANDIDATES[release];
 if(!/^(?:dev-life-modules|dev-mirror|dev-defense|dev-native):[1-9]\d?(?:,[1-9]\d?)*$/.test(key)||key.length>320)return undefined;
 const ids=key.slice(key.indexOf(':')+1).split(',').map(Number);
 const result=validateNormalComposition(ids);
 return result.ok&&result.deck.key===key?result.deck.characterIds:undefined;
}
export function listNormalDecks(){return [...legacyDecks(),...listLifeDevelopmentCompositions(),...listMirrorDevelopmentCompositions(),...listDefenseDevelopmentCompositions(),...listNativeDevelopmentCompositions().filter(d=>!activeNativeRelease(d.characterIds)),...activeNativeReleases().map(releaseVersion=>({key:nativeReleaseKey(releaseVersion),characterIds:[...NATIVE_RELEASE_CANDIDATES[releaseVersion]],releaseVersion}))];}
export function resolveCustomDeck(ids:unknown){const result=validateNormalComposition(ids);return result.ok?result.deck:undefined;}
export function sameDeck(a:readonly number[],b:readonly number[]):boolean{const x=[...a].sort((x,y)=>x-y),y=[...b].sort((x,y)=>x-y);return x.length===y.length&&x.every((v,i)=>v===y[i]);}
