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
  try{return Float32Array.from(atob(s),c=>c.charCodeAt(0)-128)}catch{return null}
}
function mean(rows){
  const x=new Float32Array(N);
  for(const row of rows)for(let i=0;i<N;i++)x[i]+=row[i]/rows.length;
  return x;
}
function similarity(a,b,center){
  let ab=0,aa=0,bb=0;
  for(let i=0;i<N;i++){
    const x=a[i]-center[i],y=b[i]-center[i];
    ab+=x*y;aa+=x*x;bb+=y*y;
  }
  return ab/Math.sqrt(aa*bb||1);
}
const cached=new WeakMap();
function profile(w){
  if(w.center){
    if(!cached.has(w))cached.set(w,unpack(w.center));
    return cached.get(w);
  }
  if(!w.vectors)return;
  if(cached.has(w.vectors))return cached.get(w.vectors);
  const rows=w.vectors.map(unpack).filter(Boolean);
  if(rows.length<2)return;
  const centroid=mean(rows);
  cached.set(w.vectors,centroid);
  return centroid;
}
export function match(sample,words,starter=false){
  const v=unpack(sample);
  if(!v)return;
  const groups=words.map(w=>({w,c:profile(w)})).filter(g=>g.c);
  if(groups.length<2)return;
  const center=mean(groups.map(g=>g.c));
  const ranked=groups.map(({w,c})=>({w,score:similarity(v,c,center)})).sort((a,b)=>b.score-a.score);
  const best=ranked[0],gap=best.score-ranked[1].score;
  const ok=best.score>=(starter ? .36 : .30)&&gap>=(starter ? .12 : .10);
  return {ok,word:best.w,score:best.score,gap,ids:ranked.slice(0,3).map(r=>r.w.id)};
}
