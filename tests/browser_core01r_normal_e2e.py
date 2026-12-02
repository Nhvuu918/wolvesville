"""Real Normal DEV UI + backend, random roles, no QA fixture. CORE-01R."""
import pathlib,sys,requests,os
from playwright.sync_api import sync_playwright
import browser_e2e as be

def run(case):
 expected={'peace':[25,28,79],'maintenance':[11,25,76],'observers':[25,74,79],'poison':[16,25,76],'nightmare':[25,74,76],'guard-nightmare':[25,31,74,76],'snow-nightmare':[9,25,74,76],'numb':[25,50,74],'numb-maintenance':[11,25,50,74],'guard-numb':[25,31,50,74],'snow-numb':[9,25,50,74],'jail':[8,24,25],'jail-skip':[8,24,25],'jail-observers':[8,24,25,74]}[case]
 release=os.environ.get('WV_E2E_RELEASE_VERSION')
 deck='normal-release:'+release if release else 'dev-native:'+','.join(map(str,expected))
 h=requests.get(be.BASE+'/health',timeout=5).json()
 assert h['normalGameplay'] and not h['officialRuleTestMode'] and not h['gameIntegrationTestMode']
 assert any(d['key']==deck and (d.get('releaseVersion')==release and not d.get('developmentScope') if release else d.get('developmentScope')) for d in h['normalDecks'])
 if release:
  batch=os.environ.get('WV_E2E_RELEASE_BATCH')=='1'
  assert not h['demoAuthEnabled'] and len(h['normalDecks'])==(29 if batch else 17) and not any(d.get('developmentScope') for d in h['normalDecks'])
  assert len({tuple(sorted(d['characterIds'])) for d in h['normalDecks']})==len(h['normalDecks'])
  if batch:
   expected_releases={'WV-NORMAL-PEACE-JESTER-01':(25,28,79),'WV-NORMAL-FORBIDDEN-NIGHTMARE-01':(16,25,76),'WV-NORMAL-PEACE-OBSERVERS-01':(25,74,79),'WV-NORMAL-NIGHTMARE-OBSERVERS-01':(25,74,76),'WV-NORMAL-JAIL-KNIGHT-01':(8,24,25),'WV-NORMAL-JAIL-OBSERVERS-01':(8,24,25,74),'WV-NORMAL-GUARD-NIGHTMARE-01':(25,31,74,76),'WV-NORMAL-SNOW-NIGHTMARE-01':(9,25,74,76),'WV-NORMAL-MAINTENANCE-NIGHTMARE-01':(11,25,76),'WV-NORMAL-NUMB-OBSERVERS-01':(25,50,74),'WV-NORMAL-NUMB-MAINTENANCE-01':(11,25,50,74),'WV-NORMAL-GUARD-NUMB-01':(25,31,50,74),'WV-NORMAL-SNOW-NUMB-01':(9,25,50,74)}
   assert {d['releaseVersion']:tuple(sorted(d['characterIds'])) for d in h['normalDecks'] if d.get('releaseVersion')}==expected_releases

 with sync_playwright() as pw:
  kw={'headless':True,'args':['--no-sandbox']}
  if sys.platform.startswith('linux') and pathlib.Path('/usr/bin/chromium').exists():kw['executable_path']='/usr/bin/chromium'
  browser=pw.chromium.launch(**kw);contexts=[];pages=[]
  try:
   for i in range(len(expected)):
    c,p=be.page_setup(browser);contexts.append(c);pages.append(p);be.register(p,'CoreR'+str(i));p.wait_for_function('WolvesLive.normalMode && WolvesLive.connectionState==="online"')
   host=pages[0];host.evaluate("openVillagePanel('create','well')");host.locator('#wv-room-name').fill('Core R Normal');host.locator('#wv-capacity').fill(str(len(expected)));host.get_by_role('button',name='Tạo phòng',exact=True).click();host.wait_for_function('WolvesLive.room?.members.length===1');rid=host.evaluate('WolvesLive.room.id')
   for p in pages[1:]:p.evaluate('(id)=>WolvesLive.openRoom(id)',rid)
   for p in pages:p.wait_for_function('(n)=>WolvesLive.room?.members.length===n && WolvesLive.room.members.every(m=>m.online)',arg=len(expected))
   host.get_by_role('button',name='Khóa danh sách').click();host.locator('#wv-normal-deck').select_option(deck)
   for p in pages:p.wait_for_function('(d)=>WolvesLive.room.normalDeck===d && !WolvesLive.working',arg=deck)
   assert host.locator('#wv-normal-start').is_disabled()
   for p in pages:
    p.locator('#wv-ready').click();p.wait_for_function('WolvesLive.room.members.find(m=>m.id===WolvesLive.profile.id).ready && !WolvesLive.working');pid=p.evaluate('WolvesLive.profile.id')
    for q in pages:q.wait_for_function('(id)=>WolvesLive.room.members.find(m=>m.id===id).ready',arg=pid)
   host.locator('#wv-normal-start').click()
   for p in pages:
    if release:p.wait_for_function('(v)=>WolvesLive.game?.mode==="NORMAL_GAMEPLAY" && WolvesLive.game.releaseVersion===v && !WolvesLive.game.developmentScope && page==="ingame"',arg=release,timeout=18000)
    else:p.wait_for_function('WolvesLive.game?.mode==="NORMAL_GAMEPLAY" && WolvesLive.game.developmentScope==="NATIVE-1-CLOSED-DOMAINS" && page==="ingame"',timeout=18000)
   roles={p.evaluate('WolvesLive.game.players.find(x=>x.self).self.currentCharacterId'):p for p in pages};assert sorted(roles)==expected
   def phase(name):
    for p in pages:p.wait_for_function('(ph)=>WolvesLive.game.phase===ph&&!WolvesLive.working',arg=name)
   def action(actor,target,skill,second=None):
    p=roles[actor];pid=roles[target].evaluate('WolvesLive.profile.id');p.wait_for_function('!WolvesLive.working')
    if p.locator('#wv-skill-choice').count():p.locator('#wv-skill-choice').select_option(skill)
    p.evaluate('(id)=>WolvesLive.chooseTarget(11000+WolvesLive.localSeatToId.indexOf(id))',pid)
    if second is not None:p.locator('#wv-second-target').select_option(roles[second].evaluate('WolvesLive.profile.id'))
    before=p.evaluate('WolvesLive.feedback.size');p.locator('#wv-skill-submit').click();p.wait_for_function(f'!WolvesLive.working&&WolvesLive.feedback.size>{before}')
   def advance():
    be.confirm_remaining_night(pages,host)
    host.get_by_role('button',name='Kết thúc lượt đêm',exact=True).click();phase('DAY_DISCUSS')
   def open_vote():
    host.get_by_role('button',name='Mở lượt ghi nhận phiếu').click();phase('DAY_VOTE_COLLECT')
   def ballot(actor,target):
    p=roles[actor];tid=roles[target].evaluate('WolvesLive.profile.id');p.evaluate('(id)=>WolvesLive.chooseTarget(11000+WolvesLive.localSeatToId.indexOf(id))',tid);p.get_by_role('button',name='Gửi / đổi phiếu').click();p.wait_for_function('(id)=>!WolvesLive.working&&WolvesLive.game.voting.ownBallot?.targetId===id',arg=tid)
   def close_vote():
    host.wait_for_function('!WolvesLive.working');host.get_by_role('button',name='Khóa phiếu và xét kết quả').click()
   print('E2E_STAGE real-normal-assignment',case,flush=True)
   assert host.evaluate('!WolvesLive.game.hostProgress.allReceived')
   assert host.get_by_role('button',name='Kết thúc lượt đêm',exact=True).is_disabled()
   assert host.locator('.wv4-confirm').is_disabled()
   if case=='peace':
    advance();open_vote();ballot(25,28);action(79,28,'official.79.cancel-vote-reveal');close_vote();phase('NIGHT_COLLECT')
    assert all(p.evaluate('!WolvesLive.game.completed && WolvesLive.game.players.every(x=>!x.publicReportedDead)') for p in pages)
    print('E2E_STAGE peace-cancellation',flush=True);advance();open_vote();ballot(25,28);close_vote();winners=[28,79]
   elif case=='observers':
    action(25,79,'official.25.inspect-role');action(74,79,'official.74.inspect-role');advance();open_vote();ballot(25,79);action(79,74,'official.79.cancel-vote-reveal');close_vote();phase('NIGHT_COLLECT');assert all(p.evaluate('!WolvesLive.game.completed && WolvesLive.game.players.every(x=>!x.publicReportedDead)') for p in pages);advance();open_vote();ballot(25,79);close_vote();winners=[25,74]
   elif case=='nightmare':
    action(74,76,'official.74.inspect-role');action(76,74,'official.76.nightmare');action(25,76,'official.25.inspect-role');advance()
    roles[74].wait_for_function('WolvesLive.events.some(e=>e.eventType==="SKILL_LOCK_NOTICE")');assert not roles[74].evaluate('WolvesLive.events.some(e=>e.eventType==="ROLE_OBSERVED")');assert not roles[25].evaluate('WolvesLive.events.some(e=>e.eventType==="SKILL_LOCK_NOTICE")')
    open_vote();ballot(25,76);close_vote();winners=[25,74]
   elif case=='guard-nightmare':
    action(31,25,'official.31.guard');action(76,25,'official.76.nightmare');action(76,25,'official.76.pack-bite');advance()
    assert roles[25].evaluate('WolvesLive.game.players.find(x=>x.self).self.life==="ALIVE"')
    roles[25].wait_for_function('WolvesLive.events.some(e=>e.eventType==="SKILL_LOCK_NOTICE")')
    open_vote();close_vote();phase('NIGHT_COLLECT')
    action(31,74,'official.31.guard');action(76,74,'official.76.pack-bite');advance()
    assert roles[74].evaluate('WolvesLive.game.players.find(x=>x.self).self.life==="ALIVE"')
    open_vote();ballot(25,76);close_vote();winners=[25,31,74]
   elif case=='snow-nightmare':
    action(9,25,'official.9.snow-protection');advance();open_vote();close_vote();phase('NIGHT_COLLECT')
    action(9,74,'official.9.snow-protection');action(76,9,'official.76.nightmare');action(76,25,'official.76.pack-bite');advance()
    assert roles[25].evaluate('WolvesLive.game.players.find(x=>x.self).self.life==="ALIVE"')
    roles[9].wait_for_function('WolvesLive.events.some(e=>e.eventType==="SKILL_LOCK_NOTICE")')
    open_vote();ballot(25,76);close_vote();winners=[9,25,74]
   elif case=='numb':
    action(74,50,'official.74.inspect-role');action(50,74,'official.50.numb');action(25,50,'official.25.inspect-role');advance()
    roles[74].wait_for_function('WolvesLive.events.some(e=>e.eventType==="SKILL_LOCK_NOTICE")');assert not roles[74].evaluate('WolvesLive.events.some(e=>e.eventType==="ROLE_OBSERVED")');assert not roles[74].evaluate('WolvesLive.game.chat.canSend')
    open_vote();close_vote();phase('NIGHT_COLLECT');assert roles[50].evaluate('!WolvesLive.game.capabilities.find(x=>x.skillId==="official.50.numb").available && WolvesLive.game.capabilities.find(x=>x.skillId==="official.50.pack-bite").available')
    advance();open_vote();ballot(74,50);close_vote();winners=[25,74]
   elif case in ('guard-numb','snow-numb'):
    provider=31 if case=='guard-numb' else 9
    protection='official.31.guard' if provider==31 else 'official.9.snow-protection'
    action(provider,25,protection);action(50,provider,'official.50.numb');action(50,25,'official.50.pack-bite');advance()
    assert roles[25].evaluate('WolvesLive.game.players.find(x=>x.self).self.life==="DEAD_FINAL"')
    roles[provider].wait_for_function('WolvesLive.events.some(e=>e.eventType==="SKILL_LOCK_NOTICE")')
    assert not roles[provider].evaluate('WolvesLive.game.chat.canSend')
    open_vote();close_vote();phase('NIGHT_COLLECT')
    assert roles[50].evaluate('!WolvesLive.game.capabilities.find(x=>x.skillId==="official.50.numb").available && WolvesLive.game.capabilities.find(x=>x.skillId==="official.50.pack-bite").available')
    action(provider,74,protection);action(50,74,'official.50.pack-bite');advance()
    assert roles[74].evaluate('WolvesLive.game.players.find(x=>x.self).self.life==="ALIVE"')
    open_vote();ballot(74,50);close_vote();winners=[25,provider,74]
   elif case=='numb-maintenance':
    action(25,50,'official.25.inspect-role');action(50,25,'official.50.numb');action(11,25,'official.11.maintenance');advance()
    roles[25].wait_for_function('WolvesLive.events.some(e=>e.eventType==="SEER_AURA_OBSERVED")');assert not roles[25].evaluate('WolvesLive.events.some(e=>e.eventType==="SKILL_LOCK_NOTICE")');assert roles[25].evaluate('WolvesLive.game.chat.canSend')
    open_vote();ballot(25,50);close_vote();winners=[11,25,74]
   elif case=='jail-observers':
    action(74,8,'official.74.inspect-role');action(25,8,'official.25.inspect-role');action(8,74,'official.8.night-kill');action(24,74,'official.24.jail')
    jailer,prisoner=roles[24],roles[74]
    for p in (jailer,prisoner):p.wait_for_selector('#wv-medium-chat-input',timeout=15000)
    for r in (8,25):assert roles[r].locator('#wv-medium-chat').count()==0
    jailer.locator('#wv-medium-chat-input').fill('Four player private chat');jailer.locator('#wv-medium-chat-submit').click()
    prisoner.wait_for_function('document.querySelector(".wv-medium-chat-history")?.textContent.includes("Quản Ngục: Four player private chat")',timeout=15000)
    advance()
    assert prisoner.evaluate('WolvesLive.game.players.find(x=>x.self).self.life==="ALIVE"')
    assert not prisoner.evaluate('WolvesLive.events.some(e=>e.eventType==="ROLE_OBSERVED")')
    roles[25].wait_for_function('WolvesLive.events.some(e=>e.eventType==="SEER_AURA_OBSERVED")')
    open_vote();close_vote();phase('NIGHT_COLLECT')
    action(74,8,'official.74.inspect-role');action(24,8,'official.24.jail');action(24,8,'official.24.shoot-prisoner')
    be.confirm_remaining_night(pages,host);host.get_by_role('button',name='Kết thúc lượt đêm',exact=True).click();winners=[24,25,74]
   elif case in ('jail','jail-skip'):
    jailer,prisoner,outsider=roles[24],roles[8],roles[25]
    action(8,25,'official.8.night-kill');action(25,8,'official.25.inspect-role');action(24,8,'official.24.jail')
    for p in (jailer,prisoner):p.wait_for_selector('#wv-medium-chat-input',timeout=15000)
    assert outsider.locator('#wv-medium-chat').count()==0
    assert prisoner.evaluate('Object.keys(WolvesLive.game.jailChat).sort().join(",")')=='kind,roleLabel,sessionId'
    jailer.wait_for_function('WolvesLive.game.nightConfirmation.canConfirm && WolvesLive.game.capabilities.some(c=>c.skillId==="official.24.shoot-prisoner"&&c.available)')
    host.wait_for_function('!WolvesLive.game.hostProgress.allReceived && !WolvesLive.working')
    assert host.get_by_role('button',name='Kết thúc lượt đêm',exact=True).is_disabled()
    jailer.locator('#wv-medium-chat-input').fill('Private jail exchange');jailer.locator('#wv-medium-chat-submit').click()
    prisoner.wait_for_function('document.querySelector(".wv-medium-chat-history")?.textContent.includes("Quản Ngục: Private jail exchange")',timeout=15000)
    prisoner.locator('#wv-medium-chat-input').fill('Private prisoner reply');prisoner.locator('#wv-medium-chat-submit').click()
    jailer.wait_for_function('document.querySelector(".wv-medium-chat-history")?.textContent.includes("Private prisoner reply")',timeout=15000)
    assert not outsider.evaluate('WolvesLive.events.some(e=>e.eventType==="JAIL_CHAT_MESSAGE")')
    if case=='jail':
     action(24,8,'official.24.shoot-prisoner');be.confirm_remaining_night(pages,host);host.get_by_role('button',name='Kết thúc lượt đêm',exact=True).click()
    else:
     advance();assert all(p.locator('#wv-medium-chat').count()==0 for p in pages)
     open_vote();ballot(25,8);close_vote()
    winners=[24,25]
   elif case=='maintenance':
    action(25,76,'official.25.inspect-role');action(76,25,'official.76.nightmare');action(11,25,'official.11.maintenance');advance()
    roles[25].wait_for_function('WolvesLive.events.some(e=>e.eventType==="SEER_AURA_OBSERVED")');assert not roles[25].evaluate('WolvesLive.events.some(e=>e.eventType==="SKILL_LOCK_NOTICE")')
    print('E2E_STAGE maintenance-resistance',flush=True);open_vote();ballot(25,76);close_vote();winners=[11,25]
   else:
    action(16,76,'official.16.delayed-poison',25);action(16,25,'official.16.antidote');action(76,25,'official.76.pack-bite');advance()
    assert roles[25].evaluate('WolvesLive.game.players.find(x=>x.self).self.life==="ALIVE"')
    open_vote();close_vote();phase('NIGHT_COLLECT')
    assert roles[76].evaluate('!WolvesLive.game.capabilities.some(x=>x.available)&&!WolvesLive.game.nightConfirmation.canConfirm')
    action(25,76,'official.25.inspect-role');advance();print('E2E_STAGE delayed-poison-and-antidote',flush=True);open_vote();ballot(25,76);close_vote();winners=[16,25]
   ids={roles[r].evaluate('WolvesLive.profile.id') for r in winners}
   for p in pages:
    p.wait_for_function('WolvesLive.game.completed===true',timeout=18000);assert set(p.evaluate('WolvesLive.game.winnerIds'))==ids;assert p.evaluate('async()=>(await WolvesLive.request(`/api/games/${WolvesLive.gameId}/replay`)).replay.verified')
   assert not be.LOGS,be.LOGS
   if release:
    for p in pages:assert p.evaluate('async()=>(await WolvesLive.request("/api/social/progression")).progression.totalXp')>0
   print('CORE01S_RELEASE_BROWSER_PASS' if release else 'CORE01R_NORMAL_BROWSER_PASS',case,flush=True)
  finally:
   for p in pages:
    try:p.evaluate('WolvesLive.disconnect()')
    except Exception:pass
   for c in contexts:be.close_context(c)
   browser.close();be.bridge.shutdown()
if __name__=='__main__':run(sys.argv[1])
