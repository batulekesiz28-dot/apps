const {setup,ok}=require('./h.js');
const W=process.argv[2]==='dar'?{width:740,height:600}:process.argv[2]==='tel'?{viewport:{width:390,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:1}:{width:1200,height:760};
(async()=>{const {b,p}=await setup(W);await p.join();let pass=0,fail=0;const R=[];
const tap=async sel=>{const el=await p.$(sel);if(!el)return 'yok:'+sel;if(W.isMobile)await el.tap();else await el.click();return ''};
const SC={
 home:async()=>{await p.evaluate(()=>location.hash='')},
 sohbet:async()=>{await p.evaluate(()=>location.hash='sohbet=ABCDEF')},
 sohbetX:async()=>{await p.evaluate(()=>location.hash='sohbet=ZZZZZZ')},
 dm:async()=>{await p.evaluate(()=>location.hash='dm=abc123')},
 ayar:async()=>{await p.evaluate(()=>location.hash='ayarlar/ses')},
 ayarHes:async()=>{await p.evaluate(()=>location.hash='ayarlar/hes')},
 sideChat:async()=>{await p.evaluate(()=>{C.side='chat';paintSide();paintDock()})},
 sidePpl:async()=>{await p.evaluate(()=>{C.side='people';paintSide();paintDock()})},
 cisgo:async()=>{await p.evaluate(()=>location.hash='')},
 back:async()=>{await p.evaluate(()=>location.hash='');await p.waitForTimeout(400);await p.evaluate(()=>location.hash='sohbet=ABCDEF');await p.waitForTimeout(400);await p.goBack()},
 sheet:async()=>{await p.evaluate(()=>location.hash='sohbet=ABCDEF');await p.waitForTimeout(500);await p.evaluate(()=>{try{People.profileSheet?.()}catch{}})},
};
const HOW={ r:'#cisl .ci-r', t:'#ciT', body:'#cisl .ci-m', min:'MIN', go:'GO'};
for(const [n,f] of Object.entries(SC))for(const [hn,hs] of Object.entries(HOW)){
 if(!(await p.evaluate(()=>C.in))){await p.join()}
 if(!(await p.evaluate(()=>!!document.querySelector('.call'))))await p.evaluate(()=>{location.hash='oda=ABCDEF'});await p.waitForTimeout(300);
 await f();await p.waitForTimeout(700);let e='';
 if(hs==='MIN'){await p.evaluate(()=>{localStorage.setItem('toplanti:cislmin','1');miniBar()});await p.waitForTimeout(200);e=await tap('#ciT')}
 else if(hs==='GO'){ if(W.isMobile){await tap('#cisl .ci-r');} else await p.hover('#cisl .ci-r');await p.waitForTimeout(500);
   const s0=await p.st(); if(!ok(s0)) e=await tap('#cisl .ci-xr [data-a=cisgo]'); }
 else if(hs==='#cisl .ci-m'){const bb=await p.$eval('#cisl .ci-m',x=>{const r=x.getBoundingClientRect();return [r.x+3,r.y+3]}).catch(()=>null);if(bb){if(W.isMobile)await p.touchscreen.tap(bb[0],bb[1]);else await p.mouse.click(bb[0],bb[1])}else e='yok'}
 else e=await tap(hs);
 await p.waitForTimeout(900);const s=await p.st();const g=ok(s);g?pass++:fail++;if(!g)R.push([n,hn,e,JSON.stringify(s)]);
 await p.evaluate(()=>localStorage.removeItem('toplanti:cislmin'));
 await p.evaluate(()=>{C.side='';try{paintSide();paintDock()}catch{}document.querySelectorAll('.sh-bg,.pcard-bg').forEach(x=>x.remove())});
}
console.log(W.isMobile?'TEL':'PC','geçti',pass,'kaldı',fail);R.forEach(r=>console.log(r.join(' | ')));console.log('err',p.errs.slice(0,5));await b.close()})();
