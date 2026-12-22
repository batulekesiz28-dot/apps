// Sahte Firebase (compat): giriş + Firestore. Veri Node tarafında TEK depoda durur,
// her sayfa page.exposeBinding ile ona bağlanır → iki ayrı tarayıcı bağlamı (iki kullanıcı) birbirinin
// mesajını gerçek zamanlı görür. Sohbet, kişiler, onay kapısı ve görüşme sinyali (toplanti/<kod>/sig) bununla
// internetsiz test edilir. Kullanım: const S=fakefs.store(); await S.attach(page,{uid,name}); (sayfa yüklenmeden önce)
// Desteklenen: collection/doc/get/set(merge)/update(noktalı yol)/delete/add/orderBy/limit/onSnapshot(docChanges,
// metadata)/batch/runTransaction/FieldValue.serverTimestamp|delete/Timestamp.fromMillis. where() YOK (uygulama kullanmıyor).
const TS='__ts',FV='__fv';
const clone=o=>o===undefined?undefined:JSON.parse(JSON.stringify(o));
function resolve(v,now){if(v&&typeof v==='object'){if(v[FV]==='ts')return{[TS]:now};if(Array.isArray(v))return v.map(x=>resolve(x,now));const o={};for(const k in v){const r=resolve(v[k],now);if(!(r&&r[FV]==='del'))o[k]=r}return o}return v}
const isDel=v=>v&&typeof v==='object'&&v[FV]==='del';
function setPath(o,parts,v){let c=o;for(let i=0;i<parts.length-1;i++){if(!c[parts[i]]||typeof c[parts[i]]!=='object'||c[parts[i]][TS]!==undefined)c[parts[i]]={};c=c[parts[i]]}const k=parts.at(-1);if(isDel(v))delete c[k];else c[k]=v}
function merge(a,b){for(const k in b){const v=b[k];if(isDel(v)){delete a[k];continue}if(v&&typeof v==='object'&&!Array.isArray(v)&&v[TS]===undefined&&a[k]&&typeof a[k]==='object'&&!Array.isArray(a[k]))merge(a[k],v);else a[k]=v}return a}
const cmp=(a,b)=>{const n=x=>x&&typeof x==='object'&&x[TS]!==undefined?x[TS]:x;a=n(a);b=n(b);return a<b?-1:a>b?1:0};
const parentOf=p=>p.split('/').slice(0,-1).join('/');

exports.store=()=>{
 const D=new Map();/* yol → veri */const L=new Map();/* dinleyici id → {page,q} */let n=0,clock=0;
 const now=()=>{const t=Date.now();clock=t>clock?t:clock+1;return clock};
 function run(q){if(q.kind==='doc'){const d=D.get(q.path);return d?{id:q.path.split('/').pop(),d:clone(d)}:null}
  let l=[...D].filter(([p])=>parentOf(p)===q.path).map(([p,d])=>({id:p.split('/').pop(),d:clone(d)}));
  if(q.ob){l=l.filter(x=>x.d[q.ob]!==undefined);l.sort((a,b)=>cmp(a.d[q.ob],b.d[q.ob])*(q.dir==='desc'?-1:1)||cmp(a.id,b.id))}else l.sort((a,b)=>cmp(a.id,b.id));
  if(q.lim)l=l.slice(0,q.lim);return l}
 async function push(){for(const[lid,x]of L){const r=run(x.q),j=JSON.stringify(r);if(j===x.last)continue;x.last=j;
  try{await x.page.evaluate(([i,r])=>window.__fsPush?.(i,r),[lid,r])}catch{L.delete(lid)}}}
 function write(ws){const t=now();/* önce denetle: update yoksa hata, hiçbir şey yazılmaz */
  for(const w of ws)if(w.t==='update'&&!D.has(w.path))return{err:'not-found'};
  for(const w of ws)if(S.deny?.(w))return{err:'permission-denied'};/* kural taklidi: S.deny=(w)=>true → izin hatası */
  for(const w of ws){if(w.t==='delete'){D.delete(w.path);continue}const v=resolve(w.data,t);
   if(w.t==='set'){if(w.merge&&D.has(w.path))merge(D.get(w.path),stripDel(w.data,t));else D.set(w.path,v)}
   else{const d=D.get(w.path);for(const k in w.data){const r=w.data[k];setPath(d,k.split('.'),isDel(r)?r:resolve(r,t))}}}
  setTimeout(push,5);return{ok:1}}
 const stripDel=(o,t)=>{const r={};for(const k in o)r[k]=isDel(o[k])?o[k]:resolve(o[k],t);return r};
 const S={dump:()=>JSON.stringify([...D]),/* testte: buluttaki her şey */D,log:[],
  set(path,data){D.set(path,resolve(clone(data),now()));setTimeout(push,5)},
  get:path=>clone(D.get(path)),
  list:path=>run({kind:'q',path}),
  async attach(page,user){const p=page;
   /* relay.json db:1 → uygulama Cloudflare'e bağlanırdı; sahte Firestore testinde veri deposu kapalı görünsün */
   await p.route(/push-relay\/relay\.json/,r=>r.fulfill({contentType:'application/json',body:'{}'}));
   await p.exposeBinding('__fs',async(_s,o)=>{S.log.push(o.op+' '+(o.path||o.q?.path||o.ws?.map(w=>w.t+':'+w.path).join(',')||''));
    if(o.op==='get')return run({kind:'doc',path:o.path});
    if(o.op==='query')return run(o.q);
    if(o.op==='write')return write(o.ws);
    if(o.op==='listen'){const lid=++n;const r=run(o.q);L.set(lid,{page:p,q:o.q,last:JSON.stringify(r)});return{lid,r}}
    if(o.op==='unlisten'){L.delete(o.lid);return 1}});
   p.on('close',()=>{for(const[i,x]of L)if(x.page===p)L.delete(i)});
   await p.addInitScript(INIT,user||null)}};
 return S};

/* sayfa tarafı (tarayıcıda çalışır) */
function INIT(U){
 const TS='__ts',FV='__fv',lis=new Map();let auto=0;
 class Timestamp{constructor(ms){this._ms=ms;this.seconds=Math.floor(ms/1000);this.nanoseconds=(ms%1000)*1e6}toMillis(){return this._ms}toDate(){return new Date(this._ms)}isEqual(o){return o?.toMillis?.()===this._ms}valueOf(){return this._ms}static fromMillis(ms){return new Timestamp(ms)}static fromDate(d){return new Timestamp(+d)}static now(){return new Timestamp(Date.now())}}
 const enc=v=>{if(v instanceof Timestamp)return{[TS]:v._ms};if(v instanceof Date)return{[TS]:+v};if(v&&v.__sent)return{[FV]:v.__sent};if(Array.isArray(v))return v.map(enc);if(v&&typeof v==='object'){const o={};for(const k in v)if(v[k]!==undefined)o[k]=enc(v[k]);return o}return v};
 const dec=v=>{if(v&&typeof v==='object'){if(v[TS]!==undefined)return new Timestamp(v[TS]);if(Array.isArray(v))return v.map(dec);const o={};for(const k in v)o[k]=dec(v[k]);return o}return v};
 const MD={fromCache:false,hasPendingWrites:false,isEqual(){return true}};
 const err=c=>Object.assign(new Error(c),{code:c});
 const call=o=>window.__fs(o).then(r=>{if(r&&r.err)throw err(r.err);return r});
 function dsnap(path,x){const raw=x?x.d:undefined;return{id:path.split('/').pop(),ref:docRef(path),exists:!!x,metadata:MD,data:()=>raw===undefined?undefined:dec(raw),get:f=>raw===undefined?undefined:dec(raw)[f]}}
 function qsnap(path,list,prev){const docs=list.map(x=>dsnap(path+'/'+x.id,x));const ch=[];const now=new Map(list.map((x,i)=>[x.id,[x,i]]));
  list.forEach((x,i)=>{const o=prev.get(x.id);if(!o)ch.push({type:'added',doc:docs[i],newIndex:i,oldIndex:-1});else if(JSON.stringify(o)!==JSON.stringify(x.d))ch.push({type:'modified',doc:docs[i],newIndex:i,oldIndex:i})});
  for(const[id,d]of prev)if(!now.has(id))ch.push({type:'removed',doc:dsnap(path+'/'+id,{id,d}),newIndex:-1,oldIndex:0});
  return{docs,size:docs.length,empty:!docs.length,metadata:MD,forEach:f=>docs.forEach(f),docChanges:()=>ch}}
 window.__fsPush=(lid,r)=>{const l=lis.get(lid);if(l)l(r)};
 function listen(q,a,b,c){if(typeof a==='object'&&a&&typeof a!=='function'&&!a.next){a=b;b=c}if(a&&a.next){b=a.error;a=a.next}
  let lid=0,dead=false,prev=new Map();
  const deliver=r=>{if(dead)return;try{if(q.kind==='doc')a(dsnap(q.path,r));else{const s=qsnap(q.path,r,prev);prev=new Map(r.map(x=>[x.id,x.d]));a(s)}}catch(e){setTimeout(()=>{throw e})}};
  call({op:'listen',q}).then(o=>{lid=o.lid;if(dead){call({op:'unlisten',lid});return}lis.set(lid,deliver);deliver(o.r)},e=>b?.(e));
  return()=>{dead=true;if(lid){lis.delete(lid);call({op:'unlisten',lid})}}}
 function query(path,ob,dir,lim){const q={kind:'q',path,ob,dir,lim};return{
  orderBy:(f,d='asc')=>query(path,f,d,lim),limit:n=>query(path,ob,dir,n),limitToLast:n=>query(path,ob,dir,n),
  get:()=>call({op:'query',q}).then(r=>qsnap(path,r,new Map())),onSnapshot:(a,b,c)=>listen(q,a,b,c)}}
 const W=ws=>call({op:'write',ws});
 function colRef(path){const id=path.split('/').pop();return{...query(path),id,path,
  get parent(){const p=path.split('/').slice(0,-1).join('/');return p?docRef(p):null},
  doc:i=>docRef(path+'/'+(i||('a'+Date.now().toString(36)+(++auto)+Math.random().toString(36).slice(2,8)))),
  add:d=>{const r=docRef(path+'/a'+Date.now().toString(36)+(++auto)+Math.random().toString(36).slice(2,8));return r.set(d).then(()=>r)}}}
 function docRef(path){return{id:path.split('/').pop(),path,get parent(){return colRef(path.split('/').slice(0,-1).join('/'))},
  collection:c=>colRef(path+'/'+c),get:()=>call({op:'get',path}).then(r=>dsnap(path,r)),
  set:(d,o)=>W([{t:'set',path,data:enc(d),merge:!!o?.merge}]).then(()=>{}),update:d=>W([{t:'update',path,data:enc(d)}]).then(()=>{}),delete:()=>W([{t:'delete',path}]).then(()=>{}),
  onSnapshot:(a,b,c)=>listen({kind:'doc',path},a,b,c),isEqual:o=>o?.path===path}}
 function batch(){const ws=[];const b={set:(r,d,o)=>(ws.push({t:'set',path:r.path,data:enc(d),merge:!!o?.merge}),b),update:(r,d)=>(ws.push({t:'update',path:r.path,data:enc(d)}),b),delete:r=>(ws.push({t:'delete',path:r.path}),b),commit:()=>W(ws).then(()=>{})};return b}
 const fsI={collection:p=>colRef(p),doc:p=>docRef(p),batch,enablePersistence:async()=>{},settings(){},
  runTransaction:async fn=>{const ws=[];const tx={get:r=>r.get(),set:(r,d,o)=>(ws.push({t:'set',path:r.path,data:enc(d),merge:!!o?.merge}),tx),update:(r,d)=>(ws.push({t:'update',path:r.path,data:enc(d)}),tx),delete:r=>(ws.push({t:'delete',path:r.path}),tx)};const v=await fn(tx);if(ws.length)await W(ws);return v}};
 const user=U?{uid:U.uid,displayName:U.name||U.uid,email:U.email||(U.uid+'@test'),photoURL:'',isAnonymous:false,providerData:[],getIdToken:async()=>'test',metadata:{}}:null;
 const authI={currentUser:user,getRedirectResult:async()=>({user:null}),onAuthStateChanged:cb=>{setTimeout(()=>cb(user),0);return()=>{}},
  signInWithPopup:async()=>({user}),signInWithRedirect:async()=>{},signOut:async()=>{authI.currentUser=null}};
 const app={name:'toplanti',options:{},auth:()=>authI,firestore:()=>fsI};let made=false;
 const fb={apps:[],app:n=>{if(!made)throw new Error('no app');return app},initializeApp:()=>{made=true;fb.apps.push(app);return app},
  auth:Object.assign(()=>authI,{GoogleAuthProvider:class{setCustomParameters(){}addScope(){}}}),
  firestore:Object.assign(()=>fsI,{Timestamp,FieldValue:{serverTimestamp:()=>({__sent:'ts'}),delete:()=>({__sent:'del'})}})};
 Object.defineProperty(window,'firebase',{value:fb,writable:false,configurable:false});
}
