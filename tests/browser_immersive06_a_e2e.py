"""Real official Normal match; no QA or demo credentials. Browser transport bridge allowed."""
import os,pathlib,sys,io,json
from PIL import Image
from playwright.sync_api import sync_playwright
import browser_e2e as be

def run():
 shots=pathlib.Path(os.environ['WV_SCREENSHOT_DIR']);shots.mkdir(parents=True,exist_ok=True)
 with sync_playwright() as pw:
  kw={'headless':True,'args':['--no-sandbox']}
  if pathlib.Path('/usr/bin/chromium').exists():kw['executable_path']='/usr/bin/chromium'
  browser=pw.chromium.launch(**kw);contexts=[];pages=[]
  try:
   for name in ['CareerA','CareerB']:
    c,p=be.page_setup(browser);contexts.append(c);pages.append(p);be.register(p,name);p.wait_for_function('WolvesLive.normalMode && WolvesLive.connectionState==="online"')
   host,guest=pages
   # Actual upload through profile form, then verify header uses the same stored WebP.
   host.evaluate("go('profile')");host.locator('form[data-form=media]').wait_for();f=host.locator('form[data-form=media]').first
   buf=io.BytesIO();Image.new('RGB',(400,400),(37,147,113)).save(buf,format='PNG')
   f.locator('input[type=file]').set_input_files({'name':'avatar.png','mimeType':'image/png','buffer':buf.getvalue()});f.locator('button').click()
   host.wait_for_function('document.querySelector(".account-chibi")?.getAttribute("src")?.startsWith("data:image/webp;base64,") && document.querySelector(".account-chibi").src===document.querySelector(".wvi-avatar")?.src');host.screenshot(path=str(shots/'avatar-header.png'));host.evaluate("go('rooms')")
   rid=host.evaluate('async()=> (await WolvesLive.request("/api/rooms","POST",{name:"Career official",capacity:2})).room.id');host.evaluate('(id)=>WolvesLive.openRoom(id)',rid);guest.evaluate('(id)=>WolvesLive.openRoom(id)',rid);print('room opened',flush=True)
   for p in pages:p.wait_for_function('WolvesLive.room?.members.length===2 && WolvesLive.room.members.every(m=>m.online)')
   host.get_by_role('button',name='Tăng sức chứa').click()
   for p in pages:p.wait_for_function('WolvesLive.room.capacity===3 && !WolvesLive.working')
   host.wait_for_function('!document.querySelector("#wv5-alerts").textContent.includes("PHÒNG ĐÃ ĐỦ NGƯỜI") && WolvesLive.rooms.find(r=>r.id===WolvesLive.room.id)?.capacity===3');host.screenshot(path=str(shots/'capacity-expanded.png'));guest.screenshot(path=str(shots/'capacity-guest.png'))
   host.get_by_role('button',name='Giảm sức chứa').click()
   for p in pages:p.wait_for_function('WolvesLive.room.capacity===2 && !WolvesLive.working')
   assert host.get_by_role('button',name='Giảm sức chứa').is_disabled()
   host.screenshot(path=str(shots/'capacity-reduced.png'))
   host.get_by_role('button',name='Tăng sức chứa').click();host.wait_for_function('WolvesLive.room.capacity===3 && !WolvesLive.working')
   host.get_by_role('button',name='Khóa danh sách').click()
   for p in pages:p.wait_for_function('WolvesLive.room.capacity===2 && WolvesLive.room.status==="LOCKED"')
   assert host.get_by_role('button',name='Tăng sức chứa').count()==0
   host.screenshot(path=str(shots/'capacity-locked.png'));host.locator('#wv-normal-deck').select_option('knight')
   for p in pages:p.wait_for_function('WolvesLive.room.normalDeck==="knight" && !WolvesLive.working')
   for p in pages:
    p.locator('#wv-ready').click();p.wait_for_function('WolvesLive.room.members.find(m=>m.id===WolvesLive.profile.id).ready && !WolvesLive.working')
   host.wait_for_function('WolvesLive.room.members.every(m=>m.ready)');host.locator('#wv-normal-start').click()
   for p in pages:p.wait_for_function('WolvesLive.game?.mode==="NORMAL_GAMEPLAY" && page==="ingame"',timeout=18000)
   roles={p.evaluate('WolvesLive.game.players.find(x=>x.self).self.currentCharacterId'):p for p in pages};assert set(roles)=={8,25};k,a=roles[8],roles[25]
   # Same live board and data; old full-render selection path vs new targeted paint.
   host.wait_for_function('!!document.querySelector(".arena-seat") && !WolvesLive.gamePaintPending')
   host.wait_for_timeout(1600) # let initial phase animation settle before measuring JS paint paths
   perf=host.evaluate("""()=>{const l=WolvesLive,ids=l.localSeatToId,root=()=>document.querySelector('.ingame-stage-wrap'),before=[],after=[];for(let i=0;i<5;i++){l.selectedTarget=ids[i%ids.length];l.renderGame();}for(let i=0;i<30;i++){let t=performance.now();l.selectedTarget=ids[i%ids.length];l.renderGame();before.push(performance.now()-t);}const preserved=root();for(let i=0;i<30;i++){let t=performance.now();l.chooseTarget(11000+i%ids.length);after.push(performance.now()-t);}const preservedStage=root()===preserved;const med=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];return {iterations:30,fullRenderMedianMs:med(before),incrementalMedianMs:med(after),preservedStage,selected:l.selectedTarget,stageFullRenderCountBefore:30,stageFullRenderCountAfter:preservedStage?0:null};}""")
   assert perf['preservedStage'],perf
   assert host.locator('.arena-seat[aria-pressed=true]').count()==1
   (shots/'performance.json').write_text(json.dumps(perf,indent=2));print('PERFORMANCE',perf,flush=True);host.screenshot(path=str(shots/'selection.png'))
   for p,t in [(guest,host),(host,guest)]:
    p.wait_for_function('!WolvesLive.working');p.evaluate('(id)=>WolvesLive.chooseTarget(11000+WolvesLive.localSeatToId.indexOf(id))',t.evaluate('WolvesLive.profile.id'));p.locator('#wv-skill-submit').click();p.wait_for_function('!WolvesLive.working')
    if p==guest:assert host.locator('#wv51-receipt').count()==0
   host.locator('#wv51-receipt').get_by_text('TẤT CẢ ĐÃ XÁC NHẬN!',exact=False).wait_for();host.screenshot(path=str(shots/'moderator-receipt.png'));host.locator('#wv51-receipt button').click()
   host.wait_for_function('WolvesLive.game.hostProgress?.allReceived===true');host.locator('.wv4-confirm').click()
   for p in pages:p.wait_for_function('WolvesLive.game.completed===true',timeout=18000)
   for p,title in [(k,'VICTORY'),(a,'DEFEAT')]:
    p.locator('#wv51-end-title').wait_for();assert p.locator('#wv51-end-title').inner_text()==title;p.screenshot(path=str(shots/(title.lower()+'.png')));assert p.evaluate('document.querySelector("#wv51-endgame").getBoundingClientRect().width===innerWidth');p.locator('#wv51-endgame button[data-end="continue"]').click()
   host.evaluate("go('rooms')");host.evaluate("openVillagePanel('archive','archive')");host.get_by_role('button',name='Mở Bia Đá Biên Niên Sử').click();host.get_by_role('button',name='Chi tiết / Replay').first.click();host.locator('.wv51-roster').wait_for();assert host.locator('.wv51-character').count()==2;assert host.locator('.wv51-period').first.inner_text().find('Đêm 1')>=0;host.screenshot(path=str(shots/'chronicle.png'))
   rank=host.evaluate('async()=>WolvesLive.request("/api/social/ranking")');assert rank['total']==2 and rank['players'][0]['wins']==1
   assert not be.LOGS,be.LOGS;print('IMMERSIVE06_A_BROWSER_PASS',flush=True)
  finally:
   for p in pages:
    try:p.evaluate('WolvesWorkspace.stop();WolvesLive.disconnect()')
    except Exception:pass
   for c in contexts:be.close_context(c)
   browser.close()
if __name__=='__main__':run()
