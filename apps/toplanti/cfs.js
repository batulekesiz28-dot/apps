/* Toplantı — Cloudflare veri deposu istemcisi (2026-12-10, Firestore yerine; sunucu tools/push-relay/store.js).
   Uygulama Firestore compat API'sinin bir alt kümesini kullanıyor; bu dosya AYNI yüzeyi WebSocket üstünden verir → uygulama kodu değişmeden çalışır:
   collection/doc/get/set(merge)/update(noktalı yol)/delete/add/orderBy/limit/onSnapshot(docChanges, metadata)/batch/runTransaction,
   FieldValue.serverTimestamp|delete, Timestamp.fromMillis. where() YOK (uygulama kullanmıyor; eklersen sunucuya da ekle).
   · Yazmalar iyimser: dinleyiciler yazılanı HEMEN görür (sunucu zamanı tahmini), sunucu onaylayınca gerçeğiyle değişir; reddedilirse geri alınır.
   · Bağlantı koparsa: yeniden bağlanır, dinlemeleri yeniden kurar, bekleyen yazmaları yeniden gönderir (yazmalar kimlikle → iki kez yazmak zararsız).
   · Giriş: Firebase Google girişi aynen kalır; sunucuya Firebase kimlik jetonu (ID token) gönderilir, kurallar onunla denetlenir.
   Kullanım: const fs=CFS.make('wss://…/db',{token:async()=>jeton|''}); fs.rehi() → giriş değişince. CFS.Timestamp, CFS.FieldValue. */
const CFS=(()=>{
  const TS='__ts',FV='__fv',PTS='__pts';
  class Timestamp{constructor(ms){this._ms=ms;this.seconds=Math.floor(ms/1000);this.nanoseconds=(ms%1000)*1e6}toMillis(){return this._ms}toDate(){return new Date(this._ms)}
    isEqual(o){return o?.toMillis?.()===this._ms}valueOf(){return this._ms}static fromMillis(ms){return new Timestamp(ms)}static fromDate(d){return new Timestamp(+d)}static now(){return new Timestamp(Date.now())}}
  const FieldValue={serverTimestamp:()=>({__sent:'ts'}),delete:()=>({__sent:'del'})};
  const enc=v=>{if(v instanceof Timestamp)return{[TS]:v._ms};if(v&&typeof v.toMillis==="function"&&typeof v!=="function")return{[TS]:v.toMillis()};if(v instanceof Date)return{[TS]:+v};if(v&&v.__sent)return{[FV]:v.__sent};if(Array.isArray(v))return v.map(enc);
    if(v&&typeof v==='object'){const o={};for(const k in v)if(v[k]!==undefined)o[k]=enc(v[k]);return o}return v};
  /* okuma: zaman → Timestamp; henüz onaylanmamış sunucu zamanı → {serverTimestamps:'estimate'|'previous'} ise tahmin, değilse null (Firestore gibi) */
  const dec=(v,est)=>{if(v&&typeof v==='object'){if(v[TS]!==undefined)return new Timestamp(v[TS]);if(v[PTS]!==undefined)return est?new Timestamp(v[PTS]):null;
    if(Array.isArray(v))return v.map(x=>dec(x,est));const o={};for(const k in v)o[k]=dec(v[k],est);return o}return v};
  const clone=o=>o==null?o:JSON.parse(JSON.stringify(o));
  const isMap=v=>v&&typeof v==='object'&&!Array.isArray(v)&&v[TS]===undefined&&v[PTS]===undefined;
  const isDel=v=>v&&typeof v==='object'&&v[FV]==='del';
  const parentOf=p=>p.split('/').slice(0,-1).join('/');
  /* yerel (iyimser) uygulama: sunucu zamanı → {__pts:şimdi} */
  const loc=(v,t)=>{if(v&&typeof v==='object'){if(v[FV]==='ts')return{[PTS]:t};if(Array.isArray(v))return v.map(x=>loc(x,t));const o={};for(const k in v){const r=loc(v[k],t);if(!isDel(r))o[k]=r}return o}return v};
  function setPath(o,parts,v){let c=o;for(let i=0;i<parts.length-1;i++){if(!isMap(c[parts[i]]))c[parts[i]]={};c=c[parts[i]]}const k=parts.at(-1);if(isDel(v))delete c[k];else c[k]=v}
  function merge(a,b){for(const k in b){const v=b[k];if(isDel(v)){delete a[k];continue}if(isMap(v)&&isMap(a[k]))merge(a[k],v);else a[k]=v}return a}
  function applyW(before,w,t){if(w.t==='delete')return null;if(w.t==='update'){if(!before)return undefined;const a=clone(before);for(const k in w.data){const r=w.data[k];setPath(a,k.split('.'),isDel(r)?r:loc(r,t))}return a}
    if(w.merge&&before){const r={};for(const k in w.data)r[k]=isDel(w.data[k])?w.data[k]:loc(w.data[k],t);return merge(clone(before),r)}return loc(clone(w.data),t)}
  const ov=v=>v&&typeof v==='object'?(v[TS]??v[PTS]??v):v;
  const cmpv=(a,b)=>{a=ov(a);b=ov(b);const ta=typeof a,tb=typeof b;if(ta!==tb)return ta<tb?-1:1;return a<b?-1:a>b?1:0};
  const err=(c,m)=>Object.assign(new Error(m||c),{code:c,name:'FirebaseError'});
  const ERR=[];/* son reddedilen istekler (hata ayıklama: CFS.errs) */

  function make(url,opt={}){
    let ws=null,ready=false,seq=0,lseq=0,auto=0,retry=0,timer=null,uid=null,closed=false;
    /* oturum tazeleme (2026-12-12, “sürekli giriş istiyor / sunucu hataları”): Firebase jetonu 1 saatte biter, sunucu o soketteki kimliği sessizce düşürür
       → sonraki okuma/yazmalar “izin yok” alıyordu. Artık: bitmeden 4 dk önce aynı sokette yeniden tanıtılır; “izin yok” gelirse ve elde giriş jetonu varsa
       (süre dolmuş, sunucu jetonu o an doğrulayamamış ya da giriş açılışta sokete yetişmemiş) önce yeniden tanıtılır, istek BİR kez daha gönderilir. */
    let hiTok='',tExp=0,rt=null,reTry=0,reP=null;
    const jexp=t=>{try{return JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).exp*1000||0}catch{return 0}};
    function arm(tok,u){clearTimeout(rt);hiTok=tok||'';tExp=tok?jexp(tok):0;if(!tok){reTry=0;return}
      if(!u){if(reTry<6)rt=setTimeout(()=>reauth(true),Math.min(30e3,1500*2**reTry++));return}
      reTry=0;if(tExp)rt=setTimeout(()=>reauth(true),Math.max(5e3,tExp-Date.now()-4*60e3))}
    function reauth(force){if(reP)return reP;if(!ws||!ready)return Promise.resolve(false);
      return reP=(async()=>{let tok='';try{tok=(await opt.token?.(force))||''}catch{}
        if(!tok||!ready)return false;const i=++seq;
        return await new Promise(res=>{const to=setTimeout(()=>{REQ.delete(i);res(false)},8000);
          REQ.set(i,{o:{op:'hi'},res:r=>{clearTimeout(to);uid=r?.uid||null;arm(tok,uid);res(!!uid)},rej:()=>{clearTimeout(to);res(false)}});send({i,op:'hi',tok})})})().finally(()=>{reP=null})}
    /* “izin yok” girişten mi? elde jeton var ve (soket misafir | jeton farklı | süresi bitiyor) */
    async function authStale(){if(!opt.token)return false;let t='';try{t=(await opt.token())||''}catch{}return!!t&&(!uid||t!==hiTok||(tExp&&Date.now()>tExp-5*60e3))}
    const REQ=new Map();/* i → {o,res,rej,to} */const OUT=[];/* hazır olmadan gönderilecekler */
    const LIS=new Map();/* lid → dinleyici */const PEND=[];/* iyimser yazmalar {id,ws,t} */
    const send=o=>{try{ws.send(JSON.stringify(o));return true}catch{return false}};
    function req(o,ms=15000){return new Promise((res,rej)=>{const i=++seq;o.i=i;const r={o,res,rej};
      r.to=setTimeout(()=>{REQ.delete(i);rej(err('unavailable','Sunucuya ulaşılamadı'))},ms);REQ.set(i,r);if(ready)send(o);else OUT.push(i);conn();
      if(o.op==='write')setTimeout(()=>{if(REQ.get(i)===r&&ready)probe()},1500)})}
    function conn(){if(closed||ws&&ws.readyState<2)return;clearTimeout(timer);ready=false;
      let me;try{me=ws=new WebSocket(url)}catch{return later()}
      me.onopen=async()=>{if(ws!==me)return;let tok='';try{tok=(await opt.token?.())||''}catch{}
        const i=++seq;REQ.set(i,{o:{op:'hi'},res:r=>{uid=r?.uid||null;ready=true;retry=0;arm(tok,uid);
          resub();
          /* yanıt gelmemiş istekler (kopan bağlantıdakiler dahil) yeniden */
          const ids=new Set(OUT.splice(0));for(const [k,r] of REQ)if(r.o.op!=='hi'&&(ids.has(k)||r.sent))ids.add(k);
          for(const k of [...ids].sort((a,b)=>a-b)){const r=REQ.get(k);if(r){r.sent=1;send(r.o)}}},rej:()=>{}});
        send({i,op:'hi',tok})};
      me.onmessage=e=>{if(ws!==me)return;lastRx=Date.now();let m;try{m=JSON.parse(e.data)}catch{return}
        if(m.op==='snap'){const l=LIS.get(m.lid);if(l)l.srv(m);return}
        if(m.op==='resub'){resub();return}
        if(m.i<0){const l=LIS.get(-m.i);if(l&&m.r!==undefined){l.re=0;l.full(m.r)}else if(l&&m.err){
            if(/permission-denied|unauthenticated/.test(m.err)&&!l.re){l.re=1;authStale().then(st=>st?reauth(true):false).then(ok=>{if(ok&&l.on&&ready)send({op:'listen',lid:l.lid,q:l.q,i:-l.lid});else if(l.on){l.on=false;LIS.delete(l.lid);l.ecb?.(err(m.err))}});return}
            l.on=false;LIS.delete(l.lid);l.ecb?.(err(m.err))}return}
        const r=REQ.get(m.i);if(!r)return;
        if(m.err&&/permission-denied|unauthenticated/.test(m.err)&&!r.re&&r.o.op!=='hi'){r.re=1;/* önce oturumu tazele, sonra aynı isteği bir kez daha */
          authStale().then(st=>st?reauth(true):false).then(ok=>{if(REQ.get(m.i)!==r)return;if(ok&&ready){send(r.o);return}REQ.delete(m.i);clearTimeout(r.to);r.rej(err(m.err))});return}if(m.i&&r.o.op==='listen'&&m.r!==undefined){const l=LIS.get(r.o.lid);if(l)l.full(m.r)}
        REQ.delete(m.i);clearTimeout(r.to);if(m.err){ERR.push([Date.now(),m.err,r.o.op,r.o.path||r.o.q?.path||r.o.ws?.map(w=>w.t+':'+w.path).join(',')||'']);if(ERR.length>40)ERR.shift();r.rej(err(m.err))}else r.res(m.r)};
      me.onclose=()=>{if(ws!==me)return;ready=false;for(const r of REQ.values())if(r.o.op!=='hi')r.sent=1;for(const [k,r] of REQ)if(r.o.op==='hi')REQ.delete(k);later()};
      me.onerror=()=>{}}
    /* yeniden bağlanınca / sunucu uyanınca: bütün dinlemeler yeniden (cevap i=-lid → l.full) */
    function resub(){for(const l of LIS.values())if(l.on&&l.got)send({op:'listen',lid:l.lid,q:l.q,i:-l.lid})}
    /* 💓 canlılık yoklaması (2026-12-13, kullanıcı: “mesajlar 2–10 sn geç geliyor, bazen sadece bildirim olarak geliyor”): telefonda uyku / ağ
       değişimi / arka plandan sonra soket “açık” görünüp ölü kalabiliyordu (onclose hiç gelmez) → canlı mesaj gelmez, sadece push gelir;
       gönderilen mesaj 15 sn zaman aşımına kadar bekler. Ekran açıkken sessiz geçen 20 sn'de bir, öne gelince, ağ/odak gelince ve bir yazma
       1,5 sn'de onaylanmazsa kısa yoklama (ping); 3,5 sn'de cevap yoksa soket hemen kapatılıp yeniden kurulur (bekleyen yazmalar yeniden gider). */
    let probing=null,lastRx=Date.now();
    function kick(){const old=ws;ws=null;ready=false;for(const r of REQ.values())if(r.o.op!=='hi')r.sent=1;for(const [k,r] of REQ)if(r.o.op==='hi'||r.o.op==='ping'){clearTimeout(r.to);REQ.delete(k)}
      try{old?.close()}catch{}retry=0;clearTimeout(timer);conn()}
    function probe(ms=3500){if(closed)return Promise.resolve(false);if(probing)return probing;
      if(!ws||ws.readyState>1){retry=0;conn();return Promise.resolve(false)}if(!ready||ws.readyState!==1)return Promise.resolve(false);
      const me=ws,i=++seq;probing=new Promise(res=>{const to=setTimeout(()=>{REQ.delete(i);res(false)},ms);
        REQ.set(i,{o:{op:'ping'},to,res:()=>{clearTimeout(to);res(true)},rej:()=>{clearTimeout(to);res(false)}});if(!send({i,op:'ping'})){clearTimeout(to);REQ.delete(i);res(false)}})
        .then(ok=>{probing=null;if(!ok&&ws===me)kick();return ok});return probing}
    const vis=()=>typeof document==='undefined'||document.visibilityState==='visible';
    setInterval(()=>{if(!closed&&vis()&&ready&&Date.now()-lastRx>20e3)probe()},10e3);
    function later(){if(closed)return;clearTimeout(timer);const d=Math.min(10000,400*2**retry++)*(0.7+Math.random()*.6);timer=setTimeout(conn,d)}
    if(typeof addEventListener==='function'){addEventListener('online',()=>{retry=0;if(!ws||ws.readyState>1)conn();else probe()});addEventListener('focus',()=>{if(ready&&Date.now()-lastRx>8e3)probe()});
      addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')return;if(!ws||ws.readyState>1){retry=0;conn()}else if(ready&&Date.now()-lastRx>3e3)probe()
        /* arkadaki sekmede zamanlayıcı gecikmiş olabilir: jeton bitmek üzereyse hemen tazele */
        else if(ready&&hiTok&&tExp&&Date.now()>tExp-5*60e3)reauth(true)})}
    /* dinlemeye cevap: sunucu ilk sonucu (listen yanıtı) ya da farkları (snap) yollar */
    function listener(q,cb,ecb,meta){const lid=++lseq;let base=q.kind==='doc'?null:new Map(),ids=[],prev=null,prevJ='',dead=false;
      const l={lid,q,on:true,ecb,
        full(r){if(q.kind==='doc')base=r?r.d:null;else{base=new Map(r.map(x=>[x.id,x.d]));ids=r.map(x=>x.id)}l.got=true;emit()},
        srv(m){if(q.kind==='doc')base=m.d;else{for(const k in m.ch)base.set(k,m.ch[k]);ids=m.ids;for(const k of [...base.keys()])if(!ids.includes(k))base.delete(k)}if(l.got)emit()},
        local(){if(l.got)emit()}};
      function view(){/* sunucu sonucu + bekleyen yerel yazmalar */
        if(q.kind==='doc'){let d=base,pend=false;for(const p of PEND)for(const w of p.ws)if(w.path===q.path){const a=applyW(d,w,p.t);if(a!==undefined){d=a;pend=true}}return{d,pend}}
        const M=new Map(ids.map(k=>[k,base.get(k)])),P=new Set();
        for(const p of PEND)for(const w of p.ws){if(parentOf(w.path)!==q.path)continue;const id=w.path.split('/').pop(),a=applyW(M.get(id),w,p.t);if(a===undefined)continue;P.add(id);if(a===null)M.delete(id);else M.set(id,a)}
        let L=[...M].map(([id,d])=>({id,d}));
        if(P.size){if(q.ob){L=L.filter(x=>x.d[q.ob]!==undefined&&x.d[q.ob]!==null);const s=q.dir==='desc'?-1:1;L.sort((a,b)=>(cmpv(a.d[q.ob],b.d[q.ob])||cmpv(a.id,b.id))*s)}else L.sort((a,b)=>cmpv(a.id,b.id));if(q.lim)L=L.slice(0,q.lim)}
        return{L,P}}
      function emit(){if(dead)return;const v=view(),md=pw=>({fromCache:false,hasPendingWrites:pw,isEqual:o=>o?.hasPendingWrites===pw});
        if(q.kind==='doc'){const j=JSON.stringify([v.d,v.pend]);if(j===prevJ)return;const same=prevJ&&JSON.stringify(JSON.parse(prevJ)[0])===JSON.stringify(v.d);prevJ=j;if(same&&!meta)return;
          try{cb(dsnap(q.path,v.d,md(v.pend)))}catch(e){setTimeout(()=>{throw e})}return}
        const pend=v.P.size>0,now=new Map(v.L.map(x=>[x.id,JSON.stringify(x.d)])),j=JSON.stringify([...now])+pend;if(j===prevJ)return;
        const ch=[];const old=prev||new Map();let changed=!prev;
        v.L.forEach((x,i)=>{const o=old.get(x.id);if(o===undefined){ch.push({type:'added',id:x.id,i});changed=true}else if(o!==now.get(x.id)){ch.push({type:'modified',id:x.id,i});changed=true}});
        const oldIds=[...old.keys()];for(const [id,d] of old)if(!now.has(id)){ch.push({type:'removed',id,d,oi:oldIds.indexOf(id)});changed=true}
        if(!changed&&prev&&JSON.stringify([...old.keys()])!==JSON.stringify([...now.keys()]))changed=true;
        prevJ=j;prev=now;if(!changed&&!meta)return;
        const M=md(pend),docs=v.L.map(x=>dsnap(q.path+'/'+x.id,x.d,md(v.P.has(x.id)))),byId=new Map(docs.map(d=>[d.id,d]));
        const changes=ch.map(c=>c.type==='removed'?{type:'removed',doc:dsnap(q.path+'/'+c.id,JSON.parse(c.d),M),newIndex:-1,oldIndex:c.oi}:{type:c.type,doc:byId.get(c.id),newIndex:c.i,oldIndex:c.type==='added'?-1:c.i});
        try{cb({docs,size:docs.length,empty:!docs.length,metadata:M,query:null,forEach:f=>docs.forEach(f),docChanges:()=>changes})}catch(e){setTimeout(()=>{throw e})}}
      LIS.set(lid,l);
      req({op:'listen',lid,q},20000).catch(e=>{if(dead)return;/* izin yok vb. → hata; ulaşılamadı → yeniden bağlanınca yine denenir */if(e.code!=='unavailable'){l.on=false;LIS.delete(lid);ecb?.(e)}});
      return()=>{if(dead)return;dead=true;l.on=false;LIS.delete(lid);if(ready)send({op:'unlisten',lid})}}
    function listen(q,a,b,c){let meta=false;if(a&&typeof a==='object'&&typeof a!=='function'&&!a.next){meta=!!a.includeMetadataChanges;a=b;b=c}if(a&&a.next){b=a.error;a=a.next}return listener(q,a,b,meta)}
    function dsnap(path,raw,md){raw=raw==null?undefined:raw;return{id:path.split('/').pop(),ref:docRef(path),exists:raw!==undefined,metadata:md||{fromCache:false,hasPendingWrites:false},
      data:o=>raw===undefined?undefined:dec(raw,!!o?.serverTimestamps&&o.serverTimestamps!=='none'),get:(f,o)=>raw===undefined?undefined:dec(raw,!!o?.serverTimestamps)[f]}}
    function qsnap(path,list){const docs=list.map(x=>dsnap(path+'/'+x.id,x.d));return{docs,size:docs.length,empty:!docs.length,metadata:{fromCache:false,hasPendingWrites:false},forEach:f=>docs.forEach(f),
      docChanges:()=>docs.map((d,i)=>({type:'added',doc:d,newIndex:i,oldIndex:-1}))}}
    /* yazma: iyimser kayıt → sunucu → onay/ret */
    function W(wl,pre){const p={id:++auto,ws:wl,t:Date.now()};PEND.push(p);for(const l of LIS.values())l.local();
      const done=()=>{const i=PEND.indexOf(p);if(i>=0)PEND.splice(i,1);for(const l of LIS.values())l.local()};
      return req({op:'write',ws:wl,pre},30000).then(()=>{done()},e=>{done();throw e})}
    function query(path,ob,dir,lim){const q={kind:'q',path};if(ob)q.ob=ob;if(dir==='desc')q.dir='desc';if(lim)q.lim=lim;return{
      orderBy:(f,d='asc')=>query(path,f,d,lim),limit:n=>query(path,ob,dir,n),
      get:()=>req({op:'query',q}).then(r=>qsnap(path,r)),onSnapshot:(a,b,c)=>listen(q,a,b,c)}}
    const nid=()=>{const c='abcdefghijklmnopqrstuvwxyz0123456789';let s='';const r=crypto.getRandomValues(new Uint8Array(20));for(const x of r)s+=c[x%36];return s};
    function colRef(path){return{...query(path),id:path.split('/').pop(),path,
      get parent(){const p=parentOf(path);return p?docRef(p):null},
      doc:i=>docRef(path+'/'+(i||nid())),add:d=>{const r=docRef(path+'/'+nid());return r.set(d).then(()=>r)}}}
    function docRef(path){return{id:path.split('/').pop(),path,get parent(){return colRef(parentOf(path))},
      collection:c=>colRef(path+'/'+c),get:()=>req({op:'get',path}).then(r=>dsnap(path,r?r.d:null)),
      set:(d,o)=>W([{t:'set',path,data:enc(d),merge:!!o?.merge}]),update:(d,...more)=>{if(typeof d==='string'){const o={};o[d]=more[0];for(let i=1;i<more.length;i+=2)o[more[i]]=more[i+1];d=o}return W([{t:'update',path,data:enc(d)}])},
      delete:()=>W([{t:'delete',path}]),onSnapshot:(a,b,c)=>listen({kind:'doc',path},a,b,c),isEqual:o=>o?.path===path}}
    function batch(){const wl=[];const b={set:(r,d,o)=>(wl.push({t:'set',path:r.path,data:enc(d),merge:!!o?.merge}),b),update:(r,d)=>(wl.push({t:'update',path:r.path,data:enc(d)}),b),
      delete:r=>(wl.push({t:'delete',path:r.path}),b),commit:()=>wl.length?W(wl):Promise.resolve()};return b}
    /* işlem: okunanlar değişmediyse yazılır (sunucu karşılaştırır), değiştiyse 5 kez yeniden denenir */
    async function runTransaction(fn){for(let n=0;;n++){const wl=[],pre={};
        const tx={get:r=>req({op:'get',path:r.path}).then(x=>{pre[r.path]=JSON.stringify(x?x.d:null);return dsnap(r.path,x?x.d:null)}),
          set:(r,d,o)=>(wl.push({t:'set',path:r.path,data:enc(d),merge:!!o?.merge}),tx),update:(r,d)=>(wl.push({t:'update',path:r.path,data:enc(d)}),tx),delete:r=>(wl.push({t:'delete',path:r.path}),tx)};
        const v=await fn(tx);if(!wl.length)return v;
        try{await W(wl,pre);return v}catch(e){if(e.code!=='aborted'||n>=4)throw e;await new Promise(r=>setTimeout(r,60+Math.random()*200))}}}
    const fs={collection:p=>colRef(p),doc:p=>docRef(p),batch,runTransaction,enablePersistence:async()=>{},settings(){},
      /* giriş değişti / jeton yenilendi: sunucuya yeniden tanıt (dinlemeler yeni izinle yeniden kurulur) */
      rehi(){clearTimeout(rt);const o=ws;ws=null;ready=false;try{o?.close(4000,'rehi')}catch{}for(const r of REQ.values())if(r.o.op!=='hi')r.sent=1;conn()},
      get uid(){return uid},reauth,get online(){return ready},ping:()=>req({op:'ping'},8000),close(){closed=true;clearTimeout(timer);try{ws?.close()}catch{}}};
    conn();return fs}
  return{make,Timestamp,FieldValue,errs:ERR}})();
if(typeof module!=='undefined')module.exports=CFS;
