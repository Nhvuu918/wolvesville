// Run from repository root on a fresh build. No fixtures, account DB or server.
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {withKernel} from '../../dist/backend/src/game/archive.js';
import {RuleRegistry} from '../../dist/backend/src/engine/rules.js';
import {APPROVED_RULESET_VERSION} from '../../dist/shared/contracts/index.js';
import {NORMAL_DECKS} from '../../dist/backend/src/game/normal-decks.js';
import {NATIVE_RELEASE_CANDIDATES} from '../../dist/backend/src/game/normal-release.js';
const read = p => readFileSync(p,'utf8');
const json = p => JSON.parse(read(p+'.json'));
const rules = name => json('data/rules/'+name);
const history = name => json('docs/full50-handover/'+name);
const roles=json('data/character'), skills=rules('skills'), baseline=rules('official_merged_118');
const specs=rules('tests_207'), master=history('OWNER_DECISIONS_MASTER');
const effective=rules('s15_effective_rule_registry'), tracker=history('FULL_ROLE_TRACKER').roles;
const full=rules('owner_full50_decisions_20261127'), delegated=history('GAME_DIRECTOR_DECISIONS');
const preview=rules('owner_v1_3_4_effective_registry_preview_s27');
const unique = a => [...new Set(a)];
assert.deepEqual(json('frontend/character'),roles);
assert.deepEqual(roles.map(r=>r.id),Array.from({length:97},(_,i)=>i+1));
assert.deepEqual([skills.length,unique(skills.map(x=>x.skill_id)).length,baseline.length,specs.length],[145,145,118,207]);
assert.deepEqual(master.historical118,baseline);
assert.deepEqual(master.ownerFull50Record.decisions,full.decisions);
assert.deepEqual(effective.ruleVersion,APPROVED_RULESET_VERSION);
assert.equal(preview.effective,false);
assert.equal(full.officialActivation,false);
for(const item of master.ownerChoices){
 const source=JSON.parse(read(item.source));
 const decision=source.decisions?.find(x=>x.id===item.id) ?? source;
 assert.equal(decision.id??decision.decisionId,item.id);
 assert.equal(decision.choice,item.choice);
}
const registry=new RuleRegistry();
const original=RuleRegistry.prototype.register;
const adapters=[];
const done=Symbol();
try{
 RuleRegistry.prototype.register=function(rule){
   original.call(this,rule);
   original.call(registry,rule);
   const path=new Error().stack.split('\n').find(x=>x.includes('/official/'))?.split('/official/').pop().split('.js:')[0];
   assert.ok(path);
   const {evaluate,validateSubmission,...data}=registry.get(rule.skillId,APPROVED_RULESET_VERSION);
   adapters.push({...data,module:path,customValidation:!!validateSubmission});
 };
 withKernel(undefined,false,()=>{throw done},true);
}catch(e){if(e!==done)throw e}
finally{RuleRegistry.prototype.register=original}
const pending29=[[11,25,76],[25,50,74],[11,25,50,74],[25,31,50,74],[9,25,50,74]];
const pending40=[[8,28,74],[8,9,28],[8,9,28,74],[8,25,28,74],[8,9,25,28,74],[8,25,28],[8,9,25,28],[8,25,63],[8,25,63,74],[25,28,55],[25,28,37]];
const scopes={default:NORMAL_DECKS,gated:NATIVE_RELEASE_CANDIDATES,pending29,pending40};
const decks=Object.values(scopes).flatMap(Object.values);
assert.equal(unique(decks.map(d=>[...d].sort((a,b)=>a-b).join())).length,40);
// Positional crosswalk only for split source rows. Helpers/passives are explicit.
const splits={
 5:['weigh-soul','-'],11:['qa:upgrade-inspection-window','maintenance'],
 16:['delayed-poison','antidote'],17:['-','day-judgment'],
 19:['ballot-offer','-','ballot-offer ballot-accept ballot-decline','-','-','-','-'],
 23:['shield','passive:soul-shooter','shoot'],24:['jail shoot-prisoner','passive:jail-chat'],
 29:['rescue','poison'],33:['-','force-vote hanging-revenge hanging-revenge-skip'],
 36:['fireball','shield'],51:['passive:medium-chat','ferry'],54:['shoot','reveal'],
 63:['redirect','redirect'],67:['shield','sword'],78:['-','meteor'],87:['sedative','rescue'],
 90:['recruit','sacrifice'],94:['effigy','passive:inspection-rules'],
 3:['passive:inspection-rules'],20:['passive:reactive-rules'],28:['passive:victory-predicates']
};
const extra={8:'victory-predicates',15:'deep-links',26:'medium-chat',27:'life02',35:'mirror-investigation',
 37:'swap-rules',48:'final-pack',55:'breakthrough-rules',64:'bell-rules',68:'hanging-follow',88:'hanging-follow',93:'final-pack'};
const related={3:['DC-INSPECTION-ORDER-01'],10:['DEC-BT-02','DC-TRAP-02'],23:['DC-SOUL-01','DC-SOUL-02'],
 25:['DC-INSPECTION-ORDER-01'],26:['FULL50-CLARIFY-08'],35:['DC-MIRROR-MULTIVICTIM-01'],
 74:['DC-INSPECTION-ORDER-01'],90:master.ownerChoices.map(x=>x.id).filter(x=>x.startsWith('DC-CULT-'))};
const tests = readdirSync('tests').filter(f=>f.endsWith('.test.mjs')||f.endsWith('.py')).sort()
 .map(f=>[f,read('tests/'+f).split('\n')]);
function refs(key){
 const hits=[];
 for(const [file,lines] of tests){
  const index=lines.findIndex(line=>line.includes(key));
  if(index>=0)hits.push(file+':'+(index+1));
 }
 return hits;
}
const index=baseline.map(rule=>({
 code:rule.code,
 skills:skills.filter(s=>s.rule_ids.includes(rule.code)).map(s=>s.skill_id),
 tests:refs(rule.code)
}));
for(const s of skills)for(const id of s.test_ids)assert.ok(specs.some(t=>t.test_id===id),id);
const rows=roles.map(character=>{
 const {id,name,team}=character;
 const old=tracker.find(x=>x.id===id);
 assert.equal(old.name,name);
 const source=skills.filter(s=>s.character_id===id);
 assert.ok(source.length);
 if(splits[id])assert.equal(splits[id].length,source.length);
 const available=adapters.filter(a=>a.skillId.startsWith('official.'+id+'.'));
 const entries=source.map((s,i)=>{
  assert.equal(s.character_name,name);
  const selectors=splits[id]?.[i].split(' ')??available.map(a=>a.skillId.split('.')[2]);
  const handlers=selectors.filter(k=>k!=='-'&&!k.includes(':')).map(k=>{
   const a=available.find(a=>a.skillId==='official.'+id+'.'+k);
   assert.ok(a,k);
   return {...a,literalReferences:refs(a.skillId)};
  });
  const helpers=selectors.filter(k=>k.includes(':'));
  if(extra[id])helpers.push('related:'+extra[id]);
  for(const helper of helpers)read('backend/src/official/'+helper.split(':')[1]+'.ts');
  const status=handlers.length?'EXECUTABLE/PARTIAL':helpers.length?'HELPER/PARTIAL':'UNMAPPED';
  return {status,source:s,handlers,helpers};
 });
 const owner=unique([...full.decisions.filter(x=>x.roleIds.includes(id)).map(x=>x.id),
  ...old.ownerQuestionsMapped.filter(k=>full.decisions.some(d=>d.id===k)),...related[id]??[],
  ...team==='soi'?['DEC-BT-01','DC-PACK-KEEP','FULL50-CLARIFY-47']:[]]);
 const memberships=Object.fromEntries(Object.entries(scopes).map(([k,v])=>[k,Object.entries(v).filter(([,ids])=>ids.includes(id)).map(([key,ids])=>Array.isArray(v)?ids.join(','):key)]));
 return {character,entries,owner,delegated:delegated.filter(d=>d.roles.includes(id)).map(d=>d.id),
  dependencies:old.dependentCharacterIds,legacyAnswer:old.legacySourceAnswer,memberships,
  historicalBranches:rules('s15_atomic_branch_registry').branches.filter(b=>b.characterId===id)};
});
const entries=rows.flatMap(r=>r.entries);
assert.deepEqual(unique(entries.flatMap(e=>e.handlers.map(a=>a.skillId))).sort(),adapters.map(a=>a.skillId).sort());
const counts={roles:roles.length,adapters:adapters.length,adapterRoles:rows.filter(r=>r.entries.some(e=>e.handlers.length)).length,
 unmappedRoles:rows.filter(r=>r.entries.every(e=>e.status==='UNMAPPED')).length,
 entries:Object.fromEntries(unique(entries.map(e=>e.status)).map(k=>[k,entries.filter(e=>e.status===k).length]))};
if(process.argv.includes('--json')){
 console.log(JSON.stringify({counts,rows,scopes,index,baseline,specs,effective,preview,master,delegated},null,2));
}else{
 console.log('# Main 4b3fc9a · role and skill crosswalk\n\nSee [method and exceptions](README.md). Numbers are adapter priorities. Fixture pointers are literal references only.\n');
 console.log('    '+JSON.stringify(counts)+'\n');
 for(const {character:c,entries,owner,delegated,dependencies,memberships} of rows){
  console.log('## '+c.id+' · '+c.name+' · '+c.teamName+'\n');
  console.log(c.desc.trim().replace(/\s+/g,' ')+'\n');
  console.log('Dependencies (tracker) '+(dependencies.join(', ')||'—')+' · Owner candidate '+(owner.join(', ')||'—')+' · DEV '+(delegated.join(', ')||'—')+'\n');
  console.log(Object.entries(memberships).map(([k,v])=>k+' '+(v.join(' / ')||'—')).join(' · ')+'\n');
  for(const {source:s,status,handlers,helpers} of entries){
   console.log('- **'+s.skill_id+' '+status+'** '+s.skill_label+' · '+s.phase+' · '+[...s.rule_ids,...s.test_ids,...helpers].join(' ').padEnd(1,'—') );
   for(const a of handlers){
    const t=a.target;
    console.log('  - `'+a.skillId+'` '+a.module+'.ts · '+a.phases.join('/')+' @'+a.priority+' · targets '+t.min+'–'+t.max+(t.allowSelf?' incl self':' other')+(t.aliveOnly?' living':' custom')+' · phase cap '+(a.maxUsesPerPhase??'check handler')+' · '+(a.literalReferences.slice(0,2).join(' ')||'no literal fixture'));
   }
  }
  console.log('');
 }
 console.log('## Baseline rule index\n\nRule | Direct inventory references | First literal test reference\n---|---|---');
 for(const item of index) console.log([item.code,item.skills.join(' ')||'cross-cutting / no direct link',item.tests[0]||'—'].join(' | '));
}
