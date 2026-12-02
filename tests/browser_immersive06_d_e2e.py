"""Real Normal 8/25/26/64 match; real Web Audio creation and server-authorized notices."""
import pathlib,sys,os,json,time
from playwright.sync_api import sync_playwright
import browser_e2e as be

def run():
 shots=pathlib.Path(os.environ['WV_SCREENSHOT_DIR']);shots.mkdir(parents=True,exist_ok=True)
 with sync_playwright() as pw:
  kw={'headless':True,'args':['--no-sandbox']}
  if pathlib.Path('/usr/bin/chromium').exists():kw['executable_path']='/usr/bin/chromium'
  browser=pw.chromium.launch(**kw);contexts=[];pages=[]
  try:
   for i in range(4):
    c,p=be.page_setup(browser);contexts.append(c);pages.append(p);be.register(p,'Lunar'+str(i));p.wait_for_function('WolvesLive.normalMode && WolvesLive.connectionState==="online" && WolvesLive.visualSynced')
    # Observe real audio oscillators; delegate to original Web Audio API, never fabricate audio.
    p.evaluate("""()=>{window.__dAudio=[];const proto=(window.AudioContext||window.webkitAudioContext).prototype;const create=proto.createOscillator;proto.createOscillator=function(...args){const osc=create.apply(this,args);const start=osc.start;osc.start=function(...a){window.__dAudio.push({frequency:osc.frequency.value,at:performance.now()});return start.apply(this,a)};return osc;};state.sfxVolume=65;}""")
   host=pages[0];host.evaluate("openVillagePanel('create','well')");host.locator('#wv-room-name').fill('Đêm hội đồng');host.locator('#wv-capacity').fill('4');host.get_by_role('button',name='Tạo phòng',exact=True).click();host.wait_for_function('WolvesLive.room?.members.length===1');rid=host.evaluate('WolvesLive.room.id')
   for p in pages[1:]:p.evaluate('(id)=>WolvesLive.openRoom(id)',rid)
   for p in pages:p.wait_for_function('WolvesLive.room?.members.length===4 && WolvesLive.room.members.every(m=>m.online)')
   host.get_by_role('button',name='Khóa danh sách').click();host.locator('#wv-normal-deck').select_option('s28-bell-revival')
   for p in pages:p.wait_for_function('WolvesLive.room.normalDeck==="s28-bell-revival" && !WolvesLive.working')
   for p in pages:
    p.locator('#wv-ready').click();p.wait_for_function('WolvesLive.room.members.find(m=>m.id===WolvesLive.profile.id).ready && !WolvesLive.working')
   host.wait_for_function('WolvesLive.room.members.every(m=>m.ready)');host.locator('#wv-normal-start').click()
   for p in pages:p.wait_for_function('WolvesLive.game?.mode==="NORMAL_GAMEPLAY" && page==="ingame" && WolvesLive.visualSynced',timeout=18000)
   roles={p.evaluate('WolvesLive.game.players.find(x=>x.self).self.currentCharacterId'):p for p in pages};assert set(roles)=={8,25,26,64};k,a,m,b=[roles[r] for r in [8,25,26,64]]
   def pid(p):return p.evaluate('WolvesLive.profile.id')
   def card(p,kind):return p.locator(f'#wv6d-notices [data-kind="{kind}"]').first
   def shot(p,name):p.wait_for_timeout(260);p.screenshot(path=str(shots/(name+'.png')))
   def phase(name):
    for p in pages:p.wait_for_function('(ph)=>WolvesLive.game.phase===ph&&!WolvesLive.working',arg=name)
   def action(p,t,second=None):
    p.wait_for_function('!WolvesLive.working');p.evaluate('(id)=>WolvesLive.chooseTarget(11000+WolvesLive.localSeatToId.indexOf(id))',pid(t))
    if second:p.locator('#wv-second-target').select_option(pid(second))
    before=p.evaluate('WolvesLive.feedback.size');p.locator('#wv-skill-submit').click();p.wait_for_function(f'!WolvesLive.working&&WolvesLive.feedback.size>{before}')
    card(p,'accepted').wait_for();assert 'tiếp nhận' in card(p,'accepted').inner_text().lower()
   def night(end='DAY_DISCUSS'):
    host.wait_for_function('!WolvesLive.working');be.confirm_remaining_night(pages,host);host.get_by_role('button',name='Kết thúc lượt đêm',exact=True).click();phase(end)
   def day(target=None,end='NIGHT_COLLECT'):
    host.get_by_role('button',name='Mở lượt ghi nhận phiếu').click();phase('DAY_VOTE_COLLECT');card(b,'vote').wait_for();shot(b,'vote-open')
    if target:
     b.evaluate('(id)=>WolvesLive.chooseTarget(11000+WolvesLive.localSeatToId.indexOf(id))',pid(target));b.get_by_role('button',name='Gửi / đổi phiếu').click();b.wait_for_function('(id)=>!WolvesLive.working&&WolvesLive.game.voting.ownBallot?.targetId===id',arg=pid(target));b.locator('#wv6d-notices [data-kind=accepted]').filter(has_text='Phiếu của bạn').wait_for();shot(b,'vote-accepted')
    host.get_by_role('button',name='Khóa phiếu và xét kết quả').click();phase(end)
   # Real button interaction unlocks audio; no fabricated state.
   a.locator('#wv-fate-open').click();a.evaluate('WolvesFate.close()');a.wait_for_function('typeof audioCtx!=="undefined" && audioCtx?.state==="running"');a.wait_for_timeout(550)
   count=a.evaluate('__dAudio.length');assert count>0
   shot(a,'night-council');
   # Compare targeted selection with D presentation active; no API calls, no render replacement.
   perf=a.evaluate('''()=>{const l=WolvesLive,stage=document.querySelector('.ingame-stage-wrap'),t=[];for(let i=0;i<30;i++){const start=performance.now();l.chooseTarget(11000+i%l.localSeatToId.length);t.push(performance.now()-start);}return {iterations:30,medianMs:t.sort((a,b)=>a-b)[15],stagePreserved:stage===document.querySelector('.ingame-stage-wrap')};}''');assert perf['stagePreserved'],perf
   action(k,a);shot(k,'skill-accepted');host.locator('#wv51-receipt').wait_for();shot(host,'moderator-receipt');host.locator('#wv51-receipt button').click()
   night();a.wait_for_function('WolvesLive.game.players.find(x=>x.self).self.life==="DEAD_FINAL"');card(a,'death').wait_for();assert 'Bạn được công bố' in card(a,'death').inner_text();assert a.locator('.wv6d-own-status').count()==1;card(b,'death').wait_for();card(b,'day').wait_for();shot(a,'personal-death');shot(b,'dawn-public-death');assert a.evaluate('__dAudio.length')>count
   a.set_viewport_size({'width':390,'height':844});shot(a,'death-mobile');assert a.locator('#wv6d-notices').evaluate('(e)=>e.getBoundingClientRect().right<=innerWidth');a.set_viewport_size({'width':1440,'height':900})
   day();card(b,'night').wait_for();card(b,'verdict').wait_for();shot(b,'night-transition');shot(b,'vote-result')
   # A's own state is restored from a real revival. Reduced motion must not suppress information.
   a.emulate_media(reduced_motion='reduce');a.evaluate('WolvesVisual.setReduced(true)');action(m,a);night();a.wait_for_function('WolvesLive.game.players.find(x=>x.self).self.life==="ALIVE"');card(a,'revival').wait_for();assert card(a,'revival').evaluate('(e)=>getComputedStyle(e).animationName')=='none';assert a.locator('.wv6d-own-status').count()==0;shot(a,'revival-reduced-motion');card(b,'revival').wait_for();shot(b,'revival-public')
   # Verify muted real runtime: no oscillator created during the next phase transition.
   a.evaluate('toggleBGM(false)');a.locator('#wv6d-mute').click();a.wait_for_function('state.sfxVolume===0 && document.querySelector("#wv6d-mute").getAttribute("aria-pressed")==="false"');shot(a,'sfx-muted');a.wait_for_timeout(700);muteBefore=a.evaluate('__dAudio.length');day();assert a.evaluate('state.sfxVolume')==0;assert a.evaluate('__dAudio.length')==muteBefore,(muteBefore,a.evaluate('__dAudio.slice(-10)'))
   action(b,a,m);action(k,a);night();b.wait_for_function('WolvesLive.events.some(e=>e.eventType==="S15_SCALE_BELL_OBSERVED")');assert not k.evaluate('WolvesLive.events.some(e=>e.eventType==="S15_SCALE_BELL_OBSERVED")');shot(b,'private-result');day(k,'GAME_COMPLETED')
   for p in pages:
    assert set(p.evaluate('WolvesLive.game.winnerIds'))=={pid(q) for q in [a,m,b]};assert p.evaluate('async()=>(await WolvesLive.request(`/api/games/${WolvesLive.gameId}/replay`)).replay.verified')
   k.locator('#wv51-end-title').wait_for();b.locator('#wv51-end-title').wait_for();assert k.locator('#wv51-end-title').inner_text()=='DEFEAT';assert b.locator('#wv51-end-title').inner_text()=='VICTORY';assert 'PHE DÂN LÀNG CHIẾN THẮNG' in k.locator('#wv-final-winning-side').inner_text().upper();assert 'PHE DÂN LÀNG CHIẾN THẮNG' in b.locator('#wv-final-winning-side').inner_text().upper();shot(k,'defeat');shot(b,'victory')
   # Reconnect does not replay the previous notices.
   b.locator('#wv51-endgame button[data-end=continue]').click();b.evaluate('WolvesLive.disconnect();WolvesLive.connect()');b.wait_for_function('WolvesLive.visualSynced && WolvesLive.game.completed');assert b.locator('#wv6d-notices').count()==0
   b.evaluate("go('settings')");b.locator('#sfxVolRange').wait_for();shot(b,'audio-settings');b.get_by_role('button',name='Nghe hồi sinh').click();b.wait_for_timeout(600)
   audit={'targetSelection':perf,'audioContext':'running','actualOscillatorCount':a.evaluate('__dAudio.length'),'muteBefore':muteBefore,'muteAfter':a.evaluate('__dAudio.length'),'reducedMotionAnimation':'none','players':4,'replay':True};(shots/'runtime-audit.json').write_text(json.dumps(audit,indent=2));assert not be.LOGS,be.LOGS;print('IMMERSIVE06_D_BROWSER_PASS',audit,flush=True)
  finally:
   for p in pages:
    try:p.evaluate('WolvesWorkspace.stop();WolvesLive.disconnect()')
    except Exception:pass
   for c in contexts:be.close_context(c)
   browser.close();be.bridge.shutdown()
if __name__=='__main__':run()
