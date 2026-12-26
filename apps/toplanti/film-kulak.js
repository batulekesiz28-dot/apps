/* Gecenin filmi — kulak (ek 163). Mikrofon sesinden “kahkaha mı, bağırış mı” der. Ses bu cihazdan çıkmaz, saklanmaz.
   Ağ: Google YAMNet'in 16 sınıfı (vendor/film/kulak.bin, tools/toplanti-film/model.py), motor kamera arka planınınki (vendor/zemin).
   {t:'kapi',id,p} kişinin ses kapısı (film-worklet.js: 16 kHz, 0,48 sn'lik parçalar) · {t:'sil',id} · dışarı {t:'an',id,k,b,s,d} kahkaha, bağırış, konuşma olasılığı 0..1, d = ses düzeyi (rms) */
const V='1',FN=512,PEN=400,ADIM=160,MEL=64,KARE=96;
const al=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);return r.arrayBuffer()};
/* f32 → f16 */
const fb=new Float32Array(1),ib=new Uint32Array(fb.buffer);
function yari(x){fb[0]=x;const u=ib[0],s=u>>>16&0x8000,e=(u>>>23&255)-112;let m=u&0x7fffff;if(e<=0){if(e<-10)return s;m|=0x800000;const k=14-e;return s|(m+(1<<k-1)>>k)}return e>30?s|0x7c00:s|((e<<10|m>>13)+(m>>12&1))}
/* sıkıştırılmış dosya → motorun beklediği biçim */
function ac(b){const H=new Uint32Array(b,0,3),D=new DataView(b);if(H[0]!==0x4b4c554b)throw Error('kulak dosyası');let p=12+H[2];const bas=new Uint8Array(b,12,H[2]),nw=D.getUint32(24,true),y=new Uint8Array(H[2]+nw*2),h=new Uint16Array(nw);y.set(bas);let q=0;
  for(let i=0;i<H[1];i++){const t=D.getUint32(p,true),n=D.getUint32(p+4,true),c=D.getUint32(p+8,true);p+=12;
    if(!t){h.set(new Uint16Array(b,p,n),q);q+=n;p+=n*2+(n&1)*2}
    else{const s=new Float32Array(b,p,n*8);p+=n*32;const w=new Int8Array(b,p,n*c);for(let k=0;k<n;k++)for(let j=0,o=k*c;j<c;j++)h[q++]=yari(w[o+j]*s[k*8+(j&7)]);p+=n*c+3&~3}}
  y.set(new Uint8Array(h.buffer),H[2]);return y}
/* log-mel: 25 ms pencere, 10 ms adım, 64 bant */
const HAN=Float32Array.from({length:PEN},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/PEN)),COS=new Float32Array(FN/2),SIN=new Float32Array(FN/2),TERS=new Uint16Array(FN);
for(let i=0;i<FN/2;i++){COS[i]=Math.cos(2*Math.PI*i/FN);SIN[i]=Math.sin(2*Math.PI*i/FN)}for(let i=0;i<FN;i++){let r=0;for(let b=0;b<9;b++)r|=(i>>b&1)<<8-b;TERS[i]=r}
const BANT=(()=>{const m=f=>1127*Math.log(1+f/700),a=m(125),z=m(7500),k=Array.from({length:MEL+2},(_,i)=>a+(z-a)*i/(MEL+1)),o=[];for(let b=0;b<MEL;b++){const l=[];for(let i=1;i<=FN/2;i++){const x=m(i*16e3/FN),w=Math.min((x-k[b])/(k[b+1]-k[b]),(k[b+2]-x)/(k[b+2]-k[b+1]));if(w>0)l.push([i,w])}o.push(l)}return o})();
const re=new Float32Array(FN),im=new Float32Array(FN),bu=new Float32Array(FN/2+1);
function kare(x,o,c,y){for(let i=0;i<FN;i++){const j=TERS[i];re[i]=j<PEN?x[o+j]*HAN[j]:0;im[i]=0}
  for(let n=2;n<=FN;n<<=1){const h=n>>1,s=FN/n;for(let i=0;i<FN;i+=n)for(let j=0;j<h;j++){const a=i+j,b=a+h,C=COS[j*s],S=SIN[j*s],R=re[b]*C+im[b]*S,I=im[b]*C-re[b]*S;re[b]=re[a]-R;im[b]=im[a]-I;re[a]+=R;im[a]+=I}}
  for(let i=0;i<=FN/2;i++)bu[i]=Math.hypot(re[i],im[i]);for(let b=0;b<MEL;b++){let t=0;for(const[i,w]of BANT[b])t+=bu[i]*w;c[y+b]=Math.log(t+.001)}}
let E=null;const mot=()=>E||(E=(async()=>{const m=await(async()=>{try{return await WebAssembly.compile(await al('vendor/zemin/zemin-r.wasm?v=1'))}catch(e){if(!(e instanceof WebAssembly.CompileError))throw e;return WebAssembly.compile(await al('vendor/zemin/zemin.wasm?v=1'))}})(),d=ac(await al('vendor/film/kulak.bin?v='+V)),x=(await WebAssembly.instantiate(m,{})).exports,p=x.al(d.length);
  new Uint8Array(x.memory.buffer,p,d.length).set(d);if(!x.kur(p))throw Error('kulak okunamadı');return x})().catch(e=>{E=null;throw e}));
const UZ=(KARE-1)*ADIM+PEN;/* 15600 örnek ≈ 0,98 sn */
/* 16 kHz ses (UZ örnek) → [kahkaha, bağırış, konuşma] */
function dinle(x,s){const g=new Float32Array(x.memory.buffer,x.giris(),KARE*MEL);for(let k=0;k<KARE;k++)kare(s,k*ADIM,g,k*MEL);x.calis();const c=new Float32Array(x.memory.buffer,x.cikis(),16);return[Math.max(c[0],c[1],c[2],c[3],c[4],c[5]),Math.max(c[6],c[7],c[8],c[9],c[10],c[11]),c[12],...c.slice(13,16)]}
const K=new Map();
async function parca(id,y){const o=K.get(id);if(!o)return;o.s.copyWithin(0,y.length);o.s.set(y,UZ-y.length);o.n++;let t=0;for(const v of y)t+=v*v;const d=Math.sqrt(t/y.length),e=o.d;o.d=d;
  /* sessizken ağ çalışmaz: beş kişilik görüşmede bile işin çoğu düşer */if(Math.max(d,e)<.006||o.n<2){postMessage({t:'an',id,k:0,b:0,s:0,d});return}
  try{const x=await mot(),[k,b,s]=dinle(x,o.s);postMessage({t:'an',id,k,b,s,d})}catch(h){postMessage({t:'hata',m:String(h&&h.message||h)})}}
if(typeof postMessage==='function'&&typeof importScripts==='function')onmessage=e=>{const d=e.data;if(d.t==='kapi'){K.get(d.id)?.p.close();K.set(d.id,{p:d.p,s:new Float32Array(UZ),n:0,d:0});d.p.onmessage=m=>parca(d.id,m.data);mot().catch(h=>postMessage({t:'hata',m:String(h&&h.message||h)}))}else if(d.t==='sil'){K.get(d.id)?.p.close();K.delete(d.id)}};
