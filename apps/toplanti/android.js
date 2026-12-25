/* Toplantı — Android uygulaması köprüsü (And; 2026-12-23, kullanıcı: “apk yap, WhatsApp gibi bildirim”). Uygulama: tools/toplanti-apk.
   Uygulamanın içindeyken `window.tpAnd` {v sürüm, sdk, bas görünmeden açıldı, st{bil,tam,pil}} ve `tpAndroid.postMessage` vardır; başka yerde And=null.
   Bil (notify.js) kayıt/gösterme/izin için, qr.js giriş için bunu kullanır. Uygulama → sayfa: __tpAnd({t:…}). */
const And=(()=>{const A=window.tpAnd;if(!A||!window.tpAndroid)return null;
  let n=0;const W=new Map(),post=m=>{try{tpAndroid.postMessage(JSON.stringify(m))}catch(e){console.warn('köprü',e)}};
  const ask=(m,ms=20e3)=>new Promise(r=>{const id=++n;W.set(id,r);post({...m,id});setTimeout(()=>{if(W.delete(id))r({ok:false,why:'Telefon cevap vermedi, tekrar dene.'})},ms)});
  const until=(f,ms)=>new Promise(r=>{const t0=Date.now(),go=()=>{let x;try{x=f()}catch{}if(x||Date.now()-t0>ms)r(x);else setTimeout(go,150)};go()});
  const st=s=>{if(!s)return;const o=JSON.stringify(A.st);A.st=s;if(o!==JSON.stringify(s)){try{if(document.querySelector('.and-p'))shPaint()}catch{}if(s.bil==='granted')Bil?.pushKeep?.()}};
  document.documentElement.classList.add('and');
  window.__tpAnd=async m=>{if(m.r){const f=W.get(m.r);W.delete(m.r);if(m.st)st(m.st);f?.(m);return}
    if(m.t==='st')st(m.st);
    else if(m.t==='git'){const h=String(m.h||'').slice(1);await until(()=>typeof People!=='undefined'&&People.go,8e3);People.go(h)}
    else if(m.t==='red'){const c=People.ringCode();if(c)People.cevap(c,1);People.stopRing()}
    else if(m.t==='bitir'){if(C.in)leave()}
    else if(m.t==='isler')Bil.acts();
    /* bildirimden cevaplandı: hazırlık ekranı yok, doğrudan görüşme (giriş açılınca) */
    else if(m.t==='cevapla'){await until(()=>People.signed,9e3);const dm=await until(()=>dmFor(m.c),1500);People.stopRing();goOda(m.c,{v:m.v?1:0,dm:dm||''})}};
  /* kaydet: tarayıcı “indir”i uygulamada yok → dosya parça parça uygulamaya, o İndirilenler'e yazar */
  async function save(href,name){try{const b=await(await fetch(href)).blob(),u=new Uint8Array(await b.arrayBuffer()),k='d'+Date.now()+n,P=3*131072;let r;
      for(let i=0;i===0||i<u.length;i+=P){const s=u.subarray(i,i+P);let t='';for(let j=0;j<s.length;j+=8192)t+=String.fromCharCode(...s.subarray(j,j+8192));r=await ask({t:'kaydet',k,n:name,ty:b.type||'application/octet-stream',d:btoa(t),son:i+P>=u.length});if(!r.ok)break}
      toast(r.ok?`${name} İndirilenler’e kaydedildi`:'Kaydedilemedi')}catch(e){console.warn(e);toast('Kaydedilemedi')}}
  const dl=a=>a&&a.hasAttribute('download')&&/^(blob:|data:)/.test(a.href);
  const ck=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(dl(this))save(this.href,this.download||'dosya');else ck.call(this)};
  document.addEventListener('click',e=>{const a=e.target.closest?.('a[download]');if(dl(a)&&!e.defaultPrevented){e.preventDefault();save(a.href,a.download||'dosya')}});
  if(!navigator.share)navigator.share=async d=>post({t:'paylas',text:d?.text||d?.title||'',url:d?.url||''});
  /* geri tuşu: açık pencere → kapanır, sohbet/ayar → liste, görüşme ya da ana ekran → uygulama arkaya geçer (görüşme sürer) */
  window.__tpGeri=()=>{if(history.state?.tpOv){history.back();return true}if(C.in&&document.querySelector('.call'))return false;if(/^#ayarlar\/./.test(location.hash)&&!C.in){stGeri();return true}/* ayarların içindeyken bir üst sayfa */if(/^#(aramalar|arkadaslar|ayarlar)$/.test(location.hash)){People.sek('chats');return true}/* öbür sekmelerden Sohbetler'e */if(location.hash.length>1){People.geri();return true}return false};
  /* üst/alt çubuk rengi temayla aynı */
  let tm='';const tema=()=>{const bg=document.querySelector('meta[name=theme-color]')?.content||'',l=document.documentElement.classList.contains('lk-light'),k=bg+l;if(/^#[0-9a-f]{6}$/i.test(bg)&&k!==tm){tm=k;post({t:'tema',bg,acik:l})}};
  new MutationObserver(tema).observe(document.head,{subtree:true,childList:true,attributes:true,attributeFilter:['content']});
  let gr=false;setInterval(()=>{const on=typeof C!=='undefined'&&!!C.in;if(on!==gr){gr=on;let t='';try{t=[...P.values()].map(p=>p.name).join(', ')}catch{}post({t:'gorusme',on,title:t})}},600);
  /* yeni sürüm var mı: açılışta ve 6 saatte bir */
  let yeni='';const bak=async()=>{try{const j=await(await fetch('../../download/toplanti-android.json',{cache:'no-store'})).json();if(/^20\d\d\.\d\d\.\d\d[a-j]$/.test(j.v)&&j.v>A.v&&yeni!==j.v){yeni=j.v;if(!C.in&&!location.hash)route()}}catch{}};
  setTimeout(bak,3000);setInterval(bak,6*3600e3);
  async function guncelle(){toast('Yeni sürüm iniyor…');const r=await ask({t:'guncelle'},180e3);if(!r.ok)toast(r.why||'İndirilemedi','Tarayıcıda indir',()=>post({t:'ac',url:new URL('../../download/Toplanti.apk',location.href).href}))}
  /* Ayarlar › Bildirimler: WhatsApp gibi çalması için telefonun üç izni */
  const row=(k,b,s,ok)=>`<div class="opt"><div><b>${b}</b><small>${s}</small></div>${ok?'<span class="bl-ok">Açık ✓</span>':`<button class="btn sm pri" data-and="${k}">Aç</button>`}</div>`;
  const izinHTML=()=>`<div class="and-p"><span class="lb">Telefonunun izinleri</span>${row('bil','Bildirimler','Mesaj ve aramalar ekrana düşer.',A.st.bil==='granted')}${row('tam','Tam ekran arama','Telefon kilitliyken de arama ekranı açılır.',A.st.tam)}${row('pil','Pil kısıtlaması yok','Telefon uygulamayı uyutup bildirimi geciktirmesin.',A.st.pil)}${Bil.pushOK?'<div class="bl-r"><button class="btn sm sec" data-bl="ptest">Mesaj dene</button><button class="btn sm sec" data-bl="pcall">Arama dene</button><span id="blP" role="status" class="hint"></span></div>':''}</div>`;
  document.addEventListener('click',async e=>{const b=e.target.closest?.('[data-and]');if(!b)return;const k=b.dataset.and;if(k==='gun')guncelle();else if(k==='bil'){const r=await Bil.ask();if(r==='granted')await Bil.pushOn();People.syncNt?.();shPaint()}else post({t:'ayar',k})});
  /* bildirimden yanıt için görünmeden açıldıysa: giriş açılır açılmaz yap */
  if(A.bas)addEventListener('load',async()=>{if(await until(()=>People.signed,30e3))Bil.acts()});
  /* köprü hazır: uygulama bekleyen işleri (cevapla, git) şimdi yollar */
  addEventListener('load',()=>{post({t:'hazir'});tema()});
  return{v:A.v,get st(){return A.st},bas:!!A.bas,post,ask,izinHTML,guncelle,get yeni(){return yeni}}})();
