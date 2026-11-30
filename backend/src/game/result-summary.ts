import type {GameState} from '../../../shared/contracts/index.js';
export type WinnerGroup={kind:'village'|'wolves'|'cult'|'couple'|'independent'|'other';label:string;winnerIds:string[]};
/** Presentation of committed winner IDs only. Do not evaluate victory here.
 * Current win-group takes precedence over faction; unrelated solo winners stay separate. */
export function completedWinnerGroups(state:GameState,roleName:(id:number)=>string):WinnerGroup[]|undefined {
 if(!state.completed||state.phase!=='GAME_COMPLETED')return undefined;
 const groups=new Map<string,WinnerGroup>();
 for(const id of new Set(state.winnerIds)){
  const p=state.participants.find(x=>x.playerId===id);if(!p)continue;
  let key:string,kind:WinnerGroup['kind'],label:string;
  if(p.currentWinGroup){
   key='link:'+p.currentWinGroup;
   const link=state.links.find(l=>l.id===p.currentWinGroup&&l.active);
   if(link?.type==='RC01_CUPID_PAIR'){kind='couple';label='Phe Cặp đôi Cupid';}
   else if(p.currentFaction==='cult'){kind='cult';label='Phe Giáo Chủ';}
   else {kind='other';label='Nhóm liên kết chiến thắng';}
  }else if(p.currentFaction==='dan'){key='dan';kind='village';label='Phe Dân Làng';}
  else if(p.currentFaction==='soi'){key='soi';kind='wolves';label='Phe Sói';}
  else if(p.currentFaction==='cult'){key='cult';kind='cult';label='Phe Giáo Chủ';}
  else if(p.currentFaction==='phe3'){key='solo:'+id;kind='independent';label='Phe Ba — '+roleName(p.currentCharacterId);}
  else {key='other:'+id;kind='other';label='Người thắng — '+roleName(p.currentCharacterId);}
  const group=groups.get(key);if(group)group.winnerIds.push(id);else groups.set(key,{kind,label,winnerIds:[id]});
 }
 return [...groups.values()];
}
