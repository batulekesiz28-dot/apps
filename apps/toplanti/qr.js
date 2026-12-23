/* QR ile giriş (2026-12-10, kullanıcı: “karekodla hesap açabilme getir, telefonda varsa”) — WhatsApp Web / Discord gibi.
   Bilgisayar (girişsiz): `QRLogin.show()` → ECDH P-256 anahtar çifti + 6 harfli kod; sig odası toplanti/<KOD>/sig'e {f:'qrpc', z:{t:'qrk',p:açık anahtar,d:cihaz,x:bitiş}} yazar,
   ekranda kod + `#qr=<KOD>` adresinin karekodu (vendor/qr/qrcode.js, MIT). 3 dk'da bir yenilenir.
   Telefon (girişli): karekodu okutunca açılan `#qr=<KOD>` ya da Ayarlar › Hesap › “Bilgisayarda giriş yap” (kod yaz / kamerayla okut — BarcodeDetector) → `phone(kod)`:
   odadaki açık anahtarı bulur, ONAY ister, oturumu (`currentUser.toJSON()`: yenileme anahtarı dahil) geçici anahtarla şifreleyip (ECDH → AES-GCM) {f:'qrph', z:{t:'qrt',p,iv,c}} yazar.
   Reddederse {t:'qrno'}. Bilgisayar çözer, Firebase'in kendi kayıt yerine (`firebase:authUser:<apiKey>:toplanti`, localStorage) yazar, sayfayı yeniler → SDK oturumu oradan açar.
   Sunucuya şifresiz hiçbir şey gitmez; kodu bilen biri bile anahtarı çözemez. Kural değişikliği gerekmez (sig odası zaten var). */
const QRLogin=(()=>{
  const $=(s,r=document)=>r.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const b64=b=>{const u=new Uint8Array(b);let s='';for(const x of u)s+=String.fromCharCode(x);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
  const ub64=s=>Uint8Array.from(atob(String(s).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  const AL='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',rnd=(n,a)=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>a[x%a.length]).join('');
  const code6=()=>rnd(6,AL),rid=()=>rnd(14,'abcdefghijklmnopqrstuvwxyz0123456789');
  const TTL=180e3,sigc=(f,c)=>f.collection('toplanti').doc(c).collection('sig');
  const say=t=>{try{toast(t)}catch{}};
  const devName=()=>{const ua=navigator.userAgent,os=/Windows/.test(ua)?'Windows':/Android/.test(ua)?'Android':/iPhone|iPad/.test(ua)?'iPhone / iPad':/Mac OS X/.test(ua)?'Mac':/Linux|CrOS/.test(ua)?'Linux':'Bilgisayar',
    br=typeof And!=='undefined'&&And?'Toplantı uygulaması':window.tpNative?'Toplantı uygulaması':/Edg\//.test(ua)?'Edge':/OPR\//.test(ua)?'Opera':/Firefox\//.test(ua)?'Firefox':/Chrome\//.test(ua)?'Chrome':/Safari\//.test(ua)?'Safari':'tarayıcı';return os+' · '+br};
  const ECDH={name:'ECDH',namedCurve:'P-256'};
  const aes=async(priv,raw)=>crypto.subtle.deriveKey({name:'ECDH',public:await crypto.subtle.importKey('raw',raw,ECDH,false,[])},priv,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  let qrLib=null;const lib=()=>qrLib||(qrLib=new Promise((y,n)=>{if(window.qrcode)return y();const s=document.createElement('script');s.src='vendor/qr/qrcode.js?v=1';s.onload=y;s.onerror=()=>{qrLib=null;n(new Error('qr'))};document.head.append(s)}));
  const svgOf=t=>{const q=qrcode(0,'M');q.addData(t);q.make();return q.createSvgTag({cellSize:4,margin:2,scalable:true})};
  const linkOf=c=>location.origin+location.pathname+'#qr='+c;
  const sheet=(cls,html)=>{document.querySelector('.qr-bg')?.remove();const bg=document.createElement('div');bg.className='sh-bg qr-bg '+cls;
    const [h,b]=html.split('<!--b-->');bg.innerHTML=`<div class="sh qr-sh" role="dialog" aria-modal="true" aria-labelledby="qrT"><div class="sh-h">${h}<button type="button" class="sd-x" data-qr="x" aria-label="Kapat">${typeof ic==='function'?ic('x'):'✕'}</button></div><div class="sh-b">${b||''}</div></div>`;
    document.body.append(bg);bg.addEventListener('click',e=>{if(e.target===bg||e.target.closest('[data-qr=x]'))bg._close?.()});return bg};
  const kd=bg=>{const f=e=>{if(e.key==='Escape'&&bg.isConnected){e.preventDefault();bg._close?.()}};document.addEventListener('keydown',f);return()=>document.removeEventListener('keydown',f)};

  /* ── bilgisayar: karekodu göster, telefondan gelen oturumu al ── */
  /* o.app (Android uygulaması, android.js): Google uygulama içindeki pencerede girişe izin vermiyor → aynı şifreli aktarım, karekod yerine telefonun
     tarayıcısı `#qr=<KOD>&uyg` ile açılır; orada onaylanınca oturum uygulamaya gelir. Kod 10 dk geçerli (tarayıcıda Google girişi sürebilir). */
  async function show(o={}){if(typeof Chat==='undefined')return;const app=!!o.app,ttl=app?600e3:TTL;let opened=false;
    const bg=sheet('qr-pc',app?`<h2 id="qrT">Google ile giriş</h2><!--b--><p class="qr-d">Tarayıcın açılacak. Orada hesabını seçip <b>Giriş yap</b>’a dokun, sonra bu uygulamaya dön.</p>
      <div class="qr-box" hidden><div class="qr-im"></div><b class="qr-k"></b></div>
      <div class="qr-a"><button type="button" class="btn pri" data-qr="web" disabled>Tarayıcıyı aç</button></div><p class="qr-st" role="status" aria-live="polite">Hazırlanıyor…</p>`:`<h2 id="qrT">Telefonla giriş</h2><!--b--><p class="qr-d">Telefonunda Toplantı'ya girdiysen bu karekodu telefonun kamerasıyla okut. Bilgisayarda da aynı hesapla girersin.</p>
      <div class="qr-box"><div class="qr-im" aria-hidden="true"><span class="qr-ld">Hazırlanıyor…</span></div><div class="qr-kw"><small>ya da telefonda bu kodu yaz</small><b class="qr-k" aria-label="Giriş kodu"></b></div></div>
      <ol class="qr-s"><li>Telefonda kamerayı aç, karekodu okut.</li><li>Açılan sayfada <b>Giriş yap</b>'a dokun.</li></ol>
      <p class="qr-alt">Kamera okumazsa: telefonda Ayarlar › Hesap › <b>Bilgisayarda giriş yap</b>, sonra kodu yaz.</p><p class="qr-st" role="status" aria-live="polite"></p>`);
    let off=null,tm=0,mine=null,f=null,code='',dead=false;const unk=kd(bg);
    const st=t=>{const e=$('.qr-st',bg);if(e)e.textContent=t};
    const clean=()=>{try{off?.()}catch{}off=null;clearTimeout(tm);if(f&&code&&mine)sigc(f,code).doc(mine).delete().catch(()=>{});mine=null};
    bg._close=()=>{dead=true;clean();unk();bg.remove()};
    if(app)$('[data-qr=web]',bg).onclick=()=>And.post({t:'ac',url:linkOf(code)+'&uyg'});
    async function gen(){clean();if(dead)return;try{if(!app)await lib();f=await Chat.db()}catch{st('Bağlanılamadı. İnternetini kontrol et.');return}
      const kp=await crypto.subtle.generateKey(ECDH,false,['deriveKey']),pub=b64(await crypto.subtle.exportKey('raw',kp.publicKey));code=code6();mine=rid();
      try{await sigc(f,code).doc(mine).set({f:'qrpc',to:'',z:JSON.stringify({t:'qrk',p:pub,d:devName(),x:Date.now()+ttl}),at:firebase.firestore.FieldValue.serverTimestamp()})}catch(e){st('Kod oluşturulamadı: '+(e.code||e.message));return}
      if(dead){clean();return}
      if(app){const w=$('[data-qr=web]',bg);w.disabled=false;if(!opened){opened=true;w.click()}}else $('.qr-im',bg).innerHTML=svgOf(linkOf(code));$('.qr-k',bg).textContent=code.slice(0,3)+' '+code.slice(3);st('');
      const t0=Date.now(),c0=code;
      off=sigc(f,code).onSnapshot(sn=>sn.docChanges().forEach(async ch=>{if(ch.type!=='added')return;const d=ch.doc.data();if(d.f!=='qrph')return;let z;try{z=JSON.parse(d.z)}catch{return}
        ch.doc.ref.delete().catch(()=>{});
        if(z.t==='qrno'){st('Telefonda reddedildi.');return}
        if(z.t!=='qrt')return;
        try{const k=await aes(kp.privateKey,ub64(z.p)),pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:ub64(z.iv)},k,ub64(z.c)),u=JSON.parse(new TextDecoder().decode(pt));
          if(!u||typeof u.uid!=='string'||!u.stsTokenManager?.refreshToken)throw new Error('eksik');
          await take(u);st('Giriş yapıldı — açılıyor…');$('.qr-box',bg)?.classList.add('ok');clean();setTimeout(()=>location.reload(),700)}
        catch(e){console.warn('qr',e);st('Oturum alınamadı. Yeni kodla tekrar dene.');gen()}}),()=>st('Bağlantı koptu.'));
      tm=setTimeout(()=>{if(!dead&&code===c0)gen()},ttl-Math.max(0,Date.now()-t0))}
    gen()}
  /* oturumu Firebase'in kendi kayıt yerine yaz: sayfa yenilenince SDK oradan açar (yenileme anahtarıyla) */
  async function take(u){const app=await Chat.fb(),key=app.options.apiKey,name=app.name;const o={...u,apiKey:key,appName:name};
    try{await app.auth().signOut()}catch{}localStorage.setItem(`firebase:authUser:${key}:${name}`,JSON.stringify(o))}

  /* ── telefon: kodu bul, onay iste, oturumu şifreli gönder ── */
  async function phone(raw,uy){const code=String(raw||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length!==6){say('Kod 6 harf olmalı');return}
    if(typeof Chat==='undefined')return;let app,f;try{app=await Chat.fb();f=await Chat.db()}catch{say('Bağlanılamadı. İnternetini kontrol et.');return}
    const auth=app.auth(),u=auth.currentUser||await new Promise(r=>{const o=auth.onAuthStateChanged(x=>{o();r(x)});setTimeout(()=>r(auth.currentUser),6000)});
    if(!u){const bg=sheet('qr-ph',uy?`<h2 id="qrT">Google ile giriş yap</h2><!--b--><p class="qr-d">Hesabını burada seç, sonra uygulamaya kendiliğinden geçer.</p><div class="qr-a"><button type="button" class="btn pri" data-qr="in">Google ile giriş yap</button></div>`:`<h2 id="qrT">Önce bu telefonda giriş yap</h2><!--b--><p class="qr-d">Bilgisayara hesabını açmak için telefonda Google ile girmiş olman gerekir. Giriş yaptıktan sonra karekodu yeniden okut.</p><div class="qr-a"><button type="button" class="btn pri" data-qr="in">Google ile giriş yap</button></div>`);
      const unk=kd(bg);bg._close=()=>{unk();bg.remove()};$('[data-qr=in]',bg).onclick=()=>{bg._close();if(uy){const o=auth.onAuthStateChanged(x=>{if(x){o();setTimeout(()=>phone(raw,uy),600)}});People.signIn()}else document.querySelector('[data-p=signin]')?.click()};return}
    let k=null;try{const sn=await sigc(f,code).get();sn.forEach(d=>{const x=d.data();if(x.f!=='qrpc')return;try{const z=JSON.parse(x.z);if(z.t==='qrk'&&z.x>Date.now()&&(!k||z.x>k.x))k=z}catch{}})}catch{}
    if(!k){say('Kod bulunamadı ya da süresi doldu. Bilgisayardaki yeni kodu okut.');return}
    const bg=sheet('qr-ph',`<h2 id="qrT">${uy?'Uygulamada':'Bilgisayarda'} giriş yapılsın mı?</h2><!--b-->
      <div class="qr-dv"><b>${esc(k.d||'Bilgisayar')}</b><small>${esc(u.displayName||u.email||'Hesabın')} hesabıyla girecek</small></div>
      <p class="qr-w">${uy?'Bunu <b>sen</b>, bu telefondaki Toplantı uygulamasından başlattıysan onayla. Bağlantıyı başkası gönderdiyse reddet — hesabına girer.':'Sadece <b>kendi</b> bilgisayarındaki kodu onayla. Biri sana bir karekod okutup “onayla” diyorsa reddet — hesabına girer.'}</p>
      <div class="qr-a"><button type="button" class="btn sec" data-qr="no">Reddet</button><button type="button" class="btn pri" data-qr="ok">Giriş yap</button></div>`);
    const unk=kd(bg);bg._close=()=>{unk();bg.remove()};$('[data-qr=ok]',bg).focus();
    const put=z=>sigc(f,code).doc(rid()).set({f:'qrph',to:'',z:JSON.stringify(z),at:firebase.firestore.FieldValue.serverTimestamp()});
    $('[data-qr=no]',bg).onclick=()=>{put({t:'qrno'}).catch(()=>{});bg._close();say('Reddedildi')};
    $('[data-qr=ok]',bg).onclick=async e=>{const b=e.currentTarget;b.disabled=true;b.textContent='Gönderiliyor…';
      try{await u.getIdToken();const kp=await crypto.subtle.generateKey(ECDH,true,['deriveKey']),key=await aes(kp.privateKey,ub64(k.p)),iv=crypto.getRandomValues(new Uint8Array(12));
        const c=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(u.toJSON())));
        await put({t:'qrt',p:b64(await crypto.subtle.exportKey('raw',kp.publicKey)),iv:b64(iv),c:b64(c)});bg._close();if(uy)back();else say('Bilgisayarda giriş yapıldı')}
      catch(err){console.warn('qr',err);b.disabled=false;b.textContent='Giriş yap';say('Gönderilemedi: '+(err.code||err.message||'hata'))}}}

  /* uygulamaya oturum gitti: uygulamaya dön. Bu tarayıcının bildirimi kapanır (yoksa her mesaj iki kez gelirdi) */
  function back(){try{if(Bil.pushOK)Bil.pushOff()}catch{}const bg=sheet('qr-ph',`<h2 id="qrT">Giriş yapıldı ✓</h2><!--b--><p class="qr-d">Toplantı uygulamasında hesabın açıldı. Bildirimler artık oradan gelecek.</p><div class="qr-a"><a class="btn pri" href="toplanti://don">Uygulamaya dön</a></div>`);const unk=kd(bg);bg._close=()=>{unk();bg.remove()};setTimeout(()=>{location.href='toplanti://don'},350)}

  /* telefonda elle: kodu yaz ya da kamerayla okut */
  function enter(){const cam='BarcodeDetector' in window;
    const bg=sheet('qr-en',`<h2 id="qrT">Bilgisayarda giriş yap</h2><!--b--><p class="qr-d">Bilgisayarda Toplantı'da <b>Telefonla giriş</b>'e bas. Çıkan kodu buraya yaz${cam?' ya da karekodu okut':''}.</p>
      <form class="qr-f"><input class="in mono" name="k" maxlength="7" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC 123" aria-label="Bilgisayardaki kod"><button class="btn pri">Devam</button></form>
      ${cam?'<button type="button" class="btn sec qr-cb" data-qr="cam">Kamerayla okut</button><video class="qr-v" playsinline muted hidden></video>':''}`);
    let stream=null,loop=0;const stop=()=>{cancelAnimationFrame(loop);stream?.getTracks().forEach(t=>t.stop());stream=null};
    const unk=kd(bg);bg._close=()=>{stop();unk();bg.remove()};const inp=$('input',bg);setTimeout(()=>inp.focus(),60);
    $('form',bg).onsubmit=e=>{e.preventDefault();const v=inp.value;bg._close();phone(v)};
    const cb=$('[data-qr=cam]',bg);if(cb)cb.onclick=async()=>{const v=$('.qr-v',bg);try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});v.srcObject=stream;v.hidden=false;await v.play();cb.hidden=true;
      const det=new BarcodeDetector({formats:['qr_code']});const tick=async()=>{if(!bg.isConnected)return;try{const r=await det.detect(v);const m=r.map(x=>/#qr=([A-Z0-9]{6})/i.exec(x.rawValue||'')).find(Boolean);if(m){bg._close();phone(m[1]);return}}catch{}loop=requestAnimationFrame(tick)};tick()}
      catch{say('Kamera açılamadı — kodu yazabilirsin')}}}

  /* #qr=<KOD> ile açıldıysa (telefon kamerası) — adresi hemen temizle ki uygulamanın yönlendirmesi karışmasın */
  function fromHash(){const m=/^#qr=([A-Za-z0-9]{6})(&uyg)?$/.exec(location.hash);if(!m)return;try{history.replaceState(null,'',location.pathname+location.search)}catch{}setTimeout(()=>phone(m[1],!!m[2]),900)}
  fromHash();addEventListener('hashchange',fromHash);
  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-qrpc],[data-qrp]');if(!b)return;e.preventDefault();if(b.matches('[data-qrpc]'))show();else enter()});
  return{show,phone,enter,svg:async t=>{await lib();return svgOf(t)}}
})();
