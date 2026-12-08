// ortak test kurulumu
const {chromium}=require('playwright');
exports.setup=async(vp)=>{const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
const ctx=await b.newContext(vp.isMobile?vp:{viewport:vp});const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
await p.addInitScript(()=>{for(const [k,v] of [['toplanti:onb','1'],['toplanti:tour','1'],['toplanti:trailer','1'],['toplanti:news','"2099"'],['toplanti:clk','"x"'],['toplanti:name','"Ben"']])localStorage.setItem(k,v)});
await p.goto('http://localhost:8811/apps/toplanti/');await p.waitForTimeout(2200);
await p.evaluate(()=>{window.subscribe=async()=>({close(){}});window.sig=async()=>{};});
p.st=()=>p.evaluate(()=>{const c=document.querySelector('.call');const vis=el=>{if(!el)return false;const r=el.getBoundingClientRect();const cs=getComputedStyle(el);return r.width>100&&r.height>80&&cs.visibility!=='hidden'&&cs.display!=='none'};
 // görüşme ekranı GERÇEKTEN görünüyor mu: sahnenin ortasındaki nokta sahneye mi ait
 const s=document.querySelector('.call .stage');let top=false;if(s){const r=s.getBoundingClientRect();const e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);top=!!e&&(s.contains(e)||e===s)}
 return {h:location.hash,in:C.in,call:!!c,stage:vis(s),stageTop:top,side:C.side,shell:!!document.querySelector('.shell')}});
p.join=async()=>{await p.evaluate(()=>location.hash='oda=ABCDEF');await p.waitForTimeout(1500);await p.getByText('Şimdi katıl').click();await p.waitForTimeout(1500)};
return {b,p}};
exports.ok=s=>s.in&&s.call&&s.stage&&s.stageTop&&s.h==='#oda=ABCDEF';
