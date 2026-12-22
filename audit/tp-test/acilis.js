// Açılış ne kadar sürüyor? Telefon boyu, işlemci 4× yavaş. Hangi dosya ne kadar betik çalıştırıyor (CPU profili).
// node audit/tp-test/acilis.js [adres]   — tek başına çalıştır (yük ölçümü bozar)
const {chromium}=require('playwright');const FF=require('./fakefs.js');const url=process.argv[2]||'http://localhost:8811/apps/toplanti/';
const A={uid:'useraaaaaaaaaaaa1',name:'Ali Test'},B={uid:'userbbbbbbbbbbbb2',name:'Ayşe Test'};
(async()=>{const S=FF.store();for(const u of [A,B]){S.set('toplanti_ok/'+u.uid,{x:1});S.set('toplanti_users/'+u.uid,{n:u.name,h:u.name.split(' ')[0].toLowerCase(),on:Date.now()})}
 S.set(`toplanti_users/${A.uid}/friends/${B.uid}`,{s:'ok'});S.set(`toplanti_users/${B.uid}/friends/${A.uid}`,{s:'ok'});
 for(let i=0;i<120;i++)S.set(`toplanti_dm/${A.uid}_${B.uid}/msgs/m${String(i).padStart(4,'0')}`,{u:i%2?A.uid:B.uid,n:'x',t:'mesaj '+i+' biraz uzunca bir metin',at:{__ts:Date.now()-(120-i)*6e4},re:{}});
 const b=await chromium.launch();const R=[];let prof;
 for(let k=0;k<3;k++){const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});await ctx.route(/workers\.dev|gstatic\.com|googleapis|ntfy\.sh|giphy|klipy|meme-api|wikimedia|reddit|open-meteo|geojs|pollinations/,r=>r.abort());
  const p=await ctx.newPage();await p.addInitScript(()=>{for(const [k,v] of [['toplanti:onb','1'],['toplanti:tour','1'],['toplanti:trailer','1'],['toplanti:news','"2099.01.01.01"'],['toplanti:name','"Ben"']])localStorage.setItem(k,v);
   window.__L=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>__L.push([Math.round(e.startTime),Math.round(e.duration)]))).observe({type:'longtask',buffered:true})});
  await S.attach(p,A);const c=await ctx.newCDPSession(p);await c.send('Emulation.setCPUThrottlingRate',{rate:4});await c.send('Performance.enable');await c.send('Profiler.enable');await c.send('Profiler.setSamplingInterval',{interval:500});await c.send('Profiler.start');
  await p.goto(url,{waitUntil:'load'});await p.waitForTimeout(6000);prof=(await c.send('Profiler.stop')).profile;
  const m=Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
  R.push(await p.evaluate(m=>{const n=performance.getEntriesByType('navigation')[0],f=performance.getEntriesByName('first-contentful-paint')[0];return{fcp:Math.round(f?.startTime||0),dcl:Math.round(n.domContentLoadedEventEnd),betik:Math.round(m.ScriptDuration*1000),stil:Math.round(m.RecalcStyleDuration*1000),yerlesim:Math.round(m.LayoutDuration*1000),gorev:Math.round(m.TaskDuration*1000),takilma:__L.reduce((a,x)=>a+Math.max(0,x[1]-50),0),enuzun:Math.max(0,...__L.map(x=>x[1])),L:__L}},m));await ctx.close()}
 R.sort((a,b)=>a.gorev-b.gorev);const o=R[1];console.log('ortanca (ms, 4× yavaş):',JSON.stringify({...o,L:undefined}));console.log('uzun işler [an,süre]:',JSON.stringify(o.L));
 const T={},F={},id=new Map(prof.nodes.map(n=>[n.id,n]));prof.samples.forEach((s,i)=>{const n=id.get(s).callFrame,d=prof.timeDeltas[i]/1000,f=n.url?n.url.replace(/\?.*/,'').split('/').pop()||'index.html':n.functionName;T[f]=(T[f]||0)+d;const q=f+' '+(n.functionName||'(adsız)')+':'+(n.lineNumber+1);F[q]=(F[q]||0)+d});
 const top=(M,n)=>Object.entries(M).sort((a,b)=>b[1]-a[1]).slice(0,n).map(x=>Math.round(x[1])+' '+x[0]).join('\n  ');console.log('dosya (kendi süresi):\n  '+top(T,18));console.log('işlev:\n  '+top(F,24));await b.close()})();
