#!/usr/bin/env node
/* 🧪 Gemini test aracı — Toplantı'yı gerçek bir kullanıcı gibi durmadan gezer, açık/bozukluk arar, bulduklarını raporlar.
   (Mokoko: “Gemini API key ile çalışan tester ekle, 5-6 tane API keyi olacak, sürekli uygulamada açık bulmaya çalışacak,
   bizim yapabildiğimiz her şeyi yapma kabiliyeti olacak, çalışmayan her şeyi bildirecek”)

   Kullanım (depo kökünden):
     node tools/gemini-tester/test.js                 → sahte hesaplarla (Ali + arkadaşı Ayşe) yerel kopyada, sonsuz tur
     node tools/gemini-tester/test.js --canli         → canlı sitede misafir olarak (giriş yok, gerçek kimseye bir şey gitmez)
     node tools/gemini-tester/test.js --tur 3 --adim 40   → 3 tur, turda 40 adım
     node tools/gemini-tester/test.js --kuru          → Gemini'siz (kendi kendine gezer; otomatik denetimler yine çalışır)
     node tools/gemini-tester/test.js --bildir        → yeni ciddi bulguları 📣 Şikayetler grubuna “🧪 Test” adıyla yazar
                                                      (firebase CLI girişi gerekir: npx firebase-tools login — oku.js ile aynı yol)
     node tools/gemini-tester/test.js --goster        → tarayıcıyı ekranda aç (izle)
   Anahtarlar (repoya YAZILMAZ): GEMINI_KEYS="k1,k2,…" ortam değişkeni ya da tools/gemini-tester/anahtarlar.txt (her satıra bir; .gitignore'da).
   5-6 anahtar sırayla kullanılır; biri kotaya takılırsa (429) beklemeye alınır, sıradakiyle devam edilir; hepsi doluysa Gemini'siz gezmeye devam eder.
   Rapor: tools/gemini-tester/rapor/ (bulgular.json + rapor.md + ekran görüntüleri; .gitignore'da). Ctrl+C → rapor yazılır, çıkar.
   Her tur farklı ekran: bilgisayar → telefon → tablet → küçük telefon. */
'use strict';
const fs=require('fs'),path=require('path'),http=require('http'),crypto=require('crypto');
let chromium,devices;try{({chromium,devices}=require('playwright'))}catch{console.error('Playwright yok: npm i -g playwright && npx playwright install chromium');process.exit(1)}
const A=process.argv.slice(2),has=k=>A.includes(k),arg=(k,d)=>{const i=A.indexOf(k);return i>=0&&A[i+1]&&!A[i+1].startsWith('--')?A[i+1]:d};
const ROOT=path.resolve(__dirname,'..','..'),DIR=__dirname,OUT=path.join(DIR,'rapor'),SHOTS=path.join(OUT,'ekran');
const CANLI=has('--canli'),KURU=has('--kuru'),BILDIR=has('--bildir'),TUR=+arg('--tur',0)||Infinity,ADIM=+arg('--adim',35);
const GURL=process.env.GEMINI_URL||'https://generativelanguage.googleapis.com';
const SITE=arg('--url',CANLI?'https://batulekesiz28-dot.github.io/apps/apps/toplanti/':null);
fs.mkdirSync(SHOTS,{recursive:true});
const log=(...m)=>console.log(new Date().toLocaleTimeString('tr'),...m);

/* ── anahtarlar: sırayla, kotası dolan beklemede ── */
const KEYS=[...(process.env.GEMINI_KEYS||'').split(/[,\s]+/),...(fs.existsSync(path.join(DIR,'anahtarlar.txt'))?fs.readFileSync(path.join(DIR,'anahtarlar.txt'),'utf8').split(/\r?\n/):[])]
  .map(s=>s.trim()).filter(s=>/^[A-Za-z0-9_.\-]{20,120}$/.test(s)).filter((s,i,a)=>a.indexOf(s)===i);
const COOL=new Map(),BAD=new Set();let RR=0,MODEL=null,CALLS=0;
const mask=k=>k.slice(0,6)+'…'+k.slice(-4);
async function pickModel(k){if(MODEL)return MODEL;try{const j=await(await fetch(GURL+'/v1beta/models?pageSize=200',{headers:{'x-goog-api-key':k}})).json();
  const v=n=>{const x=n.match(/gemini-(\d+(?:\.\d+)?)/);return(x?+x[1]:0)-(/preview|exp/.test(n)?.01:0)};
  MODEL=(j.models||[]).filter(x=>/flash/.test(x.name)&&!/lite|image|tts|live|audio|embed|thinking|8b/.test(x.name)&&(x.supportedGenerationMethods||[]).includes('generateContent')).map(x=>x.name.replace('models/','')).sort((a,b)=>v(b)-v(a))[0]}catch{}
  return MODEL=MODEL||'gemini-2.5-flash'}
async function gemini(parts,sys){for(let n=0;n<KEYS.length;n++){const i=(RR+n)%KEYS.length,k=KEYS[i];if(BAD.has(k)||(COOL.get(k)||0)>Date.now())continue;
    const m=await pickModel(k);let r;
    try{r=await fetch(`${GURL}/v1beta/models/${m}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':k},signal:AbortSignal.timeout(60e3),
      body:JSON.stringify({systemInstruction:{parts:[{text:sys}]},contents:[{role:'user',parts}],generationConfig:{temperature:.6,maxOutputTokens:1200,responseMimeType:'application/json'}})})}
    catch(e){COOL.set(k,Date.now()+20e3);continue}
    if(r.status===429){const ra=+r.headers.get('retry-after')||60;COOL.set(k,Date.now()+ra*1e3);log('⏳ anahtar',mask(k),'kotada,',ra,'sn bekliyor');continue}
    if(r.status===404){MODEL=null;continue}
    if(r.status===400||r.status===401||r.status===403){const t=await r.text();if(/API key|permission|PERMISSION/i.test(t)){BAD.add(k);log('✗ anahtar geçersiz:',mask(k))}else COOL.set(k,Date.now()+30e3);continue}
    if(!r.ok){COOL.set(k,Date.now()+15e3);continue}
    RR=(i+1)%KEYS.length;CALLS++;const j=await r.json().catch(()=>null),t=j?.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('')||'';
    try{return JSON.parse(t.replace(/^```(json)?|```$/g,'').trim())}catch{return null}}
  return null}

/* ── bulgular ── */
const BF=path.join(OUT,'bulgular.json');const BUL=fs.existsSync(BF)?JSON.parse(fs.readFileSync(BF,'utf8')):{};
const SENT=path.join(OUT,'bildirilen.json');const sent=new Set(fs.existsSync(SENT)?JSON.parse(fs.readFileSync(SENT,'utf8')):[]);
const ONEM={kritik:4,yuksek:3,orta:2,dusuk:1};let NEW=0;
function bulgu(b,ctx){const norm=s=>String(s||'').toLowerCase().replace(/\d+/g,'#').replace(/\s+/g,' ').trim().slice(0,90);
  const id=crypto.createHash('md5').update(b.tur+'|'+norm(b.baslik)+'|'+(b.ekranTuru||ctx.cihaz)).digest('hex').slice(0,10);
  const o=BUL[id];if(o){o.kez++;o.son=Date.now();return o}
  const x=BUL[id]={id,tur:b.tur,onem:ONEM[b.onem]?b.onem:'orta',baslik:String(b.baslik||'').slice(0,160),ayrinti:String(b.ayrinti||'').slice(0,1200),
    cihaz:ctx.cihaz,yer:ctx.yer,adimlar:ctx.adimlar.slice(-6),ekran:ctx.shot||'',ilk:Date.now(),son:Date.now(),kez:1};
  NEW++;log(`🐞 [${x.onem}] ${x.cihaz}: ${x.baslik}`);return x}
function rapor(){fs.writeFileSync(BF,JSON.stringify(BUL,null,1));const L=Object.values(BUL).sort((a,b)=>ONEM[b.onem]-ONEM[a.onem]||b.kez-a.kez);
  const md=['# Toplantı — Gemini test raporu','',`Son güncelleme: ${new Date().toLocaleString('tr')} · ${L.length} bulgu · Gemini çağrısı: ${CALLS}`,''];
  for(const o of ['kritik','yuksek','orta','dusuk']){const g=L.filter(x=>x.onem===o);if(!g.length)continue;md.push(`## ${o} (${g.length})`,'');
    for(const x of g)md.push(`- **${x.baslik}** — ${x.cihaz}, ${x.yer} (${x.kez}×)`,`  ${x.ayrinti.replace(/\n/g,' ')}`,x.adimlar.length?`  Adımlar: ${x.adimlar.join(' → ')}`:'',x.ekran?`  Ekran: ${path.relative(OUT,x.ekran)}`:'','')}
  fs.writeFileSync(path.join(OUT,'rapor.md'),md.filter(s=>s!=='').join('\n')+'\n')}

/* ── 📣 Şikayetler grubuna bildir (firebase CLI girişiyle, oku.js gibi) ── */
let TOK=null;async function fbTok(){if(TOK&&TOK.t>Date.now())return TOK.h;const cf=path.join(require('os').homedir(),'.config','configstore','firebase-tools.json');
  const rt=fs.existsSync(cf)&&JSON.parse(fs.readFileSync(cf,'utf8')).tokens?.refresh_token;if(!rt)throw new Error('firebase girişi yok — npx firebase-tools login');
  const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({refresh_token:rt,client_id:'563584335869-fgrhgmd47bqnekij5i8b5pr03ho849e6.apps.googleusercontent.com',client_secret:'j9iVZfS8kkCEFUPaAeJV0sAi',grant_type:'refresh_token'})});
  const j=await r.json();if(!j.access_token)throw new Error('jeton alınamadı');TOK={t:Date.now()+50*60e3,h:{Authorization:'Bearer '+j.access_token}};return TOK.h}
async function bildir(){if(!BILDIR)return;const P='apps-f1cfd',day=new Date().toDateString();let today=[...sent].filter(s=>s.startsWith(day)).length;
  for(const x of Object.values(BUL)){if(sent.has(x.id)||ONEM[x.onem]<3||today>=10)continue;
    const t=`🐞 [${x.cihaz}] ${x.baslik}\n${x.ayrinti}`.slice(0,1500),id=Date.now().toString(36)+crypto.randomBytes(5).toString('hex');
    try{const h=await fbTok();const r=await fetch(`https://firestore.googleapis.com/v1/projects/${P}/databases/(default)/documents:commit`,{method:'POST',headers:{...h,'Content-Type':'application/json'},
      body:JSON.stringify({writes:[{update:{name:`projects/${P}/databases/(default)/documents/toplanti/SIKAYT/msgs/${id}`,fields:{u:{stringValue:'testerbot00001'},n:{stringValue:'🧪 Test'},t:{stringValue:t},re:{mapValue:{fields:{}}}}},currentDocument:{exists:false},updateTransforms:[{fieldPath:'at',setToServerValue:'REQUEST_TIME'}]}]})});
      if(!r.ok)throw new Error(r.status+' '+(await r.text()).slice(0,120));sent.add(x.id);sent.add(day+'|'+x.id);today++;log('📣 bildirildi:',x.baslik)}catch(e){log('bildirilemedi:',e.message);break}}
  fs.writeFileSync(SENT,JSON.stringify([...sent]))}

/* ── yerel sunucu (sahte hesap modunda depo kökü) ── */
function serve(){return new Promise(res=>{const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.wasm':'application/wasm','.woff2':'font/woff2','.webmanifest':'application/manifest+json','.mp3':'audio/mpeg','.onnx':'application/octet-stream'};
  const s=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,path.normalize(p));
    if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
  s.listen(0,'127.0.0.1',()=>res({s,url:`http://127.0.0.1:${s.address().port}/apps/toplanti/`}))})}

/* ── sayfadaki etkileşimli öğeler (Gemini'ye numaralı liste) + otomatik denetim ── */
function SNAP(){const vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>2&&r.height>2&&r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth&&s.visibility!=='hidden'&&+s.opacity>0.05};
  const top=e=>{const r=e.getBoundingClientRect(),x=Math.min(innerWidth-1,Math.max(0,r.left+r.width/2)),y=Math.min(innerHeight-1,Math.max(0,r.top+r.height/2)),t=document.elementFromPoint(x,y);return !t||e===t||e.contains(t)||t.contains(e)};
  document.querySelectorAll('[data-tst]').forEach(e=>e.removeAttribute('data-tst'));
  const els=[...document.querySelectorAll('button,a[href],input,textarea,select,[role=button],[role=tab],[role=menuitem],[role=switch],[contenteditable=true],summary,label[for],[data-a],[data-ch],[data-p],[tabindex="0"]')]
    .filter(e=>vis(e)&&!e.closest('[inert],[aria-hidden=true]')&&!e.disabled).filter((e,i,a)=>!a.some(o=>o!==e&&o.contains(e)&&/^(BUTTON|A)$/.test(o.tagName))).slice(0,120);
  const L=els.map((e,i)=>{e.setAttribute('data-tst',i);const r=e.getBoundingClientRect();const t=(e.getAttribute('aria-label')||e.innerText||e.value||e.placeholder||e.title||e.getAttribute('data-tip')||'').replace(/\s+/g,' ').trim().slice(0,50);
    return{i,tag:e.tagName.toLowerCase()+(e.type&&e.tagName==='INPUT'?':'+e.type:''),t,ust:top(e),w:Math.round(r.width),h:Math.round(r.height),x:Math.round(r.left),y:Math.round(r.top)}});
  const sorun=[];const W=document.documentElement.scrollWidth;if(W>innerWidth+2)sorun.push(['tasma',`Sayfa yana taşıyor (${W}px > ${innerWidth}px)`]);
  const clipped=e=>{for(let a=e.parentElement;a&&a!==document.body;a=a.parentElement){const s=getComputedStyle(a);if(s.overflowX!=='visible'&&a.getBoundingClientRect().right<=innerWidth+2)return true;if(s.position==='fixed')return false}return false};
  const over=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.right>innerWidth+4&&r.left<innerWidth&&!(e instanceof SVGElement)&&getComputedStyle(e).visibility!=='hidden'};
  const wide=[...document.querySelectorAll('body *')].filter(e=>over(e)&&!clipped(e)&&!(e.parentElement&&over(e.parentElement))).slice(0,3);
  for(const e of wide)sorun.push(['tasma',`Ekrandan taşan öğe: <${e.tagName.toLowerCase()} class="${String(e.getAttribute('class')||'').slice(0,40)}"> “${(e.innerText||e.getAttribute('aria-label')||'').trim().slice(0,30)}” sağ kenar ${Math.round(e.getBoundingClientRect().right)}px`]);
  const touch=matchMedia('(pointer:coarse)').matches;if(touch)for(const o of L)if(o.ust&&(o.w<28||o.h<28)&&/button|a|role/.test(o.tag))sorun.push(['kucuk',`Dokunması zor küçük düğme “${o.t||o.tag}” (${o.w}×${o.h}px)`]);
  for(const e of els.slice(0,80)){if(e.scrollWidth>e.clientWidth+3&&getComputedStyle(e).overflow==='hidden'&&getComputedStyle(e).textOverflow!=='ellipsis'&&e.innerText?.length>3)sorun.push(['kesik',`Yazısı kesilen düğme “${e.innerText.trim().slice(0,30)}”`])}
  return{L,sorun:sorun.slice(0,8),url:location.hash||'/',baslik:document.title,metin:document.body.innerText.replace(/\s+/g,' ').slice(0,700)}}

const SYS=`Sen "Toplantı" adlı Türkçe görüntülü görüşme + sohbet web uygulamasını test eden titiz bir QA uzmanısın. Görevin gerçek bir kullanıcı gibi uygulamanın HER özelliğini denemek ve çalışmayan, bozuk görünen, yanlış davranan her şeyi bulmak.
Denenecekler: sohbet (mesaj, emoji, GIF, tepki, yanıtla, düzenle, sil, dosya, sesli mesaj, anket, arama), arkadaşlar, gruplar, görüşme (başlat, mikrofon, kamera, ekran paylaşımı, paneller, ayrıl), ayarlar (her sekme), kişiselleştir (tema, arka plan), widget'lar, mini oyunlar, rehber, yenilikler; ayrıca uç durumlar: boş gönderme, çok uzun yazı, emoji/HTML, hızlı art arda tıklama, geri tuşu, menüyü açıp dışarı tıklama.
Her adımda sana ekran görüntüsü + numaralı tıklanabilir öğe listesi + son adımlar verilir. Tek bir sonraki eylemi seç. Aynı şeyi tekrar tekrar deneme; henüz denenmemiş yerlere git. Gerçek para/hesap silme/çıkış yapma gibi geri dönüşü olmayan şeyleri yapma.
Ekran görüntüsünde tasarım sorunu görürsen (üst üste binen öğeler, taşan/kesilen yazı, okunmayan renk, telefonda sığmayan bölüm, bozuk hizalama, işe yaramayan boş alan) ya da önceki eylemin beklenen sonucu olmadıysa "hata" alanına yaz. Emin değilsen yazma.
SADECE JSON döndür: {"dusunce":"kısa","eylem":{"tur":"tikla|yaz|tus|kaydir|geri|bekle|git","hedef":<öğe no>,"metin":"yazılacak","tus":"Enter|Escape|Tab|ArrowDown…","yon":"asagi|yukari","adres":"#ayarlar/ses gibi"},"hatalar":[{"baslik":"kısa Türkçe başlık","ayrinti":"ne yaptım, ne bekledim, ne oldu","onem":"kritik|yuksek|orta|dusuk","tur":"islev|gorunum|metin|hiz"}]}`;

const CIHAZ=[['bilgisayar',{viewport:{width:1366,height:820}}],['telefon',{...devices['iPhone 13']}],['tablet',{...devices['iPad (gen 7)']}],['küçük telefon',{viewport:{width:320,height:600},isMobile:true,hasTouch:true,deviceScaleFactor:2}]];
const PAY=['<img src=x onerror="window.__xss=1">💥','A'.repeat(600),'   ','🥀💀 merhaba @ayşe ||spoiler|| **kalın**','‮tersten yazı','/efekt boom'];

async function tur(no,base){const [cihaz,opt]=CIHAZ[(no-1)%CIHAZ.length];log(`── Tur ${no}: ${cihaz} ──`);
  const b=await chromium.launch({headless:!has('--goster'),args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required']});
  const ctx=await b.newContext({...opt,permissions:['microphone','camera','clipboard-read','clipboard-write','notifications'],acceptDownloads:false});
  /* gerçek kimseye bildirim/push gitmesin */
  await ctx.route(/ntfy\.sh|workers\.dev\/(send|sub)/,r=>r.abort());
  let S=null,p2=null;const p=await ctx.newPage();const errs=[];
  p.on('pageerror',e=>errs.push('JS hatası: '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/favicon|net::ERR|Failed to load resource|firestore|deprecated|ERR_BLOCKED/i.test(m.text()))errs.push('Konsol hatası: '+m.text().slice(0,200))});
  p.on('requestfailed',q=>{const u=q.url();if(u.startsWith(base)&&!/\.(map|ico)$/.test(u))errs.push('Yüklenemeyen dosya: '+u.replace(base,''))});
  p.on('dialog',d=>d.dismiss().catch(()=>{}));
  if(!CANLI){const FF=require(path.join(ROOT,'audit','tp-test','fakefs.js'));S=FF.store();const now=Date.now();
    const U=[{uid:'useraaaaaaaaaaaa1',name:'Ali Test'},{uid:'userbbbbbbbbbbbb2',name:'Ayşe Test'},{uid:'usercccccccccccc3',name:'Can Test'}];
    for(const u of U){S.set('toplanti_ok/'+u.uid,{at:{__fv:'ts'}});S.set('toplanti_users/'+u.uid,{n:u.name,h:u.name.split(' ')[0].toLowerCase().replace('ş','s'),on:now});S.set('toplanti_handles/'+u.name.split(' ')[0].toLowerCase().replace('ş','s'),{u:u.uid})}
    for(const[x,y]of[[0,1],[1,0],[0,2],[2,0]])S.set(`toplanti_users/${U[x].uid}/friends/${U[y].uid}`,{s:'ok'});
    const dm=[U[0].uid,U[1].uid].sort().join('_');S.set(`toplanti_dm/${dm}/msgs/m1`,{u:U[1].uid,n:U[1].name,t:'Selam! Akşam görüşelim mi?',at:{__ts:now-3600e3},re:{}});
    await S.attach(p,U[0]);
    /* ikinci kişi (Ayşe) arka planda: mesajlara ve aramalara karşılık verebilsin */
    p2=await ctx.newPage();await S.attach(p2,U[1]);await p2.addInitScript(()=>{for(const k of ['toplanti:onb','toplanti:tour','toplanti:trailer'])localStorage.setItem(k,'1');localStorage.setItem('toplanti:news','"2099"')});
    await p2.goto(base).catch(()=>{})}
  await p.addInitScript(()=>{localStorage.setItem('toplanti:trailer','1')});
  await p.goto(base,{waitUntil:'domcontentloaded'}).catch(e=>errs.push('Açılmadı: '+e.message));await p.waitForTimeout(4500);
  const adim=[];let last='',same=0;
  for(let s=1;s<=ADIM;s++){let snap;try{snap=await p.evaluate(SNAP)}catch(e){await p.waitForTimeout(800);continue}
    const shot=path.join(SHOTS,`t${no}-${s}.jpg`);const img=await p.screenshot({path:shot,type:'jpeg',quality:55}).catch(()=>null);
    const ctxB={cihaz,yer:snap.url,adimlar:adim,shot};
    for(const [t,m] of snap.sorun)bulgu({tur:'gorunum',onem:t==='tasma'?'yuksek':'orta',baslik:m+' ('+snap.url+')',ayrinti:m},ctxB);
    for(const e of errs.splice(0))bulgu({tur:'islev',onem:/JS hatası/.test(e)?'yuksek':'orta',baslik:e.slice(0,140),ayrinti:e},ctxB);
    if(await p.evaluate(()=>window.__xss).catch(()=>0))bulgu({tur:'guvenlik',onem:'kritik',baslik:'Yazılan HTML/kod çalıştı (XSS)',ayrinti:'Mesaj/alan içine yazılan <img onerror> sayfada çalıştı.'},ctxB);
    let karar=null;
    if(!KURU&&KEYS.length&&img){const list=snap.L.map(o=>`${o.i}. ${o.tag} “${o.t}”${o.ust?'':' (üstü kapalı)'}`).join('\n');
      karar=await gemini([{text:`Cihaz: ${cihaz} (${(opt.viewport||{}).width}×${(opt.viewport||{}).height}). Adres: ${snap.url}\nSon adımlar: ${adim.slice(-8).join(' | ')||'yok'}\nSayfadaki yazı: ${snap.metin}\nÖğeler:\n${list}\nDeneme metinleri (uç durum için kullanabilirsin): ${PAY.join(' ‖ ')}`},{inlineData:{mimeType:'image/jpeg',data:img.toString('base64')}}],SYS)}
    if(!karar){/* Gemini'siz: denenmemiş öğelere öncelik veren gezgin */const seen=tur.seen||(tur.seen=new Set());
      const c=snap.L.filter(o=>o.ust&&!seen.has(snap.url+o.t));const o=(c.length?c:snap.L)[Math.floor(Math.random()*Math.min(8,(c.length?c:snap.L).length))];
      if(!o){karar={eylem:{tur:'geri'}}}else{seen.add(snap.url+o.t);karar={eylem:/input:(text|search)|textarea|input$/.test(o.tag)||/contenteditable/.test(o.tag)?{tur:'yaz',hedef:o.i,metin:PAY[s%PAY.length]}:{tur:'tikla',hedef:o.i}}}}
    for(const h of (karar.hatalar||[]).slice(0,3))if(h&&h.baslik)bulgu({tur:h.tur||'islev',onem:h.onem,baslik:h.baslik,ayrinti:h.ayrinti},ctxB);
    const e=karar.eylem||{tur:'bekle'},o=snap.L.find(x=>x.i===+e.hedef),loc=o?p.locator(`[data-tst="${o.i}"]`):null;
    const ad=`${e.tur}${o?' “'+(o.t||o.tag).slice(0,24)+'”':''}${e.metin?' ['+String(e.metin).slice(0,20)+']':''}${e.tus?' '+e.tus:''}${e.adres?' '+e.adres:''}`;
    const before=await p.evaluate(()=>document.body.innerHTML.length+'|'+location.hash+'|'+(document.activeElement?.outerHTML||'').slice(0,80)).catch(()=>'');
    try{switch(e.tur){
      case'tikla':if(!loc)throw new Error('öğe yok');await loc.click({timeout:2500});break;
      case'yaz':if(!loc)throw new Error('öğe yok');await loc.click({timeout:2500});await p.keyboard.type(String(e.metin||'deneme').slice(0,700),{delay:4});if(e.tus)await p.keyboard.press(e.tus);else await p.keyboard.press('Enter');break;
      case'tus':await p.keyboard.press(e.tus||'Escape');break;
      case'kaydir':await p.mouse.wheel(0,e.yon==='yukari'?-600:600);break;
      case'geri':await p.goBack({timeout:3000}).catch(()=>{});break;
      case'git':if(/^#[\w=\/-]*$/.test(e.adres||''))await p.evaluate(h=>location.hash=h,e.adres);break;
      default:await p.waitForTimeout(800)}}
    catch(er){if(o&&e.tur==='tikla'&&o.ust)bulgu({tur:'islev',onem:'orta',baslik:`Görünen düğmeye tıklanamıyor: “${o.t||o.tag}” (${snap.url})`,ayrinti:er.message.split('\n')[0]},ctxB)}
    await p.waitForTimeout(900);
    const after=await p.evaluate(()=>document.body.innerHTML.length+'|'+location.hash+'|'+(document.activeElement?.outerHTML||'').slice(0,80)).catch(()=>'');
    if(e.tur==='tikla'&&o&&o.ust&&before===after&&!/kapat|close|×|✕/i.test(o.t))bulgu({tur:'islev',onem:'dusuk',baslik:`Tıklayınca hiçbir şey olmuyor: “${o.t||o.tag}” (${snap.url})`,ayrinti:'Düğmeye basıldı; sayfa, adres ve odak değişmedi.'},ctxB);
    adim.push(ad);log(`${cihaz} ${s}/${ADIM} ${snap.url} → ${ad}${karar.dusunce?' · '+String(karar.dusunce).slice(0,70):''}`);
    same=ad===last?same+1:0;last=ad;if(same>=3){await p.keyboard.press('Escape').catch(()=>{});await p.goto(base).catch(()=>{});await p.waitForTimeout(2500);same=0}
    if(p2&&s%7===0)await p2.evaluate(()=>{try{const k=Object.keys(localStorage).find(x=>x.startsWith('toplanti:msgs:dm:'));if(k&&window.Chat?.send)Chat.send(k.slice(14),'Tamam 👍 '+new Date().toLocaleTimeString())}catch{}}).catch(()=>{})}
  rapor();await bildir();await b.close()}

(async()=>{let srv=null,base=SITE;if(!base){srv=await serve();base=srv.url}
  log(`🧪 Gemini test aracı · ${CANLI?'canlı site (misafir)':'sahte hesaplar, yerel kopya'} · ${KURU?'Gemini kapalı':KEYS.length+' anahtar'+(KEYS.length?' ('+KEYS.map(mask).join(', ')+')':' — anahtar yok, Gemini’siz gezer')}`);
  let stop=false;process.on('SIGINT',()=>{if(stop)process.exit(1);stop=true;log('durduruluyor… (rapor yazılıyor)')});
  for(let n=1;n<=TUR&&!stop;n++){try{await tur(n,base)}catch(e){log('tur hatası:',e.message)}rapor();log(`📄 rapor: ${path.relative(ROOT,path.join(OUT,'rapor.md'))} · ${Object.keys(BUL).length} bulgu (${NEW} yeni)`)}
  srv?.s.close();rapor();process.exit(0)})();
