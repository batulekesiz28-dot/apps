/* Toplantı — canlı altyazı + toplantı dökümü ve özeti (CC).
   Biri altyazıyı açınca (durum mesajında cc) herkes KENDİ konuşmasını tarayıcının ses tanımasıyla (Chrome/Edge; Google hizmeti) yazıya döker
   ve veri kanalından gönderir {t:'cap',id,x,f}. Mikrofonu kapalı olanın konuşması yazıya dökülmez. Altyazı kutucukların altında (son 2 konuşmacı).
   Döküm (kesinleşen cümleler) SADECE bu cihazda, bellekte tutulur: yan panel “Döküm” sekmesi + görüşme bitince ekrandan aç; Kopyala / İndir (.txt) /
   Özetle (Gemini anahtarı ai:gemini → Claude anahtarı netlestir:key → ücretsiz Pollinations). Dil toplanti:cclang. Güçlü motor yazi.js (ek 158). Global const. */
const CC=(()=>{
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  const LANGS=[['tr-TR','Türkçe'],['en-US','English']];
  const ST={want:false,live:false,rec:null,seg:'',lines:[],spk:new Map(),sum:'',sumBusy:false,raf:0,miss:'',ver:new Map(),told:new Set(),err:0,code:'',t0:0};
  const lang=()=>lsg('toplanti:cclang','tr-TR');
  const self=()=>lsg('toplanti:ccself','1')!=='0'; /* kendi altyazımı ekranımda göster */
  /* “Benim için not al” (Meet'teki Gemini notları gibi): açıkken altyazı da açılır; görüşme bitince özet + yapılacaklar sohbete gönderilir */
  const notesOn=()=>lsg('toplanti:ccnotes','0')==='1';
  const chatKey=()=>ST.chat||(typeof callDM==='function'&&callDM())||C.code||ST.code;
  const sendAll=m=>{const s=JSON.stringify(m);P.forEach(p=>{try{if(p.dc.readyState==='open')p.dc.send(s)}catch{}})};
  const need=()=>ST.want||[...P.values()].some(p=>p.st.cc);
  /* kim yazıya dökülmeli: görüşmedeyim + biri altyazı istiyor + mikrofonum açık */
  /* 2026-12-26 (ek 158): “Çok doğru altyazı” (yazi.js) hazırsa Google hiç kullanılmaz; hazır olana kadar Google sürer. Konuşmasını kendisi yazamayan cihazı
     (telefon uygulaması, bilgisayar uygulaması: st.ct===0) altyazıyı açan ve modeli hazır olan bilgisayar kendi ekranı için yazar. */
  const can=()=>Yazi.hazir||!!SR&&ST.err<6;
  function sync(){const w=C.in&&need(),k=w&&L.micOn&&!!L.raw&&!Soz.fis /* fısıldarken yazıya dökülmez: altyazı herkese gider */,n=k&&!Yazi.hazir&&!!SR&&ST.err<6;
    if(w&&Yazi.acik&&!Yazi.st)Yazi.hazirla();if(w&&lang()==='tr-TR'&&!Akar.st)Akar.hazirla();
    const c=can()?1:0;if(ST.ct!==c){ST.ct=c;if(C.in)setTimeout(bcast,0)}
    if(w&&!ST.want){const p=[...P.values()].find(p=>p.st.cc);if(p&&!ST.told.has(p.name)&&(k&&c||!c&&p.st.yz)){ST.told.add(p.name);toast(`${p.name} altyazıyı açtı — konuşman yazıya dökülüyor`)}}
    if(k&&Yazi.hazir)Yazi.dinle(me,L.raw);else Yazi.birak(me);
    P.forEach(p=>{const t=Yazi.hazir&&ST.want&&C.in&&p.st.ct===0&&p.st.mic!==false?sesi(p):null;t?Yazi.dinle(p.id,t):Yazi.birak(p.id)});
    clearInterval(ST.iv);ST.iv=w&&Yazi.hazir?setInterval(sync,1500):0; /* mikrofon değişince / biri gelince yeniden bak */
    if(n&&!ST.live){ST.live=true;run()}
    else if(!n&&ST.live){ST.live=false;const r=ST.rec;ST.rec=null;sonla();try{r?.abort()}catch{}}}
  const sesi=p=>{for(const[id,s]of p.streams)if(id!==p.st.scrId){const t=s.getAudioTracks()[0];if(t&&t.readyState==='live')return t}return null};
  const yay=(id,x,f)=>{push(me,C.name||'Sen',id,x,f);sendAll({t:'cap',id,x:x.slice(0,600),f:f?1:0})};
  /* kesinleşmeden kapanan söz kaybolmasın */
  function sonla(){if(ST.seg&&ST.ara)yay(ST.seg,ST.ara,true);ST.seg='';ST.ara=''}
  Yazi.cikti=(u,id,x,f)=>{if(!C.in)return;if(u===me)yay(id,x,f);else{const p=P.get(u);if(p)push(u,p.name||'Biri',id,x,f)}};
  /* cümle arkadan düzeltildi: ekrandaki ve dökümdeki hâli yerinde değişir */
  function duz(u,id,x){const l=ST.lines.find(l=>l.k===u+':'+id);if(!l||l.t===x)return;const s=ST.spk.get(u),i=s?s.done.lastIndexOf(l.t):-1;if(i>=0)s.done=s.done.slice(0,i)+x+s.done.slice(i+l.t.length);l.t=x;trPaint();paint()}
  Yazi.duzelt=(u,id,x)=>{if(!C.in)return;duz(u,id,x);if(u===me)sendAll({t:'capd',id,x:x.slice(0,600)})};
  let akS='';Akar.degisti=()=>{const a=Akar.st;if(akS==='hazir'&&a!=='hazir')Yazi.akBitti();akS=a;if(C.in){sync();paint()}};Akar.ilerle=()=>{if(ST.want)paint()};
  Yazi.degisti=()=>{if(C.in){sync();paint()}};
  function run(){if(!ST.live||ST.rec)return;const r=new SR();r.lang=lang();r.continuous=true;r.interimResults=true;r.maxAlternatives=4;
    /* eşit olasılıklar arasından görüşmedekilerin adı geçeni seç */
    const ad=[...P.values()].map(p=>(p.name||'').toLocaleLowerCase('tr')).filter(x=>x.length>2),sec=R=>{for(let i=0;i<R.length;i++){const x=R[i].transcript.toLocaleLowerCase('tr');if(ad.some(a=>x.includes(a)))return R[i].transcript}return R[0].transcript};
    r.onresult=e=>{if(ST.rec!==r)return;ST.err=0;let fin='',live='';for(let i=e.resultIndex;i<e.results.length;i++){const res=e.results[i];if(res.isFinal)fin+=sec(res);else live+=res[0].transcript}
      const emit=(x,f)=>{x=x.replace(/\s+/g,' ').trim();if(!x)return;const id=ST.seg||(ST.seg=Math.random().toString(36).slice(2,10));ST.ara=f?'':x;yay(id,x,f);if(f)ST.seg=''};
      emit(fin,true);emit(live,false)};
    r.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'||e.error==='language-not-supported'){ST.err=9;yapamadi()}
      else if(e.error==='network'&&++ST.err===6)yapamadi()};
    r.onend=()=>{if(ST.rec!==r)return;ST.rec=null;sonla();if(ST.err>=6){sync();return}if(ST.live)ST.err?setTimeout(run,1500):run()}; /* Chrome sessizlikte kendini kapatır → hemen yeniden başlat */
    /* 2026-12-26: yeni Chrome'da (available var) SEÇİLİ mikrofonu dinle; yoksa bilgisayarın varsayılan mikrofonunu dinliyordu */
    ST.rec=r;try{typeof SR.available==='function'&&L.raw?r.start(L.raw):r.start()}catch{try{r.start()}catch{ST.rec=null}}}
  async function yapamadi(){sync();if(!ST.want||Yazi.acik||/iniyor|kuruluyor|hazir/.test(Akar.st))return;const n=await Yazi.bak();toast('Burada tarayıcının ses tanıması çalışmıyor — başkalarının altyazısını yine görürsün.',n?'':'Çok doğru altyazı',n?null:()=>settings('alt'),n?0:9000)}
  /* satır ekle / güncelle */
  /* konuşmacı başına akan yazı: bitmiş cümleler + o an söylenen; 5 sn sessizlikten sonra yeni konuşma temiz başlar */
  function push(u,n,id,t,fin){const k=u+':'+id,now=Date.now();let s=ST.spk.get(u);
    if(!s||(!s.live&&now-s.at>5000)){s={n,done:'',live:'',seg:'',at:now,first:s&&now-s.at<12000?s.first:now};ST.spk.set(u,s)}
    s.n=n;if(id!==s.seg){if(s.live&&s.seg)s.done+=' '+s.live;s.live='';s.seg=id}
    if(fin){s.done+=' '+t;s.live='';s.seg=''}else s.live=t;
    if(s.done.length>420){s.done=s.done.slice(-420);s.done=s.done.slice(s.done.indexOf(' ')+1)}s.done=s.done.trim();s.at=now;
    if(fin){const ex=ST.lines.find(l=>l.k===k);if(ex)ex.t=t;else{ST.lines.push({k,u,n,t,at:Date.now()});if(ST.lines.length>3000)ST.lines.shift()}trPaint()}
    paint()}
  function recv(p,m){if(typeof m.id!=='string'||typeof m.x!=='string')return;if(m.t==='capd'){duz(p.id,m.id.slice(0,12),m.x.slice(0,600));return}push(p.id,p.name||'Biri',m.id.slice(0,12),m.x.slice(0,600),!!m.f)}
  /* altyazı: her konuşmacının SABİT satırı — sen hep üstte, diğerleri ilk konuştukları sırayla altta (en çok 2).
     Satır yeniden çizilmez, sadece yazısı değişir; en fazla 2 satır görünür, yeni kelimeler eskileri yukarı iter (alttan sabit). 7 sn susunca solup kapanır. */
  const HUE=u=>{let h=0;for(const c of String(u))h=(h*31+c.charCodeAt(0))%360;return h};
  function paint(){if(ST.raf)return;ST.raf=requestAnimationFrame(()=>{ST.raf=0;const st=$('#stage');let el=$('#cc');
    if(!ST.want||!st){el?.remove();return}
    if(!el){el=document.createElement('div');el.id='cc';el.className='ccap';el.setAttribute('role','log');el.setAttribute('aria-label','Canlı altyazı');el.innerHTML='<p class="cc-h" hidden>Altyazı açık — konuşmalar burada yazıya dökülür</p>';st.append(el)}
    const now=Date.now(),act=[...ST.spk].filter(([u,s])=>now-s.at<7000&&(s.done||s.live)&&(u!==me||self()));
    const mine=act.filter(([u])=>u===me),oth=act.filter(([u])=>u!==me).sort((a,b)=>a[1].first-b[1].first).slice(-2),rows=[...mine,...oth];
    const keep=new Set(rows.map(([u])=>u));
    $$('.cc-r',el).forEach(r=>{if(!keep.has(r.dataset.u)&&!r.classList.contains('out')){r.classList.add('out');setTimeout(()=>r.remove(),RM()?0:320)}});
    let prev=$('.cc-h',el);
    rows.forEach(([u,s])=>{let r=el.querySelector(`.cc-r[data-u="${CSS.escape(u)}"]:not(.out)`);
      if(!r){r=document.createElement('div');r.className='cc-r';r.dataset.u=u;r.innerHTML='<b></b><div class="cap-x"><span></span></div>';if(u!==me)r.style.setProperty('--h',HUE(u));else r.classList.add('me')}
      if(prev.nextElementSibling!==r)prev.after(r);prev=r;
      const nm=u===me?'Sen':s.n;if(r.firstChild.textContent!==nm)r.firstChild.textContent=nm;
      const x=(s.done+(s.live?' '+s.live:'')).trim(),sp=r.querySelector('span');if(sp.textContent!==x)sp.textContent=x;r.classList.toggle('typing',!!s.live)});
    const iner=!ST.live&&(Akar.st==='iniyor'||Akar.st==='kuruluyor'),hint=!rows.length&&(iner||!ST.live&&!P.size),ht=iner?`Altyazı ilk kez hazırlanıyor · %${Akar.yuzde}`:'Altyazı açık — konuşmalar burada yazıya dökülür',hh=$('.cc-h',el);hh.hidden=!hint;if(hh.textContent!==ht)hh.textContent=ht;el.hidden=!rows.length&&!hint;
    clearTimeout(ST.ft);if(rows.length)ST.ft=setTimeout(paint,1000)})}
  /* altyazı açıkken düğme: küçük menü (kendi altyazım, dil, kapat) */
  const CK='<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  function menu(b){Chat.pop(`<div class="pm ccm" role="menu"><button role="menuitemcheckbox" aria-checked="${self()}" data-cc="self">${self()?CK:'<i class="ccm-o"></i>'}Kendi altyazımı göster</button>
      ${LANGS.map(([k,n])=>`<button role="menuitemradio" aria-checked="${lang()===k}" data-cclang="${k}">${lang()===k?CK:'<i class="ccm-o"></i>'}Konuşma dili: ${n}</button>`).join('')}
      <button role="menuitemcheckbox" aria-checked="${notesOn()}" data-cc="notes">${notesOn()?CK:'<i class="ccm-o"></i>'}Benim için not al</button>
      <button role="menuitem" data-cc="sofar">${ic('bolt')}Şu ana kadar ne konuşuldu?</button>
      <button role="menuitem" data-cc="tr">${ic('note')}Dökümü aç</button><button role="menuitem" class="dan" data-cc="off">${ic('x')}Altyazıyı kapat</button></div>`,b,'pmp',true)}
  function setSelf(on){lss('toplanti:ccself',on?'1':'0');paint();toast(on?'Kendi altyazın gösteriliyor':'Kendi altyazın gizlendi — başkaları seninkini yine görür')}
  function toggle(on=!ST.want){ST.want=on;if(on){Yazi.bak().then(n=>{if(ST.want)haber(!n)});ST.code=C.code;try{ST.chat=callDM()||C.code}catch{ST.chat=C.code}if(!ST.t0)ST.t0=Date.now()}
    bcast();sync();paint();paintDock()}
  function haber(olur){const s=kac()?' Geç katılan, konuşulanların özetini isteyebilir.':'';if(/iniyor|kuruluyor|hazir/.test(Akar.st)){toast((Akar.hazir?'Altyazı açık. Sesin bu bilgisayardan çıkmadan yazıya dökülür.':ST.live?'Altyazı açık. Hızlı altyazı bir kez iniyor (75 MB); o gelene kadar tarayıcınınki (Google) yazar.':'Altyazı bir kez iniyor (75 MB), birazdan yazmaya başlar.')+s);return}if(Yazi.acik){toast((Yazi.hazir?'Altyazı açık — sesin bu bilgisayardan çıkmadan yazıya dökülür.':'Altyazı açık — çok doğru altyazı hazırlanıyor.')+s);return}
    toast((SR&&ST.err<6?'Altyazı açık — konuşmalar tarayıcının ses tanımasıyla (Google) yazıya dökülür.':'Altyazı açık. Bu cihaz senin konuşmanı yazıya dökemiyor; başkalarınınkini görürsün.')+s,olur?'Daha doğru yap':'',olur?()=>settings('alt'):null,olur?9000:0)}
  /* ── kaçırdıklarım (2026-12-26, kullanıcı): geç katılana o ana kadarki konuşmanın özeti. Altyazıyı açan `dk` (satır sayısı) duyurur;
     geç gelen isterse {t:'kac'} → döküm parçaları {t:'kacd',i,n,x} yalnız ona gider, özet onun cihazında çıkar. Ayar toplanti:cckac. ── */
  const kac=()=>lsg('toplanti:cckac',1)!==0,veren=()=>[...P.values()].filter(p=>p.st.dk>=5&&!p.ini&&p.dc.readyState==='open').sort((a,b)=>b.st.dk-a.st.dk);
  const teklif=()=>!ST.miss&&!ST.far&&veren().length>0;
  function gec(p){if(ST.sor||!C.in||p.ini||!(p.st.dk>=5)||Date.now()-C.t0>3e4)return;ST.sor=1;const dk=Math.round((Date.now()-p.st.t0)/6e4);
    setTimeout(()=>{if(C.in&&teklif())toast(dk>1&&dk<600?`${dk} dakikadır konuşuyorlar. Kaçırdıklarını özetleyeyim mi?`:'Sen gelmeden konuşulanları özetleyeyim mi?','Kaçırdıklarım',()=>sofar(),14e3)},1800)}
  function iste(){const L=veren();return(async()=>{for(const p of L.slice(0,3)){const x=await new Promise(r=>{const t=setTimeout(()=>{ST.al=null;r('')},6000);ST.al={p:p.id,b:[],son:x=>{clearTimeout(t);ST.al=null;r(x)}};try{p.dc.send(JSON.stringify({t:'kac'}))}catch{clearTimeout(t);ST.al=null;r('')}});if(x)return x}return''})()}
  function kacAl(p,m){if(m.t==='kac'){if(!ST.want||!kac()||!ST.lines.length||Date.now()-(ST.ver.get(p.id)||0)<2e4)return;ST.ver.set(p.id,Date.now());const x=dump().slice(-40000),n=Math.ceil(x.length/12000);
      for(let i=0;i<n;i++)try{p.dc.send(JSON.stringify({t:'kacd',i,n,x:x.slice(i*12000,i*12000+12000)}))}catch{return}toast(`${p.name||'Biri'} kaçırdıklarının özetini aldı`);return}
    const a=ST.al;if(!a||a.p!==p.id||typeof m.x!=='string'||!(m.n>0&&m.n<=4)||!(m.i>=0&&m.i<m.n))return;a.b[m.i|0]=m.x.slice(0,12000);if(a.b.filter(x=>x!=null).length===m.n)a.son(a.b.join(''))}
  /* ── döküm ── */
  const hm=t=>new Date(t).toLocaleTimeString('tr',{hour:'2-digit',minute:'2-digit'});
  const txt=()=>`Toplantı ${ST.code?fmtCode(ST.code):''} · ${new Date(ST.t0||Date.now()).toLocaleString('tr')}\n\n`+(ST.sum?'ÖZET\n'+ST.sum+'\n\nDÖKÜM\n':'')+ST.lines.map(l=>`[${hm(l.at)}] ${l.u===me?(C.name||'Ben'):l.n}: ${l.t}`).join('\n');
  function trHTML(){const has=ST.lines.length;
    return`<div class="tr">${!ST.want&&!has?`<div class="tr-e"><b>Toplantı dökümü</b><p>Altyazıyı açınca konuşulanlar burada yazıya dökülür. Sonra tek dokunuşla özetini çıkarabilirsin. Döküm görüşmedekilerin cihazında kalır.</p><button class="btn pri" data-cc="on">${ic('cc')}Altyazıyı aç</button></div>`:''}
      ${C.in&&teklif()&&!ST.farBusy?`<button class="btn sec tr-k" data-cc="sofar">${ic('bolt')}Kaçırdıklarımı özetle</button>`:''}
      <label class="tr-nt"><input type="checkbox" data-cc="notes" ${notesOn()?'checked':''}><span><b>Benim için not al</b><small>Görüşme bitince özet ve yapılacaklar bu görüşmenin sohbetine kendiliğinden gönderilir.</small></span></label>
      ${ST.far||ST.farBusy?`<div class="tr-s tr-far"><b>Şu ana kadar</b>${ST.farBusy?'<p class="tr-w">Toparlanıyor…</p>':`<div class="tr-st">${md(ST.far)}</div>`}</div>`:''}
      ${ST.sum||ST.sumBusy?`<div class="tr-s"><b>Özet</b>${ST.sumBusy?'<p class="tr-w">Özetleniyor…</p>':`<div class="tr-st">${md(ST.sum)}</div>`}</div>`:''}
      <div class="tr-l" id="trl">${ST.lines.map(l=>`<p><span><b>${esc(l.u===me?'Sen':l.n)}</b><time>${hm(l.at)}</time></span>${esc(l.t)}</p>`).join('')||(ST.want?'<p class="tr-w">Konuşma bekleniyor…</p>':'')}</div>
      ${has?`<div class="tr-a"><button class="btn pri" data-cc="sum" ${ST.sumBusy?'disabled':''}>${ic('bolt')}${ST.sum?'Yeniden özetle':'Özetle'}</button>${C.in?`<button class="btn sec" data-cc="sofar" ${ST.farBusy?'disabled':''}>Şu ana kadar</button>`:''}${ST.sum&&chatKey()?`<button class="btn sec" data-cc="post" aria-label="Özeti sohbete gönder" data-tip="Özeti sohbete gönder">${ic('send')}</button>`:''}<button class="btn sec" data-cc="copy" aria-label="Kopyala" data-tip="Kopyala">${ic('copy')}</button><button class="btn sec" data-cc="dl" aria-label="İndir" data-tip="Metin dosyası olarak indir">${ic('dl')}</button></div><p class="tr-n">${esc(prov().note)}</p>`:''}
      <div class="tr-lg seg" role="radiogroup" aria-label="Konuşma dili">${LANGS.map(([k,n])=>`<button data-cclang="${k}" aria-pressed="${lang()===k}">${n}</button>`).join('')}</div></div>`}
  function trPaint(){const b=$('#sdt');if(!b)return;const l=$('#trl');const end=!l||l.scrollHeight-l.scrollTop-l.clientHeight<60;b.innerHTML=trHTML();const l2=$('#trl');if(l2&&end)l2.scrollTop=l2.scrollHeight}
  const fm=x=>esc(x).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
  const md=s=>{let h='',ul=false;for(const raw of String(s).split('\n')){const l=raw.trim(),m=l.match(/^(?:[-*•]|\d+[.)])\s+(.*)/);
      if(m){if(!ul){h+='<ul>';ul=true}h+='<li>'+fm(m[1])+'</li>'}else{if(ul){h+='</ul>';ul=false}if(l)h+='<p>'+fm(l.replace(/^#+\s*/,''))+'</p>'}}return h+(ul?'</ul>':'')};
  /* özet: hangi yapay zekâ */
  function prov(){const g=lsg('ai:gemini',''),c=lsg('netlestir:key','');return g?{k:'gem',key:g,note:'Özet senin Gemini anahtarınla çıkarılır.'}:c?{k:'cl',key:c,note:'Özet senin Claude anahtarınla çıkarılır.'}:{k:'free',note:'Anahtar yok: özet için döküm ücretsiz Pollinations hizmetine gönderilir.'}}
  const SYS='Sen bir toplantı asistanısın. Sana verilen toplantı dökümünü Türkçe özetle. Biçim: önce 1–2 cümlelik genel özet; sonra **Konular** (madde), **Kararlar** (madde, yoksa yazma), **Yapılacaklar** (madde: kim — ne, yoksa yazma). Sadece dökümde geçenleri yaz, uydurma. Döküm ses tanımadan geldiği için yazım hataları olabilir; anlamı düzelterek yaz.';
  async function gem(key,prompt,sys=SYS){let m=lsg('toplanti:gemm','');
    if(!m){try{const j=await(await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200',{headers:{'x-goog-api-key':key}})).json();
        const v=n=>{const x=n.match(/gemini-(\d+(?:\.\d+)?)/);return(x?+x[1]:0)-(/preview|exp/.test(n)?.01:0)};
        m=(j.models||[]).filter(x=>/flash/.test(x.name)&&!/lite|image|tts|live|audio|embed|thinking|8b/.test(x.name)&&(x.supportedGenerationMethods||[]).includes('generateContent')).map(x=>x.name.replace('models/','')).sort((a,b)=>v(b)-v(a))[0]}catch{}
      m=m||'gemini-2.5-flash'}
    const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`,{method:'POST',headers:{'content-type':'application/json','x-goog-api-key':key},
      body:JSON.stringify({systemInstruction:{parts:[{text:sys}]},contents:[{role:'user',parts:[{text:prompt}]}],generationConfig:{temperature:.3,maxOutputTokens:2000}})});
    const j=await r.json().catch(()=>({}));if(!r.ok){lss('toplanti:gemm','');throw new Error(j.error?.message||'Gemini cevap vermedi')}lss('toplanti:gemm',m);
    return(j.candidates?.[0]?.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||'').join('').trim()}
  async function claude(key,prompt,sys=SYS){const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},
      body:JSON.stringify({model:(lsg('netlestir:cfg',{})||{}).model||'claude-sonnet-5-5',max_tokens:2000,system:sys,messages:[{role:'user',content:prompt}]})});
    const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j?.error?.message||'Claude cevap vermedi');return(j.content||[]).map(c=>c.text||'').join('').trim()}
  async function free(prompt,sys=SYS){const body=JSON.stringify({model:'openai',messages:[{role:'system',content:sys},{role:'user',content:prompt}]});
    for(const u of['https://text.pollinations.ai/openai','https://gen.pollinations.ai/v1/chat/completions']){try{const c=new AbortController(),t=setTimeout(()=>c.abort(),60000);
      const r=await fetch(u,{method:'POST',headers:{'content-type':'application/json'},body,signal:c.signal});clearTimeout(t);if(!r.ok)continue;const j=await r.json();const s=j.choices?.[0]?.message?.content?.trim();if(s)return s}catch{}}
    throw new Error('Ücretsiz özet hizmeti şu an cevap vermedi')}
  async function summarize(){if(ST.sumBusy||!ST.lines.length)return;ST.sumBusy=true;repaint();
    const d=ST.lines.map(l=>`${l.u===me?(C.name||'Ben'):l.n}: ${l.t}`).join('\n').slice(-60000),p=prov(),prompt='Toplantı dökümü:\n\n'+d;
    try{ST.sum=p.k==='gem'?await gem(p.key,prompt):p.k==='cl'?await claude(p.key,prompt):await free(prompt);if(!ST.sum)throw new Error('Boş cevap geldi')}
    catch(e){toast('Özet çıkarılamadı: '+String(e.message||e).slice(0,140))}ST.sumBusy=false;repaint()}
  const ask=(sys,prompt)=>{const p=prov();return p.k==='gem'?gem(p.key,prompt,sys):p.k==='cl'?claude(p.key,prompt,sys):free(prompt,sys)};
  const dump=()=>ST.lines.map(l=>`${l.u===me?(C.name||'Ben'):l.n}: ${l.t}`).join('\n');
  const FAR='Toplantıya geç katılan ya da bir anlığına ayrılan birine şu ana kadar konuşulanları Türkçe, 3–6 kısa maddeyle anlat (en önemlisi önce). Karar ya da görev çıktıysa onları da madde olarak yaz. Sadece dökümde geçenleri yaz, uydurma.';
  async function sofar(){if(ST.farBusy)return;if(!ST.miss&&veren().length){ST.farBusy=true;if(C.in&&C.side!=='tr')try{sideOpen('tr')}catch{}repaint();ST.miss=await iste();ST.farBusy=false;repaint();if(!C.in)return}
    const D=()=>[ST.miss,dump()].filter(Boolean).join('\n');if(!D()){toast(ST.want?'Henüz yazıya dökülen konuşma yok — biraz konuşulunca tekrar dene':'Önce altyazıyı aç: konuşulanlar yazıya dökülünce özetlerim','Altyazıyı aç',()=>toggle(true));return}
    ST.farBusy=true;if(C.in&&C.side!=='tr')try{sideOpen('tr')}catch{}repaint();
    try{ST.far=await ask(FAR,'Toplantı dökümü (şu ana kadar):\n\n'+D().slice(-40000));if(!ST.far)throw new Error('Boş cevap geldi')}
    catch(e){console.warn('özet',e);ST.far='Özet şu an çıkarılamadı. Son konuşulanlar:\n'+D().split('\n').slice(-8).map(l=>'- '+l).join('\n')}ST.farBusy=false;repaint()}
  /* özeti sohbete gönder (sohbette ** işaretleri görünmesin) */
  function post(quiet){const k=chatKey();if(!ST.sum||!k)return false;const d=new Date(ST.t0||Date.now());
    const t=('📝 Toplantı notları · '+d.toLocaleDateString('tr',{day:'numeric',month:'long'})+' '+hm(d)+'\n\n'+ST.sum.replace(/\*\*(.+?)\*\*/g,'$1').replace(/^#+\s*/gm,'')).slice(0,3800);
    try{Chat.send(k,t);ST.posted=true;if(!quiet)toast('Notlar sohbete gönderildi');return true}catch{if(!quiet)toast('Sohbete gönderilemedi');return false}}
  function setNotes(on){lss('toplanti:ccnotes',on?'1':'0');if(on&&C.in&&!ST.want)toggle(true);repaint();
    if(on)toast('Not alıyorum 📝 — görüşme bitince özet ve yapılacaklar sohbete gelir. Döküm yapay zekâya özet için gönderilir ('+(prov().k==='free'?'ücretsiz Pollinations':prov().k==='gem'?'Gemini':'Claude')+').')}
  function repaint(){trPaint();const s=$('.trs-b');if(s)s.innerHTML=trHTML()}
  /* görüşme bittikten sonra: döküm penceresi */
  function sheet(){$('.sh-bg.trs')?.remove();const bg=document.createElement('div');bg.className='sh-bg trs';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label','Toplantı dökümü');
    bg.innerHTML=`<div class="sh"><div class="sh-h"><b>Toplantı dökümü</b><button class="sd-x" data-cc="x" aria-label="Kapat">${ic('x')}</button></div><div class="sh-b trs-b">${trHTML()}</div></div>`;
    document.body.append(bg);if(!RM())$('.sh',bg).animate([{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0'}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'});
    const key=e=>{if(e.key==='Escape'){outAnim(bg);removeEventListener('keydown',key)}};addEventListener('keydown',key);bg.addEventListener('click',e=>{if(e.target===bg){outAnim(bg);removeEventListener('keydown',key)}})}
  document.addEventListener('click',async e=>{const b=e.target.closest('[data-cc],[data-cclang]');if(!b)return;
    if(b.dataset.cclang){lss('toplanti:cclang',b.dataset.cclang);try{ST.rec?.abort()}catch{}if(C.in)sync();repaint();if(b.closest('.pmp'))Chat.closePop();return}
    const a=b.dataset.cc;if(a==='on')toggle(true);else if(a==='off'){Chat.closePop();toggle(false)}else if(a==='self'){Chat.closePop();setSelf(!self())}else if(a==='tr'){Chat.closePop();if(C.side!=='tr')sideOpen('tr')}else if(a==='sum')summarize();else if(a==='sofar'){if(b.closest('.pmp'))Chat.closePop();sofar()}else if(a==='post')post();else if(a==='kac'){const v=!kac();lss('toplanti:cckac',v?1:0);b.setAttribute('aria-checked',String(v));if(C.in)bcast()}else if(a==='notes'){if(b.closest('.pmp'))Chat.closePop();setNotes(b.type==='checkbox'?b.checked:!notesOn())}
    else if(a==='copy'){try{await navigator.clipboard.writeText(txt());toast('Döküm kopyalandı')}catch{toast('Kopyalanamadı')}}
    else if(a==='dl'){const u=URL.createObjectURL(new Blob([txt()],{type:'text/plain;charset=utf-8'})),x=document.createElement('a');x.href=u;x.download=`toplanti-${new Date(ST.t0||Date.now()).toISOString().slice(0,16).replace(/[T:]/g,'-')}.txt`;x.click();setTimeout(()=>URL.revokeObjectURL(u),3000)}
    else if(a==='x')b.closest('.sh-bg')?.remove()});
  /* görüşme bitti: tanıma durur, döküm kalır (bir sonraki görüşmede sıfırlanır) */
  function end(){if(!ST.chat)try{ST.chat=callDM()||C.code}catch{}ST.want=false;sync();Yazi.dinlen();clearInterval(ST.iv);$('#cc')?.remove();
    if(notesOn()&&ST.lines.length>=3&&!ST.posted)(async()=>{await summarize();if(ST.sum&&post(true))toast('📝 Toplantı notların sohbete gönderildi')})()}
  function reset(){ST.lines=[];ST.spk.clear();ST.sum='';ST.far='';ST.miss='';ST.sor=0;ST.al=null;ST.ver=new Map();ST.ct=null;ST.posted=false;ST.chat='';ST.t0=0;ST.told.clear();ST.err=0;if(notesOn())setTimeout(()=>{if(C.in&&!ST.want)toggle(true)},1500)}
  return{gec,kacAl,get ct(){return can()?1:0},get dk(){return ST.want&&kac()?ST.lines.length:0},ask,kim:()=>prov().k,sofar,post,setNotes,get notes(){return notesOn()},toggle,menu,sync,recv,paint,trHTML,trPaint,sheet,end,reset,get on(){return ST.want},get has(){return ST.lines.length>0},get live(){return ST.live},__t:ST}})();
