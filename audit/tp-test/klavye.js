// ⌨️ Telefon klavyesi ve basılı tutma: klavye açılınca pencereler kapanmaz (anket, etkinlik, ilet…), sohbet en alta iner, basılı tutunca bizim menü, Metin seç.
// node audit/tp-test/klavye.js [--png=klasör]   (8811 sunucusu açık olsun) · klavye = ekran yüksekliğinin küçülmesi (Android'in yaptığı)
const {chromium}=require('playwright');const {store,open}=require('./telefon.js');
const PNG=(process.argv.find(a=>a.startsWith('--png='))||'').slice(6);let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log((v?'✓ ':'✗ ')+n+(v?'':' '+JSON.stringify(x)))};
(async()=>{const b=await chromium.launch(),{S,us}=store();const K='toplanti_dm/'+['useraaaaaaaaaaaa1',us[1].uid].sort().join('_')+'/msgs/';
 S.set(K+'m900',{u:us[1].uid,n:us[1].name,t:'Yarın (saat 18:30) buluşuyoruz, adres: https://example.com/harita lütfen geç kalma!',at:{__ts:Date.now()-5e3},re:{}});
 const p=await open(b,'Pixel 7',{},S,{});await p.context().grantPermissions(['clipboard-read','clipboard-write']);const c=await p.context().newCDPSession(p),W=412,H=839;
 const kb=async on=>{await p.setViewportSize({width:W,height:on?500:H});await p.waitForTimeout(350)},png=async n=>{if(PNG)await p.screenshot({path:PNG+'/kl-'+n+'.png',scale:'css'})};
 await p.evaluate(u=>People.go('dm='+u),us[1].uid);await p.waitForSelector('.ch-m[data-id]');await p.waitForTimeout(1200);
 const uz=()=>p.evaluate(()=>{const L=document.querySelector('.ch-list');return Math.round(L.scrollHeight-L.scrollTop-L.clientHeight)}),var_=s=>p.evaluate(s=>!!document.querySelector(s),s);
 const icte=s=>p.evaluate(s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return{ic:r.top>=0&&r.bottom<=innerHeight+1&&r.left>=0&&r.right<=innerWidth+1,r:[r.top,r.bottom,innerHeight]}},s);
 // sohbet en alta iner
 await kb(true);ok('en alttayken klavye açılınca son mesaj görünür',await uz()<4,await uz());await kb(false);
 await p.evaluate(()=>{document.querySelector('.ch-list').scrollTop=0});await p.waitForTimeout(200);const o=await uz();await p.tap('.ch-f textarea');await kb(true);ok('yukarıdayken yazma kutusuna dokununca en alta iner ('+o+' → '+await uz()+')',o>100&&await uz()<4);await png('alt');
 // klavye açıkken + → Anket
 const plus=async k=>{await p.tap('.ch-plus');await p.waitForTimeout(300);await kb(false);ok('+ menüsü klavye kapanınca açık kalır',await var_('.ch-pgp'));await p.tap(`.ch-pgp [data-pl=${k}]`);await p.waitForTimeout(400);await kb(true)};
 await plus('poll');ok('anket penceresi klavye açılınca durur',await var_('.ch-alt .ch-pf'));await png('anket');
 await p.fill('.ch-pf [name=q]','Nereye gidelim?');const i=p.locator('.ch-pfo input');await i.nth(0).fill('Sahil');await i.nth(1).tap();await i.nth(1).fill('Orman');ok('Gönder görünür',(await icte('.ch-pf .btn.pri')).ic,await icte('.ch-pf .btn.pri'));
 await p.tap('.ch-pf [data-pfa]');await p.waitForTimeout(200);ok('eklenen seçenek görünür',(await icte('.ch-pfo input:last-child')).ic,await icte('.ch-pfo input:last-child'));await p.locator('.ch-pfo input').nth(2).fill('Ev');await kb(false);ok('klavye kapanınca anket durur',await p.inputValue('.ch-pf [name=q]')==='Nereye gidelim?');await kb(true);
 await p.tap('.ch-pf .btn.pri');await p.waitForTimeout(500);ok('anket gönderildi',await p.evaluate(()=>[...document.querySelectorAll('.ch-m')].pop().textContent.includes('Nereye gidelim?')));await p.evaluate(()=>document.activeElement?.blur());await kb(false);
 await p.tap('.ch-f textarea');await kb(true);await plus('plan');ok('etkinlik penceresi durur',await var_('.ch-alt .ch-plf'));await png('etkinlik');
 await p.fill('.ch-plf [name=t]','Piknik');{const o=await p.evaluate(()=>{const w=document.querySelector('.kz-w[data-w=t]');w.dispatchEvent(new Event('touchstart'));return document.activeElement?.name||''});ok('tambura dokununca klavye kapanır',!o,o);await kb(false);await kb(true)}ok('etkinlik Gönder görünür',(await icte('.ch-plf .btn.pri')).ic,await icte('.ch-plf .btn.pri'));await p.locator('.ch-plf [name=n]').scrollIntoViewIfNeeded();await p.locator('.ch-plf [name=n]').tap();await p.waitForTimeout(150);
 {const r=await p.evaluate(()=>{const a=document.querySelector('.ch-plf [name=n]').getBoundingClientRect(),z=document.querySelector('.ch-plf .btn.pri').getBoundingClientRect();return[a.bottom,z.top]});ok('not kutusu Gönder’in altında kalmıyor',r[0]<=r[1]+1,r)}
 await p.tap('.ch-plf .btn.pri');await p.waitForTimeout(700);ok('etkinlik gönderildi',await p.evaluate(()=>[...document.querySelectorAll('.ch-m')].some(e=>/Piknik/.test(e.textContent))));await p.evaluate(()=>document.activeElement?.blur());await kb(false);
 // basılı tut
 const T=(t,x,y)=>c.send('Input.dispatchTouchEvent',{type:t,touchPoints:t==='touchEnd'?[]:[{x,y}]});
 const hold=async s=>{await p.evaluate(s=>{const e=document.querySelector(s);e.scrollIntoView({block:'center'})},s);await p.waitForTimeout(400);const r=await p.evaluate(s=>{const e=document.querySelector(s),r=[...e.getClientRects()][0];return[r.x+r.width/2,r.y+r.height/2]},s);await T('touchStart',...r);await p.waitForTimeout(750);await T('touchEnd');await p.waitForTimeout(400)};
 await p.evaluate(()=>{window.__c=[];addEventListener('contextmenu',e=>setTimeout(()=>__c.push(e.defaultPrevented)));document.addEventListener('click',e=>{if(e.target.closest('a[href^=http]')&&!e.defaultPrevented)__c.push('ACILDI')})});
 const M='.ch-m[data-id=m900] ';await hold(M+'.ch-t');ok('mesaja basılı tut → bizim menü',await var_('.ch-pop .ch-qm'));await png('menu');await p.evaluate(()=>Chat.closePop());await p.waitForTimeout(250);
 await hold(M+'a');ok('bağlantıya basılı tut → bizim menü',await var_('.ch-pop .ch-qm'));ok('tarayıcı menüsü ve seçimi yok, bağlantı açılmadı',await p.evaluate(()=>getSelection().isCollapsed&&!__c.includes(false)&&!__c.includes('ACILDI')),await p.evaluate(()=>[__c,String(getSelection())]));
 await p.tap('.ch-qm [data-qa=mtn]');await p.waitForTimeout(400);ok('Metin seç açıldı',await var_('.ts-bg'));const w=t=>p.locator('.ts-t span',{hasText:t}).first();await w('buluşuyoruz').tap();await w('adres').tap();await p.waitForTimeout(150);await png('metin');
 {const r=await p.locator('.ts-k.a').boundingBox(),q=await w('Yarın').boundingBox();await T('touchStart',r.x+12,r.y+16);for(let k=1;k<=8;k++){await T('touchMove',r.x+12+(q.x+6-r.x-12)*k/8,r.y+16+(q.y+q.height+16-r.y-16)*k/8);await p.waitForTimeout(16)}await T('touchEnd');await p.waitForTimeout(500)}/* sürükleme biter bitmez gelen dokunuşu Chromium tıklama saymıyor */
 await p.tap('[data-ts=copy]');await p.waitForTimeout(300);const cp=await p.evaluate(()=>navigator.clipboard.readText());ok('seçilen kısım kopyalandı',cp==='Yarın (saat 18:30) buluşuyoruz, adres',cp);
 await p.evaluate(()=>getSelection().removeAllRanges());await hold('.ch-ht b');ok('başlıkta da tarayıcı seçimi yok',await p.evaluate(()=>getSelection().isCollapsed&&!__c.includes(false)));
 // iPhone: sayfa küçülmez, klavye üstünü örter
 await p.evaluate(()=>{const v=visualViewport;Object.defineProperty(v,'height',{configurable:true,get:()=>window.__vh||innerHeight});document.querySelector('.ch-f textarea').focus();window.__vh=innerHeight-300;v.dispatchEvent(new Event('resize'))});await p.waitForTimeout(200);
 ok('iPhone: yazma satırı klavyenin üstünde',await p.evaluate(()=>document.querySelector('.ch-f').getBoundingClientRect().bottom<=innerHeight-300+1),await p.evaluate(()=>document.querySelector('.ch-f').getBoundingClientRect().bottom));ok('iPhone: en altta',await uz()<4,await uz());
 await p.evaluate(()=>{window.__vh=0;visualViewport.dispatchEvent(new Event('resize'))});ok('iPhone: klavye kapanınca eski boy',await p.evaluate(()=>!document.documentElement.classList.contains('kb-i')));
 ok('sayfa hatası yok',!p.errs.length,p.errs);await b.close();process.exit(bad?1:0)})();
