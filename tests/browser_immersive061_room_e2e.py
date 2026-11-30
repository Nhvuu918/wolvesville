"""Actual accounts and room lifecycle, no visible Demo, fresh sessions, close after committed match."""
import os,pathlib
from playwright.sync_api import sync_playwright
import browser_e2e as be

def run():
 shots=pathlib.Path(os.environ['WV_SCREENSHOT_DIR']);shots.mkdir(parents=True,exist_ok=True)
 with sync_playwright() as pw:
  kw={'headless':True,'args':['--no-sandbox']}
  if pathlib.Path('/usr/bin/chromium').exists():kw['executable_path']='/usr/bin/chromium'
  browser=pw.chromium.launch(**kw);contexts=[];pages=[]
  def new():
   c,p=be.page_setup(browser);contexts.append(c);pages.append(p);return p
  def shot(p,n):p.wait_for_timeout(400);p.screenshot(path=str(shots/(n+'.png')))
  def login(p,username):
   p.evaluate("showAuth('login')");p.locator('#authUser').fill(username);p.locator('#authPass').fill('BrowserTestSecure_1234');p.locator('#authSubmit').click();p.wait_for_function('WolvesLive.profile && WolvesLive.connectionState==="online" && page==="rooms"')
  def logout(p):
   p.evaluate('WolvesLive.logout()');p.wait_for_function('!WolvesLive.profile && !WolvesLive.room && !WolvesLive.game && !WolvesLive.token');assert p.locator('#wv-demo-button').count()==0
  def recover(p,rid,in_game=False):
   p.wait_for_function('(id)=>WolvesLive.memberRoomIds.includes(id)',arg=rid);p.locator('#wv-my-rooms').click();p.locator('#villageDrawer').wait_for();shot(p,'my-rooms-'+('active' if in_game else p.evaluate('WolvesLive.rooms.find(r=>r.id===WolvesLive.memberRoomIds[0]).status.toLowerCase()')))
   p.locator('#wv-live-room-list button').filter(has_text='Hội đồng trở về').click();p.locator('#wv-preview-join').wait_for();assert p.locator('#wv-preview-join').is_enabled();p.locator('#wv-preview-join').click()
   p.wait_for_function('(id)=>WolvesLive.room?.id===id && !WolvesLive.working',arg=rid)
   if in_game:p.wait_for_function('page==="ingame" && WolvesLive.game?.mode==="NORMAL_GAMEPLAY"')
  try:
   host,guest=new(),new();host.evaluate("showAuth('login')");assert host.locator('#wv-demo-button').count()==0 and host.locator('button[onclick*=useDemoAccount]').count()==0;shot(host,'login-no-demo');be.register(host,'ReturnHost');be.register(guest,'ReturnGuest');username=host.locator('#authUser').input_value();aid=host.evaluate('WolvesLive.profile.id')
   for p in [host,guest]:p.wait_for_function('WolvesLive.normalMode && WolvesLive.connectionState==="online"')
   host.evaluate("openVillagePanel('create','well')");host.locator('#wv-room-name').fill('Hội đồng trở về');host.locator('#wv-capacity').fill('3');host.get_by_role('button',name='Tạo phòng',exact=True).click();host.wait_for_function('WolvesLive.room?.members.length===1');rid=host.evaluate('WolvesLive.room.id')
   logout(host);fresh=new();login(fresh,username);assert fresh.evaluate('WolvesLive.profile.id')==aid;recover(fresh,rid);fresh.get_by_role('button',name='Giảm sức chứa').wait_for();shot(fresh,'host-recovered-waiting');print('RECOVERY_WAITING_PASS',flush=True)
   guest.evaluate('(id)=>WolvesLive.openRoom(id)',rid);fresh.wait_for_function('WolvesLive.room.members.length===2');fresh.get_by_role('button',name='Khóa danh sách').click();fresh.wait_for_function('WolvesLive.room.status==="LOCKED"');logout(fresh);login(host,username);recover(host,rid);assert host.evaluate('WolvesLive.room.hostId')==aid;host.locator('#wv-normal-deck').select_option('knight');shot(host,'host-recovered-locked');print('RECOVERY_LOCKED_PASS',flush=True)
   for p in [host,guest]:p.wait_for_function('WolvesLive.room.normalDeck==="knight" && !WolvesLive.working');p.locator('#wv-ready').click();p.wait_for_function('WolvesLive.room.members.find(m=>m.id===WolvesLive.profile.id).ready && !WolvesLive.working')
   host.wait_for_function('WolvesLive.room.members.every(m=>m.ready && m.online)');host.locator('#wv-normal-start').click()
   for p in [host,guest]:p.wait_for_function('WolvesLive.game?.mode==="NORMAL_GAMEPLAY" && page==="ingame"')
   gid=host.evaluate('WolvesLive.gameId');role=host.evaluate('WolvesLive.game.players.find(p=>p.self).self.currentCharacterId');logout(host);login(fresh,username);recover(fresh,rid,True);assert fresh.evaluate('WolvesLive.gameId')==gid;assert fresh.evaluate('WolvesLive.game.players.find(p=>p.self).self.currentCharacterId')==role;assert fresh.evaluate('WolvesLive.room.hostId')==aid;shot(fresh,'host-recovered-game');print('RECOVERY_ACTIVE_PASS',flush=True)
   for p,t in [(fresh,guest),(guest,fresh)]:
    p.wait_for_function('!WolvesLive.working');p.evaluate('(id)=>WolvesLive.chooseTarget(11000+WolvesLive.localSeatToId.indexOf(id))',t.evaluate('WolvesLive.profile.id'));p.locator('#wv-skill-submit').click();p.wait_for_function('!WolvesLive.working')
   fresh.wait_for_function('WolvesLive.game.hostProgress?.allReceived===true');fresh.locator('.wv4-confirm').click()
   for p in [fresh,guest]:p.wait_for_function('WolvesLive.game.completed===true');p.locator('#wv51-endgame').wait_for()
   assert guest.locator('#wv51-endgame [data-end=close]').count()==0
   shot(fresh,'host-endgame-close');fresh.locator('#wv51-endgame [data-end=continue]').click();fresh.locator('#wv-close-finished-room').wait_for();shot(fresh,'host-close-control')
   fresh.once('dialog',lambda d:d.dismiss());fresh.locator('#wv-close-finished-room').click();assert fresh.evaluate('WolvesLive.room.status')=='IN_GAME'
   fresh.once('dialog',lambda d:d.accept());fresh.locator('#wv-close-finished-room').click();fresh.wait_for_function('page==="history" && !WolvesLive.gameId');guest.wait_for_function('WolvesLive.room.status==="CLOSED"');assert not fresh.evaluate('(id)=>WolvesLive.memberRoomIds.includes(id)',rid)
   fresh.get_by_role('button',name='Chi tiết / Replay').first.click();fresh.locator('.wv51-roster').wait_for();shot(fresh,'archived-history');assert fresh.evaluate('(id)=>WolvesLive.rooms.every(r=>r.id!==id)',rid);print('CLOSE_HISTORY_PASS',flush=True)
   assert not be.LOGS,be.LOGS
   print('IMMERSIVE061_BROWSER_PASS',flush=True)
  finally:
   for p in pages:
    try:p.evaluate('WolvesWorkspace.stop();WolvesLive.disconnect()')
    except Exception:pass
   for c in contexts:be.close_context(c)
   browser.close()
if __name__=='__main__':run()
