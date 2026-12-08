/* Toplantı — süre takibi + konu algılama + yıl özeti (2026-12-08e).
   Kullanıcı: “uygulama süre takibi ekle, şu ana kadar kaç dk kullanmışım; yıl sonu recap: bütün konuşmalarımız, topic'lerimiz hakkında özet”
   ve “topic sistemi: bir yapay zekâ konuşulan konuyu algılasın, minik bir yazıyla ne konuşulduğunu yazsın”.
   SÜRE   toplanti:use {<gün>: saniye, c:{<gün>: görüşme saniyesi}} — sayfa görünürken ve son 3 dk'da dokunulduysa (ya da görüşmedeyken) 15 sn'de bir.
   SAYAÇ  toplanti:stat {<yıl>: {m: gönderilen mesaj, k:{<sohbet>: n}, e:{<emoji>: n}}} — Chat.onSend sarılır.
   KONU   açık sohbetin son 25 yazılı mesajı → CC.ask (kendi Gemini/Claude anahtarın, yoksa ücretsiz Pollinations) → 2–5 kelimelik başlık;
          yapay zekâ olmazsa yerel anahtar kelime. toplanti:topic:<sohbet> {t, at, mid}; geçmiş toplanti:topics [{c,t,at}] (yıl özeti için).
          Ayar toplanti:tpm = ai | yerel | kapali (Ayarlar yerine sohbet başlığındaki konuya dokununca açılan menü).
   ÖZET   Recap.open(yıl): kartlar (süre, en aktif gün, mesaj, en çok yazışılan, emojiler, konular) + “Yapay zekâ ile yılımı anlat”
          (yapay zekâya SADECE sayılar ve konu başlıkları gider, mesajların kendisi gitmez) → toplanti:recap:<yıl>. Global const. */
const Recap=(()=>{
  const $=(s,r=document)=>r.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const g=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v??d}catch{return d}},p=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
  const day=(t=Date.now())=>new Date(t).toLocaleDateString('sv'),yr=(t=Date.now())=>String(new Date(t).getFullYear());
  const tst=(m,a)=>{try{typeof toast==='function'&&toast(m,a?.[0],a?.[1])}catch{}};

  /* ── süre ── */
  let act=Date.now();['pointerdown','keydown','wheel','touchstart','mousemove'].forEach(e=>addEventListener(e,()=>{act=Date.now()},{passive:true,capture:true}));
  function tick(){const call=typeof C!=='undefined'&&!!C?.in,vis=document.visibilityState==='visible';if(!call&&(!vis||Date.now()-act>3*60e3))return;
    const u=g('toplanti:use',{}),d=day();u[d]=(u[d]||0)+15;if(call){u.c=u.c||{};u.c[d]=(u.c[d]||0)+15}p('toplanti:use',u)}
  setInterval(tick,15e3);
  const secs=(pre,c)=>{const u=g('toplanti:use',{}),o=c?(u.c||{}):u;return Object.entries(o).filter(([k,v])=>/^\d{4}-/.test(k)&&k.startsWith(pre)&&typeof v==='number').reduce((s,[,v])=>s+v,0)};
  const dur=s=>{const m=Math.round(s/60);return m<60?m+' dk':Math.floor(m/60)+' sa'+(m%60?' '+m%60+' dk':'')};
  function weekSecs(){let s=0;const u=g('toplanti:use',{});for(let i=0;i<7;i++)s+=u[day(Date.now()-i*864e5)]||0;return s}

  /* ── mesaj sayacı ── */
  const EMO=/\p{Extended_Pictographic}/gu;
  function stat(k,m){if(!m||typeof m.t!=='string'||m.t[0]==='⁣')return;const S=g('toplanti:stat',{}),y=yr(),o=S[y]||(S[y]={m:0,k:{},e:{}});
    o.m++;o.k[k]=(o.k[k]||0)+1;for(const e of (m.t.match(EMO)||[]).slice(0,8))o.e[e]=(o.e[e]||0)+1;p('toplanti:stat',S)}
  function hook(){if(typeof Chat==='undefined'||Chat.__rc)return;const o=Chat.onSend;Chat.onSend=(k,m)=>{try{stat(k,m)}catch{}return o?.(k,m)};Chat.__rc=1}
  addEventListener('load',()=>setTimeout(hook,0));

  /* ── konu ── */
  const mode=()=>g('toplanti:tpm','ai');
  const TM={},BUSY=new Set();
  const STOP=new Set('ve ile ama için gibi daha çok bir bu şu o ben sen biz siz onlar mı mi mu mü da de ki ne neden nasıl evet hayır tamam olur yok var değil şey şimdi sonra bence aslında zaten sadece hep her hiç kadar gibi diye yani bak bakın oha abi kanka lan ya yaa haha hahaha sa as selam merhaba naber iyi güzel bugün yarın dün'.split(' '));
  function local(L){const c={};for(const m of L)for(const w of m.t.toLocaleLowerCase('tr').replace(/https?:\/\/\S+/g,'').match(/[a-zçğıöşü]{4,}/g)||[]){if(!STOP.has(w))c[w]=(c[w]||0)+1}
    const top=Object.entries(c).filter(([,n])=>n>1).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([w])=>w[0].toLocaleUpperCase('tr')+w.slice(1));return top.join(' · ')}
  async function ai(L){if(typeof CC==='undefined'||!CC.ask)throw new Error('yok');
    const t=await CC.ask('Sana bir sohbetin son mesajları verilecek. Şu an NE konuşulduğunu 2–5 kelimelik kısa bir Türkçe başlıkla yaz (ör. “Hafta sonu maç planı”, “Matematik ödevi”). SADECE başlığı yaz: tırnak, emoji, nokta, açıklama yok. Konu belirsizse ya da sadece selamlaşma varsa tek kelime yaz: Sohbet',
      L.map(m=>`${String(m.n||'?').slice(0,20)}: ${m.t.replace(/\s+/g,' ').slice(0,200)}`).join('\n'));
    return String(t||'').split('\n').map(x=>x.trim()).filter(Boolean)[0]?.replace(/^["'“”«»#*\-–\s]+|["'“”«».*\s]+$/g,'').slice(0,42)||''}
  function seen(code,msgs){if(mode()==='kapali'||!code||!Array.isArray(msgs))return;clearTimeout(TM[code]);TM[code]=setTimeout(()=>run(code,msgs),3500)}
  async function run(code,msgs){const L=msgs.filter(m=>m&&!m.x&&typeof m.t==='string'&&m.t.trim().length>1&&m.t[0]!=='⁣'&&!m.k&&!m.f&&!/^https?:\/\/\S+$/.test(m.t.trim())).slice(-25);if(L.length<3)return;
    const last=L[L.length-1],prev=g('toplanti:topic:'+code,null);if(prev&&prev.mid===last.id)return;
    const yeni=prev?L.filter(m=>(m.at||0)>prev.at).length:L.length;if(prev&&yeni<4&&Date.now()-prev.at<20*60e3)return;
    if(BUSY.has(code))return;BUSY.add(code);let t='';
    try{if(mode()==='ai'){if(!g('toplanti:tpn',0)){p('toplanti:tpn',1);tst('💬 Konu algılama açık: son mesajlar konu bulmak için yapay zekâya gönderilir. Başlıktaki konuya dokunup kapatabilirsin.')}t=await ai(L)}}catch{}
    if(!t||/^sohbet$/i.test(t))t=t||local(L);BUSY.delete(code);if(!t)return;
    p('toplanti:topic:'+code,{t,at:Date.now(),mid:last.id});
    if(!/^sohbet$/i.test(t)){const H=g('toplanti:topics',[]),l=[...H].reverse().find(x=>x.c===code);if(!l||l.t!==t){H.push({c:code,t,at:Date.now()});p('toplanti:topics',H.slice(-3000))}}
    try{Chat.topicChanged?.(code)}catch{}}
  function topicOf(code){if(mode()==='kapali')return'';const x=g('toplanti:topic:'+code,null);return x&&Date.now()-x.at<12*3600e3&&!/^sohbet$/i.test(x.t)?x.t:''}
  function menu(){const m=mode(),o=[['ai','Yapay zekâ ile (önerilen)','Son mesajlar konu bulmak için yapay zekâya gider'],['yerel','Sadece bu cihazda','Anahtar kelimeye bakar, hiçbir yere gönderilmez'],['kapali','Kapalı','Konu gösterilmez']];
    const bg=document.createElement('div');bg.className='rc-bg rc-sm';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label','Konu algılama');
    bg.innerHTML=`<div class="rc-c"><h2>Konu algılama</h2><p class="rc-p">Sohbet başlığının altında şu an ne konuşulduğu kısaca yazar.</p>${o.map(([k,t,d])=>`<button type="button" class="rc-o${k===m?' on':''}" data-tpm="${k}"><b>${t}</b><small>${d}</small></button>`).join('')}<div class="rc-f"><button type="button" class="btn sec" data-rcx>Kapat</button></div></div>`;
    document.body.append(bg);bg.addEventListener('click',e=>{const b=e.target.closest('[data-tpm]');if(b){p('toplanti:tpm',b.dataset.tpm);try{Chat.topicChanged?.('*')}catch{}bg.remove();tst(b.dataset.tpm==='kapali'?'Konu algılama kapandı':'Konu algılama: '+b.querySelector('b').textContent);return}if(e.target===bg||e.target.closest('[data-rcx]'))bg.remove()})}

  /* ── yıl özeti ── */
  function data(y){const S=(g('toplanti:stat',{})||{})[y]||{m:0,k:{},e:{}},u=g('toplanti:use',{}),days=Object.entries(u).filter(([k,v])=>k.startsWith(y+'-')&&typeof v==='number');
    const best=days.sort((a,b)=>b[1]-a[1])[0],T=g('toplanti:topics',[]).filter(x=>yr(x.at)===y),tc={};T.forEach(x=>{tc[x.t]=(tc[x.t]||0)+1});
    const ttl=k=>{try{return Chat.peek(k).title||'Sohbet'}catch{return'Sohbet'}};
    return{y,sec:secs(y+'-'),call:secs(y+'-',1),days:days.length,best:best?{d:best[0],s:best[1]}:null,m:S.m||0,
      chats:Object.entries(S.k||{}).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([k,n])=>({k,t:ttl(k),n})),emo:Object.entries(S.e||{}).sort((a,b)=>b[1]-a[1]).slice(0,8),
      topics:Object.entries(tc).sort((a,b)=>b[1]-a[1]).slice(0,12),tl:T.slice(-200).map(x=>({t:x.t,c:ttl(x.c),at:x.at}))}}
  const fd=d=>new Date(d+'T12:00').toLocaleDateString('tr',{day:'numeric',month:'long',weekday:'long'});
  function html(D){const ai=g('toplanti:recap:'+D.y,null);
    return`<div class="rc-c rc-big"><div class="rc-hd"><small>Toplantı</small><h2>${D.y} özetin</h2><button type="button" class="rc-x" data-rcx aria-label="Kapat">✕</button></div>
      <div class="rc-g">
        <div class="rc-k rc-k1"><small>Uygulamada geçen süre</small><b>${dur(D.sec)}</b><span>${D.days} gün açtın${D.call?` · ${dur(D.call)} görüşmede`:''}</span></div>
        <div class="rc-k"><small>Gönderdiğin mesaj</small><b>${D.m.toLocaleString('tr')}</b><span>${D.chats[0]?`en çok: ${esc(D.chats[0].t)}`:'Bu cihazdan sayılır'}</span></div>
        <div class="rc-k"><small>En aktif günün</small><b>${D.best?dur(D.best.s):'—'}</b><span>${D.best?fd(D.best.d):'Henüz yok'}</span></div>
        <div class="rc-k"><small>Bu hafta</small><b>${dur(weekSecs())}</b><span>Bugün ${dur(g('toplanti:use',{})[day()]||0)}</span></div>
      </div>
      ${D.chats.length?`<h3>En çok yazıştıkların</h3><ol class="rc-l">${D.chats.map(c=>`<li><span>${esc(c.t)}</span><b>${c.n}</b></li>`).join('')}</ol>`:''}
      ${D.topics.length?`<h3>Yılın konuları</h3><div class="rc-tp">${D.topics.map(([t,n])=>`<span>${esc(t)}${n>1?` <i>${n}</i>`:''}</span>`).join('')}</div>`:'<h3>Yılın konuları</h3><p class="rc-p">Sohbet ettikçe konular burada birikir.</p>'}
      ${D.emo.length?`<h3>En çok kullandığın emojiler</h3><div class="rc-em">${D.emo.map(([e,n])=>`<span>${e}<i>${n}</i></span>`).join('')}</div>`:''}
      <h3>Yılın hikâyesi</h3><div class="rc-ai">${ai?.t?`<p>${esc(ai.t).replace(/\n+/g,'</p><p>')}</p>`:'<p class="rc-p">Yapay zekâ, yılın sayılarından ve konu başlıklarından sana kısa bir hikâye yazsın. Mesajlarının kendisi gönderilmez.</p>'}
        <button type="button" class="btn ${ai?.t?'sec':'pri'}" data-rcai>${ai?.t?'Yeniden yaz':'Yapay zekâ ile yılımı anlat'}</button></div>
      <p class="rc-n">Sayılar bu cihazda tutulur (${new Date().toLocaleDateString('tr',{day:'numeric',month:'long'})} itibarıyla). Süre: uygulama açık ve sen kullanırken sayılır.</p></div>`}
  function open(y=yr()){$('.rc-bg.rc-yr')?.remove();const bg=document.createElement('div');bg.className='rc-bg rc-yr';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label',y+' özeti');
    const paint=()=>{bg.innerHTML=html(data(y))};paint();document.body.append(bg);setTimeout(()=>$('[data-rcx]',bg)?.focus(),40);
    bg.addEventListener('keydown',e=>{if(e.key==='Escape')bg.remove()});
    bg.addEventListener('click',async e=>{if(e.target===bg||e.target.closest('[data-rcx]')){bg.remove();return}const b=e.target.closest('[data-rcai]');if(!b||b.disabled)return;
      if(typeof CC==='undefined'||!CC.ask){tst('Yapay zekâ şu an yüklenemedi');return}b.disabled=true;b.textContent='Yazıyor…';const D=data(y);
      const pr=`Yıl: ${y}\nUygulamada geçen süre: ${dur(D.sec)} (${D.days} gün), görüşmede: ${dur(D.call)}\nGönderilen mesaj: ${D.m}\nEn aktif gün: ${D.best?fd(D.best.d)+' ('+dur(D.best.s)+')':'-'}\nEn çok yazışılan sohbetler: ${D.chats.map(c=>c.t+' ('+c.n+')').join(', ')||'-'}\nEn çok emojiler: ${D.emo.map(([e,n])=>e+n).join(' ')||'-'}\nYılın konu başlıkları (sohbet adıyla, eskiden yeniye):\n${D.tl.map(x=>`- ${x.c}: ${x.t}`).join('\n')||'-'}`;
      try{const t=await CC.ask('Sen samimi bir “yıl özeti” yazarısın (Spotify Wrapped gibi). Verilen sayılar ve konu başlıklarından kullanıcıya hitaben (sen diliyle) Türkçe, sıcak, kısa bir yıl özeti yaz: 2–4 kısa paragraf, en çok konuşulan konuları ve dikkat çeken sayıları an. Uydurma, sadece verilenleri kullan. Başlık, madde işareti, emoji yok.',pr);
        if(!t)throw new Error('boş');p('toplanti:recap:'+y,{t:t.trim().slice(0,3000),at:Date.now()});paint()}catch(err){b.disabled=false;b.textContent='Tekrar dene';tst('Özet yazılamadı — sonra tekrar dene')}})}
  function homeHTML(){const t=g('toplanti:use',{})[day()]||0,y=yr(),dec=new Date().getMonth()===11;
    return`<div class="rc-home"><div class="rc-hs"><small>Bugün</small><b>${dur(t)}</b></div><div class="rc-hs"><small>Bu hafta</small><b>${dur(weekSecs())}</b></div><div class="rc-hs"><small>${y} boyunca</small><b>${dur(secs(y+'-'))}</b></div>
      <button type="button" class="btn ${dec?'pri':'sec'} rc-hb" data-rc="open">${dec?y+' özetin hazır':'Yıl özeti'}</button></div>`}
  document.addEventListener('click',e=>{/* sadece kendi değerleri: data-rc uzaktan kontrol penceresinde de var (yes/no/jv) — onları yutmasın */const b=e.target.closest?.('[data-rc=open],[data-rc=tp]');if(!b)return;e.stopPropagation();e.preventDefault();if(b.dataset.rc==='open')open();else if(b.dataset.rc==='tp')menu()},true);
  return{open,seen,topicOf,menu,homeHTML,data,tick}})();
