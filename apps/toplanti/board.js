/* Toplantı — beyaz tahta (WB, 2026-12-15, kullanıcı: “beyaz tahta”).
   Görüşmede herkesin birlikte çizdiği ortak sayfa. Paylaş menüsü › Beyaz tahta → herkeste sahnede odak kutucuğu olarak açılır (Watch gibi tiles() {k:'wb'}).
   Örnek alınanlar: Apple Freeform / FigJam (altta yüzen sade araç hapı, canlı imleçte ad), Microsoft Whiteboard (dokununca bütün çizgiyi silen silgi),
   Excalidraw (yumuşatılmış çizgi, PNG kaydet). Sayfa 16:10, koordinatlar 0..10000 tamsayı (her ekranda aynı yerde çıkar).
   Veri kanalı {t:'wb',a:…}: o aç · q herkes için kapat · b çizgi başı {id,c,w,x,y} · m nokta paketi {id,p:[x,y,…]} (40 ms'de bir) · e çizgi sonu {id}
   · d sil {ids} · c temizle · s tam durum {st,by,byN} (yeni gelene; birleşim kimliğe göre, tekrarlar zararsız).
   Kayıt YOK: tahta sadece görüşme boyunca bellekte; kapatınca gider (PNG ile kaydedilir).
   Global const; ana betikteki P, C, me, toast, esc, ic, $, RM, paintStage, paintAll çalışırken kullanılır. */
const WB=(()=>{
  const COL=['#1d1d1f','#e5484d','#2f6fed','#2fa86b','#f08c00'],CN=['Siyah','Kırmızı','Mavi','Yeşil','Turuncu'],W=[0,4,26];/* 1: kalem, 2: silgi yarıçapı (binde) */
  const ST={on:false,by:'',byN:'',S:new Map()/* id → {id,u,n,c,w,p:[]} sıralı */,el:null,cv:null,bs:null,tool:'pen',col:0,mine:[],cur:null,q:[],qt:0,dirty:false,raf:0,cu:new Map(),n:0,ro:null};
  const sendAll=m=>{const s=JSON.stringify({t:'wb',...m});P.forEach(p=>{try{if(p.dc.readyState==='open')p.dc.send(s)}catch{}})};
  const sendTo=(p,m)=>{try{if(p.dc.readyState==='open')p.dc.send(JSON.stringify({t:'wb',...m}))}catch{}};
  const nameOf=u=>u===me?(C.name||'Sen'):([...P.values()].find(p=>p.id===u)?.name||'Katılımcı');
  const ok=v=>Math.max(0,Math.min(10000,v|0));
  /* ── çizim ── */
  function size(){const cv=ST.cv;if(!cv)return;const r=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1),w=Math.max(1,Math.round(r.width*d)),h=Math.max(1,Math.round(r.height*d));
    if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;ST.bs.width=w;ST.bs.height=h;base()}}
  function path(c,s,W0,H0){const p=s.p,k=W0/10000,lw=Math.max(1,s.w*W0/1000);c.strokeStyle=s.c;c.lineWidth=lw;c.lineCap='round';c.lineJoin='round';c.beginPath();
    if(p.length<4){c.fillStyle=s.c;c.arc(p[0]*k,p[1]*H0/10000,lw/2,0,7);c.fill();return}
    const X=i=>p[i]*k,Y=i=>p[i+1]*H0/10000;c.moveTo(X(0),Y(0));
    for(let i=2;i<p.length-2;i+=2)c.quadraticCurveTo(X(i),Y(i),(X(i)+X(i+2))/2,(Y(i)+Y(i+2))/2);c.lineTo(X(p.length-2),Y(p.length-2));c.stroke()}
  /* bitmiş çizgiler bir kez alt tuvale (bs) çizilir; her karede sadece süren çizgiler üstüne eklenir */
  function base(){const b=ST.bs;if(!b)return;const c=b.getContext('2d');c.clearRect(0,0,b.width,b.height);for(const s of ST.S.values())if(!s.live)path(c,s,b.width,b.height);ST.dirty=true;kick()}
  function frame(){ST.raf=0;const cv=ST.cv;if(!cv||!ST.dirty)return;ST.dirty=false;const c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.height);c.drawImage(ST.bs,0,0);
    for(const s of ST.S.values())if(s.live)path(c,s,cv.width,cv.height)}
  const kick=()=>{ST.dirty=true;if(!ST.raf)ST.raf=requestAnimationFrame(frame)};
  /* ── durum değişiklikleri (yerel + uzak aynı yoldan) ── */
  function begin(m,u){if(!m?.id||ST.S.has(m.id)||ST.S.size>4000)return null;const s={id:String(m.id),u,c:COL.includes(m.c)?m.c:COL[0],w:Math.max(1,Math.min(40,+m.w||W[1])),p:[ok(m.x),ok(m.y)],live:1};ST.S.set(s.id,s);kick();return s}
  function more(id,p){const s=ST.S.get(id);if(!s||!Array.isArray(p))return;for(let i=0;i+1<p.length&&s.p.length<8000;i+=2)s.p.push(ok(p[i]),ok(p[i+1]));kick()}
  function end(id){const s=ST.S.get(id);if(!s)return;delete s.live;const b=ST.bs;if(b)path(b.getContext('2d'),s,b.width,b.height);kick()}
  function del(ids){let n=0;for(const id of ids||[])if(ST.S.delete(String(id)))n++;if(n)base()}
  function clear(){ST.S.clear();ST.mine=[];base();paintBar()}
  /* ── aç / kapat ── */
  function open(by,byN,remote){if(ST.on){C.pin='';paintStage();return}ST.on=true;ST.by=by||me;ST.byN=byN||(C.name||'Sen');build();if(!remote)sendAll({a:'o',byN:ST.byN});
    else toast(`${byN||'Biri'} beyaz tahtayı açtı`);C.pin='';paintStage();paintAll?.()}
  function close(remote,who){if(!ST.on)return;ST.on=false;ST.S.clear();ST.mine=[];ST.cur=null;ST.cu.forEach(x=>x.el.remove());ST.cu.clear();ST.ro?.disconnect();ST.el?.remove();ST.el=ST.cv=ST.bs=null;
    if(!remote)sendAll({a:'q'});else toast(`${who||'Biri'} beyaz tahtayı kapattı`);paintStage();paintAll?.()}
  function build(){const el=document.createElement('div');el.className='wb-p';
    el.innerHTML=`<div class="wb-pg"><canvas class="wb-c" aria-label="Beyaz tahta — çizmek için sürükle" role="img"></canvas></div>
      <div class="wb-bar" role="toolbar" aria-label="Beyaz tahta araçları">
        <button type="button" data-wb="pen" aria-label="Kalem (P)" data-tip="Kalem · P"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.2-4.2L16.6 4.4a2 2 0 0 1 2.8 0l.2.2a2 2 0 0 1 0 2.8L8.2 18.8z"/><path d="M14.5 6.5l3 3"/></svg></button>
        <button type="button" data-wb="er" aria-label="Silgi (E)" data-tip="Silgi · dokunduğun çizgi silinir · E"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 19.5 3.8 14.8a2 2 0 0 1 0-2.8l8.4-8.4a2 2 0 0 1 2.8 0l4.7 4.7a2 2 0 0 1 0 2.8l-8.7 8.4z"/><path d="M8.5 19.5H20M7 10.5l6.5 6.5"/></svg></button>
        <i class="wb-sep" aria-hidden="true"></i>
        ${COL.map((c,i)=>`<button type="button" class="wb-cl" data-wbc="${i}" style="--c:${c}" aria-label="${CN[i]} (${i+1})" data-tip="${CN[i]} · ${i+1}"><i></i></button>`).join('')}
        <i class="wb-sep" aria-hidden="true"></i>
        <button type="button" data-wb="undo" aria-label="Geri al (Ctrl+Z)" data-tip="Son çizgini geri al · Ctrl+Z"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg></button>
        <button type="button" data-wb="clr" aria-label="Herkes için temizle" data-tip="Tahtayı temizle (herkes için)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4.8c0-.4.4-.8.8-.8h4.4c.4 0 .8.4.8.8V7M6.5 7l1 12.2c.1.9.8 1.6 1.7 1.6h5.6c.9 0 1.6-.7 1.7-1.6L17.5 7"/></svg></button>
        <button type="button" data-wb="png" aria-label="Resim olarak kaydet" data-tip="Resim olarak kaydet (PNG)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14"/></svg></button>
      </div><p class="wb-e" aria-hidden="true">Çizmek için sürükle · herkes aynı anda çizebilir</p>`;
    ST.el=el;ST.cv=$('.wb-c',el);ST.bs=document.createElement('canvas');
    ST.ro=new ResizeObserver(()=>size());ST.ro.observe($('.wb-pg',el));wire(el);paintBar()}
  function paintBar(){const el=ST.el;if(!el)return;el.querySelectorAll('[data-wb=pen],[data-wb=er]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.wb===ST.tool)));
    el.querySelectorAll('[data-wbc]').forEach(b=>b.setAttribute('aria-pressed',String(ST.tool==='pen'&&+b.dataset.wbc===ST.col)));
    $('[data-wb=undo]',el).disabled=!ST.mine.some(id=>ST.S.has(id));el.classList.toggle('er',ST.tool==='er');el.classList.toggle('empty',!ST.S.size)}
  /* ── giriş ── */
  function pt(e){const r=ST.cv.getBoundingClientRect();return[ok((e.clientX-r.left)/r.width*10000),ok((e.clientY-r.top)/r.height*10000)]}
  function flush(){ST.qt=0;if(ST.cur&&ST.q.length){sendAll({a:'m',id:ST.cur.id,p:ST.q});ST.q=[]}}
  function erase(x,y){const r=W[2]*10,hit=[];for(const s of ST.S.values()){if(s.live)continue;const p=s.p,rr=r+s.w*5;for(let i=0;i<p.length;i+=2){if(Math.hypot(p[i]-x,(p[i+1]-y)*.625)<rr){hit.push(s.id);break}}}
    if(hit.length){del(hit);sendAll({a:'d',ids:hit});paintBar()}}
  function wire(el){const cv=ST.cv;
    el.tabIndex=-1;
    cv.addEventListener('pointerdown',e=>{if(e.button>0)return;e.preventDefault();el.focus({preventScroll:true});cv.setPointerCapture(e.pointerId);const[x,y]=pt(e);
      if(ST.tool==='er'){ST.erz=1;erase(x,y);return}
      const id=me+'-'+(++ST.n).toString(36)+Math.random().toString(36).slice(2,5),m={id,c:COL[ST.col],w:W[1],x,y};ST.cur=begin(m,me);if(!ST.cur)return;sendAll({a:'b',...m});el.classList.add('drawn')});
    cv.addEventListener('pointermove',e=>{if(ST.tool==='er'){if(ST.erz){const[x,y]=pt(e);erase(x,y)}return}if(!ST.cur)return;
      const es=e.getCoalescedEvents?.()||[e],add=[];for(const ev of es){const[x,y]=pt(ev),p=ST.cur.p,lx=p[p.length-2],ly=p[p.length-1];if(Math.abs(x-lx)+Math.abs(y-ly)<6)continue;add.push(x,y)}
      if(!add.length)return;more(ST.cur.id,add);ST.q.push(...add);if(!ST.qt)ST.qt=setTimeout(flush,40)});
    const up=()=>{ST.erz=0;if(!ST.cur)return;clearTimeout(ST.qt);flush();const id=ST.cur.id;ST.cur=null;end(id);sendAll({a:'e',id});ST.mine.push(id);if(ST.mine.length>200)ST.mine.shift();paintBar()};
    cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('lostpointercapture',up);
    el.addEventListener('click',e=>{const c=e.target.closest('[data-wbc]');if(c){ST.col=+c.dataset.wbc;ST.tool='pen';paintBar();return}
      const b=e.target.closest('[data-wb]');if(!b)return;const k=b.dataset.wb;
      if(k==='pen'||k==='er'){ST.tool=k;paintBar()}else if(k==='undo')undo();else if(k==='png')png();
      else if(k==='clr'){if(!ST.S.size)return;if(!b.classList.contains('arm')){b.classList.add('arm');b.dataset.tip='Emin misin? Herkes için silinir';clearTimeout(b._t);b._t=setTimeout(()=>{b.classList.remove('arm');b.dataset.tip='Tahtayı temizle (herkes için)'},3500);return}
        b.classList.remove('arm');clear();sendAll({a:'c'})}});}
  function kd(e){if(!ST.on||e.target.closest?.('input,textarea,[contenteditable]'))return;const k=e.key.toLowerCase();
    if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();undo();return}if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(k==='p'){ST.tool='pen';paintBar()}else if(k==='e'){ST.tool='er';paintBar()}else if(/^[1-5]$/.test(k)){ST.col=+k-1;ST.tool='pen';paintBar()}}
  function undo(){while(ST.mine.length){const id=ST.mine.pop();if(ST.S.has(id)){del([id]);sendAll({a:'d',ids:[id]});break}}paintBar()}
  function png(){if(!ST.S.size){toast('Tahta boş');return}const w=2400,h=1500,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#fdfdfb';x.fillRect(0,0,w,h);
    for(const s of ST.S.values())path(x,s,w,h);c.toBlob(b=>{if(!b)return;const a=document.createElement('a'),d=new Date();a.href=URL.createObjectURL(b);
      a.download=`beyaz-tahta-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}-${String(d.getHours()).padStart(2,'0')}${String(d.getMinutes()).padStart(2,'0')}.png`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('Tahta resim olarak kaydedildi')},'image/png')}
  /* uzaktakinin kalem ucu: adıyla küçük etiket, 1,4 sn hareketsizse söner */
  function cursor(u,x,y){if(!ST.el||u===me)return;let c=ST.cu.get(u);if(!c){const el=document.createElement('span');el.className='wb-cu';el.textContent=nameOf(u);$('.wb-pg',ST.el).append(el);c={el};ST.cu.set(u,c)}
    c.el.style.left=(x/100)+'%';c.el.style.top=(y/100)+'%';c.el.classList.add('on');clearTimeout(c.t);c.t=setTimeout(()=>c.el.classList.remove('on'),1400)}
  /* ── uzak mesajlar ── */
  function recv(p,m){const u=p.id;
    if(m.a==='o'){if(!ST.on)open(u,p.name,true);return}
    if(m.a==='s'){if(!ST.on)open(m.by||u,m.byN||p.name,true);for(const s of Array.isArray(m.st)?m.st.slice(0,4000):[]){if(!s||ST.S.has(s.id))continue;const x=begin({id:s.id,c:s.c,w:s.w,x:s.p?.[0],y:s.p?.[1]},String(s.u||u));if(x){more(x.id,(s.p||[]).slice(2));end(x.id)}}paintBar();return}
    if(!ST.on)return;
    if(m.a==='q'){close(true,p.name);return}
    if(m.a==='b'){if(begin(m,u)){cursor(u,m.x,m.y);ST.el?.classList.add('drawn')}}
    else if(m.a==='m'){const s=ST.S.get(m.id);if(s&&s.u===u){more(m.id,m.p);const l=s.p.length;cursor(u,s.p[l-2],s.p[l-1])}}
    else if(m.a==='e'){const s=ST.S.get(m.id);if(s&&s.u===u)end(m.id)}
    else if(m.a==='d')del(m.ids);
    else if(m.a==='c')clear();
    paintBar()}
  /* yeni gelen: tahta açıksa tam durumu yolla (bitmiş çizgiler) */
  function hello(p){if(!ST.on)return;sendTo(p,{a:'s',by:ST.by,byN:ST.byN,st:[...ST.S.values()].filter(s=>!s.live).map(s=>({id:s.id,u:s.u,c:s.c,w:s.w,p:s.p}))})}
  /* kutucuk: tiles() içinde {k:'wb', w:1} → odakta açılır; paintStage mount ile içine koyar */
  function tile(){return ST.on?{k:'wb',w:1,wb:1,name:ST.byN,lbl:'Beyaz tahta',s:null,mic:true}:null}
  function mount(el){if(!ST.el)return;el.classList.add('wbt');if(ST.el.parentNode!==el)el.prepend(ST.el);
    let x=el.querySelector('.wb-x');if(!x){x=document.createElement('button');x.type='button';x.className='wb-x';x.dataset.wb='x';x.setAttribute('aria-label','Beyaz tahtayı herkes için kapat');x.dataset.tip='Herkes için kapat';x.innerHTML=ic('x');
      x.addEventListener('click',e=>{e.stopPropagation();/* çizim varsa iki dokunuş: yanlışlıkla herkesin emeği gitmesin */
        if(ST.S.size&&!x.classList.contains('arm')){x.classList.add('arm');x.dataset.tip='Bir kez daha bas: herkes için kapanır';clearTimeout(x._t);x._t=setTimeout(()=>{x.classList.remove('arm');x.dataset.tip='Herkes için kapat'},3500);toast('Kapatmak için bir kez daha bas — önce indir simgesiyle resim olarak saklayabilirsin');return}close()});el.append(x)}
    requestAnimationFrame(size)}
  /* görüşmeden çıkınca */
  function reset(){if(ST.on){ST.on=false;ST.S.clear();ST.mine=[];ST.cu.clear();ST.ro?.disconnect();ST.el?.remove();ST.el=ST.cv=ST.bs=null}}
  /* kısayollar sadece tahtadayken (tahtaya dokununca odak ona geçer): P kalem, E silgi, 1–5 renk, Ctrl+Z geri al */
  document.addEventListener('keydown',e=>{if(ST.on&&ST.el?.contains(document.activeElement)&&!document.querySelector('.sh-bg,.ch-pop'))kd(e)});
  return{open:()=>open(),close:()=>close(),recv,hello,tile,mount,reset,get on(){return ST.on},get count(){return ST.S.size},_s:ST}})();
