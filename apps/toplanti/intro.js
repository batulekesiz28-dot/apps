/* Açılış animasyonu — Origo logosu (kullanıcının iki görselinden).
   Akış: siyah sahne → sağdan/soldan ince ışık çizgileri gelir, logonun 4 yaprağını çizer → ortada buluşma parlaması →
   yapraklar mor dolar, sola turkuaz / sağa bakır renge döner → “Origo” harf harf yükselir → köşelerdeki büyük daireler
   süzülür → hepsi yumuşakça açılır, uygulama görünür.
   Her açılışta oynar (sekme arkadayken açıldıysa ya da Ayarlar’da animasyon kapalıysa oynamaz; hareketi azalt açıksa sakin sürüm). Tık, dokunuş ya da tuş geçer.
   Bütün hareket WAAPI + transform/opacity (dolgu renkleri ve çizgi çizimi hariç) → 60 kare/sn.
   Test: window.Intro.seek(ms) zaman çizelgesini o ana sarar ve durdurur; Intro.play() yeniden oynatır. */
(()=>{
  /* OFF = uygulamanın kendi “animasyon kapalı” ayarı → hiç oynamaz. CALM = işletim sisteminde hareketi azalt (Windows'ta
     “Animasyon efektleri” kapalıyken de bu olur) → sakin sürüm: hazır logo yumuşakça belirir ve söner, uçan çizgi yok */
  const OFF=()=>document.documentElement.dataset.motion==='off',CALM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches,RM=()=>OFF()||CALM();
  const NS='http://www.w3.org/2000/svg';
  const EO='cubic-bezier(.22,1,.36,1)',EIO='cubic-bezier(.65,0,.35,1)',EIN='cubic-bezier(.55,0,.75,.2)';
  /* renkler: başta mor, sonda solda turkuaz, sağda bakır */
  const C={pL:'#C4B0FF',pD:'#5A2BD8',tL:'#B4EDE2',tD:'#2B7C70',cL:'#F0BE96',cD:'#874B29',ink:'#F5EDE3'};
  const T={draw:1250,meet:1180,fill:1180,tint:1450,word:1620,bg:1500,hold:3050,out:650}; /* ms */

  const css=`
#intro{position:fixed;inset:0;z-index:2147483000;background:#050507;overflow:hidden;cursor:pointer;contain:strict;-webkit-tap-highlight-color:transparent;user-select:none}
#intro .it-v{position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 45%,transparent 40%,rgba(0,0,0,.55) 100%);pointer-events:none}
#intro .it-c{position:absolute;border-radius:50%;will-change:transform,opacity}
#intro .it-c i{position:absolute;inset:0;border-radius:50%}
#intro .it-a{width:116%;height:150%;left:-68%;top:-122%}
#intro .it-a2{width:132%;height:168%;left:-76%;top:-131%;opacity:.4}
#intro .it-b{width:104%;height:150%;left:55%;top:71%}
#intro .it-b2{width:120%;height:168%;left:47%;top:62%;opacity:.4}
#intro .ip{background:radial-gradient(closest-side,rgba(10,6,24,0) 0,rgba(40,16,96,.05) 58%,rgba(70,34,170,.32) 90%,rgba(120,80,250,.62) 98.6%,rgba(176,146,255,.9) 99.7%,rgba(176,146,255,0) 100%)}
#intro .it-a .if,#intro .it-a2 .if{background:radial-gradient(closest-side,rgba(6,20,18,0) 0,rgba(20,64,56,.06) 58%,rgba(40,112,100,.34) 90%,rgba(84,168,152,.62) 98.6%,rgba(160,226,212,.85) 99.7%,rgba(160,226,212,0) 100%)}
#intro .it-b .if,#intro .it-b2 .if{background:radial-gradient(closest-side,rgba(22,12,6,0) 0,rgba(70,38,18,.06) 58%,rgba(128,76,42,.34) 90%,rgba(186,120,76,.62) 98.6%,rgba(240,186,142,.85) 99.7%,rgba(240,186,142,0) 100%)}
#intro svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
#intro .it-lg,#intro .it-p,#intro .it-fl,#intro .it-w text{transform-box:fill-box;transform-origin:center}
#intro .it-fl{mix-blend-mode:screen}
#intro .it-sk{position:absolute;right:max(18px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));font:500 12px/1 system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:rgba(245,237,227,.38);opacity:0;transition:opacity .4s}
#intro:hover .it-sk{opacity:1}
@media (hover:none){#intro .it-sk{display:none}}`;

  /* yaprak: merkez (0,0), uçlar 100 birimde; sx/sy = hangi çeyrek (-1 sol/üst). Dış kenar uçlarda incelir, ortada hafif şişkin;
     iç kenar ortadaki ✦ boşluğunu açan çeyrek daire (merkezi köşede). g = yapraklar arası yarım boşluk */
  const g=3.2;
  const P=(sx,sy,x,y)=>`${(sx*x).toFixed(2)},${(sy*y).toFixed(2)}`;
  function outline(sx,sy){const sw=sx*sy>0?1:0;
    return `M${P(sx,sy,100,g)} C${P(sx,sy,84,g+4)} ${P(sx,sy,72,41)} ${P(sx,sy,57,57)} C${P(sx,sy,41,72)} ${P(sx,sy,g+4,84)} ${P(sx,sy,g,100)}`+
      ` L${P(sx,sy,g,50)} A47 47 0 0 ${sw} ${P(sx,sy,50,g)} L${P(sx,sy,100,g)}`}
  /* gelen çizgi: ekran dışından yaprağın yan ucuna (sola/sağa), oradan yaprağın çevresini dolaşır */
  const entry=(sx,sy)=>`M${P(sx,sy,1250,330)} C${P(sx,sy,760,330)} ${P(sx,sy,330,g)} ${P(sx,sy,100,g)} `;
  const QS=[[-1,-1,'L'],[1,-1,'R'],[-1,1,'L'],[1,1,'R']];

  function build(){
    const el=document.createElement('div');el.id='intro';el.setAttribute('role','img');el.setAttribute('aria-label','Origo');
    el.innerHTML=`<div class="it-c it-a2"><i class="ip"></i><i class="if"></i></div><div class="it-c it-a"><i class="ip"></i><i class="if"></i></div>
<div class="it-c it-b2"><i class="ip"></i><i class="if"></i></div><div class="it-c it-b"><i class="ip"></i><i class="if"></i></div>
<div class="it-v"></div>
<svg viewBox="-480 -320 960 640" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
<defs>
 <linearGradient id="itLn" gradientUnits="userSpaceOnUse" x1="-900" y1="0" x2="900" y2="0">
  <stop offset="0" stop-color="#6D3BF0" stop-opacity="0"/><stop offset=".38" stop-color="#9B7BFF"/><stop offset=".5" stop-color="#F3EEFF"/><stop offset=".62" stop-color="#9B7BFF"/><stop offset="1" stop-color="#6D3BF0" stop-opacity="0"/></linearGradient>
 ${QS.map(([sx,sy,s],i)=>`<linearGradient id="itG${i}" x1="${sx<0?0:1}" y1="${sy<0?0:1}" x2="${sx<0?.85:.15}" y2="${sy<0?.85:.15}"><stop offset="0" stop-color="${C.pL}"/><stop offset="1" stop-color="${C.pD}"/></linearGradient>`).join('')}
 <radialGradient id="itFl"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#CDB8FF" stop-opacity=".75"/><stop offset="1" stop-color="#7C4DFF" stop-opacity="0"/></radialGradient>
 <filter id="itGl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>
<g class="it-cm" fill="none" stroke="url(#itLn)" stroke-width="1.1" stroke-linecap="round" filter="url(#itGl)">
 ${[[-1,-150,-30],[-1,190,40],[-1,-330,-12],[1,-170,25],[1,210,-35],[1,320,10]].map(([s,y,b])=>`<path pathLength="1" d="M${s*1500},${y} C${s*700},${y+b*4} ${s*260},${-95+b} 0,-95"/>`).join('')}
</g>
<g class="it-lg">
 <g transform="translate(0 -95) scale(1.12)">
  ${QS.map(([sx,sy],i)=>`<path class="it-p" d="${outline(sx,sy)}" fill="url(#itG${i})" opacity="0"/>`).join('')}
  <g fill="none" stroke="url(#itLn)" stroke-width="1.15" stroke-linejoin="round" stroke-linecap="round" filter="url(#itGl)" class="it-ln">
   ${QS.map(([sx,sy])=>`<path pathLength="1" d="${entry(sx,sy)}${outline(sx,sy).slice(outline(sx,sy).indexOf('C'))}"/>`).join('')}
  </g>
 </g>
 <circle class="it-fl" cx="0" cy="-95" r="150" fill="url(#itFl)" opacity="0"/>
</g>
<g class="it-w" fill="${C.ink}"><text class="it-ms" x="0" y="196" text-anchor="middle" font-size="142" opacity="0">Origo</text></g>
</svg><span class="it-sk">Geç</span>`;
    return el}

  let EL=null,AN=[],OUT=null,DONE=false,FONT=false,TM=0;
  const font=`400 150px Outfit`;
  function letters(svg){
    /* “Origo” harflerini ayrı ayrı yerleştir (her biri kendi zamanında yükselsin) — ölçüm yazı tipi yüklenince yenilenir */
    const ms=svg.querySelector('.it-ms'),w=svg.querySelector('.it-w');ms.style.fontFamily='Outfit,var(--fontT),system-ui,sans-serif';
    w.querySelectorAll('.it-l').forEach(e=>e.remove());const s='Origo';
    for(let i=0;i<s.length;i++){let x=0;try{x=ms.getStartPositionOfChar(i).x}catch{}
      const t=document.createElementNS(NS,'text');t.setAttribute('class','it-l');t.setAttribute('x',x.toFixed(2));t.setAttribute('y','196');t.setAttribute('font-size','142');
      t.style.fontFamily=ms.style.fontFamily;t.textContent=s[i];w.append(t)}
    return [...w.querySelectorAll('.it-l')]}

  function anims(){const A=[],q=s=>EL.querySelector(s),qa=s=>[...EL.querySelectorAll(s)];
    const add=(e,k,o)=>{const a=e.animate(k,{fill:'both',...o});A.push(a);return a};
    /* 1) gelen kuyruklu yıldızlar: sağdan soldan geçip merkezde söner */
    qa('.it-cm path').forEach((p,i)=>{p.style.strokeDasharray='.16 1.4';add(p,[{strokeDashoffset:.16,opacity:0},{opacity:1,offset:.15},{opacity:.9,offset:.8},{strokeDashoffset:-1,opacity:0}],{duration:1150+i%3*90,delay:60+i*55,easing:EIO})});
    /* 2) yaprak çizgileri: ekran dışından gelir, yaprağın çevresini çizer, sonra kuyruk geri çekilir; dolgu gelince söner */
    qa('.it-ln path').forEach((p,i)=>{const a=p.getTotalLength();
      /* giriş payı: yol uzunluğu içinde girişin oranı (kuyruğu geri çekmek için) */
      const d=p.getAttribute('d'),cut=d.indexOf('C',d.indexOf('C')+1);const tmp=document.createElementNS(NS,'path');tmp.setAttribute('d',d.slice(0,cut).trim());
      const e=Math.min(.9,tmp.getTotalLength()/a);p.style.strokeDasharray='1 1';
      add(p,[{strokeDashoffset:1},{strokeDashoffset:0,offset:.72},{strokeDashoffset:-e}],{duration:T.draw+260,delay:120+i*70,easing:EIO});
      add(p,[{opacity:1},{opacity:0}],{duration:520,delay:T.fill+260,easing:'ease-in'})});
    /* 3) buluşma parlaması */
    add(q('.it-fl'),[{opacity:0,transform:'scale(.2)'},{opacity:.95,transform:'scale(.75)',offset:.25},{opacity:0,transform:'scale(1.35)'}],{duration:1100,delay:T.meet,easing:EO});
    /* 4) yapraklar: merkeze yakın başlayıp yerine açılır (araları kapanık → açılan çiçek) */
    qa('.it-p').forEach((p,i)=>{const [sx,sy]=QS[i];
      add(p,[{opacity:0,transform:`translate(${-sx*9}px,${-sy*9}px) scale(.82)`},{opacity:1,offset:.45},{opacity:1,transform:'none'}],{duration:1050,delay:T.fill+i*40,easing:EO})});
    /* 5) renk: mor → solda turkuaz, sağda bakır (degrade duraklarının rengi) */
    QS.forEach(([sx,sy,s],i)=>{const st=qa(`#itG${i} stop`),L=s==='L'?C.tL:C.cL,D=s==='L'?C.tD:C.cD;
      add(st[0],[{stopColor:C.pL},{stopColor:L}],{duration:1100,delay:T.tint,easing:EIO});add(st[1],[{stopColor:C.pD},{stopColor:D}],{duration:1100,delay:T.tint,easing:EIO})});
    /* 6) logo hafif nefes: yerine otururken çok az büyür */
    add(q('.it-lg'),[{transform:'scale(.94)'},{transform:'scale(1)'}],{duration:2200,delay:T.fill-200,easing:EO});
    /* 7) Origo: harfler aşağıdan bulanık yükselir, krem renge oturur */
    qa('.it-l').forEach((t,i)=>{add(t,[{opacity:0,transform:'translateY(38px)',filter:'blur(10px)'},{opacity:1,transform:'none',filter:'blur(0)'}],{duration:900,delay:T.word+i*70,easing:EO})});
    /* 8) köşelerdeki daireler: köşeden süzülür, mordan turkuaz/bakıra döner */
    [['.it-a',-1,-1,0],['.it-a2',-1,-1,120],['.it-b',1,1,60],['.it-b2',1,1,180]].forEach(([s,x,y,d])=>{const c=q(s);
      add(c,[{transform:`translate(${x*12}%,${y*12}%) scale(.94)`,opacity:0},{opacity:1,offset:.5},{transform:'none',opacity:1}],{duration:1500,delay:T.bg+d,easing:EO});
      add(c.querySelector('.if'),[{opacity:0},{opacity:1}],{duration:1000,delay:T.bg+500+d,easing:EIO});
      add(c.querySelector('.ip'),[{opacity:1},{opacity:.0}],{duration:1000,delay:T.bg+650+d,easing:EIO})});
    return A}

  function finish(){if(DONE)return;DONE=true;const e=EL;
    try{dispatchEvent(new CustomEvent('intro-done'))}catch{}
    if(!e){return}
    const end=()=>{e.remove();EL=null;AN=[]};
    if(OFF()){end();return}
    if(CALM()){OUT=e.animate([{opacity:1},{opacity:0}],{duration:420,easing:'ease',fill:'forwards'});OUT.finished.then(end,end);setTimeout(end,900);return}
    /* çıkış: logo ve yazı hafif büyüyüp bulanıklaşır, daireler dışarı açılır, perde söner; altta uygulama hafifçe yerine oturur */
    const o={fill:'forwards',duration:T.out,easing:EIN};
    e.querySelector('svg').animate([{transform:'none',filter:'blur(0)',opacity:1},{transform:'scale(1.07)',filter:'blur(6px)',opacity:0}],o);
    e.querySelectorAll('.it-c').forEach((c,i)=>c.animate([{scale:'1'},{scale:'1.18'}],{...o,duration:T.out+150}));
    OUT=e.animate([{opacity:1},{opacity:0}],{duration:T.out+120,delay:120,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});
    OUT.finished.then(end,end);setTimeout(end,T.out+900);
    const app=document.getElementById('app');if(app)app.animate([{opacity:0,transform:'scale(.985)'},{opacity:1,transform:'none'}],{duration:T.out+260,delay:140,easing:EO,fill:'backwards'})}

  function play(){
    if(EL)EL.remove();DONE=false;
    if(!document.getElementById('itCss')){const s=document.createElement('style');s.id='itCss';s.textContent=css;document.head.append(s)}
    EL=build();(document.body||document.documentElement).prepend(EL);
    /* dikey ekranda (telefon) sahne daha yakın: logo ve yazı ekranı doldursun */
    const fitVB=()=>{if(!EL)return;const sv=EL.querySelector('svg'),r=innerWidth/Math.max(1,innerHeight);sv.setAttribute('viewBox',r<.8?'-300 -330 600 660':r<1.15?'-390 -320 780 640':'-480 -320 960 640')};
    fitVB();addEventListener('resize',fitVB);
    letters(EL.querySelector('svg'));AN=anims();
    const calm=CALM(),still=()=>AN.forEach(a=>{a.pause();a.currentTime=T.hold-50});
    if(calm){still();EL.animate([{opacity:0},{opacity:1}],{duration:450,easing:'ease'})}
    /* yazı tipi geç gelirse harfleri yeniden ölç (görünmeden önce) */
    if(!FONT&&document.fonts)document.fonts.load(font,'Origo').then(()=>{FONT=true;if(!EL||DONE)return;if(calm){AN.forEach(a=>a.cancel());letters(EL.querySelector('svg'));AN=anims();still();return}const now=AN[0]?.currentTime||0;if(now<T.word-60){AN.forEach(a=>a.cancel());letters(EL.querySelector('svg'));AN=anims();AN.forEach(a=>a.currentTime=now)}}).catch(()=>{});
    const skip=e=>{if(e.type==='keydown'&&['Shift','Control','Alt','Meta'].includes(e.key))return;off();finish()},
      off=()=>{removeEventListener('keydown',skip,true);EL?.removeEventListener('pointerdown',skip)};
    addEventListener('keydown',skip,true);EL.addEventListener('pointerdown',skip);
    clearTimeout(TM);TM=setTimeout(()=>{off();finish()},calm?1700:T.hold)}

  /* yazı tipi: Outfit (yalnızca O r i g harfleri, küçük dosya) */
  if(!document.getElementById('itFont')){const l=document.createElement('link');l.id='itFont';l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Outfit:wght@400&display=block&text=Origo';document.head.append(l)}

  window.Intro={play,finish,seek(ms){clearTimeout(TM);AN.forEach(a=>{a.pause();a.currentTime=ms})},get on(){return !!EL&&!DONE}};
  if(document.visibilityState==='hidden'||OFF()){DONE=true;return}
  play();
})();
