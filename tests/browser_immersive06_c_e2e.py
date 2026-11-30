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
   for name in ['MoonKnight','SilverOracle','NewResident']:
    c,p=be.page_setup(browser);contexts.append(c);pages.append(p);be.register(p,name);p.wait_for_function('WolvesLive.normalMode && WolvesLive.connectionState==="online"')
   host,guest,newcomer=pages;pages=pages[:2]
   # Actual upload through profile form, then verify header uses the same stored WebP.
   host.evaluate("go('profile')");host.locator('form[data-form=media]').wait_for();f=host.locator('form[data-form=media]').first
   buf=io.BytesIO();Image.new('RGB',(400,400),(37,147,113)).save(buf,format='PNG')
   f.locator('input[type=file]').set_input_files({'name':'avatar.png','mimeType':'image/png','buffer':buf.getvalue()});f.locator('button').click()
   host.wait_for_function('document.querySelector(".account-chibi")?.getAttribute("src")?.startsWith("data:image/webp;base64,") && document.querySelector(".account-chibi").src===document.querySelector(".wvi-avatar")?.src');host.screenshot(path=str(shots/'avatar-header.png'));host.evaluate("go('rooms')")
   rid=host.evaluate('async()=> (await WolvesLive.request("/api/rooms","POST",{name:"Career official",capacity:2})).room.id');host.evaluate('(id)=>WolvesLive.openRoom(id)',rid);guest.evaluate('(id)=>WolvesLive.openRoom(id)',rid);print('room opened',flush=True)
   for p in pages:p.wait_for_function('WolvesLive.room?.members.length===2 && WolvesLive.room.members.every(m=>m.online)')
   guest.locator('.wv6b-member [data-player-profile]').filter(has_text='MoonKnight').click();guest.locator('.wv6c-public-hero').wait_for();guest.screenshot(path=str(shots/'profile-from-lobby.png'));guest.get_by_role('button',name='Đóng hồ sơ').click()
   host.get_by_role('button',name='Khóa danh sách').click()
   for p in pages:p.wait_for_function('WolvesLive.room.status==="LOCKED"')
   host.screenshot(path=str(shots/'capacity-locked.png'));host.locator('#wv-normal-deck').select_option('knight')
   for p in pages:p.wait_for_function('WolvesLive.room.normalDeck==="knight" && !WolvesLive.working')
   for p in pages:
    p.locator('#wv-ready').click();p.wait_for_function('WolvesLive.room.members.find(m=>m.id===WolvesLive.profile.id).ready && !WolvesLive.working')
   host.wait_for_function('WolvesLive.room.members.every(m=>m.ready)');host.locator('#wv-normal-start').click()
   for p in pages:p.wait_for_function('WolvesLive.game?.mode==="NORMAL_GAMEPLAY" && page==="ingame"',timeout=18000)
   roles={p.evaluate('WolvesLive.game.players.find(x=>x.self).self.currentCharacterId'):p for p in pages};assert set(roles)=={8,25};k,a=roles[8],roles[25]
   guest.wait_for_function('!!document.querySelector(".arena-seat [data-player-profile]") && !WolvesLive.gamePaintPending')
   guest.evaluate('WolvesLive.chooseTarget(11000)');selected=guest.evaluate('WolvesLive.selectedTarget');rev=guest.evaluate('WolvesLive.game.revision')
   guest.locator('.arena-seat [data-player-profile]').filter(has_text='MoonKnight').click();guest.locator('.wv6c-public-hero').wait_for();guest.screenshot(path=str(shots/'profile-in-game.png'));assert guest.evaluate('page==="ingame"');assert guest.evaluate('WolvesLive.selectedTarget')==selected;assert guest.evaluate('WolvesLive.game.revision')==rev;guest.get_by_role('button',name='Đóng hồ sơ').click()
   print('E2E_STAGE profile-in-game',flush=True)
   for p,t in [(guest,host),(host,guest)]:
    p.wait_for_function('!WolvesLive.working');p.evaluate('(id)=>WolvesLive.chooseTarget(11000+WolvesLive.localSeatToId.indexOf(id))',t.evaluate('WolvesLive.profile.id'));p.locator('#wv-skill-submit').click();p.wait_for_function('!WolvesLive.working')
    if p==guest:assert host.locator('#wv51-receipt').count()==0
   host.locator('#wv51-receipt').get_by_text('TẤT CẢ ĐÃ XÁC NHẬN!',exact=False).wait_for();host.screenshot(path=str(shots/'moderator-receipt.png'));host.locator('#wv51-receipt button').click()
   host.wait_for_function('WolvesLive.game.hostProgress?.allReceived===true');host.locator('.wv4-confirm').click()
   for p in pages:p.wait_for_function('WolvesLive.game.completed===true',timeout=18000)
   for p,title in [(k,'VICTORY'),(a,'DEFEAT')]:
    p.locator('#wv51-end-title').wait_for();assert p.locator('#wv51-end-title').inner_text()==title;p.screenshot(path=str(shots/(title.lower()+'.png')));assert p.evaluate('document.querySelector("#wv51-endgame").getBoundingClientRect().width===innerWidth');p.locator('#wv51-endgame button[data-end="continue"]').click()
   host.evaluate("go('rooms')");host.evaluate("openVillagePanel('archive','archive')");host.get_by_role('button',name='Mở Bia Đá Biên Niên Sử').click();host.get_by_role('button',name='Chi tiết / Replay').first.click();host.locator('.wv51-roster').wait_for();assert host.locator('.wv51-character').count()==2;assert host.locator('.wv51-period').first.inner_text().find('Đêm 1')>=0;host.screenshot(path=str(shots/'chronicle.png'))
   def view(p,name):
    p.evaluate('(name)=>go(name)',name);p.wait_for_function('(name)=>page===name && document.querySelector("#wvi-body")?.getAttribute("aria-busy")==="false"',arg=name);p.wait_for_function('!document.querySelector("#sceneTransition")?.classList.contains("active")')
   host.locator('.wv51-character [data-player-profile]').filter(has_text='SilverOracle').click();host.locator('.wv6c-public-hero').wait_for();host.screenshot(path=str(shots/'profile-from-chronicle.png'));host.get_by_role('button',name='Đóng hồ sơ').click()
   view(host,'ranking');host.wait_for_function('document.querySelector("#wv6c-rank-list")?.getAttribute("aria-busy")==="false" && document.querySelectorAll("[data-rank-id]").length===3')
   assert host.locator('[data-rank-id]').count()==3;host.evaluate('window.scrollTo(0,0)');host.wait_for_timeout(300);host.screenshot(path=str(shots/'ranking.png'),full_page=True)
   rank=host.evaluate('async()=>WolvesLive.request("/api/social/ranking")');assert rank['total']==3 and rank['players'][0]['wins']==1;assert any(x['matches']==0 and x['winRate'] is None for x in rank['players'])
   hid=host.evaluate('WolvesLive.profile.id');gid=guest.evaluate('WolvesLive.profile.id');avatar=host.locator('[data-rank-id="'+hid+'"] img').get_attribute('src');assert avatar.startswith('data:image/webp;base64,')
   winner=k;record=winner.evaluate('async()=> (await WolvesLive.request("/api/social/progression")).progression.records[0]');winner.evaluate('(id)=>WolvesLive.request("/api/social/progression/preferences","POST",{badge:id,featured:true})',record['achievement_id']);host.get_by_role('button',name='Làm mới').click();host.wait_for_function('document.querySelector(".wv6c-badge-count span")!==null');host.locator('[data-rank-id="'+rank['players'][0]['id']+'"] [data-player-profile]').click();host.locator('.wv6c-profile-stats').wait_for();assert host.locator('.wv4-badge[data-unlocked=true]').count()>0;host.screenshot(path=str(shots/'rank-profile.png'));host.get_by_role('button',name='Đóng hồ sơ').click()
   host.locator('#wv6c-rank-form [name=q]').fill('NewResident');host.locator('#wv6c-rank-form [name=sort]').select_option('winRate');host.get_by_role('button',name='Tìm / Áp dụng').click();host.wait_for_function('document.querySelectorAll("[data-rank-id]").length===1 && document.querySelector("[data-rank-id]").textContent.includes("NewResident")');host.screenshot(path=str(shots/'ranking-search.png'))
   host.locator('#wv6c-rank-form [name=q]').fill('');host.get_by_role('button',name='Tìm / Áp dụng').click();host.wait_for_function('document.querySelectorAll("[data-rank-id]").length===3')
   # Another client changes its actual avatar; refresh must read new stored image, not cached rank row.
   buf=io.BytesIO();Image.new('RGB',(400,400),(161,93,43)).save(buf,format='PNG');import base64
   guest.evaluate('(data)=>WolvesLive.request("/api/social/media","POST",{slot:"avatar",position:"center",mime:"image/png",data})',base64.b64encode(buf.getvalue()).decode())
   host.get_by_role('button',name='Làm mới').click();expected=guest.evaluate('async()=> (await WolvesLive.request("/api/social/media?slot=avatar")).media.avatar');host.wait_for_function('([id,src])=>document.querySelector(`[data-rank-id="${id}"] img`)?.src===src',arg=[gid,expected]);host.evaluate('window.scrollTo(0,0)');host.screenshot(path=str(shots/'ranking-updated-avatar.png'),full_page=True)
   print('E2E_STAGE ranking',flush=True)
   # 16 themes desktop/mobile, verify row and dialog bounds (not a full WCAG audit).
   audit=[]
   for theme in host.evaluate('THEME_OPTIONS.map(x=>x[0])'):
    host.evaluate('(t)=>document.body.dataset.theme=t',theme)
    for width,height in [(1440,900),(390,844)]:
     host.set_viewport_size({'width':width,'height':height});host.wait_for_timeout(60)
     d=host.evaluate('()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,rows:[...document.querySelectorAll(".wv6c-rank-row:not(.wv6c-col-head)")].every(x=>x.scrollWidth<=x.clientWidth+2)})');assert d['scroll']<=width+2 and d['rows'],(theme,width,d);audit.append({'theme':theme,'viewport':[width,height],**d})
     if theme in ['moon','basiclight'] and width==390:host.screenshot(path=str(shots/('ranking-mobile-'+theme+'.png')),full_page=True)
     if theme in ['sage','basiclight','bloodmoon'] and width==1440:host.screenshot(path=str(shots/('ranking-'+theme+'.png')))
   (shots/'layout-audit.json').write_text(json.dumps(audit,indent=2));host.set_viewport_size({'width':1440,'height':900});host.evaluate("document.body.dataset.theme='moon'")
   # Friend request, public post + comment, notices. Use real API writes, click visible identity UI.
   host.evaluate('(id)=>WolvesLive.request("/api/social/relationship","POST",{target:id,action:"request"})',gid);guest.evaluate('(id)=>WolvesLive.request("/api/social/relationship","POST",{target:id,action:"accept"})',hid)
   view(host,'friends');host.locator('[data-player-profile]').filter(has_text='SilverOracle').click();host.locator('.wv6c-public-hero').wait_for();host.screenshot(path=str(shots/'profile-from-friends.png'));host.get_by_role('button',name='Đóng hồ sơ').click()
   post=guest.evaluate('()=>WolvesLive.request("/api/social/feed","POST",{body:"Một đêm tuyệt vời tại làng!",visibility:"public"})');host.evaluate('(id)=>WolvesLive.request("/api/social/posts/"+id+"/comment","POST",{body:"Hẹn gặp lại!",requestId:crypto.randomUUID()})',post['id']);view(host,'feed');host.locator('.wvi-post-head [data-player-profile]').filter(has_text='SilverOracle').click();host.locator('.wv6c-public-hero').wait_for();host.screenshot(path=str(shots/'profile-from-feed.png'));host.get_by_role('button',name='Đóng hồ sơ').click();host.locator('.wvi-comment [data-player-profile]').filter(has_text='MoonKnight').click();host.locator('.wv6c-public-hero').wait_for();host.get_by_role('button',name='Đóng hồ sơ').click()
   view(guest,'notifications');guest.locator('#wvi-notice-list [data-player-profile]').filter(has_text='MoonKnight').first.click();guest.locator('.wv6c-public-hero').wait_for();guest.set_viewport_size({'width':390,'height':844});guest.screenshot(path=str(shots/'profile-mobile.png'));assert guest.evaluate('document.querySelector("#wv6c-public-profile").scrollWidth<=document.querySelector("#wv6c-public-profile").clientWidth+2');guest.get_by_role('button',name='Đóng hồ sơ').click()
   view(host,'career');host.locator('.wvi-comment [data-player-profile]').filter(has_text='SilverOracle').click();host.locator('.wv6c-public-hero').wait_for();host.screenshot(path=str(shots/'profile-from-career.png'));host.get_by_role('button',name='Đóng hồ sơ').click()
   host.evaluate('(id)=>WolvesLive.request("/api/social/relationship","POST",{target:id,action:"block"})',gid);view(host,'ranking');host.wait_for_function('document.querySelectorAll("[data-rank-id]").length===2');host.evaluate('(id)=>WolvesImmersive.openPublicProfile(id)',gid);host.locator('#wv6c-public-profile [role=alert]').wait_for();host.screenshot(path=str(shots/'blocked-profile.png'));host.get_by_role('button',name='Đóng hồ sơ').click()
   assert not be.LOGS,be.LOGS;print('IMMERSIVE06_C_BROWSER_PASS',flush=True)
  finally:
   for p in [*pages, newcomer] if len(contexts)==3 else pages:
    try:p.evaluate('WolvesWorkspace.stop();WolvesLive.disconnect()')
    except Exception:pass
   for c in contexts:be.close_context(c)
   browser.close()
if __name__=='__main__':run()
