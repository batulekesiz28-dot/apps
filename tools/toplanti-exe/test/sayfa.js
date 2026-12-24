// Windows denemesi için yardımcı: (1) `node sayfa.js sunucu <kök>` → siteyi 8811'de verir; (2) `node sayfa.js "<ifade>"` → Toplanti.exe'nin
// içindeki sayfada çalıştırır (WebView2 uzaktan hata ayıklama, 9333), sonucu JSON yazar.
const http=require('http'),fs=require('fs'),path=require('path');
if(process.argv[2]==='sunucu'){const R=path.resolve(process.argv[3]),T={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp'};
 http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p==='/apps/toplanti/bos'){r.writeHead(200,{'Content-Type':'text/html'});return r.end('<p>bos sayfa')}
  if(p.endsWith('/'))p+='index.html';const f=path.join(R,p);if(!f.startsWith(R))return r.writeHead(403).end();fs.readFile(f,(e,b)=>{if(e)return r.writeHead(404).end();r.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});r.end(b)})}).listen(8811,'127.0.0.1')}
else(async()=>{const l=await(await fetch('http://127.0.0.1:9333/json')).json(),t=l.find(x=>x.type==='page'&&/^http:\/\/127\.0\.0\.1:8811/.test(x.url))||l.find(x=>x.type==='page');const w=new WebSocket(t.webSocketDebuggerUrl);
 w.onopen=()=>w.send(JSON.stringify({id:1,method:'Runtime.evaluate',params:{expression:`(async()=>{${process.argv[2]}})()`,awaitPromise:true,returnByValue:true,userGesture:true}}));
 w.onmessage=e=>{const m=JSON.parse(e.data);if(m.id!==1)return;const x=m.result?.exceptionDetails;console.log(x?'HATA '+(x.exception?.description||x.text).split('\n')[0]:JSON.stringify(m.result?.result?.value??null));process.exit(0)}})().catch(e=>{console.log('HATA '+e.message);process.exit(0)});
setTimeout(()=>{if(process.argv[2]!=='sunucu'){console.log('HATA zaman');process.exit(0)}},15000);
