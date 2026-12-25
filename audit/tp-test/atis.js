/* Ekrana at: atış sesi (herkes) · kendi duyduğum · gelenler. İki gerçek WebRTC kişisi (two.js).
   Kök: python3 -m http.server 8811. node atis.js [tel] — görüntüler SHOT klasörüne. ffmpeg gerekir (deneme klibi). */
const {two}=require('./two.js'),{execFileSync:X}=require('child_process'),os=require('os'),path=require('path'),fs=require('fs');
const tel=process.argv.includes('tel'),O=process.env.SHOT||fs.mkdtempSync(path.join(os.tmpdir(),'atis-'));let bad=0;const ok=(c,t)=>{if(!c)bad++;console.log(c?'✓':'✗ HATA',t)};
const yk=path.join(O,'klip.webm');X('ffmpeg',['-y','-loglevel','error','-f','lavfi','-i','testsrc=s=320x180:d=6','-f','lavfi','-i','sine=440:d=6','-c:v','libvpx','-c:a','libopus',yk]);
(async()=>{const{b,pages:[A,B],join,until,st}=await two(tel?{width:390,height:780}:undefined);await join(A);await join(B);
 ok(await until(async()=>(await st(A)).peers.some(p=>p.dc==='open')&&(await A.evaluate(()=>pfPeers(C.code).length))>0),'bağlandı');
 const ses=p=>p.evaluate(()=>{const v=document.querySelector('.at-ov video');return v&&{v:+v.volume.toFixed(2),m:v.muted,t:v.currentTime}}),kur=(p,k,v)=>p.locator(`[data-atv=${k}]`).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},v);
 const gec=async()=>{for(const p of[A,B])await p.evaluate(()=>document.querySelector('.at-x')?.click());await until(async()=>!await A.locator('.at-ov').count()&&!await B.locator('.at-ov').count());await A.waitForTimeout(400)};
 const at=async()=>{await A.locator('.at-b').first().click();ok(await until(async()=>(await ses(A))?.t>.2&&(await ses(B))?.t>.2),'klip iki ekranda da oynuyor');return[await ses(A),await ses(B)]};
 await B.mouse.click(5,5);await A.evaluate(()=>Atis.open());await A.waitForTimeout(400);ok(await A.locator('.at-vs label').count()===3,'üç ses ayarı');
 await A.setInputFiles('.at-add input',yk);ok(await until(()=>A.locator('.at-b').count()),'klip eklendi');await A.screenshot({path:path.join(O,(tel?'t':'p')+'-atis.png')});
 let[a,c]=await at();ok(a.v===.8&&c.v===.8,'varsayılan eskisi gibi '+JSON.stringify([a,c]));
 await kur(A,'me',10);a=await ses(A);ok(a.v===.1&&(await ses(B)).v===.8,'oynarken kendi duyduğum hemen kısılıyor, karşı taraf aynı');await gec();
 await kur(A,'out',50);await kur(A,'me',0);[a,c]=await at();ok(a.m&&!c.m&&c.v===.4,'kendin duymazken herkes atış sesinde duyuyor '+JSON.stringify([a,c]));ok(!await A.locator('.at-snd:visible').count(),'bilerek kapatılınca “Sesi aç” çıkmıyor');await gec();
 await kur(A,'out',0);await kur(A,'me',100);[a,c]=await at();ok(a.v===1&&!a.m&&c.m,'atış sesi kapalı: sadece sen duyuyorsun');await gec();
 await kur(A,'vol',30);await kur(A,'out',100);[a,c]=await at();/* iki sekme aynı localStorage: karşı taraf da vol=30 okur */ok(a.v===1&&c.v===.3,'gelenler ayarı sadece geleni kısıyor, kendi atışını değil');await gec();
 /* eski sürümden gelen (v yok) ve bozuk değer */
 const e=await A.evaluate(async()=>{const o=[];for(const v of[undefined,99,-3,'x']){const b=await fetch('data:video/webm;base64,').then(r=>r.blob());Atis._t.q.length=0;Atis._t.cur={};Atis.got(b,{v,f:{ty:'video/webm'}},{name:'E'});o.push(Atis._t.q[0].v);Atis._t.q.length=0;Atis._t.cur=null}return o});ok(e.join()==='1,1,0,1','eski sürüm ve bozuk değer güvenli '+e);
 await A.evaluate(()=>{Atis.open();Atis.open()});await A.waitForTimeout(400);ok(await A.locator('[data-atv=vol]').inputValue()==='30','ayar saklanıyor');ok(await A.evaluate(()=>{const p=document.querySelector('.atp').getBoundingClientRect();return p.left>=0&&p.right<=innerWidth&&p.top>=0}),'panel ekrana sığıyor');await A.screenshot({path:path.join(O,(tel?'t':'p')+'-atis2.png')});
 ok(!A.errs.length&&!B.errs.length,'sayfa hatası yok '+A.errs+B.errs);await b.close();console.log(bad?bad+' HATA':'hepsi tamam');process.exit(bad?1:0)})().catch(e=>{console.log('✗ HATA',e.message);process.exit(1)});
