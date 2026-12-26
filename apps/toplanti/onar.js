/* 🎙️ “Sesimi düzelt” (2026-12-26, ek 151; kullanıcı: “ne kadar cızırtılı, kötü, leş bir mikrofon olursa olsun o ayarı açınca düzelsin… NVIDIA'nın GitHub'da yayınladığı”).
   Eski “Stüdyo ses”in yerine geçti. Model NVIDIA Real-time RE-USE (gürültü, yankı, patlama, dar bant, kötü mikrofon tınısı birlikte onarılır), motor bizim: tools/toplanti-ses.
   Yalnız bilgisayarda. Açılınca kısa bir ölçüm yapar: 24 kHz → yetişmezse 16 kHz → o da olmazsa index.html eski yapay zekâ temizliğine (GTCRN) döner.
   Onar.can() bu cihazda denenebilir mi · hazir() · start() · dugum(ctx,dur) ses düğümü · dur(b) mikrofon kapalıyken dinlen · birak() işçileri kapat · st/onst durum. */
const Onar=(()=>{
  const V='1',YOL='vendor/ses/',SINIR=13.5; /* ms: en yavaş işçinin 20 ms'lik parça başına süresi bundan uzunsa bir alt hız */
  const O={st:'',onst:null,sr:0,ms:0,neden:''};let TK=null,yuk=null,P=null,dugum=null,ep=0,ust=24000,bozuk=false,kap=0,kotu=[],atla=0;
  const tel=()=>matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<=900;
  const can=()=>!bozuk&&!tel()&&typeof WebAssembly==='object'&&typeof AudioWorkletNode==='function'&&(navigator.hardwareConcurrency||4)>=4;
  const de=(s,n)=>{O.st=s;O.neden=n||'';try{O.onst?.(s)}catch(e){console.warn('onar',e)}};
  /* dosyalar bir kez iner (sw.js ?v='li dosyayı saklar) */
  const dosyalar=()=>yuk||(yuk=(async()=>{const al=async f=>{const r=await fetch(YOL+f+'?v='+V);if(!r.ok)throw Error(f+' '+r.status);return r.arrayBuffer()};
    const der=async()=>{try{return await WebAssembly.compile(await al('ses-r.wasm'))}catch(e){if(!(e instanceof WebAssembly.CompileError))throw e;return WebAssembly.compile(await al('ses.wasm'))}};
    const [mod,b]=await Promise.all([der(),al('model.bin')]),n=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));
    return{mod,L:h.L,w:u=>{const[a,k]=h.u[u],o=4+n+a*2;return b.slice(o,o+k*2)}}})().catch(e=>{yuk=null;throw e}));
  const bekle=(w,t,gon,sur)=>new Promise((r,j)=>{const z=setTimeout(()=>j(Error('zaman aşımı')),sur||15000);w.onmessage=e=>{if(e.data.t===t||e.data.t==='hata'){clearTimeout(z);e.data.t==='hata'?j(Error(e.data.m)):r(e.data)}};w.onerror=e=>{clearTimeout(z);j(Error(e.message||'işçi açılamadı'))};gon()});
  const kapat=T=>T?.wk.forEach(w=>w.terminate());
  async function takim(sr){const d=await dosyalar(),hc=navigator.hardwareConcurrency||4,pay=hc>=8?[[0,1],[2,3],[4,100],[101]]:[[0,1],[2,3],[4,100,101]];
    const wk=pay.map(()=>new Worker('onar-isci.js?v='+V)),ch=pay.slice(1).map(()=>new MessageChannel()),T={wk,sr};
    try{await Promise.all(wk.map((w,i)=>bekle(w,'hazir',()=>{const u=pay[i].map(k=>({u:k,w:d.w(k)})),prev=i?ch[i-1].port2:null,next=ch[i]?.port1||null;w.postMessage({t:'kur',mod:d.mod,sr,u,prev,next},[...u.map(x=>x.w),...[prev,next].filter(Boolean)])})));
      /* hepsi aynı anda ölçülür: gerçekte de yan yana çalışacaklar */
      const m=await Promise.all(wk.map(w=>bekle(w,'olcum',()=>w.postMessage({t:'olc'}))));T.ms=Math.max(...m.map(x=>x.ms));return T}catch(e){kapat(T);throw e}}
  function bagla(n){if(!TK||!n)return;const a=new MessageChannel(),b=new MessageChannel(),e=++ep;TK.wk[0].postMessage({t:'bag',gir:a.port2,ep:e},[a.port2]);TK.wk[TK.wk.length-1].postMessage({t:'bag',cik:b.port1},[b.port1]);n.port.postMessage({gir:a.port1,cik:b.port2},[a.port1,b.port2]);atla=2;kotu=[]}
  async function dene(){for(const sr of [24000,16000]){if(sr>ust)continue;const T=await takim(sr);if(T.ms<=SINIR){O.sr=sr;O.ms=T.ms;return T}kapat(T);ust=sr===24000?16000:0}return null}
  function start(){if(TK)return Promise.resolve(true);if(!can())return Promise.resolve(false);if(P)return P;de('hazirlaniyor');
    return P=(async()=>{try{const T=await dene();if(!T){bozuk=true;de('olmadi','yavas');return false}TK=T;de('acik');return true}catch(e){console.warn('onar',e);de('olmadi','yukleme');return false}finally{P=null}})()}
  /* görüşme sürerken bilgisayar yetişemezse (oyun açıldı…) ses kesilmesin: önce bir alt hız, sonra hafif temizlik */
  async function alt(){if(P)return;ust=O.sr===24000?16000:0;const eski=TK;if(!ust){bozuk=true;TK=null;kapat(eski);de('olmadi','yavas');return}
    P=(async()=>{try{const T=await dene();if(!T){bozuk=true;TK=null;kapat(eski);de('olmadi','yavas');return false}TK=T;kapat(eski);bagla(dugum);de('acik');return true}catch(e){console.warn('onar',e);return !!TK}finally{P=null}})();await P}
  function rapor(d){if(d.az<0&&!d.kes)return;if(atla>0){atla--;return}kotu.push(d.kes);if(kotu.length>6)kotu.shift();O.kes=(O.kes||0)+d.kes;if(kotu.reduce((a,b)=>a+b,0)>=7){kotu=[];alt()}}
  async function dugumKur(ctx,dur){if(!TK)return null;clearTimeout(kap);if(!ctx._onar){await ctx.audioWorklet.addModule('onar-worklet.js?v='+V);ctx._onar=1}
    const n=new AudioWorkletNode(ctx,'toplanti-onar',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1],channelCount:1,channelCountMode:'explicit',processorOptions:{dur:!!dur}});
    n.port.onmessage=e=>{if(dugum===n)rapor(e.data)};n.destroy=()=>{try{n.port.postMessage({bit:1})}catch{}if(dugum===n)dugum=null};dugum=n;bagla(n);return n}
  let durB=null;const dur=b=>{b=!!b;if(!dugum)return;if(durB===b&&dugum._d===b)return;durB=b;dugum._d=b;dugum.port.postMessage({dur:b});if(!b)atla=2};
  function birak(ms){clearTimeout(kap);kap=setTimeout(()=>{if(dugum||P)return;kapat(TK);TK=null;if(!bozuk)de('')},ms||0)}
  /* kullanıcı ayarı yeniden açtı → baştan dene (ilk ölçüm bilgisayar meşgulken yapılmış olabilir) */
  const yeniden=()=>{if(O.st==='olmadi'){bozuk=false;ust=24000;O.st=O.neden=''}};
  return Object.assign(O,{can,yeniden,start,hazir:()=>!!TK,dugum:dugumKur,dur,birak})
})();
window.Onar=Onar;
