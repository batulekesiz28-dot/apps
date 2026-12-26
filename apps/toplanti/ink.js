/* Toplantı — paylaşılan ekranın üstüne çizim (Ink) ve izinli uzaktan kontrol (RC).
   Global const (window'a yazılmaz); ana betikteki P, TL, C, L, me, toast, esc, ic, $, RM, paintStage, lsg çalışırken kullanılır.

   ÇİZİM: ekran kutucuğundaki kalem düğmesi → kutucuğun üstüne çizilir. Noktalar görüntüye göre 0..1 (her ekran boyunda aynı yere düşer),
   veri kanalından herkese gider {t:'ink',id,o (ekranın sahibi),c,n,p:[[x,y]…],e (bitti)}. Çizgi bırakıldıktan 2,5 sn sonra solar.
   Ekranı paylaşan kişi çizimi kendi küçük önizlemesinde görür (tarayıcı gerçek ekranın üstüne çizemez).

   KONTROL: tarayıcı başka bir bilgisayarın faresini/klavyesini TEK BAŞINA süremez. Kontrol, ekranı paylaşan kişinin bilgisayarında açık olan
   Jarvis çekirdeği (ws://127.0.0.1:8765, jarvis:token) üzerinden uygulanır. Güvenlik:
   1) isteyen “Kontrol iste” der → paylaşan kişiye onay penceresi (varsayılan Reddet, 30 sn'de kendiliğinden reddedilir); onaysız hiçbir olay işlenmez,
   2) sadece “Tüm ekran” paylaşılırken (pencere/sekme paylaşımında koordinat eşlenemez),
   3) aynı anda tek kişi; paylaşan üstteki şeritten istediği an Durdur'a basar, paylaşım bitince / kişi ayrılınca kendiliğinden biter,
   4) Jarvis tarafında yerel fare önceliklidir: paylaşan fareyi oynatınca uzaktaki 2 sn bekler. */
const Ink=(()=>{
  const COL=['#ff5a5f','#ffb020','#2fd27a','#3b9eff','#b06cff','#ff6ad5'];
  const colOf=id=>COL[[...String(id)].reduce((a,c)=>a*31+c.charCodeAt(0)>>>0,7)%COL.length];
  const ST={on:'',S:new Map(),raf:0,cur:null,q:[],qt:0,note:0};
  const owner=k=>k==='me:s'?me:k.slice(0,-2),tileOf=o=>o===me?'me:s':o+':s';
  /* görüntünün kutucuk içindeki gerçek alanı (object-fit:contain → kenar boşlukları) */
  function box(el){const v=el.querySelector('video'),r=el.getBoundingClientRect(),vw=v?.videoWidth||16,vh=v?.videoHeight||9,k=Math.min(r.width/vw,r.height/vh),w=vw*k,h=vh*k;
    return{x:r.left+(r.width-w)/2,y:r.top+(r.height-h)/2,w,h,r}}
  const norm=(el,e)=>{const b=box(el);return[(e.clientX-b.x)/b.w,(e.clientY-b.y)/b.h]};
  function cv(el){let c=el.querySelector('canvas.ink');if(!c){c=document.createElement('canvas');c.className='ink';c.setAttribute('aria-hidden','true');el.querySelector('.av')?.after(c);wire(c)}return c}
  function sendAll(m){const s=JSON.stringify(m);P.forEach(p=>{try{if(p.dc.readyState==='open')p.dc.send(s)}catch{}})}
  function flush(){ST.qt=0;if(!ST.cur||!ST.q.length&&!ST.cur.end)return;const s=ST.cur;sendAll({t:'ink',id:s.id,o:s.o,c:s.c,n:s.n,p:ST.q.map(([x,y])=>[+x.toFixed(4),+y.toFixed(4)]),e:s.end?1:0});ST.q=[];if(s.end)ST.cur=null}
  function wire(c){
    c.addEventListener('pointerdown',e=>{const el=c.closest('.tile');if(!el||ST.on!==el.dataset.k||e.button!==0)return;e.preventDefault();try{c.setPointerCapture(e.pointerId)}catch{}
      const s={id:Math.random().toString(36).slice(2,10),o:owner(ST.on),c:colOf(me),n:C.name||'',pts:[norm(el,e)],end:false,t:0};ST.S.set(s.id,s);ST.cur=s;ST.q=[s.pts[0]];loop()});
    c.addEventListener('pointermove',e=>{const s=ST.cur;if(!s||s.end)return;const el=c.closest('.tile'),pt=norm(el,e),l=s.pts.at(-1);if(Math.hypot((pt[0]-l[0])*box(el).w,(pt[1]-l[1])*box(el).h)<2)return;
      s.pts.push(pt);ST.q.push(pt);if(!ST.qt)ST.qt=setTimeout(flush,40);loop()});
    const up=()=>{const s=ST.cur;if(!s||s.end)return;s.end=true;s.t=performance.now();clearTimeout(ST.qt);flush();loop()};
    c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);c.addEventListener('lostpointercapture',up)}
  function recv(p,m){if(typeof m.id!=='string'||!Array.isArray(m.p))return;let s=ST.S.get(m.id);
    if(!s){s={id:m.id,o:String(m.o||''),c:COL.includes(m.c)?m.c:COL[0],n:String(m.n||p.name||'').slice(0,40),pts:[],end:false,t:0};ST.S.set(m.id,s)}
    for(const q of m.p.slice(0,400))if(Array.isArray(q)&&isFinite(q[0])&&isFinite(q[1]))s.pts.push([+q[0],+q[1]]);
    if(m.e){s.end=true;s.t=performance.now()}
    if(s.o===me){const t=TL.get('me:s');t?.el.classList.add('inked');clearTimeout(ST.ik);ST.ik=setTimeout(()=>TL.get('me:s')?.el.classList.remove('inked'),5000);
      if(Date.now()-ST.note>30e3){ST.note=Date.now();toast(`${s.n||p.name} ekranının üstüne çiziyor — çizimi küçük önizlemende görürsün`)}}
    loop()}
  const FADE=2500,OUT=700;
  function draw(){ST.raf=0;const now=performance.now(),by=new Map();
    ST.S.forEach((s,id)=>{if(s.end&&now-s.t>FADE+OUT){ST.S.delete(id);return}const k=tileOf(s.o);(by.get(k)||by.set(k,[]).get(k)).push(s)});
    TL.forEach((t,k)=>{const c=t.el.querySelector('canvas.ink');if(!c)return;const list=by.get(k)||[];const dpr=Math.min(2,devicePixelRatio||1),r=t.el.getBoundingClientRect();
      const W=Math.round(r.width*dpr),H=Math.round(r.height*dpr);if(c.width!==W||c.height!==H){c.width=W;c.height=H}const g=c.getContext('2d');g.clearRect(0,0,W,H);if(!list.length)return;
      const b=box(t.el),ox=(b.x-r.left)*dpr,oy=(b.y-r.top)*dpr,bw=b.w*dpr,bh=b.h*dpr,lw=Math.max(2.5,Math.min(6,bw/320))*dpr;
      g.lineCap=g.lineJoin='round';
      for(const s of list){const a=s.end?Math.max(0,Math.min(1,1-(now-s.t-FADE)/OUT)):1;if(a<=0||!s.pts.length)continue;g.globalAlpha=a;
        g.strokeStyle=s.c;g.lineWidth=lw;g.shadowColor='rgba(0,0,0,.45)';g.shadowBlur=4*dpr;g.beginPath();
        s.pts.forEach(([x,y],i)=>{const X=ox+x*bw,Y=oy+y*bh;i?g.lineTo(X,Y):g.moveTo(X,Y)});if(s.pts.length===1)g.lineTo(ox+s.pts[0][0]*bw+.1,oy+s.pts[0][1]*bh);g.stroke();
        if(s.n&&!s.end&&s.id!==ST.cur?.id){const [x,y]=s.pts.at(-1);g.shadowBlur=0;g.font=`600 ${12*dpr}px Geist,system-ui,sans-serif`;
          const tw=g.measureText(s.n).width+12*dpr,X=Math.min(ox+x*bw+10*dpr,ox+bw-tw),Y=Math.max(oy+y*bh-26*dpr,oy);g.fillStyle=s.c;g.beginPath();g.roundRect(X,Y,tw,20*dpr,6*dpr);g.fill();g.fillStyle='#fff';g.fillText(s.n,X+6*dpr,Y+14*dpr)}}
      g.globalAlpha=1});
    if(ST.S.size)ST.raf=requestAnimationFrame(draw)}
  const loop=()=>{if(!ST.raf)ST.raf=requestAnimationFrame(draw)};
  function toggle(k,on=ST.on!==k){if(on&&RC.taking())RC.stopTake(true);ST.on=on?k:'';paint();if(on)toast('Çizim açık — ekranın üstüne çiz, herkes görür. Bitirmek için Esc ya da kalem.')}
  /* kutucuklar yeniden çizilince: kanvas + düğme durumu */
  function paint(){TL.forEach((t,k)=>{const scr=/:s$/.test(k);if(scr)cv(t.el);t.el.classList.toggle('pen',ST.on===k);
      const b=t.el.querySelector('[data-a=ink]');if(b){b.setAttribute('aria-pressed',ST.on===k);b.dataset.tip=ST.on===k?'Çizimi bitir (Esc)':'Ekranın üstüne çiz'}});
    if(ST.on&&!TL.has(ST.on))ST.on='';loop();if(typeof Pen!=='undefined')Pen.paint()}
  addEventListener('keydown',e=>{if(e.key==='Escape'&&ST.on&&!RC.taking()){ST.on='';paint()}});
  return{recv,paint,toggle,box,norm,get on(){return ST.on},sendAll}})();

/* ── Bilgisayar yardımcısı: Toplantı'nın Windows uygulamasındaysak (Toplanti.exe, tools/toplanti-exe) window.tpNative köprüsü,
   değilse Jarvis (ws://127.0.0.1:8765). İkisi aynı dili konuşur (hello/auth/ready, game, draw/drawst, rc) → aşağıdaki kod ikisini de
   WebSocket gibi kullanır (NSock). Uygulama oyunu kendisi bulur, uzaktan kontrol ve uygulama dışında çizim Jarvis'siz çalışır. ── */
const NATIVE=typeof window.tpNative==='function';
function NSock(){this.readyState=1;this.onmessage=this.onclose=this.onerror=null;NSock.all.add(this);setTimeout(()=>this._go({t:'hello'}),0)}
NSock.all=new Set();
NSock.prototype._go=function(m){if(this.readyState!==1)return;if(m.t==='rc')this._rc=m.e==='start'?1:m.e==='stop'?0:this._rc;
  Promise.resolve(window.tpNative(JSON.stringify(m))).then(a=>{if(this.readyState===1)(a||[]).forEach(x=>this.onmessage?.({data:JSON.stringify(x)}))}).catch(()=>{})};
NSock.prototype.send=function(s){let m;try{m=JSON.parse(s)}catch{return}this._go(m)};
NSock.prototype.close=function(){if(this.readyState===3)return;if(this._rc)this._go({t:'rc',e:'stop'});this.readyState=3;NSock.all.delete(this);this.onclose?.({})};
window.__tpNativeEv=m=>NSock.all.forEach(s=>s.onmessage?.({data:JSON.stringify(m)}));
if(NATIVE)addEventListener('pagehide',()=>{try{window.tpNative('{"t":"rc","e":"stop"}');window.tpNative('{"t":"aud","on":false}')}catch{}});
const jvSock=()=>NATIVE?new NSock():new WebSocket('ws://127.0.0.1:8765');
const EXE_URL='../../download/Toplanti.exe';
function getExe(){/* indirme penceresi: tarayıcı dosyayı tutarsa ne yapılacağı orada yazar */if(typeof instSheet==='function'){instSheet();const x=document.querySelector('.in-sh [data-in=exe]');if(x){x.click();return}}
  const a=document.createElement('a');a.href=EXE_URL;a.download='Toplanti.exe';document.body.append(a);a.click();a.remove();
  toast('Windows uygulaması iniyor — çift tıkla, kendini kurar. Windows sorarsa: Ek bilgi → Yine de çalıştır.')}

const RC=(()=>{
  const NEEDV='2026.12.06a';
  const ST={give:null,take:null,pend:'',jv:null,ask:null,mv:0,mq:null};
  const send=(p,m)=>{try{if(p.dc.readyState==='open')p.dc.send(JSON.stringify(m))}catch{}};
  /* Jarvis'e bağlan (paylaşan tarafta) → {ws} ya da hata metni */
  function jarvis(){return new Promise(res=>{let ws,done=false;const fin=v=>{if(done)return;done=true;clearTimeout(t);if(typeof v==='string')try{ws?.close()}catch{}res(v)};
    const t=setTimeout(()=>fin('Bilgisayarında Jarvis açık değil'),3000);
    try{ws=jvSock()}catch{fin('Bilgisayarında Jarvis açık değil');return}
    ws.onerror=()=>fin('Bilgisayarında Jarvis açık değil');
    ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}
      if(m.t==='hello'){if(String(m.v||'')<NEEDV){fin('Jarvis eski sürüm — Jarvis penceresini kapatıp aç, kendini güncellesin');return}if(m.os&&m.os!=='windows'&&m.os!=='Windows'){fin('Uzaktan kontrol şimdilik sadece Windows\'ta');return}
        ws.send(JSON.stringify({t:'auth',token:lsg('jarvis:token','')}))}
      else if(m.t==='need_pair')fin('Jarvis bu tarayıcıyla eşleşmemiş — Jarvis uygulamasını bir kez açıp eşleştir');
      else if(m.t==='ready')fin({ws});
      else if(m.t==='rc'&&ST.give?.ws===ws&&m.ok===false){toast('Kontrol durdu: '+(m.why||'Jarvis izin vermedi'));stopGive(true)}};
    ws.onclose=()=>{if(!done)fin('Jarvis bağlantısı kapandı');else if(ST.give?.ws===ws){toast('Jarvis bağlantısı koptu — kontrol durdu');stopGive(true)}}})}
  /* ── isteyen taraf ── */
  function ask(k){const pid=k.slice(0,-2),p=P.get(pid);if(!p)return;if(ST.take?.pid===pid){stopTake(true);return}
    if(ST.pend===pid){toast('İstek zaten gönderildi — onaylamasını bekle');return}ST.pend=pid;send(p,{t:'rcq'});toast(`${p.name} adlı kişiden kontrol izni istendi — onaylarsa farenle ve klavyenle kullanabilirsin`);
    clearTimeout(ST.pt);ST.pt=setTimeout(()=>{if(ST.pend===pid){ST.pend='';toast(`${p.name} kontrol isteğine cevap vermedi`)}},35e3)}
  function startTake(p){const k=p.id+':s';Ink.toggle(k,false);ST.take={pid:p.id,k};C.pin=k;C.grid=false;paintStage();
    bar(`<b>${esc(p.name)}</b> adlı kişinin ekranını kontrol ediyorsun`,'Bırak',()=>stopTake(true));toast('Kontrol sende — tıklamaların ve yazdıkların onun bilgisayarına gider.')}
  function stopTake(notify){const t=ST.take;if(!t)return;ST.take=null;const p=P.get(t.pid);if(notify&&p)send(p,{t:'rcx'});TL.get(t.k)?.el.classList.remove('rc-on');barOff();paintBtns()}
  const ev=d=>{const p=ST.take&&P.get(ST.take.pid);if(p)send(p,{t:'rce',d})};
  const inV=(el,e)=>{const [x,y]=Ink.norm(el,e);return x>=0&&x<=1&&y>=0&&y<=1?[x,y]:null};
  const onTile=e=>{const el=e.target.closest?.('.tile');return ST.take&&el&&el.dataset.k===ST.take.k&&!e.target.closest('button')?el:null};
  document.addEventListener('pointermove',e=>{const el=onTile(e);if(!el)return;const q=inV(el,e);if(!q)return;ST.mq=q;if(!ST.mv)ST.mv=requestAnimationFrame(()=>{ST.mv=0;if(ST.mq)ev({e:'mv',x:+ST.mq[0].toFixed(4),y:+ST.mq[1].toFixed(4)});ST.mq=null})},{passive:true});
  document.addEventListener('pointerdown',e=>{const el=onTile(e);if(!el)return;const q=inV(el,e);if(!q)return;e.preventDefault();try{el.setPointerCapture(e.pointerId)}catch{}ev({e:'dn',b:e.button,x:+q[0].toFixed(4),y:+q[1].toFixed(4)})});
  document.addEventListener('pointerup',e=>{const el=onTile(e);if(!el)return;const q=inV(el,e)||ST.mq||[.5,.5];ev({e:'up',b:e.button,x:+q[0].toFixed(4),y:+q[1].toFixed(4)})});
  document.addEventListener('contextmenu',e=>{if(onTile(e))e.preventDefault()});
  document.addEventListener('wheel',e=>{const el=onTile(e);if(!el)return;e.preventDefault();ev({e:'wh',dy:Math.round(e.deltaY*(e.deltaMode===1?40:1))})},{passive:false});
  /* klavye: kendi yazı alanlarımız (sohbet, ayarlar) hariç her tuş karşıya gider */
  const typing=e=>e.target.closest?.('input,textarea,[contenteditable=true],select');
  addEventListener('keydown',e=>{if(!ST.take||typing(e))return;e.preventDefault();e.stopImmediatePropagation();
    if(e.key.length===1&&!e.ctrlKey&&!e.altKey&&!e.metaKey)ev({e:'tx',text:e.key});else if(e.key!=='Dead'&&e.key!=='Unidentified')ev({e:'kd',k:e.key})},true);
  addEventListener('keyup',e=>{if(!ST.take||typing(e))return;if(e.key.length===1&&!e.ctrlKey&&!e.altKey&&!e.metaKey)return;e.preventDefault();ev({e:'ku',k:e.key})},true);
  /* ── paylaşan taraf ── */
  async function consent(p){if(ST.ask){send(p,{t:'rca',ok:0,why:'Başka bir istek bekliyor'});return}
    const j=await jarvis(),ok=typeof j!=='string';
    const bg=document.createElement('div');bg.className='rc-bg';bg.setAttribute('role','alertdialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-labelledby','rcT');
    bg.innerHTML=`<div class="rc-d"><div class="rc-ic">${ic('share')}</div><b id="rcT">${esc(p.name)} ekranını kontrol etmek istiyor</b>
      ${ok?`<p>İzin verirsen <b>faren ve klavyen</b> onun elinde olur: dosyalarını açabilir, yazabilir, tıklayabilir. Sadece güvendiğin kişiye ver.</p>
        <ul><li>Fareni oynatınca kontrol hemen sende kalır.</li><li>Üstteki şeritten istediğin an <b>Durdur</b>.</li><li>Ekran paylaşımı bitince kontrol de biter.</li></ul>`
      :`<p>Tarayıcılar güvenlik gereği fareni ve klavyeni başka birine veremez — bu, tarayıcıda hiçbir uygulamanın yapamadığı tek şey. Bunun yerine ekranının üstüne <b>birlikte çizebilirsiniz</b>: ${esc(p.name)} paylaşılan ekranın köşesindeki kaleme basıp göstermek istediği yeri işaretleyebilir.</p><p class="rc-w">İstersen Windows uygulamasıyla kontrol de verilebilir (isteğe bağlı).</p>`}
      <div class="rc-b"><button class="btn ${ok?'sec':'pri'}" data-rc="no">${ok?'Reddet':'Tamam'}</button>${ok?`<button class="btn pri dan" data-rc="yes">İzin ver</button>`:`<button class="btn sec" data-rc="jv">Windows uygulaması</button>`}</div><small class="rc-t" aria-live="off"></small></div>`;
    document.body.append(bg);if(!RM())bg.querySelector('.rc-d').animate([{opacity:0,scale:.94},{opacity:1,scale:1}],{duration:260,easing:'cubic-bezier(.2,1.1,.3,1)'});
    const t0=Date.now(),tick=setInterval(()=>{const s=30-Math.floor((Date.now()-t0)/1000);const e=bg.querySelector('.rc-t');if(e)e.textContent=`${Math.max(0,s)} sn içinde cevap vermezsen reddedilir`;if(s<=0)close(false)},500);
    ST.ask={p,bg};
    const close=yes=>{clearInterval(tick);ST.ask=null;bg.remove();removeEventListener('keydown',key,true);
      if(!yes){if(ok)try{j.ws.close()}catch{}send(p,{t:'rca',ok:0,why:ok?'':j});return}
      give(p,j.ws)};
    const key=e=>{if(e.key==='Escape'){e.stopImmediatePropagation();close(false)}};addEventListener('keydown',key,true);
    bg.addEventListener('click',e=>{const b=e.target.closest('[data-rc]');if(!b)return;if(b.dataset.rc==='jv'){getExe();close(false);return}close(b.dataset.rc==='yes')});
    setTimeout(()=>bg.querySelector('[data-rc=no]')?.focus(),60)}
  function give(p,ws){if(!L.scr||!P.has(p.id)){try{ws.close()}catch{}send(p,{t:'rca',ok:0,why:'Ekran paylaşımı bitti'});return}
    const s=Onde.ham().getSettings();ST.give={pid:p.id,ws};ws.send(JSON.stringify({t:'rc',e:'start',w:s.width|0,h:s.height|0,n:String(p.name||'').slice(0,40)}));
    send(p,{t:'rca',ok:1});bar(`<b>${esc(p.name)}</b> ekranını kontrol ediyor · fareni oynatınca kontrol sende`,'Durdur',()=>stopGive(true),true)}
  function stopGive(notify){const g=ST.give;if(!g)return;ST.give=null;try{g.ws.send(JSON.stringify({t:'rc',e:'stop'}))}catch{}setTimeout(()=>{try{g.ws.close()}catch{}},200);
    const p=P.get(g.pid);if(notify&&p)send(p,{t:'rcx'});barOff();toast('Kontrol sende — uzaktan kontrol kapandı')}
  function recv(p,m){
    if(m.t==='rcq'){if(!L.scr){send(p,{t:'rca',ok:0,why:'Şu an ekran paylaşmıyor'});return}
      if(ST.give){send(p,{t:'rca',ok:0,why:'Başka biri kontrol ediyor'});return}
      const ds=Onde.ham().getSettings().displaySurface;if(ds&&ds!=='monitor'){send(p,{t:'rca',ok:0,why:'Kontrol için ekranın tamamını paylaşması gerekiyor'});
        toast(`${p.name} ekranını kontrol etmek istedi — bunun için paylaşırken “Tüm ekran”ı seçmen gerekiyor`);return}
      consent(p)}
    else if(m.t==='rca'){if(ST.pend!==p.id)return;ST.pend='';clearTimeout(ST.pt);if(m.ok)startTake(p);else toast(`${p.name} kontrol vermedi${m.why?' — '+String(m.why).slice(0,120):''}`)}
    else if(m.t==='rce'){if(ST.give?.pid!==p.id||!m.d||typeof m.d!=='object')return;const d=m.d,e=String(d.e||'');if(!/^(mv|dn|up|wh|kd|ku|tx)$/.test(e))return;
      try{ST.give.ws.send(JSON.stringify({t:'rc',e,x:+d.x||0,y:+d.y||0,b:d.b|0,dy:+d.dy||0,k:String(d.k||'').slice(0,24),text:String(d.text||'').slice(0,8)}))}catch{}}
    else if(m.t==='rcx'){if(ST.give?.pid===p.id)stopGive(false);if(ST.take?.pid===p.id){stopTake(false);toast(`${p.name} kontrolü geri aldı`)}}}
  /* kişi ayrıldı / paylaşım bitti / görüşme bitti */
  function drop(id){if(ST.give?.pid===id)stopGive(false);if(ST.take?.pid===id)stopTake(false);if(ST.pend===id)ST.pend='';if(ST.ask?.p.id===id){ST.ask.bg.remove();ST.ask=null}}
  function shareEnded(){if(ST.give)stopGive(true)}
  function peerShareEnded(id){if(ST.take?.pid===id){stopTake(false);toast('Ekran paylaşımı bitti — kontrol de bitti')}}
  function end(){if(ST.give)stopGive(true);if(ST.take)stopTake(true);if(ST.ask){ST.ask.bg.remove();ST.ask=null}barOff()}
  /* üst şerit: kontrol sürerken her an görünür */
  function bar(html,lbl,fn,warn){barOff();const b=document.createElement('div');b.className='rcb'+(warn?' warn':'');b.setAttribute('role','status');
    b.innerHTML=`<i class="rcb-d" aria-hidden="true"></i><span>${html}</span><button class="btn">${esc(lbl)}</button>`;b.querySelector('button').onclick=fn;document.body.append(b);
    if(!RM())b.animate([{opacity:0,translate:'-50% -12px'},{opacity:1,translate:'-50% 0'}],{duration:280,easing:'cubic-bezier(.2,1.1,.3,1)'})}
  function barOff(){document.querySelectorAll('.rcb').forEach(e=>e.remove())}
  function paintBtns(){TL.forEach((t,k)=>{t.el.classList.toggle('rc-on',ST.take?.k===k);const b=t.el.querySelector('[data-a=rcq]');if(b){const on=ST.take?.k===k;b.setAttribute('aria-pressed',on);b.dataset.tip=on?'Kontrolü bırak':'Kontrol iste';b.setAttribute('aria-label',b.dataset.tip)}})}
  return{ask,recv,drop,end,shareEnded,peerShareEnded,paint:paintBtns,taking:()=>!!ST.take,stopTake,get giving(){return!!ST.give}}})();

/* ── Ekrana çiz (masaüstü): Jarvis çekirdeğindeki ScreenInk'i açıp kapatır. Uygulamadan çıkınca da çalışır —
   Windows'ta ekranın üstünde saydam katman; ekran paylaşırken karşı taraf da görür. Kısayol Ctrl+Alt+D Jarvis'in kendisinde
   (tarayıcı kapalıyken de). Toplantı sadece aç/kapat ve ayar gönderir; çizim hiçbir yere gönderilmez. ── */
const Pen=(()=>{
  const NEEDV='2026.12.06b',COLS=['#FF4D4F','#FFC53D','#4ADE80','#5B9DFF','#FFFFFF','#16161A'],CN=['Kırmızı','Sarı','Yeşil','Mavi','Beyaz','Siyah'];
  const ST={ws:null,on:false,info:null,why:'',conn:null,tried:0};
  function connect(){if(ST.ws&&ST.ws.readyState===1)return Promise.resolve(ST.ws);if(ST.conn)return ST.conn;ST.tried=Date.now();
    ST.conn=new Promise(res=>{let ws,done=false;const fin=v=>{if(done)return;done=true;clearTimeout(t);ST.conn=null;
        if(typeof v==='string'){ST.why=v;try{ws?.close()}catch{}res(null)}else{ST.ws=ws;ST.why='';res(ws)}paint()};
      const t=setTimeout(()=>fin('Bilgisayarında Jarvis açık değil'),3000);
      try{ws=jvSock()}catch{fin('Bilgisayarında Jarvis açık değil');return}
      ws.onerror=()=>fin('Bilgisayarında Jarvis açık değil');
      ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}
        if(m.t==='hello'){ST.v=String(m.v||'');if(String(m.v||'')<NEEDV){fin('Jarvis eski sürüm — Jarvis penceresini kapatıp aç, kendini güncellesin');return}
          if(m.os&&!/^windows$/i.test(m.os)){fin('Ekrana çizim şimdilik sadece Windows\'ta');return}ws.send(JSON.stringify({t:'auth',token:lsg('jarvis:token','')}))}
        else if(m.t==='need_pair')fin('Jarvis bu tarayıcıyla eşleşmemiş — Jarvis uygulamasını bir kez açıp eşleştir');
        else if(m.t==='ready'){fin(ws);ws.send(JSON.stringify({t:'draw',q:1}))}
        else if(m.t==='game'){try{Pen.onGame?.(String(m.name||''))}catch{}}
        else if(m.t==='drawst'){if(m.none){ST.why=m.why||'';ST.on=false;ST.info=null}else{ST.info=m;ST.on=!!m.on}paint()}};
      ws.onclose=()=>{if(!done)fin('Jarvis bağlantısı kapandı');if(ST.ws===ws){ST.ws=null;ST.on=false;ST.info=null;paint()}}});
    return ST.conn}
  /* JARVIS'SİZ ÇİZİM (varsayılan): görüşmede paylaşılan bir ekran varsa uygulamanın kendi kalemi (Ink) açılır — kendi paylaşımınsa o kutucuk büyür,
     çizgiler herkesin ekranında paylaşılan görüntünün üstünde görünür. Jarvis yalnızca uygulamanın DIŞINDA, gerçek ekranın üstüne çizmek için (isteğe bağlı). */
  const inkKey=()=>{if(TL.has('me:s'))return'me:s';const f=focusKeys().find(k=>/:s$/.test(k));return f||[...TL.keys()].find(k=>/:s$/.test(k))||''};
  async function toggle(on){
    if(C.in){const k=inkKey();
      if(k){const want=on==null?Ink.on!==k:!!on;Ink.toggle(k,want);
        if(want&&k==='me:s'&&C.pin!=='me:s'){ST.pin0=C.pin||'';C.pin='me:s';paintAll()}
        paint();return}
      if(!ST.ws){toast('Çizmek için önce ekranını paylaş — çizdiklerini herkes paylaştığın ekranın üstünde görür','Paylaş',()=>$('[data-a=share]')?.click());return}}
    const ws=ST.ws?.readyState===1?ST.ws:Date.now()-ST.tried>4000?await connect():null;
    if(!ws){toast(C.in?'Çizmek için önce ekranını paylaş':'Görüşmede ekranını paylaşınca, paylaştığın ekranın üstüne çizebilirsin');return}
    if(ST.info===null&&ST.why){toast(ST.why);return}
    ws.send(JSON.stringify(on==null?{t:'draw'}:{t:'draw',on:!!on}))}
  function set(k,v){if(ST.ws?.readyState===1)ST.ws.send(JSON.stringify({t:'draw',set:{[k]:v}}))}
  function paint(){const on=ST.on||!!Ink.on;
    if(ST.pin0!=null&&Ink.on!=='me:s'){if(C.pin==='me:s'){C.pin=ST.pin0;ST.pin0=null;paintAll()}else ST.pin0=null}
    $$('[data-a=pen]').forEach(b=>{if(b.closest('.pz'))return;b.setAttribute('aria-pressed',String(on));if(b.closest('.schip'))b.textContent=on?'Çiziliyor':'Çiz'});
    const b=$('#shb .pz');if(b)settings(b.parentNode)}
  /* Ayarlar → Ekrana çiz */
  function settings(b){const i=ST.info,ok=!!(ST.ws&&i);if(!ST.ws&&!ST.conn&&Date.now()-ST.tried>4000)connect();
    const hk=i?.hk||'Ctrl+Alt+D';
    b.innerHTML=`<div class="pz">${ok?`<div class="opt"><div><b>Ekrana çizim</b><small>${ST.on?'Açık — ekranın üstünde araç çubuğu var.':'Kapalı'} Her yerden <b>${esc(hk)}</b> ile aç/kapat.</small></div><button class="sw" role="switch" data-pz="jv" aria-checked="${ST.on}" aria-label="Ekrana çizimi aç/kapat"></button></div>
      <div class="opt"><div><b>Çizimler kendiliğinden solsun</b><small>Lazer kalem gibi: her çizgi 3 saniye sonra kaybolur.</small></div><button class="sw" role="switch" data-pz="fade" aria-checked="${!!i.fade}" aria-label="Çizimler kendiliğinden solsun"></button></div>
      <span class="lb">Kalem rengi</span><div class="pz-c" role="radiogroup" aria-label="Kalem rengi">${COLS.map((c,k)=>`<button role="radio" data-pz="col" data-v="${c}" aria-checked="${i.col===c}" aria-label="${CN[k]}" data-tip="${CN[k]} (${k+1})" style="--c:${c}"></button>`).join('')}</div>`
     :`<div class="pz-e"><b>Tarayıcıda çizim görüşmede çalışır</b><p>Ekranını paylaşırken şeritteki <b>Çiz</b>'e bas, paylaştığın ekranın üstüne çiz — herkes görür. Hiçbir şey indirmen gerekmez.</p>
      <p class="note">Görüşme dışında masaüstünün her yerine çizmek tarayıcıda mümkün değil; istersen <button type="button" class="lnk" data-pz="exe">Windows uygulamasıyla</button> o da olur.${(()=>{try{return localStorage.getItem('jarvis:token')}catch{}})()?' <button type="button" class="lnk" data-pz="retry">Jarvis\'e yeniden bağlan</button>':''}</p></div>`}
      <p class="note"${ok?'':' hidden'}><b>Görüşmede de:</b> görüşmede ekranını paylaşırken şeritteki <b>Çiz</b>'e ya da paylaşılan ekranın köşesindeki kaleme bas, fareyle üstüne çiz — herkes çizgiyi paylaşılan ekranın üstünde görür, 2,5 sn sonra solar. Esc ile bitir. Başkasının paylaştığı ekranın üstüne de çizebilirsin.</p>
      <p class="note"${ok?'':' hidden'}>${NATIVE?'Uygulama dışında':'Jarvis ile (uygulama dışında)'}: sürükleyerek çiz · <b>1–6</b> renk${NATIVE?'':' · <b>P</b> kalem, <b>A</b> ok, <b>R</b> kutu, <b>E</b> silgi'} · sağ tık ya da Ctrl+Z geri al · <b>C</b> temizle${NATIVE?' · <b>F</b> solsun':''} · <b>M</b> fare modu (tıklamalar alttaki uygulamaya geçer, çizimler kalır) · <b>Esc</b> kapat. Ekranını paylaşırken çizdiklerini karşı taraf da görür; çizimler hiçbir yere kaydedilmez.</p></div>`}
  document.addEventListener('click',e=>{const b=e.target.closest('[data-pz]');if(!b)return;const k=b.dataset.pz;
    if(k==='jv'){if(ST.ws?.readyState===1)ST.ws.send(JSON.stringify({t:'draw'}))}else if(k==='exe')getExe();else if(k==='retry'){ST.tried=0;ST.why='';connect();paint()}else if(k==='fade')set('fade',!ST.info?.fade);else if(k==='col')set('col',b.dataset.v)});
  return{toggle,settings,connect,paint,get on(){return ST.on},get ver(){return ST.v||''},get ws(){return ST.ws?.readyState===1?ST.ws:null},onGame:null}})();
