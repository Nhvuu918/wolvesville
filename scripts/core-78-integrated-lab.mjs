/** Requires both the #18 death adapter and #20 journal, in a local lab build.
 * Uses the very same SQLite archive for role intake, deaths and submissions. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {S13_SKILLS,s13UseCount} from '../dist/backend/src/official/s13-mechanics.js';
import {astronomerLabRegistry,NEW_MOON} from '../dist/backend/src/experimental/owner-bb-v2/astronomer.js';
import {OwnerBBV2Journal} from '../dist/backend/src/experimental/owner-bb-v2/journal.js';

export function registerAstronomerHistory(fixture){
  const meteor=S13_SKILLS.meteor;
  for(const [label,wolves,history,powers,expected,casualties] of [
    ['blood + new moon',[21,48,76],{discuss:[48],hang:76,atomic:true},[NEW_MOON],2,[]],
    ['cub + meteor',[86,76],{night:[86]},[meteor],2,[25,74,78]],
    ['joint cap + both',[21,86,76],{discuss:[76],hang:86},[meteor,NEW_MOON],2,[25]],
    ['one day death',[21,48,76],{night:[48],hang:76},[NEW_MOON,meteor],1,[25]],
    ['two living voters',[21,86,76],{hang:86},[NEW_MOON],2,[]]
  ])test('CORE97 integrated #78 '+label,t=>{
    const f=fixture(t,wolves,true,astronomerLabRegistry);
    f.cycle(history);
    const {gameId,round,ruleVersion,phase}=f.read().state;
    const stream='pack-v2:'+gameId+':'+round;
    const file=join(f.dir,'lab.db');
    let journal=new OwnerBBV2Journal(file);
    t.after(()=>journal.close());
    const actions=powers.map(skillId=>({actionId:skillId,idempotencyKey:skillId,gameId,
      round,ruleVersion,phase,playerId:'p78',skillId,targetIds:skillId===meteor?['p25']:[],
      timestamp:1,payload:{}}));
    for(const a of actions)assert.equal(f.submit(a).status,'ACCEPTED');
    f.reopen();
    assert.equal(f.submit(actions[0]).duplicate,true);
    const {context}=f.snapshot(),{wolfIds,maxTargets}=context.entitlement;
    assert.equal(maxTargets,expected);
    journal.execute('open-pack',0,{kind:'PACK_OPEN',context});
    const inspect=()=>journal.replay(stream).aggregate;
    const pick=(actorId,i,targets)=>journal.execute('selection-'+i,i+1,{kind:'PACK_SUBMIT',
      actorId,context,command:{targets,key:'selection-'+i,expectedRevision:i}});
    const before=inspect();
    assert.throws(()=>pick('p78',0,['p25']),/FORBIDDEN/);
    assert.throws(()=>pick(wolfIds[0],0,['p25','p74','p78'].slice(0,maxTargets+1)),/INVALID_TARGET/);
    assert.deepEqual(inspect(),before);
    wolfIds.forEach((actor,i)=>pick(actor,i,['p74','p78'].slice(0,maxTargets)));
    journal.execute('lock-pack',wolfIds.length+1,{kind:'PACK_LOCK',context,expectedRevision:wolfIds.length});
    const locked=inspect().state;
    assert.equal(locked.result.candidateAttacks.length,expected);
    assert.throws(()=>journal.ownPackView(context,'p78'),/FORBIDDEN/);
    const snapshot=f.snapshot(locked);
    const cmd={kind:'PACK_ASTRONOMER_COMMIT',state:snapshot.context.state,
      queued:snapshot.queued,history:snapshot.history};
    const run=c=>journal.execute('commit-night',wolfIds.length+2,c);
    assert.throws(()=>run({...cmd,history:[]}),/DEATH_LEDGER_NOT_CLOSED/);
    assert.equal(inspect().commit,undefined);
    const {outcome:r}=run(cmd);
    assert.equal(r.candidateOnly,true);
    assert.equal(r.winnerEvaluated,false);
    for(const k of [meteor,NEW_MOON])assert.equal(s13UseCount(r.state,'p78',k),Number(powers.includes(k)));
    assert.deepEqual(r.events.filter(e=>e.visibility!=='SERVER_INTERNAL').map(e=>e.payload.playerId).sort(),
      casualties.map(n=>'p'+n).sort());
    journal.close();
    f.reopen();
    journal=new OwnerBBV2Journal(file);
    assert.deepEqual(inspect().commit,r);
    assert.deepEqual(f.snapshot(locked),snapshot);
    assert.equal(run(cmd).duplicate,true);
    assert.throws(()=>run({...cmd,queued:[]}),/IDEMPOTENCY_CONFLICT/);
  });
}
