/* Toplantı — sesli sohbet ekleri (2026-12-26, kullanıcı: “👋 Giriş sesin, ✋ El kaldır, 🤫 Fısılda”). Harita ek 153.
   ✋ El kaldır: sıra numarası durum mesajında (`st.el`; 0 = inik). Kaldıran = şu anki en büyük + 1 → saatler farklı olsa da herkeste aynı sıra. Üç kişi ve üstünde görünür.
   🤫 Fısılda: basılı tutarken mikrofon izi yalnız seçilen kişiye gider: öbürlerine boş (sessiz) bir iz gider (`replaceTrack`, yeniden pazarlık yok).
      `null` olmaz: paket kesilince karşı tarayıcı son sesi uzatıp cızırdatıyor.
      Mikrofon kapalıysa ancak öbürleri KESİLDİKTEN sonra açılır. Bırakınca kuyruk (KUY) kadar beklenir ki son kelime sızmasın. Altyazı bu sırada durur (cc.js sync → Soz.fis).
      Hedefe {t:'wh',on} gider → kutucuğunda “Sana fısıldıyor”. Tuş: kullanıcı seçer (hazır tuş YOK), son fısıldanan kişiye.
   👋 Giriş sesi: görüşmeye SONRADAN giren gönderir (p.ini yok) ve ancak karşı taraf `st.gs` diyorsa (eski sürüm sohbete dosya sanmasın).
      Hazır efekt → {t:'gir',id}; kendi sesin → 24 kHz tek kanal WAV, ≤3 sn, 'pf' kanalında meta.k='gs'. Alan taraf kişi başına 60 sn'de bir çalar.
   Ayar 'toplanti:soz' {g: giriş sesi kimliği, d: başkalarınınkini duy, t: fısıldama tuşu}. Ana betiğin C, P, L, S, send, bcast… yardımcılarını çalışırken kullanır.
   sfx.js'ten ÖNCE yüklenir: tuş seçilirken basılan tuş efekt çalmasın. */
const Soz=(()=>{
  const K='toplanti:soz',SN=3,KUY=260;
  const CF=()=>({g:'',d:true,t:'',...lsg(K,{})}),set=o=>lss(K,{...CF(),...o});
  const ST={fis:'',kim:'',src:'',seq:0,rec:false,wh:new Set(),son:new Map(),el:new Map()};
  const cok=()=>C.in&&P.size>1;

  /* ── ✋ el kaldır ── */
  function sira(){const l=[...P.values()].filter(p=>+p.st.el>0).map(p=>[+p.st.el,p.id]);if(C.el)l.push([C.el,me]);l.sort((a,b)=>a[0]-b[0]||(a[1]<b[1]?-1:1));return l.map(x=>x[1])}
  function el(on=!C.el){if(!C.in||on&&!cok())return;C.el=on?Math.max(0,...[...P.values()].map(p=>+p.st.el||0))+1:0;Bil.play(on?'on':'off');bcast();paintAll()}
  /* durum geldi: yeni kalkan el → haber + kutucuk parlar */
  function durum(p,eski){const y=+p.st.el>0;if(y&&eski?.t&&!(+eski.el>0)){Bil.play('soft');toast(`✋ ${p.name} söz istiyor`)}
    if(p.st.gs&&!p.gir){p.gir=1;girGonder(p)}}
  function paint(){if(!C.in)return;const s=sira();
    TL.forEach((t,k)=>{const id=k==='me'?me:k,n=s.indexOf(id)+1,wh=ST.wh.has(k),fb=k!=='me'&&ST.fis===k;let b=t.el.querySelector('.sz-b');
      const h=n?`<i>✋</i>${s.length>1?`<b>${n}</b>`:''}`:wh?'<i>🤫</i>Sana fısıldıyor':fb?'<i>🤫</i>Fısıldıyorsun':'';
      t.el.classList.toggle('sz-w',wh||fb);if(!h){b?.remove();return}
      const nw=!b;if(nw){b=document.createElement('div');t.el.append(b)}b.className='sz-b';if(b.dataset.h!==h){b.dataset.h=h;b.innerHTML=h}b.setAttribute('aria-label',n?`El kaldırdı, ${n}. sırada`:b.textContent);
      if(nw&&!RM())b.animate([{opacity:0,transform:'scale(.5)'},{opacity:1,transform:'scale(1.12)',offset:.6},{opacity:1,transform:'none'}],{duration:340,easing:'cubic-bezier(.2,.9,.3,1.2)'})});
    let f=$('#szF');const p=P.get(ST.fis);if(!p){f?.remove();return}
    if(!f){f=document.createElement('div');f.id='szF';f.className='sz-f';f.setAttribute('role','status');$('.call')?.append(f)}
    const x=`🤫 ${p.name} seni duyuyor · diğerleri duymuyor`;if(f.textContent!==x)f.textContent=x}
  function dock(d){const b=$('[data-a=el]',d);if(!b)return;const on=!!C.el;b.hidden=!cok()&&!on;b.innerHTML=`${ic('el')}<span class="lb">${on?'Eli indir':'El kaldır'}</span>`;b.classList.toggle('on-el',on);b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label','El kaldır');b.dataset.tip=on?'Elini indir':'El kaldır — söz iste'}
  const alt=id=>{const n=sira().indexOf(id)+1;return n?`✋ ${n}. sırada`:''};

  /* ── 🤫 fısılda ── */
  const iz=(p,t)=>p.aS?p.aS.replaceTrack(t):Promise.resolve();
  /* dijital sessizlik: 0'lık sabit kaynak (kaynaksız çıkış hiç paket üretmiyor) */
  let bos=null;const sessiz=()=>{if(bos?.x!==L.ctx||bos.t.readyState!=='live'){bos={x:L.ctx,d:L.ctx.createMediaStreamDestination()};bos.t=bos.d.stream.getAudioTracks()[0];const k=L.ctx.createConstantSource();k.offset.value=0;k.connect(bos.d);k.start();try{bos.t.contentHint=L.proc.contentHint}catch{}}return bos.t};
  const haber=(id,on)=>{const p=P.get(id);if(p?.dc.readyState==='open')try{p.dc.send(JSON.stringify({t:'wh',on:on?1:0}))}catch{}};
  async function basla(id,src){const p=P.get(id);if(!p||ST.src||!C.in)return;if(!cok()){toast('Fısıldamak için görüşmede en az üç kişi olmalı');return}
    if(p.pc.connectionState!=='connected'){toast(`${p.name} henüz bağlanmadı`);return}if(L.deaf){toast('Kulaklığın kapalı — önce aç');return}
    ST.src=src;ST.kim=id;const q=++ST.seq;
    try{if(!L.raw)await buildMic();if(q!==ST.seq)return;ST.kes=1;const r=await Promise.allSettled([...P.values()].filter(x=>x!==p).map(x=>iz(x,sessiz())));if(r.some(x=>x.status==='rejected'))throw Error('kesilemedi');await iz(p,L.proc)}
    catch(e){if(q===ST.seq){ST.src='';ac();toast(L.raw?'Şu an fısıldanamıyor':errTxt(e,'Mikrofon'))}return}
    if(q!==ST.seq)return;ST.fis=id;CC.sync();if(!L.micOn){L.proc.enabled=true;window.Onar?.dur(false)}haber(id,true);Bil.play('on');navigator.vibrate?.(12);paint();bas()}
  /* herkese yeniden ses: mikrofon kapalıysa önce o kapanır */
  function ac(){ST.kes=0;if(L.proc){L.proc.enabled=!!L.micOn;P.forEach(x=>iz(x,L.proc).catch(()=>{}))}onrBak()}
  function bitir(){if(!ST.src)return;const q=++ST.seq,id=ST.fis;ST.src='';ST.fis='';if(id)haber(id,false);
    if(!ST.kes){paint();return}if(L.proc&&!L.micOn)L.proc.enabled=false;paint();bas();
    setTimeout(()=>{if(q!==ST.seq)return;ac();CC.sync();if(C.in)paintAll()},L.micOn?(L.nsNow==='onar'?KUY*2.5:KUY):0)}
  const bas=()=>$$('[data-fis]').forEach(b=>b.classList.toggle('on',b.dataset.fis===ST.fis));
  /* yeni bağlanan kişi fısıltı sürerken sesi almasın (index.html addTracks) */
  const yeni=p=>{if(ST.kes&&p.id!==ST.kim)iz(p,sessiz()).catch(()=>{})};
  const dustu=id=>{ST.wh.delete(id);if(ST.kim===id){ST.kim='';if(ST.fis===id){ST.fis='';paint()}}}; /* hedef düştü: parmak kalkana kadar öbürleri yine duymaz */
  const dugme=p=>cok()&&p.pc.connectionState==='connected'?`<button type="button" class="sz-d${ST.fis===p.id?' on':''}" data-fis="${esc(p.id)}" aria-label="${esc(p.name)} kişisine fısılda — basılı tut" data-tip="Basılı tut, konuş: sadece ${esc(p.name)} duyar">🤫 Fısılda${CF().t&&ST.kim===p.id?`<kbd>${esc(Sfx.kbd(CF().t))}</kbd>`:''}</button>`:'';
  let t0=0;
  document.addEventListener('pointerdown',e=>{const b=e.target.closest?.('[data-fis]');if(!b||e.button)return;e.preventDefault();t0=performance.now();basla(b.dataset.fis,'p')});
  const birak=()=>{if(ST.src!=='p')return;const kisa=performance.now()-t0<280,id=ST.kim;bitir();if(kisa)toast(CF().t?`${P.get(id)?.name||'Kişi'} seçildi — düğmeyi ya da ${Sfx.kbd(CF().t)} tuşunu basılı tut, konuş`:'Basılı tut, konuş, bırak')};
  addEventListener('pointerup',birak);addEventListener('pointercancel',birak);
  document.addEventListener('contextmenu',e=>{if(e.target.closest?.('[data-fis]'))e.preventDefault()});
  addEventListener('blur',bitir);document.addEventListener('visibilitychange',()=>{if(document.hidden)bitir()});

  /* ── tuş ── */
  const dolu=()=>Sfx.__t.cap||Atis.capturing()||typeof Masa!=='undefined'&&Masa.rec?.();
  addEventListener('keydown',e=>{const k=(e.key||'').toLowerCase();
    if(ST.rec){e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;if(k==='escape'){ST.rec=false;tusBoya();return}
      if(k==='backspace'||k==='delete'){set({t:''});ST.rec=false;tusBoya();return}
      if(e.ctrlKey||e.altKey||e.metaKey||!Sfx.okKey(k)){toast('Bu tuş atanamaz — harf, rakam ya da F tuşu seç');return}
      const g=typeof Masa!=='undefined'&&Masa.tusAd?.(e.keyCode);if(g){toast(`Bu tuşu “${g}” için seçmişsin`);return}
      const o=Sfx.freeKey(k);Atis.freeKey(k);set({t:k});ST.rec=false;tusBoya();toast(`Fısılda → ${Sfx.kbd(k)}${o?` (“${o}” efektinden alındı)`:''}`);return}
    const b=e.target.closest?.('[data-fis]');if(b&&(e.key===' '||e.key==='Enter')){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)basla(b.dataset.fis,'d');return}
    if(!C.in||!CF().t||k!==CF().t||e.ctrlKey||e.metaKey||e.altKey||dolu()||e.target.closest?.('input:not([type=range]),textarea,select,[contenteditable]'))return;
    e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
    if(!P.has(ST.kim)){toast(cok()?'Önce Kişiler’de birinin “Fısılda” düğmesine dokun':'Fısıldamak için görüşmede en az üç kişi olmalı');return}basla(ST.kim,'t')},true);
  addEventListener('keyup',e=>{if(ST.src==='t'&&(e.key||'').toLowerCase()===CF().t||ST.src==='d'&&(e.key===' '||e.key==='Enter')){e.preventDefault();e.stopImmediatePropagation();bitir()}},true);
  const freeKey=k=>{if(CF().t===k){set({t:''});return'Fısılda'}return''};

  /* ── 👋 giriş sesi ── */
  const secili=()=>{const g=CF().g;return g&&Sfx.byId(g)?g:''};
  /* en çok SN sn, sonu yumuşak, tepe .8 → tek kanal Float32 */
  function kisalt(b,sr){const n=Math.min(b.length,Math.round(SN*b.sampleRate)),c=b.numberOfChannels,x=new Float32Array(n);for(let i=0;i<c;i++){const d=b.getChannelData(i);for(let j=0;j<n;j++)x[j]+=d[j]/c}
    const m=Math.max(1,Math.floor(n*sr/b.sampleRate)),y=new Float32Array(m),r=b.sampleRate/sr;let pk=0;
    for(let i=0;i<m;i++){const a=Math.floor(i*r),z=Math.max(a+1,Math.min(n,Math.floor((i+1)*r)));let s=0;for(let j=a;j<z;j++)s+=x[j];y[i]=s/(z-a);pk=Math.max(pk,Math.abs(y[i]))}
    const f=Math.min(m,Math.round(sr*.25));for(let i=0;i<m;i++)y[i]*=(pk?.8/pk:0)*(b.length>n&&i>m-f?(m-i)/f:1);return y}
  function wav(y,sr){const v=new DataView(new ArrayBuffer(44+y.length*2)),w=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));w(0,'RIFF');v.setUint32(4,36+y.length*2,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,y.length*2,true);
    for(let i=0;i<y.length;i++)v.setInt16(44+i*2,Math.max(-1,Math.min(1,y[i]))*32767,true);return v.buffer}
  async function girGonder(p){const g=secili();if(!g||p.ini||Date.now()-C.t0>25e3)return;
    try{if(!Sfx.byId(g).own){send(p,{t:'gir',id:g});duyur(g);return}
      const b=await Sfx.bufOf(g);if(!b)return;const a=wav(kisalt(b,24000),24000),id=('g'+Math.random().toString(36).slice(2)+Date.now().toString(36)).slice(0,16),h=PF.enc.encode(id.padEnd(16,'_'));
      for(let i=0;i<50&&p.fd.readyState!=='open';i++)await new Promise(r=>setTimeout(r,100));if(p.fd.readyState!=='open'||!C.in)return;
      p.fd.send(JSON.stringify({a:'o',code:C.code,m:{k:'gs',f:{id,sz:a.byteLength}}}));for(let o=0;o<a.byteLength;o+=65536){const s=new Uint8Array(a,o,Math.min(65536,a.byteLength-o)),k=new Uint8Array(16+s.length);k.set(h);k.set(s,16);p.fd.send(k)}duyur(g)}
    catch(e){console.warn('giriş sesi',e)}}
  /* kendin de bir kez duyarsın */
  function duyur(g){if(ST.ben===C.gen+C.code)return;ST.ben=C.gen+C.code;Sfx.bufOf(g).then(b=>b&&cal(b,.4)).catch(()=>{})}
  function cal(b,v,sus=.35){if(v<=0)return null;const x=ensureCtx(),y=kisalt(b,b.sampleRate),n=x.createBuffer(1,y.length,b.sampleRate),s=x.createBufferSource(),g=x.createGain();n.copyToChannel(y,0);s.buffer=n;g.gain.value=v;s.connect(g).connect(x.destination);s.onended=()=>g.disconnect();s.start(x.currentTime+sus);return s}
  function izin(p){const u=p.st.uid||p.name,n=Date.now();if(!CF().d||L.deaf||n-(ST.son.get(u)||0)<60e3)return false;ST.son.set(u,n);return true}
  const duz=p=>.4*Math.min(1.5,(S.outV??1)*pvGet(p));
  async function gir(p,m){const x=Sfx.BUILT.find(b=>b.id===m.id);if(!x||!izin(p))return;const b=await Sfx.bufOf(x.id);if(b&&C.in){ST.cald=x.id;cal(b,duz(p))}}
  async function got(blob,m,p){if(!blob||!izin(p))return;try{const b=await ensureCtx().decodeAudioData(await blob.arrayBuffer());if(C.in){ST.cald='wav '+b.duration.toFixed(1);cal(b,duz(p))}}catch{}}

  /* ── Ayarlar › Ses ── */
  let on=null;
  const ayar=()=>{const c=CF(),g=secili();return`<div class="opt sz-g"><div><b>Giriş sesin</b><small>Görüşmeye girince herkes duyar. En çok ${SN} saniye.</small></div><span><select class="in" id="szG" aria-label="Giriş sesin"><option value="">Yok</option>${[...Sfx.BUILT,...Sfx.own()].map(x=>`<option value="${esc(x.id)}"${x.id===g?' selected':''}>${x.e} ${esc(x.n)}</option>`).join('')}<option value="+">＋ Kendi sesini ekle…</option></select><button type="button" class="btn sm sec" data-sz="dinle"${g?'':' disabled'}>Dinle</button></span><input type="file" id="szD" accept="audio/*" hidden></div>
      <div class="opt"><div><b>Arkadaşlarının giriş sesleri</b><small>Kapatırsan sadece sen duymazsın.</small></div><button class="sw" role="switch" data-sz="d" aria-checked="${!!c.d}" aria-label="Arkadaşlarının giriş sesleri"></button></div>
      <div class="opt sz-t"><div><b>Fısıldama tuşu</b><small>Basılı tutunca seni sadece son fısıldadığın kişi duyar. Kişiyi görüşmede Kişiler’den seçersin.</small></div><button type="button" class="btn sm sec" data-sz="t" aria-label="Fısıldama tuşu: ${c.t?esc(Sfx.kbd(c.t)):'yok'}. Değiştir">${ST.rec?'Tuşa bas…':c.t?esc(Sfx.kbd(c.t)):'Tuş seç'}</button></div>`};
  const tusBoya=()=>{const b=$('[data-sz=t]');if(b){b.textContent=ST.rec?'Tuşa bas…':CF().t?Sfx.kbd(CF().t):'Tuş seç';b.classList.toggle('rec',ST.rec)}};
  document.addEventListener('click',async e=>{const b=e.target.closest?.('[data-sz]');if(!b){if(ST.rec){ST.rec=false;tusBoya()}return}const k=b.dataset.sz;
    if(k==='d'){set({d:!CF().d});b.setAttribute('aria-checked',!!CF().d)}
    else if(k==='t'){ST.rec=!ST.rec;tusBoya()}
    else if(k==='dinle'){const g=secili();if(on){try{on.stop()}catch{}on=null;return}const x=ensureCtx();if(x.state==='suspended')await x.resume().catch(()=>{});const f=g&&await Sfx.bufOf(g);if(f){const s=on=cal(f,.4,0);s.addEventListener('ended',()=>{if(on===s)on=null})}}});
  document.addEventListener('change',async e=>{if(e.target.id==='szG'){const v=e.target.value;if(v==='+'){e.target.value=secili();$('#szD').click();return}set({g:v});const d=$('[data-sz=dinle]');if(d)d.disabled=!v}
    else if(e.target.id==='szD'){const n=new Set(Sfx.own().map(x=>x.id));await Sfx.addOwn([...e.target.files].slice(0,1));const y=Sfx.own().find(x=>!n.has(x.id));if(y){set({g:y.id});toast(`“${y.n}” giriş sesin oldu — görüşmeye girince herkes duyar`)}shPaint()}});

  function recv(p,m){if(m.t==='wh'){const v=!!m.on;if(v===ST.wh.has(p.id))return;ST.wh[v?'add':'delete'](p.id);paint()}else gir(p,m)}
  function sifir(){++ST.seq;ST.src=ST.fis=ST.kim='';ST.kes=0;ST.wh.clear();C.el=0}
  return{el,sira,durum,paint,dock,alt,dugme,yeni,dustu,bitir,recv,got,ayar,freeKey,sifir,get fis(){return ST.fis||!!ST.kes},_t:ST,_k:kisalt,_w:wav}})();
