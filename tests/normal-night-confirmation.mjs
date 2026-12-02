import assert from 'node:assert/strict';
/** Test-only client helper: explicitly confirm skipped night skills as each
 * simulated participant, never bypass server readiness. */
export async function confirmRemainingNight(users,view,post){
 for(const u of users){
  const v=await view(u);
  if(v.nightConfirmation?.canConfirm){
   const r=await post('night-confirm',{phaseId:v.nightConfirmation.phaseId},u);
   assert.equal(r.status,200,JSON.stringify(r));
  }
 }
}
export async function advanceConfirmedNight(users,view,post,host){
 await confirmRemainingNight(users,view,post);
 const v=await view(host);
 assert.equal(v.hostProgress?.allReceived,true,'Host not ready after participant confirmations');
 const r=await post('advance-night',{phaseId:v.hostProgress.phaseId,expectedRevision:v.revision},host);
 assert.equal(r.status,200,JSON.stringify(r));
 for(const key of ['resolved','cancelled','randomDraws'])assert(!Object.hasOwn(r.resolution,key),'Normal receipt leaks '+key);
 return r;
}
