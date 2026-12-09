/* 🐾 Mini karakterler v2 (2026-12-09 — kullanıcı: “karakter ileri geri gidip geliyor, hareket kaba; doğal hareket, ayrıntılı görünüm,
   gerçekçi uyku, besle/uyut düğmeleri olmasın, kendi kendine yaşasın; sistemi baştan düşün”).
   Esinlenilenler (kopya değil): Tamagotchi (ihtiyaçlar), Shimeji (arayüz kenarlarında yaşar), The Sims (ihtiyaçlara göre fayda puanı ile seçim),
   Neko (boşta uyur), Pixar 12 ilke (ağırlık, ezilme-esneme, öngörü, yavaş giriş-çıkış).
   Mimari (sıra önemli):
   · Çizim: her karede vektör (canvas 2D) chibi karakter — degrade gölgeler, birleşik dış çizgi (önce hepsinin kalın çizgisi, sonra dolgular),
     3/4 görünüş (dönüşte yüz ortadan kayar, aniden ters dönmez), yer gölgesi. Piksel sprite YOK.
   · İskelet (rig): her parametre (oturma, yatma, göz açıklığı, bakış, kafa eğimi, ağız, kollar, kulaklar…) yaylı yumuşatmayla hedefe gider →
     pozlar arası geçiş hep akıcı. Yürüme fazı hızdan türetilir (bacak/kol salınımı, gövde inip kalkar), hız ivmeyle değişir.
   · Davranış: ihtiyaçlar (enerji, tokluk, keyif) + fayda puanı → etkinlik (uyku, yemek, dolaşma, keşif, oturup izleme, dinlenme,
     temizlenme, kelebekle oyun); her etkinlik ADIM listesi (yürü / poz+hareket / uyu). Yer değiştirme SADECE yürü adımında olur →
     uyurken yürümez, iki durum çakışmaz. Yürüme hedefi çoğunlukla aynı yönde devam eder, en az mesafe var → ileri-geri titreme yok.
   · Uyku: uykulu (göz kapakları ağır, kulaklar düşer, yavaşlar) → esner → rahat bir yere yürür → döner → oturur → yavaşça uzanır →
     gözler yavaş kapanır → yavaş nefes + Zzz → enerji dolunca: gözler kırpışarak açılır, kafa kalkar, oturur, esner, gerinir, mahmur kalkar.
   Kayıt: toplanti:pets [{id,n,s:{k tür,c renkler,hs saç,gl gözlük,ht şapka},sc 'home'|'chat',code ('*'|oda),pk tünek,fx 0..1,h açlık,e enerji,m keyif,t son,zz uyuyor}] — SADECE bu cihazda. */
const Pets=(()=>{
  const KEY='toplanti:pets',MAXN=6;
  const ld=()=>{try{const v=JSON.parse(localStorage.getItem(KEY));return Array.isArray(v)?v:[]}catch{return[]}};
  let L=ld(),dirty=0,lastSave=0;const save=()=>{dirty=0;lastSave=performance.now();try{localStorage.setItem(KEY,JSON.stringify(L))}catch{}};
  const $=(s,r=document)=>r.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='off';
  const R=Math.random,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;
  const ease=t=>t<.5?2*t*t:1-(-2*t+2)**2/2,easeBack=t=>{const c=1.7;return 1+(c+1)*(t-1)**3+c*(t-1)**2};
  /* 0→1 yükselir, a..b arası tutar, sonra iner */
  const bell=(u,a,b)=>u<a?ease(u/a):u>b?ease(Math.max(0,1-(u-b)/(1-b))):1;
  /* anahtar kareler [[u,değer],…] arası yumuşak geçiş */
  const kf=(u,K)=>{for(let i=1;i<K.length;i++)if(u<=K[i][0]){const [a,va]=K[i-1],[b,vb]=K[i];return lerp(va,vb,ease((u-a)/Math.max(1e-6,b-a)))}return K[K.length-1][1]};
  /* ── renk ── */
  const rgb=h=>{h=String(h||'#888').replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h.slice(0,6),16)||0;return[n>>16,n>>8&255,n&255]};
  const hex=a=>'#'+a.map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join('');
  const mix=(a,b,t)=>{const x=rgb(a),y=rgb(b);return hex(x.map((v,i)=>v+(y[i]-v)*t))};
  const lum=h=>{const [r,g,b]=rgb(h);return(.299*r+.587*g+.114*b)/255};
  const tint=(c,t)=>mix(c,'#ffffff',t),shade=(c,t)=>mix(c,'#000000',t),olc=c=>lum(c)<.2?'#05040A':mix(c,'#1B1424',.6);
  /* ── türler ── */
  const SP={insan:['İnsan','🧑'],kedi:['Kedi','🐱'],kopek:['Köpek','🐶'],tavsan:['Tavşan','🐰'],ayi:['Ayı','🐻']};
  const HS={kisa:'Kısa',uzun:'Uzun',kivircik:'Kıvırcık',kuyruk:'At kuyruğu',topuz:'Topuz',kel:'Kel'};
  const FOOD={insan:'elma',kedi:'balik',kopek:'kemik',tavsan:'havuc',ayi:'bal'};
  const NAMES={insan:['Pıtır','Minik','Fıstık','Bulut','Zıpzıp'],kedi:['Mırnav','Pamuk','Tekir','Duman','Limon'],kopek:['Karabaş','Fındık','Hav','Çomar','Kuki'],tavsan:['Havuç','Ponpon','Zıpır','Kar'],ayi:['Bal','Ayıcık','Kakao','Tombi']};
  const DEF={insan:{k:'#F2C29B',h:'#4A2F25',s:'#5B8DEF',p:'#34405A',e:'#1B1424'},kedi:{k:'#F2A65A',h:'#FFE3C2',s:'#E5484D',p:'#F2A65A',e:'#1B1424'},
    kopek:{k:'#C98B55',h:'#7A4B2A',s:'#3DDC84',p:'#C98B55',e:'#1B1424'},tavsan:{k:'#F4F1EE',h:'#FFB3C4',s:'#7AA2FF',p:'#F4F1EE',e:'#1B1424'},ayi:{k:'#8B5A3C',h:'#C99A6E',s:'#F5C451',p:'#8B5A3C',e:'#1B1424'}};
  const spec0=k=>({k,c:{...DEF[k]},hs:'kisa',gl:false,ht:''});
  /* palet (renk hesapları önbellekte; her karede metin ayrıştırma yok) */
  const PALS=new Map();
  function pal(sp){const key=JSON.stringify(sp);let P=PALS.get(key);if(P)return P;if(PALS.size>40)PALS.clear();const C=sp.c,k=sp.k,an=k!=='insan',f=C.k;
    P={fur:f,furL:tint(f,.24),furD:shade(f,.12),O:olc(f),paw:tint(f,.14),sec:C.h,secL:tint(C.h,.2),secO:olc(C.h),
      belly:k==='kedi'||k==='ayi'?C.h:tint(f,.55),muz:k==='ayi'?C.h:tint(f,.5),inner:k==='tavsan'||k==='ayi'?C.h:mix(f,'#FF9FB2',.55),stripe:shade(f,.3),
      shirt:C.s,shirtL:tint(C.s,.2),shirtD:shade(C.s,.14),shirtO:olc(C.s),pants:C.p,pantsD:shade(C.p,.16),pantsO:olc(C.p),shoe:lum(C.p)<.3?'#4A4458':'#2C2433',
      skin:an?f:C.k,skinO:olc(an?f:C.k),hair:C.h,hairL:tint(C.h,.22),hairO:olc(C.h),eye:C.e||'#1B1424',eyeL:tint(C.e||'#1B1424',.38),
      nose:k==='kedi'||k==='tavsan'?'#F08CA5':'#2A1D24',hat:sp.ht||'#2C2433',hatL:tint(sp.ht||'#2C2433',.35),hatD:shade(sp.ht||'#2C2433',.16),hatO:olc(sp.ht||'#2C2433')};
    /* uzak taraftaki kol/bacak bir ton koyu (derinlik) */
    P.far={fur:shade(f,.1),paw:shade(P.paw,.1),shirt:shade(C.s,.12),pants:shade(C.p,.12),skin:shade(P.skin,.1),shoe:shade(P.shoe,.1)};
    PALS.set(key,P);return P}
  /* ── çizim yardımcıları (birim u; ölçek ctx dönüşümünde) ── */
  const E=(x,y,rx,ry,a=0)=>{const P=new Path2D();P.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),a,0,TAU);return P};
  /* birleşik dış çizgi: önce hepsinin kalın kenarı, sonra dolgular (üçüncü öğe true → çizgisiz iç parça) */
  function blob(c,S,O,w=1.45){c.lineJoin='round';c.lineWidth=w*2;c.strokeStyle=O;for(const s of S)if(!s[2])c.stroke(s[0]);for(const s of S){c.fillStyle=s[1];c.fill(s[0])}}
  function tube(c,P,w,f,O){c.lineCap='round';c.lineJoin='round';c.strokeStyle=O;c.lineWidth=w+2.9;c.stroke(P);c.strokeStyle=f;c.lineWidth=w;c.stroke(P)}
  const seg=(x1,y1,x2,y2,qx,qy)=>{const P=new Path2D();P.moveTo(x1,y1);if(qx!=null)P.quadraticCurveTo(qx,qy,x2,y2);else P.lineTo(x2,y2);return P};
  const LEG=9;
  function earPts(s,bx,by,a,sc){const co=Math.cos(a),si=Math.sin(a);return[[-s*5,-3],[s*4.4,-12.2],[s*5.6,3.2]].map(([x,y])=>{x*=sc;y*=sc;return[bx+x*co-y*si,by+x*si+y*co]})}
  function catEar(s,fo,dr,tw,sc=1){const bx=s*9.4+fo*.45,by=-9.2,a=s*dr*.45+tw;const [i,t,o]=earPts(s,bx,by,a,sc);const P=new Path2D();
    P.moveTo(i[0],i[1]);P.quadraticCurveTo((i[0]+t[0])/2-s*.7,(i[1]+t[1])/2-1.2,t[0],t[1]);P.quadraticCurveTo((t[0]+o[0])/2+s*1.5,(t[1]+o[1])/2-.4,o[0],o[1]);P.closePath();return P}
  function rabEar(s,fo,dr,tw,w,h){const bx=s*6.2+fo*.4,by=-11,a=s*(.12+dr*1.05)+tw;return E(bx+Math.sin(a)*11,by-Math.cos(a)*11,w,h,a)}
  function heart(c,x,y,s){c.beginPath();c.moveTo(x,y+s*.42);c.bezierCurveTo(x-s*1.05,y-s*.2,x-s*.5,y-s*1.05,x,y-s*.42);c.bezierCurveTo(x+s*.5,y-s*1.05,x+s*1.05,y-s*.2,x,y+s*.42);c.closePath()}
  /* ── göz ── o: açıklık (0 kapalı, >1 iri), hap: mutlu ^^ */
  function eye(c,x,y,w,o,hap,P,g,lx,ly,an){const rx=3*w,ry=(an?3.9:3.7)*Math.max(1,Math.min(o,1.22));c.lineCap='round';
    if(hap>.5){c.beginPath();c.moveTo(x-rx,y+1.2);c.quadraticCurveTo(x,y-3.4,x+rx,y+1.2);c.strokeStyle=P.eye;c.lineWidth=1.75;c.stroke();return}
    if(o<.1){c.beginPath();c.moveTo(x-rx,y+.3);c.quadraticCurveTo(x,y+2.9,x+rx,y+.3);c.strokeStyle=P.O;c.lineWidth=1.55;c.stroke();return}
    const oo=Math.min(o,1),yl0=y-ry+(1-oo)*ry*2;c.save();const Q=E(x,y,rx,ry);if(oo<1){c.beginPath();c.rect(x-rx-1,yl0,rx*2+2,ry*2+2);c.clip()}
    const gi=c.createLinearGradient(0,y-ry,0,y+ry);gi.addColorStop(0,P.eye);gi.addColorStop(.6,P.eye);gi.addColorStop(1,P.eyeL);c.fillStyle=gi;c.fill(Q);
    const px=lx*.85,py=ly*.7;c.fillStyle='#fff';c.fill(E(x-.95*w+px,y-1.5+py,1.35*w,1.45));c.globalAlpha=.85;c.fill(E(x+1.05*w+px*.6,y+1.45+py*.6,.62,.62));c.globalAlpha=1;
    c.restore();
    if(oo<.97){const yl=y-ry+(1-oo)*ry*2;c.beginPath();c.moveTo(x-rx-.3,yl+.4);c.quadraticCurveTo(x,yl-.5,x+rx+.3,yl+.4);c.strokeStyle=P.O;c.lineWidth=1.2;c.stroke()}}
  function mouth(c,x,y,r,k,P){const mo=r.mo,hp=Math.max(r.hap*.6,r.blush*.35);c.lineCap='round';c.lineJoin='round';
    if(mo<.07){c.beginPath();if(k==='kedi'||k==='tavsan'){c.moveTo(x-3.1,y-.5);c.quadraticCurveTo(x-1.5,y+1.7+hp,x,y);c.quadraticCurveTo(x+1.5,y+1.7+hp,x+3.1,y-.5)}
      else{c.moveTo(x-2.4-hp,y-.2);c.quadraticCurveTo(x,y+1.8+hp*1.4,x+2.4+hp,y-.2)}c.strokeStyle=P.O;c.lineWidth=1.25;c.stroke();
      if(r.tg>.3){c.fillStyle='#FF8FA3';c.fill(E(x+.3,y+1.6,1.4,1.3*r.tg))}return}
    const w=1.9+mo*2.3+hp*.6,h=1.3+mo*4.4;const M=E(x,y+h*.42,w,h*.55);c.fillStyle='#6B2737';c.fill(M);
    c.save();c.clip(M);c.fillStyle='#FF8FA3';c.fill(E(x,y+h*.42+h*.42,w*.85,h*.34));c.restore();c.strokeStyle=P.O;c.lineWidth=1.1;c.stroke(M)}
  /* ── kafa (kafa koordinatı: merkez 0,0) ── */
  function drawHead(c,sp,P,r,X,fd,af){const k=sp.k,an=k!=='insan',rx=an?17:15.4,ry=an?14.6:15.2;
    const fo=clamp(r.f*4.3+r.lx*2.1,-6.6,6.6),fy=r.ly*1.5,dr=clamp(r.ear,-1,1);
    const g=c.createRadialGradient(-4.5-fo*.25,-7.5,1.5,0,-1,rx*1.28);g.addColorStop(0,P.furL);g.addColorStop(.55,P.fur);g.addColorStop(1,P.furD);
    const twL=X.ets<0?X.et:0,twR=X.ets>0?X.et:0;
    /* arka katman: saç */
    if(!an)hairBack(c,sp,P,r,X,fd,af,fo,rx,ry);
    const S=[];
    if(k==='kedi')for(const s of [-1,1]){const tw=s<0?twL:twR;S.push([catEar(s,fo,dr,tw),g]);S.push([catEar(s,fo,dr,tw,.56),P.inner,true])}
    if(k==='tavsan')for(const s of [-1,1]){const tw=s<0?twL:twR;S.push([rabEar(s,fo,dr,tw,4.4,12.2),g]);S.push([rabEar(s,fo,dr,tw,2.2,8.8),P.inner,true])}
    if(k==='ayi')for(const s of [-1,1]){const tw=s<0?twL:twR;S.push([E(s*11.6+fo*.4,-10.6-tw*3,5.7,5.7),g]);S.push([E(s*11.6+fo*.4,-10.2-tw*3,3.1,3.1),P.inner,true])}
    if(!an)for(const s of [-1,1])if(!(s===fd&&af>.55))S.push([E(s*(rx-.3)+fo*.35,2.8,3,3.4),g]);
    S.push([E(0,0,rx,ry),g]);
    if(k==='kedi')S.push([E(-11.4+fo*.2,5.2,6.6,5.3),g],[E(11.4+fo*.2,5.2,6.6,5.3),g]);
    blob(c,S,P.O);
    /* desen ve ağız çevresi */
    if(k==='kedi'){c.strokeStyle=P.stripe;c.lineWidth=1.5;c.lineCap='round';for(const [dx,l] of [[-3.3,3],[0,4.2],[3.3,3]]){c.beginPath();c.moveTo(fo*.55+dx,-13.9);c.lineTo(fo*.55+dx*.9,-13.9+l);c.stroke()}}
    if(k==='kopek'||k==='ayi'){c.fillStyle=P.muz;c.fill(E(fo*1.05,6.6+fy*.3,7.1,5.3))}
    if(k==='kopek'){c.globalAlpha=.55;c.fillStyle=P.sec;c.fill(E(-fd*5.8*Math.max(.3,af)+fo*.8,-1+fy,4.6,4.2));c.globalAlpha=1}
    /* gözler */
    const op=r.eye*X.blink;
    for(const s of [-1,1]){const far=s===-fd&&af>.05,w=1-(far?.28*af:0),ex=fo+s*(an?6.4:5.8)*(1-(far?.1*af:0)),ey=1.4+fy;
      eye(c,ex,ey,w,op,r.hap,P,g,r.lx,r.ly,an);
      X['e'+s]=[ex,ey,w]}
    /* yanaklar */
    const bl=.2+.5*r.blush;if(bl>.02){c.fillStyle=`rgba(255,105,140,${bl.toFixed(3)})`;for(const s of [-1,1]){const far=s===-fd;c.globalAlpha=far?1-af*.6:1;c.fill(E(fo+s*10.2,5.7+fy*.5,2.9*(far?1-af*.3:1),1.7))}c.globalAlpha=1}
    /* burun + ağız */
    const nx=fo*1.12,ny=4.9+fy*.6;
    if(k==='kedi'||k==='tavsan'){c.beginPath();c.moveTo(nx-1.8,ny-.9);c.quadraticCurveTo(nx,ny-1.4,nx+1.8,ny-.9);c.quadraticCurveTo(nx+.4,ny+1.1,nx,ny+1.2);c.quadraticCurveTo(nx-.4,ny+1.1,nx-1.8,ny-.9);c.fillStyle=P.nose;c.fill()}
    else if(an){c.fillStyle=P.nose;c.fill(E(nx,ny+.3,2.5,1.75));c.fillStyle='rgba(255,255,255,.55)';c.fill(E(nx-.7,ny-.3,.8,.45))}
    else{c.fillStyle=shade(P.skin,.16);c.fill(E(nx,ny,.95,.6))}
    mouth(c,an?nx:fo*1.08,an?ny+2.6:8.3+fy*.5,r,k,P);
    if(k==='kedi'){c.strokeStyle=P.O;c.globalAlpha=.42;c.lineWidth=.7;for(const s of [-1,1]){c.beginPath();c.moveTo(fo+s*8,6.4);c.lineTo(fo+s*14.6,5.1);c.moveTo(fo+s*8,7.5);c.lineTo(fo+s*14.4,8.4);c.stroke()}c.globalAlpha=1}
    /* öndeki sarkık kulaklar (köpek) */
    if(k==='kopek'){const D=[];for(const s of [-1,1]){const tw=s<0?twL:twR,a=s*(.22+dr*.2)+tw+X.esw*s,px=s*(rx-3)+fo*.3,py=-9;D.push([E(px-Math.sin(a)*8.6,py+Math.cos(a)*8.6,5.4,9.8,a),P.sec])}blob(c,D,P.secO)}
    if(!an)hairFront(c,sp,P,r,X,fd,af,fo,rx,ry);
    if(!an&&r.brow>-2){c.strokeStyle=P.hairO;c.lineWidth=1.25;c.lineCap='round';for(const s of [-1,1]){const [ex,ey,w]=X['e'+s];const by=ey-6.1-r.brow*1.3;c.beginPath();c.moveTo(ex-2.3*w,by+.5+s*r.brow*.2);c.quadraticCurveTo(ex,by-.7,ex+2.3*w,by+.5-s*r.brow*.2);c.stroke()}}
    if(k==='insan'&&sp.hs==='kel'){c.fillStyle='rgba(255,255,255,.32)';c.fill(E(-5+fo*.3,-9.5,4,1.8,-.5))}
    if(sp.gl){c.strokeStyle='#1B1424';c.lineWidth=1.15;c.fillStyle='rgba(255,255,255,.13)';const a=X['e-1'],b=X.e1;for(const [ex,ey,w] of [a,b]){const G=E(ex,ey,4.4*w,4.3);c.fill(G);c.stroke(G)}
      c.beginPath();c.moveTo(a[0]+4.4*a[2],a[1]-.8);c.quadraticCurveTo((a[0]+b[0])/2,a[1]-2.2,b[0]-4.4*b[2],b[1]-.8);c.stroke()}
    if(sp.ht){const hx=fo*.25,H=new Path2D();H.moveTo(-rx+.4+hx,-5.6);H.bezierCurveTo(-rx+.8+hx,-ry*1.62-1,rx-.8+hx,-ry*1.62-1,rx-.4+hx,-5.6);H.closePath();
      const B=new Path2D();B.roundRect(-rx-.4+hx,-9,rx*2+.8,4.6,2.3);const hg=c.createLinearGradient(0,-ry-8,0,-5);hg.addColorStop(0,P.hatL);hg.addColorStop(1,P.hat);
      blob(c,[[H,hg],[B,P.hatD],[E(hx*1.6,-ry*1.22-2.2,3.3,3.3),P.hatL]],P.hatO)}}
  function hairGrad(c,P,ry){const g=c.createLinearGradient(0,-ry-5,0,4);g.addColorStop(0,P.hairL);g.addColorStop(1,P.hair);return g}
  function hairBack(c,sp,P,r,X,fd,af,fo,rx,ry){const hs=sp.hs,g=hairGrad(c,P,ry);
    if(hs==='uzun'){const B=new Path2D();B.moveTo(-rx-2.6,-5);B.quadraticCurveTo(-rx-4.4,12,-rx+.5,17.5);B.quadraticCurveTo(0,20,rx-.5,17.5);B.quadraticCurveTo(rx+4.4,12,rx+2.6,-5);B.closePath();blob(c,[[B,g]],P.hairO)}
    if(hs==='topuz')blob(c,[[E(-fd*2.2*af+fo*.2,-ry-3.2,6.2,5.6),g]],P.hairO);
    if(hs==='kivircik'){const S=[];for(let i=0;i<9;i++){const a=Math.PI*(.95+i*.138);S.push([E(Math.cos(a)*(rx+1.2),Math.sin(a)*(ry+1.2)+1,4.8,4.8),g])}S.push([E(-rx-1.5,6,4.2,4.6),g],[E(rx+1.5,6,4.2,4.6),g]);blob(c,S,P.hairO)}
    if(hs==='kuyruk'){const sw=X.hsw,tx=-fd*(rx-1.5)*(.35+.65*af),ty=-6.5;const T=new Path2D();T.moveTo(tx-2.6,ty);
      T.quadraticCurveTo(tx-fd*8+sw,ty+7,tx-fd*4+sw*1.5,ty+19);T.quadraticCurveTo(tx+fd*3.6+sw*.6,ty+9,tx+2.6,ty);T.closePath();blob(c,[[T,g]],P.hairO);c.fillStyle=sp.c.s;c.fill(E(tx,ty+.6,2.4,2))}}
  function hairFront(c,sp,P,r,X,fd,af,fo,rx,ry){const hs=sp.hs;if(hs==='kel')return;const g=hairGrad(c,P,ry);
    const C=new Path2D(),px=fo*.55-1.8*fd;C.moveTo(-rx-1.3,3);C.bezierCurveTo(-rx-1.8,-ry*1.45-2,rx+1.8,-ry*1.45-2,rx+1.3,3);
    C.quadraticCurveTo(rx-.4,-2.4,rx-3.1,-4.3);C.quadraticCurveTo(px+6.4,-3,px+1.4,-8);C.quadraticCurveTo(px-3.2,-3.2,-rx+3.6,-4.5);C.quadraticCurveTo(-rx+.4,-2.4,-rx-1.3,3);C.closePath();
    const S=[[C,g]];if(hs==='kivircik')for(let i=0;i<7;i++){const a=Math.PI*(1.1+i*.13);S.push([E(Math.cos(a)*(rx-.5)+fo*.2,Math.sin(a)*(ry-.2)-1.5,3.8,3.6),g])}
    blob(c,S,P.hairO);
    if(hs==='uzun'){for(const s of [-1,1]){const L2=seg(s*(rx-.6),-2,s*(rx-1.2),15,s*(rx+1.6),7);tube(c,L2,3.6,P.hair,P.hairO)}}
    c.strokeStyle='rgba(255,255,255,.22)';c.lineWidth=1.1;c.lineCap='round';c.beginPath();c.moveTo(-6+fo*.4,-ry+1.2);c.quadraticCurveTo(-1+fo*.4,-ry-1,3.5+fo*.4,-ry+.8);c.stroke()}
  /* ── gövde (gövde koordinatı: kalça 0,0) ── */
  function torsoPath(st){const P=new Path2D(),top=-17-st*2.2,bw=11.2,tw=8.6;P.moveTo(0,top);P.bezierCurveTo(tw+1.2,top,bw+.6,-9,bw,-2);P.bezierCurveTo(bw-.4,3.6,5.2,4.6,0,4.6);
    P.bezierCurveTo(-5.2,4.6,-bw+.4,3.6,-bw,-2);P.bezierCurveTo(-bw-.6,-9,-tw-1.2,top,0,top);P.closePath();return P}
  function drawTail(c,sp,P,r,X,fd,af){const k=sp.k,bx=-fd*lerp(3,8.6,af),by=-2.4,t=X.t;
    const wg=Math.sin(t*(k==='kopek'?(r.tw>.75?15:4.5):2.1))*r.tw+X.tfl;
    if(k==='kedi'){const T=new Path2D();T.moveTo(bx,by);T.bezierCurveTo(bx-fd*12,by+2.5,bx-fd*(17-wg*2),by-10,bx-fd*(11-wg*7),by-21-wg*1.5);tube(c,T,4.7,P.fur,P.O);
      c.fillStyle=P.stripe;c.fill(E(bx-fd*(11-wg*7),by-21-wg*1.5,2.1,2.1))}
    else if(k==='kopek'){tube(c,seg(bx,by,bx-fd*(7-wg*3.5),by-11.5,bx-fd*10,by-1.5),4.3,P.fur,P.O)}
    else if(k==='tavsan')blob(c,[[E(bx-fd*2.2,by+.6,4.7,4.4),tint(P.fur,.5)]],P.O);
    else if(k==='ayi')blob(c,[[E(bx-fd*1.6,by,3.4,3.1),P.fur]],P.O)}
  /* uzuv: boru + uç (el/ayak) tek dış çizgiyle */
  function limb(c,P1,w,fill,O,Q,qf){c.lineCap='round';c.lineJoin='round';c.strokeStyle=O;c.lineWidth=w+2.9;c.stroke(P1);c.lineWidth=2.9;c.stroke(Q);c.strokeStyle=fill;c.lineWidth=w;c.stroke(P1);c.fillStyle=qf;c.fill(Q)}
  function leg(c,sp,P,an,x0,fx,fy,far){const f=far?P.far:P;limb(c,seg(x0,-1,fx,fy-1.8),an?6.6:5.6,an?f.fur:f.pants,an?P.O:P.pantsO,E(fx+X0.fd*X0.af*1.3,fy,an?4.4:4.7,an?2.9:2.8),an?f.paw:f.shoe)}
  const X0={fd:1,af:0};
  function arm(c,sp,P,an,s,a,as,fd,af,st,far){const f=far?P.far:P,sx=s*lerp(lerp(8.2,2.4,af),8.4,as),sy=-13.4-st*1.8,dir=lerp(lerp(s,fd,af),s,as),len=9.2;
    const hx=sx+Math.sin(a)*dir*len,hy=sy+Math.cos(a)*len;limb(c,seg(sx,sy,hx,hy),an?5.4:4.9,an?f.fur:f.shirt,an?P.O:P.shirtO,E(hx,hy,3.15,3.15),an?f.paw:f.skin);return[hx,hy]}
  /* bütün karakter — yer noktası 0,0 */
  function drawChar(c,sp,r,X){const P=pal(sp),k=sp.k,an=k!=='insan',fd=r.f>=0?1:-1,af=clamp(Math.abs(r.f),0,1);X0.fd=fd;X0.af=af;
    /* yer gölgesi */
    if(X.sh!=null){const sh=X.sh;c.fillStyle=`rgba(18,12,28,${(.2*(1-Math.min(1,r.jy/30))*sh.a).toFixed(3)})`;c.fill(E(-fd*r.lie*2,sh.y+.4,(13.5+r.lie*13)*sh.s,2.8*sh.s))}
    c.save();c.translate(0,-(r.jy+X.bob));
    if(r.sq>.01)c.scale(1+r.sq*.18,1-r.sq*.16);
    if(X.sw){c.translate(0,-34);c.rotate(X.sw);c.translate(0,34)}
    const fold=clamp(r.sit*(1-r.lie)+r.crouch*.55,0,1),hipH=lerp(LEG-5.6*fold,10.4,r.lie);
    c.translate(-fd*r.lie*15,-hipH);
    c.rotate(fd*(r.lie*1.42+r.lean*.3+r.crouch*.2)+r.sw*.14+X.sway);
    const br=X.br,G=hipH,st=r.st;
    /* kuyruk, uzak kol, bacaklar */
    drawTail(c,sp,P,r,X,fd,af);
    const farBehind=af>.5&&r.as<.5,near=r.aN>1.7&&r.lie<.4;
    if(farBehind)arm(c,sp,P,an,-fd,r.aF+X.asw,r.as,fd,af,st,true);
    const farUp=!farBehind&&r.aF>1.7&&r.lie<.4;
    const spread=lerp(4.8,1.8,af),kk=X.kick;
    for(const s of [-1,1]){const far=s===-fd,x0=s*spread,a=(far?-1:1)*X.la+(far?kk*.6:-kk*.4),lift=far?X.l2:X.l1;
      const fx=x0*(1+.5*fold)+fd*(af*7.6*fold+Math.sin(a)*LEG*.85*(1-fold)),fy=G-1.2-lift-(1-fold)*(1-Math.cos(a))*2;
      if(far)leg(c,sp,P,an,x0,fx,fy,true)}
    for(const s of [-1,1]){const far=s===-fd;if(far)continue;const x0=s*spread,a=X.la-kk*.4,lift=X.l1;const fx=x0*(1+.5*fold)+fd*(af*7.6*fold+Math.sin(a)*LEG*.85*(1-fold)),fy=G-1.2-lift-(1-fold)*(1-Math.cos(a))*2;leg(c,sp,P,an,x0,fx,fy,false)}
    /* gövde */
    c.save();c.scale(1+br*.016,1+br*.034+st*.09);const T=torsoPath(0),top=-17;
    if(an){const g=c.createRadialGradient(-3,-12,1,0,-6,17);g.addColorStop(0,P.furL);g.addColorStop(.6,P.fur);g.addColorStop(1,P.furD);blob(c,[[T,g]],P.O);
      c.save();c.clip(T);c.fillStyle=P.belly;c.fill(E(fd*af*2.4,-5,6.6*(1-.22*af),7.6));
      c.strokeStyle=sp.c.s;c.lineWidth=3.2;c.lineCap='butt';c.beginPath();c.moveTo(-11,top+2.8);c.quadraticCurveTo(0,top+5.8,11,top+2.8);c.stroke();c.restore();
      blob(c,[[E(fd*af*3.2,top+6.2,1.9,1.9),'#F5C451']],'#8A5E10',.8)}
    else{const g=c.createLinearGradient(-8,top,8,4);g.addColorStop(0,P.shirtL);g.addColorStop(1,P.shirtD);blob(c,[[T,g]],P.shirtO);
      c.save();c.clip(T);c.fillStyle=P.pants;c.fillRect(-14,-2.6,28,10);c.fillStyle=P.pantsD;c.fillRect(-14,-2.6,28,1.3);
      c.fillStyle=P.skin;c.beginPath();c.moveTo(-3.3,top);c.lineTo(fd*af*1.2,top+4.3);c.lineTo(3.3,top);c.closePath();c.fill();c.restore()}
    if(!farBehind&&!farUp)arm(c,sp,P,an,-fd,r.aF+X.asw,r.as,fd,af,st,false);
    let hand=null;if(!near)hand=arm(c,sp,P,an,fd,r.aN-X.asw,r.as,fd,af,st,false);
    c.restore();
    /* kafa */
    c.fillStyle='rgba(20,10,30,.13)';c.fill(E(0,-16.3-st*2,8.4,2.6));
    c.save();c.translate(0,-16.6-st*2.4+br*.35);c.rotate(-fd*r.lie*1.25+r.tilt-fd*(r.lean*.3+r.crouch*.2)*.55+r.lx*.04);c.translate(fd*r.hx,-11.2+r.hy);
    drawHead(c,sp,P,r,X,fd,af);c.restore();
    if(near||farUp){c.save();c.scale(1+br*.016,1+br*.034+st*.09);if(farUp)arm(c,sp,P,an,-fd,r.aF+X.asw,r.as,fd,af,st,false);if(near)hand=arm(c,sp,P,an,fd,r.aN-X.asw,r.as,fd,af,st,false);c.restore()}
    if(X.apple&&hand)drawApple(c,hand[0]+fd*1.5,hand[1]-1.5,X.apple);
    c.restore()}
  /* ── yiyecek ── */
  function drawApple(c,x,y,q){const s=.45+.55*q;c.save();c.translate(x,y);c.scale(s,s);const g=c.createRadialGradient(-1.4,-1.6,.5,0,0,4.6);g.addColorStop(0,'#FF7A7E');g.addColorStop(1,'#C9303A');
    blob(c,[[E(0,0,4,3.8),g]],'#6E1620',1.1);c.strokeStyle='#5A3A22';c.lineWidth=1;c.beginPath();c.moveTo(0,-3.4);c.lineTo(.6,-5.4);c.stroke();c.fillStyle='#3DBE6E';c.fill(E(2,-4.6,1.9,.9,-.4));c.restore()}
  function drawFood(c,f,now){const pop=clamp((now-f.in)/320,0,1),gone=f.out?clamp((now-f.out)/420,0,1):0,s=easeBack(pop)*(1-gone*.6);if(pop<=0||gone>=1)return;
    c.save();c.translate(f.fd*19,0);c.scale(s,s);c.globalAlpha=1-gone;const q=.35+.65*f.left;
    if(f.k==='bal'){const g=c.createRadialGradient(-2,-6,1,0,-4,8);g.addColorStop(0,'#FFC85A');g.addColorStop(1,'#D9861E');blob(c,[[E(0,-4.6,6.4,4.8),g],[E(0,-9.3,4.2,1.5),'#8B5A3C']],'#5C3A14',1.1);
      c.fillStyle='#FFB63B';c.fill(E(-2.4,-8.6+.3*(1-q),1.3,2.2*q))}
    else{const B=new Path2D();B.moveTo(-8.6,-5);B.lineTo(8.6,-5);B.quadraticCurveTo(8,0,5,0);B.lineTo(-5,0);B.quadraticCurveTo(-8,0,-8.6,-5);B.closePath();
      const g=c.createLinearGradient(0,-5,0,0);g.addColorStop(0,'#F7F7FB');g.addColorStop(1,'#BFC2D0');blob(c,[[B,g],[E(0,-5,8.7,1.9),'#E9EAF1']],'#4F4C60',1.1);c.fillStyle='#8E90A2';c.fill(E(0,-5,7,1.1));
      c.save();c.translate(0,-6.3);c.scale(q,q);
      if(f.k==='balik'){blob(c,[[E(0,0,5.8,2.6),'#8FB3D9'],[(()=>{const T=new Path2D();T.moveTo(5,0);T.lineTo(8.6,-2.6);T.lineTo(8.6,2.6);T.closePath();return T})(),'#6F95C0']],'#34506E',1);c.fillStyle='#1B1424';c.fill(E(-3.4,-.5,.6,.6))}
      else if(f.k==='kemik'){const S=[[E(-5,-1.3,1.9,1.9),'#F4EBDD'],[E(-5,1.3,1.9,1.9),'#F4EBDD'],[E(5,-1.3,1.9,1.9),'#F4EBDD'],[E(5,1.3,1.9,1.9),'#F4EBDD']];const M=new Path2D();M.roundRect(-5,-1.5,10,3,1.4);S.push([M,'#F4EBDD']);blob(c,S,'#8E7F68',1)}
      else{const T=new Path2D();T.moveTo(-6,0);T.lineTo(4,-2.6);T.quadraticCurveTo(5.4,0,4,2.6);T.closePath();blob(c,[[T,'#FF8A3D']],'#9A3E0C',1);c.fillStyle='#3DBE6E';c.fill(E(6,-1.4,2.4,1,-.5));c.fill(E(6,1.2,2.4,1,.5))}
      c.restore()}
    c.restore()}
  function drawBf(c,b,x,y,t){c.save();c.translate(x,y);c.globalAlpha=b.a;c.rotate(Math.sin(t*3+b.ph)*.25);const fl=.22+.78*Math.abs(Math.sin(t*21+b.ph));
    for(const s of [-1,1]){c.save();c.scale(s*fl,1);c.fillStyle=b.c1;c.fill(E(3.2,-2.2,3.5,2.7,-.5));c.fillStyle=b.c2;c.fill(E(2.4,1.9,2.4,2,.5));c.fillStyle='rgba(255,255,255,.5)';c.fill(E(3.6,-2.6,1,.7));c.restore()}
    c.fillStyle='#2C2433';c.fill(E(0,0,.8,3.1));c.strokeStyle='#2C2433';c.lineWidth=.6;c.beginPath();c.moveTo(-.3,-2.8);c.lineTo(-1.6,-5.2);c.moveTo(.3,-2.8);c.lineTo(1.6,-5.2);c.stroke();c.restore()}
  function drawParts(c,PS,t){for(const q of PS){const u=q.t/q.life,a=u<.15?u/.15:u>.7?(1-u)/.3:1;if(a<=0)continue;c.globalAlpha=a;
      if(q.k==='z'){const sz=5.5+u*6;c.font=`800 ${sz.toFixed(1)}px ui-rounded,"SF Pro Rounded",system-ui,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=2.4;c.strokeStyle='rgba(27,20,36,.55)';
        const x=q.x+Math.sin(q.t*2.2+q.ph)*2.2;c.strokeText('z',x,q.y);c.fillStyle='#fff';c.fillText('z',x,q.y)}
      else if(q.k==='heart'){const s=q.s*(u<.2?easeBack(u/.2):1);heart(c,q.x,q.y,s);c.fillStyle='#FF5C8A';c.fill();c.lineWidth=.9;c.strokeStyle='rgba(120,20,50,.55)';c.stroke();c.fillStyle='rgba(255,255,255,.6)';c.fill(E(q.x-s*.42,q.y-s*.42,s*.22,s*.15,-.6))}
      else if(q.k==='crumb'){c.fillStyle=q.c;c.fill(E(q.x,q.y,q.s,q.s*.8))}
      else if(q.k==='dust'){c.fillStyle='rgba(170,160,185,.55)';c.fill(E(q.x,q.y,q.s*(.6+u),q.s*(.45+u*.6)))}
      else if(q.k==='spark'){const s=q.s*(1-u*.5);c.fillStyle=q.c;c.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,rr=i%2?s*.32:s;c.lineTo(q.x+Math.cos(a)*rr,q.y+Math.sin(a)*rr)}c.closePath();c.fill()}}
    c.globalAlpha=1}
  /* ── ihtiyaçlar ── canlıyken hızlı (izlerken hayat görünsün), uygulama kapalıyken yavaş (age) */
  const HR=3600e3,night=()=>{const h=new Date().getHours();return h>=23||h<7};
  function age(p,now=Date.now()){const dt=clamp(now-(p.t||now),0,7*24*HR);p.t=now;if(dt<5e3)return;
    p.h=clamp((p.h??.3)+dt/(4*HR),0,1);
    if(p.zz)p.e=clamp((p.e??.6)+dt/(1.5*HR),0,1);else p.e=clamp((p.e??.8)-dt/(8*HR),0,1);
    p.m=clamp((p.m??.7)-dt/(16*HR),0,1);
    /* uzun süre yoksan: gece ya da yorgunken uyumuş olur */
    if(dt>20*60e3&&!p.zz&&(night()||p.e<.3))p.zz=1;
    if(p.zz&&p.e>=.99&&!night())p.zz=0}
  function needs(p,n,dt){p.t=Date.now();const s=n.cur,walking=s&&s.k==='walk'&&Math.abs(n.vx)>3;
    if(p.zz)p.e=Math.min(1,(p.e??.5)+dt/170);
    else{const a=walking?1.35:n.r.lie>.5?.42:n.r.sit>.5?.7:.9;p.e=Math.max(0,(p.e??.8)-dt/640*a*(night()?1.5:1))}
    p.h=Math.min(1,(p.h??.3)+dt/820*(p.zz?.45:1));if(s&&s.a==='eat')p.h=Math.max(0,p.h-dt*.072);
    p.m=Math.max(0,(p.m??.7)-dt/1500);dirty=1}
  const DOING={sleep:'Uyuyor',eat:'Yemek yiyor',wander:'Dolaşıyor',explore:'Etrafı keşfediyor',observe:'Oturmuş etrafı izliyor',loaf:'Uzanmış dinleniyor',groom:'Kendini temizliyor',play:'Kelebekle oynuyor',wake:'Yeni uyandı, mahmur',land:'Yere indi',pet:'Sevildi, keyfi yerinde',drag:'Havada!'};
  function doing(p,n){const x=[];if(!p.zz&&p.e<.34)x.push('uykusu geldi');if(p.h>.62)x.push('acıkmış');if(p.m<.35)x.push('ilgi bekliyor');
    return(p.zz?'Uyuyor':DOING[n?.doing]||'Takılıyor')+(x.length?' · '+x.join(', '):'')}
  /* ── tünekler: oturabileceği yatay kenarlar ── */
  function perches(sc){const o=[];
    if(sc==='home'){document.querySelectorAll('#pane .hm-x, .pane .hm-x').forEach((e,i)=>{if(e.offsetParent)o.push({k:'hm'+i,el:e,top:1})});
      const hm=$('.hm-b')||$('.pane .hm');if(hm&&hm.offsetParent)o.push({k:'fl',el:hm,top:0});
      /* telefonda ana ekran = kenar listesi: düğme satırının sağı, listenin dibi */
      if(!o.length)for(const [k,sel,top,a] of [['sa','.sb-acts',1,.72],['sf','.sb-l',0,0]]){const e=$(sel);if(e&&e.offsetParent)o.push({k,el:e,top,a})}}
    else{/* yazma çubuğu; misafirin ad formu ya da kapalı grup şeridi varsa onun üstü */const f=[...document.querySelectorAll('.ch-f,.ch-nm,.ch-zz')].find(e=>e.offsetParent&&e.getBoundingClientRect().width>80);if(f)o.push({k:'cf',el:f,top:1})}
    return o}
  function line(pc){const r=pc.el.getBoundingClientRect();const y=pc.top?r.top:Math.min(r.bottom,innerHeight)-2,x0=r.left+6+(r.width-12)*(pc.a||0);return{x0,x1:r.right-6,y,ok:r.width>60&&y>40&&y<innerHeight+40}}
  function scope(){const f=$('.ch-list');if(f&&f.offsetParent){const c=(typeof Chat!=='undefined'&&Chat.cur)||'';return{sc:'chat',code:c}}if($('.hm-x')?.offsetParent||$('.sb-acts')?.offsetParent)return{sc:'home'};return null}
  const showing=(p,s)=>s&&p.sc===s.sc&&(p.sc==='home'||p.code==='*'||p.code===s.code);
  /* ── sahne ── */
  const CW=150,CH=124,AX=75,AY=108;/* tuval birimi; karakter yer noktası (AX,AY) */
  const KS=()=>innerWidth<=640?.86:1.05;
  let layer=null;const LIVE=new Map(),ARR=new Set();
  function ensure(){if(layer&&layer.isConnected)return layer;layer=document.createElement('div');layer.className='mk-l';layer.setAttribute('aria-label','Mini karakterler');document.body.append(layer);return layer}
  const RIG0={f:1,sit:0,lie:0,crouch:0,lean:0,hx:0,hy:0,tilt:0,eye:1,lx:0,ly:0,mo:0,tg:0,blush:0,hap:0,aF:.12,aN:.12,as:0,st:0,ear:0,tw:.35,sw:0,jy:0,brow:0,sq:0};
  /* yay hızları (1/sn): büyük = çabuk */
  const RT={f:6,sit:4.2,lie:3,crouch:12,lean:6,hx:6,hy:5,tilt:5,eye:13,lx:6.5,ly:6.5,mo:13,tg:10,blush:3,hap:11,aF:7,aN:7,as:7,st:5,ear:6,tw:3,sw:20,jy:24,brow:8};
  function node(p){let n=LIVE.get(p.id);if(n&&n.el.isConnected)return n;const el=document.createElement('button');el.type='button';el.className='mk';el.dataset.mk=p.id;
    const cv=document.createElement('canvas');cv.className='mk-c';cv.setAttribute('aria-hidden','true');el.append(cv);ensure().append(el);const now=performance.now();
    n={el,cv,ctx:cv.getContext('2d'),k:0,dpr:0,bw:0,bh:0,r:{...RIG0},W:{},face:R()<.5?1:-1,vx:0,ph:0,amp:0,plan:[],cur:null,hist:[],ov:null,P:[],food:null,bf:null,
      bl:{nx:now+1200+R()*3000,t0:-1,dbl:0},et:{nx:now+3000+R()*6000,t0:-1,s:1},tf:{nx:now+5000,t0:-1},drag:null,fall:null,grog:0,pokes:[],x:0,y:0,sw:0,swv:0,zT:0,cT:0,lab:0,doing:''};
    n.r.f=n.face;
    if(p.zz){Object.assign(n.r,{sit:1,lie:1,eye:0,hy:4.6,aN:2.45,aF:2.45,ear:.75});start(p,n,{k:'sleep',pose:'lie'},now)}
    else n.plan=[H('sit',900),H('sit',3000+R()*3000,'look')];
    if(ARR.delete(p.id)){n.fall={y:null,vy:0,arr:1};n.r.sit=0;n.plan=[]}
    LIVE.set(p.id,n);return n}
  function size(n,k){const dpr=Math.min(2,devicePixelRatio||1);if(n.k===k&&n.dpr===dpr)return;n.k=k;n.dpr=dpr;n.bw=0;
    n.cv.width=Math.round(CW*k*dpr);n.cv.height=Math.round(CH*k*dpr);n.cv.style.width=CW*k+'px';n.cv.style.height=CH*k+'px'}
  /* dokunma alanı: ayaktayken dik, yatarken yatık */
  function hit(n){const ly=n.r.lie>.5&&!n.drag,k=n.k,bw=Math.round((ly?70:46)*k),bh=Math.round((ly?34:64)*k);if(n.bw===bw&&n.bh===bh)return;n.bw=bw;n.bh=bh;
    n.el.style.width=bw+'px';n.el.style.height=bh+'px';n.cv.style.left=(bw/2-AX*k)+'px';n.cv.style.top=(bh-AY*k)+'px'}
  /* ── etkinlikler: adım listeleri ── */
  const H=(pose,d,a,o)=>({k:'h',pose,d,a,...o});
  const WAKE=()=>[H('lie',2700,'wake',{rs:.5}),H('sit',1700,null,{rs:.42}),H('sit',1900,'yawn'),H('stand',1900,'stretch',{rs:.55}),H('stand',1300,'groggy'),H('stand',1600,'look')];
  function others(p){return L.filter(q=>q!==p&&q.sc===p.sc&&q.pk===p.pk&&(p.sc==='home'||q.code===p.code)).map(q=>q.fx)}
  /* yürüme hedefi: çoğunlukla baktığı yöne devam, en az mesafe, başka karakterin dibine değil */
  function target(p,n,span,m,min,max,from=p.fx??.5){const lo=m/span,hi=1-m/span;if(hi<=lo)return .5;const ot=others(p);let best=null;
    for(let i=0;i<7;i++){const dir=i<4?(R()<.72?n.face:-n.face):(i%2?1:-1)*n.face,d=(min+R()*(max-min))/span;let tx=from+dir*d;if(tx<lo||tx>hi)tx=from-dir*d;tx=clamp(tx,lo,hi);
      if(Math.abs(tx-from)*span<min*.6)continue;if(ot.every(o=>Math.abs(o-tx)*span>50)){best=tx;break}if(best==null)best=tx}
    return best??clamp(from,lo,hi)}
  const PLANS={
    wander(p,n,span,m){const st=[{k:'walk',fx:target(p,n,span,m,70,Math.max(110,span*.45)),sp:.85+R()*.3}];
      if(R()<.55)st.push(H('stand',900+R()*1500,R()<.6?'look':null));
      if(R()<.4)st.push({k:'walk',fx:null,min:40,max:130,sp:.8});
      st.push(H('stand',700+R()*1300,'look'));return st},
    explore(p,n,span,m){const lo=m/span+.005,hi=1-m/span-.005;let end=n.face>0?hi:lo;if(Math.abs(end-p.fx)*span<60)end=end===hi?lo:hi;
      return[{k:'walk',fx:end,sp:1},H('stand',2700,'peer'),H('stand',1700,'look'),{k:'walk',fx:null,min:60,max:160,sp:.8},H('stand',900)]},
    observe:()=>[H('sit',1100),H('sit',6000+R()*9000,'look')],
    loaf:()=>[H('sit',1200),H('loaf',8000+R()*8000,'rest',{rs:.55}),H('sit',1500,null,{rs:.6})],
    groom:()=>[H('sit',900),H('sit',3300,'groom'),...(R()<.6?[H('sit',900,'lick')]:[]),H('sit',1600,'look')],
    eat:(p,n,span,m)=>[...(R()<.5?[{k:'walk',fx:target(p,n,span,m,30,90),sp:.9},H('stand',1200,'sniff')]:[]),H('sit',900),H('sit',8600,'eat'),H('sit',1000,'lick'),H('sit',2200,'look')],
    play:()=>[H('stand',700,'spot'),H('stand',2600,'watch'),H('stand',1500,'pounce'),H('stand',1200,'happy'),H('stand',1400,'look')],
    sleep(p,n,span,m){const lo=m/span,hi=1-m/span,ot=others(p);let fx=target(p,n,span,m,30,110);
      /* rahat yer: kenara yakın ve başkalarından uzak olanı seç */
      for(const c of [lo+.02,hi-.02])if(Math.abs(c-p.fx)*span<140&&ot.every(o=>Math.abs(o-c)*span>70)&&R()<.5)fx=c;
      return[H('stand',1900,'yawn'),{k:'walk',fx,sp:.62},{k:'turn'},H('stand',650),H('sit',1900,null,{rs:.42}),...(R()<.5?[H('sit',1500,'yawn')]:[]),H('lie',2600,'settle',{rs:.3}),{k:'sleep',pose:'lie'}]}};
  /* fayda puanı (The Sims gibi): ihtiyaç ne kadar acilse o kadar ağır; son yapılan tekrar etmesin */
  function choose(p,n,span,m,rm){const e=p.e??.8,h=p.h??.3,nt=night(),narrow=span<2*m+80;
    const W={sleep:e<.2?99:e<.34?2+(.34-e)*14+(nt?2:0):nt&&e<.65?.6:0,eat:h>.9?60:h>.52?1+(h-.52)*7:0,
      wander:rm||narrow?0:.95*(.35+e),explore:rm||narrow?0:.38*e,observe:.75+(1-e)*.5,loaf:e<.6?.3+(.6-e)*2.5:.14,groom:.42,play:rm||e<.45?0:.28+(p.m??.6)*.25};
    for(const q of n.hist.slice(-2))if(W[q]<40)W[q]*=.3;
    let tot=0;for(const q in W)tot+=W[q];let r=R()*tot,pick='observe';for(const q in W){r-=W[q];if(r<=0){pick=q;break}}
    n.hist.push(pick);if(n.hist.length>6)n.hist.shift();n.doing=pick;return PLANS[pick](p,n,span,m)}
  function start(p,n,s,now){n.cur=s;s.t0=now;
    if(s.k==='turn'){n.face=-n.face;s.d=520;s.pose='stand'}
    if(s.k==='sleep'){p.zz=1;dirty=1;n.doing='sleep';const nt=night();n.wakeAt=nt?1:.9+R()*.08;n.minS=(nt?240:45)*1e3;n.maxS=(nt?1800:480)*1e3;n.zT=now+2600}
    if(s.a==='eat')n.food={k:FOOD[p.s.k],left:1,in:now,out:0,fd:n.face};
    if(s.a==='spot')spawnBf(n,now);
    if(s.a==='happy')hearts(n,3);
    if(s.a==='look')s.lk={x:0,y:0,nx:now+300};
    if(s.a==='pounce')s.x0=null;
    if(s.a==='stretch'&&!RM())sparks(n,2)}
  function finish(p,n,s,now){n.cur=null;
    if(s.a==='eat'){if(n.food)n.food.out=now;p.m=Math.min(1,(p.m??.6)+.08);dirty=1}
    if(s.k==='sleep'){p.zz=0;n.grog=now+30e3;dirty=1;n.plan=WAKE();n.doing='wake'}}
  /* plan bölünür (sevme, sürükleme): yarım kalan işin izi temizlenir */
  function interrupt(p,n,steps,now,why){const s=n.cur;if(s){if(s.k==='sleep'){p.zz=0;n.grog=now+30e3;dirty=1}if(s.a==='eat'&&n.food)n.food.out=now}
    if(n.bf&&!n.bf.gone)n.bf.gone=now;n.cur=null;n.plan=steps;if(why)n.doing=why}
  /* ── adım yürütücü ── */
  function exec(p,n,span,m,now,dt,W,rm){let s=n.cur;
    if(!s){if(!n.plan.length)n.plan=choose(p,n,span,m,rm);s=n.plan.shift();if(s.k==='walk'&&s.fx==null)s.fx=target(p,n,span,m,s.min,s.max);if(s.k==='walk'&&rm){n.cur=null;return}start(p,n,s,now)}
    const u=s.d?clamp((now-s.t0)/s.d,0,1):0;pose(W,s.pose||'stand');let done=false;
    if(s.k==='walk')done=walk(p,n,s,span,m,dt,W,now);
    else if(s.k==='sleep'){sleepW(W,n);const el=now-s.t0;done=el>n.minS&&(el>n.maxS||p.e>=n.wakeAt&&(!night()||R()<.0003))}
    else done=u>=1;
    if(s.k!=='walk')n.vx*=Math.max(0,1-dt*10);
    if(s.a)act(W,n,p,s,u,now,rm,span);
    if(done)finish(p,n,s,now)}
  const ACC=110,SPD=34;
  function walk(p,n,s,span,m,dt,W,now){const r=n.r,x=p.fx*span,tx=clamp(s.fx*span,m,span-m),d=tx-x,ad=Math.abs(d);
    if(r.sit>.28||r.lie>.08){n.vx=0;return false}/* önce kalkar */
    const dir=d>0?1:-1;if(ad>3&&dir!==n.face){if(Math.abs(n.vx)<6)n.face=dir}
    const turned=Math.abs(r.f-n.face)<.45,k=n.k;
    const vmax=SPD*k*(s.sp||1)*(.7+.3*clamp((p.e??.8)*1.3,0,1))*(now<n.grog?.62:1);
    const want=turned&&dir===n.face&&ad>.5?dir*Math.min(vmax,Math.sqrt(2*ACC*k*.8*ad)):0,a=ACC*k*dt;n.vx+=clamp(want-n.vx,-a,a);
    p.fx=clamp((x+n.vx*dt)/span,m/span,1-m/span);
    if(ad<1.5&&Math.abs(n.vx)<12){n.vx=0;return true}
    if((p.fx<=m/span+1e-4&&n.vx<0)||(p.fx>=1-m/span-1e-4&&n.vx>0)){n.vx=0;return true}
    return false}
  function pose(W,ps){if(ps==='sit')W.sit=1;else if(ps==='lie'){W.sit=1;W.lie=1;W.hy=3.6;W.aN=W.aF=2.45;W.tw=.15}else if(ps==='loaf'){W.sit=1;W.lie=.93;W.hy=2;W.aN=W.aF=2.35;W.eye=.72}}
  function sleepW(W,n){W.eye=0;W.hy=4.6;W.tilt+=.1*n.face;W.ear=.75;W.tw=.05;W.mo=.1;W.blush=.35}
  /* hareketler: u = 0..1 ilerleme; W = bu karenin hedef pozu */
  function act(W,n,p,s,u,now,rm,span){const t=now/1000,fd=n.face,an=p.s.k!=='insan';
    switch(s.a){
      case 'yawn':{const b=bell(u,.3,.68);W.mo=Math.max(W.mo,b);W.eye=Math.min(W.eye,1-b*.9);W.hy-=b*2.2;W.tilt-=fd*b*.1;W.ear=Math.max(W.ear,b*.7);W.aN+=b*.5;W.aF+=b*.4;W.brow=-b;break}
      case 'stretch':{const b=bell(u,.3,.68);W.st=b;W.as=b;W.aN=lerp(W.aN,2.5,b);W.aF=lerp(W.aF,2.5,b);W.eye=Math.min(W.eye,1-b*.85);W.mo=Math.max(W.mo,b*.55);W.hy-=b*1.4;W.tw=.6;W.ear=-b*.3;break}
      case 'eat':{const ch=(Math.sin(t*12)+1)/2;if(!an){W.aN=2.3+Math.sin(t*2.3)*.07;W.hy=.6;W.ly=.45;W.lx=fd*.45;W.mo=(u*4)%1<.35?.42:ch*.16}else{W.lean=.55;W.hy=4.8;W.ly=.9;W.lx=fd*.5;W.mo=.08+ch*.32}
        W.eye=Math.min(W.eye,.85);W.blush=.35+u*.45;W.tw=.6;if(u>.9)W.hap=1;if(n.food)n.food.left=1-u*.92;
        if(!rm&&now>n.cT){n.cT=now+380+R()*420;const fc={balik:'#8FB3D9',kemik:'#F4EBDD',havuc:'#FF8A3D',bal:'#FFB63B',elma:'#E5484D'}[n.food?.k]||'#ccc';
          n.P.push({k:'crumb',x:an?fd*17:fd*9,y:an?-7:-21,vx:(R()-.5)*14+fd*4,vy:-12-R()*10,g:150,life:1.1,t:0,s:.7+R()*.5,c:fc})}break}
      case 'lick':W.mo=.28;W.tg=1;W.hap=.8;W.blush=.7;break;
      case 'groom':if(!an){W.aN=2.95+Math.sin(t*11)*.14;W.tilt-=fd*.14;W.eye=Math.min(W.eye,.8);W.brow=.4}else{W.aN=2.35+Math.sin(t*8)*.2;W.tilt+=fd*.16;W.hy=1.6;W.lx=fd*.6;W.eye=.1;W.mo=.22;W.tg=1}break;
      case 'look':{const K=s.lk;if(now>K.nx){K.x=(R()*2-1)*(R()<.3?1:.6);K.y=(R()*2-1)*.45;K.nx=now+800+R()*1700;if(R()<.14&&n.r.lie<.3)n.face=-n.face}W.lx=K.x;W.ly=K.y;W.tilt+=K.x*.07;W.ear-=.12;break}
      case 'rest':W.eye=Math.min(W.eye,.62);W.ear=Math.max(W.ear,.3);W.tw=.25;break;
      case 'peer':W.lean=.55;W.ly=1;W.lx=fd*.6;W.hy=2;W.ear=-.35;W.tilt+=fd*.1*Math.sin(t*1.7);W.brow=.5;break;
      case 'sniff':W.lean=.4;W.hy=3.2;W.ly=.8;W.lx=fd*.5;W.mo=.04+Math.abs(Math.sin(t*18))*.05;W.ear=-.2;break;
      case 'happy':{const b=bell(u,.12,.6);W.hap=1;W.blush=1;W.mo=.5;W.as=.6;W.aN+=b*1.5;W.aF+=b*1.5;W.tw=1;W.ear=-.4;if(W.sit<.5&&!rm)W.jy=Math.sin(clamp(u/.5,0,1)*Math.PI)*7;break}
      case 'blush':W.blush=1;W.hap=Math.max(W.hap,.6*bell(u,.15,.7));break;
      case 'settle':W.eye=Math.min(W.eye,.4-u*.25);W.ear=.6;W.tw=.1;W.hy=lerp(W.hy*.4,W.hy,u);break;
      case 'wake':W.eye=kf(u,[[0,0],[.22,.38],[.32,.05],[.55,.6],[.68,.42],[1,.72]]);W.hy=lerp(4.6,.6,ease(clamp((u-.3)/.6,0,1)));W.ear=.6*(1-u);W.mo=u>.42&&u<.58?.14:0;break;
      case 'groggy':W.eye=Math.min(W.eye,.6);W.tilt+=Math.sin(t*1.3)*.06;W.ear=Math.max(W.ear,.4);break;
      case 'stir':{const b=bell(u,.2,.6);W.hap=b>.3?.9:0;W.blush=.5+b*.4;W.mo=0;break}
      case 'perk':{const b=bell(u,.2,.55);W.ear-=.7*b;W.hap=Math.max(W.hap,.5*b);W.eye=Math.max(W.eye,1.05);W.tw=1;if(W.sit<.5&&W.lie<.1&&!rm)W.jy=Math.max(W.jy,Math.sin(u*Math.PI)*5);break}
      case 'spot':W.ear=-.6;W.brow=.8;W.eye=1.15;W.mo=.2;break;
      case 'watch':W.crouch=.35;W.tw=.9;W.ear=-.5;W.eye=Math.max(W.eye,1.05);break;
      case 'pounce':{if(u<.42){W.crouch=1;W.sw=Math.sin(t*26)*.22;W.ear=-.7}
        else if(u<.78){const v=(u-.42)/.36,b=n.bf;if(s.x0==null){s.x0=p.fx;const bx=b?((b.x-n.x)/span):fd*.05;s.x1=clamp(p.fx+clamp(bx,-50/span,50/span),.02,.98)}
          W.jy=Math.sin(v*Math.PI)*20;W.as=.3;W.aN=W.aF=2.5;W.st=.3;W.ear=-.8;p.fx=lerp(s.x0,s.x1,ease(v));if(v>.4&&b&&!b.gone)b.gone=now}
        else{if(!s.landed){s.landed=1;n.r.sq=.8;dust(n,4)}W.crouch=.5*(1-(u-.78)/.22)}break}
      case 'shake':W.sw=Math.sin(t*34)*(1-u)*.9;W.ear=.3;W.eye=Math.min(W.eye,.45);break;
      case 'startle':W.eye=1.22;W.ear=-.8;W.mo=.4;W.brow=1;if(!rm)W.jy=Math.sin(clamp(u*2,0,1)*Math.PI)*5;break}}
  /* bindirmeler: uyku hâli, mahmurluk, imlece/yazana/kelebeğe bakma, kısa tepkiler */
  const PT={x:-1e4,y:-1e4,t:0},TY={x:0,y:0,t:0};
  function overlays(p,n,now,W,rm,x,y){const s=n.cur,k=n.k,busy=!s||s.k==='walk'||/^(eat|groom|lick|pounce|yawn|stretch|wake|settle)$/.test(s.a||'');
    if(!p.zz&&!n.drag){
      if((p.e??1)<.34&&!/^(yawn|stretch|happy|startle|spot|watch|pounce)$/.test(s?.a||'')){W.eye*=.66;W.ear=Math.max(W.ear,.45);W.tw*=.5;
        if(s&&s.k==='h'&&!s.a&&!n.ov&&R()<.004)n.ov={a:'yawn',t0:now,d:1800}}
      if(now<n.grog){W.eye*=.82;W.ear=Math.max(W.ear,.3)}
      /* nereye bakıyor: yazıyorsan yazma alanına, imleç yakındaysa imlece, kelebek varsa ona */
      let tx=null,ty=null;
      if(n.bf&&!n.bf.gone){tx=n.bf.x;ty=n.bf.y}
      else if(!busy&&now-TY.t<2200){tx=TY.x;ty=TY.y}
      else if(!busy&&now-PT.t<2600&&Math.hypot(PT.x-x,PT.y-y)<300){tx=PT.x;ty=PT.y}
      if(tx!=null){const dx=tx-x,dy=ty-(y-40*k);W.lx=clamp(dx/(110*k),-1,1);W.ly=clamp(dy/(110*k),-1,1)*.85;W.ear-=.15;
        if(Math.abs(dx)>40*k&&Math.sign(dx)!==n.face&&s&&s.k==='h'&&n.r.lie<.2&&s.a!=='pounce'&&now-(n.ft||0)>900){n.face=Math.sign(dx);n.ft=now}}}
    if(n.ov){const o=n.ov,u=(now-o.t0)/o.d;if(u>=1)n.ov=null;else act(W,n,p,o,u,now,rm,1)}}
  function dragW(n,W,t){Object.assign(W,{sit:0,lie:0,crouch:0,lean:0,hy:-.5,as:1,aN:2.5+Math.sin(t*5)*.1,aF:2.5+Math.cos(t*5)*.1,eye:1.15,mo:.3,brow:.8,ear:-.5,tw:.9,lx:0,ly:.6})}
  /* ── iskelet: her parametre yayla hedefe ── */
  function rig(n,W,dt,rm){const r=n.r,s=n.cur,rs=s?.rs||1;W.f=n.face;
    for(const key in RT){let k=RT[key];if(rs!==1&&(key==='sit'||key==='lie'||key==='hy'))k*=rs;
      if(key==='eye'&&s&&(s.k==='sleep'||s.a==='settle'))k=1.1;else if(key==='eye'&&(s?.a==='wake'||n.ov?.a==='stir'))k=22;
      r[key]=rm?W[key]:r[key]+(W[key]-r[key])*(1-Math.exp(-dt*k))}
    r.sq*=Math.exp(-dt*7)}
  function gait(n,dt){const sp=Math.abs(n.vx)/n.k;n.ph+=sp*dt/11*Math.PI;const tg=clamp(sp/22,0,1);n.amp+=(tg-n.amp)*(1-Math.exp(-dt*9));if(n.amp<.02)n.ph=Math.round(n.ph/Math.PI)*Math.PI}
  /* ── parçacıklar ── */
  function hearts(n,c){if(RM())return;for(let i=0;i<c;i++)n.P.push({k:'heart',x:(R()-.5)*14,y:-50-R()*6,vx:(R()-.5)*14,vy:-20-R()*10,life:1.3+R()*.4,t:-i*.18,s:3.2+R()*1.4})}
  function dust(n,c){if(RM())return;for(let i=0;i<c;i++){const s=i%2?1:-1;n.P.push({k:'dust',x:s*(6+R()*6),y:-1,vx:s*(14+R()*14),vy:-3-R()*3,life:.55+R()*.2,t:0,s:2.4+R()*1.4})}}
  function sparks(n,c){for(let i=0;i<c;i++)n.P.push({k:'spark',x:(R()-.5)*30,y:-48-R()*10,vx:0,vy:-6,life:.8,t:-i*.15,s:2.2,c:'#FFE58A'})}
  function parts(p,n,dt,now,rm){const fd=n.face,r=n.r;
    if(p.zz&&!rm&&now>n.zT){n.zT=now+1500+R()*600;n.P.push({k:'z',x:fd*(r.lie>.5?6:8),y:r.lie>.5?-30:-48,vx:fd*4+2,vy:-9,life:2.8,t:0,ph:R()*6})}
    for(const q of n.P){q.t+=dt;if(q.t<0)continue;q.x+=q.vx*dt;q.y+=q.vy*dt;if(q.g){q.vy+=q.g*dt;if(q.y>-.5){q.y=-.5;q.vy*=-.3;q.vx*=.5}}if(q.k==='heart'||q.k==='dust')q.vx*=Math.exp(-dt*2)}
    if(n.P.length)n.P=n.P.filter(q=>q.t<q.life)}
  /* kelebek (dünya koordinatında; çizerken karaktere göre) */
  function spawnBf(n,now){if(RM())return;const C=[['#FFB347','#FF7A59'],['#B794FF','#7AA2FF'],['#7FE0C2','#3DBE9E'],['#FF9FC8','#FF6F9E']][Math.floor(R()*4)];
    n.bf={x:n.x+n.face*70*n.k,y:n.y-75*n.k,vx:0,vy:0,ph:R()*6,c1:C[0],c2:C[1],a:0,gone:0}}
  function bfStep(n,dt,now,t){const b=n.bf;if(!b)return;const k=n.k;
    if(b.gone){b.vy-=60*k*dt;b.vx+=n.face*20*k*dt;b.a-=dt*.9;if(b.a<=0){n.bf=null;return}}
    else{b.a=Math.min(1,b.a+dt*2);const tx=n.x+n.face*(38+Math.sin(t*.8+b.ph)*14)*k,ty=n.y-(44+Math.sin(t*1.9+b.ph)*10)*k;b.vx+=((tx-b.x)*3-b.vx*1.6)*dt;b.vy+=((ty-b.y)*3-b.vy*1.6)*dt}
    b.x+=b.vx*dt+Math.sin(t*7+b.ph)*12*k*dt;b.y+=b.vy*dt+Math.cos(t*5.3+b.ph)*14*k*dt;
    b.x=clamp(b.x,n.x-66*k,n.x+66*k);b.y=clamp(b.y,n.y-(AY-6)*k,n.y-6*k)}
  /* ── kare döngüsü ── */
  let run=0,lastT=0;
  function frame(now){run=0;if(document.hidden)return;const rm=RM(),dt=Math.min(.05,(now-(lastT||now))/1000)||0;lastT=now;const s=scope(),k=KS(),t=now/1000;let any=false;const LN={};
    for(const p of L){const vis=showing(p,s);let n=LIVE.get(p.id);
      if(!vis){if(n){n.el.hidden=true;n.away=1}continue}
      const pcs=LN[p.sc]||(LN[p.sc]=perches(p.sc).map(pc=>({pc,ln:line(pc)})));
      const o=pcs.find(x=>x.pc.k===p.pk&&x.ln.ok)||pcs.find(x=>x.ln.ok);
      if(!o){if(n)n.el.hidden=true;continue}
      if(o.pc.k!==p.pk)p.pk=o.pc.k;
      n=node(p);any=true;if(n.el.hidden){n.el.hidden=false;if(n.away){age(p);n.away=0}}
      size(n,k);live(p,n,o.ln,now,dt,t,rm)}
    for(const [id,n] of LIVE)if(!L.some(p=>p.id===id)){n.el.remove();LIVE.delete(id)}
    if(dirty&&now-lastSave>4000)save();
    if(any)run=rm?setTimeout(()=>frame(performance.now()),250):requestAnimationFrame(frame)}
  const kick=()=>{if(!run&&L.length&&!document.hidden){lastT=0;run=requestAnimationFrame(frame)}};
  function live(p,n,ln,now,dt,t,rm){const k=n.k,span=Math.max(1,ln.x1-ln.x0),m=Math.min(span/2,24*k),W=n.W;Object.assign(W,RIG0);n.span=span;n.m=m;
    if(n.fall&&n.fall.y==null)n.fall.y=ln.y-150*k;
    needs(p,n,dt);
    if(n.drag){dragW(n,W,t);n.doing='drag'}
    else if(n.fall){n.fall.vy+=2600*dt;n.fall.y+=n.fall.vy*dt;dragW(n,W,t);W.as=.8;W.aN=W.aF=2.2;if(n.fall.y>=ln.y)land(p,n,now)}
    else exec(p,n,span,m,now,dt,W,rm);
    let x=ln.x0+clamp(p.fx??.5,0,1)*span;x=clamp(x,ln.x0+m,ln.x1-m);if(!n.drag)p.fx=(x-ln.x0)/span;let y=ln.y;
    if(n.drag){x=n.drag.x;y=n.drag.y}else if(n.fall)y=n.fall.y;
    n.x=x;n.y=y;
    overlays(p,n,now,W,rm,x,y);rig(n,W,dt,rm);gait(n,dt);
    /* sallanma (sürüklerken sarkaç) */
    const tg=n.drag?clamp(-n.drag.v*.0016,-.75,.75):0;n.swv+=((tg-n.sw)*70-n.swv*(n.drag?7:11))*dt;n.sw+=n.swv*dt;
    if(!rm){parts(p,n,dt,now,rm);bfStep(n,dt,now,t)}else{n.P.length=0;n.bf=null}
    if(n.food&&n.food.out&&now-n.food.out>500)n.food=null;
    hit(n);n.el.style.transform=`translate3d(${(x-n.bw/2).toFixed(1)}px,${(y-n.bh).toFixed(1)}px,0)`;
    render(n,p,t,now,rm,ln);
    if(now>n.lab){n.lab=now+1500;const tip=`${p.n} · ${doing(p,n)}`;if(n.el.dataset.tip!==tip){n.el.dataset.tip=tip;n.el.setAttribute('aria-label',`${p.n} (${SP[p.s.k][0].toLowerCase()}) — ${doing(p,n)}. Dokun: sev · sürükle: taşı · basılı tut ya da sağ tık: menü`)}}}
  /* bir karenin çizim girdileri (göz kırpma, kulak seğirmesi, yürüyüş, nefes) */
  function extras(n,p,now,t,rm,ln){const r=n.r,X=n.X||(n.X={});X.t=rm?0:t;
    /* göz kırpma: rastgele aralık, bazen çift */
    const B=n.bl;let bf=1;if(B.t0<0&&now>B.nx&&r.eye>.25){B.t0=now}
    if(B.t0>=0){const e=now-B.t0;bf=e<70?1-e/70:e<100?0:e<220?(e-100)/120:1;if(e>=220){B.t0=-1;if(!B.dbl&&R()<.2){B.dbl=1;B.nx=now+140}else{B.dbl=0;B.nx=now+1800+R()*4200}}}
    X.blink=bf;
    /* kulak seğirmesi (uykuda rüya) */
    const ET=n.et;if(ET.t0<0&&now>ET.nx){ET.t0=now;ET.s=R()<.5?-1:1}X.et=0;X.ets=ET.s;
    if(ET.t0>=0){const e=(now-ET.t0)/1000;if(e>.45){ET.t0=-1;ET.nx=now+(p.zz?7000+R()*12000:4000+R()*8000)}else X.et=Math.sin(e*42)*.32*(1-e/.45)}
    const TF=n.tf;if(TF.t0<0&&now>TF.nx){TF.t0=now}X.tfl=0;if(TF.t0>=0){const e=(now-TF.t0)/1000;if(e>.6){TF.t0=-1;TF.nx=now+(p.zz?9000+R()*14000:6000+R()*9000)}else X.tfl=Math.sin(e*16)*.6*(1-e/.6)}
    /* yürüyüş */
    const a=n.amp,ph=n.ph;X.la=Math.sin(ph)*.6*a;X.l1=a*2.4*Math.max(0,Math.cos(ph));X.l2=a*2.4*Math.max(0,-Math.cos(ph));X.bob=a*1.4*Math.abs(Math.cos(ph));X.asw=Math.sin(ph)*.55*a;
    X.esw=Math.sin(ph*2)*.12*a;X.hsw=-n.face*Math.sin(ph)*2*a+Math.sin(t*1.3)*.6;
    /* nefes: uykuda yavaş ve derin */
    const per=p.zz?3.8:n.amp>.3?1.4:2.7;X.br=rm?0:Math.sin(t*TAU/per)*(p.zz?1:.6);
    X.sway=!rm&&n.amp<.05&&r.sit<.3&&!n.drag?Math.sin(t*.8)*.016:0;
    X.kick=!p.zz&&r.lie>.6&&!rm?Math.max(0,Math.sin(t*2.2))*.35:0;
    X.sw=n.sw;X.apple=n.food&&p.s.k==='insan'&&!n.food.out?n.food.left:0;
    X.sh=n.drag?null:{y:n.fall&&ln?Math.max(0,(ln.y-n.y)/n.k):0,s:n.fall&&ln?clamp(1-(ln.y-n.y)/(260*n.k),.4,1):1,a:1};
    return X}
  function render(n,p,t,now,rm,ln){const c=n.ctx,k=n.k,d=n.dpr;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,n.cv.width,n.cv.height);c.setTransform(d*k,0,0,d*k,AX*d*k,AY*d*k);
    const X=extras(n,p,now,t,rm,ln);
    if(n.food&&p.s.k!=='insan')drawFood(c,n.food,now);
    drawChar(c,p.s,n.r,X);
    if(n.bf)drawBf(c,n.bf,(n.bf.x-n.x)/k,(n.bf.y-n.y)/k,t);
    if(n.P.length)drawParts(c,n.P,t)}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){const now=Date.now();L.forEach(p=>age(p,now));kick()}else if(dirty)save()});
  addEventListener('pagehide',()=>{if(dirty)save()});
  addEventListener('hashchange',()=>setTimeout(kick,200));
  let moT;new MutationObserver(()=>{clearTimeout(moT);moT=setTimeout(kick,150)}).observe(document.documentElement,{childList:true,subtree:true});
  /* ── etkileşim ── */
  const D={id:null};
  addEventListener('pointermove',e=>{PT.x=e.clientX;PT.y=e.clientY;PT.t=performance.now()},{passive:true});
  document.addEventListener('pointerdown',e=>{const el=e.target.closest?.('.mk');if(!el||e.button>0)return;const n=LIVE.get(el.dataset.mk);if(!n)return;
    Object.assign(D,{id:el.dataset.mk,sx:e.clientX,sy:e.clientY,mv:false,lpd:0,lx:e.clientX,lt:performance.now(),lp:setTimeout(()=>{if(!D.mv&&D.id){const id=D.id;D.id=null;D.lpd=1;menu(id,el)}},520)});
    try{el.setPointerCapture(e.pointerId)}catch{}});
  document.addEventListener('pointermove',e=>{if(!D.id)return;const n=LIVE.get(D.id),p=L.find(x=>x.id===D.id);if(!n||!p)return;
    if(!D.mv&&Math.hypot(e.clientX-D.sx,e.clientY-D.sy)<6)return;const now=performance.now();
    if(!D.mv){D.mv=true;clearTimeout(D.lp);const was=p.zz;interrupt(p,n,[],now,'drag');n.fall=null;n.drag={x:n.x,y:n.y,v:0,was};n.el.classList.add('drag');n.vx=0}
    const g=n.drag,dtt=Math.max(1,now-D.lt)/1000,v=(e.clientX-D.lx)/dtt;g.v=lerp(g.v,v,.35);D.lx=e.clientX;D.lt=now;g.x=clamp(e.clientX,20,innerWidth-20);g.y=clamp(e.clientY+34*n.k,70*n.k,innerHeight+20)});
  const up=e=>{clearTimeout(D.lp);if(D.lpd){D.lpd=0;return}const id=D.id;D.id=null;if(!id)return;const n=LIVE.get(id),p=L.find(x=>x.id===id);if(!n||!p)return;
    if(D.mv){n.el.classList.remove('drag');drop(p,n,e.clientX,n.drag?.y??e.clientY);return}
    if(e.type==='pointercancel')return;pet(p,n)};
  document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
  /* bırakılan yerin altındaki ilk kenara düşer */
  function drop(p,n,cx,gy){const now=performance.now(),was=n.drag?.was;n.drag=null;
    const pcs=perches(p.sc).map(pc=>({pc,ln:line(pc)})).filter(o=>o.ln.ok&&cx>=o.ln.x0-10&&cx<=o.ln.x1+10);
    const below=pcs.filter(o=>o.ln.y>=gy-24).sort((a,b)=>a.ln.y-b.ln.y);const t=below[0]||pcs.sort((a,b)=>Math.abs(a.ln.y-gy)-Math.abs(b.ln.y-gy))[0];
    if(t){p.pk=t.pc.k;p.fx=clamp((cx-t.ln.x0)/Math.max(1,t.ln.x1-t.ln.x0),0,1)}dirty=1;
    if(RM()||!t){n.fall=null;n.plan=[H('stand',600),H('stand',1500,'look')];n.doing='land';save();return}
    n.fall={y:Math.min(gy,t.ln.y),vy:0,was};save();kick()}
  function land(p,n,now){const vy=n.fall.vy,was=n.fall.was,arr=n.fall.arr;n.fall=null;n.r.sq=clamp(vy/1500,.25,1);dust(n,vy>700?6:3);n.doing='land';
    n.plan=[...(vy>900||was?[H('stand',650,'startle')]:[]),H('stand',700,'shake'),H('stand',1600,'look'),...(was?[H('stand',1200,'groggy')]:[])];if(was)n.grog=now+25e3;
    if(arr)n.plan=[H('stand',450),H('stand',1300,'happy'),H('stand',1800,'look')]}
  function pet(p,n){const now=performance.now();p.m=Math.min(1,(p.m??.6)+.1);dirty=1;
    if(n.drag||n.fall)return;
    if(p.zz){n.pokes=n.pokes.filter(t=>now-t<4500);n.pokes.push(now);
      if(n.pokes.length>=3){n.pokes=[];interrupt(p,n,WAKE(),now,'wake')}else{n.ov={a:'stir',t0:now,d:1500};hearts(n,1);n.et.nx=now}return}
    const s=n.cur;if(s&&/^(eat|pounce|yawn|stretch|wake|settle)$/.test(s.a||'')){n.ov={a:'blush',t0:now,d:1300};hearts(n,1);return}
    const ps=n.r.lie>.5?'loaf':n.r.sit>.5?'sit':'stand';interrupt(p,n,[H(ps,1300,'happy'),H(ps,1900,'look')],now,'pet')}
  document.addEventListener('contextmenu',e=>{const el=e.target.closest?.('.mk');if(!el)return;e.preventDefault();menu(el.dataset.mk,el)});
  document.addEventListener('keydown',e=>{const el=e.target.closest?.('.mk');if(!el)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();const p=L.find(x=>x.id===el.dataset.mk),n=LIVE.get(el.dataset.mk);if(p&&n)pet(p,n)}
    if(e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10')){e.preventDefault();menu(el.dataset.mk,el)}});
  /* yazarken yazma alanına bakar; mesaj gidince kulak diker, hafifçe sıçrar */
  document.addEventListener('input',e=>{if(!e.target.closest?.('.ch-f'))return;const ta=e.target.getBoundingClientRect();TY.x=ta.left+Math.min(ta.width-10,12+(e.target.value||'').split('\n').pop().length*7.5);TY.y=ta.top+14;TY.t=performance.now()},true);
  function hopAll(){const now=performance.now();for(const p of L){const n=LIVE.get(p.id);if(!n||n.el.hidden||n.drag||n.fall)continue;if(p.zz){n.et.nx=now;continue}if(!n.ov)n.ov={a:'perk',t0:now,d:900}}}
  /* ── menü: sadece durum + düzenle/kaldır (ihtiyaçları karakter kendisi karşılar) ── */
  function menu(id,anchor){const p=L.find(x=>x.id===id);if(!p||typeof Chat==='undefined'||!Chat.pop)return;
    const bar=(v,t)=>`<span class="mk-bar" title="${t}"><i style="--v:${Math.round(clamp(v,0,1)*100)}%"></i></span>`;
    const pp=Chat.pop(`<div class="ch-qa ch-qa1 ch-mm mk-m" role="menu" aria-label="${esc(p.n)}"><div class="mk-mh"><b>${esc(p.n)}</b><small>${esc(doing(p,LIVE.get(id)))}</small>
      <div class="mk-st"><span>Tokluk</span>${bar(1-(p.h??.3),'Tokluk')}<span>Enerji</span>${bar(p.e??.8,'Enerji')}<span>Keyif</span>${bar(p.m??.7,'Keyif')}</div>
      <p class="mk-hn">Kendi kendine yer, uyur, dolaşır. Dokun: sev · sürükle: taşı</p></div>
      ${p.sc==='chat'?`<button role="menuitem" data-mkm="all">${p.code==='*'?'Sadece bu sohbette dursun':'Bütün sohbetlerde dursun'}</button>`:''}
      <button role="menuitem" data-mkm="edit">Düzenle</button><button role="menuitem" data-mkm="del">Kaldır</button></div>`,anchor,'ch-qr',true);
    pp.addEventListener('click',e=>{const b=e.target.closest('[data-mkm]');if(!b)return;const k=b.dataset.mkm;
      if(k==='del'&&!b.dataset.arm){b.dataset.arm=1;b.textContent='Emin misin? Kaldır';return}
      Chat.closePop();
      if(k==='all'){p.code=p.code==='*'?((typeof Chat!=='undefined'&&Chat.cur)||'*'):'*';save()}
      if(k==='edit')editor({p});
      if(k==='del'){L=L.filter(x=>x.id!==id);save();const nn=LIVE.get(id);if(nn){if(RM())nn.el.remove();else nn.el.animate([{opacity:1,scale:1},{opacity:0,scale:.6}],{duration:220,easing:'ease-in'}).onfinish=()=>nn.el.remove();LIVE.delete(id)}}})}
  /* düzenleyici önizlemesi: aynı çizim + aynı iskelet, kısa bir gösteri döngüsü */
  function preview(cv,getSp){const n={r:{...RIG0},W:{},face:1,vx:0,ph:0,amp:0,P:[],food:null,bf:null,drag:null,fall:null,bl:{nx:0,t0:-1,dbl:0},et:{nx:0,t0:-1,s:1},tf:{nx:0,t0:-1},sw:0,k:1,x:0,y:0,plan:[],cur:null,ov:null};
    const SEQ=()=>[H('stand',2300,'look'),H('stand',1300,'happy'),H('sit',900),H('sit',3300,'groom'),H('sit',1800,'look'),H('stand',2100,'stretch',{rs:.6}),{k:'turn',pose:'stand',d:520}];
    let last=0,raf=0;const c=cv.getContext('2d');
    const step=now=>{if(!cv.isConnected)return;raf=requestAnimationFrame(step);const dt=Math.min(.05,(now-(last||now))/1000)||0;last=now;const sp=getSp(),p={s:sp,e:1,h:0,m:1,zz:0},rm=RM();
      if(!n.cur||now-n.cur.t0>=n.cur.d){if(!n.plan.length)n.plan=SEQ();const s=n.plan.shift();s.t0=now;if(s.k==='turn')n.face=-n.face;if(s.a==='look')s.lk={x:0,y:0,nx:now};if(s.a==='happy')hearts(n,2);n.cur=s}
      const W=n.W,s=n.cur;Object.assign(W,RIG0);pose(W,s.pose||'stand');if(s.a)act(W,n,p,s,clamp((now-s.t0)/s.d,0,1),now,rm,1);rig(n,W,dt,rm);if(!rm)parts(p,n,dt,now,rm);
      const dpr=Math.min(2,devicePixelRatio||1),w=cv.clientWidth||156,h=cv.clientHeight||132;if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)}
      const sc=Math.min(w/100,h/86);c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);c.setTransform(dpr*sc,0,0,dpr*sc,w/2*dpr,(h-14)*dpr);
      const X=extras(n,p,now,now/1000,rm,null);X.sh={y:0,s:1,a:1};drawChar(c,sp,n.r,X);if(n.P.length)drawParts(c,n.P,now/1000)};
    raf=requestAnimationFrame(step);return()=>cancelAnimationFrame(raf)}
  const SW={k:['#FFE0C7','#F2C29B','#D9A27A','#B97B52','#8D5A3B','#5C3A28'],h:['#1B1424','#4A2F25','#8B5A2B','#D9A441','#F4E3B5','#E5484D','#7AA2FF','#B794FF','#E9E9EE'],
    s:['#5B8DEF','#E5484D','#3DDC84','#F5C451','#B794FF','#FF7EB6','#2C2433','#F4F1EE','#FF8A3D'],p:['#34405A','#2C2433','#6B4F3A','#5B8DEF','#8E8E99','#F4F1EE'],
    f:['#F2A65A','#F4F1EE','#8E8E99','#2C2433','#C98B55','#8B5A3C','#FFE3C2','#D9A441']};
  function editor({p,sc,code}={}){document.querySelector('.mk-bg')?.remove();const isNew=!p;
    let sp=p?JSON.parse(JSON.stringify(p.s)):spec0('kedi'),name=p?p.n:NAMES.kedi[Math.floor(R()*NAMES.kedi.length)],nameT=!!p;
    const bg=document.createElement('div');bg.className='sh-bg mk-bg';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label',isNew?'Mini karakter ekle':'Karakteri düzenle');
    bg.innerHTML=`<div class="sh mk-ed"><div class="sh-h"><h2>${isNew?'Mini karakter':'Karakteri düzenle'}</h2><button class="sd-x" data-mke="x" aria-label="Kapat"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div class="sh-b"><div class="mk-top"><div class="mk-pv"><canvas aria-hidden="true"></canvas></div><div class="mk-side">
        <label class="mk-lb" for="mkn">Adı</label><input id="mkn" class="in" maxlength="16" autocomplete="off">
        <label class="mk-ph btn sec"><input type="file" accept="image/*" hidden data-mke="photo">Fotoğraftan oluştur</label><p class="mk-pst" role="status" aria-live="polite"></p></div></div>
        <div class="mk-sec"><p class="mk-lb">Tür</p><div class="mk-chips" data-g="k">${Object.entries(SP).map(([k,[n]])=>`<button type="button" data-mkk="${k}">${n}</button>`).join('')}</div></div>
        <div class="mk-sec mk-hs"><p class="mk-lb">Saç</p><div class="mk-chips" data-g="hs">${Object.entries(HS).map(([k,n])=>`<button type="button" data-mkh="${k}">${n}</button>`).join('')}</div></div>
        <div class="mk-cols"></div>
        <div class="mk-sec"><p class="mk-lb">Aksesuar</p><div class="mk-chips"><button type="button" data-mka="gl">Gözlük</button><button type="button" data-mka="ht">Şapka</button></div></div>
        </div><div class="mk-go">${isNew?`<p class="mk-wh">${sc==='chat'?'Bu sohbetin yazma çubuğuna oturur. Sonra sürükleyip başka yere koyabilirsin.':'Ana ekranda bir kenara oturur. Sonra sürükleyip başka yere koyabilirsin.'}</p>`:''}<button class="btn pri" data-mke="ok">${isNew?'Ekle':'Kaydet'}</button></div></div>`;
    document.body.append(bg);const pv=$('.mk-pv canvas',bg),inp=$('#mkn',bg),st=$('.mk-pst',bg);inp.value=name;
    const stopPv=preview(pv,()=>sp);
    const paint=()=>{bg.querySelectorAll('[data-mkk]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mkk===sp.k));bg.querySelectorAll('[data-mkh]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mkh===sp.hs));
      $('[data-mka=gl]',bg).setAttribute('aria-pressed',!!sp.gl);$('[data-mka=ht]',bg).setAttribute('aria-pressed',!!sp.ht);$('.mk-hs',bg).hidden=sp.k!=='insan';
      const parts=sp.k==='insan'?[['k','Ten','k'],['h','Saç','h'],['s','Üst','s'],['p','Alt','p']]:[['k','Tüy','f'],['h','Desen','f'],['s','Tasma','s']];
      $('.mk-cols',bg).innerHTML=parts.map(([k,n,sw])=>`<div class="mk-sec"><p class="mk-lb">${n}</p><div class="mk-sw" role="radiogroup" aria-label="${n}">${SW[sw].map(c=>`<button type="button" role="radio" aria-checked="${c.toLowerCase()===String(sp.c[k]).toLowerCase()}" data-mkc="${k}" data-v="${c}" style="--c:${c}" aria-label="${n} ${c}"></button>`).join('')}<label class="mk-cc" style="--c:${sp.c[k]}" aria-label="${n}: kendi rengin"><input type="color" value="${sp.c[k]}" data-mkc="${k}"></label></div></div>`).join('');
      if(sp.ht)sp.ht=sp.ht===true?sp.c.s:sp.ht};
    paint();
    const close=()=>{stopPv();if(RM())bg.remove();else{bg.style.pointerEvents='none';bg.animate([{opacity:1},{opacity:0}],{duration:160}).onfinish=()=>bg.remove()}};
    inp.addEventListener('input',()=>{nameT=true});
    bg.addEventListener('input',e=>{const c=e.target.closest('input[type=color][data-mkc]');if(!c)return;sp.c[c.dataset.mkc]=c.value;c.parentElement.style.setProperty('--c',c.value);bg.querySelectorAll(`[data-mkc="${c.dataset.mkc}"][role=radio]`).forEach(b=>b.setAttribute('aria-checked','false'))});
    bg.addEventListener('click',async e=>{const t=e.target;if(t===bg||t.closest('[data-mke=x]')){close();return}
      const k=t.closest('[data-mkk]');if(k){const was=sp.k;sp.k=k.dataset.mkk;if(was!==sp.k){const keep=sp.c.s;sp.c={...DEF[sp.k],s:keep};if(!nameT){inp.value=NAMES[sp.k][Math.floor(R()*NAMES[sp.k].length)]}}paint();return}
      const h=t.closest('[data-mkh]');if(h){sp.hs=h.dataset.mkh;paint();return}
      const a=t.closest('[data-mka]');if(a){if(a.dataset.mka==='gl')sp.gl=!sp.gl;else sp.ht=sp.ht?'':(sp.c.s===sp.c.k?'#2C2433':mix(sp.c.s,'#000',.15));paint();return}
      const c=t.closest('[role=radio][data-mkc]');if(c){sp.c[c.dataset.mkc]=c.dataset.v;paint();return}
      if(t.closest('[data-mke=ok]')){const nm=(inp.value||'').trim().slice(0,16)||NAMES[sp.k][0];
        if(p){p.s=sp;p.n=nm;save()}
        else{if(L.length>=MAXN){st.textContent=`En çok ${MAXN} karakter olabilir; önce birini kaldır.`;return}
          const s=scope(),np={id:Math.random().toString(36).slice(2,9),n:nm,s:sp,sc:sc||(s?.sc)||'home',code:sc==='chat'?(code||s?.code||'*'):undefined,pk:'',fx:.25+R()*.5,h:.25,e:.9,m:.8,t:Date.now(),zz:0};
          if(!RM())ARR.add(np.id);L.push(np);save()}
        close();kick();return}});
    bg.addEventListener('change',async e=>{const f=e.target.closest('[data-mke=photo]');if(!f||!f.files?.[0])return;st.textContent='Fotoğraf inceleniyor…';$('.mk-ph',bg).classList.add('busy');
      try{const r=await fromPhoto(f.files[0],sp.k);sp={...sp,...r.s,c:{...sp.c,...r.s.c}};if(r.n&&!nameT){inp.value=r.n}paint();st.textContent=r.ai?'Fotoğraftaki karakter uyarlandı.':'Fotoğrafın renkleri uyarlandı. Türü ve saçı aşağıdan seçebilirsin.'}
      catch(err){st.textContent='Bu fotoğraf açılamadı. Başka bir fotoğraf dene.'}
      finally{f.value='';$('.mk-ph',bg).classList.remove('busy')}});
    setTimeout(()=>inp.focus({preventScroll:true}),60)}
  /* ── fotoğraftan karakter ── önce Gemini (görsel → tür + renkler + saç + aksesuar); yoksa/olmazsa cihazda renk analizi */
  function loadImg(file){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{ok(im);setTimeout(()=>URL.revokeObjectURL(u),1000)};im.onerror=no;im.src=u})}
  function px(im,n){const c=document.createElement('canvas');c.width=n;c.height=n;const x=c.getContext('2d',{willReadFrequently:true});const s=Math.min(im.width,im.height);x.drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,n,n);return{c,d:x.getImageData(0,0,n,n).data}}
  /* küçük k-ortalama: bölgedeki baskın renkler (arka plan rengine benzeyenler hariç) */
  function dom(d,n,x0,y0,x1,y1,bgc,filt){const P=[];for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y*n+x)*4,c=[d[i],d[i+1],d[i+2]];if(bgc&&dist(c,bgc)<38)continue;if(filt&&!filt(c))continue;P.push(c)}
    if(!P.length)return[];let C=[P[0],P[Math.floor(P.length/2)],P[P.length-1]].map(c=>c.slice());
    for(let it=0;it<6;it++){const S=C.map(()=>[0,0,0,0]);for(const c of P){let bi=0,bd=1e9;C.forEach((q,i)=>{const dd=dist(c,q);if(dd<bd){bd=dd;bi=i}});const s=S[bi];s[0]+=c[0];s[1]+=c[1];s[2]+=c[2];s[3]++}C=S.map((s,i)=>s[3]?[s[0]/s[3],s[1]/s[3],s[2]/s[3]]:C[i]);C.cnt=S.map(s=>s[3])}
    return C.map((c,i)=>({c:hex(c),n:C.cnt?.[i]||0})).sort((a,b)=>b.n-a.n)}
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  const skin=([r,g,b])=>r>90&&g>40&&b>20&&r>g&&r>b&&r-Math.min(g,b)>15&&Math.abs(r-g)>12;
  function local(im,k){const n=48,{d}=px(im,n);let bs=[0,0,0],bn=0;for(let i=0;i<n;i++)for(const [x,y] of [[i,0],[i,n-1],[0,i],[n-1,i]]){const j=(y*n+x)*4;bs[0]+=d[j];bs[1]+=d[j+1];bs[2]+=d[j+2];bn++}const bgc=bs.map(v=>v/bn);
    const c={};if(k==='insan'){const sk=dom(d,n,14,12,34,32,bgc,skin)[0];if(sk)c.k=sk.c;const sr=rgb(sk?sk.c:'#F2C29B'),far=x=>dist(x,sr)>60;
      /* saç: üst bölgede tenden uzak baskın renk; üst giysi: alt bölgede */const hr=dom(d,n,6,0,42,20,bgc,far);if(hr[0])c.h=hr[0].c;const sh=dom(d,n,4,34,44,48,bgc,far);if(sh[0])c.s=sh[0].c;if(sh[1]&&sh[1].n>sh[0].n*.25)c.p=mix(sh[1].c,'#000',.2)}
    else{const all=dom(d,n,10,8,38,44,bgc);if(all[0]){c.k=all[0].c;c.p=all[0].c}if(all[1])c.h=all[1].c}
    return{s:{c},ai:false}}
  async function fromPhoto(file,k){const im=await loadImg(file);
    if(typeof Gem!=='undefined'&&Gem.vision&&Gem.count>0){try{const {c}=px(im,384),b64=c.toDataURL('image/jpeg',.85).split(',')[1];
      const j=await Promise.race([Gem.vision(VPROMPT,b64,'image/jpeg',VSCHEMA),new Promise((_,no)=>setTimeout(()=>no(new Error('tmo')),15000))]);const r=fromAI(j);if(r)return r}catch(e){}}
    return local(im,k)}
  const VPROMPT='Look at the main character in this photo (a person or an animal). We will draw it as a small cute chibi 2D game character. '+
    'Return JSON: species = closest of human|cat|dog|rabbit|bear; skin = main face skin color for humans or main fur color for animals (hex); hair = hair color for humans or secondary fur/marking/ear color for animals (hex); '+
    'top = color of the shirt/top (humans) or collar/accent (animals) (hex); bottom = pants/skirt color (hex, humans); eyes = eye color (hex, use #1B1424 if dark); hairStyle = short|long|curly|ponytail|bun|bald; '+
    'glasses = true if wearing glasses; hat = hat color hex or empty string; name = a cute short nickname (max 10 letters, Turkish-friendly, no emoji). Pick saturated, clearly readable colors.';
  const VSCHEMA={type:'OBJECT',properties:{species:{type:'STRING'},skin:{type:'STRING'},hair:{type:'STRING'},top:{type:'STRING'},bottom:{type:'STRING'},eyes:{type:'STRING'},hairStyle:{type:'STRING'},glasses:{type:'BOOLEAN'},hat:{type:'STRING'},name:{type:'STRING'}},required:['species','skin','hair','top']};
  const HX=/^#[0-9a-f]{6}$/i;
  function fromAI(j){if(!j||typeof j!=='object')return null;const k={human:'insan',cat:'kedi',dog:'kopek',rabbit:'tavsan',bear:'ayi'}[String(j.species||'').toLowerCase()]||'insan';
    const c={...DEF[k]};if(HX.test(j.skin))c.k=j.skin;if(HX.test(j.hair))c.h=j.hair;if(HX.test(j.top))c.s=j.top;if(HX.test(j.bottom))c.p=k==='insan'?j.bottom:c.k;else if(k!=='insan')c.p=c.k;
    if(HX.test(j.eyes)&&lum(j.eyes)<.55)c.e=j.eyes;
    const hs={short:'kisa',long:'uzun',curly:'kivircik',ponytail:'kuyruk',bun:'topuz',bald:'kel'}[String(j.hairStyle||'').toLowerCase()]||'kisa';
    const n=String(j.name||'').replace(/[^\p{L} ]/gu,'').trim().slice(0,12);
    return{s:{k,c,hs,gl:!!j.glasses,ht:HX.test(j.hat||'')?j.hat:''},n,ai:true}}
  /* ── dışa ── */
  function create(sc,code){editor({sc,code})}
  function mount(){kick()}
  /* mesaj gidince kulak diker (recap.js gibi Chat.onSend sarılır) */
  if(typeof Chat!=='undefined'&&!Chat.__mk){const o=Chat.onSend;Chat.onSend=(k,m)=>{try{setTimeout(hopAll,60)}catch{}return o?.(k,m)};Chat.__mk=1}
  /* açılışta: geçen süre işlenir */
  {const now=Date.now();L.forEach(p=>age(p,now));save();setTimeout(kick,600)}
  /* test kancaları (Denetçi ve başsız Chrome) */
  const T={st:id=>{const n=LIVE.get(id),p=L.find(x=>x.id===id);return n&&p?{doing:n.doing,step:n.cur?(n.cur.a||n.cur.k):'',pose:n.cur?.pose||'',zz:!!p.zz,e:p.e,h:p.h,m:p.m,sit:n.r.sit,lie:n.r.lie,eye:n.r.eye,vx:n.vx,face:n.face,x:n.x,y:n.y,drag:!!n.drag,fall:!!n.fall,plan:n.plan.map(s=>s.a||s.k)}:null},
    set:(id,o)=>{const p=L.find(x=>x.id===id);if(p){Object.assign(p,o);save()}},
    go:(id,name)=>{const p=L.find(x=>x.id===id),n=LIVE.get(id);if(!p||!n||!n.span)return false;const now=performance.now();
      interrupt(p,n,name==='wake'?WAKE():PLANS[name](p,n,n.span,n.m),now,name);return true}};
  return{create,mount,list:()=>L.slice(),editor,fromAI,drawChar,_t:T}})();
window.Pets=Pets;
