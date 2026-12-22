/* Claude Klavye — ekran: kamera → MediaPipe el noktaları → cekirdek.mjs (yerleştirme, dokunuş, kelime) → yazı. Harita: CLAUDE.md */
import * as K from './cekirdek.mjs?v=1';
const MPV='1.5.0',CDN=`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MPV}`,MODEL='https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const $=s=>document.querySelector(s),get=(k,d)=>{try{return JSON.parse(localStorage.getItem('claude-klavye:'+k))??d}catch{return d}},put=(k,v)=>{try{localStorage.setItem('claude-klavye:'+k,JSON.stringify(v))}catch{}};
const O={mode:'10',lang:'tr',sens:1,mic:true,cam:'',...get('set',{})},save=()=>put('set',O);
const A={st:'idle',hl:null,stream:null,q:null,H:null,av:[],hold:0,hands:[],flash:[],fps:30,lt:0,off:get('off',{}),cur:[],raw:'',shift:false,undo:null,drag:-1,run:0,low:0};
const taps=new K.Taps(),video=$('video'),cv=$('canvas'),cx=cv.getContext('2d'),txt=$('#txt');let WORDS=null;
const tune=()=>{taps.T.sens=+O.sens||1;taps.T.only=O.mode==='2'?['L1','R1']:null;taps.T.mic=!!A.ac};

/* ── durum satırı ── */
let stK='';function say(k,t){const s=$('.st'),n=k+t;if(n===stK)return;stK=n;s.hidden=!t;s.dataset.k=k;s.lastElementChild.textContent=t}
let toT=0;function toast(t){document.querySelector('.toast')?.remove();const d=document.createElement('div');d.className='toast';d.setAttribute('role','status');d.textContent=t;document.body.append(d);clearTimeout(toT);toT=setTimeout(()=>d.remove(),2600)}

/* ── kelime listesi ── */
async function words(){WORDS=null;const l=O.lang;if(!l)return;try{const r=await fetch(l+'.txt?v=1');if(r.ok&&l===O.lang)WORDS=new K.Words(await r.text())}catch{}}

/* ── kamera ── */
async function camera(){A.stream?.getTracks().forEach(t=>t.stop());const phone=matchMedia('(pointer:coarse)').matches,base=O.cam?{deviceId:{exact:O.cam}}:phone?{facingMode:'environment'}:{},v={...base,width:{ideal:1280},height:{ideal:720}};let s;
  /* dokunuş 60–80 ms sürer: hızlı kamera varsa o seçilir */
  for(const c of[{...v,frameRate:{min:50,ideal:60}},{...v,frameRate:{ideal:60}},{width:{ideal:1280},height:{ideal:720}}])try{s=await navigator.mediaDevices.getUserMedia({video:c});break}catch(e){if(e.name==='NotAllowedError'||e.name==='NotFoundError'||e.name==='NotReadableError')throw e}
  if(!s)throw new Error('kamera');A.stream=s;video.srcObject=s;await video.play();const W=video.videoWidth,H=video.videoHeight;cv.width=W;cv.height=H;fit();s.getVideoTracks()[0].addEventListener('ended',()=>{if(A.stream===s)stop('Kamera kapandı.')});
  const L=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput'),id=s.getVideoTracks()[0].getSettings().deviceId;$('#cam').replaceChildren(...L.map((d,i)=>new Option(d.label||'Kamera '+(i+1),d.deviceId,false,d.deviceId===id)))}
function fit(){const s=$('.stage'),w=cv.width,h=cv.height;if(!w)return;const k=Math.min(s.clientWidth/w,s.clientHeight/h),e=$('.view');e.style.width=w*k+'px';e.style.height=h*k+'px';
  /* klavye kurulunca oraya yakınlaş */let z=1,tx=0,ty=0;if(A.q){const X=A.q.map(p=>p[0]*k),Y=A.q.map(p=>p[1]*k),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y),S=s.clientWidth,T=s.clientHeight,lim=(v,m)=>Math.max(-m,Math.min(m,v));z=Math.max(1,Math.min(2.8,S*.74/(x1-x0),T*.6/(y1-y0)));tx=lim(-z*((x0+x1)/2-w*k/2),Math.max(0,(w*k*z-S)/2));ty=lim(-z*((y0+y1)/2-h*k/2),Math.max(0,(h*k*z-T)/2))}e.style.transform=`translate(${tx}px,${ty}px) scale(${z})`}
new ResizeObserver(fit).observe($('.stage'));

/* ── masadaki tık sesi: ani, tiz enerji sıçraması ── */
const WK=`registerProcessor('tik',class extends AudioWorkletProcessor{constructor(){super();this.p=0;this.y=0;this.n=1e-5;this.q=0}process(i){const x=i[0][0];if(!x)return true;let e=0;for(const s of x){this.y=.86*(this.y+s-this.p);this.p=s;e+=this.y*this.y}e=Math.sqrt(e/x.length);if(this.q>0)this.q--;else if(e>this.n*5&&e>.0012){this.port.postMessage(1);this.q=Math.round(sampleRate*.07/128)}this.n+=(e-this.n)*(e>this.n?.006:.05);return true}})`;
async function listen(){if(A.ac||!O.mic)return;try{const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});if(!O.mic||!A.stream){s.getTracks().forEach(t=>t.stop());return}const ac=new AudioContext({latencyHint:'interactive'}),u=URL.createObjectURL(new Blob([WK],{type:'text/javascript'}));await ac.audioWorklet.addModule(u);URL.revokeObjectURL(u);const n=new AudioWorkletNode(ac,'tik',{numberOfOutputs:0});n.port.onmessage=()=>taps.sound(performance.now()-12);ac.createMediaStreamSource(s).connect(n);A.ac=ac;A.as=s;tune()}
  catch{O.mic=false;$('#mic').checked=false;toast('Mikrofon açılamadı, sadece kamerayla devam')}}
function deaf(){A.as?.getTracks().forEach(t=>t.stop());A.ac?.close().catch(()=>{});A.ac=A.as=null;tune()}

/* ── başlat ── */
async function model(){if(A.hl)return;const M=await import(CDN+'/vision_bundle.mjs'),fs=await M.FilesetResolver.forVisionTasks(CDN+'/wasm'),mk=d=>M.HandLandmarker.createFromOptions(fs,{baseOptions:{modelAssetPath:MODEL,delegate:d},runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.5,minHandPresenceConfidence:.5,minTrackingConfidence:.5});try{A.hl=await mk('GPU')}catch{A.hl=await mk('CPU')}}
const ERR={NotAllowedError:'Kamera izni verilmedi. Adres çubuğundaki kamera simgesinden izin ver.',NotFoundError:'Kamera bulunamadı. Bir kamera tak ya da telefonundan aç.',NotReadableError:'Kamerayı başka bir uygulama kullanıyor. Onu kapatıp yeniden dene.'};
async function start(){if(A.st!=='idle')return;A.st='load';$('#idle').hidden=true;$('#load').hidden=false;$('#loadT').textContent='Kamera açılıyor…';
  try{if(!navigator.mediaDevices?.getUserMedia)throw{name:'NotFoundError'};await camera();$('#loadT').textContent='El tanıma yükleniyor… (ilk seferde 20 MB)';await model()}catch(e){stop(ERR[e?.name]||(navigator.onLine?'Açılamadı. Sayfayı yenileyip bir daha dene.':'İnternet yok. El tanıma ilk seferde internet ister.'));return}
  $('#load').hidden=true;$('.view').hidden=false;fit();listen();begin();const run=++A.run;loop(run)}
function begin(){A.st='yer';A.q=A.H=null;A.av=[];A.hold=0;taps.reset();tune();$('#again').hidden=true;fit()}
function stop(why){A.run++;A.st='idle';A.stream?.getTracks().forEach(t=>t.stop());A.stream=A.q=null;video.srcObject=null;deaf();$('.view').hidden=$('#load').hidden=$('#again').hidden=true;$('#idle').hidden=false;say('','');if(why)say('err',why)}
function loop(run){const f=(now,m)=>{if(run!==A.run)return;try{see(m?.captureTime||now)}catch(e){console.warn(e)}next()},next=()=>video.requestVideoFrameCallback?video.requestVideoFrameCallback(f):requestAnimationFrame(f);next()}
let lts=0;function see(t){if(video.readyState<2||document.hidden)return;lts=Math.max(lts+1,performance.now());const r=A.hl.detectForVideo(video,lts),W=cv.width,H=cv.height;frame(t,r.landmarks.map((l,i)=>({lm:l.map(p=>({x:p.x*W,y:p.y*H})),w:r.worldLandmarks[i]})))}

/* ── her kare ── */
function frame(t,hands){if(t<=A.lt)return;const dt=t-A.lt;A.lt=t;if(dt<400)A.fps+=(1000/dt-A.fps)*.05;
  if(hands.length===2){const[a,b]=hands;if(Math.hypot(a.lm[9].x-b.lm[9].x,a.lm[9].y-b.lm[9].y)<K.size(a)*.35)hands.length=1/* aynı el iki kez */}
  A.hands=hands;if(A.st==='yer')seat(t,hands);else if(A.st==='yaz'){const c=h=>K.map(A.H,h.lm[9].x,h.lm[9].y)[0];if(hands.length===2){const s=c(hands[0])<c(hands[1]);hands[0].side=s?'L':'R';hands[1].side=s?'R':'L'}else if(hands[0])hands[0].side=c(hands[0])<4.5?'L':'R';
    if(A.drag<0)for(const e of taps.push({t,hands}))tap(e);
    say(A.fps<17?'warn':hands.length?'ok':'',A.fps<17?'Görüntü yavaş. Işığı artır ya da diğer sekmeleri kapat.':!hands.length?'Ellerini klavyenin üstüne getir':A.steep?'Kamera çok tepeden bakıyor, biraz eğersen daha az kaçırır':'Yazabilirsin')}
  draw(t)}
/* yerleştirme: iki el A S D F · J K L Ş üstünde ~1 sn kıpırdamadan durunca klavye oraya kurulur */
function seat(t,hs){if(hs.length)turn(hs.reduce((s,h)=>s+h.lm[9].y-h.lm[0].y,0)>0);
  if(hs.length<2){A.hold=0;A.av=[];say('',hs.length?'Öbür elini de göster':'İki elini masaya, klavyede durur gibi koy');return}K.sides(hs);const now=hs.flatMap(h=>K.TIPS.slice(1).map(i=>[h.lm[i].x,h.lm[i].y]));if(hs[0].side==='R'){now.push(...now.splice(0,4))}
  const s=(K.size(hs[0])+K.size(hs[1]))/2,mv=A.pt?Math.max(...now.map((p,i)=>Math.hypot(p[0]-A.pt[i][0],p[1]-A.pt[i][1])))/s:1;if(mv>.09){A.hold=t;A.av=[];A.pt=now}else A.pt=A.pt.map((p,i)=>[p[0]+(now[i][0]-p[0])*.1,p[1]+(now[i][1]-p[1])*.1]);
  if(!A.hold)A.hold=t;const age=t-A.hold;if(age>250&&A.av.length<24){const p=K.place(hs,cv.width,cv.height);if(p)A.av.push(p)}
  say('',mv>.09?'Parmaklarını A S D F · J K L Ş gibi diz, kıpırdatma':'Böyle dur…');if(age<1150||A.av.length<6)return;
  const m=k=>{const a=A.av.map(k).sort((x,y)=>x-y);return a[a.length>>1]},q=[0,1,2,3].map(i=>[m(a=>a.q[i][0]),m(a=>a.q[i][1])]);
  if(m(a=>a.e)>.85||!K.quadOK(q)){A.hold=t;A.av=[];toast('Parmakların tam görünmüyor. Ellerini açıp yan yana diz.');return}
  Object.assign(taps.T,{down:[m(a=>a.down[0]),m(a=>a.down[1])],vis:m(a=>a.vis)});A.steep=taps.T.vis<.03;A.st='yaz';A.q=q;A.H=K.homo(q,K.CORN);taps.reset();A.born=t;$('#again').hidden=false;turn(q[1][0]<q[0][0]);fit()}
function turn(v){$('.rot').classList.toggle('t',v)}

/* ── dokunuş → yazı ── */
const up=c=>c.toLocaleUpperCase(O.lang==='en'?'en':'tr');
function tap(e){let[x,y]=K.map(A.H,e.x,e.y);const o=A.off[e.f];if(o){x-=o[0];y-=o[1]}const thumb=e.f[1]==='0',c=thumb&&y>.9?[{k:K.key('space'),p:1}]:K.cand(x,y);if(!c.length)return;A.flash.push({k:c[0].k,t:performance.now()});press(c,{f:e.f,x,y})}
function press(c,m){const id=c[0].k.id,v=txt.value;
  if(id==='shift'){A.shift=!A.shift;return}
  if(id==='back'){if(A.undo&&v.endsWith(A.undo.to+' ')){txt.value=v.slice(0,-A.undo.to.length-1)+A.undo.raw;A.cur=A.undo.cur;A.raw=A.undo.raw.toLocaleLowerCase('tr');A.undo=null}else{txt.value=[...v].slice(0,-1).join('');A.cur.pop();A.raw=A.raw.slice(0,-1)}after();return}
  if(id==='space'||id==='enter'||/[.,?]/.test(id)){word();const t=txt.value;txt.value=id==='space'?t+' ':id==='enter'?t+'\n':t.replace(/ $/,'')+id;if(id!=='space')A.undo=null;after();return}
  A.undo=null;const cap=A.shift||/(^|[.?!]\s+|\n)$/.test(v);txt.value=v+(cap?up(id):id);A.shift=false;if(/\d/.test(id)){A.cur=[];A.raw=''}else{A.cur.push(Object.assign(c,{m}));A.raw+=id}after()}
/* kelime bitti: düzelt, kabul edilen kelimeden kişisel kaymayı öğren. Hemen ardından ⌫ → yazdığın hâline döner */
function word(pick){const raw=A.raw,cur=A.cur,v=txt.value;A.cur=[];A.raw='';if(!raw||!WORDS||!v.toLocaleLowerCase('tr').endsWith(raw))return;const w=pick||WORDS.fix(cur,raw).w,orig=v.slice(-raw.length),cap=orig[0]!==raw[0],to=cap?up(w[0])+w.slice(1):w;
  if(w.length===cur.length&&WORDS.R.has(w)){cur.forEach((c,i)=>{const k=K.key(w[i]);if(k&&c.m)K.learn(A.off,c.m.f,(A.off[c.m.f]?.[0]||0)+c.m.x-k.x,(A.off[c.m.f]?.[1]||0)+c.m.y-k.y)});put('off',A.off)}
  if(w!==raw)txt.value=v.slice(0,-raw.length)+to;A.undo=w!==raw?{to,raw:orig,cur}:null}
function after(){txt.scrollTop=txt.scrollHeight;$('#clr').hidden=$('#copy').hidden=!txt.value;put('txt',txt.value.slice(-20000));const L=WORDS&&A.cur.length?WORDS.best(A.cur,3):[];const o=[...new Set([...(A.raw&&WORDS?[WORDS.fix(A.cur,A.raw).w]:[]),...(WORDS&&A.raw?WORDS.more(A.raw):[]),...L.map(x=>x.w)])].slice(0,3);
  $('.sug').replaceChildren(...o.map(w=>{const b=document.createElement('button');b.textContent=w;b.onclick=()=>{word(w);A.undo=null;txt.value+=' ';after()};return b}))}

/* ── çizim: tuşlar masanın eğimiyle ── */
const NAME={back:'⌫',enter:'↵',shift:'⇧',space:'boşluk'},TIPN={L:['f','d','s','a'],R:['j','k','l','ş']};
function draw(t){const W=cv.width,H=cv.height,u=W/1280,c=cx;c.clearRect(0,0,W,H);
  if(A.st==='yer'){const p=A.hold?Math.min(1,(t-A.hold)/1150):0;for(const h of A.hands)K.TIPS.slice(1).forEach((i,n)=>{const q=h.lm[i];c.beginPath();c.arc(q.x,q.y,17*u,0,7);c.fillStyle='rgba(16,16,18,.72)';c.fill();c.lineWidth=3.5*u;c.strokeStyle='#E58A68';c.beginPath();c.arc(q.x,q.y,17*u,-1.57,-1.57+6.284*p);c.stroke();if(h.side)word1(up(TIPN[h.side][n]),q.x,q.y,18*u,'#fff')});return}
  if(!A.q)return;const I=K.inv(A.H);if(!I)return;const P=(x,y)=>K.map(I,x,y),now=performance.now(),hot=new Set();for(const h of A.hands)for(const i of K.TIPS.slice(1)){const[x,y]=K.map(A.H,h.lm[i].x,h.lm[i].y),k=K.KEYS.find(k=>Math.abs(x-k.x)<=k.w/2&&Math.abs(y-k.y)<=.5);if(k)hot.add(k.id)}
  A.flash=A.flash.filter(f=>now-f.t<260);
  for(const k of K.KEYS){const a=k.w/2-.05,q=[P(k.x-a,k.y-.45),P(k.x+a,k.y-.45),P(k.x+a,k.y+.45),P(k.x-a,k.y+.45)],f=A.flash.findLast?.(f=>f.k===k),g=f?1-(now-f.t)/260:0,sh=k.id==='shift'&&A.shift;c.beginPath();rr(c,q);c.fillStyle='rgba(18,18,22,.5)';c.fill();if(hot.has(k.id)){c.fillStyle='rgba(255,255,255,.14)';c.fill()}if(g||sh){c.fillStyle=`rgba(229,138,104,${sh?.8:.25+g*.75})`;c.fill()}c.lineWidth=1.4*u;c.strokeStyle='rgba(255,255,255,.5)';c.stroke();
    /* harf masaya yatık durur */const o=P(k.x,k.y),r=P(k.x+.5,k.y),d=P(k.x,k.y+.5),s=1/50;c.save();c.setTransform((r[0]-o[0])*2*s,(r[1]-o[1])*2*s,(d[0]-o[0])*2*s,(d[1]-o[1])*2*s,o[0],o[1]);word1(NAME[k.id]||(k.id.length===1?up(k.id):k.t),0,1,k.id==='space'?18:24,'#fff');c.restore()}
  for(const h of A.hands)for(const i of K.TIPS){const q=h.lm[i];c.beginPath();c.arc(q.x,q.y,5*u,0,7);c.fillStyle='#E58A68';c.fill()}
  /* köşeler: tutup çekince klavye düzelir */for(const p of A.q){c.beginPath();c.arc(p[0],p[1],8*u,0,7);c.fillStyle='rgba(255,255,255,.9)';c.fill()}}
const word1=(t,x,y,s,col)=>{cx.font=`600 ${s}px Geist,system-ui,sans-serif`;cx.textAlign='center';cx.textBaseline='middle';cx.fillStyle=col;const rot=$('.rot').classList.contains('t')&&A.st==='yer';if(rot){cx.save();cx.translate(x,y);cx.rotate(Math.PI);cx.fillText(t,0,1);cx.restore()}else cx.fillText(t,x,y)};
function rr(c,q){for(let i=0;i<4;i++){const a=q[(i+3)%4],b=q[i],d=q[(i+1)%4],f=(m,n,k)=>[m[0]+(n[0]-m[0])*k,m[1]+(n[1]-m[1])*k],l=Math.min(.18,.5),s=f(b,a,Math.min(l,l*Math.hypot(d[0]-b[0],d[1]-b[1])/Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1])))),e=f(b,d,Math.min(l,l*Math.hypot(a[0]-b[0],a[1]-b[1])/Math.max(1,Math.hypot(d[0]-b[0],d[1]-b[1]))));i?c.lineTo(...s):c.moveTo(...s);c.quadraticCurveTo(b[0],b[1],e[0],e[1])}c.closePath()}
/* köşe ya da ortasından sürükle */
{let g=null;const at=e=>{const r=cv.getBoundingClientRect(),t=$('.rot').classList.contains('t'),x=(e.clientX-r.left)/r.width*cv.width,y=(e.clientY-r.top)/r.height*cv.height;return t?[cv.width-x,cv.height-y]:[x,y]};
  const hit=p=>{if(!A.q)return-1;const R=30*cv.width/cv.getBoundingClientRect().width;let b=-1,d=R;A.q.forEach((q,i)=>{const e=Math.hypot(q[0]-p[0],q[1]-p[1]);if(e<d){d=e;b=i}});if(b>=0)return b;const[x,y]=K.map(A.H,...p);return x>K.BOX.x0&&x<K.BOX.x1&&y>K.BOX.y0&&y<K.BOX.y1?4:-1};
  cv.addEventListener('pointerdown',e=>{if(A.st!=='yaz')return;const p=at(e),i=hit(p);if(i<0)return;g={i,p,q:A.q.map(v=>[...v])};A.drag=i;cv.setPointerCapture(e.pointerId)});
  cv.addEventListener('pointermove',e=>{if(A.st!=='yaz'){cv.style.cursor='';return}const p=at(e);if(!g){const i=hit(p);cv.style.cursor=i<0?'':i===4?'move':'grab';return}const d=[p[0]-g.p[0],p[1]-g.p[1]],q=g.q.map((v,i)=>g.i===4||g.i===i?[v[0]+d[0],v[1]+d[1]]:v);if(K.quadOK(q)){A.q=q;A.H=K.homo(q,K.CORN);draw(A.lt)}});
  const end=()=>{if(!g)return;g=null;fit();A.drag=-1;taps.reset()};cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end)}

/* ── düğmeler ── */
$('#mic1').checked=$('#mic').checked=!!O.mic;$('#mode').value=O.mode;$('#lang').value=O.lang;$('#sens').value=O.sens;$('#cam').add(new Option('Kamera açılınca seçilir',''));
$('#go').onclick=()=>{O.mic=$('#mic1').checked;$('#mic').checked=O.mic;save();start()};$('#again').onclick=begin;
const pop=$('#pop'),set=$('#set'),shut=()=>{pop.hidden=true;set.setAttribute('aria-expanded','false')};set.onclick=()=>{pop.hidden=!pop.hidden;set.setAttribute('aria-expanded',String(!pop.hidden));if(!pop.hidden)$('#mode').focus()};
document.addEventListener('pointerdown',e=>{if(!pop.hidden&&!pop.contains(e.target)&&!set.contains(e.target))shut()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pop.hidden){shut();set.focus()}});
$('#mode').onchange=e=>{O.mode=e.target.value;save();tune()};$('#lang').onchange=e=>{O.lang=e.target.value;save();A.cur=[];A.raw='';words();after()};$('#sens').oninput=e=>{O.sens=+e.target.value;save();tune()};$('#mic').onchange=e=>{O.mic=e.target.checked;$('#mic1').checked=O.mic;save();if(!O.mic)deaf();else if(A.stream)listen()};
$('#cam').onchange=async e=>{if(!e.target.value)return;O.cam=e.target.value;save();if(!A.stream)return;try{await camera();begin();loop(++A.run)}catch(x){O.cam='';save();stop(ERR[x?.name]||'Bu kamera açılamadı.')}};
$('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(txt.value);toast('Kopyalandı')}catch{txt.select();document.execCommand('copy');toast('Kopyalandı')}};
$('#clr').onclick=()=>{const old=txt.value;txt.value='';A.cur=[];A.raw='';A.undo=null;after();toast('Temizlendi, geri almak için Ctrl+Z');A.old=old};
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='z'&&!txt.value&&A.old){e.preventDefault();txt.value=A.old;A.old='';after()}});
txt.addEventListener('input',()=>{A.cur=[];A.raw='';A.undo=null;after()});txt.value=get('txt','');after();words();
/* test: kamerasız kare beslemek için */
window.__ck={A,O,taps,K,frame,begin,draw,tap,demo(W=1280,H=720){A.st='yer';cv.width=W;cv.height=H;$('#idle').hidden=true;$('.view').hidden=false;fit();begin()},ready:()=>!!WORDS};
