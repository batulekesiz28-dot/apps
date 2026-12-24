/* Toplantı veri deposu — Cloudflare Durable Object (SQLite, ücretsiz katman). Firebase Firestore'un yerine (2026-12-10, kullanıcı:
   “bütün uygulamayı Cloudflare'e taşı”: bedava, daha hızlı mesaj, daha çok kota).
   · İstemci apps/toplanti/cfs.js — Firestore compat API'sinin uygulamanın kullandığı alt kümesi (fakefs.js ile aynı yüzey).
   · Bağlantı: GET /db (WebSocket) → TEK ana nesne `Store('main')` (bütün belgeler; tek iş parçacığı → yazmalar sıralı ve atomik).
     Dosya parçaları (…/files/<id>_<i>, 1 MB'a kadar) oda/çift başına ayrı nesnede (`Store('f:<oda>')`) — ana nesnenin 1 GB sınırı dolmasın.
   · Protokol (JSON): {op:'hi',tok} kimlik (Firebase ID jetonu; misafirde boş) · {i,op:'get',path} · {i,op:'query',q} · {i,op:'write',ws,pre}
     · {i,op:'listen',lid,q} → {i,r} ve sonra {op:'snap',lid,r} · {op:'unlisten',lid}. Cevap {i,r} ya da {i,err:'permission-denied'|'not-found'|'aborted'|…}.
     q = {kind:'doc'|'q', path, ob, dir, lim}. Değerler: zaman {__ts:ms}, sunucu zamanı/silme işareti {__fv:'ts'|'del'}.
   · Uyku (hibernation): boşta nesne bellekten çıkar, dinleyiciler unutulur → uyanınca bütün bağlantılara {op:'resub'} → istemci yeniden dinler.
   · Kurallar: docs/firestore.rules'un birebir karşılığı (aşağıda `allow`). Kural değişirse İKİSİNİ de değiştir.
   · Kota (ücretsiz): istek 100 bin/gün (gelen WebSocket mesajı 1/20 sayılır), satır yazma 100 bin/gün, okuma 5 milyon/gün, 5 GB. Aşılırsa
     o gün hata verir, PARA ÇEKİLMEZ. */
const ADMIN='dRjhSBDffhR8NsPgEnqcB2NVtL83',PROJECT='apps-f1cfd';
const TS='__ts',FV='__fv';
const isTs=v=>!!v&&typeof v==='object'&&!Array.isArray(v)&&typeof v[TS]==='number'&&Object.keys(v).length===1;
const isMap=v=>!!v&&typeof v==='object'&&!Array.isArray(v)&&!isTs(v);
const isStr=v=>typeof v==='string',isInt=v=>Number.isInteger(v),isBool=v=>typeof v==='boolean';
const keys=o=>isMap(o)?Object.keys(o):[];
const only=(o,a)=>keys(o).every(k=>a.includes(k)),all=(o,a)=>a.every(k=>isMap(o)&&k in o);
const has=(o,k)=>isMap(o)&&k in o;
const rx=(s,r)=>isStr(s)&&new RegExp('^(?:'+r+')$','u').test(s);
const clone=o=>o===undefined?undefined:JSON.parse(JSON.stringify(o));
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
/* Firestore'un “string.size()” UTF-16 uzunluğu değil karakter (UTF-8 kod noktası) sayar */
const sz=s=>isStr(s)?[...s].length:isMap(s)?Object.keys(s).length:Array.isArray(s)?s.length:-1;
function affected(a,b){const k=new Set([...keys(a),...keys(b)]);return[...k].filter(x=>!eq(a?.[x],b?.[x]))}

/* ── Firebase ID jetonu (RS256) doğrulama: Google'ın açık anahtarları, önbellekte ── */
let JWK=null,JWKT=0;
async function jwks(){if(JWK&&Date.now()-JWKT<3600e3)return JWK;const r=await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
  const j=await r.json();JWK=new Map(j.keys.map(k=>[k.kid,k]));JWKT=Date.now();return JWK}
const ub64=s=>{s=String(s).replace(/-/g,'+').replace(/_/g,'/');s+='='.repeat((4-s.length%4)%4);return Uint8Array.from(atob(s),c=>c.charCodeAt(0))};
export async function verify(tok){try{const [h,p,s]=String(tok).split('.');const H=JSON.parse(new TextDecoder().decode(ub64(h))),P=JSON.parse(new TextDecoder().decode(ub64(p)));
    if(H.alg!=='RS256')return null;const now=Date.now()/1000;
    if(P.aud!==PROJECT||P.iss!=='https://securetoken.google.com/'+PROJECT||!(P.exp>now)||!(P.iat<now+300)||!P.sub)return null;
    const k=(await jwks()).get(H.kid);if(!k)return null;
    const key=await crypto.subtle.importKey('jwk',k,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
    const ok=await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,ub64(s),new TextEncoder().encode(h+'.'+p));
    return ok?{uid:P.sub,email:P.email||'',ev:!!P.email_verified,exp:P.exp*1000}:null}catch{return null}}

/* ── kurallar (docs/firestore.rules) ──
   ctx: {auth:{uid,email}|null, now, before (eski belge|null), after (yeni belge|null), get(path) eski durum, getAfter(path) yazmalardan sonra}
   op: get | list | create | update | delete */
export function allow(op,path,c){const P=path.split('/'),A=c.auth,signed=!!A,uid=A?.uid,d=c.after,res=c.before;
  const admin=()=>signed&&uid===ADMIN;
  const okd=()=>signed&&(admin()||!!c.get('toplanti_ok/'+uid));
  const clOK=()=>signed&&(admin()||!!c.get('toplanti_cl/'+uid));
  const now=v=>isTs(v)&&v[TS]===c.now;
  const whoOK=u=>isStr(u)&&(rx(u,'[a-z0-9]{12,32}')||(signed&&u===uid));
  const fileOK=f=>isMap(f)&&only(f,['nm','sz','ty','w','h','th','id','np'])&&all(f,['nm','sz','ty','id','np'])
    &&isStr(f.nm)&&sz(f.nm)>0&&sz(f.nm)<=200&&isInt(f.sz)&&f.sz>=0&&f.sz<=26214400&&isStr(f.ty)&&sz(f.ty)<=100
    &&(!has(f,'w')||(isInt(f.w)&&f.w>=0&&f.w<=20000))&&(!has(f,'h')||(isInt(f.h)&&f.h>=0&&f.h<=20000))
    &&(!has(f,'th')||(isStr(f.th)&&sz(f.th)<=61440&&(f.th===''||/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(f.th))))
    &&rx(f.id,'[a-z0-9]{12,32}')&&isInt(f.np)&&f.np>=1&&f.np<=40;
  const gameOK=g=>isMap(g)&&only(g,['t','p','n','b','x','w','sc','m'])&&['xox','c4','tkm','nim','dab'].includes(g.t)
    &&Array.isArray(g.p)&&g.p.length===2&&Array.isArray(g.n)&&g.n.length===2&&isStr(g.b)&&sz(g.b)<=64&&isInt(g.x)&&g.x>=0&&g.x<=1
    &&(!has(g,'w')||(isStr(g.w)&&sz(g.w)<=40))&&(!has(g,'sc')||(isMap(g.sc)&&sz(g.sc)<=12))&&(!has(g,'m')||(isMap(g.m)&&sz(g.m)<=2));
  const msgOK=id=>rx(id,'[a-z0-9]{12,32}')&&only(d,['u','n','t','at','re','rp','k','c','f','g'])&&all(d,['u','n','t','at','re'])
    &&isStr(d.n)&&sz(d.n)<=40&&isStr(d.t)&&sz(d.t)>0&&sz(d.t)<=4000&&now(d.at)&&isMap(d.re)&&sz(d.re)===0
    &&(!has(d,'rp')||(isMap(d.rp)&&only(d.rp,['i','n','t'])&&isStr(d.rp.i)&&sz(d.rp.i)<=32&&isStr(d.rp.n)&&sz(d.rp.n)<=40&&isStr(d.rp.t)&&sz(d.rp.t)<=300))
    &&(!has(d,'k')||(['call','inv','live'].includes(d.k)&&rx(d.c,'[A-Z0-9]{6}'))||(d.k==='game'&&has(d,'g')&&gameOK(d.g)&&!has(d,'c')))
    &&(!has(d,'g')||d.k==='game')&&(!has(d,'c')||has(d,'k'))&&(!has(d,'f')||fileOK(d.f));
  const partOK=pid=>rx(pid,'[a-z0-9]{12,32}_[0-9]{1,2}')&&only(d,['d'])&&isStr(d.d)&&d.d.length>0&&d.d.length<=1000000;
  const gameUp=()=>(res?.k??'')==='game'&&affected(d,res).every(k=>k==='g')&&gameOK(d.g)&&d.g.t===res.g?.t;
  const delOK=()=>d.x===true&&only(d,['u','n','t','at','re','x'])&&d.u===res.u&&d.n===res.n&&eq(d.at,res.at)&&d.t===''&&isMap(d.re)&&sz(d.re)===0;
  const reOnly=()=>affected(d,res).every(k=>k==='re')&&isMap(d.re)&&sz(d.re)<=60;
  const seenOK=()=>only(d,['n','at','ty'])&&isStr(d.n)&&sz(d.n)<=40&&(!has(d,'at')||isTs(d.at))&&(!has(d,'ty')||isTs(d.ty));
  const W=op==='create'||op==='update';
  /* hub: sadece site sahibi (e-posta doğrulanmış) */
  if(P[0]==='hub')return signed&&A.email==='batulekesiz28@gmail.com'&&A.ev;
  if(P[0]==='toplanti'&&P.length===4){const room=P[1],sub=P[2],id=P[3];
    const roomOK=rx(room,'[A-Z0-9]{6}')&&(room!=='SIKAYT'||okd())&&(room!=='CLAUDE'||clOK());
    const selfOK=u=>(room!=='SIKAYT'&&room!=='CLAUDE')||u===uid;
    const clMsg=()=>room!=='CLAUDE'||(isStr(d.t)&&/^(🐞|💡) [\s\S]{8,}$/u.test(d.t)&&!has(d,'k')&&!has(d,'g'));
    if(!roomOK)return false;
    if(sub==='msgs'){if(op==='get'||op==='list')return true;if(op==='create')return msgOK(id)&&whoOK(d.u)&&selfOK(d.u)&&clMsg();
      if(op==='update')return reOnly()||gameUp()||(delOK()&&whoOK(res.u));return false}
    if(sub==='files')return op==='get'||(op==='create'&&partOK(id));
    if(sub==='seen'){if(op==='get'||op==='list')return true;return W&&whoOK(id)&&selfOK(id)&&seenOK()}
    if(sub==='sig'){if(op==='get'||op==='list'||op==='delete')return true;
      return op==='create'&&rx(id,'[a-z0-9]{8,40}')&&only(d,['f','to','z','at'])&&rx(d.f,'[a-z0-9]{4,32}')&&isStr(d.to)&&sz(d.to)<=32&&isStr(d.z)&&d.z.length>0&&d.z.length<=120000&&now(d.at)}
    if(sub==='meta'){if(op==='get')return true;if(!W)return false;
      if(id==='info'&&(room!=='CLAUDE'||admin())&&only(d,['n','at'])&&isStr(d.n)&&sz(d.n)<=60&&now(d.at))return true;
      return room==='CLAUDE'&&id==='ctl'&&admin()&&only(d,['dur','bekle','iptal','tekrar','at'])&&now(d.at)&&(!has(d,'dur')||isTs(d.dur))&&(!has(d,'bekle')||isBool(d.bekle))
        &&(!has(d,'iptal')||(isMap(d.iptal)&&sz(d.iptal)<=400))&&(!has(d,'tekrar')||(isMap(d.tekrar)&&sz(d.tekrar)<=400))}
    return false}
  if(P[0]==='toplanti_users'){const u=P[1];
    if(P.length===2){if(op==='get')return signed;if(!W)return false;
      return signed&&uid===u&&okd()&&only(d,['n','h','ph','on','at','st','cl','nt','gm','ga','gx','aw','hd','nc','bd','sm'])
        &&isStr(d.n)&&sz(d.n)>0&&sz(d.n)<=40&&rx(d.h,'[a-z0-9_.]{3,20}')&&c.getAfter('toplanti_handles/'+d.h)?.u===u
        &&(!has(d,'ph')||(isStr(d.ph)&&d.ph.length<=150000&&(d.ph===''||/^(data:image\/(jpeg|png|webp);base64,|https:\/\/)[^\s"<>]*$/.test(d.ph))))
        &&(!has(d,'on')||isTs(d.on))&&(!has(d,'at')||isTs(d.at))&&(!has(d,'st')||['','busy','dnd'].includes(d.st))&&(!has(d,'cl')||isTs(d.cl))
        &&(!has(d,'nt')||rx(d.nt,'tp[a-z0-9]{18,40}'))&&(!has(d,'gm')||(isStr(d.gm)&&sz(d.gm)<=60))&&(!has(d,'ga')||isTs(d.ga))
        &&(!has(d,'gx')||(isTs(d.gx)&&d.gx[TS]<c.now+5*3600e3))&&(!has(d,'aw')||isBool(d.aw))
        &&(!has(d,'hd')||(isStr(d.hd)&&d.hd.toLowerCase()===d.h))
        &&(!has(d,'nc')||(isStr(d.nc)&&(d.nc===''||/^#[0-9a-f]{6}$/.test(d.nc))))
        &&(!has(d,'bd')||(isStr(d.bd)&&(d.bd===''||/^(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/.test(d.bd))))
        &&(!has(d,'sm')||rx(d.sm,'[0-9]{17}'))}
    if(P.length===4&&P[2]==='friends'){const f=P[3],fOK=()=>only(d,['s','at'])&&now(d.at);
      if(op==='get')return signed&&(uid===u||uid===f);if(op==='list')return signed&&uid===u;
      if(op==='delete')return signed&&(uid===u||uid===f);
      if(W&&signed&&uid===u&&f!==u&&fOK()&&okd()&&(d.s==='out'||(d.s==='ok'&&res!=null&&['in','ok'].includes(res.s))))return true;
      if(op==='create'&&signed&&uid===f&&f!==u&&fOK()&&okd()&&d.s==='in'&&!!c.get('toplanti_users/'+u))return true;
      if(op==='update'&&signed&&uid===f&&fOK()&&((res.s==='out'&&d.s==='ok')||(res.s==='in'&&d.s==='in')))return true;
      return false}
    if(P.length===4&&P[2]==='rooms'){const code=P[3];if(op==='get'||op==='list'||op==='delete')return signed&&uid===u;
      return W&&signed&&uid===u&&okd()&&rx(code,'[A-Z0-9]{6}')&&only(d,['at'])&&now(d.at)}
    /* ileri tarihli mesaj (2026-12-24): sadece sahibi görür ve yazar; zamanı gelince Store.alarm gönderir (gönderirken mesaj kuralları yeniden denetlenir) */
    if(P.length===4&&P[2]==='later'){const id=P[3];if(op==='get'||op==='list'||op==='delete')return signed&&uid===u;
      return W&&signed&&uid===u&&okd()&&rx(id,'[a-z0-9]{12,32}')&&only(d,['k','at','d','p'])&&all(d,['k','at','d','p'])&&isTs(d.at)&&d.at[TS]>c.now-60e3&&d.at[TS]<c.now+62*864e5
        &&(rx(d.k,'[A-Z0-9]{6}')||(rx(d.k,'dm:[A-Za-z0-9]{20,40}_[A-Za-z0-9]{20,40}')&&d.k.slice(3).split('_').includes(uid)))
        &&isMap(d.d)&&d.d.u===uid&&!has(d.d,'at')&&JSON.stringify(d.d).length<=30000
        &&Array.isArray(d.p)&&d.p.length<=30&&d.p.every(p=>only(p,['o','t','m','c'])&&rx(p.o,'tp[a-z0-9]{18,40}')&&isStr(p.t)&&sz(p.t)<=80&&isStr(p.m)&&sz(p.m)<=300&&isStr(p.c)&&sz(p.c)<=300)}
    return false}
  if(P[0]==='toplanti_handles'&&P.length===2){const h=P[1];if(op==='get')return signed;
    if(op==='create')return okd()&&rx(h,'[a-z0-9_.]{3,20}')&&only(d,['u'])&&d.u===uid;if(op==='delete')return signed&&res?.u===uid;return false}
  if((P[0]==='toplanti_cl'||P[0]==='toplanti_ok')&&P.length===2){const u=P[1];if(op==='get')return signed&&(uid===u||admin());
    if(op==='list'||op==='delete')return admin();return W&&admin()&&only(d,['n','at'])&&isStr(d.n)&&sz(d.n)<=60&&now(d.at)}
  if(P[0]==='toplanti_req'&&P.length===2){const u=P[1];if(op==='get')return signed&&(uid===u||admin());if(op==='list'||op==='delete')return admin();
    if(op==='create')return signed&&uid===u&&only(d,['n','e','ph','at'])&&isStr(d.n)&&sz(d.n)>0&&sz(d.n)<=60&&d.e===A.email
      &&isStr(d.ph)&&d.ph.length<=600&&(d.ph===''||/^https:\/\/[^\s"<>]*$/.test(d.ph))&&now(d.at);
    if(op==='update')return admin()&&affected(d,res).every(k=>k==='s')&&d.s==='no';return false}
  if(P[0]==='toplanti_dm'&&P.length===4){const pair=P[1],sub=P[2],id=P[3],pp=pair.split('_');
    const inPair=signed&&pp.length===2&&pp[0]<pp[1]&&pp.includes(uid);if(!inPair)return false;
    const other=pp[0]===uid?pp[1]:pp[0],friends=()=>c.get('toplanti_users/'+uid+'/friends/'+other)?.s==='ok';
    if(sub==='msgs'){if(op==='get'||op==='list')return true;if(op==='create')return okd()&&msgOK(id)&&d.u===uid&&friends();
      if(op==='update')return reOnly()||gameUp()||(delOK()&&res.u===uid);return false}
    if(sub==='files')return op==='get'||(op==='create'&&okd()&&partOK(id)&&friends());
    if(sub==='seen'){if(op==='get'||op==='list')return true;return W&&id===uid&&seenOK()}
    return false}
  return false}

/* ── yardımcılar: sunucu zamanı / silme işaretini çöz, birleştir, noktalı yol ── */
function resolve(v,now){if(v&&typeof v==='object'){if(v[FV]==='ts')return{[TS]:now};if(Array.isArray(v))return v.map(x=>resolve(x,now));const o={};for(const k in v){const r=resolve(v[k],now);if(!(r&&r[FV]==='del'))o[k]=r}return o}return v}
const isDel=v=>v&&typeof v==='object'&&v[FV]==='del';
function setPath(o,parts,v){let c=o;for(let i=0;i<parts.length-1;i++){if(!isMap(c[parts[i]]))c[parts[i]]={};c=c[parts[i]]}const k=parts.at(-1);if(isDel(v))delete c[k];else c[k]=v}
function merge(a,b){for(const k in b){const v=b[k];if(isDel(v)){delete a[k];continue}if(isMap(v)&&isMap(a[k]))merge(a[k],v);else a[k]=v}return a}
const parentOf=p=>p.split('/').slice(0,-1).join('/');
const PATH=/^[A-Za-z0-9_.\-~]{1,120}(\/[A-Za-z0-9_.\-~]{1,120})*$/;
const okPath=(p,doc)=>isStr(p)&&p.length<=400&&PATH.test(p)&&(p.split('/').length%2===(doc?0:1));
const isFile=p=>{const s=p.split('/');return s.length===4&&s[2]==='files'&&(s[0]==='toplanti'||s[0]==='toplanti_dm')};
const LATER=/^toplanti_users\/([^/]+)\/later\/([^/]+)$/;
const OB=/^[A-Za-z0-9_]{1,40}$/;
/* sıralama değeri: zaman ise ms */
const ov=v=>isTs(v)?v[TS]:v;
function cmpv(a,b){a=ov(a);b=ov(b);const ta=typeof a,tb=typeof b;if(ta!==tb)return ta<tb?-1:1;return a<b?-1:a>b?1:0}

/* ── nesne ── */
export class Store{
  constructor(ctx,env){this.ctx=ctx;this.env=env;this.sql=ctx.storage.sql;this.S=new Map();/* ws → {auth} */this.L=new Map();/* "ws#lid" → listener */
    this.QC=new Map();/* sorgu önbelleği: anahtar → {q,rows:[{id,d}]|null, n} */this.clock=0;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS docs(path TEXT PRIMARY KEY, parent TEXT NOT NULL, data TEXT NOT NULL) WITHOUT ROWID`);
    this.sql.exec(`CREATE INDEX IF NOT EXISTS docs_at ON docs(parent, COALESCE(json_extract(data,'$.at.__ts'),json_extract(data,'$.at')))`);
    this.sql.exec('CREATE TABLE IF NOT EXISTS later(path TEXT PRIMARY KEY, at INTEGER NOT NULL) WITHOUT ROWID'); /* zamanlı mesajlar: alarm için küçük dizin */
    /* uykudan uyandık: bağlı istemciler dinlemelerini yeniden kursun */
    for(const ws of ctx.getWebSockets()){const a=ws.deserializeAttachment();this.S.set(ws,{auth:a?.auth||null});try{ws.send('{"op":"resub"}')}catch{}}}
  now(){const t=Date.now();this.clock=t>this.clock?t:this.clock+1;return this.clock}
  row(path){const r=this.sql.exec('SELECT data FROM docs WHERE path=?',path).toArray()[0];return r?JSON.parse(r.data):null}
  /* satırlar {id, j: belgenin JSON metni (SQL'den olduğu gibi — yeniden çözüp yazmak yok: ücretsiz planda işlemci süresi az), k: sıralama değeri} */
  runQ(q){if(q.kind==='doc'){const r=this.sql.exec('SELECT data FROM docs WHERE path=?',q.path).toArray()[0];return r?{id:q.path.split('/').pop(),j:r.data}:null}
    const lim=Math.min(2000,Math.max(1,q.lim|0||2000));let rows;
    if(q.ob){const e=`COALESCE(json_extract(data,'$.${q.ob}.__ts'),json_extract(data,'$.${q.ob}'))`;
      rows=this.sql.exec(`SELECT path,data,${e} AS k FROM docs WHERE parent=? AND ${e} IS NOT NULL ORDER BY ${e} ${q.dir==='desc'?'DESC':'ASC'}, path ${q.dir==='desc'?'DESC':'ASC'} LIMIT ?`,q.path,lim).toArray()}
    else rows=this.sql.exec('SELECT path,data FROM docs WHERE parent=? ORDER BY path LIMIT ?',q.path,lim).toArray();
    return rows.map(r=>({id:r.path.split('/').pop(),j:r.data,k:r.k}))}
  raw(rows){return rows===null?'null':Array.isArray(rows)?'['+rows.map(x=>'{"id":'+JSON.stringify(x.id)+',"d":'+x.j+'}').join(',')+']':'{"id":'+JSON.stringify(rows.id)+',"d":'+rows.j+'}'}
  qget(q){const k=JSON.stringify(q);let e=this.QC.get(k);if(!e){e={q,rows:this.runQ(q)};this.QC.set(k,e)}return e}
  qtouch(path,doc,dj){const par=parentOf(path),id=path.split('/').pop();
    for(const e of this.QC.values()){const q=e.q;
      if(q.kind==='doc'){if(q.path===path)e.rows=doc?{id,j:dj}:null;continue}
      if(q.path!==par)continue;const lim=Math.min(2000,q.lim||2000),full=e.rows.length>=lim,i=e.rows.findIndex(x=>x.id===id);
      if(i>=0)e.rows.splice(i,1);
      if(doc&&(!q.ob||(doc[q.ob]!==undefined&&doc[q.ob]!==null))){const it={id,j:dj,k:q.ob?ov(doc[q.ob]):undefined},sg=q.dir==='desc'?-1:1;
        const c=(a,b)=>q.ob?(cmpv(a.k,b.k)||cmpv(a.id,b.id))*sg:cmpv(a.id,b.id)*sg;
        let j=e.rows.findIndex(x=>c(it,x)<0);if(j<0)j=e.rows.length;if(j<lim||!full)e.rows.splice(j,0,it);if(e.rows.length>lim)e.rows.length=lim}
      /* sınırlı liste doluyken biri çıktıysa yerine geleni bilmiyoruz → yeniden oku */
      if(full&&e.rows.length<lim)e.rows=this.runQ(q)}}
  /* dosya parçaları: oda/çift başına ayrı nesne */
  fstub(path){const s=path.split('/');return this.env.DB.get(this.env.DB.idFromName('f:'+s[0]+'/'+s[1]))}
  /* dosya parçası: metin olarak (çözmeden) ya da null */
  async fget(path){const r=await this.fstub(path).fetch('https://f/get',{method:'POST',body:JSON.stringify({path})});return r.status===200?await r.text():null}
  ctxFor(auth,now,over){return{auth,now,get:p=>this.row(p),getAfter:p=>over.has(p)?over.get(p):this.row(p)}}
  /* yazma: önce hepsi denetlenir (kurallar + koşullar), sonra hepsi birden uygulanır */
  async write(auth,ws,pre){if(!Array.isArray(ws)||!ws.length||ws.length>500)return{err:'invalid-argument'};
    for(const w of ws)if(!w||!okPath(w.path,true)||!['set','update','delete'].includes(w.t))return{err:'invalid-argument'};
    /* 1) bekleyen her şey (dosya nesnesine sorma) ÖNCE: sonrası eşzamanlı → başka yazma araya giremez (koşullu işlemler güvenli) */
    const fb=new Map();for(const w of ws)if(isFile(w.path)&&!fb.has(w.path))fb.set(w.path,w.t==='set'&&await this.fget(w.path)!==null?{d:''}:null);
    if(pre)for(const p in pre){if(JSON.stringify(this.row(p))!==pre[p])return{err:'aborted'}}
    const now=this.now(),over=new Map(),plan=[];
    for(const w of ws){const before=over.has(w.path)?over.get(w.path):isFile(w.path)?fb.get(w.path):this.row(w.path);let after;
      if(w.t==='delete')after=null;
      else if(w.t==='update'){if(!before||!isMap(w.data))return{err:'not-found'};after=clone(before);for(const k in w.data){const r=w.data[k];setPath(after,k.split('.'),isDel(r)?r:resolve(r,now))}}
      else{if(!isMap(w.data))return{err:'invalid-argument'};const v=resolve(clone(w.data),now);
        after=w.merge&&before?merge(clone(before),(()=>{const r={};for(const k in w.data)r[k]=isDel(w.data[k])?w.data[k]:resolve(w.data[k],now);return r})()):v}
      if(after&&JSON.stringify(after).length>1048000)return{err:'invalid-argument'};
      over.set(w.path,after);plan.push({w,before,after})}
    const C=this.ctxFor(auth,now,over);
    for(const x of plan){const op=x.w.t==='delete'?'delete':x.before?'update':'create';
      if(!allow(op,x.w.path,{...C,before:x.before,after:x.after}))return{err:'permission-denied'}}
    const files=[],paths=[];
    for(const x of plan){const p=x.w.path;if(isFile(p)){if(x.after)files.push(x);continue}
      const dj=x.after?JSON.stringify(x.after):null;
      if(x.after)this.sql.exec('INSERT INTO docs(path,parent,data) VALUES(?,?,?) ON CONFLICT(path) DO UPDATE SET data=excluded.data',p,parentOf(p),dj);
      else this.sql.exec('DELETE FROM docs WHERE path=?',p);
      this.qtouch(p,x.after,dj);paths.push(p)}
    if(paths.length)this.push(paths);
    let la=0;for(const x of plan)if(LATER.test(x.w.path)){la=1;if(x.after)this.sql.exec('INSERT OR REPLACE INTO later(path,at) VALUES(?,?)',x.w.path,x.after.at[TS]);else this.sql.exec('DELETE FROM later WHERE path=?',x.w.path)}
    if(la)await this.arm();
    for(const x of files){const r=await this.fstub(x.w.path).fetch('https://f/put',{method:'POST',body:JSON.stringify({path:x.w.path,d:x.after})});if(r.status!==200)return{err:r.status===409?'permission-denied':'unavailable'}}
    return{ok:1}}
  /* ── ileri tarihli mesajlar: tek alarm, en yakın zamana kurulur (dakikada bir uyandırma YOK: her uyanış herkesi yeniden dinletirdi) ── */
  async arm(){const at=this.sql.exec('SELECT MIN(at) AS at FROM later').toArray()[0]?.at;if(at)await this.ctx.storage.setAlarm(Math.max(Date.now()+200,at));else await this.ctx.storage.deleteAlarm()}
  async alarm(){const push=[];
    for(const {path} of this.sql.exec('SELECT path FROM later WHERE at<=? ORDER BY at LIMIT 50',Date.now()+500).toArray()){
      this.sql.exec('DELETE FROM later WHERE path=?',path); /* bir kez denenir; olmazsa belge kalır, sahibinin uygulaması nedenini gösterir */
      const x=this.row(path),m=LATER.exec(path);if(!x||!m)continue;
      const to=(x.k.startsWith('dm:')?'toplanti_dm/'+x.k.slice(3):'toplanti/'+x.k)+'/msgs/'+m[2],auth={uid:m[1],email:'',ev:false};
      try{const had=this.row(to),r=had?{ok:1}:await this.write(auth,[{t:'set',path:to,data:{...x.d,at:{[FV]:'ts'}}}]);if(r.err){console.log('zamanlı mesaj',r.err);continue}
        await this.write(auth,[{t:'delete',path}]);if(!had)push.push(...x.p)}catch(e){console.log('zamanlı mesaj',String(e))}}
    await this.arm();
    if(Store.notify)for(const p of push)try{await Store.notify(this.env,p.o,{title:p.t,message:p.m,priority:4,click:p.c})}catch{}}
  /* değişen yolları dinleyenlere gönder — sadece DEĞİŞEN belgeler (büyük küçük resimli mesajlar her seferinde yeniden gitmesin):
     {op:'snap',lid,ids:[sıralı kimlikler],ch:{id:belge}} · belge dinlemesinde {op:'snap',lid,d} */
  push(paths){const pars=new Set(paths.map(parentOf)),ps=new Set(paths);
    for(const [key,l] of this.L){const q=l.q;if(!(q.kind==='doc'?ps.has(q.path):pars.has(q.path)))continue;
      const msg=this.diff(l,this.qget(q).rows);if(!msg)continue;try{l.ws.send(`{"op":"snap","lid":${l.lid},${msg}}`)}catch{this.L.delete(key)}}}
  diff(l,r){if(l.q.kind==='doc'){const j=r?r.j:'null';if(j===l.last)return null;l.last=j;return '"d":'+j}
    const m=new Map(),ch=[];let same=r.length===l.m.size;
    for(const x of r){const j=x.j;m.set(x.id,j);if(l.m.get(x.id)!==j){ch.push(JSON.stringify(x.id)+':'+j);same=false}}
    const ids=JSON.stringify(r.map(x=>x.id));if(same&&ids===l.ids)return null;l.m=m;l.ids=ids;return `"ids":${ids},"ch":{${ch.join(',')}}`}
  /* ── HTTP: WebSocket kabulü, dosya nesnesi, içe aktarma ── */
  async fetch(req){const u=new URL(req.url);
    if(u.pathname==='/get'||u.pathname==='/put'){/* dosya nesnesi */this.sql.exec('CREATE TABLE IF NOT EXISTS files(path TEXT PRIMARY KEY, data TEXT NOT NULL) WITHOUT ROWID');
      const b=await req.json();if(u.pathname==='/get'){const r=this.sql.exec('SELECT data FROM files WHERE path=?',b.path).toArray()[0];return new Response(r?r.data:'null',{status:r?200:404})}
      const ex=this.sql.exec('SELECT 1 FROM files WHERE path=?',b.path).toArray().length;if(ex&&!b.force)return new Response('exists',{status:409});
      this.sql.exec('INSERT OR REPLACE INTO files(path,data) VALUES(?,?)',b.path,JSON.stringify(b.d));return new Response('ok')}
    if(u.pathname==='/import'){/* tools/push-relay/tasi.js: Firebase'den taşınan belgeler (kurallar atlanır; anahtar worker'da denetlendi) */
      /* onlyNew: var olanı EZME (geçiş sonrası eski sürümdeki cihazların yazdıklarını toplarken) */
      const b=await req.json(),nw=!!b.onlyNew;let n=0;for(const x of b.docs||[]){if(!okPath(x.path,true)||!isMap(x.d))continue;
        if(isFile(x.path)){const r=await this.fstub(x.path).fetch('https://f/put',{method:'POST',body:JSON.stringify({path:x.path,d:x.d,force:nw?0:1})});if(r.status===200)n++;continue}
        const c=this.sql.exec(`INSERT OR ${nw?'IGNORE':'REPLACE'} INTO docs(path,parent,data) VALUES(?,?,?)`,x.path,parentOf(x.path),JSON.stringify(x.d));n+=c.rowsWritten?1:0}
      this.QC.clear();for(const ws of this.ctx.getWebSockets())try{ws.send('{"op":"resub"}')}catch{}
      return new Response(JSON.stringify({ok:true,n}))}
    if(u.pathname==='/export'){/* yönetici okuması (taşıma doğrulaması, testler): {path} belge ya da {parent} liste */const b=await req.json();
      if(b.path)return new Response(isFile(b.path)?(await this.fget(b.path))??'null':JSON.stringify(this.row(b.path)));
      return new Response(JSON.stringify(this.sql.exec('SELECT path,data FROM docs WHERE parent=? ORDER BY path LIMIT 5000',String(b.parent||'')).toArray().map(r=>({id:r.path.split('/').pop(),d:JSON.parse(r.data)}))))}
    if(u.pathname==='/stats'){const n=this.sql.exec('SELECT COUNT(*) AS n FROM docs').toArray()[0]?.n;return new Response(JSON.stringify({docs:n,ws:this.ctx.getWebSockets().length,size:this.ctx.storage.sql.databaseSize}))}
    if(req.headers.get('Upgrade')!=='websocket')return new Response('ws',{status:426});
    const pair=new WebSocketPair();this.ctx.acceptWebSocket(pair[1]);this.S.set(pair[1],{auth:null});pair[1].serializeAttachment({auth:null});
    return new Response(null,{status:101,webSocket:pair[0]})}
  async webSocketMessage(ws,msg){let m;try{m=JSON.parse(msg)}catch{return}
    let s=this.S.get(ws);if(!s){s={auth:ws.deserializeAttachment()?.auth||null};this.S.set(ws,s)}
    if(s.auth&&s.auth.exp<Date.now())s.auth=null;
    const reply=o=>{try{ws.send(JSON.stringify({i:m.i,...o}))}catch{}};
    try{switch(m.op){
      case 'hi':{/* DB_DEV=1 sadece yerel denemede (.dev.vars): 'dev:<uid>:<eposta>' jetonu */const dv=this.env.DB_DEV==='1'&&/^dev:/.test(m.tok||'')?m.tok.split(':'):null;
        const a=dv?{uid:dv[1],email:dv[2]||'',ev:true,exp:Date.now()+3600e3}:m.tok?await verify(m.tok):null;s.auth=a;ws.serializeAttachment({auth:a});reply({r:{uid:a?.uid||null}});break}
      case 'get':{if(!okPath(m.path,true))return reply({err:'invalid-argument'});
        if(!allow('get',m.path,{...this.ctxFor(s.auth,Date.now(),new Map()),before:null,after:null}))return reply({err:'permission-denied'});
        const j=isFile(m.path)?await this.fget(m.path):(this.sql.exec('SELECT data FROM docs WHERE path=?',m.path).toArray()[0]?.data??null);
        try{ws.send('{"i":'+(m.i|0)+',"r":'+this.raw(j===null?null:{id:m.path.split('/').pop(),j})+'}')}catch{}break}
      case 'query':case 'listen':{const q=m.q;if(!q||!(q.kind==='doc'?okPath(q.path,true):okPath(q.path,false))||(q.ob&&!OB.test(q.ob)))return reply({err:'invalid-argument'});
        if(q.kind!=='doc'&&isFile(q.path+'/x'))return reply({err:'permission-denied'});
        const op=q.kind==='doc'?'get':'list',probe=q.kind==='doc'?q.path:q.path+'/__probe__';
        if(!allow(op,probe,{...this.ctxFor(s.auth,Date.now(),new Map()),before:null,after:null}))return reply({err:'permission-denied'});
        const qq={kind:q.kind==='doc'?'doc':'q',path:q.path,ob:q.ob||undefined,dir:q.dir==='desc'?'desc':undefined,lim:q.lim?Math.min(2000,q.lim|0):undefined};
        const r=this.qget(qq).rows;
        if(m.op==='listen'){const key=this.keyOf(ws)+'#'+(m.lid|0),l={ws,lid:m.lid|0,q:qq,m:new Map(),ids:'',last:''};this.diff(l,r);this.L.set(key,l);
          if(this.QC.size>400)this.gcQ()}
        try{ws.send('{"i":'+(m.i|0)+',"r":'+this.raw(r)+'}')}catch{}break}
      case 'unlisten':this.L.delete(this.keyOf(ws)+'#'+(m.lid|0));break;
      case 'write':reply(await this.write(s.auth,m.ws,m.pre));break;
      case 'ping':reply({r:Date.now()});break}}
    catch(e){reply({err:'internal',msg:String(e?.message||e).slice(0,200)})}}
  keyOf(ws){let s=this.S.get(ws);if(!s.k)s.k=Math.random().toString(36).slice(2);return s.k}
  gcQ(){const used=new Set([...this.L.values()].map(l=>JSON.stringify(l.q)));for(const k of this.QC.keys())if(!used.has(k))this.QC.delete(k)}
  drop(ws){const s=this.S.get(ws);if(s?.k)for(const k of this.L.keys())if(k.startsWith(s.k+'#'))this.L.delete(k);this.S.delete(ws)}
  webSocketClose(ws,code){this.drop(ws);try{ws.close(code===1005?1000:code)}catch{}}
  webSocketError(ws){this.drop(ws)}}
