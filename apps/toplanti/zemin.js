/* 🖼️ Kamera arka planı (2026-12-26, ek 155; kullanıcı: “arkandaki oda bulanık olur ya da yerine resim koyarsın… loş odada görüntüyü aydınlatma… görüntü bilgisayarından çıkmadan”).
   S.zem '' | az | cok | <hazır resim> | ben (kendi resmin, IndexedDB 'toplanti-zemin') · S.isik loş odayı aydınlat. İkisi de cihaza özel (eşitlenmez).
   buildCam (index.html) ham kamera izini Zemin.sar(iz)'den geçirir; dönen iz durunca ham iz ve işçi de kapanır. İşin kendisi zemin-isci.js'te.
   Zemin.can() · gerek() · sar(iz) · sec(k) · isik(b) · html() ayar sayfası. */
const Zemin=(()=>{
  const V='1',YOL='vendor/zemin/',HAZIR=[['loft','Pencere'],['oda','Çalışma odası'],['kafe','Kafe'],['gol','Göl'],['agac','Ağaçlar']];
  let T=null,kap='',haber=0;
  const AKIS=()=>typeof MediaStreamTrackProcessor==='function'&&typeof MediaStreamTrackGenerator==='function'&&!MOBILE;/* telefonda kare yönü (dik/yatay) <video>'dan geçince doğru gelir */
  const SIMD=(()=>{try{return WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]))}catch(e){return false}})();
  const can=()=>SIMD&&typeof OffscreenCanvas==='function'&&typeof WebAssembly==='object'&&typeof WebGL2RenderingContext==='function'&&typeof createImageBitmap==='function'&&(AKIS()||!!HTMLCanvasElement.prototype.captureStream);
  const gerek=()=>can()&&(!!S.zem||!!S.isik);
  /* kendi resmin */
  let DB=null;const db=()=>DB||(DB=new Promise((ok,no)=>{const r=indexedDB.open('toplanti-zemin',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>ok(r.result);r.onerror=()=>{DB=null;no(r.error)}}));
  const is=(m,f)=>db().then(d=>new Promise((ok,no)=>{const q=f(d.transaction('f',m).objectStore('f'));q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)}));
  async function resim(k){if(!k||k==='az'||k==='cok')return null;try{const b=k==='ben'?await is('readonly',s=>s.get('ben')):await(await fetch(YOL+k+'.webp?v='+V)).blob();return b?await createImageBitmap(b):null}catch(e){console.warn('zemin resim',e);return null}}
  async function ayarla(){if(!T)return;const t=T,k=S.zem||'';t.w.postMessage({t:'ayar',v:V,a:{zem:k,isik:!!S.isik}});const b=await resim(k);if(t!==T||(S.zem||'')!==k){b?.close();return}t.w.postMessage({t:'resim',b},b?[b]:[])}
  function sar(ham){if(!gerek()||ham.kind!=='video')return ham;let w;try{w=new Worker('zemin-isci.js?v='+V)}catch(e){console.warn('zemin',e);throw Error('Arka plan açılamadı')}
    const t={w,ham,cik:null,video:null,bitti:false};let iz;
    const bit=()=>{if(t.bitti)return;t.bitti=true;try{ham.stop()}catch{}if(t.video)t.video.srcObject=null;setTimeout(()=>w.terminate(),50);if(T===t)T=null};
    if(AKIS()){const p=new MediaStreamTrackProcessor({track:ham}),u=new MediaStreamTrackGenerator({kind:'video'});iz=u;w.postMessage({t:'akis',r:p.readable,w:u.writable},[p.readable,u.writable])}
    else{const v=t.video=document.createElement('video'),c=document.createElement('canvas'),x=c.getContext('2d',{alpha:false});v.muted=v.playsInline=true;v.srcObject=new MediaStream([ham]);v.play().catch(()=>{});
      const s=ham.getSettings();c.width=s.width||640;c.height=s.height||480;x.fillRect(0,0,c.width,c.height);let st=c.captureStream(0);iz=st.getVideoTracks()[0];const el=typeof iz.requestFrame==='function'?iz:typeof st.requestFrame==='function'?st:null;if(!el){st=c.captureStream(30);iz=st.getVideoTracks()[0]}
      let mes=false,sonT=-1;t.tik=async()=>{if(mes||t.bitti||v.readyState<2||v.currentTime===sonT)return;mes=true;sonT=v.currentTime;try{const b=await createImageBitmap(v);w.postMessage({t:'kare',b},[b])}catch{mes=false}};
      t.cizdi=b=>{mes=false;if(!b||t.bitti)return;if(c.width!==b.width||c.height!==b.height){c.width=b.width;c.height=b.height}x.drawImage(b,0,0);b.close();el?.requestFrame()};w.postMessage({t:'tik'})}
    w.onmessage=e=>{const d=e.data;if(d.t==='tik')t.tik?.();else if(d.t==='cik')t.cizdi?.(d.b);else if(d.t==='olcum')t.olc?.(d);else if(d.t==='hazir')Z.st='acik';else if(d.t==='hata'){console.warn('zemin',d.m);Z.st='hata';if(Date.now()-haber>6e4){haber=Date.now();toast(S.zem?'Arka plan hazırlanamadı. Odan görünmesin diye yüzün de görünmüyor.':'Görüntü aydınlatılamadı','Kapat',()=>{S.isik=false;sec('')})}}};
    w.onerror=e=>w.onmessage({data:{t:'hata',m:e.message||'işçi açılamadı'}});
    const dur=iz.stop.bind(iz);iz.stop=()=>{dur();bit()};
    ham.addEventListener('ended',()=>{if(t.bitti)return;iz.stop();iz.dispatchEvent(new Event('ended'))});
    const gs=iz.getSettings.bind(iz);iz.getSettings=()=>({...ham.getSettings(),...gs(),deviceId:ham.getSettings().deviceId});
    T=t;Z.st='hazirlaniyor';ayarla();return iz}
  async function uygula(){save();if(!L.cam)return;if(gerek()&&T&&!T.bitti){ayarla();return}try{await buildCam()}catch(e){toast(errTxt(e,'Kamera'))}
    const v=$('#stv');if(v&&L.cam)v.srcObject=new MediaStream([L.cam])}
  function boya(){$$('[data-zem]').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.zem===(S.zem||''))));$$('[data-a=isik]').forEach(b=>b.setAttribute('aria-checked',String(!!S.isik)))}
  function sec(k){S.zem=k;boya();return uygula()}
  function isik(b){S.isik=b;boya();return uygula()}
  async function yukle(){const i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=async()=>{const f=i.files[0];if(!f)return;
      try{const b=await createImageBitmap(f),o=Math.min(1,1920/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*o);c.height=Math.round(b.height*o);c.getContext('2d').drawImage(b,0,0,c.width,c.height);b.close();
        const q=await new Promise(r=>c.toBlob(r,'image/jpeg',.88));await is('readwrite',s=>s.put(q,'ben'));await kendi();await sec('ben')}catch(e){console.warn(e);toast('Bu resim açılamadı, başka bir resim dene')}};i.click()}
  async function kendi(){try{const b=await is('readonly',s=>s.get('ben'));if(kap)URL.revokeObjectURL(kap);kap=b?URL.createObjectURL(b):'';const e=$('.zm-l [data-zem=ben]');if(e){e.hidden=!kap;if(kap)$('img',e).src=kap}const y=$('.zm-l [data-zy] span');if(y)y.textContent=kap?'Resmi değiştir':'Resim seç'}catch{}}
  const IK={yok:'<circle cx="12" cy="12" r="8"/><path d="M6.4 6.4l11.2 11.2"/>',az:'<circle cx="12" cy="9" r="3.2"/><path d="M5.5 19c.6-3.6 3.2-5.4 6.5-5.4s5.9 1.8 6.5 5.4"/><path d="M4 6h.01M4 11h.01M20 6h.01M20 11h.01" stroke-width="2.4"/>',cok:'<circle cx="12" cy="9" r="3.2"/><path d="M5.5 19c.6-3.6 3.2-5.4 6.5-5.4s5.9 1.8 6.5 5.4"/><path d="M3 4h.01M3 8h.01M3 12h.01M6.5 6h.01M6 10h.01M21 4h.01M21 8h.01M21 12h.01M17.5 6h.01M18 10h.01" stroke-width="2.4"/>',ekle:'<path d="M12 6v12M6 12h12"/>'};
  const sv=k=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IK[k]}</svg>`;
  function html(){if(!can())return'';const d=(k,ad,ic,x='')=>`<button type="button" role="radio" data-zem="${k}" aria-checked="${(S.zem||'')===k}"${x}>${ic}<span>${ad}</span></button>`;setTimeout(kendi);
    return`<span class="lb" id="zmL">Arka plan</span><div class="zm-l" role="radiogroup" aria-labelledby="zmL">${d('','Kapalı',`<i>${sv('yok')}</i>`)}${d('az','Az bulanık',`<i>${sv('az')}</i>`)}${d('cok','Bulanık',`<i>${sv('cok')}</i>`)}${HAZIR.map(([k,n])=>d(k,n,`<img src="${YOL}${k}-k.webp?v=${V}" alt="" loading="lazy">`)).join('')}${d('ben','Benim resmim','<img alt="">',' hidden')}<button type="button" data-zy><i>${sv('ekle')}</i><span>Resim seç</span></button></div>
      <p class="hint">Bu cihazda işlenir, görüntün başka yere gitmez.</p>
      <div class="opt" style="margin-top:14px"><div><b>Loş odayı aydınlat</b><small>Oda karanlıksa yüzün daha aydınlık görünür.</small></div><button class="sw" role="switch" data-a="isik" aria-checked="${!!S.isik}" aria-label="Loş odayı aydınlat"></button></div>`}
  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-zem],[data-zy]');if(!b)return;if('zy' in b.dataset)yukle();else sec(b.dataset.zem)});
  document.addEventListener('keydown',e=>{const b=e.target.closest?.('.zm-l [data-zem]');if(!b||!/^Arrow/.test(e.key))return;e.preventDefault();const l=$$('.zm-l [data-zem]:not([hidden])'),n=l[(l.indexOf(b)+(/Right|Down/.test(e.key)?1:-1)+l.length)%l.length];n.focus();n.click()});
  const olc=()=>new Promise(r=>{if(!T)return r(null);T.olc=r;T.w.postMessage({t:'olc'})});
  const Z={st:'',can,gerek,sar,sec,isik,html,olc,get acik(){return!!T},/* işlenmemiş kamera izi (onde.js) */get ham(){return T?.ham}};return Z})();
