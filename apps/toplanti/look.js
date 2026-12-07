/* Kişiselleştir (2026-12-10) — tema, kendi rengin, gece/gündüz + “Dünyayla eş” (bulunduğun yerde güneş batarken yavaş yavaş kararır),
   parlaklık (oyunlardaki gibi ayar ekranı), hareketli arka plan, dil, araç çubukları. İlk açılışta kısa kurulum (oyuna girmeden önceki gibi).
   Kayıt sadece bu cihazda: toplanti:theme {p,acc,mode,br,anim,loc,lang}; kurulum görüldü toplanti:onb.
   Renkler CSS değişkenleriyle (--bg --bg2 --sf* --line* --ink* --acc --acc-ink); yüzeyler yazı renginin saydamı → açık/koyu ikisinde de çalışır. */
const Look=(()=>{
  const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const get=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch{return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
  const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PRE=[['gece','Gece','#0B0C10','#7AA2FF'],['okyanus','Okyanus','#06121C','#4FC3F7'],['orman','Orman','#07130D','#3DDC84'],['lav','Lav','#170B08','#FF7A59'],
    ['mor','Mor','#0F0A1A','#B794FF'],['gul','Gül','#170A12','#FF7EB6'],['altin','Altın','#13100A','#F5C451'],['amoled','Simsiyah','#000000','#E9E9EE']];
  const ANIM=[['','Sade'],['aurora','Kutup ışığı'],['yildiz','Yıldızlar'],['dalga','Dalga'],['kabarcik','Kabarcık'],['akis','Renk akışı'],['kar','Kar']];
  /* çizimli (canvas) arka planlar — lookfx.js; fareyle etkileşenler 🖱 */
  /* en iyiden zayıfa sıralı (kullanıcı: “galaksi, ışık hızı, takımyıldızı çok iyi, ateş böceği meh”); ilk TOP tanesi görünür, gerisi “Daha fazla göster”de */
  const FX=[['galaksi','Galaksi'],['warp','Işık hızı'],['ag','Takımyıldız ağı'],['akim','Rüzgâr akımı'],['ipek','İpek dalgalar'],['retro','Retro ufuk'],
    ['akiskan','Akışkan renk'],['bokeh','Bokeh'],['sakura','Sakura'],['matrix','Matrix'],['yagmur','Yağmur'],['bocek','Ateş böcekleri']];
  const TOP=8,SADE_TOP=['','aurora','dalga'];let MORE=false;
  const isFx=k=>!!k&&FX.some(x=>x[0]===k)&&!!window.LookFX;
  const FZ=[[.9,'Küçük'],[1,'Normal'],[1.1,'Büyük'],[1.2,'Çok büyük']];
  const MODES=[['dark','🌙 Gece'],['light','☀️ Gündüz'],['sun','🌍 Dünyayla eş'],['sys','💻 Cihaza göre']];
  const D={p:'gece',acc:'',mode:'dark',br:1,anim:'',loc:null,lang:'tr',as:1,ad:1,ao:1,ab:3,amx:true,fz:1};
  let cfg={...D,...(get('toplanti:theme',{})||{})};
  const save=()=>put('toplanti:theme',cfg);
  /* renk yardımcıları */
  const rgb=h=>{h=String(h||'').replace('#','');if(h.length===3)h=h.replace(/./g,'$&$&');const n=parseInt(h,16)||0;return[n>>16&255,n>>8&255,n&255]};
  const hex=a=>'#'+a.map(x=>Math.round(Math.max(0,Math.min(255,x))).toString(16).padStart(2,'0')).join('');
  const mix=(a,b,t)=>{const x=rgb(a),y=rgb(b);return hex(x.map((v,i)=>v+(y[i]-v)*t))};
  const lum=h=>{const c=rgb(h).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*c[0]+.7152*c[1]+.0722*c[2]};
  const pre=()=>PRE.find(x=>x[0]===cfg.p)||PRE[0];
  /* güneş yüksekliği (NOAA yaklaşık formülü, derece) */
  function sunEl(d,la,lo){const r=Math.PI/180,day=(d-Date.UTC(d.getUTCFullYear(),0,0))/864e5,g=2*Math.PI/365*(day-1+(d.getUTCHours()-12)/24);
    const eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
    const de=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g);
    const t=d.getUTCHours()*60+d.getUTCMinutes()+d.getUTCSeconds()/60+eq+4*lo,ha=(t/4-180)*r;
    return Math.asin(Math.sin(la*r)*Math.sin(de)+Math.cos(la*r)*Math.cos(de)*Math.cos(ha))/r}
  const where=()=>cfg.loc||{la:39,lo:Math.max(-180,Math.min(180,-new Date().getTimezoneOffset()/4)),guess:1};
  /* gündüz oranı: 1 tam gündüz, 0 tam gece; güneş 6° üstü → gündüz, −6° (sivil alacakaranlık) altı → gece */
  function dayF(){if(cfg.mode==='light')return 1;if(cfg.mode==='dark')return 0;if(cfg.mode==='sys')return matchMedia('(prefers-color-scheme: light)').matches?1:0;
    const w=where(),e=sunEl(new Date(),w.la,w.lo);const x=Math.max(0,Math.min(1,(e+6)/12));return x*x*(3-2*x)}
  function apply(){const P=pre(),acc=cfg.acc||P[3],f=dayF(),root=document.documentElement,st=root.style;
    const bgD=P[2],bgL=mix('#F4F5F9',acc,.07),bg=mix(bgD,bgL,f),bg2=mix(mix(bgD,'#ffffff',.04),'#FFFFFF',f),ink=mix('#F3F4F8','#14161B',f);
    const accL=lum(acc)>.35?mix(acc,'#000000',.32):acc,ac=mix(acc,accL,f),[r,g,b]=rgb(ink);
    const a=x=>`rgba(${r},${g},${b},${x})`;
    const V={'--bg':bg,'--bg2':bg2,'--ink':ink,'--ink2':a(.76),'--ink3':a(.6),'--sf':a(.06+f*.0),'--sf2':a(.1),'--sf3':a(.15),'--line':a(.09+f*.03),'--line2':a(.17),'--acc':ac,'--acc-ink':lum(ac)>.18?'#0B0C10':'#FFFFFF'};
    for(const k in V)st.setProperty(k,V[k],'important');st.colorScheme=f>.5?'light':'dark';root.dataset.theme=f>.5?'light':'dark';root.classList.toggle('lk-light',f>.5);
    let m=$('meta[name=theme-color]');if(!m){m=document.createElement('meta');m.name='theme-color';document.head.append(m)}m.content=bg;
    st.filter=cfg.br&&Math.abs(cfg.br-1)>.01?`brightness(${cfg.br})`:'';
    try{window.LookFX?.pal({acc:ac,ink,bg,light:f>.5})}catch{}st.setProperty('--lk-ao',cfg.ao??1);st.setProperty('--lk-dn',cfg.ad??1);st.setProperty('--lk-bl',(cfg.ab??3)+'px');
    const app=document.getElementById('app');if(app)app.style.zoom=cfg.fz&&cfg.fz!==1?cfg.fz:'';
    root.classList.toggle('lk-anim',!!cfg.anim);if(document.body)bgLayer();root.lang=cfg.lang==='en'?'en':'tr';try{window.I18N?.set(cfg.lang)}catch{}}
  let FXH=null;const fxo=()=>({sp:cfg.as??1,dn:cfg.ad??1,mx:cfg.amx!==false});
  function bgLayer(){let l=$('#lkbg');if(!cfg.anim){FXH?.stop();FXH=null;l?.remove();return}if(!l){l=document.createElement('div');l.id='lkbg';l.setAttribute('aria-hidden','true');document.body.prepend(l)}
    const mo=document.documentElement.dataset.motion||'',pt=cfg.anim==='kabarcik'||cfg.anim==='kar',key=cfg.anim+'|'+mo+(pt?'|'+(cfg.ad??1)+'|'+(cfg.as??1):'');
    if(l.dataset.a!==key){l.dataset.a=key;FXH?.stop();FXH=null;
      if(isFx(cfg.anim)){l.className='lkbg a-fx';l.innerHTML='<canvas></canvas><b class="lk-scr"></b>';const cv=l.firstChild;cv.style.setProperty('--o-fx',LookFX.op(cfg.anim));FXH=LookFX.mount(cv,cfg.anim,fxo())}
      else{l.className='lkbg a-'+cfg.anim;l.innerHTML=(pt?parts(cfg.anim):'')+'<b class="lk-scr"></b>'}}
    else if(FXH){FXH.set(fxo());LookFX.kick()}}
  /* kar / kabarcık: tane sayısı yoğunluğa, hız ayara göre (rastgele yer, boy, süre) */
  function parts(a){const n=Math.round(10*(cfg.ad??1)),sp=cfg.as??1,R=Math.random;let h='';
    for(let i=0;i<n;i++){const d=(a==='kar'?11+R()*12:12+R()*13)/sp,s=a==='kar'?3+R()*7:12+R()*36;h+=`<i style="--x:${(R()*98).toFixed(1)};--s:${s.toFixed(0)}px;--d:${d.toFixed(1)}s;--w:${(-R()*d).toFixed(1)}s"></i>`}return h}
  /* arka plana tıkla → sahne tepki verir (çizimli: LookFX.burst, sade olanlar: dalga halkası). Düğme, yazı, mesaj vb. üstünde değil. */
  const NOFX='button,a,input,textarea,select,label,video,audio,iframe,img,canvas,[contenteditable],[role=button],[role=menu],[role=dialog],.ch-m,.ch-b,.sb-r,.ch-pop,.sh-bg,.onb-c,.tile,.dock,.vp';
  document.addEventListener('pointerdown',e=>{if(!cfg.anim||e.button>0||RM()||document.documentElement.dataset.motion==='off'||e.target.closest?.(NOFX))return;
    if(getSelection?.()?.toString())return;const l=$('#lkbg');if(!l)return;
    if(FXH)LookFX.burst(e.clientX,e.clientY);
    else{const r=l.getBoundingClientRect(),b=document.createElement('b');b.className='lk-rip';b.style.left=(e.clientX-r.left)+'px';b.style.top=(e.clientY-r.top)+'px';l.append(b);setTimeout(()=>b.remove(),1200)}},{passive:true});
  /* Görünüm › Hareket değişince çizimli arka plan yeniden başlasın/dursun */
  new MutationObserver(()=>{if(cfg.anim&&document.body)bgLayer()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-motion']});
  function set(p){Object.assign(cfg,p);save();apply();if($('.lk-set'))paintSet($('.lk-set'));if($('.onb'))onbPaint()}
  /* dünyayla eş: dakikada bir yeniden hesapla */
  setInterval(()=>{if(cfg.mode==='sun'||cfg.mode==='sys')apply()},60e3);matchMedia('(prefers-color-scheme: light)').addEventListener?.('change',()=>cfg.mode==='sys'&&apply());
  function locate(){if(!navigator.geolocation){toast2('Konum alınamadı — saat diliminden tahmin ediliyor');return}
    navigator.geolocation.getCurrentPosition(p=>{set({loc:{la:+p.coords.latitude.toFixed(2),lo:+p.coords.longitude.toFixed(2)}});toast2('📍 Konum alındı — gün batımında yavaş yavaş kararacak')},()=>toast2('Konum izni verilmedi — saat diliminden tahmin ediliyor'),{timeout:12000,maximumAge:864e5})}
  const toast2=m=>{try{toast(m)}catch{}};
  function sunTxt(){const w=where(),now=new Date();let nx=null,kind='';for(let i=1;i<=24*60;i+=5){const t=new Date(+now+i*6e4),a=sunEl(new Date(+t-5*6e4),w.la,w.lo),b=sunEl(t,w.la,w.lo);if(a>=-.83&&b<-.83){nx=t;kind='Gün batımı';break}if(a<-.83&&b>=-.83){nx=t;kind='Gün doğumu';break}}
    const e=sunEl(now,w.la,w.lo);return`${e>6?'Şu an gündüz':e<-6?'Şu an gece':'Alacakaranlık — renkler geçişte'}${nx?` · ${kind} ${nx.toTimeString().slice(0,5)}`:''}${w.guess?' · konum tahmini':''}`}

  /* ── ayar arayüzü (Ayarlar → Kişiselleştir ve ilk açılış) ── */
  const secTheme=()=>`<div class="lk-sw">${PRE.map(([k,n,bg,ac])=>`<button type="button" class="lk-t${cfg.p===k?' on':''}" data-lk="p" data-v="${k}" aria-pressed="${cfg.p===k}" style="--tb:${bg};--ta:${ac}"><i><b></b><b></b><b></b></i><span>${n}</span></button>`).join('')}</div>
    <label class="lk-own"><span>Kendi rengin</span><input type="color" data-lk="acc" value="${cfg.acc||pre()[3]}" aria-label="Vurgu rengi"><button type="button" class="lnk" data-lk="acc0"${cfg.acc?'':' hidden'}>Temanınkine dön</button></label>`;
  const secMode=()=>`<div class="seg lk-seg">${MODES.map(([k,n])=>`<button type="button" data-lk="mode" data-v="${k}" aria-pressed="${cfg.mode===k}">${n}</button>`).join('')}</div>
    ${cfg.mode==='sun'?`<div class="lk-sun"><span>${esc(sunTxt())}</span><button type="button" class="btn sm sec" data-lk="loc">📍 ${cfg.loc?'Konumu yenile':'Konumumu kullan'}</button></div><small class="hint">Bulunduğun yerde güneş batmaya başlayınca ekran yavaş yavaş kararır, doğunca aydınlanır.</small>`:''}`;
  const secBr=()=>`<div class="lk-cal" aria-hidden="true"><i style="--l:.06"></i><i style="--l:.12"></i><i style="--l:.2"></i><span>Soldaki kare zar zor görünene kadar ayarla</span></div>
    <input type="range" class="lk-br" data-lk="br" min="0.7" max="1.3" step="0.02" value="${cfg.br}" aria-label="Parlaklık"><div class="lk-brl"><small>Daha koyu</small><button type="button" class="lnk" data-lk="br0">Sıfırla</button><small>Daha parlak</small></div>`;
  const aBtn=([k,n],fx,x)=>`<button type="button" class="lk-a${cfg.anim===k?' on':''}${x&&cfg.anim!==k?' lk-x':''}" data-lk="anim" data-v="${k}" aria-pressed="${cfg.anim===k}">${fx?`<i class="lkbg mini a-fx"><canvas data-fx="${k}"></canvas></i>`:`<i class="lkbg mini a-${k||'yok'}">${k==='kabarcik'||k==='kar'?'<i></i><i></i><i></i><i></i>':''}</i>`}<span>${n}</span></button>`;
  const secAnim=(full)=>`<div class="lk-anw${MORE?' more':''}">${window.LookFX?`<b class="lk-sub">Canlı sahneler</b><div class="lk-an">${FX.map((x,i)=>aBtn(x,1,i>=TOP)).join('')}</div><b class="lk-sub">Sade</b>`:''}<div class="lk-an">${ANIM.map(x=>aBtn(x,0,!SADE_TOP.includes(x[0]))).join('')}</div>
    <button type="button" class="lnk lk-more" data-lk="more" aria-expanded="${MORE}">${MORE?'Daha az göster':'Daha fazla göster'}</button></div>
    ${full&&cfg.anim?`<div class="lk-ctl">
      <label><span>Belirginlik</span><input type="range" data-lk="ao" min="0.2" max="1" step="0.05" value="${cfg.ao??1}" aria-label="Arka planın belirginliği"></label>
      <label><span>Bulanıklık</span><input type="range" data-lk="ab" min="0" max="24" step="1" value="${cfg.ab??3}" aria-label="Arka planın bulanıklığı"></label>
      <label><span>Yoğunluk</span><input type="range" data-lk="ad" min="0.3" max="2" step="0.05" value="${cfg.ad??1}" aria-label="Arka planın yoğunluğu"></label>
      ${isFx(cfg.anim)||cfg.anim==='kar'||cfg.anim==='kabarcik'?`<label><span>Hız</span><input type="range" data-lk="as" min="0.2" max="2.5" step="0.05" value="${cfg.as??1}" aria-label="Arka planın hızı"></label>`:''}
      ${isFx(cfg.anim)?`<div class="lk-tg"><span>Fareyle etkileşim<small>İmleci izler, iter ya da çeker</small></span><button type="button" class="sw" role="switch" data-lk="amx" aria-checked="${cfg.amx!==false}" aria-label="Fareyle etkileşim"></button></div>`:''}
      <button type="button" class="lnk" data-lk="a0">Varsayılana dön</button></div>`:''}`;
  function thumbs(el){if(!window.LookFX)return;const io=window.IntersectionObserver?new IntersectionObserver(es=>{for(const e of es){const c=e.target;if(e.isIntersecting&&!c._h)c._h=LookFX.mount(c,c.dataset.fx,{thumb:1,sp:1,dn:1});else if(!e.isIntersecting&&c._h){c._h.stop();c._h=null}}}):null;
    $$('canvas[data-fx]',el).forEach(c=>io?io.observe(c):c._h=LookFX.mount(c,c.dataset.fx,{thumb:1}))}
  const secSize=()=>`<div class="seg lk-seg">${FZ.map(([v,n])=>`<button type="button" data-lk="fz" data-v="${v}" aria-pressed="${(cfg.fz||1)===v}" style="font-size:${Math.round(13*v)}px">${n}</button>`).join('')}</div>`;
  const secLang=()=>`<div class="seg lk-seg"><button type="button" data-lk="lang" data-v="tr" aria-pressed="${cfg.lang!=='en'}">🇹🇷 Türkçe</button><button type="button" data-lk="lang" data-v="en" aria-pressed="${cfg.lang==='en'}">🇬🇧 English</button></div>`;
  function secTb(){const T=typeof Chat!=='undefined'&&Chat.tb;if(!T)return'';const dk=typeof DKT!=='undefined'?DKT:[];
    return`<div class="lk-tb"><div class="tb-ed tb-in"><b class="ch-lsh">Sohbet — yazma çubuğu</b>${T.rows('c',T.C)}</div><div class="tb-ed tb-in"><b class="ch-lsh">Sohbet — üst çubuk</b>${T.rows('h',T.H)}</div>${dk.length?`<div class="tb-ed tb-in"><b class="ch-lsh">Görüşme çubuğu</b>${T.rows('d',dk)}</div>`:''}</div><small class="hint">Kapattıkların silinmez: sohbette + ve ⋯ menüsünde, görüşmede “Diğer”de durur.</small>`}
  function paintSet(el){el.innerHTML=`<div class="lk-set">
      <section class="lk-s"><h3>Tema</h3>${secTheme()}</section>
      <section class="lk-s"><h3>Gece / gündüz</h3>${secMode()}</section>
      <section class="lk-s"><h3>Parlaklık</h3>${secBr()}</section>
      <section class="lk-s"><h3>Hareketli arka plan <button type="button" class="lnk lk-rnd" data-lk="rnd" title="Rastgele tema + arka plan">🎲 Şansıma</button></h3>${secAnim(1)}</section>
      <section class="lk-s"><h3>Yazı boyutu</h3>${secSize()}</section>
      <section class="lk-s"><h3>Dil · Language</h3>${secLang()}</section>
      <section class="lk-s"><h3>Araç çubukları</h3>${secTb()}</section>
      <section class="lk-s"><button type="button" class="btn sec" data-lk="onb">✨ Kurulumu yeniden göster</button> <button type="button" class="btn sec" data-lk="news">📰 Yenilikler</button></section></div>`;
    try{Chat.tb.wire(el)}catch{}thumbs(el)}
  function onInput(e){const t=e.target.closest('[data-lk]');if(!t)return;const k=t.dataset.lk;
    if(k==='acc'){set({acc:t.value});return}if(k==='br'){cfg.br=+t.value;save();apply();return}
    if(k==='ao'||k==='as'||k==='ad'||k==='ab'){cfg[k]=+t.value;save();apply();return}}
  function onClick(e){const t=e.target.closest('[data-lk]');if(!t||t.tagName==='INPUT')return;const k=t.dataset.lk,v=t.dataset.v;
    if(k==='p')set({p:v,acc:''});else if(k==='acc0')set({acc:''});else if(k==='mode'){set({mode:v});if(v==='sun'&&!cfg.loc)locate()}else if(k==='loc')locate();
    else if(k==='br0')set({br:1});else if(k==='anim')set({anim:v});else if(k==='lang')set({lang:v});else if(k==='fz')set({fz:+v});else if(k==='more'){MORE=!MORE;const w=t.closest('.lk-anw');w?.classList.toggle('more',MORE);t.textContent=MORE?'Daha az göster':'Daha fazla göster';t.setAttribute('aria-expanded',MORE)}else if(k==='amx')set({amx:cfg.amx===false});else if(k==='a0')set({as:1,ad:1,ao:1,ab:3,amx:true});
    else if(k==='rnd'){const all=[...(window.LookFX?FX:[]),...ANIM.slice(1)],pick=a=>a[Math.floor(Math.random()*a.length)];let a;do a=pick(all)[0];while(a===cfg.anim&&all.length>1);set({anim:a,p:pick(PRE)[0],acc:''})}else if(k==='onb')onboard(true);else if(k==='news')window.News?.open(true)}
  document.addEventListener('input',e=>{if(e.target.closest('.lk-set,.onb'))onInput(e)});
  document.addEventListener('click',e=>{if(e.target.closest('.lk-set,.onb'))onClick(e)});

  /* ── ilk açılış: oyun tarzı kurulum ── */
  const OB={i:0};
  const STEPS=[['Seni nasıl çağıralım?','Adın sohbette ve görüşmede görünür.','name'],['Rengini seç','Tema ve vurgu rengi — sonra Ayarlar → Kişiselleştir’den değişir.','theme'],
    ['Gece mi gündüz mü?','“Dünyayla eş” seçersen bulunduğun yerde hava kararınca ekran da kararır.','mode'],['Arka plan','İstersen hareketli bir arka plan.','anim'],['Parlaklık','Oyunlardaki gibi: soldaki kare zar zor görünene kadar kaydır.','br']];
  function onbPaint(){const bg=$('.onb');if(!bg)return;const [t,d,k]=STEPS[OB.i],nm=String(get('toplanti:name','')||'');
    const body=k==='name'?`<input class="in onb-in" maxlength="40" placeholder="Adın" aria-label="Adın" value="${esc(nm)}" autocomplete="name">`:k==='theme'?secTheme():k==='mode'?secMode():k==='anim'?secAnim():secBr();
    bg.classList.toggle('pv',k==='anim');bg.classList.remove('peek');
    $('.onb-c',bg).innerHTML=`<div class="onb-dots">${STEPS.map((_,i)=>`<i class="${i===OB.i?'on':i<OB.i?'ok':''}"></i>`).join('')}</div><h2>${t}</h2><p>${d}</p><div class="onb-b">${body}</div>
      <div class="onb-f"><button type="button" class="lnk" data-ob="skip">Atla</button>${k==='anim'?'<button type="button" class="lnk" data-ob="peek">👁 Önizle</button>':''}<span></span>${OB.i?'<button type="button" class="btn sec" data-ob="back">Geri</button>':''}<button type="button" class="btn pri" data-ob="next">${OB.i===STEPS.length-1?'Başla':'İleri'}</button></div>`;
    thumbs(bg);const inp=$('.onb-in',bg);if(inp){setTimeout(()=>inp.focus(),60);inp.onkeydown=e=>{if(e.key==='Enter')$('[data-ob=next]',bg).click()}}}
  function onboard(force){if($('.onb'))return;if(!force&&get('toplanti:onb',0))return;OB.i=0;
    if(!force&&typeof People!=='undefined'&&People.me?.n)OB.i=1;
    const bg=document.createElement('div');bg.className='onb';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label','Kişiselleştir');
    bg.innerHTML='<div class="onb-c"></div>';document.body.append(bg);onbPaint();
    bg.addEventListener('click',e=>{if(bg.classList.contains('peek')){bg.classList.remove('peek');return}const b=e.target.closest('[data-ob]');if(!b)return;const a=b.dataset.ob;
      if(a==='peek'){bg.classList.add('peek');return}
      if(STEPS[OB.i][2]==='name'){const v=($('.onb-in',bg)?.value||'').trim();if(v){put('toplanti:name',v);try{C.name=v}catch{}}}
      if(a==='back'){OB.i=Math.max(0,OB.i-1);onbPaint();return}
      if(a==='next'&&OB.i<STEPS.length-1){OB.i++;onbPaint();return}
      put('toplanti:onb',1);if(!RM())bg.animate([{opacity:1},{opacity:0}],{duration:240}).finished.then(()=>bg.remove());else bg.remove();
      try{if(typeof People!=='undefined'&&!location.hash)People.home()}catch{}})}
  apply();document.addEventListener('DOMContentLoaded',()=>{apply();setTimeout(()=>{if(!/oda=|bitti/.test(location.hash))onboard()},900)});
  return{apply,set,get cfg(){return cfg},settings:paintSet,onboard,sunEl,PRE,ANIM}})();
window.Look=Look;
