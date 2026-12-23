/* Profil açıklaması + bağlantılar (2026-12-23, kullanıcı: “profilimize açıklama, bağlantı koyma tuşu ekle”).
   Saklama: yayındaki sunucu kuralı profil belgesine yeni alan kabul etmiyor → kişiye özgü kodlu toplanti/<kod>/msgs içine, sahibinin imzasıyla
   (kural: u = giriş yapan kişi, taklit edilemez) tek mesaj: t = ÖNEK + JSON {b: açıklama ≤160, l: [{t: ad ≤30, u: adres}] ≤5}. Okuyan, o kişinin yazdığı en yenisini alır;
   yenisi yazılınca eskiler silinir. Kendi kopyan toplanti:bio (girişten önce kurulumda yazıldıysa `d:1` → girince gönderilir). Adresler sadece http/https. */
window.Bio=(()=>{
  const K='toplanti:bio',PX='\u2063bio1:',MX=5,BX=160;
  const get=()=>{try{return JSON.parse(localStorage.getItem(K)||'null')}catch{return null}},put=v=>{try{localStorage.setItem(K,JSON.stringify(v))}catch{}};
  const code=u=>{let h=2166136261;for(const c of 'bio:'+u)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;let x=h.toString(36).toUpperCase();for(const c of u.slice(-4))x+=(c.charCodeAt(0)%36).toString(36).toUpperCase();return x.slice(-6).padStart(6,'B')};
  /* “instagram.com/ali” → https://…; olmazsa '' */
  function url(s){s=String(s||'').trim();if(!s||s.length>300)return'';if(/^[a-z][a-z0-9+.-]*:/i.test(s)&&!/^https?:/i.test(s)&&!/^[^/:]+\.[^/:]+:\d/.test(s))return'';if(!/^https?:\/\//i.test(s))s='https://'+s.replace(/^\/+/,'');
    try{const u=new URL(s);if(!/^https?:$/.test(u.protocol)||u.username||u.password||!/^[^.\s]+(\.[^.\s]+)+$/.test(u.hostname))return'';return u.href}catch{return''}}
  const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch{return''}},path=u=>{try{const x=new URL(u),p=decodeURIComponent(x.pathname).replace(/\/$/,'');return host(u)+(p.length>1&&p.length<28?p:'')}catch{return host(u)}};
  const NM={'instagram.com':'Instagram','youtube.com':'YouTube','youtu.be':'YouTube','tiktok.com':'TikTok','x.com':'X','twitter.com':'X','github.com':'GitHub','steamcommunity.com':'Steam','twitch.tv':'Twitch','open.spotify.com':'Spotify','discord.gg':'Discord','discord.com':'Discord','linkedin.com':'LinkedIn','facebook.com':'Facebook','reddit.com':'Reddit','t.me':'Telegram','wa.me':'WhatsApp','pinterest.com':'Pinterest','letterboxd.com':'Letterboxd'};
  const name=u=>NM[host(u).replace(/^m\./,'')]||host(u);
  const cln=o=>({b:String(o?.b||'').replace(/\r/g,'').replace(/\n{3,}/g,'\n\n').trim().slice(0,BX),l:(Array.isArray(o?.l)?o.l:[]).map(x=>({t:String(x?.t||'').replace(/\s+/g,' ').trim().slice(0,30),u:url(x?.u)})).filter(x=>x.u).slice(0,MX)});
  const dec=t=>{if(typeof t!=='string'||!t.startsWith(PX))return null;try{return cln(JSON.parse(t.slice(PX.length)))}catch{return null}};
  const ref=async u=>(await Chat.db()).collection('toplanti').doc(code(u)).collection('msgs');
  const mine=()=>cln(get()||{}),C=new Map();
  async function fetch1(u){const s=await(await ref(u)).orderBy('at','desc').limit(12).get();for(const d of s.docs){const x=d.data();if(x.u!==u||x.x)continue;const v=dec(x.t);if(v)return v}return{b:'',l:[]}}
  /* kendi: yereldeki hemen döner, bulut arkadan tazeler (öbür cihazda değiştirdiysen) */
  function of(u){if(!u)return Promise.resolve({b:'',l:[]});const c=C.get(u);if(c&&Date.now()-c.at<3*60e3)return Promise.resolve(c.v);
    return fetch1(u).then(v=>{if(u===Chat.uid){const g=get();if(g?.d)return mine();put(v)}C.set(u,{v,at:Date.now()});return v}).catch(()=>c?.v||(u===Chat.uid?mine():{b:'',l:[]}))}
  const cached=u=>u===Chat.uid?mine():C.get(u)?.v||null;
  const nid=()=>Array.from(crypto.getRandomValues(new Uint8Array(20)),b=>(b%36).toString(36)).join('');
  /* true → herkes görüyor, false → şimdilik bu cihazda (giriş yok / internet yok; sonra `sync` gönderir) */
  async function save(o){const v=cln(o),u=Chat.uid;put({...v,d:1});if(!u||!People.signed)return false;
    try{const R=await ref(u),old=(await R.orderBy('at','desc').limit(12).get()).docs.filter(d=>{const x=d.data();return x.u===u&&!x.x});
      await R.doc(nid()).set({u,n:'bio',t:PX+JSON.stringify(v),at:(firebase.firestore?.FieldValue||CFS.FieldValue).serverTimestamp(),re:{}});put(v);C.set(u,{v,at:Date.now()});
      for(const d of old){const x=d.data();d.ref.set({u:x.u,n:x.n,t:'',at:x.at,re:{},x:true}).catch(()=>{})}return true}
    catch(e){console.warn('açıklama kaydedilemedi',e?.code||e);return false}}
  const sync=()=>{const g=get();if(g?.d&&People.signed)save(g)};
  const e_=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  /* ── düzenleyici: profil penceresi ve ilk kurulum aynı alanları kullanır ── */
  const row=(x={})=>`<div class="bio-r"><input class="in bio-u" type="text" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" maxlength="300" placeholder="Bağlantı (instagram.com/…)" aria-label="Bağlantı adresi" value="${e_(x.u||'')}"><input class="in bio-t" maxlength="30" placeholder="Adı (isteğe bağlı)" aria-label="Bağlantının görünen adı" value="${e_(x.t||'')}"><button type="button" class="bio-x" data-bio="rm" aria-label="Bağlantıyı kaldır">${ic('x')}</button></div>`;
  const editHTML=(v=mine())=>`<div class="bio-e"><label class="lb" for="bioB">Açıklama <small class="bio-n"></small></label><textarea class="in bio-b" id="bioB" rows="2" maxlength="${BX}" placeholder="Kendinden kısaca bahset">${e_(v.b)}</textarea>
    <span class="lb">Bağlantılar</span><div class="bio-l">${v.l.map(row).join('')}</div><button type="button" class="btn sec sm bio-add" data-bio="add">＋ Bağlantı ekle</button><p class="msg err bio-m" role="alert"></p></div>`;
  function wire(r){const E=r.querySelector('.bio-e');if(!E||E._w)return;E._w=1;const b=E.querySelector('.bio-b'),n=E.querySelector('.bio-n'),A=E.querySelector('.bio-add'),L=E.querySelector('.bio-l');
    const up=()=>{n.textContent=b.value.length?`${b.value.length}/${BX}`:'';b.style.height='auto';b.style.height=Math.min(150,b.scrollHeight+2)+'px';A.hidden=L.children.length>=MX};up();
    b.addEventListener('input',up);E.addEventListener('input',()=>E.querySelector('.bio-m').textContent='');
    E.addEventListener('focusout',e=>{if(e.target.matches('.bio-u')){const v=url(e.target.value);e.target.classList.toggle('bad',!!e.target.value.trim()&&!v);if(v)e.target.nextElementSibling.placeholder=name(v)}});
    E.addEventListener('click',e=>{const t=e.target.closest('[data-bio]');if(!t)return;if(t.dataset.bio==='add'){L.insertAdjacentHTML('beforeend',row());up();L.lastElementChild.querySelector('input').focus()}else{t.closest('.bio-r').remove();up();A.focus()}})}
  /* {b,l} ya da yanlış adreste null (alanı gösterir) */
  function read(r){const E=r.querySelector('.bio-e');if(!E)return mine();const l=[];for(const x of E.querySelectorAll('.bio-r')){const i=x.querySelector('.bio-u'),v=i.value.trim();if(!v)continue;const u=url(v);if(!u){i.classList.add('bad');E.querySelector('.bio-m').textContent='Bu bağlantı geçerli değil. Örnek: instagram.com/adin';i.focus();return null}l.push({u,t:x.querySelector('.bio-t').value})}
    return cln({b:E.querySelector('.bio-b').value,l})}
  const same=(a,b)=>JSON.stringify(cln(a))===JSON.stringify(cln(b));
  /* ── profil kartı ── */
  const link='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',plus='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg>';
  function card(bg,u,own,edit){const top=bg.querySelector('.pc-bio'),lk=bg.querySelector('.pc-lks');if(!top||!lk)return;
    const paint=v=>{if(!top.isConnected)return;top.innerHTML=v?.b?own?`<button type="button" class="pc-bt" data-bioe="b" aria-label="Açıklamayı düzenle">${e_(v.b)}</button>`:`<p class="pc-bt">${e_(v.b)}</p>`:own?'<button type="button" class="pc-ba" data-bioe="b">＋ Açıklama ekle</button>':'';
      lk.innerHTML=(v?.l||[]).map(x=>`<a class="gi-r" href="${e_(x.u)}" target="_blank" rel="noopener noreferrer nofollow ugc"><span class="gi-e" aria-hidden="true">${link}</span><span class="gi-x"><b>${e_(x.t||name(x.u))}</b><small>${e_(path(x.u))}</small></span></a>`).join('')+(own&&(v?.l||[]).length<MX?`<button type="button" class="gi-r" data-bioe="l"><span class="gi-e" aria-hidden="true">${plus}</span><span class="gi-x"><b>Bağlantı ekle</b></span></button>`:'')};
    paint(cached(u));of(u).then(paint);bg.addEventListener('click',e=>{const b=e.target.closest('[data-bioe]');if(b){e.stopPropagation();edit(b.dataset.bioe)}})}
  return{of,cached,mine,save,sync,url,name,editHTML,wire,read,same,card,_code:code,_dec:dec,PX}})();
