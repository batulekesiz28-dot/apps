import {decode} from './decoder.mjs';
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
  const write=cache?.put(url,r.clone()).catch(()=>{});
  if(!name.endsWith('.onnx')||!r.body){await write;return r}
  const reader=r.body.getReader(),bytes=new Uint8Array(203357712);
  let offset=0,last=-1;
  for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    bytes.set(value,offset);offset+=value.length;
    const percent=Math.floor(offset*100/bytes.length);
    if(percent!==last){postMessage({percent});last=percent}
  }
  if(offset!==bytes.length){await write;await cache?.delete(url);throw Error('Eksik model')}
  await write;
  return {arrayBuffer:()=>bytes.buffer};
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
  return decode(out.log_probs.data,tokens);
}
let queue=Promise.resolve();
self.onmessage=({data})=>{
  /* Aynı WASM oturumunda eşzamanlı run çağrısı yapılmaz. */
  queue=queue.then(async()=>{
    if(data==='load'){await load();postMessage({ready:true});return}
    const start=performance.now();
    const r=await read(data.pixels);
    postMessage({...r,preview:data.preview,t0:data.t0,elapsed:performance.now()-start});
  }).catch(err=>{console.error(err);postMessage({error:true})});
};
