// iki kişilik gerçek WebRTC görüşmesi: sinyal BroadcastChannel ile (Firebase yerine)
const {chromium}=require('playwright');
exports.two=async(vp={width:1100,height:720},adlar=['Ali','Veli'],ek=[],hazirla)=>{const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream',...ek]});
const ctx=await b.newContext({viewport:vp});const pages=[];await hazirla?.(ctx);
for(const nm of adlar){const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
 await p.addInitScript(nm=>{for(const [k,v] of [['toplanti:onb','1'],['toplanti:tour','1'],['toplanti:trailer','1'],['toplanti:news','"2099"'],['toplanti:clk','"x"']])localStorage.setItem(k,v);sessionStorage.setItem('nm',nm)},nm);
 await p.goto('http://localhost:8811/apps/toplanti/');await p.waitForTimeout(1800);
 await p.evaluate(nm=>{C.name=nm;ICE.length=0;const bc=new BroadcastChannel('tp-test');window.__bc=bc;
  window.sig=async o=>{if(!C.code)return;bc.postMessage({code:C.code,m:{...o,from:me,name:C.name,mid:rid()+rid()}})};
  window.subscribe=async(code,on)=>{const h=e=>{if(e.data.code!==code)return;const m=e.data.m;if(m.from===me||(m.to&&m.to!==me))return;on(m)};bc.addEventListener('message',h);return{close(){bc.removeEventListener('message',h)}}};
  try{Chat.watch=()=>{};}catch{}},nm);
 p.nm=nm;pages.push(p)}
const st=p=>p.evaluate(()=>({in:C.in,peers:[...P.values()].map(x=>({n:x.name,cs:x.pc.connectionState,ss:x.pc.signalingState,dc:x.dc.readyState,j:!!x.joined,tracks:x.pc.getReceivers().filter(r=>r.track&&r.track.readyState==='live').map(r=>r.track.kind).join('')})),call:!!document.querySelector('.call')}));
const join=async(p,code='TWOTWO')=>{await p.evaluate(c=>{goOda(c,{})},code);for(let i=0;i<40&&!(await p.evaluate(()=>C.in));i++)await p.waitForTimeout(250)};
const until=async(f,ms=20000)=>{const t=Date.now();while(Date.now()-t<ms){if(await f())return true;await new Promise(r=>setTimeout(r,250))}return false};
return {b,ctx,pages,st,join,until}};
