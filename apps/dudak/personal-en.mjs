import {match} from './phrases.mjs?v=4';

/* İngilizce modelin ara katmanı hazırken kısa bir söyleyişi, kişinin
   kendi düzelttiği ve öğrettiği örneklerle karşılaştır. */
export function englishWords(words,log){
  const grouped=new Map();
  function add(text,sample,n){
    if(!sample||sample.length!==5120||!n||n>60||!text)return;
    const id=text.toLowerCase().trim();
    if(!/^[a-z]+(?:[' -][a-z]+){0,3}$/.test(id))return;
    if(!grouped.has(id))grouped.set(id,{id,text,vectors:[],frames:[]});
    const g=grouped.get(id);
    if(g.vectors.length>=6||g.vectors.includes(sample))return;
    g.vectors.push(sample);g.frames.push(n);
  }
  for(let i=log.length-1;i>=0;i--){
    const h=log[i];
    if(h.m==='ai'&&h.en)add(h.x,h.en.motion,h.en.frames);
  }
  for(const w of words){
    if(!w.vectors)continue;
    for(let i=w.vectors.length-1;i>=0;i--)add(w.text,w.vectors[i],w.s[i]?.length);
  }
  return [...grouped.values()].filter(w=>w.vectors.length>=3);
}
export function personalEnglish(e,sample,words,log,groups=englishWords(words,log)){
  if(groups.length<2||e.x&&!e.weak||e.x?.split(' ').length>4)return;
  const h=match(sample.motion,groups);
  if(!h?.ok||h.word.id===e.x)return;
  const mean=h.word.frames.reduce((a,b)=>a+b,0)/h.word.frames.length;
  /* GRID'de eğitilen lojistik karar. Küçük sözlükte, farklı sürede
     veya birbirine yakın iki adayda daha güçlü kanıt gerekir. */
  const score=.633*Math.log(Math.min(14,groups.length))+10.621*h.score+6.653*h.gap
    -3.11*Math.abs(Math.log(mean/sample.frames))-7.642;
  if(score<.8)return;
  const supported=e.alternatives.some(t=>t.toLowerCase()===h.word.id);
  const accepted=score+(supported?1:0)>=(groups.length<5?3.5:2.2);
  const text=h.word.text;
  if(accepted){
    e.original=e.x;e.x=text;e.weak=true;e.personal=true;
  }
  e.alternatives=[...new Set([accepted?e.original:text,...e.alternatives])]
    .filter(t=>t&&t!==e.x).slice(0,3);
}
