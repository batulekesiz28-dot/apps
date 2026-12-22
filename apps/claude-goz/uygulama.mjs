/* Claude Göz — ekran: kamera → MediaPipe yüz/iris noktaları → cekirdek.mjs → nokta. Harita: CLAUDE.md */
import * as C from './cekirdek.mjs?v=1';import{NOKTA,BAS,KONTROL}from'./plan.mjs?v=1';
const CDN='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0',MODEL='https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const $=s=>document.querySelector(s),AD='claude-goz:',get=(k,d)=>{try{return JSON.parse(localStorage.getItem(AD+k))??d}catch{return d}},put=(k,v)=>{try{localStorage.setItem(AD+k,JSON.stringify(v))}catch{}};
const O={cam:'',sakin:1,...get('set',{})},A={st:'bos',hl:null,stream:null,run:0,o:null,m:null,kir:null,suz:null,kay:new C.Kayma(),top:null,z:null,yer:0,fps:30,lt:0,cap:null},video=$('video'),N=window.gozNative?m=>{try{window.gozNative(JSON.stringify(m))}catch{}}:null;
const bek=ms=>new Promise(r=>setTimeout(r,ms)),olcek=()=>[innerWidth,innerHeight];
function ekran(s){A.st=s;for(const k of['bos','yuk','yer','son','can'])$('#s-'+k).hidden=k!==s;$('#kal').hidden=s!=='kal';$('.top').hidden=s==='kal';$('#nokta').hidden=s!=='can';if(s!=='can'&&N)N({t:'yok'});if(s==='bos')$('#hizli').hidden=!get('ayar',null)}
function bos(t){dur();ekran('bos');$('#bosT').textContent=t||'Kameran gözlerini izler. Bir dakikadan kısa süren bir ayardan sonra, baktığın yeri bir nokta takip eder.'}

/* ── kamera: çözünürlük önemli (iris büyüsün), sonra hız ── */
async function kamera(){A.stream?.getTracks().forEach(t=>t.stop());const v={width:{ideal:1920},height:{ideal:1080},frameRate:{ideal:30,min:20},...(O.cam?{deviceId:{exact:O.cam}}:{facingMode:'user'})};let s;for(const c of[v,{...v,frameRate:{ideal:30}},{width:{ideal:1280},height:{ideal:720}}])try{s=await navigator.mediaDevices.getUserMedia({video:c});break}catch(e){if(/NotAllowed|NotFound|NotReadable/.test(e.name))throw e}if(!s)throw new Error('kamera');
  A.stream=s;video.srcObject=s;await video.play();const tr=s.getVideoTracks()[0];tr.addEventListener('ended',()=>A.stream===s&&bos('Kamera kapandı. Yeniden açabilirsin.'));const L=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput'),id=tr.getSettings?.().deviceId;if(L.length)$('#cam').replaceChildren(...L.map((d,i)=>new Option(d.label||'Kamera '+(i+1),d.deviceId,false,d.deviceId===id)))}
async function model(){if(A.hl)return;const M=await import(CDN+'/vision_bundle.mjs'),fs=await M.FilesetResolver.forVisionTasks(CDN+'/wasm'),
  /* iki yüz: MediaPipe tek yüzde noktaları kendi yumuşatır → göz geriden gelir. İkide yumuşatmaz; süzgeç bizde. */mk=d=>M.FaceLandmarker.createFromOptions(fs,{baseOptions:{modelAssetPath:MODEL,delegate:d},runningMode:'VIDEO',numFaces:2,outputFacialTransformationMatrixes:true});try{A.hl=await mk('GPU')}catch{A.hl=await mk('CPU')}}
const HATA={NotAllowedError:'Kamera izni verilmedi. Adres çubuğundaki kamera simgesinden izin ver.',NotFoundError:'Kamera bulunamadı. Bir kamera takıp yeniden dene.',NotReadableError:'Kamerayı başka bir uygulama kullanıyor. Onu kapatıp yeniden dene.'};
async function ac(){ekran('yuk');$('#yukT').textContent='Kamera açılıyor…';try{if(!navigator.mediaDevices?.getUserMedia)throw{name:'NotFoundError'};await kamera();$('#yukT').textContent='Göz tanıma yükleniyor… (ilk seferde 15 MB)';await model();don(++A.run);return true}catch(e){console.warn(e);bos(HATA[e?.name]||(navigator.onLine?'Açılamadı. Sayfayı yenileyip bir daha dene.':'İnternet yok. Göz tanıma ilk seferde internet ister.'));return false}}
function dur(){A.run++;A.stream?.getTracks().forEach(t=>t.stop());A.stream=null;video.srcObject=null;A.o=null;A.top=null}
/* kare akışı: MediaStreamTrackProcessor sekme arkadayken de durmaz (Windows uygulamasında pencere gizliyken nokta sürer) */
async function don(run){if('MediaStreamTrackProcessor'in window){try{const rd=new MediaStreamTrackProcessor({track:A.stream.getVideoTracks()[0],maxBufferSize:1}).readable.getReader();for(;;){const{value:f,done}=await rd.read();if(done||run!==A.run){f?.close();rd.cancel().catch(()=>{});return}try{kare(f,f.displayWidth,f.displayHeight)}catch(e){if(!A.uy){A.uy=1;console.warn(e)}}f.close()}}catch(e){if(run!==A.run)return;console.warn(e)}}
  const f=()=>{if(run!==A.run)return;try{if(video.readyState>1)kare(video,video.videoWidth,video.videoHeight)}catch(e){console.warn(e)}s()},s=()=>video.requestVideoFrameCallback?video.requestVideoFrameCallback(f):requestAnimationFrame(f);s()}
const kc=document.createElement('canvas'),kx=kc.getContext('2d',{willReadFrequently:true});let gri=new Uint8Array(1),lts=0;
function kare(src,W,H){if(A.uyku)return;const t=performance.now();lts=Math.max(lts+1,t);const r=A.hl.detectForVideo(src,lts);let k=-1,b=0;r.faceLandmarks.forEach((l,i)=>{const g=Math.abs(l[454].x-l[234].x);if(g>b){b=g;k=i}});if(k<0||!r.facialTransformationMatrixes?.[k])return isle(null,t);
  const lm=r.faceLandmarks[k].map(p=>({x:p.x*W,y:p.y*H})),q=C.gozKutu(lm,W,H);if(q.w<20||q.h<8)return isle(null,t);if(kc.width<q.w||kc.height<q.h){kc.width=Math.max(kc.width,q.w+40);kc.height=Math.max(kc.height,q.h+20)}kx.drawImage(src,q.x,q.y,q.w,q.h,0,0,q.w,q.h);const d=kx.getImageData(0,0,q.w,q.h).data,n=q.w*q.h;if(gri.length<n)gri=new Uint8Array(n*2);let s=0;for(let i=0,j=0;i<n;i++,j+=4)s+=gri[i]=d[j]*.5+d[j+1]*.4+d[j+2]*.1;A.isik=s/n;
  isle(C.olcu(lm,r.facialTransformationMatrixes[k].data,{...q,d:gri},W,H,A.o),t)}

/* ── her ölçü ── */
function isle(o,t){const dt=t-A.lt;A.lt=t;if(dt<500)A.fps+=(1000/dt-A.fps)*.06;A.o=o;if(A.st==='yer')yer(o);if(A.top)A.top(o,t);if(A.m&&(A.st==='can'||A.st==='kal'))bakis(o,t)}
function bakis(o,t){if(!o){if(t-A.yer>350){A.z=null;$('#nokta').classList.add('yok');N&&N({t:'yok'})}return}A.yer=t;const kp=A.kir.bak(o,t),b=A.m.bak(o),z=kp?A.suz.kirpti(t):A.suz.ver(b.u,b.v,t);if(!z)return;A.hz=z;A.z=A.kay.uygula(z[0],z[1]);if(A.st==='can'){$('#nokta').classList.remove('yok');if(N)N({t:'nokta',u:+A.z[0].toFixed(4),v:+A.z[1].toFixed(4)});if(document.hidden)return;can()}}
function yer(o){const e=$('#yerT'),a=$('.ayna'),b=$('#basla');let m='Yüzünü çerçeveye getir',i=false;if(o){const cm=-o.m[14]*1.4,x=(o.goz.R.A[0]+o.goz.L.A[0])/2/o.W;i=true;m='Hazır';if(A.isik<45)m='Işık az. Yüzüne ışık gelsin, daha isabetli olur';else if(cm>85)m='Biraz yaklaş';else if(cm<38)m='Biraz uzaklaş';else if(Math.abs(x-.5)>.24)m='Ortaya geç';else if(A.fps<14)m='Kamera yavaş. Işığı artır ya da diğer sekmeleri kapat';else a.classList.add('iyi')}if(m!=='Hazır')a.classList.remove('iyi');if(e.textContent!==m)e.textContent=m;b.disabled=!i}

/* ── kalibrasyon ── */
const hd=$('.hd'),hi=$('.hd i'),yon=$('.yon');let hx=.5,hy=.5;
function kos(ms,f){return new Promise(r=>{const t0=performance.now(),k=()=>{const p=Math.min(1,(performance.now()-t0)/ms);f(p);p<1?requestAnimationFrame(k):r()};k()})}
async function git(u,v){const[W,H]=olcek(),a=hx,b=hy;hd.hidden=false;hi.style.setProperty('--k',1);const z=Math.hypot(u-a,v-b)<.01?60:260;await kos(z,p=>{const e=1-(1-p)**3;hd.style.transform=`translate(${(a+(u-a)*e)*W}px,${(b+(v-b)*e)*H}px)`});hx=u;hy=v;A.hedef=[u,v]}
/* hedefte dur: göz yerleşsin (450 ms), sonra yeterli kare toplansın; yüz kaybolursa bekler */
async function topla(p,g,run,fn){A.bas=p.bas;await git(p.u,p.v);const t0=performance.now(),al=[],sure=p.bas?p.ms:p.ms-260,en=p.bas?40:12,yer_=p.bas?250:450;let son=t0,gec=0;
  await new Promise(r=>{A.top=(o,t)=>{if(run!==A.kr){A.top=null;return r()}if(!o){gec+=Math.min(200,t-son);son=t;return}son=t;const e=t-t0-gec;hi.style.setProperty('--k',Math.max(.22,1-.78*Math.min(1,e/sure)).toFixed(3));if(e>yer_)(fn||(o=>al.push({o,u:p.u,v:p.v,g:p.bas?g+(e/1150|0):g,bas:p.bas})))(o,t);if(e>=sure&&(fn||al.length>=en||e>sure*4)){A.top=null;r()}}});if(run!==A.kr)throw 'iptal';return al}
async function yaz(a,b,ms){hd.hidden=true;yon.hidden=false;yon.replaceChildren(a);if(b){const s=document.createElement('small');s.textContent=b;yon.append(s)}await bek(ms);yon.hidden=true}
async function tam(on){if(N){N({t:'tam',on});await bek(on?350:50);return}try{if(on&&!document.fullscreenElement)await document.documentElement.requestFullscreen();if(!on&&document.fullscreenElement)await document.exitFullscreen()}catch{}await bek(on?300:0)}
function ogren(ornek){const[W,H]=olcek();return new Promise((r,x)=>{const w=new Worker('isci.mjs?v=1',{type:'module'});w.onmessage=e=>{w.terminate();e.data.hata?x(e.data.hata):r(e.data)};w.onerror=e=>{w.terminate();x(e.message)};w.postMessage({ornek,oran:H/W})})}
function tak(r){const[W,H]=olcek();A.m=new C.Model(r.m);A.kir=new C.Kirpma(r.k);A.suz=new C.Suzgec(r.s,r.m.oran);A.suz.sakin=+O.sakin;A.kay=new C.Kayma();put('ayar',{m:r.m,k:r.k,s:r.s,W,H,t:Date.now()})}
const med=a=>[...a].sort((x,y)=>x-y)[a.length>>1];
async function kalibre(){const run=A.kr=(A.kr||0)+1;A.m=null;await tam(true);ekran('kal');hx=hy=.5;try{await yaz('Noktaya bak, başını rahat tut',null,1500);const or=[];for(let i=0;i<NOKTA.length;i++)or.push(...await topla(NOKTA[i],i,run));
    await yaz('Şimdi noktaya bakarken başını yavaşça sağa sola çevir','Gözün hep noktada kalsın',2400);or.push(...await topla(BAS[0],'yaw',run));await yaz('Bir de yukarı aşağı',null,1500);or.push(...await topla(BAS[1],'pitch',run));
    hd.hidden=true;yon.hidden=false;yon.textContent='Öğreniyor…';tak(await ogren(or));yon.hidden=true;if(run!==A.kr)return;
    /* sınav: öğrenirken hiç görmediği 5 nokta */await yaz('Son beş nokta, ne kadar tuttuğuna bakalım',null,1500);const h=[];for(let i=0;i<KONTROL.length;i++){const e=[],k=KONTROL[i];or.push(...await(async()=>{const al=[];await topla(k,'k'+i,run,(o)=>{al.push({o,u:k.u,v:k.v,g:'k'+i});if(A.hz)e.push([A.hz[0]-k.u,(A.hz[1]-k.v)*A.m.oran])});return al})());if(e.length)h.push(Math.hypot(med(e.map(q=>q[0])),med(e.map(q=>q[1]))))}
    hd.hidden=true;yon.hidden=false;yon.textContent='Bitiyor…';const gen=A.m.p[14],pay=h.reduce((a,b)=>a+b,0)/Math.max(1,h.length);try{tak(await ogren(or))}catch{}yon.hidden=true;if(run!==A.kr)return;A.sonuc={pay,cm:pay*gen};son(pay,pay*gen)
  }catch(e){A.top=null;if(e!=='iptal'){console.warn(e);await tam(false);ekran('yer');$('#yerT').textContent='Gözlerini yeterince göremedim. Işığı artırıp yeniden dene'}}}
function son(pay,cm){const n=cm<1.6?'Çok iyi oturdu':cm<3?'İyi oturdu':'Biraz kayıyor';$('#sonB').textContent=n;$('#sonT').textContent=`Baktığın yeri ortalama ${cm.toFixed(1).replace('.',',')} cm yanılmayla buluyor.`+(cm<3?'':' Işık yüzüne önden gelsin, gözlükte yansıma olmasın, sonra yeniden ayarla.');ekran('son');$('#devam').focus({preventScroll:true})}
/* kayıtlı ayar: üç noktada küçük düzeltme yeter */
async function hizli(){const a=get('ayar',null);if(!a)return;if(!A.stream&&!await ac())return;ekran('yuk');$('#yukT').textContent='Yüzün aranıyor…';for(let i=0;i<60&&!A.o;i++)await bek(100);if(!A.o){ekran('yer');return}const run=A.kr=(A.kr||0)+1;await tam(true);const s=JSON.parse(JSON.stringify(a));tak(s);ekran('kal');hx=hy=.5;try{const K=[];for(const p of[[.5,.5],[.14,.2],[.86,.8]]){const e=[],k={u:p[0],v:p[1],ms:1250};await topla(k,0,run,()=>A.hz&&e.push([...A.hz]));if(e.length)K.push([med(e.map(q=>q[0])),med(e.map(q=>q[1])),...p])}for(const q of K)A.kay.ekle(...q,3);canli()}catch(e){if(e!=='iptal')console.warn(e)}}

/* ── canlı ── */
$('#can').innerHTML='<i></i>'.repeat(12);const ci=[...$('#can').children];let co=null;
function can(){const[W,H]=olcek(),x=A.z[0]*W,y=A.z[1]*H;let b=null,d=Math.min(W/4,H/3)*.62;for(const e of ci){const r=e.offsetLeft+9,s=e.offsetTop+9,q=Math.hypot(x-r,y-s);if(q<d){d=q;b=e}}if(b!==co){co?.classList.remove('on');b?.classList.add('on');co=b}}
let nx=0,ny=0,nt=0;function ciz(t){if(A.st!=='can')return;const dt=Math.min(60,t-nt);nt=t;if(A.z){const[W,H]=olcek(),x=Math.max(0,Math.min(1,A.z[0]))*W,y=Math.max(0,Math.min(1,A.z[1]))*H,k=1-Math.exp(-dt/26);nx+=(x-nx)*k;ny+=(y-ny)*k;$('#nokta').style.transform=`translate(${nx.toFixed(1)}px,${ny.toFixed(1)}px)`}requestAnimationFrame(ciz)}
function canli(){ekran('can');$('#exe').hidden=!!N||!/Windows/.test(navigator.userAgent);A.suz.sifirla();nt=performance.now();requestAnimationFrame(ciz);if(N)N({t:'bitti'})}
function tik(u,v){if(A.st!=='can'||!A.hz||performance.now()-A.yer>200)return;A.kay.ekle(A.hz[0],A.hz[1],u,v)}
addEventListener('pointerdown',e=>{if(!N&&e.isTrusted!==false&&!$('#pop').contains(e.target))tik(e.clientX/innerWidth,e.clientY/innerHeight)},true);
/* Windows uygulamasından gelenler */
window.__gozOlay=m=>{if(m.t==='tik')tik(m.u,m.v);else if(m.t==='uyku'){A.uyku=m.on;if(m.on)N?.({t:'yok'});A.suz?.sifirla()}else if(m.t==='kalibre'){A.uyku=false;A.stream?kalibre():ac().then(o=>o&&ekran('yer'))}};

/* ── düğmeler ── */
$('#go').onclick=async()=>{if(await ac())ekran('yer')};$('#hizli').onclick=hizli;$('#basla').onclick=kalibre;$('#tekrar').onclick=$('#yeni').onclick=kalibre;$('#devam').onclick=canli;
const vaz=async()=>{if(A.st!=='kal')return;A.kr++;A.top=null;await tam(false);ekran('yer')};
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&!N){if(A.st==='kal')vaz();else if(A.st==='can')bos('Nokta tam ekranda çalışır. Son ayarınla hemen devam edebilirsin.')}});
const pop=$('#pop'),set=$('#set'),kap=()=>{pop.hidden=true;set.setAttribute('aria-expanded','false')};set.onclick=()=>{pop.hidden=!pop.hidden;set.setAttribute('aria-expanded',String(!pop.hidden))};
document.addEventListener('pointerdown',e=>{if(!pop.hidden&&!pop.contains(e.target)&&!set.contains(e.target))kap()});document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!pop.hidden){kap();set.focus()}else vaz()});
$('#sakin').value=O.sakin;$('#sakin').oninput=e=>{O.sakin=+e.target.value;put('set',O);if(A.suz)A.suz.sakin=O.sakin};$('#cam').onchange=async e=>{if(!e.target.value)return;O.cam=e.target.value;put('set',O);if(A.stream&&await ac())ekran('yer')};
/* açılış ekranındaki göz fareyi izler */
const gz=document.querySelectorAll('.goz circle');addEventListener('pointermove',e=>{if(A.st!=='bos')return;const x=(e.clientX/innerWidth-.5)*30,y=(e.clientY/innerHeight-.5)*20;gz.forEach(c=>c.style.translate=x+'px '+y+'px')},{passive:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)nt=performance.now()});
ekran('bos');window.__goz={A,C,O,isle,kalibre,canli};if(N)N({t:'hazir'});
