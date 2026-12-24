/* Tanıtım filmi (2026-12-08 — kullanıcı: “yeni gelen herkese fragman gibi, bol animasyonlu, aşırı kaliteli YouTube videosu tarzında, bütün özellikleri özetlesin”).
   2026-12-24 yeni film (kullanıcı: “müzikleri çok kötü, çoğu özelliği anlatmıyor; mesajların üstünde kar birikmesinden ekran kontrolüne kadar 1–2 dk'da her özelliği anlatsın”).
   Video DOSYASI değil: DOM + WAAPI + tuval ile çizilen ~118 sn'lik film (her ekranda keskin). Müzik ve efektler tek dosya: fragman.mp3 (tools/toplanti-fragman).
   Zaman çizelgesi: bütün animasyonlar açılışta kendi gecikmeleriyle kurulur (fill both, duraklatılmış); oynatıcı hepsini birlikte oynatır / durdurur / sarar.
   KURAL: bir öğede aynı özelliği iki animasyon sürmez (fill both çakışır) — çok aşamalı hareket tek K() ile, farklı özellikler ayrı K() olabilir.
   Tuval sahneleri `paint(tuval,t0,t1,w,h,f)`: `f(c,t)` YALNIZ t'den çizer (rastgele/saat yok; `hs(n)` sabit rastgele) → sarınca aynı kare. Sadece sahnesi görünürken çizilir.
   Ölçü: 1em = 10 tasarım pikseli; yatayda 160×90em, dikeyde (telefon) 90×160em sahne, ölçek --fs (fit). Sahneler `sc()`, metin `Wd()`+`rise()`.
   120 BPM: sahne geçişleri .5+2k sn. Sahne kaydırmak için `O` (saniye) sahnenin başında değişir; CH/HITS/END ve fragman.mp3 de aynı saniyelere göre — birini değiştirirsen `tools/toplanti-fragman/mix.py`'yi de.
   Yeni kullanıcıya (News.old değil, denetim değil, davet bağlantısı değil) açılış animasyonundan sonra BİR KEZ kendiliğinden (toplanti:trailer);
   o sırada Kişiselleştir (look.js onboard) ve rehber (tour.js) bekler. Giriş: [data-trailer] (ana ekran “Tanıtımı izle”, Rehber).
   API: Trailer.open({auto}), close(), seek(sn) (test: o ana sarar, durdurur), pending, on. Klavye: Boşluk/K, ← →, J L, M, F, Esc, 0–9. */
const Trailer=(()=>{
  const OFF=()=>document.documentElement.dataset.motion==='off',CALM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SEEN='toplanti:trailer',SND='toplanti:trlsnd';
  const EO='cubic-bezier(.22,1,.36,1)',EIN='cubic-bezier(.55,0,.75,.2)',EIO='cubic-bezier(.65,0,.35,1)',BK='cubic-bezier(.34,1.56,.64,1)',SNAP='cubic-bezier(.16,1,.3,1)',LIN='linear';
  const T=118;
  const CH=[[0,'Giriş'],[8.5,'Görüşme'],[16.5,'Ses'],[22.5,'Sohbet'],[32.5,'Canlı mesajlar'],[40.5,'Zippo'],[44.5,'Oyunlar'],[52.5,'Birlikte izle'],[58.5,'Altyazı ve özet'],[64.5,'Yardımcı'],[68.5,'Çiz ve kaydet'],[74.5,'Ekran kontrolü'],[80.5,'Kişiselleştir'],[86.5,'Kendi arayüzün'],[92.5,'Profilin'],[98.5,'Her cihazda'],[104.5,'Daha fazlası'],[110.5,'Başla']];
  const HITS=[.5,1.2,1.9,4.5,37.5,45.5,50,110.5],END=110.5;
  let sd=1;const R=()=>{sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const $=(r,s)=>r.querySelector(s),$$=(r,s)=>[...r.querySelectorAll(s)];
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  let AN=[],M=null,EL=null,STG=null,paused=true,ended=false,auto=false,PEND=false,raf=0,idleT=0,lastFocus=null,fsOurs=false,O=0,PT=[],KD=null,KY=0;

  /* ── zaman çizelgesi yardımcıları (saniye) ── */
  function K(el,fr){if(!el)return null;const t0=fr[0][0]+O,t1=fr[fr.length-1][0]+O,D=Math.max(.001,t1-t0);
    const kf=fr.map(([t,p])=>{const o={...p},e=o.e;delete o.e;o.offset=Math.min(1,Math.max(0,(t+O-t0)/D));o.easing=e||EO;return o});
    const a=el.animate(kf,{delay:t0*1000,duration:D*1000,fill:'both'});a.pause();AN.push(a);return a}
  function L(el,kf,t0,dur,n,o={}){if(!el)return null;const a=el.animate(kf,{delay:(t0+O)*1000,duration:dur*1000,iterations:n,fill:'both',direction:o.dir||'alternate',easing:o.e||'ease-in-out'});a.pause();AN.push(a);return a}
  function WIN(el,t0,t1,fi=.15,fo=.15){const H={opacity:0,visibility:'hidden'},V='visible',fr=[];
    if(t0>0)fr.push([0,{...H,e:'steps(1)'}],/* steps şart: visibility ara değerde “visible” sayılır, sırası gelmemiş bütün sahneler boşuna çizilir */[t0,{opacity:0,visibility:V,e:LIN}]);else fr.push([0,{opacity:fi?0:1,visibility:V,e:LIN}]);
    fr.push([t0+fi,{opacity:1,visibility:V,e:LIN}],[t1-fo,{opacity:1,visibility:V,e:LIN}],[t1,{opacity:0,visibility:V}],[t1,H]);return K(el,fr)}
  const Wd=s=>s.split(' ').map(w=>{const g=/\*/.test(w),t=w.replace(/\*/g,'');return `<span class="w"><span class="wi${g?' grad':''}">${esc(t)}</span></span>`}).join(' ');
  function rise(root,t,st=.07,d=.8){$$(root,'.wi').forEach((e,i)=>K(e,[[t+i*st,{translate:'0 112%',rotate:'6deg',opacity:0,e:SNAP}],[t+i*st+d,{translate:'0 0',rotate:'0deg',opacity:1}]]))}
  const pop=(e,t,d=.55,f=.6)=>K(e,[[t,{scale:f,opacity:0,filter:'blur(8px)',e:BK}],[t+d,{scale:1,opacity:1,filter:'blur(0px)'}]]);
  const up=(e,t,d=.7,dy='1.4em')=>K(e,[[t,{translate:`0 ${dy}`,opacity:0,filter:'blur(6px)'}],[t+d,{translate:'0 0',opacity:1,filter:'blur(0px)'}]]);
  const draw=(p,t,d,e=EIO)=>K(p,[[t,{strokeDashoffset:'1',e}],[t+d,{strokeDashoffset:'0'}]]);
  const cap=(k,h,p,ch=[])=>`<div class="trl-cap"><div class="trl-k">${k}</div><h2 class="trl-h">${Wd(h)}</h2>${p?`<p class="trl-p">${p}</p>`:''}${ch.length?`<div class="trl-chips">${ch.map(c=>`<span class="trl-chip">${c}</span>`).join('')}</div>`:''}</div>`;
  function capA(s,t,tc){const c=$(s,'.trl-cap');if(!c)return;up($(c,'.trl-k'),t,.6,'.8em');rise($(c,'.trl-h'),t+.15);up($(c,'.trl-p'),t+.75);$$(c,'.trl-chip').forEach((e,i)=>pop(e,(tc??t+1.3)+i*.1,.5,.7))}
  /* sahne: tam ekran katman + ortalanmış sahne kutusu; yandan kayarak girer/çıkar, yavaş kamera itişi */
  function sc(id,t0,t1,html,o={}){const s=document.createElement('section');s.className='trl-sc trl-s-'+id;
    s.innerHTML=`<div class="trl-bgx"></div>${o.pre||''}<div class="trl-in"><div class="trl-zm">${html}</div></div>`;STG.append(s);WIN(s,t0,t1,o.fi??.12,o.fo??.14);
    const inn=$(s,'.trl-in'),X={r:'36em 0',l:'-36em 0',u:'0 -34em',d:'0 34em',n:'0 0'},wi=o.win||'r',wo=o.wout||'l',B=k=>k==='n'?'none':'blur(18px)';
    K(inn,[[t0,{translate:X[wi],filter:B(wi),e:SNAP}],[t0+.5,{translate:'0 0',filter:'none'}],[Math.max(t0+.51,t1-.34),{translate:'0 0',filter:'none',e:EIN}],[t1,{translate:X[wo],filter:B(wo)}]]);
    K(inn,[[t0,{scale:o.z0??1.05,e:LIN}],[t1,{scale:o.z1??1}]]);
    K($(s,'.trl-bgx'),[[t0,{translate:'-3% -2%',scale:1.12,e:LIN}],[t1,{translate:'3% 2%',scale:1}]]);return s}
  function logo(id){const L=window.Intro&&Intro.LOGO;if(!L)return '<div class="trl-nologo">Origo</div>';
    const g=L.FIN.map((c,i)=>{const d=L.GD[i];return `<linearGradient id="trl${id}${i}" gradientUnits="userSpaceOnUse" x1="${d[0]}" y1="${d[1]}" x2="${d[2]}" y2="${d[3]}"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient>`}).join('');
    return `<svg class="trl-logo" viewBox="-300 -215 600 570" aria-hidden="true"><defs>${g}</defs><circle class="sw" r="200" fill="none" stroke="#A8E6DA" stroke-width="3"/><circle class="sw2" r="200" fill="none" stroke="#E6B385" stroke-width="1.5"/>${L.PET.map((d,i)=>`<g class="pt"><path d="${d}" fill="url(#trl${id}${i})"/></g>`).join('')}<g class="wd" fill="${L.INK}" fill-rule="evenodd">${L.WORD.map(d=>`<path d="${d}"/>`).join('')}</g></svg>`}
  const sparks=(n,cls='trl-spk')=>`<div class="${cls}">${'<i></i>'.repeat(n)}</div>`;
  function burst(root,t,dist=[14,30],dur=.9){$$(root,'i').forEach((e,i,a)=>{const an=i/a.length*Math.PI*2+R()*.4,d=dist[0]+R()*(dist[1]-dist[0]);
    K(e,[[t,{translate:'0 0',scale:1.4,opacity:1,e:'cubic-bezier(.1,.7,.3,1)'}],[t+dur*(.7+R()*.3),{translate:`${(Math.cos(an)*d).toFixed(1)}em ${(Math.sin(an)*d).toFixed(1)}em`,scale:.2,opacity:0}]])})}
  const av=(n,h)=>`<span class="trl-av" style="--h:${h}"><b>${n[0]}</b></span>`;

  /* tuval sahnesi: f(c, t) — t sahnenin yerel saniyesi; her şey t'den hesaplanır (durdur/sar bozulmaz). Koordinat: tasarım pikseli (w×h) */
  function paint(cv,t0,t1,w,h,f){if(cv)PT.push({cv,a:t0+O,b:t1+O,w,h,f})}
  const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ss=x=>{x=cl(x);return x*x*(3-2*x)},hs=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};

  const box=(c,x,y,w,h,r,f)=>{c.beginPath();c.roundRect(x,y,Math.max(0,w),Math.max(0,h),r);if(f){c.fillStyle=f;c.fill()}},
    say=(c,s,x,y,z,w=600,k='#F4F1EC',al='left')=>{c.font=`${w} ${z}px Geist,Twemoji,system-ui,sans-serif`;c.textAlign=al;c.textBaseline='middle';c.fillStyle=k;c.fillText(s,x,y)},
    face=(c,x,y,r,n,h)=>{const g=c.createRadialGradient(x-r*.4,y-r*.5,0,x,y,r*1.4);g.addColorStop(0,`hsl(${h} 75% 72%)`);g.addColorStop(1,`hsl(${h} 60% 40%)`);c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=g;c.fill();if(n)say(c,n,x,y+r*.05,r*.95,800,'#fff','center')},
    ptr=(c,x,y,s=1,dn=0,nm='',k='#E6B385')=>{c.save();c.translate(x,y);if(dn){c.beginPath();c.arc(0,0,8+34*dn,0,7);c.strokeStyle=k;c.globalAlpha=1-dn;c.lineWidth=4;c.stroke();c.globalAlpha=1}c.scale(s,s);c.beginPath();c.moveTo(0,0);c.lineTo(30,18);c.lineTo(16,21);c.lineTo(9,34);c.closePath();c.fillStyle='#fff';c.strokeStyle='#0B0C10';c.lineWidth=2.4;c.lineJoin='round';c.fill();c.stroke();if(nm){c.font='700 17px Geist,system-ui';const w=c.measureText(nm).width+20;box(c,26,34,w,29,8,k);say(c,nm,36,49,17,700,'#0B0C10')}c.restore()},
    CV='<canvas class="trl-cv" aria-hidden="true"></canvas>';

  /* ── sahneler (O: sahnenin filmdeki kayması — eski sahneler kendi saniyeleriyle yazılı kaldı) ── */
  function build(){sd=1;O=0;PT=[];
    /* 0 · soğuk açılış: kelime kesmeleri, sonra “Hepsi tek bir yerde.” merkeze çöker */
    {const s=sc('cold',0,4.5,`<div class="trl-flare"></div>${['Konuş.','Gör.','Paylaş.'].map(w=>`<div class="trl-cw"><b class="trl-big">${w}</b></div>`).join('')}<div class="trl-cwh"><h2 class="trl-h c">${Wd('Hepsi tek *bir* yerde.')}</h2></div>`,{win:'n',wout:'n',fi:0,fo:.04,z0:1,z1:1.02});
      K($(s,'.trl-flare'),[[.05,{scale:'0 1',opacity:0,e:SNAP}],[.25,{opacity:1}],[.9,{scale:'1 1',opacity:.85,e:LIN}],[1.6,{opacity:0}]]);
      $$(s,'.trl-cw').forEach((e,i)=>{const t=.5+i*.7;K(e,[[t,{opacity:0,scale:1.35,filter:'blur(16px)'}],[t,{opacity:1,scale:1.35,filter:'blur(16px)',e:SNAP}],[t+.24,{opacity:1,scale:1,filter:'blur(0px)',e:LIN}],[t+.64,{opacity:1,scale:.95,filter:'blur(0px)'}],[t+.64,{opacity:0,scale:.95,filter:'blur(0px)'}]]);
        K($(e,'b'),[[t,{translate:'-.05em 0',e:'steps(1)'}],[t+.05,{translate:'.04em .02em',e:'steps(1)'}],[t+.1,{translate:'-.02em 0',e:'steps(1)'}],[t+.15,{translate:'0 0'}]])});
      const h=$(s,'.trl-cwh');rise(h,2.55,.09,.75);K(h,[[2.55,{scale:1,opacity:1,filter:'blur(0px)',e:LIN}],[4.12,{scale:1.09,opacity:1,filter:'blur(0px)',e:EIN}],[4.5,{scale:.15,opacity:0,filter:'blur(14px)'}]])}
    /* 1 · logo: dört yaprak dört köşeden döne döne gelir, şok dalgası, kıvılcım, yazı soldan açılır, sonra kamera logonun içinden geçer */
    {const s=sc('logo',4.5,8.5,`<div class="trl-lgw">${logo('a')}<div class="trl-tg"><b>${Wd('Toplantı')}</b><span>Arkadaşlarınla buluşmanın en güzel yolu.</span></div></div>${sparks(18)}<div class="trl-glm"></div>`,{win:'n',wout:'n',fi:.02,fo:.05,z0:1,z1:1.06});
      const SG=[[-1,-1],[1,-1],[-1,1],[1,1]];
      $$(s,'.pt').forEach((g,i)=>K(g,[[4.5,{translate:`${SG[i][0]*760}px ${SG[i][1]*560}px`,rotate:`${SG[i][0]*SG[i][1]*-160}deg`,opacity:0,filter:'blur(10px)',e:LIN}],[4.53,{opacity:1}],[4.98,{translate:`${-SG[i][0]*7}px ${-SG[i][1]*7}px`,rotate:'0deg',filter:'blur(0px)',e:'cubic-bezier(.2,.9,.3,1)'}],[5.25,{translate:'0px 0px',opacity:1}]]));
      K($(s,'.sw'),[[4.98,{scale:.1,opacity:.95,e:'cubic-bezier(.1,.8,.3,1)'}],[5.9,{scale:1.75,opacity:0}]]);K($(s,'.sw2'),[[5.08,{scale:.1,opacity:.7,e:'cubic-bezier(.1,.8,.3,1)'}],[6.2,{scale:2.3,opacity:0}]]);
      burst($(s,'.trl-spk'),4.98,[16,40],1.1);
      K($(s,'.wd'),[[5.3,{clipPath:'inset(-5% 100% -5% 0)',translate:'0 16px',e:EO}],[6.15,{clipPath:'inset(-5% 0% -5% 0)',translate:'0 0'}]]);
      rise($(s,'.trl-tg b'),6.15,.05,.7);up($(s,'.trl-tg span'),6.5,.7,'.6em');
      K($(s,'.trl-glm'),[[6.4,{translate:'-60em 0',opacity:0,e:EIO}],[6.5,{opacity:1}],[7.3,{translate:'60em 0',opacity:0}]]);
      K($(s,'.trl-zm'),[[8.02,{scale:1,opacity:1,filter:'none',e:EIN}],[8.5,{scale:2.8,opacity:0,filter:'blur(20px)'}]])}
    /* 2 · görüşme: 3B ızgara, konuşan parlar, ekran paylaşımı öne kayar, tepkiler yükselir */
    {const P=[['Ayşe',172],['Mert',28],['Deniz',265],['Sen',330]];
      const tile=([n,h])=>`<div class="trl-tl" style="--h:${h}"><div class="v"></div>${av(n,h)}<div class="nm">${n}</div><div class="mb">${'<i></i>'.repeat(4)}</div><div class="rg"></div></div>`;
      const s=sc('call',8.5,16.5,cap('Görüşme','Herkes. Net. *Akıcı.*','HD görüntü, 120 kare/sn ekran paylaşımı, gecikmesiz ses. Konuşan kişi kendiliğinden öne çıkar.',['4K’ya kadar','120 kare/sn ekran','Konuşan parlar','Yan yana düzen'])+
        `<div class="trl-vis"><div class="trl-grid">${P.map(tile).join('')}</div><div class="trl-shr"><div class="hd"><i></i><i></i><i></i><span>Ekran · Mert</span><em>1440p · 120 kare/sn</em></div><div class="cd">${[62,40,78,30,55,70,44,24,60,36].map((w,i)=>`<i style="--w:${w}%;--c:${['#A8E6DA','#E6B385','#B88CFA','#7FB8FF'][i%4]}"></i>`).join('')}</div></div><div class="trl-rx">${['❤️','😂','🔥','👏','😮','🎉','❤️','🔥'].map(e=>`<span>${e}</span>`).join('')}</div></div>`,{win:'r'});
      capA(s,8.85,10.4);
      $$(s,'.trl-tl').forEach((e,i)=>K(e,[[8.65+i*.12,{opacity:0,scale:.6,translate:'0 8em',e:BK}],[9.35+i*.12,{opacity:1,scale:1,translate:'0 0'}]]));
      K($(s,'.trl-grid'),[[8.5,{transform:'perspective(140em) rotateY(-26deg) rotateX(12deg)',e:LIN}],[16.5,{transform:'perspective(140em) rotateY(-7deg) rotateX(4deg)'}]]);
      const rg=$$(s,'.rg');[[0,9.9,11.3],[2,11.3,12.7],[1,12.7,14.1],[3,14.1,15.9]].forEach(([i,a,b])=>K(rg[i],[[a,{opacity:0,e:LIN}],[a+.15,{opacity:1}],[b-.15,{opacity:1,e:LIN}],[b,{opacity:0}]]));
      $$(s,'.mb').forEach((m,j)=>$$(m,'i').forEach((b,k)=>L(b,[{scale:'1 .25'},{scale:'1 1'}],9.9+j*1.4,.16+k*.04,40)));
      const sh=$(s,'.trl-shr');K(sh,[[12.9,{opacity:0,transform:'perspective(140em) translate3d(26em,6em,0) rotateY(-38deg)',e:SNAP}],[13.7,{opacity:1,transform:'perspective(140em) translate3d(9em,9em,8em) rotateY(-14deg)',e:LIN}],[16.5,{opacity:1,transform:'perspective(140em) translate3d(7em,8em,10em) rotateY(-8deg)'}]]);
      $$(sh,'.cd i').forEach((e,i)=>K(e,[[13.5+i*.06,{scale:'0 1',e:EO}],[13.9+i*.06,{scale:'1 1'}]]));pop($(sh,'em'),14.1,.5,.5);
      $$(s,'.trl-rx span').forEach((e,i)=>{const t=11.6+i*.42,x=-24+R()*48,dx=-6+R()*12;K(e,[[t,{translate:`${x}em 0`,scale:.4,opacity:0,e:'cubic-bezier(.2,.7,.4,1)'}],[t+.3,{scale:1.25,opacity:1}],[t+2.1,{translate:`${x+dx}em -52em`,scale:1,opacity:0}]])})}
    /* 3 · ses: gürültülü dalga çizilir, etiketler zıplar, yapay zekâ ışığı geçer, geriye temiz ses kalır */
    {const wave=n=>{sd=n?77:91;let d='';for(let x=0;x<=760;x+=4){const env=Math.sin(Math.PI*x/760);let y;
        if(n)y=150+(R()-.5)*120*env+(R()<.08?(R()-.5)*230*env:0)+Math.sin(x/9)*18*env;else y=150+Math.sin(x/14)*Math.sin(x/53)*96*Math.pow(env,.7)+Math.sin(x/5.3)*11*env;d+=(x?'L':'M')+x+','+y.toFixed(1)}return d};
      const LB=[['⌨️','Klavye',.2,.22],['🐕','Köpek',.5,.1],['🌀','Fan',.78,.3]];
      const s=sc('voice',16.5,22.5,cap('Ses','Gürültü mü? *Hangi* gürültü?','Yapay zekâ klavyeyi, fanı, köpeği siler. Geriye sadece senin sesin kalır.',['Stüdyo ses','360° ses','Yankı önleme','Ses değiştirici'])+
        `<div class="trl-vis"><div class="trl-wv"><svg viewBox="0 0 760 300" preserveAspectRatio="none"><defs><linearGradient id="trlWc" x1="0" x2="1"><stop offset="0" stop-color="#A8E6DA"/><stop offset=".55" stop-color="#7FB8FF"/><stop offset="1" stop-color="#B88CFA"/></linearGradient></defs><g class="nz"><path pathLength="1" d="${wave(1)}"/></g><g class="cl"><path d="${wave(0)}"/></g></svg><div class="scan"></div>${LB.map(([e,n,x,y])=>`<div class="lb" style="left:${x*100}%;top:${y*100}%"><span>${e} ${n}</span></div>`).join('')}<div class="ok">✓ Gürültü engelleme açık</div><div class="eq">${'<i></i>'.repeat(32)}</div></div></div>`,{win:'r'});
      sd=33;capA(s,16.85,20.1);
      draw($(s,'.nz path'),16.7,.95,LIN);
      $$(s,'.lb').forEach((l,i)=>{const fx=LB[i][2];K(l,[[17.05+i*.3,{scale:0,opacity:0,e:BK}],[17.45+i*.3,{scale:1,opacity:1}],[18.55+fx,{scale:1,opacity:1,e:EIN}],[18.75+fx,{scale:0,opacity:0}]]);L($(l,'span'),[{rotate:'-4deg'},{rotate:'4deg'}],17.4,.11,24)});
      K($(s,'.scan'),[[18.45,{translate:'-1em 0',opacity:0,e:LIN}],[18.55,{opacity:1}],[19.55,{translate:'76em 0',opacity:1}],[19.8,{opacity:0}]]);
      K($(s,'.nz'),[[18.55,{clipPath:'inset(-10% 0 -10% 0%)',e:LIN}],[19.55,{clipPath:'inset(-10% 0 -10% 100%)'}]]);
      K($(s,'.cl'),[[18.55,{clipPath:'inset(-10% 100% -10% 0)',e:LIN}],[19.55,{clipPath:'inset(-10% 0% -10% 0)'}]]);
      L($(s,'.cl path'),[{scale:'1 1'},{scale:'1 .72'}],19.6,.5,6);
      pop($(s,'.ok'),19.85,.6,.5);$$(s,'.eq i').forEach((b,i)=>{K(b,[[19.6+i*.015,{opacity:0}],[19.8+i*.015,{opacity:1}]]);L(b,[{scale:'1 .15'},{scale:'1 1'}],19.6+i*.015,.18+(i%5)*.05,26)})}
    /* 4 · sohbet: telefonda mesajlar sırayla düşer (✓✓ maviye döner, kalp patlar, GIF, sesli mesaj + yazısı, anket dolar, spoiler açılır) */
    {const MS=[[22.95,`<div class="bb"><b class="who">Mert</b>Akşam oyun var mı? 🎮</div>`],[23.5,`<div class="bb me">Tabii! Saat 9’da? <i class="tk">✓✓</i><span class="rx">❤️</span>${sparks(7,'trl-hb')}</div>`],
        [24.8,`<div class="bb gif"><div class="gf"></div><span>GIF</span></div>`],
        [25.5,`<div class="bb vm"><b class="who">Ayşe</b><div class="vr"><i class="pl">▶</i><div class="vb"><div class="bars">${'<i></i>'.repeat(26)}</div><div class="bars on">${'<i></i>'.repeat(26)}</div></div><span>0:07</span></div><div class="tx">“Ben hazırım, kahvemi aldım ☕”</div></div>`],
        [26.9,`<div class="bb poll"><b>📊 Hangi oyun?</b><div class="op"><span>XOX</span><em>62%</em><i style="--v:.62"></i></div><div class="op"><span>Dört Bağla</span><em>38%</em><i style="--v:.38"></i></div></div>`],
        [28.1,`<div class="bb me sp"><span class="st">Finalde hepsi rüyaymış 😱</span><span class="cv">🙈 Spoiler · dokun</span></div>`],[29.3,`<div class="bb typ"><i></i><i></i><i></i></div>`]];
      const s=sc('chat',22.5,32.5,cap('Sohbet','Mesajlaşma, ama *eğlenceli.*','GIF, sesli mesaj, anket, tepki, spoiler, dosya — hepsi kalıcı, her cihazında.',['Yanıtla','Sabitle','Düzenle','Emoji karıştır','@Bahset','Sesli mesaj → yazı'])+
        `<div class="trl-vis"><div class="trl-ph"><div class="hd">${av('Oyun Ekibi',150)}<div><b>Oyun Ekibi</b><small>3 kişi çevrimiçi</small></div></div><div class="ms"><div class="ml">${MS.map(m=>m[1]).join('')}</div></div><div class="cp"><span>Mesaj yaz…</span><i>➤</i></div></div></div>`,{win:'r'});
      capA(s,22.85,29.6);const ph=$(s,'.trl-ph'),ml=$(s,'.ml'),it=[...ml.children],ms=$(s,'.ms');
      K(ph,[[22.5,{transform:'perspective(140em) rotateX(28deg) rotateY(-14deg) translateY(34em)',opacity:0,e:SNAP}],[23.25,{transform:'perspective(140em) rotateX(0deg) rotateY(-10deg) translateY(0em)',opacity:1,e:LIN}],[32.0,{transform:'perspective(140em) rotateX(0deg) rotateY(6deg) translateY(-1em)',opacity:1,e:EIN}],[32.5,{transform:'perspective(140em) rotateX(-24deg) rotateY(8deg) translateY(-44em)',opacity:0}]]);
      it.forEach((e,i)=>K(e,[[MS[i][0],{opacity:0,translate:'0 2.4em',scale:.85,e:BK}],[MS[i][0]+.45,{opacity:1,translate:'0 0',scale:1}]]));
      /* kaydırma: yerleşim ölçülür (em), her yeni mesaj alttan görünür kalsın */
      const fz=parseFloat(getComputedStyle(ml).fontSize)||1,vh=ms.clientHeight/fz,fr=[[22.5,{translate:'0 0em'}]];let last=0;
      it.forEach((e,i)=>{const b=(e.offsetTop+e.offsetHeight)/fz+1.6,y=Math.max(0,b-vh);if(y>last+.1){const t=MS[i][0];fr.push([t-.02,{translate:`0 ${-last}em`,e:SNAP}],[t+.5,{translate:`0 ${-y}em`}]);last=y}});
      fr.push([32.5,{translate:`0 ${-last}em`}]);K(ml,fr);
      K($(s,'.tk'),[[24.0,{color:'rgba(255,255,255,.45)'}],[24.2,{color:'#8FE3FF'}]]);pop($(s,'.rx'),24.3,.45,.2);burst($(s,'.trl-hb'),24.35,[3,7],.8);
      L($(s,'.gf'),[{backgroundPosition:'0% 50%'},{backgroundPosition:'100% 50%'}],24.8,1.2,6);
      K($(s,'.bars.on'),[[25.95,{clipPath:'inset(0 100% 0 0)',e:LIN}],[27.0,{clipPath:'inset(0 0% 0 0)'}]]);K($(s,'.tx'),[[26.05,{clipPath:'inset(0 100% 0 0)',e:'steps(14)'}],[26.85,{clipPath:'inset(0 0% 0 0)'}]]);
      $$(s,'.op i').forEach((b,i)=>K(b,[[27.3+i*.15,{scale:'0 1',e:SNAP}],[28.0+i*.15,{scale:`${b.style.getPropertyValue('--v')} 1`}]]));$$(s,'.op em').forEach((e,i)=>up(e,27.7+i*.15,.4,'.5em'));
      K($(s,'.sp .st'),[[28.85,{filter:'blur(7px)',e:EO}],[29.2,{filter:'blur(0px)'}]]);K($(s,'.sp .cv'),[[28.85,{opacity:1}],[29.1,{opacity:0}]]);
      $$(s,'.typ i').forEach((d,i)=>L(d,[{translate:'0 0'},{translate:'0 -.5em'}],29.4+i*.12,.28,20))}
    /* 5 · oyunlar: hızlı kesmeler — “Sıkıldın mı?” / “Oyna.” / XOX / Dört Bağla / Mayın Tarlası / Taş Kağıt Makas / liste */
    O=0;{/* 4b · canlı mesajlar: aynı sohbet önce karda (üstlerinde birikir), sonra yağmurda, en son kara delikte (hepsi içine düşer) */
      const s=sc('bub',32.5,40.5,cap('Canlı mesajlar','Mesajlar *yaşıyor.*','Arka planı seç, mesajların ona gerçekten tepki versin. Yalnız resim değişmez; hava değişir.',['❄️ Üstlerinde kar birikir','🌧️ Damlalar süzülür','🕳️ Kara delik çeker'])+`<div class="trl-vis">${CV}</div>`,{win:'d',wout:'n',fo:.02});
      up($(s,'.trl-k'),32.85,.6,'.8em');rise($(s,'.trl-h'),33);up($(s,'.trl-p'),33.6);[33.9,36,37.7].forEach((t,i)=>pop($$(s,'.trl-chip')[i],t,.5,.7));
      const B=[[40,150,330,0,'Dışarı çıktın mı? ❄️'],[400,240,380,1,'Çıkmam, sohbetim daha soğuk'],[40,330,430,0,'Mesajların üstü kar oldu 😂'],[470,420,310,1,'Süpürmeye kıyamadım'],[40,510,360,0,'Akşam oyun var mı?'],[430,600,350,1,'Herkes gelsin, ben hazırım']],H=66;
      const flake=(c,x,y,r)=>{c.beginPath();c.arc(x,y,r,0,7);c.fill()};
      const mound=(c,x,y,w,d,sd0)=>{if(d<.6)return;c.beginPath();c.moveTo(x+6,y+9);for(let i=0;i<=48;i++){const k=i/48,ed=Math.min(1,Math.min(k,1-k)*7),n=.8+.16*Math.sin(k*9+sd0)+.07*Math.sin(k*23+sd0*2);c.lineTo(x+6+(w-12)*k,y+4-d*n*Math.sqrt(ed*(2-ed)))}c.lineTo(x+w-6,y+9);c.quadraticCurveTo(x+w/2,y+4,x+6,y+9);const g=c.createLinearGradient(0,y-d,0,y+9);g.addColorStop(0,'#fff');g.addColorStop(1,'#c9dcf2');c.fillStyle=g;c.shadowColor='rgba(0,20,60,.35)';c.shadowBlur=8;c.shadowOffsetY=3;c.fill();c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0};
      paint($(s,'canvas'),32.5,40.5,820,820,(c,t)=>{const rn=ss((t-3.1)/.6),ho=ss((t-5)/.35),sn=1-rn,dp=30*ss((t-.3)/2.7)*(1-ss((t-3.2)/.9)),HX=410,HY=410;
        c.save();box(c,0,0,820,820,44);c.clip();
        const G=(a,b,k)=>{if(k<=.01)return;c.globalAlpha=k;const g=c.createLinearGradient(0,0,0,820);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(0,0,820,820);c.globalAlpha=1};
        G('#33507c','#9db8d6',1);G('#141d2b','#2f4356',rn);G('#05030d','#150a26',ho);
        /* uzak kar / damla / yıldız */
        if(sn>.02){c.fillStyle='#fff';for(let i=0;i<120;i++){const z=.4+hs(i)*.9,x=(hs(i+300)*900+Math.sin(t*.9+i)*18*z)%840-10,y=(hs(i+600)*860+t*(70+90*z))%860-20;c.globalAlpha=sn*(.35+.5*z);flake(c,x,y,1.4+3*z)}c.globalAlpha=1}
        if(rn>.02&&ho<.98){c.strokeStyle='#bfe0ff';c.lineWidth=2;for(let i=0;i<90;i++){const z=.5+hs(i+40),x=hs(i+80)*880-20,y=(hs(i+120)*900+t*(900+500*z))%900-40;c.globalAlpha=rn*(1-ho)*.32*z;c.beginPath();c.moveTo(x,y);c.lineTo(x-5,y+34*z);c.stroke()}c.globalAlpha=1}
        if(ho>.02){const hr=74*ss((t-5)/.7)*(1+.35*ss((t-6.2)/1.2));c.save();c.globalAlpha=ho;c.fillStyle='#fff';for(let i=0;i<110;i++){let r=90+hs(i)*560,a=hs(i+9)*6.283+t*(60/r);const p=1-ss((t-5.4)/2.6)*.35;r*=p;c.globalAlpha=ho*(.2+.7*hs(i+3));flake(c,HX+Math.cos(a)*r,HY+Math.sin(a)*r*.86,.8+1.7*hs(i+5))}c.globalAlpha=ho;
          const g=c.createRadialGradient(HX,HY,hr*.9,HX,HY,hr*3.2);g.addColorStop(0,'rgba(255,190,110,.75)');g.addColorStop(.25,'rgba(255,120,60,.32)');g.addColorStop(1,'rgba(120,40,160,0)');c.fillStyle=g;c.fillRect(0,0,820,820);
          for(let q=0;q<2;q++){c.save();c.translate(HX,HY);c.rotate(-.28);c.scale(1,q?.23:1);c.beginPath();c.arc(0,0,hr*(q?2.15:1.12),q?0:0,q?6.283:6.283);c.strokeStyle=q?'rgba(255,205,140,.9)':'rgba(255,236,200,.95)';c.lineWidth=q?hr*.3:hr*.09;c.shadowColor='#ff9a4a';c.shadowBlur=30;c.stroke();c.restore();if(!q){c.beginPath();c.arc(HX,HY,hr,0,7);c.fillStyle='#000';c.fill()}}
          c.save();c.beginPath();c.rect(0,0,820,HY-hr*.02);c.clip();c.beginPath();c.arc(HX,HY,hr,0,7);c.fillStyle='#000';c.fill();c.restore();c.restore()}
        /* başlık */
        c.globalAlpha=1-ss((t-5.6)/.6);box(c,0,0,820,92,0,'rgba(8,12,22,.45)');face(c,58,46,26,'A',172);say(c,'Akşam ekibi',100,36,25,700);say(c,'4 kişi çevrimiçi',100,64,18,500,'#A8E6DA');c.globalAlpha=1;
        B.forEach(([x,y,w,me,tx],i)=>{const ap=ss((t-.05-i*.07)/.4);if(ap<=0)return;const k=cl((t-5.25-i*.13)/(2.1-i*.1)),q=k*k*(1.6-.6*k);
          const hit=rn*(1-ho)*Math.max(0,Math.sin(t*9+i*2.3))*2.4;let cx=x+w/2,cy=y+H/2+hit,dx=cx-HX,dy=cy-HY,R0=Math.hypot(dx,dy),a=Math.atan2(dy,dx)+q*3.4,r=R0*(1-q);cx=HX+Math.cos(a)*r;cy=HY+Math.sin(a)*r;const sq=1-ss((k-.35)/.65);if(sq<=.03)return;
          c.save();c.globalAlpha=ap;c.translate(cx,cy+(1-ap)*26);c.rotate(q*(me?2.6:-2.2)+(k>0?0:0));c.scale(sq*(1+.35*q),sq*(1-.25*q));const X=-w/2,Y=-H/2;
          c.shadowColor='rgba(0,0,0,.35)';c.shadowBlur=18;c.shadowOffsetY=6;box(c,X,Y,w,H,24,me?'#A8E6DA':'rgba(28,33,45,.94)');c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0;say(c,tx,X+24,1,23,560,me?'#0B1512':'#F4F1EC');
          mound(c,X,Y,w,dp*(.8+.4*hs(i+70)),i*2.1);
          if(rn>.05&&ho<.9){c.globalAlpha=ap*rn*(1-ho);/* üstünde boncuk, yüzünden süzülen, altından düşen damla */for(let j=0;j<11;j++){const px=X+16+(w-32)*hs(i*20+j),ph=(t*(.7+hs(j+i)*.7)+hs(j*3+i))%1;c.fillStyle='rgba(225,242,255,.9)';
              if(j%3===0){const yy=Y+4+(H+6)*ph*ph;c.beginPath();c.ellipse(px,yy,3.2,5.6,0,0,7);c.fill();c.fillStyle='rgba(225,242,255,.22)';c.fillRect(px-1.3,Y+3,2.6,yy-Y-6)}else if(j%3===1){c.beginPath();c.ellipse(px,Y+1.5,5+3*hs(j),3,0,0,7);c.fill()}else{const u=ph;c.globalAlpha=ap*rn*(1-ho)*(1-u);for(let m=-1;m<2;m+=2)flake(c,px+m*18*u,Y-22*Math.sin(u*3.14),2.2);c.globalAlpha=ap*rn*(1-ho)}}}
          c.restore()});
        /* yazma çubuğu + üstündeki kar */
        const cb=1-ss((t-6)/.9);if(cb>.02){c.save();c.globalAlpha=cb;c.translate(0,(1-cb)*-120);box(c,28,722,764,66,33,'rgba(14,19,30,.82)');say(c,'Mesaj yaz…',62,756,22,500,'rgba(255,255,255,.55)');mound(c,40,722,690,dp*.9,4.4);c.beginPath();c.arc(756,755,25,0,7);c.fillStyle='#7FD6C8';c.fill();say(c,'➤',757,756,22,700,'#0B1512','center');c.restore()}
        if(sn>.02){c.fillStyle='#fff';for(let i=0;i<22;i++){const x=(hs(i+900)*900+Math.sin(t+i)*30)%840-10,y=(hs(i+950)*900+t*(210+60*hs(i)))%900-40;c.globalAlpha=sn*.8;c.beginPath();c.arc(x,y,5+5*hs(i+7),0,7);c.fill()}c.globalAlpha=1}
        const fl=ss((t-7.35)/.2)*(1-ss((t-7.55)/.4));if(fl>0){c.globalAlpha=fl;const g=c.createRadialGradient(HX,HY,0,HX,HY,500);g.addColorStop(0,'#fff');g.addColorStop(.3,'#ffd9a0');g.addColorStop(1,'rgba(255,140,60,0)');c.fillStyle=g;c.fillRect(0,0,820,820);c.globalAlpha=1}
        c.restore()})}
    O=0;{/* 4c · Zippo: herkesten silinen mesajı çakmak yakar (gerçek çakmak modeli: ZipModel) */
      const s=sc('zip',40.5,44.5,cap('Zippo','Sildiğin mesaj *yanar.*','Herkesten sildiğin mesajı kendi çakmağın yakar. İstemezsen tek dokunuşla kapatırsın.',['36 model','Adını kazı','Aç / kapat'])+`<div class="trl-vis">${CV}</div>`,{win:'n',wout:'u',fi:.05});capA(s,40.7,42.4);
      const Z={m:'#a8262b',s:'parlak',d:'ejderha',i:'g',f:'o',t:''},BX=105,BY=250,BW=610,BH=130;
      paint($(s,'canvas'),40.5,44.5,820,820,(c,t)=>{const lid=ss((t-.35)/.25),fl=ss((t-.62)/.3)*(1-ss((t-3.25)/.25)),lc=lid*(1-ss((t-3.35)/.2)),k=ss((t-1.15)/1.85),ed=BX+BW*(1-k),go=ss((t-.7)/.5),on=k>0&&k<1;
        const zx=575+(cl(ed+6,215,600)-575)*go,zy=790-90*go;
        const lg=c.createRadialGradient(zx,zy-250,0,zx,zy-250,420);lg.addColorStop(0,`rgba(255,150,60,${.34*fl})`);lg.addColorStop(1,'rgba(255,120,40,0)');c.fillStyle=lg;c.fillRect(0,0,820,820);
        const edge=(y)=>ed+Math.sin(y*.11+t*7)*7+Math.sin(y*.27-t*11)*4;
        if(k<1){c.save();c.beginPath();c.moveTo(BX-20,BY-20);c.lineTo(edge(0),BY-20);for(let y=0;y<=BH+40;y+=8)c.lineTo(edge(y),BY-20+y);c.lineTo(BX-20,BY+BH+20);c.closePath();c.clip();c.globalAlpha=ss(t/.35);box(c,BX,BY,BW,BH,34,'#A8E6DA');say(c,'Bunu sana hiç yazmamalıydım 😬',BX+38,BY+54,32,620,'#0B1512');say(c,'Herkesten siliniyor…',BX+38,BY+98,20,500,'rgba(11,21,18,.6)');
          if(on){const g=c.createLinearGradient(ed-90,0,ed+8,0);g.addColorStop(0,'rgba(40,18,6,0)');g.addColorStop(.7,'rgba(50,20,6,.75)');g.addColorStop(1,'rgba(10,4,2,.95)');c.fillStyle=g;c.fillRect(ed-90,BY-20,110,BH+40)}c.restore()}
        if(on){c.save();c.globalCompositeOperation='lighter';for(let y=0;y<=BH;y+=5){const x=edge(y+20),n=hs(y+Math.floor(t*30));c.fillStyle=`rgba(255,${120+90*n|0},40,.9)`;c.beginPath();c.arc(x,BY+y,3+3*n,0,7);c.fill()}
          for(let i=0;i<30;i++){const u=(t*1.5+hs(i))%1,y=BY+BH*hs(i+20),x=edge(y-BY+20)+(hs(i+50)-.3)*46*u,h=1-u;const g=c.createRadialGradient(x,y-150*u,0,x,y-150*u,36*h+6);g.addColorStop(0,`rgba(255,210,110,${.75*h})`);g.addColorStop(.5,`rgba(255,110,30,${.4*h})`);g.addColorStop(1,'rgba(255,60,10,0)');c.fillStyle=g;c.fillRect(x-45,y-150*u-45,90,90)}c.restore()}
        for(let i=0;i<70;i++){/* kül ve kor */const bx=BX+BW*hs(i+200),t0=1.15+1.85*(1-(bx-BX)/BW)*.86,u=(t-t0)/(1.1+hs(i));if(u<0||u>1)continue;const x=bx+60*u*(hs(i+5)-.2)+Math.sin(t*4+i)*10,y=BY+BH*hs(i+90)-260*u;c.globalAlpha=(1-u)*.9;c.fillStyle=u<.45?'#ff9a3c':'#5d5a58';c.fillRect(x,y,3+4*hs(i+8),3+3*hs(i+9))}c.globalAlpha=1;
        const dn=ss((t-3.05)/.35);if(dn>0){c.globalAlpha=dn;box(c,470,BY+36,290,58,29,'rgba(255,255,255,.07)');say(c,'Mesaj silindi',615,BY+66,24,560,'rgba(244,241,236,.75)','center');c.globalAlpha=1}
        if(window.Zippo){c.save();c.globalAlpha=ss(t/.3);Zippo.draw(c,zx,zy+(1-ss(t/.45))*200,2.15,Z,{lid:lc,wh:t*9*(t<.8?1:0),fl,t:t*1000,lean:-.25*go*(on?1:0),rot:.02*Math.sin(t*5)});c.restore()}})}
    /* 5 · oyunlar */
    O=12;{const gm=(cls,inner,lab)=>`<div class="trl-gm ${cls}">${inner}${lab?`<div class="gl">${lab}</div>`:''}</div>`;
      const xo=`<svg viewBox="0 0 300 300"><g class="gr">${['M100 10V290','M200 10V290','M10 100H290','M10 200H290'].map(d=>`<path pathLength="1" d="${d}"/>`).join('')}</g>${[['x',0,0],['o',1,0],['x',1,1],['o',2,0],['x',2,2]].map(([k,c,r])=>{const x=c*100+50,y=r*100+50;return k==='x'?`<path class="mk x" pathLength="1" d="M${x-26} ${y-26}L${x+26} ${y+26}M${x+26} ${y-26}L${x-26} ${y+26}"/>`:`<circle class="mk o" pathLength="1" cx="${x}" cy="${y}" r="28"/>`}).join('')}<path class="wl" pathLength="1" d="M30 30L270 270"/></svg>`;
      const DS=[[1,0,'a'],[1,1,'b'],[2,0,'a'],[2,1,'b'],[3,0,'a'],[3,1,'b'],[4,0,'a']],c4=`<div class="c4"><div class="hl"></div>${DS.map(([c,r,k])=>`<i class="${k}" style="left:${c*5.6+.5}em;bottom:${r*5.6+.5}em"></i>`).join('')}</div>`;
      sd=5;const mines=new Set();while(mines.size<10)mines.add(Math.floor(R()*81));
      const near=i=>{const x=i%9,y=(i/9)|0;let n=0;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const X=x+a,Y=y+b;if((a||b)&&X>=0&&Y>=0&&X<9&&Y<9&&mines.has(Y*9+X))n++}return n};
      const ms=`<div class="mn">${Array.from({length:81},(_,i)=>`<div class="c${mines.has(i)?' m':''}"><span class="n n${near(i)}">${mines.has(i)?'':near(i)||''}</span><i class="f">${mines.has(i)&&i%3===0?'🚩':''}</i></div>`).join('')}</div>`;
      const gl=`<div class="ar"><div class="ft l"><b>✌️</b><span>Ayşe</span></div><div class="ft r"><b>✋</b><span>Mert</span></div>${sparks(14,'trl-clash')}<div class="ko">Kazandın!</div></div>`;
      const s=sc('games',32.5,40.5,gm('g0','<b class="trl-big sm">Sıkıldın mı?</b>')+gm('g1','<b class="trl-big xl grad">Oyna.</b>')+gm('g2',xo,'XOX')+gm('g3',c4,'Dört Bağla')+gm('g4',ms,'Mayın Tarlası')+gm('g5',gl,'Taş Kağıt Makas')+
        gm('g6',`<h2 class="trl-h c">${Wd('Görüşmenin *tam ortasında.*')}</h2><div class="tick"><div>${'XOX · Dört Bağla · Taş Kağıt Makas · Kibrit · Kutu Kapmaca · Mayın Tarlası · '.repeat(3)}</div></div>`),{win:'d',wout:'l',z0:1,z1:1.03});
      const G=$$(s,'.trl-gm');[[32.5,33.5],[33.5,34.5],[34.5,35.5],[35.5,36.5],[36.5,37.5],[37.5,39.0],[39.0,40.5]].forEach(([a,b],i)=>WIN(G[i],a,b,i===0?.1:0,i===6?.1:0));
      K($(G[0],'b'),[[32.55,{scale:1.25,filter:'blur(12px)',e:SNAP}],[32.9,{scale:1,filter:'blur(0px)',e:LIN}],[33.5,{scale:.96,filter:'blur(0px)'}]]);
      K($(G[1],'b'),[[33.5,{scale:2.2,filter:'blur(10px)',e:'cubic-bezier(.2,1.3,.4,1)'}],[33.75,{scale:1,filter:'blur(0px)',e:LIN}],[34.5,{scale:1.08,filter:'blur(0px)'}]]);
      K($(s,'.trl-zm'),[[33.5,{translate:'1.4em -.9em',e:'steps(1)'}],[33.55,{translate:'-1.1em .7em',e:'steps(1)'}],[33.6,{translate:'.7em .9em',e:'steps(1)'}],[33.65,{translate:'-.4em -.4em',e:'steps(1)'}],[33.7,{translate:'0 0'}],[38.0,{translate:'0 0',e:'steps(1)'}],[38.04,{translate:'1.6em .7em',e:'steps(1)'}],[38.08,{translate:'-1.3em -.8em',e:'steps(1)'}],[38.12,{translate:'.8em -.6em',e:'steps(1)'}],[38.16,{translate:'-.4em .4em',e:'steps(1)'}],[38.2,{translate:'0 0'}]]);
      $$(G[2],'.gr path').forEach((p,i)=>draw(p,34.52+i*.04,.22));[34.72,34.85,34.97,35.08,35.18].forEach((t,i)=>draw($$(G[2],'.mk')[i],t,.14,EO));draw($(G[2],'.wl'),35.26,.18,EO);
      $$(G[3],'.c4 i').forEach((d,i)=>{const t=35.55+i*.085;K(d,[[t,{translate:'0 -46em',e:'cubic-bezier(.5,0,.75,0)'}],[t+.17,{translate:'0 0em',e:'cubic-bezier(.2,.6,.3,1)'}],[t+.24,{translate:'0 -1.2em',e:'cubic-bezier(.5,0,.75,0)'}],[t+.3,{translate:'0 0em'}]])});K($(G[3],'.hl'),[[36.18,{opacity:0,scale:'.6 1',e:BK}],[36.38,{opacity:1,scale:'1 1'}]]);
      $$(G[4],'.c').forEach((c,i)=>{const x=i%9-4,y=((i/9)|0)-4,t=36.56+Math.hypot(x,y)*.045;if(!c.classList.contains('m'))K($(c,'.f'),[[t,{scale:'1 1',opacity:1,e:EIN}],[t+.12,{scale:'0 1',opacity:0}]]);else if($(c,'.f').textContent)pop($(c,'.f'),37.05,.3,.2)});
      const ft=$$(G[5],'.ft');K(ft[0],[[37.5,{translate:'-46em 0',e:SNAP}],[37.85,{translate:'0 0',e:EIN}],[37.97,{translate:'7em 0',e:EO}],[38.25,{translate:'0 0'}]]);K(ft[1],[[37.5,{translate:'46em 0',e:SNAP}],[37.85,{translate:'0 0',e:EIN}],[37.97,{translate:'-7em 0',e:EO}],[38.25,{translate:'6em 0',rotate:'0deg',e:EIN}],[38.5,{translate:'9em 2em',rotate:'18deg'}]]);
      burst($(G[5],'.trl-clash'),37.98,[6,18],.55);
      K($(G[5],'.ko'),[[38.35,{scale:3.2,opacity:0,rotate:'-14deg',e:'cubic-bezier(.2,1.4,.4,1)'}],[38.6,{scale:1,opacity:1,rotate:'-6deg'}]]);
      rise(G[6],39.05,.08,.7);K($(G[6],'.tick div'),[[39.0,{translate:'0 0',e:LIN}],[40.5,{translate:'-38em 0'}]]);up($(G[6],'.tick'),39.4,.5,'.6em')}
    /* 6 · birlikte izle: büyük ekran + üç küçük ekran aynı anda durur */
    O=12;{const mv='<div class="trl-mv"><i class="sun"></i><i class="m1"></i><i class="m2"></i></div>';
      const s=sc('watch',40.5,46.5,cap('Birlikte izle','Aynı an. *Aynı sahne.*','YouTube, Twitch ya da kendi videon — herkeste aynı saniyede. Biri durdurursa herkes durur.',['🎵 Herkese müzik','Sesli sohbet'])+
        `<div class="trl-vis"><div class="trl-wt"><div class="big">${mv}<i class="pp">▶</i><i class="pz">❚❚</i><span class="sy">⟳ Herkes aynı saniyede</span><div class="bar"><i></i></div></div><div class="row">${['Ayşe','Mert','Sen'].map((n,i)=>`<div class="sm"><div class="sc">${mv}<i class="pz">❚❚</i><div class="bar"><i></i></div><i class="rp"></i></div><span>${av(n,[172,28,330][i])}${n}</span></div>`).join('')}</div></div></div>`,{win:'r'});
      capA(s,40.85,44.9);const wt=$(s,'.trl-wt');
      K(wt,[[40.5,{transform:'perspective(140em) rotateY(-18deg) rotateX(6deg) scale(.9)',e:LIN}],[46.5,{transform:'perspective(140em) rotateY(-6deg) rotateX(2deg) scale(1)'}]]);
      $$(wt,'.trl-mv').forEach(m=>L(m,[{backgroundPosition:'0% 40%'},{backgroundPosition:'100% 60%'}],40.5,3,2));
      K($(wt,'.pp'),[[40.8,{scale:.4,opacity:0,e:BK}],[41.05,{scale:1,opacity:1,e:EIN}],[41.45,{scale:1.5,opacity:0}]]);pop($(wt,'.sy'),41.9,.5,.6);
      $$(wt,'.bar i').forEach(b=>K(b,[[40.9,{scale:'.08 1',e:LIN}],[43.6,{scale:'.42 1',e:LIN}],[44.45,{scale:'.42 1',e:LIN}],[46.5,{scale:'.72 1'}]]));
      $$(wt,'.pz').forEach(p=>K(p,[[43.6,{scale:.4,opacity:0,e:BK}],[43.8,{scale:1,opacity:1,e:LIN}],[44.3,{scale:1,opacity:1,e:EIN}],[44.45,{scale:1.4,opacity:0}]]));
      $$(wt,'.rp').forEach(r=>K(r,[[43.6,{scale:.3,opacity:.9,e:EO}],[44.3,{scale:1.6,opacity:0}]]));
      $$(wt,'.sm').forEach((e,i)=>up(e,41.2+i*.12,.6,'2em'))}
    /* 7 · altyazı + özet: kelime kelime altyazı, sonra yapay zekâ özeti kartı */
    O=12;{const L1='Sunumu cumaya yetiştirebiliriz.'.split(' '),L2='Tasarımı ben hallederim.'.split(' ');
      const s=sc('cc',46.5,52.5,cap('Altyazı + özet','Kim ne dedi? *Unutmazsın.*','Canlı altyazı herkesin konuşmasını yazar; toplantı bitince yapay zekâ özetini çıkarır.',['Döküm (.txt)','Toplantı notları','Türkçe + İngilizce'])+
        `<div class="trl-vis"><div class="trl-cc"><div class="trl-tl big" style="--h:172"><div class="v"></div>${av('Ayşe',172)}<div class="nm">Ayşe</div><div class="rg"></div><div class="cap"><p><b>Ayşe</b> ${L1.map(w=>`<span>${w}</span>`).join(' ')}</p><p><b>Mert</b> ${L2.map(w=>`<span>${w}</span>`).join(' ')}</p></div></div>
        <div class="trl-sum"><b>✨ Toplantı özeti</b>${['Sunum cuma teslim','Tasarım: Mert','Sonraki toplantı pazartesi 10:00'].map(x=>`<div class="it"><svg viewBox="0 0 24 24"><path pathLength="1" d="M5 12.5l4.5 4.5L19 7.5"/></svg><span>${x}</span></div>`).join('')}</div></div></div>`,{win:'r'});
      capA(s,46.85,49.6);K($(s,'.rg'),[[46.9,{opacity:0}],[47.1,{opacity:1,e:LIN}],[48.1,{opacity:1}],[48.3,{opacity:0}]]);
      $$(s,'.cap p').forEach((p,j)=>{const t0=j?48.2:47.0;up(p,t0-.1,.3,'.5em');$$(p,'span').forEach((w,i)=>K(w,[[t0+i*.16,{opacity:0,filter:'blur(4px)',e:EO}],[t0+i*.16+.22,{opacity:1,filter:'blur(0px)'}]]))});
      K($(s,'.trl-sum'),[[49.3,{transform:'perspective(140em) translate3d(20em,6em,0) rotateY(-30deg)',opacity:0,e:SNAP}],[50.05,{transform:'perspective(140em) translate3d(0,0,4em) rotateY(-10deg)',opacity:1,e:LIN}],[52.5,{transform:'perspective(140em) translate3d(0,-1em,6em) rotateY(-6deg)',opacity:1}]]);
      $$(s,'.trl-sum .it').forEach((e,i)=>{up(e,49.8+i*.35,.5,'.8em');draw($(e,'path'),49.95+i*.35,.35,EO)})}
    O=0;{/* 7b · Yardımcı: yazılan cümle iş olur */
      const Q='Ayşe ve Mert’le grup kur, cuma 20:00’ye film gecesi planla, temayı okyanus yap',s=sc('yrd',64.5,68.5,cap('Yardımcı','Yaz, *yapsın.*','Grup kurar, plan yapar, arar, temanı değiştirir. Yazdıkların bu cihazdan çıkmaz.',['Ctrl+J','Geri al diyebilirsin'])+
        `<div class="trl-vis"><div class="trl-yr"><div class="q"><p>${[...Q].map(ch=>`<i>${ch===' '?'&nbsp;':esc(ch)}</i>`).join('').replace(/<i>&nbsp;<\/i>/g,'<i> </i>')}</p><b>➤</b></div>${[['👥','“Film ekibi” kuruldu','Sen, Ayşe, Mert'],['📅','Film gecesi','Cuma 20:00 · hatırlatma açık'],['🌊','Tema: Okyanus','Geri al']].map(([e,a,b])=>`<div class="r"><span>${e}</span><div><b>${a}</b><small>${b}</small></div><svg viewBox="0 0 24 24"><path pathLength="1" d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>`).join('')}</div></div>`,{win:'u'});capA(s,64.75,66.6);
      up($(s,'.q'),64.7,.5,'3em');$$(s,'.q i').forEach((e,i)=>K(e,[[65+i*.0165,{opacity:0,e:'steps(1)'}],[65.01+i*.0165,{opacity:1}]]));K($(s,'.q>b'),[[66.4,{scale:1}],[66.48,{scale:.8,e:BK}],[66.75,{scale:1}]]);
      $$(s,'.r').forEach((r,i)=>{const t=66.6+i*.3;K(r,[[t,{translate:'0 3em',scale:.94,opacity:0,filter:'blur(8px)',e:SNAP}],[t+.5,{translate:'0 0',scale:1,opacity:1,filter:'blur(0px)'}]]);draw($(r,'path'),t+.25,.3,EO)})}
    /* 8 · çiz / kayıt */
    O=16;{const s=sc('draw',52.5,58.5,cap('Çiz · kaydet','Anlatma, *göster.*','Paylaşılan ekrana hep birlikte çizin, beyaz tahta açın, görüşmeyi kendi bilgisayarına kaydet.',['Beyaz tahta','Tek tuşla temizle','Kayıt sende kalır'])+
        `<div class="trl-vis"><div class="trl-win"><div class="hd"><i></i><i></i><i></i><span>Sunum — 3. çeyrek</span><b class="rec"><i></i>KAYIT 00:12</b></div><div class="ct">${[38,52,44,66,92,58].map((h,i)=>`<i style="--h:${h}%"></i>`).join('')}<span class="wb">Paylaş</span></div><svg viewBox="0 0 640 400" class="ink"><path class="c1" pathLength="1" d="M478 92 C 560 70 600 150 560 250 C 530 320 430 330 410 250 C 392 170 420 108 498 96"/><path class="c2" pathLength="1" d="M250 70 C 300 60 360 70 405 100 M405 100 L 380 80 M405 100 L 378 112"/></svg><div class="cur"><svg viewBox="0 0 24 24"><path d="M4 2l16 9.5-7 1.5-3.5 7z"/></svg><span>Mert</span></div><i class="clk"></i></div><div class="trl-lock">🔒 Kayıt sadece senin bilgisayarında — kimse göremez</div></div>`,{win:'r'});
      capA(s,52.85,55.9);const w=$(s,'.trl-win');K(w,[[52.5,{transform:'perspective(140em) rotateY(-20deg) rotateX(8deg)',e:LIN}],[58.5,{transform:'perspective(140em) rotateY(-5deg) rotateX(2deg)'}]]);
      $$(w,'.ct i').forEach((b,i)=>K(b,[[52.8+i*.07,{scale:'1 0',e:SNAP}],[53.3+i*.07,{scale:'1 1'}]]));draw($(w,'.c1'),53.55,.7,EO);draw($(w,'.c2'),54.3,.45,EO);
      K($(w,'.cur'),[[54.85,{translate:'58em 34em',opacity:0,e:EIO}],[55.05,{opacity:1}],[55.75,{translate:'50em 30.4em',opacity:1}],[55.9,{translate:'50em 30.4em',scale:.85,e:BK}],[56.05,{translate:'50em 30.4em',scale:1}]]);
      K($(w,'.clk'),[[55.85,{scale:.2,opacity:.9,e:EO}],[56.35,{scale:2,opacity:0}]]);K($(w,'.wb'),[[55.88,{backgroundColor:'rgba(255,255,255,.08)',color:'rgba(255,255,255,.8)'}],[56.0,{backgroundColor:'#7FD6C8',color:'#0B0C10'}]]);
      pop($(w,'.rec'),56.3,.5,.4);L($(w,'.rec i'),[{opacity:1},{opacity:.25}],56.4,.45,8);pop($(s,'.trl-lock'),56.8,.6,.7)}
    /* 9 · kişiselleştir: arka plan her vuruşta başka tema, ortadaki uygulama rengini değiştirir */
    O=0;{/* 8b · ekran kontrolü: izin → arkadaşının bilgisayarında tıkla, dosyayı sürükle, yaz */
      const s=sc('ctl',74.5,80.5,cap('Ekran kontrolü','Fareyi *eline al.*','Arkadaşın izin verirse onun bilgisayarını kendi faren ve klavyenle kullanırsın. İstediği an durdurur.',['Windows uygulaması','Önce izin ister','Ekranına çiz'])+`<div class="trl-vis">${CV}</div>`,{win:'r'});capA(s,74.8,76.6);
      const PT=[[0,700,700],[1,700,700],[1.55,222,300],[1.75,222,300],[2.55,560,330],[2.75,560,330],[3.3,470,470],[5.0,480,500],[5.5,690,600],[6,690,600]],at=t=>{let i=0;while(i<PT.length-2&&t>PT[i+1][0])i++;const a=PT[i],b=PT[i+1],k=ss((t-a[0])/(b[0]-a[0]));return[a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k-Math.sin(k*3.14)*18]},TX='Bak, böyle ayarlıyorsun 👇';
      paint($(s,'canvas'),74.5,80.5,820,820,(c,t)=>{const ok=ss((t-1)/.35),z=.94+.06*ss(t/.6);c.save();c.translate(410,410);c.scale(z,z);c.translate(-410,-410);
        /* ekran */c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=60;c.shadowOffsetY=30;box(c,20,140,780,520,26,'#0c1424');c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0;c.save();box(c,20,140,780,520,26);c.clip();const g=c.createLinearGradient(20,140,800,660);g.addColorStop(0,'#1c3f6e');g.addColorStop(.55,'#4a3b86');g.addColorStop(1,'#c26a6a');c.fillStyle=g;c.fillRect(20,140,780,520);
        /* simgeler */const dr=ss((t-1.75)/.8),[mx,my]=at(t),drop=t>2.7;const ic=(x,y,e,n)=>{say(c,e,x,y,54,400,'#fff','center');say(c,n,x,y+46,17,600,'#fff','center')};ic(100,230,'🗂️','Belgeler');ic(100,360,'🎬','Videolar');if(t<=1.75)ic(222,290,'🖼️','tatil.jpg');
        /* pencere */box(c,330,200,430,400,18,'rgba(17,20,29,.94)');say(c,'Sunum',356,228,19,700);['#ff5f57','#febc2e','#28c840'].forEach((k,i)=>{c.beginPath();c.arc(684+i*24,228,7,0,7);c.fillStyle=k;c.fill()});
        box(c,356,262,378,150,12,drop?undefined:'rgba(255,255,255,.05)');if(drop){const p=ss((t-2.7)/.3);c.save();c.globalAlpha=p;box(c,356,262,378,150,12);c.clip();const g2=c.createLinearGradient(0,262,0,412);g2.addColorStop(0,'#ffcf8a');g2.addColorStop(.55,'#ff8a6a');g2.addColorStop(1,'#2d6b8a');c.fillStyle=g2;c.fillRect(356,262,378,150);c.beginPath();c.arc(600,335,28,0,7);c.fillStyle='#fff3d0';c.fill();c.fillStyle='#1d4a63';c.beginPath();c.moveTo(356,412);c.lineTo(430,340);c.lineTo(500,395);c.lineTo(560,360);c.lineTo(650,412);c.fill();c.restore()}else{c.setLineDash([9,8]);c.strokeStyle='rgba(255,255,255,.28)';c.lineWidth=2;box(c,356,262,378,150,12);c.stroke();c.setLineDash([]);say(c,'Resmi buraya bırak',545,338,20,500,'rgba(255,255,255,.55)','center')}
        if(t>1.75&&!drop){c.globalAlpha=.92;ic(mx,my-4,'🖼️','tatil.jpg');c.globalAlpha=1}
        const n=Math.floor(cl((t-3.35)/1.5)*[...TX].length),tx=[...TX].slice(0,n).join('');box(c,356,440,378,56,12,'rgba(255,255,255,.07)');if(t>3.25){box(c,356,440,378,56,12);c.strokeStyle='#7FD6C8';c.lineWidth=2;c.stroke()}say(c,tx+(t>3.25&&(t*2.4|0)%2?'|':''),374,469,21,550);
        const sv=t>5.55;box(c,620,520,114,50,25,sv?'#7BE495':'#7FD6C8');say(c,sv?'✓ Bitti':'Kaydet',677,546,20,750,'#0B1512','center');
        /* izin sorusu */if(ok<1){c.globalAlpha=1-ok;c.fillStyle='rgba(4,6,12,.55)';c.fillRect(20,140,780,520);const pp=ss((t-.15)/.35),q=.9+.1*pp;c.globalAlpha=pp*(1-ok);c.save();c.translate(410,400);c.scale(q,q);box(c,-210,-120,420,240,26,'#171b26');face(c,0,-66,30,'D',330);say(c,'Deniz ekranını kontrol etsin mi?',0,-8,22,700,'#fff','center');box(c,-180,38,170,54,27,'rgba(255,255,255,.09)');say(c,'Hayır',-95,66,20,650,'#fff','center');box(c,10,38,170,54,27,'#7FD6C8');say(c,'İzin ver',95,66,20,750,'#0B1512','center');c.restore();c.globalAlpha=1;if(t>.35)ptr(c,560-40*ss((t-.35)/.4)-15,560-88*ss((t-.35)/.4),1.05,cl((t-.82)/.3)%1,'')}
        c.restore();
        /* üst şerit + fare */c.globalAlpha=ok;box(c,250,92,320,40,20,'rgba(230,179,133,.95)');say(c,'🖱️ Deniz kontrol ediyor',410,113,19,750,'#0B1512','center');c.globalAlpha=1;
        if(t>1){const cd=[1.6,2.6,3.3,5.52].map(q=>cl((t-q)/.4)).find(q=>q>0&&q<1)||0;ptr(c,mx,my,1.2,cd,'Deniz')}
        /* alttaki klavye */const kb=ss((t-3)/.4)*(1-ss((t-5.1)/.4));if(kb>.01){c.globalAlpha=kb;for(let r=0;r<3;r++)for(let q=0;q<10-r;q++){const on=t>3.35&&t<4.85&&hs(Math.floor(t*14)*7)*27|0,id=r*10+q;box(c,190+r*20+q*44,694+r*36,38,30,8,id===on?'#7FD6C8':'rgba(255,255,255,.1)')}c.globalAlpha=1}
        c.restore()})}
    O=22;{const TH=[['Okyanus','radial-gradient(120% 90% at 20% 10%,#0f5a80,#03111d 70%)','#5CC8FF','bokeh'],['Orman','radial-gradient(120% 90% at 80% 20%,#226a40,#04130b 70%)','#7BE495','aurora'],['Lav','radial-gradient(120% 90% at 50% 100%,#b23a16,#170502 70%)','#FF8A4C','ember'],
        ['Galaksi','radial-gradient(120% 90% at 50% 40%,#43218a,#06031a 70%)','#B88CFA','stars'],['Matrix','#020a04','#3CFF8F','matrix'],['Gül','radial-gradient(120% 90% at 30% 30%,#8a2659,#1a0611 70%)','#FF8FC2','bokeh'],
        ['Altın','radial-gradient(120% 90% at 70% 20%,#7a5414,#140d02 70%)','#F5C76A','aurora'],['Kar · açık tema','linear-gradient(#d5dfeb,#f2f6fa)','#2D6CDF','snow'],['AMOLED','#000','#FFFFFF','stars']];
      const deco=k=>{sd=k.length*7;const n={bokeh:14,aurora:3,ember:26,stars:60,matrix:22,snow:40}[k];let h='';for(let i=0;i<n;i++){const x=(R()*100).toFixed(1),y=(R()*100).toFixed(1),z=(.3+R()).toFixed(2),d=(R()*-6).toFixed(2);
        h+=k==='matrix'?`<i style="left:${x}%;animation-delay:${d}s;--z:${z}">${Array.from({length:14},()=>String.fromCharCode(0x30A0+((R()*96)|0))).join('')}</i>`:`<i style="left:${x}%;top:${y}%;--z:${z};animation-delay:${d}s"></i>`}return `<div class="dc ${k}">${h}</div>`};
      const s=sc('look',58.5,64.5,cap('Kişiselleştir','Tamamen *senin.*','Temalar, canlı arka planlar, yazı tipleri, köşeler ve açılış animasyonları — hepsi bir dokunuşta.')+
        `<div class="trl-vis"><div class="trl-amk"><div class="sb"><i class="on ac"></i><i></i><i></i><i></i></div><div class="mn"><div class="b">Bugün kim geliyor?</div><div class="b me ac">Ben! 🙋</div><div class="b">Ben de 🎉</div><div class="cp"><span>Mesaj yaz…</span><i class="ac">➤</i></div></div></div><div class="trl-thn">${TH.map(t=>`<span>${t[0]}</span>`).join('')}</div></div>`,
        {win:'r',pre:`<div class="trl-th">${TH.map(t=>`<div class="ly" style="background:${t[1]};--a:${t[2]}">${deco(t[3])}</div>`).join('')}</div>`});
      capA(s,58.85);const ts=[59.5,60,60.5,61,61.5,62,62.5,63,63.5],ly=$$(s,'.trl-th .ly'),nm=$$(s,'.trl-thn span');
      ts.forEach((t,i)=>{const e=i<ts.length-1?ts[i+1]:64.5;WIN(ly[i],t,e,0,i===ts.length-1?.12:0);WIN(nm[i],t,e,0,0);K(nm[i],[[t,{translate:'0 .6em',e:SNAP}],[t+.3,{translate:'0 0'}]])});
      const step=(base,f)=>{const fr=[[58.5,base]];ts.forEach((t,i)=>fr.push([t,{...fr[fr.length-1][1],e:'steps(1)'}],[t+.001,f(TH[i],i)]));fr.push([64.5,fr[fr.length-1][1]]);return fr};
      $$(s,'.ac').forEach(e=>K(e,step({backgroundColor:'#7FD6C8'},t=>({backgroundColor:t[2]}))));
      K($(s,'.trl-amk'),step({backgroundColor:'rgba(14,16,22,.72)',color:'#F4F1EC'},(t,i)=>i===7?{backgroundColor:'rgba(255,255,255,.82)',color:'#141821'}:{backgroundColor:'rgba(14,16,22,.62)',color:'#F4F1EC'}));
      K($(s,'.trl-cap'),step({color:'#F4F1EC'},(t,i)=>({color:i===7?'#121722':'#F4F1EC'})));K($(s,'.trl-thn'),step({color:'#F4F1EC'},(t,i)=>({color:i===7?'#2D6CDF':'#F4F1EC'})));
      K($(s,'.trl-amk'),[[58.6,{transform:'perspective(140em) rotateY(-24deg) rotateX(10deg) scale(.8)',opacity:0,e:SNAP}],[59.3,{transform:'perspective(140em) rotateY(-12deg) rotateX(5deg) scale(1)',opacity:1,e:LIN}],[64.5,{transform:'perspective(140em) rotateY(4deg) rotateX(2deg) scale(1.04)',opacity:1}]]);
      L($(s,'.trl-amk'),[{translate:'0 0'},{translate:'0 -.8em'}],59.3,.5,10)}
    O=0;{/* 9b · kendi arayüzün: parçalar sürüklenerek yer değiştirir (rail, liste, sohbet, bilgi, arkadaşlar) */
      const s=sc('dzn',86.5,92.5,cap('Kendi arayüzün','Yerini *sen* seç.','Arkadaşlarını alta al, listeyi sağa taşı, menüyü dok yap. Tasarımını kaydet, bağlantıyla paylaş.',['Sürükle bırak','Hazır tasarımlar','Bilgisayar + telefon','Paylaş'])+`<div class="trl-vis">${CV}</div>`,{win:'r'});capA(s,86.8,88.4);
      /* rail, liste, arkadaşlar, sohbet, bilgi: [x,y,w,h] */
      const D=[['Klasik',[[20,20,56,520],[88,20,190,520],[88,440,190,100],[290,20,340,520],[642,20,118,520]]],['Arkadaşlar altta',[[20,20,56,408],[88,20,190,408],[20,440,740,100],[290,20,340,408],[642,20,118,408]]],['Dok',[[200,484,380,56],[570,20,190,380],[570,412,190,60],[20,20,538,452],[770,20,0,452]]],['Adalar',[[704,20,56,520],[20,20,200,330],[20,366,200,174],[236,20,452,520],[770,20,0,520]]]],TT=[1.05,2.35,3.65],C=['#7FD6C8','#7FB8FF','#E6B385','#B88CFA','#8b93a7'];
      paint($(s,'canvas'),86.5,92.5,820,820,(c,t)=>{let i=0,k=1;TT.forEach((q,j)=>{if(t>=q){i=j+1;k=cl((t-q)/.75)}});const e=k<1?1-Math.pow(1-k,4):1,A=D[Math.max(0,i-1)][1],B=D[i][1],rc=n=>A[n].map((v,j)=>v+(B[n][j]-v)*(i?e:1)),Rr=i===2||i===3?20+8*e:14;
        c.save();c.translate(20,120);c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=60;c.shadowOffsetY=26;box(c,0,0,780,560,30,'#0e121b');c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0;const bg=c.createLinearGradient(0,0,780,560);bg.addColorStop(0,'rgba(127,184,255,.16)');bg.addColorStop(1,'rgba(184,140,250,.18)');box(c,0,0,780,560,30,bg);
        const P=(n,f)=>{const[x,y,w,h]=rc(n);if(w<4)return;const lift=n===[2,0,1][i-1]&&k<1&&i?Math.sin(k*3.14):0;c.save();c.globalAlpha=Math.min(1,w/50);if(lift){c.translate(x+w/2,y+h/2);c.scale(1+.05*lift,1+.05*lift);c.rotate(.02*lift);c.translate(-x-w/2,-y-h/2);c.shadowColor=C[n];c.shadowBlur=40*lift}box(c,x,y,w,h,Rr,'#1a202d');c.shadowColor='transparent';c.shadowBlur=0;if(lift){box(c,x,y,w,h,Rr);c.strokeStyle=C[n];c.globalAlpha*=lift;c.lineWidth=4;c.stroke();c.globalAlpha=1}c.beginPath();c.roundRect(x,y,w,h,Rr);c.clip();f(x,y,w,h);c.restore()};
        P(3,(x,y,w,h)=>{box(c,x,y,w,46,0,'rgba(255,255,255,.04)');face(c,x+28,y+23,13,'',28);box(c,x+50,y+17,90,12,6,'rgba(255,255,255,.5)');for(let j=0;j<Math.floor((h-130)/48);j++){const me=j%3===1,bw=w*(.36+.2*hs(j+3));box(c,me?x+w-bw-16:x+16,y+66+j*48,bw,34,15,me?'#7FD6C8':'rgba(255,255,255,.1)')}box(c,x+14,y+h-50,w-28,36,18,'rgba(255,255,255,.09)')});
        P(1,(x,y,w,h)=>{box(c,x+14,y+16,w-28,26,13,'rgba(255,255,255,.08)');for(let j=0;j<Math.floor((h-60)/50);j++){if(j===1)box(c,x+8,y+52+j*50,w-16,46,12,'rgba(127,184,255,.2)');face(c,x+34,y+75+j*50,16,'',[172,28,265,330,90,210,50,300][j%8]);box(c,x+60,y+64+j*50,w*.38,9,4.5,'rgba(255,255,255,.55)');box(c,x+60,y+80+j*50,w*.52,7,3.5,'rgba(255,255,255,.2)')}});
        P(4,(x,y,w,h)=>{face(c,x+w/2,y+60,30,'',28);box(c,x+w/2-30,y+104,60,10,5,'rgba(255,255,255,.5)');for(let j=0;j<4;j++)box(c,x+14,y+136+j*44,w-28,34,10,'rgba(255,255,255,.06)')});
        P(2,(x,y,w,h)=>{const n=Math.min(9,Math.floor((w-10)/58)),rw=h>130?3:1;if(h>78)say(c,'Arkadaşlar',x+16,y+20,14,700,'rgba(255,255,255,.6)');for(let q=0;q<rw;q++)for(let j=0;j<n;j++){const cy=h>78?y+58+q*46:y+h/2,cx=x+34+j*58;face(c,cx,cy,20,'ADMSBEKCZ'[(j+q*3)%9],[172,265,28,330,90,210,50,300,140][(j+q*3)%9]);c.beginPath();c.arc(cx+15,cy+15,6,0,7);c.fillStyle='#3ddc84';c.fill()}});
        P(0,(x,y,w,h)=>{const v=h>w,n=v?6:7;for(let j=0;j<n;j++){const cx=v?x+w/2:x+(w/n)*(j+.5),cy=v?y+34+j*52:y+h/2;box(c,cx-17,cy-17,34,34,11,j===1?'#7FD6C8':'rgba(255,255,255,.12)')}});
        c.restore();
        /* fare parçayı taşır */const n=[2,0,1][Math.max(0,i-1)],r=rc(n),nx=TT[i],on=k<1&&i;let mx=r[0]+r[2]*.5+20,my=r[1]+r[3]*.5+120;if(!on&&nx){const q=D[i][1][[2,0,1][i]],u=ss((t-(nx-.42))/.4);mx+=(q[0]+q[2]/2+20-mx)*u;my+=(q[1]+q[3]/2+120-my)*u}ptr(c,mx,my,1.15,on&&k<.5?k*2:0,'');
        c.globalAlpha=1;c.font='750 26px Geist,system-ui';const lb=D[i][0],lw=c.measureText(lb).width+56,ps=i?.86+.14*ss(k*3):1;c.save();c.translate(410,738);c.scale(ps,ps);box(c,-lw/2,-27,lw,54,27,'rgba(127,214,200,.16)');say(c,lb,0,1,26,750,'#A8E6DA','center');c.restore()})}
    O=0;{/* 9c · profil: hareketli fotoğraf, mini karakter, durum */
      const s=sc('prf',92.5,98.5,cap('Profilin','Fotoğrafın *hareket etsin.*','GIF ya da kısa bir video seç, profil resmin olsun. Mini karakterin de yanında yaşasın.',['GIF ve video','Mini karakter','Açıklama ve bağlantılar','“Şu an oynuyor”'])+`<div class="trl-vis">${CV}</div>`,{win:'r'});capA(s,92.8,94.6);
      /* döngülü örnek: gezegenin çevresinde dönen roket */
      const loop=(c,x,y,r,t)=>{c.save();c.beginPath();c.arc(x,y,r,0,7);c.clip();const g=c.createLinearGradient(x-r,y-r,x+r,y+r);g.addColorStop(0,'#2a1468');g.addColorStop(.6,'#a8327e');g.addColorStop(1,'#ffb36b');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.fillStyle='#fff';for(let i=0;i<34;i++){const a=hs(i+2)*6.283+t*.25,q=r*(.35+.95*hs(i+40));c.globalAlpha=.35+.6*Math.abs(Math.sin(t*2+i));c.beginPath();c.arc(x+Math.cos(a)*q,y+Math.sin(a)*q,r*.012*(1+hs(i)),0,7);c.fill()}c.globalAlpha=1;
        const a=t*2.1,px=Math.cos(a)*r*.72,py=Math.sin(a)*r*.24,bk=Math.sin(a)<0;const rk=()=>{c.save();c.translate(x+px,y+py-r*.02);c.rotate(Math.atan2(Math.cos(a)*.24,-Math.sin(a)*.72));for(let j=1;j<9;j++){c.globalAlpha=.5*(1-j/9);c.fillStyle='#ffd27a';c.beginPath();c.arc(-r*(.1+j*.045),0,r*(.05-j*.004),0,7);c.fill()}c.globalAlpha=1;c.fillStyle='#fff';c.beginPath();c.ellipse(0,0,r*.15,r*.065,0,0,7);c.fill();c.fillStyle='#ff5a6a';c.beginPath();c.ellipse(r*.1,0,r*.06,r*.045,0,0,7);c.fill();c.fillStyle='#7FB8FF';c.beginPath();c.arc(r*.02,0,r*.03,0,7);c.fill();c.restore()};
        if(bk)rk();const pg=c.createRadialGradient(x-r*.18,y-r*.2,0,x,y,r*.46);pg.addColorStop(0,'#ffe3a8');pg.addColorStop(.5,'#f08a5a');pg.addColorStop(1,'#7a2b5e');c.beginPath();c.arc(x,y,r*.42,0,7);c.fillStyle=pg;c.fill();c.save();c.clip();c.strokeStyle='rgba(255,240,210,.32)';c.lineWidth=r*.05;for(let j=-2;j<3;j++){c.beginPath();c.ellipse(x,y+j*r*.17,r*.5,r*.07,.12,0,7);c.stroke()}c.restore();if(!bk)rk();c.restore()};
      paint($(s,'canvas'),92.5,98.5,820,820,(c,t)=>{const u=ss((t-.1)/.5),mv=ss((t-1.35)/.35);c.save();c.translate(0,(1-u)*60);c.globalAlpha=u;
        c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=60;c.shadowOffsetY=26;box(c,150,150,520,560,44,'#151a25');c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0;c.save();box(c,150,150,520,560,44);c.clip();const g=c.createLinearGradient(150,150,670,330);g.addColorStop(0,'#3a2a86');g.addColorStop(1,'#d06a8c');c.fillStyle=g;c.fillRect(150,150,520,180);c.restore();
        const X=410,Y=330,r=118;c.beginPath();c.arc(X,Y,r+12,0,7);c.fillStyle='#151a25';c.fill();/* önce duran fotoğraf, sonra hareketlenir */loop(c,X,Y,r,mv>0?(t-1.35)*mv:0);if(mv>0&&mv<1){c.beginPath();c.arc(X,Y,r+90*mv,0,7);c.strokeStyle='#A8E6DA';c.globalAlpha=u*(1-mv);c.lineWidth=6;c.stroke();c.globalAlpha=u}
        const tg=ss((t-1.2)/.3);c.globalAlpha=u*tg;box(c,X+58,Y-120,96,42,21,'#7FD6C8');say(c,'GIF',X+106,Y-98,21,850,'#0B1512','center');c.globalAlpha=u;
        say(c,'Deniz',X,496,38,800,'#fff','center');say(c,'“Uzaya gidiyorum, dönünce yazarım.”',X,540,20,500,'rgba(244,241,236,.72)','center');
        const st=ss((t-2.6)/.4);c.globalAlpha=u*st;box(c,190,576,440,64,20,'rgba(255,255,255,.06)');say(c,'🎮',228,609,28,400,'#fff','center');say(c,'Şu an oynuyor',258,598,15,600,'#A8E6DA');say(c,'Rocket League · 24 dk',258,621,19,650);c.globalAlpha=u;
        /* aynı fotoğraf küçük: sohbette, listede */const q=ss((t-3.3)/.45);if(q>0){[[92,240,44],[742,420,52],[80,600,36]].forEach(([x,y,z],j)=>{const k=ss((t-3.3-j*.14)/.4);if(k<=0)return;c.globalAlpha=u*k;loop(c,x,y+(1-k)*30,z*k,t-1.35+j*.4);c.beginPath();c.arc(x+z*.7,y+z*.7,9,0,7);c.fillStyle='#3ddc84';c.fill()});c.globalAlpha=u}
        c.restore();/* mini karakter kartın üstünde yürür */const D2=window.Pets&&Pets._t&&Pets._t.draw;if(D2&&u>.9){const w=ss((t-.9)/3.4),mx=200+400*w,go=w>0&&w<1,k9=KD||(KD=document.createElement('canvas'));k9.width=k9.height=360;/* sabit ölçüde çizilip küçültülür: ayak yeri ekran boyuna göre kaymasın */const kc=k9.getContext('2d');D2(kc,{k:'kedi',c:{k:'#F2A65A',h:'#FFE3C2',s:'#E5484D',p:'#F2A65A',e:'#1B1424'},n:'Limon'},{f:1,hap:go?0:.6,mo:go?0:.5},{us:4,ax:180,ay:300,ph:t*9,amp:go?1:0,vx:go?40:0,now:t*1000});
        if(!KY){const d=kc.getImageData(0,0,360,360).data;for(let y=359;y>0&&!KY;y--)for(let x=0;x<360;x++)if(d[(y*360+x)*4+3]>160){KY=y+1;break}}c.imageSmoothingEnabled=true;c.drawImage(k9,mx-105,152-KY*.583,210,210)}})}
    O=0;{/* 9d · her cihazda: bilgisayardan yazılan mesaj telefona düşer */
      const s=sc('dev',98.5,104.5,cap('Her cihazda','Nerede olursan ol, *aynı sohbet.*','Windows uygulaması, Android uygulaması ya da yalnızca tarayıcı. QR kodu okut, girişin hazır.',['Windows','Android','Tarayıcı','Kapalıyken de bildirim'])+`<div class="trl-vis">${CV}</div>`,{win:'r'});capA(s,98.8,100.2);
      const MS=['Yola çıktım 🚗','Harika, bekliyoruz','10 dk’ya oradayım'];
      const chat=(c,x,y,w,h,z,t,lag)=>{c.save();box(c,x,y,w,h,z*8);c.clip();const g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,'#142235');g.addColorStop(1,'#241a3c');c.fillStyle=g;c.fillRect(x,y,w,h);MS.forEach((m,i)=>{const k=ss((t-1.3-i*1.05-lag)/.3);if(k<=0)return;const me=i!==1;c.font=`600 ${z*19}px Geist,Twemoji,system-ui`;const bw=c.measureText(m).width+z*34,by=y+z*56+i*z*56;c.globalAlpha=k;box(c,me?x+w-bw-z*16:x+z*16,by+(1-k)*20,bw,z*42,z*19,me?'#A8E6DA':'rgba(255,255,255,.13)');say(c,m,(me?x+w-bw-z*16:x+z*16)+z*17,by+(1-k)*20+z*22,z*19,600,me?'#0B1512':'#fff')});c.globalAlpha=1;c.restore()};
      paint($(s,'canvas'),98.5,104.5,820,820,(c,t)=>{const a=ss((t-.1)/.55),b=ss((t-.45)/.55);
        c.save();c.globalAlpha=a;c.translate(0,(1-a)*60);c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=60;c.shadowOffsetY=26;box(c,30,180,620,410,24,'#20242e');c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0;box(c,0,590,680,26,13,'#2d323e');box(c,270,590,140,10,5,'#171a22');
        box(c,46,196,588,378,14,'#0d111a');box(c,58,208,54,354,14,'#1a202d');for(let j=0;j<5;j++)box(c,70,222+j*46,30,30,10,j===1?'#7FD6C8':'rgba(255,255,255,.12)');box(c,122,208,150,354,14,'#1a202d');for(let j=0;j<6;j++){face(c,148,240+j*54,15,'',[172,28,265,330,90,210][j]);box(c,172,230+j*54,70,8,4,'rgba(255,255,255,.5)');box(c,172,245+j*54,84,7,3.5,'rgba(255,255,255,.18)')}chat(c,282,208,276,354,1.12,t,0);c.restore();
        c.save();c.globalAlpha=b;c.translate(0,(1-b)*90);c.shadowColor='rgba(0,0,0,.7)';c.shadowBlur=50;c.shadowOffsetY=24;box(c,560,300,236,460,40,'#05060a');c.shadowColor='transparent';c.shadowBlur=0;c.shadowOffsetY=0;chat(c,570,310,216,440,.88,t,.32);box(c,584,700,188,34,17,'rgba(255,255,255,.12)');box(c,742,704,26,26,13,'#7FD6C8');box(c,640,320,76,20,10,'#000');
        const nt=ss((t-4.3)/.35);if(nt>0){c.globalAlpha=nt;box(c,578,350-(1-nt)*60,200,66,18,'rgba(32,36,48,.96)');face(c,606,383-(1-nt)*60,17,'M',28);say(c,'Mert arıyor…',632,373-(1-nt)*60,17,750);say(c,'Toplantı',632,394-(1-nt)*60,14,500,'#A8E6DA')}c.restore();
        /* eşitlenme izi */MS.forEach((m,i)=>{const k=cl((t-1.3-i*1.05)/.42);if(k<=0||k>=1)return;const f=i===1,x0=540,y0=300+i*70,x1=640,y1=400+i*56,u=f?1-k:k,q=1-u,X=q*q*x0+2*q*u*620+u*u*x1,Y=q*q*y0+2*q*u*(y0-110)+u*u*y1;c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(X,Y,0,X,Y,46);g.addColorStop(0,'rgba(200,255,240,.95)');g.addColorStop(1,'rgba(127,214,200,0)');c.fillStyle=g;c.fillRect(X-50,Y-50,100,100);c.restore()})})}
    /* 10 · montaj: kelimeler kameraya doğru uçar (warp), sonra “Ve çok daha fazlası.” */
    O=40;{const WS=['🔊 Sesli oda','🎵 Herkese müzik','🔒 Şifreli gruplar','🫥 Geçici sohbet','🖍️ Mesajın üstüne çiz','📅 Etkinlik planla','⏰ Hatırlatıcılar','🎮 “Şu an oynuyor”','🪟 Mini pencere','🎭 Ses değiştirici','🥣 Emoji karıştır','👁️ Tek seferlik fotoğraf','📖 Reddit ve X okuyucu','📥 WhatsApp’tan taşı','🧱 Widget’lar','📣 Ses efektleri','📊 Yıl özeti','🎂 Doğum günleri','💾 Yedekleme','🚪 Misafir girişi','📨 Toplu mesaj','🌍 English too'];
      sd=11;const s=sc('mont',64.5,70.5,`<div class="trl-warp">${Array.from({length:64},()=>`<i style="rotate:${(R()*360).toFixed(1)}deg;--d:${(R()*-1.2).toFixed(2)}s;--l:${(.4+R()*.8).toFixed(2)}"></i>`).join('')}</div><div class="trl-wl">${WS.map(w=>`<b>${w}</b>`).join('')}</div><div class="trl-cw last"><h2 class="trl-h c">${Wd('Ve çok daha *fazlası.*')}</h2></div>`,{win:'n',wout:'n',fi:.05,fo:.06,z0:1,z1:1});
      /* kelimeler birer birer yerine oturur ve kalır (okunabilsin); sonra hepsi kameraya doğru geçer */
      $$(s,'.trl-wl b').forEach((e,i)=>{const t=64.6+i*.125;K(e,[[t,{scale:2.4,opacity:0,filter:'blur(10px)',e:SNAP}],[t+.34,{scale:1,opacity:1,filter:'blur(0px)'}]])});
      K($(s,'.trl-wl'),[[64.5,{scale:.96,opacity:1,e:LIN}],[68.85,{scale:1.03,opacity:1,e:EIN}],[69.3,{scale:1.7,opacity:0}]]);
      const l=$(s,'.last');rise(l,69.35,.09,.6);K(l,[[69.3,{scale:1.2,e:SNAP}],[70.1,{scale:1,e:EIN}],[70.5,{scale:.85}]])}
    /* 11 · son kart: logo yeniden kurulur, “Hemen başla” / “Tekrar izle” */
    O=40;{const s=sc('end',70.5,1e4,`<div class="trl-lgw end">${logo('b')}<div class="trl-tg"><b>${Wd('Toplantı')}</b><span>Hadi başlayalım.</span></div><div class="trl-cta"><button type="button" class="pri" data-trl="close">Hemen başla</button><button type="button" data-trl="replay">↺ Tekrar izle</button></div></div>${sparks(22)}<div class="trl-glo"></div>`,{win:'n',wout:'n',fi:.05,fo:.1,z0:1.08,z1:1});
      $$(s,'.pt').forEach((g,i)=>K(g,[[70.5,{scale:0,rotate:`${(i%2?1:-1)*140}deg`,opacity:0,e:'cubic-bezier(.2,1.25,.4,1)'}],[71.15+i*.06,{scale:1,rotate:'0deg',opacity:1}]]));
      K($(s,'.sw'),[[70.55,{scale:.1,opacity:.9,e:'cubic-bezier(.1,.8,.3,1)'}],[71.6,{scale:1.9,opacity:0}]]);K($(s,'.sw2'),[[70.7,{scale:.1,opacity:.6,e:'cubic-bezier(.1,.8,.3,1)'}],[72,{scale:2.6,opacity:0}]]);
      burst($(s,'.trl-spk'),70.55,[20,48],1.4);K($(s,'.wd'),[[71.2,{clipPath:'inset(-5% 100% -5% 0)',translate:'0 16px',e:EO}],[72,{clipPath:'inset(-5% 0% -5% 0)',translate:'0 0'}]]);
      rise($(s,'.trl-tg b'),71.75,.05,.7);up($(s,'.trl-tg span'),72.0,.7,'.6em');$$(s,'.trl-cta button').forEach((b,i)=>pop(b,72.35+i*.12,.6,.7));
      L($(s,'.trl-glo'),[{opacity:.55,scale:.95},{opacity:1,scale:1.05}],71,2.2,1e3)}
    /* genel: flaşlar, sinema şeritleri */
    O=0;{const fr=[[0,{opacity:0}]];HITS.forEach(h=>fr.push([h,{opacity:0}],[h,{opacity:h===4.5||h===END?.95:.55,e:'cubic-bezier(.2,.8,.3,1)'}],[h+(h===4.5||h===END?.55:.3),{opacity:0}]));fr.push([T,{opacity:0}]);K($(EL,'.trl-fl'),fr);
      $$(EL,'.trl-lb').forEach(b=>K(b,[[0,{scale:'1 0',e:SNAP}],[.8,{scale:'1 1'}],[END-.2,{scale:'1 1',e:EIO}],[END+.7,{scale:'1 0'}]]))}
  }

  /* ── ses: hazır karışım (fragman.mp3: müzik + geçiş efektleri, filmin saniyesine göre dizili — tools/toplanti-fragman). Yalnız film açılınca indirilir.
     Kaynak: filmin saatinden (M) başlar; indirme geç biterse müzik o andan yumuşakça girer. Ses kapalıysa (toplanti:trlsnd=0) dosya hiç inmez. */
  const AU=(()=>{let ac=null,buf=null,ld=null,src=null,out=null,n=0;const URL_='fragman.mp3?v=20261224d';
    const on=()=>{try{return localStorage.getItem(SND)!=='0'}catch{return true}};
    function ctx(){if(ac)return ac;const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;return ac=new C({latencyHint:'playback'})}
    function load(){const c=ctx();if(!c||!on())return Promise.resolve();return ld=ld||fetch(URL_).then(r=>{if(!r.ok)throw r.status;return r.arrayBuffer()}).then(b=>new Promise((y,h)=>c.decodeAudioData(b,y,h))).then(b=>{buf=b}).catch(()=>{ld=null})}
    function kill(){n++;if(src){const s=src,o=out;try{o.gain.cancelScheduledValues(0);o.gain.setTargetAtTime(0,ac.currentTime,.03);s.stop(ac.currentTime+.25)}catch{}}src=out=null}
    function start(){kill();if(!on())return;const c=ctx();if(!c)return;const id=n;if(c.state!=='running'){c.resume().catch(()=>{});if(c.state!=='running'){paintSnd();return}}
      if(!buf){load().then(()=>{if(id===n&&buf&&M&&!paused&&!ended)start()});paintSnd();return}
      const t=(M?.currentTime||0)/1000+.03,w=c.currentTime+.03;if(t>=buf.duration)return;src=c.createBufferSource();src.buffer=buf;out=c.createGain();out.gain.setValueAtTime(0,w);out.gain.linearRampToValueAtTime(.75,w+(t<.1?.01:.12));src.connect(out).connect(c.destination);src.start(w,t);paintSnd()}
    function unlock(){const c=ctx();if(c&&c.state!=='running')return c.resume().then(()=>{if(!paused&&!ended)start();paintSnd()},()=>{});return null}
    return{start,kill,unlock,load,on,get ok(){return !!ac&&ac.state==='running'},get loaded(){return !!buf},get playing(){return !!src},set(v){try{localStorage.setItem(SND,v?'1':'0')}catch{}if(!v)kill();else if(!paused&&!ended)start();paintSnd()}}})();

  /* ── oynatıcı ── */
  const ICO={play:'<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>',pause:'<svg viewBox="0 0 24 24"><path d="M6.5 4.5h4v15h-4zM13.5 4.5h4v15h-4z" fill="currentColor"/></svg>',
    replay:'<svg viewBox="0 0 24 24"><path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z" fill="currentColor"/></svg>',
    snd:'<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>',
    mute:'<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    fs:'<svg viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    x:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'};
  const fmt=s=>{s=Math.max(0,Math.floor(s));return `${(s/60)|0}:${String(s%60).padStart(2,'0')}`};
  const chOf=t=>{let k=0;CH.forEach((c,i)=>{if(t>=c[0])k=i});return k};
  function uiHTML(){const segs=CH.map((c,i)=>{const b=i<CH.length-1?CH[i+1][0]:T;return `<div class="trl-seg" style="flex:${b-c[0]}"><i></i></div>`}).join('');
    return `<div class="trl-top"><button type="button" class="trl-snd" data-trl="snd" hidden>🔊 Sesi aç</button><button type="button" class="trl-skip" data-trl="close">${auto?'Geç':'Kapat'} <span aria-hidden="true">›</span></button></div>
      <div class="trl-ui"><div class="trl-pb" role="slider" tabindex="0" aria-label="Film konumu" aria-valuemin="0" aria-valuemax="${T}"><div class="trl-segs">${segs}</div><i class="trl-dot"></i><span class="trl-tip"></span></div>
      <div class="trl-row"><button type="button" class="trl-b" data-trl="play" aria-label="Oynat / duraklat"></button><button type="button" class="trl-b" data-trl="mute" aria-label="Ses"></button><span class="trl-tm"></span><span class="trl-chn"></span><button type="button" class="trl-b" data-trl="fs" aria-label="Tam ekran">${ICO.fs}</button><button type="button" class="trl-b" data-trl="close" aria-label="Kapat">${ICO.x}</button></div></div>`}
  function paintSnd(){if(!EL)return;const m=$(EL,'[data-trl=mute]');if(m)m.innerHTML=AU.on()?ICO.snd:ICO.mute;const s=$(EL,'.trl-snd');if(s)s.hidden=!(AU.on()&&!AU.ok&&!ended)}
  function paintBtn(){const b=EL&&$(EL,'[data-trl=play]');if(b)b.innerHTML=ended?ICO.replay:paused?ICO.play:ICO.pause;EL?.classList.toggle('paused',paused||ended)}
  function frame(){if(!EL)return;const t=Math.min(T,(M?.currentTime||0)/1000);
    $$(EL,'.trl-seg i').forEach((e,k)=>{const a=CH[k][0],b=k<CH.length-1?CH[k+1][0]:T;e.style.scale=`${Math.max(0,Math.min(1,(t-a)/(b-a)))} 1`});
    $(EL,'.trl-dot').style.left=(t/T*100)+'%';EL.classList.toggle('cta-on',t>=END+.7||ended); /* son kart görünmeden düğmeleri basılmasın (film boyunca görünmez “Hemen başla” filmi kapatıyordu) */$(EL,'.trl-tm').textContent=`${fmt(t)} / ${fmt(T)}`;const c=CH[chOf(t)][1],n=$(EL,'.trl-chn');if(n.textContent!==`· ${c}`)n.textContent=`· ${c}`;
    const pb=$(EL,'.trl-pb');pb.setAttribute('aria-valuenow',t.toFixed(0));pb.setAttribute('aria-valuetext',`${fmt(t)} — ${c}`);
    for(const p of PT){if(t<p.a-.02||t>p.b+.02)continue;const r=p.cv.offsetWidth*Math.min(2,devicePixelRatio||1);if(r<2)continue;const W=Math.min(1700,Math.round(r)),H=Math.round(W*p.h/p.w);if(p.cv.width!==W||p.cv.height!==H){p.cv.width=W;p.cv.height=H;p.t=-1}if(p.t===t)continue;p.t=t;
      const c=p.cv.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);c.scale(W/p.w,W/p.w);try{p.f(c,t-p.a)}catch(e){if(!p.er){p.er=1;console.warn('fragman',e)}}}
    raf=requestAnimationFrame(frame)}
  function go(){if(!M)return;let t=(M.currentTime||0)/1000;if(ended||t>=T-.05){t=0;ended=false}
    for(const a of AN){const end=a.effect.getComputedTiming().endTime;a.currentTime=t*1000;if(t*1000<end)a.play();else a.pause()}
    M.currentTime=t*1000;M.play();paused=false;AU.start();paintBtn();paintSnd();idle()}
  function stop(){if(!M)return;AN.forEach(a=>a.pause());M.pause();paused=true;AU.kill();paintBtn();showUI()}
  function seek(s,keep){if(!M)return;s=Math.max(0,Math.min(T,s));const was=!paused&&!ended;AN.forEach(a=>a.pause());M.pause();AU.kill();
    AN.forEach(a=>a.currentTime=s*1000);M.currentTime=s*1000;ended=s>=T;paused=true;if(was&&keep!==false&&!ended)go();else paintBtn()}
  function toggle(){if(ended){ended=false;seek(0,false);go();return}paused?go():stop();ind(paused?'pause':'play')}
  function ind(k){const e=$(EL,'.trl-ind');if(!e)return;e.innerHTML=ICO[k];e.getAnimations().forEach(a=>a.cancel());e.animate([{opacity:.9,scale:.7},{opacity:0,scale:1.25}],{duration:520,easing:'ease-out'})}
  function onEnd(){ended=true;paused=true;paintBtn();showUI();paintSnd()}
  function showUI(){if(!EL)return;EL.classList.remove('idle');clearTimeout(idleT)}
  function idle(){showUI();idleT=setTimeout(()=>{if(EL&&!paused&&!ended&&!EL.matches(':has(.trl-ui:hover,.trl-pb:focus-visible)'))EL.classList.add('idle')},2400)}
  function fit(){if(!EL)return;const W=innerWidth,H=innerHeight,pt=W/H<.9;EL.classList.toggle('pt',pt);const lb=pt?0:Math.round(H*.055);EL.style.setProperty('--lb',lb+'px');
    const fs=pt?Math.min(W/90,(H-40)/160):Math.min(W/160,(H-lb*2)/90);EL.style.setProperty('--fs',fs.toFixed(3)+'px')}
  function wire(){const pb=$(EL,'.trl-pb'),tip=$(EL,'.trl-tip');let drag=false,was=false;
    const at=e=>{const r=pb.getBoundingClientRect();return Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*T};
    pb.addEventListener('pointermove',e=>{const s=at(e);tip.textContent=`${fmt(s)} · ${CH[chOf(s)][1]}`;tip.style.left=(s/T*100)+'%';if(drag)seek(s,false)});
    pb.addEventListener('pointerdown',e=>{drag=true;was=!paused&&!ended;pb.setPointerCapture(e.pointerId);EL.classList.add('drag');seek(at(e),false);e.preventDefault()});
    const upE=()=>{if(!drag)return;drag=false;EL.classList.remove('drag');if(was||ended===false&&!paused)go();else{paintBtn()}};pb.addEventListener('pointerup',upE);pb.addEventListener('pointercancel',upE);
    pb.addEventListener('keydown',e=>{const t=(M.currentTime||0)/1000;if(e.key==='ArrowLeft'){seek(t-5);e.preventDefault();e.stopPropagation()}else if(e.key==='ArrowRight'){seek(t+5);e.preventDefault();e.stopPropagation()}});
    EL.addEventListener('click',e=>{AU.unlock();const b=e.target.closest('[data-trl]');if(b){const k=b.dataset.trl;e.stopPropagation();
        if(k==='close')close();else if(k==='replay'){ended=false;seek(0,false);go()}else if(k==='play')toggle();else if(k==='mute')AU.set(!AU.on());else if(k==='fs')fsT();else if(k==='snd'){AU.unlock();paintSnd()}return}
      if(e.target.closest('.trl-ui,.trl-top'))return;if(e.pointerType==='touch'&&EL.classList.contains('idle')){idle();return}toggle()});
    EL.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')idle()});EL.addEventListener('pointerdown',()=>{AU.unlock();idle()});
    addEventListener('keydown',kd,true);addEventListener('resize',fit);document.addEventListener('visibilitychange',vis);document.addEventListener('fullscreenchange',fsc)}
  function kd(e){if(!EL)return;const k=e.key,t=(M.currentTime||0)/1000;let h=true;
    if(k===' '||k==='k'||k==='K'){if(e.target.closest?.('button')&&k===' ')return;toggle()}else if(k==='Escape'){if(document.fullscreenElement&&fsOurs)return;close()}
    else if(k==='ArrowLeft')seek(t-5);else if(k==='ArrowRight')seek(t+5);else if(k==='j'||k==='J')seek(t-10);else if(k==='l'||k==='L')seek(t+10);
    else if(k==='m'||k==='M')AU.set(!AU.on());else if(k==='f'||k==='F')fsT();else if(/^[0-9]$/.test(k))seek(T*+k/10);else if(k==='Home')seek(0);else if(k==='End')seek(T-.01);else h=k==='Tab'?false:!e.ctrlKey&&!e.metaKey&&!e.altKey&&k.length===1;
    if(h){e.preventDefault();e.stopPropagation();showUI();idle()}}
  function vis(){if(document.hidden&&!paused&&!ended)stop()}
  function fsT(){if(document.fullscreenElement){document.exitFullscreen?.().catch(()=>{});return}EL.requestFullscreen?.().then(()=>{fsOurs=true},()=>{})}
  function fsc(){if(!document.fullscreenElement)fsOurs=false;fit()}
  function fontLoad(){if(document.getElementById('trlFont'))return;const l=document.createElement('link');l.id='trlFont';l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700;800;900&display=swap';document.head.append(l)}

  async function open(o={}){if(EL)return;auto=!!o.auto;PEND=true;fontLoad();lastFocus=document.activeElement;
    try{await Promise.race([Promise.all([document.fonts.load('900 20px Geist'),document.fonts.load('600 20px Geist'),AU.load()]),new Promise(r=>setTimeout(r,1200))])}catch{}
    AN=[];ended=false;paused=true;EL=document.createElement('div');EL.className='trl';EL.setAttribute('role','dialog');EL.setAttribute('aria-modal','true');EL.setAttribute('aria-label','Toplantı tanıtım filmi');EL.setAttribute('data-noi18n','');
    EL.innerHTML=`<div class="trl-stg"></div><div class="trl-fl"></div><i class="trl-lb t"></i><i class="trl-lb b"></i><div class="trl-grain"></div><div class="trl-vig"></div><div class="trl-ind"></div>${uiHTML()}`;
    document.body.append(EL);STG=$(EL,'.trl-stg');fit();build();
    M=new Animation(new KeyframeEffect(null,[],{duration:T*1000,fill:'forwards'}),document.timeline);M.onfinish=onEnd;
    wire();EL.animate([{opacity:0},{opacity:1}],{duration:450,easing:'ease'});go();frame();setTimeout(()=>$(EL,'[data-trl=play]')?.focus({preventScroll:true}),60)}
  function close(){if(!EL)return;const e=EL;EL=null;cancelAnimationFrame(raf);clearTimeout(idleT);AU.kill();AN.forEach(a=>a.pause());
    removeEventListener('keydown',kd,true);removeEventListener('resize',fit);document.removeEventListener('visibilitychange',vis);document.removeEventListener('fullscreenchange',fsc);
    if(document.fullscreenElement&&fsOurs)document.exitFullscreen?.().catch(()=>{});fsOurs=false;
    try{localStorage.setItem(SEEN,'1')}catch{}const done=()=>{e.remove();AN=[];M=null;PEND=false;try{dispatchEvent(new CustomEvent('trailer-done'))}catch{}};
    e.animate([{opacity:1},{opacity:0}],{duration:380,easing:'ease',fill:'forwards'}).finished.then(done,done);try{lastFocus?.focus?.({preventScroll:true})}catch{}}

  /* yeni kullanıcıya bir kez: açılış animasyonu bitince */
  const fresh=(()=>{try{return !localStorage.getItem(SEEN)&&!(typeof News!=='undefined'&&News.old)&&!window.TP_DENETIM&&!window.TP_INDIR&&!/oda=|bitti|sohbet=|ekle=|ayarlar/.test(location.hash)&&document.visibilityState==='visible'}catch{return false}})();
  if(fresh&&!OFF()&&!CALM()){PEND=true;const start=()=>setTimeout(()=>{if(!EL&&PEND)open({auto:true})},350);
    const after=()=>{if(window.Intro&&Intro.on)addEventListener('intro-done',start,{once:true});else start()};
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(after,50));else setTimeout(after,50)}
  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-trailer]');if(!b)return;e.preventDefault();open()});
  return{open,close,seek:s=>{seek(s,false)},get pending(){return PEND},get on(){return !!EL},get T(){return T},CH,get ses(){return{indi:AU.loaded,caliyor:AU.playing}}/* test */};
})();
window.Trailer=Trailer;
