/* Yemek — sevdiğin tatlılar ve yemekler (Workspace · Library'nin yanında üçüncü bölüm, #food).
   Örnek alınanlar: Paprika (bağlantıdan tarif çekme, porsiyon ölçekleme), Mela (sade Apple tasarımı, adım adım pişirme modu),
   NYT Cooking (büyük fotoğraflı kartlar, kaydet/denedim, kendi notun), Samsung Food (kategori ve koleksiyon).
   Tarif: Y_… {title,cat,img,time(dk),serves,ingredients[],steps[],tags[],fav,rating 0–5,tried,note,src,created,updated}
   Depo: yerel yemek:v1 · girişliyken Firestore hub/food/items (canlı). Fotoğraf 900px JPEG dataURL (belgeye sığar).
   Rotalar: #food · #food/c/<kategori> · #food/r/<id>. Bağlantıdan içe aktarma: sayfadaki schema.org Recipe (JSON-LD) → malzeme, adım, süre, porsiyon, foto;
   okunamazsa Library.meta ile başlık + foto. Pişirme modu: tam ekran, büyük yazı, adım adım (← →), ekran kararmasın (Wake Lock).
   Notlar global'lerine (esc, toast, go, IC, CLOUD…) sadece çalışırken dokunur.
   Tek arayüz (kullanıcı kararı): tarifler ve hazır lezzetler (cips, çikolata, içecek… kind 'urun') AYNI tarif kartlarında, AYNI listede.
   Üstte gruplar GROUPS: Tümü · Yemek · İçecek · Tatlı · Atıştırmalık (#food/g/<grup>); grup içinde alt kategori çipleri.
   Ekle penceresinde bağlantı/ürün alanı: adres → tarif içe aktarma; ad → Open Food Facts'te ürün ara (fotoğraf, marka, kalori).
   Hazır tarifler: foodseed.js FOOD_SEED → “Hazır tarifler” rafı, tek dokunuşla eklenir; fotoğraf Türkçe Vikipedi (yk:wimg).
   Medya kalitesi (2026-11-28): puan 10 üzerinden (rating, r10; eski 5 yıldız ×2) + “yine yaparım/almam” (like) + favori — rateHTML (Medya'nın .rt görünümü),
   yaptım sayacı made/lastMade, zorluk diff; ana sayfa vitrin (hero) + raflar (shelf), kapakta puan/süre/Nutri rozetleri, kapaksızda başlıklı renkli kapak (ph);
   kartta hızlı puan (★ hapı, sağ tık, basılı tut → ratePop). Kapak bulma: coverCands (Vikipedi tr/en, Commons, TheMealDB/TheCocktailDB, Open Food Facts),
   arka planda coverFix (yk:cfix 7 gün), elle seçme coverPick (.yk-bg .yk-cvp). */
const Food=(()=>{
  const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
  const off=()=>document.documentElement.dataset.motion==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const A=(el,kf,o)=>(!el||off())?{finished:Promise.resolve()}:el.animate(kf,o);
  const lg=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},ls=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
  const CATS=[['tatli','Tatlılar','🍰'],['ana','Ana yemek','🍲'],['corba','Çorba','🥣'],['kahvalti','Kahvaltı','🍳'],['salata','Salata','🥗'],['atistirmalik','Atıştırmalık','🥨'],['hamur','Hamur işi','🥐'],['disari','Dışarıda / fast food','🍔'],['icecek','İçecek','🥤']];
  const catOf=k=>CATS.find(c=>c[0]===k)||['diger','Diğer','🍽'];
  /* ana gruplar (üstteki sekmeler) → içindeki kategoriler */
  const GROUPS=[['yemek','Yemek','🍲',['ana','corba','kahvalti','salata','hamur','disari']],['icecek','İçecek','🥤',['icecek']],['tatli','Tatlı','🍰',['tatli']],['atistirmalik','Atıştırmalık','🥨',['atistirmalik']]];
  const grpOf=c=>(GROUPS.find(g=>g[3].includes(c))||GROUPS[0])[0];
  /* eski “lezzet” kayıtlarının kategorisi (pcat) → tarif kategorisi */
  const PMAP={cips:'atistirmalik',cikolata:'tatli',biskuvi:'tatli',dondurma:'tatli',icecek:'icecek',kahvalti:'kahvalti',fastfood:'disari',diger:'atistirmalik'};
  const isP=x=>x.kind==='urun';
  /* evde yapılan yemekler (tarif sorulur) · diğerleri (atıştırmalık, içecek, dışarıda) hazır alınır: marka/nereden/fiyat sorulur */
  const COOK=['ana','corba','kahvalti','salata','hamur','tatli'];
  const bought=x=>isP(x)||(!COOK.includes(x.cat)&&!x.ingredients.length&&!x.steps.length);
  const items=new Map();let mode='local',col=null,unsub=null,st={cat:'',q:'',filter:''};
  const nid=()=>'Y_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  const norm=o=>({id:o.id||nid(),title:String(o.title||'').slice(0,140),cat:(o.kind==='urun'&&o.pcat&&!o.catSet?PMAP[o.pcat]:o.cat)||'tatli',catSet:!!(o.catSet||o.kind==='urun'),img:o.img||'',time:+o.time||0,serves:+o.serves||0,
    ingredients:(o.ingredients||[]).map(String).filter(x=>x.trim()).slice(0,80),steps:(o.steps||[]).map(String).filter(x=>x.trim()).slice(0,60),tags:(o.tags||[]).slice(0,12),
    fav:!!o.fav,rating:o.r10?Math.max(0,Math.min(10,Math.round(+o.rating||0))):+o.rating?Math.min(10,Math.round(+o.rating*2)):Math.max(0,Math.min(10,Math.round(+o.score||0))),r10:true,like:+o.like===1||+o.like===-1?+o.like:0,
    made:+o.made||(o.tried||o.status==='done'?1:0),lastMade:+o.lastMade||0,diff:['kolay','orta','zor'].includes(o.diff)?o.diff:'',imgAuto:!!o.imgAuto,tried:o.tried!=null?!!o.tried||+o.made>0:o.status==='done',note:String(o.note||'').slice(0,4000),src:o.src||'',created:o.created||Date.now(),updated:o.updated||Date.now(),
    kind:o.kind==='urun'?'urun':'',seed:o.seed||'',brand:String(o.brand||'').slice(0,60),pcat:o.pcat||'',status:o.status==='done'?'done':'todo',score:Math.max(0,Math.min(10,+o.score||0)),
    code:String(o.code||''),kcal:+o.kcal||0,nutri:String(o.nutri||'').slice(0,1),where:String(o.where||'').slice(0,80),price:String(o.price||'').slice(0,20),own:!!o.own});
  const saveLocal=()=>ls('yemek:v1',[...items.values()]);
  function put(it){it.updated=Date.now();items.set(it.id,it);if(mode==='local')saveLocal();else col.doc(it.id).set(it).catch(e=>toast('Tarif kaydedilemedi: '+(e.code||e.message)))}
  function del(id){const it=items.get(id);items.delete(id);if(mode==='local')saveLocal();else col.doc(id).delete().catch(()=>{});return it}
  function startLocal(){mode='local';for(const o of lg('yemek:v1',[]))items.set(o.id,norm(o))}
  function startCloud(fs){mode='cloud';col=fs.collection('hub').doc('food').collection('items');
    // önce bu cihazda girişsiz eklenenleri buluta taşı
    const loc=lg('yemek:v1',[]);if(loc.length){loc.forEach(o=>col.doc(o.id).set(norm(o)).catch(()=>{}));ls('yemek:v1',[])}
    return new Promise(ok=>{let first=true;unsub=col.onSnapshot(s=>{s.docChanges().forEach(c=>{if(c.type==='removed')items.delete(c.doc.id);else items.set(c.doc.id,norm(c.doc.data()))});
      if(first){first=false;ok()}else if(view==='food')repaint()},()=>ok())})}
  const all=()=>[...items.values()].sort((a,b)=>(b.fav-a.fav)||b.updated-a.updated);
  const gtabs=()=>`<nav class="yk-tabs" aria-label="Gruplar"><a href="#food" class="${st.grp?'':'on'}"${st.grp?'':' aria-current="page"'}>Tümü</a>${GROUPS.map(g=>`<a href="#food/g/${g[0]}" class="${st.grp===g[0]?'on':''}"${st.grp===g[0]?' aria-current="page"':''}>${g[2]} ${g[1]}</a>`).join('')}</nav>`;
  const nrm=s=>String(s||'').toLocaleLowerCase('tr').normalize('NFKD').replace(/[̀-ͯ]/g,'').replace(/ı/g,'i');
  const match=(it,q)=>{const t=nrm([it.title,it.brand,catOf(it.cat)[1],...it.ingredients,...it.tags,it.note].join(' '));return nrm(q).split(/\s+/).filter(Boolean).every(w=>t.includes(w))};
  const fmtT=m=>!m?'':m<60?m+' dk':Math.floor(m/60)+' sa'+(m%60?' '+m%60+' dk':'');
  /* ── değerlendirme (Medya ile aynı dil): 10 üzerinden puan + yine yaparım/almam + favori ── */
  const RW=['','Berbat','Kötü','Zayıf','Vasat','İdare eder','Fena değil','İyi','Çok iyi','Harika','Efsane'];
  const SV={up:'<svg class="li" viewBox="0 0 16 16"><path d="M5 7l3-5c1 0 1.6.8 1.4 1.8L9 6h3.6c.9 0 1.5.8 1.3 1.7l-1 4.6c-.2.8-.8 1.2-1.6 1.2H5zM2 7h3v6.5H2z"/></svg>',
    down:'<svg class="li" viewBox="0 0 16 16"><path d="M11 9l-3 5c-1 0-1.6-.8-1.4-1.8L7 10H3.4c-.9 0-1.5-.8-1.3-1.7l1-4.6c.2-.8.8-1.2 1.6-1.2H11zM14 9h-3V2.5h3z"/></svg>',
    heart:'<svg class="li" viewBox="0 0 16 16"><path d="M8 13.5S2 10 2 5.8C2 4 3.4 2.6 5.1 2.6c1.2 0 2.2.6 2.9 1.6.7-1 1.7-1.6 2.9-1.6 1.7 0 3.1 1.4 3.1 3.2C14 10 8 13.5 8 13.5z"/></svg>',
    star:'<svg class="li" viewBox="0 0 16 16"><path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z"/></svg>'};
  const likeW=it=>bought(it)?[[1,'Yine alırım',SV.up],[-1,'Bir daha almam',SV.down],[0,'Kararsızım','']]:[[1,'Yine yaparım',SV.up],[-1,'Bir daha yapmam',SV.down],[0,'Kararsızım','']];
  function rateHTML(it){const v=it.rating;
    return`<div class="rt yk-rt" data-yrid="${it.id}"><div class="rt-l" role="radiogroup" aria-label="Bir daha?">${likeW(it).map(([k,n,ic])=>`<button type="button" role="radio" data-ylike="${k}" aria-checked="${it.like===k}" class="${it.like===k?'on':''}">${ic}${n}</button>`).join('')}</div>
      <div class="rt-n" role="radiogroup" aria-label="Puanım (10 üzerinden)">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<button type="button" role="radio" data-ynum="${n}" aria-checked="${v===n}" class="${n<=v?'in':''}${v===n?' on':''}" aria-label="${n} puan — ${RW[n]}">${n}</button>`).join('')}<b>${v?`${v}<small>/10 · ${RW[v]}</small>`:'<small>Puan vermedin</small>'}</b></div>
      <button type="button" class="rt-f${it.fav?' on':''}" data-yfav aria-pressed="${it.fav}">${SV.heart}${it.fav?'Favorilerimde':'Favorilere ekle'}</button></div>`}
  /* kapaksız: başlıklı, renkli kapak (Medya'nın başlık kartı gibi) */
  const hue=t=>{let h=0;for(const ch of String(t))h=(h*31+ch.charCodeAt(0))%360;return h};
  const ph=it=>`<div class="yk-ph" aria-hidden="true" style="--h:${hue(it.title||it.cat)}"><i>${catOf(it.cat)[2]}</i><span>${esc(it.title||'')}</span></div>`;
  const ago=t=>{if(!t)return'';const d=Math.floor((Date.now()-t)/864e5);return d<1?'bugün':d<2?'dün':d<30?d+' gün önce':d<365?Math.floor(d/30)+' ay önce':Math.floor(d/365)+' yıl önce'};
  const imgTag=(u,lazy=true)=>u?`<img src="${esc(u)}" alt="" ${lazy?'loading="lazy" ':''}referrerpolicy="no-referrer" onerror="this.remove()">`:'';

  /* ── liste ── */
  function card(it){const P=isP(it);
    return `<article class="yk-c" data-fid="${it.id}"><button class="yk-o" data-fopen="${it.id}" aria-label="${esc(it.title)}${it.rating?`, puanın ${it.rating}`:''}"><div class="yk-im${P&&!it.own?' pk':''}">${ph(it)}${imgTag(it.img)}
      ${it.rating?`<i class="yk-sc" aria-hidden="true">${SV.star}${it.rating}</i>`:''}${it.fav?`<i class="yk-fv" aria-hidden="true">${SV.heart}</i>`:''}
      ${P&&it.nutri?`<i class="yk-bd yk-ns n-${it.nutri}" aria-hidden="true">${it.nutri.toUpperCase()}</i>`:it.time?`<i class="yk-bd" aria-hidden="true">⏱ ${fmtT(it.time)}</i>`:''}${it.like===1?`<i class="yk-lk" aria-hidden="true">${SV.up}</i>`:''}</div>
      <b>${esc(it.title||'Adsız tarif')}</b><small>${[P&&it.brand?it.brand:catOf(it.cat)[1],it.made>1?it.made+' kez':it.tried?(P?'denedim':'yaptım'):(P?'denenecek':'yapılacak')].filter(Boolean).join(' · ')}</small></button>
      <button class="yk-rp" data-frp="${it.id}" aria-label="${esc(it.title)} — puanla" title="Puanla">${SV.star}<span>${it.rating?it.rating:'Puanla'}</span></button></article>`}
  const SORTS=[['','Önerilen'],['rate','Puanım'],['new','Yeni eklenen'],['made','En çok yapılan'],['az','Ada göre'],['time','Süreye göre']];
  st.sort=lg('yk:sort','');
  function sorted(L){const k=st.sort;if(k==='rate')return L.sort((a,b)=>b.rating-a.rating||b.fav-a.fav);if(k==='new')return L.sort((a,b)=>b.created-a.created);if(k==='made')return L.sort((a,b)=>b.made-a.made||b.lastMade-a.lastMade);
    if(k==='az')return L.sort((a,b)=>a.title.localeCompare(b.title,'tr'));if(k==='time')return L.sort((a,b)=>(a.time||1e4)-(b.time||1e4));return L}
  /* ana sayfa: vitrin + raflar (sadece Tümü, süzgeçsiz, aramasız) */
  const homeMode=()=>!st.grp&&!st.cat&&!st.filter&&!st.q&&all().length>=6;
  function featured(){const day=new Date().toDateString(),h=t=>{let x=0;for(const c of t+day)x=(x*33+c.charCodeAt(0))%997;return x};
    return all().filter(x=>x.img&&!(isP(x)&&!x.own)).sort((a,b)=>(b.fav*3+b.rating+(b.made?1:0)+h(b.id)/250)-(a.fav*3+a.rating+(a.made?1:0)+h(a.id)/250)).slice(0,5)}
  function hero(L){if(!L.length)return'';
    return`<section class="yk-hr" aria-roledescription="carousel" aria-label="Öne çıkanlar">${L.map((it,i)=>`<div class="yk-hs${i?'':' on'}" data-i="${i}" aria-hidden="${!!i}">${imgTag(it.img,i>0)}<div class="yk-hgr"></div>
      <div class="yk-hc"><span class="yk-hk">${it.fav?'Favorilerinden':it.rating>=8?'En sevdiklerinden':it.tried?(isP(it)?'Denediklerinden':'Yaptıklarından'):'Denemek istediklerinden'}</span><h2>${esc(it.title)}</h2>
        <p>${[catOf(it.cat)[2]+' '+catOf(it.cat)[1],fmtT(it.time),it.rating?`★ ${it.rating} · ${RW[it.rating]}`:'',it.made?it.made+' kez yaptın':''].filter(Boolean).join(' · ')}</p>
        <div class="yk-hb"><button class="yk-b pri" data-fopen="${it.id}">Tarife git</button>${it.steps.length?`<button class="yk-b gl" data-fcook="${it.id}">Pişirme modu</button>`:''}</div></div></div>`).join('')}
      ${L.length>1?`<div class="yk-hd" role="tablist">${L.map((it,i)=>`<button role="tab" data-fhd="${i}" class="${i?'':'on'}" aria-label="${esc(it.title)}"><i></i></button>`).join('')}</div>`:''}</section>`}
  function shelf(t,L,href,sub){if(!L.length)return'';return`<section class="yk-sf"><header><h2>${t}</h2>${sub?`<p>${sub}</p>`:''}${href?`<a href="${href}" class="yk-all">Tümünü gör ›</a>`:''}</header>
    <div class="yk-rw"><button class="yk-ar l" data-frow="-1" aria-label="Sola kaydır" tabindex="-1">‹</button><div class="yk-row">${L.slice(0,20).map(card).join('')}</div><button class="yk-ar r" data-frow="1" aria-label="Sağa kaydır" tabindex="-1">›</button></div></section>`}
  function homeHTML(){const A=all(),by=f=>A.filter(f);
    return hero(featured())+shelf('Favorilerin',by(x=>x.fav))+shelf('En sevdiklerin',by(x=>x.rating>=8).sort((a,b)=>b.rating-a.rating),'','10 üzerinden 8 ve üstü verdiklerin')
      +shelf('Puan bekleyenler',by(x=>x.tried&&!x.rating),'','Yaptın ya da denedin ama puan vermedin — kapaktaki ★ ile hemen puanla')
      +shelf('Denenecekler',by(x=>!x.tried).sort((a,b)=>b.created-a.created))
      +GROUPS.map(g=>shelf(g[2]+' '+g[1],by(x=>grpOf(x.cat)===g[0]),'#food/g/'+g[0])).join('')
      +shelf('Son eklenenler',[...A].sort((a,b)=>b.created-a.created))}
  function listHTML(){let L=all();if(st.grp)L=L.filter(x=>grpOf(x.cat)===st.grp);if(st.cat)L=L.filter(x=>x.cat===st.cat);if(st.filter==='fav')L=L.filter(x=>x.fav);if(st.filter==='todo')L=L.filter(x=>!x.tried);if(st.filter==='done')L=L.filter(x=>x.tried);if(st.q)L=L.filter(x=>match(x,st.q));L=sorted(L);
    const A=all(),n=A.length,np=A.filter(isP).length,cnt=k=>A.filter(x=>x.cat===k).length,G=st.grp&&GROUPS.find(g=>g[0]===st.grp),rated=A.filter(x=>x.rating),avg=rated.length?(rated.reduce((a,x)=>a+x.rating,0)/rated.length).toFixed(1).replace('.',','):'';
    const home=homeMode();
    return `<div class="fd${home?' yk-home':''}"><header class="yk-h"><div><h1>Yemek</h1><p>${n?[n-np?`${n-np} tarif`:'',np?`${np} hazır lezzet`:'',avg?`ortalama puanın ${avg}`:''].filter(Boolean).join(' · '):'Sevdiğin yemekler, içecekler, tatlılar, atıştırmalıklar'}</p></div>
      <label class="yk-s"><svg class="li" viewBox="0 0 16 16"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/></svg><input data-fq type="search" placeholder="Ara (ör. çikolata, mercimek)" value="${esc(st.q)}" aria-label="Tariflerde ara"></label>
      <button class="yk-add" data-fnew><svg class="li" viewBox="0 0 16 16"><path d="M8 3v10M3 8h10"/></svg>Ekle</button></header>${gtabs()}
      ${home?homeHTML():`<nav class="yk-cats" aria-label="Süzgeç"><button data-fcat="" class="${!st.cat&&!st.filter?'on':''}">Hepsi</button><button data-ff="fav" class="${st.filter==='fav'?'on':''}">♥ Favoriler</button><button data-ff="todo" class="${st.filter==='todo'?'on':''}">Denenecekler</button><button data-ff="done" class="${st.filter==='done'?'on':''}">Denediklerim</button>
        ${(G?CATS.filter(c=>G[3].includes(c[0])):[]).filter(c=>cnt(c[0])).length>1?CATS.filter(c=>G[3].includes(c[0])&&cnt(c[0])).map(c=>`<button data-fcat="${c[0]}" class="${st.cat===c[0]?'on':''}">${c[2]} ${c[1]}</button>`).join(''):''}
        ${n>1?`<label class="yk-so"><span>Sırala</span><select data-fsort aria-label="Sırala">${SORTS.map(([k,t])=>`<option value="${k}"${st.sort===k?' selected':''}>${t}</option>`).join('')}</select></label>`:''}</nav>
      ${L.length?`<div class="yk-g">${L.map(card).join('')}</div>`:emptyHTML()}`}${seedHTML()}</div>`}
  function emptyHTML(){if(all().length)return`<div class="yk-e"><p>Burada henüz bir şey yok.</p></div>`;
    if(SEED().length&&!st.q)return`<p class="yk-e1">Henüz tarifin yok. Aşağıdan hazır bir tarife dokun ya da <button class="yk-lnk" data-fnew>kendininkini yaz</button>.</p>`;
    return `<div class="yk-e"><div class="yk-ei" aria-hidden="true">🍰</div><h2>İlk tarifini ekle</h2><p>Sevdiğin tatlıyı ya da yemeği elle yaz, fotoğrafını ekle — ya da bir tarif sitesinin bağlantısını yapıştır, malzemeler ve adımlar kendiliğinden gelsin.</p><button class="yk-add" data-fnew>Tarif ekle</button></div>`}
  function render(parts=[],keep){const[a,b]=parts;if(a==='p'){location.replace('#food');return} /* eski “lezzetler” adresi → tek liste */
    if(a==='r'&&items.has(b))return renderDetail(b,keep);if(a==='g'){if(st.grp!==b)st.cat='';st.grp=GROUPS.some(g=>g[0]===b)?b:''}else if(a==='c'){st.cat=b||'';st.grp=grpOf(st.cat)}else if(!a){if(st.grp)st.cat='';st.grp=''}try{setCrumb(IC.page||'','Yemek')}catch{}
    $('#view').innerHTML=listHTML();wireList();wikiImgs();heroStart();rowArrows();clearTimeout(cfT);cfT=setTimeout(coverFix,1500)}
  /* ── hazır tarifler (foodseed.js) ── */
  const SEED=()=>window.FOOD_SEED||[];
  const seedIn=k=>[...items.values()].some(x=>x.seed===k);
  function seedHTML(){if(st.q||st.filter)return'';const W=lg('yk:wimg',{});const L=SEED().filter(x=>!seedIn(x.k)&&(!st.cat||x.cat===st.cat)&&(!st.grp||grpOf(x.cat)===st.grp));if(!L.length)return'';
    return `<section class="yk-seed"><header><h2>Hazır tarifler</h2><p>Dokun, tariflerine eklensin — sonra istediğin gibi değiştir.</p></header><div class="yk-g">${L.map(x=>`<button class="yk-c" data-fseed="${x.k}" aria-label="${esc(x.title)} — tariflerime ekle"><div class="yk-im">${ph(x)}${W[x.w]?`<img src="${esc(W[x.w])}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:''}<i class="yk-add1" aria-hidden="true">+ Ekle</i></div>
      <b>${esc(x.title)}</b><small>${[catOf(x.cat)[1],fmtT(x.time),x.serves?x.serves+' kişilik':''].filter(Boolean).join(' · ')}</small></button>`).join('')}</div></section>`}
  function addSeed(k){const x=SEED().find(y=>y.k===k);if(!x)return;const W=lg('yk:wimg',{});const o=norm({title:x.title,cat:x.cat,time:x.time,serves:x.serves,ingredients:x.ingredients,steps:x.steps,img:W[x.w]||'',seed:x.k});put(o);go('#food/r/'+o.id);try{toast(`“${x.title}” tariflerine eklendi`)}catch{}}
  /* fotoğraflar: Türkçe Vikipedi'nin serbest lisanslı ana görselleri (tek istek, önbellek yk:wimg) */
  let wikiBusy=false;
  async function wikiImgs(){const W=lg('yk:wimg',{}),need=SEED().map(x=>x.w).filter(t=>t&&!(t in W));if(!need.length||wikiBusy)return;wikiBusy=true;
    try{const r=await fetch(`https://tr.wikipedia.org/w/api.php?action=query&prop=pageimages&piprop=thumbnail&pithumbsize=640&redirects=1&format=json&origin=*&titles=${need.map(encodeURIComponent).join('|')}`);const j=await r.json();
      const back={};[...(j.query?.normalized||[]),...(j.query?.redirects||[])].forEach(m=>back[m.to]=m.from);
      for(const pg of Object.values(j.query?.pages||{})){let t=pg.title;while(!need.includes(t)&&back[t])t=back[t];if(need.includes(t))W[t]=pg.thumbnail?.source||''}
      need.forEach(t=>{if(!(t in W))W[t]=''});ls('yk:wimg',W);
      SEED().forEach(x=>{const u=W[x.w];if(!u)return;$$(`[data-fseed="${x.k}"] .yk-im`).forEach(im=>{if(!im.querySelector('img'))im.insertAdjacentHTML('beforeend',`<img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`)})})}catch{}
    wikiBusy=false}
  function repaint(){const p=(location.hash.slice(1).split('/'));if(p[0]!=='food')return;const sc=$('#scroll'),y=sc?.scrollTop;render(p.slice(1),true);if(sc)sc.scrollTop=y}
  function soft(parts){render(parts);return true}
  function wireList(){const q=$('[data-fq]');if(q)q.addEventListener('input',()=>{st.q=q.value;const p=q.selectionStart;$('#view').innerHTML=listHTML();wireList();rowArrows();const n=$('[data-fq]');n.focus();try{n.setSelectionRange(p,p)}catch{}});
    const so=$('[data-fsort]');if(so)so.addEventListener('change',()=>{st.sort=so.value;ls('yk:sort',st.sort);repaint()})}
  /* vitrin: 8 sn'de bir kayar (üstündeyken / odakta durur) */
  let heroT=0;function heroStart(){clearInterval(heroT);const h=$('.yk-hr');if(!h||off())return;const n=$$('.yk-hs',h).length;if(n<2)return;
    heroT=setInterval(()=>{if(!h.isConnected)return clearInterval(heroT);if(h.matches(':hover,:focus-within')||document.hidden)return;heroGo(((+$('.yk-hs.on',h)?.dataset.i||0)+1)%n)},8000)}
  function heroGo(i){$$('.yk-hs').forEach(s=>{const on=+s.dataset.i===i;s.classList.toggle('on',on);s.setAttribute('aria-hidden',!on)});$$('[data-fhd]').forEach(d=>d.classList.toggle('on',+d.dataset.fhd===i))}
  function rowArrows(){$$('.yk-row').forEach(r=>{const f=()=>{const w=r.parentElement;w.classList.toggle('cl',r.scrollLeft>4);w.classList.toggle('cr',r.scrollLeft+r.clientWidth<r.scrollWidth-4)};r.addEventListener('scroll',f,{passive:true});f()})}

  /* ── ayrıntı ── */
  // porsiyon ölçekleme: satır başındaki sayı (1, 1.5, 1/2, ½) çarpılır
  const FR={'½':.5,'¼':.25,'¾':.75,'⅓':1/3,'⅔':2/3};
  function scaleLine(s,k){if(k===1)return esc(s);return esc(s).replace(/^(\s*)(\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?|[½¼¾⅓⅔])/,(m,sp,n)=>{let v=FR[n]??(n.includes('/')?n.split('/').map(x=>+x.replace(',','.')).reduce((a,b)=>a/b):+n.replace(',','.'));v*=k;
    const r=Math.round(v*100)/100;return sp+'<b>'+String(r).replace('.',',')+'</b>'})}
  let scale=1;
  function renderDetail(id,keep){const it=items.get(id);scale=1;if(!keep){const sc=$('#scroll');if(sc)sc.scrollTop=0}try{setCrumb(IC.page||'','Yemek')}catch{}const P=bought(it);
    $('#view').innerHTML=`<div class="fd yk-d"><a class="yk-back" href="#food${st.cat?'/c/'+st.cat:st.grp?'/g/'+st.grp:''}"><svg class="li" viewBox="0 0 16 16"><path d="M10 3L5 8l5 5"/></svg>Yemek</a>
      <div class="yk-hero${P&&!it.own?' pk':''}">${ph(it)}${imgTag(it.img,false)}${it.rating?`<div class="yk-hsc"><b>${it.rating}</b><small>/10<br>${RW[it.rating]}</small></div>`:''}
        <button class="yk-cvb" data-fcover="${it.id}">${it.img?(it.imgAuto?'Kapak otomatik bulundu · değiştir':'Kapağı değiştir'):'Kapak bul'}</button></div>
      <header class="yk-dh"><p class="yk-k">${catOf(it.cat)[2]} ${catOf(it.cat)[1]}${it.diff?' · '+{kolay:'Kolay',orta:'Orta',zor:'Zor'}[it.diff]:''}</p><h1>${esc(it.title)}</h1>
        <div class="yk-meta">${it.time?`<span>⏱ ${fmtT(it.time)}</span>`:''}${it.serves?`<span class="yk-sv"><button data-fsc="-1" aria-label="Porsiyonu azalt">−</button><b data-fserv>${it.serves}</b> kişilik<button data-fsc="1" aria-label="Porsiyonu artır">+</button></span>`:''}
          ${it.made?`<span>${it.made} kez ${P?'denedin':'yaptın'}${it.lastMade?' · son '+ago(it.lastMade):''}</span>`:`<span>${P?'Henüz denemedin':'Henüz yapmadın'}</span>`}</div>
        <div class="yk-acts">${it.steps.length?`<button class="yk-b pri" data-fcook="${it.id}">Pişirme modu</button>`:''}<button class="yk-b${it.made?' on':''}" data-fmade="1">${it.made?(P?'Yine denedim':'Yine yaptım')+' +1':(P?'✓ Denedim':'✓ Yaptım')}</button>${it.made?`<button class="yk-b ic" data-fmade="-1" aria-label="Bir azalt" title="Bir azalt">−</button>`:''}
          <button class="yk-b" data-fedit="${it.id}">Düzenle</button>${it.src?`<a class="yk-b" href="${esc(it.src)}" target="_blank" rel="noopener">Kaynak ↗</a>`:''}</div></header>
      <section class="yk-rv"><h2>Değerlendirmen</h2>${rateHTML(it)}${P?'':`<div class="yk-df" role="radiogroup" aria-label="Zorluk"><span>Zorluk</span>${[['kolay','Kolay'],['orta','Orta'],['zor','Zor']].map(([k,t])=>`<button type="button" role="radio" data-fdiff="${k}" aria-checked="${it.diff===k}" class="${it.diff===k?'on':''}">${t}</button>`).join('')}</div>`}</section>
      ${bought(it)?`<div class="yk-pi">${[it.brand&&`<span><b>Marka</b>${esc(it.brand)}</span>`,it.kcal&&`<span><b>Kalori</b>${it.kcal} kcal / 100 g</span>`,it.nutri&&`<span><b>Nutri-Score</b><i class="yk-ns n-${it.nutri}">${it.nutri.toUpperCase()}</i></span>`,it.where&&`<span><b>Nereden</b>${esc(it.where)}</span>`,it.price&&`<span><b>Fiyat</b>${esc(it.price)}</span>`].filter(Boolean).join('')||'<span class="yk-none">Marka, nereden aldığın, fiyatı… Düzenle’den ekleyebilirsin.</span>'}</div>
        <section><h2 class="yk-h2">Notum</h2><div class="yk-note" contenteditable="true" data-fnote="${it.id}" data-ph="Tadı nasıldı? Bir daha alır mısın?">${esc(it.note)}</div></section></div>`:`
      <div class="yk-cols"><section><h2>Malzemeler</h2>${it.ingredients.length?`<ul class="yk-ing">${it.ingredients.map((x,i)=>`<li><label><input type="checkbox" data-fing="${i}"><span data-fil="${i}">${scaleLine(x,1)}</span></label></li>`).join('')}</ul>`:'<p class="yk-none">Malzeme yazılmamış.</p>'}</section>
        <section><h2>Yapılışı</h2>${it.steps.length?`<ol class="yk-steps">${it.steps.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:'<p class="yk-none">Adım yazılmamış.</p>'}
          <h2>Notum</h2><div class="yk-note" contenteditable="true" data-fnote="${it.id}" data-ph="Kendi notun: daha az şeker, 5 dk fazla pişir…">${esc(it.note)}</div></section></div></div>`}`;
    $('[data-fnote]').addEventListener('blur',e=>{const x=items.get(id);if(x&&x.note!==e.target.innerText.trim()){x.note=e.target.innerText.trim();put(x)}});
    A($('.yk-d'),[{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0'}],{duration:380,easing:'cubic-bezier(.2,.8,.2,1)'});
    if(!it.img){clearTimeout(cfT);cfT=setTimeout(coverFix,600)}}
  /* yerinde güncelleme: değerlendirme kutusu, kart rozetleri */
  function patch(it){$$(`.yk-rt[data-yrid="${it.id}"]`).forEach(b=>b.outerHTML=rateHTML(it));$$(`.yk-c[data-fid="${it.id}"]`).forEach(c=>{const t=document.createElement('div');t.innerHTML=card(it);c.replaceWith(t.firstElementChild)});
    const hs=$('.yk-d .yk-hsc');if($('.yk-d')&&location.hash.endsWith(it.id)){const h=$('.yk-hero');if(hs)hs.remove();if(it.rating)h.insertAdjacentHTML('beforeend',`<div class="yk-hsc"><b>${it.rating}</b><small>/10<br>${RW[it.rating]}</small></div>`)}}
  /* hızlı puan penceresi: karttaki ★, sağ tık, dokunmatikte basılı tut */
  function ratePop(id,anchor){$('.yk-rpop')?.remove();const it=items.get(id);if(!it)return;const m=document.createElement('div');m.className='yk-rpop';m.dataset.popover='';m.setAttribute('role','dialog');m.setAttribute('aria-label',`${it.title} — puanla`);
    m.innerHTML=`<p>${esc(it.title)}</p>${rateHTML(it)}<div class="yk-rpa"><button type="button" class="yk-b" data-fmade1="${id}">${it.made?(isP(it)?'Yine denedim +1':'Yine yaptım +1'):(isP(it)?'✓ Denedim':'✓ Yaptım')}</button><button type="button" class="yk-b" data-fcover="${id}">Kapak</button><button type="button" class="yk-b" data-fedit="${id}">Düzenle</button></div>`;
    document.body.appendChild(m);const r=anchor.getBoundingClientRect();m.style.left=Math.max(8,Math.min(r.left,innerWidth-m.offsetWidth-8))+'px';m.style.top=Math.max(8,r.bottom+m.offsetHeight+6>innerHeight?r.top-m.offsetHeight-6:r.bottom+6)+'px';
    A(m,[{opacity:0,scale:'.96'},{opacity:1,scale:'1'}],{duration:200,easing:'cubic-bezier(.2,.9,.3,1.2)'});(m.querySelector('.rt-n button.on')||m.querySelector('.rt-n button'))?.focus();
    const offF=e=>{if(!m.isConnected||!m.contains(e.target)){m.remove();removeEventListener('pointerdown',offF,true)}};setTimeout(()=>addEventListener('pointerdown',offF,true));
    m.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();m.remove();anchor.focus?.()}if(/^[0-9]$/.test(e.key)){const n=e.key==='0'?10:+e.key;m.querySelector(`[data-ynum="${n}"]`)?.click()}})}
  function bumpMade(id,d){const x=items.get(id);if(!x)return;x.made=Math.max(0,x.made+d);x.tried=x.made>0;if(d>0)x.lastMade=Date.now();put(x);return x}

  /* ── kapak bulma: Vikipedi (tr/en), Wikimedia Commons, TheMealDB / TheCocktailDB, Open Food Facts — anahtarsız, ücretsiz ── */
  async function jget(u,ms=9000){const ac=new AbortController(),t=setTimeout(()=>ac.abort(),ms);try{const r=await fetch(u,{signal:ac.signal});if(!r.ok)throw new Error(r.status);return await r.json()}finally{clearTimeout(t)}}
  const words=t=>nrm(t).replace(/\.[a-z]{3,4}$/,'').split(/[^a-z0-9çğöşü]+/).filter(w=>w.length>=3&&!['file','dosya','the','and','ile','with','jpg','png'].includes(w));
  const fits=(q,t)=>{const a=words(q),b=words(t);return a.some(w=>b.some(v=>v.startsWith(w.slice(0,Math.max(4,w.length-2)))||w.startsWith(v.slice(0,Math.max(4,v.length-2)))))};
  async function coverCands(it,q0){const q=(q0||it.title||'').trim();if(!q)return[];const out=[],P=isP(it)||!!it.brand,add=(src,u,t,pri)=>{if(u&&!out.some(x=>x.u===u))out.push({src,u,t:t||'',pri})};
    const J=[];
    if(P)J.push(offSearch([q0?'':it.brand,q].filter(Boolean).join(' ')).then(L=>L.slice(0,5).forEach((d,i)=>add('Open Food Facts',d.img,d.title,i))).catch(()=>{}));
    for(const[lang,b]of[['tr',P?20:0],['en',P?30:40]])J.push(jget(`https://${lang}.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrlimit=5&prop=pageimages&piprop=thumbnail&pithumbsize=900&format=json&origin=*`)
      .then(j=>Object.values(j.query?.pages||{}).forEach(p=>{if(p.thumbnail&&fits(q,p.title))add(lang==='tr'?'Vikipedi':'Wikipedia',p.thumbnail.source,p.title,b+(p.index||0))})).catch(()=>{}));
    J.push(jget(`https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(q+' filetype:bitmap')}&gsrlimit=8&prop=imageinfo&iiprop=url&iiurlwidth=900&format=json&origin=*`)
      .then(j=>Object.values(j.query?.pages||{}).forEach(p=>{const u=p.imageinfo?.[0]?.thumburl;if(u&&fits(q,p.title))add('Commons',u,p.title.replace(/^File:/,''),25+(p.index||0))})).catch(()=>{}));
    const db=it.cat==='icecek'?'thecocktaildb':'themealdb';
    J.push(jget(`https://www.${db}.com/api/json/v1/1/search.php?s=${encodeURIComponent(q)}`).then(j=>(j.meals||j.drinks||[]).slice(0,4).forEach((m,i)=>add(db==='themealdb'?'TheMealDB':'TheCocktailDB',m.strMealThumb||m.strDrinkThumb,m.strMeal||m.strDrink,10+i))).catch(()=>{}));
    await Promise.all(J);return out.sort((a,b)=>a.pri-b.pri)}
  /* arka planda: kapaksız kayıtlara ilk uygun görseli koy (7 günde bir dener, en çok 4 tane) */
  let cfT=0,cfBusy=false;
  async function coverFix(){if(cfBusy||!navigator.onLine)return;const T=lg('yk:cfix',{}),now=Date.now(),L=[...items.values()].filter(x=>!x.img&&x.title&&!(T[x.id]>now-7*864e5)).slice(0,4);if(!L.length)return;cfBusy=true;
    try{for(const it of L){T[it.id]=now;ls('yk:cfix',T);let c=[];try{c=await coverCands(it)}catch{}const best=c[0];const x=items.get(it.id);if(!best||!x||x.img)continue;
      x.img=best.u;x.imgAuto=true;put(x);
      if(view==='food'&&!$('.yk-bg')){if(location.hash.endsWith('/r/'+x.id))renderDetail(x.id,true);else $$(`.yk-c[data-fid="${x.id}"] .yk-im`).forEach(im=>{if(!im.querySelector('img'))im.insertAdjacentHTML('beforeend',imgTag(x.img))})}}}
    finally{cfBusy=false}}
  /* elle seçme: adayları göster, istersen aramayı değiştir, kendi fotoğrafını yükle ya da kapağı kaldır */
  function coverPick(id){const it=items.get(id);if(!it)return;$('.yk-rpop')?.remove();const bg=document.createElement('div');bg.className='yk-bg';
    bg.innerHTML=`<div class="yk-sh yk-cvp" role="dialog" aria-modal="true" aria-label="Kapak seç"><header><h2>Kapak seç</h2><button type="button" class="yk-x" data-fx aria-label="Kapat">×</button></header>
      <form class="yk-imp" data-cvq><input name="q" value="${esc((isP(it)&&it.brand?it.brand+' ':'')+it.title)}" aria-label="Görsel ara" placeholder="Ne arayayım?"><button>Ara</button></form><p class="yk-is" aria-live="polite">Görseller aranıyor…</p>
      <div class="yk-cvg"></div><footer><label class="yk-b"><input type="file" accept="image/*" hidden data-cvf>Kendi fotoğrafım</label>${it.img?'<button type="button" class="yk-del" data-cvx>Kapağı kaldır</button>':''}</footer></div>`;
    document.body.appendChild(bg);A(bg,[{opacity:0},{opacity:1}],{duration:200});const s=$('.yk-is',bg),g=$('.yk-cvg',bg);let C=[];
    const close=()=>{removeEventListener('keydown',k,true);bg.remove()},k=e=>{if(e.key==='Escape'&&bg.isConnected){e.stopPropagation();close()}};addEventListener('keydown',k,true);
    const done=(u,own)=>{const x=items.get(id);x.img=u;x.imgAuto=false;if(isP(x))x.own=!!own;put(x);close();if(location.hash.endsWith('/r/'+id))renderDetail(id,true);else repaint();try{toast(u?'Kapak güncellendi':'Kapak kaldırıldı')}catch{}};
    const run=async q=>{s.textContent='Görseller aranıyor…';g.innerHTML='<i class="yk-sk"></i>'.repeat(6);try{C=await coverCands(it,q)}catch{C=[]}
      s.textContent=C.length?'Birine dokun, kapak olsun.':navigator.onLine?'Bulamadım — aramayı değiştir ya da kendi fotoğrafını ekle.':'İnternet yok — kendi fotoğrafını ekleyebilirsin.';
      g.innerHTML=C.map((c,i)=>`<button type="button" data-cvi="${i}" aria-label="${esc(c.t||c.src)} (${c.src})"${it.img===c.u?' class="on"':''}><img src="${esc(c.u)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentElement.remove()"><small>${esc(c.src)}</small></button>`).join('')};
    bg.addEventListener('click',e=>{if(e.target===bg||e.target.closest('[data-fx]'))return close();const b=e.target.closest('[data-cvi]');if(b)return done(C[+b.dataset.cvi].u);if(e.target.closest('[data-cvx]'))done('')});
    $('[data-cvq]',bg).addEventListener('submit',e=>{e.preventDefault();run(e.target.q.value.trim())});
    $('[data-cvf]',bg).addEventListener('change',async e=>{const f=e.target.files[0];if(f)done(await shrink(f),true)});
    run(isP(it)&&it.brand?it.brand+' '+it.title:'')}

  /* ── ekle / düzenle ── */
  async function shrink(file,max=900){try{const bm=await createImageBitmap(file),k=Math.min(1,max/Math.max(bm.width,bm.height)),c=document.createElement('canvas');c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);
    c.getContext('2d').drawImage(bm,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.82)}catch{return''}}
  function sheet(id){const it=id?items.get(id):norm({});const bg=document.createElement('div');bg.className='yk-bg';
    bg.innerHTML=`<form class="yk-sh" role="dialog" aria-modal="true" aria-label="${id?'Düzenle':'Ekle'}"><header><h2>${id?'Düzenle':'Yeni ekle'}</h2><button type="button" class="yk-x" data-fx aria-label="Kapat">×</button></header>
      <div class="yk-imp"><input name="url" type="text" autocomplete="off" placeholder="Ne ekliyorsun? Adını ya da tarif bağlantısını yaz" aria-label="Ad ya da tarif bağlantısı" value="${esc(it.src||'')}"><button type="button" data-fimp>İnternette bul</button></div><p class="yk-is" aria-live="polite"></p><div class="yk-or"></div>
      <div class="yk-row"><label class="yk-pic"><input type="file" accept="image/*" hidden name="pic"><span class="yk-pv">${it.img?`<img src="${esc(it.img)}" alt="">`:'<i>📷</i><small>Fotoğraf</small>'}</span></label>
        <div class="yk-fl"><input name="title" required placeholder="Adı (ör. Fırın sütlaç, Çokokrem)" value="${esc(it.title)}" aria-label="Adı">
          <div class="yk-cs">${CATS.map(c=>`<label><input type="radio" name="cat" value="${c[0]}"${it.cat===c[0]?' checked':''}><span>${c[2]} ${c[1]}</span></label>`).join('')}</div>
          <div class="yk-buy"><input name="brand" placeholder="Marka ya da mekân (ör. Ülker)" aria-label="Marka ya da mekân" value="${esc(it.brand)}">
            <div class="yk-two"><label>Nereden<input name="where" placeholder="ör. Migros" value="${esc(it.where)}"></label><label>Fiyat<input name="price" placeholder="ör. 45 ₺" value="${esc(it.price)}"></label></div></div>
          <div class="yk-two yk-rec"><label>Süre (dk)<input name="time" type="number" min="0" max="2000" value="${it.time||''}"></label><label>Kaç kişilik<input name="serves" type="number" min="0" max="100" value="${it.serves||''}"></label></div></div></div>
      <button type="button" class="yk-recx" data-recx>+ Tarifini de yaz</button>
      <label class="yk-ta yk-rec">Malzemeler <small>her satıra bir tane — “200 g un” gibi yazarsan porsiyona göre çarpılır</small><textarea name="ing" rows="6">${esc(it.ingredients.join('\n'))}</textarea></label>
      <label class="yk-ta yk-rec">Yapılışı <small>her satıra bir adım</small><textarea name="steps" rows="6">${esc(it.steps.join('\n'))}</textarea></label>
      <footer>${id?'<button type="button" class="yk-del" data-fdel>Sil</button>':''}<button type="button" class="yk-b" data-fx>Vazgeç</button><button class="yk-b pri" type="submit">${id?'Kaydet':'Ekle'}</button></footer></form>`;
    document.body.appendChild(bg);const f=$('form',bg);let img=it.img,prod=isP(it)?{code:it.code,kcal:it.kcal,nutri:it.nutri}:null,R=[],W=[],WK=null;
    const setPv=(u,pk)=>{$('.yk-pic',bg).classList.toggle('pk',!!pk);$('.yk-pv',bg).innerHTML=u?`<img src="${esc(u)}" alt="" referrerpolicy="no-referrer" onerror="this.outerHTML='<i>📷</i><small>Fotoğraf</small>'">`:'<i>📷</i><small>Fotoğraf</small>'};if(prod&&img&&!it.own)setPv(img,1);
    const isUrl=v=>/^https?:\/\//i.test(v)||/^[\w-]+(\.[\w-]+)+\/./.test(v);
    /* tarif alanları sadece evde yapılan yemekte; hazır ürün / atıştırmalık / içecek / dışarıda → marka, nereden, fiyat */
    let recOpen=!!(it.ingredients.length||it.steps.length);
    const vis=()=>{const c=f.cat.value,cook=COOK.includes(c)&&!prod,show=cook||recOpen;f.classList.toggle('rec-off',!show);f.classList.toggle('buy-off',cook&&!isP(it)&&!(it.brand||it.where||it.price));$('[data-recx]',bg).hidden=show};
    A(bg,[{opacity:0},{opacity:1}],{duration:200});A(f,[{opacity:0,scale:'.96',translate:'0 14px'},{opacity:1,scale:'1',translate:'0 0'}],{duration:380,easing:'cubic-bezier(.3,1.2,.5,1)'});
    const close=()=>{removeEventListener('keydown',esc1,true);A(bg,[{opacity:1},{opacity:0}],{duration:160}).finished.then(()=>bg.remove())};
    const esc1=e=>{if(e.key==='Escape'&&bg.isConnected){e.stopPropagation();close()}};addEventListener('keydown',esc1,true);
    vis();f.addEventListener('change',e=>{if(e.target.name==='cat')vis()});
    f.pic.addEventListener('change',async()=>{const fl=f.pic.files[0];if(!fl)return;img=await shrink(fl);if(prod)prod.own=true;setPv(img)});
    f.url.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('[data-fimp]',bg).click()}});
    f.addEventListener('paste',async e=>{const fl=[...(e.clipboardData?.files||[])].find(x=>/^image\//.test(x.type));if(fl){e.preventDefault();img=await shrink(fl);$('.yk-pv',bg).innerHTML=`<img src="${img}" alt="">`}});
    bg.addEventListener('click',async e=>{if(e.target===bg||e.target.closest('[data-fx]'))return close();
      if(e.target.closest('[data-fdel]')){const x=del(id);close();go('#food');try{toast(`“${x.title}” silindi`)}catch{}return}
      if(e.target.closest('[data-recx]')){recOpen=true;vis();f.ing.focus();return}
      const wr=e.target.closest('[data-web]');if(wr){const w=W[+wr.dataset.web];$$('[data-web]',bg).forEach(b=>b.classList.toggle('on',b===wr));const s=$('.yk-is',bg);s.textContent='Tarif okunuyor…';const r=await importUrl(w.link);
        if(!r){s.textContent='Bu sayfadan tarif okunamadı — başka bir sonuca dokun ya da kendin yaz.';return}fillR(r,w.link);return}
      const wk=e.target.closest('[data-wk]');if(wk&&WK){if(!f.title.value)f.title.value=WK.title;if(WK.img&&!img){img=WK.img;setPv(img)}$('.yk-is',bg).textContent='✓ Vikipedi’den fotoğraf geldi';return}
      const pr=e.target.closest('[data-pr]');if(pr){const d=R[+pr.dataset.pr];$$('[data-pr]',bg).forEach(b=>b.classList.toggle('on',b===pr));f.title.value=d.title;f.brand.value=d.brand;prod={code:d.code,kcal:d.kcal,nutri:d.nutri};
        if(d.img&&!(prod.own)){img=d.img;setPv(img,1)}const c=f.querySelector(`[name=cat][value="${d.cat}"]`);if(c)c.checked=true;vis();return}
      if(e.target.closest('[data-fimp]')){const u=f.url.value.trim();if(!u)return f.url.focus();const s=$('.yk-is',bg),or=$('.yk-or',bg);
        if(!isUrl(u)){if(!f.title.value)f.title.value=u;const cook=COOK.includes(f.cat.value),gq=encodeURIComponent(u+(cook?' tarifi':''));
          s.textContent='İnternette aranıyor…';or.innerHTML='<i class="yk-sk2"></i>'.repeat(3);R=[];W=[];WK=null;
          const paint=()=>{or.innerHTML=(W.length?`<h4>İnternette${cook?' — tarifler':''}</h4>`+W.map((w,i)=>`<button type="button" class="yk-wr" data-web="${i}"><span class="mini"><img src="https://www.google.com/s2/favicons?domain=${esc(w.host)}&sz=64" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()"></span><b>${esc(w.title)}</b><small>${esc(w.host)}</small></button>`).join(''):'')
              +(WK?`<h4>Vikipedi</h4><button type="button" class="yk-wk" data-wk><span class="mini">${WK.img?`<img src="${esc(WK.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:''}</span><b>${esc(WK.title)}</b><small>${esc(WK.ext)}</small></button>`:'')
              +(R.length?'<h4>Hazır ürünler</h4>'+R.map((d,i)=>`<button type="button" data-pr="${i}"><span class="mini">${d.img?`<img src="${esc(d.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:''}</span><b>${esc(d.title)}</b><small>${esc(d.brand)}</small></button>`).join(''):'')
              +`<a class="yk-gg" href="https://www.google.com/search?q=${gq}" target="_blank" rel="noopener">Google’da ara ↗</a>`};
          const jobs=[webSearch(u+(cook?' tarifi':'')).then(x=>{W=x;paint()}).catch(()=>{}),wikiFind(u).then(x=>{WK=x;paint()}).catch(()=>{})];
          if(!cook)jobs.push(offSearch(u).then(x=>{R=x||[];paint()}).catch(()=>{}));
          await Promise.all(jobs);paint();
          s.textContent=W.length||R.length||WK?(cook?'Bir tarife dokun: malzemeler ve adımlar kendiliğinden gelsin.':'Hangisi? Seçince fotoğrafı ve markası gelir.'):navigator.onLine?'Bir şey bulamadım — Google’da arayabilir ya da kendin yazabilirsin.':'İnternet yok — kendin yazabilirsin.';return}
        s.textContent='Tarif okunuyor…';const r=await importUrl(u);
        if(!r){s.textContent='Bu sayfadan tarif okunamadı — başlığı ve malzemeleri elle yazabilirsin.';return}fillR(r,u)}});
    /* bulunan tarifi forma doldur (bağlantıdan ya da internet sonucundan) */
    function fillR(r,u){const s=$('.yk-is',bg);f.url.value=u;
        if(r.title&&!f.title.value)f.title.value=r.title;if(r.ingredients?.length&&!f.ing.value.trim())f.ing.value=r.ingredients.join('\n');if(r.steps?.length&&!f.steps.value.trim())f.steps.value=r.steps.join('\n');
        if(r.time&&!f.time.value)f.time.value=r.time;if(r.serves&&!f.serves.value)f.serves.value=r.serves;if(r.img&&!img){img=r.img;$('.yk-pv',bg).innerHTML=`<img src="${esc(img)}" alt="" referrerpolicy="no-referrer" onerror="this.outerHTML='<i>📷</i><small>Fotoğraf</small>'">`}
        if(r.cat)(f.querySelector(`[name=cat][value="${r.cat}"]`)||{}).checked=true;if(r.ingredients?.length){recOpen=true;prod=null}vis();
        s.textContent=r.ingredients?.length?`✓ ${r.ingredients.length} malzeme, ${r.steps.length} adım geldi`:'✓ Başlık ve fotoğraf geldi (malzemeler sayfada bulunamadı)'}
    f.addEventListener('submit',e=>{e.preventDefault();const recV=!f.classList.contains('rec-off'),ing=recV?f.ing.value.trim():'',stp=recV?f.steps.value.trim():'',u=f.url.value.trim();
      const P=prod&&!ing&&!stp?{kind:'urun',code:prod.code||'',kcal:prod.kcal||0,nutri:prod.nutri||'',own:!!prod.own||(img&&img.startsWith('data:'))}:{kind:''};
      const o=norm({...it,...P,catSet:true,brand:f.brand.value.trim(),title:f.title.value.trim(),cat:f.cat.value||'tatli',time:f.time.value,serves:f.serves.value,img,src:isUrl(u)?u:'',
      where:f.where.value.trim(),price:f.price.value.trim(),ingredients:ing.split('\n'),steps:stp.split('\n').map(x=>x.replace(/^\s*\d+[.)]\s*/,''))});put(o);close();go('#food/r/'+o.id);if(!id)try{toast(isP(o)?'Eklendi':'Tarif eklendi')}catch{}});
    setTimeout(()=>(id?f.title:f.url).focus(),60)}
  // bağlantıdan tarif: schema.org Recipe (JSON-LD) — yoksa sadece başlık + foto
  const isoMin=s=>{const m=String(s||'').match(/P(?:T)?(?:(\d+)H)?(?:(\d+)M)?/i);return m?(+m[1]||0)*60+(+m[2]||0):0};
  async function importUrl(u){if(!/^https?:/i.test(u))u='https://'+u;let html='';
    for(const via of [x=>x,x=>'https://api.allorigins.win/raw?url='+encodeURIComponent(x)]){try{const ac=new AbortController(),t=setTimeout(()=>ac.abort(),9000);const r=await fetch(via(u),{signal:ac.signal});clearTimeout(t);if(r.ok){html=await r.text();if(html.length>500)break}}catch{}}
    if(html){const doc=new DOMParser().parseFromString(html,'text/html');for(const s of doc.querySelectorAll('script[type="application/ld+json"]')){let j;try{j=JSON.parse(s.textContent)}catch{continue}
        const flat=x=>Array.isArray(x)?x.flatMap(flat):x&&x['@graph']?flat(x['@graph']):[x];const R=flat(j).find(o=>o&&[].concat(o['@type']).includes('Recipe'));if(!R)continue;
        const steps=[].concat(R.recipeInstructions||[]).flatMap(x=>typeof x==='string'?x.split(/\n+/):x.itemListElement?x.itemListElement.map(y=>y.text||y.name):[x.text||x.name]).map(x=>String(x||'').replace(/<[^>]+>/g,'').trim()).filter(Boolean);
        const img=[].concat(R.image||[]).map(x=>typeof x==='string'?x:x?.url).find(Boolean)||'';const cat=/tatl|pasta|kek|dessert|cake|cookie|kurabiye/i.test(String(R.recipeCategory||'')+R.name)?'tatli':/çorba|soup/i.test(R.name||'')?'corba':'';
        return{title:String(R.name||'').trim(),ingredients:[].concat(R.recipeIngredient||[]).map(x=>String(x).trim()),steps,time:isoMin(R.totalTime||R.cookTime),serves:parseInt([].concat(R.recipeYield||[])[0])||0,img,cat}}}
    try{const m=await Library.meta(u);if(m&&(m.title||m.cover))return{title:m.title,img:m.cover,ingredients:[],steps:[]}}catch{}return null}

  /* ── pişirme modu ── */
  let wl=null;
  async function cook(id){const it=items.get(id);let i=0;const bg=document.createElement('div');bg.className='yk-cook';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label','Pişirme modu');document.body.appendChild(bg);
    try{wl=await navigator.wakeLock?.request('screen')}catch{}
    const paint=d=>{bg.innerHTML=`<header><b>${esc(it.title)}</b><span>${i+1} / ${it.steps.length}</span><button class="yk-x" data-cx aria-label="Kapat">×</button></header><div class="yk-ck-p" style="--p:${(i+1)/it.steps.length}"></div>
      <p class="yk-ck-s">${esc(it.steps[i])}</p><footer><button class="yk-b" data-cp ${i?'':'disabled'}>‹ Önceki</button><button class="yk-b pri" data-cn>${i===it.steps.length-1?'Afiyet olsun ✓':'Sonraki ›'}</button></footer>`;
      A($('.yk-ck-s',bg),[{opacity:0,translate:`${(d||0)*30}px 0`},{opacity:1,translate:'0 0'}],{duration:320,easing:'cubic-bezier(.2,.8,.2,1)'})};
    const close=()=>{wl?.release?.().catch(()=>{});wl=null;removeEventListener('keydown',key,true);bg.remove()};
    const key=e=>{if(e.key==='Escape'){e.stopPropagation();close()}else if(e.key==='ArrowRight'||e.key===' '){e.preventDefault();next()}else if(e.key==='ArrowLeft'&&i){i--;paint(-1)}};
    const next=()=>{if(i<it.steps.length-1){i++;paint(1)}else{const x=bumpMade(id,1);close();renderDetail(id,true);try{toast(x&&!x.rating?'Afiyet olsun — nasıldı? Puan ver':`Afiyet olsun — ${x?.made||1}. kez`)}catch{}}};
    bg.addEventListener('click',e=>{if(e.target.closest('[data-cx]'))close();else if(e.target.closest('[data-cn]'))next();else if(e.target.closest('[data-cp]')&&i){i--;paint(-1)}});
    addEventListener('keydown',key,true);paint();A(bg,[{opacity:0},{opacity:1}],{duration:250})}

  /* ── olaylar (#view içinde; Notlar'ın genel tıklama dinleyicisinden önce) ── */
  document.addEventListener('click',e=>{if(typeof view==='undefined'||view!=='food')return;const t=e.target;
    const o=t.closest('[data-fopen]');if(o){go('#food/r/'+o.dataset.fopen);return}
    const sd=t.closest('[data-fseed]');if(sd){addSeed(sd.dataset.fseed);return}
    if(t.closest('[data-fnew]')){sheet(null);return}const ed=t.closest('[data-fedit]');if(ed){sheet(ed.dataset.fedit);return}
    const c=t.closest('[data-fcat]');if(c){st.cat=c.dataset.fcat;st.filter='';go(st.cat?'#food/c/'+st.cat:st.grp?'#food/g/'+st.grp:'#food');repaint();return}
    const ff=t.closest('[data-ff]');if(ff){st.filter=st.filter===ff.dataset.ff?'':ff.dataset.ff;st.cat='';repaint();return}
    const rp=t.closest('[data-frp]');if(rp){e.preventDefault();ratePop(rp.dataset.frp,rp);return}
    const cv=t.closest('[data-fcover]');if(cv){coverPick(cv.dataset.fcover);return}
    const hd=t.closest('[data-fhd]');if(hd){heroGo(+hd.dataset.fhd);return}
    const rw=t.closest('[data-frow]');if(rw){const r=rw.parentElement.querySelector('.yk-row');r.scrollBy({left:+rw.dataset.frow*r.clientWidth*.85,behavior:off()?'auto':'smooth'});return}
    const df=t.closest('[data-fdiff]');if(df){const id=location.hash.split('/')[2],x=items.get(id);if(!x)return;x.diff=x.diff===df.dataset.fdiff?'':df.dataset.fdiff;put(x);renderDetail(id,true);return}
    const md=t.closest('[data-fmade]');if(md){const id=location.hash.split('/')[2];const x=bumpMade(id,+md.dataset.fmade);if(x){renderDetail(id,true);if(+md.dataset.fmade>0&&x.made===1&&!x.rating)try{toast('Nasıldı? Aşağıdan puan ver')}catch{}}return}
    const sc=t.closest('[data-fsc]');if(sc){const id=location.hash.split('/')[2],x=items.get(id);if(!x)return;const nv=Math.max(1,Math.round(x.serves*scale)+(+sc.dataset.fsc));scale=nv/x.serves;$('[data-fserv]').textContent=nv;
      $$('[data-fil]').forEach(s=>{s.innerHTML=scaleLine(x.ingredients[+s.dataset.fil],scale)});return}
    const ck=t.closest('[data-fcook]');if(ck){cook(ck.dataset.fcook);return}},true);
  /* değerlendirme kutusu (ayrıntı + hızlı pencere) ve pencere düğmeleri — her yerde çalışır */
  document.addEventListener('click',e=>{const t=e.target;const m1=t.closest?.('[data-fmade1]');if(m1){const x=bumpMade(m1.dataset.fmade1,1);$('.yk-rpop')?.remove();if(x){patch(x);try{toast(`${x.title}: ${x.made} kez`)}catch{}}return}
    const box=t.closest?.('.yk-rt[data-yrid]');if(!box)return;const it=items.get(box.dataset.yrid);if(!it)return;
    const lk=t.closest('[data-ylike]'),nm=t.closest('[data-ynum]'),fv=t.closest('[data-yfav]');if(!lk&&!nm&&!fv)return;e.preventDefault();e.stopPropagation();
    if(lk)it.like=+lk.dataset.ylike;if(nm){const n=+nm.dataset.ynum;it.rating=it.rating===n?0:n;if(it.rating&&!it.tried){it.tried=true;it.made=Math.max(1,it.made);it.lastMade=it.lastMade||Date.now()}}if(fv)it.fav=!it.fav;
    put(it);const sel=lk?`[data-ylike="${lk.dataset.ylike}"]`:nm?`[data-ynum="${nm.dataset.ynum}"]`:'[data-yfav]';patch(it);$(`.yk-rt[data-yrid="${it.id}"] ${sel}`)?.focus();
    if(nm&&it.rating){const b=$(`.yk-rt[data-yrid="${it.id}"] .rt-n b`);A(b,[{scale:'1.25',opacity:.5},{scale:'1',opacity:1}],{duration:280,easing:'cubic-bezier(.2,.9,.3,1.3)'})}},true);
  /* sağ tık / basılı tut → hızlı puan */
  document.addEventListener('contextmenu',e=>{if(typeof view==='undefined'||view!=='food')return;const c=e.target.closest('.yk-c[data-fid]');if(!c)return;e.preventDefault();ratePop(c.dataset.fid,c.querySelector('.yk-o')||c)});
  let lpT=0;document.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||typeof view==='undefined'||view!=='food')return;const c=e.target.closest('.yk-c[data-fid]');if(!c)return;clearTimeout(lpT);
    lpT=setTimeout(()=>{lpT=0;c.dataset.lp=1;ratePop(c.dataset.fid,c)},480);const up=()=>{clearTimeout(lpT);removeEventListener('pointerup',up);removeEventListener('pointercancel',up)};addEventListener('pointerup',up);addEventListener('pointercancel',up)},{passive:true});
  document.addEventListener('click',e=>{const c=e.target.closest?.('.yk-c[data-lp]');if(c){delete c.dataset.lp;e.preventDefault();e.stopPropagation()}},true);
  /* ── hazır ürün arama (Open Food Facts; ücretsiz, anahtarsız): fotoğraf, marka, kalori, Nutri-Score ── */
  const OFF='https://world.openfoodfacts.org/',OFF_F='code,product_name,product_name_tr,brands,image_front_url,image_front_small_url,nutriscore_grade,nutriments,categories_tags';
  const OFFCAT=[['en:salty-snacks','atistirmalik'],['en:crisps','atistirmalik'],['en:nuts','atistirmalik'],['en:chocolates','tatli'],['en:confectioneries','tatli'],['en:biscuits-and-cakes','tatli'],['en:ice-creams','tatli'],['en:desserts','tatli'],['en:beverages','icecek'],['en:breakfasts','kahvalti']];
  const offPack=p=>{const tags=p.categories_tags||[];return{code:String(p.code||''),title:String(p.product_name_tr||p.product_name||'').trim().slice(0,90),brand:String(p.brands||'').split(',')[0].trim().slice(0,60),
    img:p.image_front_url||p.image_front_small_url||'',kcal:Math.round(+(p.nutriments?.['energy-kcal_100g'])||0),nutri:/^[a-e]$/.test(p.nutriscore_grade||'')?p.nutriscore_grade:'',cat:(OFFCAT.find(([t])=>tags.includes(t))||[,'atistirmalik'])[1]}};
  async function offSearch(q){const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),12000);try{const r=await fetch(`${OFF}cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=12&fields=${OFF_F}`,{signal:ac.signal});
    return((await r.json()).products||[]).map(offPack).filter(d=>d.title)}finally{clearTimeout(tm)}}
  /* İnternette ara: Bing RSS (aracı servisle) → yoksa DuckDuckGo HTML. Sonuç {title,link,host} */
  const hostOf=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch{return''}};
  const unTag=t=>{const d=document.createElement('textarea');d.innerHTML=String(t||'').replace(/<[^>]+>/g,'');return d.value.trim()};
  async function webSearch(q){if(!window.Cors)throw new Error('arama yok');const seen=new Set(),out=[];
    const push=(t,l)=>{t=unTag(t);if(!t||!/^https?:/.test(l||''))return;const h=hostOf(l);if(!h||seen.has(l)||/bing\.com|duckduckgo|google\./.test(h))return;seen.add(l);out.push({title:t.slice(0,110),link:l,host:h})};
    try{const r=await Cors.get('https://www.bing.com/search?format=rss&setlang=tr&cc=TR&q='+encodeURIComponent(q),{rss:true});
      if(r.xml){const x=new DOMParser().parseFromString(r.xml,'text/xml');$$('item',x).forEach(i=>push(i.querySelector('title')?.textContent,i.querySelector('link')?.textContent))}
      else(r.r2j.items||[]).forEach(i=>push(i.title,i.link))}catch{}
    if(out.length<3)try{const r=await Cors.get('https://html.duckduckgo.com/html/?kl=tr-tr&q='+encodeURIComponent(q),{rss:false});
      const d=new DOMParser().parseFromString(r.xml||'','text/html');$$('a.result__a',d).forEach(a=>{let l=a.getAttribute('href')||'';const m=l.match(/[?&]uddg=([^&]+)/);if(m)l=decodeURIComponent(m[1]);if(l.startsWith('//'))l='https:'+l;push(a.textContent,l)})}catch{}
    if(!out.length)throw new Error('sonuç yok');return out.slice(0,6)}
  /* Vikipedi'de ilk uyan madde: ad, görsel, kısa açıklama */
  async function wikiFind(q){const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),9000);try{
    const r=await fetch('https://tr.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=1&gsrsearch='+encodeURIComponent(q)+'&prop=pageimages|extracts&exintro=1&explaintext=1&exsentences=2&pithumbsize=800',{signal:ac.signal});
    const pg=Object.values((await r.json()).query?.pages||{})[0];if(!pg)return null;return{title:pg.title,img:pg.thumbnail?.source||'',ext:String(pg.extract||'').slice(0,220)}}finally{clearTimeout(tm)}}
  function dismiss(){$$('.yk-bg,.yk-rpop').forEach(x=>x.remove());clearInterval(heroT)}
  return{render,soft,startLocal,startCloud,dismiss,items:()=>all(),add:o=>{const n=norm(o);put(n);return n}}})();
