/* Etkileşimli sohbet balonları (2026-12-21, kullanıcı: “EN BÜYÜK yeniliğimiz interaktif sohbet kutuları: yağmurda damlalar balona çarpsın,
   kara delik yazıları hafifçe kendine çeksin; bunun gibi binlercesini ekle”).
   Hareketli arka plan seçiliyken ekrandaki her balon (`.ch-list .ch-b`) sahneye göre küçük bir yay-sönüm cismi gibi davranır:
   kuvvetler sahne PROFİLİNDEN (`PR`) gelir, birleştirilebilir “davranış”lardır → her sahne (ve sonradan eklenen her sahne) kendi tepkisini alır:
     grav  kara delik/galaksi odağına çekilir (yazı balonun içinde biraz daha fazla — “yazı ona doğru gider”), basılı tutunca güçlenir; swirl teğet + dönme
     warp  merkezden dışa itilir · bob suda yüzer gibi iner-kalkar · wind rüzgârda salınır · heat sıcak hava titreşimi · rise kabarcıklar alttan iter
     repel imleç iter · magnet imleç çeker · glitch ara sıra yatay kayma (matrix) · rain damla çarpınca balon hafifçe çöker + üstünde boncuklar, yüzünden süzülür
     snow balonun üstünde kar birikir · land yaprak konunca küçük sarsıntı · HER SAHNEDE: tıklama şok dalgası, müzik ritminde nabız.
   Hareket SADECE transform'un ayrı özellikleri (`translate/rotate/scale`) ile `.ch-bw` sarmalayıcısında (balonun kendi `transform`/`scale` geçişlerine dokunmaz),
   yazı ek kayması `--btx/--bty` (chat.css `.bfx`). Konum durumu mesaj kimliğiyle saklanır → liste yeniden çizilince MutationObserver aynı karede geri yazar (zıplama yok).
   Üstünde fare olan balon / seçim varken balonlar yerine döner (tıklamak, seçmek kolay kalsın). Hareketi azalt, Hareket kapalı, ayar kapalı (`Look.cfg.bfx===false`) → hiçbir şey.
   Boncuk/kar üst tuvalde (`canvas.bfx-ov`, `.ch-lw` içinde, tıklamayı geçirir). LookFX olayları: rain/land/shock/beat (lookfx.js `emit`), durum `LookFX.info()`. */
const BubFX=(()=>{
  const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='off';
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  /* sahne → davranışlar (sayılar güç). Listede olmayan sahne `D` alır. */
  const PR={
    /* uzay (2026-12-21c, kullanıcı: “içine çekerken bir ucu kendilerine yakınlaşsın; konsepte uygun olsun”): tide = gelgit uzaması — balonun deliğe/çekirdeğe
       YAKIN ucu ona doğru uzar, uzak ucu yerinde kalır (yan yana daralır); arm = galakside uzama spiral kol yönünde (radyalden saparak dolanır); orbit = gezegen gibi küçük dolanma */
    karadelik:{grav:1.5,swirl:.35,text:1,tide:1.5},kuasar:{grav:1.2,swirl:.3,text:.8,tide:1.2},galaksi:{grav:1,swirl:.6,text:.6,tide:.85,arm:.6},sarmal:{grav:1,swirl:.75,text:.6,tide:.85,arm:.75},
    kume:{grav:.8,text:.5,tide:.5},carpisma:{grav:.75,swirl:.25,text:.5,tide:.6},yorunge:{grav:.55,swirl:.3,text:.4,tide:.3,orbit:1},nebula:{grav:.4,bob:.35,text:.3,tide:.3},kristal:{grav:.45,swirl:.7,text:.3,tide:.3,arm:.4},
    warp:{warp:1},yagmur:{rain:1,wind:.25},camda:{rain:.7,bob:.12},okyanus:{bob:1.25},denizanasi:{bob:.8,rise:.3},koi:{bob:.7,repel:.4},lav:{bob:.6,heat:.5},akiskan:{bob:.6,repel:.4},
    dalga:{bob:1.1},kabarcik:{bob:.5,rise:1},akis:{bob:.35},aurora:{wind:.3,bob:.25},kuzey:{wind:.35,bob:.25},ipek:{wind:.6},akim:{wind:.5,repel:.3},
    sonbahar:{wind:1.1,land:1},sakura:{wind:.7,land:1},bulut:{wind:.55,bob:.3},kar:{wind:.4,snow:1},ates:{heat:1,rise:.4},havai:{shock:1.2},
    kayan:{bob:.2},yildiz:{bob:.2},izgara:{repel:1},pusula:{magnet:1},zen:{repel:.7},halka:{magnet:.7},kure:{repel:1.3},ag:{repel:.8},bokeh:{bob:.4,repel:.5},
    bocek:{magnet:.6},matrix:{glitch:1},retro:{bob:.25},sehir:{bob:.15},foto:{bob:.2}};
  const D={repel:.5};
  const ST=new Map();let raf=0,last=0,scene='',prof=D,ov=null,oc=null,lw=null,mo=null,offF=null,BEAT=0,MX=-1e4,MY=-1e4,MT=0,HOV=null;
  const DROPS=[],SNOW=new Map();
  addEventListener('pointermove',e=>{MX=e.clientX;MY=e.clientY;MT=performance.now()},{passive:true});
  document.addEventListener('pointerover',e=>{HOV=e.pointerType==='touch'?null:e.target.closest?.('.ch-bw')||null},{passive:true});
  const sceneName=()=>{const l=document.getElementById('lkbg');if(!l||!l.getClientRects().length)return''; /* arka plan gizliyse (telefonda sade sohbet) balonlar da durur */const m=/\ba-([a-z0-9]+)/.exec(l.className);if(!m)return'';if(m[1]==='fx')return window.LookFX?.info()?.n||'';return m[1]==='yok'?'':m[1]};
  const enabled=()=>!RM()&&!document.hidden&&window.Look?.cfg?.bfx!==false&&document.documentElement.classList.contains('lk-anim');
  const st=id=>{let s=ST.get(id);if(!s){s={x:0,y:0,vx:0,vy:0,r:0,vr:0,s:1,vs:0,tx:0,ty:0,k:0,ux:0,uy:1,ph:Math.random()*6.28};ST.set(id,s)}return s};
  function write(bw,s){const B=bw.firstElementChild?.classList?.contains('ch-b')?bw.firstElementChild:bw.querySelector(':scope>.ch-b');
    if(Math.abs(s.x)<.05&&Math.abs(s.y)<.05&&Math.abs(s.r)<.01&&Math.abs(s.s-1)<.0005&&Math.abs(s.tx)<.05&&Math.abs(s.ty)<.05&&s.k<.002){if(bw.style.translate){bw.style.translate=bw.style.rotate=bw.style.scale='';B?.classList.remove('bfx');if(B)tide(B,s)}return}
    bw.style.translate=`${s.x.toFixed(2)}px ${s.y.toFixed(2)}px`;bw.style.rotate=`${s.r.toFixed(3)}deg`;bw.style.scale=s.s.toFixed(4);
    if(B){B.classList.add('bfx');B.style.setProperty('--btx',s.tx.toFixed(2)+'px');B.style.setProperty('--bty',s.ty.toFixed(2)+'px');tide(B,s)}}
  /* gelgit: uzak uç sabit (transform-origin), yakın uç yönünde (ux,uy) 1+k uzar, dik yönde 1-k/4 daralır — matris R·S·R⁻¹ */
  function tide(B,s){if(s.k<.002){if(B.style.transform){B.style.transform='';B.style.transformOrigin=''}return}const w=B.offsetWidth,h=B.offsetHeight,e=Math.abs(s.ux)*w/2+Math.abs(s.uy)*h/2,
      c=s.ux,n=s.uy,sx=1+s.k,sy=1-s.k*.25,a=c*c*sx+n*n*sy,b=c*n*(sx-sy),d=n*n*sx+c*c*sy;
    B.style.transformOrigin=`${(w/2-c*e).toFixed(1)}px ${(h/2-n*e).toFixed(1)}px`;B.style.transform=`matrix(${a.toFixed(4)},${b.toFixed(4)},${b.toFixed(4)},${d.toFixed(4)},0,0)`}
  function clear(){for(const bw of document.querySelectorAll('.ch-bw[style*="translate"]')){bw.style.translate=bw.style.rotate=bw.style.scale=''}
    for(const b of document.querySelectorAll('.ch-b.bfx')){b.classList.remove('bfx');b.style.transform=b.style.transformOrigin='';b.style.removeProperty('--btx');b.style.removeProperty('--bty')}ST.clear();DROPS.length=0;SNOW.clear();if(oc&&ov)oc.clearRect(0,0,ov.width,ov.height)}
  /* görünen balonlar: [{id,bw,b,r (kendi kaymasından arındırılmış dikdörtgen)}] */
  function bubbles(){const out=[],H=innerHeight;for(const b of document.querySelectorAll('.ch-list .ch-m .ch-bw>.ch-b')){const m=b.closest('.ch-m'),id=m?.dataset.id;if(!id||m._del||b._del||b.style.maskImage||b.style.visibility==='hidden')continue;
      const bw=b.parentElement,s=ST.get(id);let l,t,w=b.offsetWidth,h=b.offsetHeight;
      /* gelgit balonun kendi transform'unu değiştirir → yer, dönüşümden etkilenmeyen offsetParent + offset ile (yoksa ölçüm kendini besler) */
      const op=b.offsetParent;if(op&&op.contains(bw)){const R=OPR.get(op)||OPR.set(op,op.getBoundingClientRect()).get(op);l=R.left+op.clientLeft+b.offsetLeft-op.scrollLeft;t=R.top+op.clientTop+b.offsetTop-op.scrollTop}
      else{const r=b.getBoundingClientRect();l=r.left-(s?.x||0);t=r.top-(s?.y||0);if(!s?.k){w=r.width;h=r.height}}
      if(t+h<-40||t>H+40||!w)continue;out.push({id,bw,b,l,t,w,h});if(out.length>=60)break}return out}
  const OPR=new Map();
  /* lookfx olayları → dürtü */
  function onEv(t,x,y,k){if(!raf)return;if(t==='beat'){BEAT=Math.max(BEAT,k);return}
    if(t==='shock'){const R0=520*(prof.shock||1);for(const [id,s] of ST){const q=s.lb;if(!q)continue;const cx=q.l+q.w/2,cy=q.t+q.h/2,dx=cx-x,dy=cy-y,d=Math.hypot(dx,dy)+1;if(d>R0)continue;
        const f=(1-d/R0)*(1-d/R0)*420*k;s.vx+=dx/d*f;s.vy+=dy/d*f;s.vr+=(dx>0?1:-1)*f*.02;s.vs+=f*.0009}return}
    if(t==='rain'||t==='land'){for(const [id,s] of ST){const q=s.lb;if(!q||x<q.l||x>q.l+q.w||Math.abs(y-q.t)>8)continue;const side=(x-(q.l+q.w/2))/(q.w/2);
        if(t==='rain'){s.vy+=26*k;s.vs-=.035*k;s.vr+=side*1.1*k;if(prof.rain&&DROPS.length<70&&Math.random()<.22)DROPS.push({id,u:(x-q.l)/q.w,v:0,r:1.1+Math.random()*1.5,vy:0,st:.6+Math.random()*2.6,a:0,mode:0})}
        else{s.vy+=34*k;s.vr+=side*2*k}break}}}
  function overlay(){const L=document.querySelector('.ch-list')?.parentElement;if(!L)return null;if(L!==lw||!ov?.isConnected){ov?.remove();lw=L;ov=document.createElement('canvas');ov.className='bfx-ov';ov.setAttribute('aria-hidden','true');L.append(ov);oc=ov.getContext('2d')}
    const r=L.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1),W=Math.round(r.width*dpr),Hh=Math.round(r.height*dpr);if(ov.width!==W||ov.height!==Hh){ov.width=W;ov.height=Hh}oc.setTransform(dpr,0,0,dpr,-r.left*dpr,-r.top*dpr);return r}
  function frame(now){raf=0;if(!enabled()){stop();return}const list=document.querySelector('.ch-list');if(!list||!list.getClientRects().length){stop();return}
    const dt=Math.min(.05,(now-(last||now))/1000)||.016;last=now;const t=now/1000;const nm=sceneName();if(!nm){stop();return}if(nm!==scene){scene=nm;prof=PR[nm]||D;DROPS.length=0;SNOW.clear()}
    const I=window.LookFX?.info?.()||null,he=I&&I.n===nm?I.he:0,P=prof,sel=!!getSelection?.()?.toString(),mon=now-MT<4000;
    const gust=I?.gu!=null?I.gu:(Math.sin(t*.27)*.5+Math.sin(t*.71)*.3+.25);
    OPR.clear();const B=bubbles(),seen=new Set(),LR=list.getBoundingClientRect();BEAT*=Math.pow(.02,dt);
    for(const q of B){const s=st(q.id);seen.add(q.id);s.lb=q;s.bw=q.bw;const cx=q.l+q.w/2,cy=q.t+q.h/2;let X=0,Y=0,Rt=0,Sc=1,TX=0,TY=0,TK=0,TUX=s.ux,TUY=s.uy;
      /* çekim SADECE basılı tutunca (2026-12-21d, kullanıcı: “basmadan içe çekilme olmasın; ucu daha fazla uzasın”): g = tutma enerjisi he (0 → hiç çekim yok);
         yakın uç en çok ~95 px uzar (k ≤ 1.3), kayma ≤ 26 px, yazı ≤ 8 px */
      if(P.grav&&I&&he>.004){const g=he,dx=I.fx-cx,dy=I.fy-cy,d=Math.hypot(dx,dy)+1,R0=Math.max(220,I.fr*2.2),near=clamp(1-d/(R0*2.4),0,1),m=Math.min(26,(6+near*14)*P.grav*g);
        const ux=dx/d,uy=dy/d;X+=ux*m;Y+=uy*m;if(P.swirl){X+=-uy*m*P.swirl*.7;Y+=ux*m*P.swirl*.7;Rt+=(ux>0?1:-1)*P.swirl*2.6*near*g}
        Sc-=g*.06*near*P.grav;const tm=Math.min(8,m*.5*(P.text||.5));TX+=ux*tm;TY+=uy*tm;
        if(P.tide){const ar=(P.arm||0)*(1-near*.4),cs=Math.cos(ar),sn=Math.sin(ar);TUX=ux*cs-uy*sn;TUY=ux*sn+uy*cs;const e=Math.abs(TUX)*q.w/2+Math.abs(TUY)*q.h/2;
          TK=Math.min(P.tide*(.2+.5*near)*g,Math.min(1.3,95*g/(2*e+1)))}
        if(P.orbit){const a=Math.atan2(-dy,-dx)+t*.5*P.orbit;X+=Math.cos(a)*5*P.orbit*g;Y+=Math.sin(a)*5*P.orbit*g}}
      if(P.warp&&I){const dx=cx-I.fx,dy=cy-I.fy,d=Math.hypot(dx,dy)+1,m=(2.5+he*12)*P.warp;X+=dx/d*m;Y+=dy/d*m;Sc+=he*.025}
      if(P.bob){const a=P.bob*(1+he*1.5);Y+=Math.sin(t*1.25+cx*.011+s.ph)*2.4*a;Rt+=Math.sin(t*1.05+cx*.017+s.ph)*.55*a}
      if(P.wind){const g=gust*(1+he*2);Rt+=g*1.3*P.wind*Math.min(1,q.w/160);X+=g*3.2*P.wind+Math.sin(t*2.3+s.ph)*.5*P.wind}
      if(P.heat){Y+=(Math.sin(t*7.3+s.ph*3)*.35+Math.sin(t*11.1+cx*.05)*.25)*P.heat-1.2*P.heat*(1+he);Sc+=Math.sin(t*5+s.ph)*.002*P.heat}
      if(P.rise){Y-=(1.2+Math.sin(t*.9+s.ph)*1.1)*P.rise*(1+he*2)}
      if(P.glitch&&Math.sin(t*3.7+s.ph*9)>.985){X+=(Math.random()-.5)*6*P.glitch}
      if((P.repel||P.magnet)&&mon){const dx=cx-MX,dy=cy-MY,d=Math.hypot(dx,dy)+1,R0=200+Math.max(q.w,q.h)*.5;if(d<R0){const f=(1-d/R0)*(1-d/R0)*(P.repel?7*P.repel:-5*P.magnet)*(1+he*2);X+=dx/d*f;Y+=dy/d*f}}
      if(he&&I?.hx!=null&&!P.grav&&!P.warp){const dx=I.hx-cx,dy=I.hy-cy,d=Math.hypot(dx,dy)+1;if(d<420){const f=(1-d/420)*he*6;X+=dx/d*f;Y+=dy/d*f}}
      Sc+=BEAT*.018;
      /* üstünde fare / metin seçimi: yerine dön (tıklamak, seçmek kolay kalsın) */
      if(sel||HOV===q.bw){X=Y=Rt=TX=TY=TK=0;Sc=1}
      /* yay + sönüm (hafif yaylı: dürtüden sonra bir iki salınır) */
      const K=60,C=11,KT=s.k<TK?2.2:3.5;s.vx+=((X-s.x)*K-s.vx*C)*dt;s.vy+=((Y-s.y)*K-s.vy*C)*dt;s.vr+=((Rt-s.r)*K-s.vr*C)*dt;s.vs+=((Sc-s.s)*90-s.vs*13)*dt;
      s.x=clamp(s.x+s.vx*dt,Math.max(-26,LR.left+3-q.l),Math.min(26,LR.right-3-(q.l+q.w)));if(s.x*s.vx>0&&(s.x===LR.left+3-q.l||s.x===LR.right-3-(q.l+q.w)))s.vx*=-.3;s.y=clamp(s.y+s.vy*dt,-26,26);s.r=clamp(s.r+s.vr*dt,-4,4);s.s=clamp(s.s+s.vs*dt,.9,1.08);s.tx+=(TX-s.tx)*Math.min(1,dt*5);s.ty+=(TY-s.ty)*Math.min(1,dt*5);
      {const f=Math.min(1,dt*KT);s.k+=(TK-s.k)*f;let a=s.ux+(TUX-s.ux)*f,b=s.uy+(TUY-s.uy)*f;const L=Math.hypot(a,b)||1;s.ux=a/L;s.uy=b/L}}
    for(const q of B)write(q.bw,ST.get(q.id));
    for(const [id,s] of ST)if(!seen.has(id)){if(s.bw?.isConnected&&s.bw.style.translate){s.bw.style.translate=s.bw.style.rotate=s.bw.style.scale='';const B=s.bw.querySelector(':scope>.ch-b');if(B){B.style.transform=B.style.transformOrigin=''}}ST.delete(id);SNOW.delete(id)}
    deco(dt,t,he);raf=requestAnimationFrame(frame)}
  /* üst tuval: yağmur boncukları (üst kenarda toplanır, büyür, sonra balonun yüzünden süzülüp alttan damlar) ve kar şapkası */
  function deco(dt,t,he){const need=prof.rain||prof.snow||DROPS.length;if(!need){if(ov&&ov.isConnected){ov.remove();ov=null}return}const r=overlay();if(!r)return;const c=oc;c.clearRect(r.left,r.top,r.width,r.height);
    const light=document.documentElement.classList.contains('lk-light');
    for(let i=DROPS.length-1;i>=0;i--){const d=DROPS[i],s=ST.get(d.id),q=s?.lb;if(!q){DROPS.splice(i,1);continue}const L=q.l+s.x,T=q.t+s.y;
      d.a=Math.min(1,d.a+dt*4);if(d.mode===0){d.st-=dt;d.r=Math.min(3.2,d.r+dt*.25);if(d.st<0)d.mode=1}
      else if(d.mode===1){d.vy=Math.min(60,d.vy+dt*(20+d.r*14));d.v+=d.vy*dt/q.h;d.u+=Math.sin(t*3+i)*.0006;if(d.v>=1){d.mode=2;d.fy=0;d.fv=0}}
      else{d.fv+=900*dt;d.fy+=d.fv*dt;d.a-=dt*2.5;if(d.a<=0||d.fy>200){DROPS.splice(i,1);continue}}
      const x=L+clamp(d.u,.04,.96)*q.w,y=d.mode===2?T+q.h+d.fy:T+(d.mode===0?-d.r*.55:d.v*q.h),rr=d.r*(d.mode===1?.9:1);
      if(d.mode===1&&d.v>.05){const tl=Math.min(d.v*q.h,18);const g=c.createLinearGradient(x,y-tl,x,y);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,`rgba(255,255,255,${.16*d.a})`);c.fillStyle=g;c.fillRect(x-rr*.45,y-tl,rr*.9,tl)}
      c.globalAlpha=d.a;c.fillStyle=light?'rgba(60,90,130,.22)':'rgba(220,235,255,.2)';c.beginPath();c.ellipse(x,y,rr,rr*(d.mode===1?1.15:.95),0,0,6.283);c.fill();
      c.strokeStyle=light?'rgba(40,60,90,.35)':'rgba(255,255,255,.45)';c.lineWidth=.8;c.stroke();c.fillStyle='rgba(255,255,255,.85)';c.beginPath();c.arc(x-rr*.35,y-rr*.35,Math.max(.5,rr*.28),0,6.283);c.fill();c.globalAlpha=1}
    if(prof.snow){for(const [id,s] of ST){const q=s.lb;if(!q)continue;let h=SNOW.get(id)||0;h=Math.min(4.5,h+dt*.35*(1+he*4));if(Math.abs(s.vy)>60||Math.abs(s.vr)>6)h*=Math.pow(.2,dt);SNOW.set(id,h);if(h<.3)continue;
      const L=q.l+s.x+6,W=q.w-12,T=q.t+s.y+1;c.save();c.translate(L+W/2,T);c.rotate(s.r*Math.PI/180);c.translate(-W/2,0);c.fillStyle=light?'#fff':'rgba(245,248,255,.92)';c.shadowColor=light?'rgba(50,70,110,.45)':'rgba(0,0,0,.18)';c.shadowBlur=light?3:2;c.shadowOffsetY=1;
        c.beginPath();c.moveTo(0,0);const n=Math.max(3,Math.round(W/14));for(let k=0;k<=n;k++){const x=k/n*W,bump=h*(.75+.25*Math.sin(k*2.1+id.length));c.quadraticCurveTo(x-W/n/2,-bump*1.3,x,-bump*.6)}c.lineTo(W,0);c.closePath();c.fill();c.restore()}}}
  function start(){if(raf||!enabled()||!sceneName())return;last=0;if(!offF&&window.LookFX?.on)offF=LookFX.on(onEv);raf=requestAnimationFrame(frame)}
  function stop(){if(raf){cancelAnimationFrame(raf);raf=0}clear();ov?.remove();ov=null}
  /* liste yeniden çizilince (innerHTML) yeni balonlara aynı karede eski kaymayı yaz — yoksa bir kare 0'a zıplar */
  function watchList(){const list=document.querySelector('.ch-list');if(!list||list._bfx)return;list._bfx=1;mo=new MutationObserver(()=>{if(!raf)return;for(const m of list.querySelectorAll('.ch-m[data-id]')){const s=ST.get(m.dataset.id);if(!s)continue;const bw=m.querySelector('.ch-bw');if(bw&&bw!==s.bw){s.bw=bw;write(bw,s)}}});mo.observe(list,{childList:true,subtree:true})}
  setInterval(()=>{if(enabled()&&document.querySelector('.ch-list')){watchList();start()}else if(raf)stop()},600);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  return{start,stop,PR,_st:()=>({scene,raf:!!raf,n:ST.size,drops:DROPS.length})}})();
window.BubFX=BubFX;
