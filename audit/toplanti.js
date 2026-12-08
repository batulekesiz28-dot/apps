/* Toplantı Denetçisi'ni komut satırından çalıştırır (başsız Chrome, ek paket yok — Node 22+ WebSocket).
   Kullanım: önce repo kökünde `python -m http.server 8766`, sonra
     node audit/toplanti.js [pc|tel|hepsi] [--no-call] [--no-sweep] [--no-chat]
   Rapor: ekrana Markdown (DEN.text()) + audit/toplanti-son.json. Çıkış kodu: ciddi bulgu varsa 1. */
const {spawn}=require('child_process'),fs=require('fs'),path=require('path'),os=require('os');
const arg=process.argv.slice(2),lane=arg.find(a=>!a.startsWith('--'))||'hepsi';
const opt={pc:lane!=='tel',tel:lane!=='pc',chat:!arg.includes('--no-chat'),call:!arg.includes('--no-call'),sweep:!arg.includes('--no-sweep')};
const CH=[process.env.CHROME,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Google/Chrome/Application/chrome.exe','/usr/bin/google-chrome','/usr/bin/chromium','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p=>p&&fs.existsSync(p));
if(!CH){console.error('Chrome bulunamadı (CHROME ortam değişkeniyle ver).');process.exit(2)}
const PORT=9300+Math.floor(Math.random()*400),dir=fs.mkdtempSync(path.join(os.tmpdir(),'tpden-'));
const ch=spawn(CH,[...(process.getuid?.()===0?['--no-sandbox']:[]),'--headless=new',`--remote-debugging-port=${PORT}`,`--user-data-dir=${dir}`,'--window-size=1500,1000','--autoplay-policy=no-user-gesture-required','--use-fake-ui-for-media-stream','--no-first-run','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{let ws,id=0;const W=new Map();
  try{let t;for(let i=0;i<50;i++){try{t=(await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(x=>x.type==='page');if(t)break}catch{}await sleep(200)}
    ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
    ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&W.has(m.id)){W.get(m.id)(m);W.delete(m.id)}};
    const cdp=(method,params={})=>new Promise(r=>{const i=++id;W.set(i,r);ws.send(JSON.stringify({id:i,method,params}))});
    const ev=async(expr)=>{const r=await cdp('Runtime.evaluate',{expression:expr,awaitPromise:true,returnByValue:true});if(r.result?.exceptionDetails)throw new Error(r.result.exceptionDetails.exception?.description||'hata');return r.result?.result?.value};
    await cdp('Page.navigate',{url:'http://localhost:8766/apps/toplanti/denetim.html'});
    for(let i=0;i<50&&!(await ev('!!window.DEN').catch(()=>false));i++)await sleep(200);
    console.error('Denetim başladı:',JSON.stringify(opt));
    await ev(`window.__r=null;DEN.run(${JSON.stringify(opt)}).then(r=>window.__r=r,e=>window.__r={err:String(e)});1`);
    let last='';for(;;){await sleep(2000);const st=await ev(`window.__r?'BITTI':document.querySelector('#st').innerText`);if(st==='BITTI')break;if(st!==last){console.error('  '+st.replace(/\s+/g,' '));last=st}}
    const r=await ev('window.__r');if(r.err)throw new Error(r.err);
    fs.writeFileSync(path.join(__dirname,'toplanti-son.json'),JSON.stringify(r,null,1));
    console.log(await ev('DEN.text()'));
    process.exitCode=Object.values(r.lanes).some(L=>L.finds.some(f=>f.sev==='e'))?1:0}
  catch(e){console.error('Hata:',e.message);process.exitCode=2}
  finally{try{ws&&ws.close()}catch{}ch.kill();await sleep(300);try{fs.rmSync(dir,{recursive:true,force:true})}catch{}}})();
