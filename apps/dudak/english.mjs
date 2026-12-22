/* Aynı küçük kelime modeli hem ses hem görüntü adaylarıyla çalışır.
   Buraya yalnızca metin gelir. en.json proje içindedir. */
const split=s=>s.toLowerCase().replaceAll('’',"'").match(/[a-z]+(?:'[a-z]+)?/g)||[];
let lexicon,promise;
export function loadEnglish(){
  if(!promise)promise=fetch(new URL('./en.json?v=1',import.meta.url)).then(r=>{
    if(!r.ok)throw Error('İngilizce sözlük');
    return r.json();
  }).then(data=>lexicon=english(data)).catch(()=>{promise=null});
  return promise;
}
export function english({words,pairs,variants}){
  const ids=new Map(words.split(' ').map((w,i)=>[w,i]));
  const raw=atob(pairs);
  if(raw.length%5)throw Error('Eksik sözlük');
  const table=new Map();
  for(let i=0;i<raw.length;i+=5){
    const key=raw.charCodeAt(i)+raw.charCodeAt(i+1)*256+raw.charCodeAt(i+2)*65536+raw.charCodeAt(i+3)*16777216;
    table.set(key,raw.charCodeAt(i+4)/24);
  }
  const pair=(a,b)=>table.get(ids.get(a)+65536*ids.get(b))||0;
  function score(text){
    const t=split(text);
    let s=-t.length;
    for(let i=0;i<t.length;i++){
      if(!ids.has(t[i]))s-=2;
      if(i)s+=pair(t[i-1],t[i]);
    }
    return s;
  }
  /* Her İngilizce konuşan aynı şekilde söylemez. Bir ses benzerliği
     yalnızca kelimenin komşuları destekliyorsa öneri olur. */
  function nearby(text){
    const pieces=[...text.matchAll(/[a-z]+(?:['’][a-z]+)?/gi)];
    if(pieces.length<2||pieces.length>50)return [];
    const w=pieces.map(m=>m[0].toLowerCase());
    const out=[];
    for(const [i,src] of w.entries()){
      if(!Object.hasOwn(variants,src))continue;
      const support=k=>pair(w[i-1],k)+pair(k,w[i+1]);
      const prev=support(src);
      for(const target of variants[src]){
        const gain=support(target)-prev;
        if(gain<1.6)continue;
        const {index}=pieces[i],to=/^[A-Z]/.test(pieces[i][0])?target[0].toUpperCase()+target.slice(1):target;
        const next=text.slice(0,index)+to+text.slice(index+src.length);
        out.push({text:next,gain,unknown:!ids.has(src)});
      }
    }
    return out.sort((a,b)=>b.gain-a.gain).slice(0,2);
  }
  return {score,nearby};
}
function select(e,text){
  if(text===e.x)return;
  e.original=e.x;
  e.alternatives=[...new Set([e.x,...e.alternatives])].filter(x=>x!==text&&x).slice(0,3);
  e.x=text;e.weak=true;
}
/* Web Speech adayları. Net sesli sonuçta ilk sıraya dokunma. */
export function voiceEnglish(e,confidence,dict=lexicon){
  if(!dict||!e.x||e.o||confidence>=.85||/\d/.test(e.x))return;
  const options=[e.x,...e.alternatives.filter(t=>!/\d/.test(t)&&split(t).length)];
  if(split(e.x).length<2)return;
  const ranked=options.map((text,i)=>({text,s:dict.score(text)-.5*i})).sort((a,b)=>b.s-a.s);
  select(e,ranked[0].text);
}
/* Kullanıcının iki ayrı cümlede düzelttiği kelimeyi yeni cümlede
   bul. Karşıt örnek varsa ve sözcük sayısı değişmişse karar verme. */
export function learnEnglish(e,log,dict=lexicon){
  if(e.o||!e.x||e.u||e.from||!e.alternatives)return;
  const parts=[...e.x.matchAll(/[a-z]+(?:['’][a-z]+)?/gi)];
  const words=split(e.x);
  if(!words.length||parts.length!==words.length)return;
  const seen=new Map(),proposals=[];
  for(let j=log.length-1;j>=0;j--){
    const r=log[j];
    if(!r.from||!r.x||r.o||r.m!==e.m||r.l!==e.l)continue;
    const a=split(r.from),b=split(r.x);
    if(!a.length||a.length!==b.length)continue;
    const k=a.findIndex((t,i)=>t!==b[i]);
    if(k<0||!words.includes(a[k])||a.some((t,i)=>i!==k&&t!==b[i]))continue;
    if(!seen.has(a[k]))seen.set(a[k],{target:b[k],examples:new Set()});
    const d=seen.get(a[k]);
    if(d.target!==b[k])d.conflict=true;
    d.examples.add(a.join(' '));
  }
  for(const [i,key] of words.entries()){
    const d=seen.get(key);
    if(!d||d.conflict||words.indexOf(key)!==words.lastIndexOf(key))continue;
    const j=parts[i].index;
    const next=e.x.slice(0,j)+d.target+e.x.slice(j+key.length);
    const exact=e.alternatives.find(x=>x.toLowerCase()===next.toLowerCase());
    proposals.push({text:exact||next,exact:!!exact,repeated:d.examples.size>=2});
  }
  const close=dict?.nearby(e.x)||[];
  const strong=proposals.filter(x=>x.repeated&&(x.exact||close.some(c=>c.gain>=3&&c.text.toLowerCase()===x.text.toLowerCase())));
  if(strong.length===1&&e.weak&&!e.original){select(e,strong[0].text);return}
  const added=[...proposals,...close].map(x=>x.text).filter(t=>t!==e.x);
  if(added.length)e.alternatives=[...new Set([e.original,...added,...e.alternatives].filter(Boolean))].slice(0,3);
}
/* Sessiz hızlı mod için adayların görsel puanını koru. */
export function fastEnglish(draft,dict=lexicon){
  if(!dict||!draft.text||!draft.candidates?.length)return draft;
  const top=draft.candidates.map(([text,p])=>({text,s:p+.10*dict.score(text)}))
    .sort((a,b)=>b.s-a.s)[0];
  if(!top.text||top.text===draft.text)return draft;
  return {...draft,text:top.text,weak:true,alternatives:[draft.text,...draft.alternatives.filter(t=>t!==top.text)].slice(0,3)};
}
export function accentCandidates(draft,dict=lexicon){
  const base=draft.candidates?.[0];
  if(!dict||!base?.[0])return [];
  return dict.nearby(base[0]).filter(c=>c.gain>=(c.unknown?2:2.5)&&!draft.candidates.some(([s])=>s===c.text))
    .map(c=>[c.text,base[1]-(c.unknown?1.9:3.3)]);
}

/* Yalnızca kullanıcının yazdığı terimler. Kamera veya ses verisi yok.
   Cümlelerin tümünü sözcük listesine eklemek sık bağlaçları kayırır. */
export function hints(words,log){
  const input=new Set();
  function add(word){
    if(word?.length>=4&&word.length<=40)input.add(word);
  }
  for(let j=log.length-1;j>=0&&input.size<60;j--){
    const h=log[j];
    if(h.m!=='ai'||!h.from||!h.x)continue;
    const before=new Set(split(h.from)),after=split(h.x);
    if(after.length>before.size+2)continue;
    for(const w of after)if(!before.has(w))add(w);
  }
  for(const w of words){
    if(input.size>=120)break;
    if(/^[a-z' -]+$/i.test(w.text))split(w.text).forEach(add);
  }
  return [...input].slice(0,120);
}
export function preferTerms(draft,terms){
  if(!terms?.length||!draft.weak||!draft.candidates?.length)return draft;
  const known=new Set(terms);
  const options=draft.candidates.map(([text,p])=>{
    const extra=split(text).some(w=>known.has(w)) ? .85 : 0;
    return [text,p+extra];
  });
  return {...draft,candidates:options.sort((a,b)=>b[1]-a[1])};
}
