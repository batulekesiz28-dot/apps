// Cloudflare veri deposuna (tools/push-relay/store.js, `wrangler dev`) bağlanan test deposu — fakefs.js ile aynı kullanım,
// ama get/list ASYNC. Sayfa Firebase girişini yine fakefs'ten alır; veriler gerçek sunucuya gider (kurallar dahil).
// Kurulum: tools/push-relay klasörünün kopyasında .dev.vars = DB_DEV=1, DB_ADMIN=testadmin, VAPID_PRIV={} → npx wrangler dev --port 8799
// Kullanım: const S=require('./cfstore.js').store(); S.set(yol,veri); await S.flush(); await S.attach(page,{uid,name}); URL'ye ?cfdb=S.ws
const FF=require('./fakefs.js');
exports.store=(ws=process.env.CFDB||'ws://127.0.0.1:8799/db',admin=process.env.CFADMIN||'testadmin')=>{
 const http=ws.replace(/^ws/,'http').replace(/\/db$/,''),pend=[],F=FF.store();
 const conv=(v,t)=>{if(v&&typeof v==='object'){if(v.__fv==='ts')return{__ts:t};if(Array.isArray(v))return v.map(x=>conv(x,t));const o={};for(const k in v)o[k]=conv(v[k],t);return o}return v};
 const post=(p,b)=>fetch(http+p,{method:'POST',headers:{'X-Admin':admin,'Content-Type':'application/json'},body:JSON.stringify(b)}).then(r=>r.json());
 const S={ws,
  set(path,data){pend.push({path,d:conv(JSON.parse(JSON.stringify(data)),Date.now())})},
  async flush(){if(pend.length)await post('/db/import',{docs:pend.splice(0)})},
  get:path=>post('/db/export',{path}),
  list:parent=>post('/db/export',{parent}),
  async attach(page,u){await F.attach(page,u);
   await page.addInitScript(([uid,em])=>{try{const c=firebase.auth().currentUser;if(c)c.getIdToken=async()=>'dev:'+uid+':'+em}catch{}},[u.uid,u.email||(u.uid+'@test')])}};
 return S};
