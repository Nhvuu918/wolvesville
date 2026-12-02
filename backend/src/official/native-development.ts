/** CORE-01M: bounded admission for existing native rule domains. This does
 * not change role rules or claim compatibility across these families. */
export const NATIVE_DEV_SCOPE='NATIVE-1-CLOSED-DOMAINS' as const;
const DECKS:readonly (readonly number[])[]=[[8,25,26,28],[8,23,25,36],[25,28,55],[8,25,55],[25,28,37],[8,25,63],[8,25,63,74],[15,25,74],[15,25,28],[25,28,58],[25,28,37,74],[8,28,88],[25,28,88],[8,25,28,88],[8,9,28,88],[25,33,74,84],[25,28,33,74],[25,33,74,88],[19,25,28],[74,84,93,94],[74,84,87,93,94],
 // CORE-01P: bounded S12 compositions. CORE-01Q adds separate exact safe scopes.
 [8,28,74],[8,9,28],[8,9,28,74],[8,25,28,74],[8,9,25,28,74],[8,25,28],[8,9,25,28],[25,74,79],[25,74,76],[5,25,76],
 // CORE-01R: bounded maintenance and peace/Jester interactions.
 [11,25,76],[25,28,79],[16,25,76],
 // CORE-01W: single native defense, no stacking or conversions.
 [9,25,74,76],[25,31,74,76],
 // CORE-01X: numb, ordinary bite and one native defense.
 [25,50,74],[9,25,50,74],[25,31,50,74],[11,25,50,74],
 // CORE-01Z: exact jail domain, dynamic shot confirmation.
 [8,24,25],
 // CORE-01AA: add exact-role observer, no jail prevention or redirection.
 [8,24,25,74]];
const canonical=(ids:readonly number[])=>[...ids].sort((a,b)=>a-b).join(',');
export const nativeDevelopmentComposition=(ids:readonly number[])=>new Set(ids).size===ids.length&&DECKS.some(d=>canonical(d)===canonical(ids));
export const nativeDevelopmentEnabled=()=>process.env.WV_NATIVE_DEV_NORMAL==='1'&&process.env.NODE_ENV!=='production'&&process.env.WV_ARCHIVED_RULE_REGRESSION!=='1';
export const nativeDevelopmentKey=(ids:readonly number[])=>`dev-native:${canonical(ids)}`;
export const listNativeDevelopmentCompositions=()=>nativeDevelopmentEnabled()?DECKS.map(d=>({key:nativeDevelopmentKey(d),characterIds:[...d].sort((a,b)=>a-b),developmentScope:NATIVE_DEV_SCOPE})):[];
