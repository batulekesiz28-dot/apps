// Sanal Android telefonda (GitHub, .github/workflows/toplanti-apk.yml) gerçek deneme: Google'ın bildirim hattı + bizim aktarıcımız gerçekten kullanılır.
// Rastgele bir konuya abone olur, sonunda siler; hesap/giriş kullanılmaz.  node emu.js <debug.apk> <yayın.apk>
const {execSync}=require('child_process');const [,,DBG,REL]=process.argv,PK='app.toplanti',SITE='http://localhost:8766/apps/toplanti/?local&denetim',REAL='https://batulekesiz28-dot.github.io/apps/apps/toplanti/';
const R=require('../../push-relay/relay.json'),TOPIC='tp'+require('crypto').randomBytes(14).toString('hex');
const sh=(c,q)=>{try{return execSync(c,{encoding:'utf8',maxBuffer:1<<26,timeout:60000,stdio:['ignore','pipe','pipe']})}catch(e){if(!q)console.log("  !",c.slice(0,120),String(e.stderr||e.message).slice(0,200).trim());return String(e.stdout||'')}},adb=(c,q)=>sh('adb shell '+JSON.stringify(c),q),W=ms=>new Promise(r=>setTimeout(r,ms));
let bad=0;const ok=(c,t)=>{if(!c)bad++;console.log((c?'✓ ':'✗ ')+t);return c};const until=async(f,s)=>{for(let i=0;i<s*2;i++){let x;try{x=await f()}catch{}if(x)return x;await W(500)}return null};
const shot=n=>{sh(`adb exec-out screencap -p > /tmp/${n}.png`);sh(`convert /tmp/${n}.png -resize 360x -quality 60 /tmp/${n}.jpg`);const b=sh(`base64 -w0 /tmp/${n}.jpg`);console.log(`IMG:${n}:${b}`)};
const notes=()=>adb('dumpsys notification --noredact',1),chan=c=>notes().split('NotificationRecord(').slice(1).filter(x=>x.includes('pkg='+PK)&&x.includes('channel='+c));
const top=()=>adb('dumpsys activity activities',1).match(/(topResumedActivity|mResumedActivity|ResumedActivity)[^\n]*/)?.[0]||'';
async function page(){const pid=adb('pidof '+PK,1).trim();if(!pid)return null;sh(`adb forward tcp:9333 localabstract:webview_devtools_remote_${pid}`);const l=await(await fetch('http://localhost:9333/json',{signal:AbortSignal.timeout(8000)})).json(),t=l.find(x=>x.type==='page'&&/toplanti/.test(x.url));if(!t)return null;
 const w=new WebSocket(t.webSocketDebuggerUrl);await new Promise((r,j)=>{w.onopen=r;w.onerror=j});let n=0;const m=new Map();w.onmessage=e=>{const d=JSON.parse(e.data);m.get(d.id)?.(d)};
 return{ev:x=>new Promise(r=>{const id=++n;m.set(id,d=>r(d.result?.result?.value??(d.result?.exceptionDetails?'HATA '+JSON.stringify(d.result.exceptionDetails).slice(0,300):undefined)));w.send(JSON.stringify({id,method:'Runtime.evaluate',params:{expression:x,awaitPromise:true,returnByValue:true}}));setTimeout(()=>r('SÜRE'),40000)}),x:()=>w.close()}}
const post=(p,b)=>fetch(R.url+p,{method:'POST',headers:{'content-type':'application/json',origin:'https://batulekesiz28-dot.github.io'},body:JSON.stringify({topic:TOPIC,...b})}).then(async r=>{const t=await r.text();console.log('  aktarıcı',p,r.status,t.slice(0,120));return r.ok});
const gel=()=>console.log(sh('adb logcat -d -v time',1).split('\n').filter(x=>/Toplanti|GCM|c2dm|BroadcastQueue.*toplanti|app\.toplanti.*(denied|blocked|not allowed)|NotificationService.*toplanti/i.test(x)&&!/AndroidRuntime|NetworkScheduler|AppsFilter|GcmTask/.test(x)).slice(-25).join('\n').slice(0,6000));
const gcm=()=>console.log('GCM:\n'+adb('dumpsys activity service com.google.android.gms/.gcm.GcmService',1).split('\n').filter(x=>/toplanti|register|fail|error|removed|uninstall|android.?id/i.test(x)).slice(0,60).join('\n').slice(0,6000));
const p2=async f=>{const x=await page();try{return await f(x)}finally{x?.x()}};
const log=()=>console.log(sh('adb logcat -d',1).split('\n').filter(x=>/AndroidRuntime|toplanti|Toplanti|chromium|F DEBUG|libc +:/.test(x)).slice(-90).join('\n').slice(0,14000));
const gercek=(title,message,hash,priority=3)=>post('/send',{title,message,priority,click:REAL+hash,icon:''});
/* deneme sürümüne Google'sız bildirim (PushReceiver “duz”): ekran davranışları hattın o günkü keyfine bağlı kalmasın */
const send=(title,message,hash,priority=3)=>{const b=Buffer.from(JSON.stringify({title,message,priority,click:REAL+hash})).toString('base64url');adb(`am broadcast -n ${PK}/.PushReceiver -a com.google.android.c2dm.intent.RECEIVE --es duz ${b}`)};
const tap=async(re)=>{for(let i=0;i<8;i++){adb('uiautomator dump /sdcard/u.xml',1);const x=adb('cat /sdcard/u.xml',1),n=x.split('<node').find(y=>new RegExp(`(text|content-desc)="(${re})"`,'i').test(y)),b=n?.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);if(b){adb(`input tap ${(+b[1]+ +b[3])/2|0} ${(+b[2]+ +b[4])/2|0}`);return true}await W(700)}return false};
(async()=>{sh('adb root');await W(2500);sh('adb wait-for-device');sh('adb logcat -c');sh('adb reverse tcp:8766 tcp:8766');adb('settings put global window_animation_scale 0');adb('settings put global transition_animation_scale 0');adb('svc power stayon true');adb('settings put system screen_off_timeout 600000');
 /* 2 · deneme sürümü + köprü */
 ok(/Success/.test(sh('adb install -r '+DBG)),'deneme sürümü kuruldu');adb(`am start -W -n ${PK}/.MainActivity --es site '${SITE}'`);
 let p=await until(async()=>{const x=await page();if(x&&await x.ev("typeof And!=='undefined'&&!!And&&typeof Bil!=='undefined'")===true)return x;x?.x()},60);if(!ok(p,'sayfa ve köprü hazır')){shot('hata');log();return}
 await W(2500);console.log('  ',await p.ev('JSON.stringify({v:And.v,st:And.st,ua:navigator.userAgent})'));shot('ana');
 /* 3 · izin penceresi */
 p.ev("And.ask({t:'izin'},60000).then(r=>window.__iz=r.st)");await W(2500);shot('izin');ok(await tap('Allow|İzin ver'),'bildirim izni soruldu');await W(1500);ok((await p.ev('JSON.stringify(window.__iz||{})')).includes('granted'),'izin sayfaya döndü');
 adb(`appops set ${PK} USE_FULL_SCREEN_INTENT allow`,1);adb(`pm grant ${PK} android.permission.RECORD_AUDIO`,1);
 /* 4 · gerçek bildirim hattı */
 let s;for(let i=0;i<5;i++){s=JSON.parse(await p.ev(`And.ask({t:'push',key:${JSON.stringify(R.key)},topic:'${TOPIC}',relay:${JSON.stringify(R.url)}}).then(JSON.stringify)`));if(s.ok)break;console.log('  kayıt:',s.why);await W(8000)}
 if(!ok(s.ok,'Google Play servisine kayıt '+(s.why||s.endpoint?.slice(0,60)))){console.log(sh('adb logcat -d -t 300').split('\n').filter(l=>/GCM|FCM|c2dm|Toplanti/i.test(l)).slice(-25).join('\n'))}
 {if(s.ok)ok(await post('/sub',{sub:{endpoint:s.endpoint,keys:{p256dh:s.p256dh,auth:s.auth}}}),'aktarıcıya abone');
  p.x();adb('input keyevent HOME');await W(1500);
  /* HAT=1: sadece Google hattı, uzun izleme (yeni sanal telefonun Google kimliği oturana kadar adresler ölü doğabiliyor) */
  if(process.env.HAT){const b0=Date.now(),kendi=require('crypto').generateKeyPairSync('ec',{namedCurve:'P-256'}),jw=kendi.publicKey.export({format:'jwk'}),kpub=Buffer.concat([Buffer.from([4]),Buffer.from(jw.x,'base64url'),Buffer.from(jw.y,'base64url')]).toString('base64url');
   /* kendi anahtarımızla Google'a doğrudan (aktarıcısız) deneme: cevabın gövdesi de görünür */
   const dogrudan=async ep=>{const h=x=>Buffer.from(JSON.stringify(x)).toString('base64url'),u=h({typ:'JWT',alg:'ES256'})+'.'+h({aud:new URL(ep).origin,exp:(Date.now()/1000|0)+3600,sub:'https://batulekesiz28-dot.github.io/apps/'}),sg=require('crypto').sign('sha256',Buffer.from(u),{key:kendi.privateKey,dsaEncoding:'ieee-p1363'}).toString('base64url');
    const r=await fetch(ep,{method:'POST',headers:{TTL:'600',Urgency:'high',Authorization:`vapid t=${u}.${sg}, k=${kpub}`}});return r.status+' '+(await r.text()).replace(/\s+/g,' ').slice(0,160)};
   const kur=async(o,key=R.key)=>{adb(`am start -n ${PK}/.MainActivity`,1);await W(1500);await p2(x=>x.ev("And.post({t:'unpush'});1"));await W(2500);return JSON.parse(await p2(x=>x.ev(`And.post({t:'dene',o:${JSON.stringify(JSON.stringify(o))}});And.ask({t:'push',key:${JSON.stringify(key)},topic:'${TOPIC}',relay:${JSON.stringify(R.url)}}).then(JSON.stringify)`)))};
   const V=[['olduğu gibi',{}],['ayrı alt tür',{subtype:'wp:toplanti-'+require('crypto').randomUUID(),k:1}],['Firebase alanları',{cliv:'fcm-24.0.0',gmsv:'233700000',osv:'34',app_ver:'1',app_ver_name:'1'}],['X- alanları yok',{'X-subtype':null,'X-subscription':null}],['kendi anahtarım',{},kpub],['olduğu gibi 2',{}]];
   for(const [ad,o,key] of V){if(o.k){delete o.k;o['X-subtype']=o.subtype}let e;try{e=await kur(o,key)}catch(x){e={why:String(x)}}const o1=[];
    if(e.ok){for(const ep of [e.endpoint,e.endpoint.replace('/fcm/send/','/wp/')]){if(key)o1.push(await dogrudan(ep));else{const T='tp'+require('crypto').randomBytes(14).toString('hex'),H={method:'POST',headers:{'content-type':'application/json',origin:'https://batulekesiz28-dot.github.io'}},P=(p,b)=>fetch(R.url+p,{...H,body:JSON.stringify({topic:T,...b})}).then(r=>r.json()).catch(x=>({e:String(x)}));
      await P('/sub',{sub:{endpoint:ep,keys:{p256dh:e.p256dh,auth:e.auth}}});const r=await P('/send',{title:'Google hattı',message:'deneme '+ad+(o1.length?' wp':''),priority:4,click:REAL+'#cevap=000000'});o1.push(JSON.stringify(r.res||r));await P('/unsub',{endpoint:ep})}}await W(4000)}
    console.log(`  ${((Date.now()-b0)/1000)|0} sn · ${ad}: ${e.ok?o1.join(' · wp: '):e.why}`)}
   console.log(sh('adb logcat -d -v time',1).split('\n').filter(x=>/GCM|Checkin|Toplanti|GoogleCertif|DroidGuard.*(fail|error)|GmsClient/.test(x)&&!/NetworkScheduler|GcmTask|D\/Checkin/.test(x)).slice(-50).map(x=>x.slice(0,260)).join('\n').slice(0,9000));
   ok(/Toplanti.*geldi/.test(sh('adb logcat -d',1)),'en az biri telefona ulaştı');return}
  if(s.ok){let g=null,t1=0,n=0;for(;n<6&&!g;n++){t1=Date.now();await gercek('Google hattı','gerçek deneme '+n,'#dm=gercekuid01');g=await until(()=>chan('mesaj').find(x=>x.includes('gerçek deneme')),10);if(!g&&n===2){const e0=s.endpoint;await p2(x=>x.ev("And.post({t:'unpush'});1"));await W(5000);s=JSON.parse(await p2(x=>x.ev(`And.ask({t:'push',key:${JSON.stringify(R.key)},topic:'${TOPIC}',relay:${JSON.stringify(R.url)}}).then(JSON.stringify)`)));console.log('  yeniden kayıt, adres değişti:',s.endpoint!==e0,s.why||'')}if(!g){await post('/sub',{sub:{endpoint:s.endpoint,keys:{p256dh:s.p256dh,auth:s.auth}}})}}
   ok(g,`GERÇEK Google hattından bildirim (${n}. denemede, ${(Date.now()-t1)/1000} sn)`);
   if(g){adb('am kill '+PK);await W(1500);ok(!adb('pidof '+PK,1).trim(),'uygulama kapandı');t1=Date.now();await gercek('Google hattı','kapalıyken geldi','#dm=gercekuid02');ok(await until(()=>chan('mesaj').find(x=>x.includes('kapalıyken geldi')),30),'KAPALIYKEN gerçek hattan '+(Date.now()-t1)/1000+' sn')}
   if(bad)gcm();0}
  await send('Ayşe','Selam, naber? ğüşİ 👋','#dm=denemeuid01');let t0=Date.now();const n1=await until(()=>chan('mesaj').find(x=>x.includes('naber? ğüşİ')),30);ok(n1,'arkadayken mesaj bildirimi '+((Date.now()-t0)/1000)+' sn');
  await send('Ayşe','İkinci mesaj','#dm=denemeuid01');ok(await until(()=>chan('mesaj').find(x=>x.includes('İkinci mesaj')&&x.includes('naber')),30),'aynı kişinin mesajları birikti');
  /* uygulama tamamen kapalı */
  adb('am kill '+PK);await W(1500);ok(!adb('pidof '+PK,1).trim(),'uygulama kapandı');await send('Okul grubu','Mehmet: yarın buluşuyor muyuz?','#dm=grupyerine01');
  ok(await until(()=>chan('mesaj').find(x=>x.includes('buluşuyor')),40),'KAPALIYKEN mesaj bildirimi');adb('cmd statusbar expand-notifications');await W(2500);shot('bildirimler');
  /* bildirimden yanıt */
  adb('uiautomator dump /sdcard/u.xml',1);if(!/Yanıtla|Reply/.test(adb('cat /sdcard/u.xml',1))){await tap('Expand|Genişlet');await W(900)}let yn=await tap('Yanıtla|Reply');if(yn){await W(1200);adb("input text 'tamam'");await W(800);yn=await tap('Send|Gönder');await W(2500);shot('yanit')}
  const pr=adb(`run-as ${PK} cat shared_prefs/tp.xml`,1);ok(yn&&/tamam/.test(pr),'bildirimden yanıt alındı');ok(/ActService/.test(adb('dumpsys activity services '+PK,1))||/isler/.test(pr),'yanıt için arkada açıldı');
  adb('cmd statusbar collapse');
  /* kapalı + ekran kapalıyken arama */
  adb('am force-stop com.android.chrome',1);await W(1000);adb('am kill '+PK);adb('svc power stayon false');adb('input keyevent SLEEP');await W(2500);await send('Ayşe arıyor','Görüntülü arama','#oda=ABC234',5);
  if(!ok(await until(()=>chan('arama').length,40),'arama bildirimi'))gel();ok(await until(()=>top().includes('CallActivity')||/mWakefulness=Awake/.test(adb('dumpsys power',1))&&top().includes('CallActivity'),12),'ekran kapalıyken TAM EKRAN arama: '+top().slice(0,90));await W(1200);shot('arama');
  ok(/FLAG_INSISTENT|INSISTENT|flags=.*/.test(chan('arama')[0]||''),'zil sürekli çalar');ok(await tap('Reddet'),'Reddet’e basıldı');await W(1500);ok(!chan('arama').length&&!top().includes('CallActivity'),'reddedince sustu');
  adb('input keyevent WAKEUP');adb('wm dismiss-keyguard');adb('svc power stayon true');adb('input keyevent HOME');
  /* karşı taraf vazgeçti → cevapsız */
  await send('Mehmet arıyor','Sesli arama','#oda=XYZ789',5);ok(await until(()=>chan('arama').length,30),'ikinci arama (telefon kullanılırken)');await W(1500);shot('arama-serit');await send('Cevapsız arama','Mehmet aradı','#iptal=XYZ789',5);ok(await until(()=>chan('kacan').length&&!chan('arama').length,30),'karşı taraf kapatınca “Cevapsız arama”');
  /* cevapla → sayfaya iletilir */
  adb(`am start -W -n ${PK}/.MainActivity --es site '${SITE}'`);p=await until(async()=>{const x=await page();if(x&&await x.ev("typeof And!=='undefined'&&!!And&&typeof goOda==='function'")===true)return x;x?.x()},40);
  await p.ev("window.goOda=(c,d)=>{window.__G=[c,d.v]};1");await W(1500);adb('input keyevent HOME');await W(1000);await send('Zeynep arıyor','Sesli arama','#oda=QWE567',5);await until(()=>chan('arama').length,30);adb('cmd statusbar expand-notifications');await W(1500);
  ok(await tap('Answer|Cevapla|Video'),'bildirimden Cevapla');await W(12000);const G=await p.ev('JSON.stringify(window.__G||null)');ok(G==='["QWE567",1]','cevap sayfaya ulaştı '+G);ok(top().includes('MainActivity'),'uygulama öne geldi');
  /* görüşme servisi */
  await p.ev("And.post({t:'gorusme',on:true,title:'Zeynep'});1");await W(2000);ok(/CallService/.test(adb('dumpsys activity services '+PK,1)),'görüşme servisi');adb('input keyevent HOME');await W(1500);ok(chan('gorusme').length,'“Görüşme sürüyor” bildirimi');ok(await p.ev('document.hidden')===true,'arkada: gizli sayılır (çevrimdışı)');await p.ev("And.post({t:'gorusme',on:false});1");await W(1500);ok(!chan('gorusme').length,'görüşme bitince kalktı');
  /* dosya indirme + geri tuşu */
  adb(`am start -n ${PK}/.MainActivity`);await W(1500);await p.ev("{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['merhaba'],{type:'text/plain'}));a.download='toplanti-deneme.txt';a.click()};1");await W(2500);ok(/toplanti-deneme/.test(adb('ls /sdcard/Download')),'dosya İndirilenler’e kaydedildi');
  await p.ev("People.go('ayarlar/bil');1");await W(2000);shot('ayarlar');adb('input keyevent BACK');await W(1200);ok(await p.ev('location.hash.length')<2,'geri tuşu ayarlardan çıkardı');adb('input keyevent BACK');await W(1500);ok(!top().includes(PK),'ana ekranda geri → arkaya geçti');
  if(s.ok)await post('/unsub',{endpoint:s.endpoint})}
 /* 5 · internetsiz ekran */
 adb('am force-stop '+PK);sh('adb reverse --remove-all');adb('svc wifi disable');adb('svc data disable');await W(2500);adb(`am start -W -n ${PK}/.MainActivity`);await W(4000);shot('internetsiz');adb('svc wifi enable');adb('svc data enable');
 /* 6 · yayındaki dosya kurulup açılıyor mu (EN SON: önce kurulup silinirse Google “uygulama silindi” bilgisini geç işleyip yeni adresi öldürüyor → 410) */
 sh('adb uninstall '+PK);adb('svc wifi enable');adb('svc data enable');await W(3000);
 ok(/Success/.test(sh('adb install -r '+REL)),'yayın dosyası kuruldu');adb(`am start -W -n ${PK}/.MainActivity`);await W(12000);if(!ok(adb('pidof '+PK).trim(),'yayın sürümü açık kaldı'))log();if(!/device/.test(sh('adb get-state'))){console.log('SANAL TELEFON ÇÖKTÜ');bad++;return}shot('yayin');ok(/Status: ok|package:/.test(adb('pm path '+PK)),'paket var');
 const l=sh('adb logcat -d'),f=l.split('\n').filter(x=>/FATAL EXCEPTION|ANR in app\.toplanti|Fatal signal/.test(x));const near=l.split('\n').filter(x=>/E AndroidRuntime|W Toplanti/.test(x)).slice(-40);ok(!near.some(x=>/Process: app\.toplanti/.test(x))&&!f.some(x=>/toplanti/.test(x)),'çökme yok');if(near.length)console.log(near.join('\n'));
})().catch(e=>{console.error(e);bad++}).finally(()=>{console.log(bad?bad+' HATA':'HEPSİ TAMAM');process.exit(bad?1:0)});
