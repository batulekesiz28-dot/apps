/* Kamera arka planı — işçi (ek 153). Kare gelir → küçültülür → motor (vendor/zemin, tools/toplanti-zemin) kişiyi ayırır → WebGL2 arkayı bulanıklaştırır ya da resimle değiştirir.
   İki yol: {t:'akis',r,w} Chrome/Edge: kare akışı işçide okunur (sekme arkadayken de durmaz) · {t:'kare',b} diğerleri: resim gelir, {t:'cik',b} döner.
   KURAL: kişi maskesi hazır değilken ya da motor açılmazsa bütün kare arka plan sayılır — odanın net hâli hiçbir zaman dışarı çıkmaz. */
let A={zem:'',isik:false},V='1',g=null,cv=null,PR={},TX={},w=0,h=0,E=null,MS=null,mW=0,mH=0,mask=null,eski=null,varM=false,resim=null,rW=1,rH=1,gam=1,n=0,sur=0,adim=1,kur0=null,F16=false,son='';
const de=m=>postMessage(m);
const VS=`#version 300 es
in vec2 p;out vec2 u;uniform float ters;void main(){u=p*.5+.5;gl_Position=vec4(p.x,p.y*ters,0.,1.);}`,H=`#version 300 es
precision highp float;in vec2 u;out vec4 o;`;
/* gam: loş odada aydınlatma eğrisi. Parlak yer patlamaz; açıldıkça doygunluk azalır, yoksa ten kızarır */
const LUM=`uniform float gam;vec3 ay(vec3 c){if(gam>.995)return c;float l=dot(c,vec3(.299,.587,.114)),y=pow(max(l,.002),gam);vec3 r=c*(y/max(l,.002));float t=max(max(r.r,r.g),r.b);if(t>1.)r=mix(vec3(y),r,clamp((1.-y)/max(t-y,1e-3),0.,1.));return mix(vec3(y),r,1.-(1.-gam)*.55);}`;
const FS={
kuc:H+`uniform sampler2D a;uniform vec2 px;void main(){o=.25*(texture(a,u+px*vec2(-1,-1))+texture(a,u+px*vec2(1,-1))+texture(a,u+px*vec2(-1,1))+texture(a,u+px*vec2(1,1)));}`,
/* maskeyi kameranın kenarlarına oturt: rengi benzeyen komşular daha çok söz sahibi */
ince:H+`uniform sampler2D a,q,m;uniform vec2 px;void main(){vec3 c=texture(a,u).rgb;float s=0.,t=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 d=vec2(x,y),v=u+d*px;vec3 k=texture(q,v).rgb-c;float z=exp(-dot(d,d)*.22-dot(k,k)*70.);s+=z*texture(m,v).r;t+=z;}o=vec4(t>1e-4?s/t:texture(m,u).r);}`,
/* kişi bulanıklığa karışmasın diye arka plan ağırlıklı (yoksa kişinin çevresinde hâle olur) */
on:H+LUM+`uniform sampler2D a,m;void main(){float k=1.-smoothstep(.15,.6,texture(m,u).r);k=max(k,.004);o=vec4(ay(texture(a,u).rgb)*k,k);}`,
bul:H+`uniform sampler2D a;uniform vec2 d;void main(){vec4 s=vec4(0);float t=0.;for(int i=-8;i<=8;i++){float x=float(i),k=exp(-x*x*.045);s+=k*texture(a,u+d*x);t+=k;}o=s/t;}`,
son:H+LUM+`uniform sampler2D a,m,b;uniform int tur;uniform vec2 olc;void main(){vec3 c=ay(texture(a,u).rgb);if(tur==0){o=vec4(c,1);return;}float k=smoothstep(.38,.72,texture(m,u).r);vec3 z;if(tur==1){vec4 q=texture(b,u);z=q.rgb/max(q.a,1e-4);}else z=texture(b,(u-.5)*olc+.5).rgb;o=vec4(mix(z,c,k),1);}`};
function prog(k){const y=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS)&&!g.isContextLost())throw Error(k+': '+g.getShaderInfoLog(x));return x};const p=g.createProgram();g.attachShader(p,y(g.VERTEX_SHADER,VS));g.attachShader(p,y(g.FRAGMENT_SHADER,FS[k]));g.bindAttribLocation(p,0,'p');g.linkProgram(p);p.u={};return p}
const un=(p,k)=>k in p.u?p.u[k]:(p.u[k]=g.getUniformLocation(p,k));
function doku(k,W,Hh,ic,bi,ty,veri=null){const t=TX[k]||(TX[k]={t:g.createTexture(),f:null});g.bindTexture(g.TEXTURE_2D,t.t);for(const[a,b]of[[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,a,b);
  if(ic)g.texImage2D(g.TEXTURE_2D,0,ic,W,Hh,0,bi,ty,veri);t.w=W;t.h=Hh;return t}
function hedef(k,W,Hh,yuk){const t=yuk?doku(k,W,Hh,g.RGBA16F,g.RGBA,g.HALF_FLOAT):doku(k,W,Hh,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE);t.f=t.f||g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,t.f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t.t,0);return t}
function glKur(){cv=new OffscreenCanvas(2,2);g=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,desynchronized:false,preserveDrawingBuffer:false});if(!g)throw Error('webgl2 yok');
  cv.addEventListener('webglcontextlost',e=>e.preventDefault());cv.addEventListener('webglcontextrestored',()=>{TX={};w=0;yap()});yap()}
function yap(){F16=!!(g.getExtension('EXT_color_buffer_half_float')||g.getExtension('EXT_color_buffer_float'));PR={};for(const k in FS)PR[k]=prog(k);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);g.pixelStorei(g.UNPACK_ALIGNMENT,1);if(resim)resimKoy()}
function resimKoy(){doku('resim',0,0);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,resim);rW=resim.width;rH=resim.height}
function boy(W,Hh){w=W;h=Hh;cv.width=w;cv.height=h;const a=Math.max(2,w>>2),b=Math.max(2,h>>2);hedef('q',a,b);hedef('ince',w>>1,h>>1);hedef('b1',a,b,F16);hedef('b2',a,b,F16);motorSec()}
function ciz(p,t,S,U={},ekran){p=PR[p];g.useProgram(p);g.bindFramebuffer(g.FRAMEBUFFER,ekran?null:t.f);g.viewport(0,0,ekran?w:t.w,ekran?h:t.h);let i=0;for(const k in S){g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,TX[S[k]].t);g.uniform1i(un(p,k),i++)}g.activeTexture(g.TEXTURE0);
  for(const k in U){const v=U[k],l=un(p,k);if(Array.isArray(v))g.uniform2f(l,v[0],v[1]);else if(k==='tur')g.uniform1i(l,v);else g.uniform1f(l,v)}g.uniform1f(un(p,'ters'),ekran?-1:1);g.drawArrays(g.TRIANGLES,0,3)}
/* ── motor: yatay görüntüde 256×144, dikte ve karede 256×256 ağ ── */
const al=async f=>{const r=await fetch('vendor/zemin/'+f+'?v='+V);if(!r.ok)throw Error(f+' '+r.status);return r.arrayBuffer()};
let tekrar=0;let mod=null;const der=()=>mod||(mod=(async()=>{try{return await WebAssembly.compile(await al('zemin-r.wasm'))}catch(e){if(!(e instanceof WebAssembly.CompileError))throw e;return WebAssembly.compile(await al('zemin.wasm'))}})().catch(e=>{mod=null;throw e}));
const AG={};
function motorSec(){const k=w>h*1.2?'yatay':'kare';kur0=k;E=null;varM=false;
  /* ağ boyuna bağlı dokular; maske boş = her yer arka plan */
  mW=256;mH=k==='yatay'?144:256;MS=new Uint8Array(mW*mH*4);mask=new Uint8Array(mW*mH);eski=new Float32Array(mW*mH);hedef('gir',mW,mH);doku('m',mW,mH,g.R8,g.RED,g.UNSIGNED_BYTE,mask);if(!A.zem)return;
  (AG[k]=AG[k]||(async()=>{const[m,b]=await Promise.all([der(),al(k+'.bin')]),x=(await WebAssembly.instantiate(m,{})).exports,p=x.al(b.byteLength);new Uint8Array(x.memory.buffer,p,b.byteLength).set(new Uint8Array(b));if(!x.kur(p))throw Error('model okunamadı');return x})())
    .then(x=>{if(kur0===k){E=x;tekrar=0;de({t:'hazir'})}}).catch(e=>{AG[k]=null;if(kur0!==k)return;/* internet koptuysa birkaç kez daha dene */if(tekrar++<2)setTimeout(()=>{if(kur0===k&&!E&&A.zem)motorSec()},2500);else{tekrar=0;de({t:'hata',m:String(e&&e.message||e)})}})}
function ayir(){const N=mW*mH,t0=performance.now(),x=new Float32Array(E.memory.buffer,E.giris(),N*3);for(let i=0,j=0,k=0;i<N;i++,j+=4,k+=3){x[k]=MS[j]/255;x[k+1]=MS[j+1]/255;x[k+2]=MS[j+2]/255}
  E.calis();const y=new Float32Array(E.memory.buffer,E.cikis(),N);
  /* zamanda yumuşatma: küçük oynamalar (titreme) süzülür, gerçek hareket hemen geçer */
  for(let i=0;i<N;i++){const f=y[i]-eski[i],d=Math.min(1,Math.abs(f)*2.2),v=varM?eski[i]+f*(.3+.7*d*d):y[i];eski[i]=v;mask[i]=v*255+.5}varM=true;
  g.bindTexture(g.TEXTURE_2D,TX.m.t);g.texSubImage2D(g.TEXTURE_2D,0,0,0,mW,mH,g.RED,g.UNSIGNED_BYTE,mask);
  const ms=performance.now()-t0;sur=sur?sur*.9+ms*.1:ms;adim=sur>46?3:sur>24?2:1}
/* ortalama parlaklık (kişi biliniyorsa onun parlaklığı) → hedefe yaklaştıran eğri; yavaş değişir, görüntü nabız gibi atmaz */
function isikOlc(){if(!A.isik){gam=1;return}let s=0,t=1e-6;for(let i=0;i<mask.length;i+=7){const j=i*4,k=varM?.15+mask[i]/255:1;s+=k*(MS[j]*.299+MS[j+1]*.587+MS[j+2]*.114)/255;t+=k}
  const L=Math.min(.98,Math.max(.02,s/t)),he=L<.40?Math.max(.42,Math.log(.46)/Math.log(L)):1;gam+=(Math.min(1,he)-gam)*(n<20?.3:.04)}
function isle(kaynak,W,Hh){if(!g)glKur();if(g.isContextLost())return false;if(W!==w||Hh!==h)boy(W,Hh);n++;
  doku('kam',0,0);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,kaynak);const zem=!!A.zem;
  if(zem||A.isik)ciz('kuc',TX.q,{a:'kam'},{px:[1/w,1/h]});
  if(zem&&E&&n%adim===0||A.isik&&n%6===1){ciz('kuc',TX.gir,{a:'q'},{px:[.3/mW,.3/mH]});g.readPixels(0,0,mW,mH,g.RGBA,g.UNSIGNED_BYTE,MS);if(zem&&E&&n%adim===0)ayir();isikOlc()}else if(!A.isik)gam=1;
  if(zem){ciz('ince',TX.ince,{a:'kam',q:'q',m:'m'},{px:[1/mW,1/mH]});
    const rs=resim&&A.zem!=='az'&&A.zem!=='cok';
    if(!rs){const r=(A.zem==='az'?.011:.026)*Math.max(w,h)/4*2.6/8,x=1/TX.b1.w,y=1/TX.b1.h;ciz('on',TX.b1,{a:'q',m:'ince'},{gam});for(const k of[1,.55]){ciz('bul',TX.b2,{a:'b1'},{d:[r*k*x,0]});ciz('bul',TX.b1,{a:'b2'},{d:[0,r*k*y]})}}
    const o=(w/h)/(rW/rH);ciz('son',null,{a:'kam',m:'ince',b:rs?'resim':'b1'},{gam,tur:rs?2:1,olc:o<1?[o,1]:[1,1/o]},true)}
  else ciz('son',null,{a:'kam'},{gam,tur:0},true);return true}
async function akis(r,wr){const R=r.getReader(),W=wr.getWriter();for(;;){const{done,value:f}=await R.read();if(done)break;let y=null;try{if(isle(f,f.displayWidth,f.displayHeight))y=new VideoFrame(cv,{timestamp:f.timestamp,alpha:'discard'})}catch(e){hata(e)}finally{f.close()}if(y)try{await W.write(y)}catch{y.close();break}}W.close().catch(()=>{})}
/* çizim bozulursa kare gönderilmez (ham görüntü yerine donar) */
function hata(e){const m=String(e&&e.message||e);if(m!==son){son=m;de({t:'hata',m})}}
onmessage=e=>{const d=e.data;if(d.t==='ayar'){const z=A.zem;A=d.a;V=d.v||V;if(g&&w&&A.zem&&!z)motorSec()}else if(d.t==='resim'){resim=d.b;if(g&&resim)resimKoy()}else if(d.t==='akis')akis(d.r,d.w).catch(hata);
  else if(d.t==='kare'){let b=null;try{if(isle(d.b,d.b.width,d.b.height))b=cv.transferToImageBitmap()}catch(x){hata(x)}d.b.close();postMessage({t:'cik',b},b?[b]:[])}
  else if(d.t==='tik'){clearInterval(self._z);self._z=setInterval(()=>de({t:'tik'}),1000/30)}else if(d.t==='olc')de({t:'olcum',sur,adim,gam,n,varM})};
