/* ── Sosyal medya videosu sohbette oynar (2026-12-22, kullanıcı: “sosyal medyadan video gelince videoyu oynatan, siteye gitmeden önizleme ekle”) ──
   Sosyal.of(adres) → {p platform, n görünen ad, src gömme adresi, ar en-boy, h?, u, short?}. Sadece sitelerin RESMÎ gömme oynatıcıları kullanılır;
   çerçeve ancak dokununca yüklenir (önceden hiçbir siteye istek gitmez) ve sandbox'ta ne üst sayfayı götürebilir ne yeni sekme açabilir (2026-12-23b: “siteye atmasın”).
   Reddit ve X: okur.js (gönderi + yorumlar burada); veri gelmezse buradaki gömme kutusu.
   Kısa bağlantılar (vm.tiktok, fb.watch, redd.it…) açılırken gerçek adrese çevrilir (microlink), toplanti:kisa'da saklanır.
   ── Favoriler: Fav.sheet() — bağlantılar toplanti:favs'ta (hesapla eşitlenir), video dosyaları IndexedDB'de (bu cihaz). ── */
const Sosyal=(()=>{
  const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
  const N={tt:'TikTok',ig:'Instagram',x:'X',fb:'Facebook',tw:'Twitch',st:'Streamable',dm:'Dailymotion',rd:'Reddit',kk:'Kick',pn:'Pinterest'};
  const mk=(p,u,src,ar='9/16',o={})=>({k:'so',p,n:N[p],u,src,ar,v:ar==='9/16',id:p+':'+src,...o});
  function of(u){let x;try{x=new URL(String(u))}catch{return null}if(!/^https?:$/.test(x.protocol))return null;const h=x.hostname.replace(/^(www|m|web|mobile|old|new)\./,'').toLowerCase(),q=x.pathname;let r;
    if(h==='tiktok.com'){if(r=/\/(?:video|v|embed(?:\/v2)?|player\/v1)\/(\d{8,24})/.exec(q))return mk('tt',u,`https://www.tiktok.com/player/v1/${r[1]}?autoplay=1&music_info=1&description=1&rel=0`);if(/^\/t\/\w+/.test(q))return mk('tt',u,'','9/16',{short:1});return null}
    if(/^(vm|vt)\.tiktok\.com$/.test(h))return q.length>3?mk('tt',u,'','9/16',{short:1}):null;
    if(h==='instagram.com'){if(r=/^\/(?:[\w.]+\/)?(reels?|p|tv)\/([\w-]{5,40})/.exec(q))return mk('ig',u,`https://www.instagram.com/${r[1]==='p'?'p':r[1]==='tv'?'tv':'reel'}/${r[2]}/embed/captioned/`,'9/16',{h:1,post:r[1]==='p'});if(/^\/share\//.test(q))return mk('ig',u,'','9/16',{short:1});return null}
    if(h==='x.com'||h==='twitter.com'||h==='fxtwitter.com'||h==='vxtwitter.com'||h==='fixupx.com')return(r=/\/status(?:es)?\/(\d{8,24})/.exec(q))?mk('x',u,`https://platform.twitter.com/embed/Tweet.html?id=${r[1]}&theme=dark&dnt=true&hideThread=true&lang=tr`,'4/5',{tid:r[1],post:1}):null;
    if(h==='fb.watch')return mk('fb',u,'','16/9',{short:1});
    if(h==='facebook.com'){if(/^\/share\/[rv]\//.test(q))return mk('fb',u,'','16/9',{short:1});if(/\/(videos|reel|watch)\b/.test(q)&&(/\d{6,}/.test(q)||x.searchParams.get('v'))){const rl=/\/reel\//.test(q);return mk('fb',u,'https://www.facebook.com/plugins/video.php?show_text=false&autoplay=true&href='+encodeURIComponent(u),rl?'9/16':'16/9')}return null}
    if(h==='clips.twitch.tv'&&(r=/^\/([\w-]{5,100})/.exec(q))||h==='twitch.tv'&&(r=/\/clip\/([\w-]{5,100})/.exec(q)))return mk('tw',u,`https://clips.twitch.tv/embed?clip=${r[1]}&autoplay=true&parent=${location.hostname}`,'16/9');
    if(h==='twitch.tv'&&(r=/^\/videos\/(\d{5,14})/.exec(q)))return mk('tw',u,`https://player.twitch.tv/?video=${r[1]}&autoplay=true&parent=${location.hostname}`,'16/9');
    if(h==='streamable.com'&&(r=/^\/(?:[eo]\/)?([a-z0-9]{4,10})$/i.exec(q)))return mk('st',u,`https://streamable.com/e/${r[1]}?autoplay=1`,'16/9');
    if(h==='dailymotion.com'&&(r=/\/video\/([a-z0-9]{5,12})/i.exec(q))||h==='dai.ly'&&(r=/^\/([a-z0-9]{5,12})/i.exec(q)))return mk('dm',u,`https://geo.dailymotion.com/player.html?video=${r[1]}`,'16/9');
    if(h==='reddit.com'){if(r=/^\/(r|user)\/([\w-]+)\/comments\/([a-z0-9]{4,10})(?:\/([\w%-]*))?/i.exec(q))return mk('rd',u,`https://embed.reddit.com/${r[1]}/${r[2]}/comments/${r[3]}/?embed=true&theme=dark&showmedia=true`,'4/5',{post:1,rid:r[3]});if(/^\/r\/[\w-]+\/s\//.test(q))return mk('rd',u,'','4/5',{short:1,post:1});return null}
    if(h==='redd.it')return q.length>4?mk('rd',u,'','4/5',{short:1,post:1,rid:/^\/([a-z0-9]{4,10})\/?$/i.exec(q)?.[1]}):null;
    return null}
  /* kısa bağlantı → gerçek adres → gömme adresi */
  async function full(v){if(!v.short)return v;const K=get('toplanti:kisa',{})||{};let real=K[v.u];
    if(!real){const c=new AbortController(),t=setTimeout(()=>c.abort(),9000);try{const j=await fetch('https://api.microlink.io/?url='+encodeURIComponent(v.u),{signal:c.signal}).then(r=>r.json());real=j?.data?.url||''}catch{}clearTimeout(t);
      if(real){K[v.u]=real;put('toplanti:kisa',Object.fromEntries(Object.entries(K).slice(-120)))}}
    const o=real&&of(real);return o&&!o.short?{...o,u:v.u}:null}
  const frame=v=>typeof Okur!=='undefined'&&Okur.ok(v)?Okur.frame(v,w=>emb(v,w)):emb(v);
  function emb(v,w=document.createElement('div')){w.className='so-w so-'+v.p+(v.post?' post':'')+(w.classList.contains('ch-lvf')?' ch-lvf':'');w.style.setProperty('--ar',v.ar);w.innerHTML='<i class="so-ld" aria-label="Yükleniyor"></i>';
    full(v).then(o=>{if(!w.isConnected&&!w.parentNode)return;if(!o||!o.src){w.innerHTML='<p class="so-er">Bu video burada açılamadı.<a target="_blank" rel="noopener noreferrer">Kaynağında aç</a></p>';w.querySelector('a').href=v.u;return}
      w.style.setProperty('--ar',o.ar);const f=document.createElement('iframe');f.src=o.src;f.title=o.n+' videosu';f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';
      f.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation allow-forms');f.addEventListener('load',()=>w.querySelector('.so-ld')?.remove(),{once:true});w.append(f)});
    return w}
  const LOGO={tt:'<path d="M14 4v10.2a3.3 3.3 0 1 1-3.3-3.3M14 4c.3 2.5 2 4.2 4.5 4.5"/>',ig:'<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.6"/><path d="M16.7 7.300h.01"/>',x:'<path d="M5 5l14 14M19 5L5 19"/>',fb:'<path d="M15.5 5H14a3 3 0 0 0-3 3v12M8 12.500h6.5"/>',tw:'<path d="M5 4h14v10l-4 4h-4l-3 3v-3H5zM11 8.500v4M15 8.500v4"/>',rd:'<ellipse cx="12" cy="13.5" rx="7.5" ry="5.5"/><path d="M9.3 13h.01M14.7 13h.01M9.5 16c1.5 1 3.5 1 5 0M12 8l1-4 3.5 1"/>'};
  const logo=p=>`<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LOGO[p]||'<path d="M8 5.500v13l10.5-6.500z"/>'}</svg>`;
  return{of,full,frame,logo,N}})();

const Fav=(()=>{
  const $=(s,r=document)=>r.querySelector(s),esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const get=()=>{try{const a=JSON.parse(localStorage.getItem('toplanti:favs'));return Array.isArray(a)?a.filter(x=>x&&/^https?:\/\//.test(x.u||'')):[]}catch{return[]}},put=a=>{try{localStorage.setItem('toplanti:favs',JSON.stringify(a.slice(0,300)))}catch{}};
  let DBP=null;const idb=()=>DBP||=new Promise((ok,no)=>{const r=indexedDB.open('tp-fav',1);r.onupgradeneeded=()=>r.result.createObjectStore('f',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>{DBP=null;no(r.error)}});
  const tx=(m,fn)=>idb().then(d=>new Promise((ok,no)=>{const t=d.transaction('f',m),r=fn(t.objectStore('f'));t.oncomplete=()=>ok(r.result);t.onerror=()=>no(t.error)}));
  const files=()=>tx('readonly',s=>s.getAll()).catch(()=>[]);
  const has=u=>get().some(x=>x.u===u);
  function add(u,o={}){u=String(u||'').trim();if(!/^https?:\/\/\S+$/.test(u)){toast('Geçerli bir bağlantı yapıştır');return false}if(has(u)){toast('Zaten favorilerinde');return false}put([{u,t:o.t||'',th:o.th||'',at:Date.now()},...get()]);toast('Favorilere eklendi','Göster',()=>sheet());return true}
  function del(u){put(get().filter(x=>x.u!==u))}
  /* video dosyasının ilk karesi (küçük) */
  const poster=b=>new Promise(ok=>{const v=document.createElement('video'),u=URL.createObjectURL(b),end=x=>{URL.revokeObjectURL(u);ok(x)};v.muted=true;v.playsInline=true;v.preload='auto';v.src=u;const t=setTimeout(()=>end(''),6000);
    v.onloadeddata=()=>{v.currentTime=Math.min(.5,(v.duration||1)/2)};v.onseeked=()=>{clearTimeout(t);try{const c=document.createElement('canvas'),k=Math.min(1,320/Math.max(v.videoWidth,v.videoHeight));c.width=v.videoWidth*k;c.height=v.videoHeight*k;c.getContext('2d').drawImage(v,0,0,c.width,c.height);end(c.toDataURL('image/jpeg',.72))}catch{end('')}};v.onerror=()=>{clearTimeout(t);end('')}});
  async function addFile(b,nm,th){if(b.size>104857600){toast('Favoriye en çok 100 MB video eklenir');return false}
    try{await tx('readwrite',s=>s.put({id:Date.now().toString(36)+Math.random().toString(36).slice(2,8),nm:nm||'video.mp4',ty:b.type||'video/mp4',th:th||'',b,at:Date.now()}));toast('Favorilere eklendi','Göster',()=>sheet());return true}catch(e){toast('Kaydedilemedi: '+(e?.message||e));return false}}
  const meta=u=>{const d=typeof Chat!=='undefined'&&Chat.lpGet?.(u),v=typeof Sosyal!=='undefined'&&Sosyal.of(u),yt=typeof Chat!=='undefined'&&Chat.vidOf?.(u);let h='';try{h=new URL(u).hostname.replace(/^www\./,'')}catch{}
    return{t:d?.t||'',th:yt?.k==='yt'?`https://i.ytimg.com/vi/${yt.id}/hqdefault.jpg`:d?.img||'',n:v?.n||(yt?.k==='yt'?'YouTube':yt?.k==='vm'?'Vimeo':h),p:v?.p||'',v:yt}};
  let BG=null;
  async function sheet(){const code=typeof Chat!=='undefined'?Chat.code:'';if(typeof Chat!=='undefined')Chat.closePop();BG?.remove();const bg=BG=document.createElement('div');bg.className='ch-mhs fv';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label','Favori videolar');
    bg.innerHTML=`<div class="mh"><div class="mh-h"><button class="sd-x" data-fv="x" aria-label="Kapat">${Chat.ti('x')}</button><b>Favori videolar</b></div>
      <form class="fv-a"><input class="in" type="url" inputmode="url" placeholder="Video bağlantısı yapıştır" aria-label="Video bağlantısı" autocomplete="off"><button class="btn pri">Ekle</button><label class="fv-f" tabindex="0" aria-label="Cihazdan video ekle" data-tip="Cihazdan video ekle">${Chat.ti('clip')}<input type="file" accept="video/*" multiple hidden></label></form>
      <div class="mh-b"></div><div class="fv-b" hidden><b aria-live="polite"></b><button type="button" class="btn sec" data-fv="del">${Chat.ti('del')}Çıkar</button><button type="button" class="btn sec" data-fv="see">${Chat.ti('play')}İzle</button><button type="button" class="btn pri" data-fv="go">${Chat.ti('fwd')}Gönder</button></div></div>`;
    document.body.append(bg);const B=$('.mh-b',bg),bar=$('.fv-b',bg),sel=new Set();let F=await files(),URLS=[];
    const items=()=>[...get().map(x=>({k:'u'+x.u,at:x.at,l:x})),...F.map(f=>({k:'f'+f.id,at:f.at,f}))].sort((a,b)=>b.at-a.at);
    const paint=()=>{const L=items();B.innerHTML=L.length?`<div class="mh-g fv-g">${L.map(x=>{const m=x.l?meta(x.l.u):null,th=x.f?x.f.th:m.th||x.l.th,t=x.f?x.f.nm:x.l.t||m.t||x.l.u.replace(/^https?:\/\/(www\.)?/,''),n=x.f?'Dosya':m.n;
        return`<button type="button" class="fv-t${m?.p?' so-'+m.p:''}" role="checkbox" aria-checked="${sel.has(x.k)}" data-k="${esc(x.k)}" aria-label="${esc(n+': '+t)}">${th?`<img src="${esc(th)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:''}<i class="fv-n">${esc(n)}</i><b>${esc(t)}</b><i class="ch-fwc" aria-hidden="true"></i></button>`}).join('')}</div>`
        :'<div class="fv-e"><p><b>Henüz favori videon yok</b>Yukarıya bir TikTok, Instagram, YouTube… bağlantısı yapıştır, cihazından ekle ya da sohbetteki bir videoya basılı tutup “Favorilere ekle”yi seç.</p></div>';foot()};
    const foot=()=>{bar.hidden=!sel.size;$('b',bar).textContent=sel.size+' seçili';$('[data-fv=see]',bar).hidden=sel.size!==1};paint();
    get().forEach(x=>{if(!meta(x.u).t&&Chat.lpLoad)Promise.resolve(Chat.lpLoad(x.u)).then(()=>{if(bg.isConnected){clearTimeout(bg._t);bg._t=setTimeout(paint,120)}})});
    const close=()=>{document.removeEventListener('keydown',kd,true);bg.remove();if(BG===bg)BG=null},kd=e=>{if(e.key==='Escape'&&!document.querySelector('.fv-v,.ch-pop')){e.stopPropagation();close()}};document.addEventListener('keydown',kd,true);
    $('form',bg).addEventListener('submit',e=>{e.preventDefault();const i=$('.fv-a .in',bg),u=i.value.trim();if(!u){navigator.clipboard?.readText?.().then(t=>{if(/^https?:\/\//.test(t.trim())){i.value=t.trim();i.focus()}}).catch(()=>{});i.focus();return}if(add(u)){i.value='';paint();Promise.resolve(Chat.lpLoad?.(u)).then(paint)}});
    const inp=$('.fv-f input',bg);$('.fv-f',bg).addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();inp.click()}});inp.addEventListener('change',async()=>{const l=[...inp.files];inp.value='';for(const f of l)await addFile(f,f.name,await poster(f));F=await files();paint()});
    bg.addEventListener('click',async e=>{if(e.target===bg||e.target.closest('[data-fv=x]')){close();return}
      const t=e.target.closest('.fv-t');if(t){const k=t.dataset.k;sel.has(k)?sel.delete(k):sel.add(k);t.setAttribute('aria-checked',sel.has(k));foot();return}
      const a=e.target.closest('[data-fv]')?.dataset.fv;if(!a)return;const L=items().filter(x=>sel.has(x.k));
      if(a==='del'){for(const x of L)x.l?del(x.l.u):await tx('readwrite',s=>s.delete(x.f.id)).catch(()=>{});F=await files();sel.clear();paint();toast('Favorilerden çıkarıldı');return}
      if(a==='see'){watch(L[0]);return}
      if(a==='go'){const send=async to=>{for(const k of to){for(const x of L.slice().reverse()){if(x.l)Chat.send(k,x.l.u);else await Chat.sendFiles(k,[new File([x.f.b],x.f.nm,{type:x.f.ty})])}}toast(to.length>1?to.length+' sohbete gönderildi':'Gönderildi')};
        if(code){close();send([code])}else Chat.pickChats('Nereye gönderilsin?',L.length+' video',e.target.closest('button'),to=>{close();send(to)})}});
    setTimeout(()=>$('.sd-x',bg)?.focus(),40)}
  function watch(x){const v=document.createElement('div');v.className='ch-vw fv-v';v.setAttribute('role','dialog');v.setAttribute('aria-label','Video');v.innerHTML=`<div class="ch-vwb"><span><b>${esc(x.f?x.f.nm:meta(x.l.u).t||'Video')}</b></span><button data-vw="x" aria-label="Kapat">${Chat.ti('x')}</button></div><div class="ch-vwi"></div>`;const box=$('.ch-vwi',v);let u='',p=null;
    if(x.f){u=URL.createObjectURL(x.f.b);p=VP.make({src:u,title:x.f.nm,autoplay:true});p.el.classList.add('ch-vwv');box.append(p.el)}
    else{const o=Chat.vidOf(x.l.u);if(!o){window.open(x.l.u,'_blank','noopener');return}
      if(o.k==='so')box.append(Sosyal.frame(o));else if(o.k==='vm'){const f=document.createElement('iframe');f.src=`https://player.vimeo.com/video/${o.id}?autoplay=1&dnt=1`;f.allow='autoplay; fullscreen';f.className='ch-vwv fv-if';box.append(f)}else{p=VP.make(o.k==='yt'?{yt:o.id,autoplay:true}:{src:o.u,autoplay:true});p.el.classList.add('ch-vwv');box.append(p.el)}}
    document.body.append(v);const off=()=>{removeEventListener('keydown',kd,true);try{p?.off()}catch{}v.remove();if(u)URL.revokeObjectURL(u)},kd=e=>{if(e.key==='Escape'){e.stopImmediatePropagation();off()}};addEventListener('keydown',kd,true);v.addEventListener('click',e=>{if(e.target.closest('[data-vw=x]')||e.target===v||e.target===box)off()});$('[data-vw=x]',v).focus()}
  return{sheet,add,addFile,files,has,del,poster,close:()=>{BG?.querySelector('[data-fv=x]')?.click()}}})();
