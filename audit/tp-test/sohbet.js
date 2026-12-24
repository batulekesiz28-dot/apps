// İki kullanıcı (ayrı tarayıcı bağlamı) + sahte Firestore (fakefs.js) ile sohbet testi. İnternet gerekmez.
// node audit/tp-test/sohbet.js [tel]   (python3 -m http.server 8811, depo kökünden)
// Cloudflare veri deposuyla: CFDB=ws://127.0.0.1:8799/db node audit/tp-test/sohbet.js (wrangler dev; ayrıntı cfstore.js)
const {chromium}=require('playwright');const FF=require(process.env.CFDB?'./cfstore.js':'./fakefs.js');
const URL='http://localhost:8811/apps/toplanti/'+(process.env.CFDB?'?cfdb='+encodeURIComponent(process.env.CFDB):'');
const A={uid:'useraaaaaaaaaaaa1',name:'Ali Test'},B={uid:'userbbbbbbbbbbbb2',name:'Ayşe Test'},Cu={uid:'usercccccccccccc3',name:'Cem Test'};
const R=[];let bad=0;const ok=(c,t)=>{R.push((c?'✓ ':'✗ ')+t);if(!c)bad++;console.log((c?'✓ ':'✗ ')+t)};
(async()=>{const S=FF.store();const now=Date.now();
 for(const u of [A,B,Cu]){S.set('toplanti_ok/'+u.uid,{at:{__fv:'ts'}});S.set('toplanti_users/'+u.uid,{n:u.name,h:u.name.split(' ')[0].toLowerCase().replace(/ş/g,'s'),on:now});S.set('toplanti_handles/'+u.name.split(' ')[0].toLowerCase().replace(/ş/g,'s'),{u:u.uid})}
 S.set(`toplanti_users/${A.uid}/friends/${B.uid}`,{s:'ok'});S.set(`toplanti_users/${B.uid}/friends/${A.uid}`,{s:'ok'});await S.flush?.();
 const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
 const mk=async(u)=>{const ctx=await b.newContext(process.argv[2]==='tel'?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}:{viewport:{width:1280,height:800}});const p=await ctx.newPage();p.errs=[];p.cons=[];
  p.on('pageerror',e=>p.errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|net::/.test(m.text()))p.cons.push(m.text())});
  await ctx.route(/workers\.dev|gstatic\.com|googleapis|ntfy\.sh|giphy|klipy|meme-api|wikimedia|reddit/,r=>r.abort());
  await p.addInitScript(()=>{for(const [k,v] of [['toplanti:onb','1'],['toplanti:tour','1'],['toplanti:trailer','1'],['toplanti:news','"2099"'],['toplanti:clk','"x"'],['toplanti:name','"Ben"']])localStorage.setItem(k,v)});
  await S.attach(p,u);await p.goto(URL);await p.waitForTimeout(2500);return p};
 const pa=await mk(A),pb=await mk(B);
 ok(await pa.evaluate(()=>typeof People!=='undefined'),'People yüklendi');
 const close=p=>p.evaluate(()=>document.querySelectorAll('.nws,.sh-bg').forEach(x=>x.remove()));await close(pa);await close(pb);
 const DMK='dm:'+[A.uid,B.uid].sort().join('_'),DMP='toplanti_dm/'+[A.uid,B.uid].sort().join('_');
 const msgs=p=>p.evaluate(()=>[...document.querySelectorAll('.ch-list .ch-m')].map(m=>m.innerText.trim().replace(/\s+/g,' ')));
 const send=async(p,t)=>{const ta=p.locator('.ch-f textarea');await ta.click();await ta.fill(t);await ta.press('Enter');await p.waitForTimeout(700)};
 await pa.evaluate(u=>People.go('dm='+u),B.uid);await pb.evaluate(u=>People.go('dm='+u),A.uid);await pa.waitForTimeout(1500);
 ok(await pa.locator('.ch-f textarea').count()===1,'A özel sohbeti açtı');ok(await pb.locator('.ch-f textarea').count()===1,'B özel sohbeti açtı');
 await send(pa,'merhaba ayşe');await pb.waitForTimeout(600);
 ok((await S.list(DMP+'/msgs')).some(x=>x.d.t==='merhaba ayşe'),'mesaj buluta yazıldı');
 ok((await msgs(pb)).some(t=>t.includes('merhaba ayşe')),'B mesajı gördü');
 ok((await msgs(pa)).filter(t=>t.includes('merhaba ayşe')).length===1,'A tek kopya görüyor');
 await send(pb,'selam ali');await pa.waitForTimeout(600);
 ok((await msgs(pa)).some(t=>t.includes('selam ali')),'A cevabı gördü');
 const seenA=(await S.get(DMP+'/seen/'+B.uid));ok(!!seenA?.at,'B okundu bilgisi yazdı');
 await pa.waitForTimeout(800);
 ok(await pa.evaluate(()=>{const l=[...document.querySelectorAll('.ch-m.me,.ch-m.mine')];return l.length?!!l.at(-1).querySelector('.ch-st'):null})!==false,'A tikleri var');
 const row=(p,t)=>p.locator(`.ch-list .ch-b[aria-label$=": ${t}"]`).last();
 const menu=async(p,t)=>{await p.mouse.move(800,300);await p.waitForTimeout(350);await row(p,t).click({button:'right'});await p.waitForTimeout(300)};
 // tepki
 await menu(pb,'merhaba ayşe');const qe=await pb.locator('.ch-qrr [data-qe]').first().getAttribute('data-qe');await pb.locator('.ch-qrr [data-qe]').first().click();await pa.waitForTimeout(900);
 ok((await row(pa,'merhaba ayşe').evaluate(e=>e.closest('.ch-m').innerText)).includes(qe),'tepki karşıya ulaştı '+qe);
 // yanıtla
 await menu(pb,'merhaba ayşe');await pb.locator('[data-qa=reply]').click();await send(pb,'yanıt bu');await pa.waitForTimeout(700);
 ok((await S.list(DMP+'/msgs')).some(x=>x.d.t==='yanıt bu'&&x.d.rp),'yanıt alıntıyla yazıldı');
 ok(await row(pa,'yanıt bu').evaluate(e=>/merhaba ayşe/.test(e.closest('.ch-m').innerText)),'A alıntıyı görüyor');
 // düzenle
 await menu(pa,'merhaba ayşe');await pa.locator('[data-qa=edit]').click();await pa.waitForTimeout(300);
 {const ta=pa.locator('.ch-f textarea');await ta.fill('merhaba ayşe (düzeltildi)');await ta.press('Enter');await pb.waitForTimeout(900)}
 ok((await msgs(pb)).some(t=>t.includes('düzeltildi')),'düzenleme karşıya ulaştı');
 ok(!(await msgs(pb)).some(t=>/^merhaba ayşe \d/.test(t)),'eski metin kalmadı');
 // herkesten sil
 await send(pa,'silinecek mesaj');await pb.waitForTimeout(500);ok((await msgs(pb)).some(t=>t.includes('silinecek')),'B silinecek mesajı gördü');
 await menu(pa,'silinecek mesaj');await pa.locator('[data-qa=del]').click();await pa.waitForTimeout(250);await pa.locator('[data-qa=del]').click().catch(()=>{});await pa.waitForTimeout(3600);
 ok(!(await msgs(pa)).some(t=>t.includes('silinecek')),'A’da silindi');ok(!(await msgs(pb)).some(t=>t.includes('silinecek')),'B’de silindi');
 ok((await S.list(DMP+'/msgs')).some(x=>x.d.x===true),'bulutta boşaltıldı');
 // okunmamış
 await pa.evaluate(()=>People.go(''));await pa.waitForTimeout(800);await send(pb,'okunmadı mı');await pa.waitForTimeout(1000);
 const un=await pa.evaluate(()=>[...document.querySelectorAll('.sb-l i')].map(e=>e.textContent.trim()).filter(Boolean));
 ok(un.some(x=>/^[1-9]/.test(x)),'listede okunmamış rozeti '+JSON.stringify(un));
 await pa.evaluate(u=>People.go('dm='+u),B.uid);await pa.waitForTimeout(1200);
 const tel=process.argv[2]==='tel';if(tel){await pa.evaluate(()=>People.go(''));await pa.waitForTimeout(700)}/* telefonda liste sohbetin altında bekler, dönünce tazelenir */
 const un2=await pa.evaluate(()=>[...document.querySelectorAll('.sb-l i')].map(e=>e.textContent.trim()).filter(x=>/^[1-9]/.test(x)));
 ok(!un2.length,'açınca rozet gitti '+JSON.stringify(un2));if(tel){await pa.evaluate(u=>People.go('dm='+u),B.uid);await pa.waitForTimeout(900)}
 // yazıyor
 await pb.locator('.ch-f textarea').fill('yazıyor…');await pb.locator('.ch-f textarea').press('a');await pa.waitForTimeout(1500);
 ok(await pa.evaluate(()=>!!document.querySelector('.ch-ty,[class*=typing]')||/yazıyor/.test(document.querySelector('.ch-hd,.ch-head')?.innerText||'')),'A “yazıyor” görüyor');
 // arama: A arar → B'de çalar → B katılır → ikisi bağlanır (sinyal sahte Firestore'dan)
 await pb.locator('.ch-f textarea').fill('');
 for(const p of [pa,pb])await p.evaluate(()=>{ICE.length=0});
 await pa.evaluate(k=>Chat.call(k,{voice:1}),DMK);
 let rang=false;for(let i=0;i<30&&!rang;i++){await pb.waitForTimeout(300);rang=await pb.locator('.rg-bg [data-rg=yes]').count()>0}
 ok(rang,'B’de arama çalıyor');
 if(rang){await pb.locator('.rg-bg [data-rg=yes]').click();
  let con=false;for(let i=0;i<40&&!con;i++){await pa.waitForTimeout(500);con=await pa.evaluate(()=>C.in&&[...P.values()].some(p=>p.pc?.connectionState==='connected'))&&await pb.evaluate(()=>C.in&&[...P.values()].some(p=>p.pc?.connectionState==='connected'))}
  ok(con,'arama bağlandı');
  ok(await pa.evaluate(()=>C.mode)==='end','arama kipi (biri kapatınca biter)');
  await pb.evaluate(()=>leave());let endA=false;for(let i=0;i<20&&!endA;i++){await pa.waitForTimeout(400);endA=await pa.evaluate(()=>!C.in)}
  ok(endA,'B kapatınca A’da da bitti');}
 // grup
 const G='GRPAB1';await pa.evaluate(g=>People.go('sohbet='+g),G);await pa.waitForTimeout(1200);await close(pa);
 await send(pa,'gruba ilk mesaj');
 await pb.evaluate(g=>People.go('sohbet='+g),G);await pb.waitForTimeout(1500);await close(pb);
 ok((await msgs(pb)).some(t=>t.includes('gruba ilk mesaj')),'B grup mesajını gördü');
 await pa.evaluate(g=>Chat.setName(g,'Test Grubu'),G);await pb.waitForTimeout(1200);
 ok(await pb.evaluate(()=>/Test Grubu/.test(document.querySelector('.pane')?.innerText||document.body.innerText)),'grup adı B’ye ulaştı');
 await pb.evaluate(()=>People.go(''));await pb.waitForTimeout(800);await send(pa,'sen yokken yazdım');await pb.waitForTimeout(1200);
 ok(await pb.evaluate(()=>[...document.querySelectorAll('.toast,.tst,[class*=toast]')].some(t=>/sen yokken/.test(t.innerText))),'B’ye bildirim (toast) geldi');
 ok(await pb.evaluate(()=>[...document.querySelectorAll('.sb-l i')].some(i=>/^[1-9]/.test(i.textContent))),'B listesinde grup okunmamış');
 // arkadaşlık isteği: Cem bağlantıyla Ali'yi ekler, Ali kabul eder
 const pc=await mk(Cu);await close(pc);await pc.evaluate(()=>{location.hash='ekle=ali'});await pc.waitForTimeout(1500);
 ok(await pc.locator('[data-p=paAdd]').isVisible(),'Cem: @ali bulundu, Ekle düğmesi görünüyor');
 await pc.locator('[data-p=paAdd]').click();await pc.waitForTimeout(800);
 ok((await S.get(`toplanti_users/${Cu.uid}/friends/${A.uid}`))?.s==='out'&&(await S.get(`toplanti_users/${A.uid}/friends/${Cu.uid}`))?.s==='in','istek iki tarafa yazıldı');
 await pa.evaluate(()=>{People.go('');document.querySelector('[data-p=tab][data-t=friends],[data-tab=friends]')?.click()});await pa.waitForTimeout(1000);
 const acc=pa.locator('[data-p=accept]');ok(await acc.count()>0,'Ali isteği görüyor');
 if(await acc.count()){await pa.mouse.move(30,300);await pa.waitForTimeout(400);/* Ray dar şeritte satır düğmeleri gizli → önce kenar çubuğunun üstüne gel */await acc.first().click();await pa.waitForTimeout(900);
  ok((await S.get(`toplanti_users/${Cu.uid}/friends/${A.uid}`))?.s==='ok'&&(await S.get(`toplanti_users/${A.uid}/friends/${Cu.uid}`))?.s==='ok','kabul edildi, iki taraf arkadaş')}
 ok(!pc.errs.length,'Cem sayfa hatası yok '+pc.errs.join(';'));
 if(process.env.CFDB)for(const p of [pa,pb])console.log('sunucu reddi',JSON.stringify(await p.evaluate(()=>typeof CFS!=='undefined'?CFS.errs:'CFS yok')));
 console.log('errA',pa.errs,pa.cons,'errB',pb.errs,pb.cons);ok(!pa.errs.length&&!pb.errs.length,'sayfa hatası yok');
 console.log(bad?`${bad} HATA`:'HEPSİ GEÇTİ');process.exitCode=bad?1:0;
 await b.close()})();
