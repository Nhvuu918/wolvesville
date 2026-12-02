"""CORE-01AM isolated real-player DEV browser evidence, never production admission."""
import pathlib,sys,requests
from playwright.sync_api import sync_playwright
import browser_e2e as be
CASES={"jester-role":[8,28,74],"jester-snow":[8,9,28],"jester-snow-role":[8,9,28,74],"jester-dual":[8,25,28,74],"jester-snow-dual":[8,9,25,28,74],"jester-aura":[8,25,28],"jester-snow-aura":[8,9,25,28],"flag-aura":[8,25,63],"flag-dual":[8,25,63,74],"stone-jester":[25,28,55],"swap-jester":[25,28,37]}
def run(case):
 expected=CASES[case.removesuffix('-night-death')]
 release=None
 deck='dev-native:'+','.join(map(str,expected))
 h=requests.get(be.BASE+'/health',timeout=5).json()
 assert h['normalGameplay'] and not h['officialRuleTestMode'] and not h['gameIntegrationTestMode']
 assert any(d['key']==deck and d.get('developmentScope')=='NATIVE-1-CLOSED-DOMAINS' and not d.get('releaseVersion') for d in h['normalDecks'])
 with sync_playwright() as pw:
  kw={'headless':True,'args':['--no-sandbox']}
  if sys.platform.startswith('linux') and pathlib.Path('/usr/bin/chromium').exists():kw['executable_path']='/usr/bin/chromium'
  browser=pw.chromium.launch(**kw);contexts=[];pages=[]
  try:
   for i in range(len(expected)):
    c,p=be.page_setup(browser);contexts.append(c);pages.append(p);be.register(p,'CoreAM'+str(i));p.wait_for_function('WolvesLive.normalMode && WolvesLive.connectionState==="online"')
   host=pages[0];host.evaluate("openVillagePanel('create','well')");host.locator('#wv-room-name').fill('Core AM DEV');host.locator('#wv-capacity').fill(str(len(expected)));host.get_by_role('button',name='Tạo phòng',exact=True).click();host.wait_for_function('WolvesLive.room?.members.length===1');rid=host.evaluate('WolvesLive.room.id')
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
   def advance(expected_phase='DAY_DISCUSS'):
    be.confirm_remaining_night(pages,host)
    host.get_by_role('button',name='Kết thúc lượt đêm',exact=True).click();phase(expected_phase)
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
   def life(r,value):
    roles[r].wait_for_function('(v)=>WolvesLive.game.players.find(x=>x.self).self.life===v',arg=value)
   def night_after_vote():
    open_vote();close_vote();phase('NIGHT_COLLECT')
   def hang(voter,target,continues=False):
    open_vote();ballot(voter,target);close_vote()
    if continues:phase('NIGHT_COLLECT')
   if case.startswith('jester-') and case.endswith('-night-death'):
    # Alternate outcome: night elimination must not satisfy Jester's hanging goal.
    villagers=[r for r in expected if r not in (8,28)]
    action(8,28,'official.8.night-kill')
    advance();life(28,'DEAD_FINAL')
    assert not host.evaluate('WolvesLive.game.completed')
    hang(villagers[0],8);winners=villagers
   elif case.startswith('jester-'):
    voter=25 if 25 in roles else 74 if 74 in roles else 9
    if 9 in roles:action(9,28,'official.9.snow-protection')
    if 25 in roles:action(25,8,'official.25.inspect-role')
    if 74 in roles:action(74,8,'official.74.inspect-role')
    if 9 in roles:action(8,28,'official.8.night-kill')
    advance();life(28,'ALIVE')
    assert not host.evaluate('WolvesLive.game.completed')
    hang(voter,28);winners=[28]
   elif case.startswith('flag-'):
    advance();night_after_vote()
    if case=='flag-dual':
     action(63,25,'official.63.redirect',74);advance();night_after_vote()
     assert roles[63].evaluate('WolvesLive.game.capabilities.find(c=>c.skillId==="official.63.redirect").remainingUses===2')
    action(63,25,'official.63.redirect',8)
    action(8,25,'official.8.night-kill')
    advance('GAME_COMPLETED');life(25,'ALIVE');life(8,'DEAD_FINAL');winners=[r for r in expected if r!=8]
   elif case=='stone-jester':
    action(55,28,'official.55.stone-protection');advance();hang(25,28,True)
    life(28,'ALIVE');assert not host.evaluate('WolvesLive.game.completed')
    assert not roles[55].evaluate('WolvesLive.game.capabilities.find(c=>c.skillId==="official.55.stone-protection").available')
    advance();hang(25,28);winners=[28,55]
   elif case=='swap-jester':
    action(37,28,'official.37.swap',25);action(25,28,'official.25.inspect-role')
    advance();hang(37,25);winners=[28]
   else:raise AssertionError(case)
   ids={roles[r].evaluate('WolvesLive.profile.id') for r in winners}
   for p in pages:
    p.wait_for_function('WolvesLive.game.completed===true',timeout=18000)
    assert set(p.evaluate('WolvesLive.game.winnerIds'))==ids
    assert p.evaluate('async()=>(await WolvesLive.request(`/api/games/${WolvesLive.gameId}/replay`)).replay.verified')
    assert p.evaluate('async()=>(await WolvesLive.request("/api/social/progression")).progression.totalXp')==0
    assert p.evaluate('async()=>(await WolvesLive.request("/api/social/career?scope=DEVELOPMENT")).career.matches')==1
   assert not be.LOGS,be.LOGS
   print('CORE01AM_DEV_BROWSER_PASS',case,flush=True)
  finally:
   for p in pages:
    try:p.evaluate('WolvesLive.disconnect()')
    except Exception:pass
   for c in contexts:be.close_context(c)
   browser.close();be.bridge.shutdown()
if __name__=='__main__':run(sys.argv[1])
