"""Three real human contexts, normal flags off, no role forcing."""
import pathlib,sys,requests
from playwright.sync_api import sync_playwright
import browser_e2e as be

def run(side):
 h=requests.get(be.BASE+'/health',timeout=5).json();assert h['normalGameplay'] and not h['officialRuleTestMode'] and not h['gameIntegrationTestMode']
 with sync_playwright() as pw:
  kw={'headless':True,'args':['--no-sandbox']}
  if sys.platform.startswith('linux') and pathlib.Path('/usr/bin/chromium').exists():kw['executable_path']='/usr/bin/chromium'
  browser=pw.chromium.launch(**kw);contexts=[];pages=[]
  try:
   for i in range(3):
    c,p=be.page_setup(browser);contexts.append(c);pages.append(p);be.register(p,'Triple'+str(i));p.wait_for_function('WolvesLive.normalMode && WolvesLive.connectionState==="online"')
   host=pages[0];pages[2].set_viewport_size({'width':390,'height':844});host.evaluate("openVillagePanel('create','well')");host.locator('#wv-room-name').fill('Ba người');host.locator('#wv-capacity').fill('3');host.get_by_role('button',name='Tạo phòng',exact=True).click();host.wait_for_function('WolvesLive.room?.members.length===1');rid=host.evaluate('WolvesLive.room.id')
   for p in pages[1:]:p.evaluate('(id)=>WolvesLive.openRoom(id)',rid)
   for p in pages:p.wait_for_function('WolvesLive.room?.members.length===3 && WolvesLive.room.members.every(m=>m.online)')
   host.get_by_role('button',name='Khóa danh sách').click();host.locator('#wv-normal-deck').select_option('s15-knight-dual-seer')
   for p in pages:p.wait_for_function('WolvesLive.room.normalDeck==="s15-knight-dual-seer" && !WolvesLive.working')
   assert host.locator('#wv-normal-start').is_disabled();assert 'sẵn sàng' in host.locator('#wv-start-reason').inner_text()
   for p in pages:
    p.locator('#wv-ready').click();p.wait_for_function('WolvesLive.room.members.find(m=>m.id===WolvesLive.profile.id).ready && !WolvesLive.working')
    pid=p.evaluate('WolvesLive.profile.id')
    for q in pages:q.wait_for_function('(id)=>WolvesLive.room.members.find(m=>m.id===id).ready',arg=pid)
   host.locator('#wv-normal-start').click()
   for p in pages:p.wait_for_function('WolvesLive.game?.mode==="NORMAL_GAMEPLAY" && WolvesLive.game.ruleVersion==="wolvesville-official-v1.3.3" && page==="ingame"',timeout=18000)
   roles={p.evaluate('WolvesLive.game.players.find(x=>x.playerId===WolvesLive.profile.id).self.currentCharacterId'):p for p in pages};assert set(roles)=={8,25,74};k,a,m=roles[8],roles[25],roles[74]
   for p in pages:assert p.evaluate('WolvesLive.game.players.filter(x=>x.self).length===1 && WolvesLive.game.roleComposition.length===3')
   def action(p,t):
    target=t.evaluate('WolvesLive.profile.id');p.wait_for_function('!WolvesLive.working');p.evaluate('(id)=>WolvesLive.chooseTarget(11000+WolvesLive.localSeatToId.indexOf(id))',target);p.locator('#wv-skill-submit').click();p.wait_for_function('!WolvesLive.working&&WolvesLive.feedback.size>0')
   action(a,k);action(m,k);action(k,m);host.wait_for_function('!WolvesLive.working');be.confirm_remaining_night(pages,host);host.get_by_role('button',name='Kết thúc lượt đêm',exact=True).click()
   for p in pages:p.wait_for_function('WolvesLive.game.phase==="DAY_DISCUSS"')
   for p,event in [(a,'SEER_AURA_OBSERVED'),(m,'ROLE_OBSERVED')]:
    p.wait_for_function('(t)=>WolvesLive.events.some(e=>e.eventType===t)',arg=event)
    for q in pages:
     if q!=p:assert not q.evaluate('(t)=>WolvesLive.events.some(e=>e.eventType===t)',event)
   a.locator('#wv-chat-input').fill('Ba người cùng chơi');a.locator('#wv-chat-submit').click();k.locator('.wv-chat-history').get_by_text('Ba người cùng chơi',exact=False).wait_for(timeout=15000)
   if side=='handoff':
    seed=host.evaluate('Object.fromEntries(["wv_s03_session_token","wv_s03_session_navigation"].map(k=>[k,sessionStorage.getItem(k)]))');guest=pages[1];old=host;be.close_context(contexts.pop(0))
    guest.wait_for_function('WolvesLive.room.members.find(m=>m.id===WolvesLive.room.hostId)?.online===false');guest.get_by_role('button',name='Tiếp nhận điều phối').click();guest.wait_for_function('WolvesLive.room.hostId===WolvesLive.profile.id&&!WolvesLive.working')
    c,returned=be.page_setup(browser,seed);contexts.append(c);pages[0]=returned;returned.wait_for_function('WolvesLive.connectionState==="online"&&WolvesLive.game?.mode==="NORMAL_GAMEPLAY"&&WolvesLive.room.hostId!==WolvesLive.profile.id',timeout=18000)
    if k==old:k=returned
    if a==old:a=returned
    if m==old:m=returned
    host=guest
   host.get_by_role('button',name='Mở lượt ghi nhận phiếu').click();voter,target=(a,k) if side!='knight' else (k,a);voter.wait_for_function('WolvesLive.game.phase==="DAY_VOTE_COLLECT" && !WolvesLive.working');tid=target.evaluate('WolvesLive.profile.id');voter.evaluate('(id)=>WolvesLive.chooseTarget(11000+WolvesLive.localSeatToId.indexOf(id))',tid);voter.get_by_role('button',name='Gửi / đổi phiếu').click();voter.wait_for_function('(id)=>!WolvesLive.working&&WolvesLive.game.voting.ownBallot?.targetId===id',arg=tid);host.wait_for_function('!WolvesLive.working');host.get_by_role('button',name='Khóa phiếu và xét kết quả').click()
   winners={p.evaluate('WolvesLive.profile.id') for p in ([a,m] if side!='knight' else [k])}
   for p in pages:
    p.wait_for_function('WolvesLive.game.completed===true',timeout=18000);assert set(p.evaluate('WolvesLive.game.winnerIds'))==winners;assert p.locator('.wv-winners').count()==1;assert p.evaluate('async()=>(await WolvesLive.request(`/api/games/${WolvesLive.gameId}/replay`)).replay.verified')
   pages[2].evaluate('WolvesLive.disconnect();WolvesLive.connect()');pages[2].wait_for_function('WolvesLive.connectionState==="online" && WolvesLive.game.completed');assert not be.LOGS,be.LOGS
   print('CONTINUED_THREE_BROWSER_PASS',side,flush=True)
  finally:
   for c in contexts:be.close_context(c)
   browser.close();be.bridge.shutdown()
if __name__=='__main__':run(sys.argv[1])
