const {two}=require('./two.js');const R=[];const rec=(n,ok,x='')=>{R.push((ok?'✓ ':'✗ ')+n+(ok?'':' '+x));};
(async()=>{const {b,ctx,pages:[A,B],st,join,until}=await two();
const conn=async()=>until(async()=>{const a=await st(A),b2=await st(B);return a.peers.length===1&&b2.peers.length===1&&a.peers[0].cs==='connected'&&b2.peers[0].cs==='connected'&&a.peers[0].dc==='open'&&b2.peers[0].dc==='open'&&a.peers[0].ss==='stable'&&b2.peers[0].ss==='stable'});
await join(A);await join(B);rec('1 bağlantı',await conn());
// 2 aynı anda kamera kapat/aç (çakışma)
for(let i=0;i<3;i++){await Promise.all([A.evaluate(()=>document.querySelector('#dock [data-a=cam]').click()),B.evaluate(()=>document.querySelector('#dock [data-a=cam]').click())]);await A.waitForTimeout(1500)}
rec('2 aynı anda kamera ×3 → bağlı',await conn(),JSON.stringify([await st(A),await st(B)]));
// 3 aynı anda ekran paylaşımı
const sh=p=>p.evaluate(async()=>{try{await shareStart();return !!L.scr}catch(e){return 'hata:'+e.message}});
const r3=await Promise.all([sh(A),sh(B)]);await A.waitForTimeout(4000);
const vids=p=>p.evaluate(()=>[...P.values()][0]?.pc.getReceivers().filter(r=>r.track?.kind==='video'&&r.track.readyState==='live'&&!r.track.muted).length);
rec('3 aynı anda paylaşım → bağlı',await conn(),JSON.stringify(r3));rec('3b paylaşım karşıya ulaştı',(await vids(A))>=1&&(await vids(B))>=1,JSON.stringify([await vids(A),await vids(B),r3]));
await Promise.all([A.evaluate(()=>L.scr&&shareStop?.()),B.evaluate(()=>L.scr&&shareStop?.())]).catch(()=>{});await A.waitForTimeout(1500);rec('3c paylaşım bitince bağlı',await conn());
// 4 mikrofon durumu karşıya
await A.evaluate(()=>document.querySelector('#dock [data-a=mic]').click());await A.waitForTimeout(1200);
rec('4 mikrofon kapalı karşıda görünür',await B.evaluate(()=>{const p=[...P.values()][0];return p&&p.st&&(p.st.mic===false||p.st.mic===0||p.st.m===0||p.st.m===false)}),JSON.stringify(await B.evaluate(()=>[...P.values()][0]?.st)));
await A.evaluate(()=>document.querySelector('#dock [data-a=mic]').click());
// 5 açık oda: B ayrılıp geri gelir
await A.evaluate(()=>modeSet('open'));await A.waitForTimeout(500);
await B.evaluate(()=>document.querySelector('#dock [data-a=leave]').click());await B.waitForTimeout(1500);
rec('5a B ayrıldı, A görüşmede kaldı (açık oda)',await A.evaluate(()=>C.in&&P.size===0),JSON.stringify(await st(A)));
await join(B);rec('5b B geri geldi, bağlandı',await conn(),JSON.stringify([await st(A),await st(B)]));
// 6 B sayfası çöker (kapanır) → A 25 sn içinde kişiyi düşürür
const code=await A.evaluate(()=>C.code);await B.close();const t0=Date.now();
const dropped=await until(async()=>(await A.evaluate(()=>P.size))===0,40000);rec('6 çöken kişi düşürüldü ('+Math.round((Date.now()-t0)/1000)+' sn)',dropped);
// 7 yeni B + C: üç kişi
const B2=await ctx.newPage();B2.errs=[];B2.on('pageerror',e=>B2.errs.push(e.message));
const C3=await ctx.newPage();C3.errs=[];C3.on('pageerror',e=>C3.errs.push(e.message));
for(const [p,nm] of [[B2,'Veli2'],[C3,'Can']]){await p.goto('http://localhost:8811/apps/toplanti/');await p.waitForTimeout(1800);await p.evaluate(nm=>{C.name=nm;ICE.length=0;const bc=new BroadcastChannel('tp-test');
 window.sig=async o=>{if(!C.code)return;bc.postMessage({code:C.code,m:{...o,from:me,name:C.name,mid:rid()+rid()}})};
 window.subscribe=async(code,on)=>{const h=e=>{if(e.data.code!==code)return;const m=e.data.m;if(m.from===me||(m.to&&m.to!==me))return;on(m)};bc.addEventListener('message',h);return{close(){bc.removeEventListener('message',h)}}}},nm);await join(p,code)}
const three=await until(async()=>{for(const p of [A,B2,C3]){const s=await st(p);if(s.peers.length!==2||s.peers.some(x=>x.cs!=='connected'||x.dc!=='open'))return false}return true},30000);
rec('7 üç kişi birbirine bağlı',three,JSON.stringify([await st(A),await st(B2),await st(C3)]));
// 8 end modu: iki kişide biri çıkınca öbürü biter
await C3.evaluate(()=>document.querySelector('#dock [data-a=leave]').click());await A.waitForTimeout(1500);
await A.evaluate(()=>modeSet('end'));await B2.evaluate(()=>modeSet('end'));await A.waitForTimeout(800);
await B2.evaluate(()=>document.querySelector('#dock [data-a=leave]').click());
const ended=await until(async()=>!(await A.evaluate(()=>C.in)),8000);rec('8 arama: karşı taraf kapatınca biter',ended,JSON.stringify(await st(A)));
rec('9 hata yok',![A,B2,C3].some(p=>p.errs.length),JSON.stringify([A.errs,B2.errs,C3.errs]));
console.log(R.join('\n'));await b.close()})();
