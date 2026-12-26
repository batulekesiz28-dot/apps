/* El kaldır · Fısılda · Giriş sesi — üç gerçek WebRTC kişisi. node konus.js [tel]; ffmpeg gerekir. Kök: python3 -m http.server 8811 */
const {two}=require('./two.js'),{execFileSync:X}=require('child_process'),os=require('os'),path=require('path'),fs=require('fs');
const tel=process.argv.includes('tel'),O=process.env.SHOT||fs.mkdtempSync(path.join(os.tmpdir(),'konus-'));let bad=0;const ok=(c,t)=>{if(!c)bad++;console.log(c?'✓':'✗ HATA',t)};
const ses=path.join(O,'zil.wav');X('ffmpeg',['-y','-loglevel','error','-f','lavfi','-i','sine=600:d=5',ses]);
(async()=>{const{b,pages:[A,B,D],join,until,st}=await two(tel?{width:390,height:780}:undefined,['Ali','Ayşe','Can']);const W=ms=>A.waitForTimeout(ms),cek=(p,n)=>p.screenshot({path:path.join(O,(tel?'t-':'p-')+n+'.png')});
 const bagli=(p,n)=>until(async()=>{const s=await st(p);return s.peers.length===n&&s.peers.every(x=>x.cs==='connected'&&x.dc==='open')},30000);
 /* B'nin A'dan aldığı ses paketi ve enerji (ms boyunca) */
 const al=(p,ad,ms=700)=>p.evaluate(async([ad,ms])=>{const q=[...P.values()].find(x=>x.name===ad),o=async()=>{let n=0,e=0;(await q.pc.getStats()).forEach(r=>{if(r.type==='inbound-rtp'&&r.kind==='audio'){n+=r.packetsReceived;e+=r.totalAudioEnergy||0}});return[n,e]};const a=await o();await new Promise(r=>setTimeout(r,ms));const b=await o();return{n:b[0]-a[0],e:b[1]-a[1]}},[ad,ms]);
 /* ayar: giriş sesi = kendi dosyam (5 sn → 3 sn'ye iner) */
 await A.evaluate(()=>{sessionStorage.x=1});
 await join(A);await join(B);ok(await bagli(A,1),'iki kişi bağlı');
 ok(await A.locator('#dock [data-a=el]').isHidden()&&!await A.evaluate(()=>{C.side='people';paintAll();const v=!!document.querySelector('[data-fis]');C.side='';paintAll();return v}),'iki kişide El kaldır ve Fısılda görünmüyor');
 ok(await A.evaluate(()=>!Soz._t.cald),'giriş sesi seçilmemişken çalmıyor');
 await D.evaluate(()=>localStorage.setItem('toplanti:soz',JSON.stringify({g:'tada'})));await join(D);ok(await bagli(A,2)&&await bagli(B,2)&&await bagli(D,2),'üç kişi bağlı');
 ok(await until(async()=>await A.evaluate(()=>Soz._t.cald)==='tada'&&await B.evaluate(()=>Soz._t.cald)==='tada',6000),'Can girince giriş sesi ikisinde de çalıyor');ok(await D.evaluate(()=>!Soz._t.cald),'içeridekilerin giriş sesi yeni gelene çalmıyor');
 /* el kaldır */
 await W(500);await A.click('#dock [data-a=el]');ok(await until(()=>D.evaluate(()=>[...document.querySelectorAll('.toast')].some(t=>/Ali söz istiyor/.test(t.innerText)))),'el kalkınca haber gidiyor');
 await B.evaluate(()=>Soz.el());await W(500);const s=await Promise.all([A,B,D].map(p=>p.evaluate(()=>Soz.sira().map(i=>i===me?C.name:P.get(i).name).join())));ok(s.every(x=>x==='Ali,Ayşe'),'sıra herkeste aynı '+s.join(' / '));
 ok(await D.locator('.sz-b').count()===2&&await D.evaluate(()=>[...P.values()].every(p=>document.querySelector(`.tile[data-k="${p.id}"] .sz-b b`).textContent===(p.name==='Ali'?'1':'2'))),'kutucuklarda sıra numarası');await cek(A,'el');
 await A.evaluate(()=>Soz.el());await W(400);ok(await D.locator('.sz-b').count()===1&&!await D.locator('.sz-b b').count(),'el inince sıra kayıyor');await B.evaluate(()=>Soz.el());await W(300);ok(!await D.locator('.sz-b').count(),'herkes indirince kalmıyor');
 /* fısılda: A → Ayşe, mikrofon açıkken */
 await A.click('#dock [data-a=people]');await W(400);const dg=A.locator('[data-fis]').filter({has:A.locator('xpath=self::*[contains(@aria-label,"Ayşe")]')}),kt=async()=>{const r=await A.locator('[data-fis][aria-label^="Ayşe"]').boundingBox();await A.mouse.move(r.x+r.width/2,r.y+r.height/2)};
 ok(await A.locator('[data-fis]').count()===2&&await A.evaluate(()=>{const s=document.querySelector('#side');return s.scrollWidth<=s.clientWidth+1}),'Kişiler’de iki Fısılda düğmesi, taşma yok');await cek(A,'kisiler');
 const once=await al(D,'Ali');ok(once.e>1e-5,'önce Can, Ali’yi duyuyor '+JSON.stringify(once));
 await kt();await A.mouse.down();ok(await until(()=>A.evaluate(()=>!!Soz._t.fis),4000),'basılı tutunca fısıltı başlıyor');await W(900);const[ay,ca]=await Promise.all([al(B,'Ali',1500),al(D,'Ali',1500)]);ok(ay.n>50&&ay.e>0,'Ayşe duyuyor '+JSON.stringify(ay));ok(ca.n>50&&ca.e<1e-8,'Can’a tam sessizlik gidiyor '+JSON.stringify(ca));
 ok(await B.evaluate(()=>/Sana fısıldıyor/.test(document.querySelector('.sz-b')?.textContent))&&!await D.locator('.sz-b').count(),'yalnız Ayşe “Sana fısıldıyor” görüyor');ok(/Ayşe seni duyuyor/.test(await A.textContent('#szF')),'üstte kime fısıldadığın yazıyor');ok(await A.evaluate(()=>{const r=document.querySelector('#szF').getBoundingClientRect(),e=document.elementsFromPoint(r.x+r.width/2,r.y+r.height/2);return r.left>=0&&r.right<=innerWidth}),'yazı ekrana sığıyor');await cek(A,'fisilda');await cek(B,'fisildanan');
 ok(await A.evaluate(()=>{const n=[];P.forEach(p=>{const f=p.dc.send;p.dc.send=function(s){n.push(s);return f.call(p.dc,s)}});CC.sync();return CC.__t.live===false&&!n.some(x=>/"cap"/.test(x))}),'altyazı durdu');
 await A.mouse.up();await W(900);ok((await al(D,'Ali',1500)).e>1e-5&&!await A.locator('#szF').count()&&!await B.locator('.sz-b').count(),'bırakınca Can yine duyuyor, yazılar kalktı');
 /* mikrofon kapalıyken + tuşla */
 await A.evaluate(async()=>{await micSet(false);C.side='';paintAll();Sfx.close(true);localStorage.setItem('toplanti:soz',JSON.stringify({t:'f'}))});await W(1200);const f0=await al(B,'Ali');
 await A.keyboard.down('f');await until(()=>A.evaluate(()=>!!Soz._t.fis),4000);await W(200);const[a2,c2]=await Promise.all([al(B,'Ali',1500),al(D,'Ali',1500)]);ok(f0.e<1e-7&&a2.e>1e-5&&c2.e<1e-7,'mikrofon kapalıyken F tuşu: Ayşe duyuyor, Can’a sessizlik '+JSON.stringify([f0,a2,c2]));ok(await D.evaluate(()=>[...P.values()].find(p=>p.name==='Ali').st.mic===false),'başkaları mikrofonunu hâlâ kapalı görüyor');
 await A.keyboard.up('f');await W(500);const s2=await al(D,'Ali');ok(s2.e<1e-6&&await A.evaluate(()=>!L.proc.enabled),'bırakınca mikrofon yine kapalı '+JSON.stringify(s2));
 /* fısıltı sürerken biri çıkıp girsin, hedef düşsün */
 await A.keyboard.down('f');await until(()=>A.evaluate(()=>!!Soz._t.fis),4000);await D.evaluate(()=>{C.mode='oda';leaveQuiet()});await W(800);await D.evaluate(()=>localStorage.setItem('toplanti:soz',JSON.stringify({t:'f'})));await D.evaluate(()=>{document.body.click()});await join(D);await bagli(A,2);await W(500);ok((await al(D,'Ali',1500)).e<1e-7,'fısıltı sürerken giren kişi duymuyor');
 await B.evaluate(()=>{C.mode='oda';leaveQuiet()});await W(800);ok((await al(D,'Ali',1500)).e<1e-7&&!await A.locator('#szF').count(),'hedef çıkınca parmak kalkana kadar başkasına açılmıyor');await A.keyboard.up('f');await A.evaluate(()=>micSet(true));await W(900);ok((await al(D,'Ali',1500)).e>1e-5,'bırakıp mikrofonu açınca bağlantı normale döndü');
 ok(await A.evaluate(()=>{const i=document.createElement('input');document.body.append(i);i.focus();return true}),'(kutu)');await A.keyboard.press('f');ok(!await A.evaluate(()=>Soz._t.src)&&await A.evaluate(()=>document.activeElement.value==='f'),'yazı yazarken tuş çalışmıyor');await A.evaluate(()=>document.activeElement.remove());
 /* ayarlar + kendi sesin */
 await B.evaluate(()=>{localStorage.setItem('toplanti:soz','{}');Object.keys(localStorage).filter(k=>/sfx/.test(k)).forEach(k=>localStorage.removeItem(k));location.hash='ayarlar/ses'});await W(1200);if(!await B.locator('#szG').count())await B.evaluate(()=>{sheet?.('ses')}).catch(()=>{});
 ok(await until(()=>B.locator('#szG').count(),5000),'Ayarlar › Ses’te Giriş sesin var');await B.setInputFiles('#szD',ses);ok(await until(()=>B.evaluate(()=>{const o=document.querySelector('#szG')?.selectedOptions[0];return /zil/.test(o?.textContent||'')}),5000),'kendi sesin eklendi ve seçildi');await B.locator('.sz-g').scrollIntoViewIfNeeded();await cek(B,'ayar');
 await B.locator('[data-sz=t]').click();await B.keyboard.press('F8');ok(await B.textContent('[data-sz=t]')==='F8','fısıldama tuşu seçiliyor');
 ok(await B.evaluate(()=>{const w=innerWidth;return[...document.querySelectorAll('.sz-g *,.sz-t *')].every(x=>x.getBoundingClientRect().right<=w+1)}),'ayarlar ekrana sığıyor');
 await A.evaluate(()=>{Soz._t.cald='';Soz._t.son.clear()});await join(B);ok(await until(()=>A.evaluate(()=>/^wav 3\.0/.test(Soz._t.cald)),12000),'kendi sesin 3 sn’ye kısalıp karşıda çalıyor '+await A.evaluate(()=>Soz._t.cald));
 ok(await A.evaluate(()=>PF.rx.size===0),'dosya kanalında artık yok');
 await A.evaluate(()=>{const p=[...P.values()].find(p=>p.name==='Ayşe');Soz._t.cald='';Soz.recv(p,{t:'gir',id:'tada'});Soz.recv(p,{t:'gir',id:'__proto__'});Soz.got(new Blob(['x']),{},p)});await W(300);ok(await A.evaluate(()=>!Soz._t.cald),'bir dakika içinde ikinci kez çalmıyor, bozuk veri sorun çıkarmıyor');
 const er=[A,B,D].flatMap(p=>p.errs).filter(e=>!/Transition was/.test(e));ok(!er.length,'sayfa hatası yok '+er.join(' | '));await b.close();console.log(bad?bad+' HATA':'hepsi tamam');process.exit(bad?1:0)})().catch(e=>{console.log('✗ HATA',e.message);process.exit(1)});
