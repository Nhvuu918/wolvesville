import test from 'node:test';
import assert from 'node:assert/strict';
import {productionConfig} from '../scripts/production-config.mjs';
import {CERTIFIED_NATIVE_RELEASE_VERSIONS,NATIVE_RELEASE_CANDIDATES,PENDING_NATIVE_RELEASE_PROPOSALS,parseNativeReleaseConfig,nativeReleaseMatches,developmentMatchScope} from '../dist/backend/src/game/normal-release.js';

const env={NODE_ENV:'production',WV_DEPLOYMENT_PROFILE:'CLOUD_STAGING',DB_PROVIDER:'postgres',DATABASE_URL:'postgresql://local:example@db.internal:5432/wv',PORT:'4321'};
test('CORE01AN current certified scope remains exactly eight versions; pending proposals fail closed',()=>{
 const approved=CERTIFIED_NATIVE_RELEASE_VERSIONS.join(',');
 assert.equal(CERTIFIED_NATIVE_RELEASE_VERSIONS.length,8);
 assert.equal(Object.keys(PENDING_NATIVE_RELEASE_PROPOSALS).length,5);
 assert.deepEqual(parseNativeReleaseConfig(approved),[...CERTIFIED_NATIVE_RELEASE_VERSIONS]);
 assert.doesNotThrow(()=>productionConfig({...env,WV_APPROVED_NORMAL_RELEASES:approved}));
 for(const [version,ids] of Object.entries(PENDING_NATIVE_RELEASE_PROPOSALS)){
  assert.equal(parseNativeReleaseConfig(version),undefined);
  assert.equal(parseNativeReleaseConfig(approved+','+version),undefined);
  assert.equal(nativeReleaseMatches(version,ids),false);
  assert.throws(()=>productionConfig({...env,WV_APPROVED_NORMAL_RELEASES:version}));
  assert.throws(()=>productionConfig({...env,WV_APPROVED_NORMAL_RELEASES:approved+','+version}));
 }
});
test('CORE01AN accidental registry membership cannot certify pending release or grant official XP scope',()=>{
 for(const [version,ids] of Object.entries(PENDING_NATIVE_RELEASE_PROPOSALS)){
  assert.equal(Object.hasOwn(NATIVE_RELEASE_CANDIDATES,version),false);
  NATIVE_RELEASE_CANDIDATES[version]=ids;
  try{
   assert.equal(parseNativeReleaseConfig(version),undefined);
   assert.throws(()=>productionConfig({...env,WV_APPROVED_NORMAL_RELEASES:version}));
   assert.equal(nativeReleaseMatches(version,ids),false);
   const state={nativeReleaseVersion:version,nativeDevelopmentScope:'NATIVE-1-CLOSED-DOMAINS',ruleVersion:'wolvesville-official-v1.3.3',participants:ids.map(initialCharacterId=>({initialCharacterId}))};
   assert.equal(developmentMatchScope(state),'INVALID-NORMAL-RELEASE');
  }finally{delete NATIVE_RELEASE_CANDIDATES[version];}
 }
});
