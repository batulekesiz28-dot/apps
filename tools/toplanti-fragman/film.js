#!/usr/bin/env node
// W=<çalışma klasörü> node film.js <çıktı klasörü> [--dik] [--olcek .5] [--ornek 10] [--kare 1.2,3.4 | --bas sn --son sn] [--kol i/n]
// W içinde: cek/ (cekim.js), ph/ (varlik.py), yazi/ (Geist woff2), node_modules/three. Var olan kareyi atlar; --kol ile dört işlem yan yana.
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const A=process.argv.slice(2),op=k=>{const i=A.indexOf('--'+k);return i<0?null:A[i+1]},OUT=A[0],W=process.env.W||path.join(__dirname,'cikti'),YOL={'/three/':W+'/node_modules/three/','/ph/':W+'/ph/','/cek/':W+'/cek/','/yazi/':W+'/yazi/'};
const TIP={js:'text/javascript',html:'text/html',jpg:'image/jpeg',png:'image/png',json:'application/json',gltf:'application/json'};fs.mkdirSync(OUT,{recursive:true});
http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u==='/')u='/sahne.html';let f=__dirname+u;for(const k in YOL)if(u.startsWith(k))f=YOL[k]+u.slice(k.length);r.setHeader('content-type',TIP[path.extname(f).slice(1)]||'application/octet-stream');fs.createReadStream(f).on('error',()=>{r.statusCode=404;r.end()}).pipe(r)}).listen(0,async function(){
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage();p.on('console',m=>{const t=m.text();if(!/GPU stall|GL Driver/.test(t))console.log(t.slice(0,600))});p.on('pageerror',e=>console.log('HATA',e.message));
 await p.goto(`http://localhost:${this.address().port}/?${A.includes('--dik')?'dik&':''}olcek=${op('olcek')||1}&ornek=${op('ornek')||12}`);await p.waitForFunction('window.hazir',null,{timeout:60000});
 let F=[];if(op('kare'))F=op('kare').split(',').map((z,i)=>[+z,'k'+String(i).padStart(3,'0')+'_'+z]);else{const[i,n]=(op('kol')||'0/1').split('/').map(Number),bl=6;for(let k=Math.round(+op('bas')*24);k<Math.round(+op('son')*24);k++)if((k/bl|0)%n==i)F.push([k/24+1e-4,String(k).padStart(5,'0')])}
 const T0=Date.now();let n=0;for(const[z,a]of F){const f=`${OUT}/${a}.jpg`;if(!op('kare')&&fs.existsSync(f))continue;try{await p.evaluate(z=>kare(z),z)}catch(e){console.log('KARE',z,e.message.slice(0,300));process.exit(1)}fs.writeFileSync(f,Buffer.from(await p.evaluate(()=>al()),'base64'));n++}
 console.log(n,'kare',((Date.now()-T0)/Math.max(1,n)|0)+' ms/kare');await b.close();process.exit()});
