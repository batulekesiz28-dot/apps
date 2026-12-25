/* Fragman düğmesi: ana ekranda (bilgisayar), Ayarlar listesinde (telefon) ve sağ tık menüsünde; basınca film açılır, Esc kapatır, taşma yok.
   Önce repo kökünde python3 -m http.server 8811. Kullanım: node fragman-tusu.js — görüntüler SHOT klasörüne. */
const {chromium}=require('playwright');const FF=require('./fakefs.js');const os=require('os'),path=require('path'),fs=require('fs');
const O=(process.env.SHOT||fs.mkdtempSync(path.join(os.tmpdir(),'fragman-')))+'/',U={uid:'useraaaaaaaaaaaa1',name:'Ali Test'};
let BAD=0;const ok=(c,m)=>{if(!c)BAD++;console.log(c?'✓':'✗ HATA',m)};
(async()=>{const b=await chromium.launch();
 for(const[ad,w,h,tel]of[['bilgisayar',1366,768],['dar',800,700],['telefon',390,844,1]]){
  const S=FF.store();S.set('toplanti_ok/'+U.uid,{at:{__fv:'ts'}});S.set('toplanti_handles/ali',{u:U.uid});S.set('toplanti_users/'+U.uid,{n:U.name,h:'ali',ph:'',on:{__fv:'ts'},at:{__fv:'ts'}});await S.flush?.();
  const ctx=await b.newContext({viewport:{width:w,height:h},...(tel?{isMobile:true,hasTouch:true}:{})}),p=await ctx.newPage();p.setDefaultTimeout(5000);
  p.on('pageerror',e=>{BAD++;console.log('✗ SAYFA HATASI',e.message)});await ctx.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
  await p.addInitScript(()=>{for(const[k,v]of Object.entries({'toplanti:onb':'2','toplanti:tour':'1','toplanti:trailer':'1','toplanti:news':'"2099"','toplanti:clk':'"x"','toplanti:name':'"Ben"'}))if(localStorage.getItem(k)==null)localStorage.setItem(k,v)});
  await S.attach(p,U);await p.goto('http://localhost:8811/apps/toplanti/');await p.waitForTimeout(2500);await p.evaluate(()=>document.querySelectorAll('.nws,.sh-bg').forEach(x=>x.remove()));
  const izle=async(l,n)=>{await l.click();await p.waitForTimeout(900);ok(await p.evaluate(()=>Trailer.on&&!!document.querySelector('.trl')),`${ad}: ${n} filmi açıyor`);ok(!await p.locator('.ch-pop').count(),`${ad}: menü kapandı`);await p.waitForTimeout(3000);await p.screenshot({path:O+ad+'-film.png'});await p.keyboard.press('Escape');await p.waitForTimeout(800);ok(await p.evaluate(()=>!Trailer.on),`${ad}: Esc kapatıyor`)};
  if(tel){await p.locator('.sb-bn [data-p=set]').click();await p.waitForTimeout(500);await p.locator('.st-r[href="#ayarlar/daha"]').click();await p.waitForTimeout(500);const l=p.locator('.st-r[data-trailer]:visible');await l.scrollIntoViewIfNeeded();await p.screenshot({path:O+ad+'.png'});ok((await l.boundingBox())?.height>=40,'telefon: dokunma alanı ≥40px');await izle(l,'Ayarlar satırı')}
  else{await p.screenshot({path:O+ad+'.png'});const stil=await p.evaluate(()=>Look.L.UIS.map(x=>x[0]));
   const kesik=()=>p.evaluate(()=>[...document.querySelectorAll('.hm-qa>span')].filter(e=>e.scrollWidth>e.clientWidth).map(e=>e.textContent));
   for(const u of stil){await p.evaluate(u=>Look.set({ui:u}),u);await p.waitForTimeout(350);const k=await kesik();ok(!k.length&&await p.locator('.hm-q [data-trailer]').isVisible(),`${ad}/${u}: yazılar tam ${k}`);if(k.length)await p.screenshot({path:O+ad+'-'+u+'.png'})}
   await p.evaluate(u=>Look.set({ui:u}),stil[0]);await p.waitForTimeout(300);await izle(p.locator('.hm-q [data-trailer]'),'ana ekran düğmesi');await p.mouse.click(w-20,h-20,{button:'right'});await p.waitForTimeout(400);await izle(p.locator('.ch-pop [data-trailer]'),'sağ tık menüsü')}
  await ctx.close()}
 await b.close();console.log(BAD?BAD+' hata':'hepsi tamam',O);process.exit(BAD?1:0)})();
