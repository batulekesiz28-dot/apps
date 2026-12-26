/* Toplantı — ileri tarihli ve sessiz mesaj (2026-12-24).
   Gönder'e sağ tık (telefonda basılı tut) → “Bu akşam”, “Yarın sabah”, “Saat seç”, “Sessiz gönder”.
   Bekleyen mesaj sohbette soluk durur (chat.js paint0 → Sonra.rows). Kayıt cihazda `toplanti:sonra`.
   Gönderim: sunucu biliyorsa (toplanti_users/<uid>/later/<id>, tools/push-relay/store.js alarm) her şey kapalıyken de gider;
   sunucu henüz eski sürümse izin hatası gelir → bu cihaz, Toplantı açıkken (tepside de) zamanı gelince kendisi yollar.
   İki yol da AYNI mesaj kimliğini yazar → mesaj hiçbir zaman iki kez gitmez. */
const Sonra=(()=>{
  const K='toplanti:sonra',B=()=>Chat._sn,all=()=>{const l=lsg(K,[]);return Array.isArray(l)?l.filter(x=>x&&x.id&&x.k&&x.at):[]},put=l=>lss(K,l.slice(-100)),me=()=>Chat.uid,mine=()=>all().filter(x=>x.u===me());
  let SRV=null; /* null bilinmiyor · true sunucu gönderir · false bu cihaz gönderir */
  const upd=(id,o)=>put(all().map(x=>x.id===id?{...x,...o}:x)),drop=id=>put(all().filter(x=>x.id!==id)),get1=id=>all().find(x=>x.id===id),draw=k=>B().sched(k,2);
  const p2=n=>String(n).padStart(2,'0'),hm=d=>p2(d.getHours())+':'+p2(d.getMinutes());
  function when(at){const d=new Date(at),n=new Date(),dd=Math.round((new Date(d).setHours(0,0,0,0)-new Date(n).setHours(0,0,0,0))/864e5);
    return(dd===0?'Bugün ':dd===1?'Yarın ':dd>1&&dd<7?d.toLocaleDateString('tr',{weekday:'long'})+' ':d.toLocaleDateString('tr',{day:'numeric',month:'long'})+' ')+hm(d)}
  const ref=x=>B().db().then(f=>f.collection('toplanti_users').doc(x.u).collection('later').doc(x.id)),noPerm=e=>/permission-denied/.test(String(e?.code||e));

  /* ── sohbetteki satırlar ── */
  function rows(k,html){const l=mine().filter(x=>x.k===k&&!x.kz).sort((a,b)=>a.at-b.at);if(!l.length)return[];
    return['<div class="ch-day"><span>Zamanı gelince gidecek</span></div>',...l.map((x,i)=>`<div class="ch-m me lt${x.late?' late':''}${i?'':' first'}${i===l.length-1?' last':''}" data-lt="${esc(x.id)}"><div class="ch-bw"><div class="ch-b" role="button" tabindex="0" aria-haspopup="menu" aria-label="${esc((x.late?'Gönderilemedi: ':'Zamanlanmış mesaj, '+when(x.at)+': ')+(x.t||'şifreli mesaj'))}"><span class="ch-t">${x.t?html(x.t):'🔒 Başka cihazında yazdığın mesaj'}</span><span class="ch-meta"><span class="ch-lt">${Chat.ti('clock')}${x.late?'Gönderilemedi':esc(when(x.at))}</span></span></div></div></div>`)]}

  /* ── zamanla / değiştir / vazgeç ── */
  /* sunucunun atacağı bildirimler: canlı gönderimdekiyle aynı başlık ve gövde (index.html Chat.onSend) */
  function pushes(x,lk){if(x.sil)return[];const dm=x.k.startsWith('dm:'),n=People.me?.n||C.name||'Arkadaşın',home=location.origin+location.pathname,body=x.kz?'⏳ Zaman kapsülü açıldı. Dokun, içine bak.':lk?'🔒 Yeni mesaj':String(x.sp?'Spoiler':Chat.preview?.({t:x.t})||x.t).replace(/\s+/g,' ').slice(0,200);
    return(dm?[x.k.slice(3).split('_').find(u=>u!==x.u)]:Chat.mems(x.k).slice(0,30)).filter(u=>!People.isBlk(u)).map(u=>People.ntOf(u)).filter(t=>/^tp[a-z0-9]{18,40}$/.test(t||'')).map(o=>({o,t:String(dm?n:B().titleOf(x.k)||'Grup').slice(0,80),m:(dm?body:n+': '+body).slice(0,300),c:home+(dm?'#dm='+x.u:'#sohbet='+x.k)}))}
  /* sunucu en çok 62 gün sonrasını tutar: daha uzaktaki kapsül günü yaklaşınca yazılır (sync) */
  async function cloud(x){if(SRV===false||x.at>Date.now()+60*864e5)return false;try{const lk=B().lkOf(B().room(x.k)),d={u:x.u,n:B().name(),t:B().spw(x.t+(x.sil?B().SIL:''),x.sp),re:{}};if(x.rp)d.rp=x.rp;if(lk)await B().seal(x.k,lk,d);
      await(await ref(x)).set({k:x.k,at:firebase.firestore.Timestamp.fromMillis(x.at),d,p:pushes(x,lk)});SRV=true;if(get1(x.id))upd(x.id,{srv:1});else(await ref(x)).delete().catch(()=>{});return true}
    catch(e){if(noPerm(e))SRV=false;else console.warn('zamanlı mesaj',e);return false}}
  function add(d,at,sil){const id=Date.now().toString(36)+[...crypto.getRandomValues(new Uint8Array(8))].map(b=>(b%36).toString(36)).join(''),m=d.rp?{i:d.rp.id,n:(d.rp.xn||People.nameOf(d.rp.u)||d.rp.n||'').slice(0,40),t:Chat.preview(d.rp).slice(0,300)}:null;
    if(mine().filter(x=>!x.kz).length>=50){toast('En çok 50 mesaj zamanlayabilirsin');return}
    const x={id,u:me(),k:d.k,t:d.t.replace(/\s+$/,'').slice(0,3980),sp:d.x?.sp|0,sil:sil?1:0,rp:m,at,srv:0};put([...all(),x]);B().clear();draw(x.k);setTimeout(()=>{const L=document.querySelector('.ch-list');if(L)L.scrollTop=1e7},60);
    cloud(x).then(ok=>toast(when(at)+' gidecek'+(ok?'':' · Toplantı o saatte bu cihazda açık olsun'),'Geri al',()=>{cancel(id);B().fill(x.t)}))}
  /* zaman kapsülünün açılış mesajı (kapsul.js): sohbette bekleyen satır olarak görünmez, geç kalsa da gider */
  function kapsul(o){const x={sp:0,sil:0,rp:null,srv:0,...o,u:me(),kz:1};put([...all().filter(y=>y.id!==x.id),x]);return cloud(x)}
  function cancel(id){const x=get1(id);if(!x)return;drop(id);draw(x.k);if(x.srv)ref(x).then(r=>r.delete()).catch(()=>{});return x}
  function move(id,at){upd(id,{at,late:0,srv:0});const x=get1(id);draw(x.k);cloud(x).then(ok=>{if(!ok&&x.srv)ref(x).then(r=>r.delete()).catch(()=>{})});toast(when(at)+' gidecek')}
  /* şimdi gönder: önce sunucudaki silinir ki aynı anda ikisi göndermesin (gönderse de kimlik aynı) */
  function now(id){const x=get1(id);if(!x)return;const r=Chat.send(x.k,x.t,null,{id:x.id,sp:x.sp,sil:x.sil,rpr:x.rp});if(!r){upd(id,{late:1});draw(x.k);return}drop(id);draw(x.k);if(x.srv)ref(x).then(r=>r.delete()).catch(()=>{})}

  /* ── zamanı gelenler ── */
  async function tick(){if(!People.signed||!me()||!mine().length)return;const run=async()=>{for(const x of mine()){const late=Date.now()-x.at;
        const real=B().room(x.k).msgs.get(x.id);if(real){drop(x.id);draw(x.k);continue} /* sunucu ya da başka sekme gönderdi */
        if(late<0||x.late)continue;
        if(x.srv){if(late<45e3)continue;let s;try{s=await(await ref(x)).get()}catch{continue}if(!s.exists){drop(x.id);draw(x.k);continue}}
        if(!x.t){drop(x.id);draw(x.k);continue}
        /* cihaz kapalıydı ve bir saatten çok geçti: “iyi geceler” sabah gitmesin → kendisi karar versin */
        if(late>3600e3&&!x.kz){upd(x.id,{late:1});draw(x.k);toast('Zamanladığın mesaj gidemedi: Toplantı o saatte kapalıydı','Göster',()=>{location.hash=x.k.startsWith('dm:')?'dm='+x.k.slice(3).split('_').find(u=>u!==x.u):'sohbet='+x.k});continue}
        now(x.id)}};
    if(navigator.locks)await navigator.locks.request('tp-sonra',{ifAvailable:true},l=>l&&run());else await run()}
  /* başka cihazında zamanladıkların + sunucu bu işi biliyor mu */
  async function sync(){if(!People.signed||!me())return false;const u=me();try{const s=await(await B().db()).collection('toplanti_users').doc(u).collection('later').get();SRV=true;const ids=new Set(),ks=new Set();
      s.docs.forEach(d=>{const v=d.data();ids.add(d.id);if(get1(d.id))return;const lk=v.d?.lk,t=String(v.d?.t||'');ks.add(v.k);put([...all(),{id:d.id,u,k:String(v.k),t:lk?'':t.replace(/\u2063$/,''),sp:0,sil:t.endsWith('\u2063')?1:0,rp:v.d?.rp||null,at:v.at?.toMillis?.()||0,srv:1,...(/^[a-z0-9]{10,30}ac$/.test(d.id)&&(lk||t[0]==='\u2067')?{kz:1}:{})}])});
      for(const x of mine()){if(x.srv&&!ids.has(x.id)){drop(x.id);ks.add(x.k)}else if(!x.srv&&!x.late&&x.at>Date.now()+5e3)await cloud(x)}ks.forEach(draw)}
    catch(e){if(noPerm(e))SRV=false;else return false}return true}
  let sU='';setInterval(()=>{if(People.signed&&me()&&sU!==me()){sU=me();sync().then(ok=>{if(!ok)sU=''})}tick().catch(e=>console.warn('zamanlı',e))},5000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&sU)sync()});

  /* ── menüler ── */
  function presets(){const n=new Date(),h=n.getHours()+n.getMinutes()/60,at=(d,s)=>{const x=new Date();x.setDate(x.getDate()+d);x.setHours(s,0,0,0);return+x},r=[];
    if(h<19.5)r.push(['Bu akşam',at(0,20)]);r.push(h<5?['Bu sabah',at(0,9)]:['Yarın sabah',at(1,9)]);return r}
  const note=()=>SRV?'Her şey kapalı olsa da zamanında gider.':'O saatte Toplantı bu cihazda açık olmalı'+(typeof window.tpNative==='function'?' (tepside durması yeter).':'.');
  const BR=()=>Chat.ti('clock');
  function sendMenu(b){const d=B().draft();if(!d)return false;if(!People.signed){toast('Zamanlamak için giriş yap');return true}const P0=presets();
    const p=B().pop(`<div class="pm sn-m" role="menu">${P0.map(([n,at],i)=>`<button role="menuitem" data-sn="p${i}">${BR()}${n}<kbd>${hm(new Date(at))}</kbd></button>`).join('')}<button role="menuitem" data-sn="t">${Chat.ti('cal')}Saat seç…</button><hr><button role="menuitem" data-sn="s">${Chat.ti('bello')}Sessiz gönder</button><small>${note()}</small></div>`,b,'pmp');
    p.addEventListener('click',e=>{const k=e.target.closest('[data-sn]')?.dataset.sn;if(!k)return;const c=B().draft()||d;Chat.closePop();
      if(k==='s'){Chat.send(c.k,c.t,c.rp,{...(c.x||{}),sil:1});B().clear();toast('Sessiz gönderildi, bildirim gitmez');return}
      if(k==='t'){setTimeout(()=>pick(b,0,at=>add(c,at)),10);return}add(c,P0[+k[1]][1])});setTimeout(()=>p.querySelector('button')?.focus(),40);return true}
  function pick(b,at0,cb){const d=new Date(at0||Math.ceil((Date.now()+36e5)/3e5)*3e5),iso=x=>x.getFullYear()+'-'+p2(x.getMonth()+1)+'-'+p2(x.getDate());
    const p=B().pop(`<form class="ch-pf ch-plf"><b class="ch-lsh">Ne zaman gitsin?</b><div class="pl-dt"><label class="pl-l"><span>Gün</span><input class="in" type="date" name="d" value="${iso(d)}" min="${iso(new Date())}" max="${iso(new Date(Date.now()+60*864e5))}" required></label><label class="pl-l"><span>Saat</span><input class="in" type="time" name="h" value="${hm(d)}" required></label></div><button class="btn pri">Zamanla</button></form>`,b,'ch-pfp ch-plp');
    const f=p.querySelector('form');setTimeout(()=>f.h.focus(),40);f.addEventListener('submit',e=>{e.preventDefault();const at=+new Date(f.d.value+'T'+f.h.value);if(!at){toast('Gün ve saati seç');return}if(at<Date.now()+3e4){toast('Geçmiş bir zaman seçtin');f.h.focus();return}if(at>Date.now()+61*864e5){toast('En çok 60 gün sonrasına zamanlayabilirsin');return}Chat.closePop();cb(at)})}
  function rowMenu(b,id){const x=get1(id);if(!x)return;const p=B().pop(`<div class="pm sn-m" role="menu">${x.t?`<button role="menuitem" data-sn="n">${ic('send')}Şimdi gönder</button><button role="menuitem" data-sn="t">${BR()}Saati değiştir</button><button role="menuitem" data-sn="e">${Chat.ti('edit')||Chat.ti('brush')}Düzenle</button>`:''}<button role="menuitem" class="dan" data-sn="d">${Chat.ti('del')}Vazgeç</button></div>`,b,'pmp');
    p.addEventListener('click',e=>{const k=e.target.closest('[data-sn]')?.dataset.sn;if(!k)return;Chat.closePop();if(k==='n')now(id);else if(k==='t')setTimeout(()=>pick(b.isConnected?b:document.querySelector('.ch-s'),x.at>Date.now()?x.at:0,at=>move(id,at)),10);else{cancel(id);if(k==='e')B().fill(x.t);else toast('Mesaj gönderilmeyecek','Geri al',()=>{put([...all(),{...x,srv:0}]);draw(x.k);cloud(x)})}});setTimeout(()=>p.querySelector('button')?.focus(),40)}
  const S=e=>e.target.closest?.('.ch-f .ch-s'),R=e=>e.target.closest?.('.ch-m[data-lt] .ch-b');let lT=0,sup=0;
  document.addEventListener('contextmenu',e=>{const b=S(e),r=R(e);if(b){e.preventDefault();e.stopPropagation();if(Date.now()-sup>900)sendMenu(b)}else if(r){e.preventDefault();e.stopPropagation();rowMenu(r,r.closest('[data-lt]').dataset.lt)}},true);
  /* telefonda basılı tut */
  document.addEventListener('pointerdown',e=>{const b=S(e);if(!b||e.pointerType==='mouse')return;clearTimeout(lT);b.classList.add('sn-b');lT=setTimeout(()=>{b.classList.remove('sn-b');if(sendMenu(b)){sup=Date.now();try{navigator.vibrate?.(12)}catch{}}},420)},true);
  for(const t of['pointerup','pointercancel'])document.addEventListener(t,()=>{clearTimeout(lT);document.querySelector('.sn-b')?.classList.remove('sn-b')},true);
  document.addEventListener('click',e=>{if(sup&&S(e)){const t=Date.now()-sup;sup=0;if(t<1500){e.preventDefault();e.stopPropagation();return}}const r=R(e);if(r){e.preventDefault();e.stopPropagation();rowMenu(r,r.closest('[data-lt]').dataset.lt)}},true);
  document.addEventListener('keydown',e=>{const r=R(e);if(r&&(e.key==='Enter'||e.key===' ')){e.preventDefault();rowMenu(r,r.closest('[data-lt]').dataset.lt)}});
  return{rows,tick,sync,add,cancel,kapsul,get srv(){return SRV},_all:all}})();
