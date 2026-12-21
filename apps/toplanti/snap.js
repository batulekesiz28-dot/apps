/* Toplantı — sohbette kamera + çıkartma (2026-12-21, kullanıcı: “kamera butonu ekle, kamerayla çekip resmimizi atabilelim, sticker ekleme getir”).
   Snap.open({to,send(file,caption)}): tam ekran vizör (ön/arka kamera, deklanşör) → çekilen fotoğrafın üstüne emoji çıkartmaları
   (sürükle; iki parmak / tekerlek = büyüt-döndür; çöpe sürükle ya da ✕ = sil) → açıklama + Gönder. Gönderilen tek JPEG: çıkartmalar resmin içine çizilir.
   Kamera açılamazsa (izin yok / desteklemiyor) telefonun kendi kamerası açılır (input capture) ve aynı düzenleyiciye gelir.
   Sınıf öneki sn-, son kullanılan çıkartmalar 'toplanti:snrc'. Görüşmedeyken de çalışır (ikinci getUserMedia). */
const Snap=(()=>{
  const $=(s,r=document)=>r.querySelector(s);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='off';
  const say=m=>{try{toast(m)}catch{}};
  const STK=['😂','🤣','😍','🥰','😎','🤩','🥳','😭','😡','🤯','🥺','😴','🤡','👻','💀','👽','🤖','💩','🔥','✨','💯','❤️','💔','🫶','👑','🎉','🎈','🎂','🌈','⭐','⚡','💥','💫','🕶️','🎩','🐱','🐶','🦄','🐸','🍕','🍔','☕','🍩','👍','👌','✌️','🤘','🙏','💪','👀','💋','💬'];
  const rc=()=>{try{return JSON.parse(localStorage.getItem('toplanti:snrc')||'[]').filter(x=>typeof x==='string').slice(0,8)}catch{return[]}};
  const rcAdd=e=>{try{localStorage.setItem('toplanti:snrc',JSON.stringify([e,...rc().filter(x=>x!==e)].slice(0,8)))}catch{}};
  const I={x:'<path d="M18 6 6 18M6 6l12 12"/>',flip:'<path d="M3 12a9 9 0 0 1 15.3-6.4L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.3 6.4L3 16"/><path d="M3 21v-5h5"/>',
    stk:'<path d="M15.5 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h9.5L21 14.5V5a2 2 0 0 0-2-2z"/><path d="M15 21v-4a2 2 0 0 1 2-2h4"/><path d="M8 13s1.5 2 4 2 4-2 4-2"/><path d="M9 9h.01M15 9h.01"/>',
    undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',send:'<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/>',trash:'<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',img:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>'};
  const ic=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;
  let O=null;/* açık oturum */

  function open(opt={}){if(O)return;const el=document.createElement('div');el.className='sn';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Kamera');
    el.innerHTML=`<div class="sn-v"><video playsinline muted autoplay></video><p class="sn-msg" hidden></p></div>
      <div class="sn-top"><button type="button" class="sn-ib" data-sn="x" aria-label="Kapat" data-tip="Kapat (Esc)">${ic('x')}</button>${opt.to?`<span class="sn-to">${esc(opt.to)}</span>`:'<span></span>'}<button type="button" class="sn-ib" data-sn="flip" aria-label="Kamerayı çevir" data-tip="Ön / arka kamera" hidden>${ic('flip')}</button></div>
      <div class="sn-bot"><label class="sn-ib sn-gal" aria-label="Galeriden seç" data-tip="Galeriden seç" tabindex="0">${ic('img')}<input type="file" accept="image/*" hidden></label><button type="button" class="sn-sh" data-sn="shot" aria-label="Fotoğraf çek" data-tip="Fotoğraf çek (Boşluk)"><i></i></button><span class="sn-ib0"></span></div>
      <input class="sn-cap" type="file" accept="image/*" capture="user" hidden>`;
    document.body.append(el);O={el,opt,face:opt.face||'user',st:null,k:[],sel:-1,hist:[]};
    if(!RM())el.animate([{opacity:0,transform:'scale(1.04)'},{opacity:1,transform:'none'}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'});
    el.addEventListener('click',onClick);document.addEventListener('keydown',onKey,true);
    el.querySelectorAll('input[type=file]').forEach(i=>i.addEventListener('change',()=>{const f=i.files?.[0];i.value='';if(f)fromFile(f)}));
    $('.sn-gal',el).addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('.sn-gal input',el).click()}});
    start()}

  async function start(){const o=O;if(!o)return;stopCam();const v=$('.sn-v video',o.el),m=$('.sn-msg',o.el);m.hidden=true;
    if(!navigator.mediaDevices?.getUserMedia){noCam('Bu tarayıcı kamerayı açamıyor.');return}
    try{o.st=await navigator.mediaDevices.getUserMedia({video:{facingMode:o.face,width:{ideal:1920},height:{ideal:1920}},audio:false})}
    catch(e){if(O!==o)return;noCam(typeof errTxt==='function'?errTxt(e,'Kamera'):'Kamera açılamadı.');return}
    if(O!==o){o.st.getTracks().forEach(t=>t.stop());return}
    v.srcObject=o.st;v.classList.toggle('mir',o.face==='user');try{await v.play()}catch{}
    try{const ds=await navigator.mediaDevices.enumerateDevices();$('[data-sn=flip]',o.el).hidden=ds.filter(d=>d.kind==='videoinput').length<2}catch{}}
  function noCam(t){const o=O;if(!o)return;const m=$('.sn-msg',o.el);m.innerHTML=`${esc(t)}<button type="button" class="sn-pb" data-sn="native">Telefonun kamerasıyla çek</button>`;m.hidden=false;$('.sn-sh',o.el).disabled=true}
  function stopCam(){if(O?.st){O.st.getTracks().forEach(t=>t.stop());O.st=null}}

  function shot(){const o=O,v=$('.sn-v video',o?.el);if(!o||!v||!v.videoWidth)return;const s=Math.min(1,1600/Math.max(v.videoWidth,v.videoHeight)),w=Math.round(v.videoWidth*s),h=Math.round(v.videoHeight*s),c=document.createElement('canvas');c.width=w;c.height=h;
    const x=c.getContext('2d');if(o.face==='user'){x.translate(w,0);x.scale(-1,1)}x.drawImage(v,0,0,w,h);
    if(!RM()){const f=document.createElement('i');f.className='sn-fl';o.el.append(f);f.animate([{opacity:.9},{opacity:0}],{duration:320,easing:'ease-out'}).finished.then(()=>f.remove())}
    edit(c)}
  async function fromFile(f){if(!/^image\//.test(f.type)){say('Bu bir fotoğraf değil');return}try{const b=await createImageBitmap(f,{imageOrientation:'from-image'}),s=Math.min(1,1600/Math.max(b.width,b.height)),c=document.createElement('canvas');
      c.width=Math.round(b.width*s);c.height=Math.round(b.height*s);c.getContext('2d').drawImage(b,0,0,c.width,c.height);edit(c)}catch{say('Fotoğraf açılamadı')}}

  /* ── düzenleyici ── */
  function edit(cv){const o=O;if(!o)return;stopCam();o.cv=cv;o.k=[];o.sel=-1;o.hist=[];const el=o.el;el.classList.add('ed');
    el.innerHTML=`<div class="sn-ar"><div class="sn-st"><img class="sn-ph" alt="Çekilen fotoğraf" src="${cv.toDataURL('image/jpeg',.92)}"><div class="sn-ks"></div></div></div>
      <div class="sn-top"><button type="button" class="sn-ib" data-sn="back" aria-label="Yeniden çek" data-tip="Yeniden çek">${ic('x')}</button><span></span><span class="sn-tg"><button type="button" class="sn-ib" data-sn="undo" aria-label="Geri al" data-tip="Geri al (Ctrl+Z)" disabled>${ic('undo')}</button><button type="button" class="sn-ib sn-stb" data-sn="stk" aria-label="Çıkartma ekle" data-tip="Çıkartma ekle" aria-expanded="false">${ic('stk')}</button></span></div>
      <div class="sn-tr" aria-hidden="true">${ic('trash')}</div>
      <div class="sn-tray" hidden role="listbox" aria-label="Çıkartmalar"></div>
      <form class="sn-bot sn-sf"><input class="sn-c" maxlength="1000" placeholder="Açıklama ekle…" aria-label="Açıklama" enterkeyhint="send"><button class="sn-go" aria-label="Gönder" data-tip="Gönder">${ic('send')}</button></form>`;
    const img=$('.sn-ph',el);(img.complete?Promise.resolve():new Promise(r=>img.onload=r)).then(fit);
    $('.sn-sf',el).addEventListener('submit',e=>{e.preventDefault();sendNow()});
    wire($('.sn-st',el));if(!RM())$('.sn-st',el).animate([{transform:'scale(.96)',opacity:.4},{transform:'none',opacity:1}],{duration:240,easing:'cubic-bezier(.2,.8,.2,1)'});
    tray(true)}
  /* sahneyi fotoğrafın oranında, alana sığacak kadar büyük kur → çıkartma konumları 0..1 */
  function fit(){const o=O;if(!o?.cv)return;const a=$('.sn-ar',o.el),s=$('.sn-st',o.el);if(!a||!s)return;const R=a.getBoundingClientRect(),q=o.cv.width/o.cv.height;let w=R.width,h=w/q;if(h>R.height){h=R.height;w=h*q}s.style.width=w+'px';s.style.height=h+'px';paint()}
  function paint(){const o=O;if(!o)return;const s=$('.sn-st',o.el),ks=$('.sn-ks',o.el);if(!s||!ks)return;const W=s.clientWidth;
    ks.innerHTML=o.k.map((k,i)=>`<span class="sn-k${i===o.sel?' on':''}" data-i="${i}" style="left:${k.x*100}%;top:${k.y*100}%;font-size:${(k.s*W).toFixed(1)}px;transform:translate(-50%,-50%) rotate(${k.r}rad)">${esc(k.e)}${i===o.sel?`<button type="button" class="sn-kx" data-sn="kx" aria-label="Çıkartmayı sil" style="transform:rotate(${-k.r}rad)">${ic('x')}</button>`:''}</span>`).join('');
    const u=$('[data-sn=undo]',o.el);if(u)u.disabled=!o.hist.length}
  const snap0=()=>{const o=O;o.hist.push(JSON.stringify(o.k));if(o.hist.length>40)o.hist.shift()};
  function add(e){const o=O;snap0();const n=o.k.length;o.k.push({e,x:.5+(n%3-1)*.12,y:.42+((n/3|0)%3)*.1,s:.22,r:0});o.sel=o.k.length-1;rcAdd(e);paint();
    const k=$(`.sn-k[data-i="${o.sel}"]`,o.el);if(k&&!RM())k.animate([{scale:.2,opacity:0},{scale:1.12,opacity:1,offset:.7},{scale:1}],{duration:320,easing:'cubic-bezier(.2,.8,.2,1)'})}
  function tray(hide){const o=O,t=$('.sn-tray',o.el),b=$('[data-sn=stk]',o.el);const show=hide?false:t.hidden;t.hidden=!show;b?.setAttribute('aria-expanded',String(show));o.el.classList.toggle('tr-on',show);if(!show)return;
    const r=rc();t.innerHTML=(r.length?`<b>Son kullanılanlar</b><div>${r.map(e=>`<button type="button" role="option" data-se="${esc(e)}">${esc(e)}</button>`).join('')}</div>`:'')+`<b>Çıkartmalar</b><div>${STK.map(e=>`<button type="button" role="option" data-se="${esc(e)}">${esc(e)}</button>`).join('')}</div>`;
    if(!RM())t.animate([{transform:'translateY(24px)',opacity:0},{transform:'none',opacity:1}],{duration:220,easing:'cubic-bezier(.2,.8,.2,1)'})}

  /* sürükle / iki parmak / tekerlek */
  function wire(stage){const P=new Map();let g=null;const tr=()=>$('.sn-tr',O?.el);
    const hitTrash=(x,y)=>{const r=tr()?.getBoundingClientRect();return r&&x>=r.left-16&&x<=r.right+16&&y>=r.top-16&&y<=r.bottom+16};
    stage.addEventListener('pointerdown',e=>{const o=O;if(!o||e.target.closest('[data-sn=kx]'))return;const k=e.target.closest('.sn-k');
      if(!k&&P.size===0){if(o.sel>=0){o.sel=-1;paint()}if(!$('.sn-tray',o.el).hidden)tray(true);return}
      e.preventDefault();try{stage.setPointerCapture(e.pointerId)}catch{}P.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(k&&P.size===1){const i=+k.dataset.i;if(o.sel!==i){o.sel=i;paint()}snap0();const K=o.k[i],R=stage.getBoundingClientRect();g={i,mode:'m',dx:e.clientX-(R.left+K.x*R.width),dy:e.clientY-(R.top+K.y*R.height),moved:0}}
      else if(P.size===2&&o.sel>=0){const [a,b]=[...P.values()],K=o.k[o.sel];g={i:o.sel,mode:'p',d0:Math.hypot(b.x-a.x,b.y-a.y),a0:Math.atan2(b.y-a.y,b.x-a.x),s0:K.s,r0:K.r}}});
    stage.addEventListener('pointermove',e=>{const o=O;if(!o||!P.has(e.pointerId)||!g)return;P.set(e.pointerId,{x:e.clientX,y:e.clientY});const K=o.k[g.i];if(!K)return;const R=stage.getBoundingClientRect();
      if(g.mode==='m'&&P.size===1){K.x=Math.max(-.1,Math.min(1.1,(e.clientX-g.dx-R.left)/R.width));K.y=Math.max(-.1,Math.min(1.1,(e.clientY-g.dy-R.top)/R.height));g.moved=1;o.el.classList.add('drag');tr()?.classList.toggle('hot',hitTrash(e.clientX,e.clientY))}
      else if(g.mode==='p'&&P.size>=2){const [a,b]=[...P.values()];K.s=Math.max(.05,Math.min(1.2,g.s0*Math.hypot(b.x-a.x,b.y-a.y)/Math.max(10,g.d0)));K.r=g.r0+Math.atan2(b.y-a.y,b.x-a.x)-g.a0}
      move(g.i)});
    const up=e=>{const o=O;if(!P.has(e.pointerId))return;P.delete(e.pointerId);if(!o)return;
      if(g?.mode==='m'&&P.size===0){const del=hitTrash(e.clientX,e.clientY);o.el.classList.remove('drag');tr()?.classList.remove('hot');if(del){o.k.splice(g.i,1);o.sel=-1;paint()}else if(!g.moved)o.hist.pop();else paint()}
      if(P.size===0)g=null;else if(P.size===1&&g?.mode==='p'){g=null}};
    stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
    stage.addEventListener('wheel',e=>{const o=O;if(!o||o.sel<0)return;e.preventDefault();const K=o.k[o.sel];if(e.shiftKey)K.r+=e.deltaY*.004;else K.s=Math.max(.05,Math.min(1.2,K.s*Math.exp(-e.deltaY*.0015)));move(o.sel)},{passive:false})}
  /* sürüklerken bütün listeyi yeniden çizme: sadece o çıkartmanın stili */
  function move(i){const o=O,k=o.k[i],el=$(`.sn-k[data-i="${i}"]`,o.el),W=$('.sn-st',o.el)?.clientWidth||1;if(!el||!k)return;el.style.left=k.x*100+'%';el.style.top=k.y*100+'%';el.style.fontSize=(k.s*W).toFixed(1)+'px';el.style.transform=`translate(-50%,-50%) rotate(${k.r}rad)`;const x=el.querySelector('.sn-kx');if(x)x.style.transform=`rotate(${-k.r}rad)`}

  /* gönder: çıkartmalar asıl çözünürlükte resmin içine çizilir */
  async function render(){const o=O,c=document.createElement('canvas'),W=c.width=o.cv.width,H=c.height=o.cv.height,x=c.getContext('2d');x.drawImage(o.cv,0,0);
    const ref=$('.sn-k',o.el)||$('.sn-st',o.el),fam=getComputedStyle(ref).fontFamily||'sans-serif';
    for(const k of o.k){const px=k.s*W;try{await document.fonts?.load(`${px}px ${fam}`,k.e)}catch{}x.save();x.translate(k.x*W,k.y*H);x.rotate(k.r);x.font=`${px}px ${fam}`;x.textAlign='center';x.textBaseline='middle';x.fillText(k.e,0,px*.04);x.restore()}
    return new Promise(r=>c.toBlob(b=>r(b),'image/jpeg',.9))}
  async function sendNow(){const o=O;if(!o||o.busy)return;o.busy=1;const go=$('.sn-go',o.el);if(go)go.disabled=true;
    try{const b=await render();if(!b)throw 0;const f=new File([b],'foto-'+new Date().toISOString().slice(0,19).replace(/[T:]/g,'-')+'.jpg',{type:'image/jpeg'}),cap=$('.sn-c',o.el)?.value||'';close();await o.opt.send?.(f,cap)}
    catch{o.busy=0;if(go)go.disabled=false;say('Fotoğraf hazırlanamadı')}}

  function onClick(e){const o=O;if(!o)return;const se=e.target.closest('[data-se]');if(se){tray(true);add(se.dataset.se);return}const b=e.target.closest('[data-sn]');if(!b)return;const a=b.dataset.sn;
    if(a==='x')close();else if(a==='flip'){o.face=o.face==='user'?'environment':'user';start()}else if(a==='shot')shot();
    else if(a==='native'){const i=$('.sn-cap',o.el);if(i)i.click();else $('.sn-gal input',o.el)?.click()}
    else if(a==='back'){o.el.classList.remove('ed','tr-on','drag');const opt=o.opt;o.el.remove();document.removeEventListener('keydown',onKey,true);O=null;open({...opt,face:o.face})}
    else if(a==='stk')tray();else if(a==='undo'){if(o.hist.length){o.k=JSON.parse(o.hist.pop());o.sel=-1;paint()}}
    else if(a==='kx'){if(o.sel>=0){snap0();o.k.splice(o.sel,1);o.sel=-1;paint()}}}
  function onKey(e){const o=O;if(!o)return;const inp=e.target.closest?.('input');
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(!$('.sn-tray',o.el)?.hidden&&o.el.classList.contains('ed')){tray(true);return}if(o.sel>=0){o.sel=-1;paint();return}close();return}
    if(!o.el.classList.contains('ed')){if((e.key===' '||e.key==='Enter')&&!inp&&!e.target.closest('button,label')){e.preventDefault();shot()}return}
    if(inp)return;if((e.key==='Delete'||e.key==='Backspace')&&o.sel>=0){e.preventDefault();snap0();o.k.splice(o.sel,1);o.sel=-1;paint()}
    else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();if(o.hist.length){o.k=JSON.parse(o.hist.pop());o.sel=-1;paint()}}}
  function close(){const o=O;if(!o)return;stopCam();O=null;document.removeEventListener('keydown',onKey,true);const el=o.el;
    if(RM())el.remove();else el.animate([{opacity:1},{opacity:0,transform:'scale(1.03)'}],{duration:180,easing:'ease-in'}).finished.then(()=>el.remove(),()=>el.remove())}
  addEventListener('resize',()=>{if(O?.el.classList.contains('ed'))fit()});
  addEventListener('hashchange',()=>{if(O)close()});
  return{open,close,get on(){return!!O},_t:{add,get o(){return O}}};
})();
