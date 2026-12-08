const {two}=require('./two.js');const R=[];const rec=(n,ok,x='')=>R.push((ok?'✓ ':'✗ ')+n+(ok?'':' '+String(x).slice(0,300)));
(async()=>{const {b,pages:[A,B],st,join,until}=await two();
const conn=async(ms=12000)=>until(async()=>{const a=await st(A),b2=await st(B);return a.peers.length===1&&b2.peers.length===1&&a.peers[0].cs==='connected'&&b2.peers[0].cs==='connected'&&a.peers[0].dc==='open'&&b2.peers[0].dc==='open'},ms);
await join(A,'DOCK01');await join(B,'DOCK01');rec('bağlantı',await conn());
const btns=await A.evaluate(()=>[...document.querySelectorAll('#dock .cb[data-a]')].map(b=>b.dataset.a).filter(a=>!['leave','rec','dmore'].includes(a)));
for(const p of [A,B])for(const a of btns){for(const k of [1,2]){await p.evaluate(a=>{const b=document.querySelector(`#dock .cb[data-a="${a}"]`);b?.classList.add('tb-tmp');b?.click();b?.classList.remove('tb-tmp')},a);await p.waitForTimeout(700);
  await p.evaluate(()=>{document.querySelectorAll('.sh-bg,.fxp,.ch-pop').forEach(x=>{const c=x.querySelector('.sd-x,[aria-label=Kapat]');if(c)c.click();else x.remove()});try{Chat.closePop()}catch{}})}
  const ok=await conn(8000);if(!ok)rec(p.nm+' '+a+' sonrası bağlantı',false,JSON.stringify([await st(A),await st(B)]))}
rec('bütün düğmeler ×2 iki tarafta → bağlı ('+btns.join(',')+')',await conn());
// Diğer menüsündeki mod değişimi, arena
await A.evaluate(()=>Arena.toggle?.());await A.waitForTimeout(1500);await A.evaluate(()=>Arena.toggle?.());rec('arena aç/kapa → bağlı',await conn());
rec('hata yok',!A.errs.length&&!B.errs.length,JSON.stringify([A.errs.slice(0,5),B.errs.slice(0,5)]));
console.log(R.join('\n'));await b.close()})();
