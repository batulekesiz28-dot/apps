/* Kişiselleştir (2026-12-10) — tema, kendi rengin, gece/gündüz + “Dünyayla eş” (bulunduğun yerde güneş batarken yavaş yavaş kararır),
   parlaklık (oyunlardaki gibi ayar ekranı), hareketli arka plan, dil, araç çubukları. İlk açılışta kısa kurulum (oyuna girmeden önceki gibi).
   Kayıt sadece bu cihazda: toplanti:theme {p,acc,mode,br,anim,loc,lang}; kurulum görüldü toplanti:onb.
   Renkler CSS değişkenleriyle (--bg --bg2 --sf* --line* --ink* --acc --acc-ink); yüzeyler yazı renginin saydamı → açık/koyu ikisinde de çalışır. */
const Look=(()=>{
  const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const get=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch{return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
  const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='off';
  const PRE=[['gece','Gece','#0B0C10','#7AA2FF'],['okyanus','Okyanus','#06121C','#4FC3F7'],['orman','Orman','#07130D','#3DDC84'],['lav','Lav','#170B08','#FF7A59'],
    ['mor','Mor','#0F0A1A','#B794FF'],['gul','Gül','#170A12','#FF7EB6'],['altin','Altın','#13100A','#F5C451'],['amoled','Simsiyah','#000000','#E9E9EE']];
  const ANIM=[['','Sade'],['aurora','Kutup ışığı'],['yildiz','Yıldızlar'],['dalga','Dalga'],['kabarcik','Kabarcık'],['akis','Renk akışı']];
  /* çizimli (canvas) arka planlar — lookfx.js; fareyle etkileşenler 🖱 */
  const FX=[['galaksi','Galaksi'],['warp','Işık hızı'],['ag','Takımyıldız ağı'],
    /* 2026-12-12 yeni sahneler */['okyanus','Okyanus'],['sehir','Gece şehri'],['bulut','Bulutlar'],['ates','Kamp ateşi'],['sonbahar','Sonbahar'],['lav','Lav lambası'],
    /* 2026-12-10 yeni sahneler (lookfx.js) */['kuzey','Kuzey ışıkları'],['karadelik','Kara delik'],['nebula','Bulutsu'],['kayan','Kayan yıldızlar'],['havai','Havai fişek'],['denizanasi','Denizanası'],['koi','Koi gölü'],['kristal','Kristal'],
    ['akim','Rüzgâr akımı'],['ipek','İpek dalgalar'],['retro','Retro ufuk'],
    ['akiskan','Akışkan renk'],['bokeh','Bokeh'],['sakura','Sakura'],['matrix','Matrix'],['kar','Kar'],['yagmur','Yağmur'],['camda','Yağmurlu cam'],['bocek','Ateş böcekleri'],
    /* 2026-12-12b sade + etkileşimli */['izgara','Nokta ızgarası'],['pusula','Pusula'],['zen','Zen bahçesi'],['halka','Halkalar'],['kure','Yüzen küreler'],
    /* 2026-12-12b evren (galaksi tarzı, ayrıntılı) */['sarmal','Sarmal gökada'],['carpisma','Gökada çarpışması'],['kuasar','Kuasar'],['kume','Yıldız kümesi'],['yorunge','Gezegenler']];
  /* 2026-12-12b (kullanıcı: “arka planları kategorile, alt alta koy, EVREN SADE gibi etiketlerle”): seçici kategori kategori, alt alta.
     Her anahtar (FX + ANIM) bir kategoride olmalı — yeni sahne eklerken buraya da ekle (eklenmezse son kategoriye düşer). */
  const CATS=[['EVREN',['galaksi','sarmal','carpisma','kuasar','kume','yorunge','karadelik','nebula','warp','ag','kayan']],
    ['SADE',['','izgara','pusula','zen','halka','kure','aurora','dalga','akis','yildiz','kabarcik']],
    ['DOĞA',['okyanus','bulut','kuzey','sonbahar','sakura','koi','denizanasi','kar','yagmur','camda','ates','bocek']],
    ['ŞEHİR VE NEON',['sehir','retro','havai','matrix']],
    ['SOYUT',['lav','kristal','akiskan','akim','ipek','bokeh']]];
  /* yazı tipi, köşeler, düğme ve balon stili (2026-12-07) — yazı tipleri Google Fonts'tan sadece seçilince iner (Türkçe harfli olanlar) */
  const FONTS=[['','Sistem',''],['inter','Inter','Inter'],['geist','Geist','Geist'],['manrope','Manrope','Manrope'],['outfit','Outfit','Outfit'],['poppins','Poppins','Poppins'],
    ['nunito','Nunito','Nunito'],['quick','Quicksand','Quicksand'],['grotesk','Space Grotesk','Space Grotesk'],['lora','Lora','Lora'],['playfair','Playfair','Playfair Display'],['mono','JetBrains Mono','JetBrains Mono']];
  const RDS=[['sharp','Keskin'],['soft','Hafif'],['','Normal'],['round','Yuvarlak']];
  const BSS=[['','Dolu'],['soft','Yumuşak'],['line','Çizgili'],['grad','Gradyan'],['glass','Cam'],['3d','Kabarık']];
  const BBS=[['','Varsayılan'],['acc','Vurgu rengi'],['grad','Gradyan'],['line','Çizgili'],['glass','Cam'],['own','Kendi rengin']];
  /* 2026-12-23 (kullanıcı: “kişiselleştir daha detaylı olmalı”): balon rengi, mesaj aralığı, profil fotoğrafı şekli */
  const BCS=[['#2a62da','Mavi'],['#0c7a6b','Turkuaz'],['#1a7a43','Yeşil'],['#b84f14','Turuncu'],['#c23b4b','Kırmızı'],['#b8327a','Pembe'],['#7446d8','Mor'],['#3c4152','Gri'],['#f2c14e','Sarı'],['#f3dce6','Pudra']];
  const MSS=[['sik','Sıkı'],['','Normal'],['ferah','Ferah']],AVS=[['','Varsayılan'],['daire','Daire'],['kare','Yumuşak kare'],['damla','Damla']];
  const PACKS=[['modern','Modern',{ff:'inter',rd:'',bs:'',bb:''}],['uzay','Uzay',{ff:'geist',rd:'',bs:'grad',bb:'grad',anim:'galaksi',p:'gece',acc:''}],
    ['yumusak','Yumuşak',{ff:'nunito',rd:'round',bs:'soft',bb:'acc',p:'gul',acc:''}],['keskin','Keskin',{ff:'grotesk',rd:'sharp',bs:'line',bb:'line'}],
    ['zarif','Zarif',{ff:'playfair',rd:'soft',bs:'glass',bb:'glass',p:'altin',acc:''}],['neon','Neon',{ff:'outfit',rd:'round',bs:'grad',bb:'grad',anim:'retro',p:'mor',acc:''}],
    ['kod','Kodcu',{ff:'mono',rd:'sharp',bs:'line',bb:'line',anim:'matrix',p:'orman',acc:''}],['sakin','Sakin',{ff:'manrope',rd:'soft',bs:'soft',bb:'',anim:'ipek',p:'okyanus',acc:''}]];
  /* arayüz stilleri (2026-12-08, uikit.css) — [ad, görünen ad, kısa açıklama, Google Fonts aileleri (css2 family= parçaları)].
     md3 = material.css. 2026-12-10 kullanıcı kararı: SADECE bu 4 stil (diğerleri silindi; kayıtlı eski seçim → Material). Yeni stil: buraya + uikit.css'e jetonları + önizleme yazı tipi. */
  const UIS=[['md3','Material','Google Material 3 — hap düğmeler, dalga',''],
    ['retro','Klasik masaüstü','90’ların pencereleri: kabartmalı düğmeler, başlık çubukları',''],
    ['piksel','Piksel','8-bit oyun: bantlı gökyüzü, sert gölgeli kutular','Pixelify+Sans:wght@400;500;600;700'],
    ['terminal','Terminal','Tek aralıklı yazı, fosfor çerçeve','JetBrains+Mono:wght@400;500;600;700']];
  const uiOf=()=>{const u=cfg.ui;return u&&UIS.some(x=>x[0]===u)?u:'md3'};
  /* önizleme kartlarının yazı tipleri: sadece örnek harfler, AYRI adla (lkpv …) — tam yazı tipinin yerine geçmesin */
  let UPV=0;function uiPreviews(){if(UPV)return;UPV=1;const q=UIS.filter(x=>x[3]).map(x=>'family='+x[3].replace(/:wght@[^&]*/g,'').replace(/&family=/g,'&family=')).join('&');
    fetch('https://fonts.googleapis.com/css2?'+q+'&text='+encodeURIComponent("AaAyşeGörüşelim mi?Olur, 9'da!MesajKatıl>AYŞEKATILMESAJaayşe")+'&display=swap').then(r=>r.ok?r.text():'').then(css=>{if(!css)return;const st=document.createElement('style');st.id='lkuipv';
      st.textContent=css.replace(/font-family:\s*'([^']+)'/g,(m,f)=>`font-family:'lkpv ${f}'`);document.head.append(st)}).catch(()=>{UPV=0})}
  const secUI=()=>`<div class="lk-uis">${UIS.map(([k,n,d])=>{const on=uiOf()===k;return`<button type="button" class="lk-ui" data-lk="ui" data-v="${k}" aria-pressed="${on}" aria-label="${n} — ${d}">
      <div class="uk-pv" data-ui="${k}" aria-hidden="true"><em class="ukaa">Aa</em><div class="ukh"><i class="uka"></i>Ayşe</div><p class="ukm">Görüşelim mi?</p><p class="ukm me">Olur, 9'da!</p><div class="ukf"><span class="uki">Mesaj</span><span class="ukb">Katıl</span></div></div>
      <span class="lk-uin"><b>${n}</b><small>${d}</small></span></button>`}).join('')}</div>`;
  const fam=k=>(FONTS.find(f=>f[0]===k)||FONTS[0])[2];
  const gf=(fs,extra='')=>'https://fonts.googleapis.com/css2?'+fs.map(f=>'family='+encodeURIComponent(f).replace(/%20/g,'+')+(extra?'':':wght@400;500;600;700')).join('&')+extra+'&display=swap';
  function fontLink(id,href){let l=document.getElementById(id);if(!href){l?.remove();return}if(!l){l=document.createElement('link');l.id=id;l.rel='stylesheet';document.head.append(l)}if(l.href!==href)l.href=href}
  /* ayar ekranındaki örnekler: sadece adların harfleri iner (text=) */
  /* ayar ekranındaki örnekler: sadece adların harfleri iner (text=) — AYRI adla ("lkpv X"): aynı adla yüklenince
     seçili yazı tipinin tam hâlinin yerine geçip yazıları bozuyordu (bulanık/karışık görünüm) */
  let FPV=0;function fontPreviews(){if(FPV)return;FPV=1;const fs=FONTS.filter(f=>f[2]).map(f=>f[2]),tx=[...new Set((FONTS.map(f=>f[1]).join('')+PACKS.map(p=>p[1]).join('')+'Aa Merhaba!ğüşıöçİ').split(''))].join('');
    fetch(gf(fs,'&text='+encodeURIComponent(tx))).then(r=>r.ok?r.text():'').then(css=>{if(!css)return;const st=document.createElement('style');st.id='lkfpv';
      st.textContent=css.replace(/font-family:\s*'([^']+)'/g,(m,f)=>`font-family:'lkpv ${f}'`);document.head.append(st)}).catch(()=>{FPV=0})}
  const pvf=f=>f?`'lkpv ${f}','${f}',`:'';
  const isFx=k=>!!k&&FX.some(x=>x[0]===k)&&!!window.LookFX;
  const FZ=[[.9,'Küçük'],[1,'Normal'],[1.1,'Büyük'],[1.2,'Çok büyük']];
  const MODES=[['dark','🌙 Gece'],['light','☀️ Gündüz'],['sun','🌍 Dünyayla eş'],['sys','💻 Cihaza göre']];
  const D={p:'gece',acc:'',mode:'dark',br:1,anim:'',loc:null,lang:'tr',as:1,ad:1,ao:1,ab:0,amx:false,rp:.5,fz:1,ff:'',rd:'',bs:'',bb:'',bc:'#2a62da',ms:'',av:'',ui:''};
  let cfg={...D,...(get('toplanti:theme',{})||{})};
  /* v2: imleç takibi varsayılan KAPALI (kullanıcı: “imleç takibi gereksiz, tıklayınca bir şey olsun”) */
  if(!(cfg.v>=2)){cfg.amx=false;cfg.v=2}if(cfg.v<3){if(cfg.ab===3||cfg.ab==null)cfg.ab=0;cfg.v=3;put('toplanti:theme',cfg)}if(cfg.v<4){if(cfg.rp==null||cfg.rp===.72)cfg.rp=.5;cfg.v=4;put('toplanti:theme',cfg)}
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
  /* 🖼 sohbete özel arka plan (2026-12-12, kullanıcı: “her sohbete kendi arka planı, ayrı tuşla”): `toplanti:chatbg` {kod:{a}}; Chat açılınca
     `chatBg(kod)` → OVR = {anim, + favorinin kayıtlı ayarları}. Çizim sırasında cfg geçici olarak cfg+OVR olur (`eff`) — kayıtlı ayarlar DEĞİŞMEZ. */
  let OVR=null,CBC='',CBT=0;
  /* 📱 telefon kuralı (2026-12-23 + 2026-12-24 “kar, yağmur gibi basit arka planlar telefonda çalışsın ama kasmasın”): telefonda sadece telbg.js'in
     hafif sahneleri (TelBg.has) ve fotoğraf çalışır; ötekiler “Bilgisayarda çalışanlar” altında kırmızı durur. Tema cihazlar arasında eşitlendiği için kayıt DEĞİŞMEZ — bilgisayardaki galaksi yerinde kalır,
     telefonda çizilirken (eff) sade zemine düşer. */
  const TEL=()=>{try{return matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<=600}catch{return false}};
  const hafif=k=>TEL()&&!!window.TelBg?.has(k),telNo=k=>!!k&&k!=='foto'&&TEL()&&!hafif(k),telA=k=>telNo(k)?'':k||'',curA=()=>OVR&&!telNo(OVR.anim)?OVR.anim||'':telA(cfg.anim);
  const telMsg=()=>toast2('Telefonda kullanılamaz — bilgisayarda çalışır');
  const cbgMap=()=>{const m=get('toplanti:chatbg',{});return m&&typeof m==='object'?m:{}};
  function eff(fn){const a=curA();if(!OVR&&a===(cfg.anim||''))return fn();const keep=cfg;cfg={...cfg,...OVR,anim:a};try{return fn()}finally{cfg=keep}}
  function apply(){eff(apply0)}
  function apply0(){const P=pre(),acc=cfg.acc||P[3],f=dayF(),root=document.documentElement,st=root.style;root.classList.toggle('lk-ov',!!(OVR&&cfg.anim));root.classList.toggle('ph-z',cfg.ph==='z');
    /* parlaklık: yazıya filtre KOYMADAN; parlatma beyaza en çok %9 karışır (eskiden %27 → %130'da sayfa bembeyaz/gri oluyordu, 2026-12-10) — (html'e filter yazıları bulanıklaştırıyordu) — zemin renkleri + hareketli katman */
    const B=Math.max(.7,Math.min(1.3,cfg.br||1)),bri=h=>Math.abs(B-1)<.01?h:mix(h,B<1?'#000000':'#FFFFFF',B<1?(1-B)*1.4:(B-1)*.3);
    const bgD=P[2],bgL=mix('#F4F5F9',acc,.07),bg=bri(mix(bgD,bgL,f)),bg2=bri(mix(mix(bgD,'#ffffff',.04),'#FFFFFF',f)),ink=B<.99?mix(mix('#F3F4F8','#14161B',f),'#000000',(1-B)*.5):mix('#F3F4F8','#14161B',f);
    const accL=lum(acc)>.35?mix(acc,'#000000',.4):acc,ac=mix(acc,accL,f),[r,g,b]=rgb(ink);
    const a=x=>`rgba(${r},${g},${b},${x})`;
    const V={'--bg':bg,'--bg2':bg2,'--ink':ink,'--ink2':a(.76),'--ink3':a(.6),'--sf':a(.06+f*.0),'--sf2':a(.1),'--sf3':a(.15),'--line':a(.09+f*.03),'--line2':a(.17),'--acc':ac,'--acc-ink':lum(ac)>.18?'#0B0C10':'#FFFFFF',/* açık zeminde hata/başarı yazısı okunsun (2026-12-10w) */'--err':mix('#FF7378','#B4232A',f),'--ok':mix('#3DDC84','#167A43',f)};
    for(const k in V)st.setProperty(k,V[k],'important');st.colorScheme=f>.5?'light':'dark';root.dataset.theme=f>.5?'light':'dark';root.classList.toggle('lk-light',f>.5);window.Duzen?.acc();/* kendi arayüzünün vurgu rengi temanınkinin üstüne yazılır */
    let m=$('meta[name=theme-color]');if(!m){m=document.createElement('meta');m.name='theme-color';document.head.append(m)}m.content=bg;
    st.filter='';st.setProperty('--lk-br',cfg.br&&Math.abs(cfg.br-1)>.01?cfg.br:1);root.classList.toggle('lk-fl',!hafif(cfg.anim)&&((cfg.ab||0)>0||!!(cfg.br&&Math.abs(cfg.br-1)>.01)));
    try{window.LookFX?.pal({acc:ac,ink,bg,light:f>.5})}catch{}st.setProperty('--lk-ao',cfg.ao??1);st.setProperty('--lk-dn',cfg.ad??1);st.setProperty('--lk-rp',cfg.rp??.5);st.setProperty('--lk-bl',(cfg.ab??0)+'px');
    const F=fam(cfg.ff);fontLink('lkfont',F?gf([F]):'');if(F)st.setProperty('--fontT',`"${F}",-apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif`,'important');else st.removeProperty('--fontT');
    {const u=uiOf(),U=UIS.find(x=>x[0]===u);root.dataset.lkUi=u;root.classList.toggle('uk',u!=='md3');root.classList.toggle('uk-ff',!!F);
      if(window.MD){if(MD.get()!==(u==='md3'?'md3':'klasik'))MD.set(u==='md3'?'md3':'klasik')}else root.classList.toggle('md3',u==='md3');
      fontLink('lkuif',U&&U[3]&&!F?'https://fonts.googleapis.com/css2?family='+U[3]+'&display=swap':'')}
    for(const [k,a] of [['rd','lkRd'],['bs','lkBs'],['bb','lkBb'],['ms','lkMs'],['av','lkAv']])if(cfg[k])root.dataset[a]=cfg[k];else delete root.dataset[a];{const bc=/^#[0-9a-f]{6}$/i.test(cfg.bc||'')?cfg.bc:D.bc;st.setProperty('--lk-bc',bc);st.setProperty('--lk-bci',lum(bc)>.18?'#0B0C10':'#FFFFFF')}
    const app=document.getElementById('app');if(app)app.style.zoom=cfg.fz&&cfg.fz!==1?cfg.fz:'';
    root.classList.toggle('lk-anim',!!cfg.anim);root.classList.toggle('lk-tel',TEL());if(document.body)bgLayer({acc:ac,ink,light:f>.5});root.lang=cfg.lang==='en'?'en':'tr';try{window.I18N?.set(cfg.lang)}catch{}}
  let FXH=null;/* imleç takibi: genelde kapalı (kullanıcı tercihi); takımyıldız ağında fare sahnenin kendisi (bir yıldız olur, noktaları iter) → orada varsayılan açık, ayrı anahtarla kapanır (şikayet: “takımyıldızında mouse arka planı hareket ettirmiyor”) */
  const MXD={ag:1,koi:1,izgara:1,pusula:1,zen:1,halka:1,kure:1},mxOn=()=>TEL()?false:MXD[cfg.anim]?cfg['amx_'+cfg.anim]!==false:cfg.amx===true;
  const fxo=()=>({sp:cfg.as??1,dn:cfg.ad??1,mx:mxOn(),bl:cfg.ab||0}); /* bl: bulanıkken tuval düşük çözünürlükte çizilir (zaten bulanık görünecek → çok daha az iş) */
  /* telefon sahnesi (telbg.js): ayar/renk değişince bir kez yeniden çizilir; ilk açılışta liste ekrana geldikten sonra kurulur */
  let TBH=null,TBK='',TBT=0,TBI=0;const tbSil=()=>{clearTimeout(TBT);TBH?.stop();TBH=null;TBK=''};
  function telKat(l,pal){const k=cfg.anim,o={sp:cfg.as??1,dn:cfg.ad??1,ao:cfg.ao??1,pal},key=[k,o.sp,o.dn,k==='yildiz'?o.ao:'',pal.acc,pal.ink,pal.light,document.documentElement.dataset.motion||''].join('|');
    if(TBK===key)return;const yeni=!TBK;TBK=key;l.dataset.a=key;l.className='lkbg a-tb';clearTimeout(TBT);const kur=()=>{TBI=1;if(TBK===key&&l.isConnected)TBH=TelBg.mount(l,k,o)};if(TBI&&yeni)kur();else TBT=setTimeout(kur,TBI?140:450)}
  function bgLayer(pal){let l=$('#lkbg');if(!cfg.anim){tbSil();FXH?.stop();FXH=null;l?.remove();return}if(!l){l=document.createElement('div');l.id='lkbg';l.setAttribute('aria-hidden','true');document.body.prepend(l)}
    if(hafif(cfg.anim)){FXH?.stop();FXH=null;telKat(l,pal);return}tbSil();
    const mo=document.documentElement.dataset.motion||'',pt=cfg.anim==='kabarcik',key=cfg.anim+'|'+mo+(pt?'|'+(cfg.ad??1)+'|'+(cfg.as??1):'');
    if(l.dataset.a!==key){l.dataset.a=key;FXH?.stop();FXH=null;
      if(isFx(cfg.anim)){l.className='lkbg a-fx';l.innerHTML='<canvas></canvas><b class="lk-scr"></b>';const cv=l.firstChild;cv.style.setProperty('--o-fx',LookFX.op(cfg.anim));FXH=LookFX.mount(cv,cfg.anim,fxo())}
      else{l.className='lkbg a-'+cfg.anim;l.innerHTML=(cfg.anim==='foto'?'<i class="lk-ph"></i>':pt?parts(cfg.anim):'')+'<b class="lk-hz"></b><b class="lk-scr"></b>'}}
    if(cfg.anim==='foto'){const ph=l.querySelector('.lk-ph'),u=bgImg();if(ph&&ph._u!==u){ph._u=u;ph.style.backgroundImage=u?`url("${u}")`:''}}
    else if(FXH){FXH.set(fxo());LookFX.kick()}}
  /* kabarcık: tane sayısı yoğunluğa, hız ayara göre (rastgele yer, boy, süre) */
  function parts(a){const n=Math.round(10*(cfg.ad??1)),sp=cfg.as??1,R=Math.random;let h='';
    for(let i=0;i<n;i++){const d=(12+R()*13)/sp,s=12+R()*36;h+=`<i style="--x:${(R()*98).toFixed(1)};--s:${s.toFixed(0)}px;--d:${d.toFixed(1)}s;--w:${(-R()*d).toFixed(1)}s"></i>`}return h}
  /* arka plana tıkla → sahne tepki verir (çizimli: LookFX.burst, sade olanlar: dalga halkası). Düğme, yazı, mesaj vb. üstünde değil. */
  /* Tıkla / basılı tut — her yerde (sohbetin boşlukları dahil). Yazının, düğmenin, balonun ÜSTÜNDE çalışmaz (tıklama/seçme bozulmasın);
     efekt bir kare sonra başlar → tıklamayı asla geciktirmez. Kısa dokunuş = patlama; basılı tut = imlecin altında enerji dolar
     (sahne de tepki verir: galaksi hızlanır, yapraklar girdap olur, yağmur fırtınaya döner…), bırakınca gücü kadar büyük patlama. */
  const NOFX='button,a,input,textarea,select,label,video,audio,iframe,img,canvas,svg,[contenteditable],[role=button],[role=menu],[role=dialog],[role=slider],[role=tab],[draggable=true],.ch-b,.ch-pop,.sh-bg,.onb-c,.tile,.dock,.vp,.sb-r,.cisl,.toast,.ch-mhs,.pcard-bg,.ch-vw,.ch-f,.ch-hd,.nws,.tt,.ms-bg,.memo-bg';
  const TXT='p,h1,h2,h3,h4,h5,b,strong,small,span,em,i,li,time,code,pre,kbd,dt,dd,td,th,figcaption,blockquote';
  /* imlecin altında gerçekten yazı var mı (kutunun boş kısmı sayılmaz) */
  function onText(e){const t=e.target;if(t.closest?.(TXT))return true;try{const r=document.caretRangeFromPoint?.(e.clientX,e.clientY);const n=r?.startContainer;
    if(n&&n.nodeType===3&&n.textContent.trim()){const rr=document.createRange();rr.selectNodeContents(n);for(const q of rr.getClientRects())if(e.clientX>=q.left-2&&e.clientX<=q.right+2&&e.clientY>=q.top-2&&e.clientY<=q.bottom+2)return true}}catch{}return false}
  const PT={id:null,x:0,y:0,t:0,mv:0,el:null,css:0};
  /* 2026-12-10 (kullanıcı: “zirve olayını her arka plan için yap”): sade (CSS) arka planlarda da basılı tut = zirve. Çizimli sahnelerle (lookfx S.he)
     aynı zarf: basılıyken ~2.2 sn'de yumuşakça zirveye (--hz 0..1), bırakınca ~1.3 sn'de söner. --hz renk katmanlarının yoğunluğunu artırır
     (look.css #lkbg --o) ve tutulan yerde büyüyen yumuşak ışığı (.lk-hz, sadece transform/opacity) sürer. */
  const HZ={v:0,on:0,t0:0,last:0,raf:0};
  function hzRun(now){HZ.raf=0;const l=$('#lkbg');if(!l||FXH){HZ.v=0;HZ.on=0;return}const dt=Math.min(.05,(now-(HZ.last||now))/1000);HZ.last=now;
    const k=HZ.on?Math.min(1,(now-HZ.t0)/2200):0,tk=k*k*(3-2*k);HZ.v=tk>=HZ.v?tk:HZ.v+(tk-HZ.v)*(1-Math.pow(.1,dt));if(!HZ.on&&HZ.v<.004)HZ.v=0;
    l.style.setProperty('--hz',HZ.v.toFixed(3));if(HZ.on||HZ.v)HZ.raf=requestAnimationFrame(hzRun);else HZ.last=0}
  const hzAt=(x,y)=>{const l=$('#lkbg');l?.style.setProperty('--hx',x+'px');l?.style.setProperty('--hy',y+'px')};
  const hzGo=()=>{if(!HZ.raf){HZ.last=0;HZ.raf=requestAnimationFrame(hzRun)}};
  function fxLayer(){let l=$('#lkfxl');if(!l){l=document.createElement('div');l.id='lkfxl';l.setAttribute('aria-hidden','true');const ref=$('#lkbg');if(ref)ref.after(l);else document.body.prepend(l)}return l}
  document.addEventListener('pointerdown',e=>{if(!curA()||TEL()/* telefonda dokunma/basılı tutma etkisi yok (kullanıcı) */||e.button>0||RM()||document.documentElement.dataset.motion==='off'||!e.isPrimary||location.hash.startsWith('#ayarlar')/* ayarlarda boşluğa tıklamak sahneyi oynatmaz */)return;
    if(e.target.closest?.(NOFX)||onText(e)||getSelection?.()?.toString())return;const l=$('#lkbg');if(!l)return;
    Object.assign(PT,{id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),mv:0,css:!FXH});
    requestAnimationFrame(()=>{if(PT.id!==e.pointerId)return;if(FXH)LookFX.hold(PT.x,PT.y);else{hzAt(PT.x,PT.y);HZ.on=1;HZ.t0=performance.now();hzGo()}
      /* CSS küresi (lk-hold) kaldırıldı */})},{passive:true});
  document.addEventListener('pointermove',e=>{if(PT.id!==e.pointerId)return;PT.x=e.clientX;PT.y=e.clientY;
    if(getSelection?.()?.toString()){end(e,true);return}
    if(FXH)LookFX.holdMove(PT.x,PT.y);else if(HZ.on)hzAt(PT.x,PT.y);else if(PT.el){PT.el.style.left=PT.x+'px';PT.el.style.top=PT.y+'px'}},{passive:true});
  function end(e,cancel){if(PT.id==null||(e&&PT.id!==e.pointerId))return;const ms=performance.now()-PT.t,k=Math.min(1,ms/2200);PT.id=null;
    if(FXH){LookFX.release(cancel)}else if(HZ.on){HZ.on=0;hzGo()}
    if(PT.el){const h=PT.el;PT.el=null;h.remove();if(!cancel&&ms<220){const L=fxLayer(),b=document.createElement('b');b.className='lk-rip';b.style.left=PT.x+'px';b.style.top=PT.y+'px';b.style.setProperty('--k',ms<220?0:k);L.append(b);setTimeout(()=>b.remove(),700)}}}
  document.addEventListener('pointerup',e=>end(e,false),{passive:true});
  document.addEventListener('pointercancel',e=>end(e,true),{passive:true}); /* dokunmatikte kaydırma başladı → efekt iptal */
  addEventListener('blur',()=>end(null,true));
  /* arka planın arayüzle etkileşimi: balonlar/paneller engel olur (yağmur çarpıp sıçrar, yapraklar konar), galaksi ana panelin kapatmadığı boş alana kayar */
  function layoutFX(){if(!FXH||document.hidden||LookFX.locked?.())return; /* basılı tutarken yerleşim donar: çekilen balonlar “boş alanı” değiştirip sahneyi kaydırıyordu */const W=innerWidth,Hh=innerHeight,ob=[];
    for(const el of document.querySelectorAll('.ch-list .ch-b,.hm-x,.hm-main,.ch-f,.lk-pv,.gi-q button')){const r=el.getBoundingClientRect(),f=window.DraftFX?.falling?.()?DraftFX.dy(el.closest('.ch-m')):0;/* inen balonun duracağı yer: damla eski yerine çarpıp havada sıçramasın */if(r.width<24||r.height<14||r.bottom<0||r.top>Hh||r.right<0||r.left>W)continue;ob.push({l:r.left,t:r.top-f,r:r.right,b:r.bottom-f,k:el.classList.contains('ch-b')?1:0});if(ob.length>90)break}
    LookFX.obs(ob);
    /* 2026-12-12b (kullanıcı: “çok fazla küçültüyor, daha büyük olsun; ana sayfada yazıların arkasından görünsün”): ANA EKRANDA sahne boşluk aramaz —
       sağ bölmenin ortasında, büyük ve tam parlak, yazıların arkasında durur (kartın zemini look.css'te yarı saydam). Sohbette boşluk bulucu devam eder ama daha az küçülür. */
    const home=document.querySelector('#pane .hm-x');
    /* telefon (2026-12-21, kullanıcı: “telefonda arka plan açılmıyor”): sohbet listesi bütün ekranı kaplıyor → boşluk bulucu yer bulamayıp sahneyi
       küçük ve soluk (a .25) çiziyordu. Liste ekranındayken sahne ana ekrandaki gibi ortada, büyük ve tam parlak durur. */
    const sbl=$('#sb');if(W<=760&&sbl&&sbl.getClientRects().length&&sbl.getBoundingClientRect().width>=W*.9){const m0=Math.min(W,Hh);LF.p={x:W/2,y:Hh*.46};
      LookFX.focus({x:.5,y:.46,r:Math.min(.75,Math.max(W*.48,Hh*.3)/m0),a:1});return}
    if(home&&home.getClientRects().length){const pr=$('#pane')?.getBoundingClientRect()||{left:0,width:W},m0=Math.min(W,Hh),cx=pr.left+pr.width/2,rad=Math.min(pr.width*.44,Hh*.5);LF.p={x:cx,y:Hh*.5};
      LookFX.focus({x:cx/W,y:.5,r:Math.min(.75,rad/m0),a:1});return}
    /* odak (2026-12-10, kullanıcı: “galaksi sohbetlerin arkasında kalmasın, kendini ayarlasın”): ekran 2:1 hücrelere bölünür (galaksi yatay elips),
       arayüzün kapattığı hücreler (kenar çubuğu, başlık, mesaj balonları, yazma çubuğu, paneller, ayarlar…) işaretlenir, en büyük BOŞ kare bulunur →
       sahne oraya kayar ve o boşluğa sığacak kadar küçülür; hiç yer yoksa soluklaşır (a). Eskiden sadece ana ekranda bakılıyordu, sohbette sağ-ortaya düşüyordu. */
    const u=Math.max(16,Hh/26),cw=u*2,nc=Math.ceil(W/cw),nr=Math.ceil(Hh/u),G=new Uint8Array(nc*nr),pad=14;
    for(const el of document.querySelectorAll(FOCSEL)){const r=window.BubFX?.rest?.(el)||el.getBoundingClientRect(); /* balonun DURAN yeri (salınım sahneyi oynatmasın) */if(r.width<8||r.height<8||r.bottom<0||r.top>Hh||r.right<0||r.left>W)continue;
      const c0=Math.max(0,Math.floor((r.left-pad)/cw)),c1=Math.min(nc-1,Math.floor((r.right+pad-1)/cw)),r0=Math.max(0,Math.floor((r.top-pad)/u)),r1=Math.min(nr-1,Math.floor((r.bottom+pad-1)/u));
      for(let y=r0;y<=r1;y++)G.fill(1,y*nc+c0,y*nc+c1+1)}
    const D=new Uint16Array(nc*nr),P0=LF.p;let best=0,bx=0,by=0,bd=1e9;
    for(let y=0;y<nr;y++)for(let x=0;x<nc;x++){const i=y*nc+x;if(G[i])continue;const s=D[i]=x&&y?1+Math.min(D[i-1],D[i-nc],D[i-nc-1]):1;if(s<best)continue;
      /* eşitlikte bir önceki yere en yakın kare (galaksi zıplamasın) */
      const cx=(x-s/2+1)*cw,cy=(y-s/2+1)*u,d=P0?Math.hypot(cx-P0.x,cy-P0.y):Math.hypot(cx-W*.72,cy-Hh*.5);if(s>best||d<bd){best=s;bx=x;by=y;bd=d}}
    const m=Math.min(W,Hh);if(!best){LookFX.focus({x:.5,y:.5,r:.2,a:.25});return}
    /* galaksi eğik elips: yarı genişlik ≈ .96r, yarı yükseklik ≈ .58r → 2:1 kutuya r ≤ .86·kenar sığar */
    const cx=(bx-best/2+1)*cw,cy=(by-best/2+1)*u,rad=Math.max(best*u*1.05,m*.36);LF.p={x:cx,y:cy};/* boşluğa tam sığdırmaz: biraz taşabilir (kullanıcı: çok küçülüyordu) */
    LookFX.focus({x:cx/W,y:cy/Hh,r:Math.min(.75,rad/m),a:clamp01(rad/(m*.2))})}
  const LF={p:null},clamp01=x=>Math.max(.5,Math.min(1,x));
  const FOCSEL='.sb,.ch-hd,.hm-top,.ch-m .ch-b,.ch-e,.ch-day span,.ch-f,.ch-nm,.ch-rp,.hm-x,.st-p>:last-child,.st-n,.lk-set,.onb-c,.wd,.dock,.cisl,.sh-bg>*';
  setInterval(layoutFX,window.LookFX?.low?900:450);addEventListener('resize',()=>setTimeout(layoutFX,60));document.addEventListener('scroll',()=>{clearTimeout(PT.st);PT.st=setTimeout(layoutFX,60)},{passive:true,capture:true});
  /* Görünüm › Hareket değişince çizimli arka plan yeniden başlasın/dursun */
  new MutationObserver(()=>{if(curA()&&document.body)eff(bgLayer)}).observe(document.documentElement,{attributes:true,attributeFilter:['data-motion']});
  function set(p,oto){Object.assign(cfg,p);save();if(!oto)window.Duzen?.tema?.(p);apply();if($('.lk-set'))paintSet($('.lk-set'));if($('.onb'))onbPaint()}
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
  /* parlaklık (2026-12-09, kullanıcı: “parlaklık yeri bozuk”): tek kart — solda oyunlardaki gibi 3 deneme karesi, sağda yüzde + kaydırıcı + uçlar.
     Eski hâli tam genişlik siyah şerit + ayrı kaydırıcıydı, geniş ekranda dağılıyordu. */
  const brPct=v=>Math.round((+v||1)*100)+'%';
  const secBr=()=>`<div class="lk-brw"><div class="lk-cal" aria-hidden="true"><i style="--l:.05"></i><i style="--l:.12"></i><i style="--l:.22"></i></div>
    <div class="lk-brc"><div class="lk-brt"><span>Soldaki kare zar zor görünsün</span><b class="lk-brv">${brPct(cfg.br)}</b></div>
    <input type="range" class="lk-br" data-lk="br" min="0.7" max="1.3" step="0.02" value="${cfg.br}" aria-label="Parlaklık"><div class="lk-brl"><small>Daha koyu</small><button type="button" class="lnk" data-lk="br0"${(+cfg.br||1)===1?' hidden':''}>Sıfırla</button><small>Daha parlak</small></div></div></div>`;
  /* ★ favori arka planlar (2026-12-12, kullanıcı: “favori arka planlarımızı seçme getir”): her kutunun köşesinde yıldız (sağ tık / F de olur);
     favoriler seçicinin en üstünde FAVORİLER kategorisinde toplanır (kendi kategorilerinde de kalır), 🎲 2+ favori varsa onlardan seçer. Cihazda `toplanti:bgfav`. */
  const favs=()=>{try{const a=JSON.parse(localStorage.getItem('toplanti:bgfav')||'[]');return Array.isArray(a)?a:[]}catch{return[]}};
  const STAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>';
  const aBtn=([k,n],fx)=>{const f=favs().includes(k);return`<div class="lk-aw${f?' fav':''}" data-fk="${k}">${aBtn0([k,n],fx)}<button type="button" class="lk-fv" data-lk="fav" data-v="${k}" aria-pressed="${f}" aria-label="${n}: ${f?'favorilerden çıkar':'favorilere ekle'}" data-tip="${f?'Favorilerden çıkar':'Favorilere ekle'}">${STAR}</button></div>`};
  const aBtn0=([k,n],fx)=>`<button type="button" class="lk-a${telA(cfg.anim)===k?' on':''}${telNo(k)?' no':''}" data-lk="anim" data-v="${k}" aria-pressed="${telA(cfg.anim)===k}"${telNo(k)?' aria-disabled="true"':''}>${hafif(k)?`<i class="lkbg mini a-tb"><canvas data-tb="${k}"></canvas></i>`:fx?`<i class="lkbg mini a-fx"><canvas data-fx="${k}"${telNo(k)?' data-dur="1"':''}></canvas></i>`:`<i class="lkbg mini a-${k||'yok'}">${k==='kabarcik'?'<i></i><i></i><i></i><i></i>':''}</i>`}<span>${n}${telNo(k)?'<small>Telefonda kullanılamaz</small>':''}</span></button>`;
  /* 📷 kendi fotoğrafın arka plan (2026-12-12, kullanıcı: “dışarıdan istediğimiz fotoğrafı arka plan yap”): cihazda kalır (toplanti:bgimg, en çok 1920 px JPEG),
     cfg.anim='foto'. Belirginlik/bulanıklık/yazı zemini ayarları aynen çalışır; hareket açıksa çok yavaş yakınlaşıp kayar (Ken Burns). */
  const bgImg=()=>{try{return localStorage.getItem('toplanti:bgimg')||''}catch{return''}};
  const secPhoto=()=>{const u=bgImg();return`<div class="lk-phw"><b class="lk-sub">Kendi fotoğrafın</b><div class="lk-phr">
      ${u?`<button type="button" class="lk-a${cfg.anim==='foto'?' on':''}" data-lk="anim" data-v="foto" aria-pressed="${cfg.anim==='foto'}"><i class="lkbg mini a-foto"><i class="lk-ph" style="background-image:url('${u}')"></i></i><span>Fotoğrafım</span></button>`:''}
      <label class="btn sec lk-phb" tabindex="0" role="button">📷 ${u?'Başka fotoğraf':'Fotoğraf seç'}<input type="file" accept="image/*" data-lk="bgimg" hidden></label>
      ${u?`<button type="button" class="lnk" data-lk="bgx">Kaldır</button>`:''}</div><small class="lk-how">${TEL()?'Sadece bu cihazda kalır.':'Bilgisayarından ya da telefonundan bir fotoğraf seç; buraya sürükleyip bırakabilir ya da yapıştırabilirsin (Ctrl+V). Sadece bu cihazda kalır.'}</small></div>`};
  function bgPick(file){if(!file||!/^image\//.test(file.type||'')){toast2('Bu bir fotoğraf değil');return}const url=URL.createObjectURL(file),im=new Image();
    im.onload=()=>{URL.revokeObjectURL(url);let d='';for(const [mx,q] of [[1920,.85],[1440,.78],[1080,.7]]){const k=Math.min(1,mx/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');
        c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);d=c.toDataURL('image/jpeg',q);
        try{localStorage.setItem('toplanti:bgimg',d);set({anim:'foto'});toast2('🖼️ Arka plan fotoğrafın oldu');return}catch{}}
      toast2('Fotoğraf çok büyük, kaydedilemedi')};
    im.onerror=()=>{URL.revokeObjectURL(url);toast2('Fotoğraf açılamadı')};im.src=url}
  /* Kişiselleştir açıkken fotoğraf sürükle-bırak / yapıştır */
  document.addEventListener('dragover',e=>{if(e.target.closest?.('.lk-set')&&[...(e.dataTransfer?.items||[])].some(i=>i.type.startsWith('image/'))){e.preventDefault()}});
  document.addEventListener('drop',e=>{if(!e.target.closest?.('.lk-set'))return;const f=[...(e.dataTransfer?.files||[])].find(x=>x.type.startsWith('image/'));if(f){e.preventDefault();bgPick(f)}});
  document.addEventListener('paste',e=>{if(!document.querySelector('.lk-set')||e.target.closest?.('input,textarea,[contenteditable]'))return;const f=[...(e.clipboardData?.files||[])].find(x=>x.type.startsWith('image/'));if(f){e.preventDefault();bgPick(f)}});
  /* 🔊 müziğe göre oynasın (2026-12-12, kullanıcı: “hoparlörümü algılasın, arkadaki canlı galaksi ritimle oynasın”). Bas enerjisi → vuruş: sahne kendi tıklama
     tepkisini verir (galaksi döner/parlar) + arka plan hafifçe nabız atar; ses seviyesi sahnenin hızını artırır. Ses hiçbir yere gönderilmez. Hareket kapalıysa çalışmaz.
     2026-12-12b (kullanıcı: “bilgisayar sesi için ekran paylaşımı istiyor, başka çözüm bul”): tarayıcı sistem sesini YALNIZCA ekran paylaşımıyla verir, o yüzden
     “Bilgisayar sesi” önce izinsiz yolları dener: 1) Toplanti.exe (`tpNative` {t:'aud',on}) 2) Jarvis çekirdeği (ws 8765, aynı mesaj) — ikisi de Windows'un hoparlör
     ölçerini (IAudioMeterInformation, ses KAYDEDİLMEZ, sadece seviye) ~30 kez/sn `{t:'aud',lv}` gönderir. İkisi de yoksa açıklama + son çare ekran paylaşımı (`shr`).
     “Müzik çal” (`file`): müzik dosyasını uygulamanın içinde çalar ve doğrudan dinler — hiç izin istemez. Mikrofon izni tarayıcıda bir kez verilir, hatırlanır. */
  const AU={on:'',st:null,ctx:null,an:null,raf:0,avg:0,lb:0,env:0,lv:0,ws:null,el:null,nm:''};
  const AUN={nat:'Bilgisayar sesi dinleniyor (Windows uygulaması)',jv:'Bilgisayar sesi dinleniyor (Jarvis)',sys:'Bilgisayar sesi dinleniyor (paylaşım)',mic:'Mikrofon dinleniyor',file:'Çalıyor'};
  const secAu=()=>`<div class="lk-auw"><b class="lk-sub">Müziğe göre oynasın</b><div class="lk-phr">${AU.on?`<span class="lk-aul" aria-live="polite"><i class="lk-aud" aria-hidden="true"></i>${AUN[AU.on]}${AU.on==='file'&&AU.nm?': '+esc(AU.nm):''}</span>${AU.on==='file'?`<button type="button" class="btn sec" data-lk="aup">${AU.el?.paused?'▶ Devam':'⏸ Duraklat'}</button>`:''}<button type="button" class="btn sec" data-lk="au0">Durdur</button>`
      :`<button type="button" class="btn sec" data-lk="au" data-v="pc" data-tip="Bilgisayarında çalan sesi dinler: açılan pencerede “sesi de paylaş”ı işaretle (görüntü kullanılmaz)">🔊 Bilgisayar sesi</button><label class="btn sec" data-tip="İzin istemez: seçtiğin müzik burada çalar">🎵 Müzik çal<input type="file" accept="audio/*" multiple hidden data-lk="aufile"></label><button type="button" class="btn sec" data-lk="au" data-v="mic">🎤 Mikrofon</button>`}</div>
      ${AU.why?`<p class="lk-how lk-auq" role="status">${AU.why}</p>`:''}
      <small class="lk-how">Çalan müziğin ritmiyle arka plan nabız atar, vuruşlarda parlar. <b>Bilgisayar sesi</b> tarayıcının paylaşım penceresinden sesi alır (sadece ritim ölçülür, hiçbir yere gönderilmez). <b>Müzik çal</b> hiç izin istemez.</small></div>`;
  /* izinsiz bilgisayar sesi: Windows uygulaması ya da Jarvis; olmazsa null + AU.why */
  const AUDV='2026.12.12a';
  function auPC(){return new Promise(res=>{let ws,done=0;const fin=v=>{if(done)return;done=1;clearTimeout(t);if(!v){try{ws?.close()}catch{}}res(v)};
    const t=setTimeout(()=>fin(null),2500);
    try{ws=typeof jvSock==='function'?jvSock():new WebSocket('ws://127.0.0.1:8765')}catch{fin(null);return}
    ws.onerror=()=>fin(null);ws.onclose=()=>{if(!done)fin(null);else if(AU.ws===ws&&AU.on)auStop()};
    ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}
      if(m.t==='hello'){if(String(m.v||'')<AUDV){AU.old=m.native?'nat':'jv';fin(null);return}ws.send(JSON.stringify({t:'auth',token:(()=>{try{return localStorage.getItem('jarvis:token')||''}catch{return''}})()}))}
      else if(m.t==='need_pair'){AU.old='pair';fin(null)}
      else if(m.t==='ready')ws.send(JSON.stringify({t:'aud',on:true}));
      else if(m.t==='aud'){if(m.none){AU.old='none';fin(null);return}if(!done)fin(ws);if(typeof m.lv==='number'&&AU.ws===ws)auFeed(m.lv)}}})}
  function auFeed(lv){if(document.hidden)return;const v=Math.min(1,lv*1.25);auBeat(v,v,.12)}
  async function auStart(m){auStop(1);AU.why='';AU.old='';let st;
    /* 2026-12-16 (kullanıcı: web = exe, hiçbir şey indirmek gerekmesin): tarayıcıda exe/Jarvis yoksa doğrudan paylaşım penceresinden ses (görüntü hemen kapatılır, ses kaydedilmez) */
    if(m==='pc'&&!(typeof NATIVE!=='undefined'&&NATIVE)&&!(()=>{try{return localStorage.getItem('jarvis:token')}catch{}})())m='sys';
    if(m==='sys')toast2('Açılan pencerede bir sekme ya da ekran seç ve “sesi de paylaş”ı işaretle — görüntü kullanılmaz');
    if(m==='pc'){toast2('🔊 Bilgisayar sesi aranıyor…');const ws=await auPC();
      if(ws){AU.ws=ws;Object.assign(AU,{on:typeof NATIVE!=='undefined'&&NATIVE?'nat':'jv',avg:0,lb:0,env:0,lv:0});document.documentElement.classList.add('lk-au');repaint();toast2('🔊 Müzik dinleniyor — ekran paylaşımı yok');return}
      const nat=typeof NATIVE!=='undefined'&&NATIVE;
      AU.why=AU.old==='nat'?'Windows uygulaman eski sürüm: Toplanti.exe\'yi yeniden indirip aç, bilgisayar sesini izinsiz dinlesin.'
        :AU.old==='jv'?'Jarvis eski sürüm: Jarvis penceresini kapatıp aç, kendini güncellesin.'
        :AU.old==='pair'?'Jarvis bu tarayıcıyla eşleşmemiş: Jarvis uygulamasını bir kez açıp eşleştir.'
        :AU.old==='none'?'Jarvis bu bilgisayarda hoparlörü dinleyemiyor (sadece Windows).'
        :nat?'Windows uygulaması hoparlöre ulaşamadı.':'Jarvis\'e ulaşılamadı.';
      AU.why+=` <button type="button" class="lnk" data-lk="au" data-v="sys">Paylaşım penceresinden sesi seç</button>`;repaint();return}
    try{if(m==='sys'){st=await navigator.mediaDevices.getDisplayMedia({video:true,audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false,suppressLocalAudioPlayback:false},systemAudio:'include',selfBrowserSurface:'include'});
        st.getVideoTracks().forEach(t=>t.stop());if(!st.getAudioTracks().length){toast2('Ses gelmedi — paylaşırken “sistem sesini paylaş”ı işaretle ya da Müzik çal’ı dene');return}}
      else st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})}
    catch(e){toast2(/NotAllowed|Permission/.test(e?.name||'')?'İzin verilmedi':'Ses alınamadı');return}
    const C=new (window.AudioContext||window.webkitAudioContext)(),src=C.createMediaStreamSource(new MediaStream(st.getAudioTracks()));auAn(C,src);
    Object.assign(AU,{on:m,st});st.getAudioTracks()[0].addEventListener('ended',()=>auStop());
    document.documentElement.classList.add('lk-au');auLoop();repaint();toast2(m==='sys'?'🔊 Müzik dinleniyor — arka plan ritimle oynayacak':'🎤 Ortam sesi dinleniyor')}
  function auAn(C,src){const an=C.createAnalyser();an.fftSize=1024;an.smoothingTimeConstant=.55;src.connect(an);Object.assign(AU,{ctx:C,an,avg:0,lb:0,env:0,lv:0,buf:new Uint8Array(an.frequencyBinCount)});return an}
  /* 🎵 müzik çal: dosyalar sırayla (sonra başa döner), uygulamanın içinde çalar ve doğrudan ölçülür */
  function auFiles(files){files=[...(files||[])].filter(f=>/^audio\//.test(f.type)||/\.(mp3|m4a|aac|ogg|opus|wav|flac|webm)$/i.test(f.name));if(!files.length){toast2('Bu bir müzik dosyası değil');return}
    auStop(1);AU.why='';const el=new Audio(),C=new (window.AudioContext||window.webkitAudioContext)(),src=C.createMediaElementSource(el);const an=auAn(C,src);an.connect(C.destination);
    let i=0;const play=()=>{const f=files[i%files.length];try{URL.revokeObjectURL(el.src)}catch{}el.src=URL.createObjectURL(f);AU.nm=f.name.replace(/\.[^.]+$/,'');el.play().catch(()=>{});repaint()};
    el.addEventListener('ended',()=>{i++;play()});el.addEventListener('play',repaint);el.addEventListener('pause',repaint);
    Object.assign(AU,{on:'file',el});document.documentElement.classList.add('lk-au');play();auLoop();toast2('🎵 Çalıyor — arka plan ritimle oynayacak')}
  function auStop(quiet){cancelAnimationFrame(AU.raf);AU.raf=0;try{AU.st?.getTracks().forEach(t=>t.stop())}catch{}try{AU.ctx?.close()}catch{}
    if(AU.ws){const ws=AU.ws;AU.ws=null;try{ws.send(JSON.stringify({t:'aud',on:false}))}catch{}try{ws.close()}catch{}}
    if(AU.el){try{AU.el.pause();URL.revokeObjectURL(AU.el.src)}catch{}AU.el=null}
    const was=AU.on;Object.assign(AU,{on:'',st:null,ctx:null,an:null,nm:''});
    document.documentElement.style.setProperty('--lk-bt',0);document.documentElement.classList.remove('lk-au');try{window.LookFX?.level?.(0)}catch{}if(was&&!quiet)repaint()}
  function auLoop(){AU.raf=requestAnimationFrame(auLoop);if(!AU.an||document.hidden)return;const b=AU.buf,a=AU.an;a.getByteFrequencyData(b);
    /* bas: ~40–180 Hz (örnekleme 48k, 1024 → kutu ≈ 47 Hz) */const hz=AU.ctx.sampleRate/a.fftSize;let lo=0,n=0,all=0;for(let i=1;i<b.length;i++){const f=i*hz;if(f<180&&f>35){lo+=b[i];n++}if(f<5000)all+=b[i]}
    auBeat(n?lo/n/255:0,all/(5000/hz)/255,.18)}
  /* vuruş: bas (ya da hoparlör ölçerinin tepe değeri) ortalamasının belirgin üstüne çıkınca */
  function auBeat(lo,all,th){AU.avg=AU.avg*.96+lo*.04;AU.lv=AU.lv*.85+all*.15;const now=performance.now();
    if(lo>th&&lo>AU.avg*1.28&&now-AU.lb>210){AU.lb=now;const k=Math.min(1,(lo-AU.avg)*3+.35);AU.env=Math.max(AU.env,k);if(!RM())try{window.LookFX?.beat?.(k)}catch{}}
    AU.env*=.9;if(!RM()){document.documentElement.style.setProperty('--lk-bt',AU.env.toFixed(3));try{window.LookFX?.level?.(Math.min(1,AU.lv*2.2))}catch{}}}
  /* ⏱ FPS sayacı (kullanıcı 2026-12-12): Diğer → açılır; sağ alt köşede küçük, tıklanmaz rozet. Kapalıyken hiçbir döngü çalışmaz. */
  const FP={raf:0,n:0,t0:0,el:null};
  function fpsOn(on){cancelAnimationFrame(FP.raf);FP.raf=0;if(!on){FP.el?.remove();FP.el=null;return}
    if(!FP.el){FP.el=document.createElement('div');FP.el.className='lk-fps';FP.el.setAttribute('aria-hidden','true');FP.el.textContent='— FPS';document.body.append(FP.el)}
    FP.n=0;FP.t0=performance.now();const tick=now=>{FP.raf=requestAnimationFrame(tick);FP.n++;const d=now-FP.t0;if(d>=500){const f=Math.round(FP.n*1000/d);FP.n=0;FP.t0=now;FP.el.textContent=f+' FPS';FP.el.dataset.q=f>=50?'ok':f>=30?'mid':'low'}};FP.raf=requestAnimationFrame(tick)}
  const secFps=()=>`<div class="lk-tg"><span>FPS sayacı<small>Ekranın saniyede kaç kare çizdiğini sağ altta gösterir (60 = akıcı)</small></span><button type="button" class="sw" role="switch" data-lk="fps" aria-checked="${!!cfg.fps}" aria-label="FPS sayacı"></button></div>`;
  function repaint(){if($('.lk-set'))paintSet($('.lk-set'))}
  function catList(){const fx=!!window.LookFX,nm=new Map([...(fx?FX:[]),...ANIM]),seen=new Set(),out=(TEL()?[['TELEFONDA',['','kar','yagmur','yildiz','aurora','kabarcik']],...CATS]:CATS).map(([t,ks])=>[t,ks.filter(k=>nm.has(k)&&!seen.has(k)&&seen.add(k))]);
    const rest=[...nm.keys()].filter(k=>!seen.has(k));if(rest.length)out[out.length-1][1].push(...rest);
    return out.filter(c=>c[1].length).map(([t,ks])=>[t,ks.map(k=>[k,nm.get(k)])])}
  const catSec=([t,a],fv)=>`<section class="lk-cat${fv?' lk-fcat':''}" aria-label="${t}"><h4 class="lk-ct">${t}<small>${a.length}</small></h4><div class="lk-an">${a.map(x=>aBtn(x,isFx(x[0]))).join('')}</div></section>`;
  const favCat=()=>{const nm=new Map(catList().flatMap(c=>c[1])),a=favs().filter(k=>nm.has(k)).map(k=>[k,nm.get(k)]);if(!a.length)return'';
    const h=catSec(['FAVORİLER',a],1);return a.filter(x=>!telNo(x[0])).length>1?h.replace('</h4>','</h4>'+fshRow()):h};
  /* ★ favori = o anki ayarlarıyla (2026-12-12, kullanıcı: “hızını, yoğunluğunu, bulanıklığını ayarladıysan favori o hâliyle kaydedilsin”):
     favori seçiliyken kaydırıcı oynarsa ayarlar `toplanti:bgfavo` {anahtar:{as,ad,ao,ab,rp,mx}}'e yazılır; favoriyi seçince (her yerden) geri gelir. */
  const FKS=['as','ad','ao','ab','rp'];
  const favO=()=>{const m=get('toplanti:bgfavo',{});return m&&typeof m==='object'?m:{}};
  function favSnap(k=cfg.anim){if(!favs().includes(k))return;const m=favO(),o={};for(const x of FKS)if(cfg[x]!=null)o[x]=cfg[x];o.mx=mxOn();m[k]=o;put('toplanti:bgfavo',m)}
  function favRestore(k){const o=favO()[k];if(!o)return{};const r={};for(const x of FKS)if(o[x]!=null)r[x]=o[x];if(o.mx!=null){if(MXD[k])r['amx_'+k]=!!o.mx;else r.amx=!!o.mx}return r}
  /* 🔀 favorileri karıştır (cfg.fsh: '' | 'open' her açılışta | 'hour' saatte bir) — 2+ favori varsa FAVORİLER başlığının altında */
  const FSH=[['','Kapalı'],['open','Her açılışta'],['hour','Saatte bir']];
  const fshRow=()=>`<div class="lk-fsh"><span>🔀 Karıştır</span><div class="seg lk-seg" role="group" aria-label="Favorileri karıştır">${FSH.map(([v,n])=>`<button type="button" data-lk="fsh" data-v="${v}" aria-pressed="${(cfg.fsh||'')===v}">${n}</button>`).join('')}</div></div>`;
  let FSH0=0;
  function fshTick(start){if(!cfg.fsh)return;const nm=new Map(catList().flatMap(c=>c[1])),fv=favs().filter(k=>nm.has(k)&&k!==cfg.anim&&!telNo(k));if(!fv.length||favs().length<2)return;
    const now=Date.now(),last=+get('toplanti:fshat',0)||0;if(cfg.fsh==='open'?!(start&&!FSH0):now-last<3600e3)return;FSH0=1;
    const k=fv[Math.floor(Math.random()*fv.length)];put('toplanti:fshat',now);set({anim:k,...favRestore(k)},true)}
  setTimeout(()=>fshTick(true),1200);setInterval(()=>fshTick(false),60e3);
  /* sohbet arka planı: Chat mount/unmount haber verir (unmount + mount art arda gelir → bir sonraki tikte tek kez uygulanır) */
  function chatBg(code){CBC=code||'';clearTimeout(CBT);CBT=setTimeout(()=>{const e=CBC&&cbgMap()[CBC],n=e?{anim:e.a||'',...favRestore(e.a||'')}:null;
    $$('[data-ch=cbg]').forEach(b=>b.setAttribute('aria-pressed',String(!!e)));if(JSON.stringify(n)===JSON.stringify(OVR))return;OVR=n;apply()},0)}
  function cbgSet(code,a){const m=cbgMap();if(a==null)delete m[code];else m[code]={a};put('toplanti:chatbg',m);if(code===CBC)chatBg(code);const sh=$('.lk-cbg');if(sh)cbgPaint(sh,code)}
  function cbgPaint(bg,code){const e=cbgMap()[code],cur=e?e.a||'':null;
    $('[data-cb=gen]',bg).setAttribute('aria-pressed',String(cur==null));
    $$('.lk-cbg .lk-a',bg).forEach(b=>{const on=cur!=null&&b.dataset.v===cur;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))})}
  function chatBgSheet(code,name){if(!code)return;$('.lk-cbg')?.remove();const bg=document.createElement('div');bg.className='sh-bg lk-cbg';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label','Sohbet arka planı');
    bg.innerHTML=`<div class="sh"><div class="sh-h"><b>Bu sohbetin arka planı${name?`<small>${esc(name)}</small>`:''}</b><button class="sd-x" data-cb="x" aria-label="Kapat"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="sh-b">
      <p class="lk-how">Sadece bu sohbet açıkken görünür; diğer sohbetler genel arka planında kalır. Sadece bu cihazda.</p>
      <button type="button" class="lk-cgen" data-cb="gen" aria-pressed="false"><b>Genel arka planı kullan</b><small>Kişiselleştir’de seçtiğin</small></button>
      ${secAnim(0)}</div></div>`;
    document.body.append(bg);cbgPaint(bg,code);thumbs(bg);
    const close=()=>{removeEventListener('keydown',key,true);if(RM())bg.remove();else bg.animate([{opacity:1},{opacity:0}],{duration:180}).onfinish=()=>bg.remove()};
    const key=e=>{if(e.key==='Escape'){e.stopImmediatePropagation();close()}};addEventListener('keydown',key,true);
    bg.addEventListener('click',e=>{if(e.target===bg||e.target.closest('[data-cb=x]')){close();return}if(e.target.closest('[data-cb=gen]')){cbgSet(code,null);return}
      const f=e.target.closest('[data-lk=fav]');if(f){favToggle(f.dataset.v);return}const t=e.target.closest('.lk-a[data-lk=anim]');if(t&&telNo(t.dataset.v)){telMsg();return}if(t){cbgSet(code,t.dataset.v);t.animate?.([{scale:.94},{scale:1}],{duration:200})}});
    if(!RM())bg.querySelector('.sh')?.animate([{opacity:0,translate:'0 16px'},{opacity:1,translate:'0 0'}],{duration:260,easing:'cubic-bezier(.2,.9,.3,1)'});
    setTimeout(()=>$('.lk-cbg [aria-pressed=true]')?.scrollIntoView({block:'center'}),30)}
  function favToggle(k){const a=favs(),i=a.indexOf(k),on=i<0;on?a.push(k):a.splice(i,1);try{localStorage.setItem('toplanti:bgfav',JSON.stringify(a))}catch{}
    if(on){if(cfg.anim===k)favSnap(k)}else{const m=favO();delete m[k];put('toplanti:bgfavo',m)}
    if(k===cfg.anim)$$('.lk-set .lk-ctl').forEach(c=>{const h=$('.lk-fvh',c);if(on&&!h)$('[data-lk=a0]',c)?.insertAdjacentHTML('beforebegin','<small class="lk-fvh">★ Favorin — bu ayarlar onunla birlikte saklanır</small>');else if(!on)h?.remove()});
    const n=new Map(catList().flatMap(c=>c[1])).get(k)||k;
    $$(`.lk-aw[data-fk="${CSS.escape(k)}"]`).forEach(w=>{w.classList.toggle('fav',on);const b=w.querySelector('.lk-fv');b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',`${n}: ${on?'favorilerden çıkar':'favorilere ekle'}`);b.dataset.tip=on?'Favorilerden çıkar':'Favorilere ekle';
      if(on&&!RM())b.animate([{scale:.6},{scale:1.25},{scale:1}],{duration:200,easing:'ease-out'})});
    $$('.lk-anw').forEach(w=>{const old=w.querySelector('.lk-fcat'),h=favCat();if(old)old.querySelectorAll('canvas').forEach(c=>{c._h?.stop();c._h=null});
      if(!h){if(old&&!RM())old.animate([{opacity:1},{opacity:0}],{duration:160}).onfinish=()=>old.remove();else old?.remove();return}
      const t=document.createElement('template');t.innerHTML=h;const sec=t.content.firstElementChild;old?old.replaceWith(sec):w.prepend(sec);thumbs(sec);if(w.closest('.lk-cbg'))cbgPaint(w.closest('.lk-cbg'),CBS());
      if(on&&!RM())sec.querySelector(`.lk-aw[data-fk="${CSS.escape(k)}"]`)?.animate([{opacity:0,scale:.85},{opacity:1,scale:1}],{duration:150,easing:'cubic-bezier(.2,.9,.3,1)'})});
    if(on)toast2('★ Favorilere eklendi — en üstte')}
  const CBS=()=>CBC||(typeof Chat!=='undefined'&&Chat.cur)||'';
  const secAnim=(full)=>`<div class="lk-anw">${favCat()}${TEL()?(L=>catSec(L[0])+`<details class="lk-pcs"><summary>Bilgisayarda çalışanlar<small>${L.slice(1).reduce((n,c)=>n+c[1].length,0)}</small></summary>${L.slice(1).map(c=>catSec(c)).join('')}</details>`)(catList()):catList().map(c=>catSec(c)).join('')}</div>
    ${full?secPhoto()+(TEL()?'':secAu()):''}
    ${full&&telA(cfg.anim)?`<div class="lk-ctl">
      <label><span>Belirginlik</span><input type="range" data-lk="ao" min="0.2" max="1" step="0.05" value="${cfg.ao??1}" aria-label="Arka planın belirginliği"></label>
      <label><span>Yazı zemini</span><input type="range" data-lk="rp" min="0" max="1" step="0.02" value="${cfg.rp??.5}" aria-label="Yazıların arkasındaki buzlu zemin"></label>
      ${hafif(cfg.anim)?'':`<label><span>Bulanıklık</span><input type="range" data-lk="ab" min="0" max="24" step="1" value="${cfg.ab??0}" aria-label="Arka planın bulanıklığı"></label>`}
      <label><span>Yoğunluk</span><input type="range" data-lk="ad" min="0.3" max="2" step="0.05" value="${cfg.ad??1}" aria-label="Arka planın yoğunluğu"></label>
      ${isFx(cfg.anim)||cfg.anim==='kabarcik'||hafif(cfg.anim)?`<label><span>Hız</span><input type="range" data-lk="as" min="0.2" max="2.5" step="0.05" value="${cfg.as??1}" aria-label="Arka planın hızı"></label>`:''}
      ${isFx(cfg.anim)&&!TEL()?`<div class="lk-tg"><span>İmleci takip etsin<small>Tıklama her zaman çalışır: boş bir yere tıkla, sahne tepki versin</small></span><button type="button" class="sw" role="switch" data-lk="amx" aria-checked="${mxOn()}" aria-label="İmleci takip etsin"></button></div>`:''}
      ${TEL()?'':`<div class="lk-tg"><span>Balonlar tepki versin<small>Mesaj balonları arka plana göre hareket eder: yağmur çarpar, kara delik çeker, rüzgâr sallar</small></span><button type="button" class="sw" role="switch" data-lk="bfx" aria-checked="${cfg.bfx!==false}" aria-label="Balonlar arka plana tepki versin"></button></div>`}
      ${favs().includes(cfg.anim)?'<small class="lk-fvh">★ Favorin — bu ayarlar onunla birlikte saklanır</small>':''}
      <button type="button" class="lnk" data-lk="a0">Varsayılana dön</button></div>`:''}`;
  function thumbs(el){if(window.TelBg)$$('canvas[data-tb]',el).forEach(c=>{const s=getComputedStyle(document.documentElement);requestAnimationFrame(()=>{if(c.isConnected)TelBg.thumb(c,c.dataset.tb,{acc:s.getPropertyValue('--acc'),ink:s.getPropertyValue('--ink'),light:document.documentElement.classList.contains('lk-light')})})});if(!window.LookFX)return;const io=window.IntersectionObserver?new IntersectionObserver(es=>{for(const e of es){const c=e.target;if(e.isIntersecting&&!c._h&&!c._dur){c._h=LookFX.mount(c,c.dataset.fx,{thumb:1,sp:1,dn:1});if(c.dataset.dur){c._dur=1;setTimeout(()=>c._h?.stop(),260)}/* telefonda kullanılamayanların önizlemesi duran resim: pil yemesin */}else if(!e.isIntersecting&&c._h){c._h.stop();c._h=null}}}):null;
    $$('canvas[data-fx]',el).forEach(c=>io?io.observe(c):c._h=LookFX.mount(c,c.dataset.fx,{thumb:1}))}
  const secPack=()=>`<div class="lk-pk">${PACKS.map(([k,n,o])=>{const P=PRE.find(x=>x[0]===(o.p||cfg.p))||pre(),on=['ff','rd','bs','bb'].every(x=>(cfg[x]||'')===(o[x]||''))&&(!o.anim||telNo(o.anim)||cfg.anim===o.anim);
      return`<button type="button" class="lk-pc${on?' on':''}" data-lk="pack" data-v="${k}" aria-pressed="${on}" style="--tb:${P[2]};--ta:${P[3]};font-family:${pvf(fam(o.ff))}var(--fontT)" data-rd="${o.rd||''}" data-bs="${o.bs||''}"><i><b>Aa</b><em></em></i><span>${n}</span></button>`}).join('')}</div>`;
  /* önizlemenin arkasında seçili hareketli arka plan (canlı) — “sohbetlerinin arkasında böyle görünür” */
  const pvBg=(a=telA(cfg.anim))=>!a?'':`<div class="lk-pvbg" style="opacity:${cfg.ao??1}">${a==='foto'?`<div class="lkbg a-foto"><i class="lk-ph" style="background-image:url('${bgImg()}')"></i></div>`:hafif(a)?`<canvas data-tb="${a}"></canvas>`:isFx(a)?`<canvas data-fx="${a}"></canvas>`:`<div class="lkbg a-${a}">${a==='kabarcik'?parts(a):''}</div>`}</div>`;
  /* her bölümün altındaki küçük canlı örnek: ayar değişince hemen görünür */
  const mini=(note='')=>`<div class="lk-mini" aria-hidden="true">${pvBg()}<p class="lk-pvb">Akşam görüşelim mi? 🎮</p><p class="lk-pvb me">Olur, 9'da arıyorum!</p><span class="btn pri sm">Katıl</span>${note?`<small>${note}</small>`:''}</div>`;
  const how=(w,t)=>`<p class="lk-how"><b>${w}</b> ${t}</p>`;
  /* canlı önizleme (2026-12-09, kullanıcı: “önizlemeyi düzelt, hâlâ iyi değil”): gerçek bir sohbet penceresi gibi — başlık, gün, gelen/giden
     balon (saat, tik), vurgu, tepki, yazıyor, yazma kutusu ve düğmeler. Sınıflar lk-pv* (sohbetin gerçek sınıflarını KULLANMA, kurallar karışır). */
  const secPrev=(bg)=>`<div class="lk-pv${bg?' bg':''}" aria-hidden="true">${bg?pvBg():''}<div class="lk-pvh"><span class="lk-pva">A</span><span class="lk-pvn"><b>Ayşe</b><small><i></i>çevrimiçi</small></span><span class="lk-pvic">${ic('video')}</span></div>
    <div class="lk-pvl"><span class="lk-pvd">Bugün</span>
      <p class="lk-pvb">Akşam görüşelim mi? <span class="lk-pve">🍿</span><time>20:41</time></p>
      <p class="lk-pvb me">Olur, 9'da arıyorum!<time>20:42 <span class="lk-pvt">✓✓</span></time></p>
      <p class="lk-pvb">Sonra <mark>film</mark> de izleriz<time>20:43</time><span class="lk-pvr">❤️ 1</span></p>
      <p class="lk-pvb lk-pvy"><i></i><i></i><i></i></p></div>
    <div class="lk-pvf"><span class="in lk-pvi">Mesaj</span><span class="lk-pvs">➤</span></div><div class="lk-pvc"><span class="btn pri sm">Katıl</span><span class="btn sec sm">Sonra</span></div></div>`;
  const segOf=(k,L)=>`<div class="seg lk-seg lk-sg-${k}">${L.map(([v,n])=>`<button type="button" data-lk="${k}" data-v="${v}" aria-pressed="${(cfg[k]||'')===v}"${k==='rd'?` data-rd="${v}"`:''}>${n}</button>`).join('')}</div>`;
  const secFont=()=>`<div class="lk-ff">${FONTS.map(([k,n,f])=>`<button type="button" class="lk-f${(cfg.ff||'')===k?' on':''}" data-lk="ff" data-v="${k}" aria-pressed="${(cfg.ff||'')===k}" style="font-family:${pvf(f)}var(--fontT)"><b>Aa</b><span>${n}</span></button>`).join('')}</div>`;
  const secBtn=()=>`<div class="lk-bs">${BSS.map(([v,n])=>`<button type="button" class="lk-bo${(cfg.bs||'')===v?' on':''}" data-lk="bs" data-v="${v}" aria-pressed="${(cfg.bs||'')===v}"><span class="btn pri sm" data-bs="${v}">${n}</span></button>`).join('')}</div>`;
  const secBub=()=>`<div class="lk-bs">${BBS.map(([v,n])=>`<button type="button" class="lk-bo${(cfg.bb||'')===v?' on':''}" data-lk="bb" data-v="${v}" aria-pressed="${(cfg.bb||'')===v}"><p class="lk-pvb me" data-bb="${v}">${n}</p></button>`).join('')}</div>`;
  const secBc=()=>`<div class="lk-bcs" role="group" aria-label="Balon rengi">${BCS.map(([v,n])=>`<button type="button" class="zp-d" data-lk="bc" data-v="${v}" aria-pressed="${cfg.bb==='own'&&cfg.bc===v}" aria-label="${n}" data-tip="${n}" style="--c:${v}"></button>`).join('')}<label class="zp-d zp-c" aria-pressed="${cfg.bb==='own'&&!BCS.some(x=>x[0]===cfg.bc)}" data-tip="İstediğin renk"><input type="color" data-lk="bcp" value="${cfg.bc||D.bc}" aria-label="Balon rengini kendin seç"></label></div>`;
  const secAv=()=>`<div class="lk-bs lk-avs">${AVS.map(([v,n])=>`<button type="button" class="lk-bo${(cfg.av||'')===v?' on':''}" data-lk="av" data-v="${v}" aria-pressed="${(cfg.av||'')===v}"><i class="lk-avp" data-av="${v}" aria-hidden="true">A</i><span>${n}</span></button>`).join('')}</div>`;
  const secSize=()=>`<div class="seg lk-seg">${FZ.map(([v,n])=>`<button type="button" data-lk="fz" data-v="${v}" aria-pressed="${(cfg.fz||1)===v}" style="font-size:${Math.round(13*v)}px">${n}</button>`).join('')}</div>`;
  const secLang=()=>`<div class="seg lk-seg"><button type="button" data-lk="lang" data-v="tr" aria-pressed="${cfg.lang!=='en'}">🇹🇷 Türkçe</button><button type="button" data-lk="lang" data-v="en" aria-pressed="${cfg.lang==='en'}">🇬🇧 English</button></div>`;
  function secTb(){const T=typeof Chat!=='undefined'&&Chat.tb;if(!T)return'';const dk=typeof DKT!=='undefined'?DKT:[];
    return`<div class="lk-tb"><div class="tb-ed tb-in"><b class="ch-lsh">Sohbet — yazma çubuğu</b>${T.rows('c',T.C)}</div><div class="tb-ed tb-in"><b class="ch-lsh">Sohbet — üst çubuk</b>${T.rows('h',T.H)}</div>${dk.length?`<div class="tb-ed tb-in"><b class="ch-lsh">Görüşme çubuğu</b>${T.rows('d',dk)}</div>`:''}</div><small class="hint">Kapattıkların silinmez: sohbette + ve ⋯ menüsünde, görüşmede “Diğer”de durur.</small>`}
  /* sekmeli, sade düzen (kullanıcı: “her şey çok karmaşık”): bir anda tek sekme, solda/üstte tek canlı önizleme */
  const NAV=[['st','Stiller','✨'],['rk','Renk','🎨'],['yz','Yazı','🔤'],['gr','Şekil','🧩'],['bl','Mesajlar','💬'],['zp','Zippo','🔥'],['ap','Arka plan','🌌'],['dg2','Diğer','⚙️']];
  let LT=(()=>{try{const v=sessionStorage.getItem('toplanti:lkt')||'st';return v==='ac'?'st':v}catch{return'st'}})();
  /* body işlevse sadece gerekince üretilir: telefonda yalnız açık olan bölüm çizilir (PG), bilgisayarda hepsi (sekme değişimi anında olsun) */
  let PG='';const sec=(t,h,body,hw)=>PG&&t!==PG?'':`<section class="lk-s" data-tab="${t}"><h3>${h}</h3>${hw||''}${typeof body==='function'?body():body}</section>`;
  /* 📱 telefonda Kişiselleştir = kısa liste → dokununca kendi sayfası (#ayarlar/kis/<bölüm>); index.html `setTel` çağırır */
  const TNAV=[['ap','Arka plan','Kar, yağmur, yıldızlar ya da fotoğrafın','planet'],['rk','Renk ve gece modu','Tema, vurgu rengi, koyu / açık','brush'],['bl','Mesajlar','Balon şekli, rengi ve aralığı','lay'],['yz','Yazı','Yazı tipi ve boyutu','pen'],['st','Görünüm','Kendi arayüzün, sade / zengin, stiller','tel'],['gr','Şekiller','Köşeler, düğmeler, profil fotoğrafları','spark'],['zp','Zippo','Mesaj silerken yakan çakmağın','fire'],['dg2','Diğer','Parlaklık, dil, araç çubukları','gear']];/* zippo.js look.js'ten SONRA yüklenir → süzme okunurken (dışa açılan TNAV) */
  function settings(el,sub){PG='';if(sub){PG=LT=TNAV.some(x=>x[0]===sub)?sub:'ap';try{sessionStorage.setItem('toplanti:lkt',LT)}catch{}}paintSet(el)}
  function paintSet(el){if(!PG||PG==='yz'||PG==='st')fontPreviews();if(!PG||PG==='st')uiPreviews();const sy=el.closest('.st-p,.sh-b,main')?.scrollTop;el.innerHTML=`<div class="lk-set${PG?' tel':''}" data-t="${LT}">
      ${PG?'':`<nav class="lk-nav" role="tablist">${NAV.map(([k,n,e])=>`<button type="button" role="tab" data-lk="go" data-v="${k}" aria-selected="${LT===k}"><span aria-hidden="true">${e}</span>${n}</button>`).join('')}</nav>`}
      <div class="lk-body">${PG&&!/rk|yz|gr|bl/.test(PG)?'':`<aside class="lk-side">${secPrev(1)}<button type="button" class="lnk lk-rnd" data-lk="rnd" title="Rastgele tema + arka plan">🎲 Şansıma bırak</button></aside>`}<div class="lk-main">
      ${sec('st','Telefon görünümü',()=>segOf('ph',[['','Sade'],['z','Zengin']]),'<p class="lk-how">Sade: WhatsApp gibi, sadece sohbet listesi. Zengin: mini karakterler, widget’lar ve arama çubuğu da görünür. Seçtiğin arka plan ikisinde de çalışır. Bilgisayarı etkilemez.</p>')}
      ${window.Duzen?sec('st','Kendi arayüzün',()=>Duzen.settingsHTML()):''}
      ${sec('st','Arayüz stili',()=>secUI(),'<p class="lk-how">Bütün uygulamanın biçimi: düğmeler, kartlar, mesaj balonları, menüler, yazı tipi ve hareket. Renk teması ve gece/gündüz her stilde çalışır.</p>')}
      ${sec('st','Hazır stiller',()=>secPack(),'<p class="lk-how">Tek dokunuşla yazı tipi, köşeler, düğmeler ve balonlar birlikte değişir. Sonra diğer sekmelerden ince ayar yapabilirsin.</p>')}
      ${sec('rk','Tema',()=>secTheme())}${sec('rk','Gece / gündüz',()=>secMode())}
      ${sec('yz','Yazı tipi',()=>secFont())}${sec('yz','Yazı boyutu',()=>secSize())}
      ${sec('gr','Köşeler',()=>segOf('rd',RDS))}${sec('gr','Düğme stili',()=>secBtn())}${sec('gr','Profil fotoğrafları',()=>secAv())}
      ${sec('bl','Mesaj balonun',()=>secBub(),'<p class="lk-how">Sadece senin gönderdiğin mesajlar.</p>')}${sec('bl','Balon rengi',()=>secBc())}${sec('bl','Mesaj aralığı',()=>segOf('ms',MSS),'<p class="lk-how">Sıkı: ekrana daha çok mesaj sığar. Ferah: mesajlar arasında daha çok boşluk.</p>')}${window.Zippo?sec('zp','Zippo\'n',()=>Zippo.settingsHTML(),'<p class="lk-how">Herkesten sildiğin mesajları bu çakmak yakar; karşı taraf da senin çakmağını görür. Desenler: game-icons.net (CC BY 3.0).</p>'):''}
      ${sec('ap','Hareketli arka plan',()=>secAnim(1),TEL()?'<p class="lk-how">Bunlar telefonu yormaz: ekran kartı tek başına oynatır, sohbet akıcı kalır.</p>':'<p class="lk-how">Boş bir yere dokun → patlar; <b>basılı tut</b> → enerji dolar, bırakınca büyük patlama.</p>')}
      ${sec('dg2','Parlaklık',()=>secBr(),`<p class="lk-how">Soldaki kare zar zor görünene kadar kaydır.${TEL()?'':' Sol alttaki ☀ düğmesinden de hızlıca ayarlarsın.'}</p>`)}
      ${sec('dg2','Performans',()=>secFps())}${sec('dg2','Dil · Language',()=>secLang())}${sec('dg2','Araç çubukları',()=>secTb())}
      ${PG&&PG!=='dg2'?'':'<section class="lk-s" data-tab="dg2"><button type="button" class="btn sec" data-lk="onb">✨ Kurulumu yeniden göster</button> <button type="button" class="btn sec" data-lk="news">📰 Yenilikler</button></section>'}</div></div></div>`;
    try{Chat.tb.wire(el)}catch{}try{window.Zippo?.wire(el)}catch(e){console.warn('zippo',e)}thumbs(el);const sc=el.closest('.st-p,.sh-b,main');if(sc&&sy!=null)sc.scrollTop=sy}
  function tabGo(v){LT=v;try{sessionStorage.setItem('toplanti:lkt',v)}catch{}const w=$('.lk-set .lk-set')||$('.lk-set');if(!w)return;
    $$('.lk-set').forEach(x=>x.dataset.t=v);$$('.lk-nav [data-lk=go]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.v===v)));
    if(!RM())$$(`.lk-main>[data-tab="${v}"]`).forEach(x=>x.animate([{opacity:.3,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:150,easing:'cubic-bezier(.2,.9,.3,1)'}));
    if(v==='ap')thumbs(w);$('.lk-nav [aria-selected=true]')?.scrollIntoView({block:'nearest',inline:'center',behavior:RM()?'auto':'smooth'})}
  /* renk seçici açıkken ekran yeniden çizilirse seçici kapanır → sadece işaretler güncellenir */
  function bcMark(t){const w=t.closest('.lk-set,.onb');w?.querySelectorAll('[data-lk=bb]').forEach(b=>{const on=b.dataset.v==='own';b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});w?.querySelectorAll('[data-lk=bc]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===cfg.bc)));t.parentElement.setAttribute('aria-pressed',String(!BCS.some(x=>x[0]===cfg.bc)))}
  function onInput(e){const t=e.target.closest('[data-lk]');if(!t)return;const k=t.dataset.lk;
    if(k==='acc'){set({acc:t.value});return}if(k==='bcp'){cfg.bc=t.value;cfg.bb='own';save();window.Duzen?.tema?.({bc:1});apply();bcMark(t);return}if(k==='br'){cfg.br=+t.value;save();apply();const w=t.closest('.lk-brw');if(w){w.querySelector('.lk-brv').textContent=brPct(cfg.br);w.querySelector('[data-lk=br0]').hidden=cfg.br===1}return}
    if(k==='ao'||k==='as'||k==='ad'||k==='ab'||k==='rp'){cfg[k]=+t.value;save();apply();favSnap();return}
    if(k==='bgimg'){bgPick(t.files?.[0]);t.value=''}
    if(k==='aufile'){auFiles(t.files);t.value=''}}
  function onClick(e){const t=e.target.closest('[data-lk]');if(!t||t.tagName==='INPUT')return;const k=t.dataset.lk,v=t.dataset.v;
    if(k==='p')set({p:v,acc:''});else if(k==='acc0')set({acc:''});else if(k==='mode'){set({mode:v});if(v==='sun'&&!cfg.loc)locate()}else if(k==='loc')locate();
    else if(k==='br0')set({br:1});else if(k==='anim'&&telNo(v)){telMsg();return}else if(k==='anim')set({anim:v,...favRestore(v)});else if(k==='fsh'){set({fsh:v});if(v)put('toplanti:fshat',Date.now())}else if(k==='lang')set({lang:v});else if(k==='fz')set({fz:+v});else if(k==='ff'||k==='rd'||k==='bs'||k==='bb'||k==='ph'||k==='ms'||k==='av')set({[k]:v});else if(k==='bc')set({bc:v,bb:'own'});else if(k==='pack'){const o=PACKS.find(x=>x[0]===v)?.[2];if(o){const q={...o};if(telNo(q.anim))delete q.anim;set({ff:'',rd:'',bs:'',bb:'',...q})}}else if(k==='go'){tabGo(v);return}else if(k==='bfx'){set({bfx:cfg.bfx===false})}else if(k==='amx'){set(MXD[cfg.anim]?{['amx_'+cfg.anim]:!mxOn()}:{amx:cfg.amx!==true});favSnap()}else if(k==='a0'){set({as:1,ad:1,ao:1,ab:0,amx:false,rp:.72});favSnap()}
    else if(k==='fav')favToggle(v);
    else if(k==='rnd'){const all0=[...(window.LookFX?FX:[]),...ANIM.slice(1)].filter(x=>!telNo(x[0])),fv=all0.filter(x=>favs().includes(x[0])),all=fv.length>1?fv:all0,pick=a=>a[Math.floor(Math.random()*a.length)];let a;do a=pick(all)[0];while(a===cfg.anim&&all.length>1);set({anim:a,p:pick(PRE)[0],acc:'',...favRestore(a)})}else if(k==='ui'||k==='md')set({ui:v});else if(k==='onb')onboard(true);else if(k==='news')window.News?.open(true);
    else if(k==='bgx'){try{localStorage.removeItem('toplanti:bgimg')}catch{}set(cfg.anim==='foto'?{anim:''}:{})}else if(k==='au')auStart(v);else if(k==='au0')auStop();else if(k==='aup'){if(AU.el){AU.el.paused?AU.el.play().catch(()=>{}):AU.el.pause()}}else if(k==='fps'){set({fps:!cfg.fps});fpsOn(!!cfg.fps)}}
  document.addEventListener('input',e=>{if(e.target.closest('.lk-set,.onb'))onInput(e)});
  document.addEventListener('change',e=>{if(e.target.matches?.('[data-lk=bgimg]'))onInput(e)});
  document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('.lk-phb')){e.preventDefault();e.target.querySelector('input')?.click()}});
  document.addEventListener('click',e=>{if(e.target.closest('.lk-set,.onb'))onClick(e)});
  /* favori kısayolları: arka plan kutusunda sağ tık ya da F */
  document.addEventListener('contextmenu',e=>{const w=e.target.closest?.('.lk-set .lk-aw,.onb .lk-aw,.lk-cbg .lk-aw');if(!w)return;e.preventDefault();favToggle(w.dataset.fk)});
  document.addEventListener('keydown',e=>{if((e.key==='f'||e.key==='F')&&!e.ctrlKey&&!e.metaKey&&!e.altKey){const w=e.target.closest?.('.lk-set .lk-aw,.onb .lk-aw,.lk-cbg .lk-aw');if(w){e.preventDefault();favToggle(w.dataset.fk)}}});

  /* ── ilk açılış: oyun tarzı kurulum ── */
  const OB={i:0,d:1,noName:false,quick:false};
  /* adımlar: [başlık, açıklama, tür, simge]. Giriş yapmış ve adı olan kullanıcıda “ad” adımı atlanır. */
  /* 2026-12-12 (kullanıcı: “ilk açılış ekranında ayarlar yaptırt, ayarlara bir daha hiç gitmesine gerek kalmasın”): kurulum görünüşe ek olarak
     arayüz stili, ses (mikrofon testi + gürültü), kamera, bildirimler ve ana ekranı da sorar. Her adım tek karar; Atla her yerde var. */
  const STEPS0=[['Toplantı’ya hoş geldin','Arkadaşlarınla görüntülü görüş, sohbet et, oyun oyna. Bir dakikada her şeyi sana göre ayarlayalım — sonra Ayarlar’a girmen gerekmesin.','hi','👋'],
    ['Seni nasıl çağıralım?','Adın sohbette ve görüşmede görünür.','name','🙂'],
    ['Arayüz','Uygulamanın genel görünüşü. En sade olanı Material.','ui','🖥️'],
    ['Tarzını seç','Tek dokunuşla yazı tipi, köşeler, düğmeler ve balonlar birlikte değişir.','pack','✨'],
    ['Renk ve ışık','Tema rengini ve gece/gündüz seç. “Dünyayla eş”: hava kararınca ekran da kararır.','theme','🎨'],
    ['Yazı','Yazı tipini ve boyutunu seç — yukarıda hemen görürsün.','yazi','🔤'],
    ['Köşeler ve düğmeler','Keskin mi, yumuşak mı? Düğmelerin ve profil fotoğraflarının biçimi de burada.','sekil','🧩'],
    ['Mesajların','Gönderdiğin balonların biçimi, rengi ve mesajların sıklığı.','balon','💬'],
    ['Arka plan','Sohbetlerinin arkasında hareketli bir sahne. Dokun, basılı tut — sahne tepki verir.','anim','🌌'],
    ['Parlaklık','Soldaki kare zar zor görünene kadar kaydır.','br','☀️'],
    ['Sesin','Mikrofonunu seç ve konuş: çubuk oynuyorsa duyuluyorsun. Gürültü engelleme arkadaki sesleri siler.','ses','🎙️'],
    ['Kameran','Görüşmede seni böyle görecekler.','kam','📷'],
    ['Bildirimler','Biri arayınca ya da yazınca haberin olsun — uygulama kapalıyken de.','bil','🔔'],
    ['Ana ekran','Ana ekranda neler olsun? Sade kalsın istersen hepsini kapalı bırak.','ana','🏠'],
    ['Zippo’n','Herkesten sildiğin mesajları bu çakmak yakar; arkadaşların da senin çakmağını görür.','zp','🔥'],
    ['Profilin','Kendinden kısaca bahset, istersen Instagram, YouTube gibi bağlantılarını ekle. Profiline bakan herkes görür.','prof','🪪'],
    ['Hazırsın!','Değiştirmek istersen hepsi ⚙ Ayarlar’da. Bir şey yaptırmak istersen Yardımcı’ya yaz: “arka planı yağmurlu yap” gibi.','done','🎉']];
  /* telefonda Sade görünümde hareketli arka plan gösterilmez (people.css) → o adımı sorma */
  const SS=()=>STEPS0.filter(x=>!(x[2]==='name'&&OB.noName)&&!(x[2]==='zp'&&!window.Zippo)&&!(x[2]==='prof'&&!window.Bio)&&!(OB.quick&&!QK.includes(x[2])));
  /* “Hızlı kurulum”: sadece olmazsa olmazlar */
  const QK=['hi','name','theme','ses','bil','done'];
  const STEPS={get length(){return SS().length}};
  const FE=[['🎥','Görüntülü görüşme','Bağlantıyla, hesapsız da'],['💬','Sohbet ve gruplar','Sesli mesaj, GIF, anket'],['🎮','Oyunlar','Görüşmede ya da tek başına'],['🧩','Widget’lar','Ana ekranı kendin diz']];
  /* ── kurulumun cihaz adımları (2026-12-12): ayarlar index.html'deki S'ye (window.tpCfg) yazılır ── */
  const TC=()=>window.tpCfg||null,NSO=[['off','Kapalı'],['std','Standart'],['ai','Yapay zekâ'],['max','En güçlü']];
  const OBM={st:null,k:'',raf:0,ctx:null,an:null,dev:null};
  const hm=()=>{const o=get('toplanti:hm',{});return o&&typeof o==='object'?o:{}};
  const tgl=(k,n,d,on)=>`<div class="lk-tg"><span>${n}<small>${d}</small></span><button type="button" class="sw" role="switch" aria-checked="${!!on}" aria-label="${n}" data-obx="${k}"></button></div>`;
  const devSel=(kind,nm)=>`<label class="onb-dl"><span>${nm}</span><select class="in" data-obd="${kind}" aria-label="${nm}"><option>Yükleniyor…</option></select></label>`;
  const obSes=()=>{const S=TC()?.S||{};return`${devSel('mic','Mikrofon')}<div class="onb-lv" aria-hidden="true"><i></i></div><p class="onb-em" hidden></p>
    <b class="lk-sub">Arka plan gürültüsü</b><div class="seg lk-seg" role="radiogroup" aria-label="Gürültü engelleme">${NSO.map(([v,n])=>`<button type="button" data-obx="ns" data-v="${v}" aria-pressed="${(S.ns||'ai')===v}">${n}</button>`).join('')}</div>
    ${typeof HTMLMediaElement!=='undefined'&&'setSinkId'in HTMLMediaElement.prototype?`<div class="onb-sp"></div>${devSel('spk','Hoparlör')}<button type="button" class="btn sec sm onb-bp" data-obx="beep">🔊 Ses dene</button>`:''}`};
  const obKam=()=>`<div class="onb-cv"><video class="onb-cam" autoplay muted playsinline></video><p class="onb-em" hidden></p></div>${devSel('cam','Kamera')}`;
  const obBil=()=>{const B=window.Bil,pm=typeof Notification!=='undefined'?Notification.permission:'unsupported',snd=B?.cfg?B.cfg().on!==false:true;
    return`<div class="lk-tg"><span>Bildirimler<small>${pm==='granted'?'Açık — arama ve mesajlar sana gelir.':pm==='denied'?'Tarayıcıda engelli: adres çubuğundaki kilit simgesinden izin ver.':'Arama ve mesajlarda haber verir.'}</small></span>
      ${pm==='granted'?'<b class="onb-ok">✓ Açık</b>':pm==='default'?`<button type="button" class="btn pri sm" data-obx="perm">İzin ver</button>`:''}</div>
      ${tgl('snd','Uygulama sesleri','Mesaj ve görüşme sesleri (yumuşak çan).',snd)}`};
  const obAna=()=>{const H=hm();return tgl('mb','Arama çubuğu','Google/YouTube’da arama kutusu.',H.mb)+tgl('rc','Kullanım özeti','Bu hafta ve bu yıl ne kadar görüştüğün.',H.rc)
    +tgl('pet','Mini karakter','Ekranda dolaşan, kendi kendine yaşayan küçük bir arkadaş.',OB.pet)};
  function obStop(){cancelAnimationFrame(OBM.raf);OBM.raf=0;try{OBM.st?.getTracks().forEach(t=>t.stop())}catch{}OBM.st=null;OBM.k='';try{OBM.ctx?.close()}catch{}OBM.ctx=null;OBM.an=null}
  async function obDevs(){try{const d=await navigator.mediaDevices.enumerateDevices();OBM.dev={mic:d.filter(x=>x.kind==='audioinput'),cam:d.filter(x=>x.kind==='videoinput'),spk:d.filter(x=>x.kind==='audiooutput')}}catch{OBM.dev={mic:[],cam:[],spk:[]}}
    const S=TC()?.S||{};$$('.onb select[data-obd]').forEach(sel=>{const k=sel.dataset.obd,L=OBM.dev[k]||[],nm=k==='mic'?'Mikrofon':k==='cam'?'Kamera':'Hoparlör';
      const cur=L.some(x=>x.deviceId===S[k])?S[k]:(L.find(x=>x.deviceId==='default')||L[0])?.deviceId;
      sel.innerHTML=L.length?L.map((x,i)=>`<option value="${esc(x.deviceId)}"${x.deviceId===cur?' selected':''}>${esc(x.label||nm+' '+(i+1))}</option>`).join(''):'<option value="">Bulunamadı</option>';sel.disabled=!L.length})}
  /* ses/kamera adımı açılınca önizleme: mikrofon seviyesi çubuğu, kamera görüntüsü; adımdan çıkınca kapanır */
  async function obMedia(k,force){if(k!=='ses'&&k!=='kam'){obStop();return}const S=TC()?.S||{};if(!$('.onb'))return;
    const err=m=>{const e=$('.onb .onb-em');if(e){e.hidden=false;e.textContent=m}};
    if(OBM.k!==k||force){obStop();OBM.k=k;try{const want=k==='ses'?{audio:S.mic?{deviceId:{exact:S.mic}}:true}:{video:S.cam?{deviceId:{exact:S.cam}}:true};
        const st=await navigator.mediaDevices.getUserMedia(want);if(OBM.k!==k||!$('.onb')){st.getTracks().forEach(t=>t.stop());return}OBM.st=st}
      catch(e){OBM.k='';err(k==='ses'?'Mikrofon açılamadı. Tarayıcı izin isterse “İzin ver” de; istersen bu adımı atla.':'Kamera açılamadı. Tarayıcı izin isterse “İzin ver” de; istersen bu adımı atla.');obDevs();return}}
    obDevs();if(k==='kam'){const v=$('.onb .onb-cam');if(v&&v.srcObject!==OBM.st)v.srcObject=OBM.st;return}
    try{if(!OBM.an){OBM.ctx=new AudioContext();const an=OBM.ctx.createAnalyser();an.fftSize=512;OBM.ctx.createMediaStreamSource(OBM.st).connect(an);OBM.an=an}}catch{return}
    const buf=new Float32Array(512);cancelAnimationFrame(OBM.raf);const loop=()=>{const i=$('.onb .onb-lv i');if(!i||OBM.k!=='ses'||!OBM.an)return;OBM.an.getFloatTimeDomainData(buf);let r=0;for(const x of buf)r+=x*x;r=Math.sqrt(r/buf.length);
      i.style.transform=`scaleX(${Math.min(1,Math.max(.02,Math.log10(r*60+1)))})`;OBM.raf=requestAnimationFrame(loop)};loop()}
  async function obAct(t){const k=t.dataset.obx,T=TC();
    if(k==='ns'&&T){T.S.ns=t.dataset.v;T.save();t.parentElement.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===t)));return}
    if(k==='beep'){try{const a=new Audio('data:audio/wav;base64,'+beepWav()),id=T?.S?.spk;if(id&&a.setSinkId)await a.setSinkId(id).catch(()=>{});a.play().catch(()=>{})}catch{}return}
    if(k==='perm'){const B=window.Bil;const r=B?.ask?await B.ask():await Notification.requestPermission().catch(()=>'');if(r==='granted'){try{await B?.pushOn?.()}catch{}}onbPaint();return}
    if(k==='snd'){const on=t.getAttribute('aria-checked')!=='true';try{window.Bil?.setCfg?.({on})}catch{}t.setAttribute('aria-checked',String(on));return}
    if(k==='mb'||k==='rc'){const H=hm(),on=!H[k];H[k]=on;put('toplanti:hm',H);t.setAttribute('aria-checked',String(on));return}
    if(k==='pet'){OB.pet=t.getAttribute('aria-checked')!=='true';t.setAttribute('aria-checked',String(OB.pet))}}
  function obPick(sel){const T=TC();if(!T)return;const k=sel.dataset.obd;T.S[k]=sel.value;T.save();if(k!=='spk')obMedia(k==='mic'?'ses':'kam',true)}
  /* kısa “bip” (660 Hz, 0,25 sn) — hoparlör denemesi */
  let BW='';function beepWav(){if(BW)return BW;const sr=22050,n=sr/4|0,b=new Uint8Array(44+n*2),v=new DataView(b.buffer),w=(o,s)=>[...s].forEach((c,i)=>b[o+i]=c.charCodeAt(0));
    w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
    for(let i=0;i<n;i++){const e=Math.min(1,i/400,(n-i)/1500);v.setInt16(44+i*2,Math.sin(i/sr*2*Math.PI*660)*9000*e,true)}let s='';for(const x of b)s+=String.fromCharCode(x);return BW=btoa(s)}
  const stage=()=>`<div class="onb-stage st">${secPrev(1)}</div>`;
  function onbPaint(){const bg=$('.onb');if(!bg)return;const pk=bg.dataset.k,sc0=$('.onb-c',bg)?.scrollTop||0;const L=SS(),[t,d,k,ic]=L[OB.i],nm=String(get('toplanti:name','')||''),last=OB.i===L.length-1;
    const body=k==='hi'?`<ul class="onb-fe">${FE.map(([e,n,x])=>`<li><b aria-hidden="true">${e}</b><span>${n}<small>${x}</small></span></li>`).join('')}</ul>`
      :k==='name'?`<input class="in onb-in" maxlength="40" placeholder="Adın" aria-label="Adın" value="${esc(nm)}" autocomplete="name">`
      :k==='ui'?secUI()+mini():k==='pack'?secPack()+mini():k==='theme'?secTheme()+`<div class="onb-sp"></div>`+secMode()+mini():k==='anim'?`<div class="onb-stage">${secPrev(1)}</div>${secAnim()}`
      :k==='yazi'?stage()+secFont()+`<div class="onb-sp"></div><b class="lk-sub">Yazı boyutu</b>`+secSize()
      :k==='sekil'?stage()+`<b class="lk-sub">Köşeler</b>`+segOf('rd',RDS)+`<b class="lk-sub">Düğmeler</b>`+secBtn()+`<b class="lk-sub">Profil fotoğrafları</b>`+secAv()
      :k==='balon'?stage()+secBub()+`<b class="lk-sub">Balon rengi</b>`+secBc()+`<b class="lk-sub">Mesaj aralığı</b>`+segOf('ms',MSS)
      :k==='zp'?Zippo.settingsHTML():k==='prof'?Bio.editHTML()
      :k==='ses'?obSes():k==='kam'?obKam():k==='bil'?obBil():k==='ana'?obAna()
      :k==='done'?`<div class="onb-stage">${secPrev(1)}</div>`:secBr()+mini();
    bg.classList.remove('peek');bg.dataset.k=k;const cd=$('.onb-c',bg),h0=cd.offsetHeight;
    cd.innerHTML=`<div class="onb-top"><div class="onb-dots">${L.map((_,i)=>`<i class="${i===OB.i?'on':i<OB.i?'ok':''}"></i>`).join('')}</div><small class="onb-n">${OB.i+1}/${L.length}</small></div>
      <div class="onb-hd" style="--dx:${OB.d*28}px"><span class="onb-ic" aria-hidden="true">${ic}</span><div><h2>${k==='done'&&nm?`Hazırsın, ${esc(nm.split(/\s+/)[0])}!`:t}</h2><p>${k==='anim'&&TEL()?'Sohbetlerinin arkasında sade bir hareket. İstersen sonra değiştirirsin.':d}</p></div></div><div class="onb-b" style="--dx:${OB.d*28}px">${body}</div>
      <div class="onb-f">${last?'':'<button type="button" class="lnk" data-ob="skip">Atla</button>'}${k==='anim'?'<button type="button" class="lnk" data-ob="peek">👁 Önizle</button>':''}${k==='hi'?'<button type="button" class="lnk" data-ob="quick">Hızlı kurulum</button>':''}<span></span>${OB.i?'<button type="button" class="btn sec" data-ob="back">Geri</button>':''}<button type="button" class="btn pri" data-ob="next">${k==='hi'?'Başlayalım':last?'Hadi başla':'İleri'}</button></div>`;
    /* kartın boyu adımdan adıma zıplamasın (telefonda alta yapışık: üst kenarı sıçrıyordu) → eski boydan yenisine yumuşak geçiş */
    const h1=cd.offsetHeight;if(!RM()&&h0&&Math.abs(h1-h0)>4){cd.getAnimations().forEach(a=>{if(a.id==='obh')a.cancel()});const a=cd.animate([{height:h0+'px'},{height:h1+'px'}],{duration:300,easing:'cubic-bezier(.2,.8,.2,1)'});a.id='obh'}
    /* aynı adımda seçim yapınca liste başa sarmasın, adım canlandırması yeniden oynamasın */
    if(pk===k){cd.scrollTop=sc0;$$('.onb-hd,.onb-b',bg).forEach(x=>x.style.animation='none')}else cd.scrollTop=0;
    if(k==='zp')try{Zippo.wire(bg)}catch(e){console.warn('zippo',e)}if(k==='prof')Bio.wire(bg);
    thumbs(bg);obMedia(k);const inp=$('.onb-in',bg);if(inp){setTimeout(()=>inp.focus(),60);inp.onkeydown=e=>{if(e.key==='Enter')$('[data-ob=next]',bg).click()}}
    if(!RM()){$$('.onb-fe li',bg).forEach((e,i)=>e.animate([{opacity:0,translate:'0 12px',scale:.96},{opacity:1,translate:'0 0',scale:1}],{duration:420,delay:180+i*80,easing:'cubic-bezier(.2,1.2,.4,1)',fill:'backwards'}));
      if(k==='done')confetti(bg)}}
  /* bitiş adımında küçük konfeti (sadece süs; hareket azaltılmışsa yok) */
  function confetti(bg){const C=['#7AA2FF','#3DDC84','#FBBF24','#FF7378','#C084FC','#22D3EE'],r=$('.onb-ic',bg)?.getBoundingClientRect();if(!r)return;
    for(let i=0;i<38;i++){const e=document.createElement('i');e.className='onb-cf';e.style.cssText=`left:${r.left+r.width/2}px;top:${r.top+r.height/2}px;background:${C[i%C.length]};${i%3?'':'border-radius:50%;'}`;document.body.append(e);
      const a=Math.random()*Math.PI*2,v=120+Math.random()*220,x=Math.cos(a)*v,y=Math.sin(a)*v-120;
      e.animate([{translate:'0 0',rotate:'0deg',opacity:1},{translate:`${x}px ${y+260}px`,rotate:`${(Math.random()-.5)*900}deg`,opacity:0}],{duration:1100+Math.random()*700,easing:'cubic-bezier(.15,.6,.4,1)',fill:'forwards'}).finished.then(()=>e.remove())}}
  /* toplanti:onb 2 = yeni kurulum görüldü. 1 (eski kurulumu görmüş) → yeni adımlar için bir kez daha (testlerde/otomasyonda değil) */
  function onboard(force){if($('.onb'))return;const ov=+get('toplanti:onb',0)||0;if(!force&&(ov>=2||ov===1&&navigator.webdriver))return;
    if(!force&&window.Intro&&Intro.on){addEventListener('intro-done',()=>setTimeout(()=>onboard(),500),{once:true});return} /* önce Lumen açılışı biter */if(!force&&typeof Trailer!=='undefined'&&(Trailer.pending||Trailer.on)){setTimeout(()=>onboard(),1200);return} /* yeni kullanıcı: önce tanıtım filmi */OB.i=0;
    OB.noName=!force&&typeof People!=='undefined'&&!!People.me?.n;OB.d=1;OB.pet=false;OB.quick=false;
    const bg=document.createElement('div');bg.className='onb';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label','Kişiselleştir');
    bg.innerHTML='<div class="onb-c"></div>';document.body.append(bg);onbPaint();
    bg.addEventListener('change',e=>{const s=e.target.closest('select[data-obd]');if(s)obPick(s)});
    bg.addEventListener('click',e=>{if(bg.classList.contains('peek')){bg.classList.remove('peek');return}const x=e.target.closest('[data-obx]');if(x){obAct(x);return}const b=e.target.closest('[data-ob]');if(!b)return;const a=b.dataset.ob;
      if(a==='peek'){bg.classList.add('peek');return}
      if(a==='quick'){OB.quick=true;OB.d=1;OB.i=1;onbPaint();return}
      if(SS()[OB.i][2]==='prof'){const v=Bio.read(bg);if(!v){if(a==='next')return}else if(!Bio.same(v,Bio.mine()))Bio.save(v)}
      if(SS()[OB.i][2]==='name'){const v=($('.onb-in',bg)?.value||'').trim();if(v){put('toplanti:name',v);try{C.name=v}catch{}}}
      if(a==='back'){OB.d=-1;OB.i=Math.max(0,OB.i-1);onbPaint();return}
      if(a==='next'&&OB.i<STEPS.length-1){OB.d=1;OB.i++;onbPaint();return}
      put('toplanti:onb',2);obStop();if(!RM())bg.animate([{opacity:1},{opacity:0}],{duration:240}).finished.then(()=>bg.remove());else bg.remove();
      try{if(typeof People!=='undefined'&&(!location.hash||location.hash==='#'))People.home()}catch{}
      if(OB.pet&&typeof Pets!=='undefined'&&!Pets.list().length)setTimeout(()=>{try{Pets.create('home','*')}catch{}},400)})}
  apply();document.addEventListener('DOMContentLoaded',()=>{apply();setTimeout(()=>{if(!window.TP_INDIR&&!/oda=|bitti/.test(location.hash))onboard()},900)});
  if(cfg.fps)setTimeout(()=>fpsOn(true),0);
  /* PrefSync: öbür cihazdan gelen tema → sayfayı yenilemeden uygula */
  function reload(){cfg={...D,...(get('toplanti:theme',{})||{})};apply();if($('.lk-set'))paintSet($('.lk-set'))}
  /* sadece arka plan modu (zen.js): arka plan kapalıysa geçici galaksi — kayıtlı ayar değişmez */
  let ZK;function zen(on){if(on){if(curA())return;ZK=[OVR];OVR={...(OVR||{}),anim:TEL()?'aurora':'galaksi'};apply()}else if(ZK){OVR=ZK[0];ZK=null;apply()}}
  return{lay:layoutFX,zen,FX,apply,set,reload,get cfg(){return cfg},auStop,settings,get TNAV(){return TNAV.filter(x=>x[0]!=='zp'||window.Zippo)},onboard,sunEl,PRE,ANIM,L:{FONTS,UIS,PACKS,FZ,RDS,MODES},chatBg,chatBgSheet,chatBgOf:c=>cbgMap()[c]||null}})();
window.Look=Look;
