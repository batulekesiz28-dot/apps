// Arkadaşın açık görüşmesi: DM'deki arama kartının odasında biri varsa (~vc nabzı) üstte “Görüşmeye katıl” hapı; × gizler; arayınca yeni arama açmaz, ona katılır.
// node audit/tp-test/canli.js   (python3 -m http.server 8811, depo kökünden)
const {chromium}=require('playwright');const FF=require('./fakefs.js');
const URL='http://localhost:8811/apps/toplanti/';
const A={uid:'useraaaaaaaaaaaa1',name:'Ali Test'},B={uid:'userbbbbbbbbbbbb2',name:'Ayşe Test'};
let bad=0;const ok=(c,t)=>{if(!c)bad++;console.log((c?'✓ ':'✗ ')+t)};
(async()=>{const S=FF.store(),now=Date.now(),DMK='dm:'+[A.uid,B.uid].sort().join('_'),DMP='toplanti_dm/'+[A.uid,B.uid].sort().join('_'),CODE='QWERT7';
 for(const u of [A,B]){S.set('toplanti_ok/'+u.uid,{at:{__fv:'ts'}});S.set('toplanti_users/'+u.uid,{n:u.name,h:u.name.split(' ')[0].toLowerCase(),on:now});S.set('toplanti_handles/'+u.name.split(' ')[0].toLowerCase(),{u:u.uid})}
 for(const[x,y]of[[A,B],[B,A]])S.set(`toplanti_users/${x.uid}/friends/${y.uid}`,{s:'ok'});
 S.set(DMP+'/msgs/m1',{u:B.uid,n:B.name,t:'Görüntülü arama',k:'call',c:CODE,at:{__ts:now-10*60e3},re:{}});
 const beat=()=>S.set(`toplanti/${CODE}/sig/b${Date.now()}`,{f:'peerbbbb',to:'~vc',z:JSON.stringify({n:B.name,u:B.uid}),at:{__fv:'ts'}});
 const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
 const ctx=await b.newContext({viewport:{width:1280,height:800}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await ctx.route(/workers\.dev|gstatic\.com|googleapis|ntfy\.sh|giphy|klipy|meme-api|wikimedia|reddit/,r=>r.abort());
 await p.addInitScript(([dm,t])=>{for(const [k,v] of [['toplanti:onb','1'],['toplanti:tour','1'],['toplanti:trailer','1'],['toplanti:news','"2099"'],['toplanti:clk','"x"'],['toplanti:name','"Ben"'],['toplanti:rooms',JSON.stringify([{c:dm,at:t,read:t}])]])localStorage.setItem(k,v)},[DMK,now]);
 await S.attach(p,A);await p.goto(URL);await p.waitForTimeout(5000);await p.evaluate(()=>document.querySelectorAll('.nws,.sh-bg').forEach(x=>x.remove()));
 ok(await p.locator('#cback').count()===0,'kimse yokken hap yok');
 beat();await p.evaluate(()=>liveScan());await p.waitForTimeout(1500);
 ok(await p.locator('#cback[data-k=live]').count()===1,'arkadaş görüşmedeyken üstte “Görüşmeye katıl”');
 const txt=await p.locator('#cback').innerText().catch(()=>'');ok(/Ayşe/.test(txt),'hapta isim: '+txt.replace(/\s+/g,' '));
 await p.screenshot({path:'/tmp/claude-0/s/231587829078/scratchpad/canli.png'});
 await p.locator('#cback [data-a=clivex]').click();await p.waitForTimeout(500);ok(await p.locator('#cback').count()===0,'× gizler');
 await p.evaluate(()=>{LIVE.x.clear();sessionStorage.removeItem('toplanti:livex');backBar()});await p.waitForTimeout(400);
 // DM'den “Ara” → yeni kart açmadan aynı odaya
 const before=S.list(DMP+'/msgs').length;await p.evaluate(dm=>People.call?People.call(dm):Chat.call(dm),DMK);await p.waitForTimeout(2500);
 ok(await p.evaluate(()=>location.hash)==='#oda='+CODE,'arayınca açık görüşmeye gidiyor '+await p.evaluate(()=>location.hash));
 ok(S.list(DMP+'/msgs').length===before,'yeni arama kartı gönderilmedi');
 ok(await p.evaluate(()=>!!C.in||!!document.querySelector('.call,.lobby')),'görüşmeye/hazırlık ekranına girdi');
 ok(await p.locator('#cback').count()===0,'görüşmedeyken hap yok');
 // ayrılınca: arkadaş hâlâ içerideyse hap
 await p.evaluate(()=>{try{leave()}catch(e){}});await p.waitForTimeout(800);await p.evaluate(()=>{location.hash='';});beat();await p.evaluate(()=>liveScan());await p.waitForTimeout(1500);
 ok(await p.locator('#cback').count()===1,'çıktıktan sonra üstte hap: '+(await p.locator('#cback').getAttribute('data-k').catch(()=>'')));
 await p.locator('#cback .cb-go').click();await p.waitForTimeout(2500);ok(await p.evaluate(()=>location.hash)==='#oda='+CODE,'haptan yeniden katıldı');
 ok(!errs.length,'JS hatası yok '+errs.slice(0,3).join(' | '));
 await b.close();console.log(bad?`✗ ${bad} hata`:'✓ hepsi geçti');process.exit(bad?1:0)})();
