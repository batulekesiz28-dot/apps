/* Çok doğru altyazı, gerçek ses + gerçek model (ekran kartı olmayan makinede küçük model, WASM). node altyazi-ses.js
   YZ = hazırlık klasörü: mik.wav + mik.txt (satır satır beklenen), n/node_modules (@huggingface/transformers), models/x/b (whisper-base). Yoksa atlanır. */
const {two}=require('./two.js'),fs=require('fs'),path=require('path'),os=require('os');const Y=process.env.YZ,O=process.env.SHOT||os.tmpdir();if(!Y||!fs.existsSync(Y+'/mik.wav')){console.log('atlandı: YZ yok');process.exit(0)}
let bad=0;const ok=(c,t)=>{if(!c)bad++;console.log(c?'✓':'✗ HATA',t)};
const yol=async ctx=>{const ver=(r,f)=>fs.existsSync(f)?r.fulfill({path:f,headers:{'access-control-allow-origin':'*','content-type':/js$/.test(f)?'text/javascript':/wasm$/.test(f)?'application/wasm':'application/octet-stream','content-length':String(fs.statSync(f).size)}}):r.fulfill({status:404,headers:{'access-control-allow-origin':'*'}});
 await ctx.route(/cdn\.jsdelivr\.net\/npm\//,r=>{const m=r.request().url().match(/npm\/((?:@[^/]+\/)?[^@/]+)@[^/]+\/(.*?)(\?|$)/);console.log('  cdn',m[1],m[2]);ver(r,`${Y}/n/node_modules/${m[1]}/${m[2]}`)});
 await ctx.route(/huggingface\.co\//,r=>{const m=r.request().url().match(/resolve\/[^/]+\/(.*?)(\?|$)/);ver(r,`${Y}/models/x/b/${m?.[1]}`)})};
(async()=>{const{b,pages:[A,B],join,until,st}=await two(undefined,['Ali','Ayşe'],['--use-file-for-fake-audio-capture='+Y+'/mik.wav'],yol);
 await A.evaluate(()=>{Object.assign(Yazi._c,{dev:'wasm',dt:'q8',yavas:6e4,takil:6e4});Yazi.ac(true)});
 ok(await until(()=>A.evaluate(()=>Yazi.hazir||Yazi.st==='hata'),60000)&&await A.evaluate(()=>Yazi.hazir),'model indi ve hazır '+await A.evaluate(()=>JSON.stringify({s:Yazi.st,ms:Math.round(Yazi._o.ms)})));
 await B.evaluate(()=>{window.__cap=[];const e=CC.recv;CC.recv=(p,m)=>{__cap.push([m.f,m.x]);e(p,m)}});
 await join(A);await join(B);ok(await until(async()=>(await st(A)).peers.some(p=>p.dc==='open')),'bağlandı');await A.evaluate(()=>CC.toggle(true));
 await until(()=>A.evaluate(()=>CC.__t.lines.filter(l=>l.u===me).length>=3),60000);const H=await A.evaluate(()=>CC.__t.lines.map(l=>[l.u===me?'ben':l.n,l.t])),L=H.filter(x=>x[0]==='ben').map(x=>x[1]);ok(H.some(x=>x[0]==='Ayşe'),'kendisi yazamayan Ayşe’yi Ali’nin bilgisayarı yazıyor'),cp=await B.evaluate(()=>__cap);console.log(L);
 const nz=s=>s.toLocaleLowerCase('tr').replace(/[^\p{L}\s]/gu,'').split(/\s+/),bek=fs.readFileSync(Y+'/mik.txt','utf8').split('\n').flatMap(nz),got=new Set(L.flatMap(nz));const pay=bek.filter(w=>got.has(w)).length/bek.length;ok(pay>.6,'konuşulan kelimeler yazıda (küçük model) %'+Math.round(pay*100));
 ok(cp.some(x=>!x[0])&&cp.some(x=>x[0]),'canlı hâli de bitmiş hâli de karşıya gidiyor '+cp.length);ok(!L.some(x=>/altyazı|izledi/i.test(x)),'sessizlikte uydurma yok');
 ok(await A.evaluate(()=>{const x=Yazi._temiz,p={v:8};return!x('Altyazı M.K.',p)&&!x('İzlediğiniz için teşekkür ederim.',{v:40})&&!x('Abone olmayı unutmayın.',p)&&x('Teşekkürler.',p)==='Teşekkürler.'&&x('Altyazıyı açar mısın?',{v:15})!==''&&x('Altyazı aç.',p)!==''&&!x('Teşekkürler.',{v:3})&&!x('evet evet evet evet evet evet evet',{v:20})}),'uydurma süzgeci');
 await A.screenshot({path:path.join(O,'p-yz-canli.png')});
 await A.evaluate(()=>micSet(false));await A.waitForTimeout(300);ok(await A.evaluate(()=>!Yazi._s.has(me)),'mikrofon kapanınca dinlemiyor');
 await A.evaluate(()=>{Yazi._c.takil=300;micSet(true)});ok(await until(()=>A.evaluate(()=>Yazi.st==='yavas'),40000)&&await A.evaluate(()=>!Yazi._s.size&&CC.__t.live),'takılınca normal altyazıya dönüyor');
 const er=[A,B].flatMap(p=>p.errs);ok(!er.length,'sayfa hatası yok '+er.join('|'));await b.close();console.log(bad?bad+' HATA':'hepsi tamam');process.exit(bad?1:0)})().catch(e=>{console.log('✗ HATA',e.message);process.exit(1)});
