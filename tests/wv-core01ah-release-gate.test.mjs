import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,mkdirSync,writeFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
const script=fileURLToPath(new URL('../scripts/normal-release-01ah.mjs',import.meta.url));
function checkBlocked(overrides,reason){
 const cwd=mkdtempSync(join(tmpdir(),'wv-release-gate-'));
 try{
  const path=join(cwd,'release-output/CORE-01AH/normal-production.env');
  mkdirSync(join(cwd,'release-output/CORE-01AH'),{recursive:true});writeFileSync(path,'STALE=1');
  const env={...process.env};for(const k of ['GITHUB_ACTIONS','CI','DATABASE_URL'])delete env[k];Object.assign(env,overrides);
  const r=spawnSync(process.execPath,[script],{cwd,env,encoding:'utf8',timeout:8000});
  assert.equal(r.status,1,r.stderr);assert.match(r.stderr,reason);assert.equal(existsSync(path),false,'a stale activation file must not survive a failed gate');
 }finally{rmSync(cwd,{recursive:true,force:true});}
}
test('AH release config blocked outside CI',()=>checkBlocked({},/only in the CI/));
test('AH release config blocked without PostgreSQL and removes stale config',()=>checkBlocked({CI:'true',GITHUB_ACTIONS:'true'},/PostgreSQL mandatory/));
test('AH release config refuses remote database without connecting',()=>checkBlocked({CI:'true',GITHUB_ACTIONS:'true',DATABASE_URL:'postgresql://wolvesville:test@remote.invalid/wolvesville'},/isolated CI PostgreSQL/));
