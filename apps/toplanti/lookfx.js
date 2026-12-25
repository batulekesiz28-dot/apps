/* Hareketli arka plan motoru (2026-12-07) — Kişiselleştir'deki çizimli (canvas) arka planlar.
   LookFX.mount(canvas, ad, {sp hız, dn yoğunluk, mx fareyle etkileşim, thumb}) → {stop(), set(o)}; LookFX.pal({acc,ink,bg,light}) renkleri verir.
   Tek requestAnimationFrame döngüsü bütün tuvalleri çizer; sekme arkadayken durur; tuval sayfadan çıkınca kendiliğinden biter.
   “Hareketi azalt” açıksa ya da Görünüm › Hareket kapalıysa tek kare çizip durur. Sahneler SC'de: init(S) bir kez (ve boyut değişince), frame(S,dt,t) her karede. */
const LookFX=(()=>{
  let W=null;const toW=(t,...a)=>{if(W&&W.ok&&!W.dead)W.w.postMessage({t,a})}; /* ayrı iş parçacığı (dosyanın sonu, `WK`) */
  const TAU=Math.PI*2,R=Math.random,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t;
  const rgb=h=>{h=String(h||'#7aa2ff').replace('#','');if(h.length===3)h=h.replace(/./g,'$&$&');const n=parseInt(h,16)||0;return[n>>16&255,n>>8&255,n&255]};
  const mixc=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
  const css=(c,a=1)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;
  let P=null,PV=0,PO=null;
  function pal(o){PO=o;toW('pal',o);const acc=rgb(o.acc),ink=rgb(o.ink||'#f3f4f8'),bg=rgb(o.bg||'#0b0c10');
    P={acc,ink,bg,light:!!o.light,c2:mixc(acc,[255,95,162],.55),c3:mixc(acc,[60,224,192],.5),warm:mixc(acc,[255,214,120],.6),white:[255,255,255]};
    PD=P.light?{...P,acc:deep(P.acc),c2:deep(P.c2),c3:deep(P.c3),warm:deep(mixc(P.warm,[230,140,40],.5)),white:mixc(ink,acc,.3)}:P;PV++}
  /* 2026-12-12 (kullanıcı: “açık temada evren sahneleri soluk”): gece göğü sahneleri ışığı TOPLAYARAK ('lighter') çizer → açık zeminde açık renk = görünmez.
     Açık temada INK sahneleri “mürekkep” kipinde çizilir: renkler kendi tonlarının koyu-doygun hâli (PD, deep()), 'lighter' → 'multiply' (üst üste binen yer koyulaşır).
     Sahne kodu değişmez: döngü çizim sırasında P'yi PD ile değiştirir, tuval bağlamında globalCompositeOperation ayarlayıcısı 'lighter'ı çevirir (inkCtx). */
  let PD=null;const INK=new Set(['galaksi','sarmal','carpisma','kume','kuasar','warp','nebula']);
  function deep(c){let[r,g,b]=c.map(v=>v/255);const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;let h=0,S0=0;
    if(d){S0=d/(1-Math.abs(2*l-1));h=mx===r?((g-b)/d+6)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60}
    const L=clamp(l*.62,.3,.44),S=Math.max(S0,.62),C=(1-Math.abs(2*L-1))*S,X=C*(1-Math.abs(h/60%2-1)),m=L-C/2;
    const q=h<60?[C,X,0]:h<120?[X,C,0]:h<180?[0,C,X]:h<240?[0,X,C]:h<300?[X,0,C]:[C,0,X];return q.map(v=>Math.round((v+m)*255))}
  const GCO=Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,'globalCompositeOperation');
  /* mürekkep kipinde ince parçacıklar açık zeminde yine silik kalıyordu → kare bitince tuval kendi üstüne bir kez daha basılır (örtücülük ~2 kat).
     İz bırakan (tuvali her karede silmeyen) sahnelerde YAPILMAZ — birikir (INKT). */
  const INKT=new Set(['warp']);
  function inkBoost(S){const c=S.c;c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=.85;c.globalCompositeOperation='source-over';c.drawImage(S.cv,0,0);c.restore()}
  function inkCtx(c){if(c.__ik||!GCO)return;c.__ik=1;Object.defineProperty(c,'globalCompositeOperation',{configurable:true,get(){return GCO.get.call(this)},set(v){GCO.set.call(this,this.__ink&&v==='lighter'?'multiply':v)}})}
  pal({acc:'#7aa2ff'});
  const M={x:-1e4,y:-1e4,t:0};
  addEventListener('pointermove',e=>{M.x=e.clientX;M.y=e.clientY;M.t=performance.now()},{passive:true});
  addEventListener('pointerleave',()=>{M.t=0});
  /* basılı tutma (HD), engeller (OB: ekrandaki sohbet balonları/paneller, ekran koordinatı) ve odak noktası (FOC: arayüzün kapatmadığı boş alan) */
  const HD={on:0,x:0,y:0,t0:0,em:0};let OB=[];const FOC={x:.76,y:.6,r:.7,cx:null,cy:null,set:0,a:1};
  const hk=()=>HD.on?clamp((performance.now()-HD.t0)/2200,0,1):0;
  /* 2026-12-09 (kullanıcı: “basılı tutunca zirveye ulaşsın, bırakınca eski hâline dönsün”): her sahnenin tutma ENERJİSİ S.he 0..1.
     Basılıyken yumuşak eğriyle (~2.2 sn) zirveye çıkar, bırakınca ~1.3 sn'de yumuşakça 0'a iner (henv). Sahneler tutma etkisini KALICI durum
     değiştirerek değil S.he ile çizer; konumlar disp() ile sadece ÇİZİLDİĞİ yerde kayar → bırakınca her şey kendi yerine döner. Tutma noktası S.hpx/S.hpy. */
  const ease=k=>k*k*(3-2*k);
  function henv(S,dt){const tk=HD.on?ease(hk()):0,e=S.he;S.he=tk>=e?tk:e+(tk-e)*(1-Math.pow(.1,dt));if(S.he<.002)S.he=0;if(HD.on&&S.rect){S.hpx=HD.x-S.rect.left;S.hpy=HD.y-S.rect.top}}
  /* tutma noktasına doğru çekme (pull 0..1) + girdap (tw radyan): ekranda çizilecek yer; asıl konum değişmez */
  function disp(S,x,y,R0,pull,tw=0){const e=S.he;if(!e||S.hpx==null)return[x,y];const dx=x-S.hpx,dy=y-S.hpy,d=Math.hypot(dx,dy);if(d>=R0||d<.01)return[x,y];
    const q=1-(d/R0)*(d/R0),f=e*q*q,r=d*(1-pull*f),a=Math.atan2(dy,dx)+tw*f;return[S.hpx+Math.cos(a)*r,S.hpy+Math.sin(a)*r]}
  /* yerel (tuval) koordinata çevrilmiş engeller */
  const obs=S=>{if(S.thumb||!OB.length||!S.rect)return null;if(S.obv!==OB){S.obv=OB;const L=S.rect.left,T=S.rect.top;S.ob=OB.map(o=>({l:o.l-L,t:o.t-T,r:o.r-L,b:o.b-T}))}return S.ob};
  /* balonlarla konuşma (2026-12-21, bubfx.js): sahne bir balona çarptığında / patladığında / ritimde dinleyicilere ekran koordinatıyla haber verir */
  const LS=new Set();const emit=(S,t,x,y,k=1,col)=>{if(!LS.size||S.thumb||!S.rect)return false;let r=false;for(const f of LS)try{r=f(t,S.rect.left+x,S.rect.top+y,k,col)===true||r}catch{}return r}; /* true = balon karşıladı */
  const hitTop=(ob,x,y0,y1)=>{if(!ob)return null;for(const o of ob)if(x>o.l+2&&x<o.r-2&&y0<=o.t&&y1>=o.t)return o;return null};
  const inside=(ob,x,y)=>{if(!ob)return null;for(const o of ob)if(x>o.l&&x<o.r&&y>o.t&&y<o.b)return o;return null};
  const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='off';
  /* yumuşak gürültü (değer gürültüsü, 2B) — akım alanı ve dalgalar için */
  const NP=new Uint8Array(512);{const p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(R()*(i+1));[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<512;i++)NP[i]=p[i&255]}
  const fade=t=>t*t*t*(t*(t*6-15)+10),grad=(h,x,y)=>{const g=h&3;return(g&1?-x:x)+(g&2?-y:y)};
  function noise(x,y){const X=Math.floor(x)&255,Y=Math.floor(y)&255;x-=Math.floor(x);y-=Math.floor(y);const u=fade(x),v=fade(y),a=NP[X]+Y,b=NP[X+1]+Y;
    return lerp(lerp(grad(NP[a],x,y),grad(NP[b],x-1,y),u),lerp(grad(NP[a+1],x,y-1),grad(NP[b+1],x-1,y-1),u),v)*.7}
  /* yumuşak ışık lekesi (önceden çizilmiş küçük tuval) */
  const SPR=new Map();
  function glow(c,soft=.5){const k=c.join()+soft;let s=SPR.get(k);if(s)return s;s=document.createElement('canvas');s.width=s.height=64;const x=s.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,css(mixc(c,[255,255,255],.5),1));g.addColorStop(soft*.35,css(c,.8));g.addColorStop(1,css(c,0));x.fillStyle=g;x.fillRect(0,0,64,64);if(SPR.size>60)SPR.clear();SPR.set(k,s);return s}
  /* renkli sis lekesi: beyaz merkez YOK (üst üste binince griye dönmesin) — bulutsu */
  function haze(c){const k='hz'+c.join();let s=SPR.get(k);if(s)return s;s=document.createElement('canvas');s.width=s.height=64;const x=s.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,css(c,.85));g.addColorStop(.4,css(c,.45));g.addColorStop(.75,css(c,.12));g.addColorStop(1,css(c,0));x.fillStyle=g;x.fillRect(0,0,64,64);SPR.set(k,s);return s}
  const area=S=>S.w*S.h/(1280*800);
  const cnt=(S,base,min=6)=>Math.max(min,Math.round(base*S.dn*Math.min(1.6,area(S))));
  /* 2026-12-10 yeni sahnelerin ortak parçaları: odak noktası (arayüzün kapatmadığı boş alana yumuşakça kayar), açı farkı, dağ silueti, 3B çokyüzlüler */
  function fcs(S,dt,wx=.72){const wide=!S.thumb&&S.w>1000,fx=S.thumb?.5:FOC.set?FOC.x:wide?wx:.5,fy=S.thumb?.5:FOC.set?FOC.y:.5,fr=S.thumb?.62:FOC.set?FOC.r:wide?.68:.6,k=S.fx0==null||S.thumb?1:S.lk?0:Math.min(1,dt*1.5);
    const fa=S.thumb||!FOC.set?1:FOC.a;S.fx0=S.fx0==null?fx:S.fx0+(fx-S.fx0)*k;S.fy0=S.fy0==null?fy:S.fy0+(fy-S.fy0)*k;S.fr0=S.fr0==null?fr:S.fr0+(fr-S.fr0)*k;S.fa0=S.fa0==null?fa:S.fa0+(fa-S.fa0)*k;
    /* 2026-12-10 (kullanıcı: “bazen çok küçük kalabiliyor, büyüt”): boşluk dar olsa da en az kısa kenarın %34'ü */
    return{x:S.w*S.fx0,y:S.h*S.fy0,r:Math.min(S.w,S.h)*Math.max(S.fr0,S.thumb?0:.42),a:S.fa0}}
  const adiff=(a,b)=>{let d=(a-b)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d};
  const ridge=(n,amp,seed)=>Array.from({length:n+1},(_,i)=>{const u=i/n;return Math.max(0,Math.sin(u*9+seed)*.5+Math.sin(u*23+seed*2)*.3+Math.sin(u*3.1+seed)*.6)*amp+amp*.15});
  const hills=(c,arr,w,h,col,off=0)=>{c.fillStyle=col;c.beginPath();c.moveTo(-40,h);arr.forEach((v,i)=>c.lineTo(-40+i/(arr.length-1)*(w+80)+off,h-v*h));c.lineTo(w+40,h);c.closePath();c.fill()};
  const POLY=(()=>{const f=(1+Math.sqrt(5))/2,V={ico:[[0,1,f],[0,1,-f],[0,-1,f],[0,-1,-f],[1,f,0],[1,-f,0],[-1,f,0],[-1,-f,0],[f,0,1],[f,0,-1],[-f,0,1],[-f,0,-1]],
      okta:[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],kup:[[1,1,1],[1,1,-1],[1,-1,1],[1,-1,-1],[-1,1,1],[-1,1,-1],[-1,-1,1],[-1,-1,-1]],tetra:[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]]},out={};
    const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
    for(const k in V){const m=Math.max(...V[k].map(p=>Math.hypot(...p))),v=V[k].map(p=>p.map(x=>x/m)),E=[];let md=1e9;
      for(let i=0;i<v.length;i++)for(let j=i+1;j<v.length;j++)md=Math.min(md,dist(v[i],v[j]));
      for(let i=0;i<v.length;i++)for(let j=i+1;j<v.length;j++)if(dist(v[i],v[j])<md*1.01)E.push([i,j]);out[k]={v,e:E}}return out})();
  const rot3=(p,a)=>{let [x,y,z]=p;const[ca,sa,cb,sb,cc,sc]=[Math.cos(a[0]),Math.sin(a[0]),Math.cos(a[1]),Math.sin(a[1]),Math.cos(a[2]),Math.sin(a[2])];
    [y,z]=[y*ca-z*sa,y*sa+z*ca];[x,z]=[x*cb+z*sb,-x*sb+z*cb];[x,y]=[x*cc-y*sc,x*sc+y*cc];return[x,y,z]};

  /* 2026-12-12c gerçekçi gezegenler (kullanıcı: “çok daha gerçekçi gezegenler”) — yorunge sahnesi.
     ptex(k): döşenebilir yüzey haritası (enlem-boylam, 192×96, bir kez üretilir, tema renginden bağımsız gerçek renkler; A kanalı = Dünya'nın gece ışıkları).
     psph(k,D,pole,rot,L,o): haritayı küreye giydirir (dik izdüşüm, eksen eğikliği `pole`, dönüş `rot`), güneş yönüne göre gündüz/gece (evre), kenar kararması, atmosfer halesi → o.cv tuvali.
     pring(c,X,Y,r,q,sb,front,lit): Satürn halkası bantları (C, B, Cassini boşluğu, A, Encke), önü/arkası ayrı çizilir. */
  const PTX={},PW=192,PH=96;
  const PCR=k=>{const a=[];let s=k.length*977;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<(k==='merkur'||k==='ay'?46:0);i++)a.push([r(),.12+r()*.76,.008+Math.pow(r(),3)*.06]);return a};
  const PTS={};/* harita satır satır, kare başına küçük süre bütçesiyle üretilir (ilk açılışta takılma olmasın); bitince PTX[k] */
  function ptex(k,until=Infinity){if(PTX[k])return PTX[k];const st=PTS[k]||(PTS[k]={d:new Uint8ClampedArray(PW*PH*4),j:0}),d=st.d,sd=k.length*3.7;
    const fb=(u,v,f,o=4,s=0)=>{let t=0,a=.5,F=f;for(let i=0;i<o;i++){const y=v*F+s+sd+i*7.3;t+=a*(noise(u*F,y)*(1-u)+noise((u-1)*F,y)*u);a*=.5;F*=2}return t};
    const mx=(a,b,t)=>{t=clamp(t,0,1);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]},sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},CR=PCR(k);
    for(;st.j<PH&&performance.now()<until;st.j++){const j=st.j,v=j/PH,lat=(.5-v)*Math.PI,al=Math.abs(lat);for(let i=0;i<PW;i++){const u=i/PW;let col,L=0;
      if(k==='merkur'||k==='ay'){const n=fb(u,v,5,5);let g=k==='ay'?150+n*70:128+n*95;if(k==='ay'){const m=fb(u,v,2,3,40);if(m>.08)g-=48*sm(.08,.22,m)}
        for(const[cu,cv,cr]of CR){let du=Math.abs(u-cu);du=Math.min(du,1-du);const dd=Math.hypot(du*Math.cos(lat)*2,(v-cv))/cr;if(dd<1.25)g+=dd<.85?-26*(1-dd*.6):38*(1-Math.abs(dd-1.02)/.23)}
        col=k==='ay'?[g,g,g*1.02]:[g*1.02,g*.95,g*.86]}
      else if(k==='venus'){const w=fb(u,v,2,3,9),n=fb(u+w*.3,v*1.4,3,5);col=mx([196,160,96],[248,232,192],.55+n*1.1);const b=fb(u*.4,v*5,2,3,3);col=mx(col,[222,190,128],.3+b)}
      else if(k==='dunya'){const h=fb(u,v,2.2,6)+.08*Math.cos(lat*2.4),land=h>.05;const cl=fb(u*1.2+.3,v*1.6,3,5,20)+.1*Math.cos(lat*6);
        if(land){const g2=fb(u,v,6,3,5),dry=sm(.2,.05,al)*.7+g2*.8;col=mx([46,92,38],[150,128,82],dry);if(h>.32)col=mx(col,[120,110,96],(h-.32)*4);if(al>1.15)col=[236,240,245];L=sm(.1,.3,g2+h*.4)*sm(1.2,.6,al)*230}
        else{col=mx([6,26,74],[18,72,138],sm(-.4,.05,h));if(al>1.28)col=[228,236,244]}
        col=mx(col,[250,252,255],sm(.02,.3,cl)*.92)}
      else if(k==='mars'){const n=fb(u,v,3,5),m=fb(u,v,1.6,3,11);col=mx([168,72,36],[214,128,76],.5+n*1.2);if(m<-.08)col=mx(col,[96,50,34],sm(-.08,-.3,m)*.8);if(al>1.3+n*.2)col=[240,234,230]}
      else if(k==='jupiter'||k==='saturn'){const sat=k==='saturn',tb=v*(sat?20:15)+fb(u,v*2,sat?3:4,4)*(sat?.7:2.6),b=Math.sin(tb)*.5+.5;
        col=sat?mx([196,164,104],[238,218,168],b):mx([168,118,82],[238,222,196],b);if(!sat&&Math.sin(tb*.5+1)>.75)col=mx(col,[190,134,96],.55);
        if(!sat){let du=Math.abs(u-.32);du=Math.min(du,1-du);const e2=Math.hypot(du/.07,(v-.66)/.04);if(e2<1.3){const sw=fb(u*3,v*3,4,2,30);col=mx(col,[196,98,64],sm(1.3,.6,e2+sw*.6))}}
        col=mx(col,sat?[180,160,120]:[150,130,120],sm(1.1,1.5,al))}
      else if(k==='uranus'){const b=fb(u*.3,v*6,2,3);col=mx([150,206,216],[196,232,236],.5+b*.8+sm(.8,1.4,lat)*.3)}
      else{const tb=v*10+fb(u,v*2,3,3)*1.4,n=fb(u,v,4,4,7);col=mx([40,74,190],[84,130,232],Math.sin(tb)*.5+.5);let du=Math.abs(u-.6);du=Math.min(du,1-du);const e2=Math.hypot(du/.06,(v-.62)/.035);if(e2<1)col=mx(col,[24,40,120],1-e2);if(n>.24)col=mx(col,[230,240,255],(n-.24)*4)}
      const o=(j*PW+i)*4;d[o]=col[0];d[o+1]=col[1];d[o+2]=col[2];d[o+3]=L}}
    if(st.j<PH)return null;delete PTS[k];return PTX[k]=d}
  const PATM={dunya:[[110,170,255],.85],venus:[[255,236,190],.7],uranus:[[170,230,240],.45],neptun:[[120,160,255],.5],jupiter:[[230,210,180],.25],saturn:[[240,220,170],.22],mars:[[255,170,120],.25]};
  function psph(k,D,pole,rot,L,o){const T=PTX[k],now=performance.now();if(o.cv&&o.cv.width===D&&now-o.t<66)return o.cv;o.t=now;if(!o.cv||o.cv.width!==D){o.cv=document.createElement('canvas');o.cv.width=o.cv.height=D;o.cx=o.cv.getContext('2d');o.id=o.cx.createImageData(D,D)}
    const d=o.id.data,[px,py,pz]=pole,qa=Math.atan2(px,-py),e1x=Math.cos(qa),e1y=Math.sin(qa),e2x=py*0-pz*e1y,e2y=pz*e1x-px*0,e2z=px*e1y-py*e1x,[lx,ly,lz]=L,
      atm=PATM[k],gas=k==='jupiter'||k==='saturn'||k==='uranus'||k==='neptun',amb=.075,h=D/2;
    for(let y=0;y<D;y++){const ny=(y+.5-h)/h;for(let x=0;x<D;x++){const nx=(x+.5-h)/h,r2=nx*nx+ny*ny,o4=(y*D+x)*4;if(r2>1.04){d[o4+3]=0;continue}
      const r=Math.sqrt(r2),a=clamp((1-r)*h+.5,0,1),nz=Math.sqrt(Math.max(0,1-r2)),la=Math.asin(clamp(nx*px+ny*py+nz*pz,-1,1)),lo=Math.atan2(nx*e1x+ny*e1y,nx*e2x+ny*e2y+nz*e2z)+rot;
      let u=lo/TAU;u-=Math.floor(u);const ti=((Math.min(PH-1,Math.max(0,Math.floor((.5-la/Math.PI)*PH)))*PW)+Math.floor(u*PW)%PW)*4,
        df=nx*lx+ny*ly+nz*lz,lit=clamp((df+.1)/.38,0,1),sl=lit*lit*(3-2*lit),limb=gas?.5+.5*Math.pow(nz,.6):.72+.28*nz,f=amb+sl*limb*1.08;
      let R0=T[ti]*f,G0=T[ti+1]*f,B0=T[ti+2]*f;if(T[ti+3]){const n=T[ti+3]*(1-sl)*.85;R0+=n;G0+=n*.78;B0+=n*.42}
      if(atm){/* ışık arkadan gelince (önden geçerken) atmosfer kenarda parlak halka olur */const rim=Math.pow(1-nz,2.2)*atm[1]*(sl*.95+.05)*1.4+Math.pow(1-nz,4)*atm[1]*Math.max(0,-lz)*1.6;R0+=atm[0][0]*rim;G0+=atm[0][1]*rim;B0+=atm[0][2]*rim}
      d[o4]=R0;d[o4+1]=G0;d[o4+2]=B0;d[o4+3]=a*255}}
    o.cx.putImageData(o.id,0,0);return o.cv}
  const PRB=[[1.24,1.52,.16,[150,136,112]],[1.52,1.95,.78,[222,204,168]],[1.95,2.02,.05,[150,140,120]],[2.02,2.26,.55,[200,184,150]],[2.26,2.29,.08,[150,140,120]],[2.29,2.32,.42,[196,180,148]]];
  function pring(c,X,Y,r,q,sb,front,lit){c.save();c.translate(X,Y);c.rotate(q);c.scale(1,Math.max(.04,sb));
    for(const[a,b,al,col]of PRB){c.strokeStyle=css(mixc(col,[0,0,0],.55*(1-lit)),al);c.lineWidth=(b-a)*r;c.beginPath();c.arc(0,0,(a+b)/2*r,front?0:Math.PI,front?Math.PI:TAU);c.stroke()}c.restore()}
  /* 2026-12-12 kuasar diski dokusu: yüzden bakılan disk (iç kenar .15), sıcaklık rengi içten dışa (beyaz-sıcak → tema sıcak → tema soğuk), ince türbülans halkaları,
     Doppler ışınlaması (yaklaşan +x tarafı parlak ve mavimsi, uzaklaşan sönük ve kızıl). Tema renkleri değişince bir kez yeniden üretilir (~8 ms). */
  const QD={};
  function qdisk(hot,mid,out,blu,red){const k=[hot,mid,out,blu,red].join('|');if(QD.k===k)return QD.cv;const N=320,cv=document.createElement('canvas');cv.width=cv.height=N;
    const x=cv.getContext('2d'),id=x.createImageData(N,N),d=id.data,h=N/2,mx=(a,b,t)=>mixc(a,b,clamp(t,0,1));
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const X=(i+.5-h)/h,Y=(j+.5-h)/h,r=Math.hypot(X,Y),o=(j*N+i)*4;if(r<.15||r>1){d[o+3]=0;continue}
      const ca=X/r,t=(r-.15)/.85,edge=clamp((r-.15)/.03,0,1),fall=Math.pow(.17/Math.max(.17,r),1.6)*(1-t*t*t),
        rg=.7+.3*(.5+.5*(Math.sin(r*97)*.5+Math.sin(r*41+1.3)*.3+Math.sin(r*173+.4)*.2)),bm=Math.pow(1+.5*ca,2)/1.5;
      let col=t<.1?mx(hot,mid,t/.1):mx(mid,out,(t-.1)/.55);col=ca>0?mx(col,blu,ca*.35):mx(col,red,-ca*.45);
      d[o]=col[0];d[o+1]=col[1];d[o+2]=col[2];d[o+3]=clamp(edge*fall*rg*bm,0,1)*255}
    x.putImageData(id,0,0);QD.k=k;QD.cv=cv;return cv}
  /* ── kar/yağmur parçaları (2026-12-22) ── */
  const mkc=(w,h)=>{const v=document.createElement('canvas');v.width=Math.max(1,Math.round(w));v.height=Math.max(1,Math.round(h));return v};
  /* yumuşak katman: bulanık büyük lekeler (gaz, perde, ışık) ekranın k'da biri boyda çizilip bir kez büyütülür — gözle aynı, doldurulan piksel k² kat az (2026-12-25 bilgisayar akıcılığı) */
  function yum(S,key,k,fn){if(S.thumb)k=1;const W=Math.max(1,Math.ceil(S.w/k)),H=Math.max(1,Math.ceil(S.h/k));let o=S[key];if(!o||o.v.width!==W||o.v.height!==H){const v=mkc(W,H);o=S[key]={v,g:v.getContext('2d')}}
    const g=o.g;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,W,H);g.setTransform(W/S.w,0,0,H/S.h,0,0);fn(g,W,H);return o.v}
  /* çok sayıda nokta: renk bir kez, saydamlık sayı olarak (her noktada renk yazısı ayrıştırılmaz) */
  const sa=(c,a)=>{c.globalAlpha=a>0?a<1?a:1:0};
  const h0=S=>S.h*.85; /* yağmurda ıslak yerin başladığı çizgi */
  /* gök + sis içinde çam sırası + yer: küçük tuvale çizilip büyütülür → kendiliğinden odak dışı; üstüne ince gren (koyu degradede bant olmasın) */
  function wxLand(S){const{w,h,C,q}=S,L=P.light,W=Math.max(60,w),H=Math.max(40,h),v=mkc(W*Math.min(1,S.dpr),H*Math.min(1,S.dpr)),x=v.getContext('2d');x.scale(v.width/W,v.height/H);
    let sd=7;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647,g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,css(C.t));g.addColorStop(.5,css(C.m));g.addColorStop(.86,css(C.b));g.addColorStop(1,css(C.b));x.fillStyle=g;x.fillRect(0,0,W,H);
    {const r=Math.max(W,H)*.75,l=x.createRadialGradient(S.lx*W,S.ly*H,0,S.lx*W,S.ly*H,r),k=L?[255,255,255]:mixc([150,176,226],P.acc,.2);l.addColorStop(0,css(k,L?.5:.27));l.addColorStop(.35,css(k,L?.22:.11));l.addColorStop(1,css(k,0));x.fillStyle=l;x.fillRect(0,0,W,H)}
    const base=H*.86;
    const row=(ds,yb,hh,col,gap)=>{const t=mkc(W/ds,H/ds),c=t.getContext('2d');c.scale(1/ds,1/ds);c.fillStyle=css(col);
      for(let X=-hh*.3;X<W+hh*.3;X+=gap*(.45+rn()*1.1)){const th=hh*(.5+rn()*.62)*(.8+.35*Math.sin(X/W*7+hh)),y1=yb+8+rn()*6,bw=th*(.17+rn()*.05);c.beginPath();c.moveTo(X,y1-th);let y=y1-th;const n=9;for(let i=1;i<=n;i++){const k=i/n;y=y1-th+th*k;const b=bw*Math.pow(k,.85);c.lineTo(X+b*(.92+rn()*.2),y);c.lineTo(X+b*.55,y-th*.012)}for(let i=n;i>0;i--){const k=i/n;y=y1-th+th*k;const b=bw*Math.pow(k,.85);c.lineTo(X-b*.55,y-th*.012);c.lineTo(X-b*(.92+rn()*.2),y)}c.closePath();c.fill()}
      c.fillRect(-9,yb+2,W+18,H);x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(t,0,0,W,H)};
    const fog=(y,a)=>{const f=x.createLinearGradient(0,y-H*.24,0,y+H*.06);f.addColorStop(0,css(C.b,0));f.addColorStop(1,css(C.b,a));x.fillStyle=f;x.fillRect(0,y-H*.24,W,H)};
    row(S.thumb?2:11,base-H*.03,H*.13,mixc(C.b,C.tr,.26),H*.02);fog(base,.6);row(S.thumb?1.6:7,base+H*.005,H*.185,mixc(C.b,C.tr,.5),H*.036);fog(base+H*.01,.62);
    {const y=h0(S)*H/h,a=x.createLinearGradient(0,y-H*.015,0,H);a.addColorStop(0,css(C.g,0));a.addColorStop(.12,css(C.g,.92));a.addColorStop(1,css(mixc(C.g,C.t,.5)));x.fillStyle=a;x.fillRect(0,y-H*.015,W,H);
      /* ışığın ıslak yerdeki dikey yansıması */x.globalCompositeOperation=L?'source-over':'lighter';for(let i=0;i<26;i++){const u=rn(),X=S.lx*W+(rn()-.5)*W*.5*(.4+u),Y=y+(H-y)*u,r=W*(.03+rn()*.07);x.globalAlpha=(L?.2:.1)*(1-u*.5);x.drawImage(haze(C.hz),X-r,Y-r*.09,r*2,r*.18)}x.globalAlpha=1;x.globalCompositeOperation='source-over'}
    if(!S.thumb){const n=mkc(160,160),c=n.getContext('2d'),d=c.createImageData(160,160);for(let i=0;i<d.data.length;i+=4){const z=R()<.5?0:255;d.data[i]=d.data[i+1]=d.data[i+2]=z;d.data[i+3]=R()*5}c.putImageData(d,0,0);x.setTransform(1,0,0,1,0,0);x.fillStyle=x.createPattern(n,'repeat');x.fillRect(0,0,v.width,v.height)}
    return v}
  /* kar tanesi: yumuşak kenarlı, sade yuvarlak. Açık temada beyaz tane görünsün diye kenarında ince mavi gölge */
  const WXF={};
  function wxTane(L){const K=L?'l':'d';if(WXF[K])return WXF[K];const v=mkc(32,32),c=v.getContext('2d');if(L){const g=c.createRadialGradient(16,16,8,16,16,16);g.addColorStop(0,'rgba(84,112,160,.42)');g.addColorStop(1,'rgba(84,112,160,0)');c.fillStyle=g;c.fillRect(0,0,32,32)}
    const w=L?[255,255,255]:[240,245,255],R0=L?11:16,g=c.createRadialGradient(16,16,0,16,16,R0);g.addColorStop(0,css(w,1));g.addColorStop(.55,css(w,.95));g.addColorStop(1,css(w,0));c.fillStyle=g;c.fillRect(0,0,32,32);return WXF[K]=v}
  /* yağmur izi: iki ucu sönen, kenarı yumuşak ince şerit (alt ucu daha parlak) */
  function wxStreak(col){const k='st'+col.join();let s=SPR.get(k);if(s)return s;s=mkc(8,96);const x=s.getContext('2d'),d=x.createImageData(8,96);for(let j=0;j<96;j++)for(let i=0;i<8;i++){const v=j/95,e=Math.pow(v,1.5)*clamp((1-v)*9,0,1),u=Math.abs(i-3.5)/4,o=(j*8+i)*4;d.data[o]=col[0];d.data[o+1]=col[1];d.data[o+2]=col[2];d.data[o+3]=255*e*Math.pow(Math.max(0,1-u*u),1.6)}x.putImageData(d,0,0);SPR.set(k,s);return s}
  const SC={
    /* Galaksi: üç kollu sarmal, merkez yavaş döner; dış kollar daha yavaş (gerçek galaksi gibi) */
    galaksi:{op:.95,click(S){S.kv=(S.kv||0)+2.2},init(S){const n=cnt(S,1600,250);S.st=Array.from({length:n},()=>{const r=Math.pow(R(),1.7),arm=Math.floor(R()*3);return{r,a:arm*TAU/3+r*5.2+(R()-.5)*(.9-r*.5),z:R(),s:R()*1.3+.3}});
        S.bgst=Array.from({length:cnt(S,140,20)},()=>({x:R(),y:R(),s:R()*1.2+.2,p:R()*TAU}))},
      /* basılı tut: kollar hızlanır, merkez parlar, galaksi hafifçe toplanır (S.he); bırakınca eski hızına döner */
      frame(S,dt,t){const c=S.c,{w,h}=S,wide=!S.thumb&&w>1000,fx=S.thumb?.5:FOC.set?FOC.x:wide?.76:.5,fy=S.thumb?.5:FOC.set?FOC.y:wide?.6:.5,fr=S.thumb?.62:FOC.set?FOC.r:wide?.7:.62;
        {const k=S.lk?0:Math.min(1,dt*1.5);S.gx=S.gx==null||S.thumb?fx:S.gx+(fx-S.gx)*k;S.gy=S.gy==null||S.thumb?fy:S.gy+(fy-S.gy)*k;S.gr=S.gr==null||S.thumb?fr:S.gr+(fr-S.gr)*k}
        const cx=w*S.gx+S.mx*w*.04,cy=h*S.gy+S.my*h*.04,rad=Math.min(w,h)*Math.max(S.gr,S.thumb?0:.62)*(1+S.he*.14);/* en az kısa kenarın %62'si (küçük kalmasın); zirvede biraz kabarır */c.clearRect(0,0,w,h);S.geo=[cx,cy,-.35,.5,rad*.05,rad];S.lum=[[cx,cy,P.warm,.75+S.he*.6,rad*.7]];
        {const ta=S.thumb||!FOC.set?1:FOC.a;S.ga=S.ga==null?ta:S.ga+(ta-S.ga)*Math.min(1,dt*1.5);c.globalAlpha=S.ga}
        for(const b of S.bgst){c.fillStyle=css(P.ink,.25+.25*Math.sin(t*1.5+b.p));c.fillRect(b.x*w,b.y*h,b.s,b.s)}
        c.save();c.translate(cx,cy);c.rotate(-.35);c.scale(1,.5);const core=c.createRadialGradient(0,0,0,0,0,rad*(.7+S.he*.35));core.addColorStop(0,css(mixc(P.warm,[255,255,255],.4),Math.min(1,.6+S.he*.35)));core.addColorStop(.12,css(P.warm,.3+S.he*.25));core.addColorStop(.45,css(P.c2,.1));core.addColorStop(1,css(P.acc,0));c.fillStyle=core;c.fillRect(-rad,-rad*2,rad*2,rad*4);c.restore();
        c.globalCompositeOperation='lighter';S.sx=(S.sx||0)+((S.kv||0)+S.he*S.he*7)*dt;S.kv=(S.kv||0)*Math.pow(.3,dt);const rot=t*.05*S.sp+S.sx,cs=Math.cos(-.35),sn=Math.sin(-.35);
        for(const p of S.st){const a=p.a+rot/(.25+p.r)*.35,x=Math.cos(a)*p.r*rad,y=Math.sin(a)*p.r*rad*.5,X=cx+x*cs-y*sn,Y=cy+x*sn+y*cs;
          const col=p.r<.18?P.warm:p.z<.5?P.acc:p.z<.8?P.c2:P.c3;c.fillStyle=css(col,Math.min(1,(.5+.5*(1-p.r))*(1+S.he*.8)));const ps=p.s*(1.25+S.he*.6);c.fillRect(X,Y,ps,ps)}
        c.globalCompositeOperation='source-over';c.globalAlpha=1}},
    /* Işık hızı: yıldızlar merkezden sana doğru akar; fare yönü değiştirir */
    warp:{op:.95,click(S,x,y,k=0){S.bo=Math.min(10,(S.bo||0)+5+k*5)},init(S){S.st=Array.from({length:cnt(S,520,60)},()=>this.mk(true))},mk(z0){return{x:(R()*2-1),y:(R()*2-1),z:z0?R()*.95+.05:1,c:R()<.25?1:0}},
      frame(S,dt,t){const c=S.c,{w,h}=S;c.fillStyle=css(P.bg,S.thumb?.5:.35);c.globalCompositeOperation='destination-out';c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over';
        const cx=w/2-S.mx*w*.25,cy=h/2-S.my*h*.25,v=.28*S.sp*dt*(1+(S.bo||0)+S.he*S.he*9),f=Math.max(w,h)*.5;S.bo=(S.bo||0)*Math.pow(.2,dt);c.lineCap='round';
        for(const s of S.st){const z0=s.z;s.z-=v;if(s.z<=.02){Object.assign(s,this.mk(false));continue}
          const x0=cx+s.x/z0*f*.5,y0=cy+s.y/z0*f*.5,x1=cx+s.x/s.z*f*.5,y1=cy+s.y/s.z*f*.5;if(x1<-50||x1>w+50||y1<-50||y1>h+50){Object.assign(s,this.mk(false));continue}
          c.strokeStyle=css(s.c?P.acc:P.ink,clamp(1.2-s.z,0,1));c.lineWidth=clamp((1-s.z)*2.6,.4,3);c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke()}}},
    /* Ateş böcekleri: yumuşak parıltılar dolaşır, yanıp söner; fareye doğru meraklanır */
    bocek:{op:.9,click(S,x,y){S.att={x,y,t:2.6}},init(S){S.b=Array.from({length:cnt(S,70,10)},()=>({x:R()*S.w,y:R()*S.h,a:R()*TAU,v:R()*14+8,p:R()*TAU,f:R()*1.5+.6,s:R()*10+8,c:R()<.7}))},
      frame(S,dt,t){const c=S.c,{w,h}=S;c.clearRect(0,0,w,h);c.globalCompositeOperation='lighter';S.lum=[];if(S.att)S.att.t-=dt;
        for(const b of S.b){b.a+=(noise(b.x*.004,t*.15+b.p)*2.4)*dt;let vx=Math.cos(b.a)*b.v,vy=Math.sin(b.a)*b.v;
          if(S.mon){const dx=S.px-b.x,dy=S.py-b.y,d=Math.hypot(dx,dy);if(d<260&&d>30){vx+=dx/d*22;vy+=dy/d*22}}
          if(S.att?.t>0){const dx=S.att.x-b.x,dy=S.att.y-b.y,d=Math.hypot(dx,dy)+1;vx+=dx/d*90;vy+=dy/d*90}
          if(S.he){const dx=S.hpx-b.x,dy=S.hpy-b.y,d=Math.hypot(dx,dy)+1;if(d>24){vx+=dx/d*120*S.he;vy+=dy/d*120*S.he}}
          {const o=inside(obs(S),b.x,b.y);if(o){const dl=b.x-o.l,dr=o.r-b.x,dt2=b.y-o.t,db=o.b-b.y,m=Math.min(dl,dr,dt2,db);if(m===dl)vx-=60;else if(m===dr)vx+=60;else if(m===dt2)vy-=60;else vy+=60}}
          b.x+=vx*dt*S.sp;b.y+=vy*dt*S.sp;if(b.x<-20)b.x=w+20;if(b.x>w+20)b.x=-20;if(b.y<-20)b.y=h+20;if(b.y>h+20)b.y=-20;
          const k=Math.pow(.5+.5*Math.sin(t*b.f*2+b.p),3),r=b.s*(S.thumb?.5:1)*(1.6+k*2.4)*(1+S.he*.5);if(k>.3&&!S.thumb)S.lum.push([b.x,b.y,b.c?P.warm:P.c3,k*.8,85]);c.globalAlpha=Math.min(1,.15+.85*k+S.he*.35);c.drawImage(glow(b.c?P.warm:P.c3,.25),b.x-r,b.y-r,r*2,r*2)}
        c.globalAlpha=1;c.globalCompositeOperation='source-over'}},
    /* Takımyıldız ağı: noktalar yavaşça süzülür, yakın olanlar çizgiyle bağlanır; fare de bir yıldız olur */
    ag:{op:.9,click(S,x,y){for(const p of S.nd){const dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy)+1;if(d<260){const f=(1-d/260)*120;p.vx+=dx/d*f;p.vy+=dy/d*f;p.f=1}}},init(S){S.nd=Array.from({length:Math.min(170,cnt(S,110,14))},()=>({x:R()*S.w,y:R()*S.h,vx:(R()-.5)*18,vy:(R()-.5)*18,r:R()*1.6+.8}))},
      frame(S,dt,t){const c=S.c,{w,h}=S,L=S.thumb?46:140,N=S.nd;c.clearRect(0,0,w,h);
        for(const p of N){if(p.f){const k=Math.pow(.35,dt);p.vx*=k;p.vy*=k;if(Math.hypot(p.vx,p.vy)<12){p.f=0;p.vx=(R()-.5)*18;p.vy=(R()-.5)*18}}p.x+=p.vx*dt*S.sp;p.y+=p.vy*dt*S.sp;if(p.x<0||p.x>w)p.vx*=-1;if(p.y<0||p.y>h)p.vy*=-1;{const o=inside(obs(S),p.x,p.y);if(o){const m=Math.min(p.x-o.l,o.r-p.x,p.y-o.t,o.b-p.y);if(m===p.x-o.l||m===o.r-p.x){p.vx*=-1;p.x+=p.vx>0?3:-3}else{p.vy*=-1;p.y+=p.vy>0?3:-3}}}
          if(S.mon){const dx=p.x-S.px,dy=p.y-S.py,d=Math.hypot(dx,dy);if(d<120&&d>1){p.x+=dx/d*40*dt;p.y+=dy/d*40*dt}}}
        /* basılı tut: ağ tutulan noktaya doğru toplanıp döner (sadece çizildiği yer), bırakınca gevşeyip yerine döner */
        const Q=S.he?N.map(p=>{const[x,y]=disp(S,p.x,p.y,Math.max(w,h)*.42,.62,1.1);return{x,y,r:p.r}}):N,la=.55*(1+S.he*.8);
        c.lineWidth=1;for(let i=0;i<Q.length;i++){const a=Q[i];for(let j=i+1;j<Q.length;j++){const b=Q[j],dx=a.x-b.x,dy=a.y-b.y;if(Math.abs(dx)>L||Math.abs(dy)>L)continue;const d=Math.hypot(dx,dy);if(d<L){c.strokeStyle=css(P.acc,Math.min(1,(1-d/L)*la));c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()}}
          if(S.mon){const d=Math.hypot(a.x-S.px,a.y-S.py);if(d<L*1.4){c.strokeStyle=css(P.c2,(1-d/(L*1.4))*.8);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(S.px,S.py);c.stroke()}}}
        for(const p of Q){c.fillStyle=css(P.ink,.85);c.beginPath();c.arc(p.x,p.y,p.r,0,TAU);c.fill()}}},
    /* Matrix: vurgu renginde akan harfler */
    matrix:{op:.55,click(S,x,y){const c0=Math.floor(x/S.fs);for(let i=c0-7;i<=c0+7;i++){const d=S.d[i];if(!d)continue;d.y=y/S.fs-Math.abs(i-c0)*.8-R()*2;d.v=1.8+R()}},init(S){S.fs=S.thumb?8:16;S.col=Math.ceil(S.w/S.fs);S.d=Array.from({length:S.col},()=>({y:R()*-S.h/S.fs*1.5,v:R()*.6+.7}));S.acc=0;S.g='アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン0123456789ÇĞİÖŞÜ'},
      frame(S,dt,t){const c=S.c,{w,h}=S,fs=S.fs;S.acc+=dt*S.sp;if(S.acc<.045)return;const st=S.acc;S.acc=0;
        c.globalCompositeOperation='destination-out';c.fillStyle=`rgba(0,0,0,${clamp(st*2.4,.08,.6)})`;c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over';c.font=`600 ${fs}px ui-monospace,Consolas,monospace`;c.textAlign='center';
        const keep=clamp(S.dn/1.2,.25,1),c0=S.he&&S.hpx!=null?S.hpx/fs:-99,BW=Math.max(6,S.col*.12);
        /* basılı tut: tutulan yerin çevresindeki sütunlar hızlanır (S.he), bırakınca eski hızına iner */
        for(let i=0;i<S.col;i++){if(((i*37)%100)/100>keep)continue;const d=S.d[i];d.y+=d.v*st*22*(1+S.he*4*Math.max(0,1-Math.abs(i-c0)/BW));const y=d.y*fs;if(y>0){c.fillStyle=css(mixc(P.acc,[255,255,255],.75),.95);c.fillText(S.g[Math.floor(R()*S.g.length)],i*fs+fs/2,y);
            c.fillStyle=css(P.acc,.9);c.fillText(S.g[Math.floor(R()*S.g.length)],i*fs+fs/2,y-fs)}
          if(y>h+fs*8&&R()>.9){d.y=R()*-20;d.v=R()*.6+.7}}}},
    /* Retro: 80'ler ufku — çizgili güneş, dağlar, sonsuza akan ızgara */
    retro:{op:.85,click(S,x,y,k=0){S.pu=1+k*1.5},init(S){const m=(n,amp,seed)=>Array.from({length:n+1},(_,i)=>{const x=i/n;return Math.max(0,Math.sin(x*9+seed)*.5+Math.sin(x*23+seed*2)*.3+Math.sin(x*3.1+seed)*.6)*amp+amp*.15});S.m1=m(40,.13,1);S.m2=m(60,.08,4);
        S.st=Array.from({length:cnt(S,90,12)},()=>({x:R(),y:R()*.5,s:R()*1.3+.3,p:R()*TAU}))},
      frame(S,dt,t){const c=S.c,{w,h}=S,sp=S.sp;c.clearRect(0,0,w,h);
        /* ufuk + güneş arayüzü görür: panellerin altına/yanına (odak alanı) yumuşakça kayar — kullanıcı: “güneş panellerin arkasında kalıyor” */
        const fo=!S.thumb&&FOC.set,th=fo?clamp(FOC.y+.05,.42,.88):.6,tx=fo?FOC.x:.5,ts=fo?clamp(FOC.r*.42,.14,.2):.2,k=S.hzf==null||S.thumb?1:Math.min(1,dt*1.6);
        S.hzf=S.hzf==null?th:S.hzf+(th-S.hzf)*k;S.sxf=S.sxf==null?tx:S.sxf+(tx-S.sxf)*k;S.srf=S.srf==null?ts:S.srf+(ts-S.srf)*k;const hz=h*S.hzf;
        const sky=c.createLinearGradient(0,0,0,hz);sky.addColorStop(0,css(P.bg,0));sky.addColorStop(1,css(P.c2,.35));c.fillStyle=sky;c.fillRect(0,0,w,hz);
        for(const s of S.st){c.fillStyle=css(P.ink,.3+.3*Math.sin(t*2+s.p));c.fillRect(s.x*w,s.y*h,s.s,s.s)}
        S.pu=(S.pu||0)*Math.pow(.15,dt);const sr=Math.min(w,h)*S.srf*(1+(S.pu||0)*.18+S.he*.45),sx=w*S.sxf+S.mx*w*.03,sy=hz-sr*.15+(S.lum=[[sx,hz-sr*.15,P.warm,.6+S.he*.6,sr*2.2]],0),sg=c.createLinearGradient(0,sy-sr,0,sy+sr);sg.addColorStop(0,css([255,224,120],1));sg.addColorStop(.55,css(P.c2,1));sg.addColorStop(1,css(P.acc,1));
        c.save();c.beginPath();c.arc(sx,sy,sr,0,TAU);c.clip();c.fillStyle=sg;c.fillRect(sx-sr,sy-sr,sr*2,sr*2);c.globalCompositeOperation='destination-out';
        for(let i=0;i<7;i++){const y=sy+sr*(.05+i*.14)+((t*12*sp)%(sr*.14)),hh=1+i*1.6;c.fillRect(sx-sr,y,sr*2,hh)}c.restore();
        const mt=(arr,col,a)=>{c.fillStyle=css(col,a);c.beginPath();c.moveTo(0,hz);arr.forEach((v,i)=>c.lineTo(i/(arr.length-1)*w,hz-v*h));c.lineTo(w,hz);c.fill()};mt(S.m1,mixc(P.bg,P.acc,.25),.95);mt(S.m2,mixc(P.bg,P.c2,.2),1);
        const fl=c.createLinearGradient(0,hz,0,h);fl.addColorStop(0,css(mixc(P.bg,P.c2,.25),1));fl.addColorStop(1,css(P.bg,.4));c.fillStyle=fl;c.fillRect(0,hz,w,h-hz);
        c.strokeStyle=css(P.acc,.8);c.lineWidth=S.thumb?.6:1.3;const vx=sx-S.mx*w*.1;
        for(let i=-30;i<=30;i++){c.beginPath();c.moveTo(vx+i*w*.012,hz);c.lineTo(sx+i*w*.11,h);c.stroke()}
        S.go=(S.go||0)+dt*.35*sp*(1+S.he*S.he*8);const off=S.go%1;for(let i=0;i<14;i++){const z=(i+1-off),y=hz+(h-hz)*(1/z)*.9;if(y>h||y<hz)continue;c.globalAlpha=clamp((y-hz)/(h-hz)*2,0,1);c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}c.globalAlpha=1;
        c.fillStyle=css(P.c2,.4);c.fillRect(0,hz-1,w,2)}},
    /* Akışkan: Apple tarzı yumuşak renk lekeleri (düşük çözünürlükte çizilir, çok hafif) */
    akiskan:{op:.75,low:6,click(S,x,y){(S.tb||(S.tb=[])).push({x,y,a:1,k:Math.floor(R()*4)});if(S.tb.length>6)S.tb.shift()},init(S){S.b=Array.from({length:6},(_,i)=>({p:R()*TAU,q:R()*TAU,fx:R()*.25+.12,fy:R()*.25+.1,r:R()*.25+.42,k:i%4}))},
      frame(S,dt,t){const c=S.c,{w,h}=S;c.clearRect(0,0,w,h);c.globalCompositeOperation=P.light?'multiply':'lighter';const T=t*S.sp,D=Math.max(w,h);
        for(const b of S.b){const x=w*(.5+.42*Math.sin(T*b.fx+b.p))+S.mx*w*.05,y=h*(.5+.42*Math.cos(T*b.fy+b.q))+S.my*h*.05,r=D*b.r,col=[P.acc,P.c2,P.c3,P.warm][b.k],g=c.createRadialGradient(x,y,0,x,y,r);
          g.addColorStop(0,css(col,P.light?.38:.3));g.addColorStop(1,css(col,0));c.fillStyle=g;c.fillRect(0,0,w,h)}
        if(S.he>.005){const e=S.he,r=D*(.08+e*.34),g=c.createRadialGradient(S.hpx,S.hpy,0,S.hpx,S.hpy,r);g.addColorStop(0,css(P.acc,.62*e));g.addColorStop(1,css(P.acc,0));c.fillStyle=g;c.fillRect(0,0,w,h)}
        if(S.tb)S.tb=S.tb.filter(b=>{b.a-=dt*.35;if(b.a<=0)return false;const r=D*.28*(1.6-b.a*.6),g=c.createRadialGradient(b.x,b.y,0,b.x,b.y,r),col=[P.acc,P.c2,P.c3,P.warm][b.k];g.addColorStop(0,css(col,.6*b.a));g.addColorStop(1,css(col,0));c.fillStyle=g;c.fillRect(0,0,w,h);return true});c.globalCompositeOperation='source-over'}},
    /* KAR (2026-12-25, kullanıcı: “kar modundaki karları Claude'un karlarına benzet”): manzara, ağaç, odak dışı leke YOK. Temanın sade zemini + yavaş süzülen yumuşak yuvarlak taneler;
       yazma kutusunun üstünde birikmesi ve kardan adamlar kar.js. Zemin bir kez kendi tuvaline çizilir (S.bgc). Telefondaki eşi: telgl.js `kar`. */
    kar:{op:1,click(S,x,y,k){S.pf.push({x,y,t:0,k:1+k});if(S.pf.length>5)S.pf.shift()},
      init(S){const q=S.q=S.thumb?.75:1,L=P.light,{w,h}=S;S.pf=[];S.t0=R()*500;S.wd=S.wd||0;const v=S.bgc=mkc(4,256),x=v.getContext('2d'),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,css(L?mixc(P.bg,P.acc,.2):mixc(P.bg,P.acc,.03)));g.addColorStop(1,css(mixc(P.bg,P.acc,L?.1:.13)));x.fillStyle=g;x.fillRect(0,0,4,256);
        const n=cnt(S,430,S.thumb?70:200),N=Math.round(n*1.8);S.f=Array.from({length:N},(_,i)=>this.mk(S,i<n?0:(i-n)/(N-n)*.8+.1,true))},
      /* z: yakınlık (.2 uzak, küçük, yavaş … 1 yakın); u: tutunca (tipi) beliren yedek taneler */
      mk(S,u,any){const q=S.q,z=.2+.8*Math.pow(R(),1.7);return{u,x:R()*(S.w+160)-80,y:any?R()*(S.h+20)-10:-10-R()*40,z,r:(.9+z*2.5)*q,a:.4+z*.55,p:R()*TAU,o:R()*.7+.35,am:(8+R()*14)*q}},
      frame(S,dt,t){const c=S.c,{w,h,q}=S,e=S.he,L=P.light,T=t*S.sp+S.t0,ob=obs(S),sp=S.sp,im=wxTane(L);c.globalAlpha=1;c.drawImage(S.bgc,0,0,w,h);
        /* hafif esinti; tutunca tipiye döner (bırakınca diner) */
        const W=(noise(T*.06,3.3)*22+5)*q+e*e*420*q;S.wd+=(W-S.wd)*Math.min(1,dt*2);S.gu=S.wd/260;S.lum=null;S.pf=S.pf.filter(p=>(p.t+=dt)<1.4);
        for(const f of S.f){let v=1;if(f.u){v=clamp((e-f.u)*3,0,1);if(!v&&e<.02)continue}
          let vx=S.wd*(.4+f.z*.7)+Math.cos(T*f.o+f.p)*f.am*(.5+f.z*.5),vy=(13+f.z*36)*q*(1+e*1.6);
          for(const p of S.pf){const dx=f.x-p.x,dy=f.y-p.y,d=Math.hypot(dx,dy)+1,g=p.k*330*Math.exp(-d/(95+p.t*150))*Math.exp(-p.t*3.2)*(.4+f.z*.7);vx+=dx/d*g;vy+=dy/d*g}
          const y0=f.y;f.x+=vx*sp*dt;f.y+=vy*sp*dt;
          /* balonun tepesine konan tane → balonun kar yığını tam orada büyür (bubfx 'snow') */
          if(f.z>.4&&f.y>0){const o=hitTop(ob,f.x,y0,f.y);if(o&&o.b-o.t<420){emit(S,'snow',f.x,o.t,f.r);Object.assign(f,this.mk(S,f.u,false));continue}}
          if(f.y>h+12||f.y<-90){Object.assign(f,this.mk(S,f.u,false));continue}if(f.x>w+90)f.x=-80;else if(f.x<-90)f.x=w+80;
          c.globalAlpha=f.a*v;const r=f.r*(L?1.45:1);c.drawImage(im,f.x-r,f.y-r,r*2,r*2)}
        c.globalAlpha=1}},
    /* YAĞMUR (2026-12-22, kullanıcı: “kar aşırı yapmacık duruyor, aynısını yağmur için de söyleyebilirim”): derinlik katmanları, pozlama izi, ışığa yakın olan parlar; zemin (`wxLand`) tek kez çizilir. */
    /* Yağmur: damla göze nokta değil, pozlama süresi kadar uzayan ince, uçları sönen bir iz olarak görünür; ışığın önünden geçerken parlar. Sağanak perde perde gelir,
       ıslak yerde halkalar açılır, balona çarpan damla küçük bir taç atar (balondaki su: bubfx.js). Tut → fırtına + şimşek. */
    yagmur:{op:1,click(S,x,y){for(let i=0;i<5;i++)this.crown(S,x+(R()-.5)*50,y+(R()-.5)*16,1);S.rp.push({x,y,r:0,R:46,a:.5,q:.42})},
      init(S){const q=S.q=S.thumb?.55:1,L=P.light;S.rp=[];S.cr=[];S.fl=0;S.nf=9+R()*16;S.lt0=0;S.t0=R()*500;S.wd=S.wd??.1;S.lx=.66;S.ly=-.04;S.bx=.6;
        S.C=L?{t:[142,156,178],m:[172,185,204],b:[202,212,225],tr:[104,120,142],g:[150,165,186],hz:[222,231,242],dr:[250,253,255]}:{t:mixc([7,10,17],P.bg,.3),m:mixc([17,24,38],P.acc,.05),b:mixc([40,52,74],P.acc,.08),tr:[8,12,21],g:[15,21,33],hz:[88,106,140],dr:[206,224,250]};
        S.bgc=wxLand(S);S.gy=h0(S);const n=cnt(S,680,S.thumb?110:340),N=Math.round(n*1.5);S.d=Array.from({length:N},(_,i)=>this.mk(S,i<n?0:(i-n)/(N-n)*.8+.1,true))},
      mk(S,u,any){const c=R(),q=S.q,k=c<.66?0:c<.955?1:2,z=k===0?.3+R()*.2:k===1?.62+R()*.38:1.5+R()*.8;return{u,k,z,x:R()*(S.w+360)-180,y:any?R()*S.h*1.1:-R()*S.h*.25-20,v:(k===0?920+R()*300:k===1?1450+R()*450:2300+R()*700)*q,
        l:(k===0?15+R()*12:k===1?30+R()*22:95+R()*80)*q,w:(k===0?1:k===1?1.35+R()*.6:3.2+R()*3)*q,a:k===0?.13+R()*.16:k===1?.24+R()*.34:.05+R()*.06}},
      crown(S,x,y,k){if(S.cr.length>150)return;const n=2+Math.floor(R()*3);for(let i=0;i<n;i++)S.cr.push({x,y,vx:(R()-.5)*150*k,vy:-(50+R()*120)*k,t:0})},
      frame(S,dt,t){const c=S.c,{w,h,q,C}=S,L=P.light,e=S.he,sp=S.sp*(S.thumb?.55:1),T=t*S.sp+S.t0,ob=obs(S);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.drawImage(S.bgc,0,0,w,h);
        const W=.09+noise(T*.09,2.2)*.13+(S.mon?(S.px/w-.5)*.35:0)+e*.34;S.wd+=(W-S.wd)*Math.min(1,dt*2.2);S.gu=S.wd*2.2;const an=S.wd,cs=Math.cos(an),sn=Math.sin(an);
        /* şimşek: bulutun içinden, iki kısa çakış; gök düz beyaz olmaz, çaktığı yerden aydınlanır */
        S.nf-=dt*(1+e*3);if(S.nf<0||(e>.97&&!S.pk)){S.pk=1;S.lt0=1;S.bx=.15+R()*.7;S.nf=(e>.6?2.5:16)+R()*(e>.6?3:24)}else if(e<.5)S.pk=0;let fl=0;if(S.lt0>0){S.lt0-=dt*1.7;const k=1-S.lt0;fl=k<.1?k*10:k<.2?1-(k-.1)*8:k<.27?.2+(k-.2)*11:Math.max(0,1-(k-.27)/.6)**2}
        if(fl>.01){const r=Math.max(w,h)*.75;c.globalAlpha=Math.min(1,fl*(L?.5:.5));c.drawImage(haze([206,222,255]),S.bx*w-r,-r*.62,r*2,r*1.1);c.globalAlpha=1}
        S.lum=[[S.lx*w,h*.02,L?[255,255,255]:[186,206,245],L?.2:.26,h*.7]];if(fl>.03)S.lum.push([S.bx*w,-h*.1,[215,230,255],fl*1.2,h]);
        for(let i=0;i<2;i++){const r=Math.max(w,h)*(.4+i*.12),x=((i*.43+T*(.007+i*.003)*(1+e*4))%1.6-.3)*w;c.globalAlpha=(L?.14:.09)+e*.08;c.drawImage(haze(C.hz),x-r,h*(.62+i*.12)-r*.32,r*2,r*.64)}
        /* ıslak yerdeki halkalar: uzakta küçük ve basık, yakında geniş */
        const gy=S.gy,gh=h-gy;S.ra=(S.ra||0)+dt*(S.thumb?14:62)*S.dn*Math.min(1.4,w/1100)*(1+e*1.6)*Math.min(2,sp);while(S.ra>1){S.ra--;const u=R(),y=gy+gh*(.04+u*u*.96);if(S.rp.length<150){S.rp.push({x:R()*w,y,r:0,R:(3+16*u*(.6+R()*.6))*q,a:.12+.24*u,q:.2+.1*u});if(R()<.4)this.crown(S,S.rp[S.rp.length-1].x,y,.25+u*.5)}}
        c.lineWidth=.9;S.rp=S.rp.filter(p=>{p.r+=(p.R*2.6*(1-p.r/p.R)+4)*dt;const k=1-p.r/p.R;if(k<.04)return false;c.strokeStyle=css(C.dr,p.a*k);c.beginPath();c.ellipse(p.x,p.y,p.r,p.r*p.q,0,0,TAU);c.stroke();return true});
        /* damlalar: açı ortak olduğu için tuval bir kez döner; x'e bağlı perde (sağanak) saydamlığı dalgalandırır */
        const X0=S.lx*w,LR=w*.42,tx=wxStreak(C.dr),ex=1+e*.7,curt=[];for(let i=0;i<=24;i++)curt.push(clamp(.78+noise(i*.33-T*.55,T*.09)*1.1,.3,1.35)*(1/(1+((i/24*w-X0)/LR)**2*.8)*.75+.42)*(1+fl*.9));
        const d0=S.dpr;c.setTransform(cs*d0,sn*d0,-sn*d0,cs*d0,0,0);
        for(const d of S.d){let vis=1;if(d.u){vis=clamp((e-d.u)*3,0,1);if(!vis)continue}const v=d.v*sp*(1+e*.45),y0=d.y;d.y+=v*cs*dt;d.x-=v*sn*dt;
          if(d.k===1&&d.y>0){const o=hitTop(ob,d.x,y0,d.y);if(o){if(!emit(S,'rain',d.x,o.t,d.z*(1+e*.8))&&R()<.5)this.crown(S,d.x,o.t,.8);Object.assign(d,this.mk(S,d.u,false));continue}}
          const end=d.k===0?gy+gh*(d.z-.3)*1.6:d.k===1?h-gh*(1-d.z)*.9:h+d.l;if(d.y>end||d.x<-240){Object.assign(d,this.mk(S,d.u,false));if(sn*h>0)d.x+=sn*h*R();continue}
          const g=curt[clamp(Math.round(d.x/w*24),0,24)],l=d.l*ex*Math.min(1.5,.5+sp*.5),X=d.x*cs+d.y*sn,Y=-d.x*sn+d.y*cs;c.globalAlpha=Math.min(1,d.a*g*vis*(L?1.5:1)*(S.thumb?1.7:1)*(1+e*.35));c.drawImage(tx,X-d.w,Y-l,d.w*2,l)}
        c.setTransform(d0,0,0,d0,0,0);c.globalAlpha=1;
        /* sıçrayan zerreler de iz bırakır (nokta değil) */
        c.lineCap='round';c.lineWidth=.9*q;S.cr=S.cr.filter(s=>{s.t+=dt;if(s.t>.32)return false;s.vy+=900*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;c.strokeStyle=css(C.dr,.55*(1-s.t/.32));c.beginPath();c.moveTo(s.x-s.vx*.014,s.y-s.vy*.014);c.lineTo(s.x,s.y);c.stroke();return true})}},
    /* Yağmurlu cam (2026-12-22, kullanıcı bir gece treni karesi gösterdi: “fotodaki gibi, onun canlısı”): gece yolculuğunda buğulu pencere — dışarıda bulutlar,
       geçip giden şehir ışıkları ve eğik yağmur; camda duran boncuklar, birleşip süzülen damlalar ve bıraktıkları iz; pencereden dışarı bakan (özgün çizim) bir yolcu:
       nefes alır, göz kırpar, saç telleri salınır, camda yansıması görünür. Tıkla → o yere damla serpilir; basılı tut → fırtına, zirvede şimşek içeriyi aydınlatır.
       Yolcu ve cam tek kez küçük tuvallere çizilir (S.k), karede sadece taşınır → hafif. */
    camda:{op:1,beat(S,k){S.gl=Math.max(S.gl||0,k*.5)},
      click(S,x,y){for(let i=0;i<14;i++){const a=R()*TAU,r=R()*70;this.bead(S,x+Math.cos(a)*r,y+Math.sin(a)*r*.8,R()*2.4+1.2)}for(let i=0;i<2;i++)this.run(S,x+(R()-.5)*50,y,R()*2+3.4)},
      init(S){const{w,h}=S,q=S.thumb?.42:1,L=P.light;S.u=Math.max(h,w*.42);
        S.C=L?{t:[196,213,232],m:[168,194,224],b:[214,226,240],cl:[236,243,250],wm:[255,196,120],cy:[120,170,225],dr:[255,255,255],dk:[92,122,164]}:{t:mixc([4,9,26],P.bg,.2),m:mixc([13,32,78],P.acc,.1),b:mixc([38,84,164],P.acc,.16),cl:[70,116,196],wm:[255,190,110],cy:[110,190,255],dr:[190,222,255],dk:[2,6,20]};
        S.cl=Array.from({length:S.thumb?4:9},()=>({x:R(),y:R()*.55+.05,r:R()*.22+.18,v:R()*.006+.003,a:R()*.3+.2}));
        S.li=Array.from({length:cnt(S,34,9)},()=>({x:R()*1.3-.15,y:.52+Math.pow(R(),1.6)*.4,r:(R()*.022+.007),z:R()*.8+.3,k:R()<.55?0:R()<.7?1:2,p:R()*TAU}));
        S.rn=Array.from({length:cnt(S,150,18)},()=>({x:R()*1.2,y:R(),z:R()*.7+.3}));S.rd=[];S.nf=9+R()*14;S.fl=0;S.bl=S.bl||0;S.ey=1;S.nb=2+R()*3;
        /* buğu + duran boncuklar kendi tuvalinde birikir; süzülen damla yolunu siler */
        const g=S.g=document.createElement('canvas'),d=S.gd=S.thumb?1:Math.min(1,S.dpr||1);g.width=Math.max(1,w*d);g.height=Math.max(1,h*d);S.gc=g.getContext('2d');S.gc.setTransform(d,0,0,d,0,0);
        const n=cnt(S,760,80);for(let i=0;i<n;i++)this.bead(S,R()*w,R()*h,(Math.pow(R(),2.6)*4.4+.8)*q);for(let i=0;i<(S.thumb?3:22);i++)this.run(S,R()*w,R()*h*.8,(R()*3+2.4)*q);S.k=S.k&&S.kh===Math.round(S.u)&&S.kl===L?S.k:this.girl(S);S.kh=Math.round(S.u);S.kl=L},
      /* tek damla: üstü koyu, altı parlak (ışığı ters kırar) */
      bead(S,x,y,r,c=S.gc){const C=S.C;c.globalAlpha=.5;c.fillStyle=css(C.dk,.55);c.beginPath();c.ellipse(x,y,r,r*1.12,0,0,TAU);c.fill();c.globalAlpha=.85;c.fillStyle=css(C.dr,.55);c.beginPath();c.ellipse(x,y+r*.38,r*.68,r*.5,0,0,TAU);c.fill();c.globalAlpha=1;if(r>1.6){c.fillStyle=css(C.dr,.95);c.beginPath();c.arc(x-r*.35,y-r*.42,r*.2,0,TAU);c.fill()}},
      run(S,x,y,r){if(S.rd.length<(S.thumb?5:46))S.rd.push({x,y,r,v:0,p:R()*TAU,st:R()*.6,m:0})},
      girl(S){const s=S.u*.66/260,W=Math.ceil(250*s),HH=Math.ceil(268*s),dp=S.thumb?1:Math.min(1.5,S.dpr||1),L=P.light,mk=f=>{const v=document.createElement('canvas');v.width=W*dp;v.height=HH*dp;const c=v.getContext('2d');c.scale(s*dp,s*dp);c.lineCap=c.lineJoin='round';f(c);return v};
        const hair=L?['#5b6b92','#36456b']:['#1a2b5e','#070d22'],rim=L?'rgba(255,255,255,.75)':'rgba(132,186,255,.85)',skin=L?['#fbe3da','#dcb9b6']:['#a9c3f2','#3f5da0'],coat=L?['#8fa6cb','#6b83ad']:['#14275c','#060c20'],scarf=L?['#e7b3a8','#b98186']:['#5d4a8c','#1c1c4a'];
        const lg=(c,x0,y0,x1,y1,a)=>{const g=c.createLinearGradient(x0,y0,x1,y1);a.forEach((v,i)=>g.addColorStop(i/(a.length-1),v));return g};
        const body=mk(c=>{ /* palto + atkı */
          c.fillStyle=lg(c,10,150,220,262,coat);c.beginPath();c.moveTo(88,158);c.bezierCurveTo(62,172,34,180,22,206);c.bezierCurveTo(12,228,8,250,6,270);c.lineTo(244,270);c.bezierCurveTo(240,232,230,204,204,188);c.bezierCurveTo(184,176,164,170,150,158);c.closePath();c.fill();
          c.strokeStyle=rim;c.lineWidth=1.8;c.beginPath();c.moveTo(76,166);c.bezierCurveTo(54,176,34,182,23,206);c.bezierCurveTo(13,228,9,250,7,268);c.stroke();
          c.strokeStyle=L?'rgba(60,80,120,.35)':'rgba(0,0,0,.45)';c.lineWidth=1.6;c.beginPath();c.moveTo(52,196);c.quadraticCurveTo(46,232,50,268);c.moveTo(196,200);c.quadraticCurveTo(206,232,202,268);c.stroke();
          c.fillStyle=lg(c,70,140,170,180,scarf);c.beginPath();c.moveTo(76,146);c.bezierCurveTo(66,158,70,174,86,178);c.bezierCurveTo(112,186,146,184,164,172);c.bezierCurveTo(176,162,170,146,156,140);c.bezierCurveTo(132,132,96,134,76,146);c.closePath();c.fill();
          c.strokeStyle=rim;c.globalAlpha=.6;c.lineWidth=1.4;c.beginPath();c.moveTo(75,148);c.bezierCurveTo(66,160,71,173,85,177);c.stroke();c.globalAlpha=.3;c.beginPath();c.moveTo(84,154);c.bezierCurveTo(108,164,138,162,160,152);c.moveTo(82,166);c.bezierCurveTo(108,175,140,174,164,162);c.stroke()});
        const head=mk(c=>{ /* boyun + yüz (sola, dışarı bakıyor) */
          c.fillStyle=lg(c,84,110,140,160,[skin[0],skin[1]]);c.beginPath();c.moveTo(88,118);c.bezierCurveTo(90,136,88,150,84,160);c.lineTo(150,160);c.bezierCurveTo(142,146,140,130,142,112);c.closePath();c.fill();
          c.fillStyle=lg(c,50,80,120,112,[skin[0],skin[0],skin[1]]);c.beginPath();c.moveTo(66,54);c.bezierCurveTo(60,66,58,76,58.5,84);c.bezierCurveTo(56,91,51,96,50,99.5);c.bezierCurveTo(50,102,54,102.5,55.5,103.5);c.bezierCurveTo(54,106,54,107.5,56.5,109);c.bezierCurveTo(55,111,55.5,113,58,114.5);c.bezierCurveTo(58,121,62,127,70,129);c.bezierCurveTo(84,131,100,124,108,112);c.lineTo(120,60);c.closePath();c.fill();
          c.fillStyle=L?'rgba(240,130,130,.28)':'rgba(255,120,150,.2)';c.beginPath();c.ellipse(70,106,8,4.5,-.15,0,TAU);c.fill();
          c.strokeStyle=rim;c.lineWidth=1.5;c.beginPath();c.moveTo(58.5,84);c.bezierCurveTo(56,91,51,96,50,99.5);c.bezierCurveTo(50,102,54,102.5,55.5,103.5);c.bezierCurveTo(54,106,54,107.5,56.5,109);c.bezierCurveTo(55,111,55.5,113,58,114.5);c.bezierCurveTo(58,121,62,127,70,129);c.stroke();
          c.strokeStyle=hair[1];c.lineWidth=1.6;c.beginPath();c.moveTo(60,79);c.quadraticCurveTo(67,75.5,75,78);c.stroke();
          /* saç: arkadan toplanmış, ensede topuz */
          const hg=lg(c,60,20,180,120,[hair[0],hair[1],hair[1]]);c.fillStyle=hg;c.beginPath();c.ellipse(170,112,25,23,.35,0,TAU);c.fill();
          c.beginPath();c.moveTo(63,84);c.bezierCurveTo(56,66,58,44,72,29);c.bezierCurveTo(88,12,122,7,146,20);c.bezierCurveTo(170,33,180,64,172,94);c.bezierCurveTo(168,112,156,126,138,132);c.bezierCurveTo(124,134,112,128,107,116);c.bezierCurveTo(104,110,103,104,102,98);c.bezierCurveTo(98,106,94,112,90,116);c.bezierCurveTo(92,102,90,90,88,80);c.bezierCurveTo(84,86,79,89,75,90);c.bezierCurveTo(77,82,77,76,76,70);c.bezierCurveTo(72,76,67,81,63,84);c.closePath();c.fill();
          c.fillStyle=lg(c,92,88,106,112,skin);c.beginPath();c.ellipse(99,101,5.6,9,-.2,0,TAU);c.fill();c.strokeStyle=L?'rgba(120,80,90,.4)':'rgba(10,20,60,.6)';c.lineWidth=1.2;c.beginPath();c.moveTo(97,96);c.quadraticCurveTo(103,99,99,107);c.stroke();
          c.fillStyle=L?'#fff':'#dff0ff';c.beginPath();c.arc(98,111.5,1.7,0,TAU);c.fill();
          /* tel parlamaları */
          c.strokeStyle=rim;c.lineWidth=1.5;c.beginPath();c.moveTo(62,80);c.bezierCurveTo(57,64,60,44,73,30);c.bezierCurveTo(88,14,112,9,132,14);c.stroke();
          c.lineWidth=.9;for(let i=0;i<15;i++){const k=i/14,z=Math.sin(i*2.7)*.5+.5;c.globalAlpha=.07+z*.16;c.beginPath();c.moveTo(66+k*66,50-Math.sin(k*2.6)*32+z*3);c.bezierCurveTo(88+k*62,40+k*4-z*4,126+k*38,62+k*4,148+k*6,104+z*5-k*4);c.stroke()}
          c.globalAlpha=.42;for(let i=0;i<4;i++){c.beginPath();c.ellipse(170,112,21-i*5,19-i*4.6,.35,3.3+i*.4,5.4+i*.5);c.stroke()}
          c.globalAlpha=1;c.strokeStyle=scarf[0];c.lineWidth=4;c.beginPath();c.moveTo(151,100);c.quadraticCurveTo(155,113,150,126);c.stroke()});
        return{s,W,H:HH,body,head,rim,hair}},
      frame(S,dt,t){const c=S.c,{w,h,C}=S,L=P.light,e=S.he,T=t*S.sp,storm=1+e*1.6,q=S.thumb?.42:1,D=Math.max(w,h);
        /* gök */
        const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,css(C.t));g.addColorStop(.5,css(C.m));g.addColorStop(.74,css(C.b));g.addColorStop(.86,css(mixc(C.b,C.t,.55)));g.addColorStop(1,css(C.t));
        S.nf-=dt*(1+e*5);if(S.nf<0){S.fl=1;S.lx=R();S.nf=(e>.5?1.1:13)+R()*(e>.5?2:20)}const fl=S.fl>0?(S.fl>.7||S.fl<.5?S.fl:.15):0;if(S.fl>0)S.fl-=dt*1.9;S.lum=fl?[[S.lx*w,h*.1,[205,226,255],fl*1.3,D*.6]]:null;
        c.drawImage(yum(S,'yk',4,c=>{c.fillStyle=g;c.fillRect(0,0,w,h);for(const b of S.cl){b.x+=b.v*dt*S.sp*storm;if(b.x-b.r>1.1)b.x=-b.r;const r=b.r*D;c.globalAlpha=Math.min(1,b.a*(L?1.2:.5)+fl*.5);c.drawImage(haze(C.cl),b.x*w-r+S.mx*-14,b.y*h-r*.42,r*2,r*.84)}c.globalAlpha=1;
        if(fl){const lg=c.createRadialGradient(S.lx*w,h*.18,0,S.lx*w,h*.18,D*.7);lg.addColorStop(0,css([214,232,255],(L?.5:.55)*fl));lg.addColorStop(1,css([150,190,255],0));c.fillStyle=lg;c.fillRect(0,0,w,h)}}),0,0,w,h);
        /* geçen ışıklar (yolculuk): yakındaki hızlı ve büyük */
        S.gl=(S.gl||0)*Math.pow(.08,dt);c.globalCompositeOperation=L?'source-over':'lighter';for(const l of S.li){l.x-=l.z*.035*dt*S.sp;if(l.x<-.12){l.x=1.12;l.y=.52+Math.pow(R(),1.6)*.4}const r=l.r*S.u*(l.z+.5)*(1+S.gl*.4),X=l.x*w-S.mx*30*l.z,Y=l.y*h;
          c.globalAlpha=(L?.34:.46)*(.75+.25*Math.sin(T*1.3+l.p))*(1+S.gl);c.fillStyle=css(l.k===0?C.wm:l.k===1?C.cy:P.c2,.55);c.beginPath();c.arc(X,Y,r,0,TAU);c.fill();c.globalAlpha*=.8;c.drawImage(glow(l.k===0?C.wm:l.k===1?C.cy:P.c2,1),X-r*2.6,Y-r*2.6,r*5.2,r*5.2)}c.globalCompositeOperation='source-over';c.globalAlpha=1;
        /* dışarıda eğik yağmur */
        c.strokeStyle=css(C.dr,L?.5:.3);c.lineWidth=q;c.beginPath();for(const r of S.rn){r.y+=(1.5+r.z)*dt*S.sp*storm;r.x-=.34*r.z*dt*S.sp*storm;if(r.y>1.05){r.y=-.08;r.x=R()*1.25}const X=r.x*w,Y=r.y*h,l=(16+22*r.z)*q*storm;c.moveTo(X,Y);c.lineTo(X+l*.24,Y-l)}c.stroke();
        /* cam: yansıma + yolcu */
        const F=fcs(S,dt,.78),K=S.k,br=Math.sin(T*1.15)*.5+.5,gx=clamp(F.x-K.W*.5,w*.06,Math.max(w*.06,w-K.W*.9)),gy=h-K.H+2*q,hd=Math.sin(T*.38)*.012+S.mx*-.02,ks=K.s;
        c.save();c.globalAlpha=(L?.1:.13)+fl*.1;c.translate(gx-K.W*.04,0);c.scale(-.94,.94);c.drawImage(K.head,0,h/.94-K.H*1.02,K.W,K.H);c.drawImage(K.body,0,h/.94-K.H*1.02,K.W,K.H);c.restore();
        /* damlalar: birik, süzül, iz bırak */
        const G=S.gc,ob=obs(S);if((S.wp=(S.wp||0)+dt)>.6){S.wp=0;G.globalCompositeOperation='destination-out';G.fillStyle='rgba(0,0,0,.022)';G.fillRect(0,0,w,h);G.globalCompositeOperation='source-over'} /* izler yavaşça kurur */
        if(R()<dt*(S.thumb?1:9)*S.dn*storm)this.run(S,R()*w,R()*h*.5-10,(R()*3+2.4)*q);if(R()<dt*26*storm)this.bead(S,R()*w,R()*h,(Math.pow(R(),3)*3+.6)*q);
        S.rd=S.rd.filter(d=>{d.st-=dt;if(d.st<0&&R()<dt*.7){d.st=R()*.5}const tv=d.st>0?6:(60+d.r*44)*S.sp*(1+e);d.v+=(tv-d.v)*Math.min(1,dt*3);const y0=d.y;d.p+=dt*2.2;d.y+=d.v*dt;d.x+=Math.sin(d.p)*d.v*.055*dt*4*(R()*.6+.7);
          G.globalCompositeOperation='destination-out';G.lineWidth=d.r*2.1;G.lineCap='round';G.strokeStyle='#000';G.beginPath();G.moveTo(d.x,y0-1);G.lineTo(d.x,d.y);G.stroke();G.globalCompositeOperation='source-over';G.lineCap='butt';G.lineWidth=d.r*.9;G.strokeStyle=css(C.dr,.05);G.beginPath();G.moveTo(d.x,y0);G.lineTo(d.x,d.y);G.stroke();
          d.m+=d.y-y0;if(d.m>11*q){d.m=0;if(R()<.62)this.bead(S,d.x+(R()-.5)*d.r,y0-d.r*1.6,d.r*(R()*.2+.2));d.r*=.992}
          const o=d.v>30&&hitTop(ob,d.x,y0,d.y);if(o)emit(S,'rain',d.x,o.t,.7);return d.y<h+20&&d.r>.8*q});
        c.drawImage(S.g,0,0,w,h);for(const d of S.rd){c.save();c.translate(d.x,d.y);const sy=1.15+Math.min(.9,d.v/260);c.scale(1,sy);c.translate(-d.x,-d.y);this.bead(S,d.x,d.y,d.r,c);c.restore()}
        /* yolcu: nefes + baş */
        c.save();c.translate(gx+S.mx*8,gy);c.save();c.translate(0,K.H);c.scale(1,1+br*.008);c.translate(0,-K.H);const hp=()=>{c.translate(120*ks,150*ks-br*1.6*ks);c.rotate(hd);c.translate(-120*ks,-150*ks)};
        c.save();hp();c.drawImage(K.head,0,0,K.W,K.H);
        /* göz: kırpar */
        S.nb-=dt;if(S.nb<0)S.nb=R()<.2?.35:2.6+R()*4;const op=S.nb<.16?Math.abs(S.nb-.08)/.08:1;c.save();c.scale(ks,ks);c.lineCap='round';c.fillStyle=L?'#2c3a5e':'#0a1230';c.beginPath();c.ellipse(64.5,90,2.5,4.7*op+.3,.05,0,TAU);c.fill();if(op>.5){c.fillStyle=L?'#fff':'#cfe6ff';c.beginPath();c.arc(63.5,88,1,0,TAU);c.fill();c.fillStyle=css(C.wm,.7);c.beginPath();c.arc(65.2,92,.8,0,TAU);c.fill()}
        c.strokeStyle=L?'#2c3a5e':'#060b1e';c.lineWidth=1.7;c.beginPath();c.moveTo(60,90-5*op+op*0);c.quadraticCurveTo(65,84.4+5*(1-op),71,88);c.stroke();
        /* saç telleri rüzgârla / hareketle salınır */
        const st=(x0,y0,l,k,a,wd,cl)=>{const s1=Math.sin(T*1.25+k)*4*a+Math.sin(T*.53+k*2)*3*a-e*5*a;c.strokeStyle=cl||K.hair[1];c.lineWidth=wd;c.beginPath();c.moveTo(x0,y0);c.bezierCurveTo(x0-3,y0+l*.35,x0+s1*.4,y0+l*.7,x0-4+s1,y0+l);c.stroke()};
        st(80,76,42,0,1,2.4);st(83,78,54,.7,1.15,2);st(76,66,22,1.6,.6,1.8);st(106,112,34,2.2,.8,1.8);st(136,128,24,3,.8,1.6);st(148,126,20,3.8,.9,1.3);st(79,77,40,.2,1,.7,K.rim);c.restore();c.restore();
        c.drawImage(K.body,0,0,K.W,K.H);c.restore();c.restore();
        /* pencere çerçevesi + içerinin loşluğu */
        const v=c.createLinearGradient(0,0,w,0);v.addColorStop(0,css(C.dk,L?.04:.3));v.addColorStop(.3,css(C.dk,0));v.addColorStop(.72,css(C.dk,0));v.addColorStop(1,css(C.dk,L?.12:.5));c.fillStyle=v;c.fillRect(0,0,w,h);if(fl){c.fillStyle=css([200,224,255],fl*.12);c.fillRect(0,0,w,h)}}},
    /* Sakura: dönerek düşen kiraz çiçeği yaprakları; fare rüzgâr gibi iter */
    sakura:{op:1,click(S,x,y){for(const p of S.p){const dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy)+1;if(d<320){const f=(1-d/320)*260;p.kx=(p.kx||0)+dx/d*f;p.ky=(p.ky||0)+dy/d*f;p.va+=(R()-.5)*8}}},init(S){S.p=Array.from({length:cnt(S,46,8)},()=>this.mk(S,true))},mk(S,any){return{x:R()*S.w,y:any?R()*S.h:-20,s:(R()*6+6)*(S.thumb?.5:1),v:R()*30+28,a:R()*TAU,va:(R()-.5)*2,f:R()*TAU,vf:R()*2+1,sw:R()*TAU,c:R()}},
      frame(S,dt,t){const c=S.c,{w,h}=S;c.clearRect(0,0,w,h);const pink=mixc([255,183,197],P.acc,.18),pink2=mixc([255,214,224],P.c2,.15);
        for(const p of S.p){if(p.kx||p.ky){p.x+=p.kx*dt;p.y+=p.ky*dt;const k=Math.pow(.12,dt);p.kx*=k;p.ky*=k;p.va*=Math.pow(.5,dt);if(Math.abs(p.kx)+Math.abs(p.ky)<2)p.kx=p.ky=0}p.sw+=dt*.9;
          /* balonun üstüne konan yaprak bir süre durur, sonra kenardan kayıp düşer */
          if(p.ld){p.ld-=dt;const o=p.lo;p.x+=p.sd*dt*(p.ld<1?40:6);if(!o||p.ld<=0||p.x<o.l-4||p.x>o.r+4){p.ld=0;p.lo=null}else{p.y=o.t-p.s*.4;p.f=1.57}}
          else{const y0=p.y;p.y+=p.v*dt*S.sp;p.x+=(Math.sin(p.sw)*22+18)*dt*S.sp;p.a+=p.va*dt*S.sp;p.f+=p.vf*dt*S.sp;const o=hitTop(obs(S),p.x,y0,p.y);if(o&&!p.kx&&R()<.7){emit(S,'land',p.x,o.t,.5);p.ld=2+R()*4;p.lo=o;p.sd=R()<.5?-1:1;p.y=o.t-p.s*.4}}
          if(S.mon){const dx=p.x-S.px,dy=p.y-S.py,d=Math.hypot(dx,dy);if(d<140&&d>1){p.x+=dx/d*90*dt;p.y+=dy/d*50*dt;p.va+=dt*2}}
          if(p.y>h+20||p.x>w+30)Object.assign(p,this.mk(S,false),{x:R()*w*1.1-w*.2});
          /* basılı tut: yapraklar tutulan noktanın çevresinde hortum gibi döner (sadece çizildiği yer), bırakınca yollarına döner */
          const[px,py]=disp(S,p.x,p.y,Math.max(w,h)*.55,.5,3.6);c.save();c.translate(px,py);c.rotate(p.a+S.he*t*4);c.scale(1,Math.max(.15,Math.abs(Math.cos(p.f))));const s=p.s*(1+S.he*.5);
          c.fillStyle=css(p.c<.5?pink:pink2,.9);c.beginPath();c.moveTo(0,-s);c.bezierCurveTo(s*.9,-s*.9,s*.8,s*.5,0,s);c.bezierCurveTo(-s*.8,s*.5,-s*.9,-s*.9,0,-s);c.fill();
          c.fillStyle=css([255,255,255],.35);c.beginPath();c.ellipse(-s*.15,-s*.2,s*.18,s*.45,.3,0,TAU);c.fill();c.restore()}}},
    /* Rüzgâr akımı: binlerce zerre görünmez bir akım alanını izler, ipeksi izler bırakır */
    akim:{op:.9,click(S,x,y){for(let i=0;i<Math.min(260,S.q.length);i++){const p=S.q[Math.floor(R()*S.q.length)];p.x=x+(R()-.5)*30;p.y=y+(R()-.5)*30;p.l=R()*3+2}},init(S){S.q=Array.from({length:cnt(S,1100,120)},()=>this.mk(S));S.c.clearRect(0,0,S.w,S.h)},mk(S){return{x:R()*S.w,y:R()*S.h,l:R()*4+2,k:R()}},
      frame(S,dt,t){const c=S.c,{w,h}=S;c.globalCompositeOperation='destination-out';c.fillStyle=`rgba(0,0,0,${S.thumb?.12:.05})`;c.fillRect(0,0,w,h);c.globalCompositeOperation=P.light?'source-over':'lighter';
        const sc=S.thumb?.012:.0022,sp=(S.thumb?28:70)*S.sp;c.lineWidth=S.thumb?.7:1.1;
        const ob=obs(S),ho=S.he>.005?{x:S.hpx,y:S.hpy,k:S.he}:null;
        const CK=[P.acc,P.c2,P.c3].map(k=>css(k,Math.min(1,.55*(1+S.he*.8))));for(const p of S.q){let a=noise(p.x*sc,p.y*sc+t*.04)*TAU*1.6+(S.mon?Math.atan2(S.py-p.y,S.px-p.x)*.08:0);
          if(ho){const dx=ho.x-p.x,dy=ho.y-p.y,d=Math.hypot(dx,dy);const HR=Math.max(w,h)*.5;if(d<HR)a=lerp(a,Math.atan2(dy,dx)+1.25,clamp((1-d/HR)*ho.k*3,0,1))}
          let nx=p.x+Math.cos(a)*sp*dt,ny=p.y+Math.sin(a)*sp*dt;if(ob&&inside(ob,nx,ny)){p.l=-1}
          c.strokeStyle=CK[p.k<.45?0:p.k<.75?1:2];c.beginPath();c.moveTo(p.x,p.y);c.lineTo(nx,ny);c.stroke();p.x=nx;p.y=ny;p.l-=dt;
          if(p.l<0||p.x<0||p.x>w||p.y<0||p.y>h)Object.assign(p,this.mk(S))}c.globalCompositeOperation='source-over'}},
    /* Bokeh: odak dışı yumuşak ışıklar, derinliğe göre fareyle kayar */
    bokeh:{op:.95,click(S,x,y){const X=x/S.w,Y=y/S.h;for(const b of S.b){const dx=b.x-X,dy=b.y-Y,d=Math.hypot(dx,dy)+.001;if(d<.3){const f=(1-d/.3)*.05*(b.z+.3);b.x+=dx/d*f;b.y+=dy/d*f}}},init(S){S.b=Array.from({length:cnt(S,34,8)},()=>({x:R(),y:R(),z:R(),r:R()*60+20,p:R()*TAU,v:R()*.02+.006,k:Math.floor(R()*4)}))},
      frame(S,dt,t){const c=S.c,{w,h}=S;c.clearRect(0,0,w,h);c.globalCompositeOperation=P.light?'source-over':'lighter';
        for(const b of S.b.sort((a,b)=>a.z-b.z)){b.y-=b.v*dt*S.sp;if(b.y<-.15){b.y=1.15;b.x=R()}const r=b.r*(.5+b.z)*(S.thumb?.35:1)*(1+S.he*.35),[x,y]=disp(S,b.x*w-S.mx*w*.06*b.z,b.y*h-S.my*h*.06*b.z+Math.sin(t*.4+b.p)*10,Math.max(w,h)*.75,.5+.4*b.z,.9),col=[P.acc,P.c2,P.c3,P.warm][b.k];
          const g=c.createRadialGradient(x,y,r*.55,x,y,r);const bA=1+S.he*.9;g.addColorStop(0,css(col,(.16+.12*b.z)*bA));g.addColorStop(.85,css(col,(.24+.12*b.z)*bA));g.addColorStop(1,css(col,0));c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
        c.globalCompositeOperation='source-over'}},
    /* İpek dalgalar: ortada kabaran, iç içe geçen parlak şeritler (Siri dalgası gibi); fare yüksekliği genliği değiştirir */
    ipek:{op:.95,click(S,x,y,k=0){S.am=Math.min(3,(S.am||0)+1.4+k)},init(S){S.wv=Array.from({length:4},(_,i)=>({f:R()*1.5+1.2,p:R()*TAU,s:R()*.6+.5,k:i}))},
      frame(S,dt,t){const c=S.c,{w,h}=S,cy=h*.55,A=h*.2*(1+(S.am=(S.am||0)*Math.pow(.3,dt))+S.he*2.2)*(S.mon?.6+(1-S.py/h)*.8:1),T=t*S.sp,lines=S.thumb?6:Math.round(10*clamp(S.dn,.4,1.8));c.clearRect(0,0,w,h);c.globalCompositeOperation=P.light?'source-over':'lighter';c.lineWidth=S.thumb?.6:1.1;
        for(const v of S.wv){const col=[P.acc,P.c2,P.c3,P.warm][v.k];for(let j=0;j<lines;j++){const o=j/lines;c.strokeStyle=css(col,Math.min(1,(.06+.3*(1-Math.abs(o-.5)*2))*(1+S.he*1.2)));c.beginPath();
          for(let x=0;x<=w;x+=S.thumb?4:8){const u=x/w,env=Math.pow(Math.sin(Math.PI*u),2),y=cy+Math.sin(u*TAU*v.f+T*v.s+v.p+o*.9)*A*env*(.6+.4*Math.sin(T*.3+v.p))+(o-.5)*30*env;x?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}}
        c.globalCompositeOperation='source-over'}},

    /* ══════ 2026-12-10 yeni sahneler (kullanıcı: “daha fazla arka plan, animasyonu bol, göze hitap eden”) ══════
       Hepsi temanın renklerinden (P) türer → gece/gündüz ve vurgu rengi çalışır; tıklama = sahnenin kendi doğal tepkisi (halka/çizgi yok), basılı tutma = güçlü tepki. */

    /* Kuzey ışıkları: yıldızlı gökte dalgalanan ışık perdeleri (alt kenarı parlak, yukarı doğru söner), önde dağ silueti; tıklama perdede ışık dalgası yürütür */
    kuzey:{op:1,click(S,x){(S.rp||(S.rp=[])).push({x,t:0});if(S.rp.length>5)S.rp.shift()},
      init(S){S.st=Array.from({length:cnt(S,240,30)},()=>({x:R(),y:R()*.85,s:R()*1.3+.3,p:R()*TAU,z:R()}));S.rp=[];
        S.col=[P.c3,P.acc,P.c2].map(cl=>{const s=document.createElement('canvas');s.width=1;s.height=128;const x=s.getContext('2d'),g=x.createLinearGradient(0,128,0,0);
          g.addColorStop(0,css(cl,0));g.addColorStop(.05,css(mixc(cl,[255,255,255],.45),1));g.addColorStop(.2,css(cl,.8));g.addColorStop(.55,css(cl,.25));g.addColorStop(1,css(cl,0));x.fillStyle=g;x.fillRect(0,0,1,128);return s});
        S.m1=ridge(48,.11,2);S.m2=ridge(70,.06,5)},
      frame(S,dt,t){const c=S.c,{w,h}=S,T=t*S.sp,st=S.thumb?2:4;c.clearRect(0,0,w,h);
        const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,css(P.bg,0));sky.addColorStop(1,css(mixc(P.bg,P.c3,.25),P.light?.45:.8));c.fillStyle=sky;c.fillRect(0,0,w,h);
        c.fillStyle=css(P.ink);for(const s of S.st){sa(c,(.2+.35*Math.sin(t*1.3+s.p))*(P.light?.6:1));c.fillRect(s.x*w-S.mx*w*.02*s.z,s.y*h-S.my*h*.02*s.z,s.s,s.s)}c.globalAlpha=1;
        /* basılı tut: tutulan yerin üstündeki perde giderek parlar, genişler ve yükselir (S.he); bırakınca söner */
        const HK=S.he*1.9,HW=w*(.18+S.he*.16);S.rp=S.rp.filter(r=>(r.t+=dt)<3.5);c.globalCompositeOperation=P.light?'source-over':'lighter';
        c.drawImage(yum(S,'yk',st,(c,W,H)=>{c.setTransform(1,0,0,H/h,0,0);c.globalCompositeOperation=P.light?'source-over':'lighter';
        for(let b=0;b<3;b++){const spr=S.col[b],base=.2+b*.1;
          for(let i=0;i<W;i++){const u=(i+.5)/W,x=u*w;let y=h*(base+noise(u*2.2+b*7,T*.06+b)*.17+Math.sin(u*3+T*.15+b*2)*.045),a=clamp(noise(u*6+b*13,T*.18+b*3)+.35,0,1);
            a=a*a*(.7+.3*Math.sin(x*.23+T*2.6+b));if(HK&&Math.abs(x-S.hpx)<HW){const e=1-Math.abs(x-S.hpx)/HW;a*=1+HK*e;y-=S.he*e*h*.05}
            for(const r of S.rp){const d=Math.abs(Math.abs(x-r.x)-r.t*w*.4);if(d<70){const e=(1-d/70)*(1-r.t/3.5);a+=e*.8;y-=e*18}}
            if(a<.02)continue;const L=h*(.2+.22*(noise(u*4+b,T*.1)+.5));c.globalAlpha=clamp(a*(P.light?.6:.86),0,1);c.drawImage(spr,i,y-L,1,L)}}}),0,0,w,h);
        c.globalAlpha=1;c.globalCompositeOperation='source-over';
        hills(c,S.m1,w,h,css(mixc(P.bg,P.c3,.12),.96),-S.mx*w*.01);hills(c,S.m2,w,h,css(mixc(P.bg,[0,0,0],P.light?.06:.4),1),-S.mx*w*.025)}},

    /* Kara delik (2026-12-09 büyüdü ve güzelleşti — kullanıcı: “çok güzel ama biraz daha büyük ve güzel olabilirdi”):
       sıcak renkli yığılma diski (iç kenar beyaz-sıcak → kehribar → vurgu rengi; yumuşak bant + dönen zerreler, yaklaşan taraf parlak),
       diskin arkası deliğin üstünde geniş, altında ince IŞIK HALKASI olarak kıvrılır (mercek), ince foton halkası, sıcak hale;
       arkadaki yıldızlar halkanın çevresinde bükülür. Odak: boş alana yerleşir (fcs) ama boşluk dar olsa da kısa kenarın en az ~%32'si kadar.
       Tıkla → disk hızlanır + parlar. Basılı tut (S.he) → disk giderek hızlanır, ışık yoğunlaşır, delik biraz büyür, yıldızlar içeri bükülür,
       zirvede bir parlama; bırakınca eski hâline söner */
    karadelik:{op:1,click(S){S.kv=Math.min(6,(S.kv||0)+2.5);S.fl=1},
      init(S){S.d=Array.from({length:cnt(S,1600,260)},()=>({u:Math.pow(R(),1.6),a:R()*TAU,s:R()*1.2+.4,j:(R()-.5)*.07}));
        S.bs=Array.from({length:cnt(S,300,40)},()=>({x:R(),y:R(),s:R()*1.2+.3,p:R()*TAU}));S.kv=0;S.fl=0;S.pk=0;
        const HOT=[255,244,222],AM=mixc([255,166,72],P.acc,.12),OUT=mixc(P.acc,[255,112,92],.28);S.pal={HOT,AM,OUT};
        S.col=u=>u<.1?HOT:u<.42?mixc(HOT,AM,(u-.1)/.32):mixc(AM,OUT,Math.min(1,(u-.42)/.5));for(const p of S.d)p.c=css(S.col(p.u))},
      frame(S,dt,t){const c=S.c,{w,h}=S,F=fcs(S,dt,.7),m=Math.min(w,h),e=S.he,cx=F.x+S.mx*w*.03,cy=F.y+S.my*h*.03,{HOT,AM,OUT}=S.pal,
          rad=Math.max(F.r*1.25,m*(S.thumb?.44:.32))*(1+e*.05),rh=rad*.18*(1+e*.1),r0=rh*1.6,lt=P.light,cmp=lt?'source-over':'lighter',A=F.a,A2=.6+.4*A;c.clearRect(0,0,w,h);S.geo=[cx,cy,-.12,.17,rh,rad];S.lum=[[cx,cy,AM,.8+e*.7+S.fl*.4,rad*.8]];
        S.kv*=Math.pow(.35,dt);S.fl*=Math.pow(.25,dt);if(e>.97&&!S.pk){S.pk=1;S.fl=1}else if(e<.5)S.pk=0;
        const fl=1+S.fl*.6+e*.75,tilt=.17,ang=-.12,cs=Math.cos(ang),sn=Math.sin(ang),spin=1+S.kv+e*e*5;c.globalCompositeOperation=cmp;
        /* arka yıldızlar: deliğin çevresinde bükülür (mercek); basılıyken daha da içeri bükülmüş görünür (konumları değişmez) */
        const ik=css(P.ink);for(const b of S.bs){const dx=b.x*w-cx,dy=b.y*h-cy,d=Math.hypot(dx,dy)||1;if(d<rh*1.1)continue;
          const d2=(d+rh*rh*2.8/d)*(1-e*.3*clamp(1-d/(rad*2.4),0,1)),near=clamp(1-d/(rh*6),0,1),s=b.s*(1+near);
          c.fillStyle=near?css(mixc(P.ink,AM,near)):ik;sa(c,((.25+.3*Math.sin(t*1.3+b.p))*(lt?.6:1)+near*.4)*A);c.fillRect(cx+dx/d*d2,cy+dy/d*d2,s,s)}c.globalAlpha=1;
        /* sıcak hale */
        {const r=rad*1.25;c.globalAlpha=Math.min(1,(lt?.1:.16)*fl*A);c.drawImage(glow(AM,1),cx-r,cy-r*.5,r*2,r);c.globalAlpha=1}
        /* yumuşak disk bandı: half<0 arka yarı (deliğin arkası), >0 ön yarı */
        const band=(half,al)=>{c.save();c.translate(cx,cy);c.rotate(ang);c.scale(1,tilt);c.beginPath();c.rect(-rad*1.05,half<0?-rad*1.05:0,rad*2.1,rad*1.05);c.clip();
          const g=c.createRadialGradient(0,0,r0*.92,0,0,rad);g.addColorStop(0,css(HOT,0));g.addColorStop(.08,css(HOT,Math.min(1,.85*al)));g.addColorStop(.16,css(AM,Math.min(1,.6*al)));
          g.addColorStop(.5,css(OUT,.22*al));g.addColorStop(1,css(OUT,0));c.fillStyle=g;c.beginPath();c.arc(0,0,rad,0,TAU);c.arc(0,0,r0*.92,0,TAU,true);c.fill();c.restore()};
        const pa=A2*(1+S.fl*.4+e*.35),pt=(x,y,s,col,a)=>{c.fillStyle=col;sa(c,a*pa);c.fillRect(cx+x*cs-y*sn,cy+x*sn+y*cs,Math.max(1,s),Math.max(1,s))};
        band(-1,(lt?.55:.62)*A2*Math.min(1.5,fl));
        /* diskin arka yarısındaki zerreler */
        for(const p of S.d){const r=r0+p.u*(rad-r0);p.a+=dt*S.sp*(1.1*Math.pow(r0/r,1.5)+.05)*spin;if(Math.sin(p.a)>=0)continue;const ca=Math.cos(p.a),be=.45+.55*(.5+.5*ca);
          pt(ca*r,Math.sin(p.a)*r*tilt+p.j*r*tilt,p.s,p.c,(.16+.4*(1-p.u))*be)}c.globalAlpha=1;
        /* mercek halkası: diskin arkası deliğin üstünde geniş, altında ince ışık halkası olarak görünür */
        const ring=(r1,r2,half,al)=>{c.save();c.translate(cx,cy);c.rotate(ang);c.beginPath();c.rect(-r2*1.1,half<0?-r2*1.1:-rh*.02,r2*2.2,r2*1.1+rh*.02);c.clip();
          const g=c.createRadialGradient(0,0,r1,0,0,r2);g.addColorStop(0,css(HOT,Math.min(1,al)));g.addColorStop(.12,css(HOT,Math.min(1,al*.75)));g.addColorStop(.38,css(AM,al*.42));g.addColorStop(.75,css(OUT,al*.12));g.addColorStop(1,css(OUT,0));
          c.fillStyle=g;c.beginPath();c.arc(0,0,r2,0,TAU);c.arc(0,0,r1,0,TAU,true);c.fill();c.restore()};
        const la=(lt?.6:.8)*A2*Math.min(1.6,fl);ring(rh*1.04,rh*2.25,-1,la);ring(rh*1.04,rh*1.5,1,la*.55);
        /* olay ufku (gölge) */
        c.globalCompositeOperation='source-over';c.fillStyle=css(mixc(P.bg,[0,0,0],lt?.85:.8),1);c.beginPath();c.arc(cx,cy,rh,0,TAU);c.fill();c.globalCompositeOperation=cmp;
        /* ince foton halkası */
        c.lineWidth=Math.max(1,rh*.035);c.strokeStyle=css(HOT,Math.min(1,(.8+S.fl*.2+e*.2)*A2));c.beginPath();c.arc(cx,cy,rh*1.02,0,TAU);c.stroke();
        /* ön yarı: bant + zerreler deliğin önünden geçer */
        band(1,(lt?.6:.7)*A2*Math.min(1.5,fl));
        for(const p of S.d){if(Math.sin(p.a)<0)continue;const r=r0+p.u*(rad-r0),ca=Math.cos(p.a),be=.45+.55*(.5+.5*ca);pt(ca*r,Math.sin(p.a)*r*tilt+p.j*r*tilt,p.s,p.c,(.2+.45*(1-p.u))*be)}c.globalAlpha=1;
        c.globalCompositeOperation='source-over'}},

    /* Bulutsu: üst üste binen renkli gaz bulutları, koyu toz şeritleri, parıldayan yıldızlar (büyükler ışık çizgili).
       Tıkla → orada yeni bir yıldız doğar ve kalır; basılı tut → bulutlar o noktanın çevresinde girdap olur */
    nebula:{op:1,click(S,x,y){S.nv.push({x,y,t:0,k:Math.floor(R()*4)});if(S.nv.length>5)S.nv.shift()},
      /* basılı tut: bulutlar ve yıldızlar tutulan noktanın çevresinde girdap olur (sadece çizildiği yer, S.he); bırakınca girdap çözülür, her şey yerine döner */
      init(S){S.cl=Array.from({length:S.thumb?12:cnt(S,24,10)},(_,i)=>({x:R(),y:R(),r:R()*.3+.18,k:i%4,p:R()*TAU,a:R()*.5+.5,z:R(),e:R()*.6+.45,ro:R()*TAU}));
        S.dl=Array.from({length:S.thumb?3:6},()=>({x:R(),y:R(),r:R()*.25+.15,ro:R()*TAU,p:R()*TAU}));S.st=Array.from({length:cnt(S,380,40)},()=>({x:R(),y:R(),s:R()*1.2+.3,p:R()*TAU,z:R()}));
        S.big=Array.from({length:cnt(S,10,3)},()=>({x:R(),y:R(),s:R()*1.6+1.3,p:R()*TAU,k:Math.floor(R()*4),b:0}));S.nv=[]},
      star(c,x,y,s,col,a=1){const r=s*5;c.globalAlpha=a;c.drawImage(glow(col,.4),x-r,y-r,r*2,r*2);c.fillStyle=css(mixc(col,[255,255,255],.7),.85);c.fillRect(x-s*3.2,y-.5,s*6.4,1);c.fillRect(x-.5,y-s*3.2,1,s*6.4);c.beginPath();c.arc(x,y,s*.6,0,TAU);c.fill();c.globalAlpha=1},
      frame(S,dt,t){const c=S.c,{w,h}=S,T=t*S.sp,D=Math.max(w,h),cols=[P.acc,P.c2,P.c3,P.warm];c.clearRect(0,0,w,h);c.globalCompositeOperation=P.light?'multiply':'lighter';
        const VR=D*.7;
        c.globalCompositeOperation='source-over';c.drawImage(yum(S,'yk',4,c=>{c.globalCompositeOperation=P.light?'multiply':'lighter';
        for(const q of S.cl){const[x,y]=disp(S,(q.x+.04*Math.sin(T*.05+q.p))*w-S.mx*w*.05*q.z,(q.y+.04*Math.cos(T*.043+q.p))*h-S.my*h*.05*q.z,VR,.42,3.4),r=D*q.r*(1+.06*Math.sin(T*.18+q.p));
          c.save();c.translate(x,y);c.rotate(q.ro+T*.01+S.he*1.2);c.scale(1,q.e);c.globalAlpha=Math.min(1,(P.light?.34:.42)*q.a*(.8+.2*Math.sin(T*.25+q.p*2))*(1+S.he*.6));c.drawImage(haze(mixc(cols[q.k],P.bg,.12)),-r,-r,r*2,r*2);c.restore()}
        c.globalCompositeOperation='source-over';for(const d of S.dl){const r=D*d.r;c.save();c.translate(d.x*w-S.mx*w*.03,d.y*h-S.my*h*.03);c.rotate(d.ro+Math.sin(T*.03+d.p)*.1);c.scale(1,.22);c.globalAlpha=P.light?.25:.45;c.drawImage(glow(P.bg,1),-r,-r,r*2,r*2);c.restore()}}),0,0,w,h);
        c.globalAlpha=1;c.globalCompositeOperation=P.light?'source-over':'lighter';
        c.fillStyle=css(P.ink);for(const s of S.st){sa(c,(.25+.3*Math.sin(t*1.4+s.p))*(P.light?.6:1));const[x,y]=disp(S,s.x*w-S.mx*w*.02*s.z,s.y*h-S.my*h*.02*s.z,VR,.42,3.4);c.fillRect(x,y,s.s,s.s)}c.globalAlpha=1;
        for(const s of S.big){s.b*=Math.pow(.35,dt);const[x,y]=disp(S,s.x*w-S.mx*w*.03,s.y*h-S.my*h*.03,VR,.42,3.4);this.star(c,x,y,s.s*(S.thumb?.5:1)*(1+.2*Math.sin(t*1.1+s.p)+s.b),cols[s.k])}
        S.nv=S.nv.filter(n=>{n.t+=dt;const k=n.t/1.4;if(k>=1){S.big.push({x:n.x/w,y:n.y/h,s:1.6+R(),p:R()*TAU,k:n.k,b:.7});if(S.big.length>24)S.big.shift();return false}
          const r=30+k*Math.min(w,h)*.18;c.globalAlpha=Math.sin(Math.PI*k)*.45;c.drawImage(glow(cols[n.k],1),n.x-r,n.y-r,r*2,r*2);c.globalAlpha=1;this.star(c,n.x,n.y,1.5+Math.sin(Math.PI*k)*3,cols[n.k],Math.min(1,k*3));return true});
        c.globalCompositeOperation='source-over'}},

    /* Kayan yıldızlar: Samanyolu kuşağı, parıldayan yıldızlar, ufuk ışığı ve dağlar; ara sıra kayan yıldız.
       Tıkla → oradan bir kayan yıldız; basılı tut → meteor yağmuru */
    kayan:{op:1,click(S,x,y){this.shoot(S,x,y)},hold(S,x,y,k,dt){S.hc=(S.hc||0)-dt;if(S.hc<0){S.hc=Math.max(.035,.32-S.he*.3);this.shoot(S,x+(R()-.5)*S.w*(.6+S.he*.7),S.h*R()*(.55-S.he*.2))}},/* basılı tut: meteor yağmuru giderek sıklaşır (zirvede en yoğun), bırakınca durur */
      shoot(S,x,y){if(S.sh.length>34)return;const m=Math.min(S.w,S.h),a=R()<.5?.35+R()*.35:Math.PI-.35-R()*.35;S.sh.push({x,y,a,v:m*(1.2+R()*.9),L:m*(.16+R()*.14),t:0,T:.7+R()*.6})},
      init(S){S.st=Array.from({length:cnt(S,460,60)},()=>({x:R(),y:Math.pow(R(),1.25)*.82,s:R()<.07?R()*1.2+1.3:R()*1+.3,p:R()*TAU,f:R()*2+.6,z:R()}));
        S.mw=Array.from({length:cnt(S,650,90)},()=>({u:R(),o:(R()+R()+R()-1.5)*.55,s:R()*.9+.2,p:R()*TAU}));S.mg=Array.from({length:16},(_,i)=>({u:i/15+(R()-.5)*.05,o:(R()-.5)*.3,r:R()*.08+.07,k:i%3}));
        S.m1=ridge(54,.16,2.3);S.m2=ridge(80,.08,5.1);S.sh=[];S.nx=.8+R()*1.5},
      frame(S,dt,t){const c=S.c,{w,h}=S,cmp=P.light?'source-over':'lighter',hz=h*.86;c.clearRect(0,0,w,h);
        const sky=c.createLinearGradient(0,0,0,hz);sky.addColorStop(0,css(P.bg,0));sky.addColorStop(.7,css(mixc(P.bg,P.acc,.12),P.light?.3:.5));sky.addColorStop(1,css(mixc(P.bg,P.c2,.35),P.light?.45:.75));c.fillStyle=sky;c.fillRect(0,0,w,hz+2);
        c.globalCompositeOperation=cmp;const ax=-w*.05,ay=h*.78,dx=w*1.1,dy=-h*.76,dl=Math.hypot(dx,dy),nx=-dy/dl,ny=dx/dl,bw=Math.min(w,h)*.22,px=-S.mx*w*.02,py=-S.my*h*.02;
        c.drawImage(yum(S,'yk',4,c=>{c.globalCompositeOperation=cmp;for(const g of S.mg){const r=Math.max(w,h)*g.r;c.globalAlpha=P.light?.1:.11;c.drawImage(glow([P.c2,P.acc,P.warm][g.k],1),ax+dx*g.u+nx*g.o*bw+px-r,ay+dy*g.u+ny*g.o*bw+py-r,r*2,r*2)}
          const r=w*.6;c.globalAlpha=P.light?.12:.2;c.translate(w*.5,hz);c.scale(1,.18);c.drawImage(glow(P.c2,1),-r,-r,r*2,r*2)}),0,0,w,h);const ik=css(P.ink);c.fillStyle=ik;
        for(const s of S.mw){sa(c,(.18+.2*Math.sin(t*2+s.p))*(1-Math.abs(s.o)*.8)*(P.light?.6:1));c.fillRect(ax+dx*s.u+nx*s.o*bw+px,ay+dy*s.u+ny*s.o*bw+py,s.s,s.s)}
        const gs=glow(mixc(P.ink,P.acc,.3),.3);for(const s of S.st){const a=(.3+.35*Math.sin(t*s.f+s.p))*(P.light?.6:1),X=s.x*w-S.mx*w*.025*s.z,Y=s.y*h-S.my*h*.025*s.z;
          if(s.s>1.2){const r=s.s*3.5;sa(c,a*.7);c.drawImage(gs,X-r,Y-r,r*2,r*2)}sa(c,a+.15);c.fillRect(X,Y,s.s,s.s)}c.globalAlpha=1;
        S.nx-=dt*S.sp;if(S.nx<0){S.nx=(1.6+R()*3.5)/clamp(S.dn,.4,2);this.shoot(S,w*(.1+R()*.8),h*(.04+R()*.3))}
        c.lineCap='round';S.sh=S.sh.filter(s=>{s.t+=dt*S.sp;if(s.t>s.T)return false;const fa=Math.sin(Math.PI*s.t/s.T),X=s.x+Math.cos(s.a)*s.v*s.t,Y=s.y+Math.sin(s.a)*s.v*s.t;if(Y>hz)return false;
          const L=s.L*(.4+.6*fa),tx=X-Math.cos(s.a)*L,ty=Y-Math.sin(s.a)*L,g=c.createLinearGradient(X,Y,tx,ty);g.addColorStop(0,css([255,255,255],.95*fa));g.addColorStop(.25,css(mixc(P.acc,[255,255,255],.4),.5*fa));g.addColorStop(1,css(P.acc,0));
          c.strokeStyle=g;c.lineWidth=S.thumb?1:2.2;c.beginPath();c.moveTo(X,Y);c.lineTo(tx,ty);c.stroke();const r=S.thumb?3:9;c.globalAlpha=fa;c.drawImage(glow(mixc(P.acc,[255,255,255],.6),.3),X-r,Y-r,r*2,r*2);c.globalAlpha=1;return true});
        c.globalCompositeOperation='source-over';const near=css(mixc(P.bg,[0,0,0],P.light?.08:.45),1);hills(c,S.m1,w,h,css(mixc(P.bg,P.acc,.14),1),-S.mx*w*.012);
        c.fillStyle=near;c.fillRect(0,h-h*.03,w,h*.03);hills(c,S.m2,w,h,near,-S.mx*w*.03)}},

    /* Havai fişek: roketler yükselip patlar — şakayık (dolu küre), halka, altın söğüt (uzun süzülen, ışıldayan), iki renkli; izler yavaşça söner.
       Tıkla → oraya roket; basılı tut → art arda gösteri */
    havai:{op:1,au:()=>P.light?P.warm:mixc(P.acc,[255,186,92],.92)/* altın: vurgu mavi olunca griye dönmesin */,click(S,x,y){this.go(S,x,y)},hold(S,x,y,k,dt){S.hc=(S.hc||0)-dt;if(S.hc<0){S.hc=.55-S.he*.42;this.go(S,x+(R()-.5)*(160+S.he*220),y+(R()-.5)*(90+S.he*120))}},/* basılı tut: gösteri giderek hızlanır ve yayılır (final), bırakınca durur */
      go(S,tx,ty){if(S.rk.length>12)return;S.rk.push({x0:tx+(R()-.5)*S.w*.12,y0:S.h+8,tx,ty,t:0,T:1+R()*.35,k:Math.floor(R()*4),ty2:Math.floor(R()*4),lx:null,ly:null})},
      init(S){S.rk=[];S.pt=[];S.nx=.4;S.c.clearRect(0,0,S.w,S.h)},
      boom(S,r){emit(S,'shock',r.tx,r.ty,.8);const m=Math.min(S.w,S.h),n=Math.round((S.thumb?36:80)*clamp(S.dn,.5,1.6)),cols=[P.acc,P.c2,P.c3,this.au()],c1=(emit(S,'light',r.tx,r.ty,1.5,cols[r.k]),cols[r.k]),c2=cols[(r.k+1+Math.floor(R()*3))%4],v0=m*(S.thumb?.55:.36);
        S.pt.push({x:r.tx,y:r.ty,fl:1,t:0,L:.5,c:mixc(c1,[255,255,255],.4),v:v0});
        for(let i=0;i<n;i++){/* kıvılcımlar küre yüzeyinden dağılır, ekrana izdüşümü görünür */const a=i/n*TAU+R()*.05,sf=Math.sqrt(1-Math.pow(R()*2-1,2));let v,L=1.3+R()*.7,g=70,dr=.9,c=c1,tw=0;
          if(r.ty2===0)v=v0*sf*(.92+R()*.08);else if(r.ty2===1)v=v0*(.95+R()*.05);else if(r.ty2===2){v=v0*(.2+sf*.62);L=2.4+R()*.8;g=40;dr=1.6;c=this.au();tw=1}else{v=v0*sf*(i%2?.55:1)*(.9+R()*.1);c=i%2?c2:c1}
          S.pt.push({x:r.tx,y:r.ty,ox:r.tx,oy:r.ty,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,L,g,dr,c,tw,s:S.thumb?1:1.6+R()*.8})}
        if(S.pt.length>1400)S.pt.splice(0,S.pt.length-1400)},
      frame(S,dt,t){const c=S.c,{w,h}=S,sp=S.sp;c.globalCompositeOperation='destination-out';c.fillStyle=`rgba(0,0,0,${clamp(1-Math.pow(.0006,dt),.05,.6)})`;c.fillRect(0,0,w,h);c.globalCompositeOperation=P.light?'source-over':'lighter';c.lineCap='round';
        S.nx-=dt*sp;if(S.nx<0){S.nx=(.7+R()*1.6)/clamp(S.dn,.4,2);this.go(S,w*(.15+R()*.7),h*(.12+R()*.33))}
        S.rk=S.rk.filter(r=>{r.t+=dt*sp;const k=Math.min(1,r.t/r.T),e=1-Math.pow(1-k,2.2),x=lerp(r.x0,r.tx,e)+Math.sin(r.t*14)*1.2,y=lerp(r.y0,r.ty,e);
          if(r.lx!=null){c.strokeStyle=css(this.au(),.8);c.lineWidth=S.thumb?1:2;c.beginPath();c.moveTo(r.lx,r.ly);c.lineTo(x,y);c.stroke()}c.drawImage(glow(this.au(),.3),x-5,y-5,10,10);r.lx=x;r.ly=y;
          if(!S.thumb&&R()<.6)S.pt.push({x,y,vx:(R()-.5)*20,vy:20+R()*30,t:0,L:.5,g:60,dr:2,c:this.au(),s:1});if(k>=1){this.boom(S,r);return false}return true});
        S.pt=S.pt.filter(p=>{p.t+=dt*sp;if(p.t>p.L)return false;const q=p.t/p.L;
          if(p.fl){const r=p.v*.5*(.4+q);c.globalAlpha=(1-q)*(1-q)*.2;c.drawImage(glow(p.c,1),p.x-r,p.y-r,r*2,r*2);c.globalAlpha=1;return true}
          const f=Math.pow(.18,dt*p.dr*sp);p.vx*=f;p.vy*=f;p.vy+=p.g*dt*sp;const px=p.x,py=p.y;p.x+=p.vx*dt*sp;p.y+=p.vy*dt*sp;let a=Math.pow(1-q,1.3);if(p.tw)a*=.55+.45*Math.sin(t*38+p.x);
          /* merkezde üst üste binen parçacıklar beyaz top olmasın: açıldıkça parlar; ışıklı iz çizgi olarak */const dg=p.ox==null?1:clamp(Math.hypot(p.x-p.ox,p.y-p.oy)/(Math.min(w,h)*.13),.05,1);a*=dg;
          c.strokeStyle=css(mixc(p.c,[255,255,255],Math.max(0,.5-q*1.6)),a);c.lineWidth=p.s*(1-q*.45);c.beginPath();c.moveTo(px,py);c.lineTo(p.x+.01,p.y+.01);c.stroke();if(q<.35&&!S.thumb){const r=p.s*2.5;c.globalAlpha=a*dg*.4;c.drawImage(glow(p.c,.3),p.x-r,p.y-r,r*2,r*2);c.globalAlpha=1}return true});
        c.globalCompositeOperation='source-over'}},

    /* Denizanası: derin suda nabız gibi kasılarak yükselen ışıltılı denizanaları (kubbe + saçak + dalgalanan dokunaçlar), yukarıdan süzülen ışık, deniz karı.
       Tıkla → yakındakiler kasılıp kaçar; basılı tut → yavaşça yanına gelirler */
    denizanasi:{op:1,click(S,x,y){for(const j of S.j){const dx=j.x-x,dy=j.y-y,d=Math.hypot(dx,dy)+1;if(d<280){const f=(1-d/280)*180;j.vx+=dx/d*f;j.vy+=dy/d*f;j.ph=Math.PI*.5}}},
      /* basılı tut: denizanaları tutulan noktaya doğru toplanıp parlar (sadece çizildiği yer, S.he); bırakınca yerlerine süzülür */
      init(S){S.j=Array.from({length:S.thumb?4:cnt(S,9,4)},()=>this.mk(S,true));S.sn=Array.from({length:cnt(S,140,20)},()=>({x:R(),y:R(),s:R()*1.6+.4,v:R()*.012+.004,p:R()*TAU}))},
      mk(S,any){const z=R()*.8+.2;return{x:R()*S.w,y:any?R()*S.h:S.h+120,z,r:(S.thumb?8:22+R()*20)*(.55+z*.9),ph:R()*TAU,f:R()*.2+.35,vx:(R()-.5)*10,vy:0,a:0,k:Math.floor(R()*4),tl:Array.from({length:7},()=>R()*TAU)}},
      frame(S,dt,t){const c=S.c,{w,h}=S,cmp=P.light?'source-over':'lighter',cols=[P.acc,P.c2,P.c3,P.warm];c.clearRect(0,0,w,h);
        const bg=c.createLinearGradient(0,0,0,h);bg.addColorStop(0,css(mixc(P.bg,P.c3,P.light?.1:.18),P.light?.45:.7));bg.addColorStop(1,css(P.bg,0));c.fillStyle=bg;c.fillRect(0,0,w,h);
        c.globalCompositeOperation=cmp;for(let i=0;i<4;i++){c.save();c.globalAlpha=P.light?.05:.07;c.translate(w*(.15+i*.24)+Math.sin(t*.1+i)*w*.04,-20);c.rotate(.18+Math.sin(t*.07+i*2)*.05);c.scale(.12,1.4);c.drawImage(glow(mixc(P.c3,[255,255,255],.4),1),-h*.5,0,h,h);c.restore()}
        for(const s of S.sn){c.fillStyle=css(P.ink,(.18+.18*Math.sin(t+s.p))*(P.light?.6:1));c.fillRect(s.x*w+Math.sin(t*.3+s.p)*6,((s.y-t*s.v*S.sp)%1+1)%1*h,s.s,s.s)}
        c.lineCap='round';
        for(const j of S.j.sort((a,b)=>a.z-b.z)){j.ph+=dt*j.f*TAU*S.sp;const k=Math.pow(Math.max(0,Math.sin(j.ph)),2);j.vy-=k*dt*70*(.5+j.z)*S.sp;j.vy+=dt*9;j.vx*=Math.pow(.45,dt);j.vy*=Math.pow(.6,dt);
          if(S.mon){const dx=j.x-S.px,dy=j.y-S.py,d=Math.hypot(dx,dy);if(d<160&&d>1){j.vx+=dx/d*dt*60;j.vy+=dy/d*dt*30}}
          j.x+=(j.vx+Math.sin(t*.25+j.tl[0])*6)*dt;j.y+=j.vy*dt;j.a+=(clamp(j.vx/120,-.45,.45)-j.a)*Math.min(1,dt*2);
          if(j.y<-j.r*5||j.x<-j.r*4||j.x>w+j.r*4){Object.assign(j,this.mk(S,false));continue}
          const col=cols[j.k],lit=mixc(col,[255,255,255],.45),A=Math.min(1,.4+.6*j.z+S.he*.5),bw=j.r*(1-.16*k)*(1+S.he*.25),bh=j.r*(.78+.18*k)*(1+S.he*.25),[jx,jy]=disp(S,j.x,j.y,Math.max(w,h)*.65,.62,.6);c.save();c.translate(jx,jy);c.rotate(j.a);
          c.globalAlpha=A*.45;c.drawImage(glow(col,1),-j.r*2.2,-j.r*2.4,j.r*4.4,j.r*4.4);c.globalAlpha=1;
          c.strokeStyle=css(lit,.28*A);c.lineWidth=Math.max(.6,j.r*.035);
          for(let i=0;i<j.tl.length;i++){const x0=(i/(j.tl.length-1)-.5)*bw*1.5,L=j.r*(2.4+.6*Math.sin(j.tl[i]+t*.3));c.beginPath();c.moveTo(x0,-1);
            for(let s=1;s<=8;s++){const q=s/8;c.lineTo(x0*(1-q*.35)+Math.sin(t*2.2+q*5+j.tl[i])*j.r*.22*q-j.vx*.12*q,q*L*(1+k*.1)-j.vy*.05*q)}c.stroke()}
          c.strokeStyle=css(col,.35*A);c.lineWidth=Math.max(1,j.r*.09);for(const sd of[-1,1]){c.beginPath();c.moveTo(sd*bw*.15,-2);for(let s=1;s<=8;s++){const q=s/8;c.lineTo(sd*bw*.15+Math.sin(t*1.6+q*7+sd)*j.r*.12*q-j.vx*.08*q,q*j.r*1.7)}c.stroke()}
          const g=c.createRadialGradient(0,-bh*.55,0,0,-bh*.4,bw*1.15);g.addColorStop(0,css(lit,.7*A));g.addColorStop(.55,css(col,.32*A));g.addColorStop(1,css(col,.1*A));c.fillStyle=g;
          c.beginPath();c.moveTo(-bw,0);c.bezierCurveTo(-bw*1.02,-bh*1.32,bw*1.02,-bh*1.32,bw,0);for(let i=1;i<=8;i++){const x1=bw-2*bw*i/8;c.quadraticCurveTo(x1+bw/8,bh*.16*(1+k),x1,0)}c.closePath();c.fill();
          c.strokeStyle=css(lit,.55*A);c.lineWidth=Math.max(.7,j.r*.04);c.stroke();c.strokeStyle=css(lit,.3*A);c.lineWidth=Math.max(.5,j.r*.03);
          for(let i=0;i<4;i++){c.beginPath();c.ellipse((i-1.5)*bw*.28,-bh*.42,bw*.12,bh*.2,0,0,TAU);c.stroke()}c.restore()}
        c.globalCompositeOperation='source-over'}},

    /* Koi gölü: su yüzeyinde ışık desenleri, omurgası kıvrılarak yüzen koi balıkları (gölgeli, benekli, yüzgeçli), nilüferler.
       İmleç → meraklanıp yaklaşırlar; tıkla → su halkası + kaçışırlar; basılı tut → yem: etrafında toplanırlar */
    koi:{op:1,click(S,x,y){S.rp.push({x,y,t:0});if(S.rp.length>12)S.rp.shift();for(const f of S.f){if(Math.hypot(f.x-x,f.y-y)<240){f.fl=1.4;f.fx=x;f.fy=y}}},hold(S,x,y,k,dt){S.food={x,y,k:S.he,t:.2};S.ht=(S.ht||0)-dt;if(S.ht<0){S.ht=Math.max(.25,.9-S.he*.65);S.rp.push({x:x+(R()-.5)*40*S.he,y:y+(R()-.5)*40*S.he,t:0});if(S.rp.length>12)S.rp.shift()}},/* basılı tut: balıklar yeme koşar, tutulan yerde halkalar giderek sıklaşır */
      init(S){S.f=Array.from({length:S.thumb?3:cnt(S,7,3)},()=>this.mk(S));S.rp=[];S.food=null;S.nd=2+R()*3;
        S.pad=Array.from({length:S.thumb?2:cnt(S,6,2)},()=>({x:R()*S.w,y:R()*S.h,r:S.thumb?9:26+R()*30,a:R()*TAU,fl:R()<.45,vx:(R()-.5)*4,vy:(R()-.5)*4}));S.cs=Array.from({length:8},()=>({x:R(),y:R(),p:R()*TAU,r:R()*.2+.12}))},
      mk(S){const L=S.thumb?20:(70+R()*60)*clamp(Math.min(S.w,S.h)/800,.6,1.2),x=R()*S.w,y=R()*S.h,a=R()*TAU,n=12,
          K=[[[250,246,240],[232,84,36]],[[242,118,38],[252,244,232]],[[250,206,96],[238,110,40]],[[246,246,246],[28,28,32]],[mixc(P.acc,[255,255,255],.35),[255,255,255]]],[c1,c2]=K[Math.floor(R()*K.length)];
        return{x,y,a,v:28,L,n,sp:Array.from({length:n},(_,i)=>({x:x-Math.cos(a)*i*L/n,y:y-Math.sin(a)*i*L/n})),c1,c2,spots:Array.from({length:2+Math.floor(R()*3)},()=>({i:1+Math.floor(R()*8),o:(R()-.5)*.9,r:R()*.5+.45})),w:R()*100,ph:R()*TAU,fl:0}},
      body(c,f,P2,W2,ox,oy){c.beginPath();for(let i=0;i<f.n;i++)c[i?'lineTo':'moveTo'](P2[i].x+P2[i].nx*W2[i]+ox,P2[i].y+P2[i].ny*W2[i]+oy);for(let i=f.n-1;i>=0;i--)c.lineTo(P2[i].x-P2[i].nx*W2[i]+ox,P2[i].y-P2[i].ny*W2[i]+oy);c.closePath()},
      frame(S,dt,t){const c=S.c,{w,h}=S,T=t*S.sp;c.clearRect(0,0,w,h);
        const wg=c.createRadialGradient(w*.5,h*.45,0,w*.5,h*.5,Math.max(w,h)*.75);wg.addColorStop(0,css(mixc(P.bg,P.c3,P.light?.12:.2),P.light?.5:.75));wg.addColorStop(1,css(mixc(P.bg,[0,0,0],P.light?0:.3),P.light?.2:.6));
        c.drawImage(yum(S,'yk',4,c=>{c.fillStyle=wg;c.fillRect(0,0,w,h);c.globalCompositeOperation=P.light?'source-over':'lighter';for(const q of S.cs){const r=Math.max(w,h)*q.r;c.globalAlpha=.07;c.drawImage(glow(P.c3,1),(q.x+.08*Math.sin(T*.07+q.p))*w-r,(q.y+.08*Math.cos(T*.06+q.p*1.3))*h-r,r*2,r*2)}}),0,0,w,h);
        if(S.food&&(S.food.t-=dt)<0&&!HD.on)S.food=null;S.nd-=dt*S.sp;if(S.nd<0&&!S.thumb){S.nd=2+R()*4;S.rp.push({x:R()*w,y:R()*h,t:0,s:1})}
        const m=Math.min(w,h)*.08,draw=[];
        for(const f of S.f){let tg=f.a+noise(f.w+T*.12,f.ph)*2.2,sp=28*S.sp*(f.L/100+.5);f.w+=dt*.05;
          if(f.x<m||f.x>w-m||f.y<m||f.y>h-m)tg=Math.atan2(h/2-f.y,w/2-f.x);
          if(S.food){const dx=S.food.x-f.x,dy=S.food.y-f.y;if(Math.hypot(dx,dy)>f.L*.3){tg=Math.atan2(dy,dx);sp*=1.8+S.food.k}else sp*=.3}
          else if(S.mon){const dx=S.px-f.x,dy=S.py-f.y,d=Math.hypot(dx,dy);if(d<280&&d>f.L*.6)tg=f.a+adiff(Math.atan2(dy,dx),f.a)*.6}
          if(f.fl>0){f.fl-=dt;tg=Math.atan2(f.y-f.fy,f.x-f.fx);sp*=1+f.fl*3}
          f.a+=clamp(adiff(tg,f.a),-2.6*dt,2.6*dt)*(f.fl>0?2:1);f.v+=(sp-f.v)*Math.min(1,dt*2);f.x+=Math.cos(f.a)*f.v*dt;f.y+=Math.sin(f.a)*f.v*dt;f.ph+=dt*(3+f.v*.08);
          f.sp[0].x=f.x;f.sp[0].y=f.y;const seg=f.L/f.n;for(let i=1;i<f.n;i++){const a=f.sp[i-1],b=f.sp[i],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;b.x=a.x+dx/d*seg;b.y=a.y+dy/d*seg}
          const P2=f.sp.map((p,i)=>{const a=f.sp[Math.max(0,i-1)],b=f.sp[Math.min(f.n-1,i+1)],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,nx=-dy/d,ny=dx/d,o=Math.sin(f.ph-i*.55)*f.L*.035*(i/f.n);return{x:p.x+nx*o,y:p.y+ny*o,nx,ny}});
          const W2=P2.map((_,i)=>{const s=i/(f.n-1);return f.L*.12*(s<.25?.72+.28*(s/.25):1-((s-.25)/.75)*.85)});draw.push([f,P2,W2])}
        for(const [f,P2,W2] of draw){c.fillStyle=`rgba(0,0,0,${P.light?.12:.25})`;this.body(c,f,P2,W2,f.L*.07,f.L*.1);c.fill()}
        for(const [f,P2,W2] of draw){const L=f.L,tl=P2[f.n-1],pr=P2[f.n-2],ta=Math.atan2(tl.y-pr.y,tl.x-pr.x),sw=Math.sin(f.ph*1.2)*.5;
          c.fillStyle=css(f.c1,.72);c.save();c.translate(tl.x,tl.y);c.rotate(ta);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(L*.2,-L*.05+sw*L*.06,L*.3,-L*.13+sw*L*.08);c.quadraticCurveTo(L*.2,0,L*.3,L*.13+sw*L*.08);c.quadraticCurveTo(L*.2,L*.05+sw*L*.06,0,0);c.fill();c.restore();
          const p2=P2[2],ha=Math.atan2(P2[0].y-P2[3].y,P2[0].x-P2[3].x),fw=Math.sin(f.ph*.8)*.25;c.fillStyle=css(f.c1,.6);
          for(const sd of[-1,1]){c.beginPath();c.ellipse(p2.x+p2.nx*W2[2]*sd*1.1,p2.y+p2.ny*W2[2]*sd*1.1,L*.1,L*.04,ha+sd*(2.2+fw),0,TAU);c.fill()}
          c.save();this.body(c,f,P2,W2,0,0);c.fillStyle=css(f.c1,1);c.fill();c.clip();c.fillStyle=css(f.c2,.92);for(const s of f.spots){const p=P2[s.i];c.beginPath();c.arc(p.x+p.nx*W2[s.i]*s.o,p.y+p.ny*W2[s.i]*s.o,W2[s.i]*s.r,0,TAU);c.fill()}
          c.fillStyle='rgba(255,255,255,.18)';c.beginPath();c.arc(P2[1].x,P2[1].y,W2[1]*.55,0,TAU);c.fill();c.restore();c.beginPath();c.arc(P2[0].x,P2[0].y,W2[0],0,TAU);c.fillStyle=css(f.c1,1);c.fill();
          c.fillStyle='rgba(20,20,24,.85)';for(const sd of[-1,1]){c.beginPath();c.arc(P2[0].x+P2[0].nx*W2[0]*.6*sd+Math.cos(f.a)*W2[0]*.3,P2[0].y+P2[0].ny*W2[0]*.6*sd+Math.sin(f.a)*W2[0]*.3,Math.max(.8,L*.012),0,TAU);c.fill()}}
        c.lineWidth=1.2;S.rp=S.rp.filter(r=>{r.t+=dt;const life=r.s?1.6:2.2;if(r.t>life)return false;const q=r.t/life,R0=r.t*(r.s?45:75);c.strokeStyle=css(P.light?mixc(P.ink,P.c3,.5):mixc(P.ink,P.c3,.3),(1-q)*(r.s?.18:.35));
          for(const k of[1,.62,.3]){if(R0*k<2)continue;c.beginPath();c.ellipse(r.x,r.y,R0*k,R0*k*.78,0,0,TAU);c.stroke()}return true});
        for(const p of S.pad){p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.x<-p.r)p.x=w+p.r;if(p.x>w+p.r)p.x=-p.r;if(p.y<-p.r)p.y=h+p.r;if(p.y>h+p.r)p.y=-p.r;p.a+=dt*.02;
          c.fillStyle='rgba(0,0,0,.22)';c.beginPath();c.arc(p.x+5,p.y+7,p.r,p.a+.28,p.a+TAU-.05);c.lineTo(p.x+5,p.y+7);c.fill();
          c.fillStyle=css(mixc([64,148,86],P.c3,.25),.94);c.beginPath();c.arc(p.x,p.y,p.r,p.a+.28,p.a+TAU-.05);c.lineTo(p.x,p.y);c.fill();
          c.strokeStyle='rgba(200,255,210,.22)';c.lineWidth=1;for(let i=1;i<7;i++){const a=p.a+.28+i*(TAU-.33)/7;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x+Math.cos(a)*p.r*.85,p.y+Math.sin(a)*p.r*.85);c.stroke()}
          if(p.fl){const fr=p.r*.42;c.fillStyle=css(mixc([255,190,212],P.c2,.2),.95);for(let i=0;i<8;i++){const a=i/8*TAU+p.a*2;c.beginPath();c.ellipse(p.x+Math.cos(a)*fr*.45,p.y+Math.sin(a)*fr*.45,fr*.55,fr*.22,a,0,TAU);c.fill()}c.fillStyle='rgba(255,214,90,.95)';c.beginPath();c.arc(p.x,p.y,fr*.22,0,TAU);c.fill()}}}},

    /* Kristal: boşlukta dönen parlak tel çerçeve çokyüzlüler (ortadaki büyük ikosahedronun içinde ters dönen oktahedron), derinliğe göre parlaklık.
       İmleç ana kristali eğer; tıkla → kristal hızla döner ve kabarır, yakındakiler itilir; basılı tut → küçükler yanına süzülür */
    kristal:{op:1,click(S,x,y){for(const q of S.sh){if(q.px==null)continue;const d=Math.hypot(q.px-x,q.py-y)+1;if(d<q.pr*1.3)q.sv+=3.2;else if(d<q.pr*4&&!q.main){const f=(1-d/(q.pr*4))*140;q.vx+=(q.px-x)/d*f;q.vy+=(q.py-y)/d*f}}},
      /* basılı tut: küçük kristaller tutulan noktaya süzülür, ana kristal giderek hızlanıp kabarır (S.he); bırakınca yerlerine ve hızlarına döner */
      init(S){const K=Object.keys(POLY);S.sh=Array.from({length:S.thumb?3:cnt(S,6,3)},(_,i)=>({t:i?K[Math.floor(R()*K.length)]:'ico',main:!i,x:R(),y:R(),z:R()*.6+.3,s:R()*.5+.35,a:[R()*TAU,R()*TAU,R()*TAU],v:[(R()-.5)*.5,(R()-.5)*.5+.25,(R()-.5)*.3],k:i%4,p:R()*TAU,sv:0,vx:0,vy:0,X:null,Y:null,px:null}));
        S.ds=Array.from({length:cnt(S,60,10)},()=>({x:R(),y:R(),s:R()*1.4+.4,p:R()*TAU,z:R()}))},
      wire(c,S,poly,X,Y,Rr,a,col,col2,A,lw){const pts=poly.v.map(p=>{const q=rot3(p,a),per=3/(3-q[2]);return[X+q[0]*Rr*per,Y+q[1]*Rr*per,q[2]]});
        for(const [i,j] of poly.e){const n=(pts[i][2]+pts[j][2])/4+.5;c.strokeStyle=css(mixc(col2,col,n),(.18+.62*n)*A);c.lineWidth=(.6+1.4*n)*lw;c.beginPath();c.moveTo(pts[i][0],pts[i][1]);c.lineTo(pts[j][0],pts[j][1]);c.stroke()}
        for(const p of pts){const n=p[2]/2+.5,r=(2+4*n)*lw;c.globalAlpha=n*A;c.drawImage(glow(col,.3),p[0]-r,p[1]-r,r*2,r*2)}c.globalAlpha=1},
      frame(S,dt,t){const c=S.c,{w,h}=S,m=Math.min(w,h),F=fcs(S,dt),cols=[P.acc,P.c2,P.c3,P.warm];c.clearRect(0,0,w,h);c.globalCompositeOperation=P.light?'source-over':'lighter';c.lineCap='round';
        for(const d of S.ds){c.fillStyle=css(P.ink,(.15+.3*Math.sin(t*1.2+d.p))*(P.light?.7:1));c.fillRect(d.x*w-S.mx*w*.03*d.z,((d.y-t*.004*S.sp*d.z)%1+1)%1*h,d.s,d.s)}
        for(const q of [...S.sh].sort((a,b)=>a.z-b.z)){q.sv*=Math.pow(.3,dt);const sp=dt*S.sp*(1+q.sv*2.5+S.he*S.he*(q.main?6:2.5));for(let i=0;i<3;i++)q.a[i]+=q.v[i]*sp;
          let X,Y,Rr,A;if(q.main){X=F.x-S.mx*w*.02;Y=F.y-S.my*h*.02+Math.sin(t*.5)*m*.01;Rr=F.r*.5;A=F.a}
          else{if(q.X==null){q.X=q.x*w;q.Y=q.y*h}const k=Math.pow(.4,dt);q.vx*=k;q.vy*=k;q.X+=(q.vx+Math.sin(t*.2+q.p)*6)*dt;q.Y+=(q.vy+Math.cos(t*.17+q.p)*5)*dt;
            if(q.X<-60)q.X=w+60;if(q.X>w+60)q.X=-60;if(q.Y<-60)q.Y=h+60;if(q.Y>h+60)q.Y=-60;[X,Y]=disp(S,q.X-S.mx*w*.04*q.z,q.Y-S.my*h*.04*q.z,Math.max(w,h)*.6,.55,.6);Rr=m*.07*q.s*(.6+q.z);A=.45+.4*q.z}
          Rr*=1+Math.min(.25,q.sv*.07)+(q.main?S.he*.16:0);q.px=X;q.py=Y;q.pr=Rr;const col=cols[q.k],col2=mixc(cols[(q.k+1)%4],P.bg,.3),a=q.main?[q.a[0]+S.my*.6,q.a[1]+S.mx*.8,q.a[2]]:q.a;
          if(q.main){const r=Rr*1.9;c.globalAlpha=(P.light?.14:.2)*A;c.drawImage(glow(col,1),X-r,Y-r,r*2,r*2);c.globalAlpha=1;this.wire(c,S,POLY.okta,X,Y,Rr*.45,a.map(v=>-v*1.3),cols[(q.k+2)%4],col2,A*.8,S.thumb?.5:1.1)}
          this.wire(c,S,POLY[q.t],X,Y,Rr,a,col,col2,A,(S.thumb?.5:1)*(q.main?1.4:1))}
        c.globalCompositeOperation='source-over'}},
    /* ── 2026-12-12 yeni sahneler (kullanıcı: “daha fazla canlı arka plan ekle”) ── */
    /* Okyanus: ay ışığında katman katman dalgalar + ayın suda titreyen yansıması. Tıkla → o noktadan yayılan dalga; basılı tut → dalgalar kabarır, ay parlar */
    okyanus:{op:1,click(S,x){(S.rp||(S.rp=[])).push({x,t:0});if(S.rp.length>5)S.rp.shift()},init(S){S.st=Array.from({length:cnt(S,90,20)},()=>({x:R(),y:R(),s:R()*1.3+.4,f:R()*TAU}));S.rp=S.rp||[]},
      frame(S,dt,t){const c=S.c,{w,h}=S,F=fcs(S,dt),e=S.he,T=t*S.sp,hz=h*.56;c.clearRect(0,0,w,h);
        const sk=c.createLinearGradient(0,0,0,hz);sk.addColorStop(0,css(P.bg,0));sk.addColorStop(1,css(mixc(P.acc,P.bg,.5),P.light?.22:.38));c.fillStyle=sk;c.fillRect(0,0,w,hz);
        for(const s of S.st){c.fillStyle=css(P.light?P.acc:P.white,(.3+.3*Math.sin(T*1.4+s.f))*(P.light?.35:1));c.fillRect(s.x*w,s.y*hz*.92,s.s,s.s)}
        const mr=Math.min(w,h)*(.055+e*.015)*(S.thumb?1.3:1),mx=F.x,my=Math.max(mr*1.6,Math.min(hz-mr*2,F.y-F.r*.35)),mc=mixc(P.warm,P.white,.55);S.lum=[[mx,my,mc,.6+e*.5,w*.42]];
        c.globalAlpha=(P.light?.25:.4)+e*.35;c.drawImage(glow(P.warm,1),mx-mr*6,my-mr*6,mr*12,mr*12);c.globalAlpha=1;c.fillStyle=css(mc,.95);c.beginPath();c.arc(mx,my,mr,0,TAU);c.fill();
        S.rp=S.rp.filter(r=>(r.t+=dt)<3.2);const bump=x=>{let v=0;for(const r of S.rp){const d=Math.abs(x-r.x),k=1-r.t/3.2;v+=Math.sin(d*.045-r.t*7)*Math.exp(-d/260)*34*k*k}return v};
        const NL=S.thumb?4:6,step=S.thumb?8:14;
        for(let L=0;L<NL;L++){const u=L/(NL-1),y0=hz+Math.pow(u,1.5)*(h-hz)*.92,amp=(3+u*14)*(1+e*1.8)*(S.thumb?.5:1),sp=(.5+u*.9)*S.sp,col=mixc(mixc(P.bg,P.acc,.1+u*.12),[0,0,0],P.light?0:u*.25);
          c.fillStyle=css(col,P.light?.55:.9);c.beginPath();c.moveTo(0,h);let px=0,py=0;
          for(let x=-step;x<=w+step;x+=step){const y=y0+Math.sin(x*.012/(.5+u)+T*sp+L*1.7)*amp+Math.sin(x*.031+T*sp*1.6+L)*amp*.35+(L===NL-1?0:bump(x)*u);c.lineTo(x,y);if(x===-step){px=x;py=y}}
          c.lineTo(w+step,h);c.closePath();c.fill();
          c.strokeStyle=css(mixc(P.acc,P.white,.5),(P.light?.25:.18)*(1+e));c.lineWidth=1;c.beginPath();
          for(let x=-step;x<=w+step;x+=step){const y=y0+Math.sin(x*.012/(.5+u)+T*sp+L*1.7)*amp+Math.sin(x*.031+T*sp*1.6+L)*amp*.35+(L===NL-1?0:bump(x)*u);x===-step?c.moveTo(x,y):c.lineTo(x,y)}c.stroke()}
        c.globalCompositeOperation=P.light?'source-over':'lighter';const N=S.thumb?10:22;
        for(let i=0;i<N;i++){const u=i/N,y=hz+4+Math.pow(u,1.25)*(h-hz),ww=mr*(.5+u*3.2)*(.55+.45*Math.sin(T*2.2+i*1.9)),a=(1-u)*(.35+e*.3)*(P.light?.6:1);
          c.fillStyle=css(mc,a);c.fillRect(mx-ww/2+Math.sin(T*1.3+i)*mr*.4,y,ww,Math.max(1.2,2+u*3))}
        c.globalCompositeOperation='source-over'}},
    /* Sonbahar: rüzgârda savrulan akçaağaç yaprakları, balonların üstüne konup kayar. Tıkla → yapraklar savrulur; basılı tut → hortum */
    sonbahar:{op:1,click(S,x,y){for(const p of S.p){const dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy)+1;if(d<320){const f=(1-d/320)*300;p.kx=(p.kx||0)+dx/d*f;p.ky=(p.ky||0)+dy/d*f-70;p.va+=(R()-.5)*6}}},
      init(S){S.p=Array.from({length:cnt(S,38,8)},()=>this.mk(S,true))},
      mk(S,any){return{x:R()*S.w,y:any?R()*S.h:-30,s:(R()*10+15)*(S.thumb?.5:1),v:R()*26+36,a:R()*TAU,va:(R()-.5)*1.8,f:R()*TAU,vf:R()*1.4+.7,sw:R()*TAU,k:Math.floor(R()*4)}},
      leaf(c,s){c.beginPath();c.moveTo(0,-s);c.lineTo(s*.28,-s*.45);c.lineTo(s*.85,-s*.62);c.lineTo(s*.55,-s*.1);c.lineTo(s*.9,s*.22);c.lineTo(s*.3,s*.3);c.lineTo(s*.12,s*.75);
        c.lineTo(-s*.12,s*.75);c.lineTo(-s*.3,s*.3);c.lineTo(-s*.9,s*.22);c.lineTo(-s*.55,-s*.1);c.lineTo(-s*.85,-s*.62);c.lineTo(-s*.28,-s*.45);c.closePath()},
      frame(S,dt,t){const c=S.c,{w,h}=S,T=t*S.sp;c.clearRect(0,0,w,h);const gust=(Math.sin(T*.27)*.5+Math.sin(T*.71)*.3+.25)*S.sp;S.gu=gust;
        const C=[[214,92,38],[236,152,46],[188,52,44],[168,118,42]].map(x=>mixc(x,P.warm,.12));
        for(const p of S.p){if(p.kx||p.ky){p.x+=p.kx*dt;p.y+=p.ky*dt;const k=Math.pow(.12,dt);p.kx*=k;p.ky*=k;if(Math.abs(p.kx)+Math.abs(p.ky)<2)p.kx=p.ky=0}p.sw+=dt;
          if(p.ld){p.ld-=dt;const o=p.lo;p.x+=p.sd*dt*(p.ld<1?40:5);if(!o||p.ld<=0||p.x<o.l-4||p.x>o.r+4){p.ld=0;p.lo=null}else{p.y=o.t-p.s*.35;p.f=1.57}}
          else{const y0=p.y;p.y+=p.v*dt*S.sp;p.x+=(Math.sin(p.sw*1.3)*26+gust*70)*dt*S.sp;p.a+=p.va*dt*S.sp*(1+gust);p.f+=p.vf*dt*S.sp;const o=hitTop(obs(S),p.x,y0,p.y);if(o&&!p.kx&&R()<.6){emit(S,'land',p.x,o.t,.7);p.ld=2+R()*4;p.lo=o;p.sd=R()<.5?-1:1;p.y=o.t-p.s*.35}}
          if(p.y>h+30||p.x>w+40||p.x<-60)Object.assign(p,this.mk(S,false),{x:R()*w*1.2-w*.3});
          const[px,py]=disp(S,p.x,p.y,Math.max(w,h)*.55,.55,4);c.save();c.translate(px,py);c.rotate(p.a+S.he*t*5);c.scale(Math.max(.2,Math.abs(Math.cos(p.f))),1);const s=p.s*(1+S.he*.4);
          this.leaf(c,s);c.fillStyle=css(C[p.k],.92);c.fill();c.strokeStyle=css(mixc(C[p.k],[60,20,10],.45),.55);c.lineWidth=Math.max(.6,s*.07);c.beginPath();c.moveTo(0,-s*.8);c.lineTo(0,s*1.05);c.stroke();c.restore()}}},
    /* Lav lambası: yavaşça yükselip alçalan, birleşip ayrılan sıvı damlalar (alan + eşik). Tıkla → yeni sıcak damla; basılı tut → damlalar tutulan yerde toplanır ve büyür */
    lav:{op:.95,low:4,click(S,x,y){(S.ex||(S.ex=[])).push({x,y,t:0});if(S.ex.length>6)S.ex.shift()},
      init(S){S.b=Array.from({length:7},(_,i)=>({x:.15+R()*.7,p:R()*TAU,f:.05+R()*.07,r:.07+R()*.07,q:R()*TAU,k:i%3}));S.ex=S.ex||[]},
      frame(S,dt,t){const c=S.c,W=S.cv.width,H=S.cv.height,{w,h}=S,T=t*S.sp,e=S.he;if(!W||!H)return;
        if(!S.id||S.id.width!==W||S.id.height!==H)S.id=c.createImageData(W,H);const d=S.id.data,k=W/w,m=Math.min(w,h)*k,B=[];
        for(const b of S.b){let x=(b.x*w+Math.sin(T*b.f*1.7+b.q)*w*.08),y=h*(.5-.42*Math.sin(T*b.f+b.p));[x,y]=disp(S,x,y,Math.max(w,h)*.7,.6);B.push([x*k,y*k,(m*b.r*(1+e*.35))**2,b.k])}
        S.ex=S.ex.filter(q=>(q.t+=dt)<6);for(const q of S.ex){const a=Math.min(1,q.t*2)*(1-q.t/6);B.push([q.x*k,(q.y-q.t*h*.06)*k,(m*.09*a)**2,0])}
        const ca=[P.acc,P.c2,P.warm],hi=mixc(P.warm,P.white,.35),L=P.light;
        for(let y=0,i=0;y<H;y++){const vy=y/H;for(let x=0;x<W;x++,i+=4){let f=0,cr=0,cg=0,cb=0;
            for(const b of B){const dx=x-b[0],dy=y-b[1],v=b[2]/(dx*dx+dy*dy+1);f+=v;const cc=ca[b[3]];cr+=cc[0]*v;cg+=cc[1]*v;cb+=cc[2]*v}
            if(f<.25){d[i+3]=0;continue}const n=1/f;let r=cr*n,g=cg*n,bl=cb*n;
            if(f>=1){const s=Math.min(1,(f-1)*.5);r+=(hi[0]-r)*s*.55;g+=(hi[1]-g)*s*.55;bl+=(hi[2]-bl)*s*.55;r*=.85+.15*vy;d[i]=r;d[i+1]=g;d[i+2]=bl;d[i+3]=L?215:235}
            else{const g0=((f-.25)/.75)**2*(L?90:120),k2=f>.82?(f-.82)/.18:0;d[i]=r;d[i+1]=g;d[i+2]=bl;d[i+3]=g0+((L?215:235)-g0)*k2*k2}}}
        c.putImageData(S.id,0,0)}},
    /* Gece şehri: üç katman bina silueti yavaşça kayar, pencereler yanıp söner, çatılarda kırmızı ışık, ara sıra uçak. Tıkla → o binanın bütün ışıkları yanar; basılı tut → şehir aydınlanır */
    sehir:{op:1,click(S,x){const L=S.L[2];if(!L)return;for(const b of L.b){const X=this.bx(S,L,b);if(x>=X&&x<=X+b.w){b.fl=2.5;break}}},
      bx(S,L,b){const TW=L.tw;return((b.x-L.off)%TW+TW)%TW-120},
      init(S){const{w,h}=S,s=S.thumb?.45:1;S.L=[.42,.6,.8].map((hf,li)=>{const b=[];let x=0;const TW=w+240;
          while(x<TW){const bw=(26+R()*60)*s*(1+li*.25),bh=h*(.12+R()*.3)*(1+li*.35)*(S.thumb?.8:1),ww=Math.max(2,4*s),gx=Math.max(4,9*s),gy=Math.max(5,11*s),cols=Math.max(1,Math.floor((bw-gx*.6)/gx)),rows=Math.max(1,Math.floor((bh-gy)/gy));
            b.push({x,w:bw,h:bh,ww,gx,gy,cols,rows,on:Array.from({length:cols*rows},()=>R()<.32),ant:R()<.25,fl:0});x+=bw+(R()*8*s)}
          return{b,tw:TW,off:R()*TW,v:(4+li*7)*s,c:li}});S.pl=null;S.st=Array.from({length:cnt(S,60,14)},()=>({x:R(),y:R()*.5,f:R()*TAU}))},
      frame(S,dt,t){const c=S.c,{w,h}=S,e=S.he,T=t*S.sp;c.clearRect(0,0,w,h);
        const sk=c.createLinearGradient(0,0,0,h);sk.addColorStop(0,css(P.bg,0));sk.addColorStop(.6,css(mixc(P.acc,P.bg,.55),P.light?.15:.25+e*.2));sk.addColorStop(1,css(mixc(P.warm,P.acc,.4),P.light?.2:.35+e*.3));c.fillStyle=sk;c.fillRect(0,0,w,h);
        if(!P.light){c.fillStyle=css(P.white);for(const s of S.st){sa(c,.25+.25*Math.sin(T*1.2+s.f));c.fillRect(s.x*w,s.y*h,1.2,1.2)}c.globalAlpha=1}
        const wc=css(mixc([255,205,120],P.warm,.3));
        for(const L of S.L){L.off+=L.v*dt*S.sp;const col=mixc(mixc(P.bg,[0,0,0],P.light?0:.35),P.acc,.14-L.c*.05),bc=P.light?mixc(P.bg,P.ink,.12+L.c*.1):col;
          for(const b of L.b){const X=this.bx(S,L,b)-S.mx*(L.c+1)*8;if(X>w+10||X+b.w<-10)continue;const Y=h-b.h;b.fl=Math.max(0,b.fl-dt);
            c.fillStyle=css(bc,P.light?.6:.96);c.fillRect(X,Y,b.w,b.h);
            if(b.ant&&L.c===2){c.fillRect(X+b.w*.5-1,Y-b.h*.12,2,b.h*.12);if(Math.sin(T*3+b.x)>.2){c.fillStyle=css([255,60,60],.9);c.fillRect(X+b.w*.5-1.5,Y-b.h*.12-2,3,3)}}
            if(L.c===0&&!b.fl)continue;c.fillStyle=wc;
            for(let r=0;r<b.rows;r++)for(let q=0;q<b.cols;q++){const j=r*b.cols+q;if(R()<.0008*S.sp)b.on[j]=!b.on[j];const lit=b.on[j]||b.fl>0||((j*7919+b.x)%100)/100<e*.9;if(!lit)continue;
              c.globalAlpha=(L.c===2?.85:.55)*(b.fl>0?1:.8+.2*Math.sin(T+j));c.fillRect(X+b.gx*.6+q*b.gx,Y+b.gy*.8+r*b.gy,b.ww,b.ww*1.3)}c.globalAlpha=1}}
        if(!S.pl&&!S.thumb&&R()<dt*.04)S.pl={x:-30,y:h*(.1+R()*.25),v:40+R()*30};
        if(S.pl){const p=S.pl;p.x+=p.v*dt*S.sp;if(p.x>w+30)S.pl=null;else{c.fillStyle=css(P.white,.8);c.fillRect(p.x,p.y,2,2);if(Math.sin(T*8)>0){c.fillStyle=css([255,70,70],.95);c.fillRect(p.x-6,p.y,2,2)}}}}},
    /* Bulutlar: gün batımı gökyüzünde katman katman yumuşak bulutlar süzülür, güneş boşlukta. Tıkla → küçük bir bulut doğar; basılı tut → rüzgâr hızlanır, güneş altın rengine döner */
    bulut:{op:1,click(S,x,y){S.c0.push(this.mk(S,x,y,2));if(S.c0.length>40)S.c0.shift()},
      mk(S,x,y,z){const n=5+Math.floor(R()*5),s=(z===2?.7:z===1?1:1.4)*(S.thumb?.45:1);return{x,y,z,s,a:z===2?0:1,p:Array.from({length:n},(_,i)=>({dx:(i-n/2)*40*s+(R()-.5)*22*s,dy:-Math.sin(i/(n-1||1)*Math.PI)*30*s+(R()-.5)*8*s,r:(42+R()*44)*s}))}},
      init(S){const{w,h}=S;S.c0=[];for(let i=0;i<cnt(S,14,5);i++){const z=i%3;S.c0.push(this.mk(S,R()*w,h*(.12+R()*.6),z))}},
      frame(S,dt,t){const c=S.c,{w,h}=S,F=fcs(S,dt),e=S.he;c.clearRect(0,0,w,h);
        const sk=c.createLinearGradient(0,0,0,h);sk.addColorStop(0,css(mixc(P.acc,P.bg,.55),P.light?.2:.35));sk.addColorStop(.7,css(mixc(P.c2,P.warm,.5),P.light?.18:.28));sk.addColorStop(1,css(mixc(P.warm,[255,190,120],e*.5),P.light?.25:.4+e*.2));c.fillStyle=sk;c.fillRect(0,0,w,h);
        const sr=F.r*(.32+e*.12),sc=mixc(P.warm,[255,200,90],.4+e*.4);c.globalAlpha=(P.light?.4:.55)+e*.35;c.drawImage(glow(sc,1),F.x-sr*2.4,F.y-sr*2.4,sr*4.8,sr*4.8);c.globalAlpha=1;
        const wind=(10+e*e*80)*S.sp,lit=mixc(P.white,sc,.25),sh=mixc(P.c2,P.bg,.45);
        S.c0.sort((a,b)=>b.z-a.z);
        for(const q of S.c0){q.a=Math.min(1,q.a+dt*.8);q.x+=wind*dt*(1+(2-q.z)*.6);if(q.x>w+200){q.x=-200;q.y=h*(.12+R()*.6)}
          /* bulut bir kez küçük tuvale çizilir (her karede onlarca büyük leke çizmek kare düşürüyordu) */
          if(!q.cv||q.pv!==PV){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of q.p){x0=Math.min(x0,p.dx-p.r*1.2);x1=Math.max(x1,p.dx+p.r*1.2);y0=Math.min(y0,p.dy-p.r*1.2);y1=Math.max(y1,p.dy+p.r*1.2)}
            const k=.5,cv=q.cv||document.createElement('canvas');cv.width=Math.ceil((x1-x0)*k);cv.height=Math.ceil((y1-y0)*k);const g=cv.getContext('2d');g.scale(k,k);g.translate(-x0,-y0);
            for(const p of q.p){const r=p.r;g.globalAlpha=(P.light?.45:.32)*(q.z===0?1:q.z===1?.8:.6);g.drawImage(haze(sh),p.dx-r*1.15,p.dy-r*.9,r*2.3,r*2.3);g.globalAlpha=(P.light?.7:.55)*(q.z===0?1:.8);g.drawImage(haze(lit),p.dx-r,p.dy-r*1.15,r*2,r*2)}
            q.cv=cv;q.ox=x0;q.oy=y0;q.cw=x1-x0;q.ch=y1-y0;q.pv=PV}
          const sc2=1+e*.1;c.globalAlpha=q.a;c.drawImage(q.cv,q.x+q.ox*sc2-S.mx*(3-q.z)*10,q.y+q.oy*sc2,q.cw*sc2,q.ch*sc2)}
        c.globalAlpha=1}},
    /* Kamp ateşi: boşluğun dibinde titreyen alev, yükselip sönen kıvılcımlar. Tıkla → o noktadan kıvılcım fışkırır; basılı tut → ateş harlanır */
    ates:{op:1,click(S,x,y){for(let i=0;i<34;i++)S.sp2.push(this.mk(S,x,y,1))},
      mk(S,x,y,b){const a=-Math.PI/2+(R()-.5)*(b?1.6:.6),v=(b?160:60)+R()*(b?240:90);return{x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:0,L:1.6+R()*2.4,s:R()*2.6+1.4,w:R()*TAU}},
      init(S){S.sp2=[];S.acc=0;S.em=Array.from({length:cnt(S,40,10)},()=>({x:R(),y:R(),v:R()*.02+.01,f:R()*TAU,s:R()*1.5+.8}))},
      frame(S,dt,t){const c=S.c,{w,h}=S,F=fcs(S,dt),e=S.he,T=t*S.sp,s=S.thumb?.5:1;c.clearRect(0,0,w,h);const fx=F.x,fy=h-6*s,fr=Math.min(w,h)*(.15+e*.08)*(S.thumb?1.4:1);
        c.globalCompositeOperation=P.light?'source-over':'lighter';
        const fl=1+.08*Math.sin(T*9)+.06*Math.sin(T*13.7);S.lum=[[fx,fy-fr*.6,[255,132,48],(1+e*.7)*(1+(fl-1)*3),fr*3.4]];c.globalAlpha=(P.light?.3:.5)*(1+e*.6);c.drawImage(glow([255,120,40],1),fx-fr*4*fl,fy-fr*3.2*fl,fr*8*fl,fr*6*fl);
        for(let i=0;i<5;i++){const k=i/4,x=fx+Math.sin(T*(3+i)+i*2)*fr*.18,yy=fy-fr*(.4+k*1.1)*fl*(1+e*.5),r=fr*(1.1-k*.6);c.globalAlpha=(P.light?.35:.55)*(1-k*.5);c.drawImage(glow(mixc([255,90,30],[255,230,140],k),.8),x-r,yy-r,r*2,r*2)}
        c.globalAlpha=1;for(const m of S.em){m.y-=m.v*dt*S.sp;if(m.y<0){m.y=1;m.x=R()}const X=m.x*w+Math.sin(T*.6+m.f)*20,Y=m.y*h,a=(.25+.25*Math.sin(T*2+m.f))*(1-m.y*.6)*(1+e);c.fillStyle=css([255,150,70],a*(P.light?.7:1));c.fillRect(X,Y,m.s*s,m.s*s)}
        S.acc+=dt*(45+e*120)*S.dn*S.sp*(S.thumb?.5:1);while(S.acc>1){S.acc--;S.sp2.push(this.mk(S,fx+(R()-.5)*fr*.9,fy-fr*.5,0))}
        if(S.sp2.length>600)S.sp2.splice(0,S.sp2.length-600);
        S.sp2=S.sp2.filter(p=>{p.l+=dt;if(p.l>p.L)return false;p.w+=dt*3;p.vx+=Math.sin(p.w)*30*dt;p.vy-=12*dt;p.vx*=Math.pow(.5,dt);p.vy*=Math.pow(.75,dt);p.x+=p.vx*dt*S.sp;p.y+=p.vy*dt*S.sp;
          const u=p.l/p.L,col=mixc([255,230,150],[255,70,30],Math.min(1,u*1.4));c.fillStyle=css(col,(1-u)*(P.light?.8:1));const z=p.s*s*(1-u*.5);c.fillRect(p.x,p.y,z,z);return true});
        c.globalCompositeOperation='source-over'}},
    /* ── 2026-12-12b SADE + etkileşimli (kullanıcı: “daha interaktif, daha sade duran 5 arka plan”) — az renk, çok boşluk; imleci varsayılan takip eder (look.js MXD) ── */
    /* Nokta ızgarası: imlecin çevresindeki noktalar büyür, kenara kayar, renklenir. Tıkla → dalga ızgarada yayılır; basılı tut → noktalar oraya akar ve parlar */
    izgara:{op:1,click(S,x,y){S.rp.push({x,y,t:0});if(S.rp.length>6)S.rp.shift()},init(S){S.g=S.thumb?11:26;S.rp=S.rp||[];S.pp=S.pp||{x:S.w/2,y:S.h/2}},
      frame(S,dt,t){const c=S.c,{w,h}=S,g=S.g,e=S.he,T=t*S.sp,k=Math.min(1,dt*7);c.clearRect(0,0,w,h);
        const th=S.thumb,px0=th?w*.5+Math.cos(T*.7)*w*.28:S.px,py0=th?h*.5+Math.sin(T*.9)*h*.28:S.py;S.pp.x+=(px0-S.pp.x)*k;S.pp.y+=(py0-S.pp.y)*k;
        S.rp=S.rp.filter(r=>(r.t+=dt*S.sp)<2.6);const on=S.mon||th,px=S.pp.x,py=S.pp.y,R0=th?36:170,ds=th?1.3:1.7,Rh=Math.max(w,h)*.42,ink=P.ink;
        c.fillStyle=css(ink,1);
        for(let y=g/2;y<h+g/2;y+=g)for(let x=g/2;x<w+g/2;x+=g){let X=x,Y=y,a=.2+.1*noise(x*.005+T*.07,y*.005-T*.05),s=ds,m=0;
          if(on){const dx=x-px,dy=y-py,d=Math.hypot(dx,dy);if(d<R0){const q=1-d/R0,f=q*q;X+=dx/(d||1)*f*g*.5;Y+=dy/(d||1)*f*g*.5;s+=f*ds*1.7;a+=f*.6;m=f}}
          for(const r of S.rp){const dx=x-r.x,dy=y-r.y,d=Math.hypot(dx,dy),u=(d-r.t*520)/60;if(u>-1&&u<1){const q=Math.cos(u*Math.PI/2)*(1-r.t/2.6);X+=dx/(d||1)*q*9;Y+=dy/(d||1)*q*9;s+=q*ds*1.3;a+=q*.5;if(q>m)m=q}}
          if(e){[X,Y]=disp(S,X,Y,Rh,.5,.5);const d=Math.hypot(X-S.hpx,Y-S.hpy),q=e*Math.max(0,1-d/Rh);a+=q*.5;s+=q*ds;if(q>m)m=q}
          c.globalAlpha=Math.min(1,a);if(m>.03)c.fillStyle=css(mixc(ink,P.acc,Math.min(1,m*1.5)),1);
          if(s>2.6){c.beginPath();c.arc(X,Y,s/2,0,TAU);c.fill()}else c.fillRect(X-s/2,Y-s/2,s,s);if(m>.03)c.fillStyle=css(ink,1)}
        c.globalAlpha=1}},
    /* Pusula: ince iğneler alanı; imlece döner (yakındakiler uzar, renklenir), imleç yokken rüzgâr gibi yavaş akar. Tıkla → iğneler fırıl fırıl döner; basılı tut → girdap */
    pusula:{op:1,click(S,x,y){for(const n of S.nd){const d=Math.hypot(n.x-x,n.y-y);if(d<320)n.v+=(1-d/320)*26*(n.x<x?-1:1)}},
      init(S){const g=S.thumb?13:34;S.gs=g;S.nd=[];for(let y=g/2;y<S.h+g/2;y+=g)for(let x=g/2;x<S.w+g/2;x+=g)S.nd.push({x,y,a:noise(x*.003,y*.003)*TAU,v:0});S.pp={x:S.w/2,y:S.h/2}},
      frame(S,dt,t){const c=S.c,{w,h}=S,g=S.gs,e=S.he,T=t*S.sp,th=S.thumb,k=Math.min(1,dt*5);c.clearRect(0,0,w,h);
        const px0=th?w*.5+Math.cos(T*.6)*w*.3:S.px,py0=th?h*.5+Math.sin(T*.8)*h*.3:S.py;S.pp.x+=(px0-S.pp.x)*k;S.pp.y+=(py0-S.pp.y)*k;
        const on=S.mon||th,R0=th?w*.6:Math.max(w,h)*.32,Rh=Math.max(w,h)*.45,L=g*.34,B=[[],[],[]];
        for(const n of S.nd){let tg=noise(n.x*.0025+T*.04,n.y*.0025-T*.03)*TAU*1.3,m=0;
          if(on){const dx=S.pp.x-n.x,dy=S.pp.y-n.y,d=Math.hypot(dx,dy);m=Math.max(0,1-d/R0);m*=m;tg+=adiff(Math.atan2(dy,dx),tg)*Math.min(1,m*3)}
          if(e&&S.hpx!=null){const dx=n.x-S.hpx,dy=n.y-S.hpy,d=Math.hypot(dx,dy),q=e*Math.max(0,1-d/Rh);tg+=adiff(Math.atan2(dy,dx)+Math.PI*.62,tg)*Math.min(1,q*2.5);m=Math.max(m,q)}
          n.v+=(adiff(tg,n.a)*38-n.v*7.5)*dt;n.a+=n.v*dt*S.sp;
          const l=L*(.7+m*.9),ca=Math.cos(n.a)*l,sa=Math.sin(n.a)*l;B[m<.18?0:m<.5?1:2].push(n.x-ca,n.y-sa,n.x+ca,n.y+sa)}
        c.lineCap='round';const cols=[[P.ink,.2],[mixc(P.ink,P.acc,.55),.5],[P.acc,.9]];
        B.forEach((b,i)=>{if(!b.length)return;c.strokeStyle=css(cols[i][0],cols[i][1]);c.lineWidth=(th?1:1.5)+i*.35;c.beginPath();for(let j=0;j<b.length;j+=4){c.moveTo(b[j],b[j+1]);c.lineTo(b[j+2],b[j+3])}c.stroke()})}},
    /* Zen bahçesi: tırmıklanmış kum çizgileri; imleç görünmez bir taş gibi çizgileri iter. Tıkla → oraya taş koyar (en çok 5); basılı tut → taş büyür, halkalar açılır */
    zen:{op:1,beat(S,k){S.bt=Math.max(S.bt||0,k)},click(S,x,y){S.st.push({x,y,r:0,R:(S.thumb?7:22)+R()*16});if(S.st.length>5)S.st.shift()},init(S){S.st=S.st||[];S.pr=S.pr||0;S.pp=S.pp||{x:S.w/2,y:S.h/2}},
      frame(S,dt,t){const c=S.c,{w,h}=S,F=fcs(S,dt),e=S.he,T=t*S.sp,th=S.thumb,k=Math.min(1,dt*6);c.clearRect(0,0,w,h);
        S.pr+=((S.mon?(th?0:46):0)-S.pr)*Math.min(1,dt*4);S.pp.x+=(S.px-S.pp.x)*k;S.pp.y+=(S.py-S.pp.y)*k;for(const s of S.st)s.r+=(s.R-s.r)*Math.min(1,dt*3);
        const base=[{x:F.x,y:F.y,r:F.r*.16},{x:F.x-F.r*.62,y:F.y+F.r*.36,r:F.r*.075}],ST=[...base,...S.st];if(S.pr>1)ST.push({x:S.pp.x,y:S.pp.y,r:S.pr,inv:1});
        if(e&&S.hpx!=null)ST.push({x:S.hpx,y:S.hpy,r:e*Math.min(w,h)*.2,inv:1});S.bt=(S.bt||0)*Math.pow(.05,dt);if(S.bt>.01)ST.push({x:F.x,y:F.y,r:F.r*.16+S.bt*F.r*.12,inv:1});
        const sp=th?6:14,dx0=th?5:8;c.strokeStyle=css(P.ink,P.light?.2:.16);c.lineWidth=th?.8:1.1;c.beginPath();
        for(let y0=-sp;y0<h+sp*2;y0+=sp){for(let x=-dx0;x<=w+dx0;x+=dx0){let X=x,Y=y0+Math.sin(x*.008+T*.25+y0*.03)*1.4;
            for(const s of ST){if(s.r<.5)continue;const ddx=X-s.x,ddy=Y-s.y,d2=ddx*ddx+ddy*ddy,cr=s.r*1.35,d=Math.sqrt(d2)||.01,nd=Math.sqrt(d2+cr*cr);X=s.x+ddx/d*nd;Y=s.y+ddy/d*nd}
            x===-dx0?c.moveTo(X,Y):c.lineTo(X,Y)}}c.stroke();
        for(const s of ST){if(s.inv||s.r<1)continue;const r=s.r;c.globalAlpha=P.light?.18:.35;c.drawImage(glow([0,0,0],1),s.x-r*1.5,s.y-r*1.1,r*3.2,r*3.2);c.globalAlpha=1;
          const g=c.createRadialGradient(s.x-r*.35,s.y-r*.4,r*.1,s.x,s.y,r);g.addColorStop(0,css(mixc(P.bg,P.white,P.light?.9:.32),1));g.addColorStop(1,css(mixc(P.bg,P.ink,P.light?.35:.1),1));
          c.fillStyle=g;c.beginPath();c.ellipse(s.x,s.y,r,r*.9,0,0,TAU);c.fill()}}},
    /* Halkalar: boş alanda ince eş merkezli halkalar nefes alır, imlece doğru esner. Tıkla → dalga halkalardan geçer; basılı tut → halkalar oraya toplanır, parlar */
    halka:{op:1,click(S,x,y){S.rp.push({x,y,t:0});if(S.rp.length>5)S.rp.shift()},init(S){S.rp=S.rp||[]},
      frame(S,dt,t){const c=S.c,{w,h}=S,F=fcs(S,dt),e=S.he,T=t*S.sp,th=S.thumb;c.clearRect(0,0,w,h);S.rp=S.rp.filter(r=>(r.t+=dt*S.sp)<3);
        const N=th?7:14,M=th?56:140,on=S.mon,px=S.px,py=S.py;c.lineWidth=th?1:1.3;
        for(let i=0;i<N;i++){const u=(i+1)/N,base=F.r*(.1+u*1.15)*(1+.03*Math.sin(T*.9-i*.55));c.beginPath();
          for(let j=0;j<=M;j++){const a=j/M*TAU;let x=F.x+Math.cos(a)*base,y=F.y+Math.sin(a)*base;
            if(on){const dx=px-x,dy=py-y,d=Math.hypot(dx,dy)+1,f=Math.exp(-d/150)*26;x+=dx/d*f;y+=dy/d*f}
            for(const r of S.rp){const dx=x-r.x,dy=y-r.y,d=Math.hypot(dx,dy)+1,v=(d-r.t*430)/55;if(v>-1.5&&v<1.5){const q=Math.sin(v*Math.PI)*12*(1-r.t/3);x+=dx/d*q;y+=dy/d*q}}
            if(e)[x,y]=disp(S,x,y,F.r*2.4,.5,.9);j?c.lineTo(x,y):c.moveTo(x,y)}
          c.strokeStyle=css(mixc(P.acc,P.c2,u*.8),Math.min(1,(.55-u*.36)*(1+e*.9))*F.a);c.stroke()}
        c.fillStyle=css(P.acc,.7*F.a);c.beginPath();c.arc(F.x,F.y,th?1.5:2.5,0,TAU);c.fill()}},
    /* Yüzen küreler: birkaç cam küre yavaşça süzülür, birbirine çarpar; imleç onları iter (hızlı geçersen savrulur). Tıkla → dağılır; basılı tut → oraya toplanır */
    kure:{op:1,beat(S,k){for(const b of S.b){b.vx+=(R()-.5)*160*k;b.vy+=(R()-.5)*160*k}},click(S,x,y){for(const b of S.b){const dx=b.x-x,dy=b.y-y,d=Math.hypot(dx,dy)+1;if(d<420){const f=(1-d/420)*620;b.vx+=dx/d*f;b.vy+=dy/d*f}}},
      init(S){const m=Math.min(S.w,S.h),n=S.thumb?5:7;S.b=Array.from({length:n},(_,i)=>({x:R()*S.w,y:R()*S.h,vx:(R()-.5)*40,vy:(R()-.5)*40,r:m*(S.thumb?.11:.055)*(1+R()*1.5),k:i%4,p:R()*TAU}));S.lp={x:S.px,y:S.py}},
      frame(S,dt,t){const c=S.c,{w,h}=S,e=S.he,T=t*S.sp,d0=dt*S.sp,B=S.b;c.clearRect(0,0,w,h);
        const pvx=(S.px-S.lp.x)/Math.max(dt,.008),pvy=(S.py-S.lp.y)/Math.max(dt,.008);S.lp={x:S.px,y:S.py};
        for(const b of B){b.vx+=noise(b.x*.002+b.k,T*.12)*26*d0;b.vy+=noise(b.y*.002+5,T*.12+b.k)*26*d0;
          if(S.mon){const dx=b.x-S.px,dy=b.y-S.py,d=Math.hypot(dx,dy)+1,rr=b.r+70;if(d<rr){const q=(rr-d)/rr;b.vx+=(dx/d*700*q+pvx*q*2.2)*dt;b.vy+=(dy/d*700*q+pvy*q*2.2)*dt}}
          if(S.thumb){b.vx+=Math.cos(T+b.p)*6*dt;b.vy+=Math.sin(T*1.3+b.p)*6*dt}
          const f=Math.pow(.6,d0);b.vx*=f;b.vy*=f;const sp=Math.hypot(b.vx,b.vy);if(sp>900){b.vx*=900/sp;b.vy*=900/sp}b.x+=b.vx*d0;b.y+=b.vy*d0;
          if(b.x<b.r){b.x=b.r;b.vx=Math.abs(b.vx)*.8}if(b.x>w-b.r){b.x=w-b.r;b.vx=-Math.abs(b.vx)*.8}if(b.y<b.r){b.y=b.r;b.vy=Math.abs(b.vy)*.8}if(b.y>h-b.r){b.y=h-b.r;b.vy=-Math.abs(b.vy)*.8}}
        for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i],b=B[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||.01,o=a.r+b.r-d;if(o>0){const nx=dx/d,ny=dy/d,ma=a.r*a.r,mb=b.r*b.r,s=ma+mb;
          a.x-=nx*o*mb/s;a.y-=ny*o*mb/s;b.x+=nx*o*ma/s;b.y+=ny*o*ma/s;const rv=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(rv<0){const J=1.8*rv/s;a.vx+=J*mb*nx;a.vy+=J*mb*ny;b.vx-=J*ma*nx;b.vy-=J*ma*ny}}}
        const Rh=Math.max(w,h)*.55;
        for(const b of [...B].sort((p,q)=>p.r-q.r)){let[x,y]=e?disp(S,b.x,b.y,Rh,.6,.5):[b.x,b.y];const r=b.r*(1+e*.12),col=[P.acc,P.c2,P.c3,P.warm][b.k],L=1+e*.7;
          c.globalAlpha=Math.min(1,(P.light?.14:.2)*L);c.drawImage(glow(col,1),x-r*2.2,y-r*2.2,r*4.4,r*4.4);c.globalAlpha=1;
          const g=c.createRadialGradient(x-r*.38,y-r*.42,r*.04,x,y,r);g.addColorStop(0,css(mixc(col,P.white,.65),Math.min(1,.85*L)));g.addColorStop(.45,css(col,P.light?.55:.42));g.addColorStop(1,css(mixc(col,P.bg,.55),P.light?.4:.22));
          c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.strokeStyle=css(mixc(col,P.white,.5),P.light?.35:.25);c.lineWidth=1;c.stroke()}}},
    /* ── 2026-12-12b EVREN: galaksi tarzı ayrıntılı sahneler (kullanıcı: “komplike galaksi tarzı 5 tane daha”) — hepsi boş alana kayar (fcs) ── */
    /* Sarmal gökada: iki kollu logaritmik sarmal, kollarda mavi genç yıldızlar ve pembe doğum bulutları, toz şeritleri, sıcak çekirdek; imleç eğimi değiştirir.
       Tıkla → orada süpernova patlar; basılı tut → dönüş hızlanır, çekirdek parlar */
    sarmal:{op:1,beat(S,k){S.kv=(S.kv||0)+.8*k},click(S,x,y){S.sn.push({x,y,t:0});if(S.sn.length>4)S.sn.shift();S.kv=(S.kv||0)+1.4},
      init(S){const n=cnt(S,2600,420),g=()=>(R()+R()+R()-1.5)/1.5;S.st=[];
        for(let i=0;i<n;i++){const q=R();let r,a,k;
          if(q<.2){r=Math.pow(R(),2.2)*.24;a=R()*TAU;k=0}
          else{const arm=R()<.5?0:Math.PI;r=.07+Math.pow(R(),.85)*.93;a=arm+Math.log(r/.07)/.46;const sc=q<.72?.22:.6;a+=g()*sc*(1.1-r*.4);k=q<.72?(R()<.05?2:1):3;if(q>.94&&!P.light){k=4;a-=.2}}
          S.st.push({r,a,z:g()*(k===0?.09*(1-r*3):.018),s:k===2?R()*4+3:R()*1.1+.5,k,p:R()*TAU})}
        S.st.sort((p,q)=>p.k-q.k);S.bg=Array.from({length:cnt(S,160,20)},()=>({x:R(),y:R(),s:R()*1.2+.3,p:R()*TAU}));S.sn=S.sn||[];S.sx=0},
      frame(S,dt,t){const c=S.c,{w,h}=S,F=fcs(S,dt),e=S.he,T=t*S.sp;c.clearRect(0,0,w,h);c.globalAlpha=F.a;
        for(const b of S.bg){c.fillStyle=css(P.ink,.2+.2*Math.sin(T*1.4+b.p));c.fillRect(b.x*w,b.y*h,b.s,b.s)}
        S.kv=(S.kv||0)*Math.pow(.35,dt);S.sx+=((S.kv||0)+e*e*2.4)*dt;const rot=T*.045+S.sx,inc=1.02+S.my*.35,ci=Math.cos(inc),si=Math.sin(inc),pa=-.42+S.mx*.25,cp=Math.cos(pa),sp=Math.sin(pa),rad=F.r*1.08*(1+e*.08);S.geo=[F.x,F.y,pa,Math.max(.25,ci),rad*.05,rad];S.lum=[[F.x,F.y,P.warm,(.7+e*.6)*F.a,rad*.7]];
        c.save();c.translate(F.x,F.y);c.rotate(pa);c.scale(1,Math.max(.25,ci));const cg=c.createRadialGradient(0,0,0,0,0,rad*.55);cg.addColorStop(0,css(mixc(P.warm,P.white,.55),Math.min(1,.55+e*.4)));cg.addColorStop(.18,css(P.warm,.28+e*.2));cg.addColorStop(.6,css(mixc(P.acc,P.c2,.4),.07));cg.addColorStop(1,css(P.acc,0));
        c.fillStyle=cg;c.fillRect(-rad,-rad*2,rad*2,rad*4);c.restore();
        const COL=[mixc(P.warm,P.white,.35),mixc(P.acc,[175,205,255],.45),P.c2,mixc(P.ink,P.warm,.45),mixc(P.bg,[8,4,2],.55)],A=[.75,.8,.55,.32,.38];let ck=-1;
        c.globalCompositeOperation='lighter';
        for(const s of S.st){if(s.k!==ck){ck=s.k;if(ck===4)c.globalCompositeOperation='source-over';c.fillStyle=css(COL[ck],1)}
          const a=s.a+rot+(s.k===0?T*.06/(s.r+.08):0),rr=s.r*(1+.015*Math.sin(T*.6+s.p)),x=Math.cos(a)*rr,y=Math.sin(a)*rr,Y=y*ci-s.z*si,X0=x*rad,Y0=Y*rad,X=F.x+X0*cp-Y0*sp,Yy=F.y+X0*sp+Y0*cp;
          c.globalAlpha=F.a*Math.min(1,A[ck]*(.55+.45*(1-s.r))*(1+e*.7)*(ck===1?.75+.25*Math.sin(T*2+s.p):1));
          if(ck===2){const z=s.s*(1+e*.4);c.drawImage(glow(P.c2,.5),X-z,Yy-z,z*2,z*2)}else{const z=s.s*(ck===4?2.4:1.2);c.fillRect(X,Yy,z,z)}}
        c.globalCompositeOperation='lighter';S.sn=S.sn.filter(n=>(n.t+=dt)<3);
        for(const n of S.sn){const k=n.t/3,f=k<.08?k/.08:Math.pow(1-k,1.6),r=18+k*70;c.globalAlpha=f;c.drawImage(glow(mixc(P.white,P.c3,k),.4),n.x-r,n.y-r,r*2,r*2);
          c.strokeStyle=css(P.white,.7*f);c.lineWidth=1;c.beginPath();c.moveTo(n.x-r*1.4,n.y);c.lineTo(n.x+r*1.4,n.y);c.moveTo(n.x,n.y-r*1.4);c.lineTo(n.x,n.y+r*1.4);c.stroke();
          c.strokeStyle=css(P.c3,.45*f);c.beginPath();c.arc(n.x,n.y,k*140,0,TAU);c.stroke()}
        c.globalCompositeOperation='source-over';c.globalAlpha=1}},
    /* Gökada çarpışması: iki gökada birbirinin çevresinde döner, yakın geçişte gelgit kuyrukları uzar, sonunda birleşir ve baştan başlar (kısıtlı üç cisim benzetimi).
       Tıkla → oradaki yıldızlar savrulur; basılı tut → zaman hızlanır */
    carpisma:{op:1,beat(S,k){S.bt=Math.max(S.bt||0,k)},click(S,x,y){if(!S.U)return;const X=(x-S.ox)/S.U,Y=(y-S.oy)/(S.U*.64);for(const p of S.p){const dx=p.x-X,dy=p.y-Y,d=Math.hypot(dx,dy)+.01;if(d<.7){const f=(1-d/.7)*.5;p.vx+=dx/d*f;p.vy+=dy/d*f}}},
      init(S){S.tt=0;S.mg=0;S.fd=0;const m0=1,m1=.75,M=m0+m1,d=2.2,vr=.52;S.cr=[{x:-d*m1/M,y:0,vx:0,vy:-vr*m1/M,m:m0},{x:d*m0/M,y:0,vx:0,vy:vr*m0/M,m:m1}];
        const n=cnt(S,1700,360);S.p=[];for(let i=0;i<n;i++){const g=i%5<3?0:1,C=S.cr[g],r=(.1+Math.pow(R(),.75)*.85)*(g?.78:1),a=R()*TAU,v=Math.sqrt(C.m*r*r/Math.pow(r*r+.0064,1.5)),dir=g?-1:1;
          S.p.push({x:C.x+Math.cos(a)*r,y:C.y+Math.sin(a)*r,vx:C.vx-Math.sin(a)*v*dir,vy:C.vy+Math.cos(a)*v*dir,g,s:R()*1.1+.5,k:R()})}
        S.bg=Array.from({length:cnt(S,150,20)},()=>({x:R(),y:R(),s:R()*1.2+.3,p:R()*TAU}))},
      frame(S,dt,t){const c=S.c,{w,h}=S,F=fcs(S,dt),e=S.he,T=t*S.sp;c.clearRect(0,0,w,h);
        for(const b of S.bg){c.fillStyle=css(P.ink,(.2+.2*Math.sin(T*1.4+b.p))*F.a);c.fillRect(b.x*w,b.y*h,b.s,b.s)}
        S.geo=[F.x,F.y,-.2,.6,F.r*.06,F.r];S.lum=[[F.x,F.y,P.warm,(.6+e*.6)*F.a,F.r*.6]];
        const H=Math.min(.12,dt*S.sp*.42*(1+e*2.6)),N=Math.ceil(H/.012),hh=H/N,[A,B]=S.cr,E2=.0064;
        for(let k=0;k<N;k++){const dx=B.x-A.x,dy=B.y-A.y,r2=dx*dx+dy*dy+.02,ir=1/(r2*Math.sqrt(r2)),rvx=B.vx-A.vx,rvy=B.vy-A.vy,fr=.05/(r2+.15);
          A.vx+=(B.m*dx*ir+rvx*fr*B.m)*hh;A.vy+=(B.m*dy*ir+rvy*fr*B.m)*hh;B.vx-=(A.m*dx*ir+rvx*fr*A.m)*hh;B.vy-=(A.m*dy*ir+rvy*fr*A.m)*hh;
          A.x+=A.vx*hh;A.y+=A.vy*hh;B.x+=B.vx*hh;B.y+=B.vy*hh;
          for(const p of S.p){let ax=0,ay=0;for(const C of S.cr){const qx=C.x-p.x,qy=C.y-p.y,q2=qx*qx+qy*qy+E2,iq=C.m/(q2*Math.sqrt(q2));ax+=qx*iq;ay+=qy*iq}p.vx+=ax*hh;p.vy+=ay*hh;p.x+=p.vx*hh;p.y+=p.vy*hh}}
        S.tt+=H;const sep=Math.hypot(B.x-A.x,B.y-A.y);if(sep<.12)S.mg+=dt;if(S.mg>7||S.tt>42)S.fd+=dt;else S.fd=Math.max(0,S.fd-dt);
        if(S.fd>1.6){const keep=S.bg;this.init(S);S.bg=keep;S.fd=1.6;S.rin=1}if(S.rin){S.fd-=dt;if(S.fd<=0){S.fd=0;S.rin=0}}
        S.bt=(S.bt||0)*Math.pow(.05,dt);const U=F.r*.42,ox=F.x-(A.x*A.m+B.x*B.m)/(A.m+B.m)*U,oy=F.y-(A.y*A.m+B.y*B.m)/(A.m+B.m)*U*.64,fa=F.a*Math.max(0,1-S.fd/1.6);S.U=U;S.ox=ox;S.oy=oy;
        c.globalCompositeOperation='lighter';for(const C of S.cr){const r=U*(.42+C.m*.2)*(1+e*.2);c.globalAlpha=Math.min(1,fa*(.4+e*.2+(S.bt||0)*.3));c.drawImage(glow(mixc(P.warm,P.white,.3),.8),ox+C.x*U-r,oy+C.y*U*.64-r,r*2,r*2)}
        const C0=[mixc(P.acc,[170,200,255],.35),mixc(P.c3,P.acc,.3)],C1=[mixc(P.c2,P.warm,.25),P.warm];
        for(const p of S.p){const X=ox+p.x*U,Y=oy+p.y*U*.64;if(X<-20||Y<-20||X>w+20||Y>h+20)continue;const v=Math.hypot(p.vx,p.vy);
          c.globalAlpha=fa*Math.min(1,.45+v*.35+e*.3);c.fillStyle=css((p.g?C1:C0)[p.k<.7?0:1],1);c.fillRect(X,Y,p.s*1.2,p.s*1.2)}
        c.globalCompositeOperation='source-over';c.globalAlpha=1}},
    /* Kuasar: dönen yığılma diski (yaklaşan taraf mavi-parlak, uzaklaşan kızıl; Doppler ışınlaması), gaz sarmal çizerek içe akar ve iç kenarda yutulur,
       ortada karanlık gölge + foton halkası; diskin arka yarısı kütle çekimiyle bükülüp gölgenin üstünden (ve ince bir halka olarak altından) görünür (Interstellar/EHT görünümü).
       İki yandan sarmal ışık sütunu jetler, uçlarında ışık lobları. Tıkla → jetlerden parlak düğüm fırlar, çekirdek parlar; basılı tut → disk hızlanır, gaz daha hızlı düşer; müzik → çekirdek atar */
    kuasar:{op:1,beat(S,k){S.fl=Math.min(1.6,(S.fl||0)+.45*k)},click(S){S.kn.push({s:0,d:1},{s:0,d:-1});if(S.kn.length>8)S.kn.splice(0,2);S.fl=Math.min(1.6,(S.fl||0)+1)},
      init(S){const n=cnt(S,1300,240);S.nr=()=>.17+Math.pow(R(),1.5)*.83;S.d=Array.from({length:n},()=>({r:S.nr(),a:R()*TAU,f:1,z:R()*1.3+.6}));
        S.j=Array.from({length:cnt(S,460,100)},()=>({s:R(),v:.22+R()*.3,ph:R()*TAU,d:R()<.5?1:-1,o:(R()-.5)*.6}));S.kn=S.kn||[];S.fl=0;
        S.bg=Array.from({length:cnt(S,150,20)},()=>({x:R(),y:R(),s:R()*1.2+.3,p:R()*TAU}))},
      frame(S,dt,t){const c=S.c,{w,h}=S,F=fcs(S,dt),e=S.he,T=t*S.sp,rad=F.r*.82*(1+e*.08),pa=-.32+S.mx*.4,ci=Math.max(.12,.22+S.my*.18),cp=Math.cos(pa),sp=Math.sin(pa),jx=-sp,jy=cp,sh=rad*.11;c.clearRect(0,0,w,h);S.geo=[F.x,F.y,pa,ci,sh,rad];S.lum=[[F.x,F.y,P.warm,(.9+e*.7+(S.fl||0)*.4)*F.a,rad*.8]];
        for(const b of S.bg){c.fillStyle=css(P.ink,(.2+.2*Math.sin(T*1.4+b.p))*F.a);c.fillRect(b.x*w,b.y*h,b.s,b.s)}
        S.fl=(S.fl||0)*Math.pow(.2,dt);const L=1+e*.8+S.fl*.5,hot=mixc(P.warm,P.white,.6),mid=mixc(P.warm,P.white,.12),out=mixc(P.c2,P.acc,.35),blue=P.light?mixc(P.acc,[20,50,150],.4):mixc(P.acc,[200,225,255],.55),red=P.light?mixc(P.c2,[160,40,10],.4):mixc(P.c2,[255,110,60],.45);
        c.globalCompositeOperation='lighter';c.globalAlpha=F.a*(P.light?.07:.2);const hr=rad*3.2;c.drawImage(haze(mixc(P.acc,P.c2,.4)),F.x-hr,F.y-hr*.8,hr*2,hr*1.6);
        const JL=rad*2.3;for(const d of[1,-1]){const ex=F.x+jx*JL*d*-1,ey=F.y+jy*JL*d*-1,lr=rad*(.55+.08*Math.sin(T*1.3+d)+e*.2);c.globalAlpha=F.a*(d>0?.42:.28)*L;c.drawImage(haze(mixc(P.c2,P.acc,.5)),ex-lr,ey-lr,lr*2,lr*2)}
        /* jet ışık sütunu: tabanda dar ve parlak, uca doğru açılıp sönen ince huzme + iki sarmal iplik */
        const jg=glow(mixc(P.c3,P.white,.45),.5);c.save();c.translate(F.x,F.y);c.rotate(pa);
        for(const d of[1,-1]){const N=8,k0=(d>0?.4:.24)*L;for(let i=0;i<N;i++){const s=(i+.5)/N,wd=rad*(.018+.075*s)*(1+e*.3),ln=JL/N*2.8;c.globalAlpha=F.a*Math.pow(1-s,1.4)*k0;c.drawImage(jg,-wd,-d*s*JL-ln/2,wd*2,ln)}
          c.lineWidth=1;c.strokeStyle=css(mixc(P.c3,P.white,.3),1);for(const ph of[0,Math.PI]){c.globalAlpha=F.a*(d>0?.22:.12)*L;c.beginPath();for(let i=0;i<=28;i++){const s=i/28,x=Math.sin(s*15-T*4*d+ph)*rad*(.008+s*.06);i?c.lineTo(x,-d*s*JL*.9):c.moveTo(x,0)}c.stroke()}}
        c.restore();
        const pt=(r,a)=>{const x=Math.cos(a)*r*rad,y=Math.sin(a)*r*rad*ci;return[F.x+x*cp-y*sp,F.y+x*sp+y*cp]},lp=(R0,a)=>{const x=Math.cos(a)*R0,y=Math.sin(a)*R0;return[F.x+x*cp-y*sp,F.y+x*sp+y*cp]};
        /* gaz: her parça yörüngesinde kısa bir iz (hızına göre uzar) bırakır; renk/saydamlık kovalarına toplanıp toplu çizilir. Arka yarının iç kısmı bükülmüş görüntü olarak da çizilir */
        const COL=[hot,blue,red,mid];let B,LB;const add=(arr,k,p0,p2)=>{const q=arr[k]||(arr[k]=new Path2D());q.moveTo(p0[0],p0[1]);q.lineTo(p2[0],p2[1])},
          flush=(arr,m,lw)=>{for(let k=0;k<arr.length;k++)if(arr[k]){c.strokeStyle=css(COL[k/4|0],1);c.globalAlpha=Math.min(1,F.a*((k%4)+.6)/4*m);c.lineWidth=k<4?lw*1.35:lw;c.stroke(arr[k])}};
        const disk=front=>{B=[];LB=[];for(const p of S.d){const sa=Math.sin(p.a);if(front?sa<0:sa>=0)continue;const dop=Math.cos(p.a),ck=p.r<.27?0:dop>.25?1:dop<-.25?2:3,
            al=Math.min(1,(.3+.7*(1-p.r))*Math.pow(1+dop*.5,2)/1.3*L*.8*p.f),lv=Math.min(3,al*4|0),k=ck*4+lv,ln=Math.min(.45,.028/Math.pow(p.r,1.5)*(1+e*1.8)+.008);
            if(p.r<.42)add(B,k,pt(p.r,p.a-ln),pt(p.r,p.a));else{const[X,Y]=pt(p.r,p.a);c.fillStyle=css(COL[ck],1);c.globalAlpha=F.a*al;const z=p.z;c.fillRect(X,Y,z,z)}
            if(!front&&p.r<.45){const u=(p.r-.17)/.28,R1=sh*(1.08+u*.9),R2=sh*(1.03+u*.25);add(LB,k,lp(R1,p.a-ln),lp(R1,p.a));if(p.r<.3)add(LB,k,lp(R2,-p.a+ln),lp(R2,-p.a))}}
          flush(B,.75,.85)};
        for(const p of S.d){p.a+=(.55/Math.pow(p.r,1.5)*(1+e*1.8)+S.fl*.8)*dt*S.sp;p.r-=dt*S.sp*.011*(1+e*3)/Math.sqrt(p.r);if(p.f<1)p.f=Math.min(1,p.f+dt*.7);if(p.r<.17){p.r=S.nr();p.a=R()*TAU;p.f=0}}
        const DS=qdisk(hot,mid,out,blue,red),band=front=>{c.save();c.translate(F.x,F.y);c.rotate(pa);c.scale(1,ci);const N=DS.width;c.globalAlpha=Math.min(1,F.a*(P.light?1.6:.95)*L);front?c.drawImage(DS,0,N/2,N,N/2,-rad,0,rad*2,rad):c.drawImage(DS,0,0,N,N/2,-rad,-rad,rad*2,rad);c.restore()};
        band(false);disk(false);
        for(const q of S.j){q.s+=q.v*dt*S.sp*(1+e*1.4);if(q.s>1){q.s=0;q.ph=R()*TAU}const s=q.s,tw=Math.sin(q.ph+s*16-T*3)*rad*(.012+s*.07),ax=-q.d*s*JL,x=F.x+jx*ax+cp*tw+cp*q.o*rad*s*.06,y=F.y+jy*ax+sp*tw+sp*q.o*rad*s*.06;
          c.globalAlpha=F.a*Math.pow(1-s,.6)*(q.d>0?.85:.45)*L;c.fillStyle=css(s<.25?P.white:mixc(P.acc,P.c3,s),1);const z=1.6-s*.6;c.fillRect(x,y,z,z)}
        S.kn=S.kn.filter(k=>(k.s+=dt*.45*S.sp)<1);for(const k of S.kn){const ax=-k.d*k.s*JL,r=rad*(.08+k.s*.12);c.globalAlpha=F.a*(1-k.s)*(k.d>0?1:.6);c.drawImage(glow(mixc(P.c3,P.white,.4),.5),F.x+jx*ax-r,F.y+jy*ax-r,r*2,r*2)}
        c.globalAlpha=Math.min(1,F.a*(.16+S.fl*.45+e*.2));const cr=sh*3.4;c.drawImage(glow(hot,.6),F.x-cr,F.y-cr,cr*2,cr*2);
        c.globalCompositeOperation='source-over';c.globalAlpha=F.a;c.fillStyle=css(P.light?mixc(P.bg,[0,0,0],.75):[0,0,0],1);c.beginPath();c.arc(F.x,F.y,sh,0,TAU);c.fill();
        c.globalCompositeOperation='lighter';
        /* bükülmüş ışık: gölgenin üstünde geniş kemer, altında ince halka; yaklaşan taraf parlak */
        c.save();c.translate(F.x,F.y);c.rotate(pa);const N=DS.width,AS=sh*1.02/.15;c.globalAlpha=Math.min(1,F.a*1.1*L);c.drawImage(DS,0,0,N,N/2,-AS,-AS,AS*2,AS);
        c.strokeStyle=css(mid,1);for(const[wd,al]of[[sh*.22,.16],[sh*.07,.4]]){c.lineWidth=wd;c.globalAlpha=Math.min(1,F.a*al*L);c.beginPath();c.arc(0,0,sh*1.04+wd/2,.08,Math.PI-.08);c.stroke()}c.restore();
        flush(LB,.85,.9);
        c.strokeStyle=css(hot,1);c.globalAlpha=Math.min(1,F.a*.75*L);c.lineWidth=1.3;c.beginPath();c.arc(F.x,F.y,sh*1.03,0,TAU);c.stroke();
        band(true);disk(true);c.globalCompositeOperation='source-over';c.globalAlpha=1}},
    /* Yıldız kümesi: binlerce yıldızlı küresel küme 3B döner (önde olanlar büyük/parlak, kırmızı devler, mavi yıldızlar), imleç bakış açısını çevirir.
       Tıkla → şok dalgası kümeden geçer; basılı tut → küme sıkışır, hızlı döner, çekirdek parlar */
    kume:{op:1,beat(S,k){S.kv=(S.kv||0)+.6*k},click(S,x,y){S.sw.push({x,y,t:0});if(S.sw.length>4)S.sw.shift();S.kv=(S.kv||0)+1.1},
      init(S){const n=cnt(S,2600,420);S.st=Array.from({length:n},()=>{let r;do r=1/Math.sqrt(Math.pow(R()*.999+.001,-2/3)-1);while(r>5);r*=.21;const ct=R()*2-1,ph=R()*TAU,sn=Math.sqrt(1-ct*ct),q=R();
          return{x:r*sn*Math.cos(ph),y:r*ct,z:r*sn*Math.sin(ph),s:q<.05?R()*1.2+1.4:R()*.9+.5,k:q<.05?1:q<.09?2:0,p:R()*TAU}});
        S.st.sort((p,q)=>p.k-q.k);S.sw=S.sw||[];S.sx=0;S.bg=Array.from({length:cnt(S,160,20)},()=>({x:R(),y:R(),s:R()*1.2+.3,p:R()*TAU}))},
      frame(S,dt,t){const c=S.c,{w,h}=S,F=fcs(S,dt),e=S.he,T=t*S.sp;c.clearRect(0,0,w,h);
        for(const b of S.bg){c.fillStyle=css(P.ink,(.2+.2*Math.sin(T*1.4+b.p))*F.a);c.fillRect(b.x*w,b.y*h,b.s,b.s)}
        S.kv=(S.kv||0)*Math.pow(.35,dt);S.sx+=((S.kv||0)+e*e*1.8)*dt;const yw=T*.07+S.sx+S.mx*.9,pt=.32+S.my*.7,cy=Math.cos(yw),sy=Math.sin(yw),cx=Math.cos(pt),sx=Math.sin(pt),rad=F.r*1.15*(1-e*.18);S.geo=[F.x,F.y,0,.85,rad*.06,rad];S.lum=[[F.x,F.y,P.warm,(.65+e*.6)*F.a,rad*.6]];
        c.globalCompositeOperation='lighter';c.globalAlpha=F.a*(.32+e*.4);const cr=rad*.6;c.drawImage(glow(mixc(P.warm,P.white,.3),.9),F.x-cr,F.y-cr,cr*2,cr*2);
        S.sw=S.sw.filter(q=>(q.t+=dt)<2.4);const COL=[mixc(P.ink,P.warm,.35),mixc(P.warm,[255,120,80],.4),mixc(P.acc,[170,200,255],.5)];let ck=-1;
        for(const s of S.st){if(s.k!==ck){ck=s.k;c.fillStyle=css(COL[ck],1)}let x=s.x*cy+s.z*sy,z=-s.x*sy+s.z*cy,y=s.y*cx-z*sx;z=s.y*sx+z*cx;const f=2.6/(2.6+z),X=F.x+x*rad*f,Y=F.y+y*rad*f;
          let b=(.45+.35*Math.sin(T*2.2+s.p))*(.6+.4*(1-z))*(1+e*.6);for(const q of S.sw){const d=Math.hypot(X-q.x,Y-q.y),u=(d-q.t*460)/34;if(u>-1&&u<1)b+=Math.cos(u*Math.PI/2)*1.2*(1-q.t/2.4)}
          c.globalAlpha=F.a*Math.min(1,b);const zz=s.s*f*(ck===1?1.3:1);c.fillRect(X,Y,zz,zz)}
        c.globalCompositeOperation='source-over';c.globalAlpha=1}},
    /* Gezegenler (2026-12-12c gerçekçi): Güneş + 8 gezegen gerçek dokularıyla (ptex/psph): Merkür kraterli, Venüs bulutlu, Dünya kıta+bulut+gece ışıkları+Ay, Mars kutup başlıklı,
       Jüpiter bantlar + Büyük Kırmızı Leke, Satürn bantlar + bantlı halka (pring), Uranüs yan yatık, Neptün koyu leke. Her biri kendi ekseninde döner, Güneş'e göre evre (önden geçen hilal görünür).
       Arkadakiler Güneş'in arkasından geçer. Tıkla → kuyruklu yıldız; basılı tut → zaman hızlanır, Güneş parlar */
    yorunge:{op:1,beat(S,k){S.bt=Math.max(S.bt||0,k)},click(S,x,y){if(S.cm.length>2)S.cm.shift();const dx=S.sx0-x,dy=S.sy0-y,d=Math.hypot(dx,dy)+1,v=Math.sqrt(S.GM/d)*.75;S.cm.push({x,y,vx:-dy/d*v+dx/d*v*.15,vy:dx/d*v+dy/d*v*.15,t:0})},
      init(S){const pl=(q,sb)=>{const cb=Math.sqrt(1-sb*sb);return[Math.sin(q)*cb,-Math.cos(q)*cb,sb]};
        /* [harita, yörünge, yarıçap, kutup, dönüş hızı, halka] — boyutlar gerçek oranlı DEĞİL (görünsün diye), sıra ve görünüş gerçek */
        S.pl=[['merkur',.19,2.6,pl(.05,.05),.03],['venus',.27,4.6,pl(-.05,.04),-.02],['dunya',.36,4.9,pl(.4,.22),.28],['mars',.45,3.4,pl(.42,.2),.27],
          ['jupiter',.66,12.5,pl(.05,.08),.6],['saturn',.83,10.5,pl(-.45,.3),.55,1],['uranus',.98,7,pl(1.5,.28),-.35],['neptun',1.12,6.8,pl(.45,.15),.38]]
          .map(([k,a,r,pole,sp,rg],i)=>({k,a,r:r*(S.thumb?.55:1.75),pole,sp,rg,th:R()*TAU,i,o:{},mo:k==='dunya'?{}:null}));
        S.ast=Array.from({length:cnt(S,520,80)},()=>({a:.53+R()*.07,th:R()*TAU,s:R()*.9+.4}));S.cm=S.cm||[];S.GM=1;S.sx0=S.w/2;S.sy0=S.h/2;
        S.bg=Array.from({length:cnt(S,170,20)},()=>({x:R(),y:R(),s:R()*1.2+.3,p:R()*TAU}))},
      frame(S,dt,t){const c=S.c,{w,h}=S,F=fcs(S,dt),e=S.he,T=t*S.sp;c.clearRect(0,0,w,h);const until=performance.now()+(S.thumb?2:5);
        for(const b of S.bg){c.fillStyle=css(P.ink,(.2+.2*Math.sin(T*1.4+b.p))*F.a);c.fillRect(b.x*w,b.y*h,b.s,b.s)}
        const RR=F.r*1.08,ci=Math.max(.16,.3+S.my*.22),si=Math.sqrt(1-ci*ci),pa=-.12+S.mx*.2,cp=Math.cos(pa),sp=Math.sin(pa),od=dt*S.sp*(1+e*4),sr=Math.max(S.thumb?4:10,RR*.07)*(1+e*.12),dpr=S.dpr||1;S.sx0=F.x;S.sy0=F.y;S.geo=[F.x,F.y,pa,ci,sr,RR];S.lum=[[F.x,F.y,P.warm,(.8+e*.6)*F.a,RR*.6]];S.GM=Math.pow(RR,3)*.5;
        const P2=(a,th)=>{const x=Math.cos(th)*a*RR,y=Math.sin(th)*a*RR*ci;return[F.x+x*cp-y*sp,F.y+x*sp+y*cp,Math.sin(th)]};
        c.globalAlpha=F.a;c.strokeStyle=css(P.ink,P.light?.13:.08);c.lineWidth=1;for(const p of S.pl){c.beginPath();c.ellipse(F.x,F.y,p.a*RR,p.a*RR*ci,pa,0,TAU);c.stroke()}
        for(const p of S.pl){p.th+=od*.12/Math.pow(p.a,1.5);p.rot=(p.rot||0)+od*p.sp}
        c.fillStyle=css([170,160,150],1);for(const q of S.ast){q.th+=od*.12/Math.pow(q.a,1.5);const[X,Y]=P2(q.a,q.th);c.globalAlpha=F.a*.32;c.fillRect(X,Y,q.s,q.s)}
        const lightOf=th=>{const lx=-Math.cos(th),ly=-Math.sin(th)*ci,lz=-Math.sin(th)*si;return[lx*cp-ly*sp,lx*sp+ly*cp,lz]};
        const ball=(k,X,Y,r,pole,rot,L,o,fb)=>{const D=Math.max(4,Math.min(200,Math.round(r*2*dpr)));if(!PTX[k])ptex(k,until);
          if(PTX[k]){c.drawImage(psph(k,D,pole,rot,L,o),X-r,Y-r,r*2,r*2)}else{c.fillStyle=css(fb,1);c.beginPath();c.arc(X,Y,r,0,TAU);c.fill()}};
        const planet=p=>{const[X,Y,z]=P2(p.a,p.th),r=p.r*(1+z*.1),L=lightOf(p.th),lit=clamp(.5-L[2]*.6,.15,1),q=Math.atan2(p.pole[0],-p.pole[1]);c.globalAlpha=F.a;
          if(p.rg)pring(c,X,Y,r,q,p.pole[2],0,lit);
          const moon=fr=>{if(!p.mo)return;const mt=T*.9,mz=Math.sin(mt);if(fr!==(mz>=0))return;const mr=r*2.6,ox=Math.cos(mt)*mr,oy=Math.sin(mt)*mr*ci;ball('ay',X+ox*cp-oy*sp,Y+ox*sp+oy*cp,Math.max(1.2,r*.3),[0,-1,0],0,L,p.mo,[150,150,150])};
          moon(false);ball(p.k,X,Y,r,p.pole,p.rot,L,p.o,[150,150,160]);if(p.rg)pring(c,X,Y,r,q,p.pole[2],1,lit);moon(true)};
        const back=S.pl.filter(p=>Math.sin(p.th)<0),front=S.pl.filter(p=>Math.sin(p.th)>=0);back.sort((a,b)=>Math.sin(a.th)-Math.sin(b.th)).forEach(planet);
        /* Güneş: tema renginden bağımsız gerçek renk, kenar kararması + korona */
        c.globalCompositeOperation='lighter';S.bt=(S.bt||0)*Math.pow(.05,dt);c.globalAlpha=Math.min(1,F.a*(.4+e*.35+S.bt*.4));const gr=sr*(4.4+e*2.5+S.bt*2+Math.sin(T*1.7)*.25);c.drawImage(glow([255,176,90],1),F.x-gr,F.y-gr,gr*2,gr*2);
        c.globalAlpha=F.a*.5;c.drawImage(glow([255,214,150],.6),F.x-sr*1.9,F.y-sr*1.9,sr*3.8,sr*3.8);c.globalCompositeOperation='source-over';
        c.globalAlpha=F.a;const sg=c.createRadialGradient(F.x,F.y,0,F.x,F.y,sr);sg.addColorStop(0,'#fffdf4');sg.addColorStop(.55,'#fff1c8');sg.addColorStop(.85,'#ffcf78');sg.addColorStop(1,'#f09a3c');c.fillStyle=sg;c.beginPath();c.arc(F.x,F.y,sr,0,TAU);c.fill();
        front.sort((a,b)=>Math.sin(a.th)-Math.sin(b.th)).forEach(planet);
        c.globalCompositeOperation='lighter';S.cm=S.cm.filter(m=>{m.t+=dt;const H=dt*S.sp*(1+e*3),n=4,hh=H/n;for(let i=0;i<n;i++){const dx=F.x-m.x,dy=F.y-m.y,d2=dx*dx+dy*dy+sr*sr,iq=S.GM/(d2*Math.sqrt(d2));m.vx+=dx*iq*hh;m.vy+=dy*iq*hh;m.x+=m.vx*hh;m.y+=m.vy*hh}
            const dx=m.x-F.x,dy=m.y-F.y,d=Math.hypot(dx,dy)||1;if(d<sr||m.t>14)return false;const k=Math.min(1,m.t/.4)*Math.min(1,(14-m.t)/1.5),tl=Math.min(RR*.9,RR*RR*.25/d);
            const g=c.createLinearGradient(m.x,m.y,m.x+dx/d*tl,m.y+dy/d*tl);g.addColorStop(0,css([200,235,255],.8*k*F.a));g.addColorStop(1,css([120,190,255],0));c.strokeStyle=g;c.lineWidth=2.4;c.beginPath();c.moveTo(m.x,m.y);c.lineTo(m.x+dx/d*tl,m.y+dy/d*tl);c.stroke();
            c.globalAlpha=k*F.a;c.drawImage(glow([210,240,255],.4),m.x-6,m.y-6,12,12);c.globalAlpha=1;return true});
        c.globalCompositeOperation='source-over';c.globalAlpha=1}},
  };
  /* tıklama: halka + kıvılcımlar (her sahnede) + sahnenin kendi tepkisi SC[ad].click */
  function fxDraw(S,dt){if(!S.fx?.length)return;const c=S.c;c.save();c.globalCompositeOperation=P.light?'source-over':'lighter';
    S.fx=S.fx.filter(f=>{f.t+=dt;if(f.t>f.T)return false;if(f.t<0)return true;const k=f.t/f.T;
      if(f.soft){const e=1-Math.pow(1-k,3),r=f.R*(.55+.45*e),a=f.a*(1-k)*(1-k);c.globalAlpha=a;c.drawImage(glow(f.c,1),f.x-r,f.y-r,r*2,r*2);c.globalAlpha=1}
      else if(f.ring){const r=f.R*(1-Math.pow(1-k,3));c.strokeStyle=css(f.c,(1-k)*.8);c.lineWidth=2.5*(1-k)+.5;c.beginPath();c.arc(f.x,f.y,r,0,TAU);c.stroke()}
      else{f.x+=f.vx*dt;f.y+=f.vy*dt;if(!f.g){f.vx*=Math.pow(.2,dt);f.vy*=Math.pow(.2,dt);f.vy+=30*dt}const r=f.s*(1-k)+.5;c.globalAlpha=1-k;c.drawImage(glow(f.c,.3),f.x-r*3,f.y-r*3,r*6,r*6);c.globalAlpha=1}
      return true});c.restore()}
  /* k = basılı tutma gücü 0..1 (kısa dokunuş 0): halka büyür, kıvılcım artar, sahnenin kendi tepkisi güçlenir */
  function burst(cx,cy,k=0,own){if(still())return;if(!own)toW('burst',cx,cy,k);for(const S of H){if(S.thumb||!S.rect)continue;const x=cx-S.rect.left,y=cy-S.rect.top;if(x<0||y<0||x>S.w||y>S.h)continue;
    /* 2026-12-10 (kullanıcı: “tıklayınca çıkan animasyonlar çok kötü”): çift halka + saçılan kıvılcım havai fişeği kaldırıldı.
       Yerine dokunduğun yerde kısa, yumuşak bir ışık (halka/çizgi yok) + sahnenin kendi doğal tepkisi (SC[ad].click). */
    S.fx=(S.fx||[]).filter(f=>f.soft).slice(-3);S.fx.push({soft:1,x,y,R:Math.min(90,Math.min(S.w,S.h)*.12),t:0,T:.6,c:P.acc,a:P.light?.22:.32});try{SC[S.n].click?.(S,x,y,k)}catch(e){console.warn('lookfx',e)}emit(S,'shock',x,y,1)}kick()}
  /* 🔊 müzik ritmi (look.js AU): vuruşta sahnenin kendi tepkisi (yumuşak) + merkezde kısa ışık; ses seviyesi sahneyi hızlandırır */
  let AUL=0;function level(l){toW('level',l);AUL=Math.max(0,Math.min(1,+l||0));if(AUL)kick()}
  function beat(k=.6){if(still())return;toW('beat',k);for(const f of LS)try{f('beat',0,0,k)}catch{}for(const S of H){if(S.thumb||!S.rect)continue;const x=S.w*(S.gx??(FOC.set?FOC.x:.5)),y=S.h*(S.gy??(FOC.set?FOC.y:.5));
      S.fx=(S.fx||[]).filter(f=>f.soft).slice(-2);S.fx.push({soft:1,x,y,R:Math.min(S.w,S.h)*(.18+.14*k),t:0,T:.42,c:P.acc,a:(P.light?.12:.2)*k});
      try{const sc=SC[S.n];if(sc.beat)sc.beat(S,k);else if(S.n==='galaksi')S.kv=(S.kv||0)+.8*k;else sc.click?.(S,x,y,k*.3)}catch(e){console.warn('lookfx',e)}}kick()}
  function hold(x,y){if(still())return;toW('hold',x,y);HD.on=1;HD.x=x;HD.y=y;HD.t0=performance.now();HD.em=0;kick()}
  function holdMove(x,y){if(HD.on){toW('holdMove',x,y);HD.x=x;HD.y=y}}
  function release(cancel){if(!HD.on)return 0;toW('release',cancel);const k=hk(),ms=performance.now()-HD.t0;HD.on=0;if(!cancel&&ms<220)burst(HD.x,HD.y,0,1);return k} /* uzun basıştan sonra büyük halka patlaması yok */
  /* basılıyken: imlecin altında dolan enerji küresi + içe doğru çekilen kıvılcımlar (kara delik gibi) + sahnenin kendi “tutma” tepkisi */
  function holdDraw(S,dt){if(!HD.on||S.thumb||!S.rect)return;const x=HD.x-S.rect.left,y=HD.y-S.rect.top,k=hk(),c=S.c,m=Math.min(S.w,S.h);try{SC[S.n].hold?.(S,x,y,k,dt)}catch{}
    /* 2026-12-08j: imlecin altındaki enerji küresi + halkalar kaldırıldı (kullanıcı: “bu topu kaldır”) — sadece sahnenin kendi tepkisi kalır */}
  /* ── döngü ── */
  const H=new Set();let raf=0,last=0;
  /* Telefon akıcılığı (2026-12-13, kullanıcı: “telefonda birsürü lag”): dokunmatik/zayıf cihazda tuval en çok 1× piksel ve 30 kare/sn.
     Uyarlamalı: çizilen kareler hedefin çok gerisinde kalırsa (ısınan telefon, ağır sahne) önce 30 kare/sn'ye, sonra çözünürlüğü adım adım
     (en düşük .55×) indirir — arka plan biraz yumuşar ama sayfa (yazma, kaydırma, dokunma) takılmaz. Bu oturum için; yenileyince baştan. */
  const LOWDEV=(()=>{if(self.__LFX_WK)return !!self.__LFX_LOW;try{return matchMedia('(pointer:coarse)').matches||(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4}catch{return false}})();
  /* KADEME (2026-12-25, ek 140, kullanıcı: “bilgisayarda ağır arka planlar çalışırken bile fps düşmesin; basılı tutunca kasma bitsin”): [piksel yoğunluğu, kare aralığı ms].
     Zorlanınca bir alt satıra iner: önce tane tane çözünürlük, en son kare sayısı (30 kare gözle görünür). 25 sn rahat giderse bir üst satırı dener; hemen yine zorlanırsa o satırı uzun süre denemez.
     Zorlanma iki yerden gelir: sahnenin kendi kareleri (`adapt`) ve sayfanın kareleri (`zor`, sayfadaki yoklama — ekran kartı ortak, sahne yazıyı ve kaydırmayı yavaşlatmasın).
     Kademe sahne başına bilgisayarda saklanır (`toplanti:bgpc`, 7 gün) → ağır sahne ikinci açılışta baştan kasmaz. 200 Hz ekranda sahne 100, 144 Hz'de 144, 60 Hz'de 60 kare/sn'ye kadar. */
  const LAD=LOWDEV?[[1,33.3],[.8,33.3],[.64,33.3],[.55,33.3]]:[[1.5,8.33],[1.25,16.7],[1,16.7],[.8,16.7],[.65,16.7],[.65,33.3]],MPX=3.7e6; /* 4K ekranda bile en çok 3,7 milyon piksel */
  const Q={l:0,d:0,ft:0,n:0,sum:0,g:0,iyi:0,bek:25e3,cik:0,say:0};const kadet=l=>{Q.l=clamp(l|0,0,LAD.length-1);[Q.d,Q.ft]=LAD[Q.l];Q.n=Q.sum=Q.g=0;Q.iyi=0};kadet(0);
  let KADF=null;const kadYaz=()=>{for(const S of H)if(!S.thumb)KADF?.(S.n,Q.l)};
  const etkin=l=>{for(const S of H)if(!S.thumb)return Math.min(LAD[l][0],devicePixelRatio||1,Math.sqrt(MPX/Math.max(1,S.w*S.h))).toFixed(2)+'|'+LAD[l][1];return''};
  /* bir alt kademe: bu ekranda hiçbir şeyi değiştirmeyen satırlar (1× ekranda 1,5→1) atlanır */
  function dus(){if(Q.l>=LAD.length-1)return;const e=etkin(Q.l),now=performance.now();let l=Q.l+1;while(l<LAD.length-1&&etkin(l)===e)l++;Q.bek=now-Q.cik<15e3?Math.min(6e5,Q.bek*4):25e3;kadet(l);kadYaz()}
  function cik(){const e=etkin(Q.l);let l=Q.l-1;while(l>0&&etkin(l)===e)l--;Q.cik=performance.now();kadet(l);kadYaz()}
  const zor=()=>dus();
  function adapt(iv){if(iv>250){Q.n=Q.sum=0;return} /* sekme/ekran duraklaması ölçülmez */
    Q.n++;Q.sum+=iv;if(Q.n<45)return;const avg=Q.sum/Q.n,dolu=Q.sum;Q.n=Q.sum=0;if(avg<Math.max(16.7,Q.ft)*1.25){Q.g=0;Q.iyi+=dolu;if(Q.l&&Q.iyi>Q.bek&&!HD.on)cik();return}Q.iyi=0;if(++Q.g>=2)dus()}
  /* 2 = sadece piksel yoğunluğu değişti (sahne baştan KURULMAZ, taneler yerinde kalır) · 1 = boyut değişti */
  function size(S,r){const low=SC[S.n].low||1,w=Math.max(1,Math.round(r.width)),h=Math.max(1,Math.round(r.height)),dpr=S.thumb?Math.min(2,devicePixelRatio||1):Math.min(Q.d,devicePixelRatio||1,Math.sqrt(MPX/(w*h)))/low/(1+(S.bl||0)/4);
    const ay=w===S.w&&h===S.h;if(ay&&S.dpr===dpr)return 0;S.w=w;S.h=h;S.dpr=dpr;S.cv.width=Math.max(1,Math.round(w*dpr));S.cv.height=Math.max(1,Math.round(h*dpr));S.c.setTransform(dpr,0,0,dpr,0,0);S.rect=r;return ay?2:1}
  function tick(now){raf=0;if(last&&now-last<Q.ft*.75&&!still()){raf=requestAnimationFrame(tick);return}Q.say++;
    if(last)adapt(now-last);const dt=Math.min(.05,(now-(last||now))/1000);last=now;const t=now/1000,st=still();
    const P0=P,T0=performance.now();let vis=0;const SR=H.size>1?[...H].sort((a,b)=>(a.thumb?1:0)-(b.thumb?1:0)||a.lt-b.lt):H;for(const S of SR){if(!S.cv.isConnected){H.delete(S);continue}
      /* görünmüyorsa (hub'da arkadaki sekme display:none, gizli panel) çizme — telefonda arkada saniyede 60 kare boşa dönüyordu */
      const r=S.cv.getBoundingClientRect();if(!r.width||!r.height){S.lt=now;continue}vis++;
      /* önizlemeler (seçici açıkken 20'den fazla tuval): kare başına 5 ms; yetmezse sıradaki karede kaldığı yerden → seçici kaydırırken takılmaz */
      if(S.thumb&&(now-S.lt<33||performance.now()-T0>5))continue;const sdt=S.thumb?Math.min(.06,(now-(S.lt||now))/1000):dt;S.lt=now;
      const ik=P0.light&&INK.has(S.n);P=ik?PD:P0;if(ik)inkCtx(S.c);S.c.__ink=ik;
      if(size(S,r)===1||S.pv!==PV||!S.ok){S.pv=PV;try{SC[S.n].init(S)}catch(e){console.warn('lookfx',e)}S.ok=1}
      S.rect=r;const on=!S.thumb&&S.mx_on&&M.t&&now-M.t<8000;S.mon=on;S.px=on?M.x-r.left:S.w/2;S.py=on?M.y-r.top:S.h/2;
      const tx=on?(M.x/innerWidth-.5):0,ty=on?(M.y/innerHeight-.5):0;S.lk=!S.thumb&&(HD.on||S.he>.01);if(!S.lk){S.mx+=(tx-S.mx)*Math.min(1,dt*2);S.my+=(ty-S.my)*Math.min(1,dt*2)}/* 2026-12-22 (kullanıcı: “basılı tutunca galaksinin, kara deliğin yeri değişmesin, sabit kalsın”): tutarken fareyle kayma (paralaks) ve boş alana kayma (fcs, galaksi) durur */
      try{if(st){for(let i=0;i<90;i++)SC[S.n].frame(S,1/30,9+i/30);S.done=1}else{if(!S.thumb)henv(S,sdt);SC[S.n].frame(S,S.thumb?sdt:sdt*(1+AUL*1.4),t);try{holdDraw(S,sdt);fxDraw(S,sdt)}catch{S.fx=[]}}if(ik&&!INKT.has(S.n))inkBoost(S)}catch(e){console.warn('lookfx',e);H.delete(S)}}
    P=P0;if(st){for(const S of H)if(S.done)H.delete(S)}AF?.();
    if(H.size&&!document.hidden){if(vis)raf=requestAnimationFrame(tick);else if(!slp)slp=setTimeout(()=>{slp=0;kick()},700)}} /* hepsi görünmez: 0,7 sn'de bir bak */
  let slp=0,AF=null;const kick=()=>{if(!raf&&H.size&&!document.hidden){last=0;raf=requestAnimationFrame(tick)}};
  document.addEventListener('visibilitychange',kick);
  function mount(cv,n,o={}){if(!SC[n]||!cv)return{stop(){},set(){}};if(WKOK&&!o.thumb&&!(W&&W.dead)&&!still())return mountW(cv,n,o);return mountL(cv,n,o)}
  /* kademe hafızası (sayfa tarafı) */
  const KSK='toplanti:bgpc',kadHep=()=>{try{const v=JSON.parse(localStorage.getItem(KSK)||'null');return v&&Date.now()-v.t<7*864e5?v:{t:0,k:{}}}catch{return{t:0,k:{}}}},kadOku=n=>LOWDEV?0:clamp(kadHep().k[n]|0,0,LAD.length-1);
  function kadSak(n,l){if(LOWDEV)return;try{const v=kadHep();v.t=Date.now();if(l)v.k[n]=l;else delete v.k[n];localStorage.setItem(KSK,JSON.stringify(v))}catch{}}
  function mountL(cv,n,o){for(const S of H)if(S.cv===cv)H.delete(S);if(!o.thumb&&!self.__LFX_WK){KADF=kadSak;kadet(kadOku(n))}
    const S={cv,c:cv.getContext('2d'),n,sp:o.sp??1,dn:o.dn??1,bl:o.bl||0,mx_on:o.mx!==false,thumb:!!o.thumb,mx:0,my:0,w:0,h:0,ok:0,lt:0,he:0};H.add(S);kick();
    /* ekran kartı belleği dolunca tarayıcı tuvali boşaltabilir (arka plan “yok oluyordu”) → geri gelince sahne baştan kurulur */
    if(!cv._lr){cv._lr=1;cv.addEventListener('contextrestored',()=>{for(const X of H)if(X.cv===cv){X.ok=0;X.w=0}kick()})}
    return{stop(){H.delete(S)},set(x){if('sp'in x)S.sp=x.sp;if('dn'in x&&x.dn!==S.dn){S.dn=x.dn;S.ok=0}if('mx'in x)S.mx_on=x.mx!==false;if('bl'in x)S.bl=x.bl||0;kick()}}}
  addEventListener('resize',kick);
  /* look.js verir: engeller (ekran koordinatlı dikdörtgenler) ve odak (arayüzün kapatmadığı en geniş boş alanın merkezi, 0..1) */
  function setObs(a){OB=Array.isArray(a)?a:[];if(W&&W.ok&&!W.dead)W.w.postMessage({t:'obs',a:OB})}
  /* r artık küçülebilir (boşluk darsa sahne de küçülür), a = yer yoksa soluklaşma (look.js layoutFX boş kare bulucu) */
  function focus(f){if(W){W.foc=f;toW('focus',f)}if(!f){FOC.set=0;FOC.a=1;return}FOC.x=clamp(f.x,.04,.96);FOC.y=clamp(f.y,.06,.94);FOC.r=clamp(f.r,.1,.75);FOC.a=clamp(f.a??1,.5,1);FOC.set=1}
  /* ana (küçük resim olmayan, görünen) sahnenin durumu, ekran koordinatlı: ad, tutma enerjisi, tutma noktası, odak (kara delik/galaksi merkezi), rüzgâr */
  function info(){if(W&&!W.dead&&W.m)return W.m.cv.isConnected&&W.vis?W.I:null;
    for(const S of H){if(S.thumb||!S.rect||!S.w||!S.cv.isConnected)continue;const L=S.rect.left,T=S.rect.top,fx=S.fx0??(FOC.set?FOC.x:.5),fy=S.fy0??(FOC.set?FOC.y:.5),fr=S.fr0??(FOC.set?FOC.r:.6);
      return{n:S.n,he:S.he||0,hx:S.hpx!=null?L+S.hpx:null,hy:S.hpy!=null?T+S.hpy:null,fx:L+S.w*fx,fy:T+S.h*fy,fr:Math.min(S.w,S.h)*Math.max(fr,.42),gu:S.gu??null,sp:S.sp,st:still(),
        /* bubfx: gerçek çizim merkezi + disk düzlemi (açı, basıklık, ufuk, yarıçap) ve sahnedeki ışıklar [x,y,renk,güç,menzil] — ekran koordinatı */
        g:S.geo?{x:L+S.geo[0],y:T+S.geo[1],a:S.geo[2],q:S.geo[3],rh:S.geo[4],R:S.geo[5]}:null,lum:S.lum?S.lum.map(l=>[L+l[0],T+l[1],l[2],l[3],l[4]]):null,warm:P.warm,acc:P.acc}}return null}
  /* balonlardan kopan madde deliğe düştü: disk bir an parlar (bubfx.js) */
  function feed(k=.04){toW('feed',k);for(const S of H)if(!S.thumb&&(S.n==='karadelik'||S.n==='kuasar'))S.fl=Math.max(S.fl||0,Math.min(.7,(S.fl||0)+k))}
  const locked=()=>{if(HD.on)return true;if(W&&!W.dead&&W.m&&W.I?.he>.01)return true;for(const S of H)if(!S.thumb&&S.he>.01)return true;return false};
  /* ── AYRI İŞ PARÇACIĞI (2026-12-22, kullanıcı: “telefonda deli kasıyor”) ── Ana sahne lookfx-worker.js içinde çizilir (önce telefon, 2026-12-25'ten beri bilgisayarda da) (OffscreenCanvas):
     yazma, dokunma, kaydırma ve balonlar sahnenin çizilmesini BEKLEMEZ. Sahne kodu aynı (işçi bu dosyayı yükler). Küçük önizlemeler burada kalır.
     Tarayıcı desteklemiyorsa ya da işçi hata verirse (`wkFail`) kendiliğinden eski yola döner. Kapatmak: adreste ?nowk. Yeni dışa açık işlev eklersen toW ile işçiye de ilet. */
  const SRC=typeof document!=='undefined'&&document.currentScript?.src||'',WKOK=!self.__LFX_WK&&!!SRC&&/^https?:/.test(SRC)&&typeof Worker!=='undefined'&&!!self.HTMLCanvasElement?.prototype.transferControlToOffscreen&&!/[?&]nowk/.test(location.search);
  const rc=cv=>{const r=cv.getBoundingClientRect();return{left:r.left,top:r.top,width:r.width,height:r.height}};let WID=0;
  function wkBoot(){W={w:null,ok:0,dead:0,m:null,I:null,vis:1,foc:null,ro:null};const w=W.w=new Worker(SRC.replace(/lookfx\.js/,'lookfx-worker.js'));
    w.onmessage=e=>{const d=e.data;if(W.dead)return;if(d.bad){wkFail(d.bad);return}if(d.ok){W.ok=1;clearTimeout(W.t);w.postMessage({t:'lis',v:LS.size});if(PO)toW('pal',PO);if(W.foc)toW('focus',W.foc);w.postMessage({t:'obs',a:OB});wkAttach();return}if(d.kad){kadSak(...d.kad);return}W.nf=d.nf;W.q=d.q;
      if(!W.m||d.I&&d.I.n!==W.m.n)return;W.I=d.I;for(const v of d.ev)for(const f of LS)try{f(...v)}catch{}};
    w.onerror=e=>{e.preventDefault?.();wkFail(e.message)};W.t=setTimeout(()=>{if(!W.ok)wkFail('süre doldu')},8000);
    w.postMessage({t:'boot',src:SRC,low:LOWDEV,dpr:devicePixelRatio||1,iw:innerWidth,ih:innerHeight,still:still(),pal:PO});
    W.ro=new ResizeObserver(wkRect);addEventListener('resize',wkRect);document.addEventListener('visibilitychange',()=>{if(!W.dead)w.postMessage({t:'vis',h:document.hidden})});
    addEventListener('pointermove',e=>{if(W.dead||!W.m?.o.mx||e.timeStamp-(W.pt||0)<(LOWDEV?30:7))return;W.pt=e.timeStamp;w.postMessage({t:'ptr',x:e.clientX,y:e.clientY})},{passive:true})}
  function wkRect(){const m=W.m;if(!m||W.dead)return;const r=rc(m.cv);W.vis=r.width&&r.height?1:0;if(W.ok)W.w.postMessage({t:'rect',rect:r,iw:innerWidth,ih:innerHeight,dpr:devicePixelRatio||1})}
  function wkAttach(){const m=W.m;if(!m||!W.ok||m.on)return;m.on=1;W.I=null;const msg={t:'mount',id:m.cv._wid,n:m.n,o:m.o,rect:rc(m.cv),kad:kadOku(m.n)};if(!m.cv._wid){msg.id=m.cv._wid=++WID;msg.cv=m.cv.transferControlToOffscreen();W.w.postMessage(msg,[msg.cv])}else W.w.postMessage(msg)}
  /* işçi çalışmadı: aktarılmış tuval geri alınamaz → yerine temizi konur, sahne burada çizilir */
  function wkFail(why){if(!W||W.dead)return;W.dead=1;clearTimeout(W.t);console.info('lookfx: ayrı iş parçacığı kullanılamadı ('+why+')');try{W.w.terminate()}catch{}W.ro?.disconnect();const m=W.m;W.m=null;if(!m||!m.cv.isConnected)return;let cv=m.cv;if(cv._wid){cv=cv.cloneNode(false);m.cv.replaceWith(cv)}m.loc=mountL(cv,m.n,m.o)}
  function mountW(cv,n,o){if(!W)wkBoot();const m={cv,n,o:{sp:o.sp??1,dn:o.dn??1,bl:o.bl||0,mx:o.mx!==false},on:0,loc:null};W.m=m;W.I=null;W.ro.disconnect();W.ro.observe(cv);wkAttach();
    return{stop(){if(m.loc)return m.loc.stop();if(W.m===m){W.m=null;W.I=null;W.ro.disconnect()}if(m.on&&W.ok&&!W.dead)W.w.postMessage({t:'stop',id:cv.isConnected?0:cv._wid})},
      set(x){Object.assign(m.o,x);if(m.loc)m.loc.set(x);else if(m.on)W.w.postMessage({t:'set',o:m.o})}}}
  return{_after:f=>{AF=f},_ptr:(x,y)=>{M.x=x;M.y=y;M.t=performance.now()},low:LOWDEV,_w:()=>W&&!W.dead&&!!W.ok,mount,burst,beat,level,hold,holdMove,release,holding:()=>!!HD.on,obs:setObs,focus,pal,has:n=>!!SC[n],op:n=>SC[n]?.op??1,kick,_kad:(l,f)=>{kadet(l);if(f)KADF=f},zor:()=>{if(W&&!W.dead&&W.m)toW('zor');else zor()},_n:()=>W&&!W.dead&&W.m?W.nf||0:Q.say,_q:()=>W&&!W.dead&&W.m?W.q:[Q.l,Q.d,Q.ft],info,feed,locked,on:f=>{const l=()=>{if(W&&W.ok&&!W.dead)W.w.postMessage({t:'lis',v:LS.size})};LS.add(f);l();return()=>{LS.delete(f);l()}}}})();
window.LookFX=LookFX;
/* Sayfanın kendi kareleri gecikiyor mu? (bilgisayar) 2,5 sn'de bir 14 kare bak; arka arkaya iki kez her üç kareden biri kaçıyorsa sahne bir kademe iner. Sürekli kare istemek bedava değil → yoklama kısa. */
if(typeof document!=='undefined'&&document.getElementById&&!self.__LFX_WK&&!LookFX.low){let R=99,k=0,no=0,son=0,G=[];
  const bir=t=>{if(document.hidden)return;if(son)G.push(t-son);son=t;if(G.length<14)return void requestAnimationFrame(bir);const s=[...G].sort((a,b)=>a-b);R=Math.min(R,Math.max(3.5,s[2]));const h=Math.max(16.7,R)*1.5,gec=G.filter(x=>x>h).length;k=gec>=5&&s[13]<250?k+1:0;if(k>=2){k=0;LookFX.zor()}};
  setInterval(()=>{if(!document.hidden&&document.querySelector('#lkbg.a-fx')){G=[];son=0;requestAnimationFrame(bir)}},2500)}
