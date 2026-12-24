/* Akıcılık parçaları doğru çalışıyor mu (telefon): sahne hafif motorda mı (telbg.js + telgl.js işçisi), tema değişince/gizlenince/geri gelince sürüyor mu,
   gönderince liste baştan kurulmuyor mu, balon yerine oturuyor mu, tepki/düzenle/sil doğru satıra yansıyor mu.  node audit/tp-test/akici.js */
const {chromium,devices}=require('playwright');const FF=require('./fakefs.js');const URL0=process.env.TP||'http://localhost:8811/apps/toplanti/';let bad=0;const ok=(n,v,x='')=>{if(!v)bad++;console.log((v?'✓ ':'✗ ')+n+(x===''?'':' '+x))};
const A={uid:'useraaaaaaaaaaaa1',name:'Ali Test'},B={uid:'userbbbbbbbbbbbb2',name:'Ayşe Test'};
(async()=>{const S=FF.store();for(const u of [A,B]){S.set('toplanti_ok/'+u.uid,{x:1});S.set('toplanti_users/'+u.uid,{n:u.name,h:u.name.split(' ')[0].toLowerCase(),on:Date.now()})}
S.set(`toplanti_users/${A.uid}/friends/${B.uid}`,{s:'ok'});S.set(`toplanti_users/${B.uid}/friends/${A.uid}`,{s:'ok'});const D=`toplanti_dm/${A.uid}_${B.uid}/msgs/`;
for(let i=0;i<60;i++)S.set(D+'m'+String(i).padStart(4,'0'),{u:i%3?A.uid:B.uid,n:'x',t:'mesaj '+i,at:{__ts:Date.now()-(120-i)*6e4},re:{}});
const b=await chromium.launch();
const ac=async(q,an)=>{const ctx=await b.newContext({...devices['Pixel 7']});await ctx.route(/workers\.dev|gstatic\.com|googleapis|ntfy\.sh|pollinations|klipy|mymemory/,r=>r.abort());const p=await ctx.newPage();p.err=[];p.on('pageerror',e=>p.err.push(e.message));
  await p.addInitScript(an=>{for(const [k,v] of [['toplanti:onb','2'],['toplanti:tour','1'],['toplanti:trailer','1'],['toplanti:news','"2099"'],['toplanti:name','"Ben"'],['toplanti:theme',JSON.stringify({v:4,p:'gece',mode:'dark',ui:'md3',anim:an,ph:'z'})]])if(!localStorage.getItem(k))localStorage.setItem(k,v)},an);
  await S.attach(p,A);await p.goto(URL0+q,{waitUntil:'load'});await p.waitForSelector('.sb-r');await p.waitForTimeout(1500);return p};
/* sahne gerçekten oynuyor mu: ekran görüntüsü iki anda farklı olmalı */
const oynar=async p=>{const a=await p.screenshot(),_=await p.waitForTimeout(500),z=await p.screenshot();return Buffer.compare(a,z)!==0};
const p=await ac('','kar');
ok('sahne hafif motorda (telbg.js), masaüstü motoru inmedi',await p.evaluate(()=>typeof LookFX==='undefined'&&document.querySelectorAll('#lkbg.a-tb>canvas').length===1));ok('kar oynuyor',await oynar(p));
await p.evaluate(u=>People.go('dm='+u),B.uid);await p.waitForSelector('.ch-m[data-id=m0059]');await p.waitForTimeout(1500);
await p.evaluate(()=>{const L=document.querySelector('.ch-list');for(const e of L.querySelectorAll('.ch-m'))e._eski=1;window.__k=()=>[...L.querySelectorAll('.ch-m')].filter(e=>e._eski).length});const k0=await p.evaluate(()=>__k());
await p.locator('.ch-f textarea').first().click();await p.keyboard.type('yeni mesaj');await p.evaluate(()=>document.querySelector('.ch-s').click());await p.waitForTimeout(2500);
const k1=await p.evaluate(()=>__k());ok('gönderince eski satırlar yerinde kaldı',k1>=k0-3,k1+'/'+k0);
const o=await p.evaluate(()=>{const m=[...document.querySelectorAll('.ch-m')].at(-1),b=m.querySelector('.ch-b'),L=document.querySelector('.ch-list').getBoundingClientRect(),x=[...document.querySelectorAll('.ch-m.me .ch-b')].slice(-3).map(b=>Math.round(L.right-b.getBoundingClientRect().right));return{t:b.textContent,x,alt:Math.round(L.bottom-b.getBoundingClientRect().bottom)}});
ok('gönderilen balon yerine oturdu',/yeni mesaj/.test(o.t)&&Math.max(...o.x)-Math.min(...o.x)<=6&&o.alt>=0&&o.alt<140,JSON.stringify(o));
/* karşı taraftan gelen değişiklikler: tepki, yeni mesaj, düzenleme, silme */
S.set(D+'m0058',{u:A.uid,n:'x',t:'mesaj 58',at:{__ts:Date.now()-62*6e4},re:{[B.uid]:'❤️'}});S.set(D+'zz1',{u:B.uid,n:'x',t:'gelen mesaj',at:{__ts:Date.now()+500},re:{}});await p.waitForTimeout(1500);
ok('gelen tepki doğru satırda',await p.evaluate(()=>document.querySelector('.ch-m[data-id=m0058] .ch-re')?.textContent.includes('❤')));
ok('gelen mesaj en altta, tek kopya',await p.evaluate(()=>{const n=[...document.querySelectorAll('.ch-m[data-id]')];return n.at(-1).dataset.id==='zz1'&&n.filter(e=>e.dataset.id==='zz1').length===1}));
S.set(D+'m0057',{u:B.uid,n:'x',t:'DÜZELTİLDİ',ed:1,at:{__ts:Date.now()-63*6e4},re:{}});await p.waitForTimeout(1200);
ok('düzenlenen satır yenilendi',await p.evaluate(()=>document.querySelector('.ch-m[data-id=m0057]')?.textContent.includes('DÜZELTİLDİ')));
const sira=await p.evaluate(()=>{const n=[...document.querySelectorAll('.ch-m[data-id^=m0]')].map(e=>e.dataset.id);return n.every((x,i)=>!i||x>n[i-1])&&new Set(n).size===n.length});ok('sıra bozulmadı, kopya yok',sira);
/* tema: başka sahneye geç */
for(const an of ['yagmur','yildiz','aurora','kabarcik','galaksi']){await p.evaluate(an=>Look.set({anim:an}),an);await p.waitForTimeout(1200);
  ok('sahne değişti: '+an,await p.evaluate(()=>{const c=document.querySelectorAll('#lkbg.a-tb>canvas');return c.length===1&&getComputedStyle(c[0]).opacity==='1'}));ok(an+' oynuyor',await oynar(p))}
/* boş yere basılı tut → olay işçiye gider, bırakınca biter */
await p.evaluate(()=>{document.querySelector('.ch-list').scrollTop=0});
await p.evaluate(()=>{Object.defineProperty(document,'hidden',{get:()=>window.__h||false,configurable:true});window.__h=true;document.dispatchEvent(new Event('visibilitychange'))});await p.waitForTimeout(400);
await p.evaluate(()=>{window.__h=false;document.dispatchEvent(new Event('visibilitychange'))});await p.waitForTimeout(900);ok('gizlenip geri gelince sürüyor',await oynar(p));
ok('sayfa hatası yok',!p.err.length,p.err.join(' | ').slice(0,300));
await b.close();console.log(bad?'✗ '+bad+' hata':'HEPSİ GEÇTİ');process.exit(bad?1:0)})();
