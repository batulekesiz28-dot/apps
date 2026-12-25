/* Ekrana at: 40 sn'lik klip iki ekranda da 30 sn oynayıp kapanır; 25 MB'tan büyük (35 MB) dosya da gider. İki gerçek WebRTC kişisi, ffmpeg gerekir. */
const {two}=require('./two.js'),{execFileSync:X}=require('child_process'),os=require('os'),path=require('path'),fs=require('fs');
const O=fs.mkdtempSync(path.join(os.tmpdir(),'atisu-'));let bad=0;const ok=(c,t)=>{if(!c)bad++;console.log(c?'✓':'✗ HATA',t)};
const yk=path.join(O,'uzun.webm');X('ffmpeg',['-y','-loglevel','error','-f','lavfi','-i','testsrc=s=160x90:d=40:r=10','-f','lavfi','-i','sine=440:d=40','-c:v','libvpx','-c:a','libopus',yk]);
fs.appendFileSync(yk,Buffer.alloc(35e6)); // sonuna boş veri: klip aynı, dosya 35 MB
(async()=>{const{b,pages:[A,B],join,until,st}=await two();await join(A);await join(B);
 ok(await until(async()=>(await st(A)).peers.some(p=>p.dc==='open')&&(await A.evaluate(()=>pfPeers(C.code).length))>0),'bağlandı');
 const t=p=>p.evaluate(()=>document.querySelector('.at-ov video')?.currentTime||0),cub=p=>p.evaluate(()=>document.querySelector('.at-bar')?.getAnimations()[0]?.effect.getTiming().duration);
 await B.mouse.click(5,5);await A.evaluate(()=>Atis.open());await A.setInputFiles('.at-add input',yk);ok(await until(()=>A.locator('.at-b').count()),'35 MB klip eklendi');
 ok(/en çok 30 sn/.test(await A.textContent('.atp .fx-f')),'panelde 30 sn yazıyor');
 await A.locator('.at-b').first().click();ok(await until(async()=>await t(A)>.2),'atanda oynuyor');ok(await until(async()=>await t(B)>.2),'35 MB karşıya ulaştı, oynuyor');const b0=Date.now()-1000*await t(B);
 ok(await cub(A)===30000&&await cub(B)===30000,'süre çubuğu 30 sn');
 await B.waitForTimeout(Math.max(0,b0+20000-Date.now()));ok(await t(A)>15.5&&await t(B)>15.5,'15. saniyeden sonra sürüyor '+[await t(A),await t(B)]);
 await B.waitForTimeout(Math.max(0,b0+28500-Date.now()));ok(await t(B)>25,'28. saniyede hâlâ oynuyor');
 await B.waitForTimeout(Math.max(0,b0+32500-Date.now()));ok(!await A.locator('.at-ov').count()&&!await B.locator('.at-ov').count(),'30 sn dolunca ikisinde de kapandı');
 ok(!A.errs.length&&!B.errs.length,'sayfa hatası yok '+A.errs+B.errs);await b.close();fs.rmSync(O,{recursive:true});console.log(bad?bad+' HATA':'hepsi tamam');process.exit(bad?1:0)})().catch(e=>{console.log('✗ HATA',e.message);process.exit(1)});
