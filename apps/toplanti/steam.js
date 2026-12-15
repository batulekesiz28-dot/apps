/* Toplantı — Steam hesabı (2026-12-08g, kullanıcı: “Steam hesabı bağlama getir, bu sayede ödüllere vs bakabilme gelsin”). Ayarlar › Steam.
   Bağlama: “Steam ile giriş yap” (Steam OpenID — şifre Steam'in sayfasında girilir, dönüşte sadece steamID64 gelir; imza sunucusuz doğrulanamaz,
   bu yüzden yalnız HERKESE AÇIK bilgiler gösterilir) ya da profil bağlantısı/kullanıcı adı. Sadece bu cihazda: toplanti:steam {id,at}, önbellek toplanti:steamc.
   Veri: önce aktarıcı (tools/push-relay /steam, STEAM_KEY varsa — tüm oyunlar, seviye, rozetler, başarımlar), yoksa Steam'in herkese açık profil XML'i +
   profil sayfası (seviye, rozet sayısı) + oyun istatistik XML'i (başarımlar), shared/cors.js aracılarıyla. Profil gizliyse ne yapılacağı söylenir. */
const Steam=(()=>{
  const $=(s,r=document)=>r.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const g=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch{return d}},p=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch{}};
  const T=(m)=>{try{toast(m)}catch{}};
  const acc=()=>g('toplanti:steam',null),cache=()=>g('toplanti:steamc',{})||{};
  /* 2026-12-10 (kullanıcı: “arkadaşlarım Steam özelliklerime profilimden baksın, başarımlarımı da görsün”): başkasının verisi sadece bellekte (MEM) */
  const MEM={},own=id=>acc()?.id===id,cg=(id,k)=>own(id)?cache()[k]:MEM[id+k],cp=(id,k,v)=>{if(own(id))p('toplanti:steamc',{...cache(),[k]:v});else MEM[id+k]=v};
  const share=()=>g('toplanti:steamshare',true)!==false;
  /* profilde paylaş: bağlıyken (ya da açıkça kapatınca) People.steamSet → profil alanı sm (+ kural yayınlanmamışsa yedek kayıt) */
  function sync(force){const a=acc(),want=a&&share()?a.id:'';if(!force&&!a)return;(typeof People!=='undefined'?People:null)?.steamSet?.(want,force)}
  const SC='https://steamcommunity.com/';
  /* ── OpenID dönüşü: ?openid.claimed_id=https://steamcommunity.com/openid/id/7656… ── */
  (()=>{try{const q=new URLSearchParams(location.search),c=q.get('openid.claimed_id')||'',m=/^https:\/\/steamcommunity\.com\/openid\/id\/(\d{17})$/.exec(c);
    if(!q.has('openid.mode'))return;history.replaceState(null,'',location.pathname);setTimeout(()=>{location.hash='ayarlar/stm'},500);
    if(m&&q.get('openid.mode')==='id_res'){p('toplanti:steam',{id:m[1],at:Date.now()});p('toplanti:steamc',{});setTimeout(()=>T('🎮 Steam hesabın bağlandı'),800);setTimeout(()=>sync(true),4000)}
    else setTimeout(()=>T('Steam girişi iptal edildi'),800)}catch{}})();
  function openid(){const ret=location.origin+location.pathname,P={'openid.ns':'http://specs.openid.net/auth/2.0','openid.mode':'checkid_setup','openid.return_to':ret,'openid.realm':location.origin+'/',
      'openid.identity':'http://specs.openid.net/auth/2.0/identifier_select','openid.claimed_id':'http://specs.openid.net/auth/2.0/identifier_select'};
    location.href=SC+'openid/login?'+new URLSearchParams(P)}
  /* ── ağ ── */
  let CQ=null;const cors=()=>CQ||(CQ=window.Cors?Promise.resolve(window.Cors):new Promise((res,rej)=>{const s=document.createElement('script');s.src='../../shared/cors.js?v=20261129a';s.onload=()=>window.Cors?res(window.Cors):rej(new Error('cors'));s.onerror=()=>{CQ=null;rej(new Error('cors'))};document.head.append(s)}));
  /* sıra: kendi aktarıcımız (/steamx) → r.jina.ai (CORS'lu okuyucu, ham sayfa) → Cors yarışı.
     2026-12-09 (kullanıcı: “Steam'e ulaşılamadı”): yayındaki aktarıcı eski sürümdeyse /steamx yok ve {"ok":true…} dönüyordu — bu Steam verisi sanılıp
     XML hatası veriyordu (yedeklere hiç geçilmiyordu). allorigins/codetabs kapandı, corsproxy anahtar istiyor. Gelen metin '<' ile başlamıyorsa geçersiz sayılır. */
  const page=t=>typeof t==='string'&&/^\s*</.test(t)?t:'';
  const txt=async u=>{const R=await relayUrl();if(R&&u.startsWith(SC)){try{const r=await fetch(`${R}/steamx?p=${encodeURIComponent(u.slice(SC.length))}`);if(r.ok){const t=page(await r.text());if(t)return t}}catch{}}
    try{const r=await fetch('https://r.jina.ai/'+u,{headers:{'X-Return-Format':'html'}});if(r.ok){const t=page(await r.text());if(t)return t}}catch{}
    return page((await(await cors()).get(u,{rss:false})).xml)};
  const xml=async u=>{const t=await txt(u);const d=new DOMParser().parseFromString(t,'text/xml');if(d.querySelector('parsererror'))throw new Error('xml');return d};
  let RU=null;const relayUrl=()=>RU||(RU=(async()=>{let R=g('toplanti:relay',null);if(!R?.url){try{const j=await(await fetch(new URL('../../tools/push-relay/relay.json',location.href),{cache:'no-store'})).json();R={url:/^https:\/\//.test(j.url||'')?j.url.replace(/\/+$/,''):''}}catch{R={url:''}}}return R.url||''})());
  async function relay(fn,id,app){const R={url:await relayUrl()};
    if(!R.url)return null;try{const r=await fetch(`${R.url}/steam?fn=${fn}&id=${id}${app?'&app='+app:''}`);if(!r.ok)return null;const j=await r.json();return j&&!j.none&&!j.err?j:null}catch{return null}}
  const tx=(d,s)=>d.querySelector(s)?.textContent?.trim()||'';
  /* kullanıcı adı / bağlantı → steamID64 */
  async function resolve(v){v=String(v||'').trim();let m=/(?:profiles\/)?(\d{17})\/?$/.exec(v);if(m)return m[1];
    m=/steamcommunity\.com\/id\/([\w-]{2,32})/i.exec(v);const vn=m?m[1]:/^[\w-]{2,32}$/.test(v)?v:'';if(!vn)throw new Error('biçim');
    const d=await xml(SC+'id/'+encodeURIComponent(vn)+'/?xml=1');const id=tx(d,'steamID64');if(!/^\d{17}$/.test(id))throw new Error(tx(d,'error')||'bulunamadı');return id}
  async function load(id,force){const c0=cg(id,'prof');if(!force&&c0&&c0.id===id&&Date.now()-c0.at<30*60e3)return c0;
    const pr={id,at:Date.now(),games:[],via:''};
    const [sum,lv,bd,og]=await Promise.all(['sum','level','badges','games'].map(f=>relay(f,id)));
    if(sum?.response?.players?.[0]){const x=sum.response.players[0];Object.assign(pr,{via:'api',name:x.personaname,av:x.avatarfull,st:['Çevrimdışı','Çevrimiçi','Meşgul','Uzakta','Uyuyor','Takas arıyor','Oyun arıyor'][x.personastate|0]||'',game:x.gameextrainfo||'',since:x.timecreated?new Date(x.timecreated*1000).toLocaleDateString('tr',{year:'numeric',month:'long'}):'',url:x.profileurl,priv:x.communityvisibilitystate!==3});
      pr.level=lv?.response?.player_level??null;pr.badges=bd?.response?.badges?.length??null;pr.xp=bd?.response?.player_xp??null;
      const L=og?.response?.games||[];pr.ngames=og?.response?.game_count??null;pr.games=L.sort((a,b)=>b.playtime_forever-a.playtime_forever).slice(0,12).map(x=>({app:String(x.appid),n:x.name,h:Math.round(x.playtime_forever/6)/10,h2:Math.round((x.playtime_2weeks||0)/6)/10,img:`https://cdn.cloudflare.steamstatic.com/steam/apps/${x.appid}/capsule_184x69.jpg`}))}
    else{const d=await xml(SC+'profiles/'+id+'/?xml=1');if(tx(d,'error'))throw new Error(tx(d,'error'));
      Object.assign(pr,{via:'xml',name:tx(d,'steamID'),av:tx(d,'avatarFull'),st:{online:'Çevrimiçi','in-game':'Oyunda',offline:'Çevrimdışı'}[tx(d,'onlineState')]||tx(d,'onlineState'),game:tx(d,'inGameInfo gameName'),since:tx(d,'memberSince'),url:SC+'profiles/'+id,priv:tx(d,'privacyState')!=='public'});
      pr.games=[...d.querySelectorAll('mostPlayedGames mostPlayedGame')].map(x=>{const lk=tx(x,'gameLink'),app=(/\/app\/(\d+)/.exec(lk)||[])[1]||'';return{app,n:tx(x,'gameName'),h:+tx(x,'hoursOnRecord').replace(',','')||0,h2:+tx(x,'hoursPlayed')||0,img:tx(x,'gameLogo')||tx(x,'gameIcon'),sn:tx(x,'statsName')}});
      try{const h=await txt(SC+'profiles/'+id+'/');const doc=new DOMParser().parseFromString(h,'text/html');const n=t=>+(String(t||'').replace(/\D/g,''))||null;
        pr.level=n(doc.querySelector('.friendPlayerLevelNum')?.textContent);
        for(const a of doc.querySelectorAll('.profile_count_link')){const hr=a.querySelector('a')?.getAttribute('href')||'',v=n(a.querySelector('.profile_count_link_total')?.textContent);if(/\/badges\/?$/.test(hr))pr.badges=v;else if(/\/games\/?/.test(hr))pr.ngames=v}
        /* XML'deki mostPlayedGames artık boş geliyor → profil sayfasındaki son oynananlar + favori oyun vitrini */
        if(!pr.games.length){const hrs=t=>+(String(t||'').replace(/,/g,'').match(/[\d.]+/)||[0])[0]||0,seen=new Set();
          for(const g of doc.querySelectorAll('.recent_game')){const a=g.querySelector('.game_name a'),app=(/\/app\/(\d+)/.exec(a?.getAttribute('href')||'')||[])[1]||'';if(!a||seen.has(app))continue;seen.add(app);
            pr.games.push({app,n:a.textContent.trim(),h:hrs(g.querySelector('.game_info_details')?.textContent),h2:0,img:g.querySelector('.game_capsule')?.getAttribute('src')||''})}
          const fv=doc.querySelector('.favoritegame_showcase_game'),fa=fv?.querySelector('.showcase_item_detail_title a'),fapp=(/\/app\/(\d+)/.exec(fa?.getAttribute('href')||'')||[])[1]||'';
          if(fa&&!seen.has(fapp)){const st=[...(fv.closest('.favoritegame_showcase')||fv).querySelectorAll('.showcase_stat')].find(x=>/hour|saat/i.test(x.textContent));
            pr.games.push({app:fapp,n:fa.textContent.trim(),h:hrs(st?.querySelector('.value')?.textContent),h2:0,img:fv.querySelector('.game_capsule')?.getAttribute('src')||''})}}}catch{}}
    cp(id,'prof',pr);return pr}
  async function ach(id,app,force){const k='a'+app,c0=cg(id,k);if(!force&&c0&&Date.now()-c0.at<30*60e3)return c0;let r=null;
    const j=await relay('ach',id,app);
    if(j?.playerstats?.achievements)r={at:Date.now(),l:j.playerstats.achievements.map(a=>({n:a.name||a.apiname,d:a.description||'',ok:a.achieved===1,t:a.unlocktime||0,ic:''}))};
    else for(const u of[`${SC}profiles/${id}/stats/${app}/achievements/?xml=1&l=turkish`,`${SC}profiles/${id}/stats/${app}/?xml=1&tab=achievements&l=turkish`]){try{const d=await xml(u);const L=[...d.querySelectorAll('achievements achievement')];if(!L.length)continue;
      r={at:Date.now(),l:L.map(a=>({n:tx(a,'name'),d:tx(a,'description'),ok:a.getAttribute('closed')==='1',t:+tx(a,'unlockTimestamp')||0,ic:tx(a,a.getAttribute('closed')==='1'?'iconClosed':'iconOpen')}))};break}catch{}}
    if(!r)try{r=ssrAch(await txt(`${SC}profiles/${id}/stats/${app}/achievements/`),app)}catch{}
    if(!r)throw new Error('yok');cp(id,k,r);return r}
  /* Steam'in yeni başarım sayfası (2026): XML yerine <script id="valve-ssr-data"> içinde React Query verisi — şema (schema_v2) + oyuncunun açtıkları (user_achievements) */
  function ssrAch(h,app){const m=/<script[^>]*id="valve-ssr-data"[^>]*>([\s\S]*?)<\/script>/.exec(h||'');if(!m)return null;
    const Q=JSON.parse(JSON.parse(m[1]).renderContext.queryData).queries||[],q=k=>Q.find(x=>Array.isArray(x.queryKey)&&x.queryKey.includes(k))?.state?.data;
    const sc=q('schema_v2'),ua=q('user_achievements')?.achievements||{};if(!sc?.groups)return null;
    const I='https://shared.fastly.steamstatic.com/community_assets/images/apps/'+app+'/';
    const l=sc.groups.flatMap(g=>g.achievements||[]).filter(a=>!a.archived).map(a=>{const u=ua[a.internal_key]||{};const ok=!!u.unlocked;
      return{n:String(a.name||a.api_name||''),d:String(a.description||''),ok,t:u.unlock_time>1?u.unlock_time:0,ic:(ok?a.icon_achieved:a.icon_unachieved)?I+(ok?a.icon_achieved:a.icon_unachieved):''}});
    return l.length?{at:Date.now(),l}:null}
  /* ── arayüz ── */
  let B=null;const h=x=>x==null?'—':x;
  const fmtH=x=>x>=1?`${String(x).replace('.',',')} sa`:x>0?`${Math.round(x*60)} dk`:'—';
  function shell(){if(!B)return;const a=acc();if(!a){B.innerHTML=`<div class="stm"><div class="stm-hero"><span class="stm-lg" aria-hidden="true">${logo}</span><h3>Steam hesabını bağla</h3>
      <p>Profilin, seviyen, rozetlerin, en çok oynadığın oyunlar, oyun saatlerin ve her oyundaki başarımların burada görünür.</p>
      <button type="button" class="btn pri stm-go" data-stm="openid">${logo} Steam ile giriş yap</button></div>
      <p class="hint stm-or">ya da profil bağlantını / kullanıcı adını yaz</p><form class="stm-f"><input class="in" maxlength="120" placeholder="steamcommunity.com/id/kullaniciadi" aria-label="Steam profil bağlantısı ya da kullanıcı adı" autocomplete="off" spellcheck="false"><button class="btn sec">Bağla</button></form><p class="stm-err" role="alert"></p>
      <p class="hint">Şifren uygulamaya hiç gelmez: giriş Steam’in kendi sayfasında olur, buraya yalnızca Steam kimlik numaran döner. Bilgilerin görünmesi için Steam’de <b>Profil › Profili düzenle › Gizlilik ayarları</b>’nda “Profilim” ve “Oyun ayrıntıları” <b>Herkese açık</b> olmalı. Bağlantı sadece bu cihazda tutulur.</p></div>`;return}
    B.innerHTML=`<div class="stm"><div class="stm-load">Steam’den bilgiler alınıyor…</div></div>`;load(a.id).then(pr=>paint(pr),e=>err(e))}
  function err(e,box=B,mine=true,id=acc()?.id){if(!box)return;const priv=/private|gizli/i.test(String(e?.message));box.innerHTML=`<div class="stm" data-id="${esc(id)}"><div class="stm-hero"><span class="stm-lg" aria-hidden="true">${logo}</span><h3>${priv?(mine?'Profilin gizli':'Steam profili gizli'):'Steam’e ulaşılamadı'}</h3>
      <p>${priv?(mine?'Steam’de Profil › Profili düzenle › Gizlilik ayarları’nda “Profilim” ve “Oyun ayrıntıları”nı Herkese açık yap, sonra Yenile.':'Bu kişinin Steam profili herkese açık değil — oyunları ve başarımları görünmüyor.'):'İnternetini kontrol et ya da biraz sonra Yenile’ye bas. (Steam bazen aracı servisleri kısa süre engelliyor.)'}</p>
      <div class="stm-acts"><button type="button" class="btn pri" data-stm="ref">Yenile</button>${mine?'<button type="button" class="btn sec" data-stm="un">Bağlantıyı kaldır</button>':''}</div></div></div>`}
  function paint(pr,box=B,mine=true){if(!box)return;const G=pr.games||[];
    box.innerHTML=`<div class="stm" data-id="${esc(pr.id)}"><div class="stm-pf"><img class="stm-av" src="${esc(pr.av)}" alt="" referrerpolicy="no-referrer" onerror="this.style.visibility='hidden'"><div class="stm-pt"><b>${esc(pr.name||'Steam')}</b><small>${esc(pr.game?'🎮 '+pr.game:pr.st||'')}${pr.since?' · '+esc(pr.since)+'’den beri':''}</small></div>
        <a class="sb-ib stm-ext" href="${esc(pr.url||SC+'profiles/'+pr.id)}" target="_blank" rel="noopener noreferrer" aria-label="Steam’de aç" data-tip="Steam’de aç">↗</a></div>
      ${pr.priv?`<p class="stm-warn">${mine?'Profilin herkese açık değil — oyunlar ve başarımlar görünmeyebilir. Steam › Gizlilik ayarları › Herkese açık.':'Bu profil herkese açık değil — oyunlar ve başarımlar görünmeyebilir.'}</p>`:''}
      <div class="stm-k"><div><small>Seviye</small><b>${h(pr.level)}</b></div><div><small>Rozet</small><b>${h(pr.badges)}</b></div><div><small>Oyun</small><b>${h(pr.ngames)}</b></div>${pr.xp!=null?`<div><small>XP</small><b>${pr.xp.toLocaleString('tr')}</b></div>`:''}</div>
      <h3 class="stm-h">${mine?'En çok oynadıkların':'En çok oynadıkları'}${pr.via==='api'?'':' (son oynananlar)'}</h3>
      ${G.length?`<div class="stm-gl">${G.map(x=>`<div class="stm-g" data-app="${esc(x.app)}"><div class="stm-gr">${x.img?`<img src="${esc(x.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.visibility='hidden'">`:'<i></i>'}<div class="stm-gt"><b>${esc(x.n)}</b><small>${fmtH(x.h)} toplam${x.h2?` · son 2 haftada ${fmtH(x.h2)}`:''}</small></div>${x.app?`<button type="button" class="btn sm sec" data-stm="ach" data-app="${esc(x.app)}">Başarımlar</button>`:''}</div><div class="stm-al" hidden></div></div>`).join('')}</div>`
        :`<p class="hint">${mine?'Oyun bilgisi görünmüyor. Son iki haftada oynamadıysan ya da “Oyun ayrıntıları” gizliyse liste boş kalır.':'Oyun bilgisi görünmüyor — son zamanlarda oynamamış ya da oyun ayrıntıları gizli.'}</p>`}
      ${mine?`<label class="stm-sh"><input type="checkbox" data-stm="share"${share()?' checked':''}><span><b>Arkadaşlarım görsün</b><small>Profil kartında “Steam profili” düğmesi çıkar; oyunlarına ve başarımlarına bakabilirler.</small></span></label>`:''}
      <div class="stm-acts"><button type="button" class="btn sec" data-stm="ref">Yenile</button>${mine?'<button type="button" class="lnk" data-stm="un">Bağlantıyı kaldır</button>':''}</div>
      ${mine?`<p class="hint stm-n">${pr.via==='api'?'Bilgiler Steam Web API’den.':'Bilgiler Steam’in herkese açık profilinden. Tüm oyun listesi ve tam başarım listesi için aktarıcıya Steam API anahtarı eklenebilir (tools/push-relay).'} Steam “ödüller” (puan dükkânı) bilgisini dışarı vermiyor; seviye, rozet ve başarımlar gösteriliyor.</p>`:''}</div>`}
  async function achShow(btn){const g=btn.closest('.stm-g'),box=g.querySelector('.stm-al'),app=btn.dataset.app,id=btn.closest('.stm')?.dataset.id||acc()?.id;if(!box.hidden&&box.dataset.ok){box.hidden=true;btn.textContent='Başarımlar';return}
    box.hidden=false;box.innerHTML='<p class="hint">Başarımlar yükleniyor…</p>';btn.textContent='Gizle';
    try{const r=await ach(id,app);const L=[...r.l].sort((a,b)=>(b.ok-a.ok)||(b.t-a.t)),n=L.filter(x=>x.ok).length,pc=L.length?Math.round(n*100/L.length):0;box.dataset.ok=1;
      box.innerHTML=`<div class="stm-ap"><b>${n} / ${L.length}</b><span>başarım · %${pc}</span><i style="--p:${pc}%"></i></div><ul class="stm-a">${L.map(x=>`<li class="${x.ok?'ok':''}">${x.ic?`<img src="${esc(x.ic)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.visibility='hidden'">`:`<span class="stm-ai" aria-hidden="true">${x.ok?'🏆':'🔒'}</span>`}<div><b>${esc(x.n)}</b>${x.d?`<small>${esc(x.d)}</small>`:''}${x.ok&&x.t?`<time>${new Date(x.t*1000).toLocaleDateString('tr',{day:'numeric',month:'short',year:'numeric'})}</time>`:''}</div></li>`).join('')}</ul>`}
    catch{box.dataset.ok='';box.innerHTML='<p class="hint">Bu oyunun başarımları alınamadı — oyunda başarım yoksa ya da “Oyun ayrıntıları” gizliyse görünmez.</p>'}}
  /* arkadaşın Steam'i: profil kartındaki “Steam profili” → pencere (sadece okuma: yenile + başarımlar) */
  function show(id,name){if(!/^\d{17}$/.test(id||''))return;document.querySelector('.stm-bg')?.remove();
    const bg=document.createElement('div');bg.className='sh-bg stm-bg';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label',(name||'')+' Steam profili');
    bg.innerHTML=`<div class="sh stm-sh0"><div class="sh-h"><h2>${logo} ${esc(name?name+' · Steam':'Steam')}</h2><button type="button" class="sd-x" data-stm="x" aria-label="Kapat"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div><div class="sh-b"><div class="stm"><div class="stm-load">Steam’den bilgiler alınıyor…</div></div></div></div>`;
    document.body.append(bg);const box=$('.sh-b',bg),mine=own(id),run=f=>load(id,f).then(pr=>paint(pr,box,mine),e=>err(e,box,mine,id));run();
    const close=()=>{document.removeEventListener('keydown',kd,true);bg.remove()},kd=e=>{if(e.key==='Escape'){e.stopPropagation();close()}};document.addEventListener('keydown',kd,true);
    bg.addEventListener('click',e=>{if(e.target===bg)return close();const x=e.target.closest('[data-stm]');if(!x)return;const a=x.dataset.stm;
      if(a==='x')close();else if(a==='ach')achShow(x);else if(a==='ref'){box.innerHTML='<div class="stm"><div class="stm-load">Yenileniyor…</div></div>';run(true)}
      else if(a==='un'){close();location.hash='ayarlar/stm'}});
    bg.addEventListener('change',e=>{if(e.target.matches('[data-stm=share]')){p('toplanti:steamshare',e.target.checked);sync(true);T(e.target.checked?'Arkadaşların Steam profiline bakabilir':'Steam profilin artık arkadaşlarına görünmüyor')}});
    setTimeout(()=>$('.sd-x',bg)?.focus(),50)}
  const logo='<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-9.96 9.04l5.35 2.21a2.83 2.83 0 0 1 1.6-.49h.16l2.38-3.45v-.05a3.77 3.77 0 1 1 3.77 3.77h-.09l-3.39 2.42v.13a2.83 2.83 0 0 1-5.6.58L2.4 14.6A10 10 0 1 0 12 2zm-4.28 15.17-1.23-.51a2.13 2.13 0 1 0 1.16-2.9l1.27.53a1.57 1.57 0 1 1-1.2 2.88zm9.82-7.88a2.51 2.51 0 1 0-2.51 2.51 2.51 2.51 0 0 0 2.51-2.51zm-4.39 0a1.89 1.89 0 1 1 1.88 1.88 1.88 1.88 0 0 1-1.88-1.88z"/></svg>';
  function settings(b){B=b;shell();if(b._stm)return;b._stm=1;
    b.addEventListener('submit',async e=>{const f=e.target.closest('.stm-f');if(!f)return;e.preventDefault();const i=$('input',f),er=$('.stm-err',b),btn=$('button',f);if(!i.value.trim())return;
      btn.disabled=true;btn.textContent='Aranıyor…';er.textContent='';
      try{const id=await resolve(i.value);p('toplanti:steam',{id,at:Date.now()});p('toplanti:steamc',{});T('🎮 Steam hesabın bağlandı');shell();sync(true)}
      catch(x){btn.disabled=false;btn.textContent='Bağla';er.textContent=x.message==='biçim'?'Bunu tanıyamadım — profil bağlantını (steamcommunity.com/id/… ya da /profiles/…) yapıştır.':'Bu kullanıcı bulunamadı ya da Steam’e ulaşılamadı. Bağlantıyı kontrol et.'}});
    b.addEventListener('click',e=>{const x=e.target.closest('[data-stm]');if(!x||!b.contains(x))return;const a=x.dataset.stm;
      if(a==='openid')openid();else if(a==='un'){if(confirm('Steam bağlantısı kaldırılsın mı?')){p('toplanti:steam',null);p('toplanti:steamc',null);shell();sync(true)}}
      else if(a==='ref'){const ac=acc();if(!ac)return shell();B.innerHTML='<div class="stm"><div class="stm-load">Yenileniyor…</div></div>';load(ac.id,true).then(pr=>paint(pr),e=>err(e))}
      else if(a==='ach')achShow(x)});
    b.addEventListener('change',e=>{if(e.target.matches('[data-stm=share]')){p('toplanti:steamshare',e.target.checked);sync(true);T(e.target.checked?'Arkadaşların Steam profiline bakabilir':'Steam profilin artık arkadaşlarına görünmüyor')}})}
  /* web'de oyun durumu (2026-12-16, kullanıcı: “web'den kullanan exe kullananla birebir aynı özelliklere sahip olsun, hiçbir şey indirmek gerekmesin”):
     exe/Jarvis yoksa bağlı Steam profilinin ŞU ANKİ oyunu (önbelleksiz). null = öğrenilemedi (durumu silme), '' = oynamıyor. */
  async function playing(id){id=id||acc()?.id;if(!id)return null;
    try{const s=await relay('sum',id);const x=s?.response?.players?.[0];if(x)return String(x.gameextrainfo||'')}catch{}
    try{const d=await xml(SC+'profiles/'+id+'/?xml=1');if(tx(d,'error'))return null;return tx(d,'onlineState')==='in-game'?tx(d,'inGameInfo gameName'):''}catch{return null}}
  return{settings,show,sync,get id(){return acc()?.id||''},get linked(){return!!acc()},openid,playing}})();
window.Steam=Steam;
