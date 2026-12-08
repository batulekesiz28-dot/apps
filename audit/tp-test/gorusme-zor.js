const {two}=require('./two.js');const R=[];const rec=(n,ok,x='')=>R.push((ok?'✓ ':'✗ ')+n+(ok?'':' '+String(x).slice(0,400)));
(async()=>{const {b,pages:[A,B],st,join,until}=await two();
const conn=async(ms)=>until(async()=>{const a=await st(A),b2=await st(B);return a.peers.length===1&&b2.peers.length===1&&a.peers[0].cs==='connected'&&b2.peers[0].cs==='connected'&&a.peers[0].dc==='open'&&b2.peers[0].dc==='open'},ms);
const leave=p=>p.evaluate(()=>{const b=document.querySelector('#dock [data-a=leave]');if(b)b.click();else if(C.in)leave()});
// 1 aynı anda katılma ×5
let ok=0;for(let i=0;i<5;i++){const code='SIM'+String(i).padStart(3,'0');await Promise.all([join(A,code),join(B,code)]);if(await conn(15000))ok++;else R.push('   tur '+i+' '+JSON.stringify([await st(A),await st(B)]));await A.evaluate(()=>modeSet('open'));await Promise.all([leave(A),leave(B)]);await A.waitForTimeout(800);await A.evaluate(()=>location.hash='');await B.evaluate(()=>location.hash='');await A.waitForTimeout(500)}
rec('1 aynı anda katılma 5/5',ok===5,ok);
// 2 hızlı çık-gir ×5 (B), A açık odada bekler
await join(A,'LOOP01');await A.evaluate(()=>modeSet('open'));ok=0;
for(let i=0;i<5;i++){await join(B,'LOOP01');if(await conn(15000))ok++;else R.push('   döngü '+i+' '+JSON.stringify([await st(A),await st(B)]));await leave(B);await B.waitForTimeout(300);await B.evaluate(()=>location.hash='');await B.waitForTimeout(300)}
await A.waitForTimeout(1500);rec('2 hızlı çık-gir 5/5',ok===5,ok);rec('2b A\'da hayalet kişi kalmadı',(await A.evaluate(()=>P.size))===0,JSON.stringify(await st(A)));
// 3 bağlanırken kapatma: B katılır katılmaz ayrılır
await B.evaluate(()=>goOda('LOOP01',{}));await B.waitForTimeout(150);await B.evaluate(()=>{if(C.in)leave();else leaveQuiet()});await B.waitForTimeout(4000);
rec('3a B görüşmede değil',!(await B.evaluate(()=>C.in)),JSON.stringify(await st(B)));
await until(async()=>(await A.evaluate(()=>P.size))===0,25000);rec('3b A\'da hayalet yok',(await A.evaluate(()=>P.size))===0,JSON.stringify(await st(A)));
// 4 lobi yolu (Şimdi katıl)
await B.evaluate(()=>location.hash='');await B.waitForTimeout(400);await B.evaluate(()=>location.hash='oda=LOOP01');await B.waitForTimeout(1500);
const en=await B.$('[data-a=enter]');if(en)await en.click();rec('4 lobiden katılma bağlandı',await conn(15000),JSON.stringify([await st(A),await st(B)]));
// 5 görüşmedeyken başka bir koda katıl → eskisinden çıkar, yeniye girer
await B.evaluate(()=>goOda('OTHER1',{}));await until(async()=>await B.evaluate(()=>C.in&&C.code==='OTHER1'),10000);
rec('5 başka koda geçiş',await B.evaluate(()=>C.in&&C.code==='OTHER1'&&P.size===0),JSON.stringify(await st(B)));
await until(async()=>(await A.evaluate(()=>P.size))===0,25000);rec('5b A\'da hayalet yok',(await A.evaluate(()=>P.size))===0);
// 6 atma
await B.evaluate(()=>goOda('LOOP01',{}));await conn(15000);const kb=await A.evaluate(()=>{const p=[...P.values()][0];if(!p)return 'yok';try{kick(p.id);return 'ok'}catch(e){return e.message}});await A.waitForTimeout(3000);
rec('6 atılan görüşmeden çıktı',!(await B.evaluate(()=>C.in&&C.code==='LOOP01')),kb+JSON.stringify(await st(B)));
rec('7 hata yok',!A.errs.length&&!B.errs.length,JSON.stringify([A.errs,B.errs]));
console.log(R.join('\n'));await b.close()})();
