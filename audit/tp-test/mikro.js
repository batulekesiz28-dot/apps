// 📱 Küçük, tekrarlı ölçüm: aynı işi N kez yapar, ortancayı verir (hiz.js'nin gürültüsünü ayıklamak için). A/B: --css="kural" ya da --js="kod" ile ikinci tur.
// node audit/tp-test/mikro.js [--n=9] [--cpu=6] [--css=...] [--js=...]   (8811 açık olsun)
// iş = dokunuştan, sonraki karenin ana iş parçacığı işi bitene kadar (ms)
const {chromium,devices}=require('playwright');const H=require('./hiz.js');
const arg=process.argv.slice(2),opt=k=>{const a=arg.find(a=>a.startsWith('--'+k+'='));return a?a.slice(k.length+3):''},N=+(opt('n')||9),CPU=+(opt('cpu')||6),URL0=process.env.TP||'http://localhost:8811/apps/toplanti/';
(async()=>{const S=H.kur(),b=await chromium.launch(),ctx=await b.newContext({...devices['Pixel 7'],serviceWorkers:'block'});
 await ctx.route(/workers\.dev|gstatic\.com|googleapis|ntfy\.sh|klipy|pollinations|example\.com|r\.jina|noembed|microlink/,r=>r.abort());
 const p=await ctx.newPage();p.on('pageerror',e=>console.log('HATA',e.message));await p.addInitScript(L=>{for(const k in L)if(localStorage.getItem(k)==null)localStorage.setItem(k,L[k])},H.LS(arg.includes('--zengin')));
 await S.attach(p,H.A);await p.goto(URL0);await p.waitForSelector('.sb-r');await p.waitForTimeout(3000);const cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:CPU});
 const tur=async ad=>{const r=await p.evaluate(async([N,ids])=>{const med=a=>a.sort((x,y)=>x-y)[a.length>>1],w=ms=>new Promise(r=>setTimeout(r,ms)),fr=()=>new Promise(r=>requestAnimationFrame(()=>{const c=new MessageChannel();c.port1.onmessage=()=>r();c.port2.postMessage(0)}));
   const o={},sr={};const ol=async(k,f,bek=260)=>{await w(bek);await fr();const t=performance.now();f();const s=performance.now()-t;await fr();(o[k]=o[k]||[]).push(performance.now()-t);(sr[k]=sr[k]||[]).push(s)};
   const tik=s=>document.querySelector(s).click(),git=h=>{history.replaceState(null,'',h||location.pathname);dispatchEvent(new HashChangeEvent('hashchange'))};
   for(let i=0;i<N;i++){await ol('arkadaşlar',()=>tik('.sb-bn [data-t=friends]'));await ol('sohbetler',()=>tik('.sb-bn [data-t=chats]'));
    await ol('sohbet aç',()=>git('#dm='+ids[i%2]));await ol('geri',()=>git(''),700);
    await ol('emoji',()=>{if(!window.Chat&&typeof Chat==='undefined')return;const l=document.createElement('i');l.remove()},0);
    await ol('ayarlar',()=>git('#ayarlar/ses'));await ol('kişiselleştir',()=>git('#ayarlar/kis'));await ol('ayar geri',()=>git(''))}
   git('#dm='+ids[0]);await w(1500);for(let i=0;i<N;i++){await ol('emoji aç',()=>tik('.ch-f [data-ch=emoji]'));await ol('emoji kapat',()=>Chat.closePop());await ol('artı',()=>tik('.ch-f [data-ch=plus]'));await ol('artı kapat',()=>Chat.closePop())}
   git('');delete o.emoji;return Object.fromEntries(Object.keys(o).map(k=>[k,Math.round(med(o[k]))+' ('+Math.round(med(sr[k]))+')']))},[N,[H.ID(0),H.ID(3)]]);console.log(ad.padEnd(6),Object.entries(r).map(([k,v])=>k+' '+v).join(' · '))};
 await tur('şimdi');if(opt('css')){await p.addStyleTag({content:opt('css')});await tur('A/B')}if(opt('js')){await p.evaluate(opt('js'));await tur('A/B js')}if(opt('css')||opt('js'))0;await b.close()})();
