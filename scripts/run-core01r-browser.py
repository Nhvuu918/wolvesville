import os,subprocess,tempfile,time,socket,requests,sys
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[1])
if len(sys.argv) not in (2,3) or sys.argv[1] not in ("peace","maintenance","poison","observers","nightmare","guard-nightmare","snow-nightmare","numb","numb-maintenance","guard-numb","snow-numb","jail","jail-skip","jail-observers") or (len(sys.argv)==3 and sys.argv[2] not in ("--release","--release-batch")):
 raise SystemExit("Usage: python3 scripts/run-core01r-browser.py peace|maintenance|poison|observers|nightmare|guard-nightmare|snow-nightmare|numb|numb-maintenance|guard-numb|snow-numb|jail|jail-skip|jail-observers [--release|--release-batch]")
with tempfile.TemporaryDirectory() as d:
 with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
 env={**os.environ,'DB_PROVIDER':'sqlite','HOST':'127.0.0.1','PORT':str(port),'WV_LOBBY_DB':d+'/test.sqlite','WV_NATIVE_DEV_NORMAL':'1','WV_OFFICIAL_RULE_TEST_MODE':'0','WV_INTEGRATION_TEST_MODE':'0','WV_ENABLE_DEMO_AUTH':'1','WV_E2E_SERVER':f'http://127.0.0.1:{port}','PYTHONUNBUFFERED':'1'}
 for k in ['WV_ARCHIVED_RULE_REGRESSION','NODE_ENV','WV_APPROVED_NORMAL_RELEASES','WV_E2E_RELEASE_VERSION','WV_E2E_RELEASE_BATCH']:env.pop(k,None)
 if len(sys.argv)==3:
  releases={'peace':'WV-NORMAL-PEACE-JESTER-01','observers':'WV-NORMAL-PEACE-OBSERVERS-01','poison':'WV-NORMAL-FORBIDDEN-NIGHTMARE-01','nightmare':'WV-NORMAL-NIGHTMARE-OBSERVERS-01','jail':'WV-NORMAL-JAIL-KNIGHT-01','jail-skip':'WV-NORMAL-JAIL-KNIGHT-01','jail-observers':'WV-NORMAL-JAIL-OBSERVERS-01','guard-nightmare':'WV-NORMAL-GUARD-NIGHTMARE-01','snow-nightmare':'WV-NORMAL-SNOW-NIGHTMARE-01','maintenance':'WV-NORMAL-MAINTENANCE-NIGHTMARE-01','numb':'WV-NORMAL-NUMB-OBSERVERS-01','numb-maintenance':'WV-NORMAL-NUMB-MAINTENANCE-01','guard-numb':'WV-NORMAL-GUARD-NUMB-01','snow-numb':'WV-NORMAL-SNOW-NUMB-01'}
  release=releases[sys.argv[1]]
  env.update(NODE_ENV='production',WV_NATIVE_DEV_NORMAL='0',WV_ENABLE_DEMO_AUTH='0',WV_APPROVED_NORMAL_RELEASES=release,WV_E2E_RELEASE_VERSION=release)
  if sys.argv[2]=='--release-batch':
   env.update(WV_APPROVED_NORMAL_RELEASES=','.join(dict.fromkeys(releases.values())),WV_E2E_RELEASE_BATCH='1')
 p=subprocess.Popen(['node','scripts/serve-03.mjs'],env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
 try:
  for i in range(100):
   try:
    if requests.get(env['WV_E2E_SERVER']+'/health',timeout=0.5).ok:break
   except requests.RequestException:pass
   time.sleep(.1)
  else:raise RuntimeError('backend failed startup')
  r=subprocess.run([sys.executable,'tests/browser_core01r_normal_e2e.py',sys.argv[1]],env=env,timeout=100)
  sys.exit(r.returncode)
 finally:
  p.terminate();out=p.communicate(timeout=5)[0];print(out.decode(errors='replace'))
