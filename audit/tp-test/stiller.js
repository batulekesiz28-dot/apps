// Arayüz stillerinin ekran görüntüsü: sahte Firestore + örnek sohbet, her stil için ana ekran / sohbet (PC) + sohbet (telefon).
// node audit/tp-test/stiller.js [klasör] [stil,stil…] [--light]   (python3 -m http.server 8811, depo kökünden)
const {chromium}=require('playwright');const FF=require('./fakefs.js');const fs=require('fs');const path=require('path');
const URL='http://localhost:8811/apps/toplanti/';
const OUT=process.argv[2]||path.join(__dirname,'stiller-out');fs.mkdirSync(OUT,{recursive:true});
const ONLY=(process.argv[3]&&!process.argv[3].startsWith('--'))?process.argv[3].split(','):null;const LIGHT=process.argv.includes('--light');
const A={uid:'useraaaaaaaaaaaa1',name:'Ali Test'},B={uid:'userbbbbbbbbbbbb2',name:'Ayşe Yıldız'};
(async()=>{const S=FF.store();const now=Date.now();
 for(const u of [A,B]){S.set('toplanti_ok/'+u.uid,{at:{__fv:'ts'}});S.set('toplanti_users/'+u.uid,{n:u.name,h:u.name.split(' ')[0].toLowerCase(),on:now});}
 S.set(`toplanti_users/${A.uid}/friends/${B.uid}`,{s:'ok'});S.set(`toplanti_users/${B.uid}/friends/${A.uid}`,{s:'ok'});
 const DMP='toplanti_dm/'+[A.uid,B.uid].sort().join('_');
 const M=[[B,'Selam! Bu akşam müsait misin?'],[A,'Evet, 9 gibi olur 🙂'],[B,'Süper, o zaman görüşelim mi?'],[B,'Ekranı da paylaşırım, sunumu birlikte bitiririz.'],[A,'Olur, 9\'da!'],[A,'Ben de notları getiririm'],[B,'🎉'],[B,'Bir de şu bağlantıya bakabilir misin, dünkü toplantıdan kalan maddeler var.']];
 M.forEach(([u,t],i)=>S.set(DMP+'/msgs/m'+String(i).padStart(3,'0'),{u:u.uid,n:u.name,t,at:{__ts:now-(M.length-i)*90000}}));
 const b=await chromium.launch(process.env.PW_CHANNEL?{channel:process.env.PW_CHANNEL}:{});
 const errs=[];
 const shot=async(ui,vp,tag,fn)=>{const tel=vp==='tel';const ctx=await b.newContext(tel?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}:{viewport:{width:1366,height:800}});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(ui+' '+tag+': '+e.message));
  await ctx.route(/workers\.dev|ntfy\.sh|giphy|klipy|meme-api|wikimedia|reddit|firebase|gstatic\.com\/firebasejs/,r=>r.abort());
  await p.addInitScript(([ui,light])=>{for(const [k,v] of [['toplanti:onb','1'],['toplanti:tour','1'],['toplanti:trailer','1'],['toplanti:news','"2099"'],['toplanti:clk','"x"'],['toplanti:name','"Ben"'],['toplanti:permAsk',String(Date.now())],
    ['toplanti:theme',JSON.stringify({ui,mode:light?'light':'dark',v:4})]])localStorage.setItem(k,v)},[ui,LIGHT]);
  await S.attach(p,A);await p.goto(URL);await p.waitForTimeout(2200);
  await p.evaluate(()=>document.querySelectorAll('.nws,.sh-bg').forEach(x=>x.remove()));
  await fn(p);await p.waitForTimeout(1300);
  await p.screenshot({path:path.join(OUT,`${ui}-${tag}.png`)});await ctx.close()};
 const all=ONLY||['md3','retro','piksel','terminal'];
 for(const ui of all){
  await shot(ui,'pc','ana',async p=>{});
  await shot(ui,'pc','sohbet',async p=>{await p.evaluate(u=>People.go('dm='+u),B.uid)});
  await shot(ui,'tel','tel',async p=>{await p.evaluate(u=>People.go('dm='+u),B.uid)});
  console.log('✓ '+ui)}
 await b.close();if(errs.length){console.log('HATALAR:\n'+errs.join('\n'));process.exitCode=1}})();
