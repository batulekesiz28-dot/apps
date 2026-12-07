/* Toplantı — Mayın Tarlası (tek kişilik). Klasik kurallar, kendi görünümümüz (Windows'un kopyası değil).
   Kurallar: ilk açılan kare asla mayın olmaz · sol tık aç · sağ tık bayrak → ? → boş (? Ayarlardan kapanır) · açık sayıya tıkla ya da
   orta tık / iki tuş birden = “akor” (etrafındaki bayrak sayısı tutuyorsa kalan komşuları açar) · sayaç = mayın − bayrak · süre ilk tıkta başlar (en çok 999)
   · kaybedince bütün mayınlar ve yanlış bayraklar görünür · kazanınca mayınlar bayraklanır, rekor kaydedilir. F2 yeni oyun.
   Telefon: dokun = aç, basılı tut = bayrak (titreşir), 🚩 kipi açıkken dokun = bayrak. Klavye: oklar gez, Boşluk/Enter aç, F bayrak.
   Zorluklar: Kolay 9×9/10, Orta 16×16/40, Zor 30×16/99 (dik ekranda 16×30), Özel. Kayıt: localStorage 'toplanti:mayin'.
   Açma: Mayin.open() — sohbetteki 🎮 Oyunlar menüsünde “Tek kişilik”. Oyun kapatılınca kaldığı yerden sürer (sayfa yenilenene kadar). */
const Mayin=(()=>{
  const LV={kolay:{n:'Kolay',r:9,c:9,m:10},orta:{n:'Orta',r:16,c:16,m:40},zor:{n:'Zor',r:16,c:30,m:99}};
  const K='toplanti:mayin',ld=()=>{try{return JSON.parse(localStorage.getItem(K))||{}}catch{return{}}},sv=o=>{try{localStorage.setItem(K,JSON.stringify(o))}catch{}};
  const cfg=Object.assign({lvl:'kolay',marks:true,best:{},cu:{r:12,c:12,m:24},fm:false},ld());const save=()=>sv(cfg);
  const RMo=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='off';
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const fmt=n=>{n=Math.max(-99,Math.min(999,n|0));return n<0?'-'+String(-n).padStart(2,'0'):String(n).padStart(3,'0')};
  let G=null,bg=null,tmr=0;
  /* G: {r,c,m,lv,mine:Uint8Array,st:Uint8Array (0 kapalı,1 açık,2 bayrak,3 ?),num:Uint8Array,open,flags,t0,t,over:''|'win'|'lose',boom,first} */
  function dims(lv){if(lv==='ozel'){const u=cfg.cu;const r=Math.max(5,Math.min(30,u.r|0)),c=Math.max(5,Math.min(40,u.c|0));return{r,c,m:Math.max(1,Math.min(r*c-9,u.m|0))}}
    const d=LV[lv]||LV.kolay;/* dik telefon ekranında Zor'u çevir: 16 sütun × 30 satır */
    if(lv==='zor'&&innerWidth<innerHeight&&innerWidth<700)return{r:d.c,c:d.r,m:d.m};return{r:d.r,c:d.c,m:d.m}}
  function fresh(lv=cfg.lvl){const d=dims(lv),n=d.r*d.c;G={...d,lv,mine:new Uint8Array(n),st:new Uint8Array(n),num:new Uint8Array(n),open:0,flags:0,t0:0,t:0,over:'',boom:-1,first:true};clearInterval(tmr);tmr=0}
  const nb=(i,f)=>{const r=(i/G.c)|0,c=i%G.c;for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){if(!dr&&!dc)continue;const y=r+dr,x=c+dc;if(y>=0&&y<G.r&&x>=0&&x<G.c)f(y*G.c+x)}};
  /* klasik: ilk tıklanan kare mayınsız (komşuları olabilir) */
  function lay(safe){const n=G.r*G.c,ids=[];for(let i=0;i<n;i++)if(i!==safe)ids.push(i);
    for(let k=0;k<G.m;k++){const j=k+Math.floor(Math.random()*(ids.length-k));[ids[k],ids[j]]=[ids[j],ids[k]];G.mine[ids[k]]=1}
    for(let i=0;i<n;i++){let s=0;nb(i,j=>{s+=G.mine[j]});G.num[i]=s}}
  function startClock(){if(G.t0)return;G.t0=Date.now();clearInterval(tmr);tmr=setInterval(()=>{if(!G||G.over){clearInterval(tmr);tmr=0;return}G.t=Math.min(999,Math.floor((Date.now()-G.t0)/1000)+1);hud()},250);G.t=1;hud()}
  /* aç: boşlukları dalga gibi yayar (BFS derinliği → animasyon gecikmesi) */
  function reveal(i){if(G.over||G.st[i]===1||G.st[i]===2)return;if(G.first){G.first=false;lay(i);startClock()}
    if(G.mine[i]){lose(i);return}
    const q=[[i,0]],seen=new Set([i]),ch=[];while(q.length){const [x,d]=q.shift();if(G.st[x]===1||G.st[x]===2)continue;if(G.st[x]===3)G.st[x]=0;G.st[x]=1;G.open++;ch.push([x,d]);
      if(G.num[x]===0)nb(x,j=>{if(!seen.has(j)&&!G.mine[j]&&G.st[j]!==1&&G.st[j]!==2){seen.add(j);q.push([j,d+1])}})}
    paint(ch);if(G.open===G.r*G.c-G.m)win()}
  function chord(i){if(G.over||G.st[i]!==1||!G.num[i])return;let f=0;nb(i,j=>{if(G.st[j]===2)f++});if(f!==G.num[i])return;
    const tgt=[];nb(i,j=>{if(G.st[j]===0||G.st[j]===3)tgt.push(j)});const hit=tgt.find(j=>G.mine[j]);if(hit!=null){lose(hit);return}tgt.forEach(reveal)}
  function flag(i){if(G.over||G.st[i]===1)return;const s=G.st[i];G.st[i]=s===0?2:s===2?(cfg.marks?3:0):0;G.flags+=(G.st[i]===2)-(s===2);paint([[i,0]]);hud();
    if(!RMo())cell(i)?.animate([{scale:.7},{scale:1.12},{scale:1}],{duration:220,easing:'cubic-bezier(.2,1.4,.4,1)'});try{navigator.vibrate?.(12)}catch{}}
  function lose(i){G.over='lose';G.boom=i;clearInterval(tmr);tmr=0;const ch=[];for(let j=0;j<G.mine.length;j++)if(G.mine[j]||G.st[j]===2)ch.push([j,0]);paint(ch);hud();
    const b=$('.ms-bd');if(b&&!RMo()){b.animate([{translate:'0 0'},{translate:'-7px 2px'},{translate:'6px -3px'},{translate:'-4px 1px'},{translate:'3px 0'},{translate:'0 0'}],{duration:420});
      /* mayınlar yakından uzağa sırayla patlar */
      const r0=(i/G.c)|0,c0=i%G.c;ch.forEach(([j])=>{if(!G.mine[j]||j===i)return;const d=Math.hypot(((j/G.c)|0)-r0,j%G.c-c0);const e=cell(j);if(e)e.style.setProperty('--d',Math.min(900,d*45)+'ms')})}
    try{navigator.vibrate?.([30,40,80])}catch{}msg('Mayına bastın 💥 — yüzdeki düğmeyle ya da F2 ile yeniden başla')}
  function win(){G.over='win';clearInterval(tmr);tmr=0;const ch=[];for(let j=0;j<G.mine.length;j++)if(G.mine[j]&&G.st[j]!==2){G.st[j]=2;ch.push([j,0])}G.flags=G.m;paint(ch);hud();
    let rec=false;if(G.lv!=='ozel'){const b=cfg.best[G.lv];if(!b||G.t<b){cfg.best[G.lv]=G.t;rec=true;save()}}
    msg(rec?`🏆 Yeni rekor! ${G.t} sn`:`🎉 Kazandın — ${G.t} sn`+(cfg.best[G.lv]?` · rekor ${cfg.best[G.lv]} sn`:''));bestTxt();
    if(!RMo()){const b=$('.ms-bd').getBoundingClientRect();try{window.LookFX?.burst?.(b.left+b.width/2,b.top+b.height/2,1.4)}catch{}
      $$('.ms-c').forEach((e,k)=>e.animate([{scale:1},{scale:1.08},{scale:1}],{duration:380,delay:((k%G.c)+((k/G.c)|0))*18}))}}
  const $=(s,r=bg)=>r?.querySelector(s),$$=(s,r=bg)=>r?[...r.querySelectorAll(s)]:[];
  const cell=i=>bg?.querySelector(`.ms-c[data-i="${i}"]`);
  function paint(list){for(const [i,d] of list){const e=cell(i);if(!e)continue;const s=G.st[i],lo=G.over==='lose',m=G.mine[i];let cls='ms-c',tx='',lab;
      if(s===1){cls+=' o';const n=G.num[i];if(n){cls+=' n'+n;tx=n}lab=n?n+' mayın komşu':'boş'}
      else if(lo&&m){cls+=' o mn'+(i===G.boom?' boom':'');tx='<i class="ms-mine"></i>';lab='mayın'}
      else if(s===2){cls+=lo&&!m?' f bad':' f';tx='<i class="ms-flag"></i>';lab=lo&&!m?'yanlış bayrak':'bayrak'}
      else if(s===3){cls+=' q';tx='?';lab='soru işareti'}
      else lab='kapalı';
      e.className=cls;e.innerHTML=tx;e.setAttribute('aria-label',`${((i/G.c)|0)+1}. satır ${i%G.c+1}. sütun: ${lab}`);if(s===1&&d&&!RMo())e.style.setProperty('--d',Math.min(420,d*16)+'ms');else if(s===1)e.style.removeProperty('--d')}}
  function hud(){if(!bg)return;$('.ms-m').textContent=fmt(G.m-G.flags);$('.ms-t').textContent=fmt(G.t);const f=$('.ms-face');f.dataset.s=G.over||(PR.down?'press':'');f.textContent=G.over==='lose'?'😵':G.over==='win'?'😎':PR.down?'😮':'🙂';
    f.setAttribute('aria-label',G.over?'Yeni oyun':'Yeniden başlat');$('.ms-fm').setAttribute('aria-pressed',String(!!cfg.fm))}
  function msg(t){const e=$('.ms-msg');if(e){e.textContent=t;e.hidden=!t}}
  function size(){if(!bg)return;const w=$('.ms-win'),bd=$('.ms-bd'),sc=$('.ms-sc'),ph=innerWidth<560;
    /* kullanılabilir alan: pencere iç boşluğu 28 + tahta iç boşluğu 12; kareler arası 2px */
    const W=Math.min(innerWidth-16,1200)-(ph?20:28)-12,H=innerHeight-(ph?200:240)-12;
    let s=Math.floor(Math.min((W-2*(G.c-1))/G.c,(H-2*(G.r-1))/G.r));s=Math.max(ph?26:22,Math.min(ph?40:34,s));
    bd.style.setProperty('--s',s+'px');bd.style.gridTemplateColumns=`repeat(${G.c},var(--s))`;
    const bw=s*G.c+2*(G.c-1)+12,bh=s*G.r+2*(G.r-1)+12;sc.classList.toggle('scroll',bw>W+13||bh>H+13);
    w.style.width=Math.min(innerWidth-16,Math.max(ph?0:320,Math.min(bw,W+12)+(ph?22:30)))+'px'}
  function board(){const bd=$('.ms-bd');bd.innerHTML='';const f=document.createDocumentFragment();for(let i=0;i<G.r*G.c;i++){const b=document.createElement('button');b.type='button';b.className='ms-c';b.dataset.i=i;b.tabIndex=i?-1:0;f.append(b)}
    bd.append(f);bd.setAttribute('aria-rowcount',G.r);bd.setAttribute('aria-colcount',G.c);const all=[];for(let i=0;i<G.r*G.c;i++)all.push([i,0]);paint(all);size();hud();
    $$('[data-lv]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lv===G.lv)));$('.ms-cu').hidden=G.lv!=='ozel';msg('');bestTxt()}
  function bestTxt(){const e=$('.ms-best');if(!e)return;e.textContent=Object.keys(LV).map(k=>`${LV[k].n}: ${cfg.best[k]?cfg.best[k]+' sn':'—'}`).join(' · ')}
  function newGame(lv){if(lv){cfg.lvl=lv;save()}fresh(cfg.lvl);board();if(!RMo())$('.ms-bd').animate([{opacity:0,scale:.97},{opacity:1,scale:1}],{duration:260,easing:'cubic-bezier(.2,.9,.3,1)'})}
  /* fare/dokunma: sol bas → basılı görünüm (sürüklenince takip eder), bırak → aç; sağ bas → bayrak; iki tuş / orta → akor önizlemesi; dokunmatik basılı tut → bayrak */
  const PR={down:false,i:-1,ch:false,lp:0,done:false,pt:''};
  function pressShow(){$$('.ms-c.pr').forEach(e=>e.classList.remove('pr'));if(!PR.down||PR.i<0||G.over)return;const set=[PR.i];if(PR.ch||G.st[PR.i]===1)nb(PR.i,j=>set.push(j));
    set.forEach(j=>{if(G.st[j]===0||G.st[j]===3)cell(j)?.classList.add('pr')})}
  const idxAt=(x,y)=>{const e=document.elementFromPoint(x,y)?.closest?.('.ms-c');return e&&bg.contains(e)?+e.dataset.i:-1};
  function onDown(e){const c=e.target.closest('.ms-c');if(!c||G.over)return;const i=+c.dataset.i;PR.pt=e.pointerType;PR.done=false;
    if(e.pointerType==='mouse'){if(e.button===2&&!(e.buttons&1)){flag(i);PR.done=true;return}
      if(e.button===1||(e.buttons&3)===3){PR.ch=true}else if(e.button!==0)return}
    else{clearTimeout(PR.lp);PR.lp=setTimeout(()=>{if(PR.down&&PR.i===i&&!G.over){PR.done=true;PR.down=false;pressShow();hud();if(G.st[i]===1)chord(i);else flag(i)}},420)}
    PR.down=true;PR.i=i;try{c.releasePointerCapture?.(e.pointerId)}catch{}pressShow();hud()}
  function onMove(e){if(!PR.down)return;const i=idxAt(e.clientX,e.clientY);if(i!==PR.i){PR.i=i;if(PR.pt!=='mouse')clearTimeout(PR.lp);pressShow()}}
  function onUp(e){clearTimeout(PR.lp);if(!PR.down){if(e.pointerType==='mouse'&&PR.ch&&!(e.buttons&3))PR.ch=false;return}const i=PR.i,ch=PR.ch||(e.pointerType==='mouse'&&(e.buttons&3)!==0);
    PR.down=false;if(!(e.buttons&3))PR.ch=false;pressShow();if(PR.done||i<0||G.over){hud();return}
    if(ch||G.st[i]===1)chord(i);else if(cfg.fm&&e.pointerType!=='mouse')flag(i);else if(cfg.fm&&e.pointerType==='mouse'&&e.button===0)flag(i);else if(e.button===0||e.pointerType!=='mouse')reveal(i);hud()}
  function onKey(e){if(!bg)return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return}if(e.key==='F2'){e.preventDefault();newGame();return}
    const c=e.target.closest?.('.ms-c');if(!c)return;const i=+c.dataset.i;let j=-1;
    if(e.key==='ArrowRight')j=i%G.c<G.c-1?i+1:i;else if(e.key==='ArrowLeft')j=i%G.c?i-1:i;else if(e.key==='ArrowDown')j=i+G.c<G.r*G.c?i+G.c:i;else if(e.key==='ArrowUp')j=i-G.c>=0?i-G.c:i;
    else if(e.key===' '||e.key==='Enter'){e.preventDefault();if(G.st[i]===1)chord(i);else reveal(i);hud();return}else if(e.key==='f'||e.key==='F'){e.preventDefault();flag(i);return}else return;
    e.preventDefault();c.tabIndex=-1;const n=cell(j);if(n){n.tabIndex=0;n.focus()}}
  function close(){if(!bg)return;document.removeEventListener('keydown',onKey,true);removeEventListener('resize',size);removeEventListener('pointerup',onUp,true);const b=bg;bg=null;
    if(RMo()){b.remove();return}b.style.pointerEvents='none';b.animate([{opacity:1},{opacity:0}],{duration:180,fill:'forwards'});$('.ms-win',b).animate([{scale:1},{scale:.95}],{duration:180,fill:'forwards'});setTimeout(()=>b.remove(),190)}
  function open(){if(bg)return;if(!G||(G.over&&!G.t0))fresh();
    bg=document.createElement('div');bg.className='ms-bg';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label','Mayın Tarlası');
    bg.innerHTML=`<div class="ms-win"><header class="ms-h"><b>💣 Mayın Tarlası</b><div class="ms-lv" role="group" aria-label="Zorluk">${Object.entries(LV).map(([k,v])=>`<button type="button" data-lv="${k}" aria-pressed="false" title="${v.r}×${v.c} · ${v.m} mayın">${v.n}</button>`).join('')}<button type="button" data-lv="ozel" aria-pressed="false">Özel</button></div><button type="button" class="ms-x" data-ms="x" aria-label="Kapat">✕</button></header>
      <form class="ms-cu" hidden><label>Satır <input type="number" name="r" min="5" max="30" value="${cfg.cu.r}"></label><label>Sütun <input type="number" name="c" min="5" max="40" value="${cfg.cu.c}"></label><label>Mayın <input type="number" name="m" min="1" max="999" value="${cfg.cu.m}"></label><button class="btn sm pri">Başlat</button></form>
      <div class="ms-bar"><span class="ms-m" aria-label="Kalan mayın" title="Kalan mayın (mayın − bayrak)">000</span><button type="button" class="ms-face" data-ms="new" title="Yeni oyun (F2)">🙂</button><span class="ms-t" aria-label="Süre" title="Süre (sn)">000</span></div>
      <div class="ms-sc"><div class="ms-bd" role="grid" aria-label="Mayın tarlası"></div></div>
      <p class="ms-msg" role="status" hidden></p>
      <footer class="ms-f"><button type="button" class="ms-fm" data-ms="fm" aria-pressed="false" title="Açıkken dokunmak bayrak koyar">🚩 Bayrak kipi</button><label class="ms-mk"><input type="checkbox" ${cfg.marks?'checked':''}> Soru işareti (?)</label><span class="ms-best"></span></footer>
      <p class="ms-hint">Sol tık aç · sağ tık 🚩 · açık sayıya tıkla ya da iki tuşa birden bas = etrafını aç · telefonda basılı tut = 🚩 · F2 yeni oyun</p></div>`;
    document.body.append(bg);const bd=$('.ms-bd');
    bd.addEventListener('pointerdown',onDown);bd.addEventListener('pointermove',onMove);addEventListener('pointerup',onUp,true);bd.addEventListener('pointercancel',()=>{clearTimeout(PR.lp);PR.down=false;pressShow();hud()});
    bd.addEventListener('contextmenu',e=>e.preventDefault());bd.addEventListener('dblclick',e=>e.preventDefault());
    bg.addEventListener('click',e=>{if(e.target===bg){close();return}const l=e.target.closest('[data-lv]');if(l){if(l.dataset.lv==='ozel'){cfg.lvl='ozel';save();newGame('ozel');return}newGame(l.dataset.lv);return}
      const b=e.target.closest('[data-ms]');if(!b)return;const a=b.dataset.ms;if(a==='x')close();else if(a==='new'){newGame();}else if(a==='fm'){cfg.fm=!cfg.fm;save();hud()}});
    $('.ms-mk input').addEventListener('change',e=>{cfg.marks=e.target.checked;save()});
    $('.ms-cu').addEventListener('submit',e=>{e.preventDefault();const f=new FormData(e.target);cfg.cu={r:+f.get('r')||12,c:+f.get('c')||12,m:+f.get('m')||24};save();newGame('ozel')});
    document.addEventListener('keydown',onKey,true);addEventListener('resize',size);
    /* kaldığı oyun aynı boyuttaysa sürer; ekran döndüyse (Zor) yeni oyun */
    const d=dims(G.lv);if(d.r!==G.r||d.c!==G.c)fresh(G.lv);board();if(G.over==='lose')msg('Mayına bastın 💥 — yeniden başla');
    if(!RMo())$('.ms-win').animate([{opacity:0,scale:.94,translate:'0 14px'},{opacity:1,scale:1,translate:'0 0'}],{duration:320,easing:'cubic-bezier(.2,1.1,.3,1)'});
    setTimeout(()=>$('.ms-c[tabindex="0"]')?.focus({preventScroll:true}),60)}
  return{open,close,get game(){return G}}})();
