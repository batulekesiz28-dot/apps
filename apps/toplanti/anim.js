/* Toplantı hareket katmanı (2026-12-12, kullanıcı: “animasyonları zirveye taşı, her şeyde animasyon olsun; GIF'lerde, artıya basınca, aramada…”).
   Uygulamanın kodunu değiştirmeden ekrana YENİ gelen parçaları yakalar ve hareketlendirir. Hepsi sadece transform/opacity (60 kare/sn);
   “hareketi azalt” (sistem) ya da Görünüm › Hareket kapalıysa (html[data-motion=off]) hiçbiri çalışmaz.
   Parçalar:
   1) Pencereler (.sh-bg vb.) kendi animasyonu yoksa yaylı açılır, içerik satır satır gelir.
   2) Açılır menüler (.ch-pop): öğeler kademeli; tepki emojileri zıplayarak; + menüsü açıkken + düğmesi × olur.
   3) GIF paneli: GIF'ler kademeli + bulanıktan netleşerek; seçili emoji kayar vurgu; ☆ kaydet yıldız patlaması; gönderilen GIF yazma kutusuna uçar.
   4) Emoji panelinden seçilen emoji yazma kutusuna uçar; panel açılınca emojiler dalga gibi belirir.
   5) Arama: kenar çubuğunda yazınca sonuçlar kademeli; sohbette aramada sayaç zıplar, bulunan mesaj parlar (anim.css).
   6) Her düğme: basınca hafif içe çökme, dokunduğun yerden dalga (ripple). TEK dalga budur (material.js'teki kalktı); parmak kalkınca 130 ms'de biter.
   SÜRE KURALI (2026-12-24, kullanıcı: “bir yere tıkladığım zaman gecikmeli bir animasyon geliyor, ayarlarda özellikle”): tıklamadan doğan hiçbir hareket bırakıştan ~200 ms sonra sürmez, beklemeyle (delay) başlamaz. Ölçüm: audit/tp-test/tik.js.
   7) Sekme / bölümlü düğmelerde (.seg, .sb-tabs, .st-n, .lk-nav, GIF emoji şeridi) seçili vurgu eskisinden yenisine KAYAR.
   8) Ana ekran açılınca bölümleri kademeli gelir (ayarlar sayfasının kendi kademesi var: index.html shAnim). */
const Anim=(()=>{
  const D=document,root=D.documentElement;
  const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||root.dataset.motion==='off';
  const SP='cubic-bezier(.2,.9,.3,1)',BO='cubic-bezier(.34,1.56,.64,1)';
  const $=(s,r=D)=>r.querySelector(s),$$=(s,r=D)=>[...r.querySelectorAll(s)];
  /* telefonda Sade görünüm: sadece alttan kayan pencere kalır, geri kalan süs kapalı (KARARLAR 2026-12-23 “telefon hafif”) */
  const LT=()=>!!window.tpHafif?.();
  const busy=el=>!!el?.getAnimations?.().some(a=>a.playState==='running');
  const phone=()=>innerWidth<=640;

  /* kademeli giriş — süre ve bekleme burada topluca kısılır (2026-12-23, kullanıcı: “her animasyon olabildiğince gecikmesiz”) */
  function stagger(els,o={}){if(RM()||LT())return;const{y=10,x=0,s=.96,d=260,step=18,max=18,delay=0,e=SP,r=0}=o;
    els.slice(0,max).forEach((el,i)=>{try{el.animate([{opacity:0,translate:`${x}px ${y}px`,scale:s,rotate:r+'deg'},{opacity:1,translate:'0 0',scale:1,rotate:'0deg'}],{duration:d*.7,delay:(delay+i*step)*.4,easing:e,fill:'backwards'})}catch{}})}

  /* ── 1) pencereler ── */
  const OVL='.sh-bg,.memo-bg,.pcard-bg,.wa-bg,.rc-bg,.lk-cbg';
  function overlay(bg){requestAnimationFrame(()=>{if(!bg.isConnected||RM())return;const p=bg.querySelector(':scope>.sh,:scope>.mh,:scope>.pcard,:scope>.rc-d,:scope>div')||bg.firstElementChild;if(!p)return;
    if(!busy(p)&&!busy(bg)){bg.animate([{opacity:0},{opacity:1}],{duration:140,easing:'ease-out'});
      /* telefonda alta yapışık pencere: gerçek alt sayfa gibi ekranın altından kayar (yarı saydam sıçrama yok) */
      const dock=phone()&&Math.abs(p.getBoundingClientRect().bottom-innerHeight)<6;
      p.animate(dock?[{translate:'0 100%'},{translate:'0 0'}]:[{opacity:0,scale:.92,translate:'0 18px'},{opacity:1,scale:1.012,translate:'0 0',offset:.7},{opacity:1,scale:1,translate:'0 0'}],{duration:dock?260:240,easing:dock?'cubic-bezier(.2,.85,.25,1)':SP})}
    const b=p.querySelector('.sh-b,.st-b')||p;stagger([...b.children].filter(x=>x.offsetParent!==null),{y:8,step:8,max:10,d:240})})}

  /* ── 2) açılır menüler ── */
  function popover(p){requestAnimationFrame(()=>{if(!p.isConnected||RM())return;if(LT()){if(p.querySelector('.ch-plm'))$$('[data-ch=plus]').forEach(b=>b.classList.add('an-open'));return}
    const qr=$$('.ch-qrr>button',p);if(qr.length)stagger(qr,{y:8,s:.5,step:12,d:280,e:BO,r:-20});
    const it=$$('[role=menuitem],.ch-qa>button,.ch-mm>button',p);if(it.length)stagger(it,{y:4,x:-4,step:6,max:16,d:200});
    if(p.matches('.ch-gp')){stagger($$('.ch-gtg>button',p),{y:8,s:.4,step:12,d:340,e:BO,max:24,delay:40});stagger($$('.ch-gps,.ch-gpn',p),{y:6,d:240,step:60})}
    if(p.matches('.ch-ep')){const em=$$('[data-emo]',p).filter(x=>x.offsetParent!==null).slice(0,48);stagger(em,{y:6,s:.4,step:5,d:300,e:BO,max:48,delay:30})}
    if(p.querySelector('.ch-plm'))$$('[data-ch=plus]').forEach(b=>b.classList.add('an-open'))})}

  /* ── 3) GIF'ler: yeni hücreler (sonsuz kaydırmada da) ── */
  let GQ=[];const gifFlush=()=>{const l=GQ;GQ=[];l.sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top);
    stagger(l,{y:16,s:.9,step:22,max:24,d:380});l.forEach(c=>{const im=c.querySelector('img');if(im&&!im.complete){c.classList.add('an-ld');const ok=()=>c.classList.remove('an-ld');im.addEventListener('load',ok,{once:true});im.addEventListener('error',ok,{once:true})}})};
  function burst(x,y,col='#FFC83D',n=10){if(RM()||LT())return;for(let i=0;i<n;i++){const d=D.createElement('i'),a=i/n*Math.PI*2+Math.random()*.4,r=22+Math.random()*16;d.className='an-sp';d.style.cssText=`left:${x}px;top:${y}px;background:${col}`;D.body.append(d);
      d.animate([{translate:'-50% -50%',scale:1,opacity:1},{translate:`calc(-50% + ${Math.cos(a)*r}px) calc(-50% + ${Math.sin(a)*r}px)`,scale:.2,opacity:0}],{duration:520+Math.random()*180,easing:'cubic-bezier(.1,.8,.3,1)'}).finished.then(()=>d.remove(),()=>d.remove())}}
  /* bir şeyi (GIF resmi / emoji) yazma kutusuna uçur */
  function fly(src,html){if(RM()||LT())return;const to=$('.ch-f textarea')||$('.ch-f');if(!to||!src)return;const a=src.getBoundingClientRect(),b=to.getBoundingClientRect();if(!a.width||!b.width)return;
    const g=D.createElement('div');g.className='an-fly';g.style.cssText=`left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`;g.innerHTML=html;D.body.append(g);
    const dx=b.left+Math.min(b.width/2,80)-a.left-a.width/2,dy=b.top+b.height/2-a.top-a.height/2,up=Math.min(-40,dy*.35);
    g.animate([{translate:'0 0',scale:1,opacity:1,rotate:'0deg'},{translate:`${dx*.5}px ${dy*.5+up}px`,scale:.7,opacity:1,rotate:'-8deg',offset:.5},{translate:`${dx}px ${dy}px`,scale:.18,opacity:0,rotate:'6deg'}],{duration:560,easing:'cubic-bezier(.45,0,.2,1)'}).finished.then(()=>g.remove(),()=>g.remove())}

  /* ── gözlemci: yeni eklenen parçalar ── */
  /* ana ekran sadece GİRİLİNCE kademeli gelir (arka planda yeniden çizilince değil): önceki turda .hm-x zaten varsa yeniden çizimdir */
  let HM=false;
  new MutationObserver(ms=>{if(RM()){HM=!!$('.hm-x');return}
    if(LT()){for(const m of ms){if(m.target!==D.body)continue;for(const n of m.addedNodes)if(n.nodeType===1){if(n.matches(OVL))overlay(n);else if(n.matches('.ch-pop'))popover(n)}for(const n of m.removedNodes)if(n.nodeType===1&&n.matches('.ch-pop')&&!$('.ch-pop .ch-plm'))$$('.an-open').forEach(b=>b.classList.remove('an-open'))}return}const lists=new Map(),hm0=HM;
    for(const m of ms){for(const n of m.addedNodes){
      if(n.nodeType===3){const p=n.parentElement;if(p?.matches('.ch-sr output')&&p.textContent)p.animate([{scale:1.35},{scale:1}],{duration:320,easing:BO});continue}
      if(n.nodeType!==1)continue;
      if(n.parentElement===D.body){if(n.matches(OVL))overlay(n);else if(n.matches('.ch-pop'))popover(n);continue}
      if(n.matches('.ch-gcl>[data-gif]')){if(!GQ.length)requestAnimationFrame(gifFlush);GQ.push(n);continue}
      if(n.matches('.ch-gcl')){const c=$$(':scope>[data-gif]',n);if(c.length){if(!GQ.length)requestAnimationFrame(gifFlush);GQ.push(...c)}continue}
      if(n.matches('.ch-ac>button')){const w=n.parentElement,t=performance.now();if(w._anB!==ms){w._anF=!w._anAt||t-w._anAt>900;w._anB=ms}w._anAt=t;if(w._anF)(lists.get(n.parentElement)||lists.set(n.parentElement,[]).get(n.parentElement)).push(n);continue}
      if(n.matches('.ch-gk,.ch-gse,.ch-gpg>p,.ch-gsk,.ch-e')){n.animate([{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0'}],{duration:300,easing:SP});continue}
      if(!hm0&&(n.matches('.hm-x')||n.querySelector?.('.hm-x'))){for(const x of n.matches('.hm-x')?[n]:$$('.hm-x',n))lists.set(x,[...x.children]);continue}}
      for(const n of m.removedNodes)if(n.nodeType===1&&n.matches?.('.ch-pop')&&!$('.ch-pop .ch-plm'))$$('.an-open').forEach(b=>b.classList.remove('an-open'))}
    let k=0;for(const [,l] of lists){stagger(l,{y:8,step:10,max:12,d:260,delay:k*20});k++}HM=!!$('.hm-x')}).observe(D.body,{childList:true,subtree:true});

  /* ── 6) bas + dalga ── */
  const PRESS='button,.btn,[role=button],[role=tab],[role=menuitem],a.lnk,label.btn,.sb-r';
  const NOPRESS='.mk,input,textarea,select,.ch-list .ch-m,.stage,canvas';
  let PR=null;
  D.addEventListener('pointerdown',e=>{if(RM()||LT()||e.button>0)return;const el=e.target.closest?.(PRESS);if(!el||el.disabled||el.closest(NOPRESS)||el.matches(NOPRESS))return;
    const r=el.getBoundingClientRect();if(r.width>900||r.height>260)return;
    PR?.a?.cancel();const big=r.width*r.height>9000;PR={el,a:el.animate([{scale:1},{scale:big?.985:.93}],{duration:80,easing:'ease-out',fill:'forwards'})};
    /* dalga: düğmenin üstünde, onun köşesiyle kırpılmış sabit katman (düğmenin yerleşimine dokunmaz) */
    const cs=getComputedStyle(el),w=D.createElement('div');w.className='an-rp';w.style.cssText=`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${cs.borderRadius};color:${cs.color}`;
    const c=D.createElement('i'),R0=Math.hypot(Math.max(e.clientX-r.left,r.right-e.clientX),Math.max(e.clientY-r.top,r.bottom-e.clientY));c.style.cssText=`left:${e.clientX-r.left-R0}px;top:${e.clientY-r.top-R0}px;width:${R0*2}px;height:${R0*2}px`;
    w.append(c);D.body.append(w);c.animate([{scale:.2,opacity:.2},{scale:1,opacity:.14}],{duration:200,easing:'cubic-bezier(.2,.6,.3,1)',fill:'forwards'});
    const end=()=>{removeEventListener('pointerup',end,true);removeEventListener('pointercancel',end,true);w.animate([{opacity:1},{opacity:0}],{duration:130,fill:'forwards'}).finished.then(()=>w.remove(),()=>w.remove());
      if(PR?.el===el){PR.a.cancel();el.animate([{scale:big?.985:.93},{scale:1}],{duration:130,easing:'ease-out'});PR=null}};
    addEventListener('pointerup',end,true);addEventListener('pointercancel',end,true)},true);

  /* ── 7) kayan seçili vurgu ── */
  const GL='.seg,.sb-tabs,.st-n,.lk-nav,.ch-gtg';
  const selOf=c=>c&&$(':scope>[aria-pressed=true],:scope>[aria-selected=true]',c);
  let G0=null;
  D.addEventListener('pointerdown',e=>{const c=e.target.closest?.(GL);G0=null;if(!c||RM()||LT())return;const s=selOf(c);if(s)G0={r:s.getBoundingClientRect(),x:e.clientX,y:e.clientY}},true);
  D.addEventListener('click',e=>{if(!G0||RM())return;const g=G0;G0=null;setTimeout(()=>{const hit=D.elementFromPoint(g.x,g.y),c=hit?.closest(GL),s=selOf(c);if(!s)return;const n=s.getBoundingClientRect();
      if(Math.abs(n.left-g.r.left)<2&&Math.abs(n.top-g.r.top)<2)return;const cr=c.getBoundingClientRect(),cs=getComputedStyle(s),bgc=cs.backgroundColor,sh=cs.boxShadow;
      if((!bgc||bgc==='rgba(0, 0, 0, 0)')&&(!sh||sh==='none'))return; /* alt çizgili sekmeler: vurgusu kendi çizgisi */
      s.style.transition='none';/* yoksa hap yerine oturunca düğmenin kendi zemini saydamdan bir daha soluklaşıp geliyordu (ayarlarda “gecikmeli” görünen buydu) */
      c.classList.add('an-gl');const p=D.createElement('i');p.className='an-pill';p.style.cssText=`left:${n.left-cr.left-c.clientLeft+c.scrollLeft}px;top:${n.top-cr.top-c.clientTop+c.scrollTop}px;width:${n.width}px;height:${n.height}px;border-radius:${cs.borderRadius};background:${bgc};box-shadow:${sh}`;c.prepend(p);
      p.animate([{translate:`${g.r.left-n.left}px ${g.r.top-n.top}px`,width:g.r.width+'px',height:g.r.height+'px'},{translate:'0 0',width:n.width+'px',height:n.height+'px'}],{duration:150,easing:SP}).finished.then(fin,fin);
      function fin(){c.classList.remove('an-gl');p.remove();void s.offsetWidth;s.style.transition=''}},0)},true);

  /* ── 3b) GIF: ☆ patlaması ve uçan GIF; 4) uçan emoji ── */
  D.addEventListener('click',e=>{if(RM())return;
    const st=e.target.closest?.('[data-gst]');if(st){setTimeout(()=>{if(st.classList.contains('on')){const r=st.getBoundingClientRect();burst(r.left+r.width/2,r.top+r.height/2);st.animate([{scale:.4,rotate:'-40deg'},{scale:1.4,rotate:'10deg',offset:.6},{scale:1,rotate:'0deg'}],{duration:480,easing:BO})}},0);return}
    const gf=e.target.closest?.('.ch-gp [data-gif]');if(gf){const im=gf.querySelector('img');if(im)fly(gf,`<img src="${im.src}" alt="">`);return}
    const em=e.target.closest?.('.ch-ep [data-emo]');if(em){fly(em,`<span>${em.innerHTML}</span>`);return}
    const tg=e.target.closest?.('.ch-gtg>button');if(tg)tg.animate([{rotate:'0deg',scale:1},{rotate:'-14deg',scale:1.3,offset:.35},{rotate:'8deg',scale:1.1,offset:.7},{rotate:'0deg',scale:1}],{duration:240,easing:'ease-out'})},true);

  /* ── 5) kenar çubuğunda arama: sonuçlar kademeli ── */
  let SQ=0;D.addEventListener('input',e=>{if(e.target.id!=='sbq'||RM())return;clearTimeout(SQ);SQ=setTimeout(()=>requestAnimationFrame(()=>stagger($$('#sbl .sb-r').filter(x=>x.offsetParent!==null),{y:8,x:-8,step:24,max:12,d:280})),60)});

  return{stagger,burst,fly,RM}})();
window.Anim=Anim;
