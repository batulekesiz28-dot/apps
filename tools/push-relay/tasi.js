#!/usr/bin/env node
/* Toplantı verilerini Firebase Firestore'dan Cloudflare veri deposuna (store.js) taşır. kur.ps1 çağırır; elle de çalışır:
     DB_ADMIN=<gizli> node tools/push-relay/tasi.js https://toplanti-push.<ad>.workers.dev [--yeni] [--dene]
   · Okuma: Firestore REST, bu bilgisayardaki firebase CLI girişiyle (proje sahibi → kurallara takılmaz; oku.js ile aynı yol).
     Giriş yoksa: npx firebase-tools login
   · Taşınanlar: toplanti (odalar: msgs/files/seen/meta; `sig` geçici arama sinyali → atlanır), toplanti_users (+friends, rooms),
     toplanti_handles, toplanti_ok, toplanti_cl, toplanti_req, toplanti_dm (msgs/files/seen). `hub` Firebase'de kalır (hub uygulaması).
   · --yeni: sadece Cloudflare'de OLMAYAN belgeleri yazar (geçişten sonra eski sürümde kalan cihazların yazdıklarını toplamak için —
     Cloudflare'de değişmiş bir belgeyi eski hâliyle ezmez). --dene: hiçbir şey yazmadan sayar.
   · Jeton ve DB_ADMIN hiçbir yere yazılmaz. */
const fs=require('fs'),path=require('path'),os=require('os');
const P='apps-f1cfd',ROOT=`projects/${P}/databases/(default)/documents`,API=process.env.TASI_API||'https://firestore.googleapis.com/v1/';/* TASI_API: deneme sunucusu */
const A=process.argv.slice(2),URL0=(A.find(x=>/^https:\/\//.test(x)||(process.env.TASI_API&&/^http:\/\/127/.test(x)))||'').replace(/\/+$/,''),ONLYNEW=A.includes('--yeni'),DRY=A.includes('--dene');
const KEY=process.env.DB_ADMIN||'';
const TOPS=['toplanti','toplanti_users','toplanti_handles','toplanti_ok','toplanti_cl','toplanti_req','toplanti_dm'];
const SKIP=new Set(['sig']);
if(!URL0||(!KEY&&!DRY)){console.error('Kullanım: DB_ADMIN=<gizli> node tasi.js https://toplanti-push.<ad>.workers.dev [--yeni] [--dene]');process.exit(2)}

let H={};
async function auth(){if(process.env.TASI_API)return;const cf=path.join(os.homedir(),'.config','configstore','firebase-tools.json');
  const rt=fs.existsSync(cf)&&JSON.parse(fs.readFileSync(cf,'utf8')).tokens?.refresh_token;if(!rt)throw new Error('firebase girişi yok — önce: npx firebase-tools login');
  const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
    body:new URLSearchParams({refresh_token:rt,client_id:'563584335869-fgrhgmd47bqnekij5i8b5pr03ho849e6.apps.googleusercontent.com',client_secret:'j9iVZfS8kkCEFUPaAeJV0sAi',grant_type:'refresh_token'})});
  const j=await r.json();if(!j.access_token)throw new Error('jeton alınamadı: '+(j.error||r.status));H={Authorization:'Bearer '+j.access_token}}
/* Firestore değeri → depo biçimi (zaman {__ts:ms}) */
const val=v=>v==null?null:'stringValue'in v?v.stringValue:'integerValue'in v?+v.integerValue:'doubleValue'in v?v.doubleValue:'booleanValue'in v?v.booleanValue
  :'timestampValue'in v?{__ts:Date.parse(v.timestampValue)}:'nullValue'in v?null:'mapValue'in v?obj(v.mapValue.fields||{}):'arrayValue'in v?(v.arrayValue.values||[]).map(val)
  :'bytesValue'in v?v.bytesValue:'referenceValue'in v?v.referenceValue:'geoPointValue'in v?v.geoPointValue:null;
const obj=f=>Object.fromEntries(Object.entries(f).map(([k,v])=>[k,val(v)]));
async function get(u,o){for(let n=0;;n++){const r=await fetch(u,o?{...o,headers:{...H,...(o.headers||{})}}:{headers:H});
    if(r.ok)return r.json();if((r.status===429||r.status>=500)&&n<5){await new Promise(x=>setTimeout(x,1500*(n+1)));continue}
    if(r.status===401&&n<1){await auth();continue}throw new Error(u.split('/documents/')[1]+' → '+r.status+' '+(await r.text()).slice(0,200))}}
/* bir koleksiyondaki belgeler (alt koleksiyonu olan “hayalet” belgeler dahil) */
async function docs(col){const out=[];let tok='';do{const j=await get(`${API}${ROOT}/${col}?pageSize=300&showMissing=true${tok?'&pageToken='+encodeURIComponent(tok):''}`);
    for(const d of j.documents||[])out.push({path:d.name.split('/documents/')[1],d:d.fields?obj(d.fields):null});tok=j.nextPageToken||''}while(tok);return out}
async function subs(doc){const j=await get(`${API}${ROOT}/${doc}:listCollectionIds`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pageSize:100})});return j.collectionIds||[]}

const BUF=[];let bufB=0,sent=0,found=0,size=0;const C={};
async function flush(){if(!BUF.length)return;const docs=BUF.splice(0);bufB=0;if(DRY)return;
  for(let n=0;;n++){try{const r=await fetch(URL0+'/db/import',{method:'POST',headers:{'Content-Type':'application/json','X-Admin':KEY},body:JSON.stringify({docs,onlyNew:ONLYNEW})});
      const j=await r.json().catch(()=>({}));if(!r.ok||!j.ok)throw new Error(r.status+' '+JSON.stringify(j).slice(0,200));sent+=j.n||0;return}
    catch(e){if(n>=4)throw new Error('Cloudflare içe aktarma: '+e.message);await new Promise(x=>setTimeout(x,2000*(n+1)))}}}
async function put(p,d){const j=JSON.stringify(d),top=p.split('/')[0],sub=p.split('/').length>2?p.split('/').at(-2):'';C[top+(sub?'/'+sub:'')]=(C[top+(sub?'/'+sub:'')]||0)+1;found++;size+=j.length;
  BUF.push({path:p,d});bufB+=j.length;if(BUF.length>=40||bufB>9e5)await flush()}/* küçük paketler: ücretsiz planda istek başına işlemci süresi kısa */
async function walk(col,depth){for(const x of await docs(col)){if(x.d)await put(x.path,x.d);
    if(depth===0)for(const s of await subs(x.path))if(!SKIP.has(s))await walk(x.path+'/'+s,depth+1)}
  process.stdout.write(`\r${found} belge okundu, ${(size/1048576).toFixed(1)} MB…   `)}

(async()=>{await auth();console.log((DRY?'DENEME — yazılmayacak. ':'')+(ONLYNEW?'Sadece eksik belgeler. ':'')+'Firestore okunuyor…');
  for(const t of TOPS)await walk(t,0);await flush();
  console.log(`\n\nOkunan: ${found} belge (${(size/1048576).toFixed(1)} MB)${DRY?'':`, Cloudflare'e yazılan: ${sent}`}`);
  for(const [k,v] of Object.entries(C).sort())console.log('  '+k.padEnd(28)+v);
  if(!DRY){const s=await (await fetch(URL0+'/db/stats')).json().catch(()=>null);if(s)console.log(`Cloudflare deposunda şimdi ${s.docs} belge (dosya parçaları ayrı).`)}})()
.catch(e=>{console.error('\nHATA: '+e.message);process.exit(1)});
