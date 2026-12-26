/* Toplantı — WhatsApp sohbetini içe aktarma (kullanıcı: “whatsapp konuşmalarını buraya aktarma getir, hatta senkronize et, buradan wp grubuna yazabileyim”).
   WhatsApp'ın kişisel hesaplar için açık bir API'si yok → canlı senkron yapılamaz (KARARLAR). Yapılan:
   - WhatsApp → sohbet → ⋮ → Diğer → Sohbeti dışa aktar (“Medya olmadan”) → çıkan .txt dosyasını Ayarlar → Yedekleme → “WhatsApp sohbetini aktar”.
   - Sohbet bu cihazda salt okunur arşiv olur (toplanti:wa:<id>, liste toplanti:walist); ara, kaydır, sen hangisisin seç.
   - Arşivin altındaki yazma alanı “WhatsApp'ta gönder”: WhatsApp'ı yazdığın metinle açar, grubu orada seçersin.
   Android (“07.12.2026 22:09 - Ali: …”) ve iPhone (“[07.12.2026 22:09:31] Ali: …”) biçimleri, çok satırlı mesajlar, gün/ay sırası kendiliğinden anlaşılır. */
const WaArsiv=(()=>{
  const LK='toplanti:walist',K=id=>'toplanti:wa:'+id,MAX=8000;
  const ld=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch{return d}},sv=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='off';
  const AND=/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4}),?\s+(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp]\.?\s?[Mm]\.?)?\s*[-–]\s+(.*)$/,
        IOS=/^\[(\d{1,2})[./-](\d{1,2})[./-](\d{2,4}),?\s+(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp]\.?\s?[Mm]\.?)?\]\s+(.*)$/;
  const MEDIA=/^<?(medya dahil edilmedi|media omitted|görüntü dahil edilmedi|image omitted|video omitted|audio omitted|sticker omitted|gif omitted|document omitted|çıkartma dahil edilmedi|ses dahil edilmedi|video dahil edilmedi)>?$/i;
  function parse(txt){const lines=txt.replace(/\r/g,'').replace(/[‎‏‪-‮﻿]/g,'').split('\n'),raw=[];let cur=null;
    for(const ln of lines){const m=IOS.exec(ln)||AND.exec(ln);if(m){const rest=m[7],i=rest.indexOf(': ');cur={a:+m[1],b:+m[2],y:+m[3],h:+m[4],mi:+m[5],pm:m[6],n:i>0&&i<60?rest.slice(0,i).trim():'',t:i>0&&i<60?rest.slice(i+2):rest};raw.push(cur)}else if(cur)cur.t+='\n'+ln}
    if(!raw.length)throw new Error('Bu dosyada WhatsApp mesajı bulunamadı. WhatsApp → sohbet → ⋮ → Diğer → Sohbeti dışa aktar → “Medya olmadan” ile çıkan .txt dosyasını seç.');
    const dmy=!raw.some(r=>r.b>12)||raw.some(r=>r.a>12); /* ay 12'den büyük görünen varsa sıra ay/gün'dür */
    return raw.filter(r=>r.n).map(r=>{let h=r.h;if(r.pm){const p=/p/i.test(r.pm);if(p&&h<12)h+=12;if(!p&&h===12)h=0}const d=dmy?r.a:r.b,mo=dmy?r.b:r.a,y=r.y<100?2000+r.y:r.y;
      const t=r.t.trim();return{n:r.n,t:MEDIA.test(t)?'📎 medya (aktarılmadı)':t,at:new Date(y,mo-1,d,h,r.mi).getTime()}}).slice(-MAX)}
  const titleFrom=(fn,ms)=>{const b=String(fn||'').replace(/\.txt$/i,'');let m=/WhatsApp (?:Chat|Sohbeti?) (?:with|-)\s*(.+)$/i.exec(b)||/^(.+?) ile WhatsApp Sohbeti$/i.exec(b)||/^WhatsApp Sohbeti - (.+)$/i.exec(b);
    if(m)return m[1].trim();const ns=[...new Set(ms.map(x=>x.n))];return ns.slice(0,3).join(', ')+(ns.length>3?` +${ns.length-3}`:'')};
  function importText(txt,fn){const ms=parse(txt),id='w'+Date.now().toString(36),ns=[...new Set(ms.map(x=>x.n))],my=String(ld('toplanti:name','')||'').trim().toLocaleLowerCase('tr');
    const me=ns.find(n=>n.toLocaleLowerCase('tr')===my)||ns.find(n=>my&&n.toLocaleLowerCase('tr').startsWith(my.split(/\s+/)[0]))||'';
    const meta={id,t:titleFrom(fn,ms),n:ms.length,from:ms[0]?.at||0,to:ms[ms.length-1]?.at||0,ppl:ns.slice(0,50),me,at:Date.now()};
    if(!sv(K(id),ms))throw new Error('Cihazda yer kalmadı — daha kısa bir sohbet dene ya da eski arşivleri sil.');
    const l=ld(LK,[]);l.unshift(meta);sv(LK,l);return meta}
  const list=()=>ld(LK,[]);
  function remove(id){sv(LK,list().filter(x=>x.id!==id));try{localStorage.removeItem(K(id))}catch{}}
  const day=t=>new Date(t).toLocaleDateString('tr-TR',{day:'numeric',month:'long',year:'numeric'}),hm=t=>new Date(t).toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'});
  const COL=['#7AA2FF','#3DDC84','#FBBF24','#FF7378','#C084FC','#22D3EE','#FB923C','#F472B6'];const col=n=>{let h=0;for(const c of n)h=(h*31+c.charCodeAt(0))>>>0;return COL[h%COL.length]};
  /* arşiv görüntüleyici: son 300 mesaj, yukarı kaydırınca daha eskisi; arama süzer */
  function open(id,at){const meta=list().find(x=>x.id===id);if(!meta)return;const all=ld(K(id),[]);let q='',shown=300;if(at){const i=all.findIndex(m=>m.at>=at);if(i>=0)shown=Math.max(300,all.length-i+20)}document.querySelector('.wa-bg')?.remove();
    const bg=document.createElement('div');bg.className='wa-bg';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label',meta.t+' — WhatsApp arşivi');
    bg.innerHTML=`<div class="wa"><header class="wa-h"><span class="wa-ic" aria-hidden="true">🟢</span><div class="wa-ht"><b>${esc(meta.t)}</b><small>WhatsApp arşivi · ${meta.n.toLocaleString('tr-TR')} mesaj · ${day(meta.from)} – ${day(meta.to)}</small></div>
      <button type="button" class="wa-x" data-wa="x" aria-label="Kapat">✕</button></header>
      <div class="wa-tb"><input class="in wa-q" placeholder="Arşivde ara" aria-label="Arşivde ara"><label class="wa-me">Sen:<select aria-label="Sen hangisisin?"><option value="">—</option>${meta.ppl.map(n=>`<option${n===meta.me?' selected':''}>${esc(n)}</option>`).join('')}</select></label></div>
      <div class="wa-l" tabindex="0"></div>
      <form class="wa-f"><textarea class="in wa-ta" rows="1" maxlength="2000" placeholder="WhatsApp grubuna yaz…" aria-label="WhatsApp'a gönderilecek mesaj"></textarea><button class="btn pri wa-go" type="submit">WhatsApp'ta gönder</button></form>
      <p class="wa-n">Gönder → WhatsApp açılır, mesajın hazır gelir; grubu orada seçip gönderirsin. (WhatsApp başka uygulamaların doğrudan yazmasına izin vermiyor.)</p></div>`;
    document.body.append(bg);const L=bg.querySelector('.wa-l');
    const paint=keep=>{const f=q?all.filter(m=>m.t.toLocaleLowerCase('tr').includes(q)||m.n.toLocaleLowerCase('tr').includes(q)):all,v=f.slice(-shown);let h='',ld0='';
      if(f.length>v.length)h+=`<button type="button" class="wa-more" data-wa="more">Daha eski ${Math.min(300,f.length-v.length)} mesaj</button>`;if(!v.length)h+=`<p class="wa-e">${q?'Bulunamadı':'Mesaj yok'}</p>`;
      let prev='';for(const m of v){const d=day(m.at);if(d!==ld0){h+=`<div class="wa-d"><span>${d}</span></div>`;ld0=d;prev=''}const me=m.n===meta.me;
        h+=`<div class="wa-m${me?' me':''}${prev===m.n?' cont':''}">${!me&&prev!==m.n?`<b style="color:${col(m.n)}">${esc(m.n)}</b>`:''}<p>${esc(m.t)}</p><time>${hm(m.at)}</time></div>`;prev=m.n}
      const oh=L.scrollHeight,ot=L.scrollTop;L.innerHTML=h;if(keep)L.scrollTop=L.scrollHeight-oh+ot;else L.scrollTop=L.scrollHeight};
    paint();if(!RM()){bg.animate([{opacity:0},{opacity:1}],{duration:200});bg.firstChild.animate([{opacity:0,scale:.94,translate:'0 20px'},{opacity:1,scale:1,translate:'0 0'}],{duration:420,easing:'cubic-bezier(.2,1.2,.4,1)'})}
    const close=()=>{removeEventListener('keydown',kd);if(RM()){bg.remove();return}bg.animate([{opacity:1},{opacity:0}],{duration:160}).onfinish=()=>bg.remove()};
    const kd=e=>{if(e.key==='Escape'){e.preventDefault();close()}};addEventListener('keydown',kd);
    let qt;bg.querySelector('.wa-q').addEventListener('input',e=>{clearTimeout(qt);qt=setTimeout(()=>{q=e.target.value.trim().toLocaleLowerCase('tr');shown=300;paint()},150)});
    bg.querySelector('select').addEventListener('change',e=>{meta.me=e.target.value;const l=list().map(x=>x.id===id?{...x,me:meta.me}:x);sv(LK,l);paint()});
    bg.addEventListener('click',e=>{if(e.target===bg){close();return}const a=e.target.closest('[data-wa]')?.dataset.wa;if(a==='x')close();else if(a==='more'){shown+=300;paint(true)}});
    const ta=bg.querySelector('.wa-ta');ta.addEventListener('input',()=>{ta.style.height='auto';ta.style.height=Math.min(140,ta.scrollHeight)+'px'});
    ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();bg.querySelector('form').requestSubmit()}});
    bg.querySelector('form').addEventListener('submit',e=>{e.preventDefault();const t=ta.value.trim();if(!t){ta.focus();return}window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank','noopener');ta.value='';ta.style.height=''});
    if(at){const i=all.slice(-shown).findIndex(m=>m.at>=at),e=L.querySelectorAll('.wa-m')[i];if(e)e.scrollIntoView({block:'center'})}setTimeout(()=>bg.querySelector('.wa-q')?.focus({preventScroll:true}),60)}
  /* Ayarlar → Yedekleme içindeki bölüm */
  function section(){const l=list();return`<div class="opt wa-opt"><div><b>WhatsApp sohbetini aktar</b><small>WhatsApp'ta sohbeti aç → ⋮ → Diğer → <b>Sohbeti dışa aktar</b> → “Medya olmadan”. Çıkan dosyayı burada seç.</small></div><button class="btn sm sec" data-waimp>Dosya seç</button><input type="file" accept=".txt,text/plain" hidden id="waF"></div>
      ${l.length?`<div class="wa-ls">${l.map(x=>`<div class="wa-li"><span class="wa-ic" aria-hidden="true">🟢</span><span class="wa-lt"><b>${esc(x.t)}</b><small>${x.n.toLocaleString('tr-TR')} mesaj · ${day(x.to)}</small></span><button class="btn sm sec" data-waop="${x.id}">Aç</button><button class="wa-rm" data-warm="${x.id}" aria-label="${esc(x.t)} arşivini sil" title="Sil">🗑</button></div>`).join('')}</div>`:''}`}
  function wire(b,msg,repaint){const inp=b.querySelector('#waF');if(!inp)return;
    b.querySelector('[data-waimp]')?.addEventListener('click',()=>inp.click());
    inp.addEventListener('change',async()=>{const f=inp.files[0];if(!f)return;try{const m=importText(await f.text(),f.name);msg(`✓ “${m.t}” aktarıldı — ${m.n.toLocaleString('tr-TR')} mesaj.`,1);repaint();open(m.id)}catch(e){msg(e.message)}inp.value=''});
    b.querySelectorAll('[data-waop]').forEach(x=>x.addEventListener('click',()=>open(x.dataset.waop)));
    b.querySelectorAll('[data-warm]').forEach(x=>x.addEventListener('click',()=>{if(!x.classList.contains('arm')){x.classList.add('arm');x.textContent='Sil?';setTimeout(()=>{x.classList.remove('arm');x.textContent='🗑'},3000);return}remove(x.dataset.warm);repaint()}))}
  return{parse,importText,list,open,remove,section,wire}})();
