/* 🇬🇧 Gemini — şikayetleri anlaşılır İngilizceye çevirir (2026-12-11, Mokoko: “şikayetler grubuna yazılanları İngilizce anlaşılır yazacak bir Gemini API key bölmesi ekle”).
   Anahtarlar SADECE bu cihazda (localStorage toplanti:gemk) — repoya, buluta, HTML'e yazılmaz. 1–6 anahtar: biri kotaya/hataya takılırsa sıradakine geçer (bekleme süresi).
   Gem.en(id,text) → Promise<string|null>; sonuç toplanti:gemen önbelleğinde (id → metin). Gem.panel(anchor) anahtar bölmesini açar. */
const Gem=(()=>{
  const KK='toplanti:gemk',KC='toplanti:gemen2',KO='toplanti:gemon',MAX=6;
  /* model: en yeni Flash (cc.js ile aynı seçim, toplanti:gemm ortak önbellek) */
  let MODEL=null;
  async function model(k){if(MODEL)return MODEL;let m='';try{m=JSON.parse(localStorage.getItem('toplanti:gemm'))||''}catch{m=localStorage.getItem('toplanti:gemm')||''}
    if(!m){try{const j=await(await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200',{headers:{'x-goog-api-key':k}})).json();const v=n=>{const x=n.match(/gemini-(\d+(?:\.\d+)?)/);return(x?+x[1]:0)-(/preview|exp/.test(n)?.01:0)};
      m=(j.models||[]).filter(x=>/flash/.test(x.name)&&!/lite|image|tts|live|audio|embed|thinking|8b/.test(x.name)&&(x.supportedGenerationMethods||[]).includes('generateContent')).map(x=>x.name.replace('models/','')).sort((a,b)=>v(b)-v(a))[0]||''}catch{}}
    return MODEL=m||'gemini-2.5-flash'}
  const get=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch{return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
  const KRX=/^[A-Za-z0-9_.\-]{20,200}$/;/* AIza… ve yeni “AQ.…” anahtarlar (ikisi de x-goog-api-key başlığıyla çalışır) */
  const own=()=>(get(KK,[])||[]).filter(k=>typeof k==='string'&&KRX.test(k)).slice(0,MAX);
  /* kendi anahtarların + sitenin ortak Gemini anahtarı (ai:gemini, Döküm özeti de bunu kullanır) */
  const keys=()=>{const K=own();let g='';try{g=String(JSON.parse(localStorage.getItem('ai:gemini'))||'')}catch{g=localStorage.getItem('ai:gemini')||''}return g&&KRX.test(g)&&!K.includes(g)?[...K,g]:K};
  let C=null;const cache=()=>C||(C=new Map(get(KC,[])));
  const cool=new Map();let rr=0,busy=0;const Q=[],wait=new Map();
  /* 2026-12-10 (kullanıcı: “çeviri hem çok yavaş hem doğru dürüst çeviremiyor”): ÖZET DEĞİL, birebir doğal çeviri (eski istem “en çok 3 cümle” deyip kısaltıyordu);
     düşünme KAPALI (`thinkingConfig`: 3.x minimal, 2.5 bütçe 0 — model reddederse `NOTHINK` ile ayarsız), mesajlar 10'arlı TEK istekte (JSON dizi, `responseSchema`),
     eski kötü çeviriler yeni önbellek anahtarıyla (`KC` gemen2) yeniden çevrilir. */
  const PROMPT='You are a professional Turkish→English translator. The input is a JSON array of short chat messages: bug reports and suggestions written by users of "Toplantı", a Turkish chat and video-call app (groups, direct messages, calls, screen sharing, camera, microphone, notifications, GIFs, emojis, themes, mini games). '+
    'Translate EACH message into natural, fluent English that a developer understands immediately. Be faithful: keep every detail, number, name, @handle, quoted text, tone and intent; never summarize, shorten, merge, explain or add anything. '+
    'Users type fast: understand typos, missing Turkish letters (i/s/g/u/o/c for ı/ş/ğ/ü/ö/ç), joined words, slang and abbreviations (mk, aq, slm, tmm, bi, cok, gelmio = gelmiyor). '+
    'Useful terms: görüşme/arama = call, ekran paylaşımı = screen sharing, sohbet = chat, grup = group, bildirim = notification, ses = audio/sound, takılıyor/donuyor/kasıyor = lags/freezes, açılmıyor = does not open, gitmiyor/gelmiyor = is not sent/does not arrive, kayıyor/taşıyor = overflows, ayarlar = settings, profil = profile, tema = theme, düğme/buton = button. '+
    'If a message is already English, return it with spelling fixed. Return ONLY a JSON array of strings with exactly one translation per input, in the same order.';
  const NOTHINK=new Set(),thinkCfg=M=>NOTHINK.has(M)?null:/gemini-[3-9]/.test(M)?{thinkingLevel:'minimal'}:/2\.5/.test(M)?{thinkingBudget:0}:null;
  let LE='';
  /* texts: dizi → aynı sırada çeviri dizisi */
  async function callMany(texts){LE='';const K=keys();if(!K.length)throw new Error('nokey');const inp=JSON.stringify(texts.map(t=>String(t).slice(0,1500)));
    for(let n=0;n<K.length+1;n++){const i=(rr+n)%K.length,k=K[i];if((cool.get(k)||0)>Date.now())continue;
      let r;const M=await model(k),tc=thinkCfg(M);const gc={temperature:.15,maxOutputTokens:Math.min(8192,400+texts.length*500),responseMimeType:'application/json',responseSchema:{type:'ARRAY',items:{type:'STRING'}}};if(tc)gc.thinkingConfig=tc;
      const body=JSON.stringify({systemInstruction:{parts:[{text:PROMPT}]},contents:[{role:'user',parts:[{text:inp}]}],generationConfig:gc});
      try{r=await ep(k,M,body)}
      catch(e){LE=e.name==='AbortError'?'Gemini çok geç cevap verdi':'bağlantı kurulamadı';cool.set(k,Date.now()+15e3);continue}
      if(!r.ok){let msg='';try{const j=await r.clone().json();msg=String(j?.error?.message||'')}catch{}LE=r.status+(msg?' — '+msg.slice(0,160):'');
        if(r.status===400&&tc&&/think/i.test(msg)){NOTHINK.add(M);n--;continue}}
      if(r.status===429||r.status>=500){cool.set(k,Date.now()+(r.status===429?60e3:15e3));continue}
      if(r.status===404){MODEL=null;try{localStorage.removeItem('toplanti:gemm')}catch{}cool.set(k,Date.now()+3e3);continue}
      if(r.status===400||r.status===401||r.status===403){cool.set(k,Date.now()+10*60e3);continue}
      if(!r.ok)continue;rr=(i+1)%K.length;
      const j=await r.json().catch(()=>null),t=(j?.candidates?.[0]?.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||'').join('').trim();
      let a=null;try{a=JSON.parse(t.replace(/^```(?:json)?\s*|\s*```$/g,''))}catch{}
      if(Array.isArray(a)&&a.length===texts.length&&a.every(x=>typeof x==='string'))return a.map(x=>x.trim());
      if(texts.length===1&&t&&!/^\s*[\[{]/.test(t))return[t];LE='cevap biçimi bozuk';}
    throw new Error('allfail')}
  /* uç noktalar: 1) x-goog-api-key 2) ?key= 3) Vertex AI express (AQ.… anahtarlar bazı hesaplarda sadece birinde çalışıyor); çalışan anahtar başına hatırlanır */
  const EPV=new Map(),U=(M,i,k)=>i<2?`https://generativelanguage.googleapis.com/v1beta/models/${M}:generateContent${i===1?'?key='+encodeURIComponent(k):''}`:`https://aiplatform.googleapis.com/v1/publishers/google/models/${M}:generateContent?key=${encodeURIComponent(k)}`;
  async function ep(k,M,body){let last;
    for(let i=EPV.get(k)??0;i<3;i++){const ac=new AbortController(),to=setTimeout(()=>ac.abort(),9000);
      try{last=await fetch(U(M,i,k),{method:'POST',headers:i===0?{'Content-Type':'application/json','x-goog-api-key':k}:{'Content-Type':'application/json'},body,signal:ac.signal})}finally{clearTimeout(to)}
      if(last.ok){EPV.set(k,i);break}
      /* sadece anahtar/yetki hatasında öbür yolu dene (kota, model, biçim hatası aynı kalır) */
      const auth=last.status===401||last.status===403||(last.status===400&&/API.?key/i.test(await last.clone().text().catch(()=>'')));if(!auth)break}
    return last}
  /* ── anahtarsız yedek (2026-12-10, kullanıcı: “gemini çalışmıyor, kesin çözüm, hızlı çeviri”): Gemini yoksa/çalışmazsa
     Google Çeviri (translate.googleapis.com gtx, CORS açık) → Chrome'un cihazdaki çevirmeni (Translator API, indirilmişse) → MyMemory.
     Gemini bir kez düşerse 5 dk denenmez → bekleme yok, çeviri anında gelir. */
  let GDOWN=0,SRC='';
  const tmo=(p,ms)=>Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(new Error('tmo')),ms))]);
  async function gtx(t){const r=await tmo(fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q='+encodeURIComponent(t)),6000);if(!r.ok)throw new Error('gtx '+r.status);
    const j=await r.json();const o=(j?.[0]||[]).map(x=>x?.[0]||'').join('').trim();if(!o)throw new Error('gtx boş');return o}
  let TRN=null;async function chromeTr(t){const T=self.Translator;if(!T?.create)throw new Error('yok');
    /* availability/create bazı tarayıcılarda hiç dönmüyor → süre sınırı (yoksa çeviri “…”da takılıyordu) */
    if(TRN===false)throw new Error('yok');if(!TRN){try{if(await tmo(T.availability({sourceLanguage:'tr',targetLanguage:'en'}),2500)!=='available')throw 0;TRN=await tmo(T.create({sourceLanguage:'tr',targetLanguage:'en'}),3000)}catch(e){TRN=false;throw new Error('yok')}}
    const o=String(await tmo(TRN.translate(t),6000)||'').trim();if(!o)throw new Error('boş');return o}
  async function mym(t){const r=await tmo(fetch('https://api.mymemory.translated.net/get?langpair=tr|en&q='+encodeURIComponent(t.slice(0,480))),7000);const j=await r.json();
    const o=String(j?.responseData?.translatedText||'').trim();if(!o||j?.responseStatus!=200||/MYMEMORY WARNING|QUERY LENGTH/i.test(o))throw new Error('mym');return o}
  async function free(t){for(const [n,f] of [['Google Çeviri',gtx],['Chrome çevirmeni',chromeTr],['MyMemory',mym]]){try{const o=await f(t);SRC=n;return o}catch{}}return null}
  /* önce Gemini (anahtar varsa ve düşmemişse), olmazsa ücretsiz çevirmen — her mesaj tek tek doldurulur */
  async function translate(texts){if(keys().length&&GDOWN<Date.now()){try{const a=await callMany(texts);SRC='Gemini';return a}catch(e){if(e.message!=='nokey')GDOWN=Date.now()+5*60e3}}
    return Promise.all(texts.map(t=>free(String(t).slice(0,1500))))}
  const call=t=>callMany([t]).then(a=>a[0]);
  let tm=0;
  function pump(){clearTimeout(tm);tm=setTimeout(()=>{while(busy<2&&Q.length){const B=Q.splice(0,10);busy++;
    translate(B.map(x=>x[1])).then(a=>{const c=cache();B.forEach(([id],i)=>{if(a[i]){c.set(id,a[i]);fire(id,a[i])}else fire(id,null)});put(KC,[...c].slice(-600))},
      ()=>B.forEach(([id])=>fire(id,null))).finally(()=>{busy--;if(Q.length)pump()})}},60)}
  function fire(id,t){const w=wait.get(id)||[];wait.delete(id);w.forEach(f=>f(t));try{dispatchEvent(new CustomEvent('gem-en',{detail:{id,t}}))}catch{}}
  function en(id,text){const c=cache();if(c.has(id))return Promise.resolve(c.get(id));if(!String(text||'').trim())return Promise.resolve(null);
    return new Promise(res=>{const w=wait.get(id);if(w){w.push(res);return}wait.set(id,[res]);Q.push([id,text]);pump()})}
  const has=id=>cache().has(id),peek=id=>cache().get(id);
  /* anahtarsız da çalışır (yedek çevirmen) → varsayılan AÇIK */
  const on=()=>!!get(KO,true);
  const ready=()=>true;
  const mask=k=>k.slice(0,6)+'…'+k.slice(-4);
  /* anahtar bölmesi: ekle / sil / dene / İngilizce aç-kapa */
  function panel(){const keys=own;document.querySelector('.gm-sh')?.remove();const sh=document.createElement('div');sh.className='gm-sh';sh.setAttribute('role','dialog');sh.setAttribute('aria-modal','true');sh.setAttribute('aria-label','Gemini');
    const paint=msg=>{const K=keys();sh.innerHTML=`<div class="gm-c"><div class="gm-h"><b>🇬🇧 Gemini — İngilizce şikayetler</b><button type="button" class="gm-x" data-gmn="x" aria-label="Kapat">✕</button></div>
      <p class="gm-p">Şikayet ve Öneriler grubundaki mesajlar Gemini ile anlaşılır İngilizceye çevrilir. Anahtarlar <b>yalnız bu cihazda</b> saklanır, kimseyle paylaşılmaz. En fazla ${MAX} anahtar: biri kotaya takılırsa sıradaki kullanılır.</p>
      <p class="gm-p">Anahtar yoksa ya da Gemini çalışmazsa çeviri kendiliğinden <b>Google Çeviri</b> ile yapılır — İngilizce her zaman gelir.</p>
      <label class="gm-sw"><input type="checkbox" data-gmn="on" ${get(KO,true)?'checked':''}><span>Şikayetlerin altında İngilizcesini göster</span></label>
      ${(()=>{try{return localStorage.getItem('ai:gemini')}catch{}})()?'<p class="gm-p">Sitedeki ortak Gemini anahtarın da yedek olarak kullanılır.</p>':''}<ul class="gm-l">${K.map((k,i)=>`<li><code>${mask(k)}</code><span class="gm-s">${(cool.get(k)||0)>Date.now()?'beklemede':'hazır'}</span><button type="button" data-gmn="del" data-i="${i}" aria-label="Anahtarı sil">Sil</button></li>`).join('')||'<li class="gm-e">Henüz anahtar yok.</li>'}</ul>
      ${K.length<MAX?`<form class="gm-f" data-gmn="add"><input type="password" autocomplete="off" spellcheck="false" placeholder="Gemini API anahtarı (AQ.… ya da AIza…)" aria-label="Gemini API anahtarı" maxlength="120"><button type="submit">Ekle</button></form>`:''}
      <div class="gm-a"><button type="button" data-gmn="test" ${ready()?'':'disabled'}>Dene</button><a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Anahtar al ↗</a></div>
      <p class="gm-m" role="status">${msg||''}</p></div>`};
    paint();document.body.append(sh);
    sh.addEventListener('click',async e=>{if(e.target===sh){sh.remove();return}const b=e.target.closest('[data-gmn]');if(!b)return;const a=b.dataset.gmn;
      if(a==='x')sh.remove();
      else if(a==='del'){const K=keys();K.splice(+b.dataset.i,1);put(KK,K);if(!K.length)put(KO,false);paint('Anahtar silindi.');ch()}
      else if(a==='test'){b.disabled=true;paint('Deneniyor…');const q='ekran paylaşınca ses gitmiyo arkadaş duymuyo',E=x=>String(x).replace(/[<>&]/g,'');let gm='';
        if(keys().length){try{const t=await call(q);GDOWN=0;paint('✓ Gemini çalışıyor: “'+E(t)+'”');return}catch(er){gm='Gemini çalışmadı'+(LE?': '+E(LE):'')+'. '}}
        const t=await free(q);paint(t?`${gm}✓ ${SRC} ile çeviriyor: “${E(t)}”`:gm+'✗ Hiçbir çevirmene ulaşılamadı — internet bağlantını kontrol et.')}});
    sh.addEventListener('change',e=>{if(e.target.dataset.gmn==='on'){put(KO,e.target.checked);ch()}});
    sh.addEventListener('submit',e=>{e.preventDefault();const i=e.target.querySelector('input'),v=i.value.replace(/^\s*(x-goog-api-key|key|GEMINI_API_KEY)\s*[:=]\s*/i,'').replace(/[\s"'`]/g,'');
      if(!KRX.test(v)){paint('Bu bir API anahtarına benzemiyor.');return}const K=keys();if(K.includes(v)){paint('Bu anahtar zaten ekli.');return}
      K.push(v);put(KK,K.slice(0,MAX));if(K.length===1)put(KO,true);paint('✓ Anahtar eklendi.');ch()});
    addEventListener('keydown',function k(e){if(!sh.isConnected){removeEventListener('keydown',k);return}if(e.key==='Escape'){sh.remove();removeEventListener('keydown',k)}});
    setTimeout(()=>sh.querySelector('input[type=password],.gm-x')?.focus(),30)}
  const ch=()=>{try{dispatchEvent(new CustomEvent('gem-change'))}catch{}};
  /* 🐾 görsel → JSON (mini karakter: pets.js fotoğraftan uyarlama). b64 = base64 JPEG; schema = responseSchema; null/hata → çağıran cihazda analiz yapar */
  async function vision(prompt,b64,mime,schema){const K=keys();if(!K.length)throw new Error('nokey');const body0=tc=>{const gc={temperature:.2,maxOutputTokens:600,responseMimeType:'application/json'};if(schema)gc.responseSchema=schema;if(tc)gc.thinkingConfig=tc;
      return JSON.stringify({contents:[{role:'user',parts:[{text:prompt},{inline_data:{mime_type:mime||'image/jpeg',data:b64}}]}],generationConfig:gc})};
    for(let n=0;n<K.length;n++){const i=(rr+n)%K.length,k=K[i];if((cool.get(k)||0)>Date.now())continue;const M=await model(k);let r;
      try{r=await ep(k,M,body0(thinkCfg(M)))}catch{cool.set(k,Date.now()+15e3);continue}
      if(r.status===400&&thinkCfg(M)&&/think/i.test(await r.clone().text().catch(()=>''))){NOTHINK.add(M);try{r=await ep(k,M,body0(null))}catch{continue}}
      if(r.status===429||r.status>=500){cool.set(k,Date.now()+(r.status===429?60e3:15e3));continue}
      if(!r.ok)continue;const j=await r.json().catch(()=>null),t=(j?.candidates?.[0]?.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||'').join('').trim();
      try{return JSON.parse(t.replace(/^```(?:json)?\s*|\s*```$/g,''))}catch{}}
    throw new Error('allfail')}
  return{en,has,peek,on,ready,panel,vision,get count(){return keys().length}}})();
