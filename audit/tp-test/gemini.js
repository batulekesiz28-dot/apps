// 🇬🇧 İngilizce grubu (yöneticinin kendi grubu; 📣 Şikayetler kapalı) + Gemini: yönetici anahtar ekler (sadece cihazda), şikayetlerin altında İngilizce, anahtar sırası (429 → sıradaki), İngilizce kopyala.
// node audit/tp-test/gemini.js   (python3 -m http.server 8811, depo kökünden) — Gemini sahte (route), internet gerekmez
const {chromium}=require('playwright');const FF=require('./fakefs.js');
const URL='http://localhost:8811/apps/toplanti/';
const ADM={uid:'dRjhSBDffhR8NsPgEnqcB2NVtL83',name:'Fluxus'},B={uid:'userbbbbbbbbbbbb2',name:'Ayşe Test'};
let bad=0;const ok=(c,t)=>{if(!c)bad++;console.log((c?'✓ ':'✗ ')+t)};
(async()=>{const S=FF.store(),now=Date.now();
 for(const u of [ADM,B]){S.set('toplanti_ok/'+u.uid,{at:{__fv:'ts'}});S.set('toplanti_users/'+u.uid,{n:u.name,h:u.name.split(' ')[0].toLowerCase(),on:now})}
 S.set('toplanti/ENGLSH/msgs/aaaaaaaaaaaa1',{u:ADM.uid,n:ADM.name,t:'ekran paylaşınca ses gitmiyo arkadaş duymuyo',at:{__ts:now-5*60e3},re:{}});
 S.set('toplanti/ENGLSH/msgs/aaaaaaaaaaaa2',{u:ADM.uid,n:ADM.name,t:'telefonda ayarlar sayfası taşıyor yana kayıyor',at:{__ts:now-4*60e3},re:{}});
 const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1280,height:800},permissions:['clipboard-read','clipboard-write']});
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await ctx.route(/workers\.dev|gstatic\.com|googleapis|ntfy\.sh|giphy|klipy|meme-api|wikimedia|reddit|mymemory/,r=>r.abort());
 const used=[],bodies=[];
 await ctx.route(/generativelanguage\.googleapis\.com/,async r=>{const u=r.request().url(),k=r.request().headers()['x-goog-api-key'];
   if(/\/models\?/.test(u))return r.fulfill({json:{models:[{name:'models/gemini-9.0-flash',supportedGenerationMethods:['generateContent']}]}});
   used.push(k);if(k.startsWith('AIzaKOTA'))return r.fulfill({status:429,json:{error:{message:'quota'}}});
   const body=JSON.parse(r.request().postData()||'{}'),arr=JSON.parse(body.contents?.[0]?.parts?.[0]?.text||'[]');bodies.push(body);
   const tr=t=>/ekran/.test(t)?'When I share my screen, my friend cannot hear the audio.':/ses gitmiyo/.test(t)?'Audio test ok.':'On the phone, the settings page overflows sideways.';
   r.fulfill({json:{candidates:[{content:{parts:[{text:JSON.stringify(arr.map(tr))}]}}]}})});
 await p.addInitScript(()=>{for(const [k,v] of [['toplanti:onb','1'],['toplanti:tour','1'],['toplanti:trailer','1'],['toplanti:news','"2099"'],['toplanti:clk','"x"'],['toplanti:name','"Ben"'],['toplanti:engrp','"ENGLSH"']])localStorage.setItem(k,v)});
 await S.attach(p,ADM);await p.goto(URL+'#sohbet=ENGLSH');await p.waitForTimeout(5000);await p.evaluate(()=>document.querySelectorAll('.nws,.sh-bg').forEach(x=>x.remove()));
 ok(await p.locator('.ch-m').count()>=2,'İngilizce grubu açık, mesajlar görünüyor ('+await p.locator('.ch-m').count()+')');
 const gb=p.locator('.en-bar [data-en=gem]');ok(await gb.count()===1,'İngilizce grubunda Gemini düğmesi');
 await gb.click();await p.waitForTimeout(300);ok(await p.locator('.gm-sh').count()===1,'anahtar bölmesi açıldı');
 for(const k of ['AIzaKOTAxxxxxxxxxxxxxxxxxxxxxxxxxxxxx','AIzaIYIxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx']){await p.fill('.gm-f input',k);await p.click('.gm-f button');await p.waitForTimeout(200)}
 ok(await p.locator('.gm-l li code').count()===2,'iki anahtar listede (maskeli: '+await p.locator('.gm-l li code').first().innerText()+')');
 ok(!(await p.locator('.gm-l').innerText()).includes('AIzaIYIxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'),'anahtar tam gösterilmiyor');
 await p.click('[data-gmn=test]');await p.waitForTimeout(3000);ok(/çalışıyor/i.test(await p.locator('.gm-m').innerText()),'Dene: '+await p.locator('.gm-m').innerText());
 ok(used[0].startsWith('AIzaKOTA')&&used.includes('AIzaIYIxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'),'kotası dolan anahtardan sonrakine geçti');
 await p.keyboard.press('Escape');await p.waitForTimeout(300);ok(await p.locator('.gm-sh').count()===0,'Esc kapatır');
 await p.waitForTimeout(1500);const en=await p.locator('.sk-en').allInnerTexts();
 ok(en.length>=2&&en.some(t=>/share my screen/.test(t))&&en.some(t=>/overflows/.test(t)),'mesajların altında İngilizce: '+en.map(t=>t.replace(/\s+/g,' ')).join(' | '));
 ok(await p.locator('.en-cp').count()>=2,'her mesajda Kopyala düğmesi');
 const ce=p.locator('.en-bar [data-en=all]');ok(await ce.count()===1,'“Hepsini kopyala”');
 await ce.click();await p.waitForTimeout(800);const cl=await p.evaluate(()=>navigator.clipboard.readText());ok(/^1\. When I share my screen/.test(cl),'panoya İngilizce: '+cl);
 const ls=await p.evaluate(()=>Object.keys(localStorage).filter(k=>/gem/.test(k)));ok(ls.includes('toplanti:gemk'),'anahtarlar sadece bu cihazda: '+ls.join(','));
 ok(!JSON.stringify(S.dump?S.dump():'').includes('AIzaIYI'),'buluta anahtar yazılmadı');
 await p.screenshot({path:'/tmp/claude-0/s/231587829078/scratchpad/gemini-pc.png'});
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(600);await p.screenshot({path:'/tmp/claude-0/s/231587829078/scratchpad/gemini-tel.png'});
 ok(bodies.some(b=>JSON.parse(b.contents[0].parts[0].text).length===2),'iki mesaj tek istekte çevrildi');
 ok(bodies.every(b=>b.generationConfig.thinkingConfig&&b.generationConfig.responseMimeType==='application/json'),'düşünme kapalı, JSON cevap');
 ok(!/3 short sentences/.test(bodies[0].systemInstruction.parts[0].text),'istem özet değil çeviri');
 ok(!errs.length,'JS hatası yok '+errs.slice(0,3).join(' | '));
 await b.close();console.log(bad?`✗ ${bad} hata`:'✓ hepsi geçti');process.exit(bad?1:0)})();
