/* AppShell Toplantı — bildirim aktarıcı (Cloudflare Worker, ücretsiz katman).
   ntfy.sh IP başına günde 250 mesaj veriyordu → bildirimler kesiliyordu. Bu aktarıcı aynı işi kendi başına yapar:
   - POST /sub   {topic, sub:{endpoint,keys:{p256dh,auth}}}  → konunun cihaz listesine ekle (KV, en çok 12 cihaz)
   - POST /unsub {topic, endpoint}                            → listeden çıkar
   - POST /send  {topic, title, message, priority, click, icon} → o konudaki bütün cihazlara Web Push (RFC 8291 aes128gcm + VAPID)
   - POST /later {topic, at (ms), key, title, message, priority, click} → o dakikada gönder (planlı toplantı/etkinlik hatırlatması);
                 {topic, at, key, cancel:true} → iptal. Kova KV 'q:<dakika>'; zamanlayıcı (cron, dakikada bir) şimdiki + son 2 dakikanın kovasını gönderip siler.
   - GET  /turn  → Cloudflare TURN (Realtime) geçici kimlik bilgileri {iceServers, ttl} — sadece izinli sitelerden.
                 Gizliler (depoya YAZILMAZ): TURN_KEY_ID, TURN_KEY_TOKEN (Cloudflare panosu → Realtime → TURN Server → Create).
                 Yoksa {none:true} → uygulama sadece STUN ile dener (çoğu ağda yeter; okul/şirket ağlarında TURN gerekir).
   - GET  /key   → VAPID açık anahtarı
   Push içeriği ntfy biçimindedir ({event:'message',message:{…}}) → sw.js (tpPush) değişmeden gösterir.
   Konu (tp + 18–40 harf) şifre gibidir: bilen bildirim atabilir; profildeki “nt” alanı sadece arkadaşlara açıktır.
   Gizli: VAPID_PRIV (JWK, wrangler secret). KV: SUBS. */
import{Store}from'./store.js';
export{Store};
/* zamanlı mesajın bildirimi (store.js alarm) */
Store.notify=(env,topic,d)=>sendTopic(env,JSON.parse(env.VAPID_PRIV),topic,d);
const ORIGINS=[/^https:\/\/batulekesiz28-dot\.github\.io$/,/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/];
const TOPIC=/^tp[a-z0-9]{18,40}$/;
const enc=new TextEncoder();
const b64u=b=>{let s='';for(const x of new Uint8Array(b))s+=String.fromCharCode(x);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const ub64=s=>{s=String(s).replace(/-/g,'+').replace(/_/g,'/');s+='='.repeat((4-s.length%4)%4);return Uint8Array.from(atob(s),c=>c.charCodeAt(0))};
const cat=(...a)=>{const n=a.reduce((x,y)=>x+y.length,0),o=new Uint8Array(n);let i=0;for(const y of a){o.set(y,i);i+=y.length}return o};

/* HKDF (çıkar + genişlet tek adımda; WebCrypto) */
async function hkdf(salt,ikm,info,bytes){const k=await crypto.subtle.importKey('raw',ikm,'HKDF',false,['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},k,bytes*8))}

/* RFC 8291: içerik şifreleme (aes128gcm) */
export async function encrypt(sub,payload){const ua=ub64(sub.keys.p256dh),auth=ub64(sub.keys.auth);
  const eph=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
  const as=new Uint8Array(await crypto.subtle.exportKey('raw',eph.publicKey));
  const uaKey=await crypto.subtle.importKey('raw',ua,{name:'ECDH',namedCurve:'P-256'},false,[]);
  const ecdh=new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:uaKey},eph.privateKey,256));
  const ikm=await hkdf(auth,ecdh,cat(enc.encode('WebPush: info\0'),ua,as),32);
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const cek=await hkdf(salt,ikm,enc.encode('Content-Encoding: aes128gcm\0'),16);
  const nonce=await hkdf(salt,ikm,enc.encode('Content-Encoding: nonce\0'),12);
  const key=await crypto.subtle.importKey('raw',cek,'AES-GCM',false,['encrypt']);
  const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:nonce},key,cat(enc.encode(payload),new Uint8Array([2]))));
  const hd=new Uint8Array(21);hd.set(salt,0);new DataView(hd.buffer).setUint32(16,4096);hd[20]=65;
  return cat(hd,as,ct)}

/* VAPID (RFC 8292): ES256 imzalı kısa ömürlü anahtar */
export async function vapid(endpoint,privJwk){const aud=new URL(endpoint).origin;
  const h=b64u(enc.encode(JSON.stringify({typ:'JWT',alg:'ES256'}))),p=b64u(enc.encode(JSON.stringify({aud,exp:Math.floor(Date.now()/1000)+12*3600,sub:'https://batulekesiz28-dot.github.io/apps/'})));
  const k=await crypto.subtle.importKey('jwk',privJwk,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
  const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},k,enc.encode(h+'.'+p));
  const pub=b64u(cat(new Uint8Array([4]),ub64(privJwk.x),ub64(privJwk.y)));
  return`vapid t=${h}.${p}.${b64u(sig)}, k=${pub}`}

export async function push(sub,payload,privJwk,o={}){const body=await encrypt(sub,payload);
  return fetch(sub.endpoint,{method:'POST',headers:{'Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream',TTL:String(o.ttl??86400),Urgency:o.urgent?'high':'normal',Authorization:await vapid(sub.endpoint,privJwk)},body})}

const subOK=s=>s&&typeof s.endpoint==='string'&&/^https:\/\//.test(s.endpoint)&&s.endpoint.length<1200&&s.keys&&typeof s.keys.p256dh==='string'&&s.keys.p256dh.length<200&&typeof s.keys.auth==='string'&&s.keys.auth.length<60;
const str=(v,n)=>String(v??'').slice(0,n);

/* bir konunun bütün cihazlarına gönder; ölü abonelikleri temizle */
async function sendTopic(env,priv,topic,d){const kk='sub:'+topic;let list=[];try{list=JSON.parse(await env.SUBS.get(kk)||'[]')}catch{}
  if(!list.length)return{ok:true,sent:0,none:true};const pr=Math.min(5,Math.max(1,d.priority|0||3));
  const payload=JSON.stringify({event:'message',message:{title:str(d.title,80)||'Toplantı',message:str(d.message,300)||' ',priority:pr,click:/^https?:\/\//.test(d.click||'')?str(d.click,500):undefined,icon:/^https:\/\//.test(d.icon||'')?str(d.icon,500):undefined}});
  const res=await Promise.all(list.map(s=>push(s,payload,priv,{urgent:pr>=4,ttl:pr>=5?60:86400}).then(r=>r.status).catch(()=>0)));
  const dead=list.filter((s,i)=>res[i]===404||res[i]===410);
  if(dead.length){list=list.filter(s=>!dead.includes(s));await env.SUBS.put(kk,JSON.stringify(list),{expirationTtl:90*86400})}
  return{ok:res.some(s=>s>=200&&s<300),sent:res.filter(s=>s>=200&&s<300).length,res}}
/* zamanlanmış gönderimler: şimdiki + kaçırılmış son 2 dakika */
async function runDue(env){const priv=JSON.parse(env.VAPID_PRIV),m0=Math.floor(Date.now()/60000);let n=0;
  for(let m=m0-2;m<=m0;m++){const k='q:'+m,raw=await env.SUBS.get(k);if(!raw)continue;await env.SUBS.delete(k);let l=[];try{l=JSON.parse(raw)}catch{}
    for(const x of l){try{const r=await sendTopic(env,priv,x.topic,x);n+=r.sent||0}catch{}}}
  return n}
export default{async scheduled(ev,env,ctx){ctx.waitUntil(runDue(env))},
  async fetch(req,env){const o=req.headers.get('Origin')||'';const okO=ORIGINS.some(r=>r.test(o));
  const H={'Access-Control-Allow-Origin':okO?o:'https://batulekesiz28-dot.github.io','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Allow-Headers':'Content-Type,X-Admin','Access-Control-Max-Age':'86400','Vary':'Origin','Content-Type':'application/json'};
  const J=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:H});
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:H});
  const u=new URL(req.url);
  /* Veri deposu (2026-12-10, Firestore yerine): GET /db WebSocket → Store(main) (store.js). /db/stats durum; POST /db/import taşıma, /db/export okuma (gizli DB_ADMIN, X-Admin başlığı). */
  if(u.pathname.startsWith('/db')&&env.DB){const main=env.DB.get(env.DB.idFromName('main'));
    if(u.pathname==='/db'){if(!okO)return new Response('origin',{status:403});if(req.headers.get('Upgrade')!=='websocket')return J({ok:true,db:1});return main.fetch(req)}
    if(u.pathname==='/db/stats')return J(await (await main.fetch('https://m/stats')).json());
    if((u.pathname==='/db/import'||u.pathname==='/db/export')&&req.method==='POST'){if(!env.DB_ADMIN||req.headers.get('X-Admin')!==env.DB_ADMIN)return J({err:'admin'},403);
      return J(await (await main.fetch('https://m/'+u.pathname.slice(4),{method:'POST',body:await req.text()})).json())}
    return J({err:'yok'},404)}
  const priv=JSON.parse(env.VAPID_PRIV);
  /* Steam (2026-12-08g, isteğe bağlı): GET /steam?fn=sum|games|ach|level|badges&id=<steamID64>&app=<appid> → Steam Web API (anahtar sunucuda).
     Gizli: STEAM_KEY (https://steamcommunity.com/dev/apikey → wrangler secret put STEAM_KEY). Yoksa {none:true} → uygulama herkese açık profil XML'ine düşer. */
  if(u.pathname==='/steam'){if(!okO)return J({err:'origin'},403);if(!env.STEAM_KEY)return J({none:true});
    const id=u.searchParams.get('id')||'',app=u.searchParams.get('app')||'',fn=u.searchParams.get('fn')||'';if(!/^\d{17}$/.test(id)||app&&!/^\d{1,10}$/.test(app))return J({err:'id'},400);
    const K='key='+env.STEAM_KEY+'&steamid='+id,A='https://api.steampowered.com/',url={sum:A+'ISteamUser/GetPlayerSummaries/v2/?key='+env.STEAM_KEY+'&steamids='+id,
      games:A+'IPlayerService/GetOwnedGames/v1/?'+K+'&include_appinfo=1&include_played_free_games=1',level:A+'IPlayerService/GetSteamLevel/v1/?'+K,badges:A+'IPlayerService/GetBadges/v1/?'+K,
      ach:app&&A+'ISteamUserStats/GetPlayerAchievements/v1/?'+K+'&appid='+app+'&l=turkish'}[fn];if(!url)return J({err:'fn'},400);
    try{const r=await fetch(url,{cf:{cacheTtl:300}});return J(r.ok?await r.json():{err:r.status},r.ok?200:502)}catch(e){return J({err:'net'},502)}}
  /* Steam anahtarsız (2026-12-08, kullanıcı: “Steam'e ulaşılamadı”): ücretsiz CORS aracıları çöktü → herkese açık topluluk sayfası buradan okunur.
     GET /steamx?p=<yol> — sadece steamcommunity.com/id/<ad>/ ya da /profiles/<id>/ (+ stats/<app>/achievements/), sorgu yalnız xml/l/tab. Gövde düz metin. */
  if(u.pathname==='/steamx'){if(!okO)return J({err:'origin'},403);let t;try{t=new URL('https://steamcommunity.com/'+String(u.searchParams.get('p')||'').replace(/^\/+/,''))}catch{return J({err:'p'},400)}
    if(t.host!=='steamcommunity.com'||!/^\/(id\/[\w-]{2,32}|profiles\/\d{17})\/(stats\/\d{1,10}\/(achievements\/)?)?$/.test(t.pathname)||[...t.searchParams.keys()].some(k=>!['xml','l','tab'].includes(k)))return J({err:'p'},400);
    try{const r=await fetch(t.href,{headers:{'Accept-Language':'tr,en;q=.8','User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36'},cf:{cacheTtl:300}});
      return new Response(await r.text(),{status:r.ok?200:502,headers:{...H,'Content-Type':'text/plain; charset=utf-8'}})}catch{return J({err:'net'},502)}}
  /* GIF (2026-12-12, isteğe bağlı): GET /gif?q=<arama>&page=<n>&cid=<cihaz kimliği> → KLIPY (anahtar sunucuda, herkes için tek anahtar). Boş q = trend.
     Gizli: KLIPY_KEY (https://partner.klipy.com → API Keys → Add Platform → wrangler secret put KLIPY_KEY). Yoksa {none:true} → uygulama bağlama kartı gösterir.
     Cevap {data:<KLIPY data nesnesi>} (data.data liste, data.has_next) — istemci chat.js `kparse`. */
  if(u.pathname==='/gif'){if(!okO)return J({err:'origin'},403);if(!env.KLIPY_KEY)return J({none:true});
    const q=(u.searchParams.get('q')||'').slice(0,80),pg=Math.min(40,Math.max(1,parseInt(u.searchParams.get('page')||'1',10)||1)),cid=(u.searchParams.get('cid')||'').replace(/\W/g,'').slice(0,40);
    const P=new URLSearchParams({page:pg,per_page:24,format_filter:'gif',locale:'tr',content_filter:'medium'});if(q)P.set('q',q);if(cid)P.set('customer_id',cid);
    try{const r=await fetch(`https://api.klipy.com/api/v1/${encodeURIComponent(env.KLIPY_KEY)}/gifs/${q?'search':'trending'}?${P}`,{cf:{cacheTtl:600}});if(!r.ok)return J({err:r.status},r.status===429?429:502);const j=await r.json();
      if(j&&j.result===false)return J({none:true});return J({data:j.data||{}})}catch{return J({err:'net'},502)}}
  if(u.pathname==='/key')return J({key:b64u(cat(new Uint8Array([4]),ub64(priv.x),ub64(priv.y)))});
  if(u.pathname==='/turn'){if(!okO)return J({err:'origin'},403);if(!env.TURN_KEY_ID||!env.TURN_KEY_TOKEN)return J({none:true});
    try{const r=await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`,{method:'POST',headers:{Authorization:'Bearer '+env.TURN_KEY_TOKEN,'content-type':'application/json'},body:JSON.stringify({ttl:43200})});
      const j=await r.json().catch(()=>({}));const s=Array.isArray(j.iceServers)?j.iceServers:j.iceServers?[j.iceServers]:[];
      return s.length?J({iceServers:s,ttl:43200}):J({err:'turn',st:r.status},502)}catch{return J({err:'turn'},502)}}
  if(req.method!=='POST')return J({ok:true,name:'toplanti-push'});
  if(!okO)return J({err:'origin'},403);
  let d;try{d=await req.json()}catch{return J({err:'json'},400)}
  if(!TOPIC.test(d?.topic||''))return J({err:'topic'},400);
  const kk='sub:'+d.topic;let list=[];try{list=JSON.parse(await env.SUBS.get(kk)||'[]')}catch{}
  if(u.pathname==='/sub'){if(!subOK(d.sub))return J({err:'sub'},400);
    list=list.filter(x=>x.endpoint!==d.sub.endpoint);list.push({endpoint:d.sub.endpoint,keys:{p256dh:d.sub.keys.p256dh,auth:d.sub.keys.auth},at:Date.now()});
    list=list.slice(-12);await env.SUBS.put(kk,JSON.stringify(list),{expirationTtl:90*86400});return J({ok:true,n:list.length})}
  if(u.pathname==='/unsub'){const n=list.length;list=list.filter(x=>x.endpoint!==d.endpoint);if(list.length!==n)await env.SUBS.put(kk,JSON.stringify(list),{expirationTtl:90*86400});return J({ok:true})}
  if(u.pathname==='/send')return J(await sendTopic(env,priv,d.topic,d));
  if(u.pathname==='/later'){const at=+d.at,key=str(d.key,80);if(!key||!(at>Date.now()-60e3)||at>Date.now()+40*86400e3)return J({err:'at'},400);
    const qk='q:'+Math.floor(at/60000);let q=[];try{q=JSON.parse(await env.SUBS.get(qk)||'[]')}catch{}
    q=q.filter(x=>!(x.topic===d.topic&&x.key===key));
    if(!d.cancel){if(q.length>=300)return J({err:'full'},429);q.push({topic:d.topic,key,title:str(d.title,80),message:str(d.message,300),priority:Math.min(5,Math.max(1,d.priority|0||4)),click:/^https?:\/\//.test(d.click||'')?str(d.click,500):''})}
    if(q.length)await env.SUBS.put(qk,JSON.stringify(q),{expirationTtl:Math.max(3600,Math.ceil((at-Date.now())/1000)+86400)});else await env.SUBS.delete(qk);
    return J({ok:true,n:q.length})}
  return J({err:'path'},404)}};
