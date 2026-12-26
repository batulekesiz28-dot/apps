/* 📸 Geçen yıl bugün (2026-12-26, ek 163; kullanıcı: “ana ekranda arada bir eski bir an çıkar: o gün attığınız fotoğraf, en çok güldüğünüz mesaj; dokununca o güne gidersin”).
   Sunucu eski bir güne doğrudan gidemiyor (en çok son 2000 mesaj) → her gün, her sohbetin en iyi üç anı bu cihazda saklanır:
   IndexedDB 'toplanti-ani' g['<uid>|<sohbet>|<yyyy-aa-gg>'] = [{id,u,n,t,at,sc,th?,f?,o:[önceki],s:[sonraki]}]. WhatsApp arşivleri (wa.js) o gün için doğrudan okunur.
   Puan: fotoğraf 3 · tepki veren kişi 1,5 (gülen +1) · hemen ardından gelen kahkaha 1,5 · yanıt 1. Şifreli, geçici, spoiler, tek gösterimlik ve silinen hiçbir şey girmez.
   Sıra: yıllar → 6 ay → aylar → geçen hafta (yalnız güçlü an). Günde bir an; ✕ bugünlük, “Hiç gösterme” tamamen (Ayarlar → Hesap'tan geri açılır). */
const Ani=(()=>{
  const B=()=>Chat._sn,KAP='toplanti:anikapali',GZ='toplanti:anigiz',DOL='toplanti:anidol';let DB=null;
  const db=()=>DB||(DB=new Promise((ok,no)=>{const r=indexedDB.open('toplanti-ani',1);r.onupgradeneeded=()=>r.result.createObjectStore('g');r.onsuccess=()=>ok(r.result);r.onerror=()=>{DB=null;no(r.error)}}));
  const is=(m,f)=>db().then(d=>new Promise((ok,no)=>{const q=f(d.transaction('g',m).objectStore('g'));q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)}));
  const p2=n=>String(n).padStart(2,'0'),gk=t=>{const d=new Date(t);return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())},kapali=()=>lsg(KAP,0)===1,anah=(k,g)=>Chat.uid+'|'+k+'|'+g;
  const GUL=/(?:h[aeıi]){3,}|(?:h[aeı]){2,}h?\b|[😂🤣😹]|[sdfghjkşklrtq]{6,}|\b(?:sj|kd|js|jk){2,}/iu,duz=t=>String(t||'').replace(/\s+/g,' ').trim();
  /* bir günün mesajları (eskiden yeniye) → en iyi üç an */
  function sec(l){const o=[];l.forEach((m,i)=>{if(!uygun(m))return;const re=Object.values(m.re||{}),ft=!!(m.f&&/^image\//.test(m.f.ty||'')&&m.f.th),t=m.f?B0(m):duz(m.t);if(m.f&&!ft)return;if(!m.f&&(t.length<6||/^https?:\S+$/.test(t)))return;
      let sc=(ft?3:0)+re.length*1.5+re.filter(e=>/[😂🤣😹]/u.test(e)).length;const g=new Set();for(let j=i+1;j<l.length&&j<i+5&&l[j].at-m.at<4*60e3;j++)if(l[j].u!==m.u&&!l[j].f&&GUL.test(l[j].t||'')&&duz(l[j].t).length<60)g.add(l[j].u);sc+=g.size*1.5;
      sc+=l.filter(x=>x.rp?.i===m.id).length;if(sc<3)return;if(t.length>12&&t.length<240)sc+=.5;
      const y=x=>x&&uygun(x)?{u:x.u,n:x.n,t:duz(Chat.preview?.(x)||x.t).slice(0,180)}:null;
      o.push({id:m.id,u:m.u,n:m.n,t:t.slice(0,600),at:m.at,sc,...(ft?{th:m.f.th,f:{nm:m.f.nm,sz:m.f.sz,ty:m.f.ty,w:m.f.w,h:m.f.h,id:m.f.id,np:m.f.np}}:{}),o:[l[i-1]&&m.at-l[i-1].at<30*60e3?y(l[i-1]):null].filter(Boolean),s:l.slice(i+1,i+4).filter(x=>x.at-m.at<30*60e3).map(y).filter(Boolean)})});
    return o.sort((a,b)=>b.sc-a.sc).slice(0,3)}
  const B0=m=>duz(m.t===m.f?.nm?'':m.t);
  const uygun=m=>!m.x&&!m.pend&&!m.dc&&!m.k&&!m.g&&!m.sp&&!m.lk&&typeof m.t==='string'&&!/^[\u2060-\u2069]/.test(m.t)&&!(typeof Cizim!=='undefined'&&Cizim.is(m.t))&&!/^https?:\S+\.gif/i.test(m.t)&&!(m.f&&/^①/.test(m.f.nm||''));

  /* ── biriktirme (chat.js save) ── */
  const IM=new Map(),BEK=new Map();let bt=0;
  function kayit(k,s){if(kapali()||B().lkOf(s)||Chat.vanOn?.(k))return;BEK.set(k,s);if(!bt)bt=setTimeout(()=>{bt=0;const go=()=>{const l=[...BEK];BEK.clear();l.forEach(([k,s])=>isle(k,[...s.msgs.values()]).catch(e=>console.warn('anı',e)))};window.requestIdleCallback?requestIdleCallback(go,{timeout:8e3}):go()},4e3)}
  async function isle(k,ms){const olu=new Set(),G=new Map();for(const m of ms){if(m.x){olu.add(m.id);continue}const g=gk(m.at);let a=G.get(g);if(!a)G.set(g,a=[]);a.push(m)}
    for(const m of ms)if(m.x){const g=gk(m.at);if(!G.has(g))G.set(g,[])}
    for(const[g,l]of G){const a=anah(k,g),iz=l.length+':'+l.reduce((n,m)=>n+Object.keys(m.re||{}).length*7+(m.ed?1:0),0)+':'+olu.size;if(IM.get(a)===iz)continue;IM.set(a,iz);l.sort((x,y)=>x.at-y.at);const yeni=sec(l),var_=new Set(l.map(m=>m.id)),eski=await is('readonly',s=>s.get(a))||[];
      const o=[...yeni,...eski.filter(x=>!var_.has(x.id)&&!olu.has(x.id))].sort((x,y)=>y.sc-x.sc).slice(0,3);if(JSON.stringify(o)===JSON.stringify(eski))continue;await is('readwrite',s=>o.length?s.put(o,a):s.delete(a))}}
  /* bu özellik gelmeden önceki günler: bir kez, boş zamanda, son konuşulan altı sohbetin son 300 mesajı */
  async function doldur(){if(kapali()||lsg(DOL,'')===Chat.uid||navigator.connection?.saveData||!Chat.uid)return;const l=Chat.rooms().slice(0,6);if(!l.length)return;for(const r of l){if(C.in)return;const s=B().room(r.c);if(B().lkOf(s)||Chat.vanOn?.(r.c))continue;try{await isle(r.c,await B().eski(r.c,300))}catch(e){console.warn('anı',e);return}await new Promise(r=>setTimeout(r,3500))}lss(DOL,Chat.uid)}

  /* ── bugünün anısı ── */
  function gunler(n=new Date()){const o=[],ay=(k,ad,z)=>{const d=new Date(n.getFullYear(),n.getMonth()-k,1),g=n.getDate();if(g>new Date(d.getFullYear(),d.getMonth()+1,0).getDate())return;d.setDate(g);o.push([gk(d),ad,z])};
    for(let y=1;y<=15;y++)ay(12*y,y===1?'Geçen yıl bugün':y+' yıl önce bugün',3);ay(6,'6 ay önce bugün',3);for(let m=11;m>1;m--)if(m!==6)ay(m,m+' ay önce bugün',3);ay(1,'Geçen ay bugün',3);const h=new Date(n);h.setDate(h.getDate()-7);o.push([gk(h),'Geçen hafta bugün',4.5]);return o}
  function waBak(g){const o=[];for(const w of lsg('toplanti:walist',[])||[]){if(!w?.id||gk(w.from)>g||gk(w.to)<g)continue;const l=(lsg('toplanti:wa:'+w.id,[])||[]).filter(m=>gk(m.at)===g&&!/aktarılmadı\)$/.test(m.t)).map((m,i)=>({id:w.id+'-'+i,u:m.n===w.me?Chat.uid:'wa:'+m.n,n:m.n,t:m.t,at:m.at,re:{}}));for(const x of sec(l))o.push({...x,wa:w.id,ad:w.t})}return o}
  let AN=null,AG='',SU=null;const bul=()=>SU||(SU=bul0().finally(()=>SU=null));
  async function bul0(){const g=gk(Date.now());if(AG===g||kapali())return;let r=null;try{const ks=Chat.rooms().map(r=>r.c).filter(k=>!B().lkOf(B().room(k))&&!Chat.locked?.(k));
      const tum=await is('readonly',s=>s.getAllKeys());const byG=new Map();for(const a of tum){const[u,k,d]=String(a).split('|');if(u!==Chat.uid||!ks.includes(k))continue;(byG.get(d)||byG.set(d,[]).get(d)).push([a,k])}
      dis:for(const[d,ad,en]of gunler()){let l=[];for(const[a,k]of byG.get(d)||[])for(const x of await is('readonly',s=>s.get(a))||[])l.push({...x,k,a});l.push(...waBak(d));l=l.filter(x=>x.sc>=en&&!(x.u&&People.isBlk?.(x.u))).sort((x,y)=>y.sc-x.sc);
        for(const x of l.slice(0,4)){if(x.k&&!await duruyor(x))continue;r={...x,ne:ad,g:d};break dis}}}catch(e){console.warn('anı',e)}
    if(kapali())return;AG=g;AN=r;if(r)try{Chat.onChange?.()}catch{}}
  /* arada silinmiş olabilir: göstermeden önce mesajın kendisine bakılır (çevrimdışıysa gösterilmez) */
  async function duruyor(x){try{const d=await Promise.race([B().db().then(f=>B().col(f,x.k,'msgs').doc(x.id).get()),new Promise((_,n)=>setTimeout(n,6e3))]);if(d.exists&&d.data().x!==true)return true;const l=(await is('readonly',s=>s.get(x.a))||[]).filter(y=>y.id!==x.id);await is('readwrite',s=>l.length?s.put(l,x.a):s.delete(x.a))}catch{}return false}
  const goster=()=>!kapali()&&AN&&AG===gk(Date.now())&&lsg(GZ,'')!==AG?AN:null,yer=x=>x.wa?x.ad:B().titleOf(x.k)||'Sohbet',kim=x=>x.u===Chat.uid?'Sen':x.u&&!/^wa:/.test(x.u)&&People.nameOf(x.u)||x.n||'Biri';
  const kart=(x,c)=>`<div class="an ${c}"><button type="button" class="an-a" data-an="ac">${x.th?`<img src="${esc(x.th)}" alt="">`:''}<span><b>${x.ne}</b><small class="an-m">${x.t?`${esc(kim(x))}: ${esc(x.t)}`:esc(kim(x))+' bu fotoğrafı attı'}</small><small>${esc(yer(x))}</small></span></button><button type="button" class="an-x" data-an="x" aria-label="Bu anıyı bugün gizle" data-tip="Bugün gizle">${ic('x')}</button></div>`;
  const html=()=>{const x=goster();return x?kart(x,'an-h'):''},tel=()=>{const x=goster();return x?kart(x,'an-t')+'\u0001':''};

  function pencere(){const x=AN;if(!x)return;$('.sh-bg.ans')?.remove();const bg=document.createElement('div');bg.className='sh-bg ans';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label',x.ne);const geri=document.activeElement;
    const sat=(m,c='')=>`<p class="an-s${m.u===Chat.uid?' me':''}${c}"><small>${esc(kim(m))}</small>${m.t?`<span>${esc(m.t)}</span>`:''}</p>`;
    bg.innerHTML=`<div class="sh"><div class="sh-h"><h2>${x.ne}</h2><button type="button" class="sd-x" data-an="kap" aria-label="Kapat">${ic('x')}</button></div><div class="sh-b"><p class="hint" style="margin:0 0 14px">${new Date(x.at).toLocaleDateString('tr',{day:'numeric',month:'long',year:'numeric',weekday:'long'})} · ${esc(yer(x))}</p>
      ${x.th?`<img class="an-f" src="${esc(x.th)}" alt="${esc(kim(x))} attı" style="aspect-ratio:${(x.f?.w|0)||4}/${(x.f?.h|0)||3}">`:''}<div class="an-l">${(x.th?[]:x.o||[]).map(m=>sat(m)).join('')}${x.th&&!x.t?'':sat(x,' bu')}${(x.s||[]).map(m=>sat(m)).join('')}</div>
      <div class="an-d">${x.wa?`<button type="button" class="btn sec" data-an="wa">Arşivi aç</button>`:`<button type="button" class="btn pri" data-an="at">Sohbete at</button><button type="button" class="btn sec" data-an="git">Sohbette göster</button>`}</div></div></div>`;
    const key=e=>{if(e.key==='Escape'){e.stopPropagation();kapat()}},kapat=()=>{removeEventListener('keydown',key,true);outAnim(bg);try{geri?.isConnected&&geri.focus()}catch{}};addEventListener('keydown',key,true);
    bg.addEventListener('click',e=>{const k=e.target.closest('[data-an]')?.dataset.an;if(e.target===bg||k==='kap'){kapat();return}if(!k)return;const go=()=>People.go(x.k.startsWith('dm:')?'dm='+x.k.slice(3).split('_').find(u=>u!==Chat.uid):'sohbet='+x.k);
      if(k==='wa'){kapat();WaArsiv.open(x.wa,x.at);return}if(k==='at'){kapat();const id=Chat.send(x.k,x.ne+' 📸',null,{rpr:{i:x.id,n:kim(x)==='Sen'?String(C.name||x.n||'').slice(0,40):kim(x).slice(0,40),t:(x.t||'📷 Fotoğraf').slice(0,300)}});if(id)go()}else if(k==='git'){kapat();go();setTimeout(()=>Chat.goAt?.(x.k,x.id,x.at),700)}});
    document.body.append(bg);if(!RM())$('.sh',bg).animate([{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0'}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'});$('.sd-x',bg).focus();
    /* küçük resim hemen, aslı gelince yerine geçer */if(x.f)B().blobOf(x.k,x.f).then(u=>{const i=$('.an-f',bg);if(i)i.src=u}).catch(()=>{})}
  function gizle(){document.activeElement?.blur?.();/* odak bölümün içindeyse ana ekran yenilenmez */lss(GZ,AG);const ciz=()=>{try{Chat.onChange?.()}catch{}};ciz();toast('Bu anı bugün gizlendi','Hiç gösterme',()=>{ac(false);toast('Anılar kapandı. Ayarlar → Hesap’tan açabilirsin.')})}
  function ac(b){if(b){try{localStorage.removeItem(KAP);localStorage.removeItem(GZ)}catch{}AG='';bul()}else{lss(KAP,1);AN=null;AG='';IM.clear();is('readwrite',s=>s.clear()).catch(()=>{});try{localStorage.removeItem(DOL)}catch{}}try{Chat.onChange?.()}catch{}}
  document.addEventListener('click',e=>{const b=e.target.closest?.('.an [data-an]');if(!b)return;b.dataset.an==='x'?gizle():pencere()});
  Chat.onKayit=(k,s)=>{try{Kapsul.kayit(k,s)}catch(e){console.warn('kapsül',e)}kayit(k,s)};
  setTimeout(bul,6e3);setTimeout(()=>doldur().then(()=>{if(!AN){AG='';bul()}}).catch(()=>{}),25e3);setInterval(()=>{if(!document.hidden&&AG!==gk(Date.now()))bul()},10*60e3);
  const ayar=()=>`<div class="opt" style="margin-top:6px"><div><b>Geçen yıl bugün</b><small>Ana ekranda arada bir eski bir fotoğraf ya da mesaj çıkar.</small></div><button class="sw" role="switch" data-a="ani" aria-checked="${!kapali()}" aria-label="Geçen yıl bugün"></button></div>`;
  return{kayit,html,tel,ac,ayar,get acik(){return!kapali()},pencere,_sec:sec,_isle:isle,_bul:async()=>{await SU;AG='';return bul()},_gun:gunler,_doldur:doldur}})();
