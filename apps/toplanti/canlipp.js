/* 🎞 Hareketli profil resmi (2026-12-24, kullanıcı: “hareketli pp ekle”). GIF, hareketli WebP/PNG ya da kısa video → 192 px kare, en çok 4 sn, sessiz hareketli WebP.
   Saklama (yayındaki sunucu kuralı değişmeden): profil alanı `ph` = DURAN kare (küçük JPEG) + adres eki `#a=<kimlik>`. Tarayıcı eki yok sayar → eski sürüm ve duran gösterilen yerler
   fotoğrafı görür. Hareketli dosya kişiye özgü kodlu toplanti/<kod>/files/<kimlik>_0 {d base64} içinde (Bio ile aynı yöntem; dosya yazıldıktan sonra değiştirilemez, kimliği sadece
   sahibinin profilinde durur → başkası değiştiremez). Profil belgesi her “çevrimiçi” yenilemesinde yeniden iner, bu yüzden hareketli dosya profile gömülmez.
   Gösterme: avatar() her zaman duran kareyi yazar + data-an; dosya bir kez iner (IndexedDB'de saklanır), hazır olunca src değişir.
   Telefon Sade'de sadece profil kartı, sohbet başlığı, profil düzenleme ve görüşmede oynar; “az hareket”te hiç oynamaz. */
window.Canli=(()=>{
  const RX=/#a=([a-z0-9]{16})$/,SZ=192,FPS=15,SEC=4,MAX=620*1024,U=new Map(),W=new Map(),BAD=new Map();
  const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='off';
  const idOf=ph=>String(ph||'').slice(-19).match(RX)?.[1]||'',still=ph=>String(ph||'').replace(RX,'');
  const code=u=>{let h=2166136261;for(const c of 'pp:'+u)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;let x=h.toString(36).toUpperCase();for(const c of u.slice(-4))x+=(c.charCodeAt(0)%36).toString(36).toUpperCase();return x.slice(-6).padStart(6,'P')};
  const files=async u=>(await Chat.db()).collection('toplanti').doc(code(u)).collection('files');

  /* ── yerel saklama ── */
  let DB=null;const db=()=>DB||(DB=new Promise((r,j)=>{const q=indexedDB.open('toplanti-pp',1);q.onupgradeneeded=()=>q.result.createObjectStore('p');q.onsuccess=()=>r(q.result);q.onerror=()=>j(q.error)}).catch(()=>null));
  const idb=async(k,v)=>{const d=await db();if(!d)return null;return new Promise(r=>{try{const s=d.transaction('p',v?'readwrite':'readonly').objectStore('p'),q=v?s.put(v,k):s.get(k);q.onsuccess=()=>r(v||q.result||null);q.onerror=()=>r(null)}catch{r(null)}})};
  const okBuf=b=>b&&b.length>30&&b.length<=MAX+4096&&(String.fromCharCode(...b.subarray(0,4))==='RIFF'&&String.fromCharCode(...b.subarray(8,12))==='WEBP'||String.fromCharCode(...b.subarray(0,4))==='GIF8');
  const mk=(id,b)=>{const u=URL.createObjectURL(new Blob([b],{type:b[0]===71?'image/gif':'image/webp'}));U.set(id,u);return u};
  function load(u,id){if(U.has(id))return Promise.resolve(U.get(id));if(W.has(id))return W.get(id);if(Date.now()-(BAD.get(id)||0)<6e4)return Promise.resolve('');
    const p=(async()=>{const c=await idb(id);if(okBuf(c))return mk(id,c);const d=await(await files(u)).doc(id+'_0').get();if(!d.exists)throw new Error('yok');const s=atob(String(d.data().d||'')),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);if(!okBuf(b))throw new Error('biçim');idb(id,b);return mk(id,b)})()
      .catch(()=>{BAD.set(id,Date.now());return''}).finally(()=>W.delete(id));W.set(id,p);return p}

  /* ── göster ── */
  const WH='.pcard img[data-an],.ch-ha img[data-an],.tile img[data-an],.av img[data-an],.pf-av img[data-an],.st-me img[data-an]';let raf=0;
  function sweep(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;if(RM())return;for(const i of document.querySelectorAll(window.tpHafif?.()?WH:'img[data-an]')){const[u,id]=i.dataset.an.split('.'),x=U.get(id);if(x){if(i.src!==x)i.src=x;i.removeAttribute('data-an');i.dataset.anok=id}else if(!W.has(id)&&!(Date.now()-(BAD.get(id)||0)<6e4))load(u,id).then(v=>v&&sweep())}})}
  /* avatar() için: {src, ek öznitelik} */
  function img(ph,u){const id=/^[A-Za-z0-9]{6,60}$/.test(u||'')?idOf(ph):'';if(!id||RM())return[still(ph),''];const x=U.get(id);if(x&&!window.tpHafif?.())return[x,` data-anok="${id}"`];sweep();return[still(ph),` data-an="${u}.${id}"`]}

  /* ── hareketli WebP yaz: tarayıcının ürettiği tek kare WebP'leri (VP8/VP8L + ALPH) ANMF kutularına koyar ── */
  const u24=(a,o,v)=>{a[o]=v&255;a[o+1]=v>>8&255;a[o+2]=v>>16&255},cc=s=>[...s].map(c=>c.charCodeAt(0));
  const box=(t,d)=>{const n=d.length,o=new Uint8Array(8+n+(n&1));o.set(cc(t));new DataView(o.buffer).setUint32(4,n,true);o.set(d,8);return o};
  const join=l=>{const o=new Uint8Array(l.reduce((s,x)=>s+x.length,0));let i=0;for(const x of l){o.set(x,i);i+=x.length}return o};
  function chunks(b){const v=new DataView(b.buffer,b.byteOffset,b.length),o=[];for(let i=12;i+8<=b.length;){const t=String.fromCharCode(...b.subarray(i,i+4)),n=v.getUint32(i+4,true);if(t==='VP8 '||t==='VP8L'||t==='ALPH')o.push(b.subarray(i,i+8+n+(n&1)));i+=8+n+(n&1)}return o}
  function mux(fr,w,h){let al=false;const F=fr.map(([b,ms])=>{const c=chunks(b);if(!c.length)throw new Error('kare');al=al||c.some(x=>x[0]===65)||c.some(x=>x[3]===76);const hd=new Uint8Array(16);u24(hd,6,w-1);u24(hd,9,h-1);u24(hd,12,Math.max(20,Math.round(ms)));hd[15]=2;return box('ANMF',join([hd,...c]))});
    const x=new Uint8Array(10);x[0]=2|(al?16:0);u24(x,4,w-1);u24(x,7,h-1);const body=join([new Uint8Array(cc('WEBP')),box('VP8X',x),box('ANIM',new Uint8Array(6)),...F]),o=new Uint8Array(8+body.length);o.set(cc('RIFF'));new DataView(o.buffer).setUint32(4,body.length,true);o.set(body,8);return o}
  const cvs=()=>{const c=document.createElement('canvas');c.width=c.height=SZ;return c},put=(x,s,w,h)=>{const m=Math.min(w,h);x.clearRect(0,0,SZ,SZ);x.drawImage(s,(w-m)/2,(h-m)/2,m,m,0,0,SZ,SZ)};
  const enc=(c,q)=>new Promise((r,j)=>c.toBlob(async b=>b&&b.type==='image/webp'?r(new Uint8Array(await b.arrayBuffer())):j(new Error('webp')),'image/webp',q));

  /* hareketli mi? video → evet; GIF/WebP/PNG → birden çok kare varsa */
  async function isAnim(f){if(/^video\//.test(f.type))return true;if(!/^image\/(gif|webp|png|apng)$/.test(f.type))return false;const b=new Uint8Array(await f.slice(0,4e6).arrayBuffer());
    if(b[0]===71){let n=0;for(let i=0;i<b.length-3;i++)if(b[i]===0x21&&b[i+1]===0xF9&&b[i+2]===4&&++n>1)return true;return false}const s=new TextDecoder('latin1').decode(b.subarray(0,4e5));return b[0]===82?/^RIFF[\s\S]{4}WEBP[\s\S]*?ANIM/.test(s):s.includes('acTL')&&s.indexOf('acTL')<s.indexOf('IDAT')}
  /* kareleri sırayla verir: (kaynak, en, boy, süre ms) */
  async function gifFrames(f,cb,on){if(!window.ImageDecoder||!await ImageDecoder.isTypeSupported(f.type).catch(()=>false))throw new Error('coz');const d=new ImageDecoder({data:await f.arrayBuffer(),type:f.type});try{await d.tracks.ready;await d.completed;const n=d.tracks.selectedTrack.frameCount,st=1000/FPS;let t=0,at=0;
      for(let i=0;i<n&&t<SEC*1000;i++){const{image:v}=await d.decode({frameIndex:i}),du=Math.max(20,(v.duration||1e5)/1000);
        /* çok kare/sn'li GIF'te ara kareler atlanır, süreleri bir öncekine eklenir */
        if(t>=at-1){await cb(v,v.displayWidth,v.displayHeight,du);at=Math.max(at+st,t+st*.5)}else await cb(null,0,0,du);t+=du;v.close();on?.(Math.min(1,Math.max(i/n,t/SEC/1000)))}}finally{d.close()}}
  function vid(f){return new Promise((r,j)=>{const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';v.src=URL.createObjectURL(f);const t=setTimeout(()=>j(new Error('Bu video açılamadı.')),12e3);v.onloadeddata=()=>{clearTimeout(t);r(v)};v.onerror=()=>{clearTimeout(t);URL.revokeObjectURL(v.src);j(new Error('Bu video açılamadı. MP4 ya da WebM dene.'))}})}
  const seek=(v,t)=>new Promise(r=>{let k=setTimeout(r,1500);v.onseeked=()=>{clearTimeout(k);v.requestVideoFrameCallback&&!document.hidden?(k=setTimeout(r,60),v.requestVideoFrameCallback(()=>{clearTimeout(k);r()})):r()};v.currentTime=t});
  async function vidFrames(f,from,cb,on){const v=await vid(f);try{let D=v.duration;if(!isFinite(D)){await seek(v,1e7);D=v.currentTime||SEC;}const L=Math.min(SEC,Math.max(.2,D-from)),n=Math.max(2,Math.round(L*FPS));for(let i=0;i<n;i++){await seek(v,Math.min(D-.01,from+i*L/n));await cb(v,v.videoWidth,v.videoHeight,L*1000/n);on?.((i+1)/n)}}finally{URL.revokeObjectURL(v.src);v.removeAttribute('src')}}

  /* dosya → {b: hareketli WebP, still: dataURL}. Büyük çıkarsa kalite düşer, sonra her ikinci kare atılır */
  async function make(f,from=0,on){const c=cvs(),x=c.getContext('2d'),V=/^video\//.test(f.type);const RAW=[];let s0='';
    const cb=async(s,w,h,ms)=>{if(!s){if(RAW.length)RAW[RAW.length-1][1]+=ms;return}put(x,s,w,h);if(!s0){const j=cvs(),y=j.getContext('2d');y.fillStyle='#1B1D26';y.fillRect(0,0,SZ,SZ);y.drawImage(c,0,0);s0=j.toDataURL('image/jpeg',.82)}RAW.push([await createImageBitmap(c),ms])};
    try{V?await vidFrames(f,from,cb,p=>on?.(p*.6)):await gifFrames(f,cb,p=>on?.(p*.6))}catch(e){if(e.message==='coz'){/* çözücü yok (Safari): küçük GIF olduğu gibi */const b=new Uint8Array(await f.arrayBuffer());if(b[0]!==71||b.length>MAX)throw new Error('Bu tarayıcı bunu çeviremiyor. 600 KB’tan küçük bir GIF dene ya da bilgisayardan ekle.');const bm=await createImageBitmap(f);const j=cvs();put(j.getContext('2d'),bm,bm.width,bm.height);return{b,still:j.toDataURL('image/jpeg',.82)}}throw e}
    if(RAW.length<2)throw new Error('Bu dosya hareketli değil.');
    let l=RAW;try{for(const q of[.72,.55,.4,.3]){const o=[];for(const[i,ms]of l){x.clearRect(0,0,SZ,SZ);x.drawImage(i,0,0);o.push([await enc(c,q),ms]);on?.(.6+.4*o.length/l.length)}const b=mux(o,SZ,SZ);if(b.length<=MAX)return{b,still:s0};if(l.length>30)l=l.filter((_,i)=>i%2===0).map(([i,ms],k)=>[i,ms+(RAW[k*2+1]?.[1]||0)])}
      throw new Error('Bu görüntü çok karışık, daha kısa bir şey dene.')}catch(e){throw e.message==='webp'?new Error('Bu tarayıcı hareketli resim yapamıyor. Bilgisayardan (Chrome/Edge) ekle, burada da görünür.'):e}finally{RAW.forEach(r=>r[0].close?.())}}
  const nid=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>(b%36).toString(36)).join('');
  /* sunucuya yükle → `ph` değeri */
  async function upload(u,m){const id=nid();let s='';for(let i=0;i<m.b.length;i+=32768)s+=String.fromCharCode.apply(null,m.b.subarray(i,i+32768));await(await files(u)).doc(id+'_0').set({d:btoa(s)});idb(id,m.b);mk(id,m.b);return m.still+'#a='+id}
  return{img,still,idOf,isAnim,make,upload,sweep,vid,SEC,_code:code,_mux:mux,_url:id=>U.get(id)}
})();
