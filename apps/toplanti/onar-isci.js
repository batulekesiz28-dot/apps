/* “Sesimi düzelt” işçisi (ek 144). Motor vendor/ses/ses*.wasm (kaynak tools/toplanti-ses/ses.c). İşçiler zincir kurar; birimler
   sırayla paylaşılır: 0 kodlayıcı · 1..L katman · 100 genlik · 101 faz. İlk işçi ses düğümünden 20 ms'lik 48 kHz parça alır,
   son işçi temizini geri yollar. Hiçbir şey internete gitmez. */
let e,U=[],SR,K,HOP,nx=null,gir=null,cik=null,ep=-1,bek=null;
const has=u=>U.includes(u),F=(p,n)=>new Float32Array(e.memory.buffer,p,n);
/* ── 48 kHz ↔ model hızı: pencereli sinc, 32·K+1 katsayı ── */
let FIR,DH,UH;
function firKur(){const n=32*K+1,c=(n-1)/2,fc=.46/K;FIR=new Float32Array(n);let s=0;for(let i=0;i<n;i++){const t=i-c,w=.42+.5*Math.cos(Math.PI*t/c)+.08*Math.cos(2*Math.PI*t/c);FIR[i]=(t?Math.sin(2*Math.PI*fc*t)/(Math.PI*t):2*fc)*w;s+=FIR[i]}
  for(let i=0;i<n;i++)FIR[i]/=s;DH=new Float32Array(n-1+960);UH=new Float32Array(33+HOP)}
function azalt(x,o){const n=FIR.length;DH.copyWithin(0,960);DH.set(x,n-1);for(let i=0;i<HOP;i++){let s=0;const b=i*K;for(let k=0;k<n;k++)s+=DH[b+k]*FIR[k];o[i]=s}}
function cogalt(y){const o=new Float32Array(960),n=FIR.length;UH.copyWithin(0,HOP);UH.set(y,33);/* o[i·K+f] = K·Σ FIR[f+K·j]·y[i−j] */
  for(let i=0;i<HOP;i++)for(let f=0;f<K;f++){let s=0;for(let j=0,k=f;k<n;j++,k+=K)s+=FIR[k]*UH[33+i-j];o[i*K+f]=s*K}return o}
/* ── seviye: giriş model için uygun düzeye (çok kısık mikrofon da), çıkış hep aynı yakınlıkta ── */
const GI={l:.02,g:1},GO={l:.1,g:1};
const rms=x=>{let s=0;for(const v of x)s+=v*v;return Math.sqrt(s/x.length)},tepe=x=>{let m=0;for(const v of x){const a=v<0?-v:v;if(a>m)m=a}return m};
function kazan(x,o,g){const a=o.g,d=(g-a)/x.length;for(let i=0;i<x.length;i++)x[i]*=a+d*i;o.g=g}
function girSev(x){const r=rms(x);GI.l=Math.max(.0022,r>GI.l?GI.l+(r-GI.l)*.35:GI.l*.9975);const p=tepe(x);kazan(x,GI,Math.max(.3,Math.min(24,.06/GI.l,p>1e-6?.95/p:24)))}
function cikSev(y){const r=rms(y);if(r>.008)GO.l+=(r-GO.l)*(r>GO.l?.12:.02);const p=tepe(y);kazan(y,GO,Math.max(.4,Math.min(3,.11/Math.max(.02,GO.l),p>1e-6?.89/p:3)))}

function sifir(n){ep=n;bek=null;e.reset();GI.l=.02;GI.g=1;GO.l=.1;GO.g=1;DH.fill(0);UH.fill(0)}
function katman(){for(const u of U)if(u>0&&u<100)e.lay(u)}
function bitir(){e.syn();const y=new Float32Array(F(e.outp(),HOP));cikSev(y);const o=cogalt(y);cik?.postMessage(o,[o.buffer])}
/* ara değer: h = katman çıktısı, m = genlik */
function yolla(k,p,n){const a=new Float32Array(F(p,n));nx.postMessage({k,ep,a},[a.buffer])}
function sonra(){katman();if(nx)yolla('h',e.hx(),e.rows()*64);if(has(100)){e.dec(0);if(nx)yolla('m',e.mag(),e.bins())}if(has(101)){e.dec(1);if(has(100))bitir();else if(bek){F(e.mag(),bek.length).set(bek);bek=null;bitir()}else bek=true}}
function onceki(m){if(m.ep!==ep)sifir(m.ep);if(m.k==='h'){F(e.hx(),m.a.length).set(m.a);sonra()}else if(bek===true){bek=null;F(e.mag(),m.a.length).set(m.a);bitir()}else bek=m.a}
function ses(x){girSev(x);azalt(x,F(e.pcm(),HOP));e.enc();sonra()}
/* kendi payını ölç: ısın, sonra ortanca süre */
function olc(){const c=F(e.pcm(),HOP);for(let i=0;i<HOP;i++)c[i]=(Math.random()-.5)*.1;const h=F(e.hx(),e.rows()*64);if(!has(0))for(let i=0;i<h.length;i++)h[i]=Math.random()-.3;
  const t=[];for(let i=0;i<34;i++){const a=performance.now();if(has(0))e.enc();katman();if(has(100))e.dec(0);if(has(101)){e.dec(1);e.syn()}if(i>=22)t.push(performance.now()-a)}e.reset();return t.sort((a,b)=>a-b)[t.length>>1]}
onmessage=async ev=>{const m=ev.data;
  if(m.t==='kur'){try{const M={atan2:Math.atan2,log1p:Math.log1p,expm1:Math.expm1,cos:Math.cos,sin:Math.sin,exp:Math.exp};
      e=(await WebAssembly.instantiate(m.mod,{m:M})).exports;U=m.u.map(x=>x.u);SR=m.sr;K=48000/SR;e.init(SR);HOP=e.hop();firKur();
      for(const b of m.u){const p=e.wbuf(b.w.byteLength);new Uint8Array(e.memory.buffer).set(new Uint8Array(b.w),p);e.load(b.u,b.w.byteLength/2)}
      if(m.prev){m.prev.onmessage=x=>onceki(x.data)}nx=m.next||null;postMessage({t:'hazir'})}catch(x){postMessage({t:'hata',m:String(x&&x.message||x)})}}
  else if(m.t==='olc')postMessage({t:'olcum',ms:olc()});
  else if(m.t==='bag'){if(m.gir){gir&&(gir.onmessage=null);gir=m.gir;sifir(m.ep);gir.onmessage=x=>ses(x.data)}if(m.cik)cik=m.cik}};
