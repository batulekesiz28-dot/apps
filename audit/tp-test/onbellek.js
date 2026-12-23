// 📦 Toplantı önbelleği (kök sw.js): dosyalar saklanıyor mu, güncelleme geliyor mu, yavaş/kapalı ağda açılıyor mu, başka uygulamaya dokunmuyor mu.
// node audit/tp-test/onbellek.js   — kendi küçük sunucusunu açar (geçici kopya değil: dosyaları okurken değiştirir, diske yazmaz)
const {chromium,devices}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),KOK=path.join(__dirname,'../..');
const TY={html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',json:'application/json',png:'image/png',woff2:'font/woff2',webmanifest:'application/manifest+json'};
let say=[],gec=0,ek='',jsEk='',kapali=false;
const srv=http.createServer((q,r)=>{const u=new URL(q.url,'http://x');let f=path.join(KOK,decodeURIComponent(u.pathname));if(!f.startsWith(KOK))return r.writeHead(403).end();if(f.endsWith('/'))f+='index.html';if(kapali)return q.socket.destroy();say.push(u.pathname+u.search);
 fs.readFile(f,(e,b)=>{if(e)return r.writeHead(404).end();const S=/toplanti\/index\.html$/.test(f);if(S&&ek)b=Buffer.from(b.toString().replace('</head>',ek+'</head>'));if(/toplanti\/zen\.js$/.test(f)&&jsEk)b=Buffer.concat([b,Buffer.from(jsEk)]);
  setTimeout(()=>{r.writeHead(200,{'content-type':TY[f.split('.').pop()]||'application/octet-stream','cache-control':'no-store','date':new Date().toUTCString()});r.end(b)},S?gec:0)})});
(async()=>{let bad=0;const ok=(c,t)=>{console.log((c?'✓ ':'✗ ')+t);if(!c)bad++};await new Promise(r=>srv.listen(0,r));const O='http://localhost:'+srv.address().port,U=O+'/apps/toplanti/';
 const b=await chromium.launch(),ctx=await b.newContext({...devices['Pixel 7']}),p=await ctx.newPage();
 // localhost'ta kapalı → denemede açık sürümünü kaydet; install.js'nin sw.js kaydı aynı kapsamı ezmesin
 await p.addInitScript(()=>{const o=navigator.serviceWorker?.register.bind(navigator.serviceWorker);if(o)navigator.serviceWorker.register=(u,x)=>o(String(u).replace(/sw\.js$/,'sw.js?tpc=1'),x)});
 const DOS=()=>say.filter(x=>/\.(js|css)\?v=/.test(x)).length,ac=async(u=U)=>{say=[];const t=Date.now();await p.goto(u,{waitUntil:'domcontentloaded'});const d=Date.now()-t;await p.waitForTimeout(900);return d};
 await ac();await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForTimeout(500);await ac();const ilk=DOS();ok(ilk>40,'ilk açılışta dosyalar ağdan geldi ('+ilk+')');
 await ac();ok(DOS()===0,'sonraki açılışta dosyalar ağa hiç sorulmadı ('+DOS()+')');ok(say.some(x=>x==='/apps/toplanti/'),'sayfanın kendisi yine ağdan soruldu');
 ek='<meta name="deneme" content="yeni">';await ac();ok(await p.evaluate(()=>!!document.querySelector('meta[name=deneme]')),'hızlı ağda güncelleme hemen geldi');
 ek='<meta name="deneme2" content="yeni">';gec=2500;const d=await ac();ok(d<2300,'yavaş ağda beklemedi ('+d+' ms)');ok(!await p.evaluate(()=>!!document.querySelector('meta[name=deneme2]')),'yavaş ağda saklanan sayfa açıldı');
 await p.waitForTimeout(2500);gec=0;kapali=true;await ac();ok(await p.evaluate(()=>!!document.querySelector('meta[name=deneme2]')&&!!document.querySelector('.shell,#app')),'internet yokken de açıldı, hem de arkada gelen yeni sürümle');kapali=false;
 // ?v= artırmayı unutan güncelleme: sayfa değiştiği için arkada yenilenir
 jsEk='\n;window.__zenYeni=1;';ek='<meta name="deneme3" content="yeni">';await ac();await p.waitForTimeout(12000);await ac();ok(await p.evaluate(()=>window.__zenYeni===1),'sürüm numarası artırılmasa da yeni dosya geldi');
 const n1=await p.evaluate(async()=>(await(await caches.open('tp-dosya')).keys()).map(k=>new URL(k.url).pathname));ok(new Set(n1).size===n1.length,'aynı dosyanın iki sürümü birikmedi ('+n1.length+')');
 await ac(O+'/apps/notlar/');await ac(O+'/apps/notlar/');const n2=await p.evaluate(async()=>(await(await caches.open('tp-dosya')).keys()).map(k=>k.url));ok(!n2.some(x=>/apps\/notlar/.test(x))&&say.length>1,'öbür uygulamalar saklanmadı, hep ağdan');
 await b.close();srv.close();console.log(bad?'HATA '+bad:'hepsi tamam');process.exit(bad?1:0)})();
