/* ek 110 akış testleri (şifreli grup, geçici sohbet, çizim/sosyal/favori, etkinlik/iletme/ilk mesaj, bildirim, yardımcı/toplu/izle).
   Önce repo kökünde python3 -m http.server 8811. Kullanım: node ek110.js [bölüm] [tel] — bölümler ayrı ayrı ve aynı anda çalıştırılabilir. */
// ortak: n kullanıcı, sahte Firestore
const {chromium}=require('playwright');const FF=require('./fakefs.js');
const U=[{uid:(process.env.UP?'UserAaaaaaaaaaaaaaaa1':'useraaaaaaaaaaaa1'),name:'Ali Test'},{uid:'userbbbbbbbbbbbb2',name:'Ayşe Test'},{uid:'usercccccccccccc3',name:'Cem Test'}];
const OUT=require('fs').mkdtempSync(require('path').join(require('os').tmpdir(),'tpek-'))+'/';const setup=async(n=1,tel=false,ls={})=>{const S=FF.store(),now=Date.now();for(const u of U){const h=u.name.split(' ')[0].toLowerCase().replace(/ş/g,'s');S.set('toplanti_ok/'+u.uid,{at:{__fv:'ts'}});S.set('toplanti_users/'+u.uid,{n:u.name,h,on:now});S.set('toplanti_handles/'+h,{u:u.uid});
  for(const v of U)if(v!==u)S.set(`toplanti_users/${u.uid}/friends/${v.uid}`,{s:'ok'})}await S.flush?.();
 const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});const P=[];
 for(let i=0;i<n;i++){const ctx=await b.newContext(tel?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}:{viewport:{width:1366,height:768}});const p=await ctx.newPage();p.errs=[];p.setDefaultTimeout(5000);
  p.on('pageerror',e=>{p.errs.push(e.message);console.log('PAGEERR',e.message,(e.stack||'').split('\n')[1])});p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/Failed to load|ERR_|net::|Permissions|preload/.test(m.text()))console.log('  ['+m.type()+']',m.text().slice(0,200))});
  await ctx.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
  await p.addInitScript(l=>{for(const [k,v] of Object.entries({'toplanti:onb':'1','toplanti:tour':'1','toplanti:trailer':'1','toplanti:news':'"2099"','toplanti:clk':'"x"','toplanti:name':'"Ben"',...l}))if(localStorage.getItem(k)==null)localStorage.setItem(k,v)},ls);
  await S.attach(p,U[i]);await p.goto('http://localhost:8811/apps/toplanti/');await p.waitForTimeout(2300);await p.evaluate(()=>document.querySelectorAll('.nws,.sh-bg').forEach(x=>x.remove()));P.push(p)}
 return{S,b,P,U,O:OUT,send:async(p,t)=>{const ta=p.locator('.ch-f textarea');await ta.click();await ta.fill(t);await ta.press('Enter');await p.waitForTimeout(350)},dm:i=>'dm='+U[i].uid}};

let BAD=0;const ok=(c,m)=>{if(!c)BAD++;console.log(c?'✓':'✗ HATA',m)};const tel=process.argv.includes('tel'),T=tel?'t':'p';const S={};
S.kilit=[3,async({P,S,b,O,U,send})=>{const [A,B,C]=P;

// şifreli grup
const code=await A.evaluate(u=>People.makeGroup({n:'Gizli Ekip',sel:[u],pass:'elma123'}),U[1].uid);await A.waitForTimeout(1200);
await send(A,'çok gizli şey 🔥 ğüşiöç');await A.waitForTimeout(700);
const raw=JSON.stringify([...(S.dump?.()||S.docs||[])]).includes('çok gizli');console.log('store keys',Object.keys(S).join());
const srv=await B.evaluate(async c=>{const f=await Chat.db();const s=await f.collection('toplanti').doc(c).collection('msgs').get();return s.docs.map(d=>d.data().t.slice(0,60))},code).catch(e=>'E '+e.message);console.log(srv);
await B.evaluate(c=>People.go('sohbet='+c),code);await B.waitForTimeout(1500);
ok(await B.locator('.kl').isVisible(),'kilit ekranı');ok(await B.locator('.ch-m').count()===0,'mesaj yok');await B.screenshot({path:O+'f-kilit.png'});
await B.fill('.kl input','yanlis');await B.click('.kl .pri');await B.waitForTimeout(900);ok(/yanlış/.test(await B.textContent('.kl-m')),'yanlış şifre');
await B.fill('.kl input','elma123');await B.click('.kl .pri');await B.waitForTimeout(1800);ok(!(await B.locator('.kl').count()),'açıldı');ok(/çok gizli şey 🔥 ğüşiöç/.test(await B.textContent('.ch-list')),'mesaj çözüldü');
await send(B,'cevap şifreli');await A.waitForTimeout(600);ok(/cevap şifreli/.test(await A.textContent('.ch-list')),'karşıya ulaştı');
// uzun mesaj
await send(A,'ş'.repeat(3600));await B.waitForTimeout(700);ok(await B.evaluate(()=>[...document.querySelectorAll('.ch-t')].some(x=>x.textContent.length===3600)),'uzun mesaj');
// dosya
await A.evaluate(async c=>{const cv=document.createElement('canvas');cv.width=300;cv.height=200;const x=cv.getContext('2d');x.fillStyle='#c33';x.fillRect(0,0,300,200);const bl=await new Promise(r=>cv.toBlob(r,'image/png'));Chat.sendFiles(c,[new File([bl],'gizlifoto.png',{type:'image/png'})],'')},code);await B.waitForTimeout(1800);
ok(await B.locator('.ch-ph img').count()===1,'foto geldi');await B.click('.ch-ph');await B.waitForTimeout(700);ok(await B.evaluate(()=>{const i=document.querySelector('.ch-vw img');return i.src.startsWith('blob:')&&i.naturalWidth>0}),'foto çözüldü');await B.keyboard.press('Escape');
// düzenle
await A.evaluate(()=>{const e=[...document.querySelectorAll('.ch-m.me')][0];});
// şifre değiştir
await A.evaluate(c=>Chat.lockSet(c,'armut999'),code);await B.waitForTimeout(1500);ok(/değişti/.test(await B.textContent('.kl')),'şifre değişti ekranı');await B.fill('.kl input','armut999');await B.click('.kl .pri');await B.waitForTimeout(1500);ok(/çok gizli/.test(await B.textContent('.ch-list')),'eski mesaj okunuyor');
// düz metin sızması
await C.evaluate(async c=>{const f=await Chat.db();await f.collection('toplanti').doc(c).collection('msgs').doc('sahteid123456').set({u:People.uid,n:'Cem',t:'ben şifresiz girdim',at:firebase.firestore.FieldValue.serverTimestamp(),re:{}})},code).catch(e=>console.log('c',e.message));await A.waitForTimeout(600);ok(!/şifresiz girdim/.test(await A.textContent('.ch-list')),'şifresiz mesaj gösterilmez');
await A.click('.ch-hn');await A.waitForTimeout(500);await A.screenshot({path:O+'f-info.png'});await A.keyboard.press('Escape');
}];
S.gecici=[2,async({P,S,b,O,U,send})=>{const [A,B,C]=P;

// geçici sohbet
await A.evaluate(u=>People.openDM(u),U[1].uid);await B.evaluate(u=>People.openDM(u),U[0].uid);await A.waitForTimeout(1200);await send(A,'kalıcı mesaj');
await A.evaluate(()=>Chat.vanish(Chat.code,true));await A.waitForTimeout(600);ok(await B.locator('.vn-b').count()===1,'karşıda geçici sohbet');await send(A,'uçucu mesaj');await B.waitForTimeout(900);await A.screenshot({path:O+'f-van.png'});
await A.evaluate(()=>People.go(''));await A.waitForTimeout(2200);ok(/uçucu/.test(await B.textContent('.ch-list')),'alıcı çıkana kadar görüyor');await B.evaluate(()=>People.go(''));await B.waitForTimeout(2000);
await A.evaluate(u=>People.openDM(u),U[1].uid);await B.evaluate(u=>People.openDM(u),U[0].uid);await A.waitForTimeout(1200);ok(!/uçucu/.test(await A.textContent('.ch-list')),'A: uçtu');ok(!/uçucu/.test(await B.textContent('.ch-list')),'B: uçtu');
// Instagram gibi: boş ekran; kapatınca görülmüş olsun olmasın hepsi iki tarafta da yok
ok(await A.locator('.vn-e').count()===1&&!/kalıcı/.test(await A.textContent('.ch-list')),'boş geçici ekran, eski mesajlar gizli');
await B.evaluate(()=>People.go(''));await send(A,'görülmeden kapanan');await send(A,'ikinci uçucu');await A.waitForTimeout(500);await A.screenshot({path:O+'f-van2.png'});
await A.evaluate(()=>Chat.vanish(Chat.code,false));await A.waitForTimeout(250);await A.screenshot({path:O+'f-van3.png'});await A.waitForTimeout(2200);await A.screenshot({path:O+'f-van4.png'});
ok(!/kapanan|ikinci/.test(await A.textContent('.ch-list'))&&/kalıcı/.test(await A.textContent('.ch-list')),'kapatınca A: hepsi gitti, eskiler geri geldi');
await B.evaluate(u=>People.openDM(u),U[0].uid);await B.waitForTimeout(1200);ok(!/kapanan|ikinci/.test(await B.textContent('.ch-list'))&&/kalıcı/.test(await B.textContent('.ch-list')),'kapatınca B: hepsi gitti');
ok(!S.dump().includes('kapanan'),'buluttan silindi');
await B.evaluate(()=>Chat.vanish(Chat.code,true));await A.waitForTimeout(700);await send(A,'A uçar');await send(B,'B uçar');await A.waitForTimeout(600);await B.evaluate(()=>Chat.vanish(Chat.code,false));await A.waitForTimeout(2600);
ok(!/uçar/.test(await A.textContent('.ch-list')+await B.textContent('.ch-list')),'karşı taraf kapatınca iki tarafta da gitti');ok(!S.dump().includes('uçar'),'iki tarafınki de buluttan silindi');
await send(A,'sonra yazılan');await A.reload();await A.waitForTimeout(3000);await A.evaluate(u=>People.openDM(u),U[1].uid);await A.waitForTimeout(1200);ok(/sonra yazılan/.test(await A.textContent('.ch-list'))&&!/uçar/.test(await A.textContent('.ch-list')),'yenileyince de öyle');
// telefonda en alttan yukarı çek → aç / kapat
const cek=async(p,dy)=>p.evaluate(async dy=>{const L=document.querySelector('.ch-list'),r=L.getBoundingClientRect(),x=r.left+r.width/2,y=r.bottom-60,ev=(t,yy)=>{const T=new Touch({identifier:1,target:L,clientX:x,clientY:yy});L.dispatchEvent(new TouchEvent(t,{bubbles:true,touches:t==='touchend'?[]:[T],changedTouches:[T]}))};ev('touchstart',y);for(let i=1;i<=10;i++){ev('touchmove',y-dy*i/10);await new Promise(r=>setTimeout(r,16))}window._son=()=>ev('touchend',y-dy);if(dy<100)window._son()},dy);
if(tel){await cek(A,60);await A.waitForTimeout(300);ok(!(await A.evaluate(()=>Chat.vanOn(Chat.code))),'kısa çekiş açmaz');await cek(A,170);await A.screenshot({path:O+'f-cek.png'});await A.evaluate(()=>_son());await A.waitForTimeout(900);ok(await A.evaluate(()=>Chat.vanOn(Chat.code)),'yukarı çekince açıldı');await A.screenshot({path:O+'f-van5.png'})}
}];
S.medya=[2,async({P,S,b,O,U,send})=>{const [A,B,C]=P;

await A.evaluate(u=>People.openDM(u),U[1].uid);await B.evaluate(u=>People.openDM(u),U[0].uid);await A.waitForTimeout(1200);await send(A,'kalıcı mesaj');
// çizim
await A.evaluate(()=>Cizim.open(Chat.code));await A.waitForTimeout(400);const bx=await A.locator('.cz-s').boundingBox();const m=A.mouse;await m.move(bx.x+300,bx.y+200);await m.down();for(let i=0;i<60;i++)await m.move(bx.x+300+i*3,bx.y+200+60*Math.sin(i/6));await m.up();await A.click('.cz-c [data-c="4"]');await m.move(bx.x+320,bx.y+300);await m.down();await m.move(bx.x+460,bx.y+330,{steps:12});await m.up();await A.screenshot({path:O+'f-ciz.png'});await A.click('[data-cz=go]');await B.waitForTimeout(700);ok(await B.locator('.cz path:not(.h)').count()===2,'çizim ulaştı');await B.waitForTimeout(2500);
// sosyal
await send(B,'https://www.tiktok.com/@a/video/7234567890123456789');await send(B,'https://www.instagram.com/reel/Cabcdef1234/');await A.waitForTimeout(700);ok(await A.locator('.ch-lvp.so-tt').count()===1,'tiktok kartı');await A.click('.ch-lvp.so-tt');await A.waitForTimeout(300);ok(/player\/v1\/7234/.test(await A.getAttribute('.so-w iframe','src')),'tiktok oynatıcı');
await A.evaluate(()=>{Fav.add('https://www.tiktok.com/@a/video/7234567890123456789',{t:'Komik kedi'});Fav.add('https://youtu.be/dQw4w9WgXcQ',{t:'Şarkı'});Fav.sheet()});await A.waitForTimeout(500);await A.click('.fv-t >> nth=0');await A.waitForTimeout(250);await A.screenshot({path:O+'f-fav.png'});await A.click('[data-fv=go]');await B.waitForTimeout(600);ok(await B.locator('.ch-lkv').count()===3,'favoriden gönderildi');
await A.waitForTimeout(300);await A.screenshot({path:O+'f-chat.png'});
}];
S.plan=[2,async({P,S,b,O,U,send})=>{const [A,B,C]=P;

const code=await A.evaluate(u=>People.makeGroup({n:'Gizli Ekip',sel:[u]}),U[1].uid);await A.waitForTimeout(600);
await A.evaluate(u=>People.openDM(u),U[1].uid);await B.evaluate(u=>People.openDM(u),U[0].uid);await A.waitForTimeout(1200);await send(A,'kalıcı mesaj');
// etkinlik
await A.evaluate(()=>Chat.planPicker(document.querySelector('.ch-f')));await A.waitForTimeout(400);await A.screenshot({path:O+'f-plan.png'});await A.fill('.ch-plf [name=t]','Backrooms');const yaz=async(k,t)=>{const w=A.locator(`.kz-yr .kz-tb:not(.gz) .kz-w[data-w=${k}]`);await w.focus();await A.keyboard.type(t);await A.waitForTimeout(1100)};await yaz('s','20');await yaz('d','00');await A.click('[data-pz="1"]');await yaz('s','22');await yaz('d','30');await A.selectOption('.ch-plf [name=r]','60');await A.click('.ch-plf .pri');await B.waitForTimeout(900);ok(/20:00 – 22:30/.test(await B.textContent('.ch-plan')),'saat aralığı: '+(await B.textContent('.pl-tx small')));
await A.click('[data-ch=pled]');await A.waitForTimeout(300);ok(await A.textContent('[data-pz="1"] b')==='22:30','düzenlemede dolu');await yaz('s','19');await A.click('.ch-plf .pri');await B.waitForTimeout(900);ok(/19:00 – 21:30/.test(await B.textContent('.ch-plan')),'saat değişti, süre korundu');
// özel→grup yok
await A.evaluate(()=>{const c=Chat.code;});const f=A.locator('.ch-m.me .ch-b',{hasText:'kalıcı'}).first();await f.click({button:'right'});await A.waitForTimeout(300);await A.click('[data-qa=fw]');await A.waitForTimeout(400);ok(!/Gizli Ekip/.test(await A.textContent('.ch-fw')),'özelden gruba yok: '+(await A.textContent('.ch-fwl')));await A.keyboard.press('Escape');
// ilk mesaj
for(let i=0;i<70;i++)await A.evaluate(i=>Chat.send(Chat.code,'dolgu '+i),i);await A.waitForTimeout(1500);await A.evaluate(()=>Chat.goFirst());await A.waitForTimeout(1500);ok(await A.evaluate(()=>{const L=document.querySelector('.ch-list'),t=[...L.querySelectorAll('.ch-m')].find(x=>/kalıcı/.test(x.textContent));if(!t)return false;const r=t.getBoundingClientRect(),q=L.getBoundingClientRect();return r.top>=q.top&&r.bottom<=q.bottom}),'ilk mesaj görünüyor');
}];
S.bildirim=[2,async({P,S,b,O,U,send})=>{const [A,B,C]=P;

const code=await A.evaluate(u=>People.makeGroup({n:'Ekip',sel:[u]}),U[1].uid);await A.waitForTimeout(500);await B.evaluate(c=>People.go('sohbet='+c),code);await B.waitForTimeout(700);await send(B,'geldim');await A.waitForTimeout(500);
await A.evaluate(()=>{window.PG=[];Bil.ping=async(t,o)=>PG.push(o);People.ntOf=()=>'tpaaaaaaaaaaaaaaaaaaaaa';People.online=()=>false});await send(A,'grup mesajı');await A.evaluate(u=>Chat.send(People.dmKey(u),'dm mesajı'),U[1].uid);
const pg=await A.evaluate(()=>PG);ok(pg.length===2&&pg[0].title==='Ekip'&&/^Ali.*: grup mesajı/.test(pg[0].body)&&/#sohbet=/.test(pg[0].url),'grup bildirimi '+JSON.stringify(pg.map(x=>[x.title,x.body])));
await A.evaluate(c=>Chat.lockSet(c,'elma123'),code);await A.waitForTimeout(500);await send(A,'gizli');ok(await A.evaluate(()=>PG.at(-1).body)==='Ali Test: 🔒 Yeni mesaj','şifreli gövde: '+await A.evaluate(()=>PG.at(-1).body));
await A.evaluate(async u=>{const c=await caches.open('tp-act');await c.put('act-1',new Response(JSON.stringify({url:location.origin+location.pathname+'#dm='+u,text:'bildirimden yanıt',at:Date.now()})));navigator.serviceWorker.dispatchEvent(new MessageEvent('message',{data:{tpAct:1}}))},U[1].uid);await B.waitForTimeout(800);ok(await B.evaluate(k=>Chat.peek(k).pre,await A.evaluate(u=>People.dmKey(u),U[1].uid))==='bildirimden yanıt','bildirimden yanıt gitti');
// simge animasyonları: her data-i için hover'da animasyon var mı
await A.evaluate(u=>People.openDM(u),U[1].uid);await A.waitForTimeout(700);await A.evaluate(()=>document.querySelector('[data-ch=plus]').click());await A.waitForTimeout(500);
const ic=await A.evaluate(async()=>{const r={};for(const s of [...document.querySelectorAll('svg.i[data-i]')].filter(s=>s.offsetParent!==null||s.getBoundingClientRect().width)){const k=s.dataset.i;if(r[k])continue;const h=s.closest('button,a,[role=button]')||s;h.dispatchEvent(new PointerEvent('pointerover',{bubbles:true,pointerType:'mouse'}));h.dispatchEvent(new MouseEvent('mouseover',{bubbles:true}));await new Promise(r=>setTimeout(r,40));r[k]=s.getAnimations({subtree:true}).length||h.getAnimations({subtree:true}).filter(a=>!(a instanceof CSSTransition)).length}return r});
console.log('simge',Object.keys(ic).length,'hareketsiz:',Object.keys(ic).filter(k=>!ic[k]).join()||'yok');
await A.evaluate(()=>Chat.closePop());
}];
S.yardimci=[2,async({P,S,b,O,U,send})=>{const [A,B,C]=P;

await A.evaluate(()=>People.go(''));await A.waitForTimeout(500);await A.screenshot({path:O+T+'-home.png'});
// yardımcı ayrıştırma
const Q=['Ali ve Ayşe ile grup kur','Ayşe’ye “yoldayım” yaz','Cemi engelle','Cem\'i engelle','Ayşe\'yi görüntülü ara','Ayşe\'yi sesli ara','Arka planı yağmurlu cam yap','arka planı galaksi yap','herkese toplu mesaj','herkese yarın gelin yaz','şifreli grup kur adı Gizli Ayşe ile','şifreli grup kur adı Gizli şifresi elma12','Futbol adlı grup kur Cem ile','Ayşe\'ye mesaj at: selam naber','Ayşeye geç kalıyorum de','ayşe','@fluxus ekle','galaksiyi izle','ilk mesaja git','ayşeyi sessize al','cem in engelini kaldır','saçma sapan şey'];
for(const q of Q)console.log(q,'→',await A.evaluate(q=>{const r=Yardim.parse(q);return (r.say||'')+(r.go?' ['+r.go[0]+']':'')+(r.run?' RUN '+String(r.run).slice(4,70):'')+(r.ans?' ASK':'')+(r.ex?' EX':'')},q));
await A.evaluate(()=>Yardim.open());await A.waitForTimeout(400);await A.fill('.ya-f input','Ayşe’ye “yoldayım” yaz');await A.click('.ya-s');await A.waitForTimeout(500);await A.screenshot({path:O+T+'-ya.png'});await A.click('.ya-b .pri');await B.waitForTimeout(500);
ok(await B.evaluate(k=>Chat.peek(k).pre,await A.evaluate(u=>People.dmKey(u),U[1].uid))==='yoldayım','yardımcı mesaj gönderdi');
await A.fill('.ya-f input','cemi engelle');await A.keyboard.press('Enter');await A.waitForTimeout(400);await A.click('.ya-b .dan');await A.waitForTimeout(400);ok(await A.evaluate(u=>People.isBlk(u),U[2].uid),'engellendi');await A.fill('.ya-f input','cemin engelini kaldır');await A.keyboard.press('Enter');await A.waitForTimeout(400);await A.click('.ya-b .pri');ok(!(await A.evaluate(u=>People.isBlk(u),U[2].uid)),'engel kalktı');await A.keyboard.press('Escape');await A.waitForTimeout(300);
await A.evaluate(()=>Toplu.open('merhaba'));await A.waitForTimeout(400);await A.click('[data-tp=all]');await A.screenshot({path:O+T+'-toplu.png'});await A.click('[data-tp=go]');await A.waitForTimeout(500);
await A.evaluate(u=>People.pcard(u),U[1].uid);await A.waitForTimeout(500);await A.screenshot({path:O+T+'-pc.png'});await A.evaluate(()=>document.querySelector('[data-pc=x]').click());await A.waitForTimeout(300);
await A.evaluate(()=>People.pcard(People.uid));await A.waitForTimeout(500);await A.screenshot({path:O+T+'-pcm.png'});await A.evaluate(()=>document.querySelector('[data-pc=x]').click());await A.waitForTimeout(300);
await A.evaluate(()=>document.querySelector('[data-p=new]').click());await A.waitForTimeout(400);await A.screenshot({path:O+T+'-new.png'});await A.evaluate(()=>Chat.closePop());
await A.evaluate(()=>document.querySelector('.pm [data-p=group],[data-p=group]')?.click());
await A.evaluate(()=>People.invitePick());await A.waitForTimeout(400);await A.click('[data-gp=pw]');await A.waitForTimeout(300);await A.screenshot({path:O+T+'-grup.png'});await A.evaluate(()=>document.querySelectorAll('.sh-bg').forEach(x=>x.remove()));
await A.evaluate(()=>Zen.on());await A.waitForTimeout(1300);await A.screenshot({path:O+T+'-zen.png'});await A.waitForTimeout(2200);ok(!(await A.evaluate(()=>document.querySelector('.zen-p').classList.contains('v'))),'düğme gizlendi');await A.keyboard.press('a');await A.waitForTimeout(600);ok(!(await A.evaluate(()=>document.documentElement.classList.contains('zen'))),'geri geldi');ok(await A.evaluate(()=>!document.querySelector('#lkbg')||!!Look.cfg.anim),'arka plan ayarı eski hâlinde');
await A.keyboard.press('z');await A.waitForTimeout(300);ok(await A.evaluate(()=>Zen.active),'Z açtı');await A.goBack().catch(()=>{});await A.waitForTimeout(500);ok(!(await A.evaluate(()=>Zen.active)),'geri tuşu');
await A.evaluate(u=>People.openDM(u),U[1].uid);await A.waitForTimeout(900);await A.evaluate(()=>document.querySelector('[data-ch=plus]').click());await A.waitForTimeout(400);await A.screenshot({path:O+T+'-plus.png'});await A.evaluate(()=>Chat.closePop());await A.evaluate(()=>Cizim.open(Chat.code));await A.waitForTimeout(400);await A.screenshot({path:O+T+'-ciz.png'});await A.goBack().catch(()=>{});await A.waitForTimeout(500);ok(!(await A.locator('.cz-ui').count())&&/#dm/.test(A.url()),'geri tuşu çizimi kapattı');
await A.click('.ch-hn');await A.waitForTimeout(500);await A.evaluate(()=>document.querySelector('.mh-b').scrollTop=9999);await A.waitForTimeout(200);await A.screenshot({path:O+T+'-info.png'});
}];
(async()=>{const w=process.argv.slice(2).filter(x=>S[x]);for(const k of w.length?w:Object.keys(S)){console.log('— '+k);if(k==='kilit')U[0].uid='UserAaaaaaaaaaaaaaaa1';else U[0].uid='useraaaaaaaaaaaa1';const X=await setup(S[k][0],tel);try{await S[k][1](X)}catch(e){BAD++;console.log('✗ ÇÖKTÜ',e.message.slice(0,400))}for(const p of X.P){const E=p.errs.filter(x=>!/Access is denied for this document/.test(x));if(E.length){BAD++;console.log('sayfa hatası',E)}}await X.b.close()}
console.log(BAD?BAD+' HATA':'HEPSİ GEÇTİ');process.exit(BAD?1:0)})();
