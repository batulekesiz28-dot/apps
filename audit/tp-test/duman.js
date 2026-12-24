const {setup}=require('./h.js');
(async()=>{const TEL=process.argv[2]==='tel',W=TEL?{viewport:{width:390,height:800},isMobile:true,hasTouch:true}:{width:1280,height:820};
const {b,p}=await setup(W);const cerr=[];p.on('console',m=>{if(m.type()==='error'&&!/net::|ERR_|Failed to load|firestore|firebase|gstatic|ntfy|403|CORS|fetch/i.test(m.text()))cerr.push(m.text().slice(0,160))});
const steps=[];const go=async h=>{await p.evaluate(x=>location.hash=x,h);await p.waitForTimeout(700)};
for(const t of ['kis','ses','bil','gor','ekr','alt','kay','cz','bag','hes','yed','stm','reh']){await go('ayarlar/'+t);steps.push(['ayar '+t,await p.evaluate(()=>!!document.querySelector('.st-p,.st-n')||/kis$/.test(location.hash)&&[...document.querySelectorAll('.st-r')].some(e=>e.checkVisibility()))])}
/* telefonda görüşme düğmeleri Aramalar sekmesinde, kod alttan açılan sayfada */const gor=s=>p.evaluate(s=>[...document.querySelectorAll(s)].some(e=>e.checkVisibility()),s);
await go(TEL?'aramalar':'');steps.push([TEL?'Aramalar › Yeni toplantı':'home',await gor(TEL?'.ar-k [data-a=new]':'[data-a=new]')]);
if(TEL)for(const t of ['chats','calls','friends','set']){await p.locator(`.sb-bn [data-t=${t}],.sb-bn [data-p=${t}]`).first().click({timeout:2000}).catch(e=>steps.push(['sekme '+t,'tık hata '+e.message.slice(0,60)]));await p.waitForTimeout(500);const k=await p.evaluate(()=>document.querySelector('.sb')?.dataset.sek);steps.push(['sekme '+t,k===t||k])}
// + menüsü, sekmeler
for(const sel of ['[data-p=new]','[data-p=tab]','[data-p=ray]','[data-p=ray]','[data-news]','[data-p=bri]']){const e=await p.$(sel);if(e&&await e.isVisible()){try{await e.click({timeout:2000})}catch(x){steps.push([sel,'tık hata '+x.message.slice(0,60)])}await p.waitForTimeout(500);await p.keyboard.press('Escape');await p.waitForTimeout(300)}}
// katıl formu → lobi, wgo yolu
await go(TEL?'aramalar':'');if(TEL){await p.click('.ar-k [data-p=join]',{timeout:3000}).catch(()=>{});await p.waitForTimeout(600)}await p.fill((TEL?'.alt ':'')+'#wjc','ABCDEF',{timeout:4000}).catch(()=>{});await p.keyboard.press('Enter');await p.waitForTimeout(1200);steps.push(['katıl formu → lobi',await p.evaluate(()=>location.hash==='#oda=ABCDEF'&&(!!document.querySelector('[data-a=enter]')||C.in))]);
// aynı adres tekrar: goOda route çağırmalı
await p.evaluate(()=>{history.replaceState(null,'','#oda=QQQQQQ');document.querySelector('#app').innerHTML='<div class="shell"></div>';goOda('QQQQQQ')});await p.waitForTimeout(1200);
steps.push(['aynı adres goOda',await p.evaluate(()=>!!document.querySelector('[data-a=enter]')||C.in)]);
// görüşme + çık + tekrar
await go('');await p.join();steps.push(['görüşme',await p.evaluate(()=>C.in&&!!document.querySelector('.call'))]);
for(const a of ['chat','people','set']){const e=await p.$(`#dock [data-a=${a}]`);if(e&&await e.isVisible()){await e.click();await p.waitForTimeout(600);await p.keyboard.press('Escape');await p.waitForTimeout(300)}}
await p.evaluate(()=>{C.side='';paintSide();paintDock()});
await p.evaluate(()=>goOda('ABCDEF'));await p.waitForTimeout(600);steps.push(['zaten görüşmede goOda',await p.evaluate(()=>C.in&&!!document.querySelector('.call')&&location.hash==='#oda=ABCDEF')]);
await p.evaluate(()=>SR.t);steps.push(['SR çalışıyor (görüşmede)',await p.evaluate(()=>!!SR.t)]);
const lv=await p.$('#dock [data-a=leave]');await lv.click();await p.waitForTimeout(1500);steps.push(['ayrıl',await p.evaluate(()=>!C.in)]);steps.push(['SR durdu',await p.evaluate(()=>!SR.t)]);
console.log(steps.map(s=>(s[1]===true?'✓ ':'✗ ')+s[0]+(s[1]===true?'':' '+s[1])).join('\n'));console.log('pageerror',p.errs.slice(0,8));console.log('console.error',[...new Set(cerr)].slice(0,8));await b.close()})();
