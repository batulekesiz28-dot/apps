/* Tanıtım filmi (2026-12-25, ek 137 — kullanıcı: “premium, Samsung/Apple kalitesinde ama aşırı gerçekçi durmayan, uygulamayı ve özelliklerini tanıtan,
   bir sürü gerçek uygulama videosu olan, hareketleri akıcı, müziği şahane”). Hikâyeli 3B film kalktı.
   Gerçek bir video dosyası: fragman.mp4 (yatay 16:9, 60 kare), fragman-dik.mp4 (telefon 4:5). Üretimi tools/toplanti-fragman (uygulamanın kendi ekran kayıtları + sade kurgu + Tours “Enthusiast”).
   Video yalnız film açılınca iner. Bu dosya sadece oynatıcı; bölüm saniyeleri (CH, T, END) tools/toplanti-fragman/kurgu.html ile aynı (ölçü 2.2505 sn).
   Yeni kullanıcıya (News.old değil, denetim değil, davet bağlantısı değil) açılış animasyonundan sonra BİR KEZ kendiliğinden (toplanti:trailer);
   o sırada Kişiselleştir (look.js onboard) ve rehber (tour.js) bekler. Giriş: [data-trailer] (ana ekran, + menüsü, Rehber).
   API: Trailer.open({auto}), close(), seek(sn) (o ana sarar, durdurur), pending, on, T, CH, ses. Klavye: Boşluk/K, ← →, J L, M, F, Esc, 0–9. */
const Trailer=(()=>{
  const OFF=()=>document.documentElement.dataset.motion==='off',CALM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SEEN='toplanti:trailer',SND='toplanti:trlsnd',SUR='20261225c';
  const T=90.97,END=88.9,CH=[[0,'Kar, yağmur, kara delik'],[14.74,'Görüntülü arama'],[18.57,'Ekran paylaşımı'],[30.38,'Birlikte izle'],[36.01,'Oyun'],[40.51,'Gürültü engelleme'],[46.7,'Ses değiştirici'],[51.76,'Birlikte çizim'],[56.26,'Anket ve plan'],[60.76,'Yanan mesaj'],[65.83,'Arka planlar'],[74.27,'Kendi arayüzün'],[83.27,'Toplantı']];
  const $=(r,s)=>r.querySelector(s),$$=(r,s)=>[...r.querySelectorAll(s)];
  let EL=null,V=null,auto=false,PEND=false,raf=0,idleT=0,lastFocus=null,fsOurs=false,ended=false,kilit=false,drag=false;

  const ICO={play:'<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>',pause:'<svg viewBox="0 0 24 24"><path d="M6.5 4.5h4v15h-4zM13.5 4.5h4v15h-4z" fill="currentColor"/></svg>',
    replay:'<svg viewBox="0 0 24 24"><path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z" fill="currentColor"/></svg>',
    snd:'<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>',
    mute:'<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    fs:'<svg viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    x:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'};
  const fmt=s=>{s=Math.max(0,Math.floor(s));return `${(s/60)|0}:${String(s%60).padStart(2,'0')}`};
  const chOf=t=>{let k=0;CH.forEach((c,i)=>{if(t>=c[0]-.01)k=i});return k},now=()=>ended?T:Math.min(T,V?.currentTime||0);
  const sesOn=()=>{try{return localStorage.getItem(SND)!=='0'}catch{return true}};

  function html(){const segs=CH.map((c,i)=>`<div class="trl-seg" style="flex:${(i<CH.length-1?CH[i+1][0]:T)-c[0]}"><i></i></div>`).join('');
    return `<video class="trl-v" playsinline preload="auto" disablepictureinpicture tabindex="-1"></video><div class="trl-ld" aria-hidden="true"></div>
      <div class="trl-er" role="alert" hidden><p>Film yüklenemedi. Bağlantını kontrol et.</p><button type="button" data-trl="yeniden">Tekrar dene</button></div>
      <div class="trl-ind" aria-hidden="true"></div>
      <div class="trl-cta"><button type="button" class="pri" data-trl="close">Hemen başla</button><button type="button" data-trl="replay">Tekrar izle</button></div>
      <div class="trl-top"><button type="button" class="trl-snd" data-trl="snd" hidden>${ICO.mute}Sesi aç</button><button type="button" class="trl-skip" data-trl="close">${auto?'Geç':'Kapat'}</button></div>
      <div class="trl-ui"><div class="trl-pb" role="slider" tabindex="0" aria-label="Film konumu" aria-valuemin="0" aria-valuemax="${Math.round(T)}"><div class="trl-segs">${segs}</div><i class="trl-dot"></i><span class="trl-tip"></span></div>
      <div class="trl-row"><button type="button" class="trl-b" data-trl="play" aria-label="Oynat / duraklat"></button><button type="button" class="trl-b" data-trl="mute" aria-label="Ses"></button><span class="trl-tm"></span><span class="trl-chn"></span><button type="button" class="trl-b" data-trl="fs" aria-label="Tam ekran">${ICO.fs}</button><button type="button" class="trl-b" data-trl="close" aria-label="Kapat">${ICO.x}</button></div></div>`}
  function paint(){if(!EL)return;const dur=V.paused||ended;$(EL,'[data-trl=play]').innerHTML=ended?ICO.replay:dur?ICO.play:ICO.pause;$(EL,'[data-trl=mute]').innerHTML=sesOn()&&!V.muted?ICO.snd:ICO.mute;
    EL.classList.toggle('paused',dur);$(EL,'.trl-snd').hidden=!(kilit&&sesOn()&&!ended)}
  function frame(){if(!EL)return;const t=now();$$(EL,'.trl-seg i').forEach((e,k)=>{const a=CH[k][0],b=k<CH.length-1?CH[k+1][0]:T;e.style.scale=`${Math.max(0,Math.min(1,(t-a)/(b-a)))} 1`});
    $(EL,'.trl-dot').style.left=(t/T*100)+'%';EL.classList.toggle('cta-on',t>=END);$(EL,'.trl-tm').textContent=`${fmt(t)} / ${fmt(T)}`;const c=CH[chOf(t)][1],n=$(EL,'.trl-chn');if(n.textContent!==c)n.textContent=c;
    const pb=$(EL,'.trl-pb');pb.setAttribute('aria-valuenow',t.toFixed(0));pb.setAttribute('aria-valuetext',`${fmt(t)}, ${c}`);raf=requestAnimationFrame(frame)}

  /* ses: tarayıcı sesli otomatik oynatmayı engellerse film sessiz başlar, “Sesi aç” çıkar; ilk dokunuş sesi açar */
  async function go(){if(!V)return;if(ended){ended=false;V.currentTime=0}V.muted=!sesOn();const v=V;
    try{await v.play();if(!v.muted)kilit=false}catch(e){if(v!==V||e.name!=='NotAllowedError')return paint();v.muted=true;kilit=sesOn();try{await v.play()}catch{}}paint();idle()}
  function sesAc(){if(!V||!kilit)return;kilit=false;V.muted=false;paint()}
  function setSnd(v){try{localStorage.setItem(SND,v?'1':'0')}catch{}kilit=false;if(V)V.muted=!v;paint()}
  function stop(){V?.pause();paint();showUI()}
  function seek(s,keep){if(!V)return;s=Math.max(0,Math.min(T,s));const was=!V.paused&&!ended;ended=s>=T;if(keep===false)V.pause();V.currentTime=Math.min(s,T-.05);if(ended)V.pause();else if(was&&keep!==false)go();paint()}
  function toggle(){const p=V.paused||ended;p?go():stop();ind(p?'play':'pause')}
  function ind(k){const e=$(EL,'.trl-ind');e.innerHTML=ICO[k];if(CALM()||OFF())return;e.getAnimations().forEach(a=>a.cancel());e.animate([{opacity:.9,scale:.8},{opacity:0,scale:1.15}],{duration:460,easing:'ease-out'})}
  function showUI(){if(!EL)return;EL.classList.remove('idle');clearTimeout(idleT)}
  function idle(){showUI();idleT=setTimeout(()=>{if(EL&&!V.paused&&!ended&&!EL.matches(':has(.trl-ui:hover,.trl-pb:focus-visible)'))EL.classList.add('idle')},2200)}
  function kaynak(){const d=innerWidth/innerHeight<.9;EL.classList.toggle('pt',d);const u=`fragman${d?'-dik':''}.mp4?v=${SUR}`;if(V.dataset.u===u)return;const t=V.currentTime,o=!V.paused;V.dataset.u=u;V.src=u;if(t>.2){V.currentTime=t;if(o)go()}}
  function wire(){const pb=$(EL,'.trl-pb'),tip=$(EL,'.trl-tip');let was=false;const at=e=>{const r=pb.getBoundingClientRect();return Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*T};
    pb.addEventListener('pointermove',e=>{const s=at(e);tip.textContent=`${fmt(s)}  ${CH[chOf(s)][1]}`;tip.style.left=(s/T*100)+'%';if(drag)seek(s,false)});
    pb.addEventListener('pointerdown',e=>{drag=true;was=!V.paused&&!ended;pb.setPointerCapture(e.pointerId);EL.classList.add('drag');seek(at(e),false);e.preventDefault()});
    const up=()=>{if(!drag)return;drag=false;EL.classList.remove('drag');if(was&&!ended)go();else paint()};pb.addEventListener('pointerup',up);pb.addEventListener('pointercancel',up);
    EL.addEventListener('click',e=>{const b=e.target.closest('button');if(b){const k=b.dataset.trl;e.stopPropagation();
        if(k==='close')close();else if(k==='replay'){seek(0,false);go()}else if(k==='play')toggle();else if(k==='mute')setSnd(kilit||V.muted);else if(k==='fs')fsT();else if(k==='snd')sesAc();
        else if(k==='yeniden'){$(EL,'.trl-er').hidden=true;V.load();go()}return}
      if(e.target.closest('.trl-ui,.trl-top,.trl-er'))return;if(kilit){sesAc();idle();return}if(e.pointerType==='touch'&&EL.classList.contains('idle')){idle();return}toggle()});
    EL.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')idle()});EL.addEventListener('pointerdown',()=>idle());
    V.addEventListener('ended',()=>{ended=true;paint();showUI()});for(const n of['play','pause'])V.addEventListener(n,paint);
    const bekle=()=>EL?.classList.add('ld'),hazir=()=>EL?.classList.remove('ld');V.addEventListener('waiting',bekle);for(const n of['playing','canplay','seeked'])V.addEventListener(n,hazir);
    V.addEventListener('error',()=>{if(!EL)return;hazir();$(EL,'.trl-er').hidden=false;showUI()});
    addEventListener('keydown',kd,true);addEventListener('resize',kaynak);document.addEventListener('visibilitychange',vis);document.addEventListener('fullscreenchange',fsc)}
  function kd(e){if(!EL)return;const k=e.key,t=now();let h=true;
    if(k===' '||k==='k'||k==='K'){if(e.target.closest?.('button')&&k===' ')return;toggle()}else if(k==='Escape'){if(document.fullscreenElement&&fsOurs)return;close()}
    else if(k==='ArrowLeft')seek(t-5);else if(k==='ArrowRight')seek(t+5);else if(k==='j'||k==='J')seek(t-10);else if(k==='l'||k==='L')seek(t+10);
    else if(k==='m'||k==='M')setSnd(kilit||V.muted);else if(k==='f'||k==='F')fsT();else if(/^[0-9]$/.test(k))seek(T*+k/10);else if(k==='Home')seek(0);else if(k==='End')seek(T-.1);else h=k==='Tab'?false:!e.ctrlKey&&!e.metaKey&&!e.altKey&&k.length===1;
    if(h){e.preventDefault();e.stopPropagation();idle()}}
  function vis(){if(document.hidden&&V&&!V.paused)stop()}
  function fsT(){if(document.fullscreenElement){document.exitFullscreen?.().catch(()=>{});return}if(EL.requestFullscreen)EL.requestFullscreen().then(()=>{fsOurs=true},()=>{});else V.webkitEnterFullscreen?.() /* iPhone: yalnız videonun kendi tam ekranı var */}
  function fsc(){if(!document.fullscreenElement)fsOurs=false}

  function open(o={}){if(EL)return;auto=!!o.auto;PEND=true;ended=false;kilit=false;drag=false;lastFocus=document.activeElement;
    EL=document.createElement('div');EL.className='trl ld';EL.setAttribute('role','dialog');EL.setAttribute('aria-modal','true');EL.setAttribute('aria-label','Toplantı tanıtım filmi');EL.setAttribute('data-noi18n','');EL.innerHTML=html();
    document.body.append(EL);V=$(EL,'video');wire();kaynak();if(!CALM()&&!OFF())EL.animate([{opacity:0},{opacity:1}],{duration:380,easing:'ease'});paint();go();frame();setTimeout(()=>EL&&$(EL,'[data-trl=play]').focus({preventScroll:true}),60)}
  function close(){if(!EL)return;const e=EL,v=V;EL=null;V=null;cancelAnimationFrame(raf);clearTimeout(idleT);v.pause();
    removeEventListener('keydown',kd,true);removeEventListener('resize',kaynak);document.removeEventListener('visibilitychange',vis);document.removeEventListener('fullscreenchange',fsc);
    if(document.fullscreenElement&&fsOurs)document.exitFullscreen?.().catch(()=>{});fsOurs=false;
    try{localStorage.setItem(SEEN,'1')}catch{}const done=()=>{v.removeAttribute('src');v.load();e.remove();PEND=false;try{dispatchEvent(new CustomEvent('trailer-done'))}catch{}};
    e.animate([{opacity:1},{opacity:0}],{duration:CALM()||OFF()?1:320,easing:'ease',fill:'forwards'}).finished.then(done,done);try{lastFocus?.focus?.({preventScroll:true})}catch{}}

  /* yeni kullanıcıya bir kez: açılış animasyonu bitince */
  const fresh=(()=>{try{return !localStorage.getItem(SEEN)&&!(typeof News!=='undefined'&&News.old)&&!window.TP_DENETIM&&!window.TP_INDIR&&!/oda=|bitti|sohbet=|ekle=|ayarlar/.test(location.hash)&&document.visibilityState==='visible'}catch{return false}})();
  if(fresh&&!OFF()&&!CALM()){PEND=true;const start=()=>setTimeout(()=>{if(!EL&&PEND)open({auto:true})},350);
    const after=()=>{if(window.Intro&&Intro.on)addEventListener('intro-done',start,{once:true});else start()};
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(after,50));else setTimeout(after,50)}
  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-trailer]');if(!b)return;e.preventDefault();open()});
  return{open,close,seek:s=>{seek(s,false)},get pending(){return PEND},get on(){return !!EL},get T(){return T},CH,get ses(){return{indi:(V?.readyState||0)>2,caliyor:!!V&&!V.paused&&!V.muted&&!ended}}/* test */};
})();
window.Trailer=Trailer;
