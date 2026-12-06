/* Toplantı — toplantı kaydı. SADECE bu bilgisayara kaydedilir: hiçbir sunucuya, buluta, karşı tarafa gitmez.
   Görüntü: herkesin kutucuğu (ekran paylaşımı varsa büyük + kenarda kişiler) bir tuvale çizilir (1080p ya da 720p, 30 kare/sn).
     Çizim zamanlayıcısı Worker'da: sekme arka plandayken de kare kaçmaz (rAF/setTimeout arka planda durur/yavaşlar).
   Ses: senin işlenmiş mikrofonun (L.proc) + herkesin sesi + paylaşılan ekran sesi tek AudioContext'te karışır.
   Dosya: Chrome/Edge'de seçtiğin klasöre (File System Access; tutamak IndexedDB 'toplanti' → kv.recDir) her saniye doğrudan yazılır;
     klasör seçilemeyen tarayıcıda kayıt bitince indirilir. Biçim MP4 (destekliyse) yoksa WebM.
   Kayıt başlayınca katılımcılara "kaydediliyor" gösterilir (durum mesajında rec). Ayar `toplanti:rec` {q 720|1080}.
   Ana betiğin global'lerini (L, P, C, TL, tiles, focusKey, fit, hue, initials, toast, lsg, lss, ic, esc, bcast, ensureCtx, People) ÇALIŞIRKEN kullanır. */
const Rec=(()=>{
  const R={on:false,busy:false,mr:null,ws:null,fh:null,chunks:null,name:'',t0:0,cv:null,cx:null,vt:null,wk:null,dest:null,srcs:new Map(),q:Promise.resolve(),mime:'',bytes:0,dir:null,img:new Map()};
  const cfg=()=>Object.assign({q:1080},lsg('toplanti:rec',{}));
  /* klasör tutamağı IndexedDB'de (localStorage tutamak saklayamaz) */
  const idb=()=>new Promise((res,rej)=>{const r=indexedDB.open('toplanti',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
  async function kv(k,v){const d=await idb();return new Promise((res,rej)=>{const t=d.transaction('kv',v===undefined?'readonly':'readwrite'),s=t.objectStore('kv');
    const r=v===undefined?s.get(k):v===null?s.delete(k):s.put(v,k);t.oncomplete=()=>{d.close();res(r.result)};t.onerror=()=>{d.close();rej(t.error)}})}
  const canDir=()=>typeof showDirectoryPicker==='function';
  async function dirGet(){if(R.dir)return R.dir;try{return R.dir=await kv('recDir')||null}catch{return null}}
  async function pickDir(){const h=await showDirectoryPicker({id:'toplanti-kayit',mode:'readwrite',startIn:'videos'});await kv('recDir',h).catch(()=>{});R.dir=h;return h}
  async function perm(h,ask){try{let p=await h.queryPermission({mode:'readwrite'});if(p!=='granted'&&ask)p=await h.requestPermission({mode:'readwrite'});return p==='granted'}catch{return false}}
  const MIMES=[['video/mp4;codecs=avc1.640028,mp4a.40.2','mp4'],['video/mp4;codecs=avc1,mp4a.40.2','mp4'],['video/mp4','mp4'],['video/webm;codecs=vp9,opus','webm'],['video/webm;codecs=vp8,opus','webm'],['video/webm','webm']];
  const mime=()=>MIMES.find(([m])=>window.MediaRecorder?.isTypeSupported?.(m))||null;
  const can=()=>!!(window.MediaRecorder&&HTMLCanvasElement.prototype.captureStream&&mime());
  const fname=ext=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return`Toplantı ${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}.${p(d.getMinutes())}.${p(d.getSeconds())}.${ext}`};
  const mmss=ms=>{const s=Math.floor(ms/1000),h=Math.floor(s/3600);return(h?h+':':'')+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
  const size=b=>b>=1e9?(b/1e9).toFixed(1)+' GB':b>=1e6?Math.round(b/1e6)+' MB':Math.max(1,Math.round(b/1e3))+' KB';
  /* arka planda da çalışan kare saati */
  const wk=()=>R.wk||(R.wk=Object.assign(new Worker(URL.createObjectURL(new Blob(['let t=0;onmessage=e=>{clearInterval(t);if(e.data)t=setInterval(()=>postMessage(0),e.data)}'],{type:'text/javascript'}))),{onmessage:()=>draw()}));

  async function start(){if(R.on||R.busy)return;if(!C.in){toast('Kayıt toplantı sırasında alınır.');return}
    const mm=mime();if(!can()){toast('Bu tarayıcı kayıt alamıyor. Chrome ya da Edge ile dene.');return}
    R.busy=true;paint();
    try{let ws=null,fh=null,name=fname(mm[1]);
      if(canDir()){let h=await dirGet();
        if(!h){try{h=await pickDir()}catch(e){R.busy=false;paint();if(e.name!=='AbortError')toast('Klasör seçilemedi: '+e.message);return}}
        if(h&&!(await perm(h,true))){h=null;toast('Klasöre yazma izni verilmedi — kayıt bitince indirilecek.')}
        if(h){fh=await h.getFileHandle(name,{create:true});ws=await fh.createWritable()}}
      const [W,H,BR]=cfg().q==720?[1280,720,3.5e6]:[1920,1080,6e6];
      const cv=document.createElement('canvas');cv.width=W;cv.height=H;const cx=cv.getContext('2d',{alpha:false});
      const vt=cv.captureStream(0).getVideoTracks()[0];
      const ctx=ensureCtx(),dest=ctx.createMediaStreamDestination();dest.channelCount=2;
      Object.assign(R,{cv,cx,vt,dest,srcs:new Map()});mix();
      const mr=new MediaRecorder(new MediaStream([vt,...dest.stream.getAudioTracks()]),{mimeType:mm[0],videoBitsPerSecond:BR,audioBitsPerSecond:160000});
      Object.assign(R,{on:true,busy:false,mr,ws,fh,name,t0:Date.now(),chunks:ws?null:[],bytes:0,q:Promise.resolve(),mime:mm[0]});
      mr.ondataavailable=e=>{if(!e.data.size)return;R.bytes+=e.data.size;if(R.ws){const w=R.ws,d=e.data;R.q=R.q.then(()=>w.write(d)).catch(er=>{console.warn('kayıt yazılamadı',er);if(!R.werr){R.werr=1;toast('Kayıt diske yazılamıyor (disk dolu olabilir).')}})}else R.chunks?.push(e.data)};
      mr.onerror=e=>{console.warn('kayıt',e);toast('Kayıt durdu: '+(e.error?.message||'bir hata oldu'));stop()};
      draw();mr.start(1000);wk().postMessage(1000/30);R.werr=0;
      bcast();paint();toast(ws?`Kayıt başladı · “${R.dir.name}” klasörüne kaydediliyor`:'Kayıt başladı · bitince bilgisayarına indirilecek')}
    catch(e){console.warn('kayıt',e);R.busy=false;R.on=false;try{R.ws?.abort?.()}catch{}R.ws=null;toast('Kayıt başlatılamadı: '+(e.message||e));paint()}}
  async function stop(){if(!R.on)return;R.on=false;R.busy=true;wk().postMessage(0);paint();bcast();
    const mr=R.mr;await new Promise(res=>{if(mr.state==='inactive')return res();mr.addEventListener('stop',res,{once:true});try{mr.stop()}catch{res()}});
    await R.q;R.srcs.forEach(n=>{try{n.src.disconnect()}catch{}});R.srcs.clear();R.dest=null;try{R.vt?.stop()}catch{}
    const name=R.name,dur=mmss(Date.now()-R.t0),fh=R.fh;
    if(R.ws){try{await R.ws.close();toast(`Kayıt kaydedildi (${dur}) · ${name}`,'Oynat',()=>play(fh))}catch(e){console.warn(e);toast('Kayıt dosyası kapatılamadı: '+e.message)}}
    else if(R.chunks){const blob=new Blob(R.chunks,{type:R.mime.split(';')[0]});R.chunks=null;const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(a.href),120e3);toast(`Kayıt indirildi (${dur}) · ${name}`)}
    R.ws=R.fh=null;R.mr=null;R.busy=false;paint()}
  const toggle=()=>R.on?stop():start();
  async function play(fh){try{const f=await fh.getFile();window.open(URL.createObjectURL(f),'_blank')}catch(e){toast('Açılamadı: '+e.message)}}

  /* ── ses karışımı: senin sesin + herkesin sesi + ekran sesleri (yeni gelen/çıkan kişiye göre her karede eşitlenir) ── */
  function mix(){if(!R.dest)return;const want=new Map();
    if(L.proc)want.set('me',L.proc);if(L.scr?.a)want.set('me:s',L.scr.a);
    P.forEach(p=>p.streams.forEach(s=>s.getAudioTracks().forEach(t=>{if(t.readyState==='live')want.set(t.id,t)})));
    for(const[k,n]of R.srcs)if(want.get(k)!==n.t){try{n.src.disconnect()}catch{}R.srcs.delete(k)}
    for(const[k,t]of want)if(!R.srcs.has(k))try{const src=L.ctx.createMediaStreamSource(new MediaStream([t]));src.connect(R.dest);R.srcs.set(k,{src,t})}catch(e){console.warn('kayıt sesi',e)}}

  /* ── çizim ── */
  function rr(x,X,Y,w,h,r){x.beginPath();x.roundRect?x.roundRect(X,Y,w,h,r):x.rect(X,Y,w,h)}
  function photo(u){const src=u&&typeof People!=='undefined'?People.ph(u):'';if(!src)return null;let i=R.img.get(src);if(!i){i=new Image();i.crossOrigin='anonymous';i.referrerPolicy='no-referrer';i.src=src;R.img.set(src,i)}return i.complete&&i.naturalWidth?i:null}
  function tile(t,X,Y,w,h){const x=R.cx,rad=Math.round(Math.min(w,h)*.045);x.save();rr(x,X,Y,w,h,rad);x.clip();x.fillStyle='#16171E';x.fillRect(X,Y,w,h);
    const v=TL.get(t.k)?.v;
    if(t.s&&v&&v.readyState>=2&&v.videoWidth){const vw=v.videoWidth,vh=v.videoHeight;
      if(t.scr){const s=Math.min(w/vw,h/vh),dw=vw*s,dh=vh*s;x.fillStyle='#000';x.fillRect(X,Y,w,h);x.drawImage(v,X+(w-dw)/2,Y+(h-dh)/2,dw,dh)}
      else{const s=Math.max(w/vw,h/vh),sw=w/s,sh=h/s;x.drawImage(v,(vw-sw)/2,(vh-sh)/2,sw,sh,X,Y,w,h)}}
    else{const r=Math.min(w,h)*.17,cxp=X+w/2,cyp=Y+h/2,uid=t.me?(typeof People!=='undefined'?People.uid:''):t.p?.st?.uid,img=photo(uid);
      x.save();x.beginPath();x.arc(cxp,cyp,r,0,Math.PI*2);x.clip();
      if(img)x.drawImage(img,cxp-r,cyp-r,r*2,r*2);else{const[cr,cg,cb]=hue(t.p?.id||'me');x.fillStyle=`rgb(${cr},${cg},${cb})`;x.fillRect(cxp-r,cyp-r,r*2,r*2);
        x.fillStyle='#0B0C10';x.font=`650 ${Math.round(r*.8)}px Geist,"Segoe UI",system-ui,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(initials(t.name),cxp,cyp+r*.04)}
      x.restore()}
    const fs=Math.max(13,Math.round(Math.min(h*.05,w*.03))),pd=Math.round(fs*.6),lbl=(t.mic?'':'🔇 ')+(t.lbl||t.name||'');
    x.font=`500 ${fs}px Geist,"Segoe UI",system-ui,sans-serif`;x.textAlign='left';x.textBaseline='middle';
    let txt=lbl;while(txt.length>3&&x.measureText(txt).width>w-pd*4)txt=txt.slice(0,-2);if(txt!==lbl)txt=txt.slice(0,-1)+'…';
    const tw=x.measureText(txt).width,th=fs+pd*1.2,ty=Y+h-th-pd;x.fillStyle='rgba(0,0,0,.55)';rr(x,X+pd,ty,tw+pd*2,th,Math.round(th*.3));x.fill();
    x.fillStyle='#F3F4F8';x.fillText(txt,X+pd*2,ty+th/2+1);
    if(!t.scr&&t.lvl&&t.lvl()>.08){x.lineWidth=Math.max(3,Math.round(w*.006));x.strokeStyle='#7AA2FF';rr(x,X+x.lineWidth/2,Y+x.lineWidth/2,w-x.lineWidth,h-x.lineWidth,rad);x.stroke()}
    x.restore()}
  function draw(){if(!R.on||!R.cx)return;const x=R.cx,W=R.cv.width,H=R.cv.height;x.fillStyle='#0B0C10';x.fillRect(0,0,W,H);mix();
    let T=[];try{T=tiles()}catch{}const F=focusKey(T),pad=Math.round(W*.0125),gap=Math.round(W*.0083);
    if(F){const big=T.find(t=>t.k===F),rest=T.filter(t=>t.k!==F).slice(0,4),sw=rest.length?Math.round(W*.19):0,th=Math.round(sw*9/16);
      if(big)tile(big,pad,pad,W-2*pad-(sw?sw+gap:0),H-2*pad);
      const top=Math.max(pad,(H-(rest.length*th+(rest.length-1)*gap))/2);rest.forEach((t,i)=>tile(t,W-pad-sw,top+i*(th+gap),sw,th))}
    else if(T.length){const n=T.length,b=fit(n,W-2*pad,H-2*pad,16/9,gap),rows=Math.ceil(n/b.c),tot=rows*b.h+(rows-1)*gap;let i=0;
      for(let r=0;r<rows;r++){const cnt=Math.min(b.c,n-r*b.c),rw=cnt*b.w+(cnt-1)*gap;for(let c=0;c<cnt;c++)tile(T[i++],(W-rw)/2+c*(b.w+gap),(H-tot)/2+r*(b.h+gap),b.w,b.h)}}
    R.vt?.requestFrame?.()}

  /* ── arayüz: dock düğmesi + üst çubuk çipi (sen) + başkası kaydediyorsa uyarı çipi ── */
  function paint(){const b=$('#dock [data-a=rec]');
    if(b){b.innerHTML=`${ic('rec')}<span class="lb">${R.on?'Kaydı durdur':'Kaydet'}</span>`;b.classList.toggle('on-rec',R.on);b.setAttribute('aria-pressed',String(R.on));b.setAttribute('aria-label',R.on?'Kaydı durdur':'Toplantıyı kaydet');
      b.dataset.tip=R.on?'Kaydı durdur':'Kaydet (sadece bu bilgisayara)';b.disabled=R.busy||!can()}
    const c=$('#rcChip');if(!c)return;const others=[...P.values()].filter(p=>p.st.rec).map(p=>p.name);
    if(R.on||R.busy){c.hidden=false;c.className='rc me';c.innerHTML=`<i class="d"></i><span>${R.busy?'Kaydediliyor…':'Kayıt <b id="rcT">'+mmss(Date.now()-R.t0)+'</b>'}</span>${R.on?'<button data-a="rec">Durdur</button>':''}`}
    else if(others.length){c.hidden=false;c.className='rc ot';c.innerHTML=`<i class="d"></i><span>${esc(others.length>1?others.join(', ')+' kaydediyor':others[0]+' kaydediyor')}</span>`}
    else c.hidden=true}
  function tick(){const t=$('#rcT');if(t&&R.on)t.textContent=mmss(Date.now()-R.t0)}

  /* ── ayarlar sekmesi ── */
  async function settings(b){const q=cfg().q,h=canDir()?await dirGet():null,ok=h?await perm(h,false):false;if(!b.isConnected)return;
    b.innerHTML=`<div class="rc-pv"><span class="rc-lk">${ic('lock')}</span><div><b>Kayıtlar sadece bu bilgisayarda</b><small>Hiçbir sunucuya, buluta ya da karşı tarafa gönderilmez. Kimse göremez; dosyayı sen paylaşmadıkça sadece sende kalır.</small></div></div>
      <span class="lb">Kayıt klasörü</span>
      ${canDir()?`<div class="opt"><div><b>${h?esc(h.name):'Henüz seçilmedi'}</b><small>${h?(ok?'Kayıtlar bu klasöre kaydedilir.':'İlk kayıtta klasöre yazma izni istenir.'):'İlk kayıtta klasör sorulur. Örn. Videolar › Toplantı kayıtları'}</small></div><button class="btn sec sm" data-rc="dir">${h?'Değiştir':'Klasör seç'}</button></div>`
        :`<p class="hint">Bu tarayıcı klasör seçemiyor; kayıt bitince “İndirilenler” klasörüne iner.</p>`}
      <span class="lb">Kayıt kalitesi</span><div class="seg" role="group" aria-label="Kayıt kalitesi"><button data-rcq="720" aria-pressed="${q==720}">720p</button><button data-rcq="1080" aria-pressed="${q!=720}">1080p</button></div>
      <p class="hint">${q==720?'Küçük dosya: saatte ≈1,6 GB.':'Net görüntü: saatte ≈2,8 GB.'} ${mime()?.[1]==='mp4'?'MP4 olarak kaydedilir (her oynatıcıda açılır).':'WebM olarak kaydedilir (Chrome, VLC açar).'}</p>
      ${h&&ok?'<span class="lb">Son kayıtlar</span><div class="rc-l" id="rcL"><p class="hint">Yükleniyor…</p></div>':''}
      <p class="note">Kayıt başladığında toplantıdaki herkese “kaydediliyor” gösterilir. Kayıtta herkesin görüntüsü, sesi ve paylaşılan ekran olur.</p>`;
    if(h&&ok){const l=$('#rcL',b),out=[];try{for await(const[n,e]of h.entries())if(e.kind==='file'&&/^Toplantı .*\.(mp4|webm)$/.test(n)){const f=await e.getFile();out.push({n,e,s:f.size,at:f.lastModified})}}catch{}
      out.sort((a,c)=>c.at-a.at);if(!l.isConnected)return;R.list=out;
      l.innerHTML=out.length?out.slice(0,8).map((x,i)=>`<div class="rc-r"><span class="rc-ri">${ic('video')}</span><span class="rc-rt"><b>${esc(x.n.replace(/^Toplantı /,'').replace(/\.(mp4|webm)$/,''))}</b><small>${size(x.s)} · ${x.n.split('.').pop().toUpperCase()}</small></span><button class="lnk" data-rcp="${i}">Oynat</button></div>`).join(''):'<p class="hint">Henüz kayıt yok.</p>'}}
  document.addEventListener('click',async e=>{const b=e.target.closest('[data-rc],[data-rcq],[data-rcp]');if(!b)return;
    if(b.dataset.rcq){lss('toplanti:rec',{...cfg(),q:+b.dataset.rcq});settings(b.closest('.sh-b'))}
    else if(b.dataset.rcp){const x=R.list?.[+b.dataset.rcp];if(x)play(x.e)}
    else if(b.dataset.rc==='dir'){try{await pickDir();toast(`Kayıtlar “${R.dir.name}” klasörüne kaydedilecek`)}catch(er){if(er.name!=='AbortError')toast('Klasör seçilemedi: '+er.message)}const sb=b.closest('.sh-b');if(sb)settings(sb)}});
  /* kayıt sürerken sekme kapanmasın (dosya ancak durdurunca tamamlanır) */
  addEventListener('beforeunload',e=>{if(R.on){e.preventDefault();e.returnValue=''}});

  return{start,stop,toggle,paint,tick,settings,can,get on(){return R.on},get busy(){return R.busy},__t:R}})();
