/* Toplantı — AKAN ALTYAZI (2026-12-26, ek 167; kullanıcı: “altyazılar aşırı kötü, çok geç anlıyor, çok geç çeviriyor”).
   Neden geçti: Google ve Whisper cümleyi bekliyordu. Bu motor konuşurken yazar: her 320 ms'de yalnız yeni sesi işler (akar-isci.js, 70 MB, işlemciyle).
   Biri altyazıyı açınca bilgisayarda kendiliğinden bir kez iner; inene kadar tarayıcınınki (Google) sürer. Telefonda, İngilizcede, yetişemeyen bilgisayarda da Google.
   Sesi ve cümle bölmeyi yazi.js yapar (Yazi.dinle); burası yalnız motoru yönetir. Whisper açıksa cümle bitince arkadan düzeltir.
   Akar.st · hazir · hazirla() · ses(id,u,a) · bit(id) · at(id) · soz([ad]) · cikti(id,metin,bitti) · degisti() */
const Akar=(()=>{
  const cfg={ort:'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.27.0/dist/',model:'https://huggingface.co/mihuai/turkish-stt-66m-v2/resolve/e93f4b6269d2b13329e0c031c9fdb6d1f2b29e7a/',dene:'vendor/yazi/deneme.pcm',yavas:.7,geri:3};
  const O={st:'',yuzde:0,cikti:null,degisti:null};let W=null,geri=0,bosT=0,szT='',dn=0;
  const olur=()=>!(matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<=900)&&typeof WebAssembly==='object'&&typeof AudioWorkletNode==='function'&&!navigator.connection?.saveData;
  const de=st=>{if(O.st===st)return;O.st=st;try{O.degisti?.()}catch(e){console.warn('akar',e)}};
  function hazirla(){clearTimeout(bosT);if(W||O.st)return;if(!olur()){de('yok');return}de('iniyor');O.yuzde=0;try{navigator.storage?.persist?.()}catch{}
    try{W=new Worker('akar-isci.js?v=1',{type:'module'})}catch(e){coz(e.message);return}const w=W;w.onerror=e=>{if(W===w)coz(e.message||'işçi açılamadı')};
    w.onmessage=e=>{const m=e.data;if(W!==w)return;if(m.t==='yazi')O.cikti?.(m.s,m.x,!!m.son);else if(m.t==='inen'){const y=Math.min(99,Math.floor(m.a/m.b*100));if(y!==O.yuzde){O.yuzde=y;O.ilerle?.()}}else if(m.t==='kur')de('kuruluyor')
      else if(m.t==='hazir'){dn=0;if(m.oran>cfg.yavas){kapat();de('yavas')}else de('hazir')}else if(m.t==='bozuk'){console.warn('akar sınama',m.x);kapat();de('yavas')}
      else if(m.t==='geri'){/* bilgisayar başka işe gömüldü, konuşmaya yetişemiyor → tarayıcınınkine dön */if(m.sn>cfg.geri&&++geri>4){kapat();de('yavas')}else if(m.sn<=cfg.geri)geri=0}else if(m.t==='hata')coz(m.m)};
    w.postMessage({t:'yukle',cfg:{...cfg,dene:new URL(cfg.dene,location.href).href}});szT=''}
  /* indirme yarıda kaldıysa bir kez daha dene, sonra bu görüşmede uğraşma */
  function coz(m){console.warn('akar',m);kapat();de('hata');if(++dn<2)setTimeout(()=>{if(O.st==='hata'&&C.in){de('');hazirla()}},8e3)}
  function kapat(){W?.terminate();W=null;geri=0;szT=''}
  const yolla=(m,t)=>W?.postMessage(m,t||[]);
  /* görüşme bitince belleği boşalt */
  function dinlen(){clearTimeout(bosT);bosT=setTimeout(()=>{if(!C.in){kapat();dn=0;if(O.st!=='yok')de('')}},6e4)}
  return{hazirla,dinlen,olur,ses:(s,u,a)=>yolla({t:'ses',s,u,a},[a.buffer]),bak:s=>yolla({t:'bak',s}),bit:s=>yolla({t:'bit',s}),at:s=>yolla({t:'at',s}),soz:l=>{const x=l.join();if(x!==szT&&W){szT=x;yolla({t:'soz',l})}},
    get st(){return O.st},get hazir(){return O.st==='hazir'},get yuzde(){return O.yuzde},set cikti(f){O.cikti=f},set degisti(f){O.degisti=f},set ilerle(f){O.ilerle=f},_c:cfg,_o:O,_de:de,_kapat:kapat}})();
