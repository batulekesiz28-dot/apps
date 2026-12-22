// 📱 Telefonda akıcılık ölçümü: Pixel 7 + CPU ×4 yavaş. Her ekran için kare/sn, ana iş parçacığı yükü, çizim (GPU) süreci yükü.
// node audit/tp-test/perf-tel.js [sahne,sahne|yok] [--sade] [--ui=md3] [--json=dosya] [--ac]   (8811 sunucusu açık olsun; --ac = sadece açılış)
const {chromium,devices}=require('playwright');const FF=require('./fakefs.js');const fs=require('fs');
const arg=process.argv.slice(2),opt=k=>(arg.find(a=>a.startsWith('--'+k+'='))||'').split('=')[1],SCN=(arg.find(a=>!a.startsWith('--'))||'yok,kar,yagmur,galaksi').split(',');
const SADE=arg.includes('--sade'),UI=opt('ui')||'md3',CPU=+(opt('cpu')||4),OUT={};
const A={uid:'useraaaaaaaaaaaa1',name:'Ali Test'},B={uid:'userbbbbbbbbbbbb2',name:'Ayşe Test'};
(async()=>{const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']}),bc=await b.newBrowserCDPSession();
 const procs=async()=>{const r=(await bc.send('SystemInfo.getProcessInfo')).processInfo;return r.filter(x=>x.type==='GPU').reduce((a,x)=>a+x.cpuTime,0)};
 for(const an of SCN){const S=FF.store();for(const u of [A,B]){S.set('toplanti_ok/'+u.uid,{x:1});S.set('toplanti_users/'+u.uid,{n:u.name,h:u.name.split(' ')[0].toLowerCase(),on:Date.now()})}
  S.set(`toplanti_users/${A.uid}/friends/${B.uid}`,{s:'ok'});S.set(`toplanti_users/${B.uid}/friends/${A.uid}`,{s:'ok'});
  for(let i=0;i<120;i++)S.set(`toplanti_dm/${A.uid}_${B.uid}/msgs/m${String(i).padStart(4,'0')}`,{u:i%3?A.uid:B.uid,n:'x',t:i%7?'mesaj '+i+' biraz uzunca bir metin 😀 '+'laf '.repeat(i%9):'👍',at:{__ts:Date.now()-(120-i)*6e4},re:i%11?{}:{[B.uid]:'❤️'}});
  const ctx=await b.newContext({...devices['Pixel 7']});await ctx.route(/workers\.dev|gstatic\.com|googleapis|ntfy\.sh|giphy|klipy|meme-api|wikimedia|reddit|open-meteo|geojs/,r=>r.abort());
  const p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(([an,sade,ui])=>{for(const [k,v] of [['toplanti:onb','2'],['toplanti:tour','1'],['toplanti:trailer','1'],['toplanti:news','"2099"'],['toplanti:clk','"x"'],['toplanti:name','"Ben"'],['toplanti:theme',JSON.stringify({v:4,p:'gece',mode:'dark',ui,anim:an==='yok'?'':an,...(sade?{}:{ph:'z'})})]])if(localStorage.getItem(k)==null)localStorage.setItem(k,v);
   window.__f=[];let l=0;const r=t=>{if(l)__f.push(t-l);l=t;requestAnimationFrame(r)};window.__fgo=()=>{__f.length=0;l=0};requestAnimationFrame(r);
   window.__lt=[];try{new PerformanceObserver(e=>{for(const x of e.getEntries())__lt.push(Math.round(x.duration))}).observe({entryTypes:['longtask']})}catch{}},[an,SADE,UI]);
  const cdp=await ctx.newCDPSession(p);await cdp.send('Performance.enable');await cdp.send('Emulation.setCPUThrottlingRate',{rate:CPU});
  await S.attach(p,A);const t0=Date.now();await p.goto('http://localhost:8811/apps/toplanti/',{waitUntil:'load'});const tl=Date.now()-t0;await p.waitForSelector('.sb-r',{timeout:30000}).catch(()=>{});const tr=Date.now()-t0;
  await p.waitForTimeout(2500);const O=OUT[an]={ac:{load:tl,liste:tr,uzunGorev:(await p.evaluate(()=>__lt)).filter(x=>x>50).reduce((a,x)=>a+x,0),fcp:Math.round(await p.evaluate(()=>performance.getEntriesByName('first-contentful-paint')[0]?.startTime||0))}};
  const met=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
  const phase=async(ad,fn,ms=3000)=>{await p.evaluate(()=>{__fgo();__lt.length=0});const m0=await met(),g0=await procs(),t=Date.now();if(fn)await fn();else await p.waitForTimeout(ms);const dt=(Date.now()-t)/1000,m1=await met(),g1=await procs(),f=await p.evaluate(()=>__f.slice()),lt=await p.evaluate(()=>__lt.slice());f.sort((a,b)=>a-b);
   const d=k=>Math.round((m1[k]-m0[k])*1000/dt);O[ad]={fps:+(f.length/dt).toFixed(0),p95:Math.round(f[Math.floor(f.length*.95)]||0),enk:Math.round(f[f.length-1]||0),uzun:lt.length,gorev:d('TaskDuration'),betik:d('ScriptDuration'),stil:d('RecalcStyleDuration'),yer:d('LayoutDuration'),gpu:Math.round((g1-g0)*1000/dt)};
   console.log(an.padEnd(9),ad.padEnd(14),Object.entries(O[ad]).map(([k,v])=>k+' '+v).join(' · '))};
  console.log(an.padEnd(9),'açılış'.padEnd(14),JSON.stringify(O.ac));
  if(!arg.includes('--ac')){await phase('liste');
   await phase('sohbet açılış',async()=>{await p.evaluate(u=>People.go('dm='+u),B.uid);await p.waitForTimeout(2000)});
   await phase('sohbet boşta');
   const box=await p.evaluate(()=>{const r=document.querySelector('.ch-list').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}});
   await phase('kaydırma',async()=>{for(let i=0;i<2;i++){await cdp.send('Input.synthesizeScrollGesture',{x:box.x,y:box.y,yDistance:i<1?900:-900,speed:1600,gestureSourceType:'touch'})}});
   await phase('yazma',async()=>{await p.locator('.ch-f textarea').first().click();await p.keyboard.type('merhaba nasilsin bu bir deneme',{delay:60})});
   await phase('gönderme',async()=>{for(let i=0;i<3;i++){await p.keyboard.type('selam');await p.evaluate(()=>document.querySelector('.ch-s')?.click());await p.waitForTimeout(700)}});
   if(opt('png'))await p.screenshot({path:opt('png')+'-'+an+'.png'})}
  if(errs.length)console.log('  HATALAR',errs.slice(0,3));await ctx.close()}
 if(opt('json'))fs.writeFileSync(opt('json'),JSON.stringify(OUT,null,1));await b.close()})();
