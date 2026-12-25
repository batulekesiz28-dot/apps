/* Motoru Node'da dene: node dene.js giriş.wav çıkış.wav model.bin [hız=dosyanın] [ses.wasm|ses-r.wasm]  (16 bit/float mono wav) */
const fs=require('fs'),path=require('path');
const [,,inp,out,model,rate,wasm='ses-r.wasm']=process.argv;
function rwav(f){const b=fs.readFileSync(f);let p=12,fmt,d;while(p<b.length-8){const id=b.toString('latin1',p,p+4),n=b.readUInt32LE(p+4);if(id==='fmt ')fmt={t:b.readUInt16LE(p+8),c:b.readUInt16LE(p+10),sr:b.readUInt32LE(p+12),bits:b.readUInt16LE(p+22)};if(id==='data')d=b.subarray(p+8,p+8+n);p+=8+n+(n&1)}
  const n=d.length/(fmt.bits/8)/fmt.c,x=new Float32Array(n);for(let i=0;i<n;i++)x[i]=fmt.bits===16?d.readInt16LE(i*2*fmt.c)/32768:d.readFloatLE(i*4*fmt.c);return{x,sr:fmt.sr}}
function wwav(f,x,sr){const b=Buffer.alloc(44+x.length*4);b.write('RIFF',0);b.writeUInt32LE(36+x.length*4,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(3,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*4,28);b.writeUInt16LE(4,32);b.writeUInt16LE(32,34);b.write('data',36);b.writeUInt32LE(x.length*4,40);for(let i=0;i<x.length;i++)b.writeFloatLE(x[i],44+i*4);fs.writeFileSync(f,b)}
(async()=>{const m={atan2:Math.atan2,log1p:Math.log1p,expm1:Math.expm1,cos:Math.cos,sin:Math.sin,exp:Math.exp};
  const {instance:{exports:e}}=await WebAssembly.instantiate(fs.readFileSync(path.join(__dirname,'../../apps/toplanti/vendor/ses',wasm)),{m});
  const {x,sr}=rwav(inp);if(rate&&+rate!==sr)throw Error('hız '+sr);
  const b=fs.readFileSync(model),hl=b.readUInt32LE(0),H=JSON.parse(b.toString('utf8',4,4+hl)),o=4+hl;
  e.init(sr);for(const u in H.u){const[a,n]=H.u[u],p=e.wbuf(n*2);new Uint8Array(e.memory.buffer).set(b.subarray(o+a*2,o+(a+n)*2),p);e.load(+u,n)}
  const hop=e.hop(),N=Math.ceil(x.length/hop)+1,y=new Float32Array(N*hop),T={enc:0,lay:0,dec:0,syn:0};let mx=0;
  const F=(p,n)=>new Float32Array(e.memory.buffer,p,n),tm=(k,f)=>{const t=performance.now();f();const d=performance.now()-t;T[k]+=d;return d};
  for(let i=0;i<N;i++){const c=F(e.pcm(),hop);c.fill(0);c.set(x.subarray(i*hop,Math.min(x.length,(i+1)*hop)));let d=tm('enc',()=>e.enc());for(let l=1;l<=H.L;l++)d+=tm('lay',()=>e.lay(l));d+=tm('dec',()=>{e.dec(0);e.dec(1)});d+=tm('syn',()=>e.syn());y.set(F(e.outp(),hop),i*hop);if(i>20)mx=Math.max(mx,d)}
  wwav(out,y.subarray(hop,hop+x.length),sr); /* 1 atlama gecikme */
  const tot=T.enc+T.lay+T.dec+T.syn;console.log(JSON.stringify({sr,L:H.L,wasm,ms_kare:+(tot/N).toFixed(2),enc:+(T.enc/N).toFixed(2),katman:+(T.lay/N/H.L).toFixed(2),dec:+(T.dec/N).toFixed(2),syn:+(T.syn/N).toFixed(2),enYavas:+mx.toFixed(1),bellekMB:(e.memory.buffer.byteLength/1e6)|0}))})();
