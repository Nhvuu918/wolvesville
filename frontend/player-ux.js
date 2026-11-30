/** Wolvesville player-facing wording. No rule computation or fabricated result. */
(() => {
  'use strict';
  const messages = Object.freeze({
    INVALID_CREDENTIALS:'Tên đăng nhập hoặc mật khẩu không đúng.',
    BAD_CREDENTIALS:'Tên đăng nhập hoặc mật khẩu không đúng.',
    AUTH_FAILED:'Tên đăng nhập hoặc mật khẩu không đúng.',
    UNAUTHENTICATED:'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
    UNAUTHORIZED:'Bạn cần đăng nhập lại để tiếp tục.',
    FORBIDDEN:'Bạn không có quyền thực hiện thao tác này.',
    NOT_MEMBER:'Bạn chưa tham gia phòng này.',
    NOT_HOST:'Chỉ chủ phòng được thực hiện thao tác này.',
    ROOM_FULL:'Phòng đã đủ người. Hãy chọn phòng khác.',
    ROOM_NOT_COMPLETED:'Chỉ có thể đóng phòng sau khi ván đã kết thúc.',
    SESSION_CHANGED:'Phiên đăng nhập đã thay đổi.',
    ROOM_LOCKED:'Phòng đã khóa, bạn không thể tham gia lúc này.',
    ALREADY_JOINED:'Bạn đã tham gia phòng.',
    NOT_FOUND:'Không tìm thấy dữ liệu. Hãy thử làm mới.',
    REVISION_MISMATCH:'Trạng thái trận đã thay đổi. Vui lòng thử lại.',
    STALE_REVISION:'Trạng thái trận đã thay đổi. Vui lòng thử lại.',
    RULE_UNRESOLVED:'Hành động này hiện chưa được hỗ trợ.',
    PENDING_ACTIONS:'Vẫn còn hành động đang chờ xử lý. Hãy xử lý lượt trước khi khóa phiếu.',
    RULE_CONFLICT:'Hành động này hiện chưa được hỗ trợ.',
    WRONG_PHASE:'Chưa đến thời điểm sử dụng hành động này.',
    OUT_OF_PHASE:'Chưa đến lượt thực hiện hành động này.',
    PHASE_CLOSED:'Lượt hành động đã kết thúc.',
    REVISION_CONFLICT:'Trạng thái trận đã thay đổi. Vui lòng thử lại.',
    IDEMPOTENCY_CONFLICT:'Hành động đã được gửi trước đó. Hãy làm mới trạng thái.',
    TARGET_INVALID:'Không thể chọn người chơi này làm mục tiêu.',
    SKILL_LOCKED:'Kỹ năng này đang bị khóa.',
    RESOURCE_INSUFFICIENT:'Bạn không đủ lượt sử dụng kỹ năng.',
    NO_GAME:'Bạn chưa vào ván chơi. Hãy chọn một phòng trước.',
    NO_ROLE_CHANGE:'Không thể tự đổi nhân vật trong trận.',
    NO_PHASE_CHANGE:'Vui lòng chờ lượt chơi được chuyển tự động.',
    INVALID_ROOM_INPUT:'Hãy nhập tên phòng và sức chứa từ 1 đến 100.',
    INTERNAL_ERROR:'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.',
    RATE_LIMITED:'Bạn thao tác quá nhanh. Vui lòng thử lại sau.',
    INVALID_SESSION:'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
    DEMO_EXPIRED:'Phiên trải nghiệm đã hết hạn. Bạn có thể bắt đầu trải nghiệm mới.',
    DISCONNECTED:'Đã mất kết nối với làng. Hãy đợi một chút rồi thử lại.',
    UNKNOWN_SKILL:'Kỹ năng này hiện chưa được hỗ trợ.',
    SKILL_NOT_ALLOWED:'Nhân vật hiện không thể dùng kỹ năng này.',
    NOT_AUTHORIZED:'Bạn không có quyền thực hiện thao tác này.',
    GAME_UNAVAILABLE:'Ván chơi hiện không khả dụng.',
    ALREADY_STARTED:'Ván chơi đã bắt đầu.',
    CONFIGURATION_INVALID:'Cấu hình phòng chưa hợp lệ để bắt đầu.',
    ROOM_NOT_READY:'Mọi người phải xác nhận sẵn sàng trước khi bắt đầu.',
    ROOM_OFFLINE:'Tất cả người chơi cần kết nối trước khi bắt đầu.',
    ROOM_NOT_CONFIGURED:'Chủ phòng cần khóa danh sách và chọn bộ vai.',
    INVALID_ROLES:'Bộ vai chưa được hỗ trợ trong cấu hình phòng này.',
    HOST_ONLINE:'Chủ phòng hiện tại vẫn đang kết nối.',
    ROOM_NOT_LOCKED:'Chủ phòng cần khóa phòng trước khi bắt đầu.',
    INVALID_AUTH:'Tên đăng nhập hoặc mật khẩu không đúng.',
    ACCOUNT_EXISTS:'Tên đăng nhập đã được sử dụng.',
    USERNAME_TAKEN:'Tên đăng nhập đã được sử dụng.',
    INVALID_USERNAME:'Tên đăng nhập không hợp lệ.',
    INVALID_PASSWORD:'Mật khẩu chưa đáp ứng yêu cầu.',
    HTTP_429:'Bạn thao tác quá nhanh. Vui lòng thử lại sau.',
    HTTP_503:'Máy chủ đang bảo trì. Vui lòng thử lại sau.',
    INVALID_TARGET:'Không thể chọn người chơi này làm mục tiêu.',
    DEMO_DISABLED:'Máy chủ chưa bật chế độ trải nghiệm.',
    DEMO_RATE_LIMITED:'Quá nhiều lượt truy cập thử. Vui lòng thử lại sau.',
    DEMO_FORBIDDEN_ORIGIN:'Không thể tạo phiên trải nghiệm từ địa chỉ này.',
    NETWORK_ERROR:'Không thể kết nối máy chủ. Hãy kiểm tra mạng và thử lại.',
    TIMEOUT:'Máy chủ phản hồi chậm. Hãy làm mới trạng thái trước khi thử lại.',
    HTTP_409:'Trạng thái đã thay đổi. Hãy làm mới và thử lại.',
    HTTP_401:'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
    HTTP_403:'Bạn không có quyền thực hiện thao tác này.',
    HTTP_500:'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.'
  });
  const phaseLabels=Object.freeze({
    ROOM_READY:'Chờ bắt đầu',GAME_PREPARING:'Đang chuẩn bị',ROLE_ASSIGNED:'Đã nhận vai',
    NIGHT_COLLECT:'Đêm · Chọn hành động', NIGHT_RESOLVE:'Đêm · Đang phân giải', WITCH_WINDOW:'Đêm · Lượt Phù Thủy',
    DAY_DISCUSS:'Ngày · Thảo luận', DAY_VOTE_COLLECT:'Ngày · Ghi nhận phiếu', DAY_RESOLVE:'Ngày · Đang chờ quy tắc kiểm phiếu',
    DAY_DISCUSSION:'Ngày · Thảo luận',DAY_VOTE:'Ngày · Bỏ phiếu',
    GAME_COMPLETED:'Ván đấu đã kết thúc', COMPLETED:'Ván đấu đã kết thúc'
  });
  const roomLabels=Object.freeze({WAITING:'Đang mở',LOCKED:'Đã khóa',IN_GAME:'Đang chơi',COMPLETED:'Đã kết thúc',CLOSED:'Đã đóng'});
  const actionLabels=Object.freeze({SUBMITTED:'Đang gửi hành động…',ACCEPTED:'Đã nhận hành động',
    PENDING_RESOLUTION:'Đang chờ kết quả',RESOLVED:'Đã xử lý',CANCELLED:'Đã hủy',
    REJECTED:'Không thể thực hiện',RULE_UNRESOLVED:'Chưa hỗ trợ'});
  function errorMessage(error){
    const code=typeof error==='string'?error:error?.code;
    if(code&&Object.hasOwn(messages,code))return messages[code];
    return 'Không thể hoàn tất thao tác. Hãy kiểm tra trạng thái và thử lại.';
  }
  window.WolvesPlayerUX=Object.freeze({errorMessage,
    roomStatus:s=>roomLabels[s]||'Chưa rõ trạng thái',
    phase:s=>phaseLabels[s]||'Đang cập nhật',
    actionStatus:s=>actionLabels[s]||'Đang cập nhật',
    supportedPage:new Set(['rooms','ingame','roles','profile','settings'])
  });
})();

/** v1.7.35: adapted from Sprint07 Event-to-Animation contract.
 * Presentation only. No gameplay calculation; receive authorized snapshots and
 * events already filtered by server. Hydration/reconnect never plays old events.
 */
(() => {
  'use strict';
  const eventLabels=Object.freeze({ROLE_OBSERVED:'Có kết quả điều tra riêng',SEER_AURA_OBSERVED:'Có kết quả hào quang riêng',VOTING_CANCELLED:'Lượt biểu quyết đã bị hủy',PLAYER_ELIMINATED:'Hội đồng đã ghi nhận một người bị loại',PLAYER_REVIVED:'Một người chơi đã hồi sinh'});
  function describeTransition(previous,next,viewerId){
    if(!next?.gameId)return null;
    if(previous?.gameId!==next.gameId){return next.players?.some(p=>p.playerId===viewerId&&p.self)?{kind:'role',text:'Bạn đã nhận vai — xem thẻ riêng của bạn'}:null;}
    if(next.completed&&!previous.completed)return {kind:'end',text:'Ván đấu đã kết thúc — kết quả từ máy chủ'};
    if(previous.phase!==next.phase||previous.round!==next.round){
      if(next.phase==='DAY_VOTE_COLLECT')return {kind:'vote',text:'Hội đồng mở lượt biểu quyết'};
      if(next.phase==='DAY_DISCUSS')return {kind:'day',text:`Bình minh · Ngày ${next.round}`};
      if(next.phase==='NIGHT_COLLECT')return {kind:'night',text:`Màn đêm · Đêm ${next.round}`};
    }
    return null;
  }
  let motion=false;try{motion=localStorage.getItem('wv_visual_reduce')==='1';}catch{}
  const reduced=()=>motion||!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  function setReduced(value){motion=!!value;document.body?.classList.toggle('wv-visual-reduced',motion);try{localStorage.setItem('wv_visual_reduce',motion?'1':'0');}catch{}}
  function cue(kind){
    // Use existing sound preferences and only an already user-unlocked audio context.
    try{if(typeof audioCtx==='undefined'||audioCtx?.state!=='running'||!state.sfxVolume)return;
      const now=audioCtx.currentTime,osc=audioCtx.createOscillator(),gain=audioCtx.createGain();osc.type='sine';osc.frequency.setValueAtTime(kind==='ready'?659:kind==='end'?523:kind==='night'?220:392,now);gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,state.sfxVolume/100*.035),now+.025);gain.gain.exponentialRampToValueAtTime(.0001,now+.25);osc.connect(gain);gain.connect(audioCtx.destination);osc.start(now);osc.stop(now+.26);
    }catch{/* unavailable sound cannot change state */}
  }
  let timer=0,lastGame=null;const seen=new Set();
  function clear(){clearTimeout(timer);document.getElementById('wv-visual-toast')?.remove();}
  function show(kind,text){clear();const el=document.createElement('div');el.id='wv-visual-toast';el.className='wv-visual-toast';el.setAttribute('role','status');el.dataset.kind=kind;el.textContent=text;if(reduced())el.classList.add('wv-visual-no-motion');document.body.append(el);cue(kind);timer=setTimeout(()=>el.remove(),2400);}
  function snapshot(previous,next,viewerId,animate){if(lastGame!==next?.gameId){lastGame=next?.gameId;seen.clear();clear();}if(!animate){clear();return;}const item=describeTransition(previous,next,viewerId);if(item)show(item.kind,item.text);}
  function events(gameId,previous,all,animate){if(gameId!==lastGame)return;const old=new Set(previous.map(e=>e.eventId));let latest=null;for(const e of all){if(!e.eventId||seen.has(e.eventId))continue;seen.add(e.eventId);if(animate&&previous.length&&!old.has(e.eventId)&&Object.hasOwn(eventLabels,e.eventType))latest=e;}if(latest)show('event',eventLabels[latest.eventType]);}
  if(typeof document!=='undefined')document.addEventListener('DOMContentLoaded',()=>setReduced(motion),{once:true});
  window.WolvesVisual=Object.freeze({describeTransition,eventLabels,snapshot,events,clear,reduced,setReduced,cue});
})();

/** IMMERSIVE-06D: presentation of authorized live transitions only. No rules,
 * no new network calls, no changes to the action/seat DOM. */
(() => {
  'use strict';
  const palettes=Object.freeze({
    role:['✦','THÂN PHẬN',''],night:['☾','MÀN ĐÊM',''],day:['☀','BÌNH MINH',''],vote:['⚖','BIỂU QUYẾT',''],
    death:['†','TIN TỪ HỘI ĐỒNG',''],revival:['✦','SỰ SỐNG TRỞ LẠI',''],accepted:['✓','ĐÃ TIẾP NHẬN',''],
    result:['✧','KẾT QUẢ RIÊNG',''],verdict:['⚖','KẾT QUẢ BIỂU QUYẾT',''],receipt:['✦','ĐIỀU PHỐI',''],ready:['✓','TẤT CẢ ĐÃ XÁC NHẬN',''],
    victory:['♛','CHIẾN THẮNG',''],defeat:['☾','THẤT BẠI',''],end:['✦','KẾT THÚC','']
  });
  const tones=Object.freeze({click:[520],role:[330,440,660],night:[247,185,147],day:[330,440,554],vote:[330,330],death:[196,147,98],revival:[294,440,587,740],accepted:[440,660],receipt:[392,588],ready:[523,659,784],result:[440,554],verdict:[294,220],victory:[392,523,659,784],defeat:[330,247,165],end:[330,440]});
  function transitions(previous,next,viewerId,names={}){
    if(!next?.gameId)return [];
    const changed=previous?.gameId!==next.gameId;
    const out=[];const add=(kind,text,detail,tag)=>out.push({kind,text,detail,key:`${next.gameId}:${next.revision}:${tag||kind}`});
    if(changed){if(next.players?.some(p=>p.playerId===viewerId&&p.self)&&!next.completed)add('role','Bạn đã nhận vai','Xem thẻ nhân vật riêng của bạn.');return out;}
    const prior=new Map((previous.players||[]).map(p=>[p.playerId,p]));
    for(const p of next.players||[]){const old=prior.get(p.playerId);if(!old)continue;
      const name=String(names[p.playerId]||'Một người chơi');const own=p.playerId===viewerId;
      // Do not derive public status from life, death provenance or hidden effects.
      if(old.publicReportedDead===false&&p.publicReportedDead===true)add('death',own?'Bạn được công bố đã bị loại':`${name} được công bố đã bị loại`,'Trạng thái công khai từ máy chủ. Quyền hành động theo bảng kỹ năng hiện tại.',`death:${p.playerId}`);
      else if(old.publicReportedDead===true&&p.publicReportedDead===false)add('revival',own?'Bạn đã trở lại hội đồng':`${name} đã trở lại hội đồng`,'Máy chủ đã cập nhật trạng thái công khai.',`revival:${p.playerId}`);
    }
    if(next.completed&&!previous.completed)return out; // existing authoritative fullscreen result owns its cue
    if(previous.phase!==next.phase||previous.round!==next.round){
      if(next.phase==='NIGHT_COLLECT')add('night',`Đêm ${next.round} · Màn đêm buông xuống`,'Kiểm tra kỹ năng và quyền hành động của bạn.');
      if(next.phase==='DAY_DISCUSS')add('day',`Ngày ${next.round} · Bình minh`,'Hội đồng bước vào lượt thảo luận.');
      if(next.phase==='DAY_VOTE_COLLECT')add('vote',`Ngày ${next.round} · Mở biểu quyết`,'Chọn mục tiêu và xác nhận phiếu nếu bạn có quyền.');
      if(next.phase==='WITCH_WINDOW')add('night','Lượt xử lý ban đêm tiếp tục','Chờ máy chủ hoàn tất lượt hiện tại.');
    }
    return out;
  }
  function voteText(event){const outcome=event?.payload?.outcome;
    if(event?.eventType==='VOTING_CANCELLED'||outcome==='CANCELLED_NO_ELIMINATION')return 'Lượt biểu quyết đã bị hủy';
    if(outcome==='HANGING_COMPLETED')return 'Hội đồng đã xác nhận kết quả treo';
    if(typeof outcome==='string'&&(/^(NO_HANGING|TIE|ZERO)/.test(outcome)))return 'Không có quyết định treo trong lượt này';
    return 'Máy chủ đã công bố kết quả biểu quyết';
  }
  let game=null,account=null,seq=0,activeSound=null,activePriority=0,clickAt=0,rememberedVolume=65,volumeAccount=null;
  const priorityOf=kind=>['victory','defeat','end'].includes(kind)?4:['death','revival'].includes(kind)?3:['receipt','ready'].includes(kind)?2:kind==='click'?0:1;
  const seen=new Set(),timers=new Map();
  const remember=key=>{if(seen.has(key))return false;seen.add(key);if(seen.size>512)seen.delete(seen.values().next().value);return true;};
  function stopSound(){if(!activeSound)return;for(const [osc,gain] of activeSound){try{gain.gain.cancelScheduledValues(audioCtx.currentTime);gain.gain.setValueAtTime(0,audioCtx.currentTime);osc.stop();}catch{}}activeSound=null;activePriority=0;}
  function sound(kind,gesture=false){
    try{if(document.hidden||typeof state==='undefined'||!(state.sfxVolume>0))return false;
      if(gesture&&typeof ensureAudioCtx==='function')ensureAudioCtx();
      if(typeof audioCtx==='undefined'||audioCtx?.state!=='running'||!tones[kind])return false;
      const priority=priorityOf(kind);if(activeSound&&(kind==='click'||activePriority>priority))return false;stopSound();const now=audioCtx.currentTime,notes=tones[kind],voices=[];activeSound=voices;activePriority=priority;
      for(const [i,f] of notes.entries()){const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();const t=now+i*.105,duration=kind==='click'?.055:.20;osc.type=kind==='death'||kind==='defeat'?'triangle':'sine';osc.frequency.setValueAtTime(f,t);gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,state.sfxVolume/100*(kind==='click'?.018:.044)),t+.012);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);osc.connect(gain);gain.connect(audioCtx.destination);voices.push([osc,gain]);osc.onended=()=>{osc.disconnect();gain.disconnect();if(i===notes.length-1&&activeSound===voices){activeSound=null;activePriority=0;}};osc.start(t);osc.stop(t+duration+.005);}
      return true;
    }catch{stopSound();return false;}
  }
  function remove(el){if(!el)return;clearTimeout(timers.get(el));timers.delete(el);el.remove();const rail=document.getElementById('wv6d-notices');if(rail&&!rail.children.length)rail.remove();}
  function clear(){for(const el of [...timers.keys()])remove(el);document.getElementById('wv6d-notices')?.remove();stopSound();}
  function reset(){clear();seen.clear();game=null;account=null;}
  function scope(gid,uid){if(game!==gid||account!==uid){reset();game=gid;account=uid;}}
  function publish(kind,text,detail,key,{audio=true}={}){
    if(!palettes[kind]||!remember(key)||document.hidden||typeof page==='undefined'||page!=='ingame')return false;
    let rail=document.getElementById('wv6d-notices');if(!rail){rail=document.createElement('aside');rail.id='wv6d-notices';rail.setAttribute('aria-label','Diễn biến trực tiếp');rail.setAttribute('aria-live','polite');rail.setAttribute('aria-relevant','additions');document.body.append(rail);}
    // One bounded rail; no animation loop and no layout changes to the game board.
    if(rail.children.length>=5){const ordinary=[...rail.children].find(e=>!['death','revival'].includes(e.dataset.kind));remove(ordinary||rail.firstElementChild);}
    const item=document.createElement('article');item.className='wv6d-event';item.dataset.kind=kind;item.dataset.notice=String(++seq);
    const icon=document.createElement('span');icon.className='wv6d-event-icon';icon.setAttribute('aria-hidden','true');icon.textContent=palettes[kind][0];
    const copy=document.createElement('div');const label=document.createElement('small');label.textContent=palettes[kind][1];const title=document.createElement('strong');title.textContent=text;const body=document.createElement('p');body.textContent=detail||'';copy.append(label,title,body);
    const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','Đóng thông báo');close.onclick=()=>remove(item);item.append(icon,copy,close);if(['death','revival'].includes(kind))rail.prepend(item);else rail.append(item);
    timers.set(item,setTimeout(()=>remove(item),['death','revival'].includes(kind)?16000:9000));if(audio)sound(kind);return true;
  }
  function snapshot(previous,next,viewerId,animate,names){scope(next?.gameId,viewerId);if(!animate){clear();return;}
    const list=transitions(previous,next,viewerId,names);for(const item of list)publish(item.kind,item.text,item.detail,item.key,{audio:false});
    const priority=list.find(x=>x.kind==='death')||list.find(x=>x.kind==='revival')||list.at(-1);if(priority&&!next.completed&&typeof page!=='undefined'&&page==='ingame')sound(priority.kind);
  }
  function events(gid,previous,all,animate){if(gid!==game)return;const old=new Set(previous.map(e=>e.eventId));
    for(const e of all){if(!e?.eventId||old.has(e.eventId))continue;const key=`event:${gid}:${e.eventId}`;
      if(!animate||!previous.length){remember(key);continue;}
      // The server-filtered stream is used only for vote outcomes. Do not copy payload text,
      // technical IDs, sources, targets or hidden life information into this notification.
      if(['VOTING_CANCELLED','OFFICIAL_VOTE_RESULT','VOTE_OUTCOME_CONFIRMED'].includes(e.eventType)){
        const round=e.payload?.round;if(!Number.isInteger(round)){remember(key);continue;}
        if(remember(key))publish('verdict',voteText(e),'Kết quả đã được máy chủ xác nhận.',`${gid}:vote-result:${round}`);
      }
    }
  }
  function feedback(gid,item,old,animate){if(gid!==game||!animate||!item?.actionId||!old||old.resolutionStatus===item.resolutionStatus)return;
    if(item.resolutionStatus==='RESOLVED')publish('result','Kỹ năng đã được xử lý','Xem Trung tâm kết quả để đọc thông tin riêng của bạn.',`${gid}:resolved:${item.actionId}`);
  }
  function mount(root,uid){if(!root||typeof state==='undefined')return;
    if(volumeAccount!==uid){volumeAccount=uid;rememberedVolume=65;}
    const b=document.createElement('button');b.type='button';b.id='wv6d-mute';b.className='btn-secondary';
    const paint=()=>{const on=state.sfxVolume>0;b.textContent=on?'♫ SFX: Bật':'♫ SFX: Tắt';b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',on?'Tắt hiệu ứng âm thanh':'Bật hiệu ứng âm thanh');};paint();
    b.onclick=()=>{if(state.sfxVolume>0){rememberedVolume=state.sfxVolume;state.sfxVolume=0;stopSound();}else{state.sfxVolume=rememberedVolume;sound('click',true);}paint();try{save();window.WolvesWorkspace?.savePreferences();}catch{}};root.append(b);
  }
  if(typeof document!=='undefined'){
    document.addEventListener('click',e=>{if(typeof page==='undefined'||page!=='ingame'||!e.isTrusted||!e.target?.closest?.('.wv6b-council button,.wv6b-council .arena-seat'))return;if(e.target.closest('button:disabled,#wv6d-mute'))return;const now=performance.now();if(now-clickAt<75)return;clickAt=now;sound('click',true);},true);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
    document.addEventListener('input',e=>{if(e.target?.id==='sfxVolRange'&&Number(e.target.value)===0)stopSound();});
  }
  window.WolvesImmersion=Object.freeze({transitions,voteText,snapshot,events,feedback,publish,sound,clear,reset,mount});
})();
