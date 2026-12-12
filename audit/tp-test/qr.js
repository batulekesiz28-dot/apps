// QR ile giriş: bilgisayar (girişsiz) karekod/kod gösterir, telefon (girişli) onaylar, oturum şifreli geçer.
// node audit/tp-test/qr.js   (python3 -m http.server 8811, depo kökünden)
const {chromium}=require('playwright');const FF=require('./fakefs.js');
const URL='http://localhost:8811/apps/toplanti/';const A={uid:'useraaaaaaaaaaaa1',name:'Ali Test'};
let bad=0;const ok=(c,t)=>{if(!c)bad++;console.log((c?'✓ ':'✗ ')+t)};
(async()=>{const S=FF.store();S.set('toplanti_ok/'+A.uid,{at:{__fv:'ts'}});S.set('toplanti_users/'+A.uid,{n:A.name,h:'ali',on:Date.now()});
 const b=await chromium.launch();
 const mk=async(u,tel)=>{const ctx=await b.newContext(tel?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:800}});const p=await ctx.newPage();p.errs=[];
  p.on('pageerror',e=>p.errs.push(e.message));
  await ctx.route(/workers\.dev|gstatic\.com|googleapis|ntfy\.sh|giphy|klipy|meme-api|wikimedia|reddit/,r=>r.abort());
  await p.addInitScript(()=>{for(const [k,v] of [['toplanti:onb','1'],['toplanti:tour','1'],['toplanti:trailer','1'],['toplanti:clk','"x"'],['toplanti:name','"Ben"']])localStorage.setItem(k,v)});
  await S.attach(p,u);await p.goto(URL);await p.waitForTimeout(2500);await p.keyboard.press('Escape');await p.evaluate(()=>document.querySelectorAll('.nws').forEach(x=>x.remove()));return p};
 const pc=await mk(null,false),ph=await mk(A,true);
 // telefondaki sahte kullanıcıya Firebase'in toJSON'unu ver
 await ph.evaluate(()=>Chat.fb().then(a=>{const u=a.auth().currentUser;u.toJSON=()=>({uid:u.uid,displayName:u.displayName,email:u.email,stsTokenManager:{refreshToken:'REFRESH-XYZ',accessToken:'acc',expirationTime:Date.now()+3e6}})}));
 ok(await pc.locator('[data-qrpc]:visible').count()>0,'bilgisayarda “Telefonla giriş” düğmesi var');
 await pc.evaluate(()=>QRLogin.show());await pc.waitForTimeout(1500);
 ok(await pc.locator('.qr-im svg').count()===1,'karekod çizildi');
 const code=(await pc.locator('.qr-k').innerText()).replace(/\s/g,'');ok(/^[A-Z0-9]{6}$/.test(code),'kod '+code);
 const docs=S.list('toplanti/'+code+'/sig');ok(docs.length===1&&docs[0].d.f==='qrpc','açık anahtar odaya yazıldı');
 ok(!/REFRESH|uid/.test(JSON.stringify(docs)),'odada oturum bilgisi yok');
 await pc.screenshot({path:'/tmp/claude-0/s/231587829078/scratchpad/cm/qr-pc.png'});
 // reddet
 await ph.evaluate(c=>QRLogin.phone(c),code);await ph.waitForTimeout(1200);
 ok(await ph.locator('.qr-ph [data-qr=ok]').count()===1,'telefonda onay penceresi');
 await ph.screenshot({path:'/tmp/claude-0/s/231587829078/scratchpad/cm/qr-ph.png'});
 await ph.locator('[data-qr=no]').click();await pc.waitForTimeout(1200);
 ok(/reddedildi/i.test(await pc.locator('.qr-st').innerText()),'reddedince bilgisayar söyledi');
 // kod yazarak onayla (adres yoluyla)
 await ph.evaluate(c=>{location.hash='qr='+c},code);await ph.waitForTimeout(2200);
 ok(!/qr=/.test(await ph.evaluate(()=>location.hash)),'adres temizlendi');
 ok(await ph.locator('.qr-ph [data-qr=ok]').count()===1,'adresle açılınca onay penceresi');
 await ph.locator('[data-qr=ok]').click();await ph.waitForTimeout(1500);
 const sig=S.list('toplanti/'+code+'/sig');ok(!JSON.stringify(sig).includes('REFRESH'),'buluta şifresiz oturum gitmedi');
 await pc.waitForTimeout(2500);
 const got=await pc.evaluate(()=>{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith('firebase:authUser:'))return localStorage.getItem(k)}return null});
 ok(got&&JSON.parse(got).uid===A.uid&&JSON.parse(got).stsTokenManager.refreshToken==='REFRESH-XYZ','bilgisayar oturumu aldı');
 // telefonda elle giriş penceresi
 await ph.evaluate(()=>QRLogin.enter());await ph.waitForTimeout(400);ok(await ph.locator('.qr-en input').count()===1,'kod yazma penceresi');
 await ph.screenshot({path:'/tmp/claude-0/s/231587829078/scratchpad/cm/qr-en.png'});
 await ph.keyboard.press('Escape');await ph.waitForTimeout(300);ok(await ph.locator('.qr-bg').count()===0,'Esc kapatır');
 ok(!pc.errs.length&&!ph.errs.length,'JS hatası yok '+[...pc.errs,...ph.errs].join(' | '));
 await b.close();console.log(bad?`${bad} HATA`:'HEPSİ TAMAM');process.exit(bad?1:0)})();
