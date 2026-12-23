/* Tanıtım filmi (2026-12-08 — kullanıcı: “yeni gelen herkese fragman gibi, bol animasyonlu, aşırı kaliteli YouTube videosu tarzında, bütün özellikleri özetlesin”).
   Video DOSYASI değil: DOM + WAAPI ile çizilen ~78 sn'lik film + WebAudio ile anında üretilen müzik ve efektler (dosya yok, her ekranda keskin, 0 KB medya).
   Zaman çizelgesi: bütün animasyonlar açılışta kendi gecikmeleriyle kurulur (fill both, duraklatılmış); oynatıcı hepsini birlikte oynatır / durdurur / sarar.
   KURAL: bir öğede aynı özelliği iki animasyon sürmez (fill both çakışır) — çok aşamalı hareket tek K() ile, farklı özellikler ayrı K() olabilir.
   Ölçü: 1em = 10 tasarım pikseli; yatayda 160×90em, dikeyde (telefon) 90×160em sahne, ölçek --fs (fit). Sahneler `sc()`, metin `Wd()`+`rise()`.
   Müzik: 120 BPM, sahne geçişleri ölçü başlarında (4.5 + 2k sn). `AU` olay listesi `music()` → ileriye bakan zamanlayıcı (sarınca yeniden kurulur).
   Yeni kullanıcıya (News.old değil, denetim değil, davet bağlantısı değil) açılış animasyonundan sonra BİR KEZ kendiliğinden (toplanti:trailer);
   o sırada Kişiselleştir (look.js onboard) ve rehber (tour.js) bekler. Giriş: [data-trailer] (ana ekran “Tanıtımı izle”, Rehber).
   API: Trailer.open({auto}), close(), seek(sn) (test: o ana sarar, durdurur), pending, on. Klavye: Boşluk/K, ← →, J L, M, F, Esc, 0–9. */
const Trailer=(()=>{
  const OFF=()=>document.documentElement.dataset.motion==='off',CALM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SEEN='toplanti:trailer',SND='toplanti:trlsnd';
  const EO='cubic-bezier(.22,1,.36,1)',EIN='cubic-bezier(.55,0,.75,.2)',EIO='cubic-bezier(.65,0,.35,1)',BK='cubic-bezier(.34,1.56,.64,1)',SNAP='cubic-bezier(.16,1,.3,1)',LIN='linear';
  const T=78;
  const CH=[[0,'Giriş'],[8.5,'Görüşme'],[16.5,'Ses'],[22.5,'Sohbet'],[32.5,'Oyunlar'],[40.5,'Birlikte izle'],[46.5,'Altyazı ve özet'],[52.5,'Çiz, kontrol et, kaydet'],[58.5,'Kişiselleştir'],[64.5,'Daha fazlası'],[70.5,'Başla']];
  const HITS=[.5,1.2,1.9,4.5,33.5,38,70.5];
  let sd=1;const R=()=>{sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const $=(r,s)=>r.querySelector(s),$$=(r,s)=>[...r.querySelectorAll(s)];
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  let AN=[],M=null,EL=null,STG=null,paused=true,ended=false,auto=false,PEND=false,raf=0,idleT=0,lastFocus=null,fsOurs=false;

  /* ── zaman çizelgesi yardımcıları (saniye) ── */
  function K(el,fr){if(!el)return null;const t0=fr[0][0],t1=fr[fr.length-1][0],D=Math.max(.001,t1-t0);
    const kf=fr.map(([t,p])=>{const o={...p},e=o.e;delete o.e;o.offset=Math.min(1,Math.max(0,(t-t0)/D));o.easing=e||EO;return o});
    const a=el.animate(kf,{delay:t0*1000,duration:D*1000,fill:'both'});a.pause();AN.push(a);return a}
  function L(el,kf,t0,dur,n,o={}){if(!el)return null;const a=el.animate(kf,{delay:t0*1000,duration:dur*1000,iterations:n,fill:'both',direction:o.dir||'alternate',easing:o.e||'ease-in-out'});a.pause();AN.push(a);return a}
  function WIN(el,t0,t1,fi=.15,fo=.15){const H={opacity:0,visibility:'hidden'},V='visible',fr=[];
    if(t0>0)fr.push([0,H],[t0,{opacity:0,visibility:V,e:LIN}]);else fr.push([0,{opacity:fi?0:1,visibility:V,e:LIN}]);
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

  /* ── sahneler ── */
  function build(){sd=1;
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
    /* 5 · oyunlar: hızlı kesmeler — “Sıkıldın mı?” / “Oyna.” / XOX / Dört Bağla / Mayın Tarlası / Gladyatör K.O. / liste */
    {const gm=(cls,inner,lab)=>`<div class="trl-gm ${cls}">${inner}${lab?`<div class="gl">${lab}</div>`:''}</div>`;
      const xo=`<svg viewBox="0 0 300 300"><g class="gr">${['M100 10V290','M200 10V290','M10 100H290','M10 200H290'].map(d=>`<path pathLength="1" d="${d}"/>`).join('')}</g>${[['x',0,0],['o',1,0],['x',1,1],['o',2,0],['x',2,2]].map(([k,c,r])=>{const x=c*100+50,y=r*100+50;return k==='x'?`<path class="mk x" pathLength="1" d="M${x-26} ${y-26}L${x+26} ${y+26}M${x+26} ${y-26}L${x-26} ${y+26}"/>`:`<circle class="mk o" pathLength="1" cx="${x}" cy="${y}" r="28"/>`}).join('')}<path class="wl" pathLength="1" d="M30 30L270 270"/></svg>`;
      const DS=[[1,0,'a'],[1,1,'b'],[2,0,'a'],[2,1,'b'],[3,0,'a'],[3,1,'b'],[4,0,'a']],c4=`<div class="c4"><div class="hl"></div>${DS.map(([c,r,k])=>`<i class="${k}" style="left:${c*5.6+.5}em;bottom:${r*5.6+.5}em"></i>`).join('')}</div>`;
      sd=5;const mines=new Set();while(mines.size<10)mines.add(Math.floor(R()*81));
      const near=i=>{const x=i%9,y=(i/9)|0;let n=0;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const X=x+a,Y=y+b;if((a||b)&&X>=0&&Y>=0&&X<9&&Y<9&&mines.has(Y*9+X))n++}return n};
      const ms=`<div class="mn">${Array.from({length:81},(_,i)=>`<div class="c${mines.has(i)?' m':''}"><span class="n n${near(i)}">${mines.has(i)?'':near(i)||''}</span><i class="f">${mines.has(i)&&i%3===0?'🚩':''}</i></div>`).join('')}</div>`;
      const gl=`<div class="ar"><div class="ft l">${av('Ayşe',172)}<div class="hp"><i></i></div><b>⚔️</b></div><div class="ft r">${av('Mert',28)}<div class="hp"><i></i></div><b>⚔️</b></div>${sparks(14,'trl-clash')}<div class="ko">K.O.!</div></div>`;
      const s=sc('games',32.5,40.5,gm('g0','<b class="trl-big sm">Sıkıldın mı?</b>')+gm('g1','<b class="trl-big xl grad">Oyna.</b>')+gm('g2',xo,'XOX')+gm('g3',c4,'Dört Bağla')+gm('g4',ms,'Mayın Tarlası')+gm('g5',gl,'Gladyatör — konuştukça saldırırsın')+
        gm('g6',`<h2 class="trl-h c">${Wd('Görüşmenin *tam ortasında.*')}</h2><div class="tick"><div>${'XOX · Dört Bağla · Taş Kağıt Makas · Kibrit · Kutu Kapmaca · Mayın Tarlası · Gladyatör · Mesaj Savaşı · '.repeat(2)}</div></div>`),{win:'d',wout:'l',z0:1,z1:1.03});
      const G=$$(s,'.trl-gm');[[32.5,33.5],[33.5,34.5],[34.5,35.5],[35.5,36.5],[36.5,37.5],[37.5,39.0],[39.0,40.5]].forEach(([a,b],i)=>WIN(G[i],a,b,i===0?.1:0,i===6?.1:0));
      K($(G[0],'b'),[[32.55,{scale:1.25,filter:'blur(12px)',e:SNAP}],[32.9,{scale:1,filter:'blur(0px)',e:LIN}],[33.5,{scale:.96,filter:'blur(0px)'}]]);
      K($(G[1],'b'),[[33.5,{scale:2.2,filter:'blur(10px)',e:'cubic-bezier(.2,1.3,.4,1)'}],[33.75,{scale:1,filter:'blur(0px)',e:LIN}],[34.5,{scale:1.08,filter:'blur(0px)'}]]);
      K($(s,'.trl-zm'),[[33.5,{translate:'1.4em -.9em',e:'steps(1)'}],[33.55,{translate:'-1.1em .7em',e:'steps(1)'}],[33.6,{translate:'.7em .9em',e:'steps(1)'}],[33.65,{translate:'-.4em -.4em',e:'steps(1)'}],[33.7,{translate:'0 0'}],[38.0,{translate:'0 0',e:'steps(1)'}],[38.04,{translate:'1.6em .7em',e:'steps(1)'}],[38.08,{translate:'-1.3em -.8em',e:'steps(1)'}],[38.12,{translate:'.8em -.6em',e:'steps(1)'}],[38.16,{translate:'-.4em .4em',e:'steps(1)'}],[38.2,{translate:'0 0'}]]);
      $$(G[2],'.gr path').forEach((p,i)=>draw(p,34.52+i*.04,.22));[34.72,34.85,34.97,35.08,35.18].forEach((t,i)=>draw($$(G[2],'.mk')[i],t,.14,EO));draw($(G[2],'.wl'),35.26,.18,EO);
      $$(G[3],'.c4 i').forEach((d,i)=>{const t=35.55+i*.085;K(d,[[t,{translate:'0 -46em',e:'cubic-bezier(.5,0,.75,0)'}],[t+.17,{translate:'0 0em',e:'cubic-bezier(.2,.6,.3,1)'}],[t+.24,{translate:'0 -1.2em',e:'cubic-bezier(.5,0,.75,0)'}],[t+.3,{translate:'0 0em'}]])});K($(G[3],'.hl'),[[36.18,{opacity:0,scale:'.6 1',e:BK}],[36.38,{opacity:1,scale:'1 1'}]]);
      $$(G[4],'.c').forEach((c,i)=>{const x=i%9-4,y=((i/9)|0)-4,t=36.56+Math.hypot(x,y)*.045;if(!c.classList.contains('m'))K($(c,'.f'),[[t,{scale:'1 1',opacity:1,e:EIN}],[t+.12,{scale:'0 1',opacity:0}]]);else if($(c,'.f').textContent)pop($(c,'.f'),37.05,.3,.2)});
      const ft=$$(G[5],'.ft');K(ft[0],[[37.5,{translate:'-46em 0',e:SNAP}],[37.85,{translate:'0 0',e:EIN}],[37.97,{translate:'7em 0',e:EO}],[38.25,{translate:'0 0'}]]);K(ft[1],[[37.5,{translate:'46em 0',e:SNAP}],[37.85,{translate:'0 0',e:EIN}],[37.97,{translate:'-7em 0',e:EO}],[38.25,{translate:'6em 0',rotate:'0deg',e:EIN}],[38.5,{translate:'9em 2em',rotate:'18deg'}]]);
      K($(ft[1],'.hp i'),[[38.02,{scale:'1 1',e:EO}],[38.3,{scale:'0 1'}]]);burst($(G[5],'.trl-clash'),37.98,[6,18],.55);
      K($(G[5],'.ko'),[[38.35,{scale:3.2,opacity:0,rotate:'-14deg',e:'cubic-bezier(.2,1.4,.4,1)'}],[38.6,{scale:1,opacity:1,rotate:'-6deg'}]]);
      rise(G[6],39.05,.08,.7);K($(G[6],'.tick div'),[[39.0,{translate:'0 0',e:LIN}],[40.5,{translate:'-38em 0'}]]);up($(G[6],'.tick'),39.4,.5,'.6em')}
    /* 6 · birlikte izle: büyük ekran + üç küçük ekran aynı anda durur */
    {const mv='<div class="trl-mv"><i class="sun"></i><i class="m1"></i><i class="m2"></i></div>';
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
    {const L1='Sunumu cumaya yetiştirebiliriz.'.split(' '),L2='Tasarımı ben hallederim.'.split(' ');
      const s=sc('cc',46.5,52.5,cap('Altyazı + özet','Kim ne dedi? *Unutmazsın.*','Canlı altyazı herkesin konuşmasını yazar; toplantı bitince yapay zekâ özetini çıkarır.',['Döküm (.txt)','Toplantı notları','Türkçe + İngilizce'])+
        `<div class="trl-vis"><div class="trl-cc"><div class="trl-tl big" style="--h:172"><div class="v"></div>${av('Ayşe',172)}<div class="nm">Ayşe</div><div class="rg"></div><div class="cap"><p><b>Ayşe</b> ${L1.map(w=>`<span>${w}</span>`).join(' ')}</p><p><b>Mert</b> ${L2.map(w=>`<span>${w}</span>`).join(' ')}</p></div></div>
        <div class="trl-sum"><b>✨ Toplantı özeti</b>${['Sunum cuma teslim','Tasarım: Mert','Sonraki toplantı pazartesi 10:00'].map(x=>`<div class="it"><svg viewBox="0 0 24 24"><path pathLength="1" d="M5 12.5l4.5 4.5L19 7.5"/></svg><span>${x}</span></div>`).join('')}</div></div></div>`,{win:'r'});
      capA(s,46.85,49.6);K($(s,'.rg'),[[46.9,{opacity:0}],[47.1,{opacity:1,e:LIN}],[48.1,{opacity:1}],[48.3,{opacity:0}]]);
      $$(s,'.cap p').forEach((p,j)=>{const t0=j?48.2:47.0;up(p,t0-.1,.3,'.5em');$$(p,'span').forEach((w,i)=>K(w,[[t0+i*.16,{opacity:0,filter:'blur(4px)',e:EO}],[t0+i*.16+.22,{opacity:1,filter:'blur(0px)'}]]))});
      K($(s,'.trl-sum'),[[49.3,{transform:'perspective(140em) translate3d(20em,6em,0) rotateY(-30deg)',opacity:0,e:SNAP}],[50.05,{transform:'perspective(140em) translate3d(0,0,4em) rotateY(-10deg)',opacity:1,e:LIN}],[52.5,{transform:'perspective(140em) translate3d(0,-1em,6em) rotateY(-6deg)',opacity:1}]]);
      $$(s,'.trl-sum .it').forEach((e,i)=>{up(e,49.8+i*.35,.5,'.8em');draw($(e,'path'),49.95+i*.35,.35,EO)})}
    /* 8 · çiz / uzaktan kontrol / kayıt */
    {const s=sc('draw',52.5,58.5,cap('Çiz · kontrol et · kaydet','Anlatma, *göster.*','Paylaşılan ekrana çiz, izin verirsen arkadaşın fareni kullansın, kaydı kendi bilgisayarına al.',['Windows uygulaması','İzinle uzaktan kontrol'])+
        `<div class="trl-vis"><div class="trl-win"><div class="hd"><i></i><i></i><i></i><span>Sunum — 3. çeyrek</span><b class="rec"><i></i>KAYIT 00:12</b></div><div class="ct">${[38,52,44,66,92,58].map((h,i)=>`<i style="--h:${h}%"></i>`).join('')}<span class="wb">Paylaş</span></div><svg viewBox="0 0 640 400" class="ink"><path class="c1" pathLength="1" d="M478 92 C 560 70 600 150 560 250 C 530 320 430 330 410 250 C 392 170 420 108 498 96"/><path class="c2" pathLength="1" d="M250 70 C 300 60 360 70 405 100 M405 100 L 380 80 M405 100 L 378 112"/></svg><div class="cur"><svg viewBox="0 0 24 24"><path d="M4 2l16 9.5-7 1.5-3.5 7z"/></svg><span>Mert kontrol ediyor</span></div><i class="clk"></i></div><div class="trl-lock">🔒 Kayıt sadece senin bilgisayarında — kimse göremez</div></div>`,{win:'r'});
      capA(s,52.85,55.9);const w=$(s,'.trl-win');K(w,[[52.5,{transform:'perspective(140em) rotateY(-20deg) rotateX(8deg)',e:LIN}],[58.5,{transform:'perspective(140em) rotateY(-5deg) rotateX(2deg)'}]]);
      $$(w,'.ct i').forEach((b,i)=>K(b,[[52.8+i*.07,{scale:'1 0',e:SNAP}],[53.3+i*.07,{scale:'1 1'}]]));draw($(w,'.c1'),53.55,.7,EO);draw($(w,'.c2'),54.3,.45,EO);
      K($(w,'.cur'),[[54.85,{translate:'58em 34em',opacity:0,e:EIO}],[55.05,{opacity:1}],[55.75,{translate:'50em 30.4em',opacity:1}],[55.9,{translate:'50em 30.4em',scale:.85,e:BK}],[56.05,{translate:'50em 30.4em',scale:1}]]);
      K($(w,'.clk'),[[55.85,{scale:.2,opacity:.9,e:EO}],[56.35,{scale:2,opacity:0}]]);K($(w,'.wb'),[[55.88,{backgroundColor:'rgba(255,255,255,.08)',color:'rgba(255,255,255,.8)'}],[56.0,{backgroundColor:'#7FD6C8',color:'#0B0C10'}]]);
      pop($(w,'.rec'),56.3,.5,.4);L($(w,'.rec i'),[{opacity:1},{opacity:.25}],56.4,.45,8);pop($(s,'.trl-lock'),56.8,.6,.7)}
    /* 9 · kişiselleştir: arka plan her vuruşta başka tema, ortadaki uygulama rengini değiştirir */
    {const TH=[['Okyanus','radial-gradient(120% 90% at 20% 10%,#0f5a80,#03111d 70%)','#5CC8FF','bokeh'],['Orman','radial-gradient(120% 90% at 80% 20%,#226a40,#04130b 70%)','#7BE495','aurora'],['Lav','radial-gradient(120% 90% at 50% 100%,#b23a16,#170502 70%)','#FF8A4C','ember'],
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
    /* 10 · montaj: kelimeler kameraya doğru uçar (warp), sonra “Ve çok daha fazlası.” */
    {const WS=['Arama bildirimleri','Arkadaşlar','Gruplar','Toplantı planla','Hatırlatıcılar','Durum: meşgul','“Şu an oynuyor”','Mini pencere','Ses efektleri','Ses değiştirici','Uzaktan kontrol','Windows uygulaması','Telefonda da','Sesli oda','Anketler','Kayıtlı GIF’ler','Mesaj Savaşı','Kulaklık modu','Emoji karıştır','Gizlilik'];
      sd=11;const s=sc('mont',64.5,70.5,`<div class="trl-warp">${Array.from({length:64},()=>`<i style="rotate:${(R()*360).toFixed(1)}deg;--d:${(R()*-1.2).toFixed(2)}s;--l:${(.4+R()*.8).toFixed(2)}"></i>`).join('')}</div>${WS.map(w=>`<b class="trl-mw" style="--x:${((R()-.5)*1.1).toFixed(2)};--y:${((R()-.5)*.9).toFixed(2)}">${w}</b>`).join('')}<div class="trl-cw last"><h2 class="trl-h c">${Wd('Ve çok daha *fazlası.*')}</h2></div>`,{win:'n',wout:'n',fi:.05,fo:.06,z0:1,z1:1});
      $$(s,'.trl-mw').forEach((e,i)=>{const t=64.6+i*.235;K(e,[[t,{scale:.15,opacity:0,filter:'blur(6px)',e:'cubic-bezier(.5,0,.9,.4)'}],[t+.18,{opacity:1,filter:'blur(0px)'}],[t+.85,{scale:2.6,opacity:0,filter:'blur(10px)'}]])});
      const l=$(s,'.last');rise(l,69.35,.09,.6);K(l,[[69.3,{scale:1.2,e:SNAP}],[70.1,{scale:1,e:EIN}],[70.5,{scale:.85}]])}
    /* 11 · son kart: logo yeniden kurulur, “Hemen başla” / “Tekrar izle” */
    {const s=sc('end',70.5,1e4,`<div class="trl-lgw end">${logo('b')}<div class="trl-tg"><b>${Wd('Toplantı')}</b><span>Hadi başlayalım.</span></div><div class="trl-cta"><button type="button" class="pri" data-trl="close">Hemen başla</button><button type="button" data-trl="replay">↺ Tekrar izle</button></div></div>${sparks(22)}<div class="trl-glo"></div>`,{win:'n',wout:'n',fi:.05,fo:.1,z0:1.08,z1:1});
      $$(s,'.pt').forEach((g,i)=>K(g,[[70.5,{scale:0,rotate:`${(i%2?1:-1)*140}deg`,opacity:0,e:'cubic-bezier(.2,1.25,.4,1)'}],[71.15+i*.06,{scale:1,rotate:'0deg',opacity:1}]]));
      K($(s,'.sw'),[[70.55,{scale:.1,opacity:.9,e:'cubic-bezier(.1,.8,.3,1)'}],[71.6,{scale:1.9,opacity:0}]]);K($(s,'.sw2'),[[70.7,{scale:.1,opacity:.6,e:'cubic-bezier(.1,.8,.3,1)'}],[72,{scale:2.6,opacity:0}]]);
      burst($(s,'.trl-spk'),70.55,[20,48],1.4);K($(s,'.wd'),[[71.2,{clipPath:'inset(-5% 100% -5% 0)',translate:'0 16px',e:EO}],[72,{clipPath:'inset(-5% 0% -5% 0)',translate:'0 0'}]]);
      rise($(s,'.trl-tg b'),71.75,.05,.7);up($(s,'.trl-tg span'),72.0,.7,'.6em');$$(s,'.trl-cta button').forEach((b,i)=>pop(b,72.35+i*.12,.6,.7));
      L($(s,'.trl-glo'),[{opacity:.55,scale:.95},{opacity:1,scale:1.05}],71,2.2,1e3)}
    /* genel: flaşlar, sinema şeritleri */
    {const fr=[[0,{opacity:0}]];HITS.forEach(h=>fr.push([h,{opacity:0}],[h,{opacity:h===4.5||h===70.5?.95:.55,e:'cubic-bezier(.2,.8,.3,1)'}],[h+(h===4.5||h===70.5?.55:.3),{opacity:0}]));fr.push([T,{opacity:0}]);K($(EL,'.trl-fl'),fr);
      $$(EL,'.trl-lb').forEach(b=>K(b,[[0,{scale:'1 0',e:SNAP}],[.8,{scale:'1 1'}],[70.3,{scale:'1 1',e:EIO}],[71.2,{scale:'1 0'}]]))}
  }

  /* ── ses: WebAudio ile anında üretilen müzik + efektler (120 BPM, Am–F–C–G) ── */
  const AU=(()=>{let ac=null,comp=null,rev=null,NB=null,out=null,send=null,tm=0,ev=null,i=0,base=0;
    const on=()=>{try{return localStorage.getItem(SND)!=='0'}catch{return true}};
    function ctx(){if(ac)return ac;const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;ac=new C({latencyHint:'playback'});
      comp=ac.createDynamicsCompressor();comp.threshold.value=-16;comp.knee.value=8;comp.ratio.value=4;comp.attack.value=.004;comp.release.value=.22;const mg=ac.createGain();mg.gain.value=.9;comp.connect(mg).connect(ac.destination);
      NB=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=NB.getChannelData(0);let s2=9;for(let k=0;k<d.length;k++){s2=(s2*16807)%2147483647;d[k]=s2/1073741823.5-1}
      const n=ac.sampleRate*2.8|0,ir=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const x=ir.getChannelData(c);for(let k=0;k<n;k++)x[k]=(Math.random()*2-1)*Math.pow(1-k/n,3.4)}
      rev=ac.createConvolver();rev.buffer=ir;const rg=ac.createGain();rg.gain.value=.34;rev.connect(rg).connect(comp);return ac}
    const G=v=>{const g=ac.createGain();g.gain.value=v;return g};
    const dst=(node,s=0)=>{node.connect(out);if(s){const g=G(s);node.connect(g);g.connect(send)}};
    const env=(g,w,a,pk,d,curve='exp')=>{g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(pk,w+a);curve==='exp'?g.gain.exponentialRampToValueAtTime(.0008,w+a+d):g.gain.linearRampToValueAtTime(0,w+a+d)};
    const osc=(type,f,w,d)=>{const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f,w);o.start(w);o.stop(w+d+.05);return o};
    const nz=(w,d)=>{const s=ac.createBufferSource();s.buffer=NB;s.loop=true;s.start(w,Math.random()*1.5);s.stop(w+d+.05);return s};
    const flt=(type,f,q=1)=>{const b=ac.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;return b};
    const I={
      kick(w,v=1){const o=osc('sine',160,w,.5),g=G(0);o.frequency.exponentialRampToValueAtTime(43,w+.13);env(g,w,.003,.95*v,.42);o.connect(g);dst(g);const c=osc('triangle',1800,w,.02),cg=G(0);env(cg,w,.001,.18*v,.018);c.connect(cg);dst(cg)},
      hat(w,v=.13){const s=nz(w,.08),f=flt('highpass',7600,.7),g=G(0);env(g,w,.002,v,.05);s.connect(f).connect(g);dst(g,.08)},
      clap(w,v=.45){const s=nz(w,.3),f=flt('bandpass',1600,.9),g=G(0);g.gain.setValueAtTime(0,w);[0,.011,.022].forEach(o=>{g.gain.setValueAtTime(v,w+o);g.gain.exponentialRampToValueAtTime(v*.2,w+o+.009)});g.gain.setValueAtTime(v,w+.033);g.gain.exponentialRampToValueAtTime(.0008,w+.22);s.connect(f).connect(g);dst(g,.35)},
      sub(w,f,d,v=.38){const o=osc('sine',f,w,d),g=G(0);g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(v,w+.015);g.gain.setValueAtTime(v,w+d*.7);g.gain.linearRampToValueAtTime(0,w+d);o.connect(g);dst(g)},
      pad(w,fs,d,v=.045){fs.forEach(f=>[-7,7].forEach(dt=>{const o=osc('sawtooth',f,w,d+1);o.detune.value=dt;const lp=flt('lowpass',700,.6);lp.frequency.setValueAtTime(700,w);lp.frequency.linearRampToValueAtTime(1700,w+d*.6);const g=G(0);g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(v,w+Math.min(.6,d*.3));g.gain.setValueAtTime(v,w+d);g.gain.linearRampToValueAtTime(0,w+d+.9);o.connect(lp).connect(g);dst(g,.55)}))},
      pluck(w,f,v=.07){const o=osc('triangle',f,w,.5),o2=osc('square',f*2,w,.3),lp=flt('lowpass',4200,2),g=G(0),g2=G(.18);lp.frequency.setValueAtTime(4200,w);lp.frequency.exponentialRampToValueAtTime(500,w+.28);env(g,w,.003,v,.4);o.connect(lp);o2.connect(g2).connect(lp);lp.connect(g);dst(g,.4)},
      bell(w,f,v=.08){[[1,1],[2.76,.4],[5.4,.16]].forEach(([m,a])=>{const o=osc('sine',f*m,w,2.6),g=G(0);env(g,w,.004,v*a,2.4/m);o.connect(g);dst(g,.75)})},
      riser(w,d,v=.25){const s=nz(w,d),f=flt('bandpass',300,2.2),g=G(0);f.frequency.setValueAtTime(300,w);f.frequency.exponentialRampToValueAtTime(7000,w+d);g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(v,w+d);g.gain.linearRampToValueAtTime(0,w+d+.03);s.connect(f).connect(g);dst(g,.5);
        const o=osc('sawtooth',90,w,d),lp=flt('lowpass',1200),og=G(0);o.frequency.exponentialRampToValueAtTime(880,w+d);og.gain.setValueAtTime(0,w);og.gain.linearRampToValueAtTime(v*.22,w+d);og.gain.linearRampToValueAtTime(0,w+d+.03);o.connect(lp).connect(og);dst(og,.3)},
      swell(w,d,v=.25){const s=nz(w,d),f=flt('lowpass',200,.7),g=G(0);f.frequency.setValueAtTime(200,w);f.frequency.exponentialRampToValueAtTime(5000,w+d);g.gain.setValueAtTime(.0008,w);g.gain.exponentialRampToValueAtTime(v,w+d);g.gain.linearRampToValueAtTime(0,w+d+.02);s.connect(f).connect(g);dst(g,.2)},
      whoosh(w,d=.55,v=.2){const s=nz(w,d),f=flt('bandpass',400,1.4),g=G(0);f.frequency.setValueAtTime(400,w);f.frequency.exponentialRampToValueAtTime(3600,w+d*.6);f.frequency.exponentialRampToValueAtTime(700,w+d);g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(v,w+d*.6);g.gain.linearRampToValueAtTime(0,w+d);s.connect(f).connect(g);dst(g,.4)},
      impact(w,v=1){const o=osc('sine',75,w,1.8),g=G(0);o.frequency.exponentialRampToValueAtTime(27,w+1.4);env(g,w,.004,.9*v,1.6);o.connect(g);dst(g,.3);
        const s=nz(w,.8),f=flt('lowpass',3000,.7),ng=G(0);f.frequency.setValueAtTime(3000,w);f.frequency.exponentialRampToValueAtTime(160,w+.7);env(ng,w,.002,.55*v,.75);s.connect(f).connect(ng);dst(ng,.9);I.kick(w,v)},
      glitch(w,v=.12){const o=osc('square',300+Math.random()*900,w,.14),g=G(0);[0,.035,.07,.105].forEach(t=>{o.frequency.setValueAtTime(200+Math.random()*1400,w+t);g.gain.setValueAtTime(t%.07?0:v,w+t)});g.gain.setValueAtTime(0,w+.14);const lp=flt('lowpass',3000);o.connect(lp).connect(g);dst(g,.2)},
      drone(w,d,f=55,v=.2){[[1,1],[2,.35],[1.5,.18]].forEach(([m,a])=>{const o=osc('sine',f*m,w,d),g=G(0);g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(v*a,w+1.2);g.gain.setValueAtTime(v*a,w+d-.4);g.gain.linearRampToValueAtTime(0,w+d);o.connect(g);dst(g,.3)})},
      noise(w,d,v=.1){const s=nz(w,d),f=flt('lowpass',1400,.5),g=G(0);g.gain.setValueAtTime(0,w);g.gain.linearRampToValueAtTime(v,w+.2);g.gain.setValueAtTime(v,w+d-.15);g.gain.linearRampToValueAtTime(0,w+d);s.connect(f).connect(g);dst(g)},
      crack(w,v=.18,f=3000){const s=nz(w,.05),b=flt('bandpass',f,3),g=G(0);env(g,w,.001,v,.035);s.connect(b).connect(g);dst(g)}};
    const AM=[220,261.63,329.63],FM=[174.61,220,261.63],CM=[261.63,329.63,392],GM=[196,246.94,293.66];
    function music(){const E=[],at=(t,f)=>E.push([t,f]);
      at(0,w=>I.drone(w,4.6,55,.2));[.5,1.2,1.9].forEach(t=>at(t,w=>{I.kick(w,.85);I.glitch(w,.11)}));for(let t=.1;t<2.5;t+=.35)at(t,w=>I.crack(w,.05,5200));
      at(2.55,w=>{I.bell(w,440,.06);I.pad(w,AM,1.9,.03)});at(3.0,w=>I.riser(w,1.5,.22));at(3.9,w=>I.swell(w,.6,.22));at(4.5,w=>I.impact(w,1));
      at(4.5,w=>I.pad(w,AM,3.8,.045));[880,1046.5,1318.5,1760,1318.5,1046.5,1318.5,1760].forEach((f,k)=>at(5.1+k*.25,w=>I.bell(w,f,.045)));at(6.5,w=>I.sub(w,55,1.9,.28));at(7.6,w=>I.riser(w,.9,.18));
      const PR=[[AM,55],[FM,43.65],[CM,65.41],[GM,49]];
      for(let k=0;k<112;k++){const b=8.5+k*.5,beat=k%4,[ch,root]=PR[((k/4)|0)%4],brk=b>=16.5&&b<20.5;
        if(!brk){at(b,w=>I.kick(w,.9));if(beat===1||beat===3)at(b,w=>I.clap(w,.38))}
        if(beat===0)at(b,w=>{I.pad(w,ch,2,brk?.05:.036);if(!brk)I.sub(w,root,1.95,.34)});
        at(b+.25,w=>I.hat(w,brk?.04:.12));if(b>=40.5)at(b+.125,w=>I.hat(w,.05));
        if(!brk){const a=[ch[0]*2,ch[1]*2,ch[2]*2,ch[1]*2];at(b,w=>I.pluck(w,a[beat],.06));at(b+.25,w=>I.pluck(w,a[(beat+2)%4],.04))}}
      at(16.5,w=>I.noise(w,3.2,.09));let r=3;for(let t=16.6;t<19.5;t+=.07+((r=(r*97)%101)/101)*.18)at(t,w=>I.crack(w,.12,1800+((r*37)%5000)));
      at(18.5,w=>I.whoosh(w,1.1,.3));at(19.6,w=>{I.bell(w,659.25,.07);I.bell(w,987.77,.05)});
      [8.2,16.2,22.2,32.2,40.2,46.2,52.2,58.2].forEach(t=>at(t,w=>I.whoosh(w,.55,.2)));
      [34.5,35.5,36.5,37.5].forEach(t=>at(t,w=>I.crack(w,.25,900)));at(33.5,w=>I.impact(w,.6));at(38.0,w=>{I.impact(w,.75);I.glitch(w,.16)});
      for(let t=59.5;t<64;t+=.5)at(t,w=>I.crack(w,.12,4200));
      for(let k=0;k<12;k++){const b=64.5+k*.5,ch=PR[((k/4)|0)%4];at(b,w=>I.kick(w,1));if(k%2)at(b,w=>I.clap(w,.42));[.125,.25,.375].forEach(o=>at(b+o,w=>I.hat(w,o===.25?.14:.07)));if(k%4===0)at(b,w=>{I.pad(w,ch[0],2,.04);I.sub(w,ch[1],1.95,.36)})}
      at(68.5,w=>I.riser(w,2,.3));at(69.9,w=>I.swell(w,.6,.28));at(70.5,w=>{I.impact(w,1.1);I.pad(w,AM,5.6,.055);I.sub(w,55,5,.26)});
      [440,659.25,880,1318.5,1760].forEach((f,k)=>at(71.1+k*.2,w=>I.bell(w,f,.05)));at(74.5,w=>I.pad(w,[220,277.18,329.63],2.6,.04));
      return E.sort((a,b)=>a[0]-b[0])}
    function kill(){clearInterval(tm);tm=0;if(out){const o=out,s=send;try{o.gain.setTargetAtTime(0,ac.currentTime,.02);s.gain.setTargetAtTime(0,ac.currentTime,.02)}catch{}setTimeout(()=>{try{o.disconnect();s.disconnect()}catch{}},250)}out=send=null}
    function start(t){kill();if(!on())return;const c=ctx();if(!c)return;if(c.state!=='running'){c.resume().catch(()=>{});if(c.state!=='running'){paintSnd();return}}
      ev=ev||music();out=G(.62);out.connect(comp);send=G(1);send.connect(rev);i=ev.findIndex(e=>e[0]>=t-.01);if(i<0)i=ev.length;base=c.currentTime-t+.06;tick();tm=setInterval(tick,40);paintSnd()}
    function tick(){if(!out||!M)return;const now=ac.currentTime,want=now-(M.currentTime||0)/1000;if(Math.abs(want-base)>.06)base=want+.03;
      while(i<ev.length&&base+ev[i][0]<now+.28){const e=ev[i++],w=Math.max(now+.005,base+e[0]);try{e[1](w)}catch{}}}
    function unlock(){const c=ctx();if(c&&c.state!=='running')return c.resume().then(()=>{if(!paused&&!ended)start((M?.currentTime||0)/1000);paintSnd()},()=>{});return null}
    return{start,kill,unlock,on,get ok(){return !!ac&&ac.state==='running'},set(v){try{localStorage.setItem(SND,v?'1':'0')}catch{}if(!v)kill();else if(!paused&&!ended)start((M?.currentTime||0)/1000);paintSnd()}}})();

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
    $(EL,'.trl-dot').style.left=(t/T*100)+'%';EL.classList.toggle('cta-on',t>=71.2||ended); /* son kart görünmeden düğmeleri basılmasın (film boyunca görünmez “Hemen başla” filmi kapatıyordu) */$(EL,'.trl-tm').textContent=`${fmt(t)} / ${fmt(T)}`;const c=CH[chOf(t)][1],n=$(EL,'.trl-chn');if(n.textContent!==`· ${c}`)n.textContent=`· ${c}`;
    const pb=$(EL,'.trl-pb');pb.setAttribute('aria-valuenow',t.toFixed(0));pb.setAttribute('aria-valuetext',`${fmt(t)} — ${c}`);raf=requestAnimationFrame(frame)}
  function go(){if(!M)return;let t=(M.currentTime||0)/1000;if(ended||t>=T-.05){t=0;ended=false}
    for(const a of AN){const end=a.effect.getComputedTiming().endTime;a.currentTime=t*1000;if(t*1000<end)a.play();else a.pause()}
    M.currentTime=t*1000;M.play();paused=false;AU.start(t);paintBtn();paintSnd();idle()}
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
    try{await Promise.race([document.fonts.load('900 20px Geist'),new Promise(r=>setTimeout(r,800))])}catch{}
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
  return{open,close,seek:s=>{seek(s,false)},get pending(){return PEND},get on(){return !!EL},get T(){return T},CH};
})();
window.Trailer=Trailer;
