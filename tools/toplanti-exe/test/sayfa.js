// Windows denemesi için yardımcı. (1) `node sayfa.js sunucu <kök>` → siteyi 8811'de verir ve Toplantı sayfasına küçük bir “kumanda” ekler
// (sadece bu test sunucusunda; dış ağ kapalı, kamera/mikrofon sahte). (2) `node sayfa.js "<ifade>"` → Toplanti.exe'nin içindeki sayfada çalıştırır, sonucu JSON yazar.
// (WebView2 uzaktan hata ayıklama kapısı yönetici olarak çalışan makinede açılmıyor, o yüzden kendi kumandamız var.)
const http=require('http'),fs=require('fs'),path=require('path');
const KUM=`<meta http-equiv="Content-Security-Policy" content="connect-src 'self' data: blob:; frame-src 'self'"><script>
for(const[k,v]of Object.entries({'toplanti:onb':'2','toplanti:tour':'1','toplanti:trailer':'1','toplanti:news':'"2099"','toplanti:clk':'"x"','toplanti:name':'"Ben"','toplanti:permAsk':String(Date.now())}))if(localStorage.getItem(k)==null)localStorage.setItem(k,v);
window._ev=[];
navigator.mediaDevices.getUserMedia=async c=>{const s=new MediaStream();if(c.audio){const a=new AudioContext(),o=a.createOscillator(),g=a.createGain(),d=a.createMediaStreamDestination();g.gain.value=.2;o.connect(g).connect(d);o.start();s.addTrack(d.stream.getAudioTracks()[0])}if(c.video){const k=document.createElement('canvas');k.width=640;k.height=360;const x=k.getContext('2d');setInterval(()=>{x.fillStyle='#24506b';x.fillRect(0,0,640,360);x.fillStyle='#fff';x.fillRect(Date.now()/10%640,170,30,30)},100);s.addTrack(k.captureStream(10).getVideoTracks()[0])}return s};
(async()=>{for(;;){try{const r=await fetch('/_al',{cache:'no-store'});if(r.status!==200)continue;const j=await r.json();let o;try{o={v:await (0,eval)('(async()=>{'+j.e+'})()')}}catch(e){o={h:String(e&&e.message||e)}}await fetch('/_ver?'+j.i,{method:'POST',body:JSON.stringify(o)})}catch{await new Promise(r=>setTimeout(r,300))}}})();
</script>`;
if(process.argv[2]==='sunucu'){const R=path.resolve(process.argv[3]),T={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp'};
 let n=0,al=null;const sira=[],bek=new Map(),ver=()=>{if(al&&sira.length){const r=al;al=null;r.writeHead(200,{'Content-Type':'application/json'});r.end(JSON.stringify(sira.shift()))}},govde=q=>new Promise(r=>{let b='';q.setEncoding('utf8');q.on('data',d=>b+=d);q.on('end',()=>r(b))});
 http.createServer(async(q,r)=>{const u=new URL(q.url,'http://x');let p=decodeURIComponent(u.pathname);
  if(p==='/_al'){al?.writeHead(204).end();al=r;r.on('close',()=>{if(al===r)al=null});return ver()}
  if(p==='/_ver'){const b=await govde(q);bek.get(u.search.slice(1))?.end(b);bek.delete(u.search.slice(1));return r.end()}
  if(p==='/_js'){const e=await govde(q),i=String(++n);bek.set(i,r);sira.push({i,e});return ver()}
  if(p==='/apps/toplanti/bos'){r.writeHead(200,{'Content-Type':'text/html'});return r.end('<p>bos sayfa')}
  if(p.endsWith('/'))p+='index.html';const f=path.join(R,p);if(!f.startsWith(R))return r.writeHead(403).end();fs.readFile(f,(e,b)=>{if(e)return r.writeHead(404).end();if(p==='/apps/toplanti/index.html')b=b.toString('utf8').replace(/<head[^>]*>/i,m=>m+KUM);r.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});r.end(b)})}).listen(8811,'127.0.0.1')}
else{setTimeout(()=>{console.log('HATA zaman');process.exit(0)},12000);fetch('http://127.0.0.1:8811/_js',{method:'POST',body:process.argv[2]}).then(r=>r.json()).then(o=>{console.log('h' in o?'HATA '+o.h:JSON.stringify(o.v??null));process.exit(0)},e=>{console.log('HATA '+e.message);process.exit(0)})}
