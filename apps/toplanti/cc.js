/* Toplantı — canlı altyazı + toplantı dökümü ve özeti (CC).
   Biri altyazıyı açınca (durum mesajında cc) herkes KENDİ konuşmasını tarayıcının ses tanımasıyla (Chrome/Edge; Google hizmeti) yazıya döker
   ve veri kanalından gönderir {t:'cap',id,x,f}. Mikrofonu kapalı olanın konuşması yazıya dökülmez. Altyazı kutucukların altında (son 2 konuşmacı).
   Döküm (kesinleşen cümleler) SADECE bu cihazda, bellekte tutulur: yan panel “Döküm” sekmesi + görüşme bitince ekrandan aç; Kopyala / İndir (.txt) /
   Özetle (Gemini anahtarı ai:gemini → Claude anahtarı netlestir:key → ücretsiz Pollinations). Dil toplanti:cclang. Global const. */
const CC=(()=>{
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  const LANGS=[['tr-TR','Türkçe'],['en-US','English']];
  const ST={want:false,live:false,rec:null,seg:'',lines:[],cur:new Map(),sum:'',sumBusy:false,raf:0,told:new Set(),err:0,code:'',t0:0};
  const lang=()=>lsg('toplanti:cclang','tr-TR');
  const sendAll=m=>{const s=JSON.stringify(m);P.forEach(p=>{try{if(p.dc.readyState==='open')p.dc.send(s)}catch{}})};
  const need=()=>ST.want||[...P.values()].some(p=>p.st.cc);
  /* kim yazıya dökülmeli: görüşmedeyim + biri altyazı istiyor + mikrofonum açık */
  function sync(){const n=C.in&&need()&&L.micOn&&!!L.raw&&!!SR&&ST.err<6;if(n&&!ST.live){ST.live=true;run();
      const who=[...P.values()].filter(p=>p.st.cc).map(p=>p.name);if(!ST.want&&who.length&&!ST.told.has(who[0])){ST.told.add(who[0]);toast(`${who[0]} altyazıyı açtı — konuşman yazıya dökülüyor`)}}
    else if(!n&&ST.live){ST.live=false;try{ST.rec?.abort()}catch{}ST.rec=null;ST.seg=''}}
  function run(){if(!ST.live||ST.rec)return;const r=new SR();r.lang=lang();r.continuous=true;r.interimResults=true;r.maxAlternatives=1;
    r.onresult=e=>{ST.err=0;for(let i=e.resultIndex;i<e.results.length;i++){const res=e.results[i],t=res[0].transcript.trim();if(!t)continue;const fin=res.isFinal;
      const id=ST.seg||(ST.seg=Math.random().toString(36).slice(2,10));push(me,C.name||'Sen',id,t,fin);sendAll({t:'cap',id,x:t.slice(0,600),f:fin?1:0});if(fin)ST.seg=''}};
    r.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'){ST.err=9;toast('Tarayıcı ses tanımaya izin vermedi — konuşman yazıya dökülemiyor. Başkalarının altyazısını yine görürsün.')}
      else if(e.error==='network'){ST.err++;if(ST.err===3)toast('Ses tanıma hizmetine bağlanılamıyor — altyazı takılabilir')}};
    r.onend=()=>{ST.rec=null;if(ST.live)setTimeout(run,ST.err?1500:250)}; /* Chrome sessizlikte kendini kapatır → yeniden başlat */
    try{r.start();ST.rec=r}catch{ST.rec=null}}
  /* satır ekle / güncelle */
  function push(u,n,id,t,fin){const k=u+':'+id;ST.cur.set(k,{u,n,t,at:Date.now(),fin});
    if(fin){const ex=ST.lines.find(l=>l.k===k);if(ex)ex.t=t;else{ST.lines.push({k,u,n,t,at:Date.now()});if(ST.lines.length>3000)ST.lines.shift()}trPaint()}
    paint()}
  function recv(p,m){if(typeof m.id!=='string'||typeof m.x!=='string')return;push(p.id,p.name||'Biri',m.id.slice(0,12),m.x.slice(0,600),!!m.f)}
  /* altyazı kutusu: son 2 konuşmacı, 6 sn sonra solar */
  function paint(){if(ST.raf)return;ST.raf=requestAnimationFrame(()=>{ST.raf=0;const st=$('#stage');let el=$('#cc');
    if(!ST.want||!st){el?.remove();return}
    if(!el){el=document.createElement('div');el.id='cc';el.className='ccap';el.setAttribute('aria-live','polite');el.setAttribute('role','log');el.setAttribute('aria-label','Canlı altyazı');st.append(el)}
    const now=Date.now(),by=new Map();[...ST.cur.values()].filter(x=>now-x.at<6000).forEach(x=>by.set(x.u,x));const list=[...by.values()].sort((a,b)=>a.at-b.at).slice(-2);
    const h=list.length?list.map(x=>`<p><b>${esc(x.u===me?'Sen':x.n)}</b>${esc(x.t.length>220?'…'+x.t.slice(-220):x.t)}</p>`).join(''):(ST.live||P.size?'':'<p class="cc-h">Altyazı açık — konuşmalar burada yazıya dökülür</p>');
    if(el._h!==h){el._h=h;el.innerHTML=h}el.hidden=!h;
    clearTimeout(ST.ft);if(list.length)ST.ft=setTimeout(paint,1000)})}
  function toggle(on=!ST.want){ST.want=on;if(on){ST.code=C.code;if(!ST.t0)ST.t0=Date.now();
      toast(SR?'Altyazı açık — konuşmalar tarayıcının ses tanımasıyla (Google) yazıya dökülür. Döküm sadece bu cihazda kalır.':'Altyazı açık. Bu tarayıcı senin konuşmanı yazıya dökemiyor (Chrome ya da Edge kullan); başkalarınınkini görürsün.')}
    bcast();sync();paint();paintDock()}
  /* ── döküm ── */
  const hm=t=>new Date(t).toLocaleTimeString('tr',{hour:'2-digit',minute:'2-digit'});
  const txt=()=>`Toplantı ${ST.code?fmtCode(ST.code):''} · ${new Date(ST.t0||Date.now()).toLocaleString('tr')}\n\n`+(ST.sum?'ÖZET\n'+ST.sum+'\n\nDÖKÜM\n':'')+ST.lines.map(l=>`[${hm(l.at)}] ${l.u===me?(C.name||'Ben'):l.n}: ${l.t}`).join('\n');
  function trHTML(){const has=ST.lines.length;
    return`<div class="tr">${!ST.want&&!has?`<div class="tr-e"><b>Toplantı dökümü</b><p>Altyazıyı açınca konuşulanlar burada yazıya dökülür. Sonra tek dokunuşla özetini çıkarabilirsin. Döküm sadece bu cihazda kalır.</p><button class="btn pri" data-cc="on">${ic('cc')}Altyazıyı aç</button></div>`:''}
      ${ST.sum||ST.sumBusy?`<div class="tr-s"><b>Özet</b>${ST.sumBusy?'<p class="tr-w">Özetleniyor…</p>':`<div class="tr-st">${md(ST.sum)}</div>`}</div>`:''}
      <div class="tr-l" id="trl">${ST.lines.map(l=>`<p><span><b>${esc(l.u===me?'Sen':l.n)}</b><time>${hm(l.at)}</time></span>${esc(l.t)}</p>`).join('')||(ST.want?'<p class="tr-w">Konuşma bekleniyor…</p>':'')}</div>
      ${has?`<div class="tr-a"><button class="btn pri" data-cc="sum" ${ST.sumBusy?'disabled':''}>${ic('bolt')}${ST.sum?'Yeniden özetle':'Özetle'}</button><button class="btn sec" data-cc="copy" aria-label="Kopyala" data-tip="Kopyala">${ic('copy')}</button><button class="btn sec" data-cc="dl" aria-label="İndir" data-tip="Metin dosyası olarak indir">${ic('dl')}</button></div><p class="tr-n">${esc(prov().note)}</p>`:''}
      <div class="tr-lg seg" role="radiogroup" aria-label="Konuşma dili">${LANGS.map(([k,n])=>`<button data-cclang="${k}" aria-pressed="${lang()===k}">${n}</button>`).join('')}</div></div>`}
  function trPaint(){const b=$('#sdt');if(!b)return;const l=$('#trl');const end=!l||l.scrollHeight-l.scrollTop-l.clientHeight<60;b.innerHTML=trHTML();const l2=$('#trl');if(l2&&end)l2.scrollTop=l2.scrollHeight}
  const fm=x=>esc(x).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
  const md=s=>{let h='',ul=false;for(const raw of String(s).split('\n')){const l=raw.trim(),m=l.match(/^(?:[-*•]|\d+[.)])\s+(.*)/);
      if(m){if(!ul){h+='<ul>';ul=true}h+='<li>'+fm(m[1])+'</li>'}else{if(ul){h+='</ul>';ul=false}if(l)h+='<p>'+fm(l.replace(/^#+\s*/,''))+'</p>'}}return h+(ul?'</ul>':'')};
  /* özet: hangi yapay zekâ */
  function prov(){const g=lsg('ai:gemini',''),c=lsg('netlestir:key','');return g?{k:'gem',key:g,note:'Özet senin Gemini anahtarınla çıkarılır.'}:c?{k:'cl',key:c,note:'Özet senin Claude anahtarınla çıkarılır.'}:{k:'free',note:'Anahtar yok: özet için döküm ücretsiz Pollinations hizmetine gönderilir.'}}
  const SYS='Sen bir toplantı asistanısın. Sana verilen toplantı dökümünü Türkçe özetle. Biçim: önce 1–2 cümlelik genel özet; sonra **Konular** (madde), **Kararlar** (madde, yoksa yazma), **Yapılacaklar** (madde: kim — ne, yoksa yazma). Sadece dökümde geçenleri yaz, uydurma. Döküm ses tanımadan geldiği için yazım hataları olabilir; anlamı düzelterek yaz.';
  async function gem(key,prompt){let m=lsg('toplanti:gemm','');
    if(!m){try{const j=await(await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200',{headers:{'x-goog-api-key':key}})).json();
        const v=n=>{const x=n.match(/gemini-(\d+(?:\.\d+)?)/);return(x?+x[1]:0)-(/preview|exp/.test(n)?.01:0)};
        m=(j.models||[]).filter(x=>/flash/.test(x.name)&&!/lite|image|tts|live|audio|embed|thinking|8b/.test(x.name)&&(x.supportedGenerationMethods||[]).includes('generateContent')).map(x=>x.name.replace('models/','')).sort((a,b)=>v(b)-v(a))[0]}catch{}
      m=m||'gemini-2.5-flash'}
    const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`,{method:'POST',headers:{'content-type':'application/json','x-goog-api-key':key},
      body:JSON.stringify({systemInstruction:{parts:[{text:SYS}]},contents:[{role:'user',parts:[{text:prompt}]}],generationConfig:{temperature:.3,maxOutputTokens:2000}})});
    const j=await r.json().catch(()=>({}));if(!r.ok){lss('toplanti:gemm','');throw new Error(j.error?.message||'Gemini cevap vermedi')}lss('toplanti:gemm',m);
    return(j.candidates?.[0]?.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||'').join('').trim()}
  async function claude(key,prompt){const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},
      body:JSON.stringify({model:(lsg('netlestir:cfg',{})||{}).model||'claude-sonnet-5-5',max_tokens:2000,system:SYS,messages:[{role:'user',content:prompt}]})});
    const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j?.error?.message||'Claude cevap vermedi');return(j.content||[]).map(c=>c.text||'').join('').trim()}
  async function free(prompt){const body=JSON.stringify({model:'openai',messages:[{role:'system',content:SYS},{role:'user',content:prompt}]});
    for(const u of['https://text.pollinations.ai/openai','https://gen.pollinations.ai/v1/chat/completions']){try{const c=new AbortController(),t=setTimeout(()=>c.abort(),60000);
      const r=await fetch(u,{method:'POST',headers:{'content-type':'application/json'},body,signal:c.signal});clearTimeout(t);if(!r.ok)continue;const j=await r.json();const s=j.choices?.[0]?.message?.content?.trim();if(s)return s}catch{}}
    throw new Error('Ücretsiz özet hizmeti şu an cevap vermedi')}
  async function summarize(){if(ST.sumBusy||!ST.lines.length)return;ST.sumBusy=true;repaint();
    const d=ST.lines.map(l=>`${l.u===me?(C.name||'Ben'):l.n}: ${l.t}`).join('\n').slice(-60000),p=prov(),prompt='Toplantı dökümü:\n\n'+d;
    try{ST.sum=p.k==='gem'?await gem(p.key,prompt):p.k==='cl'?await claude(p.key,prompt):await free(prompt);if(!ST.sum)throw new Error('Boş cevap geldi')}
    catch(e){toast('Özet çıkarılamadı: '+String(e.message||e).slice(0,140))}ST.sumBusy=false;repaint()}
  function repaint(){trPaint();const s=$('.trs-b');if(s)s.innerHTML=trHTML()}
  /* görüşme bittikten sonra: döküm penceresi */
  function sheet(){$('.sh-bg.trs')?.remove();const bg=document.createElement('div');bg.className='sh-bg trs';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label','Toplantı dökümü');
    bg.innerHTML=`<div class="sh"><div class="sh-h"><b>Toplantı dökümü</b><button class="sd-x" data-cc="x" aria-label="Kapat">${ic('x')}</button></div><div class="sh-b trs-b">${trHTML()}</div></div>`;
    document.body.append(bg);if(!RM())$('.sh',bg).animate([{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0'}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'});
    const key=e=>{if(e.key==='Escape'){bg.remove();removeEventListener('keydown',key)}};addEventListener('keydown',key);bg.addEventListener('click',e=>{if(e.target===bg){bg.remove();removeEventListener('keydown',key)}})}
  document.addEventListener('click',async e=>{const b=e.target.closest('[data-cc],[data-cclang]');if(!b)return;
    if(b.dataset.cclang){lss('toplanti:cclang',b.dataset.cclang);try{ST.rec?.abort()}catch{}repaint();return}
    const a=b.dataset.cc;if(a==='on')toggle(true);else if(a==='sum')summarize();
    else if(a==='copy'){try{await navigator.clipboard.writeText(txt());toast('Döküm kopyalandı')}catch{toast('Kopyalanamadı')}}
    else if(a==='dl'){const u=URL.createObjectURL(new Blob([txt()],{type:'text/plain;charset=utf-8'})),x=document.createElement('a');x.href=u;x.download=`toplanti-${new Date(ST.t0||Date.now()).toISOString().slice(0,16).replace(/[T:]/g,'-')}.txt`;x.click();setTimeout(()=>URL.revokeObjectURL(u),3000)}
    else if(a==='x')b.closest('.sh-bg')?.remove()});
  /* görüşme bitti: tanıma durur, döküm kalır (bir sonraki görüşmede sıfırlanır) */
  function end(){ST.want=false;sync();$('#cc')?.remove()}
  function reset(){ST.lines=[];ST.cur.clear();ST.sum='';ST.t0=0;ST.told.clear();ST.err=0}
  return{toggle,sync,recv,paint,trHTML,trPaint,sheet,end,reset,get on(){return ST.want},get has(){return ST.lines.length>0},get live(){return ST.live},__t:ST}})();
