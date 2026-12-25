/* Tanıtım filminin uygulama çekimleri: GERÇEK Toplantı uygulamasını sahte hesaplarla açar, saati kare kare ilerletip görüntü alır
   (bilgisayar ne kadar yavaş olursa olsun hareket akıcı çıkar).
   Kullanım: repo kökünde `python3 -m http.server 8811`, sonra KAM=<kamera kareleri> node cekim.js <sahne|sahne,sahne|hepsi> [çıktı klasörü]. Sahneler: sahneler.js
   Nasıl: Chrome --enable-begin-frame-control → her kareyi biz isteriz (CSS/WAAPI saati); Date/performance/setTimeout/rAF sayfada sanal. */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');const FF=require('../../audit/tp-test/fakefs.js');
const URL_=process.env.TP_URL||'http://localhost:8811/apps/toplanti/';
const KABA=+process.env.KABA||0; /* KABA=30: hızlı ön bakış, 30 karede bir görüntü, düşük çözünürlük */
const RD=Date.now.bind(Date);let VT=0;Date.now=()=>VT||RD(); /* sahte Firestore'un sunucu saati de film saati olsun */
const K={deniz:{uid:'udenizaaaaaaaaaa1',name:'Deniz'},ece:{uid:'uecebbbbbbbbbbbbb2',name:'Ece'},mert:{uid:'umertcccccccccccc3',name:'Mert'},can:{uid:'ucanddddddddddddd4',name:'Can'}};
const SAAT=(base)=>{ /* sayfanın içinde çalışır */
  let V=base,id=1;const P0=base,T=new Map(),RAF=new Map(),D0=Date,real=window.setTimeout.bind(window);
  class D extends D0{constructor(...a){if(a.length)super(...a);else super(V)}static now(){return Math.floor(V)}}window.Date=D;
  Performance.prototype.now=function(){return V-P0};
  window.setTimeout=(f,ms=0,...a)=>{if(typeof f!=='function')return 0;T.set(++id,{f,a,at:V+Math.max(0,+ms||0)});return id};window.setInterval=(f,ms=0,...a)=>{T.set(++id,{f,a,at:V+Math.max(4,+ms||0),ev:Math.max(4,+ms||0)});return id};
  window.clearTimeout=window.clearInterval=i=>{T.delete(i)};window.requestAnimationFrame=f=>{RAF.set(++id,f);return id};window.cancelAnimationFrame=i=>{RAF.delete(i)};
  window.requestIdleCallback=f=>window.setTimeout(()=>f({didTimeout:false,timeRemaining:()=>9}),1);window.cancelIdleCallback=i=>T.delete(i);
  window.__tick=async dt=>{const hedef=V+dt;for(let n=0;n<400;n++){let b=null,bi=0;for(const[i,x]of T)if(x.at<=hedef&&(!b||x.at<b.at)){b=x;bi=i}if(!b)break;V=Math.max(V,b.at);if(b.ev)b.at=V+b.ev;else T.delete(bi);try{b.f(...b.a)}catch(e){console.error('zamanlayıcı',e.message)}await 0}
    V=hedef;const L=[...RAF.values()];RAF.clear();for(const f of L)try{f(V-P0)}catch(e){console.error('raf',e.message)}window.__kare?.(V-P0)};
  Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>16});Object.defineProperty(navigator,'deviceMemory',{get:()=>16});Object.defineProperty(document,'hasFocus',{value:()=>true});
  window.Worker=undefined;delete window.Worker;Object.defineProperty(window,'Notification',{value:class{static permission='denied';static requestPermission(){return Promise.resolve('denied')}}});
  /* yalancı rastgele: her çekim aynı çıksın */let s=12345;Math.random=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
async function ac(o={}){if(KABA)o={...o,dsf:o.tel?1.5:1}; /* o: {ben,w,h,dsf,tel,tema,ls,saat,kur(S)} */
  const S=FF.store(),ben=K[o.ben||'deniz'],base=o.saat?new Date(o.saat).getTime():RD();VT=base;
  for(const u of Object.values(K)){S.set('toplanti_ok/'+u.uid,{at:{__fv:'ts'}});S.set('toplanti_handles/'+u.name.toLowerCase(),{u:u.uid});S.set('toplanti_users/'+u.uid,{n:u.name,h:u.name.toLowerCase(),ph:o.ph?.[u.name.toLowerCase()]||'',on:{__ts:base},at:{__fv:'ts'},...(o.prof?.[u.name.toLowerCase()]||{})});for(const v of Object.values(K))if(v!==u)S.set(`toplanti_users/${u.uid}/friends/${v.uid}`,{s:'ok'})}
  const b=await chromium.launch({args:['--enable-begin-frame-control','--run-all-compositor-stages-before-draw','--disable-new-content-rendering-timeout','--disable-threaded-animation','--disable-threaded-scrolling','--disable-checker-imaging','--disable-image-animation-resync','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--font-render-hinting=none','--force-color-profile=srgb','--hide-scrollbars','--force-device-scale-factor='+(o.dsf||2),`--window-size=${o.w},${o.h}`,'--autoplay-policy=no-user-gesture-required']});
  const c=await b.newContext({viewport:{width:o.w,height:o.h},deviceScaleFactor:o.dsf||2,locale:'tr-TR',timezoneId:'Europe/Istanbul',...(o.tel?{isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'}:{})});
  const p=await c.newPage();p.on('pageerror',e=>console.log('  SAYFA HATASI',e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load|ERR_|net::|WebSocket/.test(m.text()))console.log('  [konsol]',m.text().slice(0,200))});
  await c.route(/^https?:\/\/(?!localhost)/,async r=>{const u=r.request().url();const f=o.yol?.(u);return f?r.fulfill(f):/fonts\.(googleapis|gstatic)/.test(u)?r.continue().catch(()=>{}):r.abort()});
  /* fişekler betikten atılıyor: dokunma ışığı görünmesin */await c.route(/\/lookfx\.js/,async r=>{const x=await r.fetch();await r.fulfill({response:x,body:(await x.text()).replace('a:P.light?.22:.32','a:0')})});
  await p.addInitScript(SAAT,base);
  await p.addInitScript(l=>{for(const[k,v]of Object.entries(l))localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v))},{'toplanti:onb':'2','toplanti:tour':'1','toplanti:trailer':'1','toplanti:news':'"2099"','toplanti:clk':'"x"','toplanti:name':JSON.stringify(ben.name),'toplanti:permAsk':String(base),'toplanti:appx2':String(base),'toplanti:emostyle':'"wp"',...(o.tema?{'toplanti:theme':{v:4,mode:'dark',...o.tema}}:{}),...(o.ls||{})});
  if(o.kur)await o.kur(S,base);await S.attach(p,ben);
  const cd=await c.newCDPSession(p);let tt=1e6+RD()%1e6;const uyu=ms=>new Promise(r=>setTimeout(r,ms));
  const kare=async(ss)=>{VT+=1000/60;await p.evaluate(()=>window.__tick?.(1000/60));tt+=1000/60;
    const r=await Promise.race([cd.send('HeadlessExperimental.beginFrame',{frameTimeTicks:tt,interval:1000/60,...(ss?{screenshot:{format:'jpeg',quality:o.q||93}}:{})}),uyu(9000).then(()=>'takildi')]);
    if(r==='takildi'){await b.close();throw new Error('kare takıldı')}return r.screenshotData};
  const sar=async(ms,gercek=4)=>{for(let i=0;i<ms/(1000/60);i++){await kare(false);if(gercek)await uyu(gercek)}}; /* görüntü almadan ilerlet; ağ/veri işleri yetişsin diye az bekle */
  await p.goto(URL_,{waitUntil:'load'});await sar(3000,6);await p.evaluate(()=>document.querySelectorAll('.nws,.sh-bg').forEach(x=>x.remove()));
  const A={b,p,S,K,ben,base,cd,kare,sar,uyu,ev:(f,a)=>p.evaluate(f,a),get now(){return VT},
    msj(yol,id,kim,t,x={}){S.set(`${yol}/msgs/${id}`,{u:K[kim].uid,n:K[kim].name,t,at:{__ts:Math.floor(x.at??VT)},...(x.ek||{})})},
    /* cek(dizin,saniye,[[sn,fn]…]): 60 kare/sn; işler verilen saniyede çalışır. o.her(i): her kareden önce (kamera/film karesi) */
    async cek(dz,sn,is=[],o={}){fs.rmSync(dz,{recursive:true,force:true});fs.mkdirSync(dz,{recursive:true});is=[...is].sort((a,b)=>a[0]-b[0]);const N=Math.round(sn*60),t0=RD(),ad=i=>path.join(dz,String(i).padStart(4,'0')+'.jpg');
      for(let i=0;i<N;i++){while(is.length&&is[0][0]<=i/60+1e-6){await is.shift()[1](A);await uyu(30)}const alla=!KABA||i%KABA===0;if(o.her&&alla)await o.her(i);const s=await kare(alla);if(!alla){await uyu(4);continue}if(s)fs.writeFileSync(ad(i),Buffer.from(s,'base64'));else if(i)fs.copyFileSync(ad(i-1),ad(i))}
      console.log('  ',path.basename(dz),N,'kare',((RD()-t0)/1000).toFixed(0)+' sn')},
    async foto(f){for(let i=0;i<6;i++){const s=await kare(true);if(s){fs.writeFileSync(f,Buffer.from(s,'base64'));return}}},
    async bas(s){const ok=await p.evaluate(s=>{const e=[...document.querySelectorAll(s)].find(e=>e.getClientRects().length)||document.querySelector(s);if(!e)return false;e.click();return true},s);if(!ok)console.log('  ✗ düğme yok',s);return ok},
    kapat:()=>b.close()};
  return A}
module.exports={ac,K};
if(require.main===module)(async()=>{const SH=require('./sahneler.js');const q=process.argv[2]||'hepsi',out=path.resolve(process.argv[3]||'cekimler');for(const n of q==='hepsi'?Object.keys(SH):q.split(',')){console.log(n);for(let d=1;;d++)try{await SH[n](ac,path.join(out,n));break}catch(e){console.log('  ',e.message.split('\n')[0]);if(d>3||!/takıldı|closed/.test(e.message))throw e}}process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
