/* Toplantı — kalıcı sohbet (WhatsApp tarzı).
   Grup / oda: Firestore toplanti/<KOD>/msgs/<id> {u,n,t,at,re{uid:emoji},rp{i,n,t},k?,c?} + seen/<uid> {n,at (son okuma),ty (yazıyor)} + meta/info {n grup adı}.
     Hesapsız da yazılır: oda kodu anahtardır. Misafir kimliği bu cihazda `toplanti:uid`; girişliyse Firebase kimliği (kurallar u == auth.uid ister).
   Özel mesaj (sadece iki arkadaş): anahtar 'dm:<uidA>_<uidB>' (sıralı) → toplanti_dm/<çift>/msgs, seen. Sadece ikisi okuyabilir (docs/firestore.rules).
   Kart mesajları: k:'call' (görüntülü arama, c=oda kodu) · k:'inv' (gruba davet, c=grup kodu).
   Görüşme içindeyken mesaj veri kanalından da anında gider (aynı kimlik → çift olmaz).
   Ana betikteki ortak yardımcıları (esc, ic, avatar, hue, initials, toast, lsg, lss, RM, linkify, C, MOBILE, fmtCode) ve People'ı ÇALIŞIRKEN kullanır. */
const Chat=(()=>{
  const FB={apiKey:'AIzaSyDpJc9g4XDBq32T9Pf1UKbuhzRmnx__mak',authDomain:'apps-f1cfd.firebaseapp.com',projectId:'apps-f1cfd'};
  const A36='abcdefghijklmnopqrstuvwxyz0123456789',cid=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>A36[x%36]).join('');
  const get=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch{return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
  const GUEST=(()=>{let u=get('toplanti:uid','');if(!/^[a-z0-9]{12,32}$/.test(u)){u=cid(16);put('toplanti:uid',u)}return u})();
  let uid=GUEST;const mine=u=>u===uid||u===GUEST;
  const P=()=>typeof People!=='undefined'?People:null,myName=()=>(P()?.me?.n||C.name||'Misafir').slice(0,40),named=()=>!!(P()?.me||C.name);
  const isDM=k=>String(k).startsWith('dm:');
  const QUICK=['👍','❤️','😂','😮','😢','🙏'];
  const EMO=[['Yüzler','😀','😀 😃 😄 😁 😆 😅 🤣 😂 🙂 🙃 😉 😊 😇 🥰 😍 🤩 😘 😗 😚 😙 😋 😛 😜 🤪 😝 🤑 🤗 🤭 🤫 🤔 🤐 🤨 😐 😑 😶 😏 😒 🙄 😬 😌 😔 😪 🤤 😴 😷 🤒 🤕 🤢 🤮 🤧 🥵 🥶 🥴 😵 🤯 🤠 🥳 😎 🤓 🧐 😕 😟 🙁 ☹️ 😮 😯 😲 😳 🥺 😦 😧 😨 😰 😥 😢 😭 😱 😖 😣 😞 😓 😩 😫 🥱 😤 😡 😠 🤬 😈 👿 💀 💩 🤡 👻 👽 🤖 😺 😸 😹 😻 😼 😽 🙀 😿 😾 🙈 🙉 🙊'],
    ['Eller ve insanlar','👋','👋 🤚 🖐️ ✋ 🖖 👌 🤌 🤏 ✌️ 🤞 🤟 🤘 🤙 👈 👉 👆 👇 ☝️ 👍 👎 ✊ 👊 🤛 🤜 👏 🙌 👐 🤲 🤝 🙏 ✍️ 💪 👀 👁️ 👄 🧠 👶 🧒 👦 👧 🧑 👨 👩 🧓 👴 👵 🙋 🙆 🙅 🤷 🤦 🙇 💃 🕺 🧘 🏃 🚶 👫 👪 💏 💑'],
    ['Kalpler ve semboller','❤️','❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❣️ 💕 💞 💓 💗 💖 💘 💝 💯 💢 💥 💫 💦 💨 💬 💭 💤 ✨ ⭐ 🌟 🔥 ⚡ ✅ ❌ ❓ ❗ ⚠️ 🚫 ♻️ 🆗 🆕 🔔 🎵 🎶 ➕ ➖ ✔️ 🔴 🟠 🟡 🟢 🔵 🟣 ⚫ ⚪'],
    ['Hayvanlar ve doğa','🐶','🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🐔 🐧 🐦 🐤 🦆 🦅 🦉 🐺 🐴 🦄 🐝 🦋 🐌 🐞 🐢 🐍 🐙 🐬 🐳 🦈 🐠 🌸 🌹 🌻 🌷 🌱 🌲 🌴 🍀 🍁 🍂 🌍 🌙 ☀️ ⛅ 🌧️ ⛈️ ❄️ 🌈 🌊'],
    ['Yiyecek ve içecek','🍔','🍏 🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🥑 🍆 🥕 🌽 🌶️ 🥒 🥦 🧄 🧅 🥔 🍞 🥐 🥖 🧀 🥚 🍳 🥞 🥓 🍗 🍖 🌭 🍔 🍟 🍕 🥪 🌮 🌯 🥙 🥗 🍝 🍜 🍲 🍛 🍣 🍱 🍤 🍚 🍰 🎂 🧁 🍩 🍪 🍫 🍬 🍭 🍦 ☕ 🍵 🧃 🥤 🧋 🍺 🍷 🥂'],
    ['Etkinlik, eşya, yolculuk','⚽','⚽ 🏀 🏈 ⚾ 🎾 🏐 🏓 🥊 🏆 🥇 🎮 🕹️ 🎲 ♟️ 🎯 🎳 🎸 🎹 🥁 🎤 🎧 🎬 🎨 🎉 🎊 🎈 🎁 🎀 🎄 🎃 📱 💻 ⌨️ 🖥️ 📷 📸 🎥 📺 💡 🔋 📚 📖 ✏️ 📝 📌 📎 🔑 🔒 💰 💳 ⏰ ⌛ 📅 ✈️ 🚗 🚕 🚌 🚲 🛵 🚀 🛸 🚢 🏠 🏫 🏥 🏖️ 🏔️ 🗽 🗼 🌋 🇹🇷']];
  const recent=()=>{const r=get('toplanti:emo',[]);return(Array.isArray(r)?r:[]).concat(['👍','❤️','😂','😊','🙏','🔥','😍','😭','👏','🎉','😅','🤔']).filter((e,i,a)=>a.indexOf(e)===i).slice(0,24)};
  const useEmo=e=>{const r=get('toplanti:emo',[]);put('toplanti:emo',[e,...(Array.isArray(r)?r:[]).filter(x=>x!==e)].slice(0,24))};
  const SEG=typeof Intl.Segmenter==='function'?new Intl.Segmenter('tr',{granularity:'grapheme'}):null;
  const onlyEmo=t=>{t=t.trim();if(!t||t.length>40||!/^[\p{Extended_Pictographic}\p{Emoji_Component}‍️\s]+$/u.test(t)||/^[\d#*\s]+$/.test(t))return 0;
    const n=SEG?[...SEG.segment(t.replace(/\s/g,''))].length:[...t.replace(/\s/g,'')].length;return n<=3?n:0};
  const TICK={one:'<path d="M5 12.5l4 4L19 7"/>',two:'<path d="M2.5 12.5l4 4L16 7M10.5 15.5l1 1L21.5 7"/>',clock:'<circle cx="12" cy="12" r="7.5"/><path d="M12 8v4.5l3 1.5"/>',err:'<circle cx="12" cy="12" r="8"/><path d="M12 8v5M12 16v.5"/>',
    smile:'<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.2c.9 1.3 2.1 2 3.5 2s2.6-.7 3.5-2"/><circle cx="9.3" cy="10" r=".6" fill="currentColor"/><circle cx="14.7" cy="10" r=".6" fill="currentColor"/>',
    reply:'<path d="M10 7L5 12l5 5M5.5 12H14a5 5 0 0 1 5 5v1"/>',more:'<circle cx="6" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="18" cy="12" r="1.2" fill="currentColor"/>',
    down:'<path d="M6.5 9.5L12 15l5.5-5.5"/>',plus:'<path d="M12 6v12M6 12h12"/>',add:'<circle cx="9.5" cy="8.5" r="3.3"/><path d="M3.5 19c.6-3.2 3-5 6-5s5.4 1.8 6 5M18.5 8v6M15.5 11h6"/>'};
  const ti=(k,c='')=>`<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${TICK[k]}</svg>`;

  /* ── bulut (Firebase compat: uygulama + giriş + veritabanı) ── */
  let fbP=null,dbP=null,FS=null,fbErr='';
  const loadJs=src=>new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error('yüklenemedi'));document.head.append(s)});
  function fb(){return fbP||(fbP=(async()=>{const b='https://www.gstatic.com/firebasejs/10.12.2/';
    if(!window.firebase)await loadJs(b+'firebase-app-compat.js');
    await Promise.all([firebase.auth?0:loadJs(b+'firebase-auth-compat.js'),firebase.firestore?0:loadJs(b+'firebase-firestore-compat.js')]);
    try{return firebase.app('toplanti')}catch{return firebase.initializeApp(FB,'toplanti')}})().catch(e=>{fbP=null;throw e}))}
  function db(){return dbP||(dbP=(async()=>{const app=await fb();
    const f=app.firestore();try{await f.enablePersistence({synchronizeTabs:true})}catch{}FS=firebase.firestore.FieldValue;fbErr='';paintHead();return f})().catch(e=>{dbP=null;fbErr='Sohbet sunucusuna bağlanılamadı. İnternetini kontrol et.';paintHead();throw e}))}
  const col=(f,k,c)=>isDM(k)?f.collection('toplanti_dm').doc(k.slice(3)).collection(c):f.collection('toplanti').doc(k).collection(c);

  /* ── sohbet listesi (bu cihaz; girişliyse People buluta da yazar) ── */
  const KEYRX=/^([A-Z0-9]{6}|dm:[A-Za-z0-9]{10,40}_[A-Za-z0-9]{10,40})$/;
  const rooms=()=>{const r=get('toplanti:rooms',[]);return Array.isArray(r)?r.filter(x=>x&&KEYRX.test(x.c)):[]};
  function track(code,patch={}){const r=rooms();let x=r.find(y=>y.c===code);const isNew=!x;if(!x){x={c:code,at:Date.now(),read:0};r.unshift(x)}Object.assign(x,patch);r.sort((a,b)=>(b.at||0)-(a.at||0));put('toplanti:rooms',r.slice(0,80));
    if(isNew)try{Chat.onTrack?.(code)}catch{}}
  const roomOf=code=>rooms().find(x=>x.c===code);
  function forget(code){const all=rooms(),x=all.find(y=>y.c===code);put('toplanti:rooms',all.filter(y=>y.c!==code));changed();return x}
  function restore(x){if(!x)return;const a=rooms().filter(y=>y.c!==x.c);a.unshift(x);put('toplanti:rooms',a);changed()}

  /* ── oda durumu + canlı dinleme ── */
  const R=new Map();
  function room(code){let s=R.get(code);if(s)return s;
    s={code,lim:0,msgs:new Map(),seen:new Map(),ty:new Map(),un:null,unSeen:null,unMeta:null,name:'',loaded:false,boot:Date.now(),fail:new Map()};
    for(const m of get('toplanti:msgs:'+code,[]))if(m&&m.id)s.msgs.set(m.id,m);s.name=get('toplanti:gname:'+code,'')||'';R.set(code,s);return s}
  function watch(code,lim){const s=room(code);if(s.un&&s.lim>=lim)return s;s.lim=lim;
    db().then(f=>{if(s.lim!==lim)return;try{s.un?.()}catch{}
      s.un=col(f,code,'msgs').orderBy('at','desc').limit(lim).onSnapshot({includeMetadataChanges:true},snap=>{
        const fresh=[];snap.docChanges().forEach(ch=>{if(ch.type==='removed')return;const d=ch.doc.data({serverTimestamps:'estimate'});
          const m={id:ch.doc.id,u:String(d.u||''),n:String(d.n||''),t:String(d.t||''),at:d.at?.toMillis?.()||Date.now(),re:d.re||{},rp:d.rp||null,k:String(d.k||''),c:String(d.c||''),pend:ch.doc.metadata.hasPendingWrites};
          const old=s.msgs.get(m.id);if(!old&&!mine(m.u))fresh.push(m);s.msgs.set(m.id,m);s.fail.delete(m.id);if(!mine(m.u))s.ty.delete(m.u)});
        const first=!s.loaded;s.loaded=true;save(s);sched(code);
        /* ilk anlık görüntüde sadece az önce gelen arama çalar; sonrakilerde her yeni mesaj */
        fresh.filter(m=>first?(m.k==='call'&&Date.now()-m.at<45e3):m.at>s.boot-5000).forEach(m=>{try{Chat.onIncoming?.(code,m)}catch{}})},
        e=>{console.warn('sohbet',e);if(code===V.code){fbErr=e.code==='permission-denied'?(isDM(code)?'Bu sohbeti görmek için giriş yapmalısın.':'Bu sohbete erişilemedi.'):'Sohbet sunucusuna bağlanılamadı.';paintHead()}s.un=null;s.lim=0});
      if(!s.unSeen)s.unSeen=col(f,code,'seen').onSnapshot(snap=>{const boot=!s.seenOk;s.seenOk=true;snap.docChanges().forEach(ch=>{const d=ch.doc.data({serverTimestamps:'estimate'}),k=ch.doc.id,prev=s.seen.get(k);
          const ty=d.ty?.toMillis?.()||0;if(!mine(k)){if(ty>1&&ty!==prev?.ty&&!boot)s.ty.set(k,Date.now());else if(ty<=1)s.ty.delete(k)}
          s.seen.set(k,{n:String(d.n||''),at:d.at?.toMillis?.()||0,ty})});sched(code)},()=>{s.unSeen=null});
      if(!isDM(code)&&!s.unMeta)s.unMeta=col(f,code,'meta').doc('info').onSnapshot(d=>{const n=String(d.data()?.n||'');if(n!==s.name){s.name=n;put('toplanti:gname:'+code,n);sched(code)}},()=>{s.unMeta=null})}).catch(()=>{});return s}
  let saveT=0;const dirty=new Set();function save(s){dirty.add(s);clearTimeout(saveT);saveT=setTimeout(()=>{dirty.forEach(s=>{const l=list(s).filter(m=>!m.pend&&!m.dc).slice(-80);put('toplanti:msgs:'+s.code,l);
    const last=l[l.length-1];if(last&&(roomOf(s.code)||!isDM(s.code)))track(s.code,{at:Math.max(roomOf(s.code)?.at||0,last.at)})});dirty.clear()},400)}
  const list=s=>[...s.msgs.values()].sort((a,b)=>a.at-b.at||(a.id<b.id?-1:1));
  const nameOf=m=>P()?.nameOf?.(m.u)||m.n||'Misafir';
  const people=s=>{const n=new Map();for(const m of list(s))if(!mine(m.u)&&m.n&&!m.dc)n.set(m.u,nameOf(m));for(const[k,v]of s.seen)if(!mine(k)&&v.n&&!n.has(k))n.set(k,P()?.nameOf?.(k)||v.n);return[...n]};
  const names=s=>people(s).map(x=>x[1]);
  const info=k=>{try{return Chat.info?.(k)||null}catch{return null}};
  const titleOf=s=>{const i=info(s.code);if(i?.title)return i.title;if(s.name)return s.name;const n=names(s);return n.length?(n.length>3?n.slice(0,3).join(', ')+` +${n.length-3}`:n.join(', ')):'Sohbet · '+fmtCode(s.code)};
  const unread=code=>{const s=R.get(code),r=roomOf(code);if(!s)return 0;const rd=r?.read||0;return list(s).filter(m=>!mine(m.u)&&m.at>rd).length};
  const preview=m=>m.k==='call'?'📹 Görüntülü arama':m.k==='inv'?'👥 '+m.t:m.t;

  /* ── gönderme ── */
  function send(code,text,rp,x){text=String(text||'').replace(/\s+$/,'').replace(/^\s*\n/,'');if(!text.trim())return;text=text.slice(0,4000);
    const s=room(code),id=Date.now().toString(36)+cid(8),n=myName();
    const m={id,u:uid,n,t:text,at:Date.now(),re:{},rp:rp?{i:rp.id,n:(nameOf(rp)||'').slice(0,40),t:preview(rp).slice(0,300)}:null,k:x?.k||'',c:x?.c||'',pend:true};s.msgs.set(id,m);
    track(code,{at:Date.now(),read:Math.max(roomOf(code)?.read||0,Date.now())});sched(code,true);
    try{window.chatDC?.(code,{t:'chat',id,u:uid,n,text,rp:m.rp,k:m.k,c:m.c})}catch{}
    write(code,m);typing(code,false);return id}
  function write(code,m){const s=room(code);s.fail.delete(m.id);sched(code);
    db().then(f=>{const d={u:m.u,n:m.n,t:m.t,at:FS.serverTimestamp(),re:{}};if(m.rp)d.rp=m.rp;if(m.k){d.k=m.k;d.c=m.c}
      return col(f,code,'msgs').doc(m.id).set(d)}).catch(e=>{console.warn('mesaj',e);s.fail.set(m.id,1);const x=s.msgs.get(m.id);if(x)x.pend=false;sched(code)})}
  function react(code,id,e){const s=room(code),m=s.msgs.get(id);if(!m)return;const cur=m.re?.[uid];m.re={...m.re};if(cur===e)delete m.re[uid];else m.re[uid]=e;sched(code);if(cur!==e)useEmo(e);
    db().then(f=>col(f,code,'msgs').doc(id).update({['re.'+uid]:cur===e?FS.delete():e})).catch(()=>toast('Tepki gönderilemedi.'))}
  let tyAt=0;function typing(code,on){const now=Date.now();if(on&&now-tyAt<3500)return;if(!on&&!tyAt)return;tyAt=on?now:0;
    db().then(f=>col(f,code,'seen').doc(uid).set(on?{n:myName(),ty:FS.serverTimestamp()}:{n:myName(),ty:firebase.firestore.Timestamp.fromMillis(0)},{merge:true})).catch(()=>{})}
  let readW=new Map();function markRead(code){const s=R.get(code);if(!s||document.visibilityState!=='visible')return;const l=list(s),last=l[l.length-1];if(!last)return;
    const r=roomOf(code);if((r?.read||0)<last.at){track(code,{read:last.at});changed()}
    const lastOther=[...l].reverse().find(m=>!mine(m.u)&&!m.dc);if(!lastOther||(readW.get(code)||0)>=lastOther.at)return;readW.set(code,lastOther.at);
    db().then(f=>col(f,code,'seen').doc(uid).set({n:myName(),at:FS.serverTimestamp()},{merge:true})).catch(()=>readW.delete(code))}
  /* görüşmedeki veri kanalından gelen mesaj (bulut yavaşsa / yoksa) */
  function fromDC(code,m,p){const s=room(code),id=String(m.id||'');if(!id||s.msgs.has(id))return;const t=String(m.text||m.t||'').slice(0,4000);if(!t)return;
    const x={id,u:String(m.u||p?.id||'dc'),n:String(m.n||m.name||p?.name||''),t,at:Date.now(),re:{},rp:m.rp||null,k:String(m.k||''),c:String(m.c||''),dc:true};s.msgs.set(id,x);s.ty.delete(x.u);sched(code);try{Chat.onIncoming?.(code,x)}catch{}}
  /* giriş/çıkış: kimlik değişir (eski misafir mesajların yine "senin" sayılır) */
  function setMe(u){const nu=u||GUEST;if(nu===uid)return;uid=nu;tyAt=0;readW=new Map();R.forEach((s,k)=>sched(k,false));changed()}

  /* ── görünüm ── */
  const V={code:'',host:null,mode:'',rp:null,el:{},seenIds:new Set(),raf:0,full:false};
  /* rAF değil zamanlayıcı: arka plandaki sekmede de liste güncel kalsın (rAF orada hiç çalışmaz) */
  let chT=0;const changed=()=>{if(!Chat.onChange)return;clearTimeout(chT);chT=setTimeout(()=>{try{Chat.onChange()}catch(e){console.warn(e)}},60)};
  function sched(code,force){if(code===V.code){V.full=V.full||force;clearTimeout(V.raf);V.raf=setTimeout(()=>{paint(V.full);V.full=false},16)}changed()}
  const dayName=t=>{const d=new Date(t),n=new Date(),y=new Date(Date.now()-864e5);if(d.toDateString()===n.toDateString())return'Bugün';if(d.toDateString()===y.toDateString())return'Dün';
    return d.toLocaleDateString('tr',{day:'numeric',month:'long',...(d.getFullYear()!==n.getFullYear()?{year:'numeric'}:{}),...(Date.now()-t<6*864e5?{weekday:'long',day:undefined,month:undefined}:{})})};
  const hm=t=>new Date(t).toLocaleTimeString('tr',{hour:'2-digit',minute:'2-digit'});
  const when=t=>Date.now()-t<864e5&&new Date(t).getDate()===new Date().getDate()?hm(t):dayName(t);
  const nameCol=u=>{const[r,g,b]=hue(u);return`rgb(${r} ${g} ${b})`};
  function stat(s,m){if(s.fail.has(m.id))return`<button class="ch-st err" data-ch="retry" data-id="${m.id}" aria-label="Gönderilemedi, tekrar dene" title="Gönderilemedi — tekrar dene">${ti('err')}</button>`;
    if(m.pend)return`<span class="ch-st" title="Gönderiliyor">${ti('clock')}</span>`;
    const read=[...s.seen].some(([k,v])=>!mine(k)&&v.at>=m.at-1500);return`<span class="ch-st ${read?'rd':''}" title="${read?'Okundu':'Gönderildi'}">${ti(read?'two':'one')}</span>`}
  /* kart: görüntülü arama / gruba davet */
  function cardHTML(m,me){if(m.k==='call'){const live=Date.now()-m.at<2*3600e3;
      return`<span class="ch-card"><span class="ch-ci">${ic('video')}</span><span class="ch-cx"><b>Görüntülü arama</b><small>${me?'Sen başlattın':esc(nameOf(m))+' başlattı'}</small></span></span>${live?`<button class="ch-cb" data-ch="join" data-c="${esc(m.c)}">Katıl</button>`:''}`}
    return`<span class="ch-card"><span class="ch-ci">${ic('people')}</span><span class="ch-cx"><b>${esc(m.t.replace(/^Gruba davet:\s*/,''))}</b><small>${me?'Davet gönderdin':'Seni gruba ekledi'}</small></span></span><button class="ch-cb" data-ch="open" data-c="${esc(m.c)}">Sohbeti aç</button>`}
  function msgHTML(s,m,prev,next){const me=mine(m.u),card=(m.k==='call'||m.k==='inv')&&/^[A-Z0-9]{6}$/.test(m.c),big=!card&&!m.rp&&onlyEmo(m.t),gap=x=>!x||x.u!==m.u||Math.abs(x.at-m.at)>5*60e3||new Date(x.at).toDateString()!==new Date(m.at).toDateString();
    const first=gap(prev),last=gap(next),group=!isDM(s.code)&&(names(s).length>1||V.mode==='side'),nm=nameOf(m);
    const re=Object.values(m.re||{}).reduce((o,e)=>{o[e]=(o[e]||0)+1;return o},{}),mineRe=m.re?.[uid];
    return`<div class="ch-m ${me?'me':'ot'}${first?' first':''}${last?' last':''}${big?' big b'+big:''}${card?' cd':''}" data-id="${m.id}">
      ${!me&&group?`<div class="ch-av">${last?avatar(nm,m.u,m.u):''}</div>`:''}
      <div class="ch-bw">${!me&&group&&first?`<div class="ch-n" style="color:${nameCol(m.u)}">${esc(nm)}</div>`:''}
        <div class="ch-b" tabindex="0" aria-label="${esc((me?'Sen':nm)+': '+preview(m))}">${m.rp?`<button class="ch-rp" data-ch="jump" data-id="${esc(m.rp.i)}"><b style="color:${mine(s.msgs.get(m.rp.i)?.u)?'var(--acc)':nameCol(s.msgs.get(m.rp.i)?.u||m.rp.n||'')}">${esc(m.rp.n||'')}</b><span>${esc(m.rp.t)}</span></button>`:''}
          ${card?cardHTML(m,me):`<span class="ch-t">${linkify(m.t)}</span>`}<span class="ch-meta">${hm(m.at)}${me?stat(s,m):''}</span></div>
        ${Object.keys(re).length?`<div class="ch-re">${Object.entries(re).map(([e,n])=>`<button data-ch="re" data-id="${m.id}" data-e="${e}" class="${mineRe===e?'on':''}" aria-label="${e} ${n}${mineRe===e?', senin tepkin':''}">${e}${n>1?`<i>${n}</i>`:''}</button>`).join('')}</div>`:''}</div>
      <div class="ch-act"><button data-ch="qr" data-id="${m.id}" aria-label="Tepki ver">${ti('smile')}</button><button data-ch="reply" data-id="${m.id}" aria-label="Yanıtla">${ti('reply')}</button></div></div>`}
  function emptyHTML(){if(isDM(V.code)){const i=info(V.code);return`<div class="ch-e"><div class="ch-eic">${i?.u?avatar(i.title,i.u,i.u):ic('chat')}</div><b>${esc(i?.title||'Özel sohbet')}</b><p>Bu sohbeti sadece ikiniz görebilirsiniz. Merhaba de 👋</p></div>`}
    return`<div class="ch-e"><div class="ch-eic">${ic('chat')}</div><b>Henüz mesaj yok</b><p>İlk mesajı sen yaz. Mesajlar kaydedilir; bağlantıyı bilen herkes bu sohbeti görebilir.</p>${V.mode==='full'?`<button class="btn sec" data-ch="invite">${ic('copy')}Sohbet bağlantısını kopyala</button>`:''}</div>`}
  function paint(force){const s=R.get(V.code),L=V.el.list;if(!s||!L||!L.isConnected)return;
    const atEnd=L.scrollHeight-L.scrollTop-L.clientHeight<80,l=list(s);let h='',pd='';
    l.forEach((m,i)=>{const d=new Date(m.at).toDateString();if(d!==pd){h+=`<div class="ch-day"><span>${dayName(m.at)}</span></div>`;pd=d}h+=msgHTML(s,m,l[i-1],l[i+1])});
    const tys=[...s.ty].filter(([k,t])=>Date.now()-t<6000).map(([k])=>P()?.nameOf?.(k)||s.seen.get(k)?.n||'Biri');
    if(tys.length)h+=`<div class="ch-m ot first last ch-tyb"><div class="ch-bw"><div class="ch-b"><span class="ch-dots" aria-label="${esc(tys.join(', '))} yazıyor"><i></i><i></i><i></i></span></div></div></div>`;
    const before=L.scrollTop;L.innerHTML=l.length?h:(s.loaded||!navigator.onLine?emptyHTML():'<div class="ch-e"><p>Yükleniyor…</p></div>');
    if(!RM()&&V.seenIds.size)$$('.ch-m[data-id]',L).forEach(e=>{if(!V.seenIds.has(e.dataset.id))e.animate([{opacity:0,translate:e.classList.contains('me')?'12px 6px':'-12px 6px',scale:.97},{opacity:1,translate:'0 0',scale:1}],{duration:260,easing:'cubic-bezier(.2,1.1,.3,1)'})});
    V.seenIds=new Set(l.map(m=>m.id));
    if(atEnd||force)L.scrollTop=L.scrollHeight;else L.scrollTop=before;
    V.el.down.hidden=L.scrollHeight-L.scrollTop-L.clientHeight<120;
    const u=unread(V.code);V.el.down.querySelector('i').textContent=u?u:'';
    if(L.scrollHeight-L.scrollTop-L.clientHeight<120)markRead(V.code);
    paintHead();clearTimeout(V.tyT);if(tys.length)V.tyT=setTimeout(()=>sched(V.code),1500)}
  function paintHead(){const s=R.get(V.code),h=V.el.head;if(V.el.err){V.el.err.hidden=!fbErr;V.el.err.querySelector('span').textContent=fbErr}if(!s||!h||!h.isConnected)return;
    const n=names(s),i=info(V.code),tys=[...s.ty].filter(([k,t])=>Date.now()-t<6000).map(([k])=>P()?.nameOf?.(k)||s.seen.get(k)?.n||'Biri');
    $('.ch-ht b',h).textContent=titleOf(s);
    $('.ch-ht small',h).textContent=tys.length?(isDM(V.code)?'yazıyor…':tys.length>1?tys.join(', ')+' yazıyor…':tys[0]+' yazıyor…'):i?.sub!=null?i.sub:n.length?n.join(', ')+' ve sen':'Henüz sadece sen · bağlantıyı gönder';
    $('.ch-ht small',h).classList.toggle('ty',!!tys.length);$('.ch-ht small',h).classList.toggle('on',!tys.length&&!!i?.online);
    const pp=people(s),ha=$('.ch-ha',h),key=i?.u?'u'+i.u+(P()?.ph?.(i.u)||'').length:pp.map(x=>x[0]).join(',');
    if(ha.dataset.k!==key){ha.dataset.k=key;ha.innerHTML=i?.u?avatar(i.title,i.u,i.u):pp.length?pp.slice(0,2).map(([k,x])=>avatar(x,k,k)).join(''):avatar('#',s.code);ha.classList.toggle('two',!i?.u&&pp.length>1)}}
  function composer(){return`<div class="ch-err" hidden><span></span><button class="lnk" data-ch="reconnect">Tekrar dene</button></div>
    <div class="ch-rpb" hidden><div><b></b><span></span></div><button data-ch="rpx" aria-label="Yanıtı iptal et">${ic('x')}</button></div>
    ${named()?'':`<form class="ch-nm"><input class="in" maxlength="40" placeholder="Sohbette görünecek adın" aria-label="Adın" autocomplete="name"><button class="btn pri">Tamam</button></form>`}
    <form class="ch-f" ${named()?'':'hidden'}><button type="button" class="ch-eb" data-ch="emoji" aria-label="Emoji" data-tip="Emoji">${ti('smile')}</button>
      <textarea rows="1" maxlength="4000" placeholder="Mesaj" aria-label="Mesaj" enterkeyhint="${MOBILE?'enter':'send'}"></textarea>
      <button class="ch-s" aria-label="Gönder">${ic('send')}</button></form>`}
  function mount(host,code,mode){unmount();V.code=code;V.host=host;V.mode=mode;V.rp=null;V.seenIds=new Set();if(!isDM(code))track(code);watch(code,300);fbErr='';
    const dm=isDM(code),signed=!!P()?.me;
    host.innerHTML=`${mode==='full'?`<header class="ch-hd"><button class="back ch-bk" data-ch="back" aria-label="Geri">${ic('back')}</button><div class="ch-ha"></div>
      ${dm?`<div class="ch-ht"><b></b><small></small></div>`:`<button class="ch-ht ch-hn" data-ch="rename" aria-label="Grup adını değiştir" title="Grup adını değiştir"><b></b><small></small></button>`}
      ${dm?'':`${signed?`<button class="ch-hb" data-ch="addp" aria-label="Arkadaş ekle" data-tip="Arkadaşlarını ekle">${ti('add')}</button>`:''}<button class="ch-hb" data-ch="invite" aria-label="Bağlantıyı kopyala" data-tip="Bağlantıyı kopyala">${ic('copy')}</button>`}
      <button class="ch-hb pri" data-ch="call" aria-label="Görüntülü ara" data-tip="Görüntülü ara">${ic('video')}</button></header>`:''}
      <div class="ch-lw"><div class="ch-list" role="log" aria-live="polite" aria-label="Mesajlar" data-nomotion></div><button class="ch-down" data-ch="down" aria-label="En alta in" hidden>${ti('down')}<i></i></button></div>${composer()}`;
    V.el={head:$('.ch-hd',host),list:$('.ch-list',host),down:$('.ch-down',host),f:$('.ch-f',host),ta:$('.ch-f textarea',host),rpb:$('.ch-rpb',host),err:$('.ch-err',host)};
    const ta=V.el.ta,grow=()=>{ta.style.height='auto';ta.style.height=Math.min(ta.scrollHeight,132)+'px'};
    ta.addEventListener('input',()=>{grow();if(ta.value.trim())typing(code,true)});
    ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!MOBILE&&!e.isComposing){e.preventDefault();V.el.f.requestSubmit()}else if(e.key==='Escape'&&V.rp){e.stopPropagation();setReply(null)}});
    V.el.f.addEventListener('submit',e=>{e.preventDefault();send(code,ta.value,V.rp);ta.value='';grow();setReply(null);ta.focus()});
    const nm=$('.ch-nm',host);nm?.addEventListener('submit',e=>{e.preventDefault();const v=$('input',nm).value.trim();if(!v){$('input',nm).focus();return}C.name=v;put('toplanti:name',v);nm.remove();V.el.f.hidden=false;ta.focus()});
    V.el.list.addEventListener('scroll',()=>{const L=V.el.list,far=L.scrollHeight-L.scrollTop-L.clientHeight>=120;V.el.down.hidden=!far;if(!far)markRead(code);closePop()},{passive:true});
    paint(true);paintHead();if(!MOBILE)setTimeout(()=>(named()?ta:$('.ch-nm input',host))?.focus(),60)}
  function unmount(){closePop();V.code='';V.host=null;V.el={}}
  function setReply(m){V.rp=m;const b=V.el.rpb;if(!b)return;b.hidden=!m;if(m){$('b',b).textContent=mine(m.u)?'Sen':nameOf(m);$('b',b).style.color=mine(m.u)?'var(--acc)':nameCol(m.u);$('span',b).textContent=preview(m);V.el.ta.focus()}}
  /* grup adı (herkes değiştirebilir — WhatsApp grubundaki gibi) */
  function rename(anchor){const s=room(V.code),code=V.code;
    const p=pop(`<form class="ch-rn"><label for="chRn">Grup adı</label><input class="in" id="chRn" maxlength="60" placeholder="Örn. Proje ekibi" value="${esc(s.name)}"><button class="btn pri">Kaydet</button></form>`,anchor,'ch-rnp',false);
    const f=$('form',p),inp=$('input',p);inp.focus();inp.select();
    f.addEventListener('submit',e=>{e.preventDefault();const n=inp.value.trim().slice(0,60);closePop();if(n===s.name)return;setName(code,n)})}
  function setName(code,n){const s=room(code);s.name=n;put('toplanti:gname:'+code,n);sched(code);
    return db().then(f=>col(f,code,'meta').doc('info').set({n,at:FS.serverTimestamp()})).catch(()=>toast('Grup adı kaydedilemedi.'))}

  /* ── açılır katmanlar: emoji seçici, tepki çubuğu ── */
  let POP=null;
  function closePop(){if(!POP)return;const p=POP;POP=null;p.style.pointerEvents='none';if(!RM())p.animate([{opacity:1},{opacity:0,scale:.96}],{duration:120,fill:'forwards'});setTimeout(()=>p.remove(),RM()?0:130)}
  function place(p,anchor,above=true){const r=anchor.getBoundingClientRect(),w=p.offsetWidth,h=p.offsetHeight,vw=innerWidth,vh=innerHeight;
    let x=Math.min(Math.max(8,r.left+r.width/2-w/2),vw-w-8),y=above?r.top-h-8:r.bottom+8;if(y<8)y=Math.min(vh-h-8,r.bottom+8);if(y+h>vh-8)y=Math.max(8,r.top-h-8);p.style.left=x+'px';p.style.top=y+'px'}
  function pop(html,anchor,cls,above=true){closePop();const p=document.createElement('div');p.className='ch-pop '+cls;p.setAttribute('data-popover','');p.innerHTML=html;document.body.append(p);place(p,anchor,above);POP=p;
    if(!RM())p.animate([{opacity:0,scale:.94,translate:'0 6px'},{opacity:1,scale:1,translate:'0 0'}],{duration:200,easing:'cubic-bezier(.2,1.2,.3,1)'});return p}
  function emojiPicker(anchor,onPick){const cats=[['Son kullanılanlar','🕘',recent().join(' ')],...EMO];
    const p=pop(`<div class="ch-ept" role="tablist">${cats.map(([n,g],i)=>`<button data-ept="${i}" aria-label="${n}" title="${n}" ${i?'':'aria-pressed="true"'}>${g}</button>`).join('')}</div>
      <div class="ch-epg">${cats.map(([n,,l],i)=>`<div class="ch-eps" data-eps="${i}"><b>${n}</b><div>${l.split(' ').map(e=>`<button data-emo="${e}" aria-label="${e}">${e}</button>`).join('')}</div></div>`).join('')}</div>`,anchor,'ch-ep');
    const g=$('.ch-epg',p);p.addEventListener('click',e=>{const t=e.target.closest('[data-ept]');if(t){const s=$(`[data-eps="${t.dataset.ept}"]`,p);g.scrollTo({top:s.offsetTop-g.offsetTop,behavior:RM()?'auto':'smooth'});return}
      const b=e.target.closest('[data-emo]');if(b){useEmo(b.dataset.emo);onPick(b.dataset.emo,e.shiftKey)}});
    g.addEventListener('scroll',()=>{let cur=0;$$('[data-eps]',p).forEach(s=>{if(s.offsetTop-g.offsetTop<=g.scrollTop+20)cur=s.dataset.eps});$$('[data-ept]',p).forEach(t=>t.setAttribute('aria-pressed',t.dataset.ept===String(cur)))},{passive:true});
    setTimeout(()=>$('[data-emo]',p)?.focus(),30);return p}
  function insert(e){const ta=V.el.ta;if(!ta)return;const a=ta.selectionStart??ta.value.length,b=ta.selectionEnd??a;ta.value=ta.value.slice(0,a)+e+ta.value.slice(b);ta.selectionStart=ta.selectionEnd=a+e.length;ta.dispatchEvent(new Event('input'));if(!MOBILE)ta.focus()}
  function quick(anchor,id){const s=room(V.code),m=s.msgs.get(id);if(!m)return;const cur=m.re?.[uid];
    const p=pop(`<div class="ch-qrr">${QUICK.map(e=>`<button data-qe="${e}" class="${cur===e?'on':''}" aria-label="${e}">${e}</button>`).join('')}<button data-qe="+" class="ch-qp" aria-label="Başka emoji">${ti('plus')}</button></div>
      <div class="ch-qa"><button data-qa="reply">${ti('reply')}Yanıtla</button><button data-qa="copy">${ic('copy')}Kopyala</button></div>`,anchor,'ch-qr');
    p.addEventListener('click',e=>{const q=e.target.closest('[data-qe]');if(q){if(q.dataset.qe==='+'){emojiPicker(anchor,x=>{react(V.code,id,x);closePop()});return}react(V.code,id,q.dataset.qe);closePop();return}
      const a=e.target.closest('[data-qa]');if(!a)return;closePop();if(a.dataset.qa==='reply')setReply(m);else navigator.clipboard?.writeText(m.t).then(()=>toast('Mesaj kopyalandı'),()=>{})});
    setTimeout(()=>$('[data-qe]',p)?.focus(),30)}

  /* olaylar (görünüm içi) */
  document.addEventListener('click',async e=>{if(POP&&!e.target.closest('.ch-pop')&&!e.target.closest('[data-ch=emoji],[data-ch=qr],[data-ch=rename]'))closePop();
    const b=e.target.closest('[data-ch]');if(!b)return;const a=b.dataset.ch,id=b.dataset.id;
    if(a==='emoji'){if(POP?.classList.contains('ch-ep')){closePop();return}emojiPicker(b,(x,keep)=>{insert(x);if(!keep&&MOBILE)closePop()})}
    else if(a==='qr'){if(POP?.classList.contains('ch-qr')){closePop();return}quick(b.closest('.ch-m')?.querySelector('.ch-b')||b,id)}
    else if(a==='reply'){const m=room(V.code).msgs.get(id);if(m)setReply(m)}
    else if(a==='rpx')setReply(null);
    else if(a==='re')react(V.code,id,b.dataset.e);
    else if(a==='retry'){const m=room(V.code).msgs.get(id);if(m){m.pend=true;write(V.code,m)}}
    else if(a==='down'){const L=V.el.list;L.scrollTo({top:L.scrollHeight,behavior:RM()?'auto':'smooth'})}
    else if(a==='jump'){const t=V.el.list?.querySelector(`.ch-m[data-id="${CSS.escape(id)}"]`);if(t){t.scrollIntoView({block:'center',behavior:RM()?'auto':'smooth'});t.classList.add('hl');setTimeout(()=>t.classList.remove('hl'),1400)}}
    else if(a==='invite'){const u=chatLink(V.code);try{await navigator.clipboard.writeText(u);toast('Sohbet bağlantısı kopyalandı')}catch{prompt('Bu bağlantıyı gönder:',u)}}
    else if(a==='call'){if(Chat.call)Chat.call(V.code);else location.hash='oda='+V.code}
    else if(a==='join')location.hash='oda='+b.dataset.c;
    else if(a==='rename'){if(POP?.classList.contains('ch-rnp')){closePop();return}rename(b)}
    else if(a==='addp')P()?.invitePick?.(V.code,b);
    else if(a==='back')location.hash='';
    else if(a==='reconnect'){fbErr='';paintHead();const c=V.code,r=R.get(c);if(r){try{r.un?.()}catch{}try{r.unSeen?.()}catch{}r.un=r.unSeen=null;r.lim=0}watch(c,300)}
    else if(a==='open'){const c=b.dataset.c;if(/^[A-Z0-9]{6}$/.test(c)){track(c);location.hash='sohbet='+c}}});
  /* sağ tık / basılı tut → tepki çubuğu; çift tık → ❤️ */
  document.addEventListener('contextmenu',e=>{const b=e.target.closest('.ch-list .ch-b');if(!b||e.target.closest('a'))return;const id=b.closest('.ch-m')?.dataset.id;if(!id)return;e.preventDefault();quick(b,id)});
  document.addEventListener('dblclick',e=>{const b=e.target.closest('.ch-list .ch-b');if(!b||e.target.closest('a,button'))return;const id=b.closest('.ch-m')?.dataset.id;if(id){getSelection()?.removeAllRanges();react(V.code,id,'❤️')}});
  let lp=0;document.addEventListener('pointerdown',e=>{const b=e.target.closest('.ch-list .ch-b');if(!b||e.pointerType==='mouse')return;clearTimeout(lp);const id=b.closest('.ch-m')?.dataset.id;
    lp=setTimeout(()=>{navigator.vibrate?.(10);quick(b,id)},450);const c=()=>{clearTimeout(lp);removeEventListener('pointerup',c);removeEventListener('pointercancel',c)};addEventListener('pointerup',c);addEventListener('pointercancel',c)},{passive:true});
  document.addEventListener('scroll',()=>clearTimeout(lp),{capture:true,passive:true});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&POP){e.stopImmediatePropagation();closePop()}},true);
  addEventListener('resize',()=>closePop());
  document.addEventListener('visibilitychange',()=>{if(V.code&&document.visibilityState==='visible')sched(V.code)});

  /* sohbet listesi satırı için özet (People kenar çubuğu çizer) */
  function peek(k){const s=room(k),l=list(s),m=l[l.length-1];
    return{key:k,title:titleOf(s),last:m||null,at:m?.at||roomOf(k)?.at||0,unread:unread(k),pre:m?`${mine(m.u)?'Sen: ':!isDM(k)&&names(s).length>1?nameOf(m)+': ':''}${preview(m)}`:'',people:people(s),loaded:s.loaded,typing:[...s.ty].some(([,t])=>Date.now()-t<6000)}}
  const chatLink=c=>location.origin+location.pathname.replace(/index\.html$/,'')+'#sohbet='+c;

  return{get uid(){return uid},guest:GUEST,isMine:mine,fb,db,setMe,mount,unmount,send,fromDC,watch,track,forget,restore,rooms,peek,unread,chatLink,setName,when,
    titleOf:k=>titleOf(room(k)),refresh:()=>{if(V.code)sched(V.code)},get code(){return V.code},onIncoming:null,onChange:null,onTrack:null,info:null,call:null,closePop,pop,get popOpen(){return!!POP}}})();
