/* Etkileşimli sohbet balonları (2026-12-21, kullanıcı: “EN BÜYÜK yeniliğimiz interaktif sohbet kutuları: yağmurda damlalar balona çarpsın,
   kara delik yazıları hafifçe kendine çeksin; bunun gibi binlercesini ekle”).
   DURURKEN HAREKETSİZ (2026-12-22c, kullanıcı: “mesajlar titriyor”): bob/wind/heat/rise/glitch ve yağmur/yaprak itmesi SADECE sahneye basılı tutulunca (`hq`); dokunulmayan balon kıpırdamaz.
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
     yağmur   (2026-12-22b) su ince bir ışık çizgisi olur (`wet`), damlalar balonun gerçek kenarından (`rim`: köşe yarıçapları) dolanıp alt kenarda asılı kalır, uzar, kopar;
              alttaki balona da çarpar · kar: her tane konduğu sütunu yükseltir (`SNOW` yükseklik dizisi, `snowOn`), fareyle süpürülür, sarsılınca/ağırlaşınca dökülür (`shed`)
   Boncuk/kar/madde üst tuvalde (`canvas.bfx-ov`, `.ch-lw` içinde, tıklamayı geçirir). LookFX olayları: rain/land/shock/beat (lookfx.js `emit`), durum `LookFX.info()`. */
const BubFX=(()=>{
  const RMQ=matchMedia('(prefers-reduced-motion: reduce)'),LOW=!!window.LookFX?.low; /* LOW: telefon/zayıf cihaz → sahneyle aynı 30 kare/sn, sakin sahnede uyku */
  const RM=()=>RMQ.matches||document.documentElement.dataset.motion==='off';
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  /* sahne → davranışlar (sayılar güç). Listede olmayan sahne `D` alır. */
  const PR={
    /* uzay (2026-12-21c, kullanıcı: “içine çekerken bir ucu kendilerine yakınlaşsın; konsepte uygun olsun”): tide = gelgit uzaması — balonun deliğe/çekirdeğe
       YAKIN ucu ona doğru uzar, uzak ucu yerinde kalır (yan yana daralır); arm = galakside uzama spiral kol yönünde (radyalden saparak dolanır); orbit = gezegen gibi küçük dolanma */
    karadelik:{grav:1.5,swirl:.35,tide:1.5},kuasar:{grav:1.2,swirl:.3,tide:1.2},galaksi:{grav:1,swirl:.6,tide:.85,arm:.6},sarmal:{grav:1,swirl:.75,tide:.85,arm:.75},
    kume:{grav:.8,tide:.5},carpisma:{grav:.75,swirl:.25,tide:.6},yorunge:{grav:.55,swirl:.3,tide:.3,orbit:1},nebula:{grav:.4,bob:.35,tide:.3},kristal:{grav:.45,swirl:.7,tide:.3,arm:.4},
    warp:{warp:1,tide:.5},yagmur:{rain:1,wind:.25},camda:{rain:.7,bob:.12},okyanus:{bob:1.25},denizanasi:{bob:.8,rise:.3},koi:{bob:.7,repel:.4},lav:{bob:.6,heat:.5},akiskan:{bob:.6,repel:.4},
    dalga:{bob:1.1},kabarcik:{bob:.5,rise:1},akis:{bob:.35},aurora:{wind:.3,bob:.25},kuzey:{wind:.35,bob:.25},ipek:{wind:.6},akim:{wind:.5,repel:.3},
    sonbahar:{wind:1.1,land:1},sakura:{wind:.7,land:1},bulut:{wind:.55,bob:.3},kar:{wind:.4,snow:1},ates:{heat:1,rise:.4},havai:{shock:1.2},
    kayan:{bob:.2},yildiz:{bob:.2},izgara:{repel:1},pusula:{magnet:1},zen:{repel:.7},halka:{magnet:.7},kure:{repel:1.3},ag:{repel:.8},bokeh:{bob:.4,repel:.5},
    bocek:{magnet:.6},matrix:{glitch:1},retro:{bob:.25},sehir:{bob:.15},foto:{bob:.2}};
  const D={repel:.5};
  const ST=new Map();let raf=0,last=0,scene='',prof=D,ov=null,oc=null,lw=null,mo=null,offF=null,BEAT=0,MX=-1e4,MY=-1e4,MT=0,HOV=null;
  let SN0=0;const DROPS=[],SNOW=new Map(),PT=[],WV=[],FL=[]; /* PT: üst tuvaldeki tanecikler · WV: yayılan dalga cepheleri · FL: sönen ışıklar (havai fişek) */
  addEventListener('pointermove',e=>{MX=e.clientX;MY=e.clientY;MT=performance.now()},{passive:true});
  document.addEventListener('pointerover',e=>{HOV=e.pointerType==='touch'?null:e.target.closest?.('.ch-bw')||null},{passive:true});
  const sceneName=()=>{const l=document.getElementById('lkbg');if(!l||!l.getClientRects().length)return''; /* arka plan gizliyse (telefonda sade sohbet) balonlar da durur */const m=/\ba-([a-z0-9]+)/.exec(l.className);if(!m)return'';if(m[1]==='fx')return window.LookFX?.info()?.n||'';return m[1]==='yok'?'':m[1]};
  const enabled=()=>!RM()&&!window.tpHafif?.()/* telefonda kare başına hesap yok */&&!document.hidden&&window.Look?.cfg?.bfx!==false&&document.documentElement.classList.contains('lk-anim');
  const st=id=>{let s=ST.get(id);if(!s){s={hq:0,x:0,y:0,vx:0,vy:0,r:0,vr:0,s:1,vs:0,k:0,vk:0,wet:0,ux:0,uy:1,ph:Math.random()*6.28};ST.set(id,s)}return s};
  /* 1 = sadece kayıyor · 2 = basılı: balonun kendisi de uzuyor · 0 = durdu, katman bırakılır (yazı tam keskin) */
  function katman(bw,B,k){if((bw._wc|0)===k||k===1&&bw._wc===2)return;bw._wc=k;bw.style.willChange=k===2?'translate,rotate,scale':k?'translate':'';if(B)B.style.willChange=k===2&&prof.tide?'transform':''}
  function write(bw,s){const B=bw.firstElementChild?.classList?.contains('ch-b')?bw.firstElementChild:bw.querySelector(':scope>.ch-b');
    if(Math.abs(s.x)<.05&&Math.abs(s.y)<.05&&Math.abs(s.r)<.01&&Math.abs(s.s-1)<.0005&&Math.abs(s.k)<.002){if(bw.style.translate){bw.style.translate=bw.style.rotate=bw.style.scale='';if(bw._wc)katman(bw,B,0);if(B)tide(B,s)}return}
    /* KESKİN YAZI (2026-12-22, kullanıcı: “yazılar biraz bulanık”): dururken balon TAM piksele oturur, dönmez, ölçeklenmez. Döndürme/ölçek sadece tutarken
       ya da güçlü darbede (açı >1°) görünür, .3° altına inince bırakılır; aradaki küçük fizik hesapta kalır ama çizilmez */
    const live=s.hl||(s.rv=Math.abs(s.r)>(s.rv?.3:1)||Math.abs(s.s-1)>(s.rv?.006:.03)),D=devicePixelRatio||1,sn=v=>live?v.toFixed(2):(Math.round(v*D)/D).toFixed(3).replace(/\.?0+$/,'');
    /* oynayan balon kendi katmanında: ekran kartı kaydırır/döndürür/uzatır, yazı ve gölge her karede yeniden boyanmaz (2026-12-25 bilgisayarda da: basılı tutunca saniyede 500 parça yeniden boyanıyordu, kasma buydu) */
    katman(bw,B,s.hl?2:1);
    s.dr=live?s.r:0;if(!live&&Math.abs(s.k)<.03)s.k=0;
    {const a=`${sn(s.x)}px ${sn(s.y)}px`;if(bw._t!==a||!bw.style.translate){bw._t=a;bw.style.translate=a}const r=live?`${s.r.toFixed(3)}deg`:'',c=live?s.s.toFixed(4):'';if(bw._r!==r||r){bw._r=r;bw.style.rotate=r}if(bw._c!==c||c){bw._c=c;bw.style.scale=c}}
    if(B)tide(B,s)}
  /* gelgit + huni: uzak uç sabit (transform-origin), yakın uç yönünde (ux,uy) 1+k uzar ve deliğe yaklaştıkça daralır — perspektif bölmesi w = 1+p·(u·r):
     matrix3d'nin 4. satırı. Yakın uçta genişlik ≈ 1/(1+τ); boy yine tam 1+k uzasın diye sx, (1+τ) ile çarpılır. k<0 (bırakınca geri tepme) → hafifçe basılır */
  function tide(B,s){if(Math.abs(s.k)<.002){if(B.style.transform){B.style.transform='';B.style.transformOrigin=''}return}const w=B._bq?B._bq.w:B.offsetWidth,h=B._bq?B._bq.h:B.offsetHeight,e=Math.abs(s.ux)*w/2+Math.abs(s.uy)*h/2,
      ta=clamp(s.k*(s.fl||1),-.45,.95),p=ta/(2*e),c=s.ux,n=s.uy,sx=(1+s.k)*(1+ta),sy=1-Math.max(-.05,s.k*.1),a=c*c*sx+n*n*sy,b=c*n*(sx-sy),d=n*n*sx+c*c*sy;
    B.style.transformOrigin=`${(w/2-c*e).toFixed(1)}px ${(h/2-n*e).toFixed(1)}px`;
    B.style.transform=`matrix3d(${a.toFixed(4)},${b.toFixed(4)},0,${(p*c).toFixed(6)},${b.toFixed(4)},${d.toFixed(4)},0,${(p*n).toFixed(6)},0,0,1,0,0,0,0,1)`}
  /* balonun üstündeki noktanın (merkeze göre x,y) ekrandaki gerçek yeri — aynı dönüşüm, tanecikler tam kenardan çıksın */
  function at(q,s,x,y){const e=Math.abs(s.ux)*q.w/2+Math.abs(s.uy)*q.h/2;let X=x,Y=y;if(Math.abs(s.k)>.002){const ta=clamp(s.k*(s.fl||1),-.45,.95),rx=x+s.ux*e,ry=y+s.uy*e,al=rx*s.ux+ry*s.uy,bl=-rx*s.uy+ry*s.ux,W=1+ta/(2*e)*al,a2=al*(1+s.k)*(1+ta)/W,b2=bl*(1-s.k*.1)/W;
      X=-s.ux*e+a2*s.ux-b2*s.uy;Y=-s.uy*e+a2*s.uy+b2*s.ux}const r=(s.dr||0)*Math.PI/180,c=Math.cos(r),n=Math.sin(r);return[q.l+q.w/2+s.x+X*c-Y*n,q.t+q.h/2+s.y+X*n+Y*c]}
  /* ── ışık: her ışığın katkısı (yön·güç·uzaklık) toplanır; balonun ışığa bakan kenarı o renkte parlar. Sadece gözle görülür değişince yazılır (boyama ucuz kalsın) ── */
  const rgb=t=>{const m=/rgba?\(([^)]+)\)/.exec(t||'');if(!m)return null;const a=m[1].split(/[ ,/]+/).map(Number);return a.length>3&&a[3]<.15?null:a.slice(0,3)};
  /* önce hepsine yaz, sonra hepsini oku (yaz-oku-yaz-oku her balonda bütün sayfayı yeniden dizdiriyordu) */
  function look0(B){const hk=document.documentElement.className,N=[];for(const q of B){const key=hk+q.m.className;if(q.b._lk===key||q.m.matches('.big,.drw,.del'))continue;q.b._lk=key;N.push([q.b,q.b.style.transition]);q.b.style.transition='none';q.b.style.boxShadow=''}if(!N.length)return;
    for(const [b] of N){const c=getComputedStyle(b);b._bs=c.boxShadow==='none'?'':c.boxShadow;b._bc=rgb(c.backgroundColor);b._li=''}N[0][0].offsetWidth;for(const [b,tr] of N)b.style.transition='scale .18s'/* gölge geçişi KAPALI: ışık her değişince .2 sn boyunca her karede balonu baştan boyatıyordu (adımlar zaten 1/16) */}
  let LB0=0; /* basılı tutarken ışık sürekli değişir; her balonun gölgesini her adımda boyatmak yerine sırayla birer birer */
  function lightAll(B,I,dt,now){const L=(I?.lum||[]).concat(FL.map(f=>[f.x,f.y,f.c,f.k*(1-f.t/f.T)*(1-f.t/f.T),420]));for(let i=FL.length-1;i>=0;i--)if((FL[i].t+=dt)>FL[i].T)FL.splice(i,1);
    const day=document.documentElement.classList.contains('lk-light');if(L.length)look0(B);
    for(const q of B){if(q.m.matches('.big,.drw,.del'))continue;const b=q.b;if(!L.length){if(b._li){b._li='';b.style.boxShadow=''}continue}let vx=0,vy=0,K=0,cr=0,cg=0,cb=0;const s=ST.get(q.id),cx=q.l+q.w/2+s.x,cy=q.t+q.h/2+s.y;
      for(const l of L){const px=clamp(l[0],q.l,q.l+q.w),py=clamp(l[1],q.t,q.t+q.h),d2=(l[0]-px)**2+(l[1]-py)**2,k=l[3]/(1+d2/(l[4]*l[4])*2.2);if(k<.03)continue;const dx=l[0]-cx,dy=l[1]-cy,d=Math.hypot(dx,dy)||1;vx+=dx/d*k;vy+=dy/d*k;K+=k;cr+=l[2][0]*k;cg+=l[2][1]*k;cb+=l[2][2]*k}
      const m=Math.min(1,Math.hypot(vx,vy)),I0=Math.round(m*16)/16;let key='';if(I0>.04){const a=Math.round(Math.atan2(vy,vx)*12)/12;key=I0+'|'+a+'|'+[cr,cg,cb].map(x=>Math.round(x/K/10)).join();
        if(key!==b._li&&now-(b._lt||0)>(s.hl?220:80)&&(!s.hl||now-LB0>35)){LB0=now;b._lt=now;b._li=key;const u=Math.cos(a),n=Math.sin(a),f=day?.62:1,C=[cr,cg,cb].map(x=>Math.round(day?x/K*.72:Math.min(255,x/K*.8+51))).join();
          b.style.boxShadow=`${b._bs?b._bs+',':''}inset ${(-u*1.6).toFixed(1)}px ${(-n*1.6).toFixed(1)}px 1px -.3px rgba(${C},${(.85*I0*f).toFixed(2)}),inset ${(-u*12).toFixed(1)}px ${(-n*12).toFixed(1)}px 18px -9px rgba(${C},${(.6*I0*f).toFixed(2)})`}}
      else if(b._li){b._li='';b.style.boxShadow=b._bs||''}}}
  /* dalga cephesi: noktadan hızla yayılır, balona vardığı anda iter (uzaktaki sonra tepki verir) */
  const wave=(x,y,k)=>{WV.push({x,y,k,r:0,v:prof.bob?430:950});if(WV.length>8)WV.shift()};
  function waves(B,dt){for(let i=WV.length-1;i>=0;i--){const w=WV[i],r0=w.r;w.r+=w.v*dt;if(w.r>640){WV.splice(i,1);continue}for(const q of B){const s=ST.get(q.id),dx=q.l+q.w/2-w.x,dy=q.t+q.h/2-w.y,d=Math.hypot(dx,dy)+1;if(d<r0||d>=w.r)continue;const a=1-d/680,f=a*a*430*w.k*(prof.shock||1)/q.M;
        s.vx+=dx/d*f;s.vy+=dy/d*f-(prof.bob?f*.5:0);s.vr+=(dx>0?1:-1)*(1-Math.abs(dx)/d*.5)*f*.022;s.vs+=f*.0009;s.shk=1}}}
  function clear(){for(const bw of document.querySelectorAll('.ch-bw[style*="translate"]')){bw.style.translate=bw.style.rotate=bw.style.scale='';if(bw._wc){bw._wc=0;bw.style.willChange=''}}
    for(const b of document.querySelectorAll('.ch-list .ch-b')){if(b._lk){b.style.boxShadow=b.style.transition='';b._lk=b._li=''}if(b.style.transform||b.style.willChange)b.style.transform=b.style.transformOrigin=b.style.willChange=''}ST.clear();DROPS.length=PT.length=WV.length=FL.length=0;SNOW.clear();if(oc&&ov)oc.clearRect(0,0,ov.width,ov.height)}
  /* görünen balonlar: [{id,bw,b,r (kendi kaymasından arındırılmış dikdörtgen)}] */
  /* yerler listenin İÇİNE göre saklanır (BC); kaydırınca sadece scrollTop eklenir. Yeniden ölçme: liste değişince, resim yüklenince, boyut değişince (BC=null) ya da 0,9 sn'de bir */
  let BC=null,BT=0,BL=null,BH=0; /* BH: liste boyu; değiştiyse yerler de değişmiştir (kar yazının ortasında kalmasın) */
  const FDY=m=>window.DraftFX?.dy?.(m)||0,FALL=()=>!!window.DraftFX?.falling?.(); /* inen satır (draftfx.js fall): yer satırın DURACAĞI yere göre saklanır, o anki kayma her karede eklenir */
  function measure(list,LR){const out=[],sx=list.scrollLeft-LR.left,sy=list.scrollTop-LR.top;for(const b of list.querySelectorAll('.ch-m .ch-bw>.ch-b')){const m=b.closest('.ch-m'),id=m?.dataset.id;if(!id)continue;
      const bw=b.parentElement,s=ST.get(id);let l,t,w=b.offsetWidth,h=b.offsetHeight;
      /* gelgit balonun kendi transform'unu değiştirir → yer, dönüşümden etkilenmeyen offsetParent + offset ile (yoksa ölçüm kendini besler) */
      /* dönüşümlü .ch-bw de offsetParent sayılır → onun üstünden yürü, yoksa kendi kayması yerine eklenir (su/kar çizgisi balondan ayrılıyordu) */
      let op=b.offsetParent,ox=0,oy=0;if(op===bw){ox=bw.offsetLeft;oy=bw.offsetTop;op=bw.offsetParent}if(op&&op.contains(bw)){const R=OPR.get(op)||OPR.set(op,op.getBoundingClientRect()).get(op);l=R.left+op.clientLeft+ox+b.offsetLeft-op.scrollLeft;t=R.top+op.clientTop+oy+b.offsetTop-op.scrollTop}
      else{const r=b.getBoundingClientRect();l=r.left-(s?.x||0);t=r.top-(s?.y||0);if(!s?.k){w=r.width;h=r.height}}
      if(w)t-=FDY(m);if(w)out.push({id,m,bw,b,x:l+sx,y:t+sy,w,h,me:m.classList.contains('me'),M:clamp(Math.sqrt(w*h)/120,.65,2.4)})}return out}
  function bubbles(list,LR,now){const sh=list.scrollHeight;LY=list.scrollTop;LM=Math.max(0,sh-list.clientHeight);if(!BC||BL!==list||sh!==BH||now-BT>(HDN?6e3:900)||BC.some(o=>o.b._del)){OPR.clear();BC=measure(list,LR);BL=list;BT=now;BH=sh}
    const out=[],H=innerHeight,sx=LR.left-list.scrollLeft,sy=LR.top-list.scrollTop;for(const o of BC){const f=FDY(o.m),t=o.y+sy+f,b=o.b;if(t+o.h<-40||t>H+40||b._del||b.style.maskImage||b.style.visibility==='hidden')continue;
      const q={id:o.id,m:o.m,bw:o.bw,b,l:o.x+sx,t,w:o.w,h:o.h,me:o.me,M:o.M,f};b._bq=q;b._bt=last;out.push(q);if(out.length>=60)break}return out}
  const OPR=new Map();let HDN=0; /* basılı: hiçbir şey yer değiştirmez → 120 mesajı yeniden ölçme */
  /* lookfx olayları → dürtü */
  function onEv(t,x,y,k,col){if(!raf)return;if(t!=='rain'&&t!=='snow')wake();if(t==='beat'){BEAT=Math.max(BEAT,k);return}
    if(t==='shock'){wave(x,y,k);return}if(t==='light'){FL.push({x,y,c:col||[255,255,255],k,t:0,T:.9});if(FL.length>6)FL.shift();return}
    if(t==='rain'||t==='land'||t==='snow'){for(const [id,s] of ST){const q=s.lb;if(!q||x<q.l||x>q.l+q.w||Math.abs(y-q.t)>8)continue;const side=(x-(q.l+q.w/2))/(q.w/2);
        if(t==='snow'){snowOn(id,x-q.l-s.x,k);return true}
        if(t==='rain'){s.vy+=Math.max(0,1-Math.max(0,s.y)/2.5)*30*k/q.M*s.hq;s.vr+=side*1.1*k/q.M*s.hq;s.wet=Math.min(1,s.wet+.035*k);splash(x,q.t+s.y,k);if(prof.rain&&DROPS.length<70&&Math.random()<.1)DROPS.push(drop(id,q,x-q.l-s.x))}
        else{s.vy+=34*k/q.M*s.hq;s.vr+=side*2*k/q.M*s.hq}return true}}}
  /* sıçrama: çok kısa (¼ sn) bir taç — birkaç zerre yana-yukarı fırlar (hareket iziyle çizilir), vurduğu yerde ince bir su sisi parlar */
  function splash(x,y,k){if(PT.length>230||Math.random()>.42)return;const n=2+Math.floor(Math.random()*3);for(let i=0;i<n;i++)PT.push({m:'w',x,y:y-1,vx:(Math.random()-.5)*190*k,vy:-(45+Math.random()*120)*k,r:.55+Math.random()*.5,t:0,T:.27,g:950});PT.push({m:'f',x,y,vx:0,vy:0,r:3+Math.random()*4*k,t:0,T:.13})}
  /* ── balonun gerçek kenarı: köşe yarıçapları (sol üst, sağ üst, sağ alt, sol alt); sınıf değişmedikçe yeniden okunmaz ── */
  function rad(q){const key=q.m.className+q.w+'|'+q.h;if(q.b._rk!==key){q.b._rk=key;const c=getComputedStyle(q.b),m=Math.min(q.w,q.h)/2;q.b._rr=[c.borderTopLeftRadius,c.borderTopRightRadius,c.borderBottomRightRadius,c.borderBottomLeftRadius].map(v=>Math.min(m,parseFloat(v)||0))}return q.b._rr}
  /* kenar boyunca yer: p = üst köşenin başladığı noktadan itibaren px (p<0 üst kenar, sonra köşe yayı, yan, alt köşe yayı, alt kenar); R = sağdan mı.
     → [x, y, dışa bakan yön nx, ny] (balonun sol üstüne göre). Damla bu yolu izler: su gerçekten kenardan dolanıp alttan damlar */
  function rim(q,R,p){const r=rad(q),a=R?r[1]:r[0],b=R?r[2]:r[3],A=a*1.5708,Bq=b*1.5708,sd=Math.max(0,q.h-a-b);let x,y,nx,ny;
    if(p<0){x=a-p;y=0;nx=0;ny=-1}else if(p<A){const t=p/a;x=a-Math.sin(t)*a;y=a-Math.cos(t)*a;nx=-Math.sin(t);ny=-Math.cos(t)}else if(p<A+sd){x=0;y=a+p-A;nx=-1;ny=0}
    else if(p<A+sd+Bq){const t=(p-A-sd)/b;x=b-Math.cos(t)*b;y=q.h-b+Math.sin(t)*b;nx=-Math.cos(t);ny=Math.sin(t)}else{x=b+p-A-sd-Bq;y=q.h;nx=0;ny=1}
    return R?[q.w-x,y,-nx,ny]:[x,y,nx,ny]}
  const drop=(id,q,x)=>{const R=x>q.w/2,r=rad(q);return{id,R,p:-Math.max(0,(R?q.w-x:x)-(R?r[1]:r[0])),v:0,r:1+Math.random()*.9,mx:1.8+Math.random()*1.2,st:.5+Math.random()*3,a:0,mode:0,wb:Math.random()*6,e:6+Math.random()*Math.min(46,q.w*.22),hg:0}};
  /* damla görünüşü: çizgi yok — su ışığı ters kırar (üstü koyu, altı parlak hilal) + tek küçük yansıma */
  const BD={};function bead(c,x,y,rx,ry,a,light){const K=light?'l':'d';let s=BD[K];if(!s){s=BD[K]=document.createElement('canvas');s.width=s.height=40;const g=s.getContext('2d');g.beginPath();g.arc(20,20,18,0,6.283);g.clip();
        let f=g.createLinearGradient(0,2,0,38);if(light){f.addColorStop(0,'rgba(40,62,98,.5)');f.addColorStop(.5,'rgba(90,118,160,.22)');f.addColorStop(1,'rgba(255,255,255,.9)')}else{f.addColorStop(0,'rgba(120,144,186,.3)');f.addColorStop(.5,'rgba(150,176,220,.34)');f.addColorStop(1,'rgba(206,224,252,.62)')}g.fillStyle=f;g.fillRect(0,0,40,40);
        f=g.createRadialGradient(20,31,1,20,31,13);f.addColorStop(0,'rgba(255,255,255,.38)');f.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=f;g.fillRect(0,0,40,40);f=g.createRadialGradient(13.5,12,.5,13.5,12,5);f.addColorStop(0,'rgba(255,255,255,1)');f.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=f;g.fillRect(0,0,40,40)}
    c.globalAlpha=a;c.drawImage(s,x-rx,y-ry,rx*2,ry*2);c.globalAlpha=1}
  /* ── kar yığını: balonun üstü 3 px'lik sütunlara bölünür; her düşen tane TAM konduğu yeri yükseltir, dik yerler yana akar (yığılma açısı), köşelere doğru incelir.
     Üstünde başka balon olan yer korunaklıdır, oraya kar birikmez. Fareyle üstünden geçince süpürülür, sarsılınca / ağırlaşınca kopup dökülür. ── */
  const SG=3,noi=(x,s)=>.5+.5*(Math.sin(x*.043+s)*.5+Math.sin(x*.11+s*2.3)*.3+Math.sin(x*.29+s*.7)*.2);
  function snowOf(id,s,q,old){let o=SNOW.get(id);const r=rad(q),x0=r[0]*.3,x1=q.w-r[1]*.3,n=Math.max(4,Math.round((x1-x0)/SG)+1);if(o&&o.n===n&&o.w===q.w)return o;
    const h=new Float32Array(n),cap=new Float32Array(n),bs=new Float32Array(n);for(let i=0;i<n;i++){const x=x0+(x1-x0)*i/(n-1),e=Math.min(x-x0,x1-x)/13,t=Math.min(1,e);cap[i]=Math.sqrt(1-(1-t)*(1-t));const a=x<r[0]?r[0]-x:x>q.w-r[1]?x-(q.w-r[1]):0,R=x<q.w/2?r[0]:r[1];bs[i]=a?R-Math.sqrt(Math.max(0,R*R-a*a)):0;
      h[i]=o?(o.h[Math.min(o.n-1,Math.round(i/(n-1)*(o.n-1)))]):old?(1.8+3.6*noi(x,s.ph*5))*cap[i]:0}
    o={h,cap,bs,n,w:q.w,x0,dx:(x1-x0)/(n-1),d:1,nx:4+Math.random()*9};SNOW.set(id,o);return o}
  function snowOn(id,x,k){const o=SNOW.get(id);if(!o)return;const c=(x-o.x0)/o.dx,m=.34+k*.24;for(let i=Math.max(0,Math.floor(c-2));i<=Math.min(o.n-1,Math.ceil(c+2));i++){const d=(i-c)/1.15,cp=o.cap[i]*8.5;o.h[i]+=m*Math.exp(-d*d)*Math.max(0,1-o.h[i]/(cp+.01))}o.d=1}
  /* [a,b] sütunlarındaki kar kopar: topaklar + ince toz bulutu; keep = kalan oran */
  function shed(q,s,o,a,b,vx,vy,keep=.12){let m=0;for(let i=Math.max(0,a);i<=Math.min(o.n-1,b);i++){const h=o.h[i];if(h<.5)continue;const f=h*(1-keep);o.h[i]=h*keep;m+=f;const x=q.l+s.x+o.x0+i*o.dx,y=q.t+s.y+o.bs[i];let g=f*.55;while(g>0&&PT.length<300){if(Math.random()>g)break;g--;PT.push({m:'s',x:x+(Math.random()-.5)*4,y:y-Math.random()*h,vx:vx+(Math.random()-.5)*46,vy:vy-Math.random()*34,r:.55+Math.random()**2*1.9,t:0,T:.9+Math.random()*.7,g:380,dg:1.1})}
      if(Math.random()<f*.05&&PT.length<320)PT.push({m:'p',x,y:y-h*.5,vx:vx*.5+(Math.random()-.5)*24,vy:4+Math.random()*16,r:7+Math.random()*9,t:0,T:1.1+Math.random()*.5,g:16})}if(m)o.d=1;return m}
  /* KAYDIRMAYA BAĞLI TUVAL (2026-12-23, kullanıcı: “çok hızlı yukarı kaydırınca kar yazının ortasına geliyor”): balonları tarayıcı kendi iş parçacığında kaydırır, tuval ise
     bir iki kare (telefonda 60 ms'ye dek) geriden çiziliyordu. Şimdi tuval de listenin kaydırmasına bağlı (ScrollTimeline: transform −scrollTop) + çizildiği andaki yer (translate +S0)
     → iki çizim arasında kar/su balonla birlikte kayar. Desteklemeyen tarayıcıda hızlı kaydırırken gizlenir. `.bfx-cl` = taşanı kırpan kap */
  let LY=0,LM=0; /* kaydırma yeri ve boyu: kare başında (bubbles), yazmadan önce okunur */
  let ow=null,TA=null,TMX=-1,TLL=null,S0=0;const STL=typeof ScrollTimeline==='function';
  /* Aralık %110'a dek: en alttayken (%100) animasyon “bitti” sayılıp ekran kartından düşüyordu, kar yine geride kalıyordu. Aralığı bilmeyen tarayıcıda (RG 1) düz bağ */
  let RG=1;const kf=m=>[{transform:'translate3d(0,0,0)'},{transform:`translate3d(0,${-m*RG}px,0)`}];
  function tie(m){const l=lw?.querySelector('.ch-list');if(!STL||!ov||!l)return;const mx=m??Math.max(0,l.scrollHeight-l.clientHeight);if(TA&&TLL===l&&TMX===mx)return false;
    if(!TA||TLL!==l){TA?.cancel();RG=1;TA=ov.animate(kf(mx),{timeline:new ScrollTimeline({source:l,axis:'block'}),fill:'both',easing:'linear',rangeStart:'0%',rangeEnd:'110%'});TLL=l;if(String(TA.rangeEnd?.offset||TA.rangeEnd)==='110%')RG=1.1}
    TA.effect.setKeyframes(kf(mx));TMX=mx;return true}
  function dropOv(){TA?.cancel();TA=TLL=null;TMX=-1;ow?.remove();ow=ov=null}
  function stick(){const y=LY;tie(LM);if(STL){if(y!==S0||!ov.style.translate)ov.style.translate=`0 ${TMX>0?y:0}px`}else ov.style.opacity=Math.abs(y-S0)>18?'0':'';S0=y}
  let OR=null; /* üst tuvalin yeri: kare başında (yazmadan önce) ölçülür */
  function overlay(){const L=document.querySelector('.ch-list')?.parentElement;if(!L)return null;if(L!==lw||!ov?.isConnected){dropOv();lw=L;ow=document.createElement('div');ow.className='bfx-cl';ov=document.createElement('canvas');ov.className='bfx-ov';ov.setAttribute('aria-hidden','true');ow.append(ov);L.append(ow);oc=ov.getContext('2d')}stick();
    const r=OR&&OR.L===L?OR.r:L.getBoundingClientRect(),dpr=Math.min(1.25,devicePixelRatio||1),W=Math.round(r.width*dpr),Hh=Math.round(r.height*dpr);if(ov.width!==W||ov.height!==Hh){ov.width=W;ov.height=Hh}oc.setTransform(dpr,0,0,dpr,-r.left*dpr,-r.top*dpr);return r}
  /* kendini ayarlayan hız (yalnız telefon): kareler gecikiyorsa — telefon yetişemiyor, yazıyor/gönderiyorsun — efekt 30'dan 20'ye, 15'e iner; rahatlayınca 3 sn'de geri çıkar. Yazı ve kaydırma hep önce gelir */
  let IV=33,LG=0,IVT=0;const pace=(now,d)=>{LG=LG*.88+(d>IV+13?.12:0);if(LG>.45&&IV<66){IV+=16.7;LG=.1;IVT=now}else if(LG<.12&&IV>34&&now-IVT>3000){IV=Math.max(33,IV-16.7);IVT=now}};
  /* bilgisayar: tutarken kareler gecikiyorsa önce uçan parçalar azalır, yetmezse sahne bir kademe iner (LookFX.zor); rahatlayınca parçalar geri gelir */
  let PTM=220,PG=0,PZ=0;const pcPace=d=>{if(d>120)return;PG=PG*.94+(d>25?.06:0);if(PG>.3){PG=.1;if(PTM>70)PTM=Math.max(70,PTM*.6);else if(performance.now()-PZ>1500){PZ=performance.now();window.LookFX?.zor?.()}}else if(PG<.02&&PTM<220)PTM+=.4};
  let SLP=0,TM=0,SCR=0,SCT=0,SCN='',LT=0,LD=0;const wake=()=>{if(SLP){clearTimeout(SLP);SLP=0;raf=requestAnimationFrame(frame)}};
  function frame(now){raf=0;SLP=0;const tm=TM;TM=0;if(!tm&&last&&now-last<(LOW?29:6.2)&&now>=last&&(!LOW||!FALL())){raf=requestAnimationFrame(frame);return}if(!enabled()){stop();return}const list=document.querySelector('.ch-list');if(!list||!list.getClientRects().length){stop();return}
    if(LOW&&tm&&last)pace(now,now-last);else if(!LOW&&last)pcPace(now-last);const dt=Math.min(LOW?.07:.05,(now-(last||now))/1000)||.016;last=now;const t=now/1000;if(now-SCT>250||!SCN){SCT=now;SCN=sceneName()}const nm=SCN;if(!nm){stop();return}if(nm!==scene){scene=nm;prof=PR[nm]||D;DROPS.length=PT.length=WV.length=FL.length=0;SNOW.clear();SN0=t}
    const I=window.LookFX?.info?.()||null,he=HDN=I&&I.n===nm?I.he:0,P=prof,sel=!!getSelection?.()?.toString(),mon=now-MT<4000;
    /* rüzgâr cephesi soldan sağa ilerler: sağdaki balona aynı esinti sonra gelir */
    const gb=x=>{const T=t-x/520;return Math.sin(T*.27)*.5+Math.sin(T*.71)*.3+.25+Math.max(0,Math.sin(T*1.9))*.18},gust=x=>I?.gu!=null?I.gu*.55+gb(x)*.45*(I.gu<0?-1:1):gb(x),G=I?.g||null;
    const LR=list.getBoundingClientRect(),B=bubbles(list,LR,now),seen=new Set();{const L=list.parentElement;OR=L&&ov&&L===lw?{L,r:L.getBoundingClientRect()}:null}BEAT*=Math.pow(.02,dt);for(const q of B)st(q.id);waves(B,dt);
    for(const q of B){const hq=he>.004?Math.min(1,he*2.5):0,s=st(q.id);seen.add(q.id);s.lb=q;s.bw=q.bw;s.hl=he>.02;s.hq=hq;const cx=q.l+q.w/2,cy=q.t+q.h/2;let X=0,Y=0,Rt=0,Sc=1,TK=0,TUX=s.ux,TUY=s.uy;
      /* çekim SADECE basılı tutunca (2026-12-21d, kullanıcı: “basmadan içe çekilme olmasın; ucu daha fazla uzasın”): g = tutma enerjisi he (0 → hiç çekim yok);
         yakın uç en çok ~95 px uzar (k ≤ 1.3), kayma ≤ 26 px, yazı ≤ 8 px */
      if(P.grav&&I&&he>.004){const g=he,gx=G?G.x:I.fx,gy=G?G.y:I.fy,dx=gx-cx,dy=gy-cy,d=Math.hypot(dx,dy)+1,R0=G?Math.max(190,G.R*.95):Math.max(220,I.fr),
          near=1/(1+(d/R0)**2*1.15),m=Math.min(Math.max(12,d*.3),(9+near*74)*P.grav*g/Math.sqrt(q.M)); /* ters kare: yakındaki çok, uzaktaki az */
        const ux=dx/d,uy=dy/d;q.near=near;q.gd=d;X+=ux*m;Y+=uy*m;
        if(P.swirl){/* diskin döndüğü yönde, disk DÜZLEMİNDE sürüklenme (ekran düzleminde değil) */let tx=-uy,ty=ux;if(G){const c=Math.cos(G.a),n=Math.sin(G.a),px=-ux*c-uy*n,py=(ux*n-uy*c)/G.q;let ax=-py,ay=px*G.q;const L=Math.hypot(ax,ay)||1;ax/=L;ay/=L;tx=ax*c-ay*n;ty=ax*n+ay*c}
          X+=tx*m*P.swirl*.75;Y+=ty*m*P.swirl*.75;Rt+=(tx*uy-ty*ux>0?-1:1)*P.swirl*3.4*near*g}
        /* zirveye yakın, deliğe yakın balon gerilimden titrer */{const j=near*g*g*g*.9;X+=Math.sin(t*41+s.ph*7)*j;Y+=Math.sin(t*47+s.ph*3)*j}
        Sc-=g*.07*near*P.grav;
        if(P.tide){const ar=(P.arm||0)*(1-near*.4),cs=Math.cos(ar),sn=Math.sin(ar);TUX=ux*cs-uy*sn;TUY=ux*sn+uy*cs;const e=Math.abs(TUX)*q.w/2+Math.abs(TUY)*q.h/2;
          TK=Math.min(P.tide*(.1+1.05*near)*g,Math.min(1.35,112*g/(2*e+1)))}
        if(P.orbit){const a=Math.atan2(-dy,-dx)+t*.5*P.orbit;X+=Math.cos(a)*5*P.orbit*g;Y+=Math.sin(a)*5*P.orbit*g}}
      /* ışık hızı: balon merkezden sana doğru gelir — dış ucu büyür (tersine huni), gövde titrer */
      if(P.warp&&I){const dx=cx-I.fx,dy=cy-I.fy,d=Math.hypot(dx,dy)+1,m=(2.5+he*18)*P.warp;X+=dx/d*m*.4;Y+=dy/d*m*.4;if(he>.01){TUX=dx/d;TUY=dy/d;/* dış uç ekrandan taşmasın: uzama kalan boşluk kadar, genişleme (huni) ondan bağımsız */const room=Math.max(2,dx>0?LR.right-(q.l+q.w)-6:q.l-LR.left-6);TK=Math.max(.012,Math.min(.2*he,room/q.w));s.fl=-.3*he/TK;const j=he*he*.8;X+=Math.sin(t*53+s.ph*5)*j;Y+=Math.sin(t*59+s.ph)*j}}else s.fl=1;
      /* su: aynı dalga bütün balonların altından sırayla geçer; geniş balon dalgayı ortalar (az oynar, az yatar), eğim dalganın eğimidir */
      /* TİTREME YOK (2026-12-22, kullanıcı: “mesajlar niye titriyor, geri ileri”): su, rüzgâr, sıcak hava, kabarcık ve matrix kayması SADECE sahneye basılı tutunca
         (hq). Dururken 1-2 px'lik salınım tam piksele yuvarlanınca balon geri-ileri zıplıyordu. Kendi haline bırakılan balon kıpırdamaz. */
      if(P.bob&&hq>0){const a=P.bob*(1+he*2.2)*hq,k1=.0105,k2=.023,f1=Math.max(.25,Math.sin(q.w*k1/2)/(q.w*k1/2)),f2=Math.max(.1,Math.sin(q.w*k2/2)/(q.w*k2/2)),p1=cx*k1+cy*.004-t*1.25,p2=cx*k2-cy*.006-t*1.9;
        Y+=(Math.sin(p1)*3.6*f1+Math.sin(p2)*1.3*f2)*a;X+=Math.cos(p1)*1.7*f1*a;Rt+=(Math.cos(p1)*3.6*f1*k1+Math.cos(p2)*1.3*f2*k2)*57.3*a*.9*hq}
      /* rüzgâr: balon yazışma kenarından asılı bir tabela gibi — kendi mesajın sağdan, gelen soldan menteşeli; uç titreşimi esintiyle artar */
      if(P.wind&&hq>0){const g=gust(cx)*(1+he*2)*hq,lt=1/q.M,r=(g*1.5+Math.sin(t*5.3+cx*.02+s.ph)*.3*Math.abs(g))*P.wind*lt*hq;Rt+=r;Y+=(q.me?-1:1)*Math.sin(r*Math.PI/180)*q.w/2;X+=g*3.6*P.wind*lt+Math.sin(t*2.3+s.ph)*.5*P.wind*lt*hq}
      if(P.heat&&hq>0){Y+=((Math.sin(t*7.3+s.ph*3)*.35+Math.sin(t*11.1+cx*.05)*.25)*P.heat-1.2*P.heat*(1+he))*hq;Sc+=Math.sin(t*5+s.ph)*.002*P.heat*hq}
      if(P.rise){Y-=(1.2+Math.sin(t*.9+s.ph)*1.1)*P.rise*(1+he*2)*hq}
      if(P.glitch&&hq>0&&Math.sin(t*3.7+s.ph*9)>.985){X+=(Math.random()-.5)*6*P.glitch}
      if((P.repel||P.magnet)&&mon){const dx=cx-MX,dy=cy-MY,d=Math.hypot(dx,dy)+1,R0=200+Math.max(q.w,q.h)*.5;if(d<R0){const f=(1-d/R0)*(1-d/R0)*(P.repel?7*P.repel:-5*P.magnet)*(1+he*2);X+=dx/d*f;Y+=dy/d*f}}
      if(he&&I?.hx!=null&&!P.grav&&!P.warp){const dx=I.hx-cx,dy=I.hy-cy,d=Math.hypot(dx,dy)+1;if(d<420){const f=(1-d/420)*he*6;X+=dx/d*f;Y+=dy/d*f}}
      Sc+=BEAT*.018;
      /* üstünde fare / metin seçimi: yerine dön (tıklamak, seçmek kolay kalsın) */
      if(sel||HOV===q.bw){X=Y=Rt=TK=0;Sc=1}
      /* yay + sönüm; ağır balon daha yavaş kalkar ve durur. Bırakınca (he düşerken) sönüm azalır: lastik gibi geri teper, bir iki salınır */
      const mm=Math.pow(q.M,.7),rel=P.grav&&he>0&&he<(s.he0||0),K=60/mm,C=(rel?7:11)/Math.sqrt(mm);s.he0=he;s.vx+=((X-s.x)*K-s.vx*C)*dt;s.vy+=((Y-s.y)*K-s.vy*C)*dt;s.vr+=((Rt-s.r)*K-s.vr*C)*dt;s.vs+=((Sc-s.s)*90-s.vs*13)*dt;
      const lim=P.grav?26+58*he:26;s.x=clamp(s.x+s.vx*dt,Math.max(-lim,LR.left+3-q.l),Math.min(lim,LR.right-3-(q.l+q.w)));if(s.x*s.vx>0&&(s.x===LR.left+3-q.l||s.x===LR.right-3-(q.l+q.w)))s.vx*=-.3;s.y=clamp(s.y+s.vy*dt,-lim,lim);s.r=clamp(s.r+s.vr*dt,-6,6);s.s=clamp(s.s+s.vs*dt,.9,1.08);
      {const up=s.k<TK,f=Math.min(1,dt*(up?3:9));s.vk+=((TK-s.k)*(up?16:70)-s.vk*(up?8:8.5))*dt;s.k=clamp(s.k+s.vk*dt,-.14,1.4);if(!TK&&Math.abs(s.k)<.004&&Math.abs(s.vk)<.02)s.k=s.vk=0;if(TK<.002)TUX=s.ux,TUY=s.uy;s.wet=Math.max(0,s.wet-dt*.05);let a=s.ux+(TUX-s.ux)*f,b=s.uy+(TUY-s.uy)*f;const L=Math.hypot(a,b)||1;s.ux=a/L;s.uy=b/L}}
    for(const q of B)write(q.bw,ST.get(q.id));
    LD+=dt;if(!LOW||now-LT>95){LT=now;lightAll(B,I,LD,now);LD=0}matter(B,I,dt,he,P);
    for(const [id,s] of ST)if(!seen.has(id)){if(s.bw?.isConnected&&s.bw.style.translate){s.bw.style.translate=s.bw.style.rotate=s.bw.style.scale='';if(s.bw._wc){s.bw._wc=0;s.bw.style.willChange=''}const B=s.bw.querySelector(':scope>.ch-b');if(B){B.style.transform=B.style.transformOrigin=B.style.willChange=''}}ST.delete(id);SNOW.delete(id)}
    deco(dt,t,he,G,I);
    /* sakin sahne (galaksi, kara delik…): basılı tutma, dalga, parça yok ve balonlar durduysa her karede hesap yapma — saniyede 7 kez bak, dokununca/olayda hemen uyan */
    let calm=he<.004&&BEAT<.01&&!WV.length&&!FL.length&&!PT.length&&!DROPS.length&&now>SCR&&!FALL()&&!((P.repel||P.magnet)&&mon);
    if(calm)for(const q of B){const s=ST.get(q.id);if(Math.abs(s.vx)>.4||Math.abs(s.vy)>.4||Math.abs(s.vr)>.2||Math.abs(s.vs)>.004||Math.abs(s.vk)>.01){calm=false;break}}
    if(calm){raf=-1;SLP=setTimeout(()=>frame(performance.now()),140)}else if(LOW&&!FALL()){raf=-1;SLP=setTimeout(()=>{SLP=0;TM=1;raf=requestAnimationFrame(frame)},Math.max(4,IV-6-(performance.now()-now)))} /* boş kare istemek bile tarayıcıya sayfayı baştan toplatıyor; telefonda ancak sıradaki kare gelince iste */
    else raf=requestAnimationFrame(frame)}
  addEventListener('pointerdown',()=>wake(),{passive:true,capture:true});
  /* kaydırırken ve liste değişince kar tepesi / su çizgisi balonla birlikte gitsin: uykudan kalk */
  document.addEventListener('scroll',e=>{if(raf&&e.target?.classList?.contains('ch-list')){SCR=performance.now()+220;wake()}},{passive:true,capture:true});
  /* kopan madde: tutarken deliğe bakan kenardan balonun renginde zerreler ayrılır. Yakın balon daha çok verir. Ateşte alt kenardan kor kalkar, ışık hızında dıştan iz */
  let AC=0;function matter(B,I,dt,he,P){if(he<.18||PT.length>(LOW?420:PTM))return;const cap=innerWidth<=760?.5:LOW?1:.7*PTM/220;
    if(P.grav&&P.tide){for(const q of B){if(!q.near||q.m.matches('.big'))continue;let n=q.near*q.near*P.grav*he*he*150*dt*cap;while(n>0){if(Math.random()>n)break;n--;const s=ST.get(q.id),ex=q.w/2,ey=q.h/2,z=Math.min(ex/Math.max(.01,Math.abs(s.ux)),ey/Math.max(.01,Math.abs(s.uy))),w=(Math.random()-.5)*Math.min(q.w,q.h)*.8,
          p=at(q,s,clamp(s.ux*z-s.uy*w,-ex,ex),clamp(s.uy*z+s.ux*w,-ey,ey)),c=q.b._bc||I.acc;PT.push({m:'in',x:p[0],y:p[1],px:p[0],py:p[1],c:c.map(v=>Math.min(255,v*.75+90)),r:.35+Math.random()**2*1.1,t:0,T:5,v:30+Math.random()*40,w0:.8+Math.random()*.5})}}}
    else if(P.warp){for(const q of B)if(Math.random()<he*26*dt*cap){const s=ST.get(q.id),dx=s.ux,dy=s.uy,w=(Math.random()-.5)*q.h,p=at(q,s,clamp(dx*q.w/2-dy*w,-q.w/2,q.w/2),clamp(dy*q.h/2+dx*w,-q.h/2,q.h/2));PT.push({m:'l',x:p[0],y:p[1],vx:dx*(500+Math.random()*500),vy:dy*(500+Math.random()*500),c:I.acc.map(v=>Math.min(255,v*.6+100)),r:1.1,t:0,T:.4,g:0})}}
    else if(P.heat&&I.lum?.[0]){const l=I.lum[0];for(const q of B){const d=Math.hypot(q.l+q.w/2-l[0],q.t+q.h-l[1]),n=he*he*38*dt*cap/(1+(d/l[4])**2*2);if(Math.random()<n){const s=ST.get(q.id),p=at(q,s,(Math.random()-.5)*q.w*.9,q.h/2);PT.push({m:'e',x:p[0],y:p[1],vx:(Math.random()-.5)*26,vy:-24-Math.random()*46,r:.9+Math.random()*1.1,t:0,T:1.3+Math.random(),g:-20})}}}}
  /* taneciklerin hareketi + çizimi */
  const PF={};function puff(light){const K=light?'l':'d';if(PF[K])return PF[K];const v=PF[K]=document.createElement('canvas');v.width=v.height=32;const c=v.getContext('2d'),g=c.createRadialGradient(16,16,0,16,16,16),k=light?'255,255,255':'226,236,255';g.addColorStop(0,`rgba(${k},.8)`);g.addColorStop(.5,`rgba(${k},.3)`);g.addColorStop(1,`rgba(${k},0)`);c.fillStyle=g;c.fillRect(0,0,32,32);return v}
  function parts(c,dt,t,G,light){c.lineCap=LOW?'round':'butt';for(let i=PT.length-1;i>=0;i--){const p=PT[i];p.t+=dt;if(p.t>p.T){PT.splice(i,1);continue}
      if(p.m==='in'){if(!G){PT.splice(i,1);continue}/* disk eksenlerinde kutupsal: içeri düşerken hızlanır, dönüşü r^-1.5 ile artar, yörünge kürecikten diskin düzlemine yassılır */
        const ca=Math.cos(G.a),sa=Math.sin(G.a);if(p.R==null){const dx=p.x-G.x,dy=p.y-G.y,ex=dx*ca+dy*sa,ey=-dx*sa+dy*ca;p.R=p.R0=Math.hypot(ex,ey);p.th=Math.atan2(ey,ex)}
        p.v+=(26000/(p.R+60)+24)*dt;p.R-=p.v*dt;p.th+=p.w0*Math.min(9,.55*Math.pow(G.R/Math.max(p.R,G.rh),1.5))*dt;const u=clamp(p.R/p.R0,0,1),q=G.q+(1-G.q)*u*u*(3-2*u),ex=Math.cos(p.th)*p.R,ey=Math.sin(p.th)*p.R*q;
        p.px=p.x;p.py=p.y;p.x=G.x+ex*ca-ey*sa;p.y=G.y+ex*sa+ey*ca;if(p.R<G.rh*1.05){window.LookFX?.feed?.(.03);PT.splice(i,1);continue}
        const h=1-clamp((p.R-G.rh)/(p.R0*.75),0,1),col=p.c.map((v,j)=>Math.round(v+([255,196,120][j]-v)*Math.min(1,h*1.5)+(h>.7?(255-[255,196,120][j])*(h-.7)*2.4:0))),a=Math.min(1,p.t*6)*(light?.85:.95);
        c.strokeStyle=`rgba(${col.map(v=>clamp(v,0,255)).join()},${a.toFixed(2)})`;c.lineWidth=p.r*(1-h*.3)*1.6;/* iz boyu hıza göre, kare süresinden bağımsız; uzakta toz, yakında ince çizgi */const L=Math.hypot(p.x-p.px,p.y-p.py)||1,k=Math.min(16,L/dt*(.004+h*.022))/L;c.beginPath();c.moveTo(p.x-(p.x-p.px)*k,p.y-(p.y-p.py)*k);c.lineTo(p.x+.01,p.y);c.stroke();continue}
      p.vy+=(p.g||0)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;const k=1-p.t/p.T;
      if(p.m==='w'){c.strokeStyle=light?`rgba(74,100,140,${.5*k})`:`rgba(218,232,255,${.6*k})`;c.lineWidth=p.r*1.5;c.beginPath();c.moveTo(p.x-p.vx*.013,p.y-p.vy*.013);c.lineTo(p.x,p.y);c.stroke()}
      else if(p.m==='f'||p.m==='p'){const u=1-k,q=p.m==='f',r=p.r*(.5+u*(q?.9:1.5));c.globalAlpha=q?.4*k:.3*k*Math.min(1,u*8);c.drawImage(puff(light),p.x-r,p.y-r*(q?.5:.8),r*2,r*(q?.9:1.6));c.globalAlpha=1}
      else if(p.m==='s'){if(p.dg){const f=Math.exp(-p.dg*dt);p.vx*=f;p.vy*=Math.exp(-p.dg*.9*dt)}p.vx+=Math.sin(t*3+i)*14*dt;c.fillStyle=light?`rgba(255,255,255,${k})`:`rgba(245,248,255,${.92*Math.min(1,k*2)})`;if(light){c.shadowColor='rgba(50,70,110,.5)';c.shadowBlur=2}c.beginPath();c.arc(p.x,p.y,p.r,0,6.283);c.fill();c.shadowBlur=0}
      else if(p.m==='l'){c.strokeStyle=`rgba(${p.c.join()},${.8*k})`;c.lineWidth=p.r;c.beginPath();c.moveTo(p.x-p.vx*.035,p.y-p.vy*.035);c.lineTo(p.x,p.y);c.stroke()}
      else{p.vx+=Math.sin(t*4+i)*40*dt;c.fillStyle=`rgba(255,${Math.round(90+130*k)},${Math.round(30+60*k)},${k})`;c.beginPath();c.arc(p.x,p.y,p.r*(.5+k*.5),0,6.283);c.fill()}}}
  /* üst tuval: yağmur boncukları (üst kenarda toplanır, büyür, sonra balonun yüzünden süzülüp alttan damlar) ve kar şapkası */
  let DS='',DT=0,DA=0;
  function deco(dt,t,he,G,I){const need=prof.rain||prof.snow||DROPS.length||PT.length;if(!need){if(ov)dropOv();return}
    /* karlı sahnede (telefon) balonlar yerinde duruyorsa ve uçan parça yoksa yığını her karede baştan çizme: yer değişince ya da 0,18 sn'de bir */
    if(LOW&&prof.snow&&!PT.length&&!DROPS.length&&ov?.isConnected){let g='';const R=devicePixelRatio||1;for(const [id,s] of ST){const q=s.lb;if(q)g+=id+Math.round(q.l)+','+Math.round(q.t)+','+Math.round(s.x*R)+','+Math.round(s.y*R)+(s.shk?'!':'')+';'}DA+=dt;if(g===DS&&t-DT<.18)return;DS=g;dt=DA;DA=0;DT=t}else DA=0;
    const r=overlay();if(!r)return;const c=oc;c.clearRect(r.left,r.top,r.width,r.height);
    const light=document.documentElement.classList.contains('lk-light');parts(c,dt,t,G,light);
    const fr=q=>q.m.matches('.big,.drw,.del')?0:1;
    /* su filmi: ıslanan üst kenar ince bir ışık çizgisi olur; ışık suyun üstünde gezinir (kalınlığı dalgalı), köşelerden aşağı söner */
    if(prof.rain)for(const [,s] of ST){const q=s.lb;if(!q||s.wet<.05||!fr(q))continue;const r=rad(q);c.save();c.translate(q.l+q.w/2+s.x,q.t+q.h/2+s.y);c.rotate((s.dr||0)*Math.PI/180);c.translate(-q.w/2,-q.h/2);
      const g=c.createLinearGradient(0,0,q.w,0),n=9,K=light?'255,255,255':'214,230,255';for(let i=0;i<=n;i++){const u=i/n,z=Math.max(0,Math.sin(u*q.w*.021+t*.55+s.ph)*.6+Math.sin(u*q.w*.047-t*.9+s.ph*3)*.4),e=Math.min(1,Math.min(u,1-u)*7+.25);g.addColorStop(u,`rgba(${K},${(s.wet*e*(light?.35+z*.6:.13+z*.62)).toFixed(3)})`)}
      c.strokeStyle=g;c.lineWidth=.8+s.wet*.7;c.beginPath();c.arc(r[0],r[0]+.3,r[0],3.5,4.712);c.lineTo(q.w-r[1],.3);c.arc(q.w-r[1],r[1]+.3,r[1],4.712,5.92);c.stroke();c.restore()}
    /* damlalar: 0 üstte bekler ve büyür → 1 kenardan dolanıp iner (eğim arttıkça hızlanır) → 2 alt kenarda asılı kalıp uzar → 3 kopar, düşer */
    for(let i=DROPS.length-1;i>=0;i--){const d=DROPS[i],s=ST.get(d.id),q=s?.lb;if(!q||!fr(q)){DROPS.splice(i,1);continue}d.a=Math.min(1,d.a+dt*3);
      if(d.mode===3){const y0=d.y;d.fv+=1150*dt;d.y+=d.fv*dt;d.x+=(I?.gu||0)*-14*dt;let hit=0;for(const [,z] of ST){const o=z.lb;if(o&&o!==q&&d.x>o.l+3&&d.x<o.l+o.w-3&&y0<=o.t+z.y&&d.y>=o.t+z.y){z.vy+=20/o.M;z.wet=Math.min(1,z.wet+.06);splash(d.x,o.t+z.y,.9);hit=1;break}}if(hit||d.y>r.bottom||d.y-d.y0>520){DROPS.splice(i,1);continue}
        const L=Math.min(26,d.fv*.021);if(L<5)bead(c,d.x,d.y,d.r*.92,d.r*(1.15+L*.05),1,light);else{const g=c.createLinearGradient(0,d.y-L,0,d.y);g.addColorStop(0,light?'rgba(90,116,156,0)':'rgba(214,230,255,0)');g.addColorStop(1,light?'rgba(90,116,156,.55)':'rgba(214,230,255,.62)');c.strokeStyle=g;c.lineWidth=d.r*.95;c.beginPath();c.moveTo(d.x,d.y-L);c.lineTo(d.x,d.y);c.stroke()}continue}
      const R=rad(q),br=d.R?R[2]:R[3],ar=d.R?R[1]:R[0],end=(ar+br)*1.5708+Math.max(0,q.h-ar-br)+d.e;
      if(d.mode===0){d.st-=dt*(1+he*2);d.r=Math.min(d.mx,d.r+dt*(.12+s.wet*.3));if(d.st<0)d.mode=1}
      else if(d.mode===1){const k=rim(q,d.R,d.p),sl=d.p<0?.16:k[3]>.5?Math.max(.12,1-k[3]):Math.max(.16,Math.abs(k[2])),tv=(8+sl*(26+d.r*26))*(.55+.45*Math.sin(d.p*.21+d.wb))*(1+he);d.v+=(Math.max(3,tv)-d.v)*Math.min(1,dt*6);d.p+=d.v*dt;/* yolda duran damlayı yutar */for(const z of DROPS)if(z!==d&&z.id===d.id&&z.mode===0&&z.R===d.R&&Math.abs(z.p-d.p)<d.r+z.r){d.r=Math.min(2.9,Math.cbrt(d.r**3+z.r**3));z.id=null}if(d.p>=end){d.p=end;d.mode=2}}
      else{d.hg+=dt*(.55+s.wet*.8+he*2);d.r=Math.min(2.7,d.r+dt*.35)}
      const k=rim(q,d.R,Math.min(d.p,end)),a=(s.dr||0)*Math.PI/180,cx=q.w/2,cy=q.h/2,X=k[0]-cx,Y=k[1]-cy,x=q.l+cx+s.x+X*Math.cos(a)-Y*Math.sin(a),y=q.t+cy+s.y+X*Math.sin(a)+Y*Math.cos(a);
      if(d.mode===2){const g=Math.min(1,d.hg),e=g*g;if(d.hg>=1){d.mode=3;d.x=x;d.y=d.y0=y+d.r*1.7;d.fv=20;s.vy-=6/q.M;continue}bead(c,x,y+d.r*(.45+e*1.05),d.r*(1.05-e*.16),d.r*(.95+e*.7),d.a,light)}
      else{const ho=Math.abs(k[3]);/* yatay kenarda basık kubbe, dikey kenarda aşağı sarkan damla */bead(c,x+k[2]*d.r*.42,y+k[3]*d.r*.4,d.r*(.8+ho*.4),d.r*(1.2-ho*.35),d.a,light)}}
    if(prof.snow){const old=t-SN0<2.5,LB=[...ST.values()].map(s=>s.lb).filter(Boolean),last=LB.reduce((m,q)=>q.t>m?q.t:m,-1e9);
      for(const [id,s] of ST){const q=s.lb;if(!q||!fr(q))continue;const o=snowOf(id,s,q,old||q.t<last);
        /* korunaklı yer: hemen üstünde başka balon varsa kar oraya düşemez */
        if((o.ck=(o.ck||0)-dt)<0){o.ck=.7;for(const z of LB)if(z!==q&&z.t<q.t&&q.t-(z.t+z.h)<16){const a=Math.floor((z.l-q.l-o.x0)/o.dx)-1,b=Math.ceil((z.l+z.w-q.l-o.x0)/o.dx)+1;for(let i=Math.max(0,a);i<=Math.min(o.n-1,b);i++){const g=Math.max(0,1.5-Math.min(a>0?i-a:9,b<o.n-1?b-i:9)*.6);if(o.h[i]>g){o.h[i]=g;o.d=1}}}}
        const vx=(I?.gu||0)*60;
        if(s.shk||Math.abs(s.vy)>70||Math.abs(s.vr)>10){for(let i=0;i<o.n;i+=4)if(Math.random()<.75)shed(q,s,o,i,i+3,s.vx*.5+vx*.3,-14)}s.shk=0;
        /* fare yığının içinden geçerken süpürür */
        if(MT&&performance.now()-MT<120&&MY>q.t+s.y-13&&MY<q.t+s.y+9&&MX>q.l-6&&MX<q.l+q.w+6){const i=Math.round((MX-q.l-s.x-o.x0)/o.dx),m=clamp((MX-(o.mx??MX))/.03,-160,160);shed(q,s,o,i-4,i+4,m*.5,-26,.06)}o.mx=MX;
        /* ağırlaşan yığından ara sıra bir parça kayar; tipide rüzgâr üstünü tozutur */
        if((o.nx-=dt)<0){o.nx=7+Math.random()*16;let bi=0;for(let i=0;i<o.n;i++)if(o.h[i]>o.h[bi])bi=i;if(o.h[bi]>6.2){const w=5+Math.floor(Math.random()*8);shed(q,s,o,bi-w,bi+w,vx*.2,-4,.3)}}
        if(he>.25&&Math.random()<he*dt*q.w*.16&&PT.length<260){const i=Math.floor(Math.random()*o.n);if(o.h[i]>1.2){o.h[i]-=.3;o.d=1;PT.push({m:'s',x:q.l+s.x+o.x0+i*o.dx,y:q.t+s.y+o.bs[i]-o.h[i],vx:vx*2.2+60,vy:-20-Math.random()*40,r:.5+Math.random()*.8,t:0,T:.8,g:120})}}
        if(o.d){o.d=0;for(let k=0;k<2;k++)for(let i=1;i<o.n;i++){const a=o.h[i-1]-o.bs[i-1],b=o.h[i]-o.bs[i],df=a-b,m=Math.abs(df)-1.25;if(m>0){const v=Math.min(m*.35,(df>0?o.h[i-1]:o.h[i])*.5)*Math.sign(df);o.h[i-1]-=v;o.h[i]+=v;o.d=1}}for(let i=0;i<o.n;i++){const m=o.cap[i]*8.5;if(o.h[i]>m)o.h[i]=m}}
        let top=0;for(let i=0;i<o.n;i++)if(o.h[i]>top)top=o.h[i];if(top<.35)continue;
        c.save();c.translate(q.l+q.w/2+s.x,q.t+q.h/2+s.y);c.rotate((s.dr||0)*Math.PI/180);c.translate(-q.w/2+o.x0,-q.h/2);
        const Y=i=>o.bs[i]-o.h[i],pt=()=>{c.moveTo(0,Y(0));for(let i=1;i<o.n;i++){const x=(i-.5)*o.dx;c.quadraticCurveTo((i-1)*o.dx,Y(i-1),x,(Y(i-1)+Y(i))/2)}c.lineTo((o.n-1)*o.dx,Y(o.n-1))};
        /* temas gölgesi: yığın balonun üstünde oturuyor */
        c.beginPath();for(let i=0;i<o.n;i++){const x=i*o.dx,y=o.bs[i]+1.6;if(o.h[i]>.6&&i)c.lineTo(x,y);else c.moveTo(x,y)}c.strokeStyle=light?'rgba(60,84,126,.1)':'rgba(0,0,0,.3)';c.lineWidth=1.6;c.stroke();
        const g=c.createLinearGradient(0,-top,0,2.4);if(light){g.addColorStop(0,'#fff');g.addColorStop(.55,'#f1f6fd');g.addColorStop(1,'#bccde4')}else{g.addColorStop(0,'#f2f6ff');g.addColorStop(.45,'#d9e4f8');g.addColorStop(1,'#8ea3c9')}
        c.beginPath();pt();for(let i=o.n-1;i>=0;i--)c.lineTo(i*o.dx,o.bs[i]+Math.min(1,o.h[i]*.5));c.closePath();c.fillStyle=g;c.fill();
        /* tüylü üst kenar + tek tük parlayan kristal */
        c.beginPath();for(let i=1;i<o.n;i++)if(o.h[i]>.9&&o.h[i-1]>.9){c.moveTo((i-1)*o.dx,Y(i-1));c.lineTo(i*o.dx,Y(i))}c.strokeStyle=light?'rgba(255,255,255,.7)':'rgba(240,246,255,.3)';c.lineWidth=1.4;c.stroke();
        for(let i=2;i<o.n-2;i+=1){if(o.h[i]<1.4)continue;const z=Math.sin(i*12.9898+s.ph*78.2)*43758.5,f=z-Math.floor(z),x=i*o.dx+f*2,y=Y(i)+f*o.h[i]*.8;if(f<.42){c.fillStyle=light?'rgba(120,146,188,.28)':'rgba(116,138,182,.35)';c.fillRect(x,y+.6,1,1)}else if(f>.86){const w=Math.max(0,Math.sin(t*1.7+f*90))**6;if(w>.05){c.fillStyle=`rgba(255,255,255,${w.toFixed(2)})`;c.fillRect(x,y,1.1,1.1)}}}
        c.restore()}}}
  function start(){if(raf||!enabled()||!sceneName())return;last=0;if(!offF&&window.LookFX?.on)offF=LookFX.on(onEv);raf=requestAnimationFrame(frame)}
  function stop(){clearTimeout(SLP);SLP=0;SCN='';BC=null;if(raf){cancelAnimationFrame(raf);raf=0}clear();scene='';dropOv()}
  /* liste yeniden çizilince (innerHTML) yeni balonlara aynı karede eski kaymayı yaz — yoksa bir kare 0'a zıplar */
  function watchList(){const list=document.querySelector('.ch-list');if(!list||list._bfx)return;list._bfx=1;list.addEventListener('load',()=>{BC=null},{capture:true,passive:true});new ResizeObserver(()=>{BC=null;if(raf){SCR=performance.now()+220;wake()}}).observe(list);mo=new MutationObserver(()=>{BC=null;if(!raf)return;if(tie()&&LOW)TM=1;/* boy değişti (eski mesajlar yüklendi…): telefonda da sıradaki karede hemen çiz */SCR=performance.now()+400;wake();for(const m of list.querySelectorAll('.ch-m[data-id]')){const s=ST.get(m.dataset.id);if(!s)continue;const bw=m.querySelector('.ch-bw');if(bw&&bw!==s.bw){s.bw=bw;write(bw,s)}}});mo.observe(list,{childList:true,subtree:true})}
  setInterval(()=>{if(enabled()&&document.querySelector('.ch-list')){watchList();start()}else if(raf)stop()},600);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  /* look.js boş alan bulucu: balonun duran yeri (salınım/çekim hariç) */
  const rest=b=>{const q=raf&&b._bq;return q&&performance.now()-b._bt<140?{left:q.l,top:q.t-q.f,right:q.l+q.w,bottom:q.t-q.f+q.h,width:q.w,height:q.h}:null};
  const follow=ms=>{if(!raf&&!SLP)return;BC=null;SCR=performance.now()+ms;wake()};
  return{start,stop,rest,follow,PR,_pt:()=>PT.length,_s:id=>ST.get(id),_st:()=>({scene,iv:IV,raf:!!raf,n:ST.size,drops:DROPS.length})}})();
window.BubFX=BubFX;
