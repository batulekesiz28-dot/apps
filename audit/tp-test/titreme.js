/* Balonlar dururken titriyor mu: hiç dokunmadan 4 sn boyunca ekrandaki balonların yerini kare kare kaydeder, geri-ileri dönüşleri sayar.
   node audit/tp-test/titreme.js [kar,yagmur,…] [tel|pc|hepsi] */
const {chromium,devices}=require('playwright');const FF=require('./fakefs.js');const SC=(process.argv[2]||'yok,kar,yagmur,okyanus,sonbahar,galaksi,ates,matrix').split(','),W=process.argv[3]||'hepsi';let bad=0;
const A={uid:'useraaaaaaaaaaaa1',name:'Ali Test'},B={uid:'userbbbbbbbbbbbb2',name:'Ayşe Test'};
(async()=>{const S=FF.store();for(const u of [A,B]){S.set('toplanti_ok/'+u.uid,{x:1});S.set('toplanti_users/'+u.uid,{n:u.name,h:u.name.split(' ')[0].toLowerCase(),on:Date.now()})}
S.set(`toplanti_users/${A.uid}/friends/${B.uid}`,{s:'ok'});S.set(`toplanti_users/${B.uid}/friends/${A.uid}`,{s:'ok'});
for(let i=0;i<30;i++)S.set(`toplanti_dm/${A.uid}_${B.uid}/msgs/m${String(i).padStart(4,'0')}`,{u:i%3?A.uid:B.uid,n:'x',t:'mesaj '+i+' laf'.repeat(i%6),at:{__ts:Date.now()-(120-i)*6e4},re:{}});
const b=await chromium.launch();
for(const tel of W==='hepsi'?[0,1]:[W==='tel'?1:0]){const ctx=await b.newContext(tel?{...devices['Pixel 7']}:{viewport:{width:1366,height:800}});await ctx.route(/workers\.dev|gstatic\.com|googleapis|ntfy\.sh|pollinations|klipy|mymemory/,r=>r.abort());const p=await ctx.newPage();
await p.addInitScript(an=>{for(const [k,v] of [['toplanti:onb','2'],['toplanti:tour','1'],['toplanti:trailer','1'],['toplanti:news','"2099"'],['toplanti:name','"Ben"'],['toplanti:theme',JSON.stringify({v:4,p:'gece',mode:'dark',ui:'md3',anim:'',ph:'z'})]])localStorage.setItem(k,v)});
await S.attach(p,A);await p.goto('http://localhost:8811/apps/toplanti/',{waitUntil:'load'});await p.waitForSelector('.sb-r');await p.waitForTimeout(800);await p.evaluate(u=>People.go('dm='+u),B.uid);await p.waitForSelector('.ch-m[data-id=m0029]');if(!tel)await p.mouse.move(5,5);
for(const an of SC){await p.evaluate(an=>Look.set({anim:an==='yok'?'':an}),an);await p.waitForTimeout(2500);
 const r=await p.evaluate(()=>new Promise(r=>{const N=[...document.querySelectorAll('.ch-m[data-id] .ch-b')].slice(-7),H=N.map(()=>[]);const t0=performance.now();(function f(){N.forEach((e,i)=>{const q=e.getBoundingClientRect();H[i].push([q.left,q.top])});performance.now()-t0<4000?requestAnimationFrame(f):r(H.map(h=>{let rev=0,span=0,mv=0;for(const k of [0,1]){let d=0;const v=h.map(x=>x[k]);span=Math.max(span,Math.max(...v)-Math.min(...v));for(let i=1;i<v.length;i++){const q=v[i]-v[i-1];if(Math.abs(q)<.05)continue;mv++;const s=Math.sign(q);if(d&&s!==d)rev++;d=s}}return[rev,mv,+span.toFixed(1)]}))})()}));
 const R=Math.max(...r.map(x=>x[0])),M=Math.max(...r.map(x=>x[1])),P=Math.max(...r.map(x=>x[2])),ok=R<=2;if(!ok)bad++;console.log((ok?'✓ ':'✗ ')+(tel?'tel ':'pc  ')+an.padEnd(10)+' geri-ileri '+R+' · adım '+M+' · en çok '+P+' px')}
await ctx.close()}await b.close();console.log(bad?'✗ '+bad+' sahnede titreme':'HEPSİ GEÇTİ');process.exit(bad?1:0)})();
