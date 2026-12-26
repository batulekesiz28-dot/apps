/* Çok doğru altyazı işçisi (ek 158). Model OpenAI Whisper large-v3-turbo (MIT), ONNX hâli huggingface.co/onnx-community, motor Transformers.js (Apache-2.0).
   Bu bilgisayarın ekran kartında çalışır: ses internete GİTMEZ, sadece model dosyaları bir kez iner (tarayıcı saklar).
   gelen {t:'yukle',cfg} · {t:'yaz',no,a:Float32Array 16 kHz,dil,ipucu}  → giden {t:'inen',a,b} · {t:'hazir',ms} · {t:'yazi',no,x,ms} · {t:'hata',m} */
let model,proc,tok,Tensor,busy=Promise.resolve();const ID={};
const id=s=>ID[s]??=tok.encode(s,{add_special_tokens:false})[0];
async function yukle(c){const T=await import(c.lib);Tensor=T.Tensor;T.env.allowLocalModels=false;
  const boy=new Map();let son=0;const progress_callback=p=>{if(p.status!=='progress'||!p.total)return;boy.set(p.file,[p.loaded,p.total]);const n=Date.now();if(n-son<200)return;son=n;let a=0,b=0;for(const[x,y]of boy.values()){a+=x;b+=y}postMessage({t:'inen',a,b})};
  const o={revision:c.rev,progress_callback};
  [proc,tok]=await Promise.all([T.AutoProcessor.from_pretrained(c.model,o),T.AutoTokenizer.from_pretrained(c.model,o)]);
  model=await T.WhisperForConditionalGeneration.from_pretrained(c.model,{...o,device:c.dev,dtype:c.dt});
  postMessage({t:'kur'});
  /* ısın (ilk geçiş gölgelendiricileri derler), sonra ölç; kendini sına: bazı ekran kartlarında model saçmalayabilir → bilinen kaydı tanıyamazsa devreye girmez */
  const r=await fetch('vendor/yazi/deneme.pcm');if(!r.ok)throw Error('deneme '+r.status);const x=Float32Array.from(new Int16Array(await r.arrayBuffer()),v=>v/32768);
  await yaz(x,'tr','');const t=performance.now(),y=await yaz(x,'tr',''),ms=performance.now()-t;if(!/araba/i.test(y)){postMessage({t:'bozuk',x:y.slice(0,80)});return}postMessage({t:'hazir',ms})}
async function yaz(a,dil,ipucu){const f=await proc(a),on=ipucu?[id('<|startofprev|>'),...tok.encode(' '+ipucu,{add_special_tokens:false}).slice(0,120)]:[];
  const d=[...on,id('<|startoftranscript|>'),id(`<|${dil}|>`),id('<|transcribe|>'),id('<|notimestamps|>')];
  const g=await model.generate({...f,decoder_input_ids:new Tensor('int64',BigInt64Array.from(d,BigInt),[1,d.length]),max_new_tokens:Math.min(220,16+Math.ceil(a.length/16000*11))});
  return tok.decode(g.tolist()[0].slice(d.length),{skip_special_tokens:true}).trim()}
onmessage=e=>{const m=e.data;busy=busy.then(async()=>{try{if(m.t==='yukle')await yukle(m.cfg);else if(m.t==='yaz'){const t=performance.now(),x=await yaz(m.a,m.dil,m.ipucu);postMessage({t:'yazi',no:m.no,x,ms:performance.now()-t})}}
  catch(err){postMessage({t:'hata',no:m.no,m:String(err?.message||err).slice(0,300)})}})};
