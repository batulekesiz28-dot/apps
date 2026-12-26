/* Toplantı — hesap, profil, arkadaşlar, özel mesaj listesi, gelen arama (WhatsApp / Discord / Teams karışımı, sade).
   Giriş: Google (Firebase Auth, ayrı uygulama adı 'toplanti'; herkes kendi Google hesabıyla). Giriş zorunlu DEĞİL: misafir toplantıya ve grup sohbetine yine katılır.
   Veri (docs/firestore.rules):
     toplanti_users/<uid> {n ad, h kullanıcı adı, ph foto (256px JPEG dataURL ya da Google foto adresi), on son görülme, at}
     toplanti_handles/<h> {u}  — kullanıcı adı tekil (belge kimliği)
     toplanti_users/<uid>/friends/<öbürü> {s out|in|ok, at}  — iki tarafa birlikte yazılır (batch)
     toplanti_users/<uid>/rooms/<KOD> {at}  — grup listesi cihazlar arası
     özel mesajlar chat.js: 'dm:<uidA>_<uidB>' → toplanti_dm/<çift>
   Arayüz: .shell = sol kenar çubuğu .sb (Sohbetler | Arkadaşlar) + sağ bölme .pane (sohbet ya da karşılama); telefonda tek bölme.
   Ana betiğin yardımcılarını (C, $, $$, esc, ic, avatar, toast, lsg, lss, RM, MOBILE, newCode, fmtCode, parseCode, link) ÇALIŞIRKEN kullanır. */
/* 2026.12.23a'dan önceki uygulama kendini güncelleyemez → içindeyken bile “Yeni sürüm” düğmesi görünür (index.html instSheet) */
/* Android mi? “Masaüstü sitesi” kipinde ve tablette tarayıcı kendini Linux diye tanıtır → dokunmatik Linux da Android sayılır */
window.isDroid=()=>/Android/.test(navigator.userAgent)||/Linux/.test(navigator.userAgent)&&navigator.maxTouchPoints>0&&matchMedia('(pointer:coarse)').matches;
window.exeOld=()=>typeof window.tpNative==='function'&&String(window.__tpNativeVer||'')<'2026.12.23a';
const People=(()=>{
  const ST={auth:null,user:null,me:null,meOk:false,ready:false,friends:new Map(),fsBoot:false,prof:new Map(),want:new Set(),pun:new Map(),un:[],
    tab:(()=>{if(matchMedia('(max-width:760px)').matches)return'chats';try{return JSON.parse(localStorage.getItem('toplanti:tab'))||'chats'}catch{return'chats'}})(),open:'',pendAdd:'',pa:null,skel:'',pt:0,err:''};
  const HRX=/^[a-z0-9_.]{3,20}$/,AUID=/^[A-Za-z0-9]{20,40}$/;
  const FSV=()=>firebase.firestore.FieldValue;
  const users=f=>f.collection('toplanti_users'),fr=(f,a,b)=>users(f).doc(a).collection('friends').doc(b);
  const me=()=>ST.user?.uid||'';
  const dmKey=u=>'dm:'+[me(),u].sort().join('_');
  const otherOf=k=>String(k).slice(3).split('_').find(x=>x!==me())||'';
  /* adres aynıysa hashchange olmaz → sayfa değişmezdi (ör. ana ekrandan aynı DM'ye dönüş, bildirimden açış): o zaman yönlendirmeyi elle çalıştır */
  const go=h=>{h=String(h).replace(/^#/,'');if(location.hash.replace(/^#/,'')===h){if(typeof route==='function')route();return}
    /* telefonda adres beklemeden değişir (hashchange sırasını beklemek zayıf telefonda ~50 ms); açık menünün geçmiş kaydı varsa onun yerine geçer */
    if(FNAR.matches){const ov=history.state?.tpOv;history[ov?'replaceState':'pushState'](null,'',h?'#'+h:location.pathname+location.search);/* açık pencere yeni ekranın üstünde kalmasın (tarayıcı adres değişince popstate de yollar) */if(ov)dispatchEvent(new PopStateEvent('popstate',{state:null}));dispatchEvent(new HashChangeEvent('hashchange'))}else location.hash=h};
  const goC=k=>go(k.startsWith('dm:')?'dm='+otherOf(k):'sohbet='+k);
  /* 📱 TELEFON SEKMELERİ (2026-12-25, kullanıcı: “WhatsApp / Telegram tarzı, ana menüdeki her şeye ulaşayım”): altta dört sekme, her birinin adresi var
     (Sohbetler boş · #aramalar · #arkadaslar · #ayarlar) → geri tuşu her sekmeden Sohbetler'e, sohbetten geldiğin sekmeye döner.
     Bilgisayarda bunlar yok; oranın üst sekmeleri (Sohbetler · Gruplar · Arkadaşlar) toplanti:tab'da saklanır. */
  const SEK={calls:'aramalar',friends:'arkadaslar',set:'ayarlar'},SEKAD={chats:'Sohbetler',calls:'Aramalar',friends:'Arkadaşlar',set:'Ayarlar'};
  const sekAdr=()=>{const h=location.hash.slice(1);return Object.keys(SEK).find(k=>SEK[k]===h)||'chats'};
  /* geçmişte bir önceki kayıt bizim hangi adresimiz? (Navigation API; bilinmiyorsa null) */
  const onceki=()=>{try{const n=window.navigation,i=n.currentEntry.index,e=i>0&&n.entries()[i-1],u=e&&new URL(e.url);return u&&u.pathname===location.pathname?u.hash.slice(1):null}catch{return null}};
  let gBek=null;addEventListener('popstate',()=>{const g=gBek;gBek=null;if(g?.t)setTimeout(()=>sekGo(g.t),0)});
  function sekGo(t){if(!FNAR.matches){ST.tab=t;lss('toplanti:tab',t);if(location.hash)go('');else paint();return}
    if(gBek){gBek.t=t;return}/* geçmişte geri dönüş sürüyor: bitince o sekmeye */
    const ev=$('#app>.shell')&&!$('#app>.shell.open'),on=ST.tab;if(ev&&t===on&&t===sekAdr()){$('#sbl')?.scrollTo({top:0,behavior:RM()?'auto':'smooth'});return}
    if(ST.q){ST.q='';const q=$('#sbq');if(q)q.value='';const x=$('.sb-qx');if(x)x.hidden=true}$('.sb-fab')?.classList.remove('az');
    /* Sohbetler'e dönüş: oradan geldiysek geçmişte geri (kayıt birikmez); ekran beklemeden değişir */
    if(t==='chats'&&ev&&onceki()===''){ST.tab=t;paint();sekKay(on,t);const g=gBek={};setTimeout(()=>{if(gBek===g)gBek=null},500);history.back();return}
    const u=SEK[t]?'#'+SEK[t]:location.pathname+location.search;history[ev&&on==='chats'&&!history.state?.tpOv?'pushState':'replaceState'](null,'',u);if(ev){route();sekKay(on,t)}else GEC.git()}
  /* sekme geçişi: gelen liste gittiğin yönden kısa kayar (tek katman, ekran kartında; liste çizildikten sonra başlar → takılmaz) */
  function sekKay(a,b){if(RM()||a===b)return;const S=Object.keys(SEKAD),y=S.indexOf(b)>S.indexOf(a)?24:-24;$('#sbl')?.animate([{opacity:0,transform:`translateX(${y}px)`},{opacity:1,transform:'none'}],{duration:190,easing:'cubic-bezier(.2,.8,.2,1)'})}
  /* sohbetten / sayfadan geri: gelinen sekmeye */
  function geri(){if(!FNAR.matches){go('');return}const o=onceki();if(o!==null&&/^(|aramalar|arkadaslar|ayarlar)$/.test(o)){GEC.kapa();history.back();return}go(SEK[ST.tab]||'')}
  const norm=d=>({n:String(d?.n||'').slice(0,40),h:String(d?.h||''),hd:d?.hd&&String(d.hd).toLowerCase()===String(d?.h||'')?String(d.hd):String(d?.h||''),ph:/^(data:image\/|https:\/\/)/.test(d?.ph||'')?String(d.ph):'',on:d?.on?.toMillis?.()||0,st:['busy','dnd'].includes(d?.st)?d.st:'',cl:d?.cl?.toMillis?.()||0,nt:/^tp[a-z0-9]{18,40}$/.test(d?.nt||'')?d.nt:'',gm:String(d?.gm||'').slice(0,60),ga:d?.ga?.toMillis?.()||0,gx:d?.gx?.toMillis?.()||0,aw:d?.aw===true,nc:/^#[0-9a-f]{6}$/i.test(d?.nc||'')?d.nc.toLowerCase():'',bd:/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(d?.bd||'')?d.bd:'',sm:/^\d{17}$/.test(d?.sm||'')?d.sm:''});
  /* Steam'i arkadaşlara göster (2026-12-10): profil alanı sm (steamID64). Sunucu kuralı sm'yi henüz tanımıyorsa (docs/firestore.rules yayınlanmadıysa)
     yedek: kişiye özgü kodlu toplanti/<stmCode>/meta/info {n:'stm:<id>:<uid ilk 8>'} — okurken uid öneki doğrulanır. */
  const stmCode=u=>{let h=2166136261;for(const c of 'stm:'+u)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;let x=h.toString(36).toUpperCase();for(const c of u.slice(-4))x+=(c.charCodeAt(0)%36).toString(36).toUpperCase();return x.slice(-6).padStart(6,'S')};
  async function steamSet(id,force){if(!ST.user||!ST.me)return;id=/^\d{17}$/.test(id||'')?id:'';const pub=lsg('toplanti:stmpub',null);
    if(!force&&pub&&pub.u===me()&&pub.v===id)return;const f=await Chat.db(),u=me();
    const fb=f.collection('toplanti').doc(stmCode(u)).collection('meta').doc('info').set({n:id?`stm:${id}:${u.slice(0,8)}`:'',at:FSV().serverTimestamp()}).then(()=>1,()=>0);
    const pr=users(f).doc(u).update({sm:id||FSV().delete()}).then(()=>1,()=>0);
    const [a,b]=await Promise.all([fb,pr]);if(a||b){lss('toplanti:stmpub',{u,v:id});SMC.delete(u)}}
  const SMC=new Map();
  async function steamOf(u){if(!u)return'';if(u===me()&&window.Steam?.id)return window.Steam.id;const p=profOf(u);if(p?.sm)return p.sm;const c=SMC.get(u);if(c&&Date.now()-c.at<5*60e3)return c.v;
    let v='';try{const f=await Chat.db(),d=await f.collection('toplanti').doc(stmCode(u)).collection('meta').doc('info').get();const m=/^stm:(\d{17}):(.{1,8})$/.exec(d.exists?d.data().n||'':'');if(m&&m[2]===u.slice(0,8))v=m[1]}catch{}
    SMC.set(u,{v,at:Date.now()});return v}
  /* adının rengi (WhatsApp grubundaki gibi, koyu zeminde okunur) + doğum günü */
  const NCOL=['#ff6b6b','#ff9f43','#feca57','#7bed9f','#1dd1a1','#48dbfb','#54a0ff','#a29bfe','#d6a2e8','#ff9ff3','#f8a5c2','#c8d6e5']; /* küçük harf: Firestore kuralı ^#[0-9a-f]{6}$ */
  const AYLAR=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
  const profOf=u=>u===me()?ST.me:ST.prof.get(u);
  const colOf=u=>profOf(u)?.nc||'',bdOf=u=>profOf(u)?.bd||'';
  const mmdd=d=>String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const bdToday=u=>!!bdOf(u)&&bdOf(u)===mmdd(new Date());
  const bdTxt=b=>{const[m,d]=String(b).split('-').map(Number);return m&&d?d+' '+AYLAR[m-1]:''};
  /* doğum gününe kaç gün (0 = bugün) */
  const bdIn=b=>{if(!b)return 99;const[m,d]=b.split('-').map(Number),n=new Date(),t0=new Date(n.getFullYear(),n.getMonth(),n.getDate());let x=new Date(n.getFullYear(),m-1,d);if(x<t0)x=new Date(n.getFullYear()+1,m-1,d);return Math.round((x-t0)/864e5)};
  const nameOf=u=>ST.prof.get(u)?.n||'';
  const online=u=>{const p=ST.prof.get(u);return!!p&&!p.aw&&Date.now()-(p.on||0)<150e3};
  /* şu an oynadığı oyun: gx = geçerlilik sonu (Jarvis'ten gelirse birkaç dakikada bir uzar; elle yazılırsa 4 saat) */
  const gameOf=u=>{const p=u===me()?ST.me:ST.prof.get(u);return p?.gm&&(p.gx?p.gx>Date.now():Date.now()-(p.ga||0)<10*60e3)?p.gm:''};
  /* durum: kullanıcının seçtiği (Müsait / Meşgul / Rahatsız etmeyin) + kendiliğinden “Görüşmede” (cl: görüşmedeyken her dakika yenilenir) */
  const STN={on:'çevrimiçi',busy:'Meşgul',call:'Görüşmede',dnd:'Rahatsız etmeyin',away:'Dışarıda'};
  /* Dışarıda (Discord'daki boşta/ay): aw işaretli ama sayfası açık (on taze) → sarı ay; sayfa kapalıysa on eskir → çevrimdışı */
  const stOf=u=>{const p=ST.prof.get(u);if(!p||Date.now()-(p.on||0)>=150e3)return'';if(p.st==='dnd')return'dnd';if(Date.now()-(p.cl||0)<150e3)return'call';if(p.aw)return'away';return p.st==='busy'?'busy':'on'};
  const dot=u=>{const s=stOf(u);return s?`<i class="sb-on ${s}" aria-label="${STN[s]}"></i>`:''};
  const seenTxt=u=>{const p=ST.prof.get(u);if(!p)return'';const g=gameOf(u);if(g)return'🎮 '+g+' oynuyor';if(online(u))return STN[stOf(u)];return p.on?'son görülme '+Chat.when(p.on).toLocaleLowerCase('tr'):'@'+p.h};
  const GG='<svg class="i gg" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" stroke="none" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z"/><path fill="#34A853" stroke="none" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z"/><path fill="#FBBC05" stroke="none" d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2z"/><path fill="#EA4335" stroke="none" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10C7.2 7.7 9.4 6 12 6z"/></svg>';
  const PI={tag:'<path d="M4 5.5v6l8.5 8.5 7-7L11 4.5H5a1 1 0 0 0-1 1z"/><circle cx="8.2" cy="8.7" r="1.1"/>',chat:'<path d="M20 11.5a8 8 0 0 1-11.6 7.2L4 20l1.3-4A8 8 0 1 1 20 11.5z"/>',sbar:'<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M9.5 4.5v15"/>',pen:'<path d="M14.6 5.4l4 4L9 19H5v-4z"/><path d="M12.6 7.4l4 4"/>',plus:'<path d="M12 5.5v13M5.5 12h13"/>',group:'<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="16.8" cy="9.2" r="2.5"/><path d="M15.8 14.1c2.4.1 4.2 1.7 4.7 4.4"/>',
    add:'<circle cx="9.5" cy="8.5" r="3.3"/><path d="M3.5 19c.6-3.2 3-5 6-5s5.4 1.8 6 5M18.5 8v6M15.5 11h6"/>',link:'<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2"/>',key:'<path d="M4 12h9M9.5 8.5 13 12l-3.5 3.5"/><path d="M14 4.5h4.5a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5H14"/>',
    msg:'<path d="M4.5 5.5h15v10.5H10L5.5 19.5v-3.5h-1z"/>',check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',cam:'<path d="M4 8.5h3l1.5-2h7l1.5 2h3v10H4z"/><circle cx="12" cy="13" r="3.2"/>',
    yaz:'<path d="M20 11.5a8 8 0 0 1-11.6 7.2L4 20l1.3-4A8 8 0 1 1 20 11.5z"/><path d="M12 8.4v6.2M8.9 11.5h6.2"/>',ok1:'<path d="M7 17 17 7M9 7h8v8"/>',ok2:'<path d="M17 7 7 17M15 17H7V9"/>'};
  const pi=(k,c='')=>`<svg class="i ${c}" data-i="${k}" viewBox="0 0 24 24" aria-hidden="true">${PI[k]}</svg>`;

  /* ── giriş ── */
  const watchList=()=>{const r=Chat.rooms().filter(x=>!x.c.startsWith('dm:'));[...r.filter(x=>pinK(x.c)),...r.filter(x=>!pinK(x.c)).slice(0,15)].forEach(x=>Chat.watch(x.c,25))};
  async function start(){Chat.info=info;Chat.call=call;Chat.onKicked=(c,open)=>{Chat.forget(c);bury(c);cloudForget(c);if(open)toast('Bu gruba artık erişimin yok')};Chat.onTrack=c=>{ungone(c);(ST.tk||(ST.tk={}))[c]=Date.now();if(ST.user)cloudTrack(c);else if(/^[A-Z0-9]{6}$/.test(c)){const p=lsg('toplanti:cpend',[])||[];if(!p.includes(c))lss('toplanti:cpend',[c,...p].slice(0,40))}};watchList();
    try{const app=await Chat.fb();await Chat.db();ST.auth=app.auth();
      if(window.TP_DENETIM){onUser(null);return} /* denetim: gerçek hesap kullanılmaz, misafir gibi */
      ST.auth.getRedirectResult().catch(authErr);ST.auth.onAuthStateChanged(onUser)}
    catch(e){console.warn('giriş',e);authRetry()}}
  /* açılışta Firebase/sunucu yüklenemedi (ağ dalgası): hemen “giriş yap” gösterme — “Bağlanıyor…” kalır, artan aralıkla yeniden dener;
     4 denemeden sonra misafir görünümüne düşer ama denemeyi sürdürür (kullanıcı: “sürekli giriş istiyor”) */
  let arN=0;function authRetry(){arN++;if(arN>=4&&!ST.ready){ST.ready=true;paint()}
    setTimeout(async()=>{if(ST.auth)return;try{const app=await Chat.fb();await Chat.db();ST.auth=app.auth();ST.auth.getRedirectResult().catch(authErr);ST.auth.onAuthStateChanged(onUser)}catch(e){console.warn('giriş',e);authRetry()}},Math.min(30e3,1500*2**arN))}
  function authErr(e){if(!e||/cancelled|closed-by-user|popup-closed/.test(e.code||''))return;console.warn('giriş',e);
    toast(e.code==='auth/unauthorized-domain'?'Bu adreste giriş açık değil.':e.code==='auth/network-request-failed'?'İnternet bağlantısı yok, giriş yapılamadı.':'Giriş yapılamadı: '+(e.message||e.code))}
  async function signIn(){if(typeof And!=='undefined'&&And){QRLogin.show({app:1});return} /* Android uygulaması: giriş tarayıcıda, oturum uygulamaya gelir */
    if(!ST.auth){toast('Bağlanılamadı. İnternetini kontrol et.');return}const pr=new firebase.auth.GoogleAuthProvider();pr.setCustomParameters({prompt:'select_account'});
    try{await ST.auth.signInWithPopup(pr)}catch(e){if(/popup-blocked|operation-not-supported/.test(e.code||''))return ST.auth.signInWithRedirect(pr).catch(authErr);authErr(e)}}
  function signOut(){$('.sh-bg')?.remove();try{Chat.db().then(f=>users(f).doc(me()).update({on:firebase.firestore.Timestamp.fromMillis(Date.now()-3e5)})).catch(()=>{})}catch{}
    setTimeout(()=>ST.auth?.signOut(),150);toast('Çıkış yaptın')}
  function stopAll(){try{ST.roomsOff?.()}catch{}ST.roomsOff=null;ST.un.forEach(f=>{try{f()}catch{}});ST.un=[];ST.pun.forEach(f=>{try{f()}catch{}});ST.pun.clear();ST.friends=new Map();ST.fsBoot=false;ST.meOk=false;clearInterval(ST.pt)}
  /* bildirim izni yoksa hiçbir masaüstü/telefon bildirimi çıkamaz → girişten sonra bir kez (3 günde bir) sor; izin gelince
     “Toplantı kapalıyken de” (web push) kendiliğinden açılır */
  function askPerm(){if(typeof Bil==='undefined'||!Bil.can()||Bil.perm()!=='default'||C.in||!ST.user)return;if(Date.now()-(+lsg('toplanti:permAsk',0)||0)<3*864e5)return;
    lss('toplanti:permAsk',Date.now());
    toast('Mesaj ve aramalar ekranında bildirim olarak çıksın mı?','İzin ver',async()=>{const r=await Bil.ask();if(r!=='granted'){toast('İzin verilmedi — Ayarlar › Bildirimler’den açabilirsin');return}
      let ok=true;if(Bil.pushCan())try{ok=(await Bil.pushOn())?.ok!==false}catch{ok=false}
      toast(ok?'Bildirimler açık ✓ Toplantı kapalıyken de gelir':'Bildirimler açık ✓');Bil.play?.('notify')},14000)}
  /* ── Onaylı kayıt (2026-12-08, kullanıcı: “siteye yeni kayıt olan her kullanıcı önce bana istek gelsin, onaylarsam devam etsin; yönetici sadece ben”).
     toplanti_ok/<uid> = onaylı hesap (sadece yönetici yazar), toplanti_req/<uid> = bekleyen istek {n,e,ph,at; s:'no' = reddedildi}.
     Onaysız hesap uygulamayı göremez (.apg perdesi), istek kendiliğinden gider + yöneticinin telefonuna bildirim; onaylanınca perde kendiliğinden kalkar.
     Kurallar (docs/firestore.rules okd()) profil, arkadaş, özel mesaj ve 📣 Şikayetler'i onaysız hesaba kapatır. Misafir de onay ister (2026-12-12, guestGate aşağıda). */
  const ADM='dRjhSBDffhR8NsPgEnqcB2NVtL83';
  const AP={ok:null,reqs:[],areqs:[],greqs:[],boot:false,gboot:false,un:[],rq:false,sent:false,users:null,uo:false};
  const isAdm=()=>ST.user?.uid===ADM;
  /* 🤖 Claude'a yaz (chat.js CL): yönetici hep üye ve üyeleri canlı listeler; diğerleri sadece kendi üyelik belgesini dinler (toplanti_cl/<uid>, sadece yönetici yazar). */
  const CLM=new Map();
  function clStart(f,u){CLM.clear();if(u.uid===ADM){Chat.setCl?.(true);ST.un.push(f.collection('toplanti_cl').onSnapshot(sn=>{CLM.clear();sn.forEach(d=>{const x=d.data();CLM.set(d.id,{n:String(x.n||''),at:x.at?.toMillis?.()||0})});Chat.clChanged?.()},e=>console.warn('claude üyeleri',e)));return}
    ST.un.push(f.collection('toplanti_cl').doc(u.uid).onSnapshot(d=>{if(d.metadata.fromCache&&!d.exists)return;Chat.setCl?.(d.exists)},()=>Chat.setCl?.(false)))}
  async function clSet(u,on){if(!isAdm()||!u)throw new Error('yetki');const f=await Chat.db(),r=f.collection('toplanti_cl').doc(u);if(on)await r.set({n:(nameOf(u)||'').slice(0,60),at:FSV().serverTimestamp()});else await r.delete()}
  const pinK=k=>k===Chat.CL?2:k===Chat.SIK?1:0;
  function apStop(){AP.un.forEach(f=>{try{f()}catch{}});AP.un=[];AP.reqs=[];AP.areqs=[];AP.greqs=[];AP.gboot=false;AP.boot=false;AP.rq=false;AP.sent=false}
  function onUser(u){stopAll();apStop();$('.apg')?.remove();ST.user=u||null;ST.ready=true;ST.me=null;AP.ok=null;
    if(!u){Chat.setCl?.(false);Chat.setMe(null);paint();guestGate();return}
    if(u.uid===ADM){AP.ok=true;startUser(u);apAdmin();return}
    Chat.setMe(null);paint();let started=false;
    Chat.db().then(f=>{AP.un.push(f.collection('toplanti_ok').doc(u.uid).onSnapshot(d=>{if(d.metadata.fromCache&&!d.exists)return;
      if(d.exists){AP.ok=true;const g=$('.apg');if(g){g.classList.add('out');setTimeout(()=>g.remove(),RM()?0:380);toast('Hesabın onaylandı — hoş geldin ✓')}if(!started){started=true;startUser(u)}}
      else{AP.ok=false;if(started){location.reload();return}apGate(f,u)}},e=>{console.warn('onay',e);AP.ok=false;apGate(f,u,true)}))}).catch(()=>apPaint('err'))}
  function apGate(f,u,err){apPaint(err?'err':'wait');if(err||AP.rq)return;AP.rq=true;
    AP.un.push(f.collection('toplanti_req').doc(u.uid).onSnapshot(d=>{if(d.metadata.fromCache&&!d.exists)return;const x=d.exists?d.data():null;
      if(!x){if(!AP.sent)apSend(f,u);apPaint('wait');return}apPaint(x.s==='no'?'no':'wait')},e=>{console.warn('istek',e);apPaint('err')}))}
  async function apSend(f,u){AP.sent=true;const ph=/^https:\/\/[^\s"<>]{1,590}$/.test(u.photoURL||'')?u.photoURL:'',n=String(u.displayName||u.email?.split('@')[0]||'İsimsiz').slice(0,60);
    try{await f.collection('toplanti_req').doc(u.uid).set({n,e:u.email||'',ph,at:FSV().serverTimestamp()})}catch(e){console.warn('istek gönderilemedi',e);AP.sent=false;apPaint('err');return}
    /* yöneticinin telefonuna/masaüstüne bildirim (profilindeki bildirim konusu) */
    try{const a=await users(f).doc(ADM).get(),nt=a.data()?.nt;if(nt&&typeof Bil!=='undefined')Bil.ping(nt,{title:'🔐 Yeni katılma isteği',body:`${n} Toplantı’ya katılmak istiyor — onayla ya da reddet`,url:location.origin+location.pathname+'#',prio:4,key:'apreq',gap:0})}catch{}}
  /* ── Misafir onayı (2026-12-12, kullanıcı: “misafirler de benim onayımı almalı”; KARARLAR): hesapsız kişi de .apg perdesini görür, adını yazıp istek bırakır.
     Kanal: oda GROOM'un mesajları (misafir yazabilir, herkes okuyabilir). İstek = {u:misafirKimliği, t:'istek'}; karar = {u:ADM, t:'onay:<kimlik>'|'ret:<kimlik>'}.
     Kurallardaki whoOK yüzünden u=ADM (büyük harfli kimlik) yazısını SADECE giriş yapmış yönetici yapabilir → karar sahte olamaz; sunucuya yeni kural/yayın gerekmez.
     Onaylanan kimlik bu cihazda toplanti:gok (perde bir daha çıkmaz; yönetici sonradan reddederse geri gelir). Yerelde (localhost) testler bozulmasın diye kapalı; ?gonay ile açılır. */
  const GROOM='ONAYMS',GA={id:'',n:''};
  const gOff=()=>!!window.TP_DENETIM||(location.hostname==='localhost'||location.hostname==='127.0.0.1')&&!/[?&]gonay\b/.test(location.search);
  const gRef=f=>f.collection('toplanti').doc(GROOM).collection('msgs');
  /* istekleri ve kararları kimliğe göre topla: {id:{n,req,dec,k}} — en son olan geçerli */
  function gScan(sn){const M=new Map();sn.forEach(d=>{const x=d.data({serverTimestamps:'estimate'})||{},at=x.at?.toMillis?.()||Date.now(),t=String(x.t||'');
      let id='',dec='';if(x.u===ADM){const r=/^(onay|ret):([a-z0-9]{12,32})$/.exec(t);if(!r)return;id=r[2];dec=r[1]==='onay'?'ok':'no'}else if(t==='istek'&&/^[a-z0-9]{12,32}$/.test(x.u||''))id=x.u;else return;
      const o=M.get(id)||{n:'',req:0,dec:0,k:''};if(dec){if(at>o.dec){o.dec=at;o.k=dec}}else if(at>o.req){o.req=at;o.n=String(x.n||'').slice(0,40)}M.set(id,o)});return M}
  function guestGate(){if(gOff()||ST.user)return;const id=Chat.myId?.()||'';if(!/^[a-z0-9]{12,32}$/.test(id))return;GA.id=id;GA.n=String(lsg('toplanti:name','')||'').slice(0,40);
    const was=lsg('toplanti:gok','')===id;if(!was)apPaint('gform');
    Chat.db().then(f=>{if(ST.user)return;AP.un.push(gRef(f).orderBy('at','desc').limit(500).onSnapshot(sn=>{if(ST.user)return;const o=gScan(sn).get(id);
      if(o?.k&&o.dec>=o.req){if(o.k==='ok'){const fresh=lsg('toplanti:gok','')!==id;lss('toplanti:gok',id);gLift(fresh)}else{lss('toplanti:gok','');apPaint('gno')}}
      else if(o?.req){GA.n=o.n||GA.n;apPaint('gwait')}else if(lsg('toplanti:gok','')!==id)apPaint('gform')},e=>{console.warn('misafir onayı',e);if(lsg('toplanti:gok','')!==id)apPaint('err')}))}).catch(()=>{if(!was)apPaint('err')})}
  function gLift(fresh){const g=$('.apg');if(!g)return;g.classList.add('out');setTimeout(()=>g.remove(),RM()?0:380);if(fresh)toast('Onaylandın — hoş geldin ✓')}
  async function gSend(n){n=String(n||'').replace(/\s+/g,' ').trim().slice(0,40);if(!n){$('#gnm')?.focus();return}GA.n=n;lss('toplanti:name',n);
    const b=$('[data-gp=send]');if(b)b.disabled=true;
    try{const f=await Chat.db();await gRef(f).doc(Date.now().toString(36)+Math.random().toString(36).slice(2,10)).set({u:GA.id,n,t:'istek',at:FSV().serverTimestamp(),re:{}});apPaint('gwait')}
    catch(e){console.warn('misafir isteği',e);if(b)b.disabled=false;apPaint('err')}}
  /* yönetici: misafir istekleri de “Onay bekleyenler”e düşer (hesap istekleriyle aynı liste, “Misafir · hesapsız”) */
  function apGuests(f){AP.un.push(gRef(f).orderBy('at','desc').limit(500).onSnapshot(sn=>{const prev=new Set(AP.greqs.map(r=>r.u)),l=[];
      gScan(sn).forEach((o,id)=>{if(o.req&&o.req>o.dec)l.push({u:id,n:o.n||'Misafir',e:'Misafir · hesapsız',ph:'',at:o.req,g:1})});AP.greqs=l;
      if(AP.gboot)l.filter(r=>!prev.has(r.u)).forEach(r=>{toast(`🔐 ${r.n} (misafir) katılmak istiyor`,'Gör',()=>go(''),12000);
        try{if(document.visibilityState!=='visible'&&typeof Bil!=='undefined')Bil.show?.({title:'🔐 Misafir onay istiyor',body:`${r.n} hesapsız katılmak istiyor`,tag:'apreq-'+r.u})}catch{}});
      AP.gboot=true;apMerge()},e=>console.warn('misafir istekleri',e)))}
  function apMerge(){AP.reqs=[...AP.areqs,...AP.greqs].sort((a,b)=>a.at-b.at);apHome()}
  function apPaint(k){if(isAdm()||AP.ok)return;let g=$('.apg');if(!g){g=document.createElement('div');g.className='apg';g.setAttribute('role','dialog');g.setAttribute('aria-modal','true');g.setAttribute('aria-labelledby','apgT');document.body.append(g)}
    if(g.dataset.k===k)return;g.dataset.k=k;const u=ST.user||{},nm=esc(u.displayName||''),em=esc(u.email||'');
    const T={wait:['⏳','Onay bekleniyor','Toplantı’ya yeni katılan her hesap önce yönetici tarafından onaylanıyor. İsteğin gönderildi — onaylanınca bu ekran kendiliğinden açılır, sayfayı açık tutman gerekmez.'],
      no:['✋','İsteğin onaylanmadı','Yönetici bu hesabı onaylamadı. Başka bir hesapla giriş yapabilirsin.'],
      err:['⚠️','İstek gönderilemedi','Sunucuya ulaşılamadı. İnternetini kontrol edip tekrar dene.'],
      gform:['🔐','Yönetici onayı gerekiyor','Toplantı’yı hesapsız (misafir) kullanmak için de yöneticinin onayı gerekiyor. Adını yaz, istek gönder — onaylanınca bu ekran kendiliğinden açılır.'],
      gwait:['⏳','Onay bekleniyor','İsteğin yöneticiye gitti. Onaylanınca bu ekran kendiliğinden açılır.'],
      gno:['✋','İsteğin onaylanmadı','Yönetici bu misafir isteğini onaylamadı. İstersen yeniden isteyebilir ya da Google hesabınla giriş yapabilirsin.']}[k];const gk=k[0]==='g'||k==='err'&&!ST.user;
    g.innerHTML=`<div class="apg-c"><div class="apg-ic" aria-hidden="true">${T[0]}</div><h2 id="apgT">${T[1]}</h2><p>${T[2]}</p>
      ${k==='gform'?`<form class="apg-g" data-gp="form"><input class="in" id="gnm" maxlength="40" autocomplete="name" placeholder="Adın" aria-label="Adın" value="${esc(GA.n)}" required><button type="submit" class="btn pri" data-gp="send">İstek gönder</button></form>`:''}
      ${gk&&k!=='gform'&&GA.n?`<div class="apg-me"><span><b>${esc(GA.n)}</b><small>Misafir · hesapsız</small></span></div>`:''}
      ${!gk&&(nm||em)?`<div class="apg-me">${u.photoURL?`<img src="${esc(u.photoURL)}" alt="" referrerpolicy="no-referrer">`:''}<span><b>${nm}</b><small>${em}</small></span></div>`:''}
      <div class="apg-f">${gk?`${k==='gno'?'<button type="button" class="btn pri" data-gp="again">Yeniden iste</button>':''}<button type="button" class="btn sec" data-gp="in">Google ile giriş yap</button>`:'<button type="button" class="btn sec" data-p="apout">Çıkış yap</button>'}${k==='err'?'<button type="button" class="btn pri" data-p="apre">Tekrar dene</button>':''}</div></div>`;
    if(!g.dataset.gw){g.dataset.gw=1;g.addEventListener('submit',e=>{if(!e.target.closest('[data-gp=form]'))return;e.preventDefault();gSend($('#gnm',g)?.value)});
      g.addEventListener('click',e=>{const b=e.target.closest('[data-gp]');if(!b)return;if(b.dataset.gp==='in')signIn();else if(b.dataset.gp==='again')gSend(GA.n||lsg('toplanti:name',''))})}
    if(k==='gform'){setTimeout(()=>$('#gnm',g)?.focus({preventScroll:true}),60);return}
    setTimeout(()=>g.querySelector('.btn.pri,.btn')?.focus({preventScroll:true}),60)}
  /* yönetici: bekleyen istekler canlı → ana ekranda “Onay bekleyenler”, yeni gelende bildirim */
  function apAdmin(){Chat.db().then(f=>{apGuests(f);AP.un.push(f.collection('toplanti_req').onSnapshot(s=>{const prev=new Set(AP.areqs.map(r=>r.u));AP.areqs=[];
      s.forEach(d=>{const x=d.data();if(x.s!=='no')AP.areqs.push({u:d.id,n:String(x.n||''),e:String(x.e||''),ph:String(x.ph||''),at:x.at?.toMillis?.()||Date.now()})});AP.areqs.sort((a,b)=>a.at-b.at);
      if(AP.boot)AP.areqs.filter(r=>!prev.has(r.u)).forEach(r=>{toast(`🔐 ${r.n} Toplantı’ya katılmak istiyor`,'Gör',()=>go(''),12000);
        try{if(document.visibilityState!=='visible'&&typeof Bil!=='undefined')Bil.show?.({title:'🔐 Yeni katılma isteği',body:`${r.n} Toplantı’ya katılmak istiyor`,tag:'apreq-'+r.u})}catch{}});
      AP.boot=true;const K=new Map(lsg('toplanti:kicked',[]));AP.areqs.filter(r=>K.has(r.u)).forEach(r=>f.collection('toplanti_req').doc(r.u).update({s:'no'}).catch(()=>{}));AP.areqs=AP.areqs.filter(r=>!K.has(r.u));apMerge()},e=>console.warn('istekler',e)))}).catch(()=>{})}
  function apHTML(){if(!isAdm())return'<div id="aph"></div>';const tm=t=>new Date(t).toLocaleString('tr',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
    if(!AP.reqs.length)return`<div id="aph" class="aph">${apUsersHTML()}</div>`;
    return`<div id="aph" class="aph"><h2 class="hm-h">Onay bekleyenler <span class="aph-n">${AP.reqs.length}</span></h2>${AP.reqs.map(r=>`<div class="aph-r"><span class="aph-av" aria-hidden="true">${r.ph?`<img src="${esc(r.ph)}" alt="" referrerpolicy="no-referrer">`:esc((r.n[0]||'?').toLocaleUpperCase('tr'))}</span>
      <span class="aph-t"><b>${esc(r.n)}</b><small>${esc(r.e)} · ${tm(r.at)}</small></span><button type="button" class="btn sec" data-p="apno" data-u="${esc(r.u)}" aria-label="${esc(r.n)} — reddet">Reddet</button><button type="button" class="btn pri" data-p="apok" data-u="${esc(r.u)}" aria-label="${esc(r.n)} — onayla">Onayla</button></div>`).join('')}${apUsersHTML()}</div>`}
  /* 👑 Yönetim (2026-12-08e, kullanıcı: “@fluxus'u en yetkin yap, kullanıcı atma tarzı üstünlük ver”): yönetici (ADM = @fluxus, site sahibi) onaylı hesapları
     görür ve “Uygulamadan at”ar → toplanti_ok/<uid> silinir (kural zaten izin veriyor: list/delete admin) → okd() düşer: profil, arkadaş, özel mesaj, Şikayetler
     SUNUCUDA kapanır; kişinin uygulaması onay ekranına döner. Atılanlar bu cihazda toplanti:kicked; yeniden istek bırakırsa kendiliğinden reddedilir
     (Geri al → listeden çıkar, sonra istek onaylanabilir). Gruplardan atma ve mesaj kaldırma chat.js'de (K / X kontrol mesajları). */
  const kicked=()=>new Set(lsg('toplanti:kicked',[]));
  function apUsersHTML(){const tm=t=>t?new Date(t).toLocaleDateString('tr',{day:'numeric',month:'short',year:'numeric'}):'';const K=[...kicked()];
    const head=`<h2 class="hm-h aph-adm"><span>Yönetim</span><small>Yöneticisin · @${esc(ST.me?.h||'fluxus')}</small></h2>`;
    if(!AP.uo)return head+`<div class="aph-tools"><button type="button" class="btn sec" data-p="apusers">Kullanıcıları yönet</button>${K.length?`<span class="aph-k">${K.length} atılmış hesap</span>`:''}</div>`;
    if(!AP.users)return head+'<p class="aph-e">Yükleniyor…</p>';
    return head+`<div class="aph-tools"><input class="in" id="apq" placeholder="Kullanıcı ara" aria-label="Kullanıcı ara" value="${esc(AP.q||'')}"><button type="button" class="btn sec" data-p="apclose">Kapat</button></div>`+
      (AP.users.filter(r=>!AP.q||r.n.toLocaleLowerCase('tr').includes(AP.q.toLocaleLowerCase('tr'))).map(r=>`<div class="aph-r"><span class="aph-av" aria-hidden="true">${esc((r.n[0]||'?').toLocaleUpperCase('tr'))}</span>
        <span class="aph-t"><b>${esc(r.n||'İsimsiz')}</b><small>Onaylı · ${tm(r.at)}</small></span><button type="button" class="btn sec aph-kick" data-p="apkick" data-u="${esc(r.u)}" data-n="${esc(r.n)}">Uygulamadan at</button></div>`).join('')||'<p class="aph-e">Onaylı hesap yok.</p>')+
      (K.length?`<h3 class="aph-sh">Atılanlar · ${K.length}</h3>`+K.map(([u,n])=>`<div class="aph-r"><span class="aph-av" aria-hidden="true">${esc((n?.[0]||'?').toLocaleUpperCase('tr'))}</span><span class="aph-t"><b>${esc(n||'Hesap')}</b><small>Yeniden isterse kendiliğinden reddedilir</small></span><button type="button" class="btn sec" data-p="apunkick" data-u="${esc(u)}">Geri al</button></div>`).join(''):'')}
  async function apUsers(){AP.uo=true;apHome();try{const f=await Chat.db(),q=await f.collection('toplanti_ok').get();AP.users=[];q.forEach(d=>{const x=d.data();if(d.id!==ADM)AP.users.push({u:d.id,n:String(x.n||''),at:x.at?.toMillis?.()||0})});AP.users.sort((a,b)=>b.at-a.at)}catch(e){AP.uo=false;toast('Liste alınamadı: '+(e.code||e.message))}apHome()}
  async function apKick(u,n,b){if(!u||u===ADM)return;if(b.dataset.arm!=='1'){b.dataset.arm='1';b.textContent='Emin misin?';setTimeout(()=>{if(b.isConnected){b.dataset.arm='';b.textContent='Uygulamadan at'}},4000);return}
    b.disabled=true;try{const f=await Chat.db();await f.collection('toplanti_ok').doc(u).delete();const K=new Map(lsg('toplanti:kicked',[]));K.set(u,n||'');lss('toplanti:kicked',[...K].slice(-200));AP.users=(AP.users||[]).filter(x=>x.u!==u);toast(`⛔ ${n||'Hesap'} uygulamadan atıldı`);apHome()}
    catch(e){b.disabled=false;toast('Atılamadı: '+(e.code||e.message))}}
  function apHome(){const h=$('#aph');if(h)h.outerHTML=apHTML();paint()}
  async function apDo(u,ok,b){const r=AP.reqs.find(x=>x.u===u);if(b)b.disabled=true;try{const f=await Chat.db();
      if(r?.g){await gRef(f).doc(Date.now().toString(36)+Math.random().toString(36).slice(2,10)).set({u:ADM,n:(ST.me?.n||'Yönetici').slice(0,40),t:(ok?'onay:':'ret:')+u,at:FSV().serverTimestamp(),re:{}});
        AP.greqs=AP.greqs.filter(x=>x.u!==u);apMerge();toast(`${r.n} (misafir) ${ok?'onaylandı ✓':'reddedildi'}`);return}
      if(ok){const bt=f.batch();bt.set(f.collection('toplanti_ok').doc(u),{n:(r?.n||'').slice(0,60),at:FSV().serverTimestamp()});bt.delete(f.collection('toplanti_req').doc(u));await bt.commit();toast(`${r?.n||'Hesap'} onaylandı ✓`)}
      else{await f.collection('toplanti_req').doc(u).update({s:'no'});toast(`${r?.n||'Hesap'} reddedildi`)}}catch(e){if(b)b.disabled=false;toast('Yapılamadı: '+(e.code||e.message))}}
  /* başka hesap bu cihazda açılınca önceki hesabın grupları/özel sohbetleri ona geçmesin (2026-12-13, kullanıcı: “yeni birisi önceki gruplara
     giremez, ancak davetle”). Eskiden cihazın ilk eşitlemesi yerel listeyi yeni hesabın bulutuna yüklüyordu. */
  function acctCheck(id){const prev=lsg('toplanti:acct','');if(prev!==id)lss('toplanti:acct',id);if(!prev||prev===id)return;
    Chat.rooms().forEach(r=>Chat.forget(r.c));for(const k of ['toplanti:rooms','toplanti:csync','toplanti:cseen','toplanti:cpend','toplanti:gone','toplanti:dmhide'])try{localStorage.removeItem(k)}catch{}ST.cset=null}
  function startUser(u){acctCheck(u.uid);Chat.setMe(u.uid);paint();setTimeout(askPerm,3500);
    Chat.db().then(f=>{clStart(f,u);
      ST.un.push(users(f).doc(u.uid).onSnapshot(d=>{if(d.metadata.fromCache&&!d.exists)return;ST.me=d.exists?norm(d.data()):null;if(ST.me){const lb=lsg('toplanti:mynb');if(lb&&typeof lb==='object'){if(!ST.me.nc&&/^#[0-9a-f]{6}$/i.test(lb.nc||''))ST.me.nc=lb.nc.toLowerCase();if(!ST.me.bd&&/^\d\d-\d\d$/.test(lb.bd||''))ST.me.bd=lb.bd}}ST.meOk=true;syncNt();if(ST.me&&!ST.stmS){ST.stmS=1;setTimeout(()=>{window.Steam?.sync?.();window.Bio?.sync()},2500)}
        if(ST.me){ST.prof.set(u.uid,ST.me);if(C.name!==ST.me.n){C.name=ST.me.n;lss('toplanti:name',C.name)}}
        else if(!$('.pf'))profileSheet(true);
        paint();Chat.refresh?.()},e=>console.warn('profil',e)));
      ST.un.push(users(f).doc(u.uid).collection('friends').onSnapshot(snap=>{const prev=ST.friends;ST.friends=new Map();
        snap.forEach(d=>{const x=d.data();ST.friends.set(d.id,{s:String(x.s||''),at:x.at?.toMillis?.()||0})});
        for(const[k,v]of[...ST.friends])if(isBlk(k)&&v.s==='in'){ST.friends.delete(k);drop(k)} /* engellenenin isteği sessizce silinir */
        for(const[k,v]of ST.friends){watchProf(k);if(v.s==='ok')Chat.watch(dmKey(k),25);
          if(ST.fsBoot&&v.s==='in'&&prev.get(k)?.s!=='in')reqNote(k);
          if(ST.fsBoot&&v.s==='ok'&&prev.get(k)?.s==='out')setTimeout(()=>toast(`${nameOf(k)||'Biri'} arkadaşlık isteğini kabul etti`,'Mesaj yaz',()=>openDM(k)),400)}
        ST.fsBoot=true;paint()},e=>console.warn('arkadaşlar',e)));
      /* grup listesi cihazlar arası: buluttakiler bu cihazda yoksa eklenir */
      /* grup listesi cihazlar arası — CANLI (onSnapshot). Bulut listesi tek doğru:
         • bu cihazda silinen (gone) buluttan yine gelirse eklenmez, buluttan bir daha silinir (silindikten SONRA biri gerçekten yeniden açtıysa gelir)
         • bulutta olmayan yerel grup = başka cihazda silinmiş → burada da kaldırılır. Buluta SADECE gerçekten katılınan/açılan grup yazılır (onTrack);
           eskiden “bulutta yok, hiç görülmemiş” gruplar buluta geri yükleniyordu → telefon silineni diriltiyordu (asıl hata). */
      ST.roomsOff?.();ST.roomsOff=users(f).doc(u.uid).collection('rooms').orderBy('at','desc').limit(80).onSnapshot(s=>{
        const have=new Set(Chat.rooms().map(r=>r.c)),G=gone(),cloud=new Set(),fix=!lsg('toplanti:gonefix3',0),first=!lsg('toplanti:csync',0)&&!lsg('toplanti:cseen',null),pend=lsg('toplanti:cpend',[])||[];ST.sync=true;
        const HM=new Map();
        s.forEach(d=>{const c=d.id;if(!/^[A-Z0-9]{6}$/.test(c))return;const at=d.data().at?.toMillis?.()||Date.now();
          /* özel sohbet gizleme işareti (0 içerir → gerçek grup kodu olamaz) */
          if(c.startsWith('H0')){HM.set(c,at);return}
          if(G[c]&&(fix||at<=G[c]+5000)){cloudForget(c);return}if(G[c])ungone(c);cloud.add(c);
          if(!have.has(c)){Chat.track(c,{at,read:Date.now()});Chat.watch(c,25)}});ST.sync=false;ST.hm=HM;
        if(!s.metadata.fromCache){
          Chat.rooms().filter(r=>/^[A-Z0-9]{6}$/.test(r.c)&&!cloud.has(r.c)&&!G[r.c]).forEach(r=>{
            /* bu cihazın ilk eşitlemesi: eski yerel gruplar buluta taşınır; sonrası cloudPrune */
            if(first||pend.includes(r.c))cloudTrack(r.c)});
          ST.cset=cloud;cloudPrune();
          lss('toplanti:csync',Date.now());if(pend.length)lss('toplanti:cpend',[]);if(fix)lss('toplanti:gonefix3',1)}
        watchList();paint()},e=>console.warn('gruplar',e));
      if(ST.pendAdd)resolveAdd()});
    presence();ST.pt=setInterval(presence,60e3)}
  /* aw = Dışarıda: elle seçilmiş (toplanti:away), 3 dk hareketsiz (IDLE.on) ya da sekme arkada. Sayfa açık kaldıkça on tazelenir → arkadaşlar sarı ay görür;
     online() aw'lıyı çevrimiçi saymaz → mesajlar telefona push olarak gider (uzaktasın). */
  const awayMan=()=>!!lsg('toplanti:away',false);
  function presence(){if(!ST.user||!ST.me)return;const up=o=>Chat.db().then(f=>users(f).doc(me()).update(o)).catch(()=>{});const ts=FSV().serverTimestamp();
    if(C.in){ST.awOn=0;up({on:ts,cl:ts,aw:false});return}
    const aw=awayMan()||IDLE.on||document.visibilityState!=='visible';ST.awOn=aw?1:0;up({on:ts,aw})}
  /* ── 3 dk hareketsiz → Dışarıda + ekranda uyku animasyonu; fare/klavye/dokunuş → geri ── */
  const IDLE={on:false,last:Date.now(),el:null};
  function idleWake(){IDLE.last=Date.now();if(!IDLE.on)return;IDLE.on=false;clearInterval(IDLE.tk);const el=IDLE.el;IDLE.el=null;if(el){el.classList.add('out');setTimeout(()=>el.remove(),RM()?0:420)}presence()}
  /* Kilit ekranı gibi: büyük saat + tarih + tek satır durum. Ekran yanığına karşı içerik dakikada bir birkaç px kayar. */
  function idleShow(){if(IDLE.on||C.in||document.visibilityState!=='visible'||document.querySelector('.onb'))return;IDLE.on=true;presence();
    const since=new Date(IDLE.last),hm=d=>d.toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'}),touch=matchMedia('(hover:none)').matches;
    const el=document.createElement('div');el.className='idl';el.setAttribute('role','status');el.setAttribute('aria-live','polite');
    el.innerHTML=`<div class="idl-c"><span class="idl-st"><i aria-hidden="true"></i>Dışarıda · son etkinlik ${hm(since)}</span><time class="idl-t"></time><span class="idl-d"></span><p>Arkadaşların seni dışarıda görüyor; yeni mesajlar telefonuna gelir.</p></div><small class="idl-h">${touch?'Devam etmek için dokun':'Devam etmek için fareyi oynat ya da bir tuşa bas'}</small>`;
    const t=el.querySelector('.idl-t'),d=el.querySelector('.idl-d'),c=el.querySelector('.idl-c');let n=0;
    const tick=()=>{const x=new Date();t.textContent=hm(x);t.dateTime=x.toISOString();d.textContent=x.toLocaleDateString('tr-TR',{weekday:'long',day:'numeric',month:'long'});
      if(++n%6===0&&!RM())c.style.translate=`${Math.round(Math.random()*24-12)}px ${Math.round(Math.random()*24-12)}px`};
    tick();IDLE.tk=setInterval(tick,10e3);
    document.body.append(el);IDLE.el=el}
  ['pointermove','pointerdown','keydown','wheel','touchstart'].forEach(ev=>addEventListener(ev,()=>{if(IDLE.on)idleWake();else IDLE.last=Date.now()},{passive:true,capture:true}));
  setInterval(()=>{if(!IDLE.on&&Date.now()-IDLE.last>180e3)idleShow()},5e3);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')IDLE.last=Date.now()});
  addEventListener('pagehide',()=>{if(ST.user&&ST.me&&!C.in){ST.awOn=1;Chat.db().then(f=>users(f).doc(me()).update({aw:true})).catch(()=>{})}});
  /* görüşmeye girince/çıkınca “Görüşmede” durumu hemen değişsin */
  /* telefon bildirimi konusu profilde (açıksa) — arkadaşların arayınca/yazınca telefonun çalar */
  function syncNt(){if(!ST.user||!ST.me||typeof Bil==='undefined')return;if(ST.me.nt&&Bil.ph().topic!==ST.me.nt&&Bil.adopt(ST.me.nt))return;const p=Bil.ph(),want=p.on?p.topic:'';if((ST.me.nt||'')===want)return;
    Chat.db().then(f=>users(f).doc(me()).update({nt:want?want:FSV().delete()})).catch(()=>{})}
  const ntOf=u=>ST.prof.get(u)?.nt||'',site=()=>location.origin+location.pathname;
  /* oyun: Toplantı'nın Windows uygulamasındaysak (tpNative) ya da Jarvis açıksa hangi oyunun çalıştığını sorar → profilde gm (Discord'daki “Oynuyor”); elle yazmak gerekmez */
  let gmBusy=0;
  function gameTick(force){if(!ST.user||!ST.me||typeof Pen==='undefined')return;const on=lsg('toplanti:game',true)!==false;
    if(!on){if(ST.me.gm)setGame('');return}const man=lsg('toplanti:gmman',null);if(man&&man.until>Date.now())return;if(gmBusy&&!force)return;if(!(typeof window.tpNative==='function'||lsg('jarvis:token',''))){if(force)gwAt=0;gameWeb();return}gmBusy=1;setTimeout(()=>gmBusy=0,8000);
    Pen.onGame=n=>{gmBusy=0;setGame(n)};Pen.connect().then(ws=>{if(!ws||Pen.ver<'2026.12.07a'){gmBusy=0;if(ST.me?.gm&&!lsg('toplanti:gmman',null))setGame('');return}try{ws.send(JSON.stringify({t:'game'}))}catch{}})}
  /* web (exe/Jarvis yok): bağlı Steam profilindeki şu anki oyun — indirme gerekmez. 60 sn'de bir; öğrenilemezse durum değişmez */
  let gwAt=0;function gameWeb(){const S=window.Steam;if(!S?.linked||!S.playing||Date.now()-gwAt<55e3)return;gwAt=Date.now();gmBusy=1;
    S.playing().then(n=>{gmBusy=0;if(n===null||lsg('toplanti:gmman',null)?.until>Date.now())return;setGame(n)},()=>gmBusy=0)}
  function setGame(n,ms){n=String(n||'').slice(0,60);if(!ST.me)return;const until=Date.now()+(ms||6*60e3),same=(ST.me.gm||'')===n;
    if(same&&(!n||ST.me.gx-Date.now()>3*60e3&&!ms))return;const gx=firebase.firestore.Timestamp.fromMillis(until);ST.me.gm=n;ST.me.gx=n?until:0;
    Chat.db().then(f=>users(f).doc(me()).update(n?(same?{gx}:{gm:n,ga:FSV().serverTimestamp(),gx}):{gm:FSV().delete(),ga:FSV().delete(),gx:FSV().delete()})).catch(()=>{});paint()}
  /* elle oyun yaz (Jarvis yoksa): 4 saat görünür, istediğin an kaldırırsın */
  function gameSheet(){const cur=lsg('toplanti:gmman',null),on=cur&&cur.until>Date.now();Chat.closePop?.();
    const bg=document.createElement('div');bg.className='sh-bg';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label','Ne oynuyorsun?');bg.innerHTML=`<div class="sh gms" style="max-width:440px"><div class="sh-h"><h2>Ne oynuyorsun?</h2><button class="sd-x" data-gms="x" aria-label="Kapat">${ic('x')}</button></div>
      <div class="sh-b"><p class="hint">Arkadaşların adının altında “🎮 … oynuyor” görür. Steam hesabını bağladıysan (Ayarlar › Steam) oynadığın oyun kendiliğinden görünür — tarayıcıda da, bir şey indirmeden. Steam dışı bir oyunsa buraya yaz (4 saat görünür).</p>
      <form class="gms-f"><input id="gmsIn" maxlength="60" placeholder="Örn. Valorant, Minecraft, CS2" value="${esc(on?cur.n:'')}" autocomplete="off" aria-label="Oyun adı"><button class="btn pri">Kaydet</button></form>
      <div class="gms-q">${['Valorant','Minecraft','CS2','League of Legends','Fortnite','GTA V','Roblox','EA FC'].map(g=>`<button type="button" data-gmq="${g}">${g}</button>`).join('')}</div>
      ${on||ST.me?.gm?'<button class="btn sec gms-c" data-gms="clr">Oyun durumunu kaldır</button>':''}</div></div>`;
    document.body.append(bg);const inp=$('#gmsIn',bg);setTimeout(()=>inp.focus(),30);const close=()=>outAnim(bg);
    const save=n=>{n=String(n||'').trim().slice(0,60);if(!n){inp.focus();return}lss('toplanti:gmman',{n,until:Date.now()+4*3600e3});setGame(n,4*3600e3);close();toast('Arkadaşların “🎮 '+n+' oynuyor” görüyor')};
    bg.addEventListener('click',e=>{if(e.target===bg)close();const q=e.target.closest('[data-gmq]');if(q)save(q.dataset.gmq);const g=e.target.closest('[data-gms]');if(!g)return;
      if(g.dataset.gms==='x')close();else{lss('toplanti:gmman',null);setGame('');close();toast('Oyun durumu kaldırıldı')}});
    $('.gms-f',bg).addEventListener('submit',e=>{e.preventDefault();save(inp.value)});bg.addEventListener('keydown',e=>{if(e.key==='Escape')close()})}
  setTimeout(()=>{gameTick();setInterval(gameTick,40e3)},9000);
  /* profil kartı: avatara tıklayınca büyür (fotoğraf, ad, kullanıcı adı, durum, oyun) */
  function pcard(u){if(!u)return;$('.pcard-bg')?.remove();const mine=u===me(),p=mine?ST.me:ST.prof.get(u);if(!mine)watchProf(u);const n=(mine?ST.me?.n:nameOf(u))||p?.n||Chat.nameIn?.(u)||'Yeni katılımcı',fr=ST.friends.get(u)?.s==='ok',gc=!mine&&Chat.canKick?.(u)?Chat.cur:'',gkd=gc&&Chat.kicked?.(u,gc);
    const st=mine?(p?.gm?'🎮 '+p.gm+' oynuyor':STN[ST.me?.st||'on']||'çevrimiçi'):(x=>x[0]==='@'?'':x)(seenTxt(u)||'');
    const bg=document.createElement('div');bg.className='pcard-bg';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label',n+' profili');
    /* 2026-12-22 (kullanıcı: “profildeki simgeler aşırı basit, WhatsApp'taki gibi, daha kompakt”): üstte foto+ad, simge düğmeler, altında simgeli satırlar */
    const R=(k,icn,t,sub='',c='')=>`<button type="button" class="gi-r ${c}" data-pc="${k}"><span class="gi-e" aria-hidden="true">${icn}</span><span class="gi-x"><b>${t}</b>${sub?`<small>${sub}</small>`:''}</span></button>`,T=k=>Chat.ti(k),bl=!mine&&isBlk(u);
    bg.innerHTML=`<div class="pcard pc2"><button class="sd-x pc-x" data-pc="x" aria-label="Kapat">${ic('x')}</button>${avatar(n,u,u)}<h2${colOf(u)?` style="color:${colOf(u)}"`:''}>${esc(n)}</h2>${p?.h||st?`<p class="pc-l">${p?.h?`<span class="pc-h">@${esc(p.hd||p.h)}</span>`:''}${st?`<span class="pc-s${p?.gm&&(mine||online(u))?' gm':''}">${esc(st)}</span>`:''}</p>`:''}${!mine&&!p&&!st?'<p class="pc-l"><span class="pc-s">Henüz profili yok</span></p>':''}<div class="pc-bio"></div>
      ${mine||fr?`<div class="gi-q pc-q">${mine?`<button type="button" data-pc="edit">${T('edit')}Düzenle</button><button type="button" data-pc="mst">${T('clock')}Durum</button><button type="button" data-pc="mlink">${T('link')}Davet et</button>`:`<button type="button" data-pc="dm">${ic('chat')}Mesaj</button><button type="button" data-pc="voice">${T('phone')}Sesli</button><button type="button" data-pc="vcall">${T('video')}Görüntülü</button>`}</div>`:''}
      <div class="pc-r"><div class="pc-lks"></div>${bdOf(u)?`<div class="gi-r pc-bdr${bdToday(u)?' on':''}"><span class="gi-e" aria-hidden="true">${T('cal')}</span><span class="gi-x"><b>${bdToday(u)?'Bugün doğum günü!':bdTxt(bdOf(u))}</b><small>Doğum günü</small></span></div>`:''}${fr&&!mine?R('media',T('img'),'Medya, bağlantılar ve dosyalar'):''}${fr||mine?R('steam',T('game'),'Steam profili ve başarımlar','','pc-stm" hidden data-x="'):''}
      ${gc?gkd?R('unkick',T('unlock'),'Gruba geri al'):R('kick',T('out'),'Gruptan at','','dan'):''}${mine?'':bl?R('unblk',T('ban'),'Engeli kaldır','Bu kişiyi engelledin'):R('blk',T('ban'),'Engelle','','dan')}</div></div>`;
    document.body.append(bg);let smId='';if(fr||mine)steamOf(u).then(v=>{const b=$('.pc-stm',bg);if(v&&b){smId=v;b.hidden=false}});if(!RM()){$('.pcard',bg).animate([{opacity:0,scale:.86},{opacity:1,scale:1}],{duration:340,easing:'cubic-bezier(.2,1.25,.35,1)'});bg.animate([{opacity:0},{opacity:1}],{duration:200})}
    const close=()=>{document.removeEventListener('keydown',kd,true);if(RM()){bg.remove();return}bg.style.pointerEvents='none';$('.pcard',bg).animate([{opacity:1,scale:1},{opacity:0,scale:.92}],{duration:160,fill:'forwards'});bg.animate([{opacity:1},{opacity:0}],{duration:180,fill:'forwards'});setTimeout(()=>bg.remove(),190)};
    const kd=e=>{if(e.key==='Escape'){e.stopPropagation();close()}};document.addEventListener('keydown',kd,true);
    window.Bio?.card(bg,u,mine,f=>{close();if(!ST.me)profileSheet(true);else profileSheet(false,f)});
    let barm=0,karm=0;bg.addEventListener('click',e=>{const b=e.target.closest('[data-pc]');if(b?.dataset.pc==='kick'&&!karm){karm=1;const lb=b.querySelector('b');lb.textContent='Emin misin? Dokun: gruptan at';b.classList.add('arm');setTimeout(()=>{if(b.isConnected){karm=0;lb.textContent='Gruptan at';b.classList.remove('arm')}},4000);return}
      if(b?.dataset.pc==='kick'){close();Chat.kick(u,n,true,gc);return}if(b?.dataset.pc==='unkick'){close();Chat.kick(u,n,false,gc);return}if(b?.dataset.pc==='blk'&&!barm){barm=1;const lb=b.querySelector('b');lb.textContent='Emin misin? Dokun: engelle';b.classList.add('arm');setTimeout(()=>{if(b.isConnected){barm=0;lb.textContent='Engelle';b.classList.remove('arm')}},4000);return}
      if(e.target===bg||b)close();if(!b)return;const a=b.dataset.pc;if(a==='blk'){block(u,n);return}if(a==='unblk'){unblock(u);return}
      if(a==='edit')profileSheet(false);else if(a==='mst'){const x=$('.sb-me,[data-p=me]');setTimeout(()=>stMenu(x&&x.offsetParent?x:Chat.ptAt(innerWidth/2,innerHeight/2)),220)}else if(a==='mlink')navigator.clipboard?.writeText(profLink()).then(()=>toast('Profil bağlantın kopyalandı — gönder, seni eklesin'),()=>prompt('Profil bağlantın:',profLink()));else if(a==='dm')openChat(dmKey(u));else if(a==='voice')call(dmKey(u),{voice:1});else if(a==='vcall')call(dmKey(u));else if(a==='media'){openChat(dmKey(u));setTimeout(()=>Chat.mediaSheet?.('','here'),450)}else if(a==='steam'&&smId)window.Steam?.show(smId,mine?'':n)});
    setTimeout(()=>$('.pcard button',bg)?.focus(),60)}
  document.addEventListener('click',e=>{const a=e.target.closest('.sb-av .ava[data-u],.ch-ha .ava[data-u],.st-me .ava[data-u],.ch-av .ava[data-u],.ch-tyn[data-u]');if(!a)return;if(a.closest('.ch-selm'))return;/* mesajdaki ve “yazıyor” balonundaki fotoğraf/ad → profil kartı */e.preventDefault();e.stopPropagation();if(!ST.user&&a.closest('.ch-av,.ch-tyn')){toast('Profilleri görmek için giriş yap');return}pcard(a.dataset.u)},true);
  function callState(on){if(!ST.user||!ST.me)return;Chat.db().then(f=>users(f).doc(me()).update(on?{on:FSV().serverTimestamp(),cl:FSV().serverTimestamp()}:{cl:FSV().delete()})).catch(()=>{})}
  const ST_OPT=[['','Müsait','Aramalar ve bildirimler gelir'],['away','Dışarıda','Bilgisayardan uzaktasın — mesajlar telefonuna düşer'],['busy','Meşgul','Aramalar yine çalar, durumun görünür'],['dnd','Rahatsız etmeyin','Arama çalmaz, bildirim gelmez']];
  const curSt=()=>awayMan()?'away':ST.me?.st||'';
  function stMenu(b){const cur=curSt();
    Chat.pop(`<div class="pm stm" role="menu">${ST_OPT.map(([k,n,d])=>`<button role="menuitemradio" aria-checked="${cur===k}" data-p="st" data-s="${k}"><i class="sb-on ${k||'on'}"></i><span class="stm-t"><b>${n}</b><small>${d}</small></span>${cur===k?pi('check','stm-c'):''}</button>`).join('')}<hr><button role="menuitem" data-p="gms">${Chat.ti('game')}<span>${ST.me?.gm&&gameOf(me())?'Oynuyor: '+esc(ST.me.gm):'Ne oynuyorsun?'}</span></button><button role="menuitem" data-p="prof">${pi('group')}Profili düzenle</button></div>`,b,'pmp',false)}
  function setSt(k){if(!ST.me)return;const aw=k==='away';lss('toplanti:away',aw);if(aw)k='';presence();const old=ST.me.st;ST.me.st=k;ST.skel='';paint();Chat.closePop?.();toast('Durumun: '+(aw?'Dışarıda 🌙':ST_OPT.find(x=>x[0]===k)?.[1]||'Müsait'));
    Chat.db().then(f=>users(f).doc(me()).update({st:k})).catch(()=>{ST.me.st=old;ST.skel='';paint();toast('Durum kaydedilemedi.')})}
  document.addEventListener('visibilitychange',presence);
  function cloudTrack(code){if(!ST.user||ST.sync||!/^[A-Z0-9]{6}$/.test(code))return;Chat.db().then(f=>users(f).doc(me()).collection('rooms').doc(code).set({at:FSV().serverTimestamp()})).catch(()=>{})}
  /* mezar taşı: silinen grup kodu → silme anı (60 gün) */
  const gone=()=>{const g=lsg('toplanti:gone',{})||{},now=Date.now(),o={};for(const[k,v]of Object.entries(g))if(now-v<60*864e5)o[k]=v;return o};
  function ungone(code){const g=gone();if(!g[code])return;delete g[code];lss('toplanti:gone',g)}
  /* gruptan çık: listeden + buluttaki listeden silinir, mezar taşı (başka cihazdan geri gelmez); 6 sn geri alınabilir */
  function leave(k,msg='Gruptan çıktın'){if(k===Chat.CL){toast("🤖 Claude'a yaz grubundan çıkılmaz — yönetici seni listeden çıkarabilir.");return}if(k===Chat.SIK){toast('📣 Şikayetler grubu herkeste durur — istersen sessize alabilirsin (grup bilgisi).');return}const x=Chat.forget(k);bury(k);cloudForget(k);if(ST.open===k||location.hash.includes(k))location.hash='';toast(msg,'Geri al',()=>{ungone(k);Chat.restore(x);cloudTrack(k)})}
  function bury(code){const g=gone();g[code]=Date.now();lss('toplanti:gone',Object.fromEntries(Object.entries(g).slice(-200)))}
  function cloudForget(code){if(!ST.user)return;Chat.db().then(f=>users(f).doc(me()).collection('rooms').doc(code).delete()).catch(()=>{})}
  /* bulutta olmayan yerel grup = başka cihazda silinmiş → burada da kaldır. Açık olan / az önce açılan o an atlanır ama
     16 sn sonra YENİDEN bakılır (eskiden bir daha bulut olayı gelmezse telefonda sonsuza dek kalıyordu — 2026-12-10) */
  function cloudPrune(){clearTimeout(ST.prT);if(!ST.user||!ST.cset)return;const G=gone(),pend=lsg('toplanti:cpend',[])||[];let wait=false;
    Chat.rooms().filter(r=>/^[A-Z0-9]{6}$/.test(r.c)&&!ST.cset.has(r.c)&&!G[r.c]&&!pend.includes(r.c)).forEach(r=>{
      if(ST.open!==r.c&&Date.now()-(ST.tk?.[r.c]||0)>15000)Chat.forget(r.c);else wait=true});
    if(wait)ST.prT=setTimeout(()=>{cloudPrune();paint()},16000)}
  /* özel sohbeti listeden kaldır: toplanti:dmhide {dm anahtarı: zaman}; sonra yeni mesaj gelirse yine görünür.
     Cihazlar arası: rooms/<H0xxxx> işareti (grup kodlarında 0 yok → karışmaz; kural aynı: 6 harf + sadece at) */
  const dmHid=()=>{const o=lsg('toplanti:dmhide',{});return o&&typeof o==='object'?o:{}};
  function dmMark(k){let h=2166136261;for(const ch of k){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)>>>0}let o='';for(let i=0;i<4;i++){o+='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[h&31];h>>>=5}return'H0'+o}
  function dmHide(k){const H=dmHid(),old=H[k];H[k]=Date.now();lss('toplanti:dmhide',H);try{Chat.markRead?.(k)}catch{}
    if(ST.user)Chat.db().then(f=>users(f).doc(me()).collection('rooms').doc(dmMark(k)).set({at:FSV().serverTimestamp()})).catch(()=>{});
    if(ST.open===k)go('');else paint();
    ST.hm?.delete(dmMark(k));toast('Sohbet listeden kaldırıldı','Geri al',()=>{const H=dmHid();if(old)H[k]=old;else delete H[k];ST.hm?.delete(dmMark(k));lss('toplanti:dmhide',H);cloudForget(dmMark(k));paint()})}
  const dmHidden=x=>{const t=Math.max(dmHid()[x.key]||0,ST.hm?.get(dmMark(x.key))||0);return!!t&&(x.last?.at||0)<=t}

  /* ── profiller (arkadaşlar canlı, gruptaki diğer girişli kişiler bir kez) ── */
  function watchProf(u){if(ST.pun.has(u)||!ST.user)return;ST.pun.set(u,()=>{});
    Chat.db().then(f=>{const un=users(f).doc(u).onSnapshot(d=>{if(d.exists){ST.prof.set(u,norm(d.data()));paint();Chat.refresh?.()}},()=>{});ST.pun.set(u,un)})}
  function need(u){if(!ST.user||ST.want.has(u)||ST.prof.has(u)||!AUID.test(u)||!/[A-Z]/.test(u))return;ST.want.add(u);
    Chat.db().then(f=>users(f).doc(u).get()).then(d=>{if(d.exists){ST.prof.set(u,norm(d.data()));Chat.refresh?.();paint()}}).catch(()=>{})}
  const ph=u=>{if(!u)return'';const p=ST.prof.get(u);if(p)return p.ph;need(u);return''};

  /* chat.js'e bilgi: özel sohbetin başlığı, alt yazısı */
  function info(k){if(!String(k).startsWith('dm:')||!ST.user)return null;const u=otherOf(k),p=ST.prof.get(u);watchProf(u);
    return{u,title:p?.n||'Arkadaş',sub:seenTxt(u),online:online(u)}}
  /* görüntülü arama: özel sohbette yeni oda + arama kartı; grupta grubun kendi odası */
  /* arama: hazırlık ekranı YOK — doğrudan görüşmeye girer, üstte küçük “aranıyor” penceresi (C.direct → index.html direct) */
  /* o.voice → sesli arama: kamera kapalı girer (karşı taraf da kamerasız katılır, sonra açabilir) */
  function call(k,o={}){const v=o.voice?1:0;
    /* zaten bu sohbetin görüşmesindeysen yeni oda/kart açma — görüşmeye dön (kullanıcı: “çıkıp arayınca yeni sohbet açma”) */
    if(C.in&&(C.dm===k||C.code===k||C.isl?.dm===k)){goCall();return}
    /* arkadaşın bu sohbetin görüşmesinde hâlâ içerideyse yeni arama açma, ona katıl */
    if(!C.in&&typeof liveFor==='function'){const lv=liveFor(k);if(lv){goOda(lv.c,{dm:k.startsWith('dm:')?k:'',v,n:Chat.titleOf(k),...(k.startsWith('dm:')?{}:{grp:1})});return}}
    if(!C.in&&C.back&&C.back.dm===k&&Date.now()<C.back.until&&(typeof backWatch==='undefined'||backWatch.list?.length)){C.direct={c:C.back.c,dm:k,v:C.back.v?1:0};const h='oda='+C.back.c;C.back=null;try{backBar()}catch{}if(location.hash.slice(1)===h)route();else location.hash=h;return}if(String(k).startsWith('dm:')){const code=newCode(),u=String(k).slice(3).split('_').find(x=>x!==ST.user?.uid);
      Chat.send(k,v?'Sesli arama':'Görüntülü arama',null,{k:'call',c:code});
      if(typeof Bil!=='undefined'){if(ntOf(u))Bil.ping(ntOf(u),{key:'call',gap:5e3,title:`${ST.me?.n||C.name||"Arkadaşın"} arıyor`,body:(v?'Sesli':'Görüntülü')+' arama · Toplantı — açmak için dokun',prio:5,tags:[v?'telephone_receiver':'video_camera'],url:site()+'#oda='+code,icon:ST.me?.ph});C.outRing={t:ntOf(u),c:code,n:ST.me?.n||C.name||'Arkadaşın'}}goOda(code,{n:nameOf(u)||Chat.titleOf(k),u,v,st:stOf(u),dm:k})}
    else{if(!o.room)Chat.send(k,v?'Sesli toplantı':'Görüntülü toplantı',null,{k:'call',c:k});goOda(k,{n:Chat.titleOf(k),grp:1,v})}} /* o.room: kalıcı sesli oda (Discord gibi) — kimse çalınmaz, kart gitmez */

  /* ── gelen mesaj / arama ── */
  const hubOK=()=>{try{return parent!==window&&parent.HUB?.alert}catch{return null}};
  /* AppShell (hub) gerçekten görünüyor ve odakta mı? Hub'ın ada bildirimi sadece o zaman görülür; değilse (simge durumunda, başka sekme ya da
     başka program önde) masaüstü bildirimi + ses gerekir. hasFocus iç çerçeveleri de sayar. */
  const hubSeen=()=>{try{return!!hubOK()&&parent.document.visibilityState==='visible'&&parent.document.hasFocus()}catch{return false}};
  const away=()=>document.visibilityState!=='visible'||!document.hasFocus()||(()=>{try{return!!window.frameElement?.hidden}catch{return false}})();
  /* Sayfa canlıyken bildirimi HER ZAMAN kendisi gösterir (push gelmeyebilir: servis kotası, kapalı tarayıcı izni). Push da gelirse aynı etiket
     (tp-dm=<uid> / tp-sohbet=<kod>, sw.js ile aynı) → ikinci bildirim birincinin yerine geçer, çift görünmez. */
  const viaPush=()=>false,ntag=(dm,k)=>'tp-'+(dm?'dm='+otherOf(k):'sohbet='+k).slice(0,59);
  function incoming(k,m){if(Chat.isMine(m.u)||isBlk(m.u))return;const dm=String(k).startsWith('dm:'),dnd=ST.me?.st==='dnd',v=/^Sesli/.test(m.t);
    if(m.k==='call'&&/^[A-Z0-9]{6}$/.test(m.c)&&Date.now()-m.at<45e3&&!(C.in&&C.code===m.c)){const n=nameOf(m.u)||m.n||'Biri';
      if(dnd){toast(`Cevapsız ${v?'sesli ':''}arama: ${n} (Rahatsız etmeyin açık)`,'Geri ara',()=>call(k,{voice:v}));return}
      if(dm)return aramaGeldi(k,m);
      toast(`${n} “${Chat.titleOf(k)}” grubunda ${v?'sesli ':''}toplantı başlattı`,'Katıl',()=>goOda(m.c,{v:v?1:0}));return}
    const mt=!!Chat.mentionsMe?.(m);if(dnd&&!mt)return; /* @bahsetme rahatsız etmede de gelir (Discord gibi) */
    if(!mt&&Chat.muted?.(k))return; /* sessize alınmış sohbet (Grup bilgisi › Bildirimleri sessize al) — WhatsApp gibi @bahsetme yine gelir */
    if(m.sil)return; /* sessiz gönderildi: sadece okunmamış sayısı */
    const B=typeof Bil!=='undefined'?Bil:null;if(Chat.code===k&&!away()){B?.play('soft');B?.stackClear?.(ntag(dm,k));return}
    const who=(nameOf(m.u)||m.n||'Biri')+(mt?' senden bahsetti':''),txt=m.k==='inv'?'Seni bir gruba ekledi':m.k==='call'?m.t:Chat.preview(m);
    if(!(away()&&hubSeen())&&!viaPush(dm))B?.play('msg');
    if(away()&&!hubSeen()&&!viaPush(dm))B?.show(dm?who:(Chat.titleOf(k)||'Grup'),(dm?'':who+': ')+String(txt).replace(/\s+/g,' '),{act:1,tag:ntag(dm,k),stack:true,face:[m.u,nameOf(m.u)||m.n],icon:ph(m.u)&&/^https:/.test(ph(m.u))?ph(m.u):undefined,url:site()+'#'+(dm?'dm='+otherOf(k):'sohbet='+k)});
    if(away()&&hubSeen())try{parent.HUB.alert({ic:'💬',img:ph(m.u)||undefined,t:who,sub:String(txt).slice(0,90),acts:[['Aç',()=>{try{parent.HUB.open?.('p:toplanti')}catch{}go(dm?'dm='+m.u:'sohbet='+k)},1]],ms:6000,key:'tp-'+k})}catch{}
    else if(C.in){const t=toast(`${who}: ${String(txt).replace(/\s+/g,' ').slice(0,70)}`);if(t)t.dataset.ck=k}/* görüşmedeyken "Aç" yok: açmak görüşmeden çıkarırdı */
    else{const t=toast(`${who}: ${String(txt).replace(/\s+/g,' ').slice(0,70)}`,'Aç',()=>go(dm?'dm='+otherOf(k):'sohbet='+k));if(t)t.dataset.ck=k}} /* sohbete başka yoldan girilince bu kart kalkar (Chat.mount) */
  function reqNote(u){const go=()=>sekGo('friends');
    setTimeout(()=>{const n=nameOf(u)||'Biri';if(C.in){toast(`${n} sana arkadaşlık isteği gönderdi`);return}if(away()&&!hubSeen())try{Bil?.show(n,'Sana arkadaşlık isteği gönderdi',{tag:'tp-req',face:[u,n],url:site()})}catch{}if(away()&&hubSeen())try{parent.HUB.alert({ic:'👋',t:n,sub:'Arkadaşlık isteği gönderdi',acts:[['Göster',()=>{try{parent.HUB.open?.('p:toplanti')}catch{}go()},1]],ms:8000,key:'tp-req'})}catch{}else toast(`${n} sana arkadaşlık isteği gönderdi`,'Göster',go)},500)}
  /* çalan arama: tam ekran kart + zil (45 sn) */
  let RG=null;
  /* 2026-12-25 (kullanıcı: “telefonda sürekli çalıyor, pc'den açsak bile”): çalmadan önce odaya bakılır (başka cihazımda açılmış mı, arayan kapatmış mı), çalarken de izlenir.
     BT = biten aramalar: aynı arama ikinci kez çalmaz. Haber yolları: oda notu (calNote, açık sayfalar) + kendi konuma #cevap= bildirimi (kapalı telefon) + servis çalışanı. */
  const BT=new Map(),bitti=c=>Date.now()-(BT.get(c)||0)<3e5,kacti=(k,m)=>{const v=/^Sesli/.test(m.t);toast(`Cevapsız ${v?'sesli ':''}arama: ${nameOf(m.u)||m.n||'Biri'}`,'Geri ara',()=>call(k,{voice:v}))};
  function aramaGeldi(k,m){const c=m.c;if(bitti(c)||RG?.m.c===c)return;let bas=false,un=null,son='';
    const go=()=>{if(bas)return;bas=true;if(son||bitti(c)){un?.();if(son==='x')kacti(k,m);return}ring(k,m);RG.un=un};
    un=calWatch(c,r=>{son=r;if(!bas||RG?.m.c!==c)return;sustur(c,{x:r==='x'})},go);setTimeout(go,1200)}
  /* bu cihazda sustur (haber başka yerden geldi) */
  function sustur(c,o={}){if(o.red){if(RG?.m.c===c||!bitti(c)){cevap(c,1);stopRing()}return}const r=RG?.m.c===c?RG:null;BT.set(c,Date.now());if(!r)return;stopRing();if(o.x)kacti(r.k,r.m)}
  /* bu cihazda açıldı / reddedildi → öbür cihazlarım da sussun (arama başına bir kez; kendi başlattığım aramada gerek yok) */
  function cevap(c,red){if(!ST.user||C.outRing?.c===c||!/^[A-Z0-9]{6}$/.test(c||''))return;const k=RG?.m.c===c?RG.k:typeof dmFor==='function'?dmFor(c):'';if(!k)return;
    const m=[...Chat.room(k).msgs.values()].find(m=>m.k==='call'&&m.c===c);if(!m||Chat.isMine(m.u)||Date.now()-m.at>12e4||cevap.s===c)return;cevap.s=c;BT.set(c,Date.now());
    calNote(c,red?{r:1}:{a:1});if(typeof Bil!=='undefined'){Bil.sus?.(c);if(ST.me?.nt)Bil.ping(ST.me.nt,{key:'cv'+c,gap:0,title:'Toplantı',body:red?'Arama reddedildi':'Arama başka cihazda açıldı',prio:4,sus:1,url:site()+'#cevap='+c})}}
  function ring(k,m){stopRing();window.Zen?.off();const u=m.u,n=nameOf(u)||m.n||'Biri',v=/^Sesli/.test(m.t);
    const bg=document.createElement('div');bg.className='rg-bg';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label',n+' arıyor');
    bg.innerHTML=`<div class="rg"><div class="rg-av">${avatar(n,u,u)}</div><b>${esc(n)}</b><p>${v?'Sesli':'Görüntülü'} arıyor…</p>
      <div class="rg-b"><span><button class="rb off" data-rg="no" aria-label="Reddet">${ic('leave')}</button><small>Reddet</small></span><span><button class="rb ok" data-rg="yes" aria-label="Katıl">${ic(v?'mic':'video')}</button><small>Katıl</small></span></div></div>`;
    document.body.append(bg);if(!RM())$('.rg',bg).animate([{opacity:0,scale:.9,translate:'0 16px'},{opacity:1,scale:1,translate:'0 0'}],{duration:380,easing:'cubic-bezier(.2,1.2,.3,1)'});
    RG={bg,k,m,t:setTimeout(()=>{stopRing();kacti(k,m)},45e3),snd:typeof Bil!=='undefined'?Bil.ring({title:n+' arıyor',body:(v?'Sesli':'Görüntülü')+' arama'+(typeof Masa!=='undefined'&&Masa.ok?'':' · açmak için dokun'),face:[u,n],icon:ph(u)&&/^https:/.test(ph(u))?ph(u):undefined,url:site()+'#oda='+m.c,when:()=>away()&&!hubSeen()&&!viaPush(true)}):tone()};
    bg.addEventListener('click',e=>{const b=e.target.closest('[data-rg]');if(!b)return;const yes=b.dataset.rg==='yes';cevap(m.c,!yes);stopRing();if(yes)goOda(m.c,{v:v?1:0,dm:k})});
    setTimeout(()=>$('[data-rg=yes]',bg)?.focus(),60);
    if(away()&&hubOK())try{parent.HUB.alert({ic:v?'📞':'📹',img:ph(u)||undefined,t:n+' arıyor',sub:(v?'Sesli':'Görüntülü')+' arama · Toplantı',acts:[['Katıl',()=>{try{parent.HUB.open?.('p:toplanti')}catch{}cevap(m.c);stopRing();goOda(m.c,{v:v?1:0,dm:k})},1],['Reddet',()=>{cevap(m.c,1);stopRing()}]],ms:40000,sound:true,key:'tp-call'})}catch{}}
  function stopRing(){if(!RG)return;clearTimeout(RG.t);RG.snd?.();RG.un?.();BT.set(RG.m.c,Date.now());if(typeof Bil!=='undefined')Bil.sus?.(RG.m.c);const bg=RG.bg;RG=null;if(RM())bg.remove();else{bg.style.pointerEvents='none';bg.animate([{opacity:1},{opacity:0}],{duration:180,fill:'forwards'});setTimeout(()=>bg.remove(),190)}}
  /* zil: iki tonlu kısa melodi, 3 sn'de bir (WebAudio; dosya yok) */
  function tone(){let ctx;try{ctx=new AudioContext()}catch{return null}let on=true;
    const beep=(f,t0,d)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(.14,t0+.02);g.gain.setValueAtTime(.14,t0+d-.05);g.gain.linearRampToValueAtTime(0,t0+d);o.connect(g).connect(ctx.destination);o.start(t0);o.stop(t0+d+.02)};
    const play=()=>{if(!on)return;ctx.resume().catch(()=>{});const t=ctx.currentTime+.05;[[880,0],[1175,.18],[880,.6],[1175,.78]].forEach(([f,o])=>beep(f,t+o,.16))};
    play();const iv=setInterval(play,3000);return()=>{on=false;clearInterval(iv);setTimeout(()=>ctx.close().catch(()=>{}),300)}}
  addEventListener('keydown',e=>{if(e.key==='Escape'&&RG){e.stopImmediatePropagation();cevap(RG.m.c,1);stopRing()}},true);

  /* ── arkadaşlık ── */
  async function resolve(q){q=String(q||'').trim().replace(/^.*#ekle=/,'').replace(/^@/,'').toLocaleLowerCase('tr');
    if(!HRX.test(q))throw new Error('Kullanıcı adı 3–20 harf olmalı (a-z, rakam, _ ve .)');
    const f=await Chat.db(),h=await f.collection('toplanti_handles').doc(q).get();if(!h.exists)throw new Error(`@${q} adında kimse yok. Adı doğru yazdın mı?`);
    const u=String(h.data().u||'');if(u===me())throw new Error('Bu senin kullanıcı adın 🙂');
    const d=await users(f).doc(u).get();if(d.exists)ST.prof.set(u,norm(d.data()));return u}
  async function request(u){const cur=ST.friends.get(u)?.s;if(cur==='ok'){openDM(u);return}if(cur==='in')return accept(u);if(cur==='out'){toast('İstek zaten gönderildi, cevap bekleniyor');return}
    const f=await Chat.db(),b=f.batch(),ts=FSV().serverTimestamp();b.set(fr(f,me(),u),{s:'out',at:ts});b.set(fr(f,u,me()),{s:'in',at:ts});
    await b.commit();watchProf(u);toast(`${nameOf(u)||'Kişiye'} arkadaşlık isteği gönderildi`)}
  async function accept(u){try{const f=await Chat.db(),b=f.batch(),ts=FSV().serverTimestamp();b.set(fr(f,me(),u),{s:'ok',at:ts});b.set(fr(f,u,me()),{s:'ok',at:ts});await b.commit();toast(`Artık ${nameOf(u)||'o'} ile arkadaşsınız`,'Mesaj yaz',()=>openDM(u))}
    catch(e){console.warn(e);toast('Kabul edilemedi. İstek geri alınmış olabilir.')}}
  async function drop(u,msg){try{const f=await Chat.db(),b=f.batch();b.delete(fr(f,me(),u));b.delete(fr(f,u,me()));await b.commit();if(msg)toast(msg)}catch(e){console.warn(e);toast('Yapılamadı. İnternetini kontrol et.')}}
  /* 🚫 engelleme (2026-12-09, kullanıcı: “kişi engelleme getir ve engellenenler listesi”):
     liste bu cihazda `toplanti:blk` {uid:{n,at}} (Yedekleme'ye girer). Engelleyince arkadaşlık İKİ TARAFTAN silinir → sunucu kuralı
     (özel mesaj yazmak için arkadaş olmak şart) onun sana yazmasını gerçekten durdurur. Yeniden istek gönderirse sessizce silinir;
     aramaları çalmaz, bildirimleri gelmez, gruplarda mesajları görünmez. Engeli kaldırmak arkadaşlığı geri getirmez (yeniden ekle). */
  const blk=()=>lsg('toplanti:blk',{})||{},isBlk=u=>{if(!u)return false;const r=localStorage.getItem('toplanti:blk');if(r!==BLR){BLR=r;BLO=blk()}return!!BLO[u]};let BLR,BLO={};/* her mesajda JSON açmasın */
  async function block(u,n){if(!u||u===me())return;const B=blk();B[u]={n:String(n||nameOf(u)||'Biri').slice(0,60),at:Date.now()};lss('toplanti:blk',B);
    if(RG?.m?.u===u)stopRing();if(ST.friends.has(u))await drop(u);
    if(String(location.hash).includes(u)||ST.open===dmKey(u))location.hash='';ST.skel='';paint();Chat.refresh?.();
    toast(`${B[u].n} engellendi`,'Geri al',()=>unblock(u,true))}
  function unblock(u,quiet){const B=blk();const n=B[u]?.n||nameOf(u)||'Biri';delete B[u];lss('toplanti:blk',B);ST.skel='';paint();Chat.refresh?.();
    if(!quiet)toast(`${n} engeli kaldırıldı — arkadaş olmak için yeniden ekle`);document.dispatchEvent(new Event('tp-blk'))}
  const blkList=()=>Object.entries(blk()).map(([u,v])=>({u,n:v.n,at:v.at})).sort((a,b)=>b.at-a.at);
  function addLink(h){ST.pendAdd=String(h||'').toLowerCase();ST.pa=null;history.replaceState(null,'',FNAR.matches?'#arkadaslar':'#');if(!FNAR.matches){ST.tab='friends';lss('toplanti:tab','friends')}home();if(ST.user)resolveAdd()}
  async function resolveAdd(){const h=ST.pendAdd;if(!h||!ST.user)return;try{const u=await resolve(h);ST.pa={u,h}}catch(e){ST.pa={err:e.message,h}}paint()}
  const profLink=()=>location.origin+location.pathname.replace(/(index|eski)\.html$/,'')+'#ekle='+(ST.me?.h||'');

  /* ── profil penceresi ── */
  const asc=s=>s.replace(/[çğıöşüÇĞİÖŞÜ]/g,c=>({ç:'c',ğ:'g',ı:'i',ö:'o',ş:'s',ü:'u',Ç:'C',Ğ:'G',İ:'I',Ö:'O',Ş:'S',Ü:'U'}[c])).normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const tr=s=>s.toLocaleLowerCase('tr').replace(/[çğıöşü]/g,c=>({ç:'c',ğ:'g',ı:'i',ö:'o',ş:'s',ü:'u'}[c])).normalize('NFD').replace(/[̀-ͯ]/g,'');
  const suggest=()=>{const b=tr(ST.user?.displayName||ST.user?.email?.split('@')[0]||'kisi').replace(/\s+/g,'.').replace(/[^a-z0-9_.]/g,'').replace(/^\.+|\.+$/g,'').slice(0,16);return b.length>=3?b:'kisi'+Math.floor(Math.random()*900+100)};
  async function shrink(file){const bm=await createImageBitmap(file,{imageOrientation:'from-image'}).catch(()=>null);if(!bm)throw new Error('Bu fotoğraf açılamadı.');
    const S=256,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),s=Math.min(bm.width,bm.height);x.drawImage(bm,(bm.width-s)/2,(bm.height-s)/2,s,s,0,0,S,S);bm.close?.();
    let q=.86,d=c.toDataURL('image/jpeg',q);while(d.length>110000&&q>.4){q-=.12;d=c.toDataURL('image/jpeg',q)}return d}
  function profileSheet(first,fo=''){if(!ST.user)return;$('.sh-bg')?.remove();const m=ST.me||{n:ST.user.displayName||'',h:'',ph:ST.user.photoURL?String(ST.user.photoURL).replace(/=s\d+(-c)?$/,'=s256-c'):''};
    const D={ph:m.ph,ok:!!m.h,h:m.h,nc:(m.nc||'').toLowerCase()};const bg=document.createElement('div');bg.className='sh-bg';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label','Profil');
    bg.innerHTML=`<div class="sh pf"><div class="sh-h"><h2>${first?'Profilini oluştur':'Profilin'}</h2><button class="sd-x" data-pf="x" aria-label="Kapat">${ic('x')}</button></div>
      <div class="sh-b">${first?'<p class="pf-in">Arkadaşların seni bu adla ve fotoğrafla görür.</p>':''}
        <div class="pf-ph"><button class="pf-pic" data-pf="pick" aria-label="Profil fotoğrafını değiştir"><span class="pf-av"></span><span class="pf-cam">${pi('cam')}</span></button>
          <div class="pf-pa"><button class="lnk" data-pf="pick">${window.Canli?'Fotoğraf, GIF ya da video seç':'Fotoğraf seç'}</button><button class="lnk pf-rm" data-pf="rm">Kaldır</button><label class="pf-tr" hidden><span>Başlangıç</span><input type="range" min="0" step=".1" value="0" aria-label="Videonun başlangıcı"></label></div><input type="file" accept="image/*${window.Canli?',video/mp4,video/webm,video/quicktime':''}" hidden></div>
        <label class="lb" for="pfN">Adın</label><input class="in" id="pfN" maxlength="40" autocomplete="name" placeholder="Adın" value="${esc(m.n)}">
        <label class="lb" for="pfH">Kullanıcı adın</label><div class="pf-h"><span aria-hidden="true">@</span><input class="in" id="pfH" maxlength="20" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="kullanici.adi" value="${esc(m.hd||m.h||'')}"></div>
        <p class="hint" id="pfHH" role="status">Arkadaşların seni bu adla bulur.</p>
        ${window.Bio?Bio.editHTML():''}
        <span class="lb" id="pfCl">Sohbette adının rengi</span><div class="pf-cl" role="radiogroup" aria-labelledby="pfCl">${['',...NCOL].map(c=>`<button type="button" role="radio" aria-checked="${(m.nc||'')===c}" data-nc="${c}" aria-label="${c?'Renk '+c:'Otomatik'}" title="${c?'':'Otomatik'}"${c?` style="--c:${c}"`:' class="auto"'}></button>`).join('')}</div>
        <span class="lb" id="pfBdL">Doğum günün <small>· isteğe bağlı, arkadaşların o gün görür</small></span><div class="pf-bd" role="group" aria-labelledby="pfBdL"><select class="in" id="pfBdD" aria-label="Gün"><option value="">Gün</option>${Array.from({length:31},(_,i)=>`<option${+String(m.bd||'').slice(3)===i+1?' selected':''}>${i+1}</option>`).join('')}</select><select class="in" id="pfBdM" aria-label="Ay"><option value="">Ay</option>${AYLAR.map((a,i)=>`<option value="${i+1}"${+String(m.bd||'').slice(0,2)===i+1?' selected':''}>${a}</option>`).join('')}</select></div>
        <button class="btn pri pf-go" data-pf="save">${first?'Başla':'Kaydet'}</button><p class="msg err" id="pfE" role="alert"></p>
        ${first?'':`<div class="pf-out"><span>${esc(ST.user.email||'')}</span><button class="lnk" data-pf="out">${pi('key')}Çıkış yap</button></div>`}</div></div>`;
    let Bio0=window.Bio?.mine();document.body.append(bg);if(!RM())$('.sh',bg).animate([{opacity:0,scale:.96,translate:'0 10px'},{opacity:1,scale:1,translate:'0 0'}],{duration:280,easing:'cubic-bezier(.2,.8,.2,1)'});
    window.Bio?.wire(bg);if(!first&&window.Bio)Bio.of(me()).then(v=>{const E=$('.bio-e',bg);if(E&&!Bio.same(v,Bio0)&&Bio.same(Bio.read(bg)||{},Bio0)){Bio0=v;E.outerHTML=Bio.editHTML(v);Bio.wire(bg)}});
    const nI=$('#pfN'),hI=$('#pfH'),hh=$('#pfHH'),fi=$('input[type=file]',bg),err=$('#pfE');
    /* hareketli resim (canlipp.js): seçilen GIF/video burada canlı görünür, asıl çevirme Kaydet'te */
    const tr=$('.pf-tr',bg),trI=$('input',tr);let vEl=null;const anOff=()=>{if(D.an){URL.revokeObjectURL(D.an.u);D.an=null}vEl=null;tr.hidden=true};
    const face=()=>{const b=$('.pf-av',bg);$('.pf-rm',bg).hidden=!D.ph&&!D.an;if(D.an){b.innerHTML=D.an.v?`<video src="${D.an.u}" muted playsinline autoplay aria-label="Hareketli profil resmi"></video>`:`<img src="${D.an.u}" alt="">`;
        if(D.an.v){vEl=$('video',b);const v=vEl,A=D.an;v.muted=true;v.onloadedmetadata=()=>{const mx=v.duration-Canli.SEC;if(isFinite(mx)&&mx>.3){tr.hidden=false;trI.max=mx.toFixed(1)}};v.ontimeupdate=()=>{if(v.currentTime>A.from+Canli.SEC)v.currentTime=A.from};v.onended=()=>{v.currentTime=A.from;v.play().catch(()=>{})}}return}
      const[s,an]=D.ph&&window.Canli?Canli.img(D.ph,me()):[D.ph,''];b.innerHTML=D.ph?`<img src="${esc(s)}"${an} alt="">`:avatar(nI.value||'?',me())};face();
    trI.addEventListener('input',()=>{if(D.an&&vEl){D.an.from=+trI.value;vEl.currentTime=D.an.from}});
    let ht=0;const check=()=>{const v=hI.value.trim().toLowerCase();clearTimeout(ht);D.ok=false;hh.className='hint';
      if(!v){hh.textContent='Arkadaşların seni bu adla bulur.';return}if(!HRX.test(v)){hh.textContent='3–20 karakter: harf, rakam, _ ve . (büyük harf olabilir)';hh.className='hint bad';return}
      if(v===ST.me?.h){D.ok=true;D.h=v;hh.textContent='Bu senin kullanıcı adın.';return}
      hh.textContent='Bakılıyor…';ht=setTimeout(async()=>{try{const f=await Chat.db(),d=await f.collection('toplanti_handles').doc(v).get();if(hI.value.trim().toLowerCase()!==v)return;
        const ok=!d.exists||d.data().u===me();D.ok=ok;D.h=v;hh.textContent=ok?`@${v} uygun ✓`:`@${v} alınmış, başka bir ad dene`;hh.className='hint '+(ok?'good':'bad')}catch{hh.textContent='Kontrol edilemedi (internet?)'}},350)};
    hI.addEventListener('input',()=>{const p=hI.selectionStart;hI.value=asc(hI.value).replace(/\s/g,'.').replace(/[^A-Za-z0-9_.]/g,'');hI.setSelectionRange(p,p);check()});
    nI.addEventListener('input',()=>{if(!D.ph)face()});
    if(!m.h){(async()=>{let s=suggest();try{const f=await Chat.db();for(let i=0;i<4;i++){const d=await f.collection('toplanti_handles').doc(s).get();if(!d.exists)break;s=suggest().slice(0,15)+Math.floor(Math.random()*900+100)}}catch{}
      if(!hI.value){hI.value=s;check()}})()}else check();
    fi.addEventListener('change',async()=>{const file=fi.files[0];fi.value='';if(!file)return;err.textContent='';try{if(window.Canli&&await Canli.isAnim(file)){if(file.size>80e6)throw new Error('Video çok büyük (en çok 80 MB).');anOff();trI.value=0;D.an={f:file,u:URL.createObjectURL(file),v:/^video\//.test(file.type),from:0};face();return}const p=await shrink(file);anOff();D.ph=p;face()}catch(e){err.textContent=e.message}});
    bg.addEventListener('click',e=>{const c=e.target.closest('[data-nc]');if(!c)return;D.nc=c.dataset.nc;$$('[data-nc]',bg).forEach(x=>x.setAttribute('aria-checked',String(x===c)));nI.style.color=D.nc||''});nI.style.color=D.nc||'';
    bg.addEventListener('click',async e=>{if(e.target===bg&&!first){outAnim(bg);return}const b=e.target.closest('[data-pf]');if(!b)return;const a=b.dataset.pf;
      if(a==='x'){outAnim(bg);if(first&&!ST.me)toast('Profilini sonra Arkadaşlar sekmesinden tamamlayabilirsin.')}
      else if(a==='pick')fi.click();else if(a==='rm'){anOff();D.ph='';face()}else if(a==='out')signOut();
      else if(a==='save'){err.textContent='';const n=nI.value.trim().slice(0,40),h=hI.value.trim().toLowerCase(),hd=hI.value.trim();
        if(!n){err.textContent='Adını yaz.';nI.focus();return}if(!HRX.test(h)){err.textContent='Kullanıcı adı 3–20 karakter olmalı.';hI.focus();return}
        const bdD=+$('#pfBdD',bg).value,bdM=+$('#pfBdM',bg).value;if(!!bdD!==!!bdM){err.textContent='Doğum günü için hem günü hem ayı seç (ya da ikisini de boş bırak).';return}
        if(bdD&&new Date(2024,bdM-1,bdD).getMonth()!==bdM-1){err.textContent=`${AYLAR[bdM-1]} ayında ${bdD} yok.`;return}
        const bd=bdD?String(bdM).padStart(2,'0')+'-'+String(bdD).padStart(2,'0'):'';
        const bio=window.Bio?.read(bg);if(bio===null)return;
        b.disabled=true;b.textContent='Kaydediliyor…';
        if(D.an)try{const m=await Canli.make(D.an.f,D.an.from,p=>{b.textContent=`Hazırlanıyor… %${Math.round(p*100)}`});b.textContent='Yükleniyor…';D.ph=await Canli.upload(me(),m);anOff();face()}catch(e){err.textContent=e?.code?'Hareketli resim yüklenemedi, internetini kontrol et.':e?.message||'Bu dosya kullanılamadı.';b.disabled=false;b.textContent=first?'Başla':'Kaydet';return}
        try{const f=await Chat.db(),U=users(f).doc(me()),old=ST.me?.h||'',ts=FSV().serverTimestamp();
          const base={n,h,hd,ph:D.ph||'',on:ts,...(ST.me?{}:{at:ts})},nb={nc:(D.nc||'').toLowerCase(),bd};let local=false;
          const commit=x=>{const bt=f.batch();if(h!==old){bt.set(f.collection('toplanti_handles').doc(h),{u:me()});if(old)bt.delete(f.collection('toplanti_handles').doc(old))}bt.set(U,x,{merge:true});return bt.commit()};
          /* sunucudaki kural nc/bd'yi henüz tanımıyorsa (docs/firestore.rules yayınlanmadıysa) izin hatası gelir → onlarsız kaydet, renk/doğum günü bu cihazda kalsın */
          try{await commit({...base,...nb})}catch(e1){if(e1.code!=='permission-denied')throw e1;await commit(base);local=!!(nb.nc||nb.bd)}
          lss('toplanti:mynb',local?nb:null);if(bio&&!Bio.same(bio,Bio0))Bio.save(bio).then(ok=>{if(!ok)toast('Açıklama şimdilik bu cihazda — internet gelince gönderilir')});if(ST.me)Object.assign(ST.me,nb);Chat.refresh?.();
          C.name=n;lss('toplanti:name',n);outAnim(bg);toast(first?`Hoş geldin ${n}! Arkadaşlarını kullanıcı adıyla ekle.`:local?'Profil kaydedildi · ad rengi ve doğum günü şimdilik sadece bu cihazda':'Profil kaydedildi');if(first){ST.tab='friends';lss('toplanti:tab','friends');paint()}}
        catch(er){console.warn(er);b.disabled=false;b.textContent=first?'Başla':'Kaydet';err.textContent=er.code==='permission-denied'?(h!==(ST.me?.h||'')&&!D.ok?`@${h} alınmış. Başka bir kullanıcı adı dene.`:'Sunucu kaydı kabul etmedi. Biraz sonra tekrar dene.'):'Kaydedilemedi. İnternetini kontrol et.'}}});
    hI.addEventListener('keydown',e=>{if(e.key==='Enter')$('[data-pf=save]',bg).click()});nI.addEventListener('keydown',e=>{if(e.key==='Enter')hI.focus()});
    setTimeout(()=>{if(fo==='b'){const t=$('.bio-b',bg);t.focus();t.setSelectionRange(t.value.length,t.value.length)}else if(fo==='l')$('.bio-add',bg).click();else(m.n?hI:nI).focus();if(fo)$('.bio-e',bg).scrollIntoView({block:'center',behavior:RM()?'auto':'smooth'})},60)}

  /* 📱 telefonda küçük alt sayfa (kod gir, bağlantı al) */
  function altSayfa(t,h){$('.sh-bg')?.remove();const bg=document.createElement('div');bg.className='sh-bg alt';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label',t);
    bg.innerHTML=`<div class="sh"><div class="sh-h"><h2>${t}</h2><button class="sd-x" data-shx aria-label="Kapat">${ic('x')}</button></div><div class="sh-b">${h}</div></div>`;document.body.append(bg);
    bg.addEventListener('click',e=>{if(e.target===bg||e.target.closest('[data-shx]'))outAnim(bg)});return bg}

  /* ── yeni grup / gruba arkadaş ekle ── */
  function okFriends(){return[...ST.friends].filter(([,v])=>v.s==='ok').map(([u])=>u).sort((a,b)=>(nameOf(a)||'').localeCompare(nameOf(b)||'','tr'))}
  /* grubu kur (Yeni grup penceresi + yardımcı aynı yolu kullanır) */
  async function makeGroup({n='',sel=[],pass='',pic=''}){const c=newCode();Chat.track(c);Chat.claimOwn?.(c);if(n)Chat.setName(c,n.slice(0,60));if(pic)Chat.setPic(c,pic);if(pass)try{await Chat.lockSet(c,pass)}catch(e){console.warn('kilit',e);toast('Şifre konamadı — grup bilgisinden tekrar dene')}
    sel.forEach(u=>Chat.send(dmKey(u),'Gruba davet: '+(n||'Yeni grup'),null,{k:'inv',c}));go('sohbet='+c);const lk=location.origin+location.pathname.replace(/(index|eski)\.html$/,'')+'#sohbet='+c;
    if(pass){toast(`Şifreli grup kuruldu${sel.length?` · ${sel.length} kişiye davet gitti`:''} — şifreyi onlara sen söyle`,'Şifreyi kopyala',()=>navigator.clipboard?.writeText(pass).then(()=>toast('Şifre kopyalandı'),()=>{}));return c}
    navigator.clipboard?.writeText(lk).then(()=>toast(sel.length?`Grup kuruldu · ${sel.length} kişiye davet gitti · bağlantı kopyalandı`:'Grup kuruldu · bağlantı kopyalandı — gönder, katılsınlar'),()=>toast('Grup kuruldu'));return c}
  function groupSheet(code){const add=!!code,fl=okFriends();$('.sh-bg')?.remove();const bg=document.createElement('div');bg.className='sh-bg';
    const title=add?Chat.titleOf(code):'';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label',add?'Arkadaşlarını ekle':'Yeni grup');
    bg.innerHTML=`<div class="sh gp"><div class="sh-h"><h2>${add?'Arkadaşlarını ekle':'Yeni grup'}</h2><button class="sd-x" data-gp="x" aria-label="Kapat">${ic('x')}</button></div>
      <div class="sh-b">${add?`<p class="pf-in">“${esc(title)}” sohbetine davet kartı gönderilir.</p>`:`<label class="lb" for="gpN">Grup adı <small class="gp-o">isteğe bağlı</small></label><div class="gp-nm"><button type="button" class="gp-em" data-gp="em" aria-label="Grup simgesi seç" data-tip="Simge">${Chat.ti('users')}</button><label class="gp-ph" tabindex="0" aria-label="Grup fotoğrafı seç" data-tip="Grup fotoğrafı">${Chat.ti('cam')}<input type="file" accept="image/*" hidden></label><input class="in" id="gpN" maxlength="60" placeholder="Örn. Proje ekibi"></div>
        <div class="gp-pw"><button type="button" class="gp-pb" data-gp="pw" aria-expanded="false">${Chat.ti('lock')}<span><b>Şifre koy</b><small>Sadece şifreyi bilen girer, mesajlar şifrelenir</small></span><i class="gi-tg" aria-hidden="true"></i></button><input class="in" id="gpP" minlength="4" maxlength="64" placeholder="Grup şifresi (en az 4 harf)" aria-label="Grup şifresi" autocomplete="off" hidden></div>`}
        ${fl.length?`<span class="lb">${add?'Kimleri ekleyelim?':'Arkadaşlarını ekle'} <small class="gp-c"></small></span>${fl.length>6?'<input class="in gp-q" placeholder="Ara" aria-label="Arkadaş ara">':''}<div class="gp-l">${fl.map(u=>`<label class="gp-r"><input type="checkbox" value="${esc(u)}"><span class="gp-av">${avatar(nameOf(u),u,u)}</span><span class="gp-n">${esc(nameOf(u)||'Arkadaş')}<small>@${esc(ST.prof.get(u)?.h||'')}</small></span><span class="gp-ck">${pi('check')}</span></label>`).join('')}</div>`
          :`<p class="note">${ST.user?'Henüz arkadaşın yok. Grubu kurduktan sonra bağlantısını da gönderebilirsin.':'Grubu kurup bağlantısını gönder; bağlantıyı bilen herkes katılabilir. Arkadaşlarını doğrudan eklemek için giriş yap.'}</p>`}
        ${add&&fl.length?'<label class="gp-hs"><input type="checkbox"><span>Sohbet geçmişini de gönder<small>Son 50 mesaj özel mesajla gider — sonradan katılan eskileri de okur</small></span></label>':''}
        <button class="btn pri pf-go" data-gp="go"${add&&!fl.length?' disabled':''}>${add?'Davet et':'Grubu kur'}</button></div></div>`;
    document.body.append(bg);if(!RM())$('.sh',bg).animate([{opacity:0,scale:.96,translate:'0 10px'},{opacity:1,scale:1,translate:'0 0'}],{duration:280,easing:'cubic-bezier(.2,.8,.2,1)'});
    bg.addEventListener('click',e=>{if(e.target===bg){outAnim(bg);return}const b=e.target.closest('[data-gp]');if(!b)return;if(b.dataset.gp==='x'){outAnim(bg);return}
      const sel=$$('.gp-r input:checked',bg).map(x=>x.value);
      if(add){if(!sel.length){toast('En az bir arkadaş seç');return}const t=Chat.titleOf(code);sel.forEach(u=>Chat.send(dmKey(u),'Gruba davet: '+t,null,{k:'inv',c:code}));if($('.gp-hs input',bg)?.checked&&Chat.histSend)setTimeout(()=>sel.forEach(u=>Chat.histSend(code,dmKey(u),50)),600);outAnim(bg);toast(sel.length>1?`${sel.length} arkadaşına davet gönderildi`:`${nameOf(sel[0])} davet edildi`);return}
      if(b.dataset.gp==='pw'){const i=$('#gpP',bg);i.hidden=!i.hidden;b.classList.toggle('on',!i.hidden);b.setAttribute('aria-expanded',!i.hidden);if(!i.hidden)i.focus();return}
      if(b.dataset.gp==='em'){const L=['👥','🎮','📚','⚽','🎵','💼','🍕','🔥','💀','🚀','🏠','❤️'];b.textContent=L[(L.indexOf(b.textContent)+1)%L.length];return}
      const pwI=$('#gpP',bg),pass=pwI&&!pwI.hidden?pwI.value.trim():'';if(pwI&&!pwI.hidden&&pass.length<4){toast('Şifre en az 4 harf olsun');pwI.focus();return}
      const em=$('[data-gp=em]',bg)?.textContent||'👥',n0=($('#gpN',bg)?.value||'').trim(),n=(n0||(sel.length?sel.slice(0,3).map(u=>(nameOf(u)||'').split(' ')[0]).filter(Boolean).join(', ')+(sel.length>3?' +'+(sel.length-3):''):'')).slice(0,57);
      const nm=n?(em!=='👥'&&!bg._pic?em+' ':'')+n:'';b.disabled=true;makeGroup({n:nm,sel,pass,pic:bg._pic}).then(()=>bg.remove())});
    const phl=$('.gp-ph',bg);if(phl){const fi=$('input',phl);phl.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fi.click()}});
      fi.addEventListener('change',()=>{const f=fi.files?.[0];if(!f)return;Chat.picData(f).then(d=>{bg._pic=d;phl.classList.add('on');phl.firstChild.replaceWith(Object.assign(document.createElement('img'),{src:d,alt:''}));$('[data-gp=em]',bg).hidden=true}).catch(()=>toast('Bu resim açılamadı — başka birini dene.'))})}
    const cnt=()=>{const n=$$('.gp-r input:checked',bg).length,c=$('.gp-c',bg);if(c)c.textContent=n?`· ${n} seçili`:''};bg.addEventListener('change',cnt);
    $('.gp-q',bg)?.addEventListener('input',e=>{const q=e.target.value.toLocaleLowerCase('tr');$$('.gp-r',bg).forEach(r=>r.hidden=!!q&&!r.textContent.toLocaleLowerCase('tr').includes(q))});
    $('#gpN',bg)?.addEventListener('keydown',e=>{if(e.key==='Enter')$('[data-gp=go]',bg).click()});
    setTimeout(()=>($('#gpN',bg)||$('.gp-r input',bg))?.focus(),60)}

  /* ── kabuk: kenar çubuğu + bölme ── */
  function shell(){let sh=$('#app>.shell');if(sh)return sh;$('#app').innerHTML=`<div class="shell${lsg('toplanti:sbx','')==='1'?' sbx':''}"><aside class="sb" id="sb" aria-label="Sohbetler ve arkadaşlar"></aside><section class="pane" id="pane"></section></div>`;ST.skel='';paint();return $('#app>.shell')}
  /* sağ bölme başlığı: kenar çubuğu düğmesi + başlık + sağ düğme (ayarlar / geri) */
  const paneTop=(title,right)=>`<header class="hm-top"><button class="hm-ib sbt" data-p="sbt" aria-label="Kenar çubuğunu gizle ya da göster" data-tip="Kenar çubuğu (Ctrl+B)">${pi('sbar')}</button><h2 class="hm-tt">${title}</h2>${right}</header>`;
  /* ana ekran (Teams'in Toplantılar sayfası gibi): selam, hızlı işler, katıl satırı, son toplantılar, cihazlar, çevrimiçi arkadaşlar */
  /* “Yaklaşan” satırı: gün + ad + ne zaman. Satırın kendisi tıklanır; düğme yalnız şimdi yapılacak iş varsa (Katıl / Aç). Sınıfı .hm-ev, .hm-up başlıktaki indir düğmesi */
  function evRow(at,ad,alt,go,btn){const d=new Date(at),t=btn?'div':'button';return`<${t} class="hm-r hm-ev"${btn?'':' type="button" '+go}><span class="hm-dt" aria-hidden="true"><b>${d.getDate()}</b><small>${d.toLocaleDateString('tr',{month:'short'}).replace('.','')}</small></span><span class="hm-rt"><b>${ad}</b><small>${alt}</small></span>${btn?`<button type="button" class="btn pri" ${go}>${btn}</button>`:'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg>'}</${t}>`}
  function evGun(d){const g=Math.round((new Date(d).setHours(0,0,0,0)-new Date().setHours(0,0,0,0))/864e5);return g===0?'Bugün':g===1?'Yarın':d.toLocaleDateString('tr',g>1&&g<7?{weekday:'long'}:{day:'numeric',month:'long'})}
  function upHTML(){const l=Chat.upcoming?.()||[],kz=typeof Kapsul!=='undefined'?Kapsul.evList():[];if(!l.length&&!kz.length)return'';const now=Date.now();
    return`<h2 class="hm-h">Yaklaşan</h2>`+l.map(x=>{const d=new Date(x.at),live=x.c&&now>x.at-15*60e3&&now<x.at+3*3600e3;
      return[x.at,evRow(x.at,esc(x.ti),`${esc(evGun(d))} ${esc(d.toLocaleTimeString('tr',{hour:'2-digit',minute:'2-digit'}))} · ${esc(x.title||'')}${x.my==='🤔'?' · belki':''}`,live?`data-upj="${x.c}" data-upk="${esc(x.k)}"`:`data-upo="${esc(x.k)}"`,live?'Katıl':'')]}).concat(kz).sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join('')}
  document.addEventListener('click',e=>{const j=e.target.closest('[data-upj]');if(j){goOda(j.dataset.upj,{dm:j.dataset.upk.startsWith('dm:')?j.dataset.upk:''});return}
    const o=e.target.closest('[data-upo]');if(o){goC(o.dataset.upo);return}
    const pl=e.target.closest('[data-plh]');if(!pl)return;const rs=Chat.rooms().slice(0,8);if(!rs.length){toast('Önce bir sohbet aç ya da arkadaş ekle — plan bir sohbete gönderilir.');return}
    const p=Chat.pop(`<div class="pm" role="menu"><b class="pm-h">Hangi sohbete gönderilsin?</b>${rs.map(r=>`<button role="menuitem" data-plk="${esc(r.c)}">${esc(Chat.titleOf(r.c)||'Sohbet')}</button>`).join('')}</div>`,pl,'pmp',false);
    p.addEventListener('click',ev=>{const b=ev.target.closest('[data-plk]');if(!b)return;Chat.closePop();const k=b.dataset.plk;goC(k);setTimeout(()=>{const a=document.querySelector('.ch-f textarea');if(a)Chat.planPicker(a,{v:1})},500)})});
  function bdayHTML(){if(!ST.user)return'';const l=okFriends().map(u=>[u,bdIn(bdOf(u))]).filter(([,n])=>n<=7).sort((a,b)=>a[1]-b[1]).slice(0,4);if(!l.length)return'';
    return`<h2 class="hm-h mt">Doğum günleri</h2>`+l.map(([u,d])=>{const n=nameOf(u)||'Arkadaş';return`<div class="hm-r hm-bd${d?'':' on'}"><span class="sb-av">${avatar(n,u,u)}</span><span class="hm-rt"><b>${esc(n)}</b><small>🎂 ${d===0?'Bugün doğum günü':d===1?'Yarın · '+bdTxt(bdOf(u)):bdTxt(bdOf(u))+' · '+d+' gün sonra'}</small></span>${d===0?`<button class="btn sec" data-bdk="${esc(u)}">Kutla 🎉</button>`:''}</div>`}).join('')}
  document.addEventListener('click',e=>{const b=e.target.closest('[data-bdk]');if(!b)return;const k=dmKey(b.dataset.bdk);goC(k);setTimeout(()=>{const ta=document.querySelector('.ch-f textarea');if(ta&&!ta.value){ta.value='İyi ki doğdun! 🎂🎉';ta.dispatchEvent(new Event('input'));ta.focus()}},400)});
  function onlineHTML(){if(!ST.user)return'';const gm=okFriends().filter(gameOf),on=okFriends().filter(u=>online(u)&&!gameOf(u)).slice(0,5);if(!on.length&&!gm.length)return'';
    const gh=gm.length?`<h2 class="hm-h mt">Şu an oynuyor</h2>`+gm.slice(0,6).map(u=>{const n=nameOf(u)||'Arkadaş';return`<div class="hm-r hm-g"><span class="sb-av">${avatar(n,u,u)}${dot(u)}</span><span class="hm-rt"><b>${esc(n)}</b><small class="gm">🎮 ${esc(gameOf(u))}</small></span><button class="hm-ib" data-p="voice" data-u="${esc(u)}" aria-label="${esc(n)} kişisini sesli ara" data-tip="Sesli ara">${Chat.ti('phone')}</button></div>`}).join(''):'';
    if(!on.length)return gh;
    return gh+`<h2 class="hm-h mt">Çevrimiçi arkadaşlar</h2>`+on.map(u=>{const n=nameOf(u)||'Arkadaş';return`<div class="hm-r"><span class="sb-av">${avatar(n,u,u)}${dot(u)}</span><span class="hm-rt"><b>${esc(n)}</b><small>${esc(seenTxt(u)||'')}</small></span>
      <button class="hm-ib" data-p="voice" data-u="${esc(u)}" aria-label="${esc(n)} kişisini sesli ara" data-tip="Sesli ara">${Chat.ti('phone')}</button><button class="hm-ib" data-p="vcall" data-u="${esc(u)}" aria-label="${esc(n)} kişisini görüntülü ara" data-tip="Görüntülü ara">${ic('video')}</button></div>`}).join('')}
  /* ana ekranın sağ/alt bölümü (onay, özet, yaklaşan, doğum günü, çevrimiçi arkadaşlar). Arkadaşların çevrimiçi bilgisi sayfa açıldıktan
     SONRA gelir → paint() her çağrıda değiştiyse yeniden yazar (önceden sadece açılışta çiziliyordu, arkadaşta bölüm boş kalıyordu — 2026-12-13). */
  const hmSide=()=>apHTML()+(hmOn('rc')&&typeof Recap!=='undefined'?Recap.homeHTML():'')+upHTML()+(typeof Ani!=='undefined'?Ani.html():'')+bdayHTML()+onlineHTML();
  function hmSideSync(){const s=$('#pane .hm-s');if(!s||s.contains(document.activeElement)&&document.activeElement!==document.body)return;let h='';try{h=hmSide()}catch{return}if(s._h===h)return;s._h=h;s.innerHTML=h}
  /* sohbet / sayfa açık mı: telefonda alttaki liste hazır bekler ama ekran okuyucu onu okumaz */
  function acSh(sh,v){sh.classList.toggle('open',!!v);const s=$('#sb');if(!s)return;if(v&&FNAR.matches){if(s.contains(document.activeElement))document.activeElement.blur();s.setAttribute('aria-hidden','true')}else s.removeAttribute('aria-hidden')}
  function home(){const sh=shell();Chat.unmount();ST.open='';acSh(sh,0);document.title='Toplantı';
    /* telefonda bu bölme hiç görünmez (ekran = sohbet listesi) → kurulmaz; ekran genişlerse kurulur */
    sh._dar=FNAR.matches;if(sh._dar){ST.tab=sekAdr();$('#pane').innerHTML='';paint();return}
    const nm=ST.me?.n||C.name||'',h=new Date().getHours(),hi=h<5?'İyi geceler':h<12?'Günaydın':h<18?'İyi günler':h<23?'İyi akşamlar':'İyi geceler',first=nm.trim().split(/\s+/)[0]||'';
    /* sade ana ekran (ilk gelen için tek bakışta anlaşılır): selam · Yeni toplantı + tek katıl satırı · iki küçük bağlantı · son toplantılar.
       Ekrana çiz (görüşmede paylaşım şeridinde ve Ayarlar'da) ve cihaz listesi (Ayarlar → Ses) buradan kaldırıldı — docs/KARARLAR.md */
    $('#pane').innerHTML=`<div class="hm">${paneTop('Toplantılar',`${typeof And!=='undefined'&&And?(And.yeni?`<button class="hm-up" data-and="gun">${ic('dl')}Yeni sürüm</button>`:''):isDroid()?`<button class="hm-up" data-bl="inst">${ic('dl')}Uygulamayı indir</button>`:typeof window.tpNative==='function'?(exeOld()?`<button class="hm-up" data-bl="inst">${ic('dl')}Yeni sürüm</button>`:`<button class="hm-up" data-bl="inst">${ic('tel')}Telefonuna kur</button>`):`<button class="hm-up" data-bl="inst">${ic('dl')}Uygulamayı indir</button>`}<button class="hm-ib" data-p="set" aria-label="Ayarlar" data-tip="Ayarlar">${ic('gear')}</button>`)}
      <div class="hm-b"><section class="hm-w hm-x">${mbarHTML()}<h1>${hi}${first?', '+esc(first):''}</h1><p class="hm-d">Görüntülü görüşme başlat ya da bir toplantıya katıl.</p>
        <div class="hm-main"><button class="btn pri hm-new" data-a="new">${ic('video')}Yeni toplantı</button>
          <form class="wj hm-j" autocomplete="off"><input class="in mono" id="wjc" maxlength="200" spellcheck="false" placeholder="Kod ya da bağlantı" aria-label="Toplantı kodu ya da bağlantısı" aria-describedby="wjm">
            ${ST.user?`<input type="hidden" id="wjn" value="${esc(nm)}">`:`<input class="in" id="wjn" maxlength="40" autocomplete="name" placeholder="Adın" aria-label="Görüneceğin ad" value="${esc(nm)}">`}<button class="btn sec go">Katıl</button></form></div>
        <p class="msg" id="wjm" role="status" aria-live="polite"></p>
        <div class="hm-q" role="group" aria-label="Hızlı işlemler"><button class="hm-qa" data-p="winv"><i>${pi('link')}</i><span>Bağlantı al</span></button><button class="hm-qa" data-plh><i>${Chat.ti('cal')}</i><span>Planla</span></button><button class="hm-qa" data-p="set" data-t="ses"><i>${ic('mic')}</i><span>Sesi dene</span></button><button class="hm-qa" data-yardim><i>${Chat.ti('bot')}</i><span>Yardımcı</span></button><button class="hm-qa" data-zen data-tip="Her şeyi gizle, arka planı izle (Z)"><i>${Chat.ti('planet')}</i><span>İzle</span></button><button class="hm-qa" data-trailer data-tip="Tanıtım filmi (1,5 dk)"><i>${Chat.ti('film')}</i><span>Fragman</span></button><button class="hm-qa" data-news="1"><i>${ic('spark')}</i><span>Yenilikler</span></button></div>
        <div class="hm-more">${ST.user?'':'<button class="lnk" data-p="signin">Giriş yap</button><button class="lnk" data-qrpc>Telefonla giriş</button>'}</div>
        <div class="wi-l" id="wil" hidden></div></section>
        <section class="hm-s hm-x">${hmSide()}</section></div></div>`;
    const c=$('#wjc');c.addEventListener('input',()=>{const k=parseCode(c.value),m=$('#wjm');m.className='msg';m.textContent=k?`Toplantı ${fmtCode(k)} — Enter'a bas`:''});
    {const s=$('#pane .hm-s');if(s)s._h=s.innerHTML.length?hmSide():''}
    if(ST.inv)invPaint();
    if(typeof Wid!=='undefined')Wid.mount();
    if(!RM())[...$('#pane .hm-b').children].forEach((e,i)=>e.animate([{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0'}],{duration:440,delay:40+i*70,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'}));
    paint()}
  /* sağ bölmede sayfa (ayarlar): telefonda da görünür (open) */
  function page(title,html,geri='home'){const sh=shell();Chat.unmount();ST.open='';acSh(sh,1);
    $('#pane').innerHTML=`<div class="hm">${paneTop(title,`<button class="hm-ib" data-p="${geri}" aria-label="Geri" data-tip="Geri">${ic('back')}</button>`)}${html}</div>`;paint();return $('#pane .hm')}
  function sbToggle(){const sh=$('#app>.shell');if(!sh)return;if(window.Duzen?.sbt?.())return;const x=!sh.classList.contains('sbx');sh.classList.toggle('sbx',x);lss('toplanti:sbx',x?'1':'');
    $$('.sbt').forEach(b=>b.setAttribute('aria-expanded',String(!x)))}
  function invPaint(){const el=$('#wil');if(!el)return;const u=link(ST.inv);el.hidden=false;
    el.innerHTML=`<div class="wi-u"><span class="mono" title="${esc(u)}">${esc(u.replace(/^https?:\/\//,''))}</span><button class="btn sm" data-p="wcopy">${ic('copy')}Kopyala</button>${navigator.share?`<button class="btn sm" data-p="wshare">Paylaş</button>`:''}</div>
      <p class="hint">Bağlantıyı alan herkes hesapsız, misafir olarak katılır. Kod: <b class="mono">${fmtCode(ST.inv)}</b></p>
      <button class="btn pri" data-p="wgo">${ic('video')}Toplantıya gir</button>`;if(!RM())el.animate([{opacity:0,translate:'0 -6px',scale:'.98'},{opacity:1,translate:'0 0',scale:'1'}],{duration:340,easing:'cubic-bezier(.2,1.1,.3,1)'})}
  async function copyInv(){const u=link(ST.inv);try{await navigator.clipboard.writeText(u);toast('Davet bağlantısı kopyalandı — istediğine gönder')}catch{const sp=$('.wi-u span');if(sp)getSelection().selectAllChildren(sp);toast(FNAR.matches?'Kopyalanamadı. Bağlantı seçili, basılı tutup kopyala':'Kopyalanamadı — bağlantı seçili, Ctrl+C ile kopyala')}}
  function openChat(k){const sh=shell();acSh(sh,1);ST.open=k;const pane=$('#pane');pane.innerHTML='<div class="ch-host" id="chh"></div>';Chat.mount($('#chh'),k,'full');try{Bil.stackClear(ntag(String(k).startsWith('dm:'),k))}catch{}
    document.title=Chat.titleOf(k)+' · Toplantı';paint();if(!RM()&&MOBILE===false&&innerWidth>760)pane.firstChild.animate([{opacity:0,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:220,easing:'cubic-bezier(.2,.8,.2,1)'})}
  function openDM(u){if(location.hash!=='#dm='+u){location.hash='dm='+u;return}
    /* zaten bu DM açıksa (ve sohbet listesi yerindeyse) yeniden kurma */
    if(ST.open===dmKey(u)&&ST.user&&$('#pane .ch-host')){acSh(shell(),1);return}
    if(!ST.ready){setTimeout(()=>openDM(u),150);return}
    if(!ST.user){home();ST.tab='friends';paint();toast('Özel mesajları görmek için giriş yap','Giriş yap',signIn);return}
    watchProf(u);openChat(dmKey(u))}

  /* 📌 sohbet sabitleme, ⭐ favoriler, 🗂 listeler (2026-12-08g, kullanıcı: “sohbet favorileme, sabitleme, gruplama getir, WhatsApp'taki gibi”).
     Bu cihazda: toplanti:cpin [anahtar] (en çok 5, sırası korunur) · toplanti:cfav [anahtar] · toplanti:clists [{n,k:[anahtar]}] · süzgeç toplanti:cf (''|un|fav|grp|L:<ad>).
     Satıra sağ tık / basılı tut / ⌄ → menü. */
  const arr=k=>{const v=lsg(k,[]);return Array.isArray(v)?v:[]};
  const cpin=()=>arr('toplanti:cpin').filter(x=>typeof x==='string'),cfav=()=>arr('toplanti:cfav').filter(x=>typeof x==='string');
  const clists=()=>arr('toplanti:clists').filter(x=>x&&typeof x.n==='string'&&Array.isArray(x.k));
  const pinU=k=>{const i=cpin().indexOf(k);return i<0?0:100-i};
  function cTog(key,k){const a=arr(key),i=a.indexOf(k);if(i>=0)a.splice(i,1);else{if(key==='toplanti:cpin'&&a.length>=5){toast('En çok 5 sohbet sabitlenebilir');return false}a.unshift(k)}lss(key,a);paint();return i<0}
  function clTog(n,k){const L=clists(),l=L.find(x=>x.n===n);if(!l)return;const i=l.k.indexOf(k);if(i>=0)l.k.splice(i,1);else l.k.push(k);lss('toplanti:clists',L);paint()}
  function clNew(n,k){n=String(n||'').trim().slice(0,24);if(!n)return;const L=clists();if(!L.find(x=>x.n===n))L.push({n,k:k?[k]:[]});else if(k)L.find(x=>x.n===n).k.includes(k)||L.find(x=>x.n===n).k.push(k);lss('toplanti:clists',L);paint()}
  function clDel(n){lss('toplanti:clists',clists().filter(x=>x.n!==n));if(ST.cf==='L:'+n){ST.cf='';lss('toplanti:cf','')}paint()}
  function cMenu(k,anchor){const pinned=cpin().includes(k),fav=cfav().includes(k),L=clists(),grp=!k.startsWith('dm:'),mu=Chat.muted?.(k);
    const p=Chat.pop(`<div class="pm cm-m" role="menu"><button role="menuitem" data-cm="pin">${Chat.ti('pin')}${pinned?'Sabitlemeyi kaldır':'Sabitle'}</button><button role="menuitem" data-cm="fav">${Chat.ti('star')}${fav?'Favorilerden çıkar':'Favorilere ekle'}</button>
      <hr>${L.length?'<p class="ft-mh">Listeler</p>':''}${L.map(l=>`<button role="menuitemcheckbox" aria-checked="${l.k.includes(k)}" data-cm="l" data-n="${esc(l.n)}"><span class="ft-ck" aria-hidden="true">${l.k.includes(k)?'✓':''}</span>${esc(l.n)}</button>`).join('')}
      <button role="menuitem" data-cm="lnew">${Chat.ti('plus')}Yeni listeye ekle…</button><form class="ft-new cm-new" hidden><input class="in" maxlength="24" placeholder="Liste adı (ör. İş, Okul)" aria-label="Yeni liste adı"><button class="btn pri">Ekle</button></form>
      <hr><button role="menuitem" data-cm="read">${Chat.ti('check')}Okundu say</button>${k!==Chat.SIK&&k!==Chat.CL?`<button role="menuitem" class="dan" data-cm="rm">${ic('x')}Listeden kaldır</button>`:''}</div>`,anchor,'cmp',false);
    p.addEventListener('submit',e=>{e.preventDefault();const v=$('input',p).value.trim();if(!v)return;clNew(v,k);toast(`🗂 “${v}” listesine eklendi`);Chat.closePop()});
    p.addEventListener('click',e=>{const b=e.target.closest('[data-cm]');if(!b)return;const a=b.dataset.cm;
      if(a==='pin'){const on=cTog('toplanti:cpin',k);if(on!==false)toast(on?'📌 Sabitlendi':'Sabitleme kaldırıldı');Chat.closePop()}
      else if(a==='fav'){toast(cTog('toplanti:cfav',k)?'⭐ Favorilere eklendi':'Favorilerden çıkarıldı');Chat.closePop()}
      else if(a==='l'){clTog(b.dataset.n,k);const on=b.getAttribute('aria-checked')!=='true';b.setAttribute('aria-checked',String(on));b.querySelector('.ft-ck').textContent=on?'✓':''}
      else if(a==='lnew'){b.hidden=true;const f=$('.cm-new',p);f.hidden=false;$('input',f).focus()}
      else if(a==='read'){Chat.closePop();try{Chat.markRead?.(k)}catch{}paint()}
      else if(a==='rm'){Chat.closePop();if(grp)leave(k,'Sohbet listeden kaldırıldı');else dmHide(k)}})}
  function cfBar(it){const L=clists(),f=ST.cf||'',un=it.filter(x=>x.unread).length,b=(v,n,c)=>`<button data-p="cf" data-t="${esc(v)}" aria-pressed="${f===v}">${n}${c?` <small>${c}</small>`:''}</button>`;
    return`<div class="fr-tf cf-bar" role="group" aria-label="Sohbetleri süz">${b('','Tümü')}${b('un','Okunmamış',un||'')}${b('fav','Favoriler')}${b('grp','Gruplar')}${L.map(l=>b('L:'+l.n,esc(l.n))).join('')}<button data-p="cfnew" aria-label="Yeni liste" data-tip="Yeni liste">＋</button></div>`}
  function cfApply(it){const f=ST.cf||'';if(!f)return it;if(f==='un')return it.filter(x=>x.unread);if(f==='fav'){const F=cfav();return it.filter(x=>F.includes(x.key))}if(f==='grp')return it.filter(x=>!x.key.startsWith('dm:'));
    if(f.startsWith('L:')){const l=clists().find(x=>x.n===f.slice(2));return l?it.filter(x=>l.k.includes(x.key)):it}return it}
  /* 🧩 kenar listesi parça parça çizilir (2026-12-23): her satır SR ile başlar; değişmeyen satırın düğümü yerinde kalır, sadece değişen/yeni satır kurulur
     (eskiden her mesajda, her “yazıyor…”da 40 satırın hepsi silinip baştan kuruluyordu — zayıf telefonda en büyük donma buydu). */
  const SR='\u0001';
  function rowsPut(l,h){const P=h.split(SR),O=l._p;let same=O&&O.length;if(same)for(const o of O)for(const n of o.n)if(n.parentNode!==l){same=false;break}
    if(!same)l.textContent='';const by=new Map();if(same)for(const o of O){const a=by.get(o.h);a?a.push(o):by.set(o.h,[o])}
    const N=[],Y=[];for(const x of P){if(!x)continue;const o=by.get(x)?.shift()||{h:x,n:null};if(!o.n)Y.push(o);N.push(o)}
    /* yeni satırların hepsi tek seferde kurulur (araya boş yorum konur) */
    if(Y.length){const t=document.createElement('template');t.innerHTML=Y.map(o=>o.h).join('<!--r-->');let i=0;Y[0].n=[];for(const n of [...t.content.childNodes]){if(n.nodeType===8&&n.data==='r'){Y[++i].n=[];continue}Y[i].n.push(n)}}
    for(const a of by.values())for(const o of a)for(const n of o.n)n.remove();
    let at=l.firstChild;for(const o of N)for(const n of o.n){if(n===at)at=at.nextSibling;else l.insertBefore(n,at)}l._p=N}
  function rowChat(x){const dm=x.key.startsWith('dm:'),u=dm?otherOf(x.key):'',pp=x.people;
    const av=dm?avatar(x.title,u,u):Chat.gpAv(x.key,pp.length?avatar(pp[0][1],pp[0][0],pp[0][0]):avatar('#',x.key));
    return SR+`<button class="sb-r${ST.open===x.key?' on':''}" data-p="open" data-k="${esc(x.key)}"><span class="sb-av">${av}${dm?dot(u):''}</span>
      <span class="sb-rt"><b>${!dm&&Chat.isLocked?.(x.key)?`<span class="sb-lk" role="img" aria-label="şifreli">${Chat.ti('lock')}</span>`:''}${esc(x.title)}</b>${(()=>{const d=ST.open!==x.key&&!x.typing&&Chat.draft?.(x.key);return d?`<span class="sb-dr"><em>Taslak:</em> ${esc(d.replace(/\s+/g,' ').slice(0,80))}</span>`:`<span class="${x.typing?'ty':''}">${x.typing?(dm||!Array.isArray(x.typing)?'yazıyor…':x.typing.length>2?x.typing.length+' kişi yazıyor…':x.typing.join(', ')+' yazıyor…'):esc((x.pre||(dm?'':'Henüz mesaj yok')).replace(/\s+/g,' ').slice(0,90))}</span>`})()}</span>
      <span class="sb-rm"><small class="${x.unread?'nw':''}">${x.at&&x.last?Chat.when(x.at):''}</small><span class="sb-rb">${cfav().includes(x.key)?'<em class="sb-fv" aria-label="favori">⭐</em>':''}${cpin().includes(x.key)?'<em class="sb-pn" aria-label="sabitlendi">📌</em>':''}${Chat.muted?.(x.key)?'<em class="sb-mu" aria-label="sessiz">🔕</em>':''}${x.unread?`<i${Chat.muted?.(x.key)?' class="mu"':''}>${x.unread>99?'99+':x.unread}</i>`:''}<span class="sb-cx" role="button" tabindex="-1" data-p="cmenu" data-k="${esc(x.key)}" aria-label="Sohbet seçenekleri">⌄</span></span></span></button>`}
  function signInCard(why){return`<div class="sb-in"><div class="sb-ini">${pi('group')}</div><b>Arkadaşlarınla konuş</b><p>${why||'Giriş yap: adın ve fotoğrafın olsun, arkadaş ekle, özel mesajlaş, tek dokunuşla ara.'}</p>
    <button class="btn sec sb-g" data-p="signin">${GG}Google ile giriş yap</button><button type="button" class="lnk sb-qr" data-qrpc>Telefonla giriş (karekod)</button><small>Toplantılara ve gruplara hesapsız da katılabilirsin.</small></div>`}
  /* mini bar (2026-12-09, kullanıcı: “bu bardan hızlıca Google'ı, YouTube'u açabilelim”): Enter = Google, Shift+Enter ya da kırmızı düğme = YouTube;
     boşken siteyi açar, adres yazılırsa o adrese gider. Hep yeni sekmede (EXE'de varsayılan tarayıcıda). */
  const GLOGO='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z"/></svg>',
    YLOGO='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="4.5" width="22" height="15" rx="4.5" fill="#FF0033"/><path d="M10 8.6v6.8l5.8-3.4z" fill="#fff"/></svg>';
  /* ana ekranda isteğe bağlı parçalar (2026-12-12, sadeleştirme: kurulumun “Ana ekran” adımında seçilir; varsayılan KAPALI) — toplanti:hm {mb arama çubuğu, rc kullanım özeti} */
  const hmOn=k=>{try{return!!(JSON.parse(localStorage.getItem('toplanti:hm')||'{}')||{})[k]}catch{return false}};
  const mbarHTML=(side)=>!hmOn('mb')?'':`<form class="mbar${side?' mbar-sb':''}" role="search" aria-label="Google ya da YouTube'da ara"><svg class="mbar-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/></svg><input type="search" autocomplete="off" spellcheck="false" enterkeyhint="search" placeholder="Google'da ara ya da adres yaz" aria-label="Arama ya da adres"><button type="button" class="mbar-b" data-mb="g" aria-label="Google'da aç" data-tip="Google · Enter">${GLOGO}</button><button type="button" class="mbar-b" data-mb="y" aria-label="YouTube'da aç" data-tip="YouTube · Shift+Enter">${YLOGO}</button></form>`;
  function mbGo(k,q){q=String(q||'').trim();let u;
    if(!q)u=k==='y'?'https://www.youtube.com/':'https://www.google.com/';
    else if(/^(https?:\/\/)?[\w-]+(\.[\w-]+)+(:\d+)?(\/\S*)?$/i.test(q)&&!/\s/.test(q))u=/^https?:/i.test(q)?q:'https://'+q;
    else u=k==='y'?'https://www.youtube.com/results?search_query='+encodeURIComponent(q):'https://www.google.com/search?q='+encodeURIComponent(q);
    window.open(u,'_blank','noopener');document.querySelectorAll('.mbar input').forEach(i=>{i.value='';i.blur()})}
  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-mb]');if(!b)return;e.preventDefault();mbGo(b.dataset.mb,b.closest('.mbar')?.querySelector('input')?.value)});
  document.addEventListener('keydown',e=>{if(!e.target?.matches?.('.mbar input')||e.key!=='Enter'||e.isComposing)return;e.preventDefault();mbGo(e.shiftKey?'y':'g',e.target.value)});
  document.addEventListener('submit',e=>{if(e.target.matches?.('.mbar'))e.preventDefault()},true);
  function listChats(){const it=[];Chat.rooms().forEach(r=>{if(!r.c.startsWith('dm:'))it.push(Chat.peek(r.c))});
    if(ST.user)okFriends().forEach(u=>{const x=Chat.peek(dmKey(u));if(x.last&&(ST.open===x.key||!dmHidden(x)))it.push(x)});
    it.sort((a,b)=>pinU(b.key)-pinU(a.key)||pinK(b.key)-pinK(a.key)||(b.at||0)-(a.at||0));
    if(ST.cf===undefined)ST.cf=String(lsg('toplanti:cf','')||'');if(ST.cf.startsWith('L:')&&!clists().find(l=>'L:'+l.n===ST.cf))ST.cf='';
    ST.okn=it.filter(x=>x.unread&&!Chat.muted?.(x.key)).length;const bar=it.length>1||ST.cf||clists().length?cfBar(it):'',vis=cfApply(it);
    if(it.length&&!vis.length)return bar+`<div class="sb-e"><b>Bu süzgeçte sohbet yok</b><p>${ST.cf==='fav'?'Bir sohbete sağ tıkla ya da basılı tut → ⭐ Favorilere ekle.':ST.cf==='un'?'Okunmamış mesajın yok.':ST.cf.startsWith('L:')?'Bir sohbete sağ tıkla ya da basılı tut → listeye ekle.':''}</p>${ST.cf.startsWith('L:')?`<button class="btn sec" data-p="cfdel" data-t="${esc(ST.cf.slice(2))}">Listeyi sil</button>`:''}</div>`;
    if(!it.length)return ST.user?`<div class="sb-e"><b>Henüz sohbet yok</b><p>Arkadaşlar sekmesinden birine yaz ya da bir grup kur.</p><button class="btn sec" data-p="group">${pi('group')}Yeni grup</button></div>`:signInCard();
    return bar+vis.map(rowChat).join('')+(ST.user?'':`<div class="sb-hint">${signInCard('Giriş yaparsan arkadaş ekleyip özel mesajlaşabilirsin.')}</div>`)}
  /* Gruplar sekmesi: tek dokunuşla grup kur + koda katıl + sadece gruplar */
  function listGroups(){const it=Chat.rooms().filter(r=>!r.c.startsWith('dm:')).map(r=>Chat.peek(r.c)).sort((a,b)=>pinU(b.key)-pinU(a.key)||pinK(b.key)-pinK(a.key)||(b.at||0)-(a.at||0));
    return`<div class="sb-gn"><button class="sb-gnb" data-p="group"><span class="sb-gni">${pi('plus')}</span><span><b>Yeni grup</b><small>${ST.user?'Arkadaşlarını seç, adını yaz — hepsi bu':'Kur, bağlantısını gönder'}</small></span></button>
      <button class="sb-gnb" data-p="gjoin"><span class="sb-gni">${pi('key')}</span><span><b>Gruba katıl</b><small>Kod ya da bağlantı ile</small></span></button></div>`+
      (it.length?it.map(rowChat).join(''):`<div class="sb-e"><b>Henüz grup yok</b><p>Yeni grup kur; katılanlar burada listelenir.</p></div>`)}
  /* 📱 Aramalar sekmesi (telefon): dört kısayol · yaklaşan planlar · son aramalar. Bilgisayardaki ana ekranın işlerinin telefondaki yeri.
     Geçmiş ayrıca saklanmaz: sohbetlerdeki arama kartlarından (k:'call') okunur; art arda aynı kişi, aynı gün, aynı yön tek satırda (3) diye birleşir. */
  function aramalar(){const L=[],G=[];for(const k of new Set([...Chat.rooms().map(r=>r.c),...(ST.user?okFriends().map(dmKey):[])])){if(k.startsWith('dm:')&&!ST.user)continue;let s;try{s=Chat.room(k)}catch{continue}
      for(const m of s.msgs.values())if(m.k==='call'&&!m.x&&/^[A-Z0-9]{6}$/.test(m.c||''))L.push({k,at:m.at,me:Chat.isMine(m.u),v:/^Sesli/.test(m.t||''),d:new Date(m.at).toDateString(),n:1})}
    L.sort((a,b)=>b.at-a.at);for(const x of L){const g=G[G.length-1];if(g&&g.k===x.k&&g.me===x.me&&g.d===x.d){g.n++;continue}if(G.length>=40)break;G.push(x)}return G}
  function rowArama(x){const dm=x.k.startsWith('dm:'),u=dm?otherOf(x.k):'',t=Chat.titleOf(x.k)||'Sohbet',E=esc(x.k),lv=typeof liveFor==='function'&&liveFor(x.k);
    return SR+`<div class="sb-r fr ar${x.me?' giden':''}"><button class="sb-rb" data-p="open" data-k="${E}"><span class="sb-av">${dm?avatar(t,u,u)+dot(u):Chat.gpAv(x.k,avatar('#',x.k))}</span><span class="sb-rt"><b>${esc(t)}${x.n>1?` (${x.n})`:''}</b><span>${lv?'<em class="ar-c">Şu an açık</em>':`${pi(x.me?'ok1':'ok2')}${x.me?'Sen aradın':dm?'Seni aradı':'Toplantı başladı'} · ${Chat.when(x.at)}`}</span></span></button><span class="sb-ra">${lv?`<button class="btn sm pri" data-p="ara" data-k="${E}">Katıl</button>`:`<button class="sb-ib" data-p="ara" data-k="${E}"${x.v?' data-v="1"':''} aria-label="${esc(t)}: ${x.v?'sesli':'görüntülü'} ara">${x.v?Chat.ti('phone'):ic('video')}</button>`}</span></div>`}
  function listCalls(){const L=aramalar(),k=(a,i,n)=>`<button ${a}><i>${i}</i><span>${n}</span></button>`;
    return`<div class="ar-k" role="group" aria-label="Hızlı işlemler">${k('data-a="new"',ic('video'),'Yeni toplantı')}${k('data-p="join"',pi('key'),'Kodla katıl')}${k('data-plh',Chat.ti('cal'),'Planla')}${k('data-p="winv"',pi('link'),'Bağlantı al')}</div>`+
      SR+(u=>u&&`<div class="ar-y">${u}</div>`)(upHTML())+SR+(L.length?'<h3 class="sb-sh">Son aramalar</h3>'+L.map(rowArama).join(''):`<div class="sb-e"><b>Henüz arama yok</b><p>Bir sohbeti açıp üstteki telefona ya da kameraya dokun.</p></div>`)}
  /* 🏷 arkadaş etiketleri (2026-12-08e, kullanıcı: “arkadaşlarımıza tag ekleme getir”): sadece bu cihazda, toplanti:ftag = {uid:[etiket]} · süzgeç toplanti:ftf */
  const FT_PRE=['Okul','İş','Aile','Oyun','Yakın','Spor'];
  const ftAll=()=>{const o=lsg('toplanti:ftag',{});return o&&typeof o==='object'?o:{}},ftOf=u=>(ftAll()[u]||[]).filter(x=>typeof x==='string');
  const ftTags=()=>{const c={};for(const[u,l]of Object.entries(ftAll()))if(ST.friends.get(u)?.s==='ok')for(const t of l)c[t]=(c[t]||0)+1;return c};
  function ftSet(u,t,on){const o=ftAll(),l=new Set(o[u]||[]);t=String(t).trim().slice(0,20);if(!t)return;on?l.add(t):l.delete(t);if(l.size)o[u]=[...l];else delete o[u];lss('toplanti:ftag',o);if(!on&&ST.ftf===t&&!ftTags()[t]){ST.ftf='';lss('toplanti:ftf','')}paint()}
  /* telefonda sade görünümde 🏷 ve mesaj düğmesi satırda yok (satıra dokun = mesaj, basılı tut = etiket) → menü satıra tutunur */
  const ftA=(u,b)=>{const r=$(`.fr[data-fu="${CSS.escape(u)}"]`),t=r?.querySelector('[data-p=ftag]');return t?.offsetParent?t:r||b};
  function ftMenu(u,anchor){const cur=new Set(ftOf(u)),all=[...new Set([...FT_PRE,...Object.keys(ftTags()),...cur])];
    Chat.pop(`<div class="pm ft-m" role="menu" aria-label="${esc(nameOf(u)||'Arkadaş')} etiketleri"><p class="ft-mh">${esc(nameOf(u)||'Arkadaş')} · etiketler</p>${all.map(t=>`<button role="menuitemcheckbox" aria-checked="${cur.has(t)}" data-p="ftgl" data-u="${esc(u)}" data-t="${esc(t)}"><span class="ft-ck" aria-hidden="true">${cur.has(t)?'✓':''}</span>${esc(t)}</button>`).join('')}<form class="ft-new" data-u="${esc(u)}"><input class="in" maxlength="20" placeholder="Yeni etiket" aria-label="Yeni etiket"><button class="btn pri">Ekle</button></form><p class="ft-mh">Sadece sende görünür</p></div>`,anchor,'ftp',false)}
  document.addEventListener('submit',e=>{const f=e.target.closest?.('.ft-new');if(!f)return;e.preventDefault();const v=f.querySelector('input').value.trim();if(!v)return;const u=f.dataset.u;ftSet(u,v,true);ftMenu(u,$(`.fr[data-fu="${CSS.escape(u)}"] [data-p=ftag]`)||f)});
  function rowFriend(u,s){const p=ST.prof.get(u),n=p?.n||'…';
    const act=s==='in'?`<button class="sb-ok" data-p="accept" data-u="${esc(u)}">Kabul et</button><button class="sb-ib" data-p="decline" data-u="${esc(u)}" aria-label="Reddet" data-tip="Reddet">${ic('x')}</button><button class="sb-ib sb-blk" data-p="blkreq" data-u="${esc(u)}" aria-label="Engelle" data-tip="Engelle"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/></svg></button>`
      :s==='out'?`<button class="sb-tx" data-p="cancel" data-u="${esc(u)}">Geri al</button>`
      :`<button class="sb-ib" data-p="ftag" data-u="${esc(u)}" aria-label="${esc(n)} için etiket" data-tip="Etiket"><span aria-hidden="true">🏷</span></button><button class="sb-ib" data-p="dm" data-u="${esc(u)}" aria-label="${esc(n)} ile mesajlaş" data-tip="Mesaj">${pi('msg')}</button>${FNAR.matches?`<button class="sb-ib" data-p="voice" data-u="${esc(u)}" aria-label="${esc(n)} kişisini sesli ara">${Chat.ti('phone')}</button>`:''}<button class="sb-ib" data-p="vcall" data-u="${esc(u)}" aria-label="${esc(n)} kişisini görüntülü ara" data-tip="Görüntülü ara">${ic('video')}</button>`;
    return SR+`<div class="sb-r fr" data-fu="${esc(u)}" data-fs="${s}"><button class="sb-rb" data-p="${s==='ok'?'dm':'noop'}" data-u="${esc(u)}" ${s==='ok'?'':'tabindex="-1"'}><span class="sb-av">${avatar(n,u,u)}${s==='ok'?dot(u):''}</span>
      <span class="sb-rt"><b>${esc(n)}</b><span class="${s==='ok'&&stOf(u)==='on'?'on':''}">${s==='ok'?ftOf(u).map(t=>`<i class="fr-tg">${esc(t)}</i>`).join(''):''}${s==='in'?'Arkadaşlık isteği':s==='out'?'İstek gönderildi':esc(seenTxt(u)||'@'+(p?.h||''))}</span></span></button><span class="sb-ra">${act}</span></div>`}
  /* kullanıcı adıyla ekle + profil bağlantısı: bilgisayarda sekmelerin altında durur, telefonda Arkadaşlar listesinin başındadır */
  const ekleHTML=()=>ST.user&&ST.me?`<form class="sb-add"><input class="in" id="faq" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Kullanıcı adı ile ekle (@ali)" aria-label="Arkadaşının kullanıcı adı"><button class="btn pri" aria-label="Arkadaş ekle">${pi('add')}</button></form>
          <p class="msg" id="fam" role="status" aria-live="polite"></p><button class="lnk sb-share" data-p="share">${ic('copy')}Profil bağlantımı kopyala</button>`:'';
  function listFriends(){if(!ST.user)return signInCard(ST.pendAdd?`@${esc(ST.pendAdd)} seni arkadaş olarak eklemeni istiyor. Önce giriş yap.`:'');
    if(ST.meOk&&!ST.me)return`<div class="sb-e"><b>Profilini tamamla</b><p>Arkadaşların seni bulabilsin diye bir ad ve kullanıcı adı seç.</p><button class="btn pri" data-p="me">Profili oluştur</button></div>`;
    let h='';const pa=ST.pa;
    if(pa){h+=pa.err?`<div class="sb-pa"><p>${esc(pa.err)}</p><button class="sb-tx" data-p="paX">Kapat</button></div>`
      :`<div class="sb-pa"><span class="sb-av">${avatar(nameOf(pa.u),pa.u,pa.u)}</span><span class="sb-rt"><b>${esc(nameOf(pa.u)||'@'+pa.h)}</b><span>@${esc(pa.h)}</span></span>${ST.friends.get(pa.u)?.s==='ok'?`<button class="sb-ok" data-p="dm" data-u="${esc(pa.u)}">Mesaj yaz</button>`:`<button class="sb-ok" data-p="paAdd">Ekle</button>`}<button class="sb-ib" data-p="paX" aria-label="Kapat">${ic('x')}</button></div>`}
    else if(ST.pendAdd)h+=`<div class="sb-pa"><p>@${esc(ST.pendAdd)} aranıyor…</p></div>`;
    const by=s=>[...ST.friends].filter(([,v])=>v.s===s).map(([u])=>u),inn=by('in'),out=by('out');let ok=okFriends();
    if(inn.length)h+=`<h3 class="sb-sh">İstekler · ${inn.length}</h3>`+inn.map(u=>rowFriend(u,'in')).join('');
    const tg=ftTags(),tk=Object.keys(tg).sort((a,b)=>tg[b]-tg[a]||a.localeCompare(b,'tr'));if(ST.ftf===undefined)ST.ftf=String(lsg('toplanti:ftf','')||'');if(ST.ftf&&!tg[ST.ftf])ST.ftf='';
    if(tk.length&&ok.length)h+=`<div class="fr-tf" role="group" aria-label="Etikete göre süz"><button data-p="ftf" data-t="" aria-pressed="${!ST.ftf}">Tümü</button>${tk.map(t=>`<button data-p="ftf" data-t="${esc(t)}" aria-pressed="${ST.ftf===t}">${esc(t)} <small>${tg[t]}</small></button>`).join('')}</div>`;
    const okAll=ok;ok=ST.ftf?ok.filter(u=>ftOf(u).includes(ST.ftf)):ok;
    const on=ok.filter(online);
    if(ok.length)h+=`<h3 class="sb-sh">${ST.ftf?esc(ST.ftf):'Arkadaşlar'} · ${ok.length}${on.length?` <em>${on.length} çevrimiçi</em>`:''}</h3>`+[...on,...ok.filter(u=>!online(u))].map(u=>rowFriend(u,'ok')).join('');
    if(out.length)h+=`<h3 class="sb-sh">Gönderilen istekler</h3>`+out.map(u=>rowFriend(u,'out')).join('');
    if(!okAll.length&&!inn.length&&!out.length&&!pa)h+=`<div class="sb-e"><b>Henüz arkadaşın yok</b><p>Yukarıya arkadaşının kullanıcı adını yaz ya da profil bağlantını gönder.</p></div>`;
    return h}
  /* 🔍 genel arama (2026-12-08e, kullanıcı: “sohbet aramasını sol üste taşı, WhatsApp'taki gibi”): sohbet/grup adları, arkadaşlar, mesajlar (bu cihazdakiler) */
  function listSearch(q){const L=x=>String(x||'').toLocaleLowerCase('tr'),ql=L(q),keys=[...Chat.rooms().map(r=>r.c),...(ST.user?okFriends().map(dmKey):[])];
    const ch=keys.map(k=>Chat.peek(k)).filter(x=>L(x.title).includes(ql)).sort((a,b)=>(b.at||0)-(a.at||0));
    const fr=ST.user?okFriends().filter(u=>!ch.some(x=>x.key===dmKey(u))&&(L(nameOf(u)).includes(ql)||L(ST.prof.get(u)?.h).includes(ql))):[];
    const ms=Chat.findAll?.(keys,q)||[],hl=t=>{const s=String(t).replace(/\s+/g,' '),i=L(s).indexOf(ql),a=Math.max(0,i-30);return i<0?esc(s.slice(0,90)):(a?'…':'')+esc(s.slice(a,i))+'<mark>'+esc(s.slice(i,i+q.length))+'</mark>'+esc(s.slice(i+q.length,i+q.length+70))};
    let h='';if(ch.length)h+=`<h3 class="sb-sh">Sohbetler</h3>`+ch.map(rowChat).join('');if(fr.length)h+=`<h3 class="sb-sh">Kişiler</h3>`+fr.map(u=>rowFriend(u,'ok')).join('');
    if(ms.length)h+=`<h3 class="sb-sh">Mesajlar</h3>`+ms.map(m=>`<button class="sb-r sb-qm" data-p="qopen" data-k="${esc(m.c)}" data-id="${esc(m.id)}"><span class="sb-rt"><b>${esc(Chat.peek(m.c).title)}</b><span>${esc(m.n)}: ${hl(m.t)}</span></span><span class="sb-rm"><small>${Chat.when(m.at)}</small></span></button>`).join('');
    return h||`<div class="sb-e"><b>Sonuç yok</b><p>“${esc(q)}” için sohbet, kişi ya da mesaj bulunamadı.${ST.user?' Yeni biri mi? Arkadaşlar sekmesinden kullanıcı adıyla ekle.':''}</p></div>`}
  /* 📱 telefonda adlar tam sığar (2026-12-23, kullanıcı: “isimleri tam sığdır, WhatsApp gibi; fontu küçültebilirsin”): hepsi aynı (biraz küçük) boyda başlar (people.css);
     sığmayan ad kademeli küçülür (en az FMIN), o da yetmezse iki satır (.nm2, sığdığı en büyük boyda: FIKI). Ölçüm rAF'ta: önce hepsi okunur, sonra hepsi yazılır. Chat.paintHead de çağırır. */
  const FMIN=12.5,FIKI=[14.5,13.5,FMIN],FNAR=matchMedia('(max-width:760px)');let fitR=0;
  function fitDo(){fitR=0;const E=[...document.querySelectorAll(altta()?'.ch-ht>b':'#sb .sb-rt>b,#sb .sb-ti>b,.ch-ht>b')].filter(e=>{if(!FNAR.matches)return true;if(e._ft===e.textContent&&e._fw===innerWidth)return false;return!e.checkVisibility||e.checkVisibility({contentVisibilityAuto:true})/* ekranda olmayan satır görününce ölçülür (contentvisibilityautostatechange) */});if(!E.length)return;
    if(!FNAR.matches){E.forEach(e=>{if(e._fk){e._fk=e._ft=''/* dik tutulunca yeniden ölçülsün */;e.style.fontSize='';e.classList.remove('nm2')}});return}
    const T=E.filter(e=>e._fk!==e.textContent+'|'+e.parentElement.clientWidth);if(!T.length)return;T.forEach(e=>{e.style.fontSize='';e.classList.remove('nm2')});
    const M=T.map(e=>[e,e.clientWidth,e.scrollWidth,parseFloat(getComputedStyle(e).fontSize)]);let iki=[];
    for(const[e,c,w,f]of M){if(!c)continue;if(w>c){const n=Math.floor(f*(c-1)/w*4)/4;if(n>=13.5)e.style.fontSize=n+'px';else{e.classList.add('nm2');iki.push(e)}}}
    for(const n of FIKI){if(!iki.length)break;iki.forEach(e=>e.style.fontSize=n+'px');iki=iki.filter(e=>e.scrollHeight>e.clientHeight+2||e.scrollWidth>e.clientWidth)}
    T.forEach(e=>{const w=e.parentElement.clientWidth;e._fk=e.textContent+'|'+w;if(w){e._ft=e.textContent;e._fw=innerWidth}/* ölçülmüş ad bir daha ölçülmez */})}
  const fit=window.tpFit=()=>{if(!fitR)fitR=requestAnimationFrame(fitDo)};addEventListener('resize',fit);document.addEventListener('contentvisibilityautostatechange',e=>{if(!e.skipped)fit()},true);document.fonts?.addEventListener?.('loadingdone',()=>{document.querySelectorAll('.sb-rt>b,.ch-ht>b').forEach(e=>e._fk=e._ft='');fit()});
  FNAR.addEventListener('change',()=>{const sh=$('#app>.shell');if(!sh)return;acSh(sh,sh.classList.contains('open'));if(!FNAR.matches&&sh._dar&&!sh.classList.contains('open')&&!C.in)home();else paint()});
  /* telefonda ana ekran = bu liste: Android tarayıcısında uygulamayı öner (✕ → 14 gün), uygulamada yeni sürümü haber ver */
  const appBar=()=>{const A=typeof And!=='undefined'&&And;if(A?!A.yeni:!isDroid()||Date.now()-lsg('toplanti:appx2',0)<14*864e5)return'';
    return `<div class="sb-app"><span class="in-ic">${ic('dl')}</span><span><b>${A?'Yeni sürüm hazır':'Android uygulaması'}</b><small>${A?'Dokun, kur, devam et.':'Kapalıyken de mesaj gelir, arama çalar.'}</small></span><button class="btn sm pri" ${A?'data-and="gun">Güncelle':'data-bl="inst">İndir'}</button>${A?'':`<button class="sb-ib" data-appx aria-label="Gizle">${ic('x')}</button>`}</div>`};
  document.addEventListener('click',e=>{if(!e.target.closest?.('[data-appx]'))return;try{localStorage.setItem('toplanti:appx2',Date.now())}catch{}paint();toast('İstersen Ayarlar’da “Uygulamayı indir” hep duruyor')});
  /* 📱 sekme geçişi (2026-12-24): telefonda her sekmenin listesi kendi kabında durur, geçince sadece kap değişir — eskiden başlık + arama + bütün satırlar
     her dokunuşta baştan kuruluyordu (zayıf telefonda ~200 ms donma). Bekleyen kap opacity 0 (.sb-l0): yerleşimi saklı, işi yok. */
  function listeSec(sb,tab){if(sb.dataset.sek!==tab){sb.dataset.sek=tab;for(const b of sb.querySelectorAll('.sb-bn>button'))b.setAttribute('aria-pressed',String(b.dataset.s===tab));const t=$('.sb-ti>b',sb);if(t)t.textContent=SEKAD[tab]}
    const a=$('#sbl',sb);a._sk??=tab;fabKay(sb,a);if(a._sk===tab){if(tab==='chats')listeHazir(sb);return a}
    const b=kapOf(sb,a,tab);a.removeAttribute('id');a.classList.add('sb-l0');a.setAttribute('aria-hidden','true');b.classList.remove('sb-l0');b.removeAttribute('aria-hidden');b.id='sbl';return b}
  /* yüzen düğme: Sohbetler aşağı kayarken çekilir (son satırın sayacını örtmesin), yukarı kayarken döner */
  const fabKay=(sb,l)=>{if(l._sk!=='chats'||l._fy!==undefined)return;l._fy=0;l.addEventListener('scroll',()=>{const y=l.scrollTop,d=y-l._fy;if(Math.abs(d)<12)return;l._fy=y;if(l.id==='sbl')$('.sb-fab',sb)?.classList.toggle('az',d>0&&y>120)},{passive:true})};
  const kapOf=(sb,a,tab)=>{let b=[...sb.querySelectorAll('.sb-l0')].find(x=>x._sk===tab);if(!b){b=document.createElement('div');b.className='sb-l sb-l0';b.setAttribute('aria-hidden','true');b._sk=tab;a.after(b)}return b};
  /* öbür sekmeler boş zamanda, sırayla, önceden kurulur → ilk dokunuş da anında */
  const sekHTML=t=>t==='friends'?ekleHTML()+SR+bdayHTML()+SR+listFriends():t==='calls'?listCalls():t==='set'?(window.stEv?.()||[]).join(SR):'';
  let LHN=0;function listeHazir(sb){if(sb._lh||ST.user&&!ST.friends.size)return;const n=sb._lh=++LHN,S=['friends','set','calls'],bos=window.requestIdleCallback||setTimeout,ad=()=>bos(()=>{const a=$('#sbl',sb);if(sb._lh!==n||!a||!FNAR.matches)return;
      if(altta()||a._sk!=='chats'){setTimeout(ad,1200);return}/* sohbette / başka sekmede: listeye dönünce sürer */const t=S.shift();if(!t)return;const b=kapOf(sb,a,t);if(b._h){ad();return}
      const h=sekHTML(t);b._h=h;b._t=t;rowsPut(b,h);bos(()=>{void b.lastElementChild?.offsetTop;fit();ad()})});setTimeout(ad,1200)}
  /* bekleyen sekmeler ekranda yok ama belgede hazır: klavyeyle (Tab) oraya düşen odak alt çubuğa gider */
  document.addEventListener('focusin',e=>{if(e.target.closest?.('.sb-l0'))$('.sb-bn [aria-pressed=true]')?.focus()});
  /* telefonda sohbet/ayar açıkken liste görünmez → çizilmez; geri dönünce bir kez, sadece değişen satırlar */
  const altta=()=>FNAR.matches&&!!$('#app>.shell.open:not(.gk)');
  const tazele=()=>{ST.tab=sekAdr();ST.open='';paint()};/* geri hareketi sürerken alttaki liste (index.html GEC) */
  function paint(){const sb=$('#sb');if(!sb)return;if(sb.firstChild&&altta()){fit();return}hmSideSync();fit();queueMicrotask(()=>window.Duzen?.strip());
    /* arkadaş ekleme kartı (#ekle= bağlantısı) açıkken kenar çubuğu açık kalır — Ray'de dar şeritte ya da kapalı kenar çubuğunda görünmüyordu */
    const pin=!!(ST.pa||ST.pendAdd),shx=$('#app>.shell');sb.classList.toggle('pin',pin);queueMicrotask(()=>raySync(1));if(pin&&shx?.classList.contains('sbx')){shx.classList.remove('sbx');ST.unsbx=1}else if(!pin&&ST.unsbx){ST.unsbx=0;if(lsg('toplanti:sbx','')==='1')shx?.classList.add('sbx')}
const m=ST.me,uid=me(),tel=FNAR.matches,tab=tel?SEKAD[ST.tab]?ST.tab:'chats':['friends','groups'].includes(ST.tab)?ST.tab:'chats',nreq=[...ST.friends.values()].filter(v=>v.s==='in').length;
    const myG=ST.user?gameOf(uid):'',key=[!!ST.user,tel?'tel':tab,m?.n,m?.h,(m?.ph||'').length,ST.ready,m?.st,myG].join('|');
    if(ST.skel!==key){ST.skel=key;delete sb.dataset.sek;sb._lh=0;
      const av=`<button class="sb-me" data-p="me" aria-label="${ST.user?'Profilin ve durumun':'Giriş yap'}" data-tip="${ST.user?'Durumun: '+(ST_OPT.find(x=>x[0]===curSt())?.[1]||'Müsait'):'Giriş yap'}">${ST.user?avatar(m?.n||ST.user.displayName||'?',uid,uid)+(m?`<i class="sb-on ${curSt()||'on'}"></i>`:''):pi('group')}</button>`,
        ara=`<label class="sb-q"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/></svg><input id="sbq" type="search" autocomplete="off" spellcheck="false" placeholder="${tel?'Ara':'Ara ya da yeni sohbet başlat'}" aria-label="Sohbetlerde, kişilerde ve mesajlarda ara" value="${esc(ST.q||'')}"><button type="button" class="sb-qx" data-p="qx" aria-label="Aramayı temizle"${ST.q?'':' hidden'}>${ic('x')}</button></label>`,
        bn=(t,i,b='')=>`<button data-p="${t==='set'?'set':'tab'}"${t==='set'?'':` data-t="${t}"`} data-s="${t}">${i}<span>${SEKAD[t]}</span>${b&&`<i class="sb-bd" data-b="${b}" hidden></i>`}</button>`;
      /* 📱 telefon: başlık (bölümün adı · Yenilikler · sen) · arama · liste · yüzen “yeni” · dört sekme */
      sb.innerHTML=tel?`<header class="sb-h"><h1 class="sb-ti"><b></b></h1><button class="sb-ib sb-yn" data-news="1" aria-label="Yenilikler">${ic('spark')}</button>${av}</header>${mbarHTML(1)}${ara}<div class="sb-l" id="sbl"></div>
        <button class="sb-fab" data-p="new" aria-label="Yeni sohbet, grup ya da arkadaş">${pi('yaz')}</button>
        <nav class="sb-bn" aria-label="Bölümler">${bn('chats',pi('chat'),'un')+bn('calls',Chat.ti('phone'))+bn('friends',pi('group'),'fr')+bn('set',ic('gear'))}</nav>`
      :`<header class="sb-h"><button type="button" class="sb-ib sb-ray" data-p="ray" aria-pressed="${document.documentElement.classList.contains('ray')}" aria-label="Ray modu (dar kenar şeridi) — aç/kapat" data-tip="${document.documentElement.classList.contains('ray')?'Ray modunu kapat':'Ray modunu aç'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" width="20" height="20"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M9 4.5v15"/><path d="M5.8 9h1M5.8 12h1M5.8 15h1"/></svg></button>${av}
          <button type="button" class="sb-ti" data-p="prof" data-tip="${ST.user?'Profil ayarları':'Giriş yap'}"><b>${ST.user?esc(m?.n||'Toplantı'):'Toplantı'}</b><small${myG?' class="sb-gm"':''}>${myG?'🎮 '+esc(myG)+' oynuyor':ST.user?(m?.h?'@'+esc(m.hd||m.h):'Profilini tamamla'):ST.ready?'Hesapsız kullanıyorsun':'Bağlanıyor…'}</small></button>
          <button class="sb-ib sb-x" data-p="sbt" aria-label="Kenar çubuğunu gizle" data-tip="Gizle (Ctrl+B)">${pi('sbar')}</button><button class="sb-ib" data-p="home" aria-label="Ana sayfa" data-tip="Ana sayfa">${ic('home')}</button><button class="sb-ib sb-set" data-p="set" aria-label="Ayarlar" data-tip="Ayarlar">${ic('gear')}</button><button class="sb-ib" data-p="new" aria-label="Yeni grup ya da arkadaş" data-tip="Yeni">${pi('plus')}</button></header>
        ${mbarHTML(1)}${ara}
        <div class="sb-acts"><button class="btn pri" data-a="new">${ic('video')}Yeni toplantı</button><button class="btn sec" data-p="join" aria-expanded="false">${pi('key')}Katıl</button></div>
        <form class="sb-join" hidden><div class="join"><input class="in" id="jc" maxlength="80" autocomplete="off" spellcheck="false" placeholder="Kod ya da bağlantı" aria-label="Toplantı kodu ya da bağlantısı"><button type="button" class="btn sec" data-a="join">Katıl</button></div><p class="msg" id="jm" role="status" aria-live="polite"></p></form>
        <div class="seg sb-tabs" role="tablist"><button role="tab" data-p="tab" data-t="chats" aria-pressed="${tab==='chats'}" aria-selected="${tab==='chats'}">Sohbetler</button><button role="tab" data-p="tab" data-t="groups" aria-pressed="${tab==='groups'}" aria-selected="${tab==='groups'}">Gruplar</button><button role="tab" data-p="tab" data-t="friends" aria-pressed="${tab==='friends'}" aria-selected="${tab==='friends'}">Arkadaşlar<i class="sb-bd" hidden></i></button></div>
        ${tab==='friends'?ekleHTML():''}
        <div class="sb-l" id="sbl"></div>
        <footer class="sb-ft"><button class="sb-ib sb-bri" data-p="bri" aria-label="Parlaklık" data-tip="Parlaklık"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/></svg></button><span class="sb-ftg"></span><button class="sb-ib" data-p="set" data-t="kis" aria-label="Ayarlar" data-tip="Ayarlar">${ic('gear')}</button></footer>`}
    if(typeof Wid!=='undefined')Wid.side(sb,tab);
    const l=tel?listeSec(sb,tab):$('#sbl',sb);if(l){const h=ST.q?.trim()&&(!tel||tab==='chats')?listSearch(ST.q.trim()):tab==='groups'?listGroups():tab==='friends'&&!tel?listFriends():tab!=='chats'?sekHTML(tab):(tel?appBar()+(isAdm()&&AP.reqs.length?`<div class="sb-ap">${apHTML().replace(' id="aph"','')}</div>`:''):'')+(tel&&typeof Ani!=='undefined'?Ani.tel():'')+listChats();if(l._h!==h){const first=l._t!==tab;l._h=h;l._t=tab;rowsPut(l,h);if(first&&!RM()&&!window.tpHafif())[...l.children].slice(0,14).forEach((e,i)=>e.animate([{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0'}],{duration:380,delay:i*32,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'}))}}
    if(tel&&tab!=='chats'&&ST.okD)ST.okn=unreads().filter(x=>!Chat.muted?.(x.key)).length;ST.okD=0;
    for(const bd of sb.querySelectorAll('.sb-bd')){const n=bd.dataset.b==='un'?ST.okn|0:nreq;if(bd._n!==n){bd._n=n;bd.hidden=!n;bd.textContent=n>99?'99+':n}}}

  /* olaylar */
  document.addEventListener('input',e=>{if(e.target.id==='sbq'){ST.q=e.target.value;const x=$('.sb-qx');if(x)x.hidden=!ST.q;paint();return}if(e.target.id!=='apq')return;AP.q=e.target.value;const p=e.target.selectionStart;apHome();const i=$('#apq');if(i){i.focus();try{i.setSelectionRange(p,p)}catch{}}});
  document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('div[role=button][data-p]')){e.preventDefault();e.target.click()}});
  /* Ray açılıp kapanma (2026-12-21, kullanıcı: “kayarken animasyon ve yazı uyuşmuyor”): genişlik (.ryo) ile düzen (.ryw) ayrı — uikit.css “Ray”.
     İstek = üstünde fare | klavye odağı (focus-visible) | .pin. Açılış: .ryo+.ryw birlikte, .ryr 260 ms (yazılar kenarla birlikte belirir).
     Kapanış: .ryo gider (yazılar söner, şerit daralır), daralma bitince .ryw gider (+ .ryn: dar şerit başlığı yumuşak belirir). Beklemez (2026-12-22, kullanıcı: “kapanırken hafif bir delay var”): fare çıktığı an kapanır, daralma .15 sn + yerine oturma .15 sn. */
  const RAY={h:0,t:0,c:0},NAR=matchMedia('(max-width:760.98px)');
  /* düzen değişince avatarlar ve başlık simgeleri bir anda zıplamasın: eski yerinden yenisine kayar (FLIP, sadece transform) */
  function rayFlip(sb,fn,ms=260){const RMo=matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='off';if(RMo){fn();return}
    const els=[...sb.querySelectorAll('.sb-h>.sb-ib,.sb-h .sb-av,.sb-l .sb-av,.sb-ft .sb-ib,.sb-ft .sb-av')].slice(0,48),R0=new Map();
    for(const e of els){const r=e.getBoundingClientRect();if(r.width)R0.set(e,r)}fn();
    for(const [e,a] of R0){const r=e.getBoundingClientRect();if(!r.width)continue;const dx=a.left-r.left,dy=a.top-r.top;if(Math.abs(dx)<1&&Math.abs(dy)<1)continue;
      if(r.bottom<0||r.top>innerHeight)continue;e.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'none'}],{duration:ms,easing:'cubic-bezier(.2,.8,.2,1)'})}}
  function raySync(now){const sb=$('#sb');if(!sb)return;clearTimeout(RAY.c);
    if(!document.documentElement.classList.contains('ray')||NAR.matches){sb.classList.remove('ryo','ryw','ryr','ryn');return}
    const want=!!(RAY.h||sb.matches(':has(:focus-visible)')||sb.classList.contains('pin'));
    if(want){if(sb.classList.contains('ryo'))return;const fresh=!sb.classList.contains('ryw');if(fresh)rayFlip(sb,()=>sb.classList.add('ryo','ryw'));else sb.classList.add('ryo');sb.classList.remove('ryn');
      if(fresh){sb.classList.add('ryr');clearTimeout(RAY.t);RAY.t=setTimeout(()=>sb.classList.remove('ryr'),280)}return}
    if(!sb.classList.contains('ryo')){if(!sb.classList.contains('ryw'))return}
    const go=()=>{if(!sb.classList.contains('ryo'))return;sb.classList.remove('ryo','ryr');
      const d=parseFloat(getComputedStyle(sb).transitionDuration)||0,fin=()=>{if(sb.classList.contains('ryo'))return;rayFlip(sb,()=>sb.classList.remove('ryw'),150);sb.classList.add('ryn');setTimeout(()=>sb.classList.remove('ryn'),300)};
      if(d<=0){fin();return}const te=e=>{if(e.target!==sb||e.propertyName!=='width')return;sb.removeEventListener('transitionend',te);clearTimeout(RAY.t);fin()};
      sb.addEventListener('transitionend',te);clearTimeout(RAY.t);RAY.t=setTimeout(()=>{sb.removeEventListener('transitionend',te);fin()},d*1000+60)};
    if(now)go();else RAY.c=setTimeout(go,0)}
  document.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;const i=!!e.target.closest?.('#sb');if(i!==!!RAY.h){RAY.h=i?1:0;raySync(1)}},{passive:true,capture:true});
  document.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const i=!!e.target.closest?.('#sb');if(i!==!!RAY.h){RAY.h=i?1:0;raySync()}},{passive:true});
  document.addEventListener('pointerout',e=>{if(e.pointerType!=='touch'&&!e.relatedTarget&&RAY.h){RAY.h=0;raySync()}},{passive:true});
  document.addEventListener('focusin',()=>raySync(1));document.addEventListener('focusout',()=>setTimeout(()=>raySync(),0));
  addEventListener('resize',()=>raySync(1));
  document.addEventListener('click',async e=>{if(e.target.closest('.pmp button'))setTimeout(()=>Chat.closePop());const b=e.target.closest('[data-p]');if(!b||b.disabled)return;const a=b.dataset.p,u=b.dataset.u;
    if(a==='qx'){ST.q='';const i=$('#sbq');if(i){i.value='';i.focus()}b.hidden=true;paint();return}
    if(a==='qopen'){const k=b.dataset.k,id=b.dataset.id;go(k.startsWith('dm:')?'dm='+otherOf(k):'sohbet='+k);setTimeout(()=>Chat.jumpTo?.(id),250);return}
    if(a==='cmenu'){e.preventDefault();e.stopPropagation();cMenu(b.dataset.k,b);return}
    if(a==='cf'){ST.cf=b.dataset.t||'';lss('toplanti:cf',ST.cf);paint();return}
    if(a==='cfnew'){const n=prompt('Yeni liste adı (ör. İş, Okul, Aile):');if(n&&n.trim()){clNew(n);ST.cf='L:'+n.trim().slice(0,24);lss('toplanti:cf',ST.cf);paint();toast('🗂 Liste kuruldu — sohbete sağ tıkla ya da basılı tut, listeye ekle')}return}
    if(a==='cfdel'){if(confirm(`“${b.dataset.t}” listesi silinsin mi? Sohbetler silinmez.`))clDel(b.dataset.t);return}
    if(a==='ftag'){ftMenu(u,ftA(u,b));return}
    if(a==='ftgl'){const on=b.getAttribute('aria-checked')!=='true';ftSet(u,b.dataset.t,on);ftMenu(u,ftA(u,b));return}
    if(a==='ftf'){ST.ftf=b.dataset.t||'';lss('toplanti:ftf',ST.ftf);paint();return}
    if(a==='tab'){if(FNAR.matches){sekGo(b.dataset.t);return}ST.q='';{const q=$('#sbq');if(q?.value){q.value='';const x=$('.sb-qx');if(x)x.hidden=true}}ST.tab=b.dataset.t;lss('toplanti:tab',ST.tab);paint();/* sekme değişince satırlar sırayla belirir (kullanıcı: “her şey animasyonlu olsun”) */if(!RM())[...document.querySelectorAll('#sbl>*')].slice(0,12).forEach((e,i)=>e.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:220,delay:i*18,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'}));if(MOBILE===false&&!document.documentElement.classList.contains('ray'))$('#faq')?.focus()}
    else if(a==='open')goC(b.dataset.k);
    else if(a==='ara')call(b.dataset.k,{voice:b.dataset.v?1:0});
    else if(a==='dm')openDM(u);
    else if(a==='ray'&&window.Duzen?.ray()){}
    else if(a==='ray'){const H=document.documentElement,on=!H.classList.contains('ray');H.classList.toggle('ray',on);raySync(1);try{localStorage.setItem('toplanti:ray',on?'1':'0')}catch{}toast(on?'Ray modu açık — liste dar şerit, üstüne gelince açılır':'Ray modu kapalı — liste hep açık');$('.sb')?.blur?.();document.activeElement?.blur?.();paint()}
    else if(a==='sbt')sbToggle();
    else if(a==='bri'){const L=window.Look;if(!L)return;const v=L.cfg.br||1;const p=Chat.pop(`<div class="pm bri-p"><b class="pm-h">Parlaklık</b><div class="bri-r"><span aria-hidden="true">☾</span><input type="range" min="0.7" max="1.3" step="0.02" value="${v}" aria-label="Parlaklık"><span aria-hidden="true">☀</span></div><div class="bri-f"><button type="button" class="lnk" data-bri="0">Sıfırla</button><button type="button" class="lnk" data-p="set" data-t="kis">Daha fazla ayar</button></div></div>`,b,'pmp bri-pop',true);
      const r=p.querySelector('input');r.addEventListener('input',()=>{L.cfg.br=+r.value;L.set({br:+r.value})});p.querySelector('[data-bri]').addEventListener('click',()=>{r.value=1;L.set({br:1})});setTimeout(()=>r.focus(),30)}
    else if(a==='set'){if(b.dataset.t)go('ayarlar/'+b.dataset.t);else if(FNAR.matches)sekGo('set');else go('ayarlar')}
    else if(a==='home')geri();else if(a==='stgeri')stGeri();
    else if(a==='rjoin')goOda(b.dataset.k);
    else if(a==='voice')call(dmKey(u),{voice:1});
    else if(a==='vcall')call(dmKey(u));
    else if(a==='accept')accept(u);
    else if(a==='addu'){b.disabled=true;watchProf(u);request(u).catch(er=>{console.warn(er);b.disabled=false;toast('İstek gönderilemedi.')})}
    else if(a==='decline')drop(u,'İstek silindi');
    else if(a==='blkreq')block(u);
    else if(a==='cancel')drop(u,'İstek geri alındı');
    else if(a==='signin')signIn();
    else if(a==='apout')signOut();else if(a==='apre')location.reload();else if(a==='apok'||a==='apno')apDo(u,a==='apok',b);else if(a==='apusers')apUsers();else if(a==='apclose'){AP.uo=false;apHome()}else if(a==='apkick')apKick(u,b.dataset.n,b);else if(a==='apunkick'){const K=new Map(lsg('toplanti:kicked',[]));K.delete(u);lss('toplanti:kicked',[...K]);toast('Geri alındı — yeniden istek bırakırsa onaylayabilirsin');apHome()}
    else if(a==='prof'){if(!ST.user)signIn();else if(!ST.me)profileSheet(true);else if(b.closest('.st-me')){Chat.closePop?.();profileSheet(false)}else go('ayarlar/hes')}
    else if(a==='me'){if(!ST.user)signIn();else if(!ST.me)profileSheet(true);else stMenu(b)}
    else if(a==='st')setSt(b.dataset.s||'');
    else if(a==='gms')gameSheet();
    else if(a==='bio'){Chat.closePop?.();profileSheet(false,b.dataset.f)}
    else if(a==='group')groupSheet();
    else if(a==='favs'){Chat.closePop();setTimeout(()=>Fav.sheet(),60)}
    else if(a==='saved'){Chat.closePop();setTimeout(()=>Chat.saved?.(),60)}
    else if(a==='new'&&FNAR.matches){/* 📱 kısa: sadece “yeni”ler. Toplantı işleri Aramalar'da; Yenilikler, Rehber, Fragman, Yardımcı, Kaydedilenler Ayarlar'da */
      Chat.pop(`<div class="pm" role="menu"><button role="menuitem" data-p="group">${pi('group')}Yeni grup</button><button role="menuitem" data-p="addf">${pi('add')}Arkadaş ekle</button><button role="menuitem" data-toplu>${Chat.ti('horn')}Toplu mesaj</button><button role="menuitem" data-p="join">${pi('key')}Kodla katıl</button></div>`,b,'pmp',true)}
    else if(a==='new'){Chat.pop(`<div class="pm"><button data-p="group">${pi('group')}Yeni grup</button><button data-p="addf">${pi('add')}Arkadaş ekle</button><button data-a="new">${ic('video')}Yeni toplantı</button><button data-p="join">${pi('key')}Kodla katıl</button><button data-yardim>${Chat.ti('bot')}Yardımcı</button><button data-toplu>${Chat.ti('horn')}Toplu mesaj</button><button data-p="favs">${Chat.ti('heart')}Favori videolar</button><button data-p="saved">${Chat.ti('star')}Kaydedilenler</button><button data-zen>${Chat.ti('planet')}Arka planı izle</button><hr>${typeof And!=='undefined'&&And?'':`<button data-bl="inst">${ic('dl')}Uygulamayı indir</button>`}<button data-wadd>${Chat.ti('grid')}Widget ekle</button><button data-trailer>${Chat.ti('film')}Fragman</button><button data-news="1">${Chat.ti('news')}Yenilikler</button><button data-p="set" data-t="kis">${Chat.ti('pal')}Kişiselleştir</button></div>`,b,'pmp',false)}
    else if(a==='addf'){Chat.closePop();if(FNAR.matches)sekGo('friends');else{ST.tab='friends';lss('toplanti:tab','friends');if(!ST.user&&location.hash)location.hash='';else paint()}if(ST.user)setTimeout(()=>$('#faq')?.focus(),40)}
    else if(a==='gjoin'){const p=Chat.pop(`<form class="pm sb-gj"><input class="in mono" maxlength="200" placeholder="Kod ya da bağlantı" aria-label="Grup kodu ya da bağlantısı" spellcheck="false" autocomplete="off"><button class="btn pri">Katıl</button></form>`,b,'pmp',false),f=p.querySelector('form'),i=f.querySelector('input');setTimeout(()=>i.focus(),30);
      f.addEventListener('submit',ev=>{ev.preventDefault();const k=parseCode(i.value);if(!k){i.focus();toast('6 harfli kodu ya da bağlantıyı yapıştır');return}Chat.closePop();go('sohbet='+k)})}
    else if(a==='join'&&FNAR.matches){Chat.closePop();altSayfa('Kodla katıl',`<form class="wj" autocomplete="off"><input class="in mono" id="wjc" maxlength="200" spellcheck="false" autocapitalize="characters" placeholder="Kod ya da bağlantı" aria-label="Toplantı kodu ya da bağlantısı" aria-describedby="wjm">${ST.user?`<input type="hidden" id="wjn" value="${esc(ST.me?.n||C.name||'')}">`:`<input class="in" id="wjn" maxlength="40" autocomplete="name" placeholder="Adın" aria-label="Görüneceğin ad" value="${esc(C.name||'')}">`}<p class="msg" id="wjm" role="status" aria-live="polite">Arkadaşının gönderdiği 6 harfli kodu yaz ya da bağlantıyı yapıştır.</p><button class="btn pri">Katıl</button></form>`);setTimeout(()=>$('#wjc')?.focus(),60)}
    else if(a==='join'){const f=$('.sb-join');f.hidden=b.closest('.pm')?false:!f.hidden;b.setAttribute('aria-expanded',String(!f.hidden));if(!f.hidden){$('#jc').focus();f.scrollIntoView?.({block:'nearest'})}}
    else if(a==='share'){try{await navigator.clipboard.writeText(profLink());toast('Profil bağlantın kopyalandı — arkadaşına gönder')}catch{prompt('Bu bağlantıyı gönder:',profLink())}}
    else if(a==='paAdd'){const pa=ST.pa;ST.pa=null;ST.pendAdd='';paint();if(pa?.u)request(pa.u).catch(er=>{console.warn(er);toast('İstek gönderilemedi.')})}
    else if(a==='paX'){ST.pa=null;ST.pendAdd='';paint()}
    else if(a==='winv'){ST.inv=newCode();if(FNAR.matches){altSayfa('Toplantı bağlantısı','<div class="wi-l" id="wil"></div>');invPaint()}else{invPaint();copyInv()}}
    else if(a==='wcopy')copyInv();
    else if(a==='wshare'){try{await navigator.share({title:'Toplantı',text:'Toplantıya katıl:',url:link(ST.inv)})}catch{}}
    else if(a==='wgo'){b.closest('.sh-bg')?.remove();const n=$('#wjn')?.value.trim();if(n){C.name=n;lss('toplanti:name',n)}goOda(ST.inv,{})}});
  document.addEventListener('submit',async e=>{const f=e.target;
    if(f.classList.contains('sb-add')){e.preventDefault();const i=$('#faq'),m=$('#fam'),v=i.value;if(!v.trim()){i.focus();return}m.textContent='Aranıyor…';m.className='msg';
      try{const u=await resolve(v);await request(u);i.value='';m.textContent=''}catch(er){console.warn(er);m.textContent=er.code?'İstek gönderilemedi. İnternetini kontrol et.':er.message;m.className='msg err'}}
    else if(f.classList.contains('sb-join')){e.preventDefault();$('[data-a=join]',f)?.click()}
    else if(f.classList.contains('wj')){e.preventDefault();const v=$('#wjc').value,k=parseCode(v),m=$('#wjm'),n=$('#wjn').value.trim();
      if(!k){m.textContent=v.trim()?'Bu bir toplantı bağlantısı ya da 6 haneli kod değil.':'Önce bağlantıyı ya da kodu yapıştır.';m.className='msg err';$('#wjc').focus();return}
      if(n){C.name=n;lss('toplanti:name',n)}f.closest('.sh-bg')?.remove();if(/sohbet=/i.test(v))go('sohbet='+k);else goOda(k,{})}});
  /* sağ tık: grubu listeden kaldır · arkadaşlıktan çıkar */
  /* boş yere sağ tık = ⋯ menüsü (kullanıcı isteği): sohbette sohbetin ⋯ menüsü, başka yerde kısa genel menü. Yazı, bağlantı, görsel, mesaj ve kendi menüsü olan yerler tarayıcıya/kendi menüsüne kalır */
  const NOCM='input,textarea,select,a,img,video,audio,canvas,iframe,[contenteditable],.ch-b,.ch-m .ch-bw,.sb-r,.ch-pop,.sh-bg,.pcard-bg,.ch-vw,.ms-bg,.memo-bg,.stage,.dock,.cisl,.tile,pre,code,.ch-tx,.mk,.mk-bg';
  document.addEventListener('contextmenu',e=>{if(e.defaultPrevented||e.shiftKey||e.target.closest(NOCM))return;const sel=String(getSelection?.()||'');if(sel.trim())return;
    if(document.querySelector('.stage')&&!e.target.closest('#sdc'))return;
    const host=e.target.closest('.ch-host,#sdc');e.preventDefault();
    if(host&&Chat.moreAt){Chat.moreAt(e.clientX,e.clientY);return}
    Chat.pop(`<div class="pm" role="menu"><button data-a="new">${ic('video')}Yeni toplantı</button><button data-p="group">${pi('group')}Yeni grup</button><button data-p="addf">${pi('add')}Arkadaş ekle</button><button data-yardim>${Chat.ti('bot')}Yardımcı</button><button data-zen>${Chat.ti('planet')}Arka planı izle</button><button data-wadd>${Chat.ti('grid')}Widget ekle</button><hr><button data-p="set" data-t="kis">${Chat.ti('pal')}Kişiselleştir</button><button data-p="set" data-t="ses">${Chat.ti('gear')}Ayarlar</button><button data-p="set" data-t="reh">${Chat.ti('book')}Rehber</button><button data-trailer>${Chat.ti('film')}Fragman</button><button data-news="1">${Chat.ti('news')}Yenilikler</button>${`<button data-bl="inst">${ic('dl')}${exeOld()?'Uygulamayı güncelle':'Uygulamayı indir'}</button>`}</div>`,Chat.ptAt(e.clientX,e.clientY,1),'pmp',false)});
  document.addEventListener('contextmenu',e=>{const r=e.target.closest('.sb-r');if(!r)return;const k=r.dataset.k,fu=r.dataset.fu;
    if(k&&r.dataset.p==='open'){e.preventDefault();cMenu(k,r)}
    else if(fu&&r.dataset.fs==='ok'){e.preventDefault();const p=Chat.pop(`<div class="pm"><button data-p="dm" data-u="${esc(fu)}">${pi('msg')}Mesaj yaz</button><button data-p="ftag" data-u="${esc(fu)}">${pi('tag')}Etiket</button><button class="dan" data-unf="${esc(fu)}">${ic('x')}Arkadaşlıktan çıkar</button></div>`,r,'pmp',false);
      $('[data-unf]',p).addEventListener('click',()=>{Chat.closePop();const n=nameOf(fu)||'Bu kişi';if(confirm(`${n} arkadaş listenden çıkarılsın mı? Özel mesajlarınız silinmez.`))drop(fu,`${n} arkadaşlıktan çıkarıldı`)})}});
  /* telefonda sohbet satırına basılı tut → menü (WhatsApp gibi) */
  {let lt=0,lx=0,ly=0,lr=null;const clr=()=>{clearTimeout(lt);lt=0};
    document.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;const r=e.target.closest?.('#sb .sb-r[data-p=open]');if(!r)return;lx=e.clientX;ly=e.clientY;lr=r;clr();lt=setTimeout(()=>{lt=0;r._lp=Date.now();try{navigator.vibrate?.(12)}catch{}cMenu(r.dataset.k,r)},520)},{passive:true});
    document.addEventListener('pointermove',e=>{if(lt&&Math.hypot(e.clientX-lx,e.clientY-ly)>10)clr()},{passive:true});
    ['pointerup','pointercancel','scroll'].forEach(t=>document.addEventListener(t,clr,{passive:true,capture:t==='scroll'}));
    document.addEventListener('click',e=>{const r=e.target.closest?.('.sb-r');if(r&&r._lp&&Date.now()-r._lp<800){e.preventDefault();e.stopPropagation();r._lp=0}},true)}
  /* çevrimiçi göstergesi kendiliğinden eskisin */
  setInterval(()=>{if(ST.friends.size)paint()},60e3);
  /* Windows uygulaması: görev çubuğu simgesinde okunmamış sayısı (tools/toplanti-exe badge.go; sayı `q` alanında) */
  /* okunmamışı olan sohbetler: gruplar + arkadaşlarla birebir (birebirler Chat.rooms'ta olmayabilir) */
  const unreads=()=>[...Chat.rooms().filter(r=>!r.c.startsWith('dm:')).map(r=>Chat.peek(r.c)),...(ST.user?okFriends().map(u=>Chat.peek(dmKey(u))).filter(x=>x.last&&!dmHidden(x)):[])].filter(x=>x.unread);
  let nbT=0,nbN=-1;const nBadge=()=>{if(typeof window.tpNative!=='function')return;clearTimeout(nbT);nbT=setTimeout(()=>{let n=0;try{for(const x of unreads())if(!Chat.muted(x.key))n+=x.unread}catch{return}if(n===nbN)return;nbN=n;try{Promise.resolve(window.tpNative(JSON.stringify({t:'badge',q:n}))).catch(()=>{})}catch{}},400)};
  Chat.onChange=()=>{ST.okD=1;paint();nBadge()};

  addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&e.key.toLowerCase()==='b'&&$('#app>.shell')&&!e.target.closest?.('input,textarea,[contenteditable]')){e.preventDefault();sbToggle()}});
  if(window.TP_DENETIM||location.hostname==='localhost')window.__ap={gate:k=>apPaint(k),admin:l=>{ST.user={uid:ADM};AP.reqs=l;home();apHome()},friends:(me,l)=>{ST.user={uid:me};ST.me={n:'Ben',h:'ben'};for(const[u,n,h]of l){ST.friends.set(u,{s:'ok',at:0});ST.prof.set(u,{n,h})}ST.tab='friends';paint()},AP};
  return{evRow,setSt,unreads:()=>unreads(),isBlk,block,unblock,blkList,profOf,steamSet,steamOf,clList:()=>[...CLM].map(([u,v])=>({u,...v})).sort((a,b)=>(a.at||0)-(b.at||0)),clSet,isAdm,okFriends,colOf,bdToday,bdOf,go,geri,tazele,sek:sekGo,start,home,page,sbToggle,openChat,openDM,addLink,signIn,signOut,incoming,invitePick:code=>groupSheet(code),makeGroup,stopRing,sustur,cevap,ringCode:()=>RG?.m.c||'',callState,stOf,nameOf:u=>nameOf(u),ph,
    friendState:u=>ST.friends.get(u)?.s||'',gameTick,pcard,syncNt,ntOf,online,onAt:u=>ST.prof.get(u)?.on||0,leave,seenTxt:u=>{try{return seenTxt(u)}catch{return''}},handle:u=>ST.prof.get(u)?.hd||ST.prof.get(u)?.h||'',get me(){return ST.me},stOpts:ST_OPT,get curSt(){return curSt()},get user(){return ST.user},get uid(){return me()},get signed(){return!!ST.user},dmKey,
    openKey:()=>ST.open,__t:ST /* tarayıcı testleri için durum */}})();
