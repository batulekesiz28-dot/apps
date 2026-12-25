// kök sw.js'i sahte ortamda çalıştır
const fs=require('fs'),vm=require('vm');const H={},sent=[],st=new Map(),open=[];let cl=[];
const caches={open:async()=>({keys:async()=>[...st.keys()].map(url=>({url})),match:async k=>st.has(k)?new Response(st.get(k)):undefined,put:async(k,r)=>{st.set(k,await r.text())},delete:async k=>st.delete(k)})};
const N=[];const self={location:{origin:'https://x.io'},registration:{scope:'https://x.io/apps/',showNotification:async(t,o)=>{const i=N.findIndex(n=>n.tag===o.tag);const n={title:t,...o,close(){N.splice(N.indexOf(n),1)}};if(i>=0)N.splice(i,1,n);else N.push(n);sent.push(n)},getNotifications:async({tag})=>N.filter(n=>n.tag===tag)},clients:{matchAll:async()=>cl,openWindow:async u=>open.push(u)},addEventListener:(k,f)=>(H[k]=H[k]||[]).push(f),skipWaiting(){}};
vm.runInNewContext(fs.readFileSync(require('path').join(__dirname,'../../sw.js'),'utf8'),{self,caches,URL,Response,Request,setTimeout,Date,Math,JSON,String,console,fetch,indexedDB:{}});
const fire=async(k,e)=>{const w=[];for(const f of H[k])f({...e,waitUntil:p=>w.push(p)});await Promise.all(w)};const push=(t,m,h)=>fire('push',{data:{json:()=>({message:{title:t,message:m,click:'https://x.io/apps/apps/toplanti/'+h}})}});
const ok=(c,m)=>{if(!c)process.exitCode=1;console.log(c?'✓':'✗ HATA',m)};
(async()=>{await push('Ali','selam','#dm=u1');await push('Ali','naber','#dm=u1');ok(N.length===1&&N[0].body==='selam\nnaber'&&N[0].actions[0].type==='text','özel mesaj birikir, yanıtla var');
await push('Grup','Ali: hey','#sohbet=ABC123');ok(N.length===1,'bilinmeyen grup susar');st.set('https://x.io/apps/apps/toplanti/info',JSON.stringify({g:['ABC123'],m:['dm=u2']}));await push('Grup','Ali: hey','#sohbet=ABC123');ok(N.length===2,'üye olunan grup gelir');await push('C','x','#dm=u2');ok(N.length===2,'susturulan kişi susar');
await fire('notificationclick',{notification:N[0],action:'reply',reply:'iyiyim'});ok(open[0]?.endsWith('#dm=u1')&&[...st.values()].some(v=>/iyiyim/.test(v)),'kapalıyken yanıt → sohbet açılır, metin saklı');
let got=0;cl=[{url:'https://x.io/apps/apps/toplanti/',postMessage:()=>{got++;for(const k of st.keys())if(/act-/.test(k))st.delete(k)},focus(){}}];await fire('notificationclick',{notification:N[0],action:'reply',reply:'tamam'});ok(got===1&&open.length===1,'açık sayfa gönderir, pencere açılmaz')
/* arama susturma (2026-12-25) */
const ps=(t,m,h)=>fire('push',{data:{json:()=>({message:{title:t,message:m,priority:5,click:'https://x.io/apps/apps/toplanti/'+h}})}}),cal=()=>N.some(n=>n.tag==='tp-call'),bek=ms=>new Promise(r=>setTimeout(r,ms)),say=()=>sent.filter(n=>n.tag==='tp-call').length;
let msg=[];cl=[{url:'https://x.io/apps/apps/toplanti/',postMessage:m=>msg.push(m),focus(){}}];
ps('Ali arıyor','Sesli','#oda=AAA111');await bek(50);ok(cal(),'arama çalıyor');const n1=say();ps('Ali arıyor','Sesli','#oda=AAA111');await bek(50);ok(say()===n1,'aynı aramanın ikinci bildirimi zili yeniden başlatmıyor');
await push('T','x','#cevap=BBB222');ok(cal(),'başka aramanın haberi bunu susturmuyor');await push('T','x','#cevap=AAA111');ok(!cal()&&msg.some(m=>m.tpSus==='AAA111'),'cevaplanınca susuyor, sayfaya da haber');
const n2=say();await bek(3800);ok(say()===n2,'zil geri gelmiyor');await ps('Ali arıyor','Sesli','#oda=AAA111');ok(!cal()&&say()===n2,'geç gelen arama bildirimi çalmıyor');
await push('T','x','#cevap=CCC333');await ps('Ali arıyor','Sesli','#oda=CCC333');ok(!cal(),'sustur haberi önce gelirse hiç çalmıyor');
ps('Ali arıyor','Sesli','#oda=DDD444');await bek(50);await fire('message',{data:{tpSus:'DDD444'}});ok(!cal(),'sayfada açılınca arka plan zili de susuyor');const n3=say();await bek(3800);ok(say()===n3,'ve geri gelmiyor');
ps('Ali arıyor','Sesli','#oda=EEE555');await bek(50);msg=[];await fire('notificationclick',{notification:N.find(n=>n.tag==='tp-call'),action:'no'});ok(!cal()&&msg.some(m=>m.red),'bildirimden Reddet: susuyor, sayfa öbür cihazlara söylüyor');
process.exit(process.exitCode||0)})();
