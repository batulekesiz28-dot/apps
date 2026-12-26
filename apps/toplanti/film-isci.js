/* 🎬 Gecenin filmi — çekim ve kurgu işçisi (ek 163). Hepsi bu cihazda; hiçbir kare ve ses dışarı çıkmaz.
   ÇEKİM: ekran ve yüzler sabit yerli tek “kontak” karesine (1600×1080) çizilir, sürekli kodlanır ama yalnız son HAL saniye bellekte durur. Ses aynı süre ham PCM.
     Ana sayfa “an” deyince o aralık halkadan kopyalanır. Kutular ayrı ayrı durduğu için kurgu sonradan özgürce yeniden dizer.
   KURGU ({t:'film'}): anlar çözülür, 1280×720 yeniden çizilir (gülenin kartı büyür), sona ağır çekim ve ödüller gelir, kendi MP4 yazıcımızla tek dosya olur.
   Zaman: ms, performance.timeOrigin'e göre (ana sayfayla aynı saat). Kareler WebCodecs + MediaStreamTrackProcessor'dan; sekme arkadayken de çalışır. */
const AW=1600,AH=1080,HAL=26e3,SR=48e3,simdi=()=>performance.timeOrigin+performance.now(),de=(m,t)=>postMessage(m,t||[]),bekle=ms=>new Promise(r=>setTimeout(r,ms));
let son='';const hata=e=>{const m=String(e&&e.message||e);if(m!==son){son=m;de({t:'hata',m})}};
/* ── kaynaklar: her birinin yalnız son karesi durur ── */
const KY=new Map(),AV=new Map();let DZ={ekr:null,kis:[],dur:true};
async function kaynak(k,r){kapat(k);const R=r.getReader(),o={f:null,R};KY.set(k,o);try{for(;;){const{done,value:f}=await R.read();if(done)break;if(KY.get(k)!==o){f.close();break}o.f?.close();o.f=f}}catch(e){console.warn('film kaynağı',e)}o.f?.close();o.f=null;if(KY.get(k)===o)KY.delete(k)}
function kapat(k){const o=KY.get(k);if(!o)return;KY.delete(k);o.R.cancel().catch(()=>{});o.f?.close();o.f=null}
/* ── kontak karesinde yerler: ekran varsa solda 1280×720, yüzler altta (kalabalıkta sağda da) ── */
function yerler(n,ek){const o=[];if(ek){if(n<=4){const w=[640,640,640,528,400][n],h=[360,360,360,296,224][n];for(let i=0;i<n;i++)o.push([i*(w+(n===3?8:0)),720,w,h])}
    else for(let i=0;i<Math.min(n,12);i++)o.push(i<8?[i%4*320,720+(i>>2)*180,320,180]:[1280,(i-8)*180,320,180]);return o}
  const c=Math.ceil(Math.sqrt(n)),r=Math.ceil(n/c),w=Math.floor(AW/c/2)*2,h=Math.min(Math.floor(AH/r/2)*2,Math.floor(w*9/32)*2);for(let i=0;i<n;i++)o.push([i%c*w,(i/c|0)*h,w,h]);return o}
let cv=null,x=null,Y=null,yk='';
const kap=(c,f,fw,fh,X,Yy,w,h)=>{const s=Math.max(w/fw,h/fh),a=w/s,b=h/s;c.drawImage(f,(fw-a)/2,(fh-b)/2,a,b,X,Yy,w,h)};
function yuz(c,k,X,Yy,w,h){const a=AV.get(k);c.fillStyle='#1C1E28';c.fillRect(X,Yy,w,h);if(!a)return;const r=Math.min(w,h)*.31;c.save();c.beginPath();c.arc(X+w/2,Yy+h/2,r,0,7);c.clip();c.drawImage(a,X+w/2-r,Yy+h/2-r,r*2,r*2);c.restore()}
function ciz(){const ef=DZ.ekr&&KY.get(DZ.ekr)?.f,ks=DZ.kis.slice(0,12),p=yerler(ks.length,!!ef);let e=null;if(ef){const s=Math.min(1280/ef.displayWidth,720/ef.displayHeight),w=Math.round(ef.displayWidth*s/2)*2,h=Math.round(ef.displayHeight*s/2)*2;e=[(1280-w)/2|0,(720-h)/2|0,w,h]}
  const v=ks.map(q=>!!(q.k&&KY.get(q.k)?.f)),k=JSON.stringify([e,ks.map(q=>q.id),v]);if(k!==yk){yk=k;Y={e,k:Object.fromEntries(ks.map((q,i)=>[q.id,p[i]])),v:Object.fromEntries(ks.map((q,i)=>[q.id,v[i]]))};x.fillStyle='#0B0C10';x.fillRect(0,0,AW,AH)}
  if(e)x.drawImage(ef,...e);ks.forEach((q,i)=>{const f=q.k&&KY.get(q.k)?.f;if(f)kap(x,f,f.displayWidth,f.displayHeight,...p[i]);else yuz(x,q.id,...p[i])})}
/* ── kodlayıcı ve halka ── */
const KOD=['avc1.640028','avc1.4d0028','avc1.42e028','vp09.00.40.08','vp8'];
async function sec(w,h,br,ek){for(const codec of KOD){const c={codec,width:w,height:h,bitrate:br,framerate:30,...ek,...(/^avc/.test(codec)?{avc:{format:'avc'}}:{})};try{if((await VideoEncoder.isConfigSupported(c)).supported)return c}catch{}}throw Error('Bu tarayıcı video kodlayamıyor')}
let E=null,EC=null,DS=null,H=[],n=0,atla=0,adim=1,deneme=0,st=0;
function kodKur(){E=new VideoEncoder({output:(c,m)=>{if(m?.decoderConfig)DS=m.decoderConfig;const d=new Uint8Array(c.byteLength);c.copyTo(d);const t=c.timestamp/1e3;H.push({t,key:c.type==='key',d,ds:DS,y:YR.get(c.timestamp)});YR.delete(c.timestamp);
    if(H.length%30===0){const s=t-HAL;let i=0;for(let j=1;j<H.length&&H[j].t<=s;j++)if(H[j].key)i=j;if(i)H.splice(0,i)}},error:e=>{console.warn('film kodlayıcı',e);E=null;if(deneme++<3)setTimeout(kodKur,500);else hata(e)}});E.configure(EC);n=0}
const YR=new Map();
function tik(){if(DZ.dur||!E||E.state!=='configured')return;/* makine yetişemiyorsa (oyun) kare atlanır: önce oyun */if(E.encodeQueueSize>2){if(++atla>20){atla=0;adim=Math.min(3,adim+1)}return}if(st++%adim)return;
  try{ciz();const t=Math.round(simdi()*1e3);YR.set(t,Y);const f=new VideoFrame(cv,{timestamp:t,alpha:'discard'});E.encode(f,{keyFrame:n%Math.round(30/adim)===0});f.close();n++}catch(e){hata(e)}}
/* ── ses halkası: 16 bit stereo ── */
let S=[],bek=0;
async function sesAl(r){const R=r.getReader();for(;;){const{done,value:a}=await R.read();if(done)break;try{const N=a.numberOfFrames,C=a.numberOfChannels,L=new Float32Array(N),Rr=C>1?new Float32Array(N):L;a.copyTo(L,{planeIndex:0,format:'f32-planar'});if(C>1)a.copyTo(Rr,{planeIndex:1,format:'f32-planar'});
      const v=simdi()-N/a.sampleRate*1e3;if(!bek||Math.abs(v-bek)>150)bek=v;else bek+=(v-bek)*.01;const d=new Int16Array(N*2);for(let i=0;i<N;i++){d[i*2]=Math.max(-1,Math.min(1,L[i]))*32767;d[i*2+1]=Math.max(-1,Math.min(1,Rr[i]))*32767}
      if(!DZ.dur){S.push({t:bek,n:N,d});if(S.length>400&&S[200].t<bek-HAL-2e3)S.splice(0,200)}bek+=N/SR*1e3}catch(e){hata(e)}finally{a.close()}}}
/* ── anlar ── */
const AN=new Map();
function an(id,t0,t1){let i=-1;for(let j=0;j<H.length;j++)if(H[j].key&&(i<0||H[j].t<=t0))i=j;const v=i<0?[]:H.slice(i).filter(c=>c.t<=t1);if(v.length<20)return de({t:'an',id,ok:false});const b=v[0].t,s=v[v.length-1].t,N=Math.ceil((s-b)/1e3*SR),a=new Int16Array(N*2);
  for(const p of S){let o=Math.round((p.t-b)/1e3*SR),q=0;if(o+p.n<=0||o>=N)continue;if(o<0){q=-o;o=0}const l=Math.min(p.n-q,N-o);a.set(p.d.subarray(q*2,(q+l)*2),o*2)}
  AN.set(id,{v,a,b,s});de({t:'an',id,ok:true,b,s})}

/* ══ KURGU ══ */
const FPS=30,ORN=SR/FPS;
/* sırayla ilerleyen çözücü: al(t) → o ana ait kare */
function oynat(k){const q=[],y=new Map(k.v.map(c=>[Math.round(c.t*1e3),c.y]));let i=0,bit=false,uy=null,er=null,ds=null,D=null;const uyan=()=>{uy?.();uy=null};
  D=new VideoDecoder({output:f=>{q.push(f);uyan()},error:e=>{er=e;uyan()}});
  return{async al(t){for(;;){if(er)throw er;while(q.length>1&&q[1].timestamp/1e3<=t)q.shift().close();if(q.length>1||q.length&&bit)return{f:q[0],y:y.get(q[0].timestamp)};if(bit)throw Error('an boş');
        if(i<k.v.length&&D.decodeQueueSize<4&&q.length<3){const c=k.v[i];if(c.ds!==ds){if(ds&&D.state==='configured')await D.flush();ds=c.ds;D.configure({...ds,optimizeForLatency:true})}i++;D.decode(new EncodedVideoChunk({type:c.key?'key':'delta',timestamp:Math.round(c.t*1e3),data:c.d}));if(i===k.v.length)D.flush().then(()=>{bit=true;uyan()},()=>{});if(D.decodeQueueSize<3)continue}
        await new Promise(r=>{uy=r;setTimeout(r,60)})}},
    kapat(){q.forEach(f=>f.close());q.length=0;try{D.close()}catch{}}}}
const yum=t=>t<=0?0:t>=1?1:t*t*(3-2*t),yay=t=>t<=0?0:t>=1?1:1+Math.pow(2,-9*t)*Math.sin((t*7-.75)*2.094)*-1,ara=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
async function film(p){const W=1280,HH=720,c=new OffscreenCanvas(W,HH),g=c.getContext('2d',{alpha:false}),kc=new OffscreenCanvas(48,27),kg=kc.getContext('2d',{alpha:false});g.imageSmoothingQuality='high';kg.imageSmoothingQuality='high';
  const cik=[];let cds=null,er=null,no=0;const top=p.klip.reduce((a,k)=>a+(k.s-k.b)/1e3,0)+(p.son?6.4:0)+6,ec=await sec(W,HH,p.br,{latencyMode:'quality',bitrateMode:'variable'}),en=new VideoEncoder({output:(k,m)=>{if(m?.decoderConfig)cds=m.decoderConfig;const d=new Uint8Array(k.byteLength);k.copyTo(d);cik.push({d,key:k.type==='key',t:k.timestamp})},error:e=>er=e});en.configure(ec);
  const kare=async()=>{if(er)throw er;const f=new VideoFrame(c,{timestamp:Math.round(no*1e6/FPS),duration:Math.round(1e6/FPS),alpha:'discard'});en.encode(f,{keyFrame:no%60===0});f.close();no++;while(en.encodeQueueSize>5&&!er)await bekle(4);if(no%15===0)de({t:'yol',p:Math.min(.97,no/FPS/top)})};
  const SL=[],SG=[];const sesEk=(l,r)=>{SL.push(l);SG.push(r)};
  /* bir anın sesi: hız 1 ya da .5; başı sonu yumuşak, seviyesi anlar arasında eşit */
  const ses=(k,b,kn,hiz=1,v=1)=>{const N=Math.round(kn*ORN),l=new Float32Array(N),r=new Float32Array(N),o=(b-k.b)/1e3*SR,M=k.a.length/2-1;let e=0;const by=Math.floor(SR*.4);for(let i=0;i<M;i+=by){let t=0;for(let j=i;j<Math.min(M,i+by);j+=4)t+=(k.a[j*2]/32768)**2;e=Math.max(e,Math.sqrt(t/(by/4)))}
    const kz=v*Math.min(4,Math.max(.5,.19/Math.max(e,.02)));for(let i=0;i<N;i++){const q=o+i*hiz,j=Math.floor(q),f=q-j;if(j<0||j>=M)continue;const z=kz*Math.min(1,i/2400,(N-i)/7200)/32768;l[i]=(k.a[j*2]*(1-f)+k.a[j*2+2]*f)*z;r[i]=(k.a[j*2+1]*(1-f)+k.a[j*2+3]*f)*z}return[l,r]};
  const vur=(l,r,o=0,v=.5)=>{let f=0;for(let i=0;i<SR*1.1&&o+i<l.length;i++){const t=i/SR;f+=2*Math.PI*(42+70*Math.exp(-t*14))/SR;const s=Math.sin(f)*Math.exp(-t*4.2)*v*Math.min(1,i/90);l[o+i]+=s;r[o+i]+=s}};
  const kutu=(X,Yy,w,h,r)=>{g.beginPath();g.roundRect(X,Yy,w,h,r)};
  const bul=(f,s,ka)=>{if(f){kg.drawImage(f,...s,0,0,48,27);g.drawImage(kc,-40,-24,W+80,HH+48)}else{g.fillStyle='#0B0C12';g.fillRect(0,0,W,HH)}g.fillStyle=`rgba(8,9,14,${ka})`;g.fillRect(0,0,W,HH)};
  const yaz=(b,X,Yy,a=1,o=1)=>{if(!b||a<=0)return;g.globalAlpha=a;const w=b.width/2*o,h=b.height/2*o;g.drawImage(b,X-w/2,Yy-h/2,w,h);g.globalAlpha=1};
  /* kart: yüz (kutunun ortası), gülerken büyür ve kenarı ısınır */
  const kart=(f,s,X,Yy,w,h,q,sol=0)=>{const r=Math.min(w,h)*.13;g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=26;g.shadowOffsetY=8;g.fillStyle='#16171E';kutu(X,Yy,w,h,r);g.fill();g.restore();g.save();kutu(X,Yy,w,h,r);g.clip();const z=Math.max(w/s[2],h/s[3]),a=w/z,b=h/z;g.drawImage(f,s[0]+(s[2]-a)/2,s[1]+(s[3]-b)/2,a,b,X,Yy,w,h);if(sol>.01){g.fillStyle=`rgba(8,9,14,${sol})`;g.fillRect(X,Yy,w,h)}g.restore();
    if(q>.03){g.strokeStyle=`rgba(255,200,97,${Math.min(1,q*1.3)})`;g.lineWidth=2+q*4;kutu(X,Yy,w,h,r);g.stroke()}};
  const G=new Map();
  /* sahne: ekran ortada, yüzler altında; ekran yoksa yüzler ızgarada */
  function sahne(f,y,e,it){const ids=Object.keys(y.k),N=ids.length;let mx=0;for(const i of ids){const v=(G.get(i)||0),h=Math.min(1,e[i]||0);G.set(i,v+(h-v)*(h>v?.22:.07));mx=Math.max(mx,G.get(i))}
    g.save();const z=1+.045*it;g.translate(W/2,HH/2);g.scale(z,z);g.translate(-W/2,-HH/2);const sr=[...ids].sort((a,b)=>G.get(a)-G.get(b));
    if(y.e){bul(f,y.e,.5);const s=N?Math.min(190,(W-90-(N-1)*16)/N/1.22):0,kw=s*1.22,alt=N?s*.42+20:26,o=Math.min((W-96)/y.e[2],(HH-26-alt)/y.e[3]),ew=y.e[2]*o,eh=y.e[3]*o,ex=(W-ew)/2,ey=26+(HH-26-alt-eh)/2;
      g.save();g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=40;g.fillStyle='#000';kutu(ex,ey,ew,eh,18);g.fill();g.restore();g.save();kutu(ex,ey,ew,eh,18);g.clip();g.drawImage(f,...y.e,ex,ey,ew,eh);g.restore();
      const tw=N*kw+(N-1)*16;for(const i of sr){const j=ids.indexOf(i),q=G.get(i),b=1+.42*q,w=kw*b,h=s*b,cx=(W-tw)/2+j*(kw+16)+kw/2,X=Math.max(20,Math.min(W-20-w,cx-w/2));kart(f,y.k[i],X,HH-24-h,w,h,q)}}
    else{bul(N?f:null,y.k[ids[0]],.62);const C=N<4?N:N<5?2:N<10?3:4,R=Math.ceil(N/C),gp=16,cw=(W-56-(C-1)*gp)/C,ch=Math.min((HH-56-(R-1)*gp)/R,cw*(N===2?1.06:N===3?1.35:.75)),oy=(HH-(R*ch+(R-1)*gp))/2;
      for(const i of sr){const j=ids.indexOf(i),r=j/C|0,sat=Math.min(C,N-r*C),q=G.get(i),b=1+(N>1?.09:.02)*q,cx=(W-(sat*cw+(sat-1)*gp))/2+(j%C)*(cw+gp)+cw/2,cy=oy+r*(ch+gp)+ch/2;kart(f,y.k[i],cx-cw*b/2,cy-ch*b/2,cw*b,ch*b,N>1?q:0,.28*Math.max(0,mx-q)*(N>1?1:0))}}
    g.restore()}
  /* sesin en sakin yerinden kes: kelimenin ortasından başlamasın */
  const sakin=(k,t,r)=>{const w=Math.floor(SR*.12);let bi=t,bv=1e9;for(let u=Math.max(k.b,t-r);u<=Math.min(k.s-120,t+r);u+=60){const o=Math.floor((u-k.b)/1e3*SR);let s=0;for(let j=o;j<o+w&&j*2<k.a.length;j+=3)s+=Math.abs(k.a[j*2]);s*=1+Math.abs(u-t)/r*.35;if(s<bv){bv=s;bi=u}}return bi+60};
  const e0=(e,t)=>{const o={};for(const i in e){let v=0;for(const[u,w]of e[i])if(Math.abs(u-t)<650)v=Math.max(v,w*(1-Math.max(0,Math.abs(u-t)-250)/400));o[i]=v}return o};
  const donuk=async(k,t)=>{const o=oynat(k);try{const{f,y}=await o.al(Math.max(k.v[0].t,Math.min(t,k.v[k.v.length-1].t)));return{f:await createImageBitmap(f),y}}finally{o.kapat()}};
  const an1=async(m,sn)=>{const k=AN.get(m.id);let b=sakin(k,Math.max(k.v[0].t,m.b),800),s=Math.min(k.s,sakin(k,m.s,500));if(s-b<2500){b=Math.max(k.v[0].t,m.b);s=Math.min(k.s,m.s)}const N=Math.max(30,Math.floor((s-b)/1e3*FPS)),o=oynat(k);G.clear();sesEk(...ses(k,b,N));
    try{for(let i=0;i<N;i++){const t=b+i*1e3/FPS,{f,y}=await o.al(t);sahne(f,y,e0(m.e,t),Math.exp(-(((t-m.tepe)/1100)**2)));yaz(p.saat[m.id],22+p.saat[m.id].width/4,40,Math.min(ara(i,4,12),1-ara(i,60,72))*.95);const ka=Math.max(1-ara(i,0,6),ara(i,N-7,N-1)*.999);if(ka>0){g.fillStyle=`rgba(5,6,9,${ka})`;g.fillRect(0,0,W,HH)}await kare()}}finally{o.kapat()}};

  const bas=p.son||p.klip[p.klip.length-1],bk=AN.get(bas.id),bd=await donuk(bk,bas.tepe),yz=y=>Object.keys(y.k);
  /* ── açılış: donmuş yüzler tek tek gelir, arkada o anın kahkahası ── */
  {const N=78,ids=yz(bd.y).slice(0,7),n1=ids.length,s=Math.min(200,(W-160-(n1-1)*18)/Math.max(1,n1)),[l,r]=ses(bk,Math.max(bk.b,bas.tepe-1100),N,1,.45);vur(l,r,0,.5);sesEk(l,r);
    for(let i=0;i<N;i++){const t=i/FPS;bul(bd.f,bd.y.e||bd.y.k[ids[0]]||[0,0,AW,AH],.66);yaz(p.yazi.bas,W/2,HH/2+96+(1-yum(t/.5))*16,yum(t/.4),1+.02*t);yaz(p.yazi.tarih,W/2,HH/2+168,yum((t-.25)/.4));
      ids.forEach((k,j)=>{const a=yay(ara(t,.12+j*.1,.72+j*.1));if(a<=0)return;const w=s*a,cx=W/2+(j-(n1-1)/2)*(s+18);kart(bd.f,bd.y.k[k],cx-w/2,HH/2-92-w/2,w,w,0)});const ka=Math.max(1-t/.15,ara(i,N-7,N-1)*.999);if(ka>0){g.fillStyle=`rgba(5,6,9,${ka})`;g.fillRect(0,0,W,HH)}await kare()}}
  for(const m of p.klip)await an1(m);
  /* ── gecenin anı: kart, an, ağır çekim tekrar ── */
  if(p.son){const m=p.son,N=42,l=new Float32Array(N*ORN),r=new Float32Array(N*ORN);vur(l,r,0,.55);sesEk(l,r);for(let i=0;i<N;i++){const t=i/FPS;bul(bd.f,bd.y.e||Object.values(bd.y.k)[0]||[0,0,AW,AH],.72);yaz(p.yazi.enIyi,W/2,HH/2,yum(t/.25)*(1-ara(i,N-6,N-1)),.94+.06*yay(ara(t,0,.6)));await kare()}
    await an1(m);
    {const k=bk,B=Math.max(k.v[0].t,m.tepe-950),S1=Math.min(k.s,B+1900),R=Math.floor((S1-B)/1e3*FPS*2),o=oynat(k);G.clear();sesEk(...ses(k,B,R,.5,.85));try{for(let i=0;i<R;i++){const t=B+i*500/FPS,{f,y}=await o.al(t);if(y.v[m.en]&&y.k[m.en]){const s=y.k[m.en],z=Math.max(W/s[2],HH/s[3])*(1.02+.12*i/R),a=W/z,b=HH/z;g.drawImage(f,s[0]+(s[2]-a)/2,s[1]+(s[3]-b)*.42,a,b,0,0,W,HH)}else sahne(f,y,e0(m.e,t),1);
          yaz(p.yazi.tekrar,34+p.yazi.tekrar.width/4,HH-54,yum(i/10)*.95);const ka=Math.max(1-ara(i,0,5),ara(i,R-10,R-1)*.999);if(ka>0){g.fillStyle=`rgba(5,6,9,${ka})`;g.fillRect(0,0,W,HH)}await kare()}}finally{o.kapat()}}}
  /* ── kapanış: ödüller ── */
  {const O=[];for(const o of p.odul){const k=AN.get(o.klip);let d=null;try{d=k&&await donuk(k,o.t)}catch{}O.push({...o,d:d&&d.y.k[o.id]?d:null})}const N=O.length?108:54,l=new Float32Array(N*ORN),r=new Float32Array(N*ORN);vur(l,r,0,.35);sesEk(l,r);
    for(let i=0;i<N;i++){const t=i/FPS;bul(bd.f,bd.y.e||Object.values(bd.y.k)[0]||[0,0,AW,AH],.8);const sa=O.length;O.forEach((o,j)=>{const a=yay(ara(t,.1+j*.3,.75+j*.3)),cx=W/2+(j-(sa-1)/2)*400,s=230;if(a<=0)return;if(o.d)kart(o.d.f,o.d.y.k[o.id],cx-s*a/2,HH/2-70-s*a/2,s*a,s*a,.0);yaz(o.y,cx,HH/2+112,yum(ara(t,.3+j*.3,.7+j*.3)))});if(!sa)yaz(p.yazi.bas,W/2,HH/2,yum(t/.3));
      const ka=Math.max(1-ara(i,0,6),ara(i,N-14,N-1)*.999);if(ka>0){g.fillStyle=`rgba(5,6,9,${ka})`;g.fillRect(0,0,W,HH)}await kare()}O.forEach(o=>o.d?.f.close())}
  bd.f.close();await en.flush();if(er)throw er;en.close();
  /* ── ses kodla ── */
  const sa=[],AC=[];for(const codec of['mp4a.40.2','opus'])try{const cf={codec,sampleRate:SR,numberOfChannels:2,bitrate:128e3};if((await AudioEncoder.isConfigSupported(cf)).supported)AC.push(cf)}catch{}if(!AC.length)throw Error('Bu tarayıcı ses kodlayamıyor');
  let ads=null;const ae=new AudioEncoder({output:(k,m)=>{if(m?.decoderConfig)ads=m.decoderConfig;const d=new Uint8Array(k.byteLength);k.copyTo(d);sa.push({d,n:Math.round((k.duration||(AC[0].codec==='opus'?2e4:1024/SR*1e6))*SR/1e6)})},error:e=>er=e});ae.configure(AC[0]);let ts=0;const sik=v=>{const a=Math.abs(v);return a<.7?v:Math.sign(v)*(.7+.28*Math.tanh((a-.7)/.28))};
  for(let s=0;s<SL.length;s++){const l=SL[s],r=SG[s];for(let o=0;o<l.length;o+=4800){const N=Math.min(4800,l.length-o),d=new Float32Array(N*2);for(let i=0;i<N;i++){d[i]=sik(l[o+i]);d[N+i]=sik(r[o+i])}const a=new AudioData({format:'f32-planar',sampleRate:SR,numberOfFrames:N,numberOfChannels:2,timestamp:Math.round(ts/SR*1e6),data:d});ae.encode(a);a.close();ts+=N}while(ae.encodeQueueSize>40)await bekle(4)}
  await ae.flush();if(er)throw er;ae.close();
  const b=mp4({w:W,h:HH,fps:FPS,v:cik,vd:cds,a:sa,ad:{...ads,codec:AC[0].codec}});de({t:'film',b,sn:no/FPS,kod:ec.codec+'+'+AC[0].codec})}

/* ── MP4 yazıcı: başlık önde (indirirken de oynar), görüntü ve ses birer saniyelik dilimlerle iç içe ── */
function mp4({w,h,fps,v,vd,a,ad}){const U=new TextEncoder(),birles=l=>{const n=l.reduce((s,x)=>s+x.length,0),o=new Uint8Array(n);let p=0;for(const x of l){o.set(x,p);p+=x.length}return o};
  const u8=(...x)=>new Uint8Array(x),u16=(...x)=>birles(x.map(n=>u8(n>>8&255,n&255))),u32=(...x)=>birles(x.map(n=>u8(n>>>24,n>>>16&255,n>>>8&255,n&255))),kt=(ad,...i)=>{const c=birles(i);return birles([u32(c.length+8),U.encode(ad),c])},tk=(ad,vr,fl,...i)=>kt(ad,u32(vr<<24|fl),...i);
  const VT=fps*1000,vs=v.length*1000,as=a.reduce((s,x)=>s+x.n,0),MT=1000,ms=Math.round(Math.max(v.length/fps,as/SR)*MT),mat=u32(65536,0,0,0,65536,0,0,0,1073741824);
  /* dilimler */const D=[];{let i=0,j=0,ta=0;while(i<v.length||j<a.length){const vi=i;i=Math.min(v.length,i+fps);D.push(['v',v.slice(vi,i)]);const aj=j,he=i>=v.length?1e15:i/fps*SR;while(j<a.length&&ta<he)ta+=a[j++].n;if(j>aj)D.push(['a',a.slice(aj,j)])}}
  const rl=l=>{const o=[];l.forEach((n,i)=>{const s=o[o.length-1];if(!s||s[1]!==n)o.push([i+1,n])});return tk('stsc',0,0,u32(o.length),...o.map(([i,n])=>u32(i,n,1)))},run=l=>{const o=[];for(const n of l){const s=o[o.length-1];if(s&&s[1]===n)s[0]++;else o.push([1,n])}return tk('stts',0,0,u32(o.length),...o.map(x=>u32(...x)))};
  const ds=vd.description?new Uint8Array(vd.description.buffer||vd.description):null,vp9=/^vp09/.test(vd.codec),vk=ds&&/^avc/.test(vd.codec)?['avc1',kt('avcC',ds)]:[vp9?'vp09':'vp08',tk('vpcC',1,0,u8(0,40,8<<4|1<<1,1,1,1),u16(0))];
  const vse=kt(vk[0],u8(0,0,0,0,0,0),u16(1),u32(0,0,0,0),u16(w,h),u32(0x480000,0x480000,0),u16(1),new Uint8Array(32),u16(24,0xffff),vk[1],kt('colr',U.encode('nclx'),u16(1,1,1),u8(0)));
  const ax=ad.description?new Uint8Array(ad.description.buffer||ad.description):null,op=ad.codec==='opus',tn=(t,b)=>birles([u8(t,0x80,0x80,0x80,b.length),b]),pre=op&&ax&&ax.length>=12?ax[10]|ax[11]<<8:312;
  const ase=kt(op?'Opus':'mp4a',u8(0,0,0,0,0,0),u16(1),u32(0,0),u16(2,16,0,0),u32(SR*65536),op?kt('dOps',u8(0,2),u16(pre),u32(SR),u16(0),u8(0)):tk('esds',0,0,tn(3,birles([u16(2),u8(0),tn(4,birles([u8(0x40,0x15,0,0,0),u32(128e3,128e3),tn(5,ax&&ax.length?ax:u8(0x11,0x90))])),tn(6,u8(2))]))));
  /* görüntü sırası değiştiyse (B kare) gösterim zamanı ayrı yazılır */
  const kay=v.map((c,i)=>Math.round(c.t*VT/1e6)-i*1000),ct=kay.some(k=>k)?[(()=>{const o=[];for(const n of kay){const s=o[o.length-1];if(s&&s[1]===n)s[0]++;else o.push([1,n])}return tk('ctts',1,0,u32(o.length),...o.map(([n,k])=>u32(n,k>>>0)))})()]:[];
  const iz=(no,tip,sr,ts,mh,stbl)=>kt('trak',tk('tkhd',0,3,u32(0,0,no,0,Math.round(sr/ts*MT),0,0),u16(0,0,tip==='soun'?256:0,0),mat,u32(tip==='vide'?w*65536:0,tip==='vide'?h*65536:0)),kt('mdia',tk('mdhd',0,0,u32(0,0,ts,sr),u16(0x55c4,0)),tk('hdlr',0,0,u32(0),U.encode(tip),u32(0,0,0),u8(0)),kt('minf',mh,kt('dinf',tk('dref',0,0,u32(1),tk('url ',0,1))),kt('stbl',...stbl))));
  const kur=bs=>{let p=bs;const vo=[],ao=[];for(const[t,l]of D){(t==='v'?vo:ao).push(p);for(const c of l)p+=c.d.length}
    return kt('moov',tk('mvhd',0,0,u32(0,0,MT,ms,65536),u16(256,0),u32(0,0),mat,new Uint8Array(24),u32(3)),
      iz(1,'vide',vs,VT,tk('vmhd',0,1,u16(0,0,0,0)),[tk('stsd',0,0,u32(1),vse),run(v.map(()=>1000)),...ct,tk('stss',0,0,u32(v.filter(c=>c.key).length),...v.flatMap((c,i)=>c.key?[u32(i+1)]:[])),rl(D.filter(d=>d[0]==='v').map(d=>d[1].length)),tk('stsz',0,0,u32(0,v.length),...v.map(c=>u32(c.d.length))),tk('stco',0,0,u32(vo.length),...vo.map(o=>u32(o)))]),
      iz(2,'soun',as,SR,tk('smhd',0,0,u16(0,0)),[tk('stsd',0,0,u32(1),ase),run(a.map(c=>c.n)),rl(D.filter(d=>d[0]==='a').map(d=>d[1].length)),tk('stsz',0,0,u32(0,a.length),...a.map(c=>u32(c.d.length))),tk('stco',0,0,u32(ao.length),...ao.map(o=>u32(o)))]))};
  const ft=kt('ftyp',U.encode('isom'),u32(512),U.encode('isomiso2avc1mp41')),mb=kur(0).length,mo=kur(ft.length+mb+8),n=D.reduce((s,[,l])=>s+l.reduce((q,c)=>q+c.d.length,0),0);
  return new Blob([ft,mo,u32(n+8),U.encode('mdat'),...D.flatMap(([,l])=>l.map(c=>c.d))],{type:'video/mp4'})}

let iv=0;
onmessage=async e=>{const d=e.data;try{
  if(d.t==='kur'){cv=new OffscreenCanvas(AW,AH);x=cv.getContext('2d',{alpha:false});EC=await sec(AW,AH,6e6,{latencyMode:'realtime'});kodKur();iv=setInterval(tik,1000/30);de({t:'hazir',kod:EC.codec})}
  else if(d.t==='duzen'){if(d.dur&&!DZ.dur){H=[];S=[];n=0}DZ=d}
  else if(d.t==='kaynak')kaynak(d.k,d.r);else if(d.t==='kapat')kapat(d.k);
  else if(d.t==='av'){AV.get(d.id)?.close();AV.set(d.id,d.b)}
  else if(d.t==='ses')sesAl(d.r).catch(hata);
  else if(d.t==='an')an(d.id,d.t0,d.t1);else if(d.t==='at')AN.delete(d.id);
  else if(d.t==='temizle'){H=[];S=[];n=0}
  else if(d.t==='olc')de({t:'olc',h:H.length,sn:H.length?(H[H.length-1].t-H[0].t)/1e3:0,bayt:H.reduce((s,c)=>s+c.d.length,0),ses:S.length,adim,an:AN.size,y:Y})
  else if(d.t==='film'){clearInterval(iv);DZ={...DZ,dur:true};for(const k of[...KY.keys()])kapat(k);try{E?.close()}catch{}E=null;H=[];S=[];await film(d.p)}
}catch(h){if(d.t==='film')de({t:'bozuk',m:String(h&&h.message||h)});else hata(h)}};
