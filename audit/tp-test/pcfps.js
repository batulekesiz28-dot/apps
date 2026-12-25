// 🖥 Bilgisayar akıcılığı (2026-12-25, ek 139): 120 mesajlı sohbet açıkken her arka plan boşta ve BASILI TUTARKEN ne kadar iş çıkarıyor.
// node audit/tp-test/pcfps.js [sahne,sahne|hepsi] [--nowk] [--cpu=4] [--en=1366x768] [--ui=md3] [--light] [--ms=2500] [--json=dosya] [--png=klasör]   (8811 sunucusu açık olsun)
// ana = sayfanın iş parçacığı dolu (ms/sn) · kaçan = atlanan kare (%) · enk = en uzun kare · say = sahnenin gerçekten çizdiği kare/sn (işçideyse işçininki)
// Tek başına çalıştır; başsız Chrome'da ekran kartı yok → mutlak değil, önce/sonra karşılaştır.
const {chromium}=require('playwright');const fs=require('fs');const H=require('./hiz.js');
const arg=process.argv.slice(2),opt=k=>(arg.find(a=>a.startsWith('--'+k+'='))||'').split('=')[1];
const ALL='galaksi,sarmal,carpisma,kuasar,kume,yorunge,karadelik,nebula,warp,ag,kayan,izgara,pusula,zen,halka,kure,okyanus,bulut,kuzey,sonbahar,sakura,koi,denizanasi,kar,yagmur,camda,ates,bocek,sehir,retro,havai,matrix,lav,kristal,akiskan,akim,ipek,bokeh,aurora,yildiz,dalga,akis,kabarcik'.split(',');
const s0=arg.find(a=>!a.startsWith('--')),SC=!s0?['galaksi','karadelik','kuasar','yagmur','kar','nebula','okyanus']:s0==='hepsi'?ALL:s0.split(','),MS=+(opt('ms')||2500),[W,Hh]=(opt('en')||'1366x768').split('x').map(Number);
const URL0=(process.env.TP||'http://localhost:8811/apps/toplanti/')+(arg.includes('--nowk')?'?nowk':'');
(async()=>{const S=H.kur(12,120),b=await chromium.launch(),OUT={};let bad=0;
 for(const sc of SC){const ctx=await b.newContext({viewport:{width:W,height:Hh},serviceWorkers:'block'});await ctx.route(/workers\.dev|gstatic\.com|googleapis|ntfy\.sh|klipy|pollinations|example\.com|r\.jina|noembed|microlink/,r=>r.abort());
  const p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='warning'&&/lookfx/.test(m.text()))errs.push(m.text())});
  await p.addInitScript(L=>{for(const k in L)if(localStorage.getItem(k)==null)localStorage.setItem(k,L[k]);Object.defineProperty(navigator,'hardwareConcurrency',{value:8});Object.defineProperty(navigator,'deviceMemory',{value:8});
   window.__f=[];let l=0;const r=t=>{if(l)__f.push(t-l);l=t;requestAnimationFrame(r)};requestAnimationFrame(r);window.__go=()=>{__f.length=0;l=0}},{...H.LS(),'toplanti:theme':JSON.stringify({v:4,p:'gece',mode:arg.includes('--light')?'light':'dark',ui:opt('ui')||'md3',anim:sc})});
  const cdp=await ctx.newCDPSession(p);await cdp.send('Performance.enable');await S.attach(p,H.A);await p.goto(URL0,{waitUntil:'commit'});await p.waitForSelector('.sb-r',{timeout:40000});
  await p.evaluate(u=>People.go('dm='+u),H.ID(0));await p.waitForSelector('.ch-list .ch-b');await p.waitForTimeout(2500);if(opt('cpu'))await cdp.send('Emulation.setCPUThrottlingRate',{rate:+opt('cpu')});
  const met=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
  const olc=async(son)=>{const n0=await p.evaluate(()=>{__go();return window.LookFX?._n?.()??0});const a=await met(),t0=Date.now();await p.waitForTimeout(MS);const z=await met(),T=(Date.now()-t0)/1000,r=await p.evaluate(()=>({f:__f.slice(),n:window.LookFX?._n?.()??0,q:window.LookFX?._q?.()})),g=k=>Math.round((z[k]-a[k])*1000/T);
   const kac=r.f.reduce((s,x)=>s+Math.max(0,Math.round(x/16.67)-1),0);return{ana:g('TaskDuration'),betik:g('ScriptDuration'),stil:g('RecalcStyleDuration'),yer:g('LayoutDuration'),kaçan:Math.round(kac/(kac+r.f.length||1)*100),enk:Math.round(Math.max(0,...r.f)),say:Math.round((r.n-n0)/T),q:r.q}};
  const o={bos:await olc()};
  /* boş bir yere bas: balonların arasındaki ilk uygun nokta */
  const pt=await p.evaluate(()=>{const l=document.querySelector('.ch-list').getBoundingClientRect();for(let y=l.top+l.height*.5;y<l.bottom-20;y+=9)for(let x=l.left+l.width*.45;x<l.right-20;x+=23){const e=document.elementFromPoint(x,y);if(e&&!e.closest('.ch-b,button,a,span,p')&&e.closest('.ch-list'))return[x,y]}return[l.left+l.width/2,l.top+l.height/2]});
  await p.mouse.move(...pt);await p.mouse.down();await p.waitForTimeout(1200);if(!await p.evaluate(()=>LookFX.holding())){await p.mouse.up();await p.evaluate(q=>LookFX.hold(...q),pt);await p.waitForTimeout(1200);o.zor=1}o.bas=await olc();o.he=await p.evaluate(()=>+(window.LookFX?.info?.()?.he||0).toFixed(2));if(opt('png')){fs.mkdirSync(opt('png'),{recursive:true});await p.screenshot({path:opt('png')+'/'+sc+'-bas.png'})}
  await p.mouse.up();await p.evaluate(()=>LookFX.release(true));await p.waitForTimeout(300);o.birak=await olc();if(opt('png')){await p.waitForTimeout(600);await p.screenshot({path:opt('png')+'/'+sc+'.png'})}
  OUT[sc]=o;const y=x=>`ana ${String(x.ana).padStart(4)} betik ${String(x.betik).padStart(4)} stil ${String(x.stil).padStart(3)} kaçan %${String(x.kaçan).padStart(2)} enk ${String(x.enk).padStart(3)} say ${String(x.say).padStart(3)}`;
  console.log(sc.padEnd(11)+'boşta  '+y(o.bos)+' | BASILI '+y(o.bas)+' he '+o.he+(o.bas.q?' q '+JSON.stringify(o.bas.q):'')+(errs.length?' HATA '+errs[0]:''));if(errs.length)bad=1;await ctx.close()}
 if(opt('json'))fs.writeFileSync(opt('json'),JSON.stringify(OUT));await b.close();process.exitCode=bad})();
