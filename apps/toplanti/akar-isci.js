/* Akan altyazı işçisi (ek 167). Konuşurken yazan Türkçe model: mihuai/turkish-stt-66m-v2 (akan Zipformer, 70 MB, “Powered by mihu”, bkz. vendor/yazi/OKU.md), motor onnxruntime-web (MIT, WASM).
   Yalnız işlemciyle çalışır (oyunun ekran kartına dokunmaz), ses bu bilgisayardan çıkmaz. Model Hugging Face'ten bir kez iner, Cache API'de durur.
   Whisper'dan farkı: 30 sn'lik pencereyi baştan dinlemez; her 320 ms'de yalnız yeni sesi işler, eskisini belleğinde (st) taşır.
   gelen {t:'yukle',cfg} · {t:'ses',s,u,a:Float32Array 16 kHz} · {t:'bak',s} (kısa es) · {t:'bit',s} · {t:'at',s} · {t:'soz',l:[kelime]} → giden {t:'inen',a,b} · {t:'kur'} · {t:'hazir',oran} · {t:'yazi',s,x,son} · {t:'geri',sn} · {t:'hata',m} */
let ort,E,D,J,TOK=[],PAR=null,cfg,sifir=[],GIR=[],CIK=[],kuy=[],is=false;const S=new Map(),DO=new Map();
const DIM=80,KARE=45,ADIM=32,YOL=4,V=500;

/* ── Kaldi fbank (sherpa-onnx ile aynı: 25/10 ms, Povey penceresi, 80 mel, 20–7600 Hz, snip_edges=false) ── */
const N=512,PEN=Float64Array.from({length:400},(_,i)=>Math.pow(.5-.5*Math.cos(2*Math.PI*i/399),.85)),COS=Float64Array.from({length:N/2},(_,i)=>Math.cos(2*Math.PI*i/N)),SIN=Float64Array.from({length:N/2},(_,i)=>Math.sin(2*Math.PI*i/N));
const TERS=Uint16Array.from({length:N},(_,i)=>{let r=0;for(let k=0;k<9;k++)r|=(i>>k&1)<<8-k;return r});
const MEL=(()=>{const m=f=>1127*Math.log(1+f/700),lo=m(20),d=(m(7600)-lo)/(DIM+1),o=[];for(let b=0;b<DIM;b++){const l=lo+b*d,c=l+d,r=c+d,w=[];let bas=-1;for(let i=0;i<N/2;i++){const x=m(i*16000/N);if(x>l&&x<r){if(bas<0)bas=i;w.push(x<=c?(x-l)/(c-l):(r-x)/(r-c))}}o.push([bas,w])}return o})();
const re=new Float64Array(N),im=new Float64Array(N);
function fbank(al,out,yer){let ort_=0;for(let i=0;i<400;i++)ort_+=re[i]=al(i);ort_/=400;for(let i=0;i<400;i++)re[i]-=ort_;for(let i=399;i>0;i--)re[i]-=.97*re[i-1];re[0]-=.97*re[0];for(let i=0;i<400;i++)re[i]*=PEN[i];re.fill(0,400);im.fill(0);
  for(let i=0;i<N;i++){const j=TERS[i];if(j>i){const t=re[i];re[i]=re[j];re[j]=t}}
  for(let b=2;b<=N;b*=2){const h=b/2,a=N/b;for(let i=0;i<N;i+=b)for(let k=0;k<h;k++){const c=COS[k*a],s=-SIN[k*a],p=i+k,q=p+h,x=re[q]*c-im[q]*s,y=re[q]*s+im[q]*c;re[q]=re[p]-x;im[q]=im[p]-y;re[p]+=x;im[p]+=y}}
  for(let b=0;b<DIM;b++){const[bas,w]=MEL[b];let e=0;for(let k=0;k<w.length;k++){const i=bas+k;e+=w[k]*(re[i]*re[i]+im[i]*im[i])}out[yer+b]=Math.log(Math.max(e,1.1920929e-7))}}

/* ses düzeyi: model kısık seste iki kat yanılıyor (ölçüldü: %6,7 → %12,3) → konuşanın düzeyi izlenir, ses HEDEF düzeyine getirilir (%5,3) */
const HEDEF=.06,DUZ=new Map();function duzey(u,a){let d=DUZ.get(u);if(!d)DUZ.set(u,d={sv:0,g:0});const P=1600;for(let i=0;i<a.length;i+=P){const b=a.subarray(i,i+P);let t=0;for(const v of b)t+=v*v;const r=Math.sqrt(t/b.length);
    if(!d.sv)d.sv=Math.max(r,.0015);else if(r>d.sv)d.sv+=(r-d.sv)*.4;else if(r>d.sv*.35)d.sv+=(r-d.sv)*.06;const h=Math.min(40,Math.max(.4,HEDEF/d.sv)),g0=d.g||h;d.g=h;for(let k=0;k<b.length;k++){const x=b[k]*(g0+(h-g0)*k/b.length);b[k]=x>1?1:x<-1?-1:x}}}
/* ── bir konuşma parçası: ses tamponu + özellikler + modelin belleği + arama yolları ── */
const yeni=()=>({ses:new Float32Array(16000),n:0,at:0,kare:0,oz:[],st:null,yol:[{y:[],p:0,c:0,d:0}],son:'',bit:false});
function ekle(s,a){if(s.n+a.length>s.ses.length){/* işlenmiş sesi at */const kes=Math.max(0,s.kare*160-120-s.at-400);if(kes>0){s.ses.copyWithin(0,kes,s.n);s.n-=kes;s.at+=kes}if(s.n+a.length>s.ses.length){const y=new Float32Array((s.n+a.length)*2);y.set(s.ses.subarray(0,s.n));s.ses=y}}s.ses.set(a,s.n);s.n+=a.length;
  while(true){const b=s.kare*160-120-s.at;if(b+400>s.n)break;const v=new Float32Array(DIM);fbank(i=>{const k=b+i;return s.ses[k<0?-k-1:k]},v,0);s.oz.push(v);s.kare++}}
async function kodla(s){const x=new Float32Array(KARE*DIM);for(let i=0;i<KARE;i++)x.set(s.oz[i],i*DIM);s.oz.splice(0,ADIM);
  const g={x:new ort.Tensor('float32',x,[1,KARE,DIM])};GIR.forEach((k,i)=>g[k]=s.st?s.st[i]:sifir[i]());const o=await E.run(g);s.st=CIK.map(k=>o[k]);return o.encoder_out}
async function onceki(a,b){const k=a*V+b;let v=DO.get(k);if(!v){v=(await D.run({y:new ort.Tensor('int64',BigInt64Array.of(BigInt(a),BigInt(b)),[1,2])})).decoder_out.data.slice();if(DO.size>4000)DO.delete(DO.keys().next().value);DO.set(k,v)}return v}
const top2=(a,b)=>{const m=Math.max(a,b);return m+Math.log1p(Math.exp(-Math.abs(a-b)))};
/* değiştirilmiş ışın araması: 4 yol; özel kelimeler ve adlar (PAR ağacı) geçtikçe puan kazanır */
async function coz(s,eo){const T=eo.dims[1],B=eo.dims[2];for(let t=0;t<T;t++){const n=s.yol.length,e=new Float32Array(n*B),d=new Float32Array(n*B),kare=eo.data.subarray(t*B,t*B+B);
    for(let i=0;i<n;i++){const y=s.yol[i].y,l=y.length;e.set(kare,i*B);d.set(await onceki(l>1?y[l-2]:l?0:0,l?y[l-1]:0),i*B)}
    const L=(await J.run({encoder_out:new ort.Tensor('float32',e,[n,B]),decoder_out:new ort.Tensor('float32',d,[n,B])})).logit.data,ad=[];
    for(let i=0;i<n;i++){let m=-1e9,z=0;for(let k=0;k<V;k++)m=Math.max(m,L[i*V+k]);for(let k=0;k<V;k++)z+=Math.exp(L[i*V+k]-m);const lz=m+Math.log(z),p=s.yol[i];
      for(let k=0;k<V;k++){const q=L[i*V+k]-lz;if(q<-14)continue;const v=p.p+q;if(ad.length<YOL||v>ad[ad.length-1][0]){ad.push([v,i,k]);ad.sort((a,b)=>b[0]-a[0]);if(ad.length>YOL)ad.pop()}}}
    const M=new Map();for(const[v,i,k]of ad){const p=s.yol[i];let h;if(k===0||k===2)h={y:p.y,p:v,c:p.c,d:p.d};else{const[c,ek]=PAR?PAR(p.c,k):[0,0];h={y:[...p.y,k],p:v+ek,c,d:p.d+ek}}const a=h.y.join();const o=M.get(a);if(o)o.p=top2(o.p,h.p);else M.set(a,h)}
    s.yol=[...M.values()]}}
/* yarım kalan özel kelimenin puanı geri alınır */
const eniyi=s=>s.yol.reduce((a,b)=>b.p-yarim(b)>a.p-yarim(a)?b:a),yarim=h=>PAR?PAR.p(h.c):0;
const metin=y=>y.map(k=>TOK[k]||'').join('').replace(/▁/g,' ').trim();
async function isle(s,no){let d=0;while(s.oz.length>=KARE){await coz(s,await kodla(s));d=1}
  if(s.bit){const x=metin(eniyi(s).y);S.delete(no);postMessage({t:'yazi',s:no,x,son:1})}else if(d){const x=metin(eniyi(s).y);/* bakışla gösterilen son sözcük geri alınıp titremesin */if(x!==s.son&&!(s.son.startsWith(x)&&s.son.length-x.length<24)){s.son=x;postMessage({t:'yazi',s:no,x,son:0})}}}
/* kısa es: son sözcük modelin içinde bekler (~0,5 sn) → kopyası sessizlikle ittirilir, ekrana hemen düşer; asıl bellek değişmez */
async function bak(s,no){const k={ses:s.ses.slice(),n:s.n,at:s.at,kare:s.kare,oz:s.oz.slice(),st:s.st,yol:s.yol};ekle(k,new Float32Array(7200));while(k.oz.length>=KARE)await coz(k,await kodla(k));const x=metin(eniyi(k).y);if(x.length>s.son.length){s.son=x;postMessage({t:'yazi',s:no,x,son:0})}}
/* ── özel kelimeler: BPE parçalarına böl, ağaç kur (her parça +PU; ağaçtan çıkınca bitmemişse geri alınır) ── */
let SKOR=null;function bol(w){let a=['▁',...w];const ok=x=>SKOR.has(x);while(true){let b=-1,m=-1e9;for(let i=0;i<a.length-1;i++){const x=a[i]+a[i+1];if(ok(x)&&SKOR.get(x)>m){m=SKOR.get(x);b=i}}if(b<0)break;a.splice(b,2,a[b]+a[b+1])}return a.map(x=>SKOR.has(x)?-SKOR.get(x):-1)}
function soz(l){PAR=null;const kok={c:new Map(),p:0},dug=[kok];kok.i=0;let n=0;for(const w of l){const y=bol(w);if(y.some(k=>k<3))continue;let d=kok;for(const k of y){let q=d.c.get(k);if(!q){q={c:new Map(),p:d.p+(cfg?.pu||1.5),i:dug.length};dug.push(q);d.c.set(k,q)}d=q}d.son=1;n++}if(!n)return;
  const f=(c,k)=>{const d=dug[c],q=d.c.get(k);if(q)return[q.son&&!q.c.size?0:q.i,q.p-d.p];const geri=d.son?0:-d.p,z=kok.c.get(k);return z?[z.i,geri+z.p]:[0,geri]};f.p=c=>dug[c]?.son?0:dug[c]?.p||0;PAR=f}

/* ── yükleme ── */
async function indir(u,ilerle){const c=await caches.open('toplanti-akar').catch(()=>null);let r=await c?.match(u);if(r){const b=await r.arrayBuffer();ilerle(b.byteLength);return b}
  r=await fetch(u);if(!r.ok)throw Error(u.split('/').pop()+' '+r.status);const p=[];let n=0;for(const o=r.body.getReader();;){const{done,value}=await o.read();if(done)break;p.push(value);n+=value.length;ilerle(n)}
  const b=new Blob(p);try{await c?.put(u,new Response(b))}catch{}return b.arrayBuffer()}
async function yukle(c){cfg=c;const al={},top=7.2e7;let son=0;const il=k=>n=>{al[k]=n;const t=Date.now();if(t-son>150){son=t;postMessage({t:'inen',a:Object.values(al).reduce((a,b)=>a+b,0),b:top})}};
  const[o,e,d,j,k]=await Promise.all([import(c.ort+'ort.wasm.min.mjs'),...['encoder.int8.onnx','decoder.int8.onnx','joiner.int8.onnx','tokens.txt'].map(f=>indir(c.model+f,il(f)))]);ort=o.default?.env?o.default:o;ort.env.wasm.wasmPaths=c.ort;ort.env.wasm.numThreads=1;ort.env.logLevel='error';postMessage({t:'kur'});
  for(const l of new TextDecoder().decode(k).split('\n')){const m=l.trim().split(' ');if(m[1])TOK[+m[1]]=m[0]}SKOR=new Map(TOK.map((x,i)=>[x,-i]).filter(x=>!/^</.test(x[0])));
  const ay={executionProviders:['wasm'],graphOptimizationLevel:'all'};E=await ort.InferenceSession.create(e,ay);D=await ort.InferenceSession.create(d,ay);J=await ort.InferenceSession.create(j,ay);
  GIR=E.inputNames.filter(x=>x!=='x');CIK=GIR.map(x=>'new_'+x);const kn=[192,256,384,512,384,256],kt=[2,2,3,4,3,2],ck=[31,31,15,15,15,31],lc=[128,64,32,16,32,64],bs=[4,4,4,8,4,4],kat=kt.flatMap((n,i)=>Array(n).fill(i));
  sifir=GIR.map(a=>{if(a==='embed_states')return()=>new ort.Tensor('float32',new Float32Array(128*3*19),[1,128,3,19]);if(a==='processed_lens')return()=>new ort.Tensor('int64',new BigInt64Array(1),[1]);
    const m=a.match(/cached_(\w+?)_(\d+)$/),i=kat[+m[2]],b=m[1]==='key'?[lc[i],1,32*bs[i]]:m[1]==='nonlin_attn'?[1,1,lc[i],kn[i]*3/4]:/^val/.test(m[1])?[lc[i],1,12*bs[i]]:[1,kn[i],ck[i]>>1];return()=>new ort.Tensor('float32',new Float32Array(b.reduce((x,y)=>x*y)),b)});
  /* ısın + kendini sına: bilinen kaydı tanıyamayan ya da konuşmadan yavaş kalan bilgisayarda devreye girmez */
  const r=await fetch(c.dene);const x=Float32Array.from(new Int16Array(await r.arrayBuffer()),v=>v/32768);let ms=0,y='';for(let i=0;i<2;i++){const s=yeni(),t=performance.now();ekle(s,x);ekle(s,new Float32Array(8000));while(s.oz.length>=KARE)await coz(s,await kodla(s));ms=performance.now()-t;y=metin(eniyi(s).y)}
  if(!/araba/i.test(y)){postMessage({t:'bozuk',x:y});return}postMessage({t:'hazir',oran:ms/(x.length/16+500)})}
/* sıra: her konuşan için gelen ses; biri uzun sürse de ötekiler sırayla işlenir */
async function don(){if(is)return;is=true;try{while(kuy.length){const m=kuy.shift();if(m.t==='soz'){soz(m.l);continue}if(m.t==='at'){S.delete(m.s);continue}if(m.t==='bak'){const s=S.get(m.s);/* arkada ses birikmişse uğraşma */if(s&&!kuy.length)await bak(s,m.s);continue}
    let s=S.get(m.s);if(!s)S.set(m.s,s=yeni());if(m.a){duzey(m.u,m.a);ekle(s,m.a)}if(m.t==='bit'){/* son sözcük modelin içinde kalmasın: sessizlikle ittir */ekle(s,new Float32Array(9600));s.bit=true}await isle(s,m.s);
    const g=kuy.reduce((n,q)=>n+(q.a?.length||0),0)/16000;if(g>1.5)postMessage({t:'geri',sn:g})}}catch(e){postMessage({t:'hata',m:String(e?.message||e).slice(0,300)})}is=false}
onmessage=e=>{const m=e.data;if(m.t==='yukle')yukle(m.cfg).catch(x=>postMessage({t:'hata',m:String(x?.message||x).slice(0,300)}));else{kuy.push(m);don()}};
