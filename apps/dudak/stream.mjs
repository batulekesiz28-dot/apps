/* Auto-AVSR int8, eschmechel 9359b25. Sabit ONNX sürümünü iki
   oturuma ayır. Ağırlıklar değişmez. Uyuşmazlıkta tam model kullanılır.
   GraphProto alanları: 1 düğüm, 5 ağırlık, 11 giriş, 12 çıkış. */
const bridge=Uint8Array.from(atob('CiQvZW5jb2Rlci9mcm9udGVuZC9SZXNoYXBlXzFfb3V0cHV0XzASFAoSCAESDgoCCAEKAxIBVAoDCIAE'),c=>c.charCodeAt(0));
/* Kişisel modda son dil katmanları yerine beşinci Conformer bloğu.
   Bu sabit sürümün çıkışı [1, T, 768]. Bağımlılıklar modelin düğüm ve
   ağırlık sıralarına göre seçilir, kullanılmayan bloklar yüklenmez. */
const featureInfo=Uint8Array.from(atob('CkMvZW5jb2Rlci9lbmNvZGVycy9lbmNvZGVycy40L25vcm1fZmluYWwvTGF5ZXJOb3JtYWxpemF0aW9uX291dHB1dF8wEhQKEggBEg4KAggBCgMSAVQKAwiABg=='),c=>c.charCodeAt(0));
const blocks=[[38,82],[111,331],[757,787],[795,799],[807,812],[820,824],[832,838],
  [846,850],[858,863],[871,876],[884,1595]];
function* fields(bytes){
  let pos=0;
  function read(){
    let v=0;
    for(let i=0;i<10&&pos<bytes.length;i++){
      const c=bytes[pos++];v+=(c&127)*2**(7*i);
      if(c<128)return v;
    }
    throw Error('ONNX alanı eksik');
  }
  while(pos<bytes.length){
    const start=pos,tag=read(),type=tag&7;
    let value;
    if(type===2){
      const length=read();value=bytes.subarray(pos,pos+length);pos+=length;
    }else if(type===0)read();
    else if(type===1)pos+=8;
    else if(type===5)pos+=4;
    else throw Error('ONNX biçimi değişti');
    if(pos>bytes.length)throw Error('ONNX boyutu değişti');
    yield {id:tag>>3,value,raw:bytes.subarray(start,pos)};
  }
}
function header(id,n){
  const a=[id*8+2];
  while(n>=128){a.push((n&127)|128);n>>>=7}
  a.push(n);return Uint8Array.from(a);
}
function patchConv(bytes){
  /* Zaman ekseninde iki komşu kareyi kendimiz verdiğimiz için yalnız
     ilk 3B evrişimin zamansal dolgusu kaldırılır. */
  const marker=[112,97,100,115,64,2,64,3,64,3,64,2,64,3,64,3];
  const offset=bytes.findIndex((x,i)=>x===112&&marker.every((v,k)=>bytes[i+k]===v));
  if(offset<0)throw Error('3B evrişim bulunamadı');
  const copy=bytes.slice();copy[offset+5]=copy[offset+11]=0;return copy;
}
export function splitModel(data){
  const model=[...fields(new Uint8Array(data))],graph=model.find(f=>f.id===7);
  const entries=[...fields(graph.value)];
  function build(front,features=false,english=false){
    let node=0,weight=0;
    const chunks=[];
    for(const {id,raw} of entries){
      if(id===1){
        const i=node++;
        if(front!==(i<20||i>=21&&i<=37||i>=661&&i<=756))continue;
        if(features&&!front&&!blocks.some(([lo,hi])=>lo<=i&&i<=hi))continue;
        chunks.push(front&&i===662?patchConv(raw):raw);
      }else if(id===5){
        const i=weight++;
        if(features&&!front&&!(i<=110||i>=288&&i<=297||i>=312&&i<=479))continue;
        if(front===(i>=268&&i<=287||i>=714))chunks.push(raw);
      }else if(id===(front?12:11))chunks.push(header(id,bridge.length),bridge);
      else if(features&&!front&&id===12)chunks.push(header(12,featureInfo.length),featureInfo);
      else if(id!==13)chunks.push(raw);
    }
    if(english&&!front&&!features)chunks.push(header(12,featureInfo.length),featureInfo);
    if(node!==2620||weight!==734)throw Error('Model sürümü değişti');
    const h=header(7,chunks.reduce((n,a)=>n+a.length,0));
    const parts=model.flatMap(f=>f===graph?[h,...chunks]:[f.raw]);
    const out=new Uint8Array(parts.reduce((n,a)=>n+a.length,0));
    let offset=0;
    for(const part of parts){out.set(part,offset);offset+=part.length}
    return out;
  }
  return build;
}

const N=88*88;
/* Bütün çağrılarda aynı başlangıç anı kullanılır. İki sağ komşusu
   kesinleşmeyen kare, cümle bitene kadar sonraki parçaya bırakılır. */
export class StreamReader{
  constructor(ort,front,back){
    this.ort=ort;this.front=front;this.back=back;this.reset();
  }
  reset(){this.english=null;this.key=null;this.features=new Float32Array(0)}
  async run(pixels,key,final,preview){
    const total=pixels.length/N,limit=final?total:total-3;
    if(this.key!==key||this.features.length>limit*512){this.reset();this.key=key}
    const start=this.features.length/512;
    if(limit>start){
      const x=new Float32Array((limit-start+4)*N);
      const left=(start-2)*N,end=Math.min(pixels.length,(limit+2)*N);
      for(let j=Math.max(0,left);j<end;j++)x[j-left]=(pixels[j]/255-.421)/.165;
      const result=await this.front.run({video:new this.ort.Tensor('float32',x,[1,1,limit-start+4,88,88])});
      const block=result[this.front.outputNames[0]].data;
      if(block.length!==(limit-start)*512)throw Error('Kare sayısı uyuşmadı');
      const full=new Float32Array(limit*512);
      full.set(this.features);full.set(block,start*512);this.features=full;
    }
    if(!final&&!preview)return null;
    const input=new this.ort.Tensor('float32',this.features,[1,limit,512]);
    const out=await this.back.run({[this.back.inputNames[0]]:input});
    if(final){
      this.reset();
      if(this.back.outputNames.length===2)this.english=out[this.back.outputNames[1]].data;
    }
    return out[this.back.outputNames[0]].data;
  }
}
