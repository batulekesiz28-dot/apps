/* AppShell service worker — bildirim göstermek (Android Chrome'da sayfa içinden bildirim ancak böyle gösterilir) ve
   telefondan “Paylaş → Taşı / AppShell” ile gelenleri Taşı'ya vermek için. Hub ve öbür uygulamalar için önbellek YOK: her zaman
   ağdan güncel gelir. Tek istisna Toplantı (2026-12-23, telefonda hızlı açılış): en alttaki “Toplantı önbelleği”. Ctrl+Shift+R onu da atlar. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
/* Toplantı arka plan bildirimi (web push, sunucusuz): abonelik ntfy.sh'ın web push anahtarıyla açılır, ntfy.sh konuya gelen mesajı buraya iter.
   Mesajın türü tıklama adresinden anlaşılır: #oda=KOD (öncelik 5) → çalan arama (bildirim 3,5 sn'de bir yeniden çalar, ~35 sn),
   #iptal=KOD → arayan kapattı (çalma durur, “Cevapsız arama”), #cevap=KOD → başka cihazda cevaplandı (sessizce durur), gerisi mesaj.
   Toplantı o an önde ve odaktaysa hiçbir şey gösterilmez (uygulama kendisi çalıyor). */
let TPRING=0;const tpWait=ms=>new Promise(r=>setTimeout(r,ms));
const tpApp=()=>self.registration.scope+'apps/toplanti/';
async function tpClose(tag){(await self.registration.getNotifications({tag})).forEach(n=>n.close())}
/* tarayıcı “gösterilmeyen push”a izin vermez: susturulan sohbette sessiz bildirim gösterilip hemen kapatılır */
async function tpQuiet(){await self.registration.showNotification('Toplantı',{body:'Sessize alınmış sohbette yeni mesaj',tag:'tp-quiet',silent:true,icon:tpApp()+'icon-192.png'});await tpClose('tp-quiet')}
/* bildirimden Yanıtla / Okundu: iş önbelleğe yazılır, sayfa yapar (oturum sayfada). Açık sayfa yoksa: yanıtta sohbet açılır, okunduda bir şey açılmaz */
async function tpAct(e){const url=e.notification.data?.url||tpApp(),text=e.action==='reply'?String(e.reply||'').trim():'',c=await caches.open('tp-act'),key=tpApp()+'act-'+Date.now()+Math.random().toString(36).slice(2,7);
  await c.put(key,new Response(JSON.stringify({url,text,at:Date.now()})));const cs=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(x=>/\/toplanti\//.test(new URL(x.url).pathname));for(const x of cs)x.postMessage({tpAct:1});
  if(!text)return;for(let i=0;i<8&&cs.length;i++){await tpWait(200);if(!await c.match(key))return}if(cs[0])try{return await cs[0].focus()}catch{}return self.clients.openWindow(url)}
async function tpPush(d){const m=d&&d.message||{};
  if(d&&d.event==='subscription_expiring')return self.registration.showNotification('Toplantı',{body:'Bildirimler devam etsin diye Toplantı’yı bir kez aç.',tag:'tp-exp',icon:tpApp()+'icon-192.png',data:{url:tpApp()}});
  let url=String(m.click||'');try{if(new URL(url).origin!==self.location.origin)url=tpApp()}catch{url=tpApp()}
  const h=new URL(url).hash,title=String(m.title||'Toplantı').slice(0,80),body=String(m.message||'').slice(0,200),icon=/^https:/.test(m.icon||'')?m.icon:tpApp()+'icon-192.png';
  const cs=await self.clients.matchAll({type:'window',includeUncontrolled:true}),front=cs.some(c=>c.visibilityState==='visible'&&c.focused&&/\/toplanti\//.test(new URL(c.url).pathname));
  if(/^#cevap=/.test(h)){TPRING=0;return tpClose('tp-call')}
  if(/^#iptal=/.test(h)){const was=TPRING;TPRING=0;await tpClose('tp-call');if(front)return;return self.registration.showNotification(title,{body,tag:'tp-miss',icon,badge:tpApp()+'badge-96.png',data:{url:tpApp()},renotify:!!was})}
  const test=/^#test/.test(h);if(front&&!test)return;
  if((/^#oda=/.test(h)||h==='#test-call')&&(m.priority|0)>=5){const id=++TPRING,opt={body,tag:'tp-call',icon,badge:tpApp()+'badge-96.png',data:{url},requireInteraction:true,renotify:true,silent:false,vibrate:[700,300,700,300,700],actions:[{action:'yes',title:'Aç'},{action:'no',title:'Reddet'}]};
    for(let i=0;i<10&&TPRING===id;i++){await self.registration.showNotification(title,opt);await tpWait(3500)}
    if(TPRING===id){TPRING=0;await tpClose('tp-call');return self.registration.showNotification('Cevapsız arama',{body:title.replace(/ arıyor$/,'')+' aradı',tag:'tp-miss',icon,data:{url:tpApp()}})}return}
  /* 2026-12-22: grup bildirimi sadece üye olunan ve susturulmayan gruptan; susturulan özel sohbet de susar (liste: notify.js swInfo → 'tp-act' önbelleği) */
  let inf=null;try{inf=await(await(await caches.open('tp-act')).match(tpApp()+'info'))?.json()}catch{}
  const gm=/^#sohbet=([A-Z0-9]{6})/.exec(h);if(gm&&!(inf&&inf.g.includes(gm[1])))return tpQuiet();if(inf&&inf.m.includes(h.slice(1)))return tpQuiet();
  /* aynı sohbetten gelenler alt alta birikir (ekrandaki bildirim varsa gövdesine eklenir, en çok 5 satır) — yoksa yeni mesaj öncekini siliyordu */
  const tag='tp-'+h.slice(1,60);let lines=[];try{const o=(await self.registration.getNotifications({tag}))[0];if(o&&o.body)lines=String(o.body).split('\n')}catch{}
  if(lines[lines.length-1]!==body)lines.push(body);
  return self.registration.showNotification(title,{body:lines.slice(-5).join('\n'),tag,icon,badge:tpApp()+'badge-96.png',data:{url},renotify:true,silent:false,vibrate:[200,100,200],timestamp:Date.now(),actions:/^#(dm|sohbet)=/.test(h)?[{action:'reply',type:'text',title:'Yanıtla',placeholder:'Mesaj yaz'},{action:'read',title:'Okundu'}]:[]})}
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch{try{d={message:{message:e.data.text()}}}catch{}}e.waitUntil(tpPush(d))});
self.addEventListener('notificationclose',e=>{if(e.notification.tag==='tp-call')TPRING=0});
self.addEventListener('notificationclick',e=>{if(e.notification.tag==='tp-call'){TPRING=0;if(e.action==='no'){e.notification.close();return}}});
self.addEventListener('notificationclick',e=>{if(e.notification.tag==='tp-call'&&e.action==='no')return;e.notification.close();if(e.action==='read'||e.action==='reply'&&String(e.reply||'').trim())return e.waitUntil(tpAct(e));const url=e.notification.data?.url;e.waitUntil((async()=>{if(url){/* açık pencere varsa onu öne getir (Toplantı adrese gider), yoksa yeni pencere */const p=new URL(url).pathname,cs=await self.clients.matchAll({type:'window',includeUncontrolled:true}),w=cs.find(x=>new URL(x.url).pathname===p);if(w){w.postMessage({tpGo:url});return w.focus()}return self.clients.openWindow(url)}
  const cs=await self.clients.matchAll({type:'window',includeUncontrolled:true});const c=cs.find(x=>new URL(x.url).pathname.startsWith(new URL(self.registration.scope).pathname));
  if(c)return c.focus();return self.clients.openWindow(self.registration.scope)})())});
/* Taşı: telefonda “Paylaş → Taşı” (fotoğraf, video, dosya, yazı, bağlantı) → tasi-share deposu → sayfa açılınca kendiliğinden öbür cihaza gönderir */
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='POST'||!u.pathname.endsWith('/apps/tasi/')||!u.searchParams.has('share'))return;
  e.respondWith((async()=>{try{const fd=await e.request.formData(),files=[...fd.getAll('files'),...fd.getAll('photos')].filter(f=>f&&f.size);const tx={url:fd.get('url')||'',text:fd.get('text')||'',title:fd.get('title')||''};if(tx.url||tx.text)files.push(tx);
    const d=await new Promise((ok,no)=>{const r=indexedDB.open('tasi-share',1);r.onupgradeneeded=()=>r.result.createObjectStore('f',{autoIncrement:true});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
    await new Promise((ok,no)=>{const t=d.transaction('f','readwrite');for(const f of files)t.objectStore('f').add(f);t.oncomplete=ok;t.onerror=()=>no(t.error)})}catch(err){}
    return Response.redirect(u.pathname+'?share=1',303)})())});
/* eski Galeri kurulumları için (hub'dan kaldırıldı; adresi hâlâ açılıyor) */
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='POST'||!u.pathname.endsWith('/apps/galeri/')||!u.searchParams.has('share'))return;
  e.respondWith((async()=>{try{const fd=await e.request.formData(),files=fd.getAll('photos').filter(f=>f&&f.size);const tx={url:fd.get('url')||'',text:fd.get('text')||'',title:fd.get('title')||''};if(tx.url||/https?:\/\//.test(tx.text))files.push(tx); /* YouTube/TikTok “Paylaş” bağlantısı → Galeri › Meme */
    const d=await new Promise((ok,no)=>{const r=indexedDB.open('galeri-share',1);r.onupgradeneeded=()=>r.result.createObjectStore('f',{autoIncrement:true});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
    await new Promise((ok,no)=>{const t=d.transaction('f','readwrite');for(const f of files)t.objectStore('f').add(f);t.oncomplete=ok;t.onerror=()=>no(t.error)})}catch(err){}
    return Response.redirect(u.pathname+'?share=1',303)})())});
/* Toplantı önbelleği: açılışta 78 dosya tek tek sorulmasın.
   · Sürüm numaralı dosya (`?v=`) → saklanandan; yeni sürüm gelince aynı dosyanın eskisi silinir.
   · Sayfanın kendisi → önce ağ; 0,7 sn içinde gelmezse (yavaş ağ, internetsiz) saklanan açılır, yenisi arkada saklanır.
   · Sayfa değiştiyse ya da dosya 1 günden eskiyse arkada yeniden sorulur (`?v=` artırılması unutulsa da eskide kalınmaz).
   localhost'ta kapalı (geliştirirken eski dosya gelmesin); denemek için sw.js?tpc=1 ile kaydet. */
const TPC='tp-dosya',TPON=!/^(localhost|127\.)/.test(self.location.hostname||'')||/[?&]tpc=1/.test(self.location.search||'');
const tpOk=r=>r&&r.ok&&r.type==='basic'&&!r.redirected;
async function tpPut(c,req,r){const u=new URL(req.url);await c.put(req,r);for(const k of await c.keys()){const x=new URL(k.url);if(x.pathname===u.pathname&&x.search!==u.search)await c.delete(k)}}
async function tpTaze(eski){const c=await caches.open(TPC);for(const k of await c.keys()){if(!/[?&]v=/.test(k.url))continue;if(eski){const r=await c.match(k),t=Date.parse(r?.headers.get('date')||'')||0;if(Date.now()-t<864e5)continue}
  try{const r=await fetch(k.url,{cache:'no-cache'});if(tpOk(r))await c.put(k,r);else if(r.status===404)await c.delete(k)}catch{return}}}
async function tpDosya(e){const c=await caches.open(TPC),h=await c.match(e.request);if(h)return h;const r=await fetch(e.request);if(tpOk(r))e.waitUntil(tpPut(c,e.request,r.clone()).catch(()=>{}));return r}
async function tpSayfa(e,key){const c=await caches.open(TPC),h=await c.match(key);
  const ag=fetch(e.request).then(async r=>{if(tpOk(r)){const y=r.clone();e.waitUntil((async()=>{const t=await y.text(),o=h?await h.clone().text():'';if(t!==o){await c.put(key,new Response(t,{headers:{'content-type':'text/html; charset=utf-8'}}))}await tpWait(9000);await tpTaze(!h||t===o)})().catch(()=>{}))}return r});
  if(!h)return ag;e.waitUntil(ag.catch(()=>{}));
  return Promise.race([ag.then(r=>r.ok||r.type==='opaqueredirect'?r:h.clone(),()=>h.clone()),tpWait(700).then(()=>h.clone())])}
self.addEventListener('fetch',e=>{if(!TPON||e.request.method!=='GET')return;const u=new URL(e.request.url);if(u.origin!==self.location.origin)return;
  if(e.request.mode==='navigate'){if(/\/apps\/toplanti\/(index\.html)?$/.test(u.pathname))e.respondWith(tpSayfa(e,tpApp()));else if(/\/apps\/toplanti\/eski\.html$/.test(u.pathname))e.respondWith(tpSayfa(e,tpApp()+'eski.html'));/* eski telefon sürümü */return}
  if(/\.(js|css|woff2)$/.test(u.pathname)&&/[?&]v=/.test(u.search)&&/\/apps\/toplanti\//.test(e.request.referrer||'')&&!e.request.headers.has('range')&&!/^(reload|no-store)$/.test(e.request.cache))e.respondWith(tpDosya(e))});
