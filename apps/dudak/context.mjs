/* DistilGPT2 görsel adayları ve tek ses farkı bulunan telaffuz önerilerini puanlar.
   Metin üretme yok. Giriş alfabesi Auto-AVSR'nin ASCII sözcükleri. */
export function tokenizer({model:{vocab,merges}}){
  const rank=new Map(merges.map((pair,i)=>[pair,i]));
  function piece(w){
    const p=[...w.replace(' ','Ġ')];
    while(p.length>1){
      let best=Infinity,key;
      for(let i=1;i<p.length;i++){
        const pair=p[i-1]+' '+p[i],n=rank.get(pair);
        if(n<best){key=pair;best=n}
      }
      if(!key)break;
      const [a,b]=key.split(' ');
      for(let i=0;i+1<p.length;i++)if(p[i]===a&&p[i+1]===b)p.splice(i,2,a+b);
    }
    return p.map(k=>vocab[k]);
  }
  return text=>{
    const s=(text[0].toUpperCase()+text.slice(1)).replace(/\bi\b/g,'I')+'.';
    return [50256,...s.match(/'s|'t|'re|'ve|'m|'ll|'d| ?[A-Za-z]+| ?[0-9]+| ?[^A-Za-z0-9 ]+/g).flatMap(piece)];
  };
}

export async function rank(ort,session,encode,result){
  const options=result.candidates.filter(([text])=>text).slice(0,8);
  if(result.accent)options.push(...result.accent.slice(0,2));
  if(options.length<2||!result.text)return result;
  const rows=options.map(([t])=>encode(t)),n=Math.max(...rows.map(a=>a.length));
  /* Uzun sözlerde bellek kullanımını sınırla. */
  if(n>40)return result;
  const ids=new BigInt64Array(rows.length*n),mask=new BigInt64Array(ids.length);
  rows.forEach((row,j)=>row.forEach((v,i)=>{ids[j*n+i]=BigInt(v);mask[j*n+i]=1n}));
  const tensor=data=>new ort.Tensor('int64',data,[rows.length,n]);
  const {logits}=await session.run({input_ids:tensor(ids),attention_mask:tensor(mask)},['logits']);
  const x=logits.data,d=logits.dims.at(-1);
  const scored=options.map(([text,p],j)=>{
    const row=rows[j];
    let logp=0;
    for(let i=0;i<row.length-1;i++){
      const offset=(j*n+i)*d;
      let max=-Infinity,sum=0;
      for(let k=offset;k<offset+d;k++)if(x[k]>max)max=x[k];
      for(let k=offset;k<offset+d;k++)sum+=Math.exp(x[k]-max);
      logp+=x[offset+row[i+1]]-max-Math.log(sum);
    }
    return {text,score:p+.55*(logp+4*(row.length-1))};
  }).sort((a,b)=>b.score-a.score);
  logits.dispose?.();
  if(!scored.every(x=>Number.isFinite(x.score)))return result;
  const text=scored[0].text;
  const alternatives=[...new Set([result.text,...scored.map(s=>s.text)])].filter(t=>t!==text).slice(0,3);
  return {text,weak:result.weak||text!==result.text||scored[0].score-scored[1].score<.6,alternatives};
}
