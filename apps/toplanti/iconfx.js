/* Toplantı · simge hareketleri (2026-12-22, kullanıcı: “her ikona bir animasyon ekle, hepsinin bir animasyonu olsun”).
   ic() / pi() / ti() simgelere data-i="ad" yazar; burada her ADIN kendi hareketi var (zil sallanır, uçak uçar, kilit açılır…).
   Oynadığı an: üstüne gelince (fare), basınca (telefon), menü açılınca satır satır. Tanımı olmayan simge kendini yeniden çizer (iz).
   Sadece transform/opacity/çizgi izi; sistem “hareketi azalt” ya da Görünüm › Hareket kapalıysa hiç çalışmaz.
   Yeni simge eklersen: M'ye bir satır yaz — yoksa kendiliğinden “iz” olur. */
const IconFX=(()=>{
  const D=document,root=D.documentElement,RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||root.dataset.motion==='off'||!!window.tpHafif?.();
  const BO='cubic-bezier(.34,1.56,.64,1)',SM='cubic-bezier(.3,0,.2,1)',LN='ease-in-out';
  const R=(...a)=>a.map(d=>({rotate:d+'deg'})),S=(...a)=>a.map(s=>({scale:String(s)})),X=(...a)=>a.map(x=>({translate:x+'px 0'})),Y=(...a)=>a.map(y=>({translate:'0 '+y+'px'}));
  /* tek parça: {k:kareler, d:süre, o:dönme merkezi, e:eğri}; bütün simge = w, parça = numarası (0,1,2…); 'iz' = çizgi kendini çizer */
  const all=(k,d=600,o='50% 50%',e=LN)=>({w:{k,d,o,e}}),draw=(d=620)=>({iz:d});
  const M={
    bell:{w:{k:R(0,18,-15,10,-6,0),d:760,o:'50% 12%'},1:{k:X(0,3,-3,2,0),d:760}},bello:all(R(0,12,-10,6,0),640,'50% 12%'),
    send:all([{translate:'0 0',opacity:1},{translate:'14px -10px',opacity:0,offset:.45},{translate:'-12px 9px',opacity:0,offset:.46},{translate:'0 0',opacity:1}],620,'50% 50%',SM),
    phone:all(R(0,-16,14,-12,10,-5,0),700),leave:all(R(0,-24,10,-6,0),620),
    mic:{0:{k:S('1 1','1 1.16','1 .9','1 1.08','1 1'),d:620,o:'50% 100%'},1:{iz:620}},micOff:{w:{k:X(0,-2,2,-1.5,1,0),d:460},1:{iz:460}},
    cam:{w:{k:S(1,.94,1.04,1),d:420},1:{k:[{scale:'1',opacity:1},{scale:'.35',opacity:1},{scale:'1.15',opacity:1},{scale:'1',opacity:1}],d:520}},camOff:{w:{k:X(0,-2,2,-1,0),d:460},1:{iz:460}},
    video:{0:{k:S(1,.96,1),d:480},1:{k:X(0,3,-1,0),d:560,e:BO}},
    gear:{w:{k:R(0,150),d:900,e:'cubic-bezier(.3,.1,.2,1)'}},plus:all(R(0,90),420,'50% 50%',BO),x:all(R(0,90),420,'50% 50%',BO),more:{0:{k:Y(0,-4,0),d:420},1:{k:Y(0,-4,0),d:420,t:90},2:{k:Y(0,-4,0),d:420,t:180}},
    lock:{1:{k:Y(0,-3,0,0),d:560,e:BO},w:{k:S(1,.95,1.03,1),d:560}},unlock:{1:{k:R(0,-26,0),d:640,o:'100% 100%',e:BO}},key:all(R(0,-28,14,0),640,'30% 50%'),
    home:{0:{k:Y(0,-3,0),d:520,e:BO},1:{k:S('1 1','1 .92','1 1'),d:520,o:'50% 100%'}},user:{0:{k:Y(0,-2.5,0),d:520,e:BO},1:{k:S('1 1','1.06 1','1 1'),d:520}},
    users:{0:{k:Y(0,-2.5,0),d:480},2:{k:X(0,2.5,0),d:560}},people:{0:{k:Y(0,-2.5,0),d:480},2:{k:Y(0,-2.5,0),d:480,t:110}},group:{0:{k:Y(0,-2.5,0),d:480},2:{k:Y(0,-2.5,0),d:480,t:110}},add:{1:{k:R(0,90),d:480,e:BO}},
    chat:all([{scale:'1',rotate:'0deg'},{scale:'1.12',rotate:'-8deg'},{scale:'.97',rotate:'4deg'},{scale:'1',rotate:'0deg'}],560,'25% 90%'),msg:all([{scale:'1',rotate:'0deg'},{scale:'1.12',rotate:'8deg'},{scale:'1',rotate:'0deg'}],520,'20% 90%'),
    pen:all([{translate:'0 0',rotate:'0deg'},{translate:'-2px 1px',rotate:'-10deg'},{translate:'2px 0',rotate:'6deg'},{translate:'0 0',rotate:'0deg'}],620,'10% 90%'),edit:all([{translate:'0 0',rotate:'0deg'},{translate:'-2px 1px',rotate:'-12deg'},{translate:'3px 0',rotate:'5deg'},{translate:'0 0',rotate:'0deg'}],620,'10% 90%'),
    dl:all(Y(0,4,-1,0),560,'50% 50%',BO),up:all(Y(0,-4,1,0),520,'50% 50%',BO),down:all(Y(0,4,-1,0),520,'50% 50%',BO),exp:all(Y(0,-4,0),520,'50% 50%',BO),back:all(X(0,-4,1,0),480,'50% 50%',BO),out:{1:{k:X(0,4,-1,0),d:520,e:BO}},
    reply:all([{translate:'0 0',rotate:'0deg'},{translate:'-4px -1px',rotate:'-10deg'},{translate:'0 0',rotate:'0deg'}],500,'80% 80%',BO),fwd:all([{translate:'0 0',rotate:'0deg'},{translate:'4px -1px',rotate:'10deg'},{translate:'0 0',rotate:'0deg'}],500,'20% 80%',BO),
    star:all([{rotate:'0deg',scale:'1'},{rotate:'72deg',scale:'1.25'},{rotate:'144deg',scale:'1'}],720,'50% 54%',BO),pin:all([{translate:'0 0',rotate:'0deg'},{translate:'2px -5px',rotate:'14deg'},{translate:'0 1px',rotate:'0deg'},{translate:'0 0',rotate:'0deg'}],560,'30% 90%',SM),
    del:all(R(0,-9,8,-6,4,0),560,'50% 100%'),broom:all(R(0,-16,12,-10,0),700,'90% 10%'),ban:{0:{k:S(1,.9,1),d:420},1:{iz:420}},copy:{0:{k:[{translate:'0 0'},{translate:'2px 2px'},{translate:'0 0'}],d:520},1:{k:[{translate:'0 0'},{translate:'-2px -2px'},{translate:'0 0'}],d:520}},
    link:{0:{k:[{translate:'0 0'},{translate:'-2.5px 2.5px'},{translate:'0 0'}],d:560,e:BO},1:{k:[{translate:'0 0'},{translate:'2.5px -2.5px'},{translate:'0 0'}],d:560,e:BO}},clip:all(R(0,-14,10,-5,0),620,'70% 15%'),
    search:all([{translate:'0 0',rotate:'0deg'},{translate:'-2px -2px',rotate:'-12deg'},{translate:'2px -1px',rotate:'8deg'},{translate:'0 0',rotate:'0deg'}],700),clock:{1:{k:R(0,360),d:900,o:'0% 100%',e:SM}},
    cal:{w:{k:R(0,-6,5,0),d:520,o:'50% 0%'},1:{iz:560}},poll:draw(560),check:draw(420),one:draw(420),two:draw(520),err:all(X(0,-3,3,-2,2,0),420),slash:all(R(0,24,-8,0),480),
    img:{1:{k:[{translate:'0 0'},{translate:'3px -2px'},{translate:'0 0'}],d:760},2:{iz:640}},file:{0:{k:S(1,.96,1.03,1),d:460},1:{iz:460}},news:{0:{k:S(1,.97,1.02,1),d:520},1:{iz:640}},book:{w:{k:S('1 1','.86 1','1.04 1','1 1'),d:620}},note:{w:{k:R(0,-5,3,0),d:520},2:{iz:600}},
    smile:{0:{k:R(0,-12,12,0),d:620},1:{k:S('1 1','1 .15','1 1'),d:460,t:120},2:{k:S('1 1','1 .15','1 1'),d:460,t:120},3:{k:S('1 1','1.15 1.25','1 1'),d:620}},pal:{w:{k:R(0,-20,10,0),d:700},1:{k:S(1,1.7,1),d:420},2:{k:S(1,1.7,1),d:420,t:90},3:{k:S(1,1.7,1),d:420,t:180}},
    grid:{0:{k:S(1,.6,1.08,1),d:480},1:{k:S(1,.6,1.08,1),d:480,t:70},2:{k:S(1,.6,1.08,1),d:480,t:210},3:{k:S(1,.6,1.08,1),d:480,t:140}},lay:{0:{k:S('1 1','.9 1','1 1'),d:480,o:'0% 50%'},1:{k:Y(0,-3,0),d:480},2:{k:Y(0,3,0),d:480}},
    music:all([{rotate:'0deg',translate:'0 0'},{rotate:'-9deg',translate:'0 -2px'},{rotate:'8deg',translate:'0 0'},{rotate:'-4deg',translate:'0 -1px'},{rotate:'0deg',translate:'0 0'}],820,'50% 100%'),
    game:all([{rotate:'0deg',translate:'0 0'},{rotate:'-11deg',translate:'0 -2px'},{rotate:'11deg',translate:'0 -2px'},{rotate:'0deg',translate:'0 0'}],620),paw:{0:{k:Y(0,-3,0),d:360},1:{k:Y(0,-3,0),d:360,t:70},2:{k:Y(0,-3,0),d:360,t:140},3:{k:Y(0,-3,0),d:360,t:210},4:{k:S(1,.9,1.06,1),d:560}},
    spark:{0:{k:[{scale:'1',rotate:'0deg'},{scale:'.7',rotate:'45deg'},{scale:'1',rotate:'90deg'}],d:680},1:{k:[{scale:'1',opacity:1},{scale:'0',opacity:0},{scale:'1.3',opacity:1},{scale:'1',opacity:1}],d:760}},bolt:all([{opacity:1,scale:'1'},{opacity:.2,scale:'1.1'},{opacity:1,scale:'1.18'},{opacity:.4,scale:'1'},{opacity:1,scale:'1'}],520),fx:{0:{k:R(0,-14,0),d:520},1:{k:S(1,.3,1.2,1),d:560},2:{k:S(1,.3,1.2,1),d:560,t:120}},
    vol:{0:{k:S(1,.92,1),d:420},1:{k:[{opacity:1},{opacity:.1},{opacity:1},{opacity:.3},{opacity:1}],d:760}},wave:all(R(0,16,-10,16,-6,0),820,'60% 95%'),head:{1:{k:S('1 1','1 1.14','1 1'),d:460},2:{k:S('1 1','1 1.14','1 1'),d:460},0:{k:Y(0,-1.5,0),d:460}},headOff:{w:{k:X(0,-2,2,-1,0),d:460},3:{iz:460}},
    share:{1:{k:Y(0,-3,0),d:560,e:BO}},rec:{1:{k:[{opacity:1,scale:'1'},{opacity:.25,scale:'.7'},{opacity:1,scale:'1'},{opacity:.25,scale:'.7'},{opacity:1,scale:'1'}],d:900}},fs:all(S(1,1.18,.96,1),480),pip:{1:{k:[{translate:'0 0',scale:'1'},{translate:'-4px -3px',scale:'1.1'},{translate:'0 0',scale:'1'}],d:640,e:BO}},cc:{1:{k:[{opacity:1},{opacity:.15},{opacity:1}],d:560}},wt:{1:{k:S(1,1.35,1),d:480,e:BO},2:{iz:480}},
    atis:{0:{k:Y(0,-2,1,0),d:520},1:{k:S(1,1.35,1),d:480},2:{k:[{opacity:0,translate:'0 4px'},{opacity:1,translate:'0 -2px'},{opacity:1,translate:'0 0'}],d:560}},eyeoff:{w:{k:S('1 1','1 .1','1 1'),d:460}},hide:{w:{k:S('1 1','1 .1','1 1'),d:460}},eye:{w:{k:S('1 1','1 .1','1 1'),d:460}},r18:all(X(0,-2,2,-1,0),460),
    paste:{0:{k:Y(0,2,0),d:480},1:{k:Y(0,-2.5,0),d:480}},sel:{1:{iz:460},0:{k:S(1,.92,1),d:420}},play:all([{translate:'0 0',scale:'1'},{translate:'3px 0',scale:'1.12'},{translate:'0 0',scale:'1'}],460,'40% 50%',BO),sbar:{1:{k:X(0,5,0),d:560,e:BO}},
    horn:all([{rotate:'0deg',scale:'1'},{rotate:'-12deg',scale:'1.12'},{rotate:'8deg',scale:'1.04'},{rotate:'0deg',scale:'1'}],620,'10% 70%'),ghost:all([{translate:'0 0',opacity:1},{translate:'0 -4px',opacity:.35},{translate:'0 1px',opacity:.8},{translate:'0 0',opacity:1}],900),heart:all(S(1,1.25,.94,1.14,1),680),
    planet:all(R(0,-18,10,0),900),brush:all([{translate:'0 0',rotate:'0deg'},{translate:'-3px 2px',rotate:'-14deg'},{translate:'3px 1px',rotate:'10deg'},{translate:'0 0',rotate:'0deg'}],700,'10% 90%'),shield:{0:{k:S(1,1.08,1),d:520},1:{iz:520}},bot:{0:{k:Y(0,-2,0),d:520},1:{k:S('1 1','1 .1','1 1'),d:420,t:160},2:{k:R(0,-14,14,0),d:560,o:'50% 100%'}},first:{0:{iz:420},1:{k:Y(0,-4,0),d:560,e:BO}},info:all([{rotate:'0deg'},{rotate:'-14deg'},{rotate:'10deg'},{rotate:'0deg'}],560)
  };
  const an=(el,s,h=1)=>{try{const o=s.o||'50% 50%';if(el.tagName!=='svg'){el.style.transformBox='fill-box'}el.style.transformOrigin=o;el.animate(s.k,{duration:(s.d||560)*h,delay:(s.t||0)*h,easing:s.e||LN,fill:'backwards'})}catch{}};
  const ink=(el,d)=>{if(!el.getTotalLength)return;try{const L=el.getTotalLength();if(!(L>0))return;el.animate([{strokeDasharray:`${L} ${L}`,strokeDashoffset:L},{strokeDasharray:`${L} ${L}`,strokeDashoffset:0}],{duration:d,easing:SM})}catch{}};
  function play(svg,delay=0,h=1){if(!svg||RM()||D.hidden)return;const now=performance.now();if(svg._ifx&&now-svg._ifx<700)return;svg._ifx=now;
    const go=()=>{if(!svg.isConnected)return;const m=M[svg.dataset.i]||{iz:620},ch=svg.children;if(m.iz){[...ch].forEach(c=>ink(c,m.iz*h));return}
      for(const k in m){if(k==='w'){an(svg,m.w,h);continue}const el=ch[k];if(!el)continue;if(m[k].iz)ink(el,m[k].iz*h);else an(el,m[k],h)}};
    delay?setTimeout(go,delay):go()}
  const HOST='button,a,label,[role=button],[role=menuitem],[role=tab],.gi-r,.sb-r,.set-r',svgs=h=>h.querySelectorAll('svg[data-i]');
  let last=null,tk=0;/* tıklamadan hemen sonra imlecin altına yeni çizilen düğme simge oynatmaz: geç kalmış hareket gibi görünüyordu */
  D.addEventListener('pointerdown',()=>{tk=performance.now()},{passive:true,capture:true});
  D.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const h=e.target.closest?.(HOST);if(h===last)return;last=h;if(!h||performance.now()-tk<500)return;const l=svgs(h);if(l.length&&l.length<4)l.forEach(s=>play(s))},{passive:true});
  D.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;const h=e.target.closest?.(HOST);if(!h)return;const l=svgs(h);if(l.length&&l.length<4)l.forEach(s=>play(s,0,.45))},{passive:true});
  D.addEventListener('focusin',e=>{if(!e.target.matches?.(':focus-visible')||!e.target.closest(HOST))return;const l=svgs(e.target);if(l.length&&l.length<4)l.forEach(s=>play(s))});
  /* menü / pencere açılınca simgeler hemen canlanır (telefonda üstüne gelme yok) */
  new MutationObserver(ms=>{if(RM())return;for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1&&n.matches?.('.ch-pop,.pcard-bg,.sh-bg'))requestAnimationFrame(()=>[...svgs(n)].slice(0,22).forEach((s,i)=>play(s,i*6,.45)))}).observe(D.body,{childList:true});
  return{play,M}})();
window.IconFX=IconFX;
