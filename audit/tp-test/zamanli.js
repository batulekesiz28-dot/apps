/* İleri tarihli mesajın SUNUCU tarafı (tools/push-relay/store.js alarm + kurallar), gerçek kodla: `npx wrangler dev --port 8799` (kurulum cfstore.js başında).
   Tarayıcı yok: gönderenin her şeyi kapalıyken gidiyor mu, kurallar kime ne yaptırıyor. node zamanli.js */
const S=require('./cfstore.js').store();const A='useraaaaaaaaaaaa1aaaa',B='userbbbbbbbbbbbb2bbbb',X='userxxxxxxxxxxxx9xxxx',dm='dm:'+[A,B].sort().join('_');let BAD=0;const ok=(c,m)=>{if(!c)BAD++;console.log(c?'✓':'✗ HATA',m)},wait=ms=>new Promise(r=>setTimeout(r,ms));
const conn=(uid)=>new Promise((res,rej)=>{const w=new WebSocket(S.ws,{headers:{Origin:'http://localhost:8811'}}),P=new Map();let n=0;w.onmessage=e=>{const m=JSON.parse(e.data);if(m.i&&P.has(m.i)){P.get(m.i)(m);P.delete(m.i)}};w.onerror=rej;w.onopen=()=>{const ask=o=>new Promise(r=>{const id=++n;P.set(id,r);w.send(JSON.stringify({...o,i:id}));setTimeout(()=>r({err:'yanıt yok'}),4000)});res({ask,w:(path,data,t='set')=>ask({op:'write',ws:[{t,path,data}]}),close:()=>w.close(),auth:()=>ask({op:'hi',tok:'dev:'+uid+':'+uid+'@test'})})}});
(async()=>{for(const u of[A,B,X]){S.set('toplanti_ok/'+u,{at:{__fv:'ts'}});S.set('toplanti_users/'+u,{n:u,h:u.slice(0,8),ph:'',on:{__fv:'ts'},at:{__fv:'ts'}})}for(const[a,b]of[[A,B],[B,A]])S.set(`toplanti_users/${a}/friends/${b}`,{s:'ok'});await S.flush();
 const a=await conn(A),b=await conn(B);await a.auth();await b.auth();const later=(id,ms,o={})=>[`toplanti_users/${A}/later/${id}`,{k:dm,at:{__ts:Date.now()+ms},d:{u:A,n:'Ali',t:'merhaba '+id,re:{}},p:[],...o}],id=s=>s+Date.now().toString(36)+'abcdefgh';
 const R=async(c,p)=>{const r=await c.w(...p);return r.err||'ok'};
 const i1=id('a1'),i2=id('a2'),i3=id('a3');
 ok(await R(a,later(i1,4000))==='ok','kendi mesajını zamanladı');ok(await R(a,later(i2,60e3))==='ok','ikinci mesaj');ok(await R(a,later(i3,4000))==='ok','üçüncü mesaj');
 ok(await R(b,later(id('b1'),4000))!=='ok','başkası onun adına zamanlayamıyor');ok(await R(a,later(id('c1'),4000,{d:{u:B,n:'x',t:'sahte',re:{}}}))!=='ok','başkasının adıyla mesaj olmuyor');
 ok(await R(a,later(id('c2'),4000,{k:'dm:'+[B,X].sort().join('_')}))!=='ok','üyesi olmadığı özel sohbete olmuyor');ok(await R(a,later(id('c3'),90*864e5))!=='ok','90 gün sonrası olmuyor');ok(await R(a,later(id('c4'),4000,{ek:1}))!=='ok','fazla alan olmuyor');
 ok(await R(a,later(id('c5'),4000,{p:[{o:'kotu konu',t:'x',m:'x',c:'x'}]}))!=='ok','bozuk bildirim konusu olmuyor');
 const g=await b.ask({op:'get',path:`toplanti_users/${A}/later/${i1}`});ok(!JSON.stringify(g).includes('merhaba'),'başkası okuyamıyor '+JSON.stringify(g).slice(0,80));
 ok((await a.w(`toplanti_users/${A}/later/${i3}`,undefined,'delete')).err===undefined,'üçüncüden vazgeçti');a.close();b.close();
 await wait(6500);const msg=i=>S.get('toplanti_dm/'+dm.slice(3)+'/msgs/'+i),q=async p=>JSON.stringify(await p);
 const m1=await q(msg(i1));ok(m1.includes('merhaba '+i1),'gönderen kapalıyken zamanında gitti '+m1.slice(0,200));ok(!(await q(msg(i2))).includes('merhaba'),'zamanı gelmeyen bekliyor');ok(!(await q(msg(i3))).includes('merhaba'),'vazgeçilen gitmedi');
 ok(!(await q(S.get(`toplanti_users/${A}/later/${i1}`))).includes('merhaba'),'giden kayıt temizlendi');ok((await q(S.get(`toplanti_users/${A}/later/${i2}`))).includes('merhaba'),'bekleyen kayıt duruyor');
 console.log(BAD?BAD+' hata':'tamam');process.exit(BAD?1:0)})().catch(e=>{console.log('✗ HATA',e);process.exit(1)});
