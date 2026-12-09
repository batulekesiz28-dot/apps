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
      try{r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${M}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':k},
        body:JSON.stringify({systemInstruction:{parts:[{text:PROMPT}]},contents:[{role:'user',parts:[{text:inp}]}],generationConfig:gc})})}
      catch(e){LE='bağlantı kurulamadı';cool.set(k,Date.now()+15e3);continue}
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
  const call=t=>callMany([t]).then(a=>a[0]);
  let tm=0;
  function pump(){clearTimeout(tm);tm=setTimeout(()=>{while(busy<2&&Q.length){const B=Q.splice(0,10);busy++;
    callMany(B.map(x=>x[1])).then(a=>{const c=cache();B.forEach(([id],i)=>{if(a[i]){c.set(id,a[i]);fire(id,a[i])}else fire(id,null)});put(KC,[...c].slice(-600))},
      ()=>B.forEach(([id])=>fire(id,null))).finally(()=>{busy--;if(Q.length)pump()})}},60)}
  function fire(id,t){const w=wait.get(id)||[];wait.delete(id);w.forEach(f=>f(t));try{dispatchEvent(new CustomEvent('gem-en',{detail:{id,t}}))}catch{}}
  function en(id,text){const c=cache();if(c.has(id))return Promise.resolve(c.get(id));if(!keys().length||!String(text||'').trim())return Promise.resolve(null);
    return new Promise(res=>{const w=wait.get(id);if(w){w.push(res);return}wait.set(id,[res]);Q.push([id,text]);pump()})}
  const has=id=>cache().has(id),peek=id=>cache().get(id);
  const on=()=>!!get(KO,false)&&keys().length>0;
  const ready=()=>keys().length>0;
  const mask=k=>k.slice(0,6)+'…'+k.slice(-4);
  /* anahtar bölmesi: ekle / sil / dene / İngilizce aç-kapa */
  function panel(){const keys=own;document.querySelector('.gm-sh')?.remove();const sh=document.createElement('div');sh.className='gm-sh';sh.setAttribute('role','dialog');sh.setAttribute('aria-modal','true');sh.setAttribute('aria-label','Gemini');
    const paint=msg=>{const K=keys();sh.innerHTML=`<div class="gm-c"><div class="gm-h"><b>🇬🇧 Gemini — İngilizce şikayetler</b><button type="button" class="gm-x" data-gmn="x" aria-label="Kapat">✕</button></div>
      <p class="gm-p">Şikayet ve Öneriler grubundaki mesajlar Gemini ile anlaşılır İngilizceye çevrilir. Anahtarlar <b>yalnız bu cihazda</b> saklanır, kimseyle paylaşılmaz. En fazla ${MAX} anahtar: biri kotaya takılırsa sıradaki kullanılır.</p>
      <label class="gm-sw"><input type="checkbox" data-gmn="on" ${get(KO,false)?'checked':''} ${ready()?'':'disabled'}><span>Şikayetlerin altında İngilizcesini göster</span></label>
      ${(()=>{try{return localStorage.getItem('ai:gemini')}catch{}})()?'<p class="gm-p">Sitedeki ortak Gemini anahtarın da yedek olarak kullanılır.</p>':''}<ul class="gm-l">${K.map((k,i)=>`<li><code>${mask(k)}</code><span class="gm-s">${(cool.get(k)||0)>Date.now()?'beklemede':'hazır'}</span><button type="button" data-gmn="del" data-i="${i}" aria-label="Anahtarı sil">Sil</button></li>`).join('')||'<li class="gm-e">Henüz anahtar yok.</li>'}</ul>
      ${K.length<MAX?`<form class="gm-f" data-gmn="add"><input type="password" autocomplete="off" spellcheck="false" placeholder="Gemini API anahtarı (AQ.… ya da AIza…)" aria-label="Gemini API anahtarı" maxlength="120"><button type="submit">Ekle</button></form>`:''}
      <div class="gm-a"><button type="button" data-gmn="test" ${ready()?'':'disabled'}>Dene</button><a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Anahtar al ↗</a></div>
      <p class="gm-m" role="status">${msg||''}</p></div>`};
    paint();document.body.append(sh);
    sh.addEventListener('click',async e=>{if(e.target===sh){sh.remove();return}const b=e.target.closest('[data-gmn]');if(!b)return;const a=b.dataset.gmn;
      if(a==='x')sh.remove();
      else if(a==='del'){const K=keys();K.splice(+b.dataset.i,1);put(KK,K);if(!K.length)put(KO,false);paint('Anahtar silindi.');ch()}
      else if(a==='test'){b.disabled=true;paint('Deneniyor…');try{const t=await call('ekran paylaşınca ses gitmiyo arkadaş duymuyo');paint('✓ Çalışıyor: “'+t.replace(/[<>&]/g,'')+'”')}catch(er){paint(er.message==='nokey'?'Anahtar yok.':'✗ Çalışmadı'+(LE?': '+LE.replace(/[<>&]/g,''):' (yanlış anahtar, kota ya da bağlantı).'))}}});
    sh.addEventListener('change',e=>{if(e.target.dataset.gmn==='on'){put(KO,e.target.checked);ch()}});
    sh.addEventListener('submit',e=>{e.preventDefault();const i=e.target.querySelector('input'),v=i.value.replace(/^\s*(x-goog-api-key|key|GEMINI_API_KEY)\s*[:=]\s*/i,'').replace(/[\s"'`]/g,'');
      if(!KRX.test(v)){paint('Bu bir API anahtarına benzemiyor.');return}const K=keys();if(K.includes(v)){paint('Bu anahtar zaten ekli.');return}
      K.push(v);put(KK,K.slice(0,MAX));if(K.length===1)put(KO,true);paint('✓ Anahtar eklendi.');ch()});
    addEventListener('keydown',function k(e){if(!sh.isConnected){removeEventListener('keydown',k);return}if(e.key==='Escape'){sh.remove();removeEventListener('keydown',k)}});
    setTimeout(()=>sh.querySelector('input[type=password],.gm-x')?.focus(),30)}
  const ch=()=>{try{dispatchEvent(new CustomEvent('gem-change'))}catch{}};
  return{en,has,peek,on,ready,panel,get count(){return keys().length}}})();
