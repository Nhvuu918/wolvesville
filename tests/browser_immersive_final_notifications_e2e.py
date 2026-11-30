"""Read-all across two authenticated sessions, durable notification status."""
import os,pathlib
from playwright.sync_api import sync_playwright
import browser_e2e as be

def run():
 shots=pathlib.Path(os.environ['WV_SCREENSHOT_DIR']);shots.mkdir(parents=True,exist_ok=True)
 with sync_playwright() as pw:
  kw={'headless':True,'args':['--no-sandbox']}
  if pathlib.Path('/usr/bin/chromium').exists():kw['executable_path']='/usr/bin/chromium'
  browser=pw.chromium.launch(**kw);contexts=[]
  try:
   ca,a=be.page_setup(browser);contexts.append(ca);cb,b=be.page_setup(browser);contexts.append(cb)
   pa=be.register(a,'FinalSender');pb=be.register(b,'FinalReader')
   for p in (a,b):p.wait_for_function('WolvesLive.connectionState==="online"')
   cc,c=be.page_setup(browser,seed={'wv_s03_session_token':b.evaluate('WolvesLive.token')});contexts.append(cc)
   c.wait_for_function('WolvesLive.profile && WolvesLive.connectionState==="online"')
   a.evaluate('(id)=>WolvesLive.request("/api/social/relationship","POST",{target:id,action:"request"})',pb['id'])
   for p in (b,c):
    p.wait_for_function('WolvesImmersive.unread===1');p.evaluate("go('notifications')");p.locator('#wv-final-read-all').wait_for();p.wait_for_function('document.querySelector("#wv-final-read-all")?.disabled===false')
   b.screenshot(path=str(shots/'notifications-before.png'));b.locator('#wv-final-read-all').click()
   for p in (b,c):p.wait_for_function('WolvesImmersive.unread===0 && document.querySelector("#wv-final-read-all")?.disabled===true && document.querySelector("#wvi-sidebar-unread")?.hidden===true && document.querySelector("#wvi-unread")?.hidden===true');assert p.locator('#wvi-notice-list article').count()==1
   b.screenshot(path=str(shots/'notifications-after.png'))
   b.evaluate("go('friends')");b.get_by_role('button',name='Chấp nhận',exact=True).wait_for();assert b.get_by_role('button',name='Chấp nhận',exact=True).count()==1
   assert not be.LOGS,be.LOGS;print('IMMERSIVE_FINAL_READ_ALL_BROWSER_PASS',flush=True)
  finally:
   be.close_contexts(contexts);be.bridge.shutdown();browser.close()
if __name__=='__main__':run()
