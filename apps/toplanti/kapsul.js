/* ⏳ Zaman kapsülü (2026-12-26, ek 163; kullanıcı: “Gruba mesaj, fotoğraf ya da ses gömersiniz: 31 Aralık 2027'de açılsın. O güne kadar yalnız kilitli bir kutu görünür, günü gelince herkese aynı anda açılır”).
   Sohbete giden düz bir mesaj: \u2067⏳ Zaman kapsülü \n Açılış: … \n ⏱<açılış ms>|<içindekiler m f s>|<gömülme ms>|<anahtar>|<şifreli içerik>. Sunucu kuralı değişmedi.
   İçerik {t metin, l:[{nm,ty,sz,w,h,d,id,np}]} AES-GCM ile kapalı; fotoğraf ve ses parçaları da aynı anahtarla şifrelenip files/<id>_<i> içine yazılır.
   Anahtar mesajın içinde: gününden önce uygulama açmaz, ama bu kasa değildir (kodla uğraşan biri açabilir) — karşılığında kapsül kimseye bağlı kalmadan kesin açılır.
   Günü gelince: gömenin kaydı (Sonra, kz:1) aynı metni <id>ac kimliğiyle yeniden yollar → sohbetin altında açılır ve bildirim gider (son 60 günde sunucudan, yoksa gömenin cihazından).
   Ayrıca kapsülü görmüş her cihaz `toplanti:kapsul` kaydından kendisi haber verir; o kayıt içeriği de taşır → eski mesaj yüklenmeden pencerede açılır. */
const Kapsul=(()=>{
  const K='toplanti:kapsul',IM='\u2067',B=()=>Chat._sn,RX=/\n⏱(\d{12,14})\|([mfs]{1,3})\|(\d{12,14})\|([A-Za-z0-9+/=]{20,48})\|(\d+\.[\s\S]+)$/,MXT=1200,MXD=10*365.25*864e5;
  const all=()=>{const o=lsg(K,{});return o&&typeof o==='object'&&!Array.isArray(o)?o:{}},put=o=>{const l=Object.entries(o);if(l.length>60)l.sort((a,b)=>(a[1].ac?0:1)-(b[1].ac?0:1)||a[1].at-b[1].at).splice(0,l.length-60);lss(K,Object.fromEntries(l))},set=(a,p)=>{const o=all();if(o[a]){Object.assign(o[a],p);put(o)}};
  const MZ=new Map();function of(t){if(typeof t!=='string'||t[0]!==IM)return null;let r=MZ.get(t);if(r)return r;const z=RX.exec(t);if(!z)return null;r={at:+z[1],ic:z[2],g:+z[3],key:z[4],b:z[5],a:z[4].replace(/\W/g,'').slice(0,16)};if(MZ.size>200)MZ.clear();MZ.set(t,r);return r}
  const gun=at=>new Date(at).toLocaleDateString('tr',{day:'numeric',month:'long',year:'numeric'}),tam=at=>gun(at)+' '+new Date(at).toLocaleTimeString('tr',{hour:'2-digit',minute:'2-digit'}),ICN={m:'mesaj',f:'fotoğraf',s:'ses'},ici=q=>[...q.ic].map(k=>ICN[k]).join(', ');
  const kalan=at=>{const d=at-Date.now(),s=Math.ceil(d/1000),m=Math.ceil(d/60e3),h=Math.floor(d/3600e3),g=Math.round((new Date(at).setHours(0,0,0,0)-new Date().setHours(0,0,0,0))/864e5);
    return d<=0?'açılabilir':s<=60?s+' saniye kaldı':m<60?m+' dakika kaldı':h<24?h+' saat '+Math.floor(d%3600e3/60e3)+' dakika kaldı':g===1?'yarın açılacak':g+' gün kaldı'};
  const acik=q=>!!all()[q.a]?.ac;
  const ozet=t=>{const q=of(t);return q?Date.now()<q.at?'⏳ Zaman kapsülü · '+gun(q.at):'⏳ Zaman kapsülü açıldı':'⏳ Zaman kapsülü'};

  /* ── içerik: aç / kapat ── */
  const imp=k=>crypto.subtle.importKey('raw',Uint8Array.from(atob(k),c=>c.charCodeAt(0)),'AES-GCM',false,['encrypt','decrypt']),IC=new Map(),UR=new Map();
  function coz(q){let p=IC.get(q.a);if(!p){p=(async()=>JSON.parse(new TextDecoder().decode(await Kilit.unbox(await imp(q.key),Kilit.dec15(q.b)))))();IC.set(q.a,p);p.then(o=>p.o=o,()=>IC.delete(q.a))}return p}
  function dosya(k,q,f){let p=UR.get(f.id);if(!p){p=(async()=>{const d=await B().db(),key=await imp(q.key),l=await Promise.all(Array.from({length:f.np},(_,i)=>B().col(d,k,'files').doc(f.id+'_'+i).get()));if(l.some(x=>!x.exists))throw Error('eksik');
      return URL.createObjectURL(new Blob(await Promise.all(l.map(x=>Kilit.unbox(key,Uint8Array.from(atob(String(x.data().d||'')),c=>c.charCodeAt(0))))),{type:f.ty}))})();UR.set(f.id,p);p.then(u=>p.u=u,()=>UR.delete(f.id))}return p}

  /* ── kart ── */
  /* metal bir kapsül: kapak + saatli gövde; açılınca kapak kalkar */
  const KP=`<svg class="kz-k" viewBox="0 0 40 44" aria-hidden="true"><g class="kz-gv"><path d="M7 17h26v18a6 6 0 0 1-6 6H13a6 6 0 0 1-6-6z" fill="#8F97AB"/><path d="M7 17h8v24h-2a6 6 0 0 1-6-6z" fill="#B7BECE"/><circle cx="20" cy="29" r="7.2" fill="#1B1D26"/><path d="M20 25v4.2l2.7 1.8" fill="none" stroke="#FFC861" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></g><g class="kz-kp"><path d="M10 12a10 9 0 0 1 20 0z" fill="#8F97AB"/><path d="M10 12a10 9 0 0 1 7-8.6V12z" fill="#B7BECE"/><rect x="5" y="11.5" width="30" height="5.6" rx="2.2" fill="#F0B24A"/><rect x="5" y="11.5" width="10" height="5.6" rx="2.2" fill="#FFD07A"/></g></svg>`;
  function html(k,q,yeni){const now=Date.now(),ac=now>=q.at&&acik(q);
    if(!ac){const hz=now>=q.at;return`<span class="kz${hz?' hz':''}" data-kz="${q.a}" data-kzk="${esc(k)}" data-at="${q.at}">${KP}<span class="kz-t"><b>${hz?'Zaman kapsülü açıldı':'Zaman kapsülü'}</b><small>${hz?gun(q.g)+' günü gömüldü':tam(q.at)}</small><small>${hz?'İçinde: '+ici(q):`<em>${kalan(q.at)}</em> · ${ici(q)}`}</small></span>${hz?`<button type="button" class="kz-b" data-kza="${q.a}">Kapsülü aç</button>`:''}</span>`}
    const o=IC.get(q.a)?.o;if(!o&&!q.boz&&!IC.has(q.a))coz(q).then(()=>tazele(k,q.a),()=>tazele(k,q.a,1));
    return`<span class="kz ac${yeni?' yn':''}" data-kz="${q.a}" data-kzk="${esc(k)}"><small class="kz-g">${KP}${gun(q.g)} günü gömüldü</small>${o?(o.t?`<span class="kz-m">${esc(o.t)}</span>`:'')+(o.l||[]).map((f,i)=>/^image\//.test(f.ty)?foto(k,q,f,i):ses(f,i)).join(''):q.boz?'<span class="kz-m">Bu kapsül okunamadı.</span>':'<span class="kz-m kz-bk">Açılıyor…</span>'}</span>`}
  function foto(k,q,f,i){const p=UR.get(f.id);if(!p)dosya(k,q,f).then(()=>tazele(k,q.a),()=>{const e=$$(`[data-kz="${q.a}"] .kz-f`);e.forEach(x=>{x.dataset.h=1;x.setAttribute('aria-label','Fotoğraf yüklenemedi, yeniden dene')})});
    return`<button type="button" class="kz-f" data-kzf="${i}" aria-label="Fotoğrafı büyüt" style="aspect-ratio:${(f.w|0)||4}/${(f.h|0)||3}">${p?.u?`<img src="${esc(p.u)}" alt="Kapsüldeki fotoğraf">`:''}</button>`}
  const sn=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');let CA=null;
  const OK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>',DR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg>';
  const ses=(f,i)=>{const on=CA?.id===f.id&&!CA.a.paused;return`<span class="kz-s" data-kzid="${esc(f.id)}"><button type="button" data-kzs="${i}" aria-label="${on?'Durdur':'Sesi dinle'}">${on?DR:OK}</button><i><b style="scale:${CA?.id===f.id?CA.p:0} 1"></b></i><small>${sn(CA?.id===f.id?CA.a.currentTime:f.d||0)}</small></span>`};
  function sesCiz(){if(!CA)return;const f=CA.f,on=!CA.a.paused;CA.p=Math.min(1,CA.a.currentTime/(f.d||CA.a.duration||1));$$(`[data-kzid="${CSS.escape(f.id)}"]`).forEach(e=>{const b=$('button',e);if(b.dataset.on!==String(on)){b.dataset.on=on;b.innerHTML=on?DR:OK;b.setAttribute('aria-label',on?'Durdur':'Sesi dinle')}$('b',e).style.scale=CA.p+' 1';$('small',e).textContent=sn(CA.a.currentTime||f.d||0)})}
  async function cal(k,q,f){if(CA?.id===f.id){CA.a.paused?CA.a.play():CA.a.pause();return}CA?.a.pause();let u;try{u=await dosya(k,q,f)}catch{toast('Ses yüklenemedi, internetini kontrol et');return}const a=new Audio(u);CA={id:f.id,a,f,p:0};for(const t of['timeupdate','play','pause'])a.addEventListener(t,sesCiz);a.addEventListener('ended',()=>{a.currentTime=0;sesCiz()});a.play().catch(()=>{})}
  /* aynı kapsül hem sohbette hem pencerede açık olabilir → yerinde yenilenir */
  function tazele(k,a,boz){const r=bul(k,a);if(r&&boz)r.boz=1;$$(`[data-kz="${a}"]`).forEach(e=>{if(r)e.outerHTML=html(k,r)});if(r)B().sched(k)}
  function bul(k,a){const x=all()[a];if(x)return of(x.t);for(const m of B().room(k).msgs.values()){const q=of(m.t);if(q?.a===a)return q}return null}
  /* cihazın saati ileri alınmış olabilir: sayfanın geldiği sunucunun saatine bir kez bakılır (çevrimdışıysa cihaza güvenilir) */
  async function erken(at){try{const r=await Promise.race([fetch(location.pathname+'?saat='+Date.now(),{method:'HEAD',cache:'no-store'}),new Promise((_,n)=>setTimeout(n,2500))]),d=Date.parse(r.headers.get('date')||'');return!!d&&d+(+r.headers.get('age')||0)*1000<at-15*60e3}catch{return false}}
  async function ac(el,k,a){const q=bul(k,a);if(!q||Date.now()<q.at||el.classList.contains('gd'))return;el.classList.add('gd');
    const[e]=await Promise.all([erken(q.at),coz(q).catch(()=>q.boz=1),new Promise(r=>setTimeout(r,RM()?0:620))]);if(e){el.classList.remove('gd');toast('Daha zamanı gelmedi. Cihazının saati ileri görünüyor.');return}
    const o=all();o[a]={...(o[a]||kayitYap(k,'',q,'')),ac:1,hab:1};if(!o[a].t)delete o[a].t;put(o);AC.add(a);$$(`[data-kz="${a}"]`).forEach(x=>x.outerHTML=html(k,q,1));B().sched(k);try{Bil.play?.('notify')}catch{}try{navigator.vibrate?.(18)}catch{}}
  const AC=new Set(),kayitYap=(k,id,q,t,u='')=>({k,id,u,at:q.at,t});

  /* ── gördüğün kapsüller (chat.js save → kayit) ── */
  function kayit(k,s){let o=null;for(const m of s.msgs.values()){if(m.x){const y=Object.entries(o||all()).find(([,r])=>r.id===m.id);if(y){o=o||all();delete o[y[0]];Sonra.cancel?.(m.id+'ac')}continue}
      if(typeof m.t!=='string'||m.t[0]!==IM||m.pend||m.sp)continue;const q=of(m.t);if(!q)continue;const r=(o||all())[q.a];if(r?.t&&(r.id===m.id||m.id===r.id+'ac'))continue;
      o=o||all();o[q.a]={...(r||{}),k,id:m.id.endsWith('ac')?m.id.slice(0,-2):m.id,u:m.u,at:q.at,t:m.t,hab:r?.hab||(Date.now()>=q.at?1:0)}}
    if(o)put(o)}
  function sil(m){const q=of(m?.t);if(!q)return;const o=all();delete o[q.a];put(o);Sonra.cancel?.(m.id+'ac')}
  /* günü gelenler: önce gönderenin mesajı gelsin diye kısa bekleme; o geldiyse ayrıca söylenmez */
  function tik(){const o=all(),n=Date.now();let d=false;for(const[a,r]of Object.entries(o)){if(r.hab||r.ac||n<r.at+25e3)continue;r.hab=1;d=true;if(!Chat.rooms().some(x=>x.c===r.k)&&!r.k.startsWith('dm:')||B().room(r.k).msgs.has(r.id+'ac'))continue;
      try{Bil.play?.('notify')}catch{}toast('⏳ Zaman kapsülü açıldı · '+(B().titleOf(r.k)||'Sohbet'),'İçine bak',()=>pencere(a),12e3);if(document.hidden&&!Bil.pushOK)try{Bil.show('⏳ Zaman kapsülü açıldı',B().titleOf(r.k)||'',{tag:'tp-kz'+a,url:location.origin+location.pathname})}catch{}}
    if(d){put(o);try{Chat.onChange?.()}catch{}}}
  setInterval(tik,20e3);setTimeout(tik,5000);
  /* geri sayım: son gün dakikayla, son dakika saniyeyle; bitince düğme gelir */
  setInterval(()=>{if(document.hidden)return;$$('.kz[data-at]:not(.hz)').forEach(e=>{const at=+e.dataset.at,k=e.dataset.kzk,q=bul(k,e.dataset.kz);if(Date.now()>=at){if(q){e.outerHTML=html(k,q);B().sched(k)}return}const m=$('em',e),t=kalan(at);if(m&&m.textContent!==t)m.textContent=t})},1000);

  /* ── pencere (bildirimden, ana ekrandan) ── */
  function kabuk(ad,ic_,cls,ici){$('.sh-bg.'+cls)?.remove();const bg=document.createElement('div');bg.className='sh-bg '+cls;bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label',ad);const geri=document.activeElement;
    bg.innerHTML=`<div class="sh"><div class="sh-h"><h2>${esc(ad)}</h2><button type="button" class="sd-x" data-kzx aria-label="Kapat">${ic('x')}</button></div><div class="sh-b">${ic_}</div></div>`;
    const key=e=>{if(e.key==='Escape'){e.stopPropagation();kapat()}else if(e.key==='Tab'){const l=$$('button,input,textarea,[tabindex="0"]',bg).filter(x=>x.offsetParent&&!x.disabled),i=l.indexOf(document.activeElement);if(l.length&&(e.shiftKey?i<=0:i===l.length-1)){e.preventDefault();l[e.shiftKey?l.length-1:0].focus()}}},kapat=()=>{removeEventListener('keydown',key,true);ici?.();outAnim(bg);try{geri?.isConnected&&geri.focus()}catch{}};addEventListener('keydown',key,true);
    bg.addEventListener('click',e=>{if(e.target===bg&&!bg.dataset.dolu||e.target.closest('[data-kzx]'))kapat()});document.body.append(bg);if(!RM())$('.sh',bg).animate([{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0'}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'});return{bg,kapat}}
  function pencere(a){const r=all()[a],q=r&&of(r.t);if(!q)return;const p=kabuk('Zaman kapsülü',`<p class="hint" style="margin:0 0 12px">${esc(B().titleOf(r.k)||'Sohbet')}</p><div class="kz-p">${html(r.k,q)}</div>`,'kzp');$('.kz-b,.sd-x',p.bg)?.focus()}

  /* ── gömme penceresi ── */
  const p2=n=>String(n).padStart(2,'0'),gb=t=>new Date(t).setHours(0,0,0,0),hg=t=>new Date(t).toLocaleDateString('tr',{weekday:'long'});
  /* “6 gün sonra”, “1 yıl 2 ay sonra” */
  function sonra(at){const n=new Date(),d=new Date(at),m=Math.ceil((at-n)/60e3),g=Math.round((gb(at)-gb(n))/864e5);if(m<=0)return'geçmişte kaldı';if(g<=0)return m<60?m+' dakika sonra':Math.floor(m/60)+' saat sonra';if(g===1)return'yarın';if(g<60)return g+' gün sonra';
    const son=d.getDate()===new Date(d.getFullYear(),d.getMonth()+1,0).getDate(),ay=(d.getFullYear()-n.getFullYear())*12+d.getMonth()-n.getMonth()-(d.getDate()<n.getDate()&&!son?1:0),y=Math.floor(ay/12),k=ay%12;return[y&&y+' yıl',k&&k+' ay'].filter(Boolean).join(' ')+' sonra'}
  /* ── gün ve saat tamburu (kullanıcı 2026-12-26: “modern duran, Apple tarzı, kolay seçilmeli”) ──
     Beş sütun tek tamburda: gün, ay, yıl, saat, 5'er dakika. Pencerenin içinde durur, ayrı sayfa ve “Tamam” yok.
     Sütun gerçek kaydırmadır (telefonda kendi ivmesi, scroll-snap); harf `b` içinde silindire oturtulur (`span` dönmez: yapışma ona bakar).
     Yıl dışındaki sütunlar döngüdür: liste `kp` kez yazılır, durunca ortadaki kopyaya sessizce dönülür. Olmayan gün ya da geçmiş an seçilirse durunca en yakın geçerliye döner. */
  function tambur(kap,ilk,degisti){const AD=[...Array(12)].map((_,i)=>new Date(2024,i,1).toLocaleDateString('tr',{month:'long'})),y0=new Date().getFullYear(),enC=()=>Date.now()+MXD,ADM=5*60e3,enE=()=>Math.ceil((Date.now()+90e3)/ADM)*ADM;
    const T=[['g','Gün',31,5,i=>i+1],['a','Ay',12,7,i=>AD[i]],['y','Yıl',11,1,i=>y0+i],['s','Saat',24,5,p2],['d','Dakika',12,9,i=>p2(i*5)]],W={},el=document.createElement('div');el.className='kz-tb';el.setAttribute('role','group');el.setAttribute('aria-label','Açılacağı gün ve saat');
    el.innerHTML=T.map(([k,ad,n,kp,y])=>`<div class="kz-w" data-w="${k}" tabindex="0" role="spinbutton" aria-label="${ad}">${[...Array(n*kp)].map((_,i)=>`<span><b>${y(i%n)}</b></span>`).join('')}</div>`).join('');kap.append(el);
    const sonG=(y,a)=>new Date(y,a+1,0).getDate(),oku=()=>{const v=k=>W[k].v,y=y0+v('y'),a=v('a');return+new Date(y,a,Math.min(v('g')+1,sonG(y,a)),v('s'),v('d')*5)},gec=t=>Math.min(Math.max(t,enE()),Math.floor(enC()/ADM)*ADM);
    let son=0,kur=true;const haber=()=>{if(kur)return;const n=sonG(y0+W.y.v,W.a.v);if(n!==son){son=n;W.g.l.forEach((x,i)=>x.classList.toggle('yk',i%31>=n))}degisti(gec(oku()))};
    /* bütün sütunlar durunca: geçersiz an en yakın geçerliye döner */
    const dur=()=>{if(kur||Object.values(W).some(w=>w.m))return;const t=gec(oku());yolla(t)},yolla=(t,h)=>{const d=new Date(t),v={g:d.getDate()-1,a:d.getMonth(),y:d.getFullYear()-y0,s:d.getHours(),d:Math.round(d.getMinutes()/5)%12};for(const k in v)if(W[k].v!==v[k]||W[k].hd!=null||h)W[k].git(v[k],h)};
    for(const[k,,n,kp,y]of T){const w=$(`[data-w=${k}]`,el),l=[...w.children],O=W[k]={v:-1,hd:null,m:0,l};let H=0,i0=-1,z=0,raf=0,on=[],tp=0,yz='',yt=0;const ort=Math.floor(kp/2)*n,olc=()=>H=l[0].offsetHeight||36;
      const ciz=()=>{raf=0;const p=w.scrollTop/H,m=Math.round(p),yn=[];for(let i=Math.max(0,m-5);i<=Math.min(l.length-1,m+5);i++){const d=i-p,b=l[i].firstChild,a=d*.34;yn.push(b);if(Math.abs(a)>1.5){b.style.opacity=0;continue}
          b.style.transform=`translateY(${(Math.sin(a)/.34-d)*H}px) perspective(520px) rotateX(${-a}rad)`;b.style.opacity=Math.pow(Math.cos(a),1.3).toFixed(3)}
        for(const b of on)if(!yn.includes(b))b.style.opacity=0;on=yn};
      const isle=i=>{i=Math.max(0,Math.min(l.length-1,i));if(i===i0)return;l[i0]?.classList.remove('on');i0=i;l[i].classList.add('on');const v=i%n;if(v===O.v)return;O.v=v;w.setAttribute('aria-valuenow',v);w.setAttribute('aria-valuetext',String(y(v)));haber();if(O.el)try{navigator.vibrate?.(3)}catch{}};
      const bitir=()=>{O.m=0;O.hd=null;O.el=0;if(kp>1){const i=Math.round(w.scrollTop/H),h=ort+i%n;if(Math.abs(i-h)>=n){w.scrollTop=h*H;isle(h);ciz()}}dur()};
      O.git=(v,h)=>{olc();let i=v;if(kp>1){const c=O.hd??Math.round(w.scrollTop/H);i=c-c%n+v;if(i-c>n/2)i-=n;else if(c-i>n/2)i+=n;if(h||i<0||i>=l.length)i=ort+v}O.adim(i,h)};
      O.adim=(i,h)=>{i=Math.max(0,Math.min(l.length-1,i));O.hd=i;isle(i);if(h||RM()){w.scrollTop=i*H;ciz();O.hd=null;return}if(Math.abs(w.scrollTop-i*H)<1){O.hd=null;return}O.m=1;w.scrollTo({top:i*H,behavior:'smooth'});clearTimeout(z);z=setTimeout(bitir,700)};
      w.addEventListener('scroll',()=>{if(!H)return;raf||(raf=requestAnimationFrame(ciz));O.m=1;const i=Math.round(w.scrollTop/H);if(O.hd==null)isle(i);else if(Math.abs(w.scrollTop-O.hd*H)<1)O.hd=null;clearTimeout(z);z=setTimeout(()=>{if(!O.tut)bitir()},140)},{passive:true});
      w.addEventListener('touchstart',()=>{O.hd=null;O.el=O.tut=1},{passive:true});for(const t of['touchend','touchcancel'])w.addEventListener(t,()=>{O.tut=0;clearTimeout(z);z=setTimeout(bitir,160)},{passive:true});
      w.addEventListener('wheel',e=>{e.preventDefault();tp+=e.deltaMode?e.deltaY*40:e.deltaY;if(Math.abs(tp)<36)return;const x=tp>0?1:-1;tp=0;O.adim((O.hd??i0)+x)},{passive:false});
      /* fareyle tutup çevirme; kımıldamadan bırakınca dokunulan satıra gider */
      w.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button)return;e.preventDefault();w.focus({preventScroll:true});const y1=e.clientY,s1=w.scrollTop;let sy=y1,st=e.timeStamp,hz=0,oy=0;O.tut=1;O.hd=null;w.setPointerCapture(e.pointerId);
        const mv=q=>{if(!oy&&Math.abs(q.clientY-y1)<4)return;if(!oy){oy=1;w.style.scrollSnapType='none';el.classList.add('tut')}hz=(sy-q.clientY)/Math.max(1,q.timeStamp-st);sy=q.clientY;st=q.timeStamp;w.scrollTop=s1+y1-q.clientY},up=q=>{w.removeEventListener('pointermove',mv);O.tut=0;el.classList.remove('tut');let i;if(oy){if(q.timeStamp-st>80)hz=0;i=Math.round((w.scrollTop+hz*160)/H)}else{const r=w.getBoundingClientRect(),g=(q.clientY-r.top-r.height/2)*.34/H;i=i0+Math.round(Math.asin(Math.max(-1,Math.min(1,g)))/.34)}
          O.adim(i);setTimeout(()=>{w.style.scrollSnapType=''},RM()?0:500)};w.addEventListener('pointermove',mv);w.addEventListener('pointerup',up,{once:true});w.addEventListener('pointercancel',up,{once:true})});
      w.addEventListener('click',e=>{if(e.pointerType==='mouse'||e.detail===0&&!e.target.closest('span'))return;const x=e.target.closest('.kz-w span');if(x)O.adim(l.indexOf(x))});
      w.addEventListener('keydown',e=>{const x={ArrowUp:-1,ArrowDown:1,PageUp:-5,PageDown:5}[e.key],yn=e.key==='ArrowRight'?w.nextElementSibling:e.key==='ArrowLeft'?w.previousElementSibling:null;if(x)O.adim((O.hd??i0)+x);else if(yn)yn.focus();else if(/^\d$/.test(e.key)&&k!=='y'){const t=Date.now(),en=k==='g'?31:k==='a'?12:k==='s'?23:59;yz=t-yt<1200&&+(yz+e.key)<=en?yz+e.key:e.key;yt=t;const q=+yz;if(k==='d')O.git(Math.floor(q/5));else if(k==='s')O.git(q);else if(q)O.git(q-1)}else return;e.preventDefault()});
      O.ciz=ciz}
    yolla(gec(ilk),1);kur=false;haber();document.fonts?.ready.then(()=>{for(const k in W)W[k].ciz()});return{git:t=>yolla(gec(t))}}
  function hazir(){const n=new Date(),d=(y,m)=>{const x=new Date(n);x.setHours(20,0,0,0);const g=x.getDate();x.setDate(1);x.setFullYear(x.getFullYear()+y,x.getMonth()+m);x.setDate(Math.min(g,new Date(x.getFullYear(),x.getMonth()+1,0).getDate()));return x};return[['Yılbaşı',new Date(n.getFullYear()+1,0,1)],['1 ay sonra',d(0,1)],['1 yıl sonra',d(1,0)]]}
  function gom(k=Chat.cur){if(!k)return;if(typeof Kilit==='undefined'||!crypto?.subtle){toast('Bu tarayıcı kapsül açamıyor, uygulamayı güncelle');return}if(B().lkShut(B().room(k))){toast('🔒 Önce grubun şifresini gir');return}if(Chat.vanOn?.(k)){toast('Geçici sohbette kapsül saklanmaz, önce geçici sohbeti kapat');return}
    const H=hazir(),D={f:null,fu:'',s:null,su:'',sd:0};let rec=null;
    const P0=kabuk('Zaman kapsülü',`<form class="kz-fm"><div class="kz-kt"><textarea name="t" rows="3" maxlength="${MXT}" placeholder="Gelecekteki size bir şey yaz" aria-label="Kapsüle konacak mesaj"></textarea>
      <div class="kz-o" hidden></div><div class="kz-e"><button type="button" data-ke="f">${Chat.ti('img')}<span>Fotoğraf</span></button><button type="button" data-ke="s">${ic('mic')}<span>Ses kaydet</span></button><input type="file" accept="image/*" hidden></div></div>
      <div class="kz-kt kz-zm" role="group" aria-label="Ne zaman açılsın?"><div class="kz-h"><i aria-hidden="true"></i>${H.map(([n],i)=>`<button type="button" data-kh="${i}">${n}</button>`).join('')}</div></div>
      <p class="kz-n" aria-live="polite"></p>
      <p class="msg" role="status" aria-live="polite"></p><button class="btn pri">Göm</button></form>`,'kzf',()=>{kes(true);for(const u of[D.fu,D.su])if(u)URL.revokeObjectURL(u)}),bg=P0.bg,f=$('form',bg),msg=t=>$('.msg',f).textContent=t||'',dol=()=>{if(f.t.value.trim()||D.f||D.s)bg.dataset.dolu=1;else delete bg.dataset.dolu};
    /* D.at'ı tambur yazar; hazır zamanlar tamburu oraya çevirir */
    const hz=$('.kz-h',f),sec=i=>{hz.dataset.i=i;$$('[data-kh]',f).forEach((b,j)=>{b.classList.toggle('on',j===i);b.setAttribute('aria-pressed',String(j===i))})};let hdf=null;
    const degis=t=>{D.at=t;$('.kz-n',f).textContent=`${sonra(t).replace(/^./,x=>x.toLocaleUpperCase('tr'))}, ${hg(t)} günü açılır. O güne kadar kimse göremez.`;if(hdf!=null&&t===+H[hdf][1])hdf=null;sec(hdf??H.findIndex(h=>+h[1]===t));msg()},i0=new Date().getMonth()>9?0:2,tb=tambur($('.kz-zm',f),+H[i0][1],degis);
    const ek=()=>{const o=$('.kz-o',f);o.hidden=!D.f&&!D.s;o.innerHTML=(D.f?`<span class="kz-of"><img src="${esc(D.fu)}" alt="Eklediğin fotoğraf"><button type="button" data-kc="f" aria-label="Fotoğrafı çıkar">${ic('x')}</button></span>`:'')+(D.s?`<span class="kz-os"><audio src="${esc(D.su)}" controls></audio><button type="button" data-kc="s" aria-label="Sesi çıkar">${ic('x')}</button></span>`:'');dol()};
    const inp=$('input[type=file]',f);inp.addEventListener('change',async()=>{const x=inp.files[0];inp.value='';if(!x)return;msg();try{const r=await B().prep(x);if(!/^image\//.test(r.f.ty)||!r.f.w)throw 0;if(r.blob.size>25*1048576)throw 0;if(D.fu)URL.revokeObjectURL(D.fu);D.f=r;D.fu=URL.createObjectURL(r.blob);ek()}catch{msg('Bu fotoğraf açılamadı, başka bir tane dene.')}});
    const sb=$('[data-ke=s]',f),sy=t=>{$('span',sb).textContent=t};
    function kes(at){if(!rec)return;const r=rec;rec=null;clearInterval(r.iv);r.at=at;try{r.m.stop()}catch{}r.st.getTracks().forEach(t=>t.stop());sb.classList.remove('kz-ky');sy('Ses kaydet')}
    async function kaydet(){if(rec){kes();return}msg();let st;try{st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}catch{msg('Mikrofon açılamadı. Tarayıcının mikrofon iznini kontrol et.');return}if(!bg.isConnected){st.getTracks().forEach(t=>t.stop());return}
      const mt=['audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/mp4'].find(t=>MediaRecorder.isTypeSupported?.(t))||'';let m;try{m=new MediaRecorder(st,mt?{mimeType:mt,audioBitsPerSecond:32000}:{})}catch{st.getTracks().forEach(t=>t.stop());msg('Bu tarayıcı ses kaydedemiyor.');return}
      const c=[],t0=Date.now(),r=rec={m,st,at:false,iv:setInterval(()=>{const s=(Date.now()-t0)/1000;sy('Bitir · '+sn(s));if(s>=180)kes()},250)};m.ondataavailable=e=>e.data.size&&c.push(e.data);m.onstop=()=>{const s=(Date.now()-t0)/1000;if(r.at||!c.length)return;if(s<.8){msg('Kayıt çok kısa, tekrar dene.');return}if(D.su)URL.revokeObjectURL(D.su);D.s=new Blob(c,{type:(m.mimeType||'audio/webm').split(';')[0]});D.su=URL.createObjectURL(D.s);D.sd=s;ek()};m.start(250);sb.classList.add('kz-ky');sy('Bitir · 0:00')}
    f.addEventListener('input',dol);for(const t of['pointerdown','wheel','touchstart','keydown'])$('.kz-tb',f).addEventListener(t,()=>{hdf=null},{passive:true,capture:true});
    f.addEventListener('click',e=>{const h=e.target.closest('[data-kh]');if(h){hdf=+h.dataset.kh;sec(hdf);tb.git(+H[hdf][1]);return}const x=e.target.closest('[data-ke]');if(x){x.dataset.ke==='f'?inp.click():kaydet();return}const c=e.target.closest('[data-kc]');if(c){D[c.dataset.kc]=null;ek();$(`[data-ke=${c.dataset.kc}]`,f).focus()}});
    f.addEventListener('submit',async e=>{e.preventDefault();if(rec){kes();msg('Kayıt bitti, dinleyip yeniden Göm’e bas.');return}const t=f.t.value.trim(),at=D.at;if(!t&&!D.f&&!D.s){msg('Boş kapsül olmaz: bir şey yaz ya da ekle.');f.t.focus();return}if(at<Date.now()+60e3){msg('Gelecekte bir zaman seç.');$('.kz-w',f).focus();return}if(at>Date.now()+MXD){msg('En çok 10 yıl sonrasını seçebilirsin.');return}
      const b=$('.btn.pri',f);b.disabled=true;b.textContent='Gömülüyor…';msg();try{await yolla(k,t,at,D);delete bg.dataset.dolu;P0.kapat();toast('⏳ Gömüldü · '+tam(at)+' açılacak')}catch(x){console.warn('kapsül',x);b.disabled=false;b.textContent='Göm';msg(x?.code==='too-long'?'Mesaj çok uzun, biraz kısalt.':'Gömülemedi. İnternetini kontrol edip yeniden dene.')}});
    if(!MOBILE)f.t.focus();else $('.sd-x',bg).focus()}
  async function yolla(k,t,at,D){const ham=crypto.getRandomValues(new Uint8Array(16)),key64=btoa(String.fromCharCode(...ham)),key=await imp(key64),rid=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(b=>(b%36).toString(36)).join(''),l=[],CH=690*1024;
    const parca=async(blob,o)=>{const u=new Uint8Array(await blob.arrayBuffer()),id=rid(),np=Math.max(1,Math.ceil(u.length/CH)),d=await B().db();for(let i=0;i<np;i++)await B().col(d,k,'files').doc(id+'_'+i).set({d:Kilit.b64(await Kilit.box(key,u.subarray(i*CH,(i+1)*CH)))});l.push({...o,id,np,sz:u.length})};
    if(D.f)await parca(D.f.blob,{nm:D.f.f.nm,ty:D.f.f.ty,w:D.f.f.w,h:D.f.f.h});if(D.s)await parca(D.s,{nm:'ses',ty:D.s.type,d:Math.round(D.sd*10)/10});
    const g=Date.now(),b=Kilit.enc15(await Kilit.box(key,new TextEncoder().encode(JSON.stringify({t,l})))),tx=`${IM}⏳ Zaman kapsülü\nAçılış: ${tam(at)} (görmek için uygulamayı yenile)\n⏱${at}|${(t?'m':'')+(D.f?'f':'')+(D.s?'s':'')}|${g}|${key64}|${b}`;
    if(tx.length>3950)throw Object.assign(Error('uzun'),{code:'too-long'});const id=Chat.send(k,tx,null,{});if(!id)throw Error('gönderilemedi');
    if(People.signed)Sonra.kapsul({id:id+'ac',k,t:tx,at})}

  /* ana ekran “Yaklaşan”: bir haftadan az kalanlar ve açılmayı bekleyenler (en çok üç gün) */
  function yakin(){const n=Date.now(),ks=new Set(Chat.rooms().map(r=>r.c));return Object.entries(all()).filter(([,r])=>!r.ac&&r.t&&(ks.has(r.k)||r.k.startsWith('dm:'))&&r.at-n<7*864e5&&n-r.at<3*864e5).sort((a,b)=>a[1].at-b[1].at).slice(0,3)}
  const evList=()=>yakin().map(([a,r])=>{const z=Date.now()>=r.at;return[r.at,People.evRow(r.at,'Zaman kapsülü',`${z?'Açılmayı bekliyor':esc(kalan(r.at))} · ${esc(B().titleOf(r.k)||'Sohbet')}`,`data-kzp="${a}"`,z?'Aç':'')]});
  document.addEventListener('click',e=>{const t=e.target,p=t.closest?.('[data-kzp]');if(p){pencere(p.dataset.kzp);return}const w=t.closest?.('.kz[data-kz]');if(!w)return;const k=w.dataset.kzk,a=w.dataset.kz,b=t.closest('[data-kza]');if(b){e.stopPropagation();ac(w,k,a);return}
    const s=t.closest('[data-kzs],[data-kzf]');if(!s)return;e.stopPropagation();const q=bul(k,a),o=q&&IC.get(a)?.o;if(!o)return;if(s.dataset.kzs){cal(k,q,o.l[+s.dataset.kzs]);return}const f=o.l[+s.dataset.kzf],u=UR.get(f.id)?.u;if(!u){delete s.dataset.h;tazele(k,a);return}const r=all()[a]||{};B().urlKoy(f.id,u);B().view(k,{id:r.id||a,u:r.u||'',n:'',t:'',at:q.g,re:{},f})},true);
  return{is:t=>typeof t==='string'&&t[0]===IM,of,ozet,html:(k,m)=>{const q=of(m.t);if(!q)return`<span class="ch-t">${esc(ozet(m.t))}</span>`;const y=AC.delete(q.a);return html(k,q,y)},kayit,sil,gom,pencere,evList,_all:all,_tik:tik}})();
