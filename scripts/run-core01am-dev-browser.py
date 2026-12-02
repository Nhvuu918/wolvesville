"""Run an exact CORE-01AM DEV case against a fresh local SQLite database."""
import os,subprocess,tempfile,time,socket,requests,sys
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[1])
CASES=["jester-role","jester-snow","jester-snow-role","jester-dual","jester-snow-dual","jester-aura","jester-snow-aura","flag-aura","flag-dual","stone-jester","swap-jester"]
CASES += ["jester-role-night-death","jester-snow-night-death","jester-snow-role-night-death","jester-dual-night-death","jester-snow-dual-night-death","jester-aura-night-death","jester-snow-aura-night-death"]
if len(sys.argv)!=2 or sys.argv[1] not in CASES:raise SystemExit("Choose an exact CORE-01AM DEV case")
with tempfile.TemporaryDirectory() as d:
 with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
 env={k:v for k,v in os.environ.items() if not k.startswith('WV_') and k not in ('DATABASE_URL','NODE_ENV','DB_PROVIDER','HOST','PORT')}
 env.update(DB_PROVIDER='sqlite',HOST='127.0.0.1',PORT=str(port),WV_LOBBY_DB=d+'/test.sqlite',WV_NATIVE_DEV_NORMAL='1',WV_OFFICIAL_RULE_TEST_MODE='0',WV_INTEGRATION_TEST_MODE='0',WV_ENABLE_DEMO_AUTH='0',WV_E2E_SERVER=f'http://127.0.0.1:{port}',PYTHONUNBUFFERED='1')
 p=subprocess.Popen(['node','scripts/serve-03.mjs'],env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
 try:
  for i in range(100):
   try:
    if requests.get(env['WV_E2E_SERVER']+'/ready',timeout=0.5).ok:break
   except requests.RequestException:pass
   time.sleep(.1)
  else:raise RuntimeError('isolated DEV backend failed startup')
  r=subprocess.run([sys.executable,'tests/browser_core01am_dev_e2e.py',sys.argv[1]],env=env,timeout=120)
  sys.exit(r.returncode)
 finally:
  p.terminate();out=p.communicate(timeout=5)[0];print(out.decode(errors='replace'))
