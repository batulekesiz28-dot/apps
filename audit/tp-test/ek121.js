// Android uygulaması köprüsü (android.js) — uygulamanın kendisi yerine sahte `tpAndroid`.  node audit/tp-test/ek121.js   (http.server 8811)
const {chromium}=require('playwright');const FF=require('./fakefs.js');
const URL='http://localhost:8811/apps/toplanti/',SHOT=process.env.SHOT;const A={uid:'useraaaaaaaaaaaa1',name:'Ali Test'},B={uid:'userbbbbbbbbbbbb2',name:'Ayşe Test'};
let bad=0;const ok=(c,t)=>{if(!c)bad++;console.log((c?'✓ ':'✗ ')+t)};
(async()=>{const S=FF.store();for(const u of [A,B]){S.set('toplanti_ok/'+u.uid,{at:{__fv:'ts'}});S.set('toplanti_users/'+u.uid,{n:u.name,h:u.name.split(' ')[0].toLowerCase(),on:Date.now()})}
 S.set(`toplanti_users/${A.uid}/friends/${B.uid}`,{s:'ok',at:Date.now()});S.set(`toplanti_users/${B.uid}/friends/${A.uid}`,{s:'ok',at:Date.now()});
 const b=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 const mk=async(u,and,url=URL)=>{const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',permissions:['microphone','camera']});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await ctx.route(/workers\.dev|gstatic\.com|googleapis|ntfy\.sh|giphy|klipy|meme-api|wikimedia|reddit/,r=>r.abort());
  if(and)await p.addInitScript(a=>{if(!sessionStorage.i)sessionStorage.i=1;window.tpAnd={v:'2026.12.23a',sdk:34,bas:!!a.bas,st:a.st||{bil:'default',tam:false,pil:false}};window.LOGA=[];window.ISLER=a.isler||[];
   window.tpAndroid={postMessage(s){const m=JSON.parse(s);LOGA.push(m);const r=x=>setTimeout(()=>__tpAnd({...x,r:m.id}),20);
    if(m.t==='push')r({ok:true,endpoint:'https://fcm.googleapis.com/fcm/send/TOK',p256dh:'P',auth:'A'});if(m.t==='izin'){tpAnd.st;r({st:{bil:'granted',tam:false,pil:false}})}if(m.t==='isler'){r({l:ISLER});ISLER=[]}if(m.t==='kaydet')r({ok:true});if(m.t==='guncelle')r({ok:false,why:'İndirilemedi'})}}},and);
  await p.addInitScript(()=>{for(const [k,v] of [['toplanti:onb','2'],['toplanti:tour','1'],['toplanti:trailer','1'],['toplanti:name','"Ben"'],['toplanti:permAsk',String(Date.now())]])localStorage.setItem(k,v)});
  await S.attach(p,u);await p.goto(url);await p.waitForTimeout(2600);await p.keyboard.press('Escape');await p.evaluate(()=>document.querySelectorAll('.nws').forEach(x=>x.remove()));return p};
 const has=(p,t)=>p.evaluate(t=>LOGA.filter(m=>m.t===t),t),shot=(p,n)=>SHOT&&p.screenshot({path:SHOT+'/'+n+'.png'});
 const p=await mk(A,{});
 ok((await has(p,'hazir')).length===1,'köprü hazır haberi');ok((await has(p,'tema')).length>=1,'çubuk rengi gitti');
 ok(await p.evaluate(()=>Bil.pushCan?Bil.pushCan():Bil.can()),'bildirim destekli sayılır');
 // izin satırları
 await p.evaluate(()=>People.go('ayarlar/bil'));await p.waitForTimeout(900);
 ok(await p.locator('.bl-nt').count()===0,'ntfy satırı uygulamada yok');ok(await p.locator('.and-p .opt').count()===3,'ayarlarda 3 telefon izni');await shot(p,'and-ayar');
 await p.locator('.and-p [data-and=bil]').click();await p.waitForTimeout(700);
 ok(await p.locator('.and-p .bl-ok').count()===1,'izin verilince “Açık ✓”');ok((await has(p,'push')).length>=1&&(await has(p,'push'))[0].topic.startsWith('tp'),'telefon kaydı istendi');
 await p.locator('.and-p [data-and=tam]').click();await p.locator('.and-p [data-and=pil]').click();ok((await has(p,'ayar')).map(m=>m.k).join()==='tam,pil','telefon ayarı açılıyor');
 // bildirim gösterme/kapama
 await p.evaluate(()=>Bil.show('Ayşe','selam',{tag:'tp-dm=x',url:location.href.split('#')[0]+'#dm=x',stack:true}));ok((await has(p,'bildir'))[0]?.body==='selam','bildirim uygulamaya gitti');
 // geri tuşu
 ok(await p.evaluate(()=>__tpGeri())===true,'geri: ayar sayfasından listeye');await p.waitForTimeout(500);ok(await p.evaluate(()=>location.hash==='#ayarlar'),'ayarlar listesi');ok(await p.evaluate(()=>__tpGeri())===true,'geri: ayarlardan çıkar');await p.waitForTimeout(500);ok(await p.evaluate(()=>location.hash.length<2),'ana ekran');ok(await p.evaluate(()=>__tpGeri())===false,'ana ekranda geri → arkaya');
 // Google yeni adresi ölü sayarsa (410) kendiliğinden yenisini alır
 {let gon=0;const C={status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'}};await p.route('https://r.test/**',r=>{const u=r.request().url();r.fulfill({...C,body:JSON.stringify(u.endsWith('/send')?{ok:gon>=4,res:[gon++>=4?201:410]}:{ok:true,n:1})})});
  await p.evaluate(()=>{localStorage.setItem('toplanti:relay',JSON.stringify({at:Date.now(),url:'https://r.test',key:'K'.repeat(80),r:{url:'https://r.test',key:'K'.repeat(80)}}))});await p.route(/relay\.json/,r=>r.fulfill({...C,body:JSON.stringify({url:'https://r.test',key:'K'.repeat(80)})}));
  await p.reload();await p.waitForTimeout(2200);await p.keyboard.press('Escape');
  const n0=(await has(p,'push')).length,r=await p.evaluate(()=>Promise.all([Bil.pushOn(),Bil.pushOn()])),n1=(await has(p,'push')).length;ok(r[0].ok&&r[1].ok&&gon===5&&n1-n0===2&&(await has(p,'unpush')).length===1,'ölü telefon adresi yenilenir '+JSON.stringify([r[0],gon,n1-n0]))}
 // git
 await p.evaluate(u=>__tpAnd({t:'git',h:'#dm='+u}),B.uid);await p.waitForTimeout(1200);ok(await p.locator('.ch-f').count()>0,'bildirime dokununca sohbet');await shot(p,'and-dm');
 // indirme
 await p.evaluate(()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([new Uint8Array(900000)],{type:'application/pdf'}));a.download='x.pdf';a.click()});await p.waitForTimeout(900);
 {const k=await has(p,'kaydet');ok(k.length===3&&k[2].son&&!k[0].son&&k[0].n==='x.pdf'&&k.reduce((n,m)=>n+Buffer.from(m.d,'base64').length,0)===900000,'dosya parça parça kaydedildi')}
 // bildirimden yanıt
 await p.evaluate(u=>{ISLER=[{url:location.href.split('#')[0]+'#dm='+u,text:'bildirimden',at:Date.now()}];return __tpAnd({t:'isler'})},B.uid);await p.waitForTimeout(800);
 ok(JSON.stringify([...(S.docs||S.D||new Map())]).includes('bildirimden')||JSON.stringify(S.list('toplanti_dm/'+[A.uid,B.uid].sort().join('_')+'/msgs')).includes('bildirimden'),'yanıt buluta yazıldı');
 // ara → cevapla
 const q=await mk(B,null);await q.evaluate(u=>Chat.call('dm:'+[u,'userbbbbbbbbbbbb2'].sort().join('_'),{voice:1}),A.uid);await p.waitForTimeout(2500);
 const code=await q.evaluate(()=>C.code||location.hash.slice(5,11));ok(await p.locator('.rg-bg').count()>0,'arama çalıyor '+code);
 await p.evaluate(c=>__tpAnd({t:'cevapla',c,v:1}),code);await p.waitForTimeout(3500);
 ok(await p.evaluate(()=>!!C.in),'cevaplanınca doğrudan görüşme');ok(await p.locator('.rg-bg').count()===0,'zil kapandı');ok((await has(p,'gorusme')).some(m=>m.on),'görüşme servisi açıldı');await shot(p,'and-gorusme');
 await p.evaluate(()=>__tpAnd({t:'bitir'}));await p.waitForTimeout(1500);ok((await has(p,'gorusme')).pop().on===false,'bitince servis kapandı');
 // görünmeden açılış: yanıt + kapan
 const h=await mk(A,{bas:1,st:{bil:'granted',tam:true,pil:true},isler:[{url:URL+'#dm='+B.uid,text:'gizli yanıt',at:Date.now()}]});await h.waitForTimeout(6500);
 ok((await has(h,'isbitti')).length>=1,'iş bitince uygulamaya haber');ok(JSON.stringify(S.list('toplanti_dm/'+[A.uid,B.uid].sort().join('_')+'/msgs')).includes('gizli yanıt'),'gizli açılışta yanıt gitti');
 // giriş: uygulama → tarayıcı → uygulama
 const g=await mk(null,{});await shot(g,'and-giris0');await g.evaluate(()=>People.signIn());await g.waitForTimeout(1500);const ac=(await has(g,'ac'))[0]?.url||'';ok(/#qr=[A-Z0-9]{6}&uyg$/.test(ac),'tarayıcı bağlantısı '+ac.slice(-15));await shot(g,'and-giris');
 const w=await mk(A,null);await w.evaluate(()=>Chat.fb().then(a=>{const u=a.auth().currentUser;u.toJSON=()=>({uid:u.uid,displayName:u.displayName,email:u.email,stsTokenManager:{refreshToken:'R1',accessToken:'a',expirationTime:Date.now()+3e6}})}));
 await w.evaluate(h=>{location.hash=h},ac.split('#')[1]);await w.waitForTimeout(2300);ok(/Uygulamada/.test(await w.locator('#qrT').innerText()),'tarayıcı: “Uygulamada giriş yapılsın mı?”');await shot(w,'and-onay');
 await w.locator('[data-qr=ok]').click();await w.waitForTimeout(900);ok(await w.locator('a[href="toplanti://don"]').count()===1,'“Uygulamaya dön”');await shot(w,'and-don');
 await g.waitForTimeout(1500);ok(await g.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('firebase:authUser:')&&localStorage[k].includes('R1'))),'uygulama oturumu aldı');
 // Android tarayıcısı: indir
 const t=await mk(null,null);const up=t.locator('[data-bl=inst]:visible').first();ok(await up.count()===1,'Android tarayıcıda “Uygulamayı indir” görünür');await shot(t,'and-ana');ok(await t.locator('.sb-app').count()===1,'listede uygulama önerisi');await up.click();await t.waitForTimeout(500);ok(await t.locator('[data-in=apk]').count()===1,'indirme penceresinde APK');await shot(t,'and-indir');
 for(const [n,x] of Object.entries({p,q,h,g,w,t}))ok(!x.errs.length,n+' JS hatası yok '+x.errs.join(' | '));
 await b.close();console.log(bad?`${bad} HATA`:'HEPSİ TAMAM');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
