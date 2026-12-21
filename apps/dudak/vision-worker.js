/* Auto-AVSR (Ma et al., ICASSP 2023), LRS3, research/non-commercial only.
   https://huggingface.co/eschmechel/auto-avsr-lrs3-vsr-int8-onnx */
const base='https://huggingface.co/eschmechel/auto-avsr-lrs3-vsr-int8-onnx/resolve/9359b251b8d9b8e2d63bada99013bb92eee3b087/';
const dist='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.30.0/dist/';
let ort, session, tokens;
async function file(name){
  const url=base+name;
  const cache=await self.caches?.open('dudak-lrs3-v1').catch(()=>null);
  const hit=await cache?.match(url);
  if(hit)return hit;
  const r=await fetch(url);
  if(!r.ok)throw Error(name);
  if(cache)await cache.put(url,r.clone()).catch(()=>{});
  return r;
}
async function load(){
  ort=await import(dist+'ort.wasm.min.mjs');
  ort.env.wasm.wasmPaths=dist;
  ort.env.wasm.numThreads=1;
  tokens=await (await file('tokens.json')).json();
  const data=await (await file('lipread_ctc.int8.onnx')).arrayBuffer();
  session=await ort.InferenceSession.create(data,{executionProviders:['wasm']});
}
async function read(pixels){
  const n=pixels.length/(88*88);
  const x=Float32Array.from(pixels,v=>(v/255-.421)/.165);
  const out=await session.run({video:new ort.Tensor('float32',x,[1,1,n,88,88])});
  const scores=out.log_probs.data,size=tokens.length;
  let prev=-1,txt='',sum=0,count=0;
  for(let t=0;t<n;t++){
    const offset=t*size;
    let best=0;
    for(let i=1;i<size;i++)if(scores[offset+i]>scores[offset+best])best=i;
    if(best!==prev&&best>1&&best<size-1){
      txt+=tokens[best];sum+=scores[offset+best];count++;
    }
    prev=best;
  }
  return {text:txt.replaceAll('▁',' ').trim().toLowerCase(),weak:!count||sum/count<Math.log(.45)};
}
self.onmessage=async({data})=>{
  try{
    if(data==='load'){await load();postMessage({ready:true})}
    else postMessage(await read(data));
  }catch(err){console.error(err);postMessage({error:true})}
};
