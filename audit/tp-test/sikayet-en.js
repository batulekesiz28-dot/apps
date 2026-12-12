// 📣 Şikayet ve Öneriler (yöneticinin İngilizce grubu): yönetici + Mokoko + Cryptic; başka arkadaş eklenmez; AQ. anahtarı kabul edilir.
// node audit/tp-test/sikayet-en.js   (python3 -m http.server 8811, depo kökünden)
const {chromium}=require('playwright');const FF=require('./fakefs.js');
const URL='http://localhost:8811/apps/toplanti/';
const ADM={uid:'dRjhSBDffhR8NsPgEnqcB2NVtL83',name:'Fluxus'},MO={uid:'usermmmmmmmmmmmm1',name:'Mokoko'},CR={uid:'usercccccccccccc2',name:'cryptic'},AY={uid:'useraaaaaaaaaaaa3',name:'Ayşe'};
let bad=0;const ok=(c,t)=>{if(!c)bad++;console.log((c?'✓ ':'✗ ')+t)};
(async()=>{const S=FF.store(),now=Date.now();
 for(const u of [ADM,MO,CR,AY]){S.set('toplanti_ok/'+u.uid,{at:{__fv:'ts'}});S.set('toplanti_users/'+u.uid,{n:u.name,h:u.name.toLowerCase().replace(/[^a-z]/g,''),on:now})}
 for(const u of [MO,CR,AY]){S.set(`toplanti_users/${ADM.uid}/friends/${u.uid}`,{s:'ok'});S.set(`toplanti_users/${u.uid}/friends/${ADM.uid}`,{s:'ok'})}
 const b=await chromium.launch();const used=[];
 const mk=async u=>{const ctx=await b.newContext({viewport:{width:1280,height:800},permissions:['clipboard-read','clipboard-write']});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await ctx.route(/workers\.dev|gstatic\.com|googleapis|ntfy\.sh|giphy|klipy|meme-api|wikimedia|reddit/,r=>r.abort());
  await ctx.route(/generativelanguage\.googleapis\.com/,r=>{const u=r.request().url();if(/\/models\?/.test(u))return r.fulfill({json:{models:[{name:'models/gemini-9.0-flash',supportedGenerationMethods:['generateContent']}]}});
   used.push(r.request().headers()['x-goog-api-key']);r.fulfill({json:{candidates:[{content:{parts:[{text:'The app freezes.'}]}}]}})});
  await p.addInitScript(()=>{for(const [k,v] of [['toplanti:onb','1'],['toplanti:tour','1'],['toplanti:trailer','1'],['toplanti:news','"2099"'],['toplanti:clk','"x"']])localStorage.setItem(k,v)});
  await S.attach(p,u);await p.goto(URL);await p.waitForTimeout(2500);await p.keyboard.press('Escape');await p.evaluate(()=>document.querySelectorAll('.nws,.sh-bg').forEach(x=>x.remove()));return p};
 const pa=await mk(ADM),pm=await mk(MO),pc=await mk(CR),py=await mk(AY);
 await pa.waitForTimeout(10000);
 const code=await pa.evaluate(()=>Chat.enCode());ok(/^[A-Z0-9]{6}$/.test(code),'yöneticide grup: '+code);
 ok(S.get(`toplanti/${code}/meta/info`)?.n==='📣 Şikayet ve Öneriler','grubun adı Şikayet ve Öneriler');
 const inv=u=>S.list('toplanti_dm/'+[ADM.uid,u.uid].sort().join('_')+'/msgs').filter(x=>x.d.k==='inv'&&x.d.c===code).length;
 ok(inv(MO)===1&&inv(CR)===1,'Mokoko ve Cryptic davet aldı ('+inv(MO)+','+inv(CR)+')');ok(inv(AY)===0,'başka arkadaş davet almadı');
 await pa.evaluate(()=>{}).then(()=>pa.waitForTimeout(16000));ok(inv(MO)===1,'davet bir kez gönderildi');
 console.log('  (DM açmadan Mokoko listesinde: '+await pm.evaluate(c=>Chat.rooms().some(r=>r.c===c),code)+')');
 // alıcılar: DM'yi açınca (ya da dinlerken) gruba girer
 for(const [p,u] of [[pm,MO],[pc,CR],[py,AY]]){await p.evaluate(a=>People.go('dm='+a),ADM.uid);await p.waitForTimeout(1800)}
 const has=p=>p.evaluate(c=>Chat.rooms().some(r=>r.c===c),code);
 ok(await has(pm)&&await has(pc),'Mokoko ve Cryptic listesinde grup var');ok(!await has(py),'Ayşe listesinde yok');
 ok(!(await pm.evaluate(()=>Chat.rooms().some(r=>r.c==='SIKAYT'))),'eski Şikayetler grubu listede yok');
 // Mokoko yazar → yönetici görür, İngilizce sadece yöneticide
 await pm.evaluate(c=>People.go('sohbet='+c),code);await pm.waitForTimeout(1200);const ta=pm.locator('.ch-f textarea');await ta.fill('uygulama donuyor');await ta.press('Enter');await pm.waitForTimeout(800);
 await pa.evaluate(c=>People.go('sohbet='+c),code);await pa.waitForTimeout(1500);
 ok((await pa.locator('.ch-list').innerText()).includes('uygulama donuyor'),'yönetici Mokoko\'nun mesajını görüyor');
 // AQ anahtarı
 await pa.locator('.en-bar [data-en=gem]').click();await pa.waitForTimeout(300);
 await pa.fill('.gm-f input','  AQ.Ab8RN6Lz1k-Qx_Yp2mTesT0abcdEFGHijkl.mnop  ');await pa.click('.gm-f button');await pa.waitForTimeout(300);
 ok(/eklendi/.test(await pa.locator('.gm-m').innerText()),'AQ. anahtarı kabul edildi');
 await pa.click('[data-gmn=test]');await pa.waitForTimeout(2500);ok(/Çalışıyor/.test(await pa.locator('.gm-m').innerText()),'Dene: '+await pa.locator('.gm-m').innerText());
 ok(used.includes('AQ.Ab8RN6Lz1k-Qx_Yp2mTesT0abcdEFGHijkl.mnop'),'AQ. anahtarı x-goog-api-key ile gönderildi');
 await pa.keyboard.press('Escape');await pa.waitForTimeout(1500);
 ok(/The app freezes/.test(await pa.locator('.ch-list').innerText()),'mesajın altında İngilizce (yöneticide)');
 ok(!/The app freezes/.test(await pm.locator('.ch-list').innerText()),'Mokoko İngilizceyi görmüyor');
 await pa.screenshot({path:'/tmp/claude-0/s/231587829078/scratchpad/cm/sk-en.png'});
 const E=[...pa.errs,...pm.errs,...pc.errs,...py.errs];ok(!E.length,'JS hatası yok '+E.slice(0,3).join(' | '));
 await b.close();console.log(bad?`✗ ${bad} hata`:'✓ hepsi geçti');process.exit(bad?1:0)})();
