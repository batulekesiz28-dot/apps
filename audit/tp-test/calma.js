/* çalma testi (2026-12-25, kullanıcı: “telefonda sürekli çalıyor pc'den açsak bile”): Ali arar; Ayşe'nin iki cihazı var (bilgisayar + telefon).
   Biri açınca/reddedince öbürü hemen susmalı, bir daha çalmamalı; arayan vazgeçince ikisi de susmalı. + dar panelde yazma kutusu.
   Önce repo kökünde python3 -m http.server 8811. Kullanım: node calma.js — görüntüler SHOT klasörüne. */
const {chromium}=require('playwright'),fakefs=require('./fakefs'),OUT=process.env.SHOT||require('fs').mkdtempSync(require('os').tmpdir()+'/calma-');
const A={uid:'aliaaaaaaaaaaaaaaaaaaaaaaaaa',name:'Ali Test',email:'a@x'},B={uid:'aysebbbbbbbbbbbbbbbbbbbbbbbb',name:'Ayşe Test',email:'b@x'},DM='dm:'+[A.uid,B.uid].sort().join('_');
const ok=(c,m)=>{if(!c)process.exitCode=1;console.log(c?'✓':'✗ HATA',m)},until=async(f,ms=9000)=>{const t=Date.now();while(Date.now()-t<ms){if(await f())return Date.now()-t+1;await new Promise(r=>setTimeout(r,100))}return 0};
(async()=>{const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']}),S=fakefs.store(),T={__ts:Date.now()},NT='tp'+'a1'.repeat(11),NA='tp'+'b2'.repeat(11);
 for(const[u,h,nt]of[[A,'ali',NA],[B,'ayse',NT]]){S.set('toplanti_users/'+u.uid,{n:u.name,h,on:T,at:T,nt});S.set('toplanti_handles/'+h,{u:u.uid});S.set('toplanti_ok/'+u.uid,{n:u.name,at:T})}
 S.set(`toplanti_users/${A.uid}/friends/${B.uid}`,{s:'ok',at:T});S.set(`toplanti_users/${B.uid}/friends/${A.uid}`,{s:'ok',at:T});
 const ping=[];const ac=async(u,vp,nt)=>{const c=await b.newContext(vp),p=await c.newPage();p.errs=[];p.on('pageerror',e=>{if(!/Transition was skipped/.test(e.message))p.errs.push(e.message)});await S.attach(p,u);
  await p.addInitScript(([n,nt])=>{for(const[k,v]of[['toplanti:onb','1'],['toplanti:tour','1'],['toplanti:trailer','1'],['toplanti:news','"2099"'],['toplanti:clk','"x"'],['toplanti:name',JSON.stringify(n)],['toplanti:ntfy',JSON.stringify({on:true,topic:nt})]])localStorage.setItem(k,v)},[u.name,nt]);
  await p.goto('http://localhost:8811/apps/toplanti/');await until(()=>p.evaluate(()=>typeof People!=='undefined'&&People.signed&&!!People.me));await p.evaluate(()=>{ICE.length=0;window.__p=[];const o=Bil.ping;Bil.ping=async(t,x)=>{__p.push({t,u:x.url||'',pr:x.prio});return true}});return p};
 const vp={viewport:{width:1280,height:800}},tv={viewport:{width:390,height:844},isMobile:true,hasTouch:true};
 const[ali,pc,tel]=await Promise.all([ac(A,vp,NA),ac(B,vp,NT),ac(B,tv,NT)]);await tel.waitForTimeout(1500);
 const cal=p=>p.locator('.rg-bg').count().then(n=>n>0),ikisi=async()=>await cal(pc)&&await cal(tel),ara=()=>ali.evaluate(k=>People.call?People.call(k,{voice:1}):Chat.call(k,{voice:1}),DM),kapat=async(...l)=>{for(const p of l)await p.evaluate(()=>{if(C.in)leave();else leaveQuiet();location.hash=''});await ali.waitForTimeout(900)};
 /* 1: bilgisayarda aç */
 await ara();ok(await until(ikisi),'iki cihaz da çalıyor');await pc.click('.rg-bg [data-rg=yes]');let t=await until(async()=>!await cal(tel),6000);ok(t,`bilgisayarda açınca telefon sustu (${t} ms)`);
 ok(!await tel.evaluate(()=>[...document.querySelectorAll('.toast')].some(x=>/Cevapsız/.test(x.textContent))),'telefonda “Cevapsız arama” yazmıyor');
 ok(await until(()=>pc.evaluate(()=>C.in&&[...P.values()].some(p=>p.joined)),15000),'görüşme kuruldu');
 const P1=await pc.evaluate(()=>__p),P0=await ali.evaluate(()=>__p);ok(P1.some(x=>x.t===NT&&/#cevap=/.test(x.u)&&x.pr>=4),'kapalı telefona sustur haberi acil gidiyor');ok(P1.filter(x=>/#cevap=/.test(x.u)).length===1,'haber bir kez');ok(P0.some(x=>x.t===NT&&/#cevap=/.test(x.u)&&x.pr>=4),'arayan da acil sustur gönderiyor');
 await tel.waitForTimeout(1500);ok(!await cal(tel),'telefon bir daha çalmıyor');
 /* dar panel: görüşmenin yanındaki sohbet */
 await pc.evaluate(()=>sideOpen('chat'));await pc.waitForTimeout(700);const d=await pc.evaluate(()=>{const t=document.querySelector('.side .ch-f textarea'),f=t.closest('.ch-f');return{w:t.offsetWidth,h:t.offsetHeight,tas:f.scrollWidth-f.clientWidth,n:[...f.querySelectorAll('.ch-eb')].filter(x=>x.offsetParent).length}});ok(d.w>=130&&d.h<60&&d.tas<=1,'dar panelde yazma kutusu geniş '+JSON.stringify(d));await pc.screenshot({path:OUT+'/calma-dar.png'});
 await pc.click('.side .ch-plus');await pc.waitForTimeout(300);ok(await pc.evaluate(()=>['GIF','Dosya','Kamera'].every(x=>document.querySelector('.ch-plm')?.textContent.includes(x))),'gizlenen düğmeler + menüsünde');await pc.keyboard.press('Escape');
 await kapat(pc,ali);await tel.waitForTimeout(400);
 /* 2: telefonda reddet */
 await ara();ok(await until(ikisi),'ikinci arama çalıyor');await tel.click('.rg-bg [data-rg=no]');t=await until(async()=>!await cal(pc),6000);ok(t,`telefonda reddedince bilgisayar sustu (${t} ms)`);await kapat(ali);
 /* 3: arayan vazgeçer */
 await ara();ok(await until(ikisi),'üçüncü arama çalıyor');await kapat(ali);t=await until(async()=>!await cal(pc)&&!await cal(tel),6000);ok(t,'arayan kapatınca ikisi de sustu');ok(await tel.evaluate(()=>[...document.querySelectorAll('.toast')].some(x=>/Cevapsız/.test(x.textContent))),'“Cevapsız arama” yazıyor');
 /* 4: sayfa kapalıyken açılmış arama, sonradan açılan sayfada çalmaz */
 await ara();await until(ikisi);await pc.click('.rg-bg [data-rg=yes]');await until(()=>pc.evaluate(()=>C.in));await tel.reload();await tel.waitForTimeout(4500);ok(!await cal(tel),'sonradan açılan telefon çalmıyor');await kapat(pc,ali);
 for(const[n,p]of[['ali',ali],['pc',pc],['tel',tel]])ok(!p.errs.length,n+' konsol temiz '+p.errs.slice(0,2).join(' | '));
 await b.close();console.log(OUT,process.exitCode?'HATA VAR':'hepsi tamam')})().catch(e=>{console.error(e);process.exit(1)});
