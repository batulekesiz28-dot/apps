// Aynı hesap iki cihazda (PC + telefon) + arkadaş: listeden kaldırma eşitlemesi ve okunmamış rozeti.
// node audit/tp-test/esitle.js   (python3 -m http.server 8811, depo kökünden)
const {chromium}=require('playwright');const FF=require('./fakefs.js');
const URL='http://localhost:8811/apps/toplanti/';
const A={uid:'useraaaaaaaaaaaa1',name:'Ali Test'},B={uid:'userbbbbbbbbbbbb2',name:'Ayşe Test'};
let bad=0;const ok=(c,t)=>{if(!c)bad++;console.log((c?'✓ ':'✗ ')+t)};
(async()=>{const S=FF.store();const now=Date.now();
 for(const u of [A,B]){S.set('toplanti_ok/'+u.uid,{at:{__fv:'ts'}});S.set('toplanti_users/'+u.uid,{n:u.name,h:u.name.split(' ')[0].toLowerCase(),on:now})}
 S.set(`toplanti_users/${A.uid}/friends/${B.uid}`,{s:'ok'});S.set(`toplanti_users/${B.uid}/friends/${A.uid}`,{s:'ok'});
 const b=await chromium.launch();
 const mk=async(u,tel)=>{const ctx=await b.newContext(tel?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:800}});const p=await ctx.newPage();p.errs=[];
  p.on('pageerror',e=>p.errs.push(e.message));
  await ctx.route(/workers\.dev|gstatic\.com|googleapis|ntfy\.sh|giphy|klipy|meme-api|wikimedia|reddit/,r=>r.abort());
  await p.addInitScript(()=>{for(const [k,v] of [['toplanti:onb','1'],['toplanti:tour','1'],['toplanti:trailer','1'],['toplanti:news','"2099"'],['toplanti:clk','"x"'],['toplanti:name','"Ben"'],['toplanti:csync','1']])localStorage.setItem(k,v)});
  await S.attach(p,u);await p.goto(URL);await p.waitForTimeout(2500);await p.evaluate(()=>document.querySelectorAll('.nws,.sh-bg').forEach(x=>x.remove()));return p};
 const pc=await mk(A),ph=await mk(A,true),pb=await mk(B);
 const DMK='dm:'+[A.uid,B.uid].sort().join('_');
 const rowOf=(p,k)=>p.evaluate(k=>{const r=document.querySelector(`#sb .sb-r[data-k="${k}"]`);return r?{badge:r.querySelector('.sb-rb i')?.textContent||''}:null},k);
 // B yazar → iki cihazda da okunmamış
 await pb.evaluate(u=>People.go('dm='+u),A.uid);await pb.waitForTimeout(1200);
 const ta=pb.locator('.ch-f textarea');await ta.fill('selam ali');await ta.press('Enter');await pb.waitForTimeout(500);await ta.fill('naber');await ta.press('Enter');
 await pc.waitForTimeout(2500);
 ok((await rowOf(pc,DMK))?.badge==='2','PC: özel sohbet 2 okunmamış');ok((await rowOf(ph,DMK))?.badge==='2','Telefon: özel sohbet 2 okunmamış');
 // PC'de açınca rozet gider; telefonda da gitmeli (kendi “okundu”m)
 await pc.evaluate(u=>People.go('dm='+u),B.uid);await pc.waitForTimeout(1500);await pc.evaluate(()=>People.go(''));await pc.waitForTimeout(800);
 ok((await rowOf(pc,DMK))?.badge==='','PC: açınca rozet gitti');
 await ph.waitForTimeout(1500);ok((await rowOf(ph,DMK))?.badge==='','Telefon: PC\'de okununca rozet gitti');
 // “Okundu say” listede olmayan sohbette de çalışır
 await ta.fill('bir daha');await ta.press('Enter');await ph.waitForTimeout(1500);
 ok((await rowOf(ph,DMK))?.badge==='1','Telefon: yeni mesaj 1 okunmamış');
 await ph.evaluate(k=>{const r=document.querySelector(`#sb .sb-r[data-k="${k}"]`);r.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:100,clientY:200}))},DMK);await ph.waitForTimeout(300);
 await ph.locator('[data-cm=read]').click();await ph.waitForTimeout(800);ok((await rowOf(ph,DMK))?.badge==='','Telefon: Okundu say rozeti kaldırdı');
 await pc.waitForTimeout(1200);ok((await rowOf(pc,DMK))?.badge==='','PC: telefonda okundu sayılınca rozet gitti');
 // özel sohbeti PC'de listeden kaldır → telefonda da kalkar
 await pc.evaluate(k=>{const r=document.querySelector(`#sb .sb-r[data-k="${k}"]`);r.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:100,clientY:200}))},DMK);await pc.waitForTimeout(300);
 ok(await pc.locator('[data-cm=rm]').count()===1,'PC: özel sohbette “Listeden kaldır” var');
 await pc.locator('[data-cm=rm]').click();await pc.waitForTimeout(800);
 ok(!(await rowOf(pc,DMK)),'PC: özel sohbet listeden kalktı');
 await ph.waitForTimeout(1500);ok(!(await rowOf(ph,DMK)),'Telefon: özel sohbet de kalktı');
 // yeni mesaj gelince geri gelir
 await ta.fill('orada mısın');await ta.press('Enter');await pc.waitForTimeout(2000);
 ok(!!(await rowOf(pc,DMK)),'PC: yeni mesajla sohbet geri geldi');ok(!!(await rowOf(ph,DMK)),'Telefon: yeni mesajla sohbet geri geldi');
 // grup: PC'de kur, telefona gelir; telefon açıkken PC'de sil → telefon kapatınca kalkar
 const G='GRPXYZ';await pc.evaluate(g=>Chat.track(g),G);await ph.waitForTimeout(2000);
 ok(!!(await rowOf(ph,G)),'Telefon: PC\'de açılan grup geldi');
 await ph.evaluate(g=>People.go('sohbet='+g),G);await ph.waitForTimeout(1500);
 await pc.waitForTimeout(15000);// 15 sn “az önce açıldı” koruması geçsin
 await pc.evaluate(k=>{const r=document.querySelector(`#sb .sb-r[data-k="${k}"]`);r.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:100,clientY:200}))},G);await pc.waitForTimeout(300);
 await pc.locator('[data-cm=rm]').click();await pc.waitForTimeout(1500);
 ok(!(await rowOf(pc,G)),'PC: grup kaldırıldı');ok(!S.get(`toplanti_users/${A.uid}/rooms/${G}`),'bulut listesinden silindi');
 ok(await ph.evaluate(g=>Chat.rooms().some(r=>r.c===g),G),'Telefon: açık grup o an kalıyor');
 await ph.evaluate(()=>People.go(''));await ph.waitForTimeout(17500);
 ok(!(await ph.evaluate(g=>Chat.rooms().some(r=>r.c===g),G)),'Telefon: kapatınca grup kendiliğinden kalktı');
 ok(!S.get(`toplanti_users/${A.uid}/rooms/${G}`),'grup buluta geri yazılmadı');
 for(const [n,p] of [['PC',pc],['Telefon',ph],['B',pb]])ok(!p.errs.length,n+' JS hatası yok '+p.errs.join(' | '));
 await b.close();console.log(bad?`✗ ${bad} hata`:'✓ hepsi geçti');process.exit(bad?1:0)})();
