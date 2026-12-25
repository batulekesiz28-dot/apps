/* Toplantı — birlikte izle (Watch). Herkes aynı videoyu kendi cihazında oynatır; oynat / duraklat / sar veri kanalından herkese gider.
   Eşitlenen: YouTube (IFrame API; 2026-12-25'dan beri www.youtube.com — nocookie hesabı görmüyordu, Premium'lu da reklam izliyordu), doğrudan video dosyası (<video>: mp4/webm/mov/m4v/ogg).
   Twitch canlı yayını: gömülür (canlı olduğu için zaten herkes aynı anda izler).
   Diğer siteler (Netflix, Disney+, herhangi bir sayfa): başka sitenin oynatıcısı tarayıcı kuralları gereği eşitlenemez → “sekmeyi sesli paylaş”
   (sayfa yeni sekmede açılır, o sekme 60 kare/sn + sesiyle paylaşılır; DRM'li siteler paylaşımda siyah görünebilir).
   Mesajlar {t:'w',a:'load'|'play'|'pause'|'seek'|'hb'|'stop',…}. Son dokunan “önder” olur, 4 sn'de bir konumunu yollar; 1,2 sn'den fazla kayan düzelir.
   Herkese müzik (2026-12-10): aynı eşitleme, `au` işaretli → sahnede kutucuk yok, altta küçük müzik çubuğu `.wt-mu` (kapak, ad, ⏯, ses, bitir).
   YouTube / YouTube Music bağlantısı ya da mp3/m4a/ogg/wav/flac/opus dosyası. Ses seviyesi herkesin kendi cihazında (`toplanti:muvol`).
   Reklam beklemesi (2026-12-25, kullanıcı: “youtube'un reklamları araya girebiliyor”): YouTube reklamı bildirmez → “oynuyor olmalı ama konum ilerlemiyor” ölçülür
   (reklam ya da yavaş internet, `adBak`). İlerlemeyen {a:'ad',on} yollar, öbürleri `hold`a yazıp sessizce durur; ilerleyince hep birlikte sürer. En çok ADMAX bekler,
   “Beklemeden devam et” {a:'adx'}. Eski sürümler bu mesajları yok sayar. ST.on = herkesin istediği durum (oynuyor mu), ST.held = bekleme yüzünden durdum.
   Global const; ana betikteki P, TL, C, me, toast, esc, ic, $, RM, paintStage, paintAll, shareStart, S çalışırken kullanılır. */
const Watch=(()=>{
  const ST={v:null,el:null,yt:null,vid:null,lead:'',mute:0,last:0,poll:0,hb:0,ready:false,want:null,on:false,ad:false,held:false,hold:new Map(),skip:new Set()};
  const ADMAX=9e4,bekle=()=>ST.hold.size>0;
  const sendAll=m=>{const s=JSON.stringify({t:'w',...m});P.forEach(p=>{try{if(p.dc.readyState==='open')p.dc.send(s)}catch{}})};
  const sendTo=(p,m)=>{try{if(p.dc.readyState==='open')p.dc.send(JSON.stringify({t:'w',...m}))}catch{}};
  /* bağlantıyı tanı */
  function parse(raw){let s=String(raw||'').trim();if(!s)return null;if(!/^https?:\/\//i.test(s)&&/^[\w-]+\.[\w.-]+\//.test(s))s='https://'+s;let u;try{u=new URL(s)}catch{return null}
    const h=u.hostname.replace(/^(www|m|music)\./,''),t=x=>{if(!x)return 0;const m=String(x).match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);return m?(+m[1]||0)*3600+(+m[2]||0)*60+(+m[3]||0):parseInt(x)||0};
    if(h==='youtu.be'){const id=u.pathname.slice(1,12);if(/^[\w-]{11}$/.test(id))return{k:'yt',id,s:t(u.searchParams.get('t')),u:s}}
    if(/(^|\.)youtube(-nocookie)?\.com$/.test(h)){const id=u.searchParams.get('v')||(u.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]{11})/)||[])[1];if(id&&/^[\w-]{11}$/.test(id))return{k:'yt',id,s:t(u.searchParams.get('t')||u.searchParams.get('start')),u:s}}
    if(h==='twitch.tv'){const ch=u.pathname.split('/')[1];if(ch&&/^\w{2,25}$/.test(ch)&&!['videos','directory','p'].includes(ch))return{k:'tw',id:ch.toLowerCase(),u:s}}
    if(/\.(mp3|m4a|aac|wav|flac|opus|oga)$/i.test(u.pathname))return{k:'aud',id:u.href,u:u.href};
    if(/\.(mp4|webm|m4v|mov|ogv|ogg)$/i.test(u.pathname))return{k:'vid',id:u.href,u:u.href};
    return{k:'site',u:u.href,h}}
  /* oynatıcı (kutucuğun içine yerleşir; kutucuk taşınınca moveBefore ile yeniden yüklenmez) */
  function build(v){const el=document.createElement('div');el.className='wt-p';
    if(v.k==='yt'){el.innerHTML='<div class="wt-yt"></div>';ytApi().then(()=>{if(ST.v!==v)return;ST.yt=new YT.Player(el.firstChild,{host:'https://www.youtube.com',videoId:v.id,
        playerVars:{start:v.s|0,playsinline:1,rel:0,modestbranding:1,autoplay:1,origin:location.origin},
        events:{onReady:()=>{ST.ready=true;if(v.au){muVol();muInfo()}if(ST.want)apply(ST.want);else if(v.play!==false)play(true)},onStateChange:e=>ytState(e.data),onAutoplayBlocked:()=>{ST.blk=true;blocked()},onError:e=>toast('Video açılamadı'+([101,150,153].includes(e.data)?' — sahibi başka sitelerde oynatılmasına izin vermiyor':''))}})})}
    else if(v.k==='vid'||v.k==='aud'){const x=document.createElement(v.k==='aud'?'audio':'video');x.src=v.id;x.controls=true;x.playsInline=true;x.preload='auto';el.append(x);ST.vid=x;
      if(v.au)x.volume=Math.min(1,muV());x.addEventListener('loadedmetadata',()=>{ST.ready=true;if(ST.want)apply(ST.want);else if(v.s)x.currentTime=v.s;if(!ST.want&&v.play!==false)x.play().catch(()=>blocked())},{once:true});
      x.addEventListener('play',()=>local('play'));x.addEventListener('pause',()=>local('pause'));x.addEventListener('seeked',()=>local('seek'));
      x.addEventListener('error',()=>toast(v.k==='aud'?'Ses dosyası açılamadı':'Video dosyası açılamadı'))}
    else if(v.k==='tw'){el.innerHTML=`<iframe src="https://player.twitch.tv/?channel=${encodeURIComponent(v.id)}&parent=${encodeURIComponent(location.hostname)}&autoplay=true" allow="autoplay; fullscreen" allowfullscreen title="Twitch"></iframe>`;ST.ready=true}
    return el}
  let ytP=null;function ytApi(){if(window.YT?.Player)return Promise.resolve();if(ytP)return ytP;
    ytP=new Promise(res=>{const o=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{o?.();res()};const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';s.onerror=()=>{ytP=null;toast('YouTube oynatıcısı yüklenemedi')};document.head.append(s)});return ytP}
  const pos=()=>ST.yt?.getCurrentTime?.()??ST.vid?.currentTime??0;
  const playing=()=>ST.yt?ST.yt.getPlayerState?.()===1:ST.vid?!ST.vid.paused:false;
  /* uzaktan gelen durumu uygula (kendi olaylarımızı 700 ms yok say → yankı olmasın) */
  function apply(m){ST.on=!!m.pl;if(!ST.ready){ST.want=m;return}ST.want=null;ST.mute=Date.now()+700;const now=(Date.now()-(m.ts||Date.now()))/1000,at=(m.at||0)+(m.pl?Math.max(0,Math.min(now,3)):0);
    if(Math.abs(pos()-at)>1.2||m.a==='seek')seek(at);if(m.pl&&!playing()&&!bekle())play(true);else if(!m.pl&&playing())pause()}
  const seek=t=>{ST.yt?.seekTo?.(t,true);if(ST.vid)ST.vid.currentTime=t};
  function play(quiet){if(ST.yt)ST.yt.playVideo?.();else if(ST.vid)ST.vid.play().catch(()=>blocked());if(!quiet)ST.mute=0}
  const pause=()=>{ST.yt?.pauseVideo?.();ST.vid?.pause()};
  function blocked(){toast('Tarayıcı videoyu kendiliğinden başlatmadı — oynatmak için videoya dokun')}
  /* yerel olay → herkese */
  function ytState(s){if(s===1){ST.blk=false;local('play')}else if(s===0)ST.on=false;else if(s===2)local('pause');if(ST.v?.au)muPaint()}
  function local(a){if(Date.now()<ST.mute||!ST.v)return;if(ST.held){if(a==='play')adSkip();return}if(ST.ad&&a!=='pause')return;/* Chrome arka sekmede sessiz videoyu kendisi duraklatır — bunu herkese yayma */if(a==='pause'&&document.hidden&&ST.vid&&!ST.vid.webkitAudioDecodedByteCount&&!ST.vid.mozHasAudio)return;ST.lead=me;const at=pos();if(a==='seek'&&Math.abs(at-ST.last)<.8)return;if(a!=='seek')ST.on=a==='play';ST.last=at;sendAll({a:a==='seek'?'seek':a,at,pl:a==='seek'?playing():a==='play',ts:Date.now()})}
  /* YouTube'da sarmanın olayı yok: konum beklenenden çok saparsa sarma say; önder ise 4 sn'de bir konumunu yollar */
  /* reklam / yavaş internet: ben ilerleyemiyor muyum, başkasını mı bekliyoruz */
  function adBak(){const y=ST.yt;if(!y)return;const now=Date.now(),at=pos(),s=y.getPlayerState?.(),du=y.getDuration?.()||0;
    if(ST.du&&Math.abs(du-ST.du)>1.5)ST.pt=null;ST.du=du;if(!ST.fz)ST.fz=now;/* süre değişti = reklamdan videoya geçti: konum sıçraması “sarma” değil */
    const git=s===1&&ST.adP!=null&&at-ST.adP>.05&&at-ST.adP<3;ST.adv=git?(ST.adv|0)+1:0;ST.adP=at;
    if(git||!ST.on||ST.held||ST.blk||s===0||s===2)ST.fz=now;
    const ad=ST.ad?ST.on&&!ST.blk&&s!==0&&s!==2&&ST.adv<2:now-(ST.fz||now)>(s===1?1600:2500);
    if(ad!==ST.ad){ST.ad=ad;ST.adS=now;ST.fz=now;sendAll({a:'ad',on:ad?1:0});if(!ad&&!bekle()&&ST.on&&ST.lead===me)sendAll({a:'seek',at,pl:true,ts:now})}
    else if(ad&&now-ST.adS>4000){ST.adS=now;sendAll({a:'ad',on:1})}
    for(const[id,h]of ST.hold)if(!P.has(id)||now-h.son>15e3)ST.hold.delete(id);else if(now-h.at>ADMAX){ST.hold.delete(id);ST.skip.add(id)}
    if(bekle()){if(!ST.held&&!ST.ad&&ST.adv>=2){ST.held=true;ST.mute=now+1500;pause()}}
    else if(ST.held){ST.held=false;ST.fz=now;ST.pt=null;ST.adv=0;if(ST.on){ST.mute=now+1500;play(true);if(ST.lead===me)sendAll({a:'seek',at,pl:true,ts:now})}}
    adPaint()}
  function adSkip(remote){for(const id of ST.hold.keys())ST.skip.add(id);ST.hold.clear();if(remote)ST.lead=remote;else{ST.lead=me;sendAll({a:'adx'})}adBak()}
  function adPaint(){const n=[...ST.hold.keys()].map(id=>P.get(id)?.name||'Biri'),t=n.length?`${n.length>1?n.length+' kişi':n[0]} bekleniyor · reklam ya da yavaş internet`:ST.ad&&P.size?'Reklam bitince herkes birlikte devam edecek':'';
    if(ST.v.au){const e=$('.wt-mu .wt-mt small'),x=t||ST.v.byN+' herkese açtı';if(e&&e.textContent!==x)e.textContent=x;return}
    let e=ST.el?.querySelector('.wt-bk');if(!t){e?.remove();return}if(e?.dataset.t===t)return;
    if(!e){e=document.createElement('div');e.className='wt-bk';e.setAttribute('role','status');ST.el.append(e);if(!RM())e.animate([{opacity:0,translate:'-50% -8px'},{opacity:1,translate:'-50% 0'}],{duration:240,easing:'ease-out'})}
    e.dataset.t=t;e.classList.toggle('b',!n.length);e.innerHTML=`<span>${esc(t)}</span>${n.length?'<button type="button">Beklemeden devam et</button>':''}`;e.querySelector('button')?.addEventListener('click',x=>{x.stopPropagation();adSkip()})}
  function tick(){if(!ST.v||!ST.ready)return;adBak();const at=pos(),pl=playing(),exp=ST.pt!=null?ST.pt+(pl?(Date.now()-ST.pts)/1000:0):at;
    if(ST.yt&&ST.pt!=null&&Math.abs(at-exp)>2&&Date.now()>ST.mute&&!ST.ad&&!ST.held)local('seek');ST.pt=at;ST.pts=Date.now();
    if(ST.lead===me&&!ST.ad&&!ST.held&&!document.hidden&&Date.now()-ST.hb>4000&&ST.v.k!=='tw'){ST.hb=Date.now();sendAll({a:'hb',at,pl,ts:Date.now()})}}
  /* başlat / bitir */
  function start(v,by,remote){stop(true);ST.v={...v,by:by||me,byN:remote?remote.name:(C.name||'Sen')};ST.lead=by||me;ST.ready=false;ST.want=null;ST.pt=null;ST.on=v.play!==false;ST.ad=ST.held=ST.blk=false;ST.fz=0;ST.du=0;ST.adP=null;ST.adv=0;ST.hold.clear();ST.skip.clear();ST.el=build(ST.v);
    ST.poll=setInterval(tick,500);if(v.au)muBar();else{C.pin='';C.grid=false;paintStage()}
    if(!remote){sendAll({a:'load',v:{k:v.k,id:v.id,s:v.s|0,u:v.u,au:v.au?1:0}});toast(v.au?'🎵 Müzik herkeste aynı anda çalıyor':'Birlikte izleme başladı — herkeste aynı anda oynar')}
    else toast(v.au?`🎵 ${remote.name} herkese müzik açtı`:`${remote.name} birlikte izlemeyi başlattı`)}
  function stop(quiet,remoteBy){if(!ST.v)return;clearInterval(ST.poll);try{ST.yt?.destroy?.()}catch{}ST.yt=null;ST.vid?.pause();ST.vid=null;ST.el?.remove();ST.el=null;const au=ST.v.au;ST.v=null;ST.ready=false;$('.wt-mu')?.remove();
    if(!quiet){if(!remoteBy)sendAll({a:'stop'});else toast(au?`${remoteBy} müziği kapattı`:`${remoteBy} birlikte izlemeyi bitirdi`)}paintStage()}
  function recv(p,m){const a=m.a;
    if(a==='load'){const v=m.v&&parse(m.v.u);if(!v||!['yt','vid','tw','aud'].includes(v.k))return;v.au=m.v.au?1:0;/* aynı video zaten açık (birden çok kişi selam verdi) → yeniden kurma, sadece konumu uygula */if(ST.v&&ST.v.k===v.k&&ST.v.id===v.id){if(m.st){ST.lead=p.id;apply(m.st)}return}if(m.v.s)v.s=m.v.s|0;if(m.st){v.play=false;start(v,p.id,p);apply(m.st)}else start(v,p.id,p)}
    else if(!ST.v)return;
    else if(a==='ad'){if(!m.on){ST.hold.delete(p.id);ST.skip.delete(p.id)}else if(ST.yt&&!ST.skip.has(p.id)){const h=ST.hold.get(p.id),now=Date.now();ST.hold.set(p.id,{at:h?.at||now,son:now})}}
    else if(a==='adx')adSkip(p.id);
    else if(a==='stop')stop(false,p.name);
    else if(a==='play'||a==='pause'||a==='seek'){ST.lead=p.id;apply(m)}
    else if(a==='hb'&&ST.lead===p.id&&!ST.ad&&!ST.held){if(Math.abs(pos()-(m.at+(m.pl?(Date.now()-m.ts)/1000:0)))>1.5||(m.pl!==playing()))apply(m)}}
  /* yeni katılan: o an izlenen video + konum */
  function hello(p){if(!ST.v)return;/* sadece önder söyler; önder ayrıldıysa başlatan */const ld=ST.lead===me||(!P.has(ST.lead)&&ST.lead!==me&&ST.v.by===me);if(!ld)return;sendTo(p,{a:'load',v:{k:ST.v.k,id:ST.v.id,u:ST.v.u,au:ST.v.au?1:0},st:{at:pos(),pl:ST.held||ST.ad?ST.on:playing(),ts:Date.now()}});if(ST.ad)sendTo(p,{a:'ad',on:1})}
  /* kutucuk: tiles() içinde {k:'w'} → paintStage oynatıcıyı içine koyar */
  function tile(){return ST.v&&!ST.v.au?{k:'w',w:1,name:ST.v.byN,lbl:'Birlikte izle · '+(ST.v.k==='yt'?'YouTube':ST.v.k==='tw'?'Twitch '+ST.v.id:'Video'),s:null,mic:true}:null}
  function mount(el){if(!ST.el)return;el.classList.add('wt');if(ST.el.parentNode!==el){if(el.moveBefore&&ST.el.isConnected)try{el.moveBefore(ST.el,el.firstChild)}catch{el.prepend(ST.el)}else el.prepend(ST.el)}
    let x=el.querySelector('.wt-x');if(!x){x=document.createElement('button');x.className='wt-x';x.dataset.a='wstop';x.setAttribute('aria-label','Birlikte izlemeyi bitir');x.dataset.tip='Herkes için bitir';x.innerHTML=ic('x');el.append(x)}}
  /* ── herkese müzik: alt çubuk ── */
  const muV=()=>{const v=+localStorage.getItem('toplanti:muvol');return isFinite(v)&&localStorage.getItem('toplanti:muvol')!==null?Math.max(0,Math.min(1,v)):.7};
  function muVol(v){if(v!=null)localStorage.setItem('toplanti:muvol',String(v));const x=v??muV();ST.yt?.setVolume?.(Math.round(x*100));if(ST.vid)ST.vid.volume=x}
  function muInfo(){const t=ST.yt?.getVideoData?.()?.title||(ST.vid?decodeURIComponent(ST.v.id.split('/').pop().split('?')[0]):'');if(t){ST.v.title=t;const e=$('.wt-mu .wt-mt b');if(e)e.textContent=t}}
  function muPaint(){const b=$('.wt-mu [data-a=wmp]');if(b){const pl=playing();b.innerHTML=pl?'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';b.setAttribute('aria-label',pl?'Duraklat':'Çal');$('.wt-mu')?.classList.toggle('pl',pl)}}
  function muBar(){$('.wt-mu')?.remove();const v=ST.v,b=document.createElement('div');b.className='wt-mu';b.setAttribute('role','region');b.setAttribute('aria-label','Herkese çalan müzik');
    b.innerHTML=`<div class="wt-mc">${v.k==='yt'?'':'<span class="wt-mn">🎵</span>'}</div><div class="wt-mt"><b>${esc(v.title||(v.k==='yt'?'Yükleniyor…':'Müzik'))}</b><small>${esc(v.byN)} herkese açtı</small></div>
      <i class="wt-eq" aria-hidden="true"><i></i><i></i><i></i></i><button class="wt-mb" data-a="wmp" aria-label="Duraklat"></button>
      <input type="range" class="wt-mv" min="0" max="1" step=".02" value="${muV()}" aria-label="Müzik sesi (sadece sende)"><button class="wt-mb" data-a="wstop" aria-label="Müziği herkes için kapat" data-tip="Herkes için kapat">${ic('x')}</button>`;
    $('.wt-mc',b).prepend(ST.el);(document.querySelector('#call')||document.body).append(b);muPaint();
    $('.wt-mv',b).addEventListener('input',e=>muVol(+e.target.value));
    $('[data-a=wmp]',b).addEventListener('click',e=>{e.stopPropagation();if(playing())pause();else if(ST.held)adSkip();else play()});
    if(!RM())b.animate([{opacity:0,translate:'0 16px'},{opacity:1,translate:'0 0'}],{duration:320,easing:'cubic-bezier(.2,1.2,.3,1)'})}
  setInterval(()=>{if(ST.v?.au){muPaint();if(!ST.v.title)muInfo()}},1000);
  /* paylaş menüsünden: bağlantı penceresi (mu=true → herkese müzik) */
  function sheet(mu){if(mu)return muSheet();$('.sh-bg.wts')?.remove();const bg=document.createElement('div');bg.className='sh-bg wts';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label','Birlikte izle');
    bg.innerHTML=`<div class="sh"><div class="sh-h"><b>Birlikte izle</b><button class="sd-x" data-w="x" aria-label="Kapat">${ic('x')}</button></div><div class="sh-b">
      <p class="wt-d">Bağlantıyı yapıştır: herkes aynı anda izler. Biri durdurunca, sarınca herkeste durur, sarar. YouTube’da birine reklam çıkarsa herkes onu bekler.</p>
      <form class="wt-f"><input class="in" id="wtu" type="url" inputmode="url" autocomplete="off" spellcheck="false" placeholder="YouTube, Twitch ya da video bağlantısı" aria-label="Video bağlantısı"><button class="btn pri">İzlemeye başla</button></form>
      <p class="msg" id="wtm" role="status" aria-live="polite"></p>
      <div class="wt-o"><b>Başka bir site mi? (Netflix, Disney+, herhangi bir sayfa)</b><p>Başka sitelerin oynatıcısı tarayıcı kuralları yüzünden eşitlenemez. Onun yerine o sayfayı açıp <b>sekmeyi sesiyle paylaşırsın</b>: herkes seninle aynı anda görür ve duyar. Bazı ücretli platformlar (DRM) paylaşımda siyah görünebilir.</p>
        ${canShare?'<button class="btn sec" data-w="tab">Sekmeyi sesli paylaş</button>':'<p class="wt-w">Telefon ve tablette ekran paylaşılamıyor — bunun için bilgisayardan katıl.</p>'}</div></div></div>`;
    document.body.append(bg);if(!RM())$('.sh',bg).animate([{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0'}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'});
    const close=()=>{outAnim(bg);removeEventListener('keydown',key)},key=e=>{if(e.key==='Escape')close()};addEventListener('keydown',key);
    const inp=$('#wtu',bg),msg=$('#wtm',bg);setTimeout(()=>inp.focus(),60);navigator.clipboard?.readText?.().then(t=>{const v=parse(t);if(v&&v.k!=='site'&&!inp.value)inp.value=t.trim()}).catch(()=>{});
    $('.wt-f',bg).addEventListener('submit',e=>{e.preventDefault();const v=parse(inp.value);
      if(!v){msg.textContent='Geçerli bir bağlantı yapıştır.';msg.className='msg err';return}
      if(v.k==='site'){msg.innerHTML=`<b>${esc(v.h)}</b> eşitlenemez — aşağıdan sekmesini sesli paylaşabilirsin.`;msg.className='msg';$('[data-w=tab]',bg)?.focus();return}
      close();start(v)});
    bg.addEventListener('click',async e=>{if(e.target===bg){close();return}const b=e.target.closest('[data-w]');if(!b)return;
      if(b.dataset.w==='x')close();
      else if(b.dataset.w==='tab'){const v=parse(inp.value);if(v?.k==='site')open(v.u,'_blank','noopener');close();
        toast('Açılan pencerede izlediğin sekmeyi seç ve “Sekme sesini de paylaş”ı açık bırak',null,null);const old=S.scrMode;S.scrMode='motion';try{await shareStart()}finally{S.scrMode=old}}})}
  function muSheet(){$('.sh-bg.wts')?.remove();const bg=document.createElement('div');bg.className='sh-bg wts';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label','Herkese müzik aç');
    bg.innerHTML=`<div class="sh"><div class="sh-h"><b>🎵 Herkese müzik aç</b><button class="sd-x" data-w="x" aria-label="Kapat">${ic('x')}</button></div><div class="sh-b">
      <p class="wt-d">Şarkının bağlantısını yapıştır — görüşmedeki herkeste aynı anda çalar. Biri durdurunca herkeste durur; sesini herkes kendi ayarlar.</p>
      <form class="wt-f"><input class="in" id="wtu" type="url" inputmode="url" autocomplete="off" spellcheck="false" placeholder="YouTube / YouTube Music ya da mp3 bağlantısı" aria-label="Şarkı bağlantısı"><button class="btn pri">Çal</button></form>
      <p class="msg" id="wtm" role="status" aria-live="polite"></p>
      <p class="wt-d" style="margin-top:12px">Spotify bağlantısı eşitlenemez (Spotify başka sitelerde tam şarkı çaldırmıyor) — aynı şarkıyı YouTube Music'te aç, bağlantısını kopyala.</p></div></div>`;
    document.body.append(bg);if(!RM())$('.sh',bg).animate([{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0'}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'});
    const close=()=>{outAnim(bg);removeEventListener('keydown',key)},key=e=>{if(e.key==='Escape')close()};addEventListener('keydown',key);
    const inp=$('#wtu',bg),msg=$('#wtm',bg);setTimeout(()=>inp.focus(),60);navigator.clipboard?.readText?.().then(t=>{const v=parse(t);if(v&&['yt','aud'].includes(v.k)&&!inp.value)inp.value=t.trim()}).catch(()=>{});
    $('.wt-f',bg).addEventListener('submit',e=>{e.preventDefault();const v=parse(inp.value);
      if(!v||!['yt','aud','vid'].includes(v.k)){msg.textContent=/spotify/i.test(inp.value)?'Spotify eşitlenemez — YouTube Music bağlantısı yapıştır.':'YouTube, YouTube Music ya da ses dosyası bağlantısı yapıştır.';msg.className='msg err';return}
      v.au=1;close();start(v)});
    bg.addEventListener('click',e=>{if(e.target===bg||e.target.closest('[data-w=x]'))close()})}
  return{parse,start,stop,recv,hello,tile,mount,sheet,get on(){return!!ST.v},get music(){return!!ST.v?.au},__t:ST}})();
