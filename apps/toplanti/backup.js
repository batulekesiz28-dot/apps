/* Toplantı — elle mesaj yedekleme (kullanıcı: “ayarlara manuel mesaj yedekleme ekle”). Ayarlar → Yedekleme.
   Dışa aktar: bu cihazdaki sohbetler (mesajlar, sohbet listesi, grup adı/açıklaması/fotoğrafı, sabitlenen/yıldızlı/gizlenen) ve istenirse ayarlar → tek .json dosyası.
   Geri yükle: dosyayı seç → mesajlar mevcutlarla BİRLEŞTİRİLİR (aynı mesaj iki kez olmaz, hiçbiri silinmez), diğerleri yazılır, sayfa yenilenir.
   Gizli anahtarlar (KLIPY anahtarı, bildirim belirteci vb.) dosyaya asla yazılmaz. */
const Yedek=(()=>{
  const P='toplanti:',SECRET=/giphy|klipy|kcid|push|token|key|secret|cred|fcm/i;
  const CHAT=/^toplanti:(msgs|rooms|gname|gdesc|gpic|pins|star|hid|sh|mute|lvc|wa|walist)(:|$)/;
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const keys=()=>{const o=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith(P)&&!SECRET.test(k))o.push(k)}return o.sort()};
  const kb=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(1)+' MB';
  function stats(){let rooms=0,msgs=0,size=0;for(const k of keys()){const v=localStorage.getItem(k)||'';if(CHAT.test(k))size+=v.length;if(k.startsWith(P+'msgs:')){rooms++;try{msgs+=JSON.parse(v).length||0}catch{}}}return{rooms,msgs,size}}
  function exportNow(all){const data={};for(const k of keys())if(all||CHAT.test(k))data[k]=localStorage.getItem(k);
    const f={app:'toplanti',kind:'yedek',v:1,at:new Date().toISOString(),all:!!all,data};const d=new Date(),p=n=>String(n).padStart(2,'0');
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(f)],{type:'application/json'}));a.download=`toplanti-yedek-${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}.json`;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},800);
    try{localStorage.setItem(P+'bkat',JSON.stringify(Date.now()))}catch{}return Object.keys(data).length}
  /* birleştir: mesaj dizileri id'ye göre, sohbet listesi c'ye göre; diğerleri üzerine yazılır */
  function mergeArr(a,b,id){const m=new Map();for(const x of [...(a||[]),...(b||[])])if(x&&x[id]!=null)m.set(x[id],{...m.get(x[id]),...x});return[...m.values()]}
  function importText(txt){let f;try{f=JSON.parse(txt)}catch{throw new Error('Dosya okunamadı — Toplantı yedeği değil.')}
    if(f?.app!=='toplanti'||f.kind!=='yedek'||typeof f.data!=='object')throw new Error('Bu bir Toplantı yedeği değil.');
    let n=0,m=0;for(const [k,v] of Object.entries(f.data)){if(!k.startsWith(P)||SECRET.test(k)||typeof v!=='string')continue;
      if(k.startsWith(P+'msgs:')||k===P+'rooms'){let a=[],b=[];try{a=JSON.parse(localStorage.getItem(k))||[]}catch{}try{b=JSON.parse(v)||[]}catch{continue}
        const out=mergeArr(a,b,k===P+'rooms'?'c':'id');if(k!==P+'rooms'){out.sort((x,y)=>(x.at||0)-(y.at||0));m+=Math.max(0,out.length-a.length)}localStorage.setItem(k,JSON.stringify(out))}
      else localStorage.setItem(k,v);n++}
    return{n,m}}
  function settings(b){const s=stats(),last=(()=>{try{return JSON.parse(localStorage.getItem(P+'bkat'))}catch{return 0}})();
    b.innerHTML=`<div class="bk-hero"><div class="bk-ic" aria-hidden="true">🗄️</div><div><b>${s.msgs.toLocaleString('tr-TR')} mesaj · ${s.rooms} sohbet</b><small>Bu cihazda · ${kb(s.size)}${last?` · son yedek ${new Date(last).toLocaleDateString('tr-TR',{day:'numeric',month:'long'})}`:' · henüz yedek alınmadı'}</small></div></div>
      <div class="opt"><div><b>Mesajlarımı yedekle</b><small>Bu cihazdaki tüm sohbetler, sabitlenen ve yıldızlı mesajlar, grup adları ve fotoğrafları tek dosyaya iner. Telefon değiştirirken ya da tarayıcıyı temizlemeden önce al.</small></div><button class="btn sm pri" data-bk="ex">İndir</button></div>
      <div class="opt"><div><b>Ayarlarla birlikte yedekle</b><small>Mesajlara ek olarak görünüm, araç çubuğu, widget'lar, notlar ve diğer tercihler. Gizli anahtarlar (GIPHY vb.) dosyaya yazılmaz.</small></div><button class="btn sm sec" data-bk="exa">İndir</button></div>
      <div class="opt bk-drop" data-bk="drop"><div><b>Yedeği geri yükle</b><small>Yedek dosyasını seç ya da buraya sürükle. Mesajlar mevcutlarla birleştirilir — hiçbir şey silinmez, aynı mesaj iki kez olmaz.</small></div><button class="btn sm sec" data-bk="im">Dosya seç</button><input type="file" accept=".json,application/json" hidden id="bkF"></div>
      <div class="wa-sec"></div>
      <p class="msg" id="bkM" role="status" aria-live="polite"></p>
      <p class="note">Grup sohbetleri zaten bulutta da durur; bu yedek senin cihazındaki kopyadır. Dosyada mesajlarının hepsi açık yazıyla bulunur — kimseyle paylaşma.</p>`;
    const msg=(t,ok)=>{const e=b.querySelector('#bkM');e.className='msg'+(ok?' ok':' err');e.textContent=t;if(!matchMedia('(prefers-reduced-motion: reduce)').matches)e.animate([{opacity:0,translate:'0 -4px'},{opacity:1,translate:'0 0'}],{duration:240})};
    const wsec=b.querySelector('.wa-sec'),wpaint=()=>{if(typeof WaArsiv==='undefined'){wsec.remove();return}wsec.innerHTML=WaArsiv.section();WaArsiv.wire(wsec,msg,wpaint)};wpaint();
    const inp=b.querySelector('#bkF');
    const load=async file=>{if(!file)return;try{const r=importText(await file.text());msg(`✓ ${r.m} yeni mesaj eklendi (${r.n} kayıt). Sayfa yenileniyor…`,1);setTimeout(()=>location.reload(),900)}catch(e){msg(e.message)}};
    inp.addEventListener('change',()=>load(inp.files[0]));
    b.querySelectorAll('button[data-bk]').forEach(x=>x.addEventListener('click',()=>{const k=x.dataset.bk;if(k==='ex'||k==='exa'){const n=exportNow(k==='exa');msg(`✓ Yedek indirildi (${n} kayıt).`,1);settingsHero(b)}else if(k==='im')inp.click()}));
    const dz=b.querySelector('.bk-drop');dz.addEventListener('dragover',e=>{e.preventDefault();dz.classList.add('on')});dz.addEventListener('dragleave',()=>dz.classList.remove('on'));
    dz.addEventListener('drop',e=>{e.preventDefault();dz.classList.remove('on');load(e.dataTransfer.files[0])})}
  function settingsHero(b){const h=b.querySelector('.bk-hero small');if(h)h.textContent=h.textContent.replace(/ · (son yedek .*|henüz yedek alınmadı)$/,' · son yedek bugün')}
  return{settings,exportNow,importText,stats}})();
