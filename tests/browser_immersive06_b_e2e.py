"""Development Normal through real UI, no QA, no role fixture. One compositional
scenario with guard/inspection/bell, actual hanging, reconnect and replay."""
import os,pathlib,sys,requests,base64,json,time
from playwright.sync_api import sync_playwright
import browser_e2e as be

def run():
 h=requests.get(be.BASE+'/health',timeout=5).json();assert h['normalGameplay'] and not h['officialRuleTestMode'] and not h['gameIntegrationTestMode'] and not h['life02Qa']
 assert len([d for d in h['normalDecks'] if d.get('developmentScope')])==6
 shots=pathlib.Path(os.environ['WV_SCREENSHOT_DIR']);shots.mkdir(parents=True,exist_ok=True)
 with sync_playwright() as pw:
  kw={'headless':True,'args':['--no-sandbox']}
  if sys.platform.startswith('linux') and pathlib.Path('/usr/bin/chromium').exists():kw['executable_path']='/usr/bin/chromium'
  browser=pw.chromium.launch(**kw);contexts=[];pages=[]
  try:
   for i in range(4):
    c,p=be.page_setup(browser);contexts.append(c);pages.append(p);be.register(p,'Council'+str(i));p.wait_for_function('WolvesLive.normalMode && WolvesLive.connectionState==="online"')
   host=pages[0];host.evaluate("openVillagePanel('create','well')");host.locator('#wv-room-name').fill('Hội đồng Ánh Trăng');host.locator('#wv-capacity').fill('4');host.screenshot(path=str(shots/'create-room.png'));host.get_by_role('button',name='Tạo phòng',exact=True).click();host.wait_for_function('WolvesLive.room?.members.length===1');rid=host.evaluate('WolvesLive.room.id')
   for p in pages[1:]:p.evaluate('(id)=>WolvesLive.openRoom(id)',rid)
   for p in pages:p.wait_for_function('WolvesLive.room?.members.length===4 && WolvesLive.room.members.every(m=>m.online)')
   host.screenshot(path=str(shots/'lobby-host.png'));pages[1].screenshot(path=str(shots/'lobby-member.png'));host.get_by_role('button',name='Khóa danh sách').click();host.locator('#wv-normal-deck').select_option('dev-life-modules:8,25,31,64')
   for p in pages:p.wait_for_function('WolvesLive.room.normalDeck==="dev-life-modules:8,25,31,64" && !WolvesLive.working')
   assert host.locator('#wv-normal-start').is_disabled();host.screenshot(path=str(shots/'normal-config.png'));host.set_viewport_size({'width':390,'height':844});host.locator('#wv-normal-deck').wait_for();host.screenshot(path=str(shots/'lobby-mobile.png'));host.set_viewport_size({'width':1440,'height':900})
   for p in pages:
    p.locator('#wv-ready').click();p.wait_for_function('WolvesLive.room.members.find(m=>m.id===WolvesLive.profile.id).ready && !WolvesLive.working')
    pid=p.evaluate('WolvesLive.profile.id')
    for q in pages:q.wait_for_function('(id)=>WolvesLive.room.members.find(m=>m.id===id).ready',arg=pid)
   host.locator('#wv-normal-start').click()
   for p in pages:p.wait_for_function('WolvesLive.game?.mode==="NORMAL_GAMEPLAY" && WolvesLive.game.developmentScope==="LIFE-MODULES-1-GUARD-OBSERVATION" && page==="ingame"',timeout=18000)
   roles={p.evaluate('WolvesLive.game.players.find(x=>x.playerId===WolvesLive.profile.id).self.currentCharacterId'):p for p in pages};assert set(roles)=={8,25,31,64};k,a,g,b=[roles[r] for r in [8,25,31,64]]
   for p in pages:assert p.evaluate('WolvesLive.game.players.filter(x=>x.self).length===1 && !WolvesLive.game.canQaAdvanceDay && !WolvesLive.game.canQaResolveDaySkill')
   print('E2E_STAGE real-normal-assignment',flush=True)
   # E integrated gate: actual scheduled oscillator frequencies, not a mocked sound API.
   host.evaluate("""()=>{window.__readyNotes=[];state.sfxVolume=65;toggleBGM(false);const proto=(window.AudioContext||window.webkitAudioContext).prototype;const create=proto.createOscillator;proto.createOscillator=function(...args){const osc=create.apply(this,args);let note=null;const freq=osc.frequency;const set=freq.setValueAtTime;freq.setValueAtTime=function(f,t){note=f;return set.call(this,f,t)};const start=osc.start;osc.start=function(...a){if(note!==null)window.__readyNotes.push(note);return start.apply(this,a)};return osc;};}""")
   host.locator('#wv-fate-open').click();host.evaluate('WolvesFate.close()');host.wait_for_function('audioCtx?.state==="running"');host.wait_for_timeout(400)
   # CDP captures real browser frames during this integrated scenario. Recording is optional evidence only.
   cdp=contexts[0].new_cdp_session(host);frames=[];frame_dir=shots/'video-frames';frame_dir.mkdir(exist_ok=True)
   def capture(ev):
    if len(frames)<900:
     name=f'{len(frames):05d}.jpg';(frame_dir/name).write_bytes(base64.b64decode(ev['data']));frames.append({'file':name,'at':ev.get('metadata',{}).get('timestamp',time.time())})
    cdp.send('Page.screencastFrameAck',{'sessionId':ev['sessionId']})
   cdp.on('Page.screencastFrame',capture);cdp.send('Page.startScreencast',{'format':'jpeg','quality':65,'maxWidth':960,'maxHeight':600,'everyNthFrame':4})
   host.locator('.wv6b-council[data-viewer=host]').wait_for();pages[1].locator('.wv6b-council[data-viewer=player]').wait_for()
   assert host.locator('#wv6b-control .wv4-confirm').count()==1
   assert pages[1].locator('#wv6b-control .wv4-confirm').count()==0
   for p in pages:
    assert p.locator('.ingame-backdrop-svg').count()==0
    assert p.locator('.arena-seat').count()==4
    assert p.locator('.arena-seat-avatar').evaluate_all("els=>els.every(e=>e.getAttribute('src')==='assets/anonymous-player.svg')")
    assert p.locator('#wv6b-identity .hud-slot.active-role').count()==1
   host.screenshot(path=str(shots/'moderator-night.png'));pages[1].screenshot(path=str(shots/'player-night.png'))
   # Theme and responsive checks use the real live DOM; no state fixture or simulated roles.
   themes=host.evaluate('THEME_OPTIONS.map(x=>x[0])');assert len(themes)==16
   audit=[]
   for theme in themes:
    host.evaluate('(t)=>document.body.dataset.theme=t',theme)
    for width,height in [(1440,900),(390,844)]:
     host.set_viewport_size({'width':width,'height':height})
     data=host.evaluate("""()=>{const stage=document.querySelector('.wv6b-council'),ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true});function rgba(color){ctx.clearRect(0,0,1,1);ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];}function lum(rgb){return rgb.slice(0,3).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);}const pairs=['.wv2-role','.wv2-council','.wv-match-side','.phase-sky-banner','#wv-feedback'].map(sel=>{const e=stage.querySelector(sel),s=getComputedStyle(e),fg=rgba(s.color),bg=rgba(s.backgroundColor),a=lum(fg),b=lum(bg);return {sel,opacity:bg[3],contrast:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};});return {width:stage.clientWidth,scroll:stage.scrollWidth,seatCount:stage.querySelectorAll('.arena-seat').length,action:!!stage.querySelector('#wv6b-action'),host:!!stage.querySelector('#wv6b-control .wv4-confirm'),stageOpacity:rgba(getComputedStyle(stage).backgroundColor)[3],pairs}}""")
     assert data['scroll']<=data['width']+2,(theme,width,data)
     assert data['seatCount']==4 and data['action'] and data['host'],data
     assert data['stageOpacity']==255 and all(x['opacity']==255 and x['contrast']>=4.5 for x in data['pairs']),(theme,width,data)
     audit.append({'theme':theme,'viewport':[width,height],**data})
     if width==1440:host.screenshot(path=str(shots/('theme-'+theme+'.png')))
     if theme=='moon' and width==390:
      host.screenshot(path=str(shots/'moderator-mobile-top.png'))
      host.locator('.wv6b-jump button',has_text='Điều phối').click();assert host.locator('#wv6b-control').evaluate('(e)=>e.getBoundingClientRect().top>=0 && e.getBoundingClientRect().top<innerHeight');host.screenshot(path=str(shots/'moderator-mobile-control.png'));host.evaluate("document.querySelector('.wv6b-council').scrollTop=0")
   import json
   (shots/'layout-audit.json').write_text(json.dumps(audit,indent=2))
   host.set_viewport_size({'width':1440,'height':900});host.evaluate("document.body.dataset.theme='moon';document.querySelector('.wv6b-council').scrollTop=0")
   pages[1].set_viewport_size({'width':390,'height':844});pages[1].locator('.wv6b-jump button',has_text='Hành động').click();pages[1].screenshot(path=str(shots/'player-mobile-action.png'));pages[1].set_viewport_size({'width':1440,'height':900});pages[1].evaluate("document.querySelector('.wv6b-council').scrollTop=0")
   print('E2E_STAGE layouts-16-themes-32-viewports',flush=True)
   pages[1].locator('#wv-fate-open').click();pages[1].locator('#wv-fate').wait_for();pages[1].screenshot(path=str(shots/'wheel.png'));pages[1].evaluate('WolvesFate.close()');pages[1].get_by_role('button',name='Nhân vật trong ván',exact=True).click();pages[1].locator('#wv2-dialog .wv2-codex-row').first.wait_for();pages[1].screenshot(path=str(shots/'match-codex.png'));pages[1].locator('#wv2-dialog button').click()
   def action(p,t,second=None):
    target=t.evaluate('WolvesLive.profile.id');p.wait_for_function('!WolvesLive.working');p.evaluate('(id)=>WolvesLive.chooseTarget(11000+WolvesLive.localSeatToId.indexOf(id))',target)
    if second:p.locator('#wv-second-target').select_option(second.evaluate('WolvesLive.profile.id'))
    before=p.evaluate('WolvesLive.feedback.size');p.locator('#wv-skill-submit').click();p.wait_for_function(f'!WolvesLive.working&&WolvesLive.feedback.size>{before}')
   def advance(phase):
    host.wait_for_function('!WolvesLive.working');be.confirm_remaining_night(pages,host);host.get_by_role('button',name='Kết thúc lượt đêm',exact=True).click()
    for p in pages:p.wait_for_function(f'WolvesLive.game.phase==="{phase}"',timeout=18000)
   def vote(target=None,voter=None):
    host.wait_for_function('!WolvesLive.working');host.get_by_role('button',name='Mở lượt ghi nhận phiếu').click()
    if target:
     voter.wait_for_function('WolvesLive.game.phase==="DAY_VOTE_COLLECT" && !WolvesLive.working');tid=target.evaluate('WolvesLive.profile.id');voter.evaluate('(id)=>WolvesLive.chooseTarget(11000+WolvesLive.localSeatToId.indexOf(id))',tid);voter.get_by_role('button',name='Gửi / đổi phiếu').click();voter.wait_for_function('(id)=>!WolvesLive.working&&WolvesLive.game.voting.ownBallot?.targetId===id',arg=tid)
    host.wait_for_function('!WolvesLive.working');host.wait_for_function('WolvesLive.game.phase==="DAY_VOTE_COLLECT"');host.locator('#wv6b-action #wv6b-vote-controls').wait_for();host.screenshot(path=str(shots/('voting-'+str(host.evaluate('WolvesLive.game.round'))+'.png')));host.get_by_role('button',name='Khóa phiếu và xét kết quả').click()
   action(b,a,g);action(g,a);action(a,k);action(k,a);g.screenshot(path=str(shots/'normal-guard-action.png'))
   host.wait_for_function('WolvesLive.game.hostProgress?.allReceived===true');host.wait_for_function('__readyNotes.join(",").includes("523,659,784")');assert 'TẤT CẢ ĐÃ XÁC NHẬN' in host.locator('.wv4-flow-banner').inner_text();host.screenshot(path=str(shots/'ready-audio.png'));print('E2E_STAGE actual-ready-cue',host.evaluate('__readyNotes'),flush=True);advance('DAY_DISCUSS')
   host.screenshot(path=str(shots/'moderator-day.png'));pages[1].screenshot(path=str(shots/'player-day.png'));a.locator('#wv-chat-input').fill('Chào hội đồng');a.locator('#wv-chat-submit').click();b.locator('#wv-in-match-chat .wv-chat-history').get_by_text('Chào hội đồng',exact=False).wait_for();b.locator('.wv6b-jump button',has_text='Chat').click();b.screenshot(path=str(shots/'day-chat.png'));b.locator('#wv-in-match-chat .wv-chat-history [data-player-profile]').last.click();b.locator('.wv6c-public-hero').wait_for();b.screenshot(path=str(shots/'profile-from-chat.png'));b.get_by_role('button',name='Đóng hồ sơ').click();b.evaluate("document.querySelector('.wv6b-council').scrollTop=0");assert a.evaluate('WolvesLive.game.players.find(x=>x.self).self.life==="ALIVE"');assert not b.evaluate('WolvesLive.events.some(e=>e.eventType==="S15_SCALE_BELL_OBSERVED")')
   a.wait_for_function('WolvesLive.events.some(e=>e.eventType==="SEER_AURA_OBSERVED")');assert not k.evaluate('WolvesLive.events.some(e=>e.eventType==="SEER_AURA_OBSERVED")');b.screenshot(path=str(shots/'normal-guard-no-bell.png'))
   print('E2E_STAGE guard-prevention',flush=True);vote()
   for p in pages:p.wait_for_function('WolvesLive.game.phase==="NIGHT_COLLECT"')
   action(k,a);advance('DAY_DISCUSS');a.wait_for_function('WolvesLive.game.players.find(x=>x.self).self.life==="DEAD_FINAL"');b.wait_for_function('WolvesLive.events.some(e=>e.eventType==="S15_SCALE_BELL_OBSERVED"&&e.payload.roleName==="Bảo Vệ")');assert not g.evaluate('WolvesLive.events.some(e=>e.eventType==="S15_SCALE_BELL_OBSERVED")');b.screenshot(path=str(shots/'normal-bell-private.png'));b.get_by_role('button',name='Nhật ký',exact=True).click();b.locator('#wv2-dialog').get_by_text('Diễn biến được phép xem').wait_for();b.screenshot(path=str(shots/'journal.png'));b.locator('#wv2-dialog [data-player-profile]').first.click();b.locator('.wv6c-public-hero').wait_for();b.screenshot(path=str(shots/'profile-from-journal.png'));b.get_by_role('button',name='Đóng hồ sơ').click();b.locator('#wv2-dialog button').first.click()
   a.screenshot(path=str(shots/'eliminated-player.png'));assert a.locator('.arena-seat.wv-eliminated-seat').count()==1;print('E2E_STAGE bell-real-death',flush=True);vote(k,g)
   for p in pages:
    p.wait_for_function('WolvesLive.game.completed===true',timeout=18000);assert set(p.evaluate('WolvesLive.game.winnerIds'))=={q.evaluate('WolvesLive.profile.id') for q in [a,g,b]};assert p.evaluate('async()=>(await WolvesLive.request(`/api/games/${WolvesLive.gameId}/replay`)).replay.verified')
   g.screenshot(path=str(shots/'normal-endgame.png'));g.locator('#wv51-endgame [data-player-profile]').first.click();g.locator('.wv6c-public-hero').wait_for();g.screenshot(path=str(shots/'profile-from-endgame.png'));g.get_by_role('button',name='Đóng hồ sơ').click();cdp.send('Page.stopScreencast');(shots/'video-frames.json').write_text(json.dumps(frames));b.evaluate('WolvesLive.disconnect();WolvesLive.connect()');b.wait_for_function('WolvesLive.connectionState==="online" && WolvesLive.game.completed');assert not be.LOGS,be.LOGS
   print('IMMERSIVE06_B_BROWSER_PASS',flush=True)
  finally:
   for p in pages:
    try:p.evaluate('WolvesLive.disconnect()')
    except Exception:pass
   for c in contexts:be.close_context(c)
   browser.close();be.bridge.shutdown()
if __name__=='__main__':run()
