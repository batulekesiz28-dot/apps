// Boştayken ne kadar iş yapılıyor? (CDP Performance: betik/stil/yerleşim süresi, 10 sn) + aktif zamanlayıcılar + DOM değişimi
// node audit/tp-test/perf.js   (sahte Firestore ile girişli kullanıcı)
const {chromium}=require('playwright');const FF=require('./fakefs.js');
const A={uid:'useraaaaaaaaaaaa1',name:'Ali Test'},B={uid:'userbbbbbbbbbbbb2',name:'Ayşe Test'};
(async()=>{const S=FF.store();for(const u of [A,B]){S.set('toplanti_ok/'+u.uid,{x:1});S.set('toplanti_users/'+u.uid,{n:u.name,h:u.name.split(' ')[0].toLowerCase(),on:Date.now()})}
 S.set(`toplanti_users/${A.uid}/friends/${B.uid}`,{s:'ok'});S.set(`toplanti_users/${B.uid}/friends/${A.uid}`,{s:'ok'});
 for(let i=0;i<120;i++)S.set(`toplanti_dm/${A.uid}_${B.uid}/msgs/m${String(i).padStart(4,'0')}`,{u:i%2?A.uid:B.uid,n:'x',t:'mesaj '+i+' biraz uzunca bir metin',at:{__ts:Date.now()-(120-i)*6e4},re:{}});
 const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
 const ctx=await b.newContext({viewport:{width:1280,height:800}});await ctx.route(/workers\.dev|gstatic\.com|googleapis|ntfy\.sh|giphy|klipy|meme-api|wikimedia|reddit|open-meteo|geojs/,r=>r.abort());
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>{for(const [k,v] of [['toplanti:onb','1'],['toplanti:tour','1'],['toplanti:trailer','1'],['toplanti:news','"2026.12.09a"'],['toplanti:clk','"x"'],['toplanti:name','"Ben"']])localStorage.setItem(k,v);
  const si=setInterval,st=setTimeout;window.__T={iv:new Map(),to:0};let n=0;
  window.setInterval=function(f,ms,...a){const id=si.call(this,(...x)=>{const e=__T.iv.get(id);if(e)e.c++;return typeof f==='function'?f(...x):0},ms,...a);__T.iv.set(id,{ms,c:0,src:(new Error().stack||'').split('\n')[2]?.trim()});return id};
  const ci=clearInterval;window.clearInterval=id=>{__T.iv.delete(id);ci(id)};
  window.setTimeout=function(f,ms,...a){__T.to++;return st.call(this,f,ms,...a)};
  let mut=0;new MutationObserver(l=>{mut+=l.length}).observe(document,{subtree:true,childList:true,attributes:true,characterData:true});window.__mut=()=>mut;
  let raf=0;const r0=requestAnimationFrame;window.requestAnimationFrame=f=>{raf++;return r0(f)};window.__raf=()=>raf});
 await S.attach(p,A);await p.goto('http://localhost:8811/apps/toplanti/');await p.waitForTimeout(4000);
 const cdp=await ctx.newCDPSession(p);await cdp.send('Performance.enable');
 const met=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
 const phase=async(ad)=>{const m0=await met(),t0=await p.evaluate(()=>({to:__T.to,mut:__mut(),raf:__raf()}));await p.waitForTimeout(10000);const m1=await met(),t1=await p.evaluate(()=>({to:__T.to,mut:__mut(),raf:__raf()}));
  const d=k=>((m1[k]-m0[k])*1000/10).toFixed(1);
  const iv=await p.evaluate(()=>[...__T.iv.values()].sort((a,b)=>b.c-a.c).slice(0,12).map(x=>`${x.ms}ms ×${x.c} ${String(x.src).replace(/.*\/toplanti\//,'').slice(0,60)}`));
  console.log(`\n== ${ad}: ms/sn betik ${d('ScriptDuration')} · görev ${d('TaskDuration')} · stil ${d('RecalcStyleDuration')} · yerleşim ${d('LayoutDuration')} | timeout/sn ${((t1.to-t0.to)/10).toFixed(1)} · DOM değişimi/sn ${((t1.mut-t0.mut)/10).toFixed(1)} · rAF/sn ${((t1.raf-t0.raf)/10).toFixed(1)} · düğüm ${m1.Nodes} · JS yığın ${(m1.JSHeapUsedSize/1e6).toFixed(1)} MB`);
  console.log(' aralıklar: '+iv.join('\n   '))};
 await phase('ana ekran');
 await p.evaluate(u=>People.go('dm='+u),B.uid);await p.waitForTimeout(2500);await phase('sohbet açık (120 mesaj)');
 await p.evaluate(()=>{window.subscribe=async()=>({close(){}});window.sig=async()=>{};goOda('PERFAA')});await p.waitForTimeout(1500);await p.getByText('Şimdi katıl').click().catch(()=>{});await p.waitForTimeout(3000);await phase('görüşmede (tek kişi)');
 console.log('\nhatalar',errs);await b.close()})();
