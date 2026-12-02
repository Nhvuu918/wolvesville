"""CORE01Y: real 3-browser QA jail chat and single prisoner shot."""
import pathlib,sys
from playwright.sync_api import sync_playwright
import browser_e2e as be

def run():
 with sync_playwright() as pw:
  kw={'headless':True,'args':['--no-sandbox']}
  if sys.platform.startswith('linux') and pathlib.Path('/usr/bin/chromium').exists():kw['executable_path']='/usr/bin/chromium'
  browser=pw.chromium.launch(**kw);contexts=[];pages=[]
  try:
   for i in range(3):
    c,p=be.page_setup(browser);contexts.append(c);pages.append(p);be.register(p,'JailRole'+str(i))
   host=pages[0];host.evaluate("openVillagePanel('create','well')")
   host.locator('#wv-room-name').fill('CORE01Y jail integration');host.locator('#wv-capacity').fill('3')
   host.locator('.village-create-form button[type=submit]').click()
   host.wait_for_function('WolvesLive.room?.members?.length===1',timeout=12000)
   roomid=host.evaluate('WolvesLive.room.id')
   for i,p in enumerate(pages[1:],2):
    p.evaluate('(id)=>WolvesLive.openRoom(id)',roomid)
    p.wait_for_function(f'WolvesLive.room?.members?.length==={i}',timeout=12000)
   host.wait_for_function('WolvesLive.room?.members?.length===3')
   host.evaluate('WolvesLive.roomLock(true)');host.wait_for_function('WolvesLive.room.status==="LOCKED"')
   host.evaluate("openVillagePanel('live-room','directory')")
   host.locator('#wv-test-deck').select_option('s13-prison')
   host.get_by_role('button',name='Bắt đầu lượt chơi thử').click()
   for p in pages:p.wait_for_function('WolvesLive.game?.phase==="NIGHT_COLLECT" && page==="ingame"',timeout=18000)
   roles={p.evaluate('WolvesLive.game.players.find(x=>x.playerId===WolvesLive.profile.id).self.currentCharacterId'):p for p in pages}
   assert sorted(roles)==[8,24,25]
   jailer,prisoner,outsider=roles[24],roles[8],roles[25]
   victim=prisoner.evaluate('WolvesLive.profile.id')
   assert all(p.locator('#wv-medium-chat').count()==0 for p in pages)
   jailer.evaluate('(id)=>WolvesLive.chooseTarget(11000+WolvesLive.localSeatToId.indexOf(id))',victim)
   jailer.evaluate('WolvesLive.submitSkill()')
   for p in (jailer,prisoner):p.wait_for_selector('#wv-medium-chat-input',timeout=15000)
   assert outsider.locator('#wv-medium-chat').count()==0
   assert prisoner.evaluate('WolvesLive.game.jailChat.kind')=='PRISONER'
   assert prisoner.evaluate('Object.keys(WolvesLive.game.jailChat).sort().join(",")')=='kind,roleLabel,sessionId'
   jailer.locator('#wv-medium-chat-input').fill('Jail private message')
   jailer.locator('#wv-medium-chat-submit').click()
   prisoner.wait_for_function('document.querySelector(".wv-medium-chat-history")?.textContent.includes("Quản Ngục: Jail private message")',timeout=15000)
   prisoner.locator('#wv-medium-chat-input').fill('Prisoner private reply')
   prisoner.locator('#wv-medium-chat-submit').click()
   jailer.wait_for_function('document.querySelector(".wv-medium-chat-history")?.textContent.includes("Prisoner private reply")',timeout=15000)
   assert outsider.locator('#wv-medium-chat').count()==0
   assert not outsider.evaluate('WolvesLive.events.some(e=>e.eventType==="JAIL_CHAT_MESSAGE")')
   jailer.wait_for_function('WolvesLive.game.capabilities.some(c=>c.skillId==="official.24.shoot-prisoner"&&c.available) && !WolvesLive.working')
   if jailer.locator('#wv-skill-choice').count():jailer.locator('#wv-skill-choice').select_option('official.24.shoot-prisoner')
   jailer.evaluate('(id)=>WolvesLive.chooseTarget(11000+WolvesLive.localSeatToId.indexOf(id))',victim)
   jailer.evaluate('WolvesLive.submitSkill()')
   jailer.wait_for_function('!WolvesLive.working && WolvesLive.feedback.size===2',timeout=15000)
   host.wait_for_function('!WolvesLive.working')
   host.evaluate('WolvesLive.resolve()')
   for p in pages:
    p.wait_for_function('WolvesLive.game?.completed===true',timeout=15000)
    assert p.locator('#wv-medium-chat').count()==0
    assert p.evaluate('WolvesLive.game.winnerIds.length===2')
    assert p.evaluate('async()=>(await WolvesLive.request(`/api/games/${WolvesLive.gameId}/replay`)).replay.verified')
   assert not be.LOGS,be.LOGS[:5]
   print('CORE01Y_BROWSER_PASS anonymous jail chat, isolation, shot, game end, replay')
  finally:
   for p in pages:
    try:p.evaluate('WolvesLive.disconnect()')
    except Exception:pass
   for c in contexts:be.close_context(c)
   browser.close();be.bridge.shutdown()
if __name__=='__main__':run()
