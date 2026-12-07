/* Toplantı — yeni hesaplar yönetici onayıyla açılır (kullanıcı: “yeni kayıt olan her kullanıcı ilk bana istek gelsin, onaylarsam devam etsin; yönetici sadece ben”).
   Firestore kuralları değiştirilemediği için kayıtlar herkese açık sohbet odası ONAYLA'da kontrol mesajı olarak durur:
   istek  ⁣Q⁣<uid>⁣<ad>  (kişinin kendisi yazar)   ·   karar  ⁣K⁣<uid> onay / ⁣R⁣<uid> ret  (sadece yönetici).
   Yönetici = @max kullanıcı adının sahibi (toplanti_handles/max) ya da ADM. Kararlar yalnız u == yönetici uid olan mesajlardan sayılır;
   Google uid'leri büyük harf içerir ve kurallar başkasının büyük harfli uid'iyle yazmayı engeller → sahte onay yazılamaz.
   Kimler beklemede: profili HİÇ olmayan (yeni) hesap istek yazar; isteği olup onayı olmayan her cihazda bekleme ekranı görür.
   Eski kullanıcıların isteği yoktur → etkilenmez. Hesapsız (misafir) kullanım değişmedi. */
const Onay=(()=>{
  const ROOM='ONAYLA',HANDLE='max',ADM='',Q='⁣';
  let un=null,me=null,ok0=false,fdb=null,adm=lsg0('toplanti:adm',''),reqs=new Map(),dec=new Map(),wantReq=null,seen=new Set();
  function lsg0(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const col=f=>f.collection('toplanti').doc(ROOM).collection('msgs');
  const id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,10);
  async function admUid(f){if(ADM)return ADM;try{const d=await f.collection('toplanti_handles').doc(HANDLE).get();const u=d.exists?String(d.data().u||''):'';if(u){adm=u;localStorage.setItem('toplanti:adm',JSON.stringify(u))}}catch{}return adm}
  const state=u=>!reqs.has(u)?'ok':dec.get(u)?.k==='K'?'ok':dec.get(u)?.k==='R'?'no':'wait';
  function start(u){stop();me=u;Chat.db().then(async f=>{fdb=f;await admUid(f);if(!me)return;
      un=col(f).onSnapshot(s=>{reqs=new Map();dec=new Map();s.forEach(d=>{const x=d.data(),t=String(x.t||'');if(t[0]!==Q)return;const m=/^⁣([QKR])⁣([A-Za-z0-9]{12,40})(?:⁣(.*))?$/s.exec(t);if(!m)return;
          const at=x.at?.toMillis?.()||Date.now();if(m[1]==='Q'){if(x.u===m[2]&&!reqs.has(m[2]))reqs.set(m[2],{n:String(m[3]||x.n||'?').slice(0,40),at})}
          else if(adm&&x.u===adm){const o=dec.get(m[2]);if(!o||o.at<at)dec.set(m[2],{k:m[1],at})}});
        ok0=true;flush();paint()},e=>console.warn('onay',e))})}
  function stop(){try{un?.()}catch{}un=null;me=null;ok0=false;reqs=new Map();dec=new Map();document.querySelector('.onay-bg')?.remove();document.querySelector('.onay-adm')?.remove()}
  /* yeni hesap (profil yok) → istek yaz (zaten varsa yazılmaz) */
  function request(name){if(!me||me.uid===adm||reqs.has(me.uid))return;wantReq=String(name||me.displayName||'Yeni kullanıcı').slice(0,40);flush();paint()}
  function flush(){if(!wantReq||!ok0||!fdb||!me)return;if(reqs.has(me.uid)){wantReq=null;return}const n=wantReq;
    col(fdb).doc(id()).set({u:me.uid,n,t:Q+'Q'+Q+me.uid+Q+n,at:firebase.firestore.FieldValue.serverTimestamp(),re:{}}).then(()=>{wantReq=null}).catch(e=>console.warn('onay isteği',e))}
  function paint(){if(!me)return;const isAdm=adm&&me.uid===adm;
    const st=isAdm?'ok':wantReq&&!reqs.has(me.uid)?'wait':state(me.uid);let bg=document.querySelector('.onay-bg');
    if(st==='ok'){if(bg){bg.remove();if(reqs.has(me.uid))toast('✅ Hesabın onaylandı — hoş geldin!')}}
    else{if(!bg){bg=document.createElement('div');bg.className='onay-bg';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');document.body.append(bg)}
      bg.innerHTML=`<div class="onay-c"><div class="onay-ic" aria-hidden="true">${st==='no'?'🚫':'⏳'}</div><h2>${st==='no'?'Başvurun onaylanmadı':'Onay bekleniyor'}</h2>
        <p>${st==='no'?'Yönetici bu hesabın açılmasını onaylamadı. Hesapsız olarak toplantılara bağlantıyla katılabilirsin.':'Hesabın yöneticiye gönderildi. Onaylanınca bu ekran kendiliğinden kalkar — sayfayı açık bırakabilirsin.'}</p>
        <button type="button" class="btn sec" data-onay="out">Çıkış yap</button></div>`;
      bg.querySelector('[data-onay=out]').onclick=()=>{try{People.signOut()}catch{}stop()}}
    let a=document.querySelector('.onay-adm');const pend=isAdm?[...reqs].filter(([u])=>state(u)==='wait'):[];
    if(!pend.length){a?.remove();return}
    for(const [u,r] of pend)if(!seen.has(u)){seen.add(u);try{Bil?.play?.('notify')}catch{}}
    if(!a){a=document.createElement('div');a.className='onay-adm';a.setAttribute('role','region');a.setAttribute('aria-label','Onay bekleyen hesaplar');document.body.append(a);
      a.addEventListener('click',e=>{const b=e.target.closest('[data-ok]');if(!b)return;b.disabled=true;Chat.db().then(f=>col(f).doc(id()).set({u:me.uid,n:'Yönetici',t:Q+b.dataset.ok+Q+b.dataset.u,at:firebase.firestore.FieldValue.serverTimestamp(),re:{}})).catch(()=>{b.disabled=false;toast('Kaydedilemedi — internetini kontrol et')})})}
    a.innerHTML=`<b class="onay-h">🛂 Onay bekleyen ${pend.length} hesap</b>${pend.map(([u,r])=>`<div class="onay-r"><span>${esc(r.n)}<small>${new Date(r.at).toLocaleString('tr-TR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</small></span><button class="btn sm pri" data-ok="K" data-u="${u}">Onayla</button><button class="btn sm sec" data-ok="R" data-u="${u}">Reddet</button></div>`).join('')}`}
  return{start,stop,request,get admin(){return adm},state}})();
