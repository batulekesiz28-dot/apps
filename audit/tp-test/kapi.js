/* Başlatanın yetkileri (ek 155): sustur, herkesi sustur, kapı kilidi (bekle → al / reddet), çıkarılınca giremez, kilit başlatan çıkınca sürer, saati geri olan başlatan sanılmaz.
   Üç–dört gerçek WebRTC kişisi. Önce repo kökünde python3 -m http.server 8811. node kapi.js [--png=klasör] */
const {two}=require('./two.js');let BAD=0;const ok=(c,m)=>{if(!c)BAD++;console.log(c?'✓':'✗ HATA',m)},PNG=(process.argv.find(a=>a.startsWith('--png='))||'').slice(6);
(async()=>{const {b,pages,join,until}=await two({width:1100,height:720},['Ali','Veli','Can','Eda']),[A,V,C3,E]=pages,n=p=>p.evaluate(()=>[...P.values()].filter(x=>x.dc.readyState==='open').length),tst=p=>p.evaluate(()=>document.querySelector('.toast')?.innerText||''),host=p=>p.evaluate(()=>amHost());
 /* Veli'nin saati 10 dakika geri */
 await V.evaluate(()=>{const d=Date.now.bind(Date);Date.now=()=>d()-6e5});
 await join(A);await A.waitForTimeout(600);await join(V);ok(await until(async()=>await n(A)===1&&await n(V)===1),'Ali ile Veli bağlandı');await A.waitForTimeout(600);
 ok(await host(A)&&!await host(V),'saati geri kalan Veli başlatan sanılmıyor');
 await A.evaluate(()=>{C.side='people';paintSide(true)});await V.evaluate(()=>{C.side='people';paintSide(true)});
 ok(await A.locator('[data-kp=kilit]').count()===1&&await V.locator('[data-kp=kilit],[data-kp=sus]').count()===0,'yetkiler yalnız başlatanda');
 /* susturma */
 ok(await V.evaluate(()=>L.micOn),'Veli konuşuyor');await A.locator('[data-kp=sus]').first().click();ok(await until(()=>V.evaluate(()=>!L.micOn),4000),'Sustur mikrofonu kapattı');ok(/Ali mikrofonunu kapattı/.test(await tst(V)),'Veli kimin kapattığını görüyor');
 await V.evaluate(()=>{});await V.waitForTimeout(900);/* bildirim ilk 0,7 sn basılmaz */await V.locator('.toast button').click();ok(await until(()=>V.evaluate(()=>L.micOn),4000),'Veli isterse geri açıyor');
 await V.evaluate(()=>[...P.values()][0].dc.send('{"t":"sus"}'));await A.waitForTimeout(600);ok(await A.evaluate(()=>L.micOn),'başlatan olmayan kimseyi susturamıyor');
 /* kilit */
 await A.locator('[data-kp=kilit]').click();ok(await until(()=>V.evaluate(()=>C.kilit),4000),'kilit herkese yayıldı');if(PNG)await A.screenshot({path:PNG+'/kilit.png'});
 await join(C3);ok(await until(()=>A.locator('#kapi').isVisible(),5000),'Ali kapıda bekleyeni görüyor');await C3.waitForTimeout(1200);
 ok(await n(C3)===0&&await C3.evaluate(()=>P.size)===0,'Can içeri alınmadan hiçbir bağlantı kurulmuyor');ok(/Kapı kilitli\. Ali/.test(await C3.locator('#alone').innerText()),'Can beklediğini görüyor');ok(!await V.locator('#kapi').count(),'soru yalnız başlatana geliyor');
 if(PNG){await A.screenshot({path:PNG+'/kapi.png'});await C3.screenshot({path:PNG+'/bekle.png'});await A.setViewportSize({width:390,height:780});await A.evaluate(()=>{C.side='';paintSide()});await A.waitForTimeout(400);await A.screenshot({path:PNG+'/kapi-tel.png'});await A.evaluate(()=>{C.side='people';paintSide(true)});await A.waitForTimeout(400);await A.screenshot({path:PNG+'/kilit-tel.png'});await A.setViewportSize({width:1100,height:720})}
 await A.locator('[data-kp=al]').click();ok(await until(async()=>await n(C3)===2&&await n(V)===2),'içeri alınınca Can herkese bağlandı');ok(!await host(C3)&&await C3.evaluate(()=>C.kilit),'Can kilidi biliyor');
 await join(E);await until(()=>A.locator('#kapi').isVisible(),5000);await A.locator('[data-kp=ret]').click();ok(await until(()=>E.evaluate(()=>!C.in),5000),'reddedilen Eda çıktı');await E.waitForTimeout(500);ok(/seni görüşmeye almadı/.test(await tst(E)),'Eda sebebini görüyor');ok(await until(async()=>!await A.locator('#kapi').count(),3000),'soru kapandı');
 /* herkesi sustur */
 if(PNG)await A.screenshot({path:PNG+'/uc.png'});await A.locator('[data-kp=herkes]').click();ok(await until(async()=>!await V.evaluate(()=>L.micOn)&&!await C3.evaluate(()=>L.micOn),4000),'Herkesi sustur');
 /* başlatan çıkar: kilit sürer, sıradaki devralır */
 await A.evaluate(()=>leave());ok(await until(()=>host(V),6000)&&!await host(C3),'Ali çıkınca Veli başlatan');ok(await V.evaluate(()=>C.kilit)&&await V.locator('[data-kp=kilit][aria-checked=true]').count()===1,'kilit sürüyor');
 await join(A);/* kanal açıldığında öbürlerinin giriş saati henüz yolda olabilir → kısa süre beklenir */ok(await until(async()=>await n(A)===2,15000)&&await until(async()=>!await host(A),2000)&&!await host(A),'daha önce içeride olan Ali kapıyı çalmadan döner ama başlatan değildir');
 await join(E);ok(await until(()=>V.locator('#kapi').isVisible(),5000),'soru artık Veli’ye geliyor');await V.locator('[data-kp=kilit]').click();ok(await until(async()=>await n(E)===3,15000),'kilit açılınca bekleyen kendiliğinden girdi');
 /* çıkarma */
 const k=V.locator('[data-a=kick]').first();const kim=await k.getAttribute('data-k');await k.click();await V.locator(`[data-a=kick][data-k="${kim}"]`).click();ok(await until(async()=>await n(V)===2,5000),'çıkarıldı');await V.waitForTimeout(500);ok(/Kapıyı da kilitle/.test(await tst(V)),'çıkarınca kilitleme öneriliyor');
 const at=(await Promise.all([A,C3,E].map(p=>p.evaluate(()=>C.in).then(x=>x?null:p)))).find(Boolean);await join(at);ok(await until(()=>at.evaluate(()=>!C.in),6000),'çıkarılan kişi geri giremiyor');ok(await n(V)===2,'görüşme etkilenmedi');
 for(const p of pages)ok(!p.errs.length,p.nm+' sayfa hatası yok '+p.errs.join(' | '));await b.close();console.log(BAD?BAD+' HATA':'hepsi tamam');process.exit(BAD?1:0)})();
