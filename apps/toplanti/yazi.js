/* Toplantı — ÇOK DOĞRU ALTYAZI (2026-12-26, ek 156; kullanıcı: “altyazıyı mükemmel hale getir, her dediğimi 0 hata anlasın”).
   Açıkken konuşma Google yerine bu bilgisayarın ekran kartında yazıya dökülür (yazi-isci.js, Whisper large-v3-turbo). Bir kez ~560 MB iner. Yalnız bilgisayar + WebGPU.
   Konuşma sessizlikten bölünür; sürerken ara ara (canlı), bitince bir kez de bütün cümle yazılır. Konuşulanlara katılanların adları + “Özel kelimeler” ipucu verilir.
   Model sessizlikte uydurur (“Altyazı M.K.”) → ses yoksa hiç sorulmaz, bilinen uydurmalar `temiz()` ile atılır.
   Yazi.acik · hazir · st · bak() bu cihaz uygun mu · ac(b) · hazirla() · dinle(u,iz) / birak(u) · ayar() ayar satırları · yaz geri çağrısı: Yazi.cikti(u,id,metin,bitti). */
const Yazi=(()=>{
  const $=(s,r=document)=>r.querySelector(s),K='toplanti:yz',KS='toplanti:ccsoz',MB=560;
  const cfg={lib:'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js',model:'onnx-community/whisper-large-v3-turbo',rev:'360ebcde2559d60bb474678be3c1de9ef347d01a',dev:'webgpu',dt:{encoder_model:'q4f16',decoder_model_merged:'q4f16'},yavas:3500,kur:12e4,takil:15e3};
  const O={st:'',yuzde:0,neden:'',ms:0,cikti:null,degisti:null};let W=null,bek=0,ctx=null,no=0,is=null,uygun=null,bos=0,bosT=0,mod=null;const S=new Map(),Q=[];
  const acik=()=>lsg(K,0)===1,tel=()=>matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<=900;
  const de=(st,neden)=>{O.st=st;O.neden=neden||'';ciz();try{O.degisti?.()}catch(e){console.warn('yazi',e)}};
  /* bu cihaz çalıştırabilir mi: gerçek ekran kartı + 16 bit hesap */
  const bak=()=>uygun??=(async()=>{if(cfg.dev!=='webgpu')return'';if(tel())return'Bilgisayarda açılabilir.';if(!navigator.gpu)return'Bu tarayıcıda çalışmaz; güncel Chrome ya da Edge gerekir.';
    const a=await navigator.gpu.requestAdapter({powerPreference:'high-performance'}).catch(()=>null);if(!a||a.info?.isFallbackAdapter||!a.features.has('shader-f16'))return'Bu bilgisayarın ekran kartı yetmiyor.';return''})();
  /* ── yükleme ── */
  async function hazirla(){if(W||O.st==='yavas'||!acik())return;clearTimeout(bosT);de('iniyor');O.yuzde=0;const n=await bak();if(n){de('yok',n);return}if(W||!acik())return;
    try{navigator.storage?.persist?.()}catch{}
    W=new Worker('yazi-isci.js?v=1',{type:'module'});const w=W;w.onerror=e=>{if(W===w)coz(e.message||'işçi açılamadı')};
    w.onmessage=e=>{const m=e.data;if(W!==w)return;if(m.t==='inen'){if(O.st==='iniyor'&&m.b>5e7){O.yuzde=Math.min(99,Math.floor(m.a/m.b*100));ciz()}}else if(m.t==='kur'){de('kuruluyor');bekci(cfg.kur)}
      else if(m.t==='hazir'){clearTimeout(bek);O.ms=m.ms;lss('toplanti:yzin',1);if(m.ms>cfg.yavas){kapat();de('yavas','Bu bilgisayarda konuşmaya yetişemiyor; normal altyazı sürüyor.')}else de('hazir')}
      else if(m.t==='bozuk'){console.warn('yazi sınama',m.x);kapat();de('yavas','Bu bilgisayarın ekran kartında doğru çalışmadı; normal altyazı sürüyor.')}else if(m.t==='yazi')bitti(m);else if(m.t==='hata'){if(m.no&&is?.no===m.no){console.warn('yazi',m.m);if(++bos>=3)coz(m.m);else{is=null;sira()}}else coz(m.m)}};
    w.postMessage({t:'yukle',cfg})}
  function coz(m){console.warn('yazi',m);kapat();de('hata','İndirme ya da kurulum yarıda kaldı.')}
  /* ekran kartı takılırsa sonsuza dek bekleme → normal altyazıya dön */
  function bekci(ms){clearTimeout(bek);bek=setTimeout(()=>{kapat();de('yavas','Bu bilgisayarda konuşmaya yetişemiyor; normal altyazı sürüyor.')},ms)}
  function kapat(){clearTimeout(bek);[...S.keys()].forEach(u=>birak(u,1));Q.length=0;is=null;bos=0;W?.terminate();W=null}
  /* görüşme bitince belleği boşalt */
  function dinlen(){[...S.keys()].forEach(u=>birak(u));clearTimeout(bosT);bosT=setTimeout(()=>{if(!C.in&&O.st==='hazir'){kapat();de('')}},6e4)}
  function ac(b){lss(K,b?1:0);if(b){if(O.st!=='iniyor'&&O.st!=='hazir'){de('');hazirla()}}else{kapat();de('')}ciz()}
  async function sil(){kapat();lss(K,0);lss('toplanti:yzin',0);try{const c=await caches.open('transformers-cache');for(const k of await c.keys())if(k.url.includes(cfg.model))await c.delete(k)}catch{}de('');toast('İndirilen altyazı modeli silindi')}
  /* ── dinleme: konuşma parçaları ── */
  async function dinle(u,iz){const e=S.get(u);if(e&&e.iz===iz)return;if(e)birak(u);const s={u,iz,on:true,pre:[],p:null,nf:.004,konus:0};S.set(u,s);
    try{if(!ctx||ctx.state==='closed'){ctx=new AudioContext({sampleRate:16000});mod=ctx.audioWorklet.addModule('yazi-worklet.js?v=1')}if(ctx.state==='suspended')ctx.resume().catch(()=>{});await mod;if(!s.on)return;
      s.src=ctx.createMediaStreamSource(new MediaStream([iz]));s.w=new AudioWorkletNode(ctx,'toplanti-yazi',{numberOfOutputs:0,channelCount:1,channelCountMode:'explicit'});s.w.port.onmessage=e=>parca(s,e.data);s.src.connect(s.w)}
    catch(err){console.warn('yazi dinle',err);if(S.get(u)===s)S.delete(u)}}
  function birak(u,at){const s=S.get(u);if(!s)return;s.on=false;S.delete(u);try{s.src?.disconnect();s.w.port.onmessage=null;s.w.disconnect()}catch{}if(s.p&&!at)kes(s)}
  const rms=a=>{let t=0;for(const v of a)t+=v*v;return Math.sqrt(t/a.length)};
  function parca(s,a){if(!s.on||s.u===me&&(!L.micOn||Soz.fis))return;const r=rms(a);
    /* gürültü tabanı: iner hemen, çıkar yavaş */
    s.nf=r<s.nf?s.nf*.7+r*.3:Math.min(.03,s.nf*1.012+1e-6);const ses=r>Math.max(.005,s.nf*2.6)&&(s.u!==me||!L.an||(s.tz=Math.max(level(L.an),(s.tz||0)*.6))>.02);
    if(!s.p){s.pre.push(a);if(s.pre.length>5)s.pre.shift();s.konus=ses?s.konus+1:0;if(s.konus>=2){s.p={id:Math.random().toString(36).slice(2,10),b:s.pre.slice(),v:2,sus:0,son:'',at:performance.now()};s.pre=[]}return}
    const p=s.p;p.b.push(a);if(ses){p.v++;p.sus=0}else p.sus++;
    if(p.sus>=7||p.b.length>180&&p.sus>=1||p.b.length>=270){kes(s);return}
    sira()}
  function kes(s){const p=s.p;s.p=null;s.konus=0;if(p.v>=3)Q.push({u:s.u,p,a:birles(p.b),son:true});sira()}
  function birles(b){const o=new Float32Array(b.length*1600);b.forEach((x,i)=>o.set(x,i*1600));return o}
  /* ── sıra: önce biten cümleler, boşta kalınca süren konuşmanın canlı hâli ── */
  function sira(){if(is||O.st!=='hazir'||!W)return;let g=Q.shift();
    if(!g){const n=performance.now(),s=[...S.values()].filter(s=>s.p&&s.p.v>=5&&n-s.p.at>Math.max(700,O.ms)).sort((a,b)=>a.p.at-b.p.at)[0];if(!s)return;g={u:s.u,p:s.p,a:birles(s.p.b)}}
    g.no=++no;is=g;bekci(cfg.takil);W.postMessage({t:'yaz',no:g.no,a:g.a,dil:lsg('toplanti:cclang','tr-TR')==='en-US'?'en':'tr',ipucu:ipucu()},[g.a.buffer])}
  function bitti(m){const g=is;if(!g||g.no!==m.no)return;is=null;clearTimeout(bek);bos=0;O.ms=O.ms*.7+m.ms*.3;g.p.at=performance.now();const x=temiz(m.x,g.p);
    if(g.son){const y=x||g.p.son;if(y)O.cikti?.(g.u,g.p.id,y,true)}else if(x&&x!==g.p.son){g.p.son=x;O.cikti?.(g.u,g.p.id,x,false)}
    /* bilgisayar başka işe (oyun) gömüldü, yetişemiyor → normal altyazıya dön */
    if(Q.length>8){kapat();de('yavas','Bilgisayar şu an yetişemiyor; normal altyazı sürüyor.');return}sira()}
  /* yalnız bütün cümle buysa atılır; “Teşekkürler” gibi gerçekten söylenebilenler ancak ses çok kısaysa */
  const UYD=/^((bizi )?izlediğiniz için (çok )?teşekkür(ler| ederim| ederiz)?|abone ol(mayı|un|up)? .*|(videoyu )?beğenmeyi .*unutmayın|alt ?yazı(lar)? ?: .*|thanks? (you )?for watching|subtitles? by .*|bir sonraki videoda görüşmek üzere)$/,KISA=/^(teşekkürler|teşekkür ederim|you|thank you|bye|hoşça kalın)$/;
  function temiz(x,p){x=String(x||'').replace(/\s+/g,' ').replace(/^[-–.…\s]+/,'').trim();if(!x||!/[\p{L}\p{N}]/u.test(x))return'';
    const s=x.toLocaleLowerCase('tr').replace(/[.!?,…"“”]/g,'').trim();if(/^[Aa]lt ?[Yy]azı\s+\p{Lu}\.?\s?\p{Lu}\.?$/u.test(x)||UYD.test(s)||KISA.test(s)&&p.v<4)return'';
    if(s.includes('geçebilecek isimler'))return'';if(x.length>12+p.v*3.2)return''; /* saniyede ~32 harften hızlısı uydurma */
    if(/(\S+(?: \S+){0,4})(?: \1){4,}/u.test(s))return'';return x}
  /* ── özel kelimeler + katılanların adları ── */
  const soz=()=>String(lsg(KS,'')||'').split(/[,\n]/).map(x=>x.trim()).filter(Boolean).slice(0,40);
  function ipucu(){const a=[...new Set([C.name,...[...P.values()].map(p=>p.name),...soz()].map(x=>String(x||'').replace(/[<>|]/g,'').trim()).filter(x=>x.length>1))].join(', ').slice(0,360);return a?`Konuşmada geçebilecek isimler ve kelimeler: ${a}.`:''}
  /* ── ayar ── */
  const acikla=()=>{const s=O.st;return s==='iniyor'?`İndiriliyor · %${O.yuzde}`:s==='kuruluyor'?'Hazırlanıyor…':s==='hazir'?'Hazır. Sesin bu bilgisayardan çıkmadan yazıya dökülür.':O.neden||(lsg('toplanti:yzin',0)?'Sesin bu bilgisayardan çıkmadan yazıya dökülür.':`Bir kez ${MB} MB iner. Sesin bu bilgisayardan çıkmaz.`)};
  const ayar=()=>`<div class="opt" style="margin-top:14px"><div><b>Çok doğru altyazı</b><small id="yzA" role="status">${esc(acikla())}</small></div><button class="sw" role="switch" data-yz="ac" aria-checked="${acik()}" aria-label="Çok doğru altyazı"></button></div>
    <div id="yzB">${alt()}</div>`;
  const alt=()=>(O.st==='hata'?'<button type="button" class="btn sec" data-yz="tekrar" style="margin-top:10px">Yeniden dene</button>':'')+(!acik()&&lsg('toplanti:yzin',0)?`<button type="button" class="btn sec" data-yz="sil" style="margin-top:10px">İndirileni sil (${MB} MB)</button>`:'')
    +(acik()?`<label class="lb" for="yzS" style="margin-top:14px">Özel kelimeler</label><input id="yzS" class="in" maxlength="400" autocomplete="off" placeholder="Mokoko, Valorant, Elazığ" value="${esc(soz().join(', '))}"><p class="hint">İsimleri ve sık geçen kelimeleri virgülle yaz; doğru tanınır.</p>`:'');
  let alT='';function ciz(){const a=$('#yzA');if(!a)return;const x=acikla();if(a.textContent!==x)a.textContent=x;const s=$('[data-yz=ac]');s?.setAttribute('aria-checked',String(acik()));const k=O.st+acik();if(k!==alT||!$('#yzB').innerHTML){alT=k;if(document.activeElement?.id!=='yzS')$('#yzB').innerHTML=alt()}}
  document.addEventListener('click',async e=>{const b=e.target.closest?.('[data-yz]');if(!b)return;const a=b.dataset.yz;if(a==='sil')sil();else if(a==='tekrar'){de('');hazirla()}else if(a==='ac'){if(acik()){ac(false);return}const n=await bak();if(n){O.neden=n;ciz();toast(n);return}ac(true)}});
  document.addEventListener('change',e=>{if(e.target.id==='yzS')lss(KS,e.target.value.slice(0,400))});
  return{bak,ac,hazirla,dinle,birak,dinlen,ayar,ipucu,get acik(){return acik()},get hazir(){return O.st==='hazir'},get st(){return O.st},set cikti(f){O.cikti=f},set degisti(f){O.degisti=f},_c:cfg,_o:O,_s:S,_temiz:temiz,_parca:parca,_q:Q}})();
