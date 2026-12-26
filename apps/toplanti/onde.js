/* 🎮 Ekranının önünde sen (2026-12-26, ek 160; kullanıcı: “Oyun ya da ekran paylaşırken köşede kutu yerine arka planı kesilmiş hâlin durur, yayıncılar gibi. Sürükler, büyütürsün”).
   Kişi, paylaşılan görüntünün İÇİNE işlenir → karşıda hangi sürüm, hangi cihaz olursa olsun görünür. L.scr = {v: giden iz, ham: ekranın kendisi, a, s}; ham iz ölçü/ayar için (Onde.ham()).
   S.onde açık mı, S.ondeY {x orta, y alt kenar, b boy} — hepsi ekranın oranı; ikisi de cihaza özel. Kamera kapanınca kişi kaybolur, paylaşım sürer. İş onde-isci.js'te.
   Karşıya {on:1} gider → onlar odaktayken senin ayrı kamera kutunu göstermez (index.html tiles). Yer: “Senin ekranın” kutusunda sürükle / köşeden ya da tekerlekle büyüt / oklar, + −.
   Onde.can · kur() paylaşım başlayınca · bit() bitince · kamera() kamera değişince · ac(b) · ciz(el) kutunun üstündeki tutamak · on */
const Onde=(()=>{
  const V='1',YB={x:.83,y:1,b:.42};let T=null,D=null;
  const can=()=>!MOBILE&&typeof MediaStreamTrackProcessor==='function'&&typeof MediaStreamTrackGenerator==='function'&&Zemin.can();
  const yer=()=>{const y=S.ondeY;return y&&[y.x,y.y,y.b].every(Number.isFinite)?y:YB},ham=()=>L.scr?.ham||L.scr?.v;
  const oran=()=>{const s=(T?.k||L.cam)?.getSettings?.()||{};return(s.width/s.height)||16/9};
  function kur(){if(!L.scr||T||!S.onde||!can())return;const h=L.scr.v;let w;try{w=new Worker('onde-isci.js?v='+V)}catch(e){console.warn('önde',e);return}
    const p=new MediaStreamTrackProcessor({track:h}),u=new MediaStreamTrackGenerator({kind:'video'});if('contentHint' in u)u.contentHint=h.contentHint||'';T={w,h,u,k:null,kay:null,hz:false};const t=T;
    w.onmessage=e=>{const d=e.data;if(t!==T)return;if(d.t==='hazir'){t.hz=true;paintAll();bcast()}else if(d.t==='olcum')t.olc?.(d);else if(d.t==='hata'){console.warn('önde',d.m);sok();S.onde=false;save();boyaD();toast('Ekranına eklenemedin. Paylaşım normal sürüyor.')}};w.onerror=e=>w.onmessage({data:{t:'hata',m:e.message||'işçi açılamadı'}});
    w.postMessage({t:'yer',y:yer()});w.postMessage({t:'akis',r:p.readable,w:u.writable},[p.readable,u.writable]);L.scr.ham=h;L.scr.v=u;kamera()}
  /* işçiyi bırak, ekranın kendi izine dön */
  function sok(){const t=T;if(!t)return;T=null;t.k?.stop();clearInterval(t.iv);if(L.scr?.v===t.u){L.scr.v=t.h;delete L.scr.ham;P.forEach(scrTo);paintAll();bcast()}try{t.u.stop()}catch{}setTimeout(()=>t.w.terminate(),50)}
  function bit(){const t=T;if(!t)return;T=null;t.k?.stop();clearInterval(t.iv);try{t.u.stop()}catch{}setTimeout(()=>t.w.terminate(),50)}
  function kamera(){if(!T)return;T.iv=T.iv||setInterval(kamera,1000);const k=L.cam?Zemin.ham||L.cam:null;if(k===T.kay&&(!k||T.k?.readyState==='live'))return;T.k?.stop();T.kay=k;T.k=null;if(!k||k.readyState!=='live'){T.w.postMessage({t:'kam',r:null});D?.remove();return}
    T.k=k.clone();T.k.enabled=true;const p=new MediaStreamTrackProcessor({track:T.k});T.w.postMessage({t:'kam',r:p.readable},[p.readable])}
  async function ac(b){S.onde=!!b;save();boyaD();if(!b){sok();return}if(!L.scr)return;if(!L.cam){await camSet(true);if(!L.cam){S.onde=false;save();boyaD();return}}if(!L.scr||!S.onde)return;kur();P.forEach(scrTo);paintAll();bcast();
    if(!lsg('toplanti:ondei',0)){lss('toplanti:ondei',1);toast('Ekranının önündesin. Yerini “Senin ekranın” kutusunda sürükleyerek değiştir.')}}
  function boyaD(){$$('[data-a=onde]').forEach(b=>{b.hidden=!can();b.setAttribute(b.getAttribute('role')==='switch'?'aria-checked':'aria-pressed',String(!!S.onde))})}

  /* ── kutunun üstündeki tutamak ── */
  function koy(y,kaydet){y={b:Math.min(1,Math.max(.15,y.b)),x:Math.min(1,Math.max(0,y.x)),y:Math.min(1.25,Math.max(.2,y.y))};if(Math.abs(y.y-1)<.03)y.y=1;/* alta yapışır */S.ondeY=y;T?.w.postMessage({t:'yer',y});yerles();if(kaydet)save()}
  const kare=()=>{const v=D?.parentNode&&$('video',D.parentNode);if(!v?.videoWidth)return null;const W=v.clientWidth,H=v.clientHeight,k=Math.min(W/v.videoWidth,H/v.videoHeight),w=v.videoWidth*k,h=v.videoHeight*k;return{x:(W-w)/2,y:(H-h)/2,w,h}};
  function yerles(){const r=kare();if(!r)return;const y=yer(),h=y.b*r.h,w=h*oran();D.style.cssText=`left:${r.x+y.x*r.w-w/2}px;top:${r.y+y.y*r.h-h}px;width:${w}px;height:${h}px`}
  function ciz(el){const on=!!(T?.hz&&L.cam);el.classList.toggle('onde',on);if(!on){if(D){D.remove();D=null}return}if(!D){D=document.createElement('div');D.className='on-k';D.tabIndex=0;D.setAttribute('role','group');D.setAttribute('aria-label','Ekrandaki yerin. Sürükle ya da oklarla taşı, artı ve eksi ile büyüt');D.innerHTML='<i data-onb="1"></i><i data-onb="-1"></i>'}
    if(D.parentNode!==el){el.append(D);const v=$('video',el);D._ro?.disconnect();D._ro=new ResizeObserver(yerles);D._ro.observe(el);if(!v._on){v._on=1;v.addEventListener('resize',yerles)}}yerles()}
  document.addEventListener('pointerdown',e=>{const d=e.target.closest?.('.on-k');if(!d||e.button)return;const r=kare();if(!r)return;e.preventDefault();e.stopPropagation();d.focus({preventScroll:true});try{d.setPointerCapture(e.pointerId)}catch{}const y0={...yer()},x0=e.clientX,yy=e.clientY,s=+e.target.dataset?.onb||0;d.classList.add('sur');
    const mv=ev=>{const dx=(ev.clientX-x0)/r.w,dy=(ev.clientY-yy)/r.h;koy(s?{...y0,b:y0.b+Math.max(-dy,s*dx*r.w/r.h/oran()*2)}:{...y0,x:y0.x+dx,y:y0.y+dy})},up=()=>{d.classList.remove('sur');d.removeEventListener('pointermove',mv);d.removeEventListener('pointerup',up);d.removeEventListener('pointercancel',up);save()};
    d.addEventListener('pointermove',mv);d.addEventListener('pointerup',up);d.addEventListener('pointercancel',up)},true);
  let wt=0;document.addEventListener('wheel',e=>{if(!e.target.closest?.('.on-k'))return;e.preventDefault();const y=yer();koy({...y,b:y.b*Math.exp(-e.deltaY*.0012)});clearTimeout(wt);wt=setTimeout(save,400)},{passive:false});
  document.addEventListener('keydown',e=>{if(!e.target.classList?.contains('on-k'))return;const y={...yer()},k=e.key;if(k==='ArrowLeft')y.x-=.02;else if(k==='ArrowRight')y.x+=.02;else if(k==='ArrowUp')y.y-=y.y===1?.04:.02;else if(k==='ArrowDown')y.y+=.02;else if(k==='+'||k==='=')y.b+=.03;else if(k==='-')y.b-=.03;else return;e.preventDefault();e.stopPropagation();koy(y,1)},true);
  const ayar=()=>can()?`<div class="opt" style="margin-top:14px"><div><b>Ekranımın önünde göster</b><small>Kameran açıkken odan silinir, sen paylaştığın ekranın köşesinde durursun.</small></div><button class="sw" role="switch" data-a="onde" aria-checked="${!!S.onde}" aria-label="Ekranımın önünde göster"></button></div>`:'';
  return{can,kur,bit,kamera,ac,ham,ciz,ayar,boyaD,get on(){return!!(T?.hz&&L.cam&&L.scr)},olc:()=>new Promise(r=>{if(!T)return r(null);T.olc=r;T.w.postMessage({t:'olc'})}),_yer:yer}})();
