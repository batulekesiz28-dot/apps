/* 🐾 Mini karakterler (2026-12-11 — kullanıcı: “mini karakterler ekleme getir; sohbette bir yere koyacağım oturacak, ana menüde bir yere koyacağım,
   doğal bir hayatı olacak, bazen yemek yiyecek bazen uyuyacak, etkileşime geçebileceğiz, mini 2D oyun karakteri gibi görünecek; foto yükleyince
   o fotodaki karakter bizimkine uyarlanacak”).
   Esinlenilenler (kopya değil): Tamagotchi (ihtiyaçlar uygulama kapalıyken de işler), Shimeji (arayüzün kenarlarına oturur, sürüklenir, düşer),
   Bongo Cat (yazmana tepki verir), Neko (gece/boşta uyur).
   Pets.create(sc,code) düzenleyiciyi açar · Pets.mount() yerleştirir (People.home/Chat.mount sonrası kendiliğinden) · Pets.list()
   Kayıt: toplanti:pets [{id,n,s:{k tür,c renkler,hs saç,gl gözlük,ht şapka},sc 'home'|'chat',code ('*'|oda),pk tünek,fx 0..1,h açlık,e enerji,m keyif,t son}] — SADECE bu cihazda.
   Çizim: 24×20 piksel ızgara, kenar çizgisi ve gölge kendiliğinden (`sprite`), tam sayı ölçekle keskin büyütülür. */
const Pets=(()=>{
  const KEY='toplanti:pets',MAXN=6,W=24,H=20;
  const ld=()=>{try{const v=JSON.parse(localStorage.getItem(KEY));return Array.isArray(v)?v:[]}catch{return[]}};
  let L=ld();const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(L))}catch{}};
  const $=(s,r=document)=>r.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='off';
  const R=Math.random,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  /* ── renk ── */
  const rgb=h=>{h=String(h||'#888').replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h.slice(0,6),16)||0;return[n>>16,n>>8&255,n&255]};
  const hex=a=>'#'+a.map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join('');
  const mix=(a,b,t)=>{const x=rgb(a),y=rgb(b);return hex(x.map((v,i)=>v+(y[i]-v)*t))};
  const lum=h=>{const [r,g,b]=rgb(h);return(.299*r+.587*g+.114*b)/255};
  /* ── türler ── */
  const SP={insan:['İnsan','🧑'],kedi:['Kedi','🐱'],kopek:['Köpek','🐶'],tavsan:['Tavşan','🐰'],ayi:['Ayı','🐻']};
  const HS={kisa:'Kısa',uzun:'Uzun',kivircik:'Kıvırcık',kuyruk:'At kuyruğu',topuz:'Topuz',kel:'Kel'};
  const FOOD={insan:'elma',kedi:'balik',kopek:'kemik',tavsan:'havuc',ayi:'bal'};
  const NAMES={insan:['Pıtır','Minik','Fıstık','Bulut','Zıpzıp'],kedi:['Mırnav','Pamuk','Tekir','Duman','Limon'],kopek:['Karabaş','Fındık','Hav','Çomar','Kuki'],tavsan:['Havuç','Ponpon','Zıpır','Kar'],ayi:['Bal','Ayıcık','Kakao','Tombi']};
  const DEF={insan:{k:'#F2C29B',h:'#4A2F25',s:'#5B8DEF',p:'#34405A',e:'#1B1424'},kedi:{k:'#F2A65A',h:'#FFE3C2',s:'#E5484D',p:'#F2A65A',e:'#1B1424'},
    kopek:{k:'#C98B55',h:'#7A4B2A',s:'#3DDC84',p:'#C98B55',e:'#1B1424'},tavsan:{k:'#F4F1EE',h:'#FFB3C4',s:'#7AA2FF',p:'#F4F1EE',e:'#1B1424'},ayi:{k:'#8B5A3C',h:'#C99A6E',s:'#F5C451',p:'#8B5A3C',e:'#1B1424'}};
  const spec0=k=>({k,c:{...DEF[k]},hs:'kisa',gl:false,ht:''});
  /* ── piksel çizim ── */
  const SPR=new Map();
  function sprite(sp,o,S){const key=JSON.stringify([sp,o,S]);let cv=SPR.get(key);if(cv)return cv;if(SPR.size>500)SPR.clear();
    const g=new Array(W*H).fill(''),put=(x,y,t)=>{x+=4;y+=4;if(x>=0&&x<W&&y>=0&&y<H)g[y*W+x]=t},get=(x,y)=>(x<0||y<0||x>=W||y>=H)?'':g[y*W+x];
    const rect=(x,y,w,h,t)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)put(x+i,y+j,t)},pat=(x,y,rows,t)=>rows.forEach((r,j)=>[...r].forEach((c,i)=>{if(c!=='.')put(x+i,y+j,c==='#'?t:c)}));
    const k=sp.k,an=k!=='insan',b=o.bob||0,sit=/^(sit|dangle|sleep|drag)/.test(o.legs);
    /* kuyruk (gövdenin arkasında) */
    if(k==='kedi')pat(11,o.wag?7:6,o.wag?['..k','.k.','k..','k..']:['.k.','..k','.k.','k..'],'k');
    if(k==='kopek')pat(11,9,o.wag?['.k','k.']:['k.','.k'],'k');
    if(k==='tavsan')rect(11,9,2,2,'b');if(k==='ayi')put(11,10,'k');
    if(sp.hs==='uzun'&&!an){rect(2,2+b,1,8,'h');rect(13,2+b,1,8,'h')}
    /* kulaklar */
    if(k==='kedi'){pat(3,-3+b,['k..','kk.','kik'],'k');pat(10,-3+b,['..k','.kk','kik'],'k')}
    if(k==='tavsan'){const d=o.legs==='sleep'?1:0;rect(4,-4+b+d,2,4,'k');rect(10,-4+b+d,2,4,'k');rect(5,-3+b+d,1,3,'i');rect(10,-3+b+d,1,3,'i')}
    if(k==='ayi'){rect(2,-1+b,3,2,'k');rect(11,-1+b,3,2,'k');put(3,-1+b,'i');put(12,-1+b,'i')}
    /* kafa */
    rect(3,b,10,8,'k');for(const [x,y] of [[3,0],[12,0],[3,7],[12,7]])g[(y+b+4)*W+x+4]='';
    if(k==='kopek'){rect(2,b+1,1,5,'h');rect(3,b+1,1,4,'h');rect(13,b+1,1,5,'h');rect(12,b+1,1,4,'h')}
    if(!an){const hs=sp.hs;if(hs!=='kel'){rect(4,b,8,1,'h');rect(3,b+1,10,2,'h');for(const x of hs==='kivircik'?[3,4,6,9,11,12]:[3,4,7,11,12])put(x,b+3,'h');
        if(hs==='kivircik'){for(const x of [4,6,9,11])put(x,b-1,'h');rect(2,b+1,1,4,'h');rect(13,b+1,1,4,'h')}
        if(hs==='uzun'){rect(3,b+3,1,5,'h');rect(12,b+3,1,5,'h')}
        if(hs==='kuyruk'){rect(13,b+1,2,2,'s');rect(13,b+3,2,4,'h');put(15,b+5,'h')}
        if(hs==='topuz')rect(6,b-2,4,2,'h')}}
    /* yüz */
    const ey=b+4,eyes=o.eyes||'open';
    if(eyes==='open'){for(const x of [5,9]){put(x,ey,'w');put(x+1,ey,'e');rect(x,ey+1,2,1,'e')}}
    else if(eyes==='happy'){for(const x of [5,9]){put(x,ey+1,'e');put(x+1,ey,'e');put(x+2,ey+1,x===9?'e':'k')}put(7,ey+1,'k')}
    else if(eyes==='x'){for(const x of [5,9]){put(x,ey,'e');put(x+1,ey+1,'e');put(x,ey+1,'');put(x+1,ey,'')}}
    else{for(const x of [5,9])rect(x,ey+1,2,1,'e')}
    if(o.look==='side'&&eyes==='open'){for(const x of [5,9]){put(x,ey,'e');put(x+1,ey,'w')}}
    if(sp.gl){for(const x of [4,7,8,11]){put(x,ey,'g');put(x,ey+1,'g')}rect(5,ey-1,2,1,'g');rect(9,ey-1,2,1,'g')}
    put(4,b+6,'c');put(11,b+6,'c');
    const mo=o.mouth||'smile';
    if(k==='kopek'||k==='ayi'){rect(6,b+5,4,3,'b');rect(7,b+5,2,1,'n')}
    if(k==='kedi'||k==='tavsan'){rect(7,b+5,2,1,'n')}
    const my=an?b+6:b+6;
    if(mo==='open'){rect(7,my,2,2,'m')}else if(mo==='smile'){if(an){put(7,my+(k==='kopek'||k==='ayi'?1:0),'m');put(8,my+(k==='kopek'||k==='ayi'?1:0),'m')}else{put(7,my,'m');put(8,my,'m')}}
    else if(mo==='o'){put(7,my,'m');put(8,my,'m');put(7,my+1,'m');put(8,my+1,'m')}
    if(k==='tavsan'&&mo!=='open'){put(7,b+7,'w');put(8,b+7,'w')}
    /* şapka */
    if(sp.ht){rect(4,b-3,8,3,'t');rect(2,b,12,1,'T');rect(4,b-1,8,1,'T')}
    /* gövde */
    const by=8+(o.legs==='sleep'?1:0);
    rect(5,by,6,4,an?'k':'s');if(an){rect(7,by+1,2,3,'b');rect(5,by,6,1,'s')}
    const arm=an?'k':'s',hand=an?'k':'k';
    if(o.arms==='up'){put(4,by,arm);put(3,by-1,hand);put(11,by,arm);put(12,by-1,hand)}
    else if(o.arms==='eat'){put(4,by,arm);put(4,by+1,hand);put(11,by,arm);put(11,by-1,hand);put(10,by-1,hand)}
    else if(o.arms==='wave'){put(4,by,arm);put(4,by+1,hand);put(11,by,arm);put(12,by-1,hand);put(12,by-2,hand)}
    else{put(4,by,arm);put(4,by+1,arm);put(4,by+2,hand);put(11,by,arm);put(11,by+1,arm);put(11,by+2,hand)}
    /* bacaklar */
    const lg=an?'k':'p',ft=an?'k':'d',L=o.legs||'stand';
    if(L==='stand'){rect(5,12,2,3,lg);rect(9,12,2,3,lg);rect(5,15,2,1,ft);rect(9,15,2,1,ft)}
    else if(L==='walk0'){rect(5,12,2,3,lg);rect(4,15,3,1,ft);rect(9,12,2,2,lg);rect(10,14,2,1,ft)}
    else if(L==='walk1'){rect(5,12,2,2,lg);rect(4,14,2,1,ft);rect(9,12,2,3,lg);rect(9,15,3,1,ft)}
    else if(L==='jump'){rect(5,12,2,2,lg);rect(9,12,2,2,lg);rect(4,14,2,1,ft);rect(10,14,2,1,ft)}
    else{/* oturur: kucak tünekte, bacaklar sarkar */const sw=L==='dangle1'?1:0,dr=L==='drag';rect(5,12,6,1,lg);rect(5,13,2,2,lg);rect(9,13,2,2,lg);
      rect(5+(dr?-1:sw?1:0),15,2,1,ft);rect(9+(dr?1:0),15,2,1,ft)}
    /* yiyecek */
    if(o.food){const f=FOOD[k],n=o.bite||0;const P={elma:['.F.','fff','fff'],balik:['.f.','fff','.F.'],kemik:['f.f','.f.','f.f'],havuc:['F..','.f.','..f'],bal:['FFF','fff','fff']}[f];
      const rows=P.map((r,j)=>j<n?r.replace(/[fF]/g,'.'):r);pat(9,by-3,rows,"f")}
    /* simgeler */
    if(o.emo==='heart')pat(14,-4+(o.ey||0),['.r.r.','rrrrr','.rrr.','..r..'],'r');
    if(o.emo==='z')pat(14+(o.ey||0)%2,-4,['zzz.','..z.','.z..','zzz.'].map(r=>r.replace(/\./g,'.')),'z');
    if(o.emo==='z2')pat(16,-4,['zz','.z','zz'],'z');
    if(o.emo==='!')pat(15,-4,['r','r','.','r'],'r');
    /* gölge: sağ/alt kenardaki taban renkler bir ton koyu */
    const SH={k:'K',h:'H',s:'S',p:'P',t:'T',b:'B'};const g2=g.slice();
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const t=g[y*W+x];if(SH[t]&&(get(x+1,y)===''||get(x,y+1)===''))g2[y*W+x]=SH[t]}
    /* dış çizgi */
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(g[y*W+x])continue;if(get(x-1,y)||get(x+1,y)||get(x,y-1)||get(x,y+1))g2[y*W+x]='o'}
    const c=sp.c,dk=x=>mix(x,'#000000',.24),fc={elma:['#E5484D','#3DDC84'],balik:['#7FA7C9','#4E6E8E'],kemik:['#F4EBDD','#F4EBDD'],havuc:['#FF8A3D','#3DDC84'],bal:['#F5B83D','#8B5A3C']}[FOOD[k]];
    const PAL={o:'#1B1424',k:c.k,K:dk(c.k),h:c.h,H:dk(c.h),s:c.s,S:dk(c.s),p:c.p,P:dk(c.p),b:mix(c.k,an?c.h:'#ffffff',an?.6:.5),B:dk(mix(c.k,an?c.h:'#ffffff',an?.6:.5)),
      e:c.e||'#1B1424',w:'#FFFFFF',c:mix(c.k,'#FF6B8B',.45),n:k==='kedi'||k==='tavsan'?'#E8708C':'#2A1D24',m:'#5A2A35',i:'#FF9FB2',g:'#1B1424',d:'#2C2433',t:sp.ht||'#333',T:dk(sp.ht||'#333'),
      f:fc[0],F:fc[1],r:'#FF4D6D',z:'#FFFFFF'};
    cv=document.createElement('canvas');cv.width=W*S;cv.height=H*S;const x2=cv.getContext('2d');
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const t=g2[y*W+x];if(!t)continue;x2.fillStyle=PAL[t]||'#f0f';x2.fillRect(x*S,y*S,S,S)}
    SPR.set(key,cv);return cv}
  /* ── ihtiyaçlar (uygulama kapalıyken de işler) ── */
  const HR=3600e3,night=()=>{const h=new Date().getHours();return h>=23||h<7};
  function age(p,now=Date.now()){const dt=clamp(now-(p.t||now),0,7*24*HR);p.t=now;if(!dt)return;
    p.h=clamp((p.h??.3)+dt/(5*HR),0,1);
    if(p.zz)p.e=clamp((p.e??.8)+dt/(4*HR),0,1);else p.e=clamp((p.e??.8)-dt/(14*HR),0,1);
    p.m=clamp((p.m??.7)-dt/(20*HR)-(p.h>.85?dt/(10*HR):0),0,1);
    /* uzun süre yoksan: gece ya da yorgunken uyumuş olur */
    if(dt>20*60e3&&(night()||p.e<.25))p.zz=1}
  const word=p=>[p.h>.8?'çok aç':p.h>.55?'acıkmış':'tok',p.zz?'uyuyor':p.e<.25?'uykulu':'dinç',p.m>.7?'mutlu':p.m>.35?'keyfi yerinde':'ilgi bekliyor'].join(' · ');
  /* ── tünekler: oturabileceği yatay kenarlar ── */
  function perches(sc){const o=[];
    if(sc==='home'){document.querySelectorAll('#pane .hm-x, .pane .hm-x').forEach((e,i)=>{if(e.offsetParent)o.push({k:'hm'+i,el:e,top:1})});
      const hm=$('.hm-b')||$('.pane .hm');if(hm&&hm.offsetParent)o.push({k:'fl',el:hm,top:0});
      /* telefonda ana ekran = kenar listesi: düğme satırı, arama, giriş kartı, listenin dibi */
      if(!o.length)for(const [k,sel,top,a] of [['sa','.sb-acts',1,.6],['sf','.sb-l',0,0]]){const e=$(sel);if(e&&e.offsetParent)o.push({k,el:e,top,a})}}
    else{/* yazma çubuğu; misafirin ad formu ya da kapalı grup şeridi varsa onun üstü */const f=[...document.querySelectorAll('.ch-f,.ch-nm,.ch-zz')].find(e=>e.offsetParent&&e.getBoundingClientRect().width>80);if(f)o.push({k:'cf',el:f,top:1})}
    return o}
  /* bir tünek: üst kenar (top:1) ya da alt kenar/zemin (top:0) */
  function line(pc){const r=pc.el.getBoundingClientRect();const y=pc.top?r.top:Math.min(r.bottom,innerHeight)-2,x0=r.left+6+(r.width-12)*(pc.a||0);return{x0,x1:r.right-6,y,ok:r.width>40&&y>0&&y<innerHeight+40}}
  /* şu an görünen kapsam: sohbet açıksa o sohbet, ana ekrandaysa ana ekran */
  function scope(){const f=$('.ch-list');if(f&&f.offsetParent){const c=(typeof Chat!=='undefined'&&Chat.cur)||'';return{sc:'chat',code:c}}if($('.hm-x')?.offsetParent||$('.sb-acts')?.offsetParent)return{sc:'home'};return null}
  const showing=(p,s)=>s&&p.sc===s.sc&&(p.sc==='home'||p.code==='*'||p.code===s.code);
  /* ── sahne ── */
  let layer=null;const LIVE=new Map();/* id → {el,cv,st,...} */
  const SCL=()=>innerWidth<=640?2:3;
  function ensure(){if(layer&&layer.isConnected)return layer;layer=document.createElement('div');layer.className='mk-l';layer.setAttribute('aria-label','Mini karakterler');document.body.append(layer);return layer}
  function node(p){let n=LIVE.get(p.id);if(n&&n.el.isConnected)return n;const el=document.createElement('button');el.type='button';el.className='mk';el.dataset.mk=p.id;
    const cv=document.createElement('canvas');cv.className='mk-c';el.append(cv);ensure().append(el);
    n={el,cv,st:p.zz?'sleep':'sit',t0:performance.now(),until:p.zz?0:performance.now()+2500+R()*5000,x:null,y:null,vy:0,face:R()<.5?1:-1,fr:0,tx:null,pk:null,bite:0,emo:'',emoT:0,blink:0};LIVE.set(p.id,n);return n}
  function setSt(n,st,ms){if(st==='sleep'&&!ms)ms=30e3;/* uyurken yarım dakikada bir uyanma vakti mi diye bakar */n.st=st;n.t0=performance.now();n.until=ms?n.t0+ms:0}
  function emote(n,e,ms=1600){n.emo=e;n.emoT=performance.now()+ms}
  function decide(p,n,now){const rm=RM();
    if(p.zz){if(!night()&&p.e>.95){p.zz=0;setSt(n,'wake',1400);emote(n,'',0)}else setSt(n,'sleep',0);return}
    if(night()&&R()<.5||p.e<.18){p.zz=1;setSt(n,'sleep');save();return}
    if(p.h>.55&&R()<.35){setSt(n,'eat',7000);n.bite=0;return}
    const r=R();if(!rm&&r<.38){const ln=n.ln;if(ln){const w=ln.x1-ln.x0-40;n.tx=ln.x0+20+R()*Math.max(10,w);setSt(n,'walk',12000)}return}
    if(r<.7){setSt(n,'sit',6000+R()*14000);return}
    if(r<.82&&!rm){setSt(n,'look',2500);return}
    setSt(n,'idle',3000+R()*4000)}
  function look(n){/* sprite seçenekleri */const t=performance.now(),f=Math.floor(t/(n.st==='walk'?160:420))%2,o={};
    const blink=(t%4200)<140;
    switch(n.st){
      case 'walk':o.legs=f?'walk1':'walk0';o.bob=f?0:1;break;
      case 'sit':o.legs=(t%9000)<1800?(f?'dangle1':'dangle0'):'dangle0';o.wag=(t%3000)<900&&f;break;
      case 'sleep':o.legs='sleep';o.eyes='closed';o.bob=(t%3200)<1600?1:0;o.mouth='o';o.emo=(t%2400)<1200?'z':'z2';o.ey=Math.floor(t/600)%2;break;
      case 'wake':o.legs='dangle0';o.eyes=(t-n.t0)<700?'closed':'open';o.arms='up';o.mouth='o';break;
      case 'eat':{o.legs='dangle0';o.arms='eat';o.food=1;const pr=(t-n.t0)/7000;o.bite=Math.min(3,Math.floor(pr*4));o.mouth=f?'open':'smile';o.eyes=pr>.8?'happy':'open';break}
      case 'happy':{const k=(t-n.t0)/900;o.legs='jump';o.arms='up';o.eyes='happy';o.mouth='open';o.emo='heart';o.ey=-Math.round(Math.sin(Math.min(1,k)*Math.PI)*2);break}
      case 'wave':o.legs='stand';o.arms=f?'wave':'down';o.eyes='happy';break;
      case 'drag':o.legs='drag';o.arms='up';o.eyes='x';o.mouth='o';break;
      case 'fall':o.legs='drag';o.arms='up';o.eyes='open';o.mouth='o';break;
      case 'look':o.legs='stand';o.look='side';break;
      default:o.legs='stand';o.wag=f}
    if(!o.eyes)o.eyes=blink?'closed':'open';if(!o.mouth)o.mouth='smile';
    if(n.emo&&t<n.emoT&&!o.emo)o.emo=n.emo;return o}
  const seated=st=>/^(sit|sleep|wake|eat|drag|fall)$/.test(st);
  /* ── döngü (10 kare/sn: piksel karakter için yeterli, pil dostu) ── */
  let tmr=0,lastT=0;
  function tick(){tmr=0;if(document.hidden){return}const now=performance.now(),dt=Math.min(.25,(now-(lastT||now))/1000);lastT=now;const s=scope(),S=SCL();let any=false;
    for(const p of L){const vis=showing(p,s);let n=LIVE.get(p.id);
      if(!vis){if(n)n.el.hidden=true;continue}any=true;n=node(p);n.el.hidden=false;
      const pcs=perches(p.sc);let pc=pcs.find(x=>x.k===p.pk)||pcs[0];if(!pc){n.el.hidden=true;continue}
      if(pc.k!==p.pk){p.pk=pc.k}
      const ln=line(pc);n.ln=ln;if(!ln.ok){n.el.hidden=true;continue}
      /* zaman doldu → yeni karar */
      if(n.st!=='drag'&&n.st!=='fall'&&(n.until&&now>n.until||!n.until&&n.st!=='sleep'&&n.st!=='sit'&&n.st!=='walk')){if(n.st==='eat'){p.h=Math.max(0,p.h-.45);p.m=Math.min(1,p.m+.08);emote(n,'heart',1200);save()}decide(p,n,now)}
      if(n.st==='sleep'&&!p.zz)decide(p,n,now);
      /* konum */
      const wpx=W*S;let x=ln.x0+(ln.x1-ln.x0)*(p.fx??.5);
      if(n.st==='walk'&&n.tx!=null){const cur=n.x??x,d=n.tx-cur;if(Math.abs(d)<2){p.fx=clamp((n.tx-ln.x0)/Math.max(1,ln.x1-ln.x0),0,1);n.tx=null;setSt(n,R()<.6?'sit':'idle',4000+R()*8000);save()}else{n.face=d>0?1:-1;x=cur+Math.sign(d)*Math.min(Math.abs(d),22*dt*S/3*1.4);p.fx=clamp((x-ln.x0)/Math.max(1,ln.x1-ln.x0),0,1)}}
      x=clamp(x,ln.x0+wpx/2-6,ln.x1-wpx/2+6);
      const sit=seated(n.st),yT=ln.y-(sit?17:20)*S+(sit?0:0);
      if(n.st==='fall'){n.vy+=2400*dt;n.y=(n.y??yT)+n.vy*dt;if(n.y>=yT){n.y=yT;n.vy=0;setSt(n,'sit',3000);if(!RM())n.el.animate([{scale:'1.08 .9'},{scale:'1 1'}],{duration:260,easing:'ease-out'})}}
      else if(n.st!=='drag')n.y=yT;
      if(n.st!=='drag')n.x=x;
      n.el.style.transform=`translate3d(${Math.round(n.x-wpx/2)}px,${Math.round(n.y)}px,0)`;
      const o=look(n),cv=sprite(p.s,o,S);
      if(n.cv.width!==cv.width||n.cv.height!==cv.height){n.cv.width=cv.width;n.cv.height=cv.height}
      const c2=n.cv.getContext('2d');c2.clearRect(0,0,n.cv.width,n.cv.height);c2.drawImage(cv,0,0);n.cv.style.transform=n.face<0?'scaleX(-1)':'';
      const tip=`${p.n} · ${word(p)}`;if(n.el.dataset.tip!==tip){n.el.dataset.tip=tip;n.el.setAttribute('aria-label',`${p.n} (${SP[p.s.k][0].toLowerCase()}) — ${word(p)}. Dokun: sev · basılı tut ya da sağ tık: menü`)}}
    for(const [id,n] of LIVE)if(!L.some(p=>p.id===id)){n.el.remove();LIVE.delete(id)}
    if(any)tmr=setTimeout(tick,RM()?1000:100)}
  const kick=()=>{if(!tmr&&L.length&&!document.hidden){lastT=0;tmr=setTimeout(tick,30)}};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){const now=Date.now();L.forEach(p=>age(p,now));save();kick()}});
  addEventListener('hashchange',()=>setTimeout(kick,200));
  /* sayfa değişince (People/Chat yeniden çizer) yeniden bak — hafif gözlemci, sadece #app'in çocukları */
  let moT;new MutationObserver(()=>{clearTimeout(moT);moT=setTimeout(kick,150)}).observe(document.documentElement,{childList:true,subtree:true});
  setInterval(()=>{const now=Date.now();L.forEach(p=>age(p,now));save()},60e3);
  /* ── etkileşim ── */
  const D={id:null};
  document.addEventListener('pointerdown',e=>{const el=e.target.closest?.('.mk');if(!el||e.button>0)return;const n=LIVE.get(el.dataset.mk);if(!n)return;
    Object.assign(D,{id:el.dataset.mk,sx:e.clientX,sy:e.clientY,mv:false,t:performance.now(),lp:setTimeout(()=>{if(!D.mv&&D.id){const id=D.id;D.id=null;D.lpd=1;menu(id,el)}},520)});
    try{el.setPointerCapture(e.pointerId)}catch{}});
  document.addEventListener('pointermove',e=>{if(!D.id)return;const n=LIVE.get(D.id);if(!n)return;
    if(!D.mv&&Math.hypot(e.clientX-D.sx,e.clientY-D.sy)<5)return;if(!D.mv){D.mv=true;clearTimeout(D.lp);setSt(n,'drag');n.el.classList.add('drag')}
    const S=SCL();n.x=e.clientX;n.y=e.clientY-6*S;n.el.style.transform=`translate3d(${Math.round(n.x-W*S/2)}px,${Math.round(n.y)}px,0)`;n.el.style.rotate=clamp((e.movementX||0)*1.5,-14,14)+'deg'});
  const up=e=>{clearTimeout(D.lp);if(D.lpd){D.lpd=0;return}const id=D.id;D.id=null;if(!id)return;const n=LIVE.get(id),p=L.find(x=>x.id===id);if(!n||!p)return;
    if(D.mv){n.el.classList.remove('drag');n.el.style.rotate='';drop(p,n,e.clientX,e.clientY);return}
    if(e.type==='pointercancel')return;pet(p,n)};
  document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
  /* bırakılan yerin altındaki ilk kenara düşer */
  function drop(p,n,cx,cy){const pcs=perches(p.sc).map(pc=>({pc,ln:line(pc)})).filter(o=>o.ln.ok&&cx>=o.ln.x0-10&&cx<=o.ln.x1+10);
    const below=pcs.filter(o=>o.ln.y>=cy-20).sort((a,b)=>a.ln.y-b.ln.y);const t=below[0]||pcs.sort((a,b)=>Math.abs(a.ln.y-cy)-Math.abs(b.ln.y-cy))[0];if(!t){setSt(n,'sit',3000);return}
    p.pk=t.pc.k;p.fx=clamp((cx-t.ln.x0)/Math.max(1,t.ln.x1-t.ln.x0),0,1);save();n.vy=0;if(RM()){setSt(n,'sit',4000)}else{setSt(n,'fall')}kick()}
  function pet(p,n){if(p.zz){p.zz=0;p.e=Math.max(p.e,.35);setSt(n,'wake',1400);emote(n,'!',900);save();return}
    p.m=Math.min(1,(p.m??.6)+.12);save();if(RM()){emote(n,'heart',1400);return}setSt(n,'happy',900)}
  document.addEventListener('contextmenu',e=>{const el=e.target.closest?.('.mk');if(!el)return;e.preventDefault();menu(el.dataset.mk,el)});
  document.addEventListener('keydown',e=>{const el=e.target.closest?.('.mk');if(!el)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();const p=L.find(x=>x.id===el.dataset.mk),n=LIVE.get(el.dataset.mk);if(p&&n)pet(p,n)}
    if(e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10')){e.preventDefault();menu(el.dataset.mk,el)}});
  /* yazarken sana bakar, mesaj gidince zıplar (Bongo Cat'ten) */
  document.addEventListener('input',e=>{if(!e.target.closest?.('.ch-f'))return;const ta=e.target.getBoundingClientRect();for(const p of L){const n=LIVE.get(p.id);if(!n||n.el.hidden||p.zz||n.st==='eat'||n.st==='drag')continue;n.face=(ta.left+Math.min(ta.width,(e.target.value||'').length*8))>n.x?1:-1;if(n.st==='walk'){n.tx=null;setSt(n,'sit',5000)}}},true);
  function hopAll(){for(const p of L){const n=LIVE.get(p.id);if(n&&!n.el.hidden&&!p.zz&&n.st!=='drag'&&!RM())setSt(n,'happy',900)}}
  /* ── menü ── */
  function menu(id,anchor){const p=L.find(x=>x.id===id);if(!p||typeof Chat==='undefined'||!Chat.pop)return;const n=LIVE.get(id);
    const bar=(v,t)=>`<span class="mk-bar" title="${t}"><i style="--v:${Math.round(v*100)}%"></i></span>`;
    const pp=Chat.pop(`<div class="ch-qa ch-qa1 ch-mm mk-m" role="menu" aria-label="${esc(p.n)}"><div class="mk-mh"><b>${esc(p.n)}</b><small>${word(p)}</small>
      <div class="mk-st"><span>Tokluk</span>${bar(1-p.h,'Tokluk')}<span>Enerji</span>${bar(p.e,'Enerji')}<span>Keyif</span>${bar(p.m,'Keyif')}</div></div>
      <button role="menuitem" data-mkm="feed">Besle</button><button role="menuitem" data-mkm="pet">Sev</button><button role="menuitem" data-mkm="sleep">${p.zz?'Uyandır':'Uyut'}</button>
      ${p.sc==='chat'?`<button role="menuitem" data-mkm="all">${p.code==='*'?'Sadece bu sohbette dursun':'Bütün sohbetlerde dursun'}</button>`:''}
      <hr><button role="menuitem" data-mkm="edit">Düzenle</button><button role="menuitem" data-mkm="del">Kaldır</button></div>`,anchor,'ch-qr',true);
    pp.addEventListener('click',e=>{const b=e.target.closest('[data-mkm]');if(!b)return;const k=b.dataset.mkm;
      if(k==='del'&&!b.dataset.arm){b.dataset.arm=1;b.textContent='Emin misin? Kaldır';return}
      Chat.closePop();const n2=LIVE.get(id)||n;
      if(k==='feed'){if(p.zz){p.zz=0;p.e=Math.max(p.e,.3)}setSt(n2,'eat',7000);n2.bite=0;p.h=Math.max(0,p.h-.15);save();kick()}
      if(k==='pet')pet(p,n2);
      if(k==='sleep'){if(p.zz){pet(p,n2)}else{p.zz=1;setSt(n2,'sleep');save()}}
      if(k==='all'){p.code=p.code==='*'?((typeof Chat!=='undefined'&&Chat.cur)||'*'):'*';save()}
      if(k==='edit')editor({p});
      if(k==='del'){L=L.filter(x=>x.id!==id);save();const nn=LIVE.get(id);if(nn){if(RM())nn.el.remove();else nn.el.animate([{opacity:1,scale:1},{opacity:0,scale:.6}],{duration:220,easing:'ease-in'}).onfinish=()=>nn.el.remove();LIVE.delete(id)}}})}
  /* ── düzenleyici ── */
  const SW={k:['#FFE0C7','#F2C29B','#D9A27A','#B97B52','#8D5A3B','#5C3A28'],h:['#1B1424','#4A2F25','#8B5A2B','#D9A441','#F4E3B5','#E5484D','#7AA2FF','#B794FF','#E9E9EE'],
    s:['#5B8DEF','#E5484D','#3DDC84','#F5C451','#B794FF','#FF7EB6','#2C2433','#F4F1EE','#FF8A3D'],p:['#34405A','#2C2433','#6B4F3A','#5B8DEF','#8E8E99','#F4F1EE'],
    f:['#F2A65A','#F4F1EE','#8E8E99','#2C2433','#C98B55','#8B5A3C','#FFE3C2','#D9A441']};
  function editor({p,sc,code}={}){document.querySelector('.mk-bg')?.remove();const isNew=!p;
    let sp=p?JSON.parse(JSON.stringify(p.s)):spec0('kedi'),name=p?p.n:NAMES.kedi[Math.floor(R()*NAMES.kedi.length)],nameT=!!p;
    const bg=document.createElement('div');bg.className='sh-bg mk-bg';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label',isNew?'Mini karakter ekle':'Karakteri düzenle');
    bg.innerHTML=`<div class="sh mk-ed"><div class="sh-h"><h2>${isNew?'Mini karakter':'Karakteri düzenle'}</h2><button class="sd-x" data-mke="x" aria-label="Kapat"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div class="sh-b"><div class="mk-top"><div class="mk-pv"><canvas aria-hidden="true"></canvas></div><div class="mk-side">
        <label class="mk-lb" for="mkn">Adı</label><input id="mkn" class="in" maxlength="16" autocomplete="off">
        <label class="mk-ph btn sec"><input type="file" accept="image/*" hidden data-mke="photo">Fotoğraftan oluştur</label><p class="mk-pst" role="status" aria-live="polite"></p></div></div>
        <div class="mk-sec"><p class="mk-lb">Tür</p><div class="mk-chips" data-g="k">${Object.entries(SP).map(([k,[n]])=>`<button type="button" data-mkk="${k}">${n}</button>`).join('')}</div></div>
        <div class="mk-sec mk-hs"><p class="mk-lb">Saç</p><div class="mk-chips" data-g="hs">${Object.entries(HS).map(([k,n])=>`<button type="button" data-mkh="${k}">${n}</button>`).join('')}</div></div>
        <div class="mk-cols"></div>
        <div class="mk-sec"><p class="mk-lb">Aksesuar</p><div class="mk-chips"><button type="button" data-mka="gl">Gözlük</button><button type="button" data-mka="ht">Şapka</button></div></div>
        </div><div class="mk-go">${isNew?`<p class="mk-wh">${sc==='chat'?'Bu sohbetin yazma çubuğuna oturur. Sonra sürükleyip başka yere koyabilirsin.':'Ana ekranda bir kenara oturur. Sonra sürükleyip başka yere koyabilirsin.'}</p>`:''}<button class="btn pri" data-mke="ok">${isNew?'Ekle':'Kaydet'}</button></div></div>`;
    document.body.append(bg);const pv=$('.mk-pv canvas',bg),inp=$('#mkn',bg),st=$('.mk-pst',bg);inp.value=name;
    let fr=0,pvT=0;const draw=()=>{const t=performance.now(),f=Math.floor(t/420)%2,o={legs:'stand',eyes:(t%3600)<150?'closed':'open',mouth:'smile',wag:f,bob:0};
      if(Math.floor(t/2400)%4===3){o.arms='wave';o.legs='stand';o.eyes='happy';o.arms=f?'wave':'down'}
      const cv=sprite(sp,o,6);pv.width=cv.width;pv.height=cv.height;pv.getContext('2d').drawImage(cv,0,0);if(bg.isConnected)pvT=setTimeout(draw,120)};
    const paint=()=>{bg.querySelectorAll('[data-mkk]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mkk===sp.k));bg.querySelectorAll('[data-mkh]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mkh===sp.hs));
      $('[data-mka=gl]',bg).setAttribute('aria-pressed',!!sp.gl);$('[data-mka=ht]',bg).setAttribute('aria-pressed',!!sp.ht);$('.mk-hs',bg).hidden=sp.k!=='insan';
      const parts=sp.k==='insan'?[['k','Ten','k'],['h','Saç','h'],['s','Üst','s'],['p','Alt','p']]:[['k','Tüy','f'],['h','Desen','f'],['s','Tasma','s']];
      $('.mk-cols',bg).innerHTML=parts.map(([k,n,sw])=>`<div class="mk-sec"><p class="mk-lb">${n}</p><div class="mk-sw" role="radiogroup" aria-label="${n}">${SW[sw].map(c=>`<button type="button" role="radio" aria-checked="${c.toLowerCase()===String(sp.c[k]).toLowerCase()}" data-mkc="${k}" data-v="${c}" style="--c:${c}" aria-label="${n} ${c}"></button>`).join('')}<label class="mk-cc" style="--c:${sp.c[k]}" aria-label="${n}: kendi rengin"><input type="color" value="${sp.c[k]}" data-mkc="${k}"></label></div></div>`).join('');
      if(sp.ht)sp.ht=sp.ht===true?sp.c.s:sp.ht};
    paint();draw();
    const close=()=>{clearTimeout(pvT);if(RM())bg.remove();else{bg.style.pointerEvents='none';bg.animate([{opacity:1},{opacity:0}],{duration:160}).onfinish=()=>bg.remove()}};
    inp.addEventListener('input',()=>{nameT=true});
    bg.addEventListener('input',e=>{const c=e.target.closest('input[type=color][data-mkc]');if(!c)return;sp.c[c.dataset.mkc]=c.value;c.parentElement.style.setProperty('--c',c.value);bg.querySelectorAll(`[data-mkc="${c.dataset.mkc}"][role=radio]`).forEach(b=>b.setAttribute('aria-checked','false'))});
    bg.addEventListener('click',async e=>{const t=e.target;if(t===bg||t.closest('[data-mke=x]')){close();return}
      const k=t.closest('[data-mkk]');if(k){const was=sp.k;sp.k=k.dataset.mkk;if(was!==sp.k){const keep=sp.c.s;sp.c={...DEF[sp.k],s:keep};if(!nameT){inp.value=NAMES[sp.k][Math.floor(R()*NAMES[sp.k].length)]}}paint();return}
      const h=t.closest('[data-mkh]');if(h){sp.hs=h.dataset.mkh;paint();return}
      const a=t.closest('[data-mka]');if(a){if(a.dataset.mka==='gl')sp.gl=!sp.gl;else sp.ht=sp.ht?'':(sp.c.s===sp.c.k?'#2C2433':mix(sp.c.s,'#000',.15));paint();return}
      const c=t.closest('[role=radio][data-mkc]');if(c){sp.c[c.dataset.mkc]=c.dataset.v;paint();return}
      if(t.closest('[data-mke=ok]')){const nm=(inp.value||'').trim().slice(0,16)||NAMES[sp.k][0];
        if(p){p.s=sp;p.n=nm;save();SPR.clear()}
        else{if(L.length>=MAXN){st.textContent=`En çok ${MAXN} karakter olabilir; önce birini kaldır.`;return}
          const s=scope(),np={id:Math.random().toString(36).slice(2,9),n:nm,s:sp,sc:sc||(s?.sc)||'home',code:sc==='chat'?(code||s?.code||'*'):undefined,pk:'',fx:.25+R()*.5,h:.3,e:.85,m:.8,t:Date.now(),zz:0};
          L.push(np);save();setTimeout(()=>{const n=LIVE.get(np.id);if(n&&!RM()){n.el.animate([{opacity:0,translate:'0 -24px'},{opacity:1,translate:'0 0'}],{duration:420,easing:'cubic-bezier(.2,1.2,.4,1)'});emote(n,'heart',1600)}},160)}
        close();kick();return}});
    bg.addEventListener('change',async e=>{const f=e.target.closest('[data-mke=photo]');if(!f||!f.files?.[0])return;st.textContent='Fotoğraf inceleniyor…';$('.mk-ph',bg).classList.add('busy');
      try{const r=await fromPhoto(f.files[0],sp.k);sp={...sp,...r.s,c:{...sp.c,...r.s.c}};if(r.n&&!nameT){inp.value=r.n}paint();st.textContent=r.ai?'Fotoğraftaki karakter uyarlandı.':'Fotoğrafın renkleri uyarlandı. Türü ve saçı aşağıdan seçebilirsin.'}
      catch(err){st.textContent='Bu fotoğraf açılamadı. Başka bir fotoğraf dene.'}
      finally{f.value='';$('.mk-ph',bg).classList.remove('busy')}});
    setTimeout(()=>inp.focus({preventScroll:true}),60)}
  /* ── fotoğraftan karakter ── önce Gemini (görsel → tür + renkler + saç + aksesuar); yoksa/olmazsa cihazda renk analizi */
  function loadImg(file){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{ok(im);setTimeout(()=>URL.revokeObjectURL(u),1000)};im.onerror=no;im.src=u})}
  function px(im,n){const c=document.createElement('canvas');c.width=n;c.height=n;const x=c.getContext('2d',{willReadFrequently:true});const s=Math.min(im.width,im.height);x.drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,n,n);return{c,d:x.getImageData(0,0,n,n).data}}
  /* küçük k-ortalama: bölgedeki baskın renkler (arka plan rengine benzeyenler hariç) */
  function dom(d,n,x0,y0,x1,y1,bgc,filt){const P=[];for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y*n+x)*4,c=[d[i],d[i+1],d[i+2]];if(bgc&&dist(c,bgc)<38)continue;if(filt&&!filt(c))continue;P.push(c)}
    if(!P.length)return[];let C=[P[0],P[Math.floor(P.length/2)],P[P.length-1]].map(c=>c.slice());
    for(let it=0;it<6;it++){const S=C.map(()=>[0,0,0,0]);for(const c of P){let bi=0,bd=1e9;C.forEach((q,i)=>{const dd=dist(c,q);if(dd<bd){bd=dd;bi=i}});const s=S[bi];s[0]+=c[0];s[1]+=c[1];s[2]+=c[2];s[3]++}C=S.map((s,i)=>s[3]?[s[0]/s[3],s[1]/s[3],s[2]/s[3]]:C[i]);C.cnt=S.map(s=>s[3])}
    return C.map((c,i)=>({c:hex(c),n:C.cnt?.[i]||0})).sort((a,b)=>b.n-a.n)}
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  const skin=([r,g,b])=>r>90&&g>40&&b>20&&r>g&&r>b&&r-Math.min(g,b)>15&&Math.abs(r-g)>12;
  function local(im,k){const n=48,{d}=px(im,n);let bs=[0,0,0],bn=0;for(let i=0;i<n;i++)for(const [x,y] of [[i,0],[i,n-1],[0,i],[n-1,i]]){const j=(y*n+x)*4;bs[0]+=d[j];bs[1]+=d[j+1];bs[2]+=d[j+2];bn++}const bgc=bs.map(v=>v/bn);
    const c={};if(k==='insan'){const sk=dom(d,n,14,12,34,32,bgc,skin)[0];if(sk)c.k=sk.c;const sr=rgb(sk?sk.c:'#F2C29B'),far=x=>dist(x,sr)>60;
      /* saç: üst bölgede tenden uzak baskın renk; üst giysi: alt bölgede */const hr=dom(d,n,6,0,42,20,bgc,far);if(hr[0])c.h=hr[0].c;const sh=dom(d,n,4,34,44,48,bgc,far);if(sh[0])c.s=sh[0].c;if(sh[1]&&sh[1].n>sh[0].n*.25)c.p=mix(sh[1].c,'#000',.2)}
    else{const all=dom(d,n,10,8,38,44,bgc);if(all[0]){c.k=all[0].c;c.p=all[0].c}if(all[1])c.h=all[1].c}
    return{s:{c},ai:false}}
  async function fromPhoto(file,k){const im=await loadImg(file);
    if(typeof Gem!=='undefined'&&Gem.vision&&Gem.count>0){try{const {c}=px(im,384),b64=c.toDataURL('image/jpeg',.85).split(',')[1];
      const j=await Promise.race([Gem.vision(VPROMPT,b64,'image/jpeg',VSCHEMA),new Promise((_,no)=>setTimeout(()=>no(new Error('tmo')),15000))]);const r=fromAI(j);if(r)return r}catch(e){}}
    return local(im,k)}
  const VPROMPT='Look at the main character in this photo (a person or an animal). We will draw it as a tiny 16x16 pixel-art game sprite. '+
    'Return JSON: species = closest of human|cat|dog|rabbit|bear; skin = main face skin color for humans or main fur color for animals (hex); hair = hair color for humans or secondary fur/marking/ear color for animals (hex); '+
    'top = color of the shirt/top (humans) or collar/accent (animals) (hex); bottom = pants/skirt color (hex, humans); eyes = eye color (hex, use #1B1424 if dark); hairStyle = short|long|curly|ponytail|bun|bald; '+
    'glasses = true if wearing glasses; hat = hat color hex or empty string; name = a cute short nickname (max 10 letters, Turkish-friendly, no emoji). Pick saturated, clearly readable colors.';
  const VSCHEMA={type:'OBJECT',properties:{species:{type:'STRING'},skin:{type:'STRING'},hair:{type:'STRING'},top:{type:'STRING'},bottom:{type:'STRING'},eyes:{type:'STRING'},hairStyle:{type:'STRING'},glasses:{type:'BOOLEAN'},hat:{type:'STRING'},name:{type:'STRING'}},required:['species','skin','hair','top']};
  const HX=/^#[0-9a-f]{6}$/i;
  function fromAI(j){if(!j||typeof j!=='object')return null;const k={human:'insan',cat:'kedi',dog:'kopek',rabbit:'tavsan',bear:'ayi'}[String(j.species||'').toLowerCase()]||'insan';
    const c={...DEF[k]};if(HX.test(j.skin))c.k=j.skin;if(HX.test(j.hair))c.h=j.hair;if(HX.test(j.top))c.s=j.top;if(HX.test(j.bottom))c.p=k==='insan'?j.bottom:c.k;else if(k!=='insan')c.p=c.k;
    if(HX.test(j.eyes)&&lum(j.eyes)<.55)c.e=j.eyes;
    const hs={short:'kisa',long:'uzun',curly:'kivircik',ponytail:'kuyruk',bun:'topuz',bald:'kel'}[String(j.hairStyle||'').toLowerCase()]||'kisa';
    const n=String(j.name||'').replace(/[^\p{L} ]/gu,'').trim().slice(0,12);
    return{s:{k,c,hs,gl:!!j.glasses,ht:HX.test(j.hat||'')?j.hat:''},n,ai:true}}
  /* ── dışa ── */
  function create(sc,code){editor({sc,code})}
  function mount(){kick()}
  /* mesaj gidince zıplar (recap.js gibi Chat.onSend sarılır) */
  if(typeof Chat!=='undefined'&&!Chat.__mk){const o=Chat.onSend;Chat.onSend=(k,m)=>{try{setTimeout(hopAll,60)}catch{}return o?.(k,m)};Chat.__mk=1}
  /* açılışta: geçen süre işlenir */
  {const now=Date.now();L.forEach(p=>age(p,now));save();setTimeout(kick,600)}
  return{create,mount,list:()=>L.slice(),hop:hopAll,editor,sprite,fromAI,_tick:()=>{clearTimeout(tmr);tmr=0;tick()},_set:(id,o)=>{const p=L.find(x=>x.id===id);if(p){Object.assign(p,o);save();const n=LIVE.get(id);if(n){if('zz'in o)setSt(n,o.zz?'sleep':'sit',3000)}}},_st:(id,s,ms)=>{const n=LIVE.get(id);if(n)setSt(n,s,ms)}}})();
window.Pets=Pets;
