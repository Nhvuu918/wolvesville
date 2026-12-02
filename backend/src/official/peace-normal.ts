import {isApprovedRuleVersion,type GameState} from '../../../shared/contracts/index.js';
/** CORE-01Q: exact single-wolf development composition, persisted match scope. */
export const PEACE_USED='OFFICIAL_79_USED_ONCE';
export const PEACE_BITE='official.79.pack-bite';
export function peaceNormalDomain(s:GameState):boolean {
 return s.nativeDevelopmentScope==='NATIVE-1-CLOSED-DOMAINS'&&isApprovedRuleVersion(s.ruleVersion)&&['25,74,79','25,28,79'].includes(s.participants.map(p=>p.initialCharacterId).sort((a,b)=>a-b).join(','))&&!s.links.length&&s.participants.every(p=>p.initialCharacterId===p.currentCharacterId&&p.initialFaction===p.currentFaction&&!p.winLinks.length&&['ALIVE','DEAD_FINAL'].includes(p.life));
}

// Bounded single-wolf #76 domains: inspection, maintenance and antidote.
// No conversion, stacked protection or extra wolf.
export const NIGHTMARE_BITE='official.76.pack-bite';
export const NIGHTMARE_NORMAL_EFFECTS=['OFFICIAL_76_NIGHTMARE_LOCK','OFFICIAL_76_NIGHTMARE_USED','OFFICIAL_5_JUDGMENT_USED','S13_11_MAINTENANCE','S13_16_POISON','S13_16_ANTIDOTE'];
export function nightmareNormalDomain(s:GameState):boolean {
 return s.nativeDevelopmentScope==='NATIVE-1-CLOSED-DOMAINS'&&isApprovedRuleVersion(s.ruleVersion)&&['25,74,76','5,25,76','11,25,76','16,25,76','9,25,74,76','25,31,74,76'].includes(s.participants.map(p=>p.initialCharacterId).sort((a,b)=>a-b).join(','))&&!s.links.length&&s.participants.every(p=>p.initialCharacterId===p.currentCharacterId&&p.initialFaction===p.currentFaction&&!p.winLinks.length&&['ALIVE','DEAD_FINAL'].includes(p.life));
}

/** CORE-01R: the exact peace/jester domain has one known wolf and no conversion. */
export function peaceBiteRecipient(s:GameState,p:GameState['participants'][number]):boolean {
 return p.currentFaction==='dan'||peaceNormalDomain(s)&&p.currentCharacterId===28&&p.currentFaction==='phe3';
}

export function nightmareAntidoteDomain(s:GameState):boolean {return nightmareNormalDomain(s)&&s.participants.some(p=>p.initialCharacterId===16);}

/** CORE-01X: exact #50 single-wolf scope. #50 source + NV53 recorded answer:
 * only the numb skill rests for one night, not ordinary pack bite.
 * No conversion, stacked defenses or multiwolf claims. */
export const NUMB_BITE='official.50.pack-bite';
export function numbNormalDomain(s:GameState):boolean {
 return s.nativeDevelopmentScope==='NATIVE-1-CLOSED-DOMAINS'&&isApprovedRuleVersion(s.ruleVersion)&&['25,50,74','9,25,50,74','25,31,50,74','11,25,50,74'].includes(s.participants.map(p=>p.initialCharacterId).sort((a,b)=>a-b).join(','))&&!s.links.length&&s.participants.every(p=>p.initialCharacterId===p.currentCharacterId&&p.initialFaction===p.currentFaction&&!p.winLinks.length&&['ALIVE','DEAD_FINAL'].includes(p.life));
}
