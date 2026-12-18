/* ════════════════════════════════════════════════════════════
   Notlar — “Her yıl” penceresi (Yearly)
   Doğum günü, yıldönümü gibi her yıl tekrarlanan günleri tek yerden ekle/bul/düzenle.
   Tarih: iOS tarzı kaydırmalı tekerlekler (gün · ay · yıl) ya da yazarak (“15.03.2004”, “15 mart”).
   Kayıt TM aktivitesi: {rep:'yearly', kind:'bday'|'' , byear, warn (kaç gün önce hatırlatılsın)}.
   Hub (ui/soon.js) bu kayıtları okur: yaklaşınca açılışta “Yaklaşıyor” ekranı + bildirim.
   Yükleme anında Notlar global'lerine dokunmaz.
   ════════════════════════════════════════════════════════════ */
const Yearly=(()=>{
  const MO=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
  const RH=40,Y0=new Date().getFullYear(),YEARS=['—',...Array.from({length:Y0-1919},(_,i)=>Y0-i)];
  const WARN=[[0,'Aynı gün'],[1,'1 gün önce'],[3,'3 gün önce'],[7,'1 hafta önce'],[14,'2 hafta önce']];
  const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const leap=y=>y%4===0&&(y%100!==0||y%400===0);
  const dim=(m,y)=>new Date(y||2024,m+1,0).getDate(); // yıl yoksa 29 Şubat seçilebilsin
  const pad=n=>String(n).padStart(2,'0');
  let el=null,st=null;
  const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='off';

  function nextOcc(m,d){const t=new Date();t.setHours(0,0,0,0);
    for(const y of[t.getFullYear(),t.getFullYear()+1]){const dd=m===1&&d===29&&!leap(y)?28:d,x=new Date(y,m,dd);if(x>=t)return x}}
  const until=x=>Math.round((x-new Date(new Date().toDateString()))/864e5);
  const dl=n=>n===0?'bugün':n===1?'yarın':`${n} gün sonra`;
  const list=()=>[...TM.acts.values()].filter(a=>a.rep==='yearly').map(a=>{const m=+a.date.slice(5,7)-1,d=+a.date.slice(8,10),x=nextOcc(m,d);return{a,x,n:until(x)}}).sort((p,q)=>p.n-q.n);

  // “15.03.2004”, “15/3”, “15 mart 2004”, “3 eki” → {d,m,y}
  function parse(s){s=String(s||'').trim().toLocaleLowerCase('tr');let m=/^(\d{1,2})\s*[.\/\-\s]\s*(\d{1,2})(?:\s*[.\/\-\s]\s*(\d{4}))?$/.exec(s),mo;
    if(m)mo=+m[2]-1;else{m=/^(\d{1,2})\s*\.?\s*([a-zçğıöşü]{3,})\.?(?:\s+(\d{4}))?$/.exec(s);if(!m)return null;mo=MO.findIndex(x=>x.toLocaleLowerCase('tr').startsWith(m[2].slice(0,3)))}
    const d=+m[1],y=m[3]?+m[3]:0;if(mo<0||mo>11||d<1||d>dim(mo,y||0))return null;if(y&&(y<1920||y>Y0))return null;return{d,m:mo,y}}

  const wheel=(k,label,items)=>`<div class="yr-col"><small>${label}</small><div class="yr-w" data-w="${k}" tabindex="0" role="listbox" aria-label="${label}">${items.map((t,i)=>`<div class="yr-i" data-i="${i}" role="option">${t}</div>`).join('')}</div></div>`;
  function html(){const a=st;
    return`<div class="tm-ed yr" role="dialog" aria-modal="true" aria-label="Her yıl tekrarlanan gün">
      <div class="tm-ed-h"><b class="tm-ed-tt">${a.id?'Düzenle':'Her yıl hatırlat'}</b><button type="button" class="tm-ib" data-x aria-label="Kapat"><svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8"/></svg></button></div>
      <div class="tm-kind" role="radiogroup" aria-label="Tür"><button type="button" data-yk="bday" role="radio" aria-checked="${a.kind==='bday'}" class="${a.kind==='bday'?'on':''}">🎂 Doğum günü</button><button type="button" data-yk="" role="radio" aria-checked="${a.kind!=='bday'}" class="${a.kind!=='bday'?'on':''}">⭐ Özel gün</button></div>
      <input class="tm-ed-t yr-t" name="title" value="${E(a.title)}" placeholder="${a.kind==='bday'?'Kimin doğum günü? — ör. Ayşe':'Ne var? — ör. Evlilik yıldönümü'}" aria-label="Ad" autocomplete="off">
      <div class="yr-pick"><div class="yr-band" aria-hidden="true"></div>${wheel('d','Gün',Array.from({length:31},(_,i)=>i+1))}${wheel('m','Ay',MO)}${wheel('y',a.kind==='bday'?'Doğum yılı':'İlk yıl',YEARS)}</div>
      <label class="yr-type"><span>ya da yaz</span><input name="typed" placeholder="15.03.2004 · 15 mart" autocomplete="off" inputmode="text"></label>
      <p class="yr-pv" aria-live="polite"></p>
      <div class="yr-warn"><span>Hatırlat</span><div class="yr-chips" role="radiogroup" aria-label="Ne zaman hatırlatılsın">${WARN.map(([v,l])=>`<button type="button" data-wn="${v}" role="radio" aria-checked="${a.warn===v}" class="${a.warn===v?'on':''}">${l}</button>`).join('')}</div></div>
      <p class="tm-hint">Yaklaşınca AppShell açıldığında “Yaklaşıyor” ekranı çıkar, sonra bildirim gelir (telefon bildirimi açıksa telefona da).</p>
      <div class="tm-ed-f">${a.id?`<button type="button" class="tm-btn ghost" data-ydel>Sil</button><button type="button" class="tm-btn ghost" data-ymore>Not ve açıklama</button>`:''}<span style="flex:1"></span><button type="button" class="tm-btn pri" data-ysave>${a.id?'Kaydet':'Ekle'}</button></div>
      ${listHTML()}</div>`}
  function listHTML(){const L=list();if(!L.length)return'';
    return`<div class="yr-list"><div class="ag-h">Her yıl tekrarlananlar · ${L.length}</div>${L.map(({a,x,n})=>`<button type="button" class="yr-r${a.id===st.id?' on':''}" data-yid="${a.id}"><span class="e">${a.kind==='bday'?'🎂':'⭐'}</span><b>${E(a.title)}</b><small>${x.getDate()} ${MO[x.getMonth()]} · ${dl(n)}</small></button>`).join('')}</div>`}

  /* ── tekerlekler: kaydırınca ortadaki seçilir (scroll-snap), tıklayınca oraya kayar, ↑↓ adım ── */
  const W=k=>el.querySelector(`.yr-w[data-w="${k}"]`);
  const idxOf=k=>k==='d'?st.d-1:k==='m'?st.m:(st.y?YEARS.indexOf(st.y):0);
  function scrollTo(k,i,smooth){const w=W(k);if(!w)return;w.scrollTo({top:i*RH,behavior:smooth&&!reduce()?'smooth':'auto'})}
  function shade(w){const c=w.scrollTop/RH;w.querySelectorAll('.yr-i').forEach((e,i)=>{const d=Math.abs(i-c);e.style.visibility=d>2.4?'hidden':'';e.style.opacity=(1-Math.min(2,d)*.16).toFixed(2);e.style.transform=`rotateX(${((i-c)*-18).toFixed(1)}deg) scale(${(1-Math.min(3,d)*.06).toFixed(3)})`;e.classList.toggle('on',d<.5)})}
  function pick(k,i){if(k==='d')st.d=i+1;else if(k==='m')st.m=i;else st.y=i?YEARS[i]:0;
    const mx=dim(st.m,st.y);if(st.d>mx){st.d=mx;scrollTo('d',mx-1,true)}
    el.querySelectorAll('.yr-w[data-w=d] .yr-i').forEach((e,i)=>e.classList.toggle('off',i+1>mx));preview()}
  function wire(){for(const k of['d','m','y']){const w=W(k);let t=0,raf=0;
      w.addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;shade(w)});clearTimeout(t);t=setTimeout(()=>{const i=Math.max(0,Math.min(w.children.length-1,Math.round(w.scrollTop/RH)));if(i!==idxOf(k))pick(k,i)},90)},{passive:true});
      w.addEventListener('click',e=>{if(w._drag){w._drag=0;return}const it=e.target.closest('.yr-i');if(it)scrollTo(k,+it.dataset.i,true)});
      // fareyle tut-sürükle: yukarı/sağa çek → sayı büyür, aşağı/sola → küçülür; bırakınca hızına göre kayıp en yakın satıra oturur
      w.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0)return;e.preventDefault();w.focus({preventScroll:true});
        const y0=e.clientY,x0=e.clientX,s0=w.scrollTop;let moved=false,last=[[performance.now(),s0]];
        const mv=ev=>{const d=(y0-ev.clientY)+(ev.clientX-x0);if(!moved&&Math.abs(d)<4)return;if(!moved){moved=true;w.setPointerCapture(e.pointerId);w.classList.add('drag')}
          w.scrollTop=s0+d;last.push([performance.now(),w.scrollTop]);if(last.length>6)last.shift()};
        const up=()=>{w.removeEventListener('pointermove',mv);w.removeEventListener('pointerup',up);w.removeEventListener('pointercancel',up);if(!moved)return;w._drag=1;
          const[a,b]=[last[0],last[last.length-1]],v=b[0]-a[0]>0&&performance.now()-b[0]<80?(b[1]-a[1])/(b[0]-a[0]):0; // px/ms
          const i=Math.max(0,Math.min(w.children.length-1,Math.round((w.scrollTop+v*160)/RH)));w.classList.remove('drag');pick(k,i);scrollTo(k,i,true);setTimeout(()=>w._drag=0,0)};
        w.addEventListener('pointermove',mv);w.addEventListener('pointerup',up);w.addEventListener('pointercancel',up)});
      w.addEventListener('keydown',e=>{const d=e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:e.key==='PageDown'?5:e.key==='PageUp'?-5:0;if(!d)return;e.preventDefault();
        const i=Math.max(0,Math.min(w.children.length-1,idxOf(k)+d));pick(k,i);scrollTo(k,i,true)})}
    for(const k of['d','m','y']){scrollTo(k,idxOf(k));shade(W(k))}
    pick('d',st.d-1)}

  function preview(){const p=el.querySelector('.yr-pv');if(!p)return;const x=nextOcc(st.m,st.d),n=until(x),yr=x.getFullYear();
    const age=st.y&&yr>st.y?(st.kind==='bday'?` · ${yr-st.y} yaşına giriyor`:` · ${yr-st.y}. yıl`):'';
    p.innerHTML=`Her yıl <b>${st.d} ${MO[st.m]}</b> · sıradaki ${E(x.toLocaleDateString('tr-TR',{weekday:'long'}))}, <b>${dl(n)}</b>${age}`}

  function collect(){const f=el.querySelector('.yr'),title=f.querySelector('.yr-t').value.trim();
    const y=st.y||(()=>{const x=nextOcc(st.m,st.d);return x.getFullYear()})(); // yıl yoksa sıradaki tekrarın yılı (takvimde o günden itibaren görünür)
    const base=st.id?TM.acts.get(st.id)||{}:{};
    return{...base,id:st.id||undefined,title:title||(st.kind==='bday'?'Doğum günü':'Özel gün'),kind:st.kind,rep:'yearly',byear:st.y||0,warn:st.warn,
      date:`${st.y?y:Math.min(y,new Date().getFullYear())}-${pad(st.m+1)}-${pad(st.d)}`,start:base.start||'',end:base.end||'',status:'plan',cat:base.cat||'kisisel'}}
  function save(){const v=collect();if(st.id){TM.save(v)}else{const a=TM.add(v);st.id=a.id}
    try{toast(`↻ “${v.title}” her yıl ${st.d} ${MO[st.m]}'da hatırlatılacak`)}catch{}close()}

  function load(id,day){const a=id&&TM.acts.get(id),d0=day||today();
    st=a?{id:a.id,title:a.title,kind:a.kind==='bday'?'bday':'',d:+a.date.slice(8,10),m:+a.date.slice(5,7)-1,y:a.byear||0,warn:a.warn??3}
      :{id:'',title:'',kind:'bday',d:+d0.slice(8,10),m:+d0.slice(5,7)-1,y:0,warn:3}}
  function paint(keepFocus){const box=el.querySelector('.yr');const sc=box?box.scrollTop:0;el.innerHTML=html();el.querySelector('.yr').scrollTop=sc;wire();if(!keepFocus)setTimeout(()=>el.querySelector('.yr-t')?.focus({preventScroll:true}),40)}

  function open(id,day){if(el)close(true);load(id,day);
    el=document.createElement('div');el.className='tm-ed-bg yr-bg';document.body.appendChild(el);paint();
    const f=el.querySelector('.yr');
    if(!reduce()){anim(el,[{opacity:0},{opacity:1}],{duration:180,easing:OUT});anim(f,[{opacity:0,transform:'translateY(14px) scale(.97)'},{opacity:1,transform:'none'}],{duration:420,easing:OUT})}
    el.addEventListener('click',e=>{if(e.target===el||e.target.closest('[data-x]'))return close();
      const k=e.target.closest('[data-yk]');if(k){st.kind=k.dataset.yk;st.title=el.querySelector('.yr-t').value;paint();return}
      const w=e.target.closest('[data-wn]');if(w){st.warn=+w.dataset.wn;el.querySelectorAll('[data-wn]').forEach(x=>{x.classList.toggle('on',x===w);x.setAttribute('aria-checked',x===w)});return}
      const r=e.target.closest('[data-yid]');if(r){load(r.dataset.yid);paint();return}
      if(e.target.closest('[data-ysave]'))return save();
      if(e.target.closest('[data-ydel]')){const a=TM.acts.get(st.id),g=TM.del(st.id);close();if(a)try{Library.toastUndo(`“${a.title}” silindi`,()=>TM.restore(g))}catch{}return}
      if(e.target.closest('[data-ymore]')){const id=st.id;close();Time.edit(id)}});
    el.addEventListener('input',e=>{if(e.target.name==='title'){st.title=e.target.value;return}
      if(e.target.name!=='typed')return;const p=parse(e.target.value);e.target.classList.toggle('bad',!!e.target.value.trim()&&!p);if(!p)return;
      st.d=p.d;st.m=p.m;st.y=p.y;for(const k of['m','y','d'])scrollTo(k,idxOf(k),true);pick('d',st.d-1)});
    el.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close()}else if(e.key==='Enter'&&(e.target.name==='title'||e.target.name==='typed')){e.preventDefault();save()}})}
  function close(now){if(!el)return;const e=el;el=null;if(now||reduce())return e.remove();
    anim(e,[{opacity:1},{opacity:0}],{duration:160,easing:OUT}).finished.then(()=>e.remove(),()=>e.remove())}

  /* ═════ DOĞUM GÜNLERİ SAYFASI (Takvim › 🎂) — kişiler, geri sayım, tek satırda ekleme, toplu ekleme, rehberden aktarma ═════
     Kayıt modeli aynı: TM aktivitesi {kind:'bday'|'' , rep:'yearly', byear, warn}. Satıra dokununca yukarıdaki tekerlekli pencere (open). */
  const lo=s=>String(s||'').toLocaleLowerCase('tr');
  const MRX=MO.map(m=>lo(m).slice(0,3)).join('|');
  const ini=n=>{const w=String(n||'?').trim().split(/\s+/).filter(Boolean);return((w[0]||'?')[0]+(w.length>1?w[w.length-1][0]:'')).toLocaleUpperCase('tr')};
  const hue=n=>{let h=0;for(const c of String(n))h=(h*31+c.charCodeAt(0))%360;return h};
  const y2=v=>{v=+v;if(v>=100)return v;const c=Y0%100;return v<=c?2000+v:1900+v};
  // “Ayşe 12 mart 2004”, “Ayşe Yılmaz - 12.03.2004”, “12/3 Mehmet”, “Can 2001-05-07” → {name,d,m,y}
  function parseLine(raw){let s=' '+String(raw||'').replace(/\t/g,' ').trim()+' ',m,d,mo,y=0;
    if((m=s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/))){y=+m[1];mo=+m[2]-1;d=+m[3]}
    else if((m=s.match(/(\d{1,2})\s*[.\/\-]\s*(\d{1,2})(?:\s*[.\/\-]\s*(\d{2,4}))?/))){d=+m[1];mo=+m[2]-1;y=m[3]?y2(m[3]):0}
    else if((m=s.match(new RegExp(`(\\d{1,2})\\s*\\.?\\s*(${MRX})[a-zçğıöşü]*\\.?(?:\\s+(\\d{4}|\\d{2})(?!\\d))?`,'i')))){d=+m[1];mo=MO.findIndex(x=>lo(x).startsWith(lo(m[2])));y=m[3]?y2(m[3]):0}
    else return null;
    if(mo<0||mo>11||d<1||d>dim(mo,y||0))return null;if(y&&(y<1900||y>Y0))y=0;
    const name=s.replace(m[0],' ').replace(/doğum\s?günü|dogum\s?gunu|d\.?g\.?(?=\s)|['’]n?[ıiuü]n\s|[-–—:;,()|]/gi,' ').replace(/\s+/g,' ').trim();
    return name?{name:name.slice(0,60),d,m:mo,y}:null}
  // rehber dosyaları: vCard (.vcf — Google/iPhone/Android rehberi) ve takvim (.ics — Google/Facebook doğum günleri)
  function qp(v){try{return decodeURIComponent(v.replace(/=\r?\n/g,'').replace(/%/g,'%25').replace(/=([0-9A-F]{2})/gi,'%$1'))}catch{return v}}
  function fromVcf(txt){const out=[];txt=txt.replace(/\r\n/g,'\n').replace(/\n[ \t]/g,'');
    for(const card of txt.split(/BEGIN:VCARD/i).slice(1)){const L=card.split('\n');let name='',bd='';
      for(const l of L){const i=l.indexOf(':');if(i<0)continue;const k=l.slice(0,i).toUpperCase(),v=l.slice(i+1).trim();
        if(k.startsWith('FN'))name=(k.includes('QUOTED-PRINTABLE')?qp(v):v).replace(/\\([,;\\])/g,'$1');
        else if(k.startsWith('BDAY'))bd=v}
      if(!name||!bd)continue;let m=bd.match(/^(\d{4}|--)-?(\d{2})-?(\d{2})/);if(!m)continue;
      const y=m[1]==='--'||+m[1]<1900||+m[1]===1604?0:+m[1];out.push({name,d:+m[3],m:+m[2]-1,y})}
    return out}
  function fromIcs(txt){const out=[];txt=txt.replace(/\r\n/g,'\n').replace(/\n[ \t]/g,'');
    for(const ev of txt.split(/BEGIN:VEVENT/i).slice(1)){const g=k=>{const m=ev.match(new RegExp('\\n'+k+'[^:\\n]*:([^\\n]*)','i'));return m?m[1].trim():''};
      const sum=g('SUMMARY').replace(/\\([,;\\])/g,'$1'),ds=g('DTSTART'),rr=g('RRULE');if(!sum||!ds)continue;
      const bday=/birthday|doğum\s?günü|doğumgünü/i.test(sum);if(!bday&&!/YEARLY/i.test(rr))continue;
      const m=ds.match(/^(\d{4})(\d{2})(\d{2})/);if(!m)continue;
      const name=sum.replace(/['’]s birthday|birthday|['’]?n?[ıiuü]n doğum\s?günü|doğum\s?günü:?|🎂/gi,' ').replace(/\s+/g,' ').trim();
      if(name)out.push({name,d:+m[3],m:+m[2]-1,y:bday&&+m[1]<Y0-4?+m[1]:0,kind:bday?'bday':''})}
    return out}
  const keyOf=(n,m,d)=>`${lo(n)}|${m}|${d}`;
  const have=()=>new Set(list().map(({a})=>keyOf(a.title,+a.date.slice(5,7)-1,+a.date.slice(8,10))));
  function addOne(p,kind='bday'){const y=p.y||new Date().getFullYear();
    return TM.add({title:p.name,kind,rep:'yearly',byear:p.y||0,warn:3,cat:'kisisel',status:'plan',date:`${y}-${pad(p.m+1)}-${pad(p.d)}`})}
  const ago=n=>n===0?'Bugün':n===1?'Yarın':n<=31?`${n} gün`:`${Math.round(n/30.4)} ay`;
  const turns=(a,x)=>a.byear&&x.getFullYear()>a.byear?(a.kind==='bday'?`${x.getFullYear()-a.byear} yaşına giriyor`:`${x.getFullYear()-a.byear}. yıl`):'';
  const av=(a,big)=>`<span class="pp-av${big?' big':''}${a.kind==='bday'?'':' star'}" style="--h:${hue(a.title)}" aria-hidden="true">${a.kind==='bday'?E(ini(a.title)):'⭐'}</span>`;
  let PG={q:'',bulk:false,found:null};
  function rowHTML({a,x,n}){const t=turns(a,x);return`<button class="pp-r${n===0?' now':''}" data-yid="${a.id}">${av(a)}<span class="pp-nm"><b>${E(a.title)}</b><small>${x.getDate()} ${MO[x.getMonth()]}${t?' · '+t:''}${a.kind==='bday'?'':' · özel gün'}</small></span><span class="pp-n${n<=7?' soon':''}">${ago(n)}</span></button>`}
  function listBody(){const q=lo(PG.q).trim(),L=list().filter(({a})=>!q||lo(a.title).includes(q));if(!L.length)return q?`<p class="pp-none">“${E(PG.q)}” bulunamadı.</p>`:'';
    const t=new Date(),groups=new Map();for(const r of L){const k=(r.x.getFullYear()-t.getFullYear())*12+r.x.getMonth()-t.getMonth();if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}
    return[...groups].sort((p,q)=>p[0]-q[0]).map(([k,rs])=>{const x=rs[0].x;return`<section class="pp-g"><h3>${k===0?'Bu ay':k===1?'Gelecek ay':MO[x.getMonth()]}${k<=1?` <em>${MO[x.getMonth()]}</em>`:''}</h3>${rs.map(rowHTML).join('')}</section>`}).join('')}
  function heroHTML(L){if(!L.length)return'';const f=L[0],same=L.filter(r=>r.n===f.n),a=f.a,t=turns(a,f.x);
    return`<button class="pp-hero${f.n===0?' today':''}" data-yid="${a.id}">${av(a,1)}<span class="pp-ht"><small>${f.n===0?'🎉 Bugün':'Sıradaki'}${same.length>1?` · ${same.length} kişi`:''}</small><b>${E(same.map(r=>r.a.title).join(', '))}</b><span>${f.x.toLocaleDateString('tr-TR',{day:'numeric',month:'long',weekday:'long'})}${t&&same.length===1?' · '+t:''}</span></span><span class="pp-cd"><b>${f.n===0?'🎂':f.n}</b><small>${f.n===0?'kutla!':f.n===1?'gün kaldı':'gün kaldı'}</small></span></button>`}
  function foundHTML(){const F=PG.found;if(!F)return'';const H=have();const rows=F.map((p,i)=>{const dup=H.has(keyOf(p.name,p.m,p.d));return`<label class="pp-fr${dup?' dup':''}"><input type="checkbox" data-fi="${i}" ${dup?'disabled':'checked'}><span><b>${E(p.name)}</b><small>${p.d} ${MO[p.m]}${p.y?' '+p.y:''}${dup?' · zaten var':''}</small></span></label>`}).join('');
    const n=F.filter(p=>!H.has(keyOf(p.name,p.m,p.d))).length;
    return`<div class="pp-found"><div class="pp-fh"><b>${F.length} kişi bulundu</b><button type="button" class="tm-btn ghost" data-ppcancel>Vazgeç</button><button type="button" class="tm-btn pri" data-ppaddall ${n?'':'disabled'}>${n} kişiyi ekle</button></div><div class="pp-fl">${rows}</div></div>`}
  function page(){const L=list();
    return`<div class="pp">
      ${heroHTML(L)}
      <form class="pp-add" data-ppadd><span class="pp-ai" aria-hidden="true">🎂</span><input name="q" autocomplete="off" placeholder="Ad ve tarih — ör. Ayşe 12 mart 2004" aria-label="Ad ve doğum tarihi"><button class="tm-btn pri" type="submit">Ekle</button></form>
      <p class="pp-pv" aria-live="polite"></p>
      <div class="pp-tools"><button type="button" data-ppwheel>Tarihi tekerlekle seç</button><button type="button" data-ppbulk aria-expanded="${PG.bulk}">Toplu ekle</button><button type="button" data-ppfile>Rehberden aktar <small>.vcf · .ics</small></button><input type="file" accept=".vcf,.ics,text/vcard,text/calendar" hidden data-ppin>${L.length>8?`<input class="pp-s" type="search" placeholder="Ara…" value="${E(PG.q)}" aria-label="Kişi ara" data-pps>`:''}</div>
      ${PG.bulk?`<div class="pp-bulk"><textarea rows="5" placeholder="Her satıra bir kişi:\nAyşe 12 mart 2004\nMehmet 03.05.1999\nZeynep 21/11" aria-label="Toplu ekle" data-ppta></textarea><p class="tm-hint">Rehberden (Google Kişiler › Dışa aktar › vCard) aldığın dosyayı buraya sürükleyebilirsin de.</p></div>`:''}
      ${foundHTML()}
      ${L.length?`<div class="pp-list">${listBody()}</div>`:`<div class="pp-empty"><b>Henüz kimse yok</b><p>Arkadaşlarının doğum günlerini ekle; yaklaşınca AppShell seni uyarır. Tek tek yazabilir, bir listeyi yapıştırabilir ya da telefon rehberini aktarabilirsin.</p></div>`}
    </div>`}
  function rePage(keepFocus){const v=document.querySelector('.kt-bd .pp');if(!v)return;const pos=document.activeElement?.selectionStart;
    v.outerHTML=page();if(keepFocus){const n=keepFocus==='pps'?document.querySelector('[data-pps]'):document.querySelector(`.kt-bd [name="${keepFocus}"]`);if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch{}}}}
  function pvLine(v){const p=parseLine(v);if(!v.trim())return'';if(!p)return`<span class="bad">Tarihi anlayamadım — “12 mart”, “12.03.2004” gibi yaz</span>`;
    const x=nextOcc(p.m,p.d),n=until(x),age=p.y&&x.getFullYear()>p.y?` · ${x.getFullYear()-p.y} yaşına giriyor`:'';return`🎂 <b>${E(p.name)}</b> · her yıl ${p.d} ${MO[p.m]} · ${dl(n)}${age}`}
  let wired=false;
  function pageWire(){if(wired)return;wired=true;const root=document.querySelector('#view');const on=()=>typeof view!=='undefined'&&view==='cal'&&Time.calMode==='bdays';
    const readFile=async f=>{const t=await f.text();const F=/BEGIN:VCARD/i.test(t)?fromVcf(t):/BEGIN:VCALENDAR/i.test(t)?fromIcs(t):t.split('\n').map(parseLine).filter(Boolean);
      PG.found=F.length?F:null;rePage();if(!F.length)try{toast('Dosyada doğum günü bulunamadı')}catch{}};
    root.addEventListener('submit',e=>{if(!on()||!e.target.matches('[data-ppadd]'))return;e.preventDefault();e.stopPropagation();const inp=e.target.q,p=parseLine(inp.value);
      if(!p){inp.classList.add('bad');const pv=document.querySelector('.pp-pv');if(pv)pv.innerHTML=pvLine(inp.value)||'<span class="bad">Ad ve tarih yaz — ör. “Ayşe 12 mart”</span>';inp.focus();return}
      if(have().has(keyOf(p.name,p.m,p.d))){try{toast(`${p.name} zaten listede`)}catch{}return}
      addOne(p);try{toast(`🎂 ${p.name} · her yıl ${p.d} ${MO[p.m]}`)}catch{}inp.value='';rePage('q')},true);
    root.addEventListener('input',e=>{if(!on())return;const t=e.target;
      if(t.name==='q'&&t.closest('[data-ppadd]')){t.classList.remove('bad');const pv=document.querySelector('.pp-pv');if(pv)pv.innerHTML=pvLine(t.value);return}
      if(t.matches('[data-pps]')){PG.q=t.value;const l=document.querySelector('.pp-list');if(l)l.innerHTML=listBody();return}
      if(t.matches('[data-ppta]')){const F=t.value.split('\n').map(parseLine).filter(Boolean);PG.found=F.length?F:null;const old=document.querySelector('.pp-found');const h=foundHTML();
        if(old)old.outerHTML=h||'';else if(h)t.closest('.pp-bulk').insertAdjacentHTML('afterend',h)}});
    root.addEventListener('click',e=>{if(!on())return;const t=e.target;
      const r=t.closest('[data-yid]');if(r){e.stopPropagation();open(r.dataset.yid);return}
      if(t.closest('[data-ppwheel]')){open(null);return}
      if(t.closest('[data-ppbulk]')){PG.bulk=!PG.bulk;if(!PG.bulk)PG.found=null;rePage();if(PG.bulk)document.querySelector('[data-ppta]')?.focus();return}
      if(t.closest('[data-ppfile]')){document.querySelector('[data-ppin]')?.click();return}
      if(t.closest('[data-ppcancel]')){PG.found=null;PG.bulk=false;rePage();return}
      if(t.closest('[data-ppaddall]')){const F=PG.found||[],H=have();let n=0;
        document.querySelectorAll('[data-fi]').forEach(c=>{const p=F[+c.dataset.fi];if(c.checked&&!c.disabled&&p&&!H.has(keyOf(p.name,p.m,p.d))){addOne(p,p.kind===''?'':'bday');H.add(keyOf(p.name,p.m,p.d));n++}});
        PG.found=null;PG.bulk=false;try{toast(`🎂 ${n} kişi eklendi`)}catch{}rePage();return}});
    root.addEventListener('change',e=>{if(on()&&e.target.matches('[data-fi]')){const n=document.querySelectorAll('[data-fi]:checked:not(:disabled)').length,b=document.querySelector('[data-ppaddall]');if(b){b.textContent=`${n} kişiyi ekle`;b.disabled=!n}return}
      if(!on()||!e.target.matches('[data-ppin]'))return;const f=e.target.files?.[0];if(f)readFile(f);e.target.value=''});
    root.addEventListener('dragover',e=>{if(on()&&[...e.dataTransfer.types].includes('Files')){e.preventDefault();document.querySelector('.pp')?.classList.add('drop')}});
    root.addEventListener('dragleave',e=>{if(on()&&!e.relatedTarget?.closest?.('.pp'))document.querySelector('.pp')?.classList.remove('drop')});
    root.addEventListener('drop',e=>{if(!on())return;const f=e.dataTransfer.files?.[0];if(!f)return;e.preventDefault();e.stopPropagation();document.querySelector('.pp')?.classList.remove('drop');readFile(f)},true)}
  return{open,close,parse,parseLine,fromVcf,fromIcs,list,page,pageWire,get isOpen(){return!!el}}})();
