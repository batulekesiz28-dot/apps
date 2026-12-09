/* Toplantı — ana ekran widget'ları (kullanıcı: “widget ekleme getir, istediğimiz yere sürükleyebilelim ve hatırlansın”).
   Bilgisayarda ana ekranın üstünde serbest yüzer: tutup istediğin yere sürükle (yay gibi yerine oturur), yeri hatırlanır.
   Telefonda ekran dar → kenar çubuğunda (telefonun ana ekranı) sohbet listesinin üstünde yan yana kayan bir sıra (sürükleme yok, sıra korunur).
   Kayıt sadece bu cihazda: toplanti:wid [{id,k,x,y}] (x,y = katmanın 0..1 oranı, sol üst köşe); not içeriği toplanti:wnote:<id>; hava önbelleği toplanti:wwx.
   Ekleme: ana ekranda “Widget ekle”, boş yere sağ tık → Widget ekle. Kaldırma: widget'ın üstüne gel → ×. */
const Wid=(()=>{
  const K='toplanti:wid',ld=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch{return d}},sv=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const RMo=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='off';
  const narrow=()=>matchMedia('(max-width:640px)').matches;
  const AY=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'],GN=['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
  const pad=n=>String(n).padStart(2,'0');
  /* hava kodu → simge + söz (Open-Meteo WMO) */
  const WX=c=>c===0?['☀️','Açık']:c<=2?['🌤️','Az bulutlu']:c===3?['☁️','Bulutlu']:c<=48?['🌫️','Sisli']:c<=57?['🌦️','Çiseliyor']:c<=67?['🌧️','Yağmurlu']:c<=77?['❄️','Karlı']:c<=82?['🌧️','Sağanak']:c<=86?['🌨️','Kar sağanağı']:['⛈️','Fırtına'];
  const T={
    saat:{n:'Saat',d:'Büyük saat ve tarih',ic:'🕒',w:220,
      html:()=>`<div class="wd-clk"><b class="wd-tm"></b><span class="wd-dt"></span></div>`,
      tick(el){const d=new Date();const t=el.querySelector('.wd-tm');if(!t)return;const s=`${pad(d.getHours())}<i>:</i>${pad(d.getMinutes())}`;if(t.innerHTML!==s)t.innerHTML=s;el.querySelector('.wd-dt').textContent=`${GN[d.getDay()]}, ${d.getDate()} ${AY[d.getMonth()]}`;el.style.setProperty('--sec',d.getSeconds()/60)}},
    takvim:{n:'Takvim',d:'Bu ayın takvimi, bugün işaretli',ic:'📅',w:232,
      html(){const d=new Date(),y=d.getFullYear(),m=d.getMonth(),f=(new Date(y,m,1).getDay()+6)%7,n=new Date(y,m+1,0).getDate();let c='';for(let i=0;i<f;i++)c+='<i></i>';for(let i=1;i<=n;i++)c+=`<i class="${i===d.getDate()?'on':''}">${i}</i>`;
        return`<div class="wd-cal"><b>${AY[m]} ${y}</b><div class="wd-cg"><u>Pt</u><u>Sa</u><u>Ça</u><u>Pe</u><u>Cu</u><u>Ct</u><u>Pz</u>${c}</div></div>`}},
    not:{n:'Not',d:'Kendine kısa not — yazdığın kalır',ic:'📝',w:240,
      html:o=>`<div class="wd-note"><b>Not</b><textarea maxlength="600" placeholder="Bir şey yaz…" aria-label="Not">${esc(ld('toplanti:wnote:'+o.id,''))}</textarea></div>`,
      wire(el,o){const ta=el.querySelector('textarea');let t;ta.addEventListener('input',()=>{clearTimeout(t);t=setTimeout(()=>sv('toplanti:wnote:'+o.id,ta.value),300)})}},
    yakin:{n:'Yaklaşan',d:'Planlanan toplantılar',ic:'⏰',w:260,
      html(){const l=(typeof Chat!=='undefined'&&Chat.upcoming?.()||[]).slice(0,3);if(!l.length)return`<div class="wd-up"><b>Yaklaşan</b><p class="wd-e">Planlanmış toplantı yok.</p><button type="button" class="lnk" data-plh>📅 Toplantı planla</button></div>`;
        return`<div class="wd-up"><b>Yaklaşan</b>${l.map(x=>{const d=new Date(x.at);return`<button type="button" class="wd-ur" data-upo="${esc(x.k||'')}"><span class="wd-ud">${d.toDateString()===new Date().toDateString()?'Bugün':`${d.getDate()} ${AY[d.getMonth()].slice(0,3)}`}<small>${pad(d.getHours())}:${pad(d.getMinutes())}</small></span><span class="wd-ut">${esc(x.ti||x.title||'Toplantı')}</span></button>`}).join('')}</div>`}},
    hava:{n:'Hava durumu',d:'Bulunduğun yerin havası',ic:'🌤️',w:220,
      html:()=>`<div class="wd-wx"><span class="wd-wi">⏳</span><span><b class="wd-wt">—</b><small class="wd-wd">Hava alınıyor…</small></span></div>`,
      async wire(el){const c=ld('toplanti:wwx',null),paint=v=>{const [i,t]=WX(v.c);el.querySelector('.wd-wi').textContent=i;el.querySelector('.wd-wt').textContent=Math.round(v.t)+'°';el.querySelector('.wd-wd').textContent=t+(v.n?' · '+v.n:'')};
        if(c&&Date.now()-c.at<30*60e3){paint(c);return}const L=typeof Look!=='undefined'?Look.cfg?.loc:null;let la=L?.la,lo=L?.lo,n='';
        if(la==null){try{const r=await fetch('https://get.geojs.io/v1/ip/geo.json');const j=await r.json();la=+j.latitude;lo=+j.longitude;n=j.city||''}catch{}}
        if(la==null){el.querySelector('.wd-wd').textContent='Konum alınamadı';el.querySelector('.wd-wi').textContent='📍';return}
        try{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&current=temperature_2m,weather_code&timezone=auto`);const j=await r.json();const v={t:j.current.temperature_2m,c:j.current.weather_code,n,at:Date.now()};sv('toplanti:wwx',v);paint(v)}
        catch{el.querySelector('.wd-wd').textContent='Hava alınamadı';el.querySelector('.wd-wi').textContent='🌥️'}}},
    oyun:{n:'Mayın Tarlası',d:'Tek tıkla oyna, rekorların',ic:'💣',w:220,
      html(){const b=ld('toplanti:mayin',{}).best||{};return`<div class="wd-gm"><b>💣 Mayın Tarlası</b><small>${['kolay','orta','zor'].map((k,i)=>`${['Kolay','Orta','Zor'][i]} ${b[k]?b[k]+' sn':'—'}`).join(' · ')}</small><button type="button" class="btn sm pri" data-wgame>Oyna</button></div>`}}
  };
  let layer=null,tmr=0;
  const list=()=>ld(K,[]).filter(o=>T[o.k]);
  function save(l){sv(K,l)}
  function cardHTML(o){const t=T[o.k];return`<div class="wd wd-${o.k}" data-wid="${o.id}" style="--ww:${t.w}px" role="group" aria-label="${esc(t.n)} widget'ı"><button type="button" class="wd-x" data-wx aria-label="${esc(t.n)} widget'ını kaldır" title="Kaldır">✕</button>${t.html(o)}</div>`}
  function place(el,o){if(narrow()||!layer||docked())return;const W=layer.clientWidth,H=layer.clientHeight,w=el.offsetWidth,h=el.offsetHeight;
    const x=Math.max(8,Math.min(W-w-8,o.x*W)),y=Math.max(8,Math.min(H-h-8,o.y*H));el.style.left=x+'px';el.style.top=y+'px'}
  /* 2026-12-08i (kullanıcı: “widget'lar hâlâ yazıların üstüne biniyor”): yanda boş şerit yoksa widget'lar üstte YÜZMEZ —
     ana ekran içeriğinin altına, sayfayla birlikte kayan düzgün bir sıraya yerleşir (.wd-l.dock, .hm-b içinde). Yer açılınca yine yana geçer. */
  const docked=()=>!!layer?.classList.contains('dock');
  function dock(on){if(!layer)return;const h=host(),b=h?.querySelector('.hm-b');if(on){if(!b)return;if(layer.parentNode!==b)b.append(layer);layer.classList.add('dock');layer.querySelectorAll('.wd').forEach(el=>{el.style.left=el.style.top=''})}
    else if(docked()){layer.classList.remove('dock');if(h&&layer.parentNode!==h)h.append(layer)}}
  function placeAll(){if(!layer)return;const l=list();layer.querySelectorAll('.wd').forEach(el=>{const o=l.find(x=>x.id===el.dataset.wid);if(o)place(el,o)})}
  function tick(){if(!layer?.isConnected){clearInterval(tmr);tmr=0;layer=null;return}layer.querySelectorAll('.wd-saat').forEach(el=>T.saat.tick(el))}
  /* bilgisayarda ana ekran bölmesi, telefonda kenar çubuğu (telefonun ana ekranı) */
  const host=()=>narrow()?document.querySelector('#sb'):document.querySelector('#pane .hm-w')?.closest('.hm');
  function mount(h,quiet){h=h||host();document.querySelectorAll('.wd-l').forEach(e=>e.remove());if(!h)return;const l=list(),ph=narrow();
    layer=document.createElement('div');layer.className='wd-l'+(ph?' row':'');layer.setAttribute('aria-label','Widget\'lar');
    if(ph){const s=h.querySelector('#sbl');if(!s)return;s.before(layer)}else h.append(layer);
    layer.innerHTML=l.map(cardHTML).join('');layer.hidden=!l.length;
    layer.querySelectorAll('.wd').forEach(el=>{const o=l.find(x=>x.id===el.dataset.wid);T[o.k].wire?.(el,o);place(el,o)});
    if(!ph){unclash();setTimeout(unclash,450);setTimeout(roWatch,0)} /* ana ekran yazıları yerine oturduktan sonra */
    tick();clearInterval(tmr);tmr=setInterval(tick,1000);
    if(!quiet&&!RMo())layer.querySelectorAll('.wd').forEach((el,i)=>el.animate([{opacity:0,scale:.92,translate:'0 10px'},{opacity:1,scale:1,translate:'0 0'}],{duration:380,delay:120+i*60,easing:'cubic-bezier(.2,1.2,.4,1)',fill:'backwards'}))}
  /* telefonda kenar çubuğu yeniden çizilince sıra geri konur (sadece Sohbetler sekmesinde) */
  function side(sb,tab){if(!narrow()||!sb)return;if(tab!=='chats'){sb.querySelector('.wd-l')?.remove();return}if(!sb.querySelector('.wd-l')&&list().length)mount(sb,true)}
  /* boş yer bul: ana ekrandaki yazılarla/düğmelerle ve diğer widget'larla en az çakışan yer (eşitse sağ üst) */
  function freeSpot(el){const W=layer.clientWidth,H=layer.clientHeight,w=el.offsetWidth,h=el.offsetHeight,lr=layer.getBoundingClientRect();
    const busy=[...layer.querySelectorAll('.wd'),...document.querySelectorAll('.hm-x>*')].filter(e=>e!==el&&e.offsetHeight).map(e=>{const r=e.getBoundingClientRect();return{l:r.left-lr.left-12,t:r.top-lr.top-12,r:r.right-lr.left+12,b:r.bottom-lr.top+12}});
    let best={c:1e18,x:W-w-16,y:16};for(let y=12;y<=Math.max(12,H-h-12);y+=16)for(let x=12;x<=Math.max(12,W-w-12);x+=16){let ov=0;for(const b of busy){const ox=Math.min(x+w,b.r)-Math.max(x,b.l),oy=Math.min(y+h,b.b)-Math.max(y,b.t);if(ox>0&&oy>0)ov+=ox*oy}
      const c=ov*20+(W-w-x)*.6+y;if(c<best.c)best={c,x,y}}
    return{x:best.x/W,y:best.y/H}}
  /* hizalama (2026-12-08h, kullanıcı: “widget'lar düzgün hizalanmıyor”): içerikle çakışan widget açılışta boş yere kayar; bırakınca 8 px ızgaraya
     ve yakındaki widget kenarlarına / kenar boşluğuna mıknatıs gibi oturur; “Hizala” hepsini sağda düzgün bir sütuna dizer. */
  function rectOf(e,lr){const r=e.getBoundingClientRect();return{l:r.left-lr.left,t:r.top-lr.top,r:r.right-lr.left,b:r.bottom-lr.top}}
  function overlap(el,withWid){if(!layer)return 0;const lr=layer.getBoundingClientRect(),a=rectOf(el,lr);let ov=0;
    for(const e of[...document.querySelectorAll('.hm-x>*'),...(withWid?layer.querySelectorAll('.wd'):[])]){if(e===el||!e.offsetHeight)continue;const b=rectOf(e,lr),ox=Math.min(a.r,b.r+8)-Math.max(a.l,b.l-8),oy=Math.min(a.b,b.b+8)-Math.max(a.t,b.t-8);if(ox>0&&oy>0)ov+=ox*oy}
    return ov/Math.max(1,el.offsetWidth*el.offsetHeight)}
  function snap(el){if(!layer)return;const W=layer.clientWidth,H=layer.clientHeight,w=el.offsetWidth,h=el.offsetHeight,M=16,TH=14;let x=parseFloat(el.style.left)||0,y=parseFloat(el.style.top)||0;
    const lr=layer.getBoundingClientRect(),O=[...layer.querySelectorAll('.wd')].filter(e=>e!==el).map(e=>rectOf(e,lr));
    const xs=[M,W-w-M,...O.flatMap(o=>[o.l,o.r-w,o.r+12,o.l-w-12])],ys=[M,H-h-M,...O.flatMap(o=>[o.t,o.b-h,o.b+12,o.t-h-12])];
    const near=(v,L)=>{let b=v,d=TH;for(const c of L){const k=Math.abs(c-v);if(k<d){d=k;b=c}}return d<TH?b:Math.round(v/8)*8};
    x=Math.max(8,Math.min(W-w-8,near(x,xs)));y=Math.max(8,Math.min(H-h-8,near(y,ys)));el.style.left=x+'px';el.style.top=y+'px';return{x:x/W,y:y/H}}
  /* düzenli yerleşim: önce sağda sütun(lar); içerikle çakışıyorsa altta, üstleri hizalı sıra(lar) (sağdan sola). Sonuç kaydedilir. */
  function arrange(anim){if(narrow()||!layer)return;dock(false);const l=list(),W=layer.clientWidth,H=layer.clientHeight,M=16,G=12,els=[...layer.querySelectorAll('.wd')];if(!els.length)return;
    const put=(el,x,y)=>{el.style.left=Math.max(8,x)+'px';el.style.top=Math.max(8,y)+'px'};
    const col=()=>{let x=W-M,y=M,cw=0;for(const el of els){const w=el.offsetWidth,h=el.offsetHeight;if(y+h>H-M&&y>M){x-=cw+G;y=M;cw=0}cw=Math.max(cw,w);put(el,x-w,y);y+=h+G}};
    const row=()=>{let x=W-M,base=H-M,rh=0,rowEls=[];const flush=()=>{for(const el of rowEls)el.style.top=Math.max(8,base-rh)+'px';base-=rh+G;rowEls=[];rh=0;x=W-M};
      for(const el of els){const w=el.offsetWidth,h=el.offsetHeight;if(x-w<M&&rowEls.length)flush();el.style.left=Math.max(8,x-w)+'px';rowEls.push(el);rh=Math.max(rh,h);x-=w+G}flush()};
    els.forEach(el=>el.style.left='-9999px');col();
    /* içerik sütunuyla yatayda kesişen widget varsa (yanda yer yok) → içeriğin altına diz */
    const cx=host()?.querySelector('.hm-b .hm-x'),lr=layer.getBoundingClientRect(),cr=cx?.getBoundingClientRect();
    if(cr&&els.some(el=>{const r=el.getBoundingClientRect();return r.left<cr.right+8&&r.right>cr.left-8})||els.some(el=>overlap(el,false)>.02)){dock(true);if(anim&&!RMo())els.forEach((el,i)=>el.animate([{opacity:.3,translate:'0 10px'},{opacity:1,translate:'0 0'}],{duration:320,delay:i*40,easing:'cubic-bezier(.2,1,.3,1)'}));return}
    for(const el of els){const o=l.find(z=>z.id===el.dataset.wid);if(!o)continue;o.x=parseFloat(el.style.left)/W;o.y=parseFloat(el.style.top)/H;
      if(anim&&!RMo())el.animate([{opacity:.4,scale:.96},{opacity:1,scale:1}],{duration:300,easing:'cubic-bezier(.2,1,.3,1)'})}
    save(l)}
  /* açılışta/yeniden boyutta: bir widget yazılarla ya da başka widget'la çakışıyorsa hepsi düzenli yerleşir */
  function unclash(){if(narrow()||!layer)return;if(docked()){arrange(false);return}if([...layer.querySelectorAll('.wd')].some(el=>overlap(el,true)>.04))arrange(false)}
  function tidy(){if(narrow())return;const h=host();if(!h){People.go('');setTimeout(tidy,350);return}if(!layer?.isConnected)mount(h,true);arrange(true)}
  function add(k){const h=host();if(!h){People.go('');setTimeout(()=>add(k),350);return}
    const l=list(),id='w'+Date.now().toString(36);l.push({id,k,x:.7,y:.1});save(l);mount(h,true);const el=layer?.querySelector(`[data-wid="${id}"]`);if(!el)return;
    if(!narrow()&&!docked()){const sp=freeSpot(el),o=l.find(x=>x.id===id);o.x=sp.x;o.y=sp.y;save(l);place(el,o);unclash()}
    if(!RMo())el.animate([{scale:.6,opacity:0},{scale:1.06,opacity:1,offset:.7},{scale:1}],{duration:420,easing:'cubic-bezier(.2,1.2,.4,1)'});el.scrollIntoView?.({block:'nearest',inline:'nearest'})}
  function remove(id){const l=list().filter(o=>o.id!==id);save(l);try{localStorage.removeItem('toplanti:wnote:'+id)}catch{}const el=layer?.querySelector(`[data-wid="${id}"]`);if(!el)return;
    const done=()=>{el.remove();if(layer&&!layer.querySelector('.wd'))layer.hidden=true};if(RMo()){done();return}el.animate([{opacity:1,scale:1},{opacity:0,scale:.85}],{duration:200,easing:'ease-in'}).onfinish=done}
  function picker(anchor){const have=new Set(list().map(o=>o.k));
    const p=Chat.pop(`<div class="gm-pk wd-pk" role="menu" aria-label="Widget ekle"><div class="gm-pkh">Widget ekle</div>${Object.entries(T).map(([k,v])=>`<button role="menuitem" data-wnew="${k}"><span class="gm-pki">${v.ic}</span><span><b>${v.n}${have.has(k)?' <em class="wd-hv">eklendi</em>':''}</b><small>${v.d}</small></span></button>`).join('')}<p class="gm-pkn">${narrow()?'Ana ekranın altında görünür.':(docked()?'Yanda yer yokken ana ekranın altında sıralanır; pencere genişleyince yana geçer.':'Ekleyince tutup istediğin yere sürükle — yeri hatırlanır, kenarlara kendiliğinden hizalanır.')}</p>${typeof Pets!=='undefined'?`<button role="menuitem" data-wpet><span class="gm-pki">🐾</span><span><b>Mini karakter</b><small>Kartların üstüne oturur; yer, uyur, sevilir</small></span></button>`:''}${!narrow()&&list().length?'<button class="wd-tidy" data-wtidy>⇲ Widget’ları hizala</button>':''}</div>`,anchor,'gm-pop',false);
    p.addEventListener('click',e=>{if(e.target.closest('[data-wtidy]')){Chat.closePop();tidy();return}if(e.target.closest('[data-wpet]')){Chat.closePop();Pets.create('home');return}const b=e.target.closest('[data-wnew]');if(!b)return;Chat.closePop();add(b.dataset.wnew)})}
  /* sürükleme: widget'ın boş yerinden tut → serbest taşı, bırakınca yayla oturur, yeri kaydedilir */
  const D={el:null};
  document.addEventListener('pointerdown',e=>{const el=e.target.closest('.wd-l:not(.row):not(.dock) .wd');if(!el||e.button!==0||e.target.closest('textarea,input,button,a,select,[data-upo],[data-plh]'))return;
    const r=el.getBoundingClientRect(),lr=layer.getBoundingClientRect();Object.assign(D,{el,id:el.dataset.wid,dx:e.clientX-r.left,dy:e.clientY-r.top,lx:lr.left,ly:lr.top,sx:e.clientX,sy:e.clientY,mv:false,px:e.clientX,pt:performance.now(),vx:0});
    el.setPointerCapture?.(e.pointerId)});
  document.addEventListener('pointermove',e=>{if(!D.el)return;if(!D.mv&&Math.hypot(e.clientX-D.sx,e.clientY-D.sy)<4)return;if(!D.mv){D.mv=true;D.el.classList.add('drag');layer.classList.add('dragging')}
    const now=performance.now();D.vx=(e.clientX-D.px)/Math.max(8,now-D.pt);D.px=e.clientX;D.pt=now;
    const W=layer.clientWidth,H=layer.clientHeight,w=D.el.offsetWidth,h=D.el.offsetHeight;const x=Math.max(4,Math.min(W-w-4,e.clientX-D.lx-D.dx)),y=Math.max(4,Math.min(H-h-4,e.clientY-D.ly-D.dy));
    D.el.style.left=x+'px';D.el.style.top=y+'px';D.el.style.rotate=Math.max(-4,Math.min(4,D.vx*6))+'deg'});
  const end=()=>{if(!D.el)return;const el=D.el,mv=D.mv;D.el=null;if(!mv)return;el.classList.remove('drag');layer?.classList.remove('dragging');
    const W=layer.clientWidth,H=layer.clientHeight,l=list(),o=l.find(x=>x.id===el.dataset.wid),q=snap(el);if(o){o.x=q?q.x:parseFloat(el.style.left)/W;o.y=q?q.y:parseFloat(el.style.top)/H;save(l)}
    if(!RMo())el.animate([{rotate:el.style.rotate||'0deg',scale:1.04},{rotate:'0deg',scale:.98,offset:.6},{rotate:'0deg',scale:1}],{duration:420,easing:'cubic-bezier(.2,1.2,.4,1)'});el.style.rotate=''};
  document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end);
  document.addEventListener('click',e=>{const x=e.target.closest('.wd [data-wx]');if(x){remove(x.closest('.wd').dataset.wid);return}
    if(e.target.closest('[data-wgame]')){if(typeof Mayin!=='undefined')Mayin.open();return}const a=e.target.closest('[data-wadd]');if(a){const r=a.getBoundingClientRect();/* menüden geldiyse (sağ tık / + menüsü) menü kendini setTimeout ile kapatıyor → o kapanış yeni açılan pencereyi de kapatmasın diye sonra aç */setTimeout(()=>picker({getBoundingClientRect:()=>r}),a.closest('.ch-pop')?60:0);return}});
  /* 2026-12-10 (kullanıcı: “ray modu açılınca widget'lar sağa gidiyor”): Ray/kenar çubuğu aç-kapa pencereyi değil SADECE ana ekranın genişliğini değiştirir →
     resize olayı gelmiyordu, widget'lar eski piksel yerinde kalıp ekran dışına/içeriğin üstüne kayıyordu. Ana ekranın boyutu değişince yeniden yerleşir. */
  let rt2,RW=0;const RO=typeof ResizeObserver!=='undefined'?new ResizeObserver(en=>{const w=Math.round(en[0]?.contentRect.width||0);if(w===RW)return;RW=w;clearTimeout(rt2);rt2=setTimeout(()=>{if(!layer?.isConnected||narrow())return;placeAll();unclash()},80)}):null;
  const roWatch=()=>{if(!RO)return;RO.disconnect();RW=0;const h=host();if(h)RO.observe(h)};
  let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{const ph=narrow();if(!!layer?.classList.contains('row')!==ph||!layer?.isConnected)mount(null,true);else{placeAll();unclash()}},120)});
  return{mount,side,add,remove,picker,tidy,types:T,list}})();
