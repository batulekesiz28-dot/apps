/* 📱 Telefon arka planları (2026-12-24, kullanıcı: “kar yağmur gibi basit arka planları çalıştırabilecek seviyeye gelsin, uygulama cidden kasmamalı”).
   Mantık: her derinlik katmanı BİR KEZ tuvale çizilip RESME çevrilir (blob; ekrandaki tuval her karede ana iş parçacığını bekletiyordu: %96 → resimle %25, ölçüldü), sonra sadece `transform`/`opacity` ile kayar. Bunu ekran kartı tek başına yapar:
   kare başına JavaScript, çizim, yerleşim ve boyama YOK → uygulama meşgulken bile akar, kaydırmayı yavaşlatmaz.
   Telefon yine de yetişemezse (`tart`: parmakla kaydırırken ölçülür) kendiliğinden kademe düşer: 2 tam → 1 tek katman → 0 duran resim (`toplanti:bgsev`, 7 gün).
   look.js `bgLayer` sadece telefonda (TEL) kullanır; bilgisayar lookfx.js'te kalır. Yeni sahne = SC'ye bir girdi + look.js TOK. */
window.TelBg=(()=>{
  const R=Math.random,TAU=Math.PI*2,LSK='toplanti:bgsev',cl=(v,a,b)=>Math.max(a,Math.min(b,v));
  const mk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
  const hex=h=>{const m=/^#?([0-9a-f]{6})/i.exec(String(h||'').trim());const n=parseInt(m?m[1]:'7aa2ff',16);return[n>>16,n>>8&255,n&255]},ra=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`,mix=(a,b,k)=>a.map((v,i)=>Math.round(v+(b[i]-v)*k));
  const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='off';
  /* w×h bir döngü boyu; tuval iki boydur, taşan parça öbür uçtan da çizilir → dikişsiz döner */
  function serit(w,h,q,n,ciz){const c=mk(w*q,h*2*q),x=c.getContext('2d');x.scale(q,q);for(let i=0;i<n;i++){const y=R()*h,f=ciz(x,i);for(const k of[-1,0,1,2]){const Y=y+k*h;if(Y>-90&&Y<h*2+90)f(Y)}}c._w=w;c._h=h*2;return c}
  /* tane tek kez çizilir (damga), sonra basılır: yüzlerce degrade üretmek açılışı yavaşlatıyordu */
  const DM=new Map(),damga=(col,yum)=>{const k=col.join()+(yum?1:0);let s=DM.get(k);if(s)return s;s=mk(48,48);const x=s.getContext('2d'),g=x.createRadialGradient(24,24,0,24,24,24);g.addColorStop(0,ra(col,1));g.addColorStop(yum?.35:.6,ra(col,yum?.6:.85));g.addColorStop(1,ra(col,0));x.fillStyle=g;x.fillRect(0,0,48,48);if(DM.size>12)DM.clear();DM.set(k,s);return s};
  const top=(x,X,y,r,col,a,yum)=>{x.globalAlpha=Math.min(1,a);x.drawImage(damga(col,yum),X-r,y-r,r*2,r*2);x.globalAlpha=1};
  /* sahneler: {zemin: css, kat:[{c: tuval, s: bir döngü sn, yon, sal: yana salınım px, tw: parıldama sn, on: kademe}]} */
  const SC={
    kar(w,h,P,n,t){const L=P.light,col=L?mix(P.ink,P.acc,.5):[238,244,255],k=t?.55:1,al=L?.75:1,B=w+48;
      const f=(m,r0,r1,a0,a1,y)=>serit(B,h,y?.5:1,Math.round(m*n*(t?.32:1)),x=>{const X=R()*B,r=(r0+R()*(r1-r0))*k,a=(a0+R()*(a1-a0))*al;return Y=>top(x,X,Y,r,col,a,y)});
      return{zemin:L?`linear-gradient(${ra(mix(P.acc,[255,255,255],.72),.35)},transparent 60%)`:`linear-gradient(${ra(mix(P.acc,[10,16,34],.6),.34)},transparent 72%)`,
        kat:[{c:f(95,1,1.9,.3,.6),s:30,sal:8,sw:9,on:2},{c:f(46,1.8,3.2,.55,.95),s:17,sal:15,sw:7,on:1},{c:f(9,6,12,.1,.24,1),s:10.5,sal:22,sw:5.5,on:2}]}},
    yagmur(w,h,P,n,t){const L=P.light,col=L?mix(P.ink,P.acc,.45):[196,214,242],k=t?.5:1,B=w*1.3+40,cz=mk(2,64);if(!t)h+=160;/* eğik durduğu için üstten ve alttan pay */{const x=cz.getContext('2d'),q=x.createLinearGradient(0,0,0,64);q.addColorStop(0,ra(col,0));q.addColorStop(.8,ra(col,1));q.addColorStop(1,ra(col,.5));x.fillStyle=q;x.fillRect(0,0,2,64)}
      const f=(m,l0,l1,g,a0,a1)=>serit(B,h,t?1:1.25,Math.round(m*n*(t?.35:1)),x=>{const X=R()*B,l=(l0+R()*(l1-l0))*k,a=(a0+R()*(a1-a0))*(L?1.25:1);return Y=>{x.globalAlpha=Math.min(1,a);x.drawImage(cz,X,Y-l,g*k,l);x.globalAlpha=1}});
      return{egim:9,zemin:L?`linear-gradient(${ra(mix(P.ink,P.acc,.4),.14)},transparent 55%)`:`linear-gradient(${ra(mix(P.acc,[24,34,54],.7),.42)},transparent 55%,${ra(mix(P.acc,[40,54,80],.7),.2)})`,
        kat:[{c:f(150,12,26,1,.12,.26),s:1.05,on:2},{c:f(62,34,66,1.3,.2,.42),s:.68,on:1}]}},
    yildiz(w,h,P,n,t){const L=P.light,q=t?1:1.6,k=t?.6:1,cs=L?[mix(P.ink,P.acc,.5)]:[[255,255,255],[206,222,255],[255,232,206]];
      const f=(m,r0,r1,a0,a1)=>{const c=mk(w*q,h*q),x=c.getContext('2d');x.scale(q,q);for(let i=0;i<m*n*(t?.3:1);i++)top(x,R()*w,R()*h,(r0+R()*(r1-r0))*k,cs[i%cs.length],(a0+R()*(a1-a0))*(L?.7:1));c._w=w;c._h=h;return c};
      return{zemin:L?'none':`radial-gradient(120% 70% at 70% 0,${ra(mix(P.acc,[20,24,60],.55),.3)},transparent 70%)`,kay:!t&&!L,
        kat:[{c:f(130,.8,1.5,.25,.6),on:0},{c:f(34,1.3,2.6,.6,1),tw:3.4,on:1},{c:f(26,1.2,2.2,.6,1),tw:5.2,on:2}]}},
    /* kutup ışığı: tuval ekranın 1/8'i; büyütülünce kendiliğinden yumuşar (bulanıklaştırma süzgeci yok) */
    aurora(w,h,P,n,t){const a=P.light?.3:.42,c2=mix(P.acc,[255,95,162],.6),c3=mix(P.acc,[60,224,192],.5),f=l=>{const W=w*1.5,H=h*1.4,c=mk(W/8,H/8),x=c.getContext('2d');for(const[X,Y,r,col]of l){x.save();x.translate(X*c.width,Y*c.height);x.scale(c.width/c.height*1.5,1);const q=r*c.height,g=x.createRadialGradient(0,0,0,0,0,q);g.addColorStop(0,ra(col,a*Math.min(1.6,n)));g.addColorStop(.5,ra(col,a*.42*Math.min(1.6,n)));g.addColorStop(1,ra(col,0));x.fillStyle=g;x.fillRect(-q,-q,q*2,q*2);x.restore()}c._w=W;c._h=H;return c};
      return{zemin:'none',kat:[{c:f([[.3,.28,.3,P.acc],[.74,.42,.28,c2],[.5,.8,.32,c3]]),gez:26,on:1},{c:f([[.62,.16,.24,c3],[.2,.68,.28,P.acc]]),gez:34,ters:1,on:2}]}},
    kabarcik(w,h,P,n,t){const col=mix(P.acc,[255,255,255],P.light?.1:.35),k=t?.5:1,B=w+40,f=(m,r0,r1,a)=>serit(B,h,1.25,Math.max(2,Math.round(m*n*(t?.6:1))),x=>{const X=R()*B,r=(r0+R()*(r1-r0))*k;return Y=>{const g=x.createRadialGradient(X-r*.35,Y-r*.4,r*.05,X,Y,r);g.addColorStop(0,ra([255,255,255],a*.9));g.addColorStop(.3,ra(col,a*.35));g.addColorStop(.86,ra(col,a*.22));g.addColorStop(1,ra(col,a*.75));x.fillStyle=g;x.beginPath();x.arc(X,Y,r,0,TAU);x.fill()}});
      return{zemin:`linear-gradient(transparent 45%,${ra(P.acc,.12)})`,kat:[{c:f(13,4,9,.5),s:26,yon:-1,sal:10,sw:6,on:2},{c:f(6,12,24,.42),s:18,yon:-1,sal:16,sw:8,on:1}]}}};
  let LV=(()=>{try{const v=JSON.parse(localStorage.getItem(LSK)||'null');if(v&&Date.now()-v.t<7*864e5)return cl(v.v|0,0,2)}catch{}return(navigator.deviceMemory||4)<=2?1:2})(),CUR=null;
  const has=k=>Object.hasOwn(SC,k||'');
  /* el içine kurar; o:{sp hız, dn yoğunluk, pal:{acc,ink,bg,light}} */
  function mount(el,k,o){let bitti=0;const U=[];const w=innerWidth,h=Math.max(innerHeight,Math.min(1100,screen.height||0)),P={acc:hex(o.pal.acc),ink:hex(o.pal.ink),light:o.pal.light},S=SC[k](w,h,P,cl(o.dn??1,.3,2)),sp=cl(o.sp??1,.2,2.5);
    el.textContent='';const z=document.createElement('u');z.style.background=S.zemin;el.append(z);const dal=document.createElement('u');if(S.egim){dal.style.transform=`rotate(${S.egim}deg)`;dal.style.left='-20%';dal.style.top='-80px'}el.append(dal);const an=[];
    for(const q of S.kat){if(q.on>LV&&LV>0||!LV&&q.on>1)continue;const c=document.createElement('b');c._w=q.c._w;c._h=q.c._h;c.style.cssText=`width:${c._w}px;height:${c._h}px;opacity:var(--lk-ao,1)`;q.c.toBlob(B=>{if(bitti||!B)return;const u=URL.createObjectURL(B);U.push(u);c.style.backgroundImage=`url(${u})`;q.c.width=0});dal.append(c);if(q.sal)c.style.left='-24px';
      if(q.gez)c.style.cssText+=`;left:${-(c._w-w)/2}px;top:${-(c._h-h)/2}px`;if(!LV||RM())continue;const go=(f,t)=>{const a=c.animate(f,t);a.currentTime=R()*(t.duration||1);an.push(a)};
      if(q.s){const a=`translate3d(0,${-c._h/2}px,0)`,b='translate3d(0,0,0)';go({transform:q.yon<0?[b,a]:[a,b]},{duration:q.s*h/900*1000/sp,iterations:Infinity})}
      if(q.sal&&LV>1)go({translate:[`${-q.sal}px 0`,`${q.sal}px 0`]},{duration:q.sw*1000/sp,iterations:Infinity,direction:'alternate',easing:'ease-in-out'});
      if(q.tw)go({opacity:[.25*(o.ao??1),o.ao??1]},{duration:q.tw*1000/sp,iterations:Infinity,direction:'alternate',easing:'ease-in-out'});
      if(q.gez)go({transform:q.ters?['translate3d(5%,3%,0) scale(1.08)','translate3d(-6%,-3%,0) scale(1)']:['translate3d(-6%,-3%,0) scale(1)','translate3d(6%,4%,0) scale(1.12)']},{duration:q.gez*1000/sp,iterations:Infinity,direction:'alternate',easing:'ease-in-out'})}
    if(S.kay&&LV>1&&!RM()){const y=document.createElement('u');y.className='tb-kay';el.append(y);an.push(y.animate([{transform:'translate3d(0,0,0) rotate(24deg) scaleX(.2)',opacity:0},{opacity:.9,offset:.02},{transform:'translate3d(-46vw,20.5vw,0) rotate(24deg) scaleX(1)',opacity:0,offset:.07},{transform:'translate3d(-46vw,20.5vw,0) rotate(24deg) scaleX(1)',opacity:0}],{duration:13000/sp,delay:2500,iterations:Infinity}))}
    CUR={el,k,o,w};return{stop(){bitti=1;U.forEach(u=>URL.revokeObjectURL(u));an.forEach(a=>a.cancel());if(CUR?.el===el)CUR=null;el.textContent=''}}}
  let H=null;const kur=(el,k,o)=>{H?.stop();return H=mount(el,k,o)},yeni=()=>{if(CUR&&CUR.el.isConnected){const{el,k,o}=CUR;kur(el,k,o)}};
  /* küçük resim: bir kez çizilir, durur */
  function thumb(cv,k,pal){const w=cv.clientWidth||110,h=cv.clientHeight||70,d=2,S=SC[k](w,h,{acc:hex(pal.acc),ink:hex(pal.ink),light:pal.light},1,1);cv.width=w*d;cv.height=h*d;const x=cv.getContext('2d');x.scale(d,d);x.save();if(S.egim){x.translate(w/2,h/2);x.rotate(S.egim*Math.PI/180);x.translate(-w*.62,-h/2)}for(const q of S.kat)x.drawImage(q.c,q.gez?-(q.c._w-w)/2:0,q.gez?-(q.c._h-h)/2:0,q.c._w,q.c._h);x.restore()}
  /* kendini tartma: parmakla kaydırırken 240 kare topla; beşte birinden fazlası gecikiyorsa bir kademe hafifle */
  let n=0,g=0,son=0,raf=0,bit=0;const say=t=>{raf=0;if(son){const d=t-son;if(d<400){n++;if(d>26)g++}}son=t;if(performance.now()<bit&&CUR&&!document.hidden)raf=requestAnimationFrame(say);else son=0;
    if(n>=240){if(g/n>.2&&LV>0){LV--;try{localStorage.setItem(LSK,JSON.stringify({v:LV,t:Date.now()}))}catch{}setTimeout(yeni,300)}n=g=0}};
  document.addEventListener('touchmove',()=>{if(!CUR||!LV)return;bit=performance.now()+350;if(!raf)raf=requestAnimationFrame(say)},{passive:true,capture:true});
  let rt=0;addEventListener('resize',()=>{if(CUR&&CUR.w!==innerWidth){clearTimeout(rt);rt=setTimeout(yeni,200)}});/* klavye açılınca yalnız yükseklik değişir → dokunma */
  return{has,mount:kur,thumb,get lv(){return LV}}})();
