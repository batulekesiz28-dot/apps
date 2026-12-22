/* Hava sahneleri (kar, yağmur) ekran görüntüsü + kare süresi: node hava.js <klasör> [sahne,sahne] [--light] [--tel] [--hold] [--sn=8]
   Önce repo kökünde python3 -m http.server 8811. Sahte Firestore + örnek sohbet; sonunda hata sayısı ve ortalama kare süresi yazar. */
const {chromium}=require('playwright');const FF=require('./fakefs.js'),fs=require('fs'),path=require('path');
const a=process.argv.slice(2),fl=k=>a.includes('--'+k),OUT=a[0]||'.',SC=(a[1]&&!a[1].startsWith('--')?a[1]:'kar,yagmur').split(','),SN=+(a.find(x=>x.startsWith('--sn='))||'--sn=8').slice(5);fs.mkdirSync(OUT,{recursive:true});
const A={uid:'useraaaaaaaaaaaa1',name:'Ali Test'},B={uid:'userbbbbbbbbbbbb2',name:'Ayşe Yıldız'};
(async()=>{const S=FF.store(),now=Date.now();for(const u of [A,B]){S.set('toplanti_ok/'+u.uid,{at:{__fv:'ts'}});S.set('toplanti_users/'+u.uid,{n:u.name,h:u.name.split(' ')[0].toLowerCase(),on:now})}
 S.set(`toplanti_users/${A.uid}/friends/${B.uid}`,{s:'ok'});S.set(`toplanti_users/${B.uid}/friends/${A.uid}`,{s:'ok'});
 [[B,'Selam! Bu akşam müsait misin?'],[A,'Evet, 9 gibi olur'],[B,'Dışarısı bembeyaz, pencereden baktın mı?'],[A,'Şimdi baktım, çok güzel'],[B,'Ekranı da paylaşırım, sunumu birlikte bitiririz.'],[A,'Olur, 9\'da!']].forEach(([u,t],i)=>S.set('toplanti_dm/'+[A.uid,B.uid].sort().join('_')+'/msgs/m'+i,{u:u.uid,n:u.name,t,at:{__ts:now-(9-i)*90000}}));
 const b=await chromium.launch();let bad=0;
 for(const sc of SC){const ctx=await b.newContext(fl('tel')?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1366,height:768}}),p=await ctx.newPage();
  p.on('pageerror',e=>{bad++;console.log('✗',sc,e.message)});p.on('console',m=>{if(['error','warning'].includes(m.type())&&/lookfx|bubfx/.test(m.text())){bad++;console.log('✗',m.text())}});
  await ctx.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
  await p.addInitScript(t=>{for(const [k,v] of Object.entries({'toplanti:onb':'2','toplanti:tour':'1','toplanti:trailer':'1','toplanti:news':'"2099"','toplanti:name':'"Ben"','toplanti:permAsk':String(Date.now()),'toplanti:theme':JSON.stringify(t)}))localStorage.setItem(k,v)},{anim:sc,mode:fl('light')?'light':'dark',v:4,ph:'z'});
  await S.attach(p,A);await p.goto('http://localhost:8811/apps/toplanti/');await p.waitForTimeout(2300);await p.evaluate(()=>document.querySelectorAll('.nws,.sh-bg').forEach(x=>x.remove()));
  const n=sc+(fl('light')?'-acik':'')+(fl('tel')?'-tel':'')+(fl('hold')?'-tut':'');if(!fl('hold')){await p.waitForTimeout(1500);await p.screenshot({path:path.join(OUT,n+'-ana.png')})}
  await p.evaluate(u=>People.go('dm='+u),B.uid);await p.waitForTimeout(SN*1000);
  if(fl('hold')){const q=await p.evaluate(()=>{const r=document.querySelector('.ch-list').getBoundingClientRect();return[r.left+r.width*.5,r.top+40]});await p.mouse.move(...q);await p.mouse.down();await p.waitForTimeout(2600)}
  await p.screenshot({path:path.join(OUT,n+'-sohbet.png')});
  const ms=await p.evaluate(()=>new Promise(r=>{let n=0,t0;const f=t=>{t0??=t;if(++n>90)r((t-t0)/(n-1));else requestAnimationFrame(f)};requestAnimationFrame(f)}));console.log('✓',n,'kare',ms.toFixed(1)+' ms',JSON.stringify(await p.evaluate(()=>window.BubFX?._st?.())));await ctx.close()}
 await b.close();if(bad)process.exitCode=1})();
