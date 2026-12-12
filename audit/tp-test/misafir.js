// Misafir onayı (2026-12-12): yönetici + hesapsız misafir, sahte Firestore. node audit/tp-test/misafir.js (python3 -m http.server 8811, depo kökünden)
// Akış: misafir istek → yönetici reddeder → yeniden ister → onaylar → perde kalkar, yenileyince açık kalır.
const {chromium}=require('playwright');const FF=require('./fakefs.js');
const ADM={uid:'dRjhSBDffhR8NsPgEnqcB2NVtL83',name:'Yönetici Test'};const D=require('os').tmpdir()+'/';
(async()=>{const S=FF.store();S.set('toplanti_users/'+ADM.uid,{n:ADM.name,h:'fluxus',on:Date.now()});S.set('toplanti_handles/fluxus',{u:ADM.uid});
 const b=await chromium.launch();
 const mk=async(u,q,tel)=>{const ctx=await b.newContext(tel?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:800}});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await ctx.route(/workers\.dev|gstatic\.com|googleapis|ntfy\.sh|giphy|klipy|meme-api|reddit|pollinations|wikimedia/,r=>r.abort());
  await p.addInitScript(()=>{for(const [k,v] of [['toplanti:onb','1'],['toplanti:tour','1'],['toplanti:trailer','1'],['toplanti:news','"2099"'],['toplanti:clk','"x"']])localStorage.setItem(k,v)});
  await S.attach(p,u);await p.goto('http://localhost:8811/apps/toplanti/'+q);await p.waitForTimeout(2500);return p};
 const pa=await mk(ADM,'',false),pg=await mk(null,'?gonay#oda=ABCDEF',true);
 const gs=()=>pg.evaluate(()=>{const g=document.querySelector('.apg');return g?g.dataset.k+' | '+g.innerText.replace(/\s+/g,' ').slice(0,90):'perde yok'});
 console.log('misafir ilk',await gs());await pg.screenshot({path:D+'g1.png'});
 await pg.fill('#gnm','Zeynep Misafir');await pg.locator('[data-gp=send]').click();await pg.waitForTimeout(1200);console.log('misafir gönderdi',await gs());
 await pa.evaluate(()=>{location.hash='';document.querySelectorAll('.nws,.sh-bg').forEach(x=>x.remove())});await pa.waitForTimeout(1200);
 console.log('yönetici liste',await pa.evaluate(()=>document.querySelector('#aph')?.innerText.replace(/\s+/g,' ').slice(0,200)));
 await pa.screenshot({path:D+'g2.png'});
 await pa.locator('[data-p=apno]').first().click();await pa.waitForTimeout(1200);console.log('ret sonrası misafir',await gs());
 await pg.locator('[data-gp=again]').click();await pg.waitForTimeout(1200);console.log('yeniden istedi',await gs());
 console.log('yönetici liste 2',await pa.evaluate(()=>document.querySelector('#aph')?.innerText.replace(/\s+/g,' ').slice(0,120)));
 await pa.locator('[data-p=apok]').first().click();await pa.waitForTimeout(1500);console.log('onay sonrası misafir',await gs(),'hash',await pg.evaluate(()=>location.hash));
 await pg.reload();await pg.waitForTimeout(2500);console.log('yenileyince',await gs());
 console.log('mesajlar',S.list('toplanti/ONAYMS/msgs').map(x=>x.d.u.slice(0,6)+':'+x.d.t).join(' , '));
 console.log('hatalar',pa.errs,pg.errs);await b.close()})();
