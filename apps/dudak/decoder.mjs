/* CTC önek araması. Aynı metne giden zamanlamaların olasılıklarını topla.
   b: boşla, p: bir simgeyle biten yollar. Her karede yeniden ölçekle. */
export function decode(scores,tokens,width=12,context=false){
  let primary='',previous=-1,confidence=0,count=0;
  const size=tokens.length;
  let beam=[{key:'',last:-1,b:1,p:0,total:1,text:''}];
  for(let off=0;off<scores.length;off+=size){
    const top=[];
    let best=0;
    for(let i=1;i<size;i++)if(scores[off+i]>scores[off+best])best=i;
    if(best!==previous&&best>1&&best<size-1){
      primary+=tokens[best];confidence+=scores[off+best];count++;
    }
    previous=best;
    for(let i=2;i<size-1;i++){
      const v=scores[off+i];
      if(v< -11||(top.length===16&&v<=top[15].v))continue;
      let j=top.length;
      while(j&&top[j-1].v<v)j--;
      top.splice(j,0,{id:i,v,prob:Math.exp(v)});
      if(top.length>16)top.pop();
    }
    const blank=Math.exp(scores[off]),next=new Map();
    function get(key,last,text){
      if(!next.has(key))next.set(key,{key,last,text,b:0,p:0});
      return next.get(key);
    }
    for(const path of beam){
      const same=get(path.key,path.last,path.text);
      same.b+=path.total*blank;
      if(path.last>=0)same.p+=path.p*Math.exp(scores[off+path.last]);
      for(const {id,prob} of top){
        const mass=(context?1:Math.exp(-.5))*(id===path.last?path.b:path.total)*prob;
        if(mass<1e-8)continue;
        get(path.key+','+id,id,path.text+tokens[id]).p+=mass;
      }
    }
    beam=[...next.values()];
    for(const item of beam)item.total=item.b+item.p;
    beam.sort((a,b)=>b.total-a.total);
    beam.length=Math.min(width,beam.length);
    const scale=beam[0].total||1;
    for(const item of beam){item.b/=scale;item.p/=scale;item.total/=scale}
  }
  const combined=new Map();
  for(const item of beam){
    const text=item.text.replaceAll('▁',' ').trim().toLowerCase();
    combined.set(text,(combined.get(text)||0)+item.total);
  }
  const ranked=[...combined].sort((a,b)=>b[1]-a[1]);
  /* İlk metni mevcut model seçer. Diğer yollar yalnız düzeltme önerisidir. */
  const text=primary.replaceAll('▁',' ').trim().toLowerCase();
  const alternatives=ranked.filter(([t,p])=>t&&t!==text&&p>.05*ranked[0][1]);
  const weak=!count||confidence/count<Math.log(.45)||(alternatives[0]?.[1]||0)>.6*(combined.get(text)||0);
  return {text,weak,candidates:context?ranked.slice(0,8).map(([t,v])=>[t,Math.log(v)]):undefined,alternatives:alternatives.slice(0,3).map(([t])=>t)};
}
