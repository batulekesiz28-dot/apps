/* Görüntü saklamadan beş zaman aralığının her biri için bir temsil.
   Komşu aralıklar üst üste biner. Süre değişse de boyut sabittir. */
const D=768,BINS=5,N=D*BINS;
export function vector(data){
  const n=data.length/D,out=new Float32Array(N);
  if(n<1||!Number.isInteger(n))throw Error('Eksik görüntü özelliği');
  for(let j=0;j<BINS;j++){
    let sum=0;
    for(let i=0;i<n;i++){
      const w=1-Math.abs((i+.5)*BINS/n-j-.5);
      if(w<=0)continue;
      sum+=w;
      for(let k=0;k<D;k++)out[j*D+k]+=data[i*D+k]*w;
    }
    if(sum)for(let k=0;k<D;k++)out[j*D+k]/=sum;
  }
  return encode(out);
}
function encode(v){
  const norm=Math.hypot(...v);
  if(!Number.isFinite(norm)||norm===0)throw Error('Geçersiz görüntü özelliği');
  return btoa(String.fromCharCode(...Uint8Array.from(v,x=>Math.min(255,Math.max(1,128+Math.round(x*1200/norm))))));
}
function unpack(s){
  if(typeof s!=='string'||s.length!==N*4/3)return null;
  try{
    const raw=atob(s);
    return raw.length===N?Float32Array.from(raw,c=>c.charCodeAt(0)-128):null;
  }catch{return null}
}
function mean(rows){
  const x=new Float32Array(N);
  for(const row of rows)for(let i=0;i<N;i++)x[i]+=row[i]/rows.length;
  return x;
}
function classifierScore(a,b,center){
  let ab=0,aa=0,bb=0;
  for(let i=0;i<N;i++){
    const x=a[i]-center[i],y=b[i];
    ab+=x*y;aa+=x*x;bb+=y*y;
  }
  return ab/Math.sqrt(aa*bb||1);
}
/* Her aralığı ayrı normalize et. Böylece tek bir güçlü hareket tüm
   ifadenin benzerliğini belirlemez. */
function phases(v,center){
  const x=new Float32Array(N);
  for(let start=0;start<N;start+=D){
    let sum=0;
    for(let k=start;k<start+D;k++){
      const d=v[k]-center[k];x[k]=d;sum+=d*d;
    }
    const scale=1/Math.sqrt(sum||1);
    for(let k=start;k<start+D;k++)x[k]*=scale;
  }
  return x;
}
/* İki yönde de en iyi zaman eşleşmelerini bul. Uzak aralıkların
   eşleşmesini cezalandır. Aynı özellikleri yeniden çıkarmak gerekmez. */
function aligned(a,b,penalty){
  const best=new Float32Array(BINS).fill(-2);
  let sum=0;
  for(let i=0;i<BINS;i++){
    let high=-2;
    for(let j=0;j<BINS;j++){
      let s=0;
      for(let k=0;k<D;k++)s+=a[i*D+k]*b[j*D+k];
      s-=penalty*Math.abs(i-j);
      if(s>high)high=s;
      if(s>best[j])best[j]=s;
    }
    sum+=high;
  }
  for(const x of best)sum+=x;
  return sum/(2*BINS);
}
const cache=new WeakMap();
function dictionary(words,starter){
  const prev=cache.get(words);
  if(prev&&prev.starter===starter&&prev.refs.length===words.length&&
     words.every((w,i)=>prev.refs[i]===w&&prev.samples[i]===w.vectors))return prev;
  const groups=[];
  for(const w of words){
    if(starter){
      const c=unpack(w.center),weights=unpack(w.weights);
      if(c&&weights)groups.push({w,c,weights});
    }else{
      const rows=(w.vectors||[]).map(unpack).filter(Boolean);
      if(rows.length>=2)groups.push({w,c:mean(rows),rows});
    }
  }
  if(groups.length<2)return;
  const center=mean(groups.map(g=>g.c));
  for(const g of groups){
    g.template=phases(g.c,center);
    if(g.rows)g.rows=g.rows.map(row=>phases(row,center));
  }
  const dict={starter,groups,center,refs:words.slice(),samples:words.map(w=>w.vectors)};
  cache.set(words,dict);
  return dict;
}
function personalScore(v,g){
  let first=-Infinity,second=-Infinity;
  for(const example of g.rows){
    const s=aligned(v,example,.05);
    if(s>first){second=first;first=s}
    else if(s>second)second=s;
  }
  /* İki ayrı örnek ile kelime ortalamasına eşit ağırlık ver. */
  return (first+second)*.25+aligned(v,g.template,.04)*.5;
}
export function match(sample,words,starter=false){
  const v=unpack(sample);
  if(!v)return;
  const dict=dictionary(words,starter);
  if(!dict)return;
  const {groups,center}=dict;
  const x=phases(v,center);
  const ranked=groups.map(g=>({
    w:g.w,score:starter?starterScore(v,x,g,center):personalScore(x,g)
  })).sort((a,b)=>b.score-a.score);
  const best=ranked[0],gap=best.score-ranked[1].score;
  const ok=starter
    ?best.score>=.29&&gap>=.05
    :best.score>=.40&&gap>=.055;
  return {ok,word:best.w,score:best.score,gap,ids:ranked.slice(0,3).map(r=>r.w.id)};
}
function starterScore(v,x,g,center){
  /* Görüntülerin zaman uyumunu, önceden eğitilen doğrusal sınıflandırıcının
     aynı ifade için verdiği puanla birleştir. */
  const margin=classifierScore(v,g.weights,center);
  return .5*aligned(x,g.template,.075)+.7*margin;
}
