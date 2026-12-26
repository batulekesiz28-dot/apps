/* Toplantı — Ekrana at (2026-12-21, kullanıcı: “aramadayken Twitch'teki donate ekranındakiler gibi gif değil dosya olarak mp4 destekli, sesli atma getir”).
   Görüşmede kendi kliplerinden birine dokun → dosya büyük dosya kanalıyla (index.html pfSend, meta.k='al') herkese gider ve HERKESİN ekranında
   (senin de) Twitch uyarısı gibi ortada, sesiyle oynar: üstte video/GIF, altta “<ad> ekrana attı” + isteğe bağlı mesaj. Sıra var (aynı anda tek uyarı),
   video en çok MAXS sn oynar, resim/GIF IMGS sn durur, ✕ ya da Esc geçer. Klipler SADECE bu cihazda (IndexedDB 'toplanti-atis'), buluta gitmez.
   Ayar 'toplanti:atis' {out: atış sesi (dosyayla gider, meta.v — herkes bu yükseklikte duyar), vol: gelenler, mut: “GIF seslerini kapat” — bu cihazda hepsi sessiz}; 0 = sessiz. Kendi atışını herkes gibi duyarsın. Sınıf öneki at-, panel .fxp.atp (geri tuşu .fxp'yi zaten kapatır).
   Aynı kayıtta keys {klip kimliği: tuş}: görüşmede tuşa basınca o klip atılır. “Favori videolar”daki video DOSYALARI (sosyal.js Fav) da burada çıkar, kimliği 'f:'+id.
   Ana betiğin C, P, pfSend, toast, esc, ic, RM, lsg, lss yardımcılarını çalışırken kullanır. */
const Atis=(()=>{
  const K='toplanti:atis',MAXB=50e6,MAXS=30,IMGS=6,QMAX=6,MAXN=24;
  const $=(s,r=document)=>r.querySelector(s);
  const CF=()=>{const c=lsg(K,{});return{vol:.8,out:1,mut:false,...c,keys:c.keys&&typeof c.keys==='object'?c.keys:{}}};
  const FV=()=>typeof Fav!=='undefined'?Fav:null,favT=f=>String(f.ty||typeOf({name:f.nm||''})).split(';')[0];
  const br=v=>v==null||!isFinite(v)?1:Math.max(0,Math.min(1,+v));
  /* ekrandaki klibin yüksekliği: atanın atış sesi × senin “Gelenler” ayarın; GIF sesleri kapalıysa hep 0 */
  const volOf=it=>{const c=CF();return c.mut?0:c.vol*br(it.me?c.out:it.v)};
  const ST={own:[],fav:[],big:0,edit:false,cap:'',pop:null,q:[],cur:null,busy:'',msg:''};
  let dbp=null;const db=()=>dbp||(dbp=new Promise((ok,no)=>{const r=indexedDB.open('toplanti-atis',1);r.onupgradeneeded=()=>r.result.createObjectStore('f',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}));
  const tx=async(m,f)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction('f',m),s=t.objectStore('f'),r=f(s);t.oncomplete=()=>ok(r?.result);t.onerror=()=>no(t.error)})};
  const okType=t=>/^(video\/(mp4|webm|quicktime|ogg|x-m4v)|image\/(gif|webp|png|jpe?g|apng))$/i.test(t||'');
  const typeOf=f=>f.type||(/\.(mp4|m4v)$/i.test(f.name)?'video/mp4':/\.mov$/i.test(f.name)?'video/quicktime':/\.webm$/i.test(f.name)?'video/webm':/\.gif$/i.test(f.name)?'image/gif':'');
  const isVid=t=>/^video\//.test(t);
  const fmtS=s=>s?(s<10?s.toFixed(1):Math.round(s))+' sn':'';
  const say=m=>{try{toast(m)}catch{}};

  async function load(){try{ST.own=(await tx('readonly',s=>s.getAll())||[]).sort((a,b)=>a.at-b.at).map(({b,...x})=>x)}catch(e){console.warn('atis db',e)}}
  /* favori video dosyaların: 50 MB'tan büyükler atılamaz → gösterilmez, sayısı altta yazar */
  async function loadFav(){const l=(await FV()?.files().catch(()=>[])||[]).filter(f=>f.b&&okType(favT(f))).sort((a,b)=>b.at-a.at);ST.big=l.filter(f=>f.b.size>MAXB).length;
    ST.fav=l.filter(f=>f.b.size<=MAXB).map(f=>({id:'f:'+f.id,n:String(f.nm||'Video').replace(/\.[^.]+$/,'').slice(0,28)||'Video',ty:favT(f),th:f.th||TH.get(f.id)||'',fv:1}));
    for(const f of l)if(!f.th&&!TH.has(f.id)&&f.b.size<=MAXB){TH.set(f.id,'');probe(f.b,favT(f)).then(r=>{if(!r?.th)return;TH.set(f.id,r.th);const x=find('f:'+f.id);if(x){x.th=r.th;paint()}})}}
  const TH=new Map(); /* kapağı olmayan favorinin ilk karesi */
  const find=id=>ST.own.find(o=>o.id===id)||ST.fav.find(o=>o.id===id);
  const blobOf=async id=>id.startsWith('f:')?(await FV()?.files()||[]).find(f=>'f:'+f.id===id)?.b:(await tx('readonly',s=>s.get(id)))?.b;
  /* küçük resim + süre: video ilk kare (0.3 sn), resim kendisi */
  function probe(blob,ty){return new Promise(res=>{const u=URL.createObjectURL(blob),done=(th,d)=>{URL.revokeObjectURL(u);res({th,d})};
    const shot=(src,w,h)=>{const s=Math.min(1,240/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(1,w*s|0);c.height=Math.max(1,h*s|0);try{c.getContext('2d').drawImage(src,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.75)}catch{return''}};
    if(isVid(ty)){const v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';let t=0;
      v.onloadedmetadata=()=>{t=v.duration;try{v.currentTime=Math.min(.3,(v.duration||1)/3)}catch{done('',t)}};v.onseeked=()=>done(shot(v,v.videoWidth,v.videoHeight),t);v.onerror=()=>res(null);v.src=u;setTimeout(()=>res(null),8000)}
    else{const i=new Image();i.onload=()=>done(shot(i,i.naturalWidth,i.naturalHeight),0);i.onerror=()=>res(null);i.src=u}})}
  async function addOwn(files){for(const f of files){const ty=typeOf(f);
      if(!okType(ty)){say(`${f.name}: video (mp4/webm/mov) ya da GIF/resim olmalı`);continue}
      if(f.size>MAXB){say(`${f.name}: en çok 50 MB olabilir`);continue}
      if(ST.own.length>=MAXN){say(`En çok ${MAXN} klip saklanır — önce birini sil`);break}
      const pr=await probe(f,ty);if(!pr){say(`${f.name} açılamadı — bu tarayıcı bu biçimi oynatamıyor olabilir`);continue}
      const id='a'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),n=f.name.replace(/\.[^.]+$/,'').slice(0,28)||'Klip',x={id,n,ty,sz:f.size,th:pr.th,d:pr.d||0,at:Date.now()};
      try{await tx('readwrite',s=>s.put({...x,b:f}));ST.own.push(x);say(`“${n}” eklendi — dokununca herkesin ekranına gider`)}catch{say('Kaydedilemedi (yer dolmuş olabilir)')}}
    paint()}
  async function delOwn(id){await tx('readwrite',s=>s.delete(id)).catch(()=>{});ST.own=ST.own.filter(x=>x.id!==id);setKey(id,'');paint()}

  /* ── gönder ── */
  async function fire(id){if(ST.busy)return;if(!C.in){say('Ekrana atmak için görüşmede ol');return}const x=find(id);if(!x)return;
    const b0=await blobOf(id).catch(()=>null);if(!b0){say('Klip bulunamadı');return}const r={b:b0.type===x.ty?b0:new Blob([b0],{type:x.ty})};
    const fid=('t'+Math.random().toString(36).slice(2)+Date.now().toString(36)).slice(0,16),msg=(ST.msg||'').trim().slice(0,90),
      meta={k:'al',id:fid,n:C.name||'',t:msg,v:CF().out,f:{id:fid,sz:r.b.size,ty:x.ty,nm:x.n}};
    show(r.b,{n:C.name||'Sen',t:msg,ty:x.ty,me:1});
    const peers=typeof pfPeers==='function'?pfPeers(C.code).length:0;if(!peers){say('Sadece sen gördün — görüşmede başka kimse yok');return}
    ST.busy=id;paint();
    try{const n=await pfSend(C.code,meta,r.b,p=>{const b=ST.pop&&$(`[data-at="${CSS.escape(id)}"] .at-pg`,ST.pop);if(b)b.style.setProperty('--p',p)});if(!n)say('Gönderilemedi — bağlantı koptu')}
    catch(e){say('Gönderilemedi: '+(e?.message||e))}
    ST.busy='';ST.msg='';const mi=ST.pop&&$('.at-m',ST.pop);if(mi)mi.value='';paint()}

  /* ── gelen (index.html pfRecv → got) ── */
  function got(blob,m,p){if(!blob)return;const ty=String(m?.f?.ty||'');if(!okType(ty)||blob.size>MAXB*1.2)return;
    show(new Blob([blob],{type:ty}),{n:(p?.name||m.n||'Biri').slice(0,40),t:String(m.t||'').slice(0,90),ty,v:br(m.v)})}

  /* ── ekranda göster (sıra) ── */
  function show(blob,o){if(ST.q.length>=QMAX)return;ST.q.push({blob,...o});if(!ST.cur)next()}
  function next(){const it=ST.q.shift();if(!it){ST.cur=null;return}ST.cur=it;const u=URL.createObjectURL(it.blob),vid=isVid(it.ty),vol=volOf(it);
    const el=document.createElement('div');el.className='at-ov';el.setAttribute('role','status');el.setAttribute('aria-live','polite');
    el.innerHTML=`<div class="at-c"><div class="at-md">${vid?`<video playsinline src="${u}"></video>`:`<img src="${u}" alt="">`}<button type="button" class="at-x" aria-label="Geç (Esc)" data-tip="Geç">${ic('x')}</button><button type="button" class="at-snd" hidden>🔊 Sesi aç</button></div>
      <div class="at-tx"><p class="at-t"><b>${esc(it.n)}</b> ekrana attı!</p>${it.t?`<p class="at-s">${esc(it.t)}</p>`:''}<i class="at-bar"></i></div></div>`;
    document.body.append(el);it.el=el;it.u=u;
    const end=()=>finish(it);$('.at-x',el).addEventListener('click',end);
    const bar=$('.at-bar',el),go=ms=>{if(!RM())bar.animate([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:ms,easing:'linear',fill:'forwards'})};
    if(!RM()){$('.at-c',el).animate([{opacity:0,transform:'translateY(-18px) scale(.7)'},{opacity:1,transform:'translateY(0) scale(1.04)',offset:.65},{opacity:1,transform:'none'}],{duration:520,easing:'cubic-bezier(.2,.9,.3,1.2)'});
      $('.at-t b',el).animate([{transform:'scale(1)'},{transform:'scale(1.12)'},{transform:'scale(1)'}],{duration:600,delay:350,easing:'ease-out'})}
    if(vid){const v=$('video',el);v.volume=Math.max(0,Math.min(1,vol));v.muted=vol<=0;
      v.addEventListener('ended',end);v.addEventListener('error',end);
      v.addEventListener('loadedmetadata',()=>{const d=Math.min(MAXS,isFinite(v.duration)?v.duration:MAXS);go(d*1000);it.tm=setTimeout(end,d*1000+400)},{once:true});
      v.play().catch(()=>{const ses=!v.muted;v.muted=true;v.play().catch(end);if(!ses)return;const s=$('.at-snd',el);s.hidden=false;s.addEventListener('click',()=>{v.muted=false;v.volume=volOf(it);s.hidden=true})})}
    else{go(IMGS*1000);it.tm=setTimeout(end,IMGS*1000);if(vol>0)ding(vol)}}
  function finish(it){if(!it||it.done)return;it.done=1;clearTimeout(it.tm);const el=it.el,v=el&&$('video',el);if(v){try{v.pause()}catch{}}
    const rm=()=>{el?.remove();URL.revokeObjectURL(it.u);if(ST.cur===it){ST.cur=null;setTimeout(next,250)}};
    if(!el||RM())rm();else{el.style.pointerEvents='none';const a=$('.at-c',el).animate([{opacity:1},{opacity:0,transform:'translateY(-14px) scale(.94)'}],{duration:220,easing:'ease-in',fill:'forwards'});a.onfinish=rm;setTimeout(rm,500)}}
  /* resim/GIF için kısa “ding” (sentez, telif yok) */
  function ding(vol){try{const x=typeof ensureCtx==='function'?ensureCtx():new AudioContext(),t=x.currentTime;[[880,0],[1318.5,.09]].forEach(([f,d])=>{const o=x.createOscillator(),g=x.createGain();o.type='sine';o.frequency.value=f;
      g.gain.setValueAtTime(0,t+d);g.gain.linearRampToValueAtTime(.22*vol,t+d+.01);g.gain.exponentialRampToValueAtTime(.001,t+d+.6);o.connect(g).connect(x.destination);o.start(t+d);o.stop(t+d+.65)})}catch{}}
  addEventListener('keydown',e=>{if(e.key==='Escape'&&ST.cur&&!ST.pop&&!document.querySelector('.sh-bg,.ch-pop')){e.preventDefault();finish(ST.cur)}});

  /* ── tuşlar ── (kurallar ses efektleriyle aynı: Sfx.okKey; bir tuş ikisinden yalnız birine bakar) */
  function setKey(id,k){const c=CF(),K2={...c.keys};delete K2[id];if(k)for(const i in K2)if(K2[i]===k)delete K2[i];if(k)K2[id]=k;lss(K,{...lsg(K,{}),keys:K2})}
  /* oyundayken: Windows uygulaması F tuşlarını pencere arkadayken de haber verir (masaustu.js) — harf/rakam verilmez, oyunda sürekli basılır */
  const vkOf=k=>/^f([1-9]|1\d|2[0-4])$/.test(k)?111+ +k.slice(1):0;
  const oyun=()=>{const c=CF().keys;return Object.keys(c).filter(id=>vkOf(c[id])&&find(id)).map(id=>({id:'at:'+id,vk:vkOf(c[id]),c:false,a:false,s:false}))};
  const adOf=vk=>{const c=CF().keys,id=Object.keys(c).find(i=>vkOf(c[i])===vk&&find(i));return id?find(id).n:''};
  const tusla=id=>{const x=find(id);if(!x)return'';if(ST.busy)return'Önceki klip hâlâ gidiyor';fire(id);return`“${x.n}” atıldı`};
  const freeKey=k=>{for(const i in CF().keys)if(CF().keys[i]===k)setKey(i,'')};
  addEventListener('keydown',e=>{if(!C.in||e.ctrlKey||e.metaKey||e.altKey||typeof Masa!=='undefined'&&Masa.rec?.())return;const k=(e.key||'').toLowerCase();
    if(ST.cap){e.preventDefault();e.stopImmediatePropagation();const id=ST.cap;if(k==='escape'){ST.cap='';paint();return}
      if(k==='backspace'||k==='delete'){setKey(id,'');ST.cap='';paint();return}
      if(!Sfx.okKey(k)){say('Bu tuş atanamaz — harf, rakam ya da F tuşu seç');return}
      const gt=vkOf(k)&&typeof Masa!=='undefined'&&Masa.ok&&Masa.tusAd(vkOf(k));if(gt){say(`Bu tuşu “${gt}” için seçmişsin`);return}
      const o=Sfx.freeKey(k);Soz.freeKey(k);setKey(id,k);ST.cap='';paint();say(`“${find(id)?.n||''}” → ${Sfx.kbd(k)}${o?` (“${o}” efektinden alındı)`:''}`);return}
    if(e.repeat||e.target.closest?.('input:not([type=range]),textarea,select,[contenteditable]'))return;
    const c=CF().keys;for(const id in c)if(c[id]===k&&find(id)){e.preventDefault();fire(id);return}},true);

  /* ── panel ── */
  function tile(x){const on=ST.busy===x.id,k=CF().keys[x.id],cap=ST.cap===x.id,kb=cap?'<kbd class="w">Tuşa bas…</kbd>':k?`<kbd>${esc(Sfx.kbd(k))}</kbd>`:ST.edit?'<kbd class="n">Tuş yok</kbd>':'';return`<div class="at-tw"><button type="button" class="at-b${on?' on':''}${cap?' cap':''}" data-at="${esc(x.id)}" aria-label="${esc(x.n)} — ${cap?'tuşa bas':ST.edit?'tuş ata':'herkesin ekranına at'}${k?', tuş '+esc(Sfx.kbd(k)):''}"${ST.busy&&!on&&!ST.edit?' disabled':''}>
      <span class="at-th">${x.th?`<img src="${x.th}" alt="">`:''}${kb}<em>${x.fv?'♥ Favori':isVid(x.ty)?fmtS(x.d)||'Video':x.ty==='image/gif'?'GIF':'Resim'}</em>${on?'<i class="at-pg"></i>':''}</span><span class="at-n">${esc(x.n)}</span></button>
      ${x.fv?'':`<button type="button" class="at-del" data-atdel="${esc(x.id)}" aria-label="${esc(x.n)} sil" data-tip="Sil">${ic('x')}</button>`}</div>`}
  const nt=()=>ST.edit?'Bir klibe dokun, sonra atamak istediğin tuşa bas. Silmek için ⌫.'+(typeof Masa==='undefined'||!Masa.ok?'':Masa.at?' Oyundayken de çalışsın istersen F tuşu seç.':' Uygulama güncellenince F tuşları oyundayken de çalışacak.'):ST.own.length+ST.fav.length?`Dokun ya da tuşuna bas → herkesin ekranında sesiyle oynar (en çok ${MAXS} sn). Klipler sadece bu cihazda saklanır.${ST.big?` ${ST.big} favorin 50 MB'tan büyük olduğu için burada yok.`:''}`:'MP4, WebM, MOV ya da GIF ekle (en çok 50 MB). Dokununca görüşmedeki herkesin ekranında Twitch uyarısı gibi, sesiyle oynar. Klipler sadece bu cihazda saklanır.';
  const VS=[['out','Atış sesi','Attığını herkes bu yükseklikte duyar'],['vol','Gelenler','Ekrana atılanlar sende bu yükseklikte']];
  const mutT=m=>m?'🔇 GIF sesleri kapalı — aç':'🔊 GIF seslerini kapat';
  function html(){const c=CF();return`<div class="fx-h"><b>Ekrana at</b><button type="button" class="fx-e at-ke" data-atke aria-pressed="false">Tuş ata</button></div>
    <input class="at-m" maxlength="90" placeholder="Mesaj ekle (isteğe bağlı)" aria-label="Klibin altında görünecek mesaj" value="${esc(ST.msg)}">
    <div class="at-g">${[...ST.own,...ST.fav].map(tile).join('')}<label class="at-add" tabindex="0"><i>＋</i><span>Video ya da GIF ekle</span><input type="file" accept="video/mp4,video/webm,video/quicktime,video/*,image/gif,image/webp,image/png,image/jpeg" multiple hidden></label></div>
    <div class="at-vs" role="group" aria-label="Ses">${VS.map(([k,n,a])=>{const v=Math.round(c[k]*100);return`<label data-tip="${a}"><span>${n}</span><input type="range" min="0" max="100" value="${v}" data-atv="${k}" aria-label="${n}: ${a}"><output>${v?'%'+v:'Kapalı'}</output></label>`}).join('')}
      <button type="button" class="at-mu${c.mut?' on':''}" data-atmu aria-pressed="${!!c.mut}" data-tip="Sadece sende kapanır; görüşme sesi etkilenmez">${mutT(c.mut)}</button></div>
    <p class="fx-f">${nt()}</p>`}
  function paint(){const p=ST.pop;if(!p)return;const f=document.activeElement?.dataset?.at,m=document.activeElement?.classList?.contains('at-m');
    /* açıkken sadece klipler yenilenir: gönderim bitince ses kaydırıcısı elden kaçmasın, yazılan mesaj silinmesin */
    const y=document.createElement('template');y.innerHTML=html();const ke=$('.at-ke',p);if(ke){ke.textContent=ST.edit?'Bitti':'Tuş ata';ke.classList.toggle('on',ST.edit);ke.setAttribute('aria-pressed',ST.edit)}
    if($('.at-g',p)){const sc=$('.at-g',p).scrollTop;for(const s of['.at-g','.fx-f'])$(s,p).replaceWith($(s,y.content));$('.at-g',p).scrollTop=sc}else{p.replaceChildren(y.content);wireSes()}
    if(f)$(`[data-at="${CSS.escape(f)}"]`,p)?.focus();else if(m)$('.at-m',p)?.focus();wire()}
  /* sesler: çekerken ekranda oynayan klip de hemen değişir; bırakınca (oynayan yoksa) o yükseklikte kısa bir ses duyulur */
  const canli=()=>{const it=ST.cur,m=it?.el&&$('video',it.el);if(m&&$('.at-snd',it.el).hidden){const w=volOf(it);m.volume=w;m.muted=w<=0}};
  function wireSes(){const p=ST.pop;$('.at-mu',p).addEventListener('click',e=>{const m=!CF().mut,b=e.currentTarget;lss(K,{...CF(),mut:m});b.textContent=mutT(m);b.classList.toggle('on',m);b.setAttribute('aria-pressed',m);canli()});$('.at-m',p).addEventListener('input',e=>{ST.msg=e.target.value});
    for(const r of p.querySelectorAll('[data-atv]')){r.addEventListener('input',()=>{const v=+r.value;lss(K,{...CF(),[r.dataset.atv]:v/100});r.nextElementSibling.textContent=v?'%'+v:'Kapalı';canli()});
      r.addEventListener('change',()=>{if(!ST.cur&&+r.value&&!CF().mut)ding(r.value/100)})}}
  function wire(){const p=ST.pop;
    const fi=$('.at-add input',p);fi.addEventListener('change',()=>{addOwn([...fi.files]);fi.value=''});
    $('.at-add',p).addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fi.click()}})}
  function open(btn){if(ST.pop){close();return}const p=document.createElement('div');p.className='fxp atp';p.dataset.nomotion='';/* her dokunuşta yenilenen klipler sönüp gelmesin (shared/motion.js) */p.setAttribute('role','dialog');p.setAttribute('aria-label','Ekrana at');ST.pop=p;document.body.append(p);
    paint();place(btn);loadFav().then(()=>ST.pop===p&&paint());btn?.setAttribute('aria-pressed','true');
    p.addEventListener('click',e=>{const d=e.target.closest('[data-atdel]');if(d){e.preventDefault();const b=d.closest('.at-tw');if(b?.classList.contains('cf'))delOwn(d.dataset.atdel);else{b?.classList.add('cf');d.setAttribute('aria-label','Silmek için tekrar dokun');setTimeout(()=>b?.classList.remove('cf'),2500)}return}
      if(e.target.closest('[data-atke]')){ST.edit=!ST.edit;ST.cap='';paint();return}
      const b=e.target.closest('[data-at]');if(b&&ST.edit){ST.cap=ST.cap===b.dataset.at?'':b.dataset.at;paint();return}if(b){if(!RM())b.animate([{scale:'1'},{scale:'.92'},{scale:'1.03'},{scale:'1'}],{duration:340,easing:'cubic-bezier(.3,1.4,.5,1)'});fire(b.dataset.at)}});
    p.addEventListener('contextmenu',e=>{const b=e.target.closest('[data-at]');if(!b||matchMedia('(hover:none)').matches)return;e.preventDefault();ST.edit=true;ST.cap=b.dataset.at;paint()});
    if(!RM())p.animate([{opacity:0,translate:'0 12px',scale:'.96'},{opacity:1,translate:'0 0',scale:'1'}],{duration:320,easing:'cubic-bezier(.2,1.2,.4,1)'});
    p.addEventListener('dragover',e=>{if([...(e.dataTransfer?.types||[])].includes('Files')){e.preventDefault();p.classList.add('drop')}});p.addEventListener('dragleave',()=>p.classList.remove('drop'));
    p.addEventListener('drop',e=>{p.classList.remove('drop');const fs=[...(e.dataTransfer?.files||[])];if(fs.length){e.preventDefault();addOwn(fs)}});
    setTimeout(()=>addEventListener('pointerdown',outside,true),0)}
  function outside(e){if(!ST.pop)return;if(e.target.closest('.atp,[data-a=atis],.toast'))return;close()}
  function place(btn){const p=ST.pop,r=(btn&&btn.offsetParent?btn:$('[data-a=atis]')||$('[data-a=dmore]'))?.getBoundingClientRect();if(!p)return;const w=Math.min(440,innerWidth-16);p.style.width=w+'px';
    if(!r||!r.width){p.style.left=(innerWidth-w)/2+'px';p.style.bottom='90px';return}
    p.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';p.style.bottom=(innerHeight-r.top+10)+'px'}
  function close(now){const p=ST.pop;if(!p)return;ST.pop=null;ST.edit=false;ST.cap='';removeEventListener('pointerdown',outside,true);$('[data-a=atis]')?.setAttribute('aria-pressed','false');
    if(now||RM())p.remove();else{p.style.pointerEvents='none';p.animate([{opacity:1},{opacity:0,translate:'0 8px',scale:'.97'}],{duration:160,easing:'ease-in',fill:'forwards'}).onfinish=()=>p.remove();setTimeout(()=>p.remove(),400)}}
  addEventListener('keydown',e=>{if(e.key==='Escape'&&ST.pop&&!e.target.closest?.('.at-m')){e.stopPropagation();close()}},true);
  addEventListener('resize',()=>{if(ST.pop)place()});
  load();addEventListener('load',()=>setTimeout(loadFav,3000)); /* paneli hiç açmadan tuşla atabilmek için */
  /* görüşmeden çıkınca: sıradakiler ve ekrandaki gider */
  function stop(){ST.q.length=0;if(ST.cur)finish(ST.cur);close(true)}
  return{open,close,capturing:()=>!!ST.cap,freeKey,oyun,adOf,tusla,got,stop,show,isOpen:()=>!!ST.pop,_t:ST}})();
