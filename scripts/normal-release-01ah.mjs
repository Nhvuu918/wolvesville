// Release preparation ONLY: no production DB changes or deployment.
// Run after the complete CI backend job against its disposable PostgreSQL service.
import {spawnSync} from 'node:child_process';
import {mkdirSync,writeFileSync,renameSync,rmSync} from 'node:fs';
import {resolve} from 'node:path';
import {NATIVE_RELEASE_CANDIDATES,parseNativeReleaseConfig} from '../dist/backend/src/game/normal-release.js';
const approvedScope=Object.freeze({
 'WV-NORMAL-PEACE-JESTER-01':[25,28,79],
 'WV-NORMAL-FORBIDDEN-NIGHTMARE-01':[16,25,76],
 'WV-NORMAL-PEACE-OBSERVERS-01':[25,74,79],
 'WV-NORMAL-NIGHTMARE-OBSERVERS-01':[25,74,76],
 'WV-NORMAL-JAIL-KNIGHT-01':[8,24,25],
 'WV-NORMAL-JAIL-OBSERVERS-01':[8,24,25,74],
 'WV-NORMAL-GUARD-NIGHTMARE-01':[25,31,74,76],
 'WV-NORMAL-SNOW-NIGHTMARE-01':[9,25,74,76],
 'WV-NORMAL-MAINTENANCE-NIGHTMARE-01':[11,25,76],
 'WV-NORMAL-NUMB-OBSERVERS-01':[25,50,74],
 'WV-NORMAL-NUMB-MAINTENANCE-01':[11,25,50,74],
 'WV-NORMAL-GUARD-NUMB-01':[25,31,50,74],
 'WV-NORMAL-SNOW-NUMB-01':[9,25,50,74],
});
const approvedVersions=Object.keys(approvedScope);
const out=resolve('release-output/CORE-01AH');
// Remove stale generated config before any gate. Do not read or modify deployment env files.
mkdirSync(out,{recursive:true});
const envFile=resolve(out,'normal-production.env');
rmSync(envFile,{force:true});rmSync(envFile+'.tmp',{force:true});
function fail(message){console.error(message);process.exit(1);}
// GitHub Actions CI ephemeral postgres, never an arbitrary live database URL.
if(process.env.GITHUB_ACTIONS!=='true'||process.env.CI!=='true')fail('Release config is generated only in the CI quality-gates job.');
const db=process.env.DATABASE_URL;
if(!db)fail('PostgreSQL mandatory; DATABASE_URL absent. No activation config emitted.');
let url;try{url=new URL(db);}catch{fail('Invalid disposable PostgreSQL URL.');}
if(!['postgres:','postgresql:'].includes(url.protocol)||!['127.0.0.1','localhost'].includes(url.hostname)||url.username!=='wolvesville'||url.pathname!=='/wolvesville')fail('Expected the isolated CI PostgreSQL service; refusing other database targets.');
if(!parseNativeReleaseConfig(approvedVersions.join(','))||approvedVersions.length!==13||Object.keys(NATIVE_RELEASE_CANDIDATES).length!==13||approvedVersions.some(v=>JSON.stringify(NATIVE_RELEASE_CANDIDATES[v])!==JSON.stringify(approvedScope[v])))fail('Approved exact release scope has drifted.');
const env={...process.env,WV_REQUIRE_POSTGRES:'1'};
for(const key of ['NODE_ENV','WV_ARCHIVED_RULE_REGRESSION','WV_APPROVED_NORMAL_RELEASES','WV_NATIVE_DEV_NORMAL','WV_LIFE_MODULES_DEV_NORMAL','WV_MIRROR_DEV_NORMAL','WV_DEFENSE_DEV_NORMAL'])delete env[key];
const result=spawnSync(process.execPath,['--test','--test-name-pattern=CORE01S PostgreSQL|CORE01U SQLite release matrix|CORE01S exact|CORE01U release acceptance registry','tests/wv-core01m-native.test.mjs'],{env,encoding:'utf8',timeout:540000,maxBuffer:16*1024*1024});
const log=(result.stdout??'')+(result.stderr??'');writeFileSync(resolve(out,'release-gate.log'),log);
// Require exact executed test count; a skip, no match, crash or timeout cannot emit a config.
if(result.error||result.status!==0||!/^# tests 4$/m.test(log)||!/^# pass 4$/m.test(log)||!/^# fail 0$/m.test(log)||!/^# skipped 0$/m.test(log))fail('Release gates not all PASS; inspect release-gate.log. No activation config emitted.');
writeFileSync(envFile+'.tmp',`# CORE-01AL: exact thirteen version scope; do not enable DEV flags.\n# CI commit: ${process.env.GITHUB_SHA??'unknown'}\nWV_APPROVED_NORMAL_RELEASES=${approvedVersions.join(',')}\n`);
renameSync(envFile+'.tmp',envFile);
console.log('Release configuration generated for 29 Normal decks; not deployed.');
