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
   GERÇEKÇİLİK (2026-12-22, kullanıcı: “mesajların ortamla tepkisi çok daha iyi olsun, sanki cidden parçası gibi gerçekçi”) — hepsi basit fizikten:
     kütle    büyük balon ağırdır: geç kalkar, geç durur (`q.M`) · dalga cephesi: şok, rüzgâr ve su balonlara UZAKLIĞA göre sırayla ulaşır
     ışık     sahnedeki ışıklar (LookFX.info().lum: galaksi çekirdeği, ay, ateş, şimşek, havai fişek…) balonun o yöne bakan kenarını aydınlatır (`lightAll`, iç gölge)
     kara delik/galaksi  çekim uzaklığın karesiyle azalır; balon deliğe doğru uzar VE daralır (huni; `tide` matrix3d), kenarından madde kopup diskin düzleminde
              sarmal çizerek düşer (`PT` mode 'in'); deliğe düşünce disk parlar (LookFX.feed)
     yağmur   su balonun üstünde birikip film olur, damla damla süzülür, alttan düşen damla alttaki balona da çarpar · kar sallanınca topak topak düşer
   Boncuk/kar/madde üst tuvalde (`canvas.bfx-ov`, `.ch-lw` içinde, tıklamayı geçirir). LookFX olayları: rain/land/shock/beat (lookfx.js `emit`), durum `LookFX.info()`. */
const BubFX=(()=>{
  const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='off';
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  /* sahne → davranışlar (sayılar güç). Listede olmayan sahne `D` alır. */
  const PR={
    /* uzay (2026-12-21c, kullanıcı: “içine çekerken bir ucu kendilerine yakınlaşsın; konsepte uygun olsun”): tide = gelgit uzaması — balonun deliğe/çekirdeğe
       YAKIN ucu ona doğru uzar, uzak ucu yerinde kalır (yan yana daralır); arm = galakside uzama spiral kol yönünde (radyalden saparak dolanır); orbit = gezegen gibi küçük dolanma */
    karadelik:{grav:1.5,swirl:.35,text:1,tide:1.5},kuasar:{grav:1.2,swirl:.3,text:.8,tide:1.2},galaksi:{grav:1,swirl:.6,text:.6,tide:.85,arm:.6},sarmal:{grav:1,swirl:.75,text:.6,tide:.85,arm:.75},
    kume:{grav:.8,text:.5,tide:.5},carpisma:{grav:.75,swirl:.25,text:.5,tide:.6},yorunge:{grav:.55,swirl:.3,text:.4,tide:.3,orbit:1},nebula:{grav:.4,bob:.35,text:.3,tide:.3},kristal:{grav:.45,swirl:.7,text:.3,tide:.3,arm:.4},
    warp:{warp:1,tide:.5},yagmur:{rain:1,wind:.25},camda:{rain:.7,bob:.12},okyanus:{bob:1.25},denizanasi:{bob:.8,rise:.3},koi:{bob:.7,repel:.4},lav:{bob:.6,heat:.5},akiskan:{bob:.6,repel:.4},
    dalga:{bob:1.1},kabarcik:{bob:.5,rise:1},akis:{bob:.35},aurora:{wind:.3,bob:.25},kuzey:{wind:.35,bob:.25},ipek:{wind:.6},akim:{wind:.5,repel:.3},
    sonbahar:{wind:1.1,land:1},sakura:{wind:.7,land:1},bulut:{wind:.55,bob:.3},kar:{wind:.4,snow:1},ates:{heat:1,rise:.4},havai:{shock:1.2},
    kayan:{bob:.2},yildiz:{bob:.2},izgara:{repel:1},pusula:{magnet:1},zen:{repel:.7},halka:{magnet:.7},kure:{repel:1.3},ag:{repel:.8},bokeh:{bob:.4,repel:.5},
    bocek:{magnet:.6},matrix:{glitch:1},retro:{bob:.25},sehir:{bob:.15},foto:{bob:.2}};
  const D={repel:.5};
  const ST=new Map();let raf=0,last=0,scene='',prof=D,ov=null,oc=null,lw=null,mo=null,offF=null,BEAT=0,MX=-1e4,MY=-1e4,MT=0,HOV=null;
  const DROPS=[],SNOW=new Map(),PT=[],WV=[],FL=[]; /* PT: üst tuvaldeki tanecikler · WV: yayılan dalga cepheleri · FL: sönen ışıklar (havai fişek) */
  addEventListener('pointermove',e=>{MX=e.clientX;MY=e.clientY;MT=performance.now()},{passive:true});
  document.addEventListener('pointerover',e=>{HOV=e.pointerType==='touch'?null:e.target.closest?.('.ch-bw')||null},{passive:true});
  const sceneName=()=>{const l=document.getElementById('lkbg');if(!l||!l.getClientRects().length)return''; /* arka plan gizliyse (telefonda sade sohbet) balonlar da durur */const m=/\ba-([a-z0-9]+)/.exec(l.className);if(!m)return'';if(m[1]==='fx')return window.LookFX?.info()?.n||'';return m[1]==='yok'?'':m[1]};
  const enabled=()=>!RM()&&!document.hidden&&window.Look?.cfg?.bfx!==false&&document.documentElement.classList.contains('lk-anim');
  const st=id=>{let s=ST.get(id);if(!s){s={x:0,y:0,vx:0,vy:0,r:0,vr:0,s:1,vs:0,tx:0,ty:0,k:0,vk:0,wet:0,ux:0,uy:1,ph:Math.random()*6.28};ST.set(id,s)}return s};
  function write(bw,s){const B=bw.firstElementChild?.classList?.contains('ch-b')?bw.firstElementChild:bw.querySelector(':scope>.ch-b');
    if(Math.abs(s.x)<.05&&Math.abs(s.y)<.05&&Math.abs(s.r)<.01&&Math.abs(s.s-1)<.0005&&Math.abs(s.tx)<.05&&Math.abs(s.ty)<.05&&Math.abs(s.k)<.002){if(bw.style.translate){bw.style.translate=bw.style.rotate=bw.style.scale='';B?.classList.remove('bfx');if(B)tide(B,s)}return}
    /* KESKİN YAZI (2026-12-22, kullanıcı: “yazılar biraz bulanık”): dururken balon TAM piksele oturur, dönmez, ölçeklenmez. Döndürme/ölçek sadece tutarken
       ya da güçlü darbede (açı >1°) görünür, .3° altına inince bırakılır; aradaki küçük fizik hesapta kalır ama çizilmez */
    const live=s.hl||(s.rv=Math.abs(s.r)>(s.rv?.3:1)||Math.abs(s.s-1)>(s.rv?.006:.03)),D=devicePixelRatio||1,sn=v=>live?v.toFixed(2):(Math.round(v*D)/D).toFixed(3).replace(/\.?0+$/,'');
    s.dr=live?s.r:0;if(!live&&Math.abs(s.k)<.03)s.k=0;
    bw.style.translate=`${sn(s.x)}px ${sn(s.y)}px`;bw.style.rotate=live?`${s.r.toFixed(3)}deg`:'';bw.style.scale=live?s.s.toFixed(4):'';
    if(B){B.classList.add('bfx');B.style.setProperty('--btx',sn(s.tx)+'px');B.style.setProperty('--bty',sn(s.ty)+'px');tide(B,s)}}
  /* gelgit + huni: uzak uç sabit (transform-origin), yakın uç yönünde (ux,uy) 1+k uzar ve deliğe yaklaştıkça daralır — perspektif bölmesi w = 1+p·(u·r):
     matrix3d'nin 4. satırı. Yakın uçta genişlik ≈ 1/(1+τ); boy yine tam 1+k uzasın diye sx, (1+τ) ile çarpılır. k<0 (bırakınca geri tepme) → hafifçe basılır */
  function tide(B,s){if(Math.abs(s.k)<.002){if(B.style.transform){B.style.transform='';B.style.transformOrigin=''}return}const w=B.offsetWidth,h=B.offsetHeight,e=Math.abs(s.ux)*w/2+Math.abs(s.uy)*h/2,
      ta=clamp(s.k*(s.fl||1),-.45,.95),p=ta/(2*e),c=s.ux,n=s.uy,sx=(1+s.k)*(1+ta),sy=1-Math.max(-.05,s.k*.1),a=c*c*sx+n*n*sy,b=c*n*(sx-sy),d=n*n*sx+c*c*sy;
    B.style.transformOrigin=`${(w/2-c*e).toFixed(1)}px ${(h/2-n*e).toFixed(1)}px`;
    B.style.transform=`matrix3d(${a.toFixed(4)},${b.toFixed(4)},0,${(p*c).toFixed(6)},${b.toFixed(4)},${d.toFixed(4)},0,${(p*n).toFixed(6)},0,0,1,0,0,0,0,1)`}
  /* balonun üstündeki noktanın (merkeze göre x,y) ekrandaki gerçek yeri — aynı dönüşüm, tanecikler tam kenardan çıksın */
  function at(q,s,x,y){const e=Math.abs(s.ux)*q.w/2+Math.abs(s.uy)*q.h/2;let X=x,Y=y;if(Math.abs(s.k)>.002){const ta=clamp(s.k*(s.fl||1),-.45,.95),rx=x+s.ux*e,ry=y+s.uy*e,al=rx*s.ux+ry*s.uy,bl=-rx*s.uy+ry*s.ux,W=1+ta/(2*e)*al,a2=al*(1+s.k)*(1+ta)/W,b2=bl*(1-s.k*.1)/W;
      X=-s.ux*e+a2*s.ux-b2*s.uy;Y=-s.uy*e+a2*s.uy+b2*s.ux}const r=(s.dr||0)*Math.PI/180,c=Math.cos(r),n=Math.sin(r);return[q.l+q.w/2+s.x+X*c-Y*n,q.t+q.h/2+s.y+X*n+Y*c]}
  /* ── ışık: her ışığın katkısı (yön·güç·uzaklık) toplanır; balonun ışığa bakan kenarı o renkte parlar. Sadece gözle görülür değişince yazılır (boyama ucuz kalsın) ── */
  const rgb=t=>{const m=/rgba?\(([^)]+)\)/.exec(t||'');if(!m)return null;const a=m[1].split(/[ ,/]+/).map(Number);return a.length>3&&a[3]<.15?null:a.slice(0,3)};
  function look0(q){const key=document.documentElement.className+q.m.className;if(q.b._lk===key)return;q.b._lk=key;const b=q.b,tr=b.style.transition;b.style.transition='none';b.style.boxShadow='';const c=getComputedStyle(b);b._bs=c.boxShadow==='none'?'':c.boxShadow;b._bc=rgb(c.backgroundColor);b._li='';b.offsetWidth;b.style.transition=tr}
  function lightAll(B,I,dt,now){const L=(I?.lum||[]).concat(FL.map(f=>[f.x,f.y,f.c,f.k*(1-f.t/f.T)*(1-f.t/f.T),420]));for(let i=FL.length-1;i>=0;i--)if((FL[i].t+=dt)>FL[i].T)FL.splice(i,1);
    const day=document.documentElement.classList.contains('lk-light');
    for(const q of B){if(q.m.matches('.big,.drw,.del'))continue;const b=q.b;if(!L.length){if(b._li){b._li='';b.style.boxShadow=''}continue}look0(q);let vx=0,vy=0,K=0,cr=0,cg=0,cb=0;const s=ST.get(q.id),cx=q.l+q.w/2+s.x,cy=q.t+q.h/2+s.y;
      for(const l of L){const px=clamp(l[0],q.l,q.l+q.w),py=clamp(l[1],q.t,q.t+q.h),d2=(l[0]-px)**2+(l[1]-py)**2,k=l[3]/(1+d2/(l[4]*l[4])*2.2);if(k<.03)continue;const dx=l[0]-cx,dy=l[1]-cy,d=Math.hypot(dx,dy)||1;vx+=dx/d*k;vy+=dy/d*k;K+=k;cr+=l[2][0]*k;cg+=l[2][1]*k;cb+=l[2][2]*k}
      const m=Math.min(1,Math.hypot(vx,vy)),I0=Math.round(m*16)/16;let key='';if(I0>.04){const a=Math.round(Math.atan2(vy,vx)*12)/12;key=I0+'|'+a+'|'+[cr,cg,cb].map(x=>Math.round(x/K/10)).join();
        if(key!==b._li&&now-(b._lt||0)>80){b._lt=now;b._li=key;const u=Math.cos(a),n=Math.sin(a),f=day?.62:1,C=[cr,cg,cb].map(x=>Math.round(day?x/K*.72:Math.min(255,x/K*.8+51))).join();
          b.style.boxShadow=`${b._bs?b._bs+',':''}inset ${(-u*1.6).toFixed(1)}px ${(-n*1.6).toFixed(1)}px 1px -.3px rgba(${C},${(.85*I0*f).toFixed(2)}),inset ${(-u*12).toFixed(1)}px ${(-n*12).toFixed(1)}px 18px -9px rgba(${C},${(.6*I0*f).toFixed(2)})`}}
      else if(b._li){b._li='';b.style.boxShadow=b._bs||''}}}
  /* dalga cephesi: noktadan hızla yayılır, balona vardığı anda iter (uzaktaki sonra tepki verir) */
  const wave=(x,y,k)=>{WV.push({x,y,k,r:0,v:prof.bob?430:950});if(WV.length>8)WV.shift()};
  function waves(B,dt){for(let i=WV.length-1;i>=0;i--){const w=WV[i],r0=w.r;w.r+=w.v*dt;if(w.r>640){WV.splice(i,1);continue}for(const q of B){const s=ST.get(q.id),dx=q.l+q.w/2-w.x,dy=q.t+q.h/2-w.y,d=Math.hypot(dx,dy)+1;if(d<r0||d>=w.r)continue;const a=1-d/680,f=a*a*430*w.k*(prof.shock||1)/q.M;
        s.vx+=dx/d*f;s.vy+=dy/d*f-(prof.bob?f*.5:0);s.vr+=(dx>0?1:-1)*(1-Math.abs(dx)/d*.5)*f*.022;s.vs+=f*.0009;s.shk=1}}}
  function clear(){for(const bw of document.querySelectorAll('.ch-bw[style*="translate"]')){bw.style.translate=bw.style.rotate=bw.style.scale=''}
    for(const b of document.querySelectorAll('.ch-list .ch-b')){if(b._lk){b.style.boxShadow='';b._lk=b._li=''}}
    for(const b of document.querySelectorAll('.ch-b.bfx')){b.classList.remove('bfx');b.style.transform=b.style.transformOrigin='';b.style.removeProperty('--btx');b.style.removeProperty('--bty')}ST.clear();DROPS.length=PT.length=WV.length=FL.length=0;SNOW.clear();if(oc&&ov)oc.clearRect(0,0,ov.width,ov.height)}
  /* görünen balonlar: [{id,bw,b,r (kendi kaymasından arındırılmış dikdörtgen)}] */
  function bubbles(){const out=[],H=innerHeight;for(const b of document.querySelectorAll('.ch-list .ch-m .ch-bw>.ch-b')){const m=b.closest('.ch-m'),id=m?.dataset.id;if(!id||m._del||b._del||b.style.maskImage||b.style.visibility==='hidden')continue;
      const bw=b.parentElement,s=ST.get(id);let l,t,w=b.offsetWidth,h=b.offsetHeight;
      /* gelgit balonun kendi transform'unu değiştirir → yer, dönüşümden etkilenmeyen offsetParent + offset ile (yoksa ölçüm kendini besler) */
      /* dönüşümlü .ch-bw de offsetParent sayılır → onun üstünden yürü, yoksa kendi kayması yerine eklenir (su/kar çizgisi balondan ayrılıyordu) */
      let op=b.offsetParent,ox=0,oy=0;if(op===bw){ox=bw.offsetLeft;oy=bw.offsetTop;op=bw.offsetParent}if(op&&op.contains(bw)){const R=OPR.get(op)||OPR.set(op,op.getBoundingClientRect()).get(op);l=R.left+op.clientLeft+ox+b.offsetLeft-op.scrollLeft;t=R.top+op.clientTop+oy+b.offsetTop-op.scrollTop}
      else{const r=b.getBoundingClientRect();l=r.left-(s?.x||0);t=r.top-(s?.y||0);if(!s?.k){w=r.width;h=r.height}}
      if(t+h<-40||t>H+40||!w)continue;{const q={id,m,bw,b,l,t,w,h,me:m.classList.contains('me'),M:clamp(Math.sqrt(w*h)/120,.65,2.4)};b._bq=q;b._bt=last;out.push(q)}if(out.length>=60)break}return out}
  const OPR=new Map();
  /* lookfx olayları → dürtü */
  function onEv(t,x,y,k,col){if(!raf)return;if(t==='beat'){BEAT=Math.max(BEAT,k);return}
    if(t==='shock'){wave(x,y,k);return}if(t==='light'){FL.push({x,y,c:col||[255,255,255],k,t:0,T:.9});if(FL.length>6)FL.shift();return}
    if(t==='rain'||t==='land'){for(const [id,s] of ST){const q=s.lb;if(!q||x<q.l||x>q.l+q.w||Math.abs(y-q.t)>8)continue;const side=(x-(q.l+q.w/2))/(q.w/2);
        if(t==='rain'){s.vy+=Math.max(0,1-Math.max(0,s.y)/2.5)*30*k/q.M;s.vr+=side*1.1*k/q.M;s.wet=Math.min(1,s.wet+.035*k);splash(x,q.t+s.y,k);if(prof.rain&&DROPS.length<80&&Math.random()<.24)DROPS.push({id,u:(x-q.l)/q.w,v:0,r:1.1+Math.random()*1.5,vy:0,st:.6+Math.random()*2.6,a:0,mode:0,wb:Math.random()*6})}
        else{s.vy+=34*k/q.M;s.vr+=side*2*k/q.M}break}}}
  /* sıçrama tacı: 2–3 minik damlacık yana ve yukarı */
  function splash(x,y,k){if(PT.length>230||Math.random()>.55)return;for(let i=0;i<2+Math.random()*2;i++)PT.push({m:'w',x,y:y-1,vx:(Math.random()-.5)*130*k,vy:-50-Math.random()*110*k,r:.6+Math.random()*.7,t:0,T:.5,g:620})}
  function overlay(){const L=document.querySelector('.ch-list')?.parentElement;if(!L)return null;if(L!==lw||!ov?.isConnected){ov?.remove();lw=L;ov=document.createElement('canvas');ov.className='bfx-ov';ov.setAttribute('aria-hidden','true');L.append(ov);oc=ov.getContext('2d')}
    const r=L.getBoundingClientRect(),dpr=Math.min(1.5,devicePixelRatio||1),W=Math.round(r.width*dpr),Hh=Math.round(r.height*dpr);if(ov.width!==W||ov.height!==Hh){ov.width=W;ov.height=Hh}oc.setTransform(dpr,0,0,dpr,-r.left*dpr,-r.top*dpr);return r}
  function frame(now){raf=0;if(!enabled()){stop();return}const list=document.querySelector('.ch-list');if(!list||!list.getClientRects().length){stop();return}
    const dt=Math.min(.05,(now-(last||now))/1000)||.016;last=now;const t=now/1000;const nm=sceneName();if(!nm){stop();return}if(nm!==scene){scene=nm;prof=PR[nm]||D;DROPS.length=PT.length=WV.length=FL.length=0;SNOW.clear()}
    const I=window.LookFX?.info?.()||null,he=I&&I.n===nm?I.he:0,P=prof,sel=!!getSelection?.()?.toString(),mon=now-MT<4000;
    /* rüzgâr cephesi soldan sağa ilerler: sağdaki balona aynı esinti sonra gelir */
    const gb=x=>{const T=t-x/520;return Math.sin(T*.27)*.5+Math.sin(T*.71)*.3+.25+Math.max(0,Math.sin(T*1.9))*.18},gust=x=>I?.gu!=null?I.gu*.55+gb(x)*.45*(I.gu<0?-1:1):gb(x),G=I?.g||null;
    OPR.clear();const B=bubbles(),seen=new Set(),LR=list.getBoundingClientRect();BEAT*=Math.pow(.02,dt);for(const q of B)st(q.id);waves(B,dt);
    for(const q of B){const s=st(q.id);seen.add(q.id);s.lb=q;s.bw=q.bw;s.hl=he>.02;const hq=Math.min(1,he*2.5),cx=q.l+q.w/2,cy=q.t+q.h/2;let X=0,Y=0,Rt=0,Sc=1,TX=0,TY=0,TK=0,TUX=s.ux,TUY=s.uy;
      /* çekim SADECE basılı tutunca (2026-12-21d, kullanıcı: “basmadan içe çekilme olmasın; ucu daha fazla uzasın”): g = tutma enerjisi he (0 → hiç çekim yok);
         yakın uç en çok ~95 px uzar (k ≤ 1.3), kayma ≤ 26 px, yazı ≤ 8 px */
      if(P.grav&&I&&he>.004){const g=he,gx=G?G.x:I.fx,gy=G?G.y:I.fy,dx=gx-cx,dy=gy-cy,d=Math.hypot(dx,dy)+1,R0=G?Math.max(190,G.R*.95):Math.max(220,I.fr),
          near=1/(1+(d/R0)**2*1.15),m=Math.min(Math.max(12,d*.3),(9+near*74)*P.grav*g/Math.sqrt(q.M)); /* ters kare: yakındaki çok, uzaktaki az */
        const ux=dx/d,uy=dy/d;q.near=near;q.gd=d;X+=ux*m;Y+=uy*m;
        if(P.swirl){/* diskin döndüğü yönde, disk DÜZLEMİNDE sürüklenme (ekran düzleminde değil) */let tx=-uy,ty=ux;if(G){const c=Math.cos(G.a),n=Math.sin(G.a),px=-ux*c-uy*n,py=(ux*n-uy*c)/G.q;let ax=-py,ay=px*G.q;const L=Math.hypot(ax,ay)||1;ax/=L;ay/=L;tx=ax*c-ay*n;ty=ax*n+ay*c}
          X+=tx*m*P.swirl*.75;Y+=ty*m*P.swirl*.75;Rt+=(tx*uy-ty*ux>0?-1:1)*P.swirl*3.4*near*g}
        /* zirveye yakın, deliğe yakın balon gerilimden titrer */{const j=near*g*g*g*.9;X+=Math.sin(t*41+s.ph*7)*j;Y+=Math.sin(t*47+s.ph*3)*j}
        Sc-=g*.07*near*P.grav;const tm=Math.min(9,m*.3*(P.text||.5));TX+=ux*tm;TY+=uy*tm;
        if(P.tide){const ar=(P.arm||0)*(1-near*.4),cs=Math.cos(ar),sn=Math.sin(ar);TUX=ux*cs-uy*sn;TUY=ux*sn+uy*cs;const e=Math.abs(TUX)*q.w/2+Math.abs(TUY)*q.h/2;
          TK=Math.min(P.tide*(.1+1.05*near)*g,Math.min(1.35,112*g/(2*e+1)))}
        if(P.orbit){const a=Math.atan2(-dy,-dx)+t*.5*P.orbit;X+=Math.cos(a)*5*P.orbit*g;Y+=Math.sin(a)*5*P.orbit*g}}
      /* ışık hızı: balon merkezden sana doğru gelir — dış ucu büyür (tersine huni), gövde titrer */
      if(P.warp&&I){const dx=cx-I.fx,dy=cy-I.fy,d=Math.hypot(dx,dy)+1,m=(2.5+he*18)*P.warp;X+=dx/d*m*.4;Y+=dy/d*m*.4;if(he>.01){TUX=dx/d;TUY=dy/d;/* dış uç ekrandan taşmasın: uzama kalan boşluk kadar, genişleme (huni) ondan bağımsız */const room=Math.max(2,dx>0?LR.right-(q.l+q.w)-6:q.l-LR.left-6);TK=Math.max(.012,Math.min(.2*he,room/q.w));s.fl=-.3*he/TK;const j=he*he*.8;X+=Math.sin(t*53+s.ph*5)*j;Y+=Math.sin(t*59+s.ph)*j}}else s.fl=1;
      /* su: aynı dalga bütün balonların altından sırayla geçer; geniş balon dalgayı ortalar (az oynar, az yatar), eğim dalganın eğimidir */
      if(P.bob){const a=P.bob*(1+he*2.2),k1=.0105,k2=.023,f1=Math.max(.25,Math.sin(q.w*k1/2)/(q.w*k1/2)),f2=Math.max(.1,Math.sin(q.w*k2/2)/(q.w*k2/2)),p1=cx*k1+cy*.004-t*1.25,p2=cx*k2-cy*.006-t*1.9;
        Y+=(Math.sin(p1)*3.6*f1+Math.sin(p2)*1.3*f2)*a;X+=Math.cos(p1)*1.7*f1*a;Rt+=(Math.cos(p1)*3.6*f1*k1+Math.cos(p2)*1.3*f2*k2)*57.3*a*.9*hq}
      /* rüzgâr: balon yazışma kenarından asılı bir tabela gibi — kendi mesajın sağdan, gelen soldan menteşeli; uç titreşimi esintiyle artar */
      if(P.wind){const g=gust(cx)*(1+he*2),lt=1/q.M,r=(g*1.5+Math.sin(t*5.3+cx*.02+s.ph)*.3*Math.abs(g))*P.wind*lt*hq;Rt+=r;Y+=(q.me?-1:1)*Math.sin(r*Math.PI/180)*q.w/2;X+=g*3.6*P.wind*lt+Math.sin(t*2.3+s.ph)*.5*P.wind*lt}
      if(P.heat){Y+=(Math.sin(t*7.3+s.ph*3)*.35+Math.sin(t*11.1+cx*.05)*.25)*P.heat-1.2*P.heat*(1+he);Sc+=Math.sin(t*5+s.ph)*.002*P.heat}
      if(P.rise){Y-=(1.2+Math.sin(t*.9+s.ph)*1.1)*P.rise*(1+he*2)}
      if(P.glitch&&Math.sin(t*3.7+s.ph*9)>.985){X+=(Math.random()-.5)*6*P.glitch}
      if((P.repel||P.magnet)&&mon){const dx=cx-MX,dy=cy-MY,d=Math.hypot(dx,dy)+1,R0=200+Math.max(q.w,q.h)*.5;if(d<R0){const f=(1-d/R0)*(1-d/R0)*(P.repel?7*P.repel:-5*P.magnet)*(1+he*2);X+=dx/d*f;Y+=dy/d*f}}
      if(he&&I?.hx!=null&&!P.grav&&!P.warp){const dx=I.hx-cx,dy=I.hy-cy,d=Math.hypot(dx,dy)+1;if(d<420){const f=(1-d/420)*he*6;X+=dx/d*f;Y+=dy/d*f}}
      Sc+=BEAT*.018;
      /* üstünde fare / metin seçimi: yerine dön (tıklamak, seçmek kolay kalsın) */
      if(sel||HOV===q.bw){X=Y=Rt=TX=TY=TK=0;Sc=1}
      /* yay + sönüm; ağır balon daha yavaş kalkar ve durur. Bırakınca (he düşerken) sönüm azalır: lastik gibi geri teper, bir iki salınır */
      const mm=Math.pow(q.M,.7),rel=P.grav&&he>0&&he<(s.he0||0),K=60/mm,C=(rel?7:11)/Math.sqrt(mm);s.he0=he;s.vx+=((X-s.x)*K-s.vx*C)*dt;s.vy+=((Y-s.y)*K-s.vy*C)*dt;s.vr+=((Rt-s.r)*K-s.vr*C)*dt;s.vs+=((Sc-s.s)*90-s.vs*13)*dt;
      const lim=P.grav?26+58*he:26;s.x=clamp(s.x+s.vx*dt,Math.max(-lim,LR.left+3-q.l),Math.min(lim,LR.right-3-(q.l+q.w)));if(s.x*s.vx>0&&(s.x===LR.left+3-q.l||s.x===LR.right-3-(q.l+q.w)))s.vx*=-.3;s.y=clamp(s.y+s.vy*dt,-lim,lim);s.r=clamp(s.r+s.vr*dt,-6,6);s.s=clamp(s.s+s.vs*dt,.9,1.08);s.tx+=(TX-s.tx)*Math.min(1,dt*5);s.ty+=(TY-s.ty)*Math.min(1,dt*5);
      {const up=s.k<TK,f=Math.min(1,dt*(up?3:9));s.vk+=((TK-s.k)*(up?16:70)-s.vk*(up?8:8.5))*dt;s.k=clamp(s.k+s.vk*dt,-.14,1.4);if(!TK&&Math.abs(s.k)<.004&&Math.abs(s.vk)<.02)s.k=s.vk=0;if(TK<.002)TUX=s.ux,TUY=s.uy;s.wet=Math.max(0,s.wet-dt*.05);let a=s.ux+(TUX-s.ux)*f,b=s.uy+(TUY-s.uy)*f;const L=Math.hypot(a,b)||1;s.ux=a/L;s.uy=b/L}}
    for(const q of B)write(q.bw,ST.get(q.id));
    lightAll(B,I,dt,now);matter(B,I,dt,he,P);
    for(const [id,s] of ST)if(!seen.has(id)){if(s.bw?.isConnected&&s.bw.style.translate){s.bw.style.translate=s.bw.style.rotate=s.bw.style.scale='';const B=s.bw.querySelector(':scope>.ch-b');if(B){B.style.transform=B.style.transformOrigin=''}}ST.delete(id);SNOW.delete(id)}
    deco(dt,t,he,G,I);raf=requestAnimationFrame(frame)}
  /* kopan madde: tutarken deliğe bakan kenardan balonun renginde zerreler ayrılır. Yakın balon daha çok verir. Ateşte alt kenardan kor kalkar, ışık hızında dıştan iz */
  let AC=0;function matter(B,I,dt,he,P){if(he<.18||PT.length>420)return;const cap=innerWidth<=760?.5:1;
    if(P.grav&&P.tide){for(const q of B){if(!q.near||q.m.matches('.big'))continue;let n=q.near*q.near*P.grav*he*he*150*dt*cap;while(n>0){if(Math.random()>n)break;n--;const s=ST.get(q.id),ex=q.w/2,ey=q.h/2,z=Math.min(ex/Math.max(.01,Math.abs(s.ux)),ey/Math.max(.01,Math.abs(s.uy))),w=(Math.random()-.5)*Math.min(q.w,q.h)*.8,
          p=at(q,s,clamp(s.ux*z-s.uy*w,-ex,ex),clamp(s.uy*z+s.ux*w,-ey,ey)),c=q.b._bc||I.acc;PT.push({m:'in',x:p[0],y:p[1],px:p[0],py:p[1],c:c.map(v=>Math.min(255,v*.75+90)),r:.35+Math.random()**2*1.1,t:0,T:5,v:30+Math.random()*40,w0:.8+Math.random()*.5})}}}
    else if(P.warp){for(const q of B)if(Math.random()<he*26*dt*cap){const s=ST.get(q.id),dx=s.ux,dy=s.uy,w=(Math.random()-.5)*q.h,p=at(q,s,clamp(dx*q.w/2-dy*w,-q.w/2,q.w/2),clamp(dy*q.h/2+dx*w,-q.h/2,q.h/2));PT.push({m:'l',x:p[0],y:p[1],vx:dx*(500+Math.random()*500),vy:dy*(500+Math.random()*500),c:I.acc.map(v=>Math.min(255,v*.6+100)),r:1.1,t:0,T:.4,g:0})}}
    else if(P.heat&&I.lum?.[0]){const l=I.lum[0];for(const q of B){const d=Math.hypot(q.l+q.w/2-l[0],q.t+q.h-l[1]),n=he*he*38*dt*cap/(1+(d/l[4])**2*2);if(Math.random()<n){const s=ST.get(q.id),p=at(q,s,(Math.random()-.5)*q.w*.9,q.h/2);PT.push({m:'e',x:p[0],y:p[1],vx:(Math.random()-.5)*26,vy:-24-Math.random()*46,r:.9+Math.random()*1.1,t:0,T:1.3+Math.random(),g:-20})}}}}
  /* taneciklerin hareketi + çizimi */
  function parts(c,dt,t,G,light){c.lineCap='round';for(let i=PT.length-1;i>=0;i--){const p=PT[i];p.t+=dt;if(p.t>p.T){PT.splice(i,1);continue}
      if(p.m==='in'){if(!G){PT.splice(i,1);continue}/* disk eksenlerinde kutupsal: içeri düşerken hızlanır, dönüşü r^-1.5 ile artar, yörünge kürecikten diskin düzlemine yassılır */
        const ca=Math.cos(G.a),sa=Math.sin(G.a);if(p.R==null){const dx=p.x-G.x,dy=p.y-G.y,ex=dx*ca+dy*sa,ey=-dx*sa+dy*ca;p.R=p.R0=Math.hypot(ex,ey);p.th=Math.atan2(ey,ex)}
        p.v+=(26000/(p.R+60)+24)*dt;p.R-=p.v*dt;p.th+=p.w0*Math.min(9,.55*Math.pow(G.R/Math.max(p.R,G.rh),1.5))*dt;const u=clamp(p.R/p.R0,0,1),q=G.q+(1-G.q)*u*u*(3-2*u),ex=Math.cos(p.th)*p.R,ey=Math.sin(p.th)*p.R*q;
        p.px=p.x;p.py=p.y;p.x=G.x+ex*ca-ey*sa;p.y=G.y+ex*sa+ey*ca;if(p.R<G.rh*1.05){window.LookFX?.feed?.(.03);PT.splice(i,1);continue}
        const h=1-clamp((p.R-G.rh)/(p.R0*.75),0,1),col=p.c.map((v,j)=>Math.round(v+([255,196,120][j]-v)*Math.min(1,h*1.5)+(h>.7?(255-[255,196,120][j])*(h-.7)*2.4:0))),a=Math.min(1,p.t*6)*(light?.85:.95);
        c.strokeStyle=`rgba(${col.map(v=>clamp(v,0,255)).join()},${a.toFixed(2)})`;c.lineWidth=p.r*(1-h*.3)*1.6;/* iz boyu hıza göre, kare süresinden bağımsız; uzakta toz, yakında ince çizgi */const L=Math.hypot(p.x-p.px,p.y-p.py)||1,k=Math.min(16,L/dt*(.004+h*.022))/L;c.beginPath();c.moveTo(p.x-(p.x-p.px)*k,p.y-(p.y-p.py)*k);c.lineTo(p.x+.01,p.y);c.stroke();continue}
      p.vy+=(p.g||0)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;const k=1-p.t/p.T;
      if(p.m==='w'){c.fillStyle=light?`rgba(70,100,140,${.6*k})`:`rgba(225,238,255,${.8*k})`;c.beginPath();c.arc(p.x,p.y,p.r,0,6.283);c.fill()}
      else if(p.m==='s'){p.vx+=Math.sin(t*3+i)*14*dt;c.fillStyle=light?`rgba(255,255,255,${k})`:`rgba(245,248,255,${.92*Math.min(1,k*2)})`;if(light){c.shadowColor='rgba(50,70,110,.5)';c.shadowBlur=2}c.beginPath();c.arc(p.x,p.y,p.r,0,6.283);c.fill();c.shadowBlur=0}
      else if(p.m==='l'){c.strokeStyle=`rgba(${p.c.join()},${.8*k})`;c.lineWidth=p.r;c.beginPath();c.moveTo(p.x-p.vx*.035,p.y-p.vy*.035);c.lineTo(p.x,p.y);c.stroke()}
      else{p.vx+=Math.sin(t*4+i)*40*dt;c.fillStyle=`rgba(255,${Math.round(90+130*k)},${Math.round(30+60*k)},${k})`;c.beginPath();c.arc(p.x,p.y,p.r*(.5+k*.5),0,6.283);c.fill()}}}
  /* üst tuval: yağmur boncukları (üst kenarda toplanır, büyür, sonra balonun yüzünden süzülüp alttan damlar) ve kar şapkası */
  function deco(dt,t,he,G,I){const need=prof.rain||prof.snow||DROPS.length||PT.length;if(!need){if(ov&&ov.isConnected){ov.remove();ov=null}return}const r=overlay();if(!r)return;const c=oc;c.clearRect(r.left,r.top,r.width,r.height);
    const light=document.documentElement.classList.contains('lk-light');parts(c,dt,t,G,light);
    /* su filmi: üst kenarda biriken yağmur, balonla birlikte yatar; ince parlak çizgi */
    if(prof.rain)for(const [,s] of ST){const q=s.lb;if(!q||s.wet<.06)continue;const w=q.w-24,h=.4+s.wet*1.3;c.save();c.translate(q.l+q.w/2+s.x,q.t+q.h/2+s.y);c.rotate((s.dr||0)*Math.PI/180);c.beginPath();c.moveTo(-w/2,-q.h/2+.6);for(let i=1;i<=6;i++){const x=-w/2+w*i/6;c.quadraticCurveTo(x-w/12,-q.h/2+.4-h*(.8+.5*Math.sin(t*2.1+i*1.7+s.ph)),x,-q.h/2+.6)}c.closePath();c.fillStyle=light?`rgba(70,105,150,${.35*s.wet+.1})`:`rgba(220,236,255,${.5*s.wet+.12})`;c.fill();c.restore()}
    for(let i=DROPS.length-1;i>=0;i--){const d=DROPS[i],s=ST.get(d.id),q=s?.lb;if(!q){DROPS.splice(i,1);continue}const L=q.l+s.x,T=q.t+s.y;
      d.a=Math.min(1,d.a+dt*4);if(d.mode===0){d.st-=dt;d.r=Math.min(3.2,d.r+dt*.25);if(d.st<0)d.mode=1}
      else if(d.mode===1){d.vy=Math.min(60,d.vy+dt*(20+d.r*14));/* yazının üstünden GEÇMEZ (okunurluk): üst kenar boyunca yakın uca akar, balonun kıvrımından iner, alt köşeden damlar */const e=Math.min(.5,4/q.w),R=d.u>.5;if(d.v<=0&&(R?d.u<1-e:d.u>e))d.u+=(R?1:-1)*(d.vy+18)*1.6*dt*(.6+.4*Math.sin(d.u*q.w*.12+d.wb))/q.w;else{d.u=R?1-e:e;d.v+=d.vy*dt*(.6+.4*Math.sin(d.v*9+d.wb))/q.h}if(d.v>=1){d.mode=2;d.fy=0;d.fv=0;d.x0=L+clamp(d.u*q.w,2,q.w-2);d.y0=T+q.h}}
      else{const y1=d.y0+d.fy;d.fv+=900*dt;d.fy+=d.fv*dt;d.a-=dt*1.1;let hit=0;for(const [,z] of ST){const o=z.lb;if(o&&o!==q&&d.x0>o.l+3&&d.x0<o.l+o.w-3&&y1<=o.t+z.y&&d.y0+d.fy>o.t+z.y){z.vy+=20/o.M;z.wet=Math.min(1,z.wet+.06);splash(d.x0,o.t+z.y,1.2);hit=1;break}}if(hit||d.a<=0||d.fy>260){DROPS.splice(i,1);continue}}
      const cr=Math.min(16,q.h/2),dy=d.v*q.h,cv2=dy<cr?cr-Math.sqrt(Math.max(0,cr*cr-(cr-dy)**2)):0,x=d.mode===2?d.x0:L+clamp(d.u*q.w,2,q.w-2)+(d.u>.5?-cv2:cv2)*(d.u*q.w<cr||d.u*q.w>q.w-cr?1:0),y=d.mode===2?d.y0+d.fy:T+(d.v<=0?-d.r*.55:dy),rr=d.r*(d.mode===1?.9:1);
      if(d.mode===1&&d.v>.05){const tl=Math.min(d.v*q.h,18);const g=c.createLinearGradient(x,y-tl,x,y);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,`rgba(255,255,255,${.16*d.a})`);c.fillStyle=g;c.fillRect(x-rr*.45,y-tl,rr*.9,tl)}
      c.globalAlpha=d.a;c.fillStyle=light?'rgba(60,90,130,.22)':'rgba(220,235,255,.2)';c.beginPath();c.ellipse(x,y,rr,rr*(d.mode===1?1.15:.95),0,0,6.283);c.fill();
      c.strokeStyle=light?'rgba(40,60,90,.35)':'rgba(255,255,255,.45)';c.lineWidth=.8;c.stroke();c.fillStyle='rgba(255,255,255,.85)';c.beginPath();c.arc(x-rr*.35,y-rr*.35,Math.max(.5,rr*.28),0,6.283);c.fill();c.globalAlpha=1}
    if(prof.snow){for(const [id,s] of ST){const q=s.lb;if(!q)continue;let h=SNOW.get(id)||0;h=Math.min(4.5,h+dt*.35*(1+he*4));if(h>1&&(s.shk||HOV===s.bw||Math.abs(s.vy)>60||Math.abs(s.vr)>9)){/* sallanınca topak topak düşer */const n=Math.min(26,Math.round(q.w/11));for(let j=0;j<n&&PT.length<260;j++)PT.push({m:'s',x:q.l+s.x+8+Math.random()*(q.w-16),y:q.t+s.y-1,vx:s.vx*.4+(Math.random()-.5)*50,vy:-10-Math.random()*40,r:.9+Math.random()*h*.5,t:0,T:1.1+Math.random()*.5,g:430});h=0}s.shk=0;SNOW.set(id,h);if(h<.3)continue;
      const L=q.l+s.x+11,W=q.w-22,T=q.t+s.y+1;c.save();c.translate(L+W/2,T);c.rotate((s.dr||0)*Math.PI/180);c.translate(-W/2,0);c.fillStyle=light?'#fff':'rgba(245,248,255,.92)';c.shadowColor=light?'rgba(50,70,110,.45)':'rgba(0,0,0,.18)';c.shadowBlur=light?3:2;c.shadowOffsetY=1;
        c.beginPath();c.moveTo(0,0);const n=Math.max(3,Math.round(W/14));for(let k=0;k<=n;k++){const x=k/n*W,bump=h*(.75+.25*Math.sin(k*2.1+id.length));c.quadraticCurveTo(x-W/n/2,-bump*1.3,x,-bump*.6)}c.lineTo(W,0);c.closePath();c.fill();c.restore()}}}
  function start(){if(raf||!enabled()||!sceneName())return;last=0;if(!offF&&window.LookFX?.on)offF=LookFX.on(onEv);raf=requestAnimationFrame(frame)}
  function stop(){if(raf){cancelAnimationFrame(raf);raf=0}clear();ov?.remove();ov=null}
  /* liste yeniden çizilince (innerHTML) yeni balonlara aynı karede eski kaymayı yaz — yoksa bir kare 0'a zıplar */
  function watchList(){const list=document.querySelector('.ch-list');if(!list||list._bfx)return;list._bfx=1;mo=new MutationObserver(()=>{if(!raf)return;for(const m of list.querySelectorAll('.ch-m[data-id]')){const s=ST.get(m.dataset.id);if(!s)continue;const bw=m.querySelector('.ch-bw');if(bw&&bw!==s.bw){s.bw=bw;write(bw,s)}}});mo.observe(list,{childList:true,subtree:true})}
  setInterval(()=>{if(enabled()&&document.querySelector('.ch-list')){watchList();start()}else if(raf)stop()},600);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  /* look.js boş alan bulucu: balonun duran yeri (salınım/çekim hariç) */
  const rest=b=>{const q=raf&&b._bq;return q&&performance.now()-b._bt<140?{left:q.l,top:q.t,right:q.l+q.w,bottom:q.t+q.h,width:q.w,height:q.h}:null};
  return{start,stop,rest,PR,_pt:()=>PT.length,_s:id=>ST.get(id),_st:()=>({scene,raf:!!raf,n:ST.size,drops:DROPS.length})}})();
window.BubFX=BubFX;
