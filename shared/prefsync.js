/* PrefSync — ayarları cihazlar arasında eşitler (kullanıcı 2026-12-13: “telefon/bilgisayar sürümünde bir ayar diğerini de etkilesin”).
   Nerede: sahibinin Firestore belgesi hub/prefs-<ad> (kurallar: match /hub/{doc=**} → sadece sahip; yeni sunucu kurulumu gerekmez).
   Belge: { j: '{"<anahtar>":[değer|null, zaman], …}' } — anahtar başına “son yazan kazanır”.
   Neyi: sadece verilen ayar anahtarları (cihaza özel olanlar — kamera/mikrofon kimliği, pencere yeri, önbellek — asla).
   Nasıl: açılışta, sayfa öne gelince, ayar değişince (1,5 sn sonra) ve açıkken 90 sn'de bir. İnternet yoksa/izin yoksa sessizce bekler.
   Yerel değişikliği yakalamak için son eşitlenen değerin özeti tutulur (prefsync:<ad>) → hangi kod yazarsa yazsın fark edilir.
   Bu cihaz ilk kez eşitliyorsa buluttaki ayarlar kazanır (telefonun varsayılanları bilgisayardakileri ezmesin). */
(()=>{
  const PID='apps-f1cfd',BASE=`https://firestore.googleapis.com/v1/projects/${PID}/databases/(default)/documents/hub/`;
  const MAXV=60000,MAXJ=800000;
  const hash=s=>{if(s==null)return'-';let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))|0;return(h>>>0).toString(36)+s.length.toString(36)};
  const raw=(()=>{const g=Storage.prototype.getItem,s=Storage.prototype.setItem,r=Storage.prototype.removeItem;
    return{get:k=>{try{return g.call(localStorage,k)}catch{return null}},set:(k,v)=>{try{s.call(localStorage,k,v);return true}catch{return false}},del:k=>{try{r.call(localStorage,k)}catch{}}}})();
  const all=[];
  /* yerel yazımları yakala → kısa süre sonra eşitle (localStorage.setItem'ı saran tek kanca, her örnek kendi anahtarlarına bakar) */
  let hooked=false;function hook(){if(hooked)return;hooked=true;const P=Storage.prototype,s=P.setItem,r=P.removeItem;
    const ping=(st,k)=>{if(st!==localStorage)return;for(const x of all)if(x.has(k))x.soon()};
    P.setItem=function(k,v){const o=s.apply(this,arguments);try{ping(this,String(k))}catch{}return o};
    P.removeItem=function(k){const o=r.apply(this,arguments);try{ping(this,String(k))}catch{}return o}}

  function start(o){
    const name=o.name,MK='prefsync:'+name,keys=o.keys||[],match=o.match||null,strip=o.strip||{};
    const has=k=>keys.includes(k)||!!(match&&match.test(k));
    const list=()=>{const s=new Set(keys.filter(k=>raw.get(k)!=null));if(match)for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&match.test(k))s.add(k)}return s};
    /* cihaza özel alanları değerden ayır (ör. toplanti:cfg içindeki mikrofon/kamera kimlikleri) */
    const out=(k,v)=>{const f=strip[k];if(!f||v==null)return v;try{const j=JSON.parse(v);if(!j||typeof j!=='object'||Array.isArray(j))return v;for(const x of f)delete j[x];return JSON.stringify(j)}catch{return v}};
    const inn=(k,v)=>{const f=strip[k];if(!f||v==null)return v;try{const j=JSON.parse(v),l=JSON.parse(raw.get(k)||'{}')||{};for(const x of f)if(l[x]!==undefined)j[x]=l[x];return JSON.stringify(j)}catch{return v}};
    let meta;try{meta=JSON.parse(raw.get(MK)||'null')}catch{}if(!meta||typeof meta!=='object')meta={s:{},t:{}};meta.s=meta.s||{};meta.t=meta.t||{};
    const saveMeta=()=>raw.set(MK,JSON.stringify(meta));
    let busy=null,again=false,off=false,tm=0,iv=0,fails=0;
    /* yerel farkları zaman damgasıyla işaretle */
    function scan(){const now=Date.now(),first=!meta.at;for(const k of new Set([...list(),...Object.keys(meta.s)])){const v=out(k,raw.get(k));if(v!=null&&v.length>MAXV)continue;const h=hash(v);
        if(meta.s[k]!==h){meta.s[k]=h;meta.t[k]=first?0:now;meta.d=1}}}
    async function req(method,url,body){const tk=await o.token();if(!tk)return{skip:1};
      const r=await fetch(url,{method,headers:{Authorization:'Bearer '+tk,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,cache:'no-store'});
      let j=null;try{j=await r.json()}catch{}return{st:r.status,j}}
    async function run(){if(off)return;scan();
      const g=await req('GET',BASE+'prefs-'+name);if(g.skip){saveMeta();return}
      if(g.st===403||g.st===401){if(g.st===403)off=true;saveMeta();return}
      if(g.st!==200&&g.st!==404)throw new Error('prefsync '+g.st);
      let R={};if(g.st===200)try{R=JSON.parse(g.j?.fields?.j?.stringValue||'{}')||{}}catch{R={}}
      const changed=[];let push=false;
      for(const [k,e] of Object.entries(R)){if(!has(k)||!Array.isArray(e))continue;const [v,t]=e,lv=out(k,raw.get(k)),lt=meta.t[k]??0;
        if(hash(v)===hash(lv)){meta.t[k]=Math.max(lt,t||0);continue}
        if((t||0)>=lt){if(v==null)raw.del(k);else raw.set(k,inn(k,v));meta.s[k]=hash(v);meta.t[k]=t||0;changed.push(k)}}
      for(const k of Object.keys(meta.s)){if(!has(k))continue;const lt=meta.t[k]??0,e=R[k];if(e&&(e[1]||0)>=lt)continue;if(!e&&!lt&&raw.get(k)==null)continue;
        const v=out(k,raw.get(k));if(v!=null&&v.length>MAXV)continue;R[k]=[v,lt||Date.now()];push=true}
      if(push){const j=JSON.stringify(R);if(j.length<=MAXJ){const pre=g.st===200?'currentDocument.updateTime='+encodeURIComponent(g.j.updateTime):'currentDocument.exists=false';
          const p=await req('PATCH',BASE+'prefs-'+name+'?'+pre,{fields:{j:{stringValue:j}}});
          if(p.st===400||p.st===404||p.st===409){again=true}else if(p.st!==200&&!p.skip)throw new Error('prefsync yaz '+p.st)}}
      meta.at=Date.now();meta.d=0;saveMeta();fails=0;
      if(changed.length)try{o.apply?.(changed)}catch(e){console.warn('prefsync uygula',e)}}
    function sync(){if(busy){again=true;return busy}busy=run().catch(e=>{fails++;console.warn(e)}).finally(()=>{busy=null;if(again&&fails<3){again=false;soon()}});return busy}
    function soon(ms=1500){clearTimeout(tm);tm=setTimeout(sync,ms)}
    const me={has,soon,sync,get on(){return!off}};all.push(me);hook();
    const tickOn=()=>{clearInterval(iv);iv=document.hidden?0:setInterval(()=>{if(!document.hidden)sync()},90e3)};
    document.addEventListener('visibilitychange',()=>{tickOn();if(!document.hidden)soon(300);else if(meta.d)sync()});
    addEventListener('online',()=>soon(500));addEventListener('focus',()=>soon(800));
    tickOn();soon(o.delay??2000);return me}
  window.PrefSync={start,hash};
})();
