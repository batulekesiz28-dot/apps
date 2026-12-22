import {splitModel,StreamReader} from './stream.mjs?v=6';
import {decode} from './decoder.mjs?v=3';
import {vector} from './phrases.mjs';
import {tokenizer,rank} from './context.mjs?v=6';
import {loadEnglish,fastEnglish,accentCandidates,preferTerms} from './english.mjs?v=6';
/* Auto-AVSR (Ma et al., ICASSP 2023), LRS3, research/non-commercial only.
   https://huggingface.co/eschmechel/auto-avsr-lrs3-vsr-int8-onnx */
const base='https://huggingface.co/eschmechel/auto-avsr-lrs3-vsr-int8-onnx/resolve/9359b251b8d9b8e2d63bada99013bb92eee3b087/';
const dist='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.30.0/dist/';
const language='https://huggingface.co/Xenova/distilgpt2/resolve/a41c10485c18a64b6606729b6a082330cbd8f49e/';
let ort, session, tokens, stream, mode, lm, encode;
async function file(name,root=base){
  const url=root+name;
  const cache=await self.caches?.open('dudak-lrs3-v1').catch(()=>null);
  const hit=await cache?.match(url);
  if(hit)return hit;
  const r=await fetch(url);
  if(!r.ok)throw Error(name);
  const write=cache?.put(url,r.clone()).catch(()=>{});
  if(root!==base||!name.endsWith('.onnx')||!r.body){await write;return r}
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
  return {arrayBuffer:()=>bytes.buffer};
}
async function load(profile){
  mode=profile;
  if(mode!=='features')loadEnglish();
  const [runtime,vocab,data]=await Promise.all([import(dist+'ort.wasm.min.mjs'),
    mode==='features'?null:file('tokens.json').then(r=>r.json()),file('lipread_ctc.int8.onnx').then(r=>r.arrayBuffer())]);
  ort=runtime;
  ort.env.wasm.wasmPaths=dist;
  ort.env.wasm.numThreads=1;
  tokens=vocab;
  const create=model=>ort.InferenceSession.create(model,{executionProviders:['wasm']});
  let front;
  try{
    const build=splitModel(data);
    front=await create(build(true));
    const back=await create(build(false,mode==='features',mode!=='features'));
    stream=new StreamReader(ort,front,back);
  }catch(err){
    if(mode==='features')throw err;
    console.warn('Tam model kullanılacak',err);
    await front?.release();
    session=await create(data);
  }
  if(mode==='context'){
    postMessage({percent:101});
    try{
      const [dict,model]=await Promise.all([file('tokenizer.json',language).then(r=>r.json()),
        file('onnx/decoder_model_quantized.onnx',language).then(r=>r.arrayBuffer())]);
      encode=tokenizer(dict);
      lm=await create(model);
    }catch{postMessage({fallback:true})}
  }
}
async function read({pixels,t0,partial,preview,terms}){
  if(stream){
    const scores=await stream.run(pixels,t0,!partial,preview);
    if(!scores)return null;
    if(mode==='features')return {sample:vector(scores)};
    const hidden=stream.english;stream.english=null;
    const r=await interpret(scores,t0,partial,terms);
    if(hidden&&hidden.length<=768*60){
      try{r.motion=vector(hidden);r.frames=hidden.length/768}catch{}
    }
    return r;
  }
  if(partial)return null;
  const n=pixels.length/(88*88);
  const x=Float32Array.from(pixels,v=>(v/255-.421)/.165);
  const out=await session.run({video:new ort.Tensor('float32',x,[1,1,n,88,88])});
  return interpret(out.log_probs.data,t0,false,terms);
}
async function interpret(scores,t0,partial,terms){
  if(partial)return decode(scores,tokens);
  const draft=preferTerms(decode(scores,tokens,32,true),terms);
  if(!lm)return fastEnglish(draft);
  if(draft.text)postMessage({checking:true,t0,text:draft.text});
  try{
    draft.accent=accentCandidates(draft);
    return await rank(ort,lm,encode,draft);
  }
  catch{
    const old=lm;lm=null;
    postMessage({fallback:true});
    await old.release().catch(()=>{});
    return draft;
  }
}
let queue=Promise.resolve();
self.onmessage=({data})=>{
  /* Aynı WASM oturumunda eşzamanlı run çağrısı yapılmaz. */
  queue=queue.then(async()=>{
    if(data==='load'||data.load){await load(data.load||'basic');postMessage({ready:true,streaming:!!stream});return}
    if(data==='reset'){stream?.reset();return}
    const start=performance.now();
    const r=await read(data);
    postMessage({...r,added:data.added,partial:data.partial,preview:data.preview,t0:data.t0,elapsed:performance.now()-start});
  }).catch(err=>{console.error(err);postMessage({error:true})});
};
