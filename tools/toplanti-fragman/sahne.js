// Fragman sahnesi: karanlık oda, masa, ekranlar. Işığı ekranların kendisi verir.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {CEKIM} from './cekimler.js';
const Q=new URLSearchParams(location.search),DIK=Q.has('dik'),OL=+Q.get('olcek')||1,ORN=+Q.get('ornek')||12;
const W=Math.round((DIK?1080:1920)*OL),H=Math.round((DIK?1350:804)*OL);
const cv=document.querySelector('canvas');cv.width=W;cv.height=H;
const R=new T.WebGLRenderer({canvas:cv,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
R.setPixelRatio(1);R.setSize(W,H,false);R.shadowMap.enabled=true;R.shadowMap.type=T.BasicShadowMap;R.toneMapping=T.NoToneMapping;R.outputColorSpace=T.LinearSRGBColorSpace;R.autoClear=true;R.shadowMap.autoUpdate=false;
const S=new T.Scene();S.background=new T.Color(0x010204);
const cam=new T.PerspectiveCamera(30,W/H,.01,30),aynaCam=new T.PerspectiveCamera();
const TL=new T.TextureLoader(),yuk=(u,srgb,rep)=>TL.loadAsync(u).then(t=>{t.wrapS=t.wrapT=T.RepeatWrapping;if(srgb)t.colorSpace=T.SRGBColorSpace;if(rep)t.repeat.set(...rep);t.anisotropy=1;return t});
let sd=1;const rnd=()=>{sd=(sd*16807)%2147483647;return(sd-1)/2147483646};
const mat=(c,r=.5,m=0,o={})=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,...o});
const mesh=(g,m,p,g2=S)=>{const o=new T.Mesh(g,m);if(p)o.position.set(...p);o.castShadow=o.receiveShadow=true;g2.add(o);return o};
const O={}; // sahnedeki nesneler
// ---------- cihazlar ----------
function yuvarlak(w,h,r,seg=10){const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.absarc(x+w-r,y+r,r,-Math.PI/2,0);s.lineTo(x+w,y+h-r);s.absarc(x+w-r,y+h-r,r,0,Math.PI/2);s.lineTo(x+r,y+h);s.absarc(x+r,y+h-r,r,Math.PI/2,Math.PI);s.lineTo(x,y+r);s.absarc(x+r,y+r,r,Math.PI,Math.PI*1.5);
 const g=new T.ShapeGeometry(s,seg),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/w+.5,p.getY(i)/h+.5);return g}
function levha(w,h,d,r,bev){const s=new T.Shape(),x=-w/2+bev,y=-h/2+bev;w-=2*bev;h-=2*bev;r-=bev;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.absarc(x+w-r,y+r,r,-Math.PI/2,0);s.lineTo(x+w,y+h-r);s.absarc(x+w-r,y+h-r,r,0,Math.PI/2);s.lineTo(x+r,y+h);s.absarc(x+r,y+h-r,r,Math.PI/2,Math.PI);s.lineTo(x,y+r);s.absarc(x+r,y+r,r,Math.PI,Math.PI*1.5);
 const g=new T.ExtrudeGeometry(s,{depth:d-2*bev,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelSegments:3,curveSegments:8});g.translate(0,0,-(d-2*bev)/2);return g}
class Ekran{ // ışık veren ekran: doku + küçük renk haritası + gölgeli ışık
 constructor(ad,w,h,r,g,z){this.ad=ad;this.w=w;this.h=h;this.tex=new T.Texture();this.tex.colorSpace=T.SRGBColorSpace;this.tex.anisotropy=4;this.tex.generateMipmaps=true;this.tex.minFilter=T.LinearMipmapLinearFilter;
  this.u={m:{value:this.tex},g:{value:0},k:{value:new T.Vector4(1,1,0,0)},cam2:{value:new T.Vector3()},sis:{value:0}};
  this.mat=new T.ShaderMaterial({uniforms:this.u,vertexShader:'varying vec2 v;varying vec3 n,p;void main(){v=uv;vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',
   fragmentShader:'uniform sampler2D m;uniform float g,sis;uniform vec4 k;varying vec2 v;varying vec3 n,p;void main(){vec3 e=normalize(cameraPosition-p);float c=abs(dot(n,e));vec3 a=texture2D(m,v*k.xy+k.zw).rgb*g*mix(.62,1.,smoothstep(.0,.55,c));float f=pow(1.-c,5.);gl_FragColor=vec4(a*(1.-f*.6)+vec3(.010,.013,.02)*f+vec3(.0012,.0015,.002),1.);}'});
  this.o=new T.Mesh(yuvarlak(w,h,r),this.mat);this.o.position.z=z;g.add(this.o);
  this.l=new T.SpotLight(0xffffff,0,6,1.28,.55,2);this.l.castShadow=true;this.l.shadow.mapSize.set(768,768);this.l.shadow.camera.near=.02;this.l.shadow.camera.far=5;this.l.shadow.bias=-.002;this.l.shadow.normalBias=.004;S.add(this.l,this.l.target);
  this.c=new OffscreenCanvas(12,8);this.x=this.c.getContext('2d',{willReadFrequently:true});this.x.imageSmoothingQuality='high';this.px=null;this.guc=1}
 /* i. küçük çizimde ışık, ekranın i. sabit noktasından gelir (kareler arasında yer değişmez → titreme yok); rengi o noktaya en yakın bölgenin ortalaması */
 nokta(n){if(this.nn===n&&this.np===this.px)return this.ns;this.nn=n;this.np=this.px;const s=NOK(n).map(([a,b])=>[a,b,0,0,0]),q=v=>Math.pow(v/255,2.2);for(let y=0;y<8;y++)for(let x=0;x<12;x++){const a=(x+.5)/12,b=(y+.5)/8;let e=0,m=9;s.forEach((p,i)=>{const d=((p[0]-a)*1.6)**2+(p[1]-b)**2;if(d<m){m=d;e=i}});const c=(y*12+x)*4;for(let r=0;r<3;r++)s[e][2+r]+=q(this.px[c+r])*n/96}return this.ns=s}
 ornekle(g,i,N){this.u.g.value=g;if(!this.px||g<=0){this.l.intensity=0;return}const[a,b,r,G,B]=this.nokta(N)[i],m=Math.max(r,G,B,1e-4);
  this.l.color.setRGB(r/m,G/m,B/m);this.l.intensity=m*g*this.w*this.h*9.5*this.guc;const v=new T.Vector3((a-.5)*this.w,(.5-b)*this.h,.004);this.o.localToWorld(v);this.l.position.copy(v);const n=new T.Vector3((a-.5)*this.w,(.5-b)*this.h,1);this.o.localToWorld(n);this.l.target.position.copy(n);this.l.target.updateMatrixWorld()}}
const NOK=n=>Array.from({length:n},(_,i)=>[(.5+i*.7548777)%1,(.5+i*.5698403)%1]); // R2 dizisi: eşit dağılmış noktalar
const EK={};
const siyah=mat(0x0a0b0d,.35,.2),metal=mat(0x8d9096,.32,.95),koyu=mat(0x15161a,.55,.1),cam3=mat(0x020203,.08,0);
function monitor(){const g=new T.Group();S.add(g);mesh(levha(.624,.399,.012,.012,.003),siyah,[0,.318,0],g);const e=new T.Group();e.position.set(0,.318,0);g.add(e);EK.mon=new Ekran('mon',.608,.38,.006,e,.0068);
 mesh(new RoundedBoxGeometry(.055,.24,.014,3,.005),metal,[0,.15,-.022],g);mesh(new RoundedBoxGeometry(.24,.008,.17,3,.004),metal,[0,.004,-.01],g);O.mon=g}
function telefon(){const g=new T.Group();S.add(g);mesh(levha(.0752,.1575,.0082,.0128,.0022),metal,null,g);mesh(yuvarlak(.0722,.1545,.0112),cam3,[0,0,.00415],g).castShadow=false;EK.tel=new Ekran('tel',.0694,.1502,.0092,g,.0043);
 mesh(new RoundedBoxGeometry(.0012,.016,.0032,2,.0005),metal,[.0378,.022,0],g);const k=mesh(yuvarlak(.0165,.0046,.0023),new T.MeshBasicMaterial({color:0}),[0,.0695,.0046],g);k.castShadow=false;O.tel=g}
function dizustu(){const g=new T.Group();S.add(g);mesh(levha(.325,.226,.0095,.011,.0025),metal,[0,.0052,0],g).rotation.x=-Math.PI/2;const kap=new T.Group();kap.position.set(0,.0105,-.108);g.add(kap);mesh(levha(.325,.218,.005,.011,.0016),metal,[0,.109,-.0026],kap);mesh(yuvarlak(.319,.212,.009),cam3,[0,.109,.0002],kap).castShadow=false;const e=new T.Group();e.position.set(0,.109,0);kap.add(e);EK.diz=new Ekran('diz',.309,.193,.004,e,.0008);
 const k=new T.InstancedMesh(new RoundedBoxGeometry(.0162,.0022,.0152,2,.001),koyu,14*5);let n=0;const m=new T.Matrix4;for(let y=0;y<5;y++)for(let x=0;x<14;x++){m.makeTranslation((x-6.5)*.0193,.0108,-.062+y*.0185);k.setMatrixAt(n++,m)}k.receiveShadow=true;g.add(k);mesh(yuvarlak(.105,.064,.004),mat(0x7d8086,.3,.9),[0,.01015,.064],g).rotation.x=-Math.PI/2;O.diz=g;O.kap=kap;kap.rotation.x=-.3}
function klavye(){const g=new T.Group();S.add(g);mesh(new RoundedBoxGeometry(.33,.016,.125,3,.005),mat(0x1b1c21,.5,.2),[0,.009,0],g);const G=new RoundedBoxGeometry(.0172,.009,.0172,2,.0028),c=[0x2a2c33,0x3a3d46,0xb8571f];const satir=[15,14.5,14,13.5,12];let i=0;const K=new T.InstancedMesh(G,mat(0xffffff,.62),75),m=new T.Matrix4,cl=new T.Color;
 for(let y=0;y<5;y++)for(let x=0;x<15;x++){const bos=y==4&&x>3&&x<9;m.makeTranslation((x-7)*.0205,.021+(4-y)*.0006,-.044+y*.0212);if(y==4&&x==6)m.scale(new T.Vector3(6,1,1));K.setMatrixAt(i,bos&&x!=6?new T.Matrix4().makeScale(0,0,0):m);cl.set(x==0&&y==0?c[2]:(x>12||x==0||y==4&&x!=6)?c[0]:c[1]);K.setColorAt(i,cl);i++}K.castShadow=K.receiveShadow=true;g.add(K);O.kla=g}
function fare(){const s=new T.SphereGeometry(1,32,20);s.scale(.031,.02,.054);const p=s.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)<0)p.setY(i,0);s.computeVertexNormals();O.far=mesh(s,mat(0x1c1d22,.4),[0,0,0])}
function kupa(){const g=new T.Group();S.add(g);const P=[[0,0],[.034,0],[.039,.004],[.041,.09],[.0385,.092],[.037,.088],[.0355,.012],[0,.008]].map(a=>new T.Vector2(...a));const m=mat(0xc9c2b6,.35);m.side=T.DoubleSide;mesh(new T.LatheGeometry(P,48),m,null,g);const h=mesh(new T.TorusGeometry(.024,.0052,12,28,Math.PI*1.1),m,[.04,.047,0],g);h.rotation.z=-Math.PI*.55;mesh(new T.CircleGeometry(.0365,40),mat(0x1a0d06,.12),[0,.074,0],g).rotation.x=-Math.PI/2;O.kup=g}
function kulaklik(){const g=new T.Group();S.add(g);const m=mat(0x1d1e23,.45,.1),y=mat(0x0d0d0f,.85),v=[];for(let i=0;i<=40;i++){const a=Math.PI*i/40;v.push(new T.Vector3(Math.cos(a)*.078,Math.sin(a)*.092,0))}const c=new T.CatmullRomCurve3(v);const b=new T.TubeGeometry(c,60,.0065,10);b.scale(1,1,2);mesh(b,m,null,g);
 for(const s of[-1,1]){const k=new T.Group();k.position.set(s*.074,-.012,0);k.rotation.z=s*.1;g.add(k);const C=mesh(new T.LatheGeometry([[0,.013],[.028,.0125],[.036,.008],[.038,0],[.036,-.006],[0,-.006]].map(a=>new T.Vector2(...a)),48),m,null,k);C.rotation.z=-s*Math.PI/2;C.scale.set(1,1,.86);C.position.x=s*.006;const Y=mesh(new T.TorusGeometry(.0265,.0115,16,44),y,[-s*.008,0,0],k);Y.rotation.y=Math.PI/2;Y.scale.set(.86,1,1);const M=mesh(new T.TorusGeometry(.031,.0012,8,48),metal,[s*.0165,0,0],k);M.rotation.y=Math.PI/2;M.scale.set(.86,1,1);mesh(new T.CylinderGeometry(.0042,.0042,.05,12),metal,[0,.05,0],k)}O.kul=g}
// ---------- oda ----------
const YANSI=new T.WebGLRenderTarget(Math.round(W/2),Math.round(H/2),{type:T.HalfFloatType});
let masaMat;
async function oda(){const C='american_walnut_veneer',[d,r,n,w,wn,wr]=await Promise.all([yuk(`/ph/tx/${C}_diff.jpg`,1,[2.2,1]),yuk(`/ph/tx/${C}_rough.jpg`,0,[2.2,1]),yuk(`/ph/tx/${C}_nor_gl.jpg`,0,[2.2,1]),yuk('/ph/tx/brushed_concrete_diff.jpg',1,[2,1.2]),yuk('/ph/tx/brushed_concrete_nor_gl.jpg',0,[2,1.2]),yuk('/ph/tx/brushed_concrete_rough.jpg',0,[2,1.2])]);
 d.anisotropy=2;masaMat=mat(0x8a7a70,.6,0,{map:d,roughnessMap:r,normalMap:n,normalScale:new T.Vector2(.35,.35)});masaMat.userData={y:{value:YANSI.texture},j:{value:new T.Vector2},g:{value:.5},b:{value:new T.Vector2(W,H)}};
 masaMat.onBeforeCompile=s=>{Object.assign(s.uniforms,{yT:masaMat.userData.y,yJ:masaMat.userData.j,yG:masaMat.userData.g,yB:masaMat.userData.b});s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D yT;uniform vec2 yJ,yB;uniform float yG;').replace('#include <opaque_fragment>',`{vec2 q=gl_FragCoord.xy/yB;q.x=1.-q.x;float c=clamp(dot(normalize(vViewPosition),normal),0.,1.);float f=.05+.75*pow(1.-c,4.);vec2 o=(normal.xy-normalize(normalMatrix[1]).xy)*.05;outgoingLight+=texture2D(yT,q+yJ*roughnessFactor+o).rgb*f*yG;}\n#include <opaque_fragment>`)
  .replace('#include <common>','uniform mat3 normalMatrix;\n#include <common>')};
 const m=mesh(new RoundedBoxGeometry(2,.04,.86,3,.006),masaMat,[0,-.02,.12]);m.castShadow=false;O.masa=m;
 const wm=new T.MeshLambertMaterial({color:0x5a5f6c,map:w}),wz=-.62; // pencereli duvar
 const wx0=-1.5,wx1=-.42,wy0=.12,wy1=1.35;const D=(x0,x1,y0,y1)=>{const g=new T.PlaneGeometry(x1-x0,y1-y0),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,(p.getX(i)+(x0+x1)/2)*.6,(p.getY(i)+(y0+y1)/2)*.6);const o=mesh(g,wm,[(x0+x1)/2,(y0+y1)/2,wz]);o.castShadow=false};
 D(-4,wx0,-1.2,2.6);D(wx1,4,-1.2,2.6);D(wx0,wx1,-1.2,wy0);D(wx0,wx1,wy1,2.6);
 const cm=mat(0x202227,.5,.3),cw=wx1-wx0,ch=wy1-wy0,cx=(wx0+wx1)/2,cy=(wy0+wy1)/2;for(const[a,b,x,y]of[[cw+.05,.05,cx,wy0],[cw+.05,.05,cx,wy1],[.05,ch,wx0,cy],[.05,ch,wx1,cy],[.03,ch,cx,cy]])mesh(new T.BoxGeometry(a,b,.07),cm,[x,y,wz]);mesh(new RoundedBoxGeometry(cw+.16,.025,.16,2,.005),cm,[cx,wy0-.01,wz+.05]);
 // dışarısı: odak dışı şehir ışıkları
 sd=77;const c=new OffscreenCanvas(1600,1100),x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,1100);g.addColorStop(0,'#0a1022');g.addColorStop(.55,'#1a2440');g.addColorStop(.8,'#2a2a3e');g.addColorStop(1,'#0e111c');x.fillStyle=g;x.fillRect(0,0,1600,1100);
 for(let i=0;i<26;i++){const X=rnd()*1600,w=70+rnd()*150,h=180+rnd()*430;x.filter='blur(14px)';x.fillStyle=`rgba(8,11,20,${.55+rnd()*.35})`;x.fillRect(X,1000-h,w,h+100)}
 x.globalCompositeOperation='lighter';for(let i=0;i<240;i++){const X=rnd()*1600,Y=1000-Math.pow(rnd(),1.5)*640,r=9+rnd()*24,k=rnd(),a=.10+rnd()*.42;const cl=k<.70?`255,${170+rnd()*50|0},${90+rnd()*50|0}`:k<.93?'170,205,255':k<.97?'255,90,70':'90,230,190';x.filter='blur(1.6px)';const q=x.createRadialGradient(X,Y,0,X,Y,r);q.addColorStop(0,`rgba(${cl},${a*.75})`);q.addColorStop(.82,`rgba(${cl},${a})`);q.addColorStop(1,`rgba(${cl},0)`);x.fillStyle=q;x.beginPath();x.arc(X,Y,r,0,7);x.fill()}
 const ct=new T.CanvasTexture(c);ct.colorSpace=T.SRGBColorSpace;const ds=new T.Mesh(new T.PlaneGeometry(4.4,3.03),new T.MeshBasicMaterial({map:ct}));ds.position.set(-1.5,.95,-2.4);S.add(ds);O.dis=ds;ds.material.color.setScalar(.85);
 // kar (dışarıda) ve toz (içeride)
 const kc=new OffscreenCanvas(64,64),kx=kc.getContext('2d'),kg=kx.createRadialGradient(32,32,0,32,32,31);kg.addColorStop(0,'rgba(255,255,255,1)');kg.addColorStop(.55,'rgba(255,255,255,.75)');kg.addColorStop(1,'rgba(255,255,255,0)');kx.fillStyle=kg;kx.fillRect(0,0,64,64);const kt=new T.CanvasTexture(kc);
 const nokta=(n,f,s,c,o)=>{const g=new T.BufferGeometry,a=new Float32Array(n*3);const B=[];for(let i=0;i<n;i++)B.push(f());g.setAttribute('position',new T.BufferAttribute(a,3));const p=new T.Points(g,new T.PointsMaterial({map:kt,size:s,color:c,transparent:true,opacity:o,depthWrite:false,blending:T.AdditiveBlending,sizeAttenuation:true}));p.frustumCulled=false;p.B=B;S.add(p);return p};
 O.kar=nokta(170,()=>[-2.6+rnd()*2.6,rnd()*2.4,-2.2+rnd()*1.45,.12+rnd()*.14,rnd()*7,.02+rnd()*.05],.03,0xbfd0ee,.5);O.toz=nokta(60,()=>[-1+rnd()*2,rnd()*.8,-.5+rnd()*1.5,(rnd()-.5)*.01,rnd()*7,.006+rnd()*.012],.0032,0xffe2c0,.2);
 // başlık: lamba konisi
 O.lam=new T.SpotLight(0xffa457,0,5,.95,.7,2);O.lam.castShadow=true;O.lam.shadow.mapSize.set(1024,1024);O.lam.shadow.camera.near=.03;O.lam.shadow.camera.far=4;O.lam.shadow.bias=-.002;O.lam.shadow.normalBias=.003;S.add(O.lam,O.lam.target);
 O.ay=new T.DirectionalLight(0x7f9fe0,.35);O.ay.position.set(-1.6,1.3,-1.5);S.add(O.ay,O.ay.target);O.ay.target.position.set(.3,0,.4);O.kon=new T.SpotLight(0x6f8cff,0,4,1,.8,2);S.add(O.kon,O.kon.target);S.add(O.ort=new T.HemisphereLight(0x33415f,0x120c08,.16))}
async function modeller(){const L=new GLTFLoader(),al=async(a,k,s=1)=>{const g=(await L.loadAsync(`/ph/${a}/${a}.gltf`)).scene;g.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;}});g.scale.setScalar(s);S.add(g);O[k]=g;const b=new T.Box3().setFromObject(g);g.userData.kutu=[b.min.toArray(),b.max.toArray()]};
 await Promise.all([al('desk_lamp_arm_01','lab'),al('potted_plant_04','bit'),al('rubber_duck_toy','ord'),al('alarm_clock_01','saa')])}
// ---------- görüntü işleme ----------
const tam=new T.OrthographicCamera(-1,1,1,-1,0,1),TS=new T.Scene,TQ=new T.Mesh(new T.PlaneGeometry(2,2));TS.add(TQ);
const hed=(w,h,d,n)=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:!!d,minFilter:n||T.LinearFilter,magFilter:n||T.LinearFilter});
const A=hed(W,H,1),TOP=[hed(W,H),hed(W,H)],B1=[hed(W>>2,H>>2),hed(W>>2,H>>2)],B2=[hed(W>>4,H>>4),hed(W>>4,H>>4)],B3=[hed(W>>3,H>>5),hed(W>>3,H>>5)];A.depthTexture=new T.DepthTexture(W,H,T.UnsignedIntType);
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',sh=(f,u)=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec2 v;'+f,uniforms:u,depthTest:false,depthWrite:false});
const U=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,{value:v}]));
const topla=sh(`uniform sampler2D a,d,o;uniform float w,n,f,od,ap;uniform float ilk;void main(){vec4 e=ilk>.5?vec4(0.):texture2D(o,v);vec3 c=min(texture2D(a,v).rgb,vec3(12.));float z=texture2D(d,v).r*2.-1.;z=2.*n*f/(f+n-z*(f-n));float k=clamp(ap*abs(z-od)/z,0.,60.);gl_FragColor=e+vec4(c,k)*w;}`,U({a:null,d:null,o:null,w:1,n:.01,f:30,od:1,ap:0,ilk:1}));
const boz=sh(`uniform sampler2D t;uniform vec2 p;uniform float s;uniform float esik;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/14.);vec3 q=texture2D(t,v+p*float(i)*s).rgb;if(esik>=0.){float l=max(q.r,max(q.g,q.b));q*=smoothstep(esik,esik+.8,l);}c+=q*g;w+=g;}gl_FragColor=vec4(c/w,1.);}`,U({t:null,p:new T.Vector2,s:1,esik:-1}));
const TMP=hed(W,H);
const yumus=sh(`uniform sampler2D t;uniform vec2 p;float h(vec2 q){q=fract(q*vec2(123.34,456.21));q+=dot(q,q+45.32);return fract(q.x*q.y);}
void main(){vec4 e=texture2D(t,v);float k=e.a*${(1.25/Math.sqrt(ORN)).toFixed(3)};if(k<.7){gl_FragColor=e;return;}vec3 c=e.rgb;float w=1.,r0=h(gl_FragCoord.xy)*6.28;for(int i=0;i<14;i++){float a=float(i)*2.39996+r0,r=sqrt((float(i)+.5)/14.)*k;vec4 q=texture2D(t,v+vec2(cos(a),sin(a))*r*p);float m=step(.35*k,q.a*${(1.25/Math.sqrt(ORN)).toFixed(3)}+.4);c+=q.rgb*m;w+=m;}gl_FragColor=vec4(c/w,e.a);}`,U({t:null,p:new T.Vector2(1/W,1/H)}));
const son=sh(`uniform sampler2D t,b1,b2,b3;uniform vec2 p;uniform float z,gr,vi,ex,bl,st,sr,fl,ks,sat;uniform vec3 li,ga;
float h(vec2 q){q=fract(q*vec2(123.34,456.21));q+=dot(q,q+45.32);return fract(q.x*q.y);}
vec3 al(vec2 u){return texture2D(t,u).rgb;}
vec3 ton(vec3 x){vec3 y=x*ex;return mix(y,.62+.38*(1.-exp(-(y-.62)/.38)),step(.62,y));}
void main(){vec2 d=v-.5;float r=dot(d,d);vec2 ca=d*r*ks;vec3 c=al(v);if(ks>0.){c.r=al(v+ca).r;c.b=al(v-ca).b;}
c+=texture2D(b1,v).rgb*bl*.55+texture2D(b2,v).rgb*bl*.8;c+=texture2D(b3,v).rgb*vec3(.45,.7,1.25)*st;c=ton(c);
c=pow(max(c,0.),vec3(1./2.2));float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,sat);c=pow(c,ga);c=mix(c,c*c*(3.-2.*c),.30);c+=li*(1.-c)*(1.-c);
c*=1.-vi*smoothstep(.12,.62,r*1.35);c=mix(c,vec3(1.),fl)*sr;float n=0.;for(int i=0;i<2;i++){vec3 q=fract(vec3(floor(gl_FragCoord.xy)+float(i)*57.,floor(z*24.+.5)+float(i)*13.)*.1031);q+=dot(q,q.zyx+31.32);n+=fract((q.x+q.y)*q.z);}n-=1.;c+=n*gr*(.35+l*(1.-l)*2.4)*step(.001,sr);gl_FragColor=vec4(c,1.);}`,
 U({t:null,b1:null,b2:null,b3:null,p:new T.Vector2(1/W,1/H),z:0,gr:.035,vi:.55,ex:1,bl:.5,st:.25,sr:1,fl:0,ks:.012,sat:1,li:new T.Vector3(0,0,0),ga:new T.Vector3(1,1,1)}));
const gec=(m,h)=>{TQ.material=m;R.setRenderTarget(h);R.render(TS,tam)};
// ---------- kare ----------
const RES=new Map;async function resim(u){if(RES.has(u))return RES.get(u);const p=fetch(u).then(r=>{if(!r.ok)throw Error('yok '+u);return r.blob()}).then(b=>createImageBitmap(b,{imageOrientation:'flipY'}).then(async f=>({f,d:await createImageBitmap(b)})));RES.set(u,p);if(RES.size>14)RES.delete(RES.keys().next().value);return p}
const G=(a,b,t)=>a+(b-a)*t;
const gur=(t,s)=>Math.sin(t*1.7+s)*.5+Math.sin(t*2.9+s*2.3)*.3+Math.sin(t*5.3+s*4.1)*.12; // el kamerası
function yerles(P){for(const k in O){const o=O[k];if(!o.isObject3D||'masa dis kar toz lam ay kon ort kap'.includes(k))continue;const p=P[k];o.visible=!!p;if(p){o.position.set(p[0],p[1],p[2]);o.rotation.set(p[4]||0,p[3]||0,p[5]||0,'YXZ');if(p[6])o.scale.setScalar(p[6])}}O.kap.rotation.x=P.kapak??-.3}
// başlık: fener yanar, ışığı süpürür · son: emeği geçenler
const ADU=U({l:null,y:null,t:0,o:W/H,dik:DIK?1:0,z:0});
const adM=sh(`uniform sampler2D l,y;uniform float t,o,dik,z;float h(vec2 q){q=fract(q*vec2(123.34,456.21));q+=dot(q,q+45.32);return fract(q.x*q.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return n(p)*.5+n(p*2.1+3.)*.28+n(p*4.3+9.)*.16;}
float sm(float a,float b,float x){return smoothstep(a,b,x);}
void main(){vec2 p=(v-.5)*vec2(o,1.);float k=mix(.94,.62,dik)*(1.+t*.006);p/=k;p.y-=.03;vec2 q=vec2(p.x/1.7778+.5,p.y+.5);vec3 g=vec3(0.);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)g=pow(texture2D(l,q).rgb,vec3(2.2))*sm(0.,.06,q.x)*sm(1.,.94,q.x)*sm(0.,.03,q.y)*sm(1.,.97,q.y);
 vec2 c=vec2(0.,.102),d=p-c;float r=length(d),on=sm(.35,.8,t)*(1.-.35*step(.46,fract(t*9.))*step(t,.95)),bit=1.-sm(6.9,7.8,t);float a=-1.35+t*1.05;float yz=cos(a);
 float bm=0.;for(int i=0;i<2;i++){float s=i==0?1.:-1.;float X=s*sin(a);float ar=max(.03,abs(X));vec2 e=vec2(X>=0.?1.:-1.,-.07);e=normalize(e);float al=dot(d,e),pr=abs(d.x*e.y-d.y*e.x);float w=.018+al*(.10+.20*(1.-ar));float on2=sm(-.01,.05,al)*exp(-al*(.55+1.6*(1.-ar)));bm+=on2*exp(-pr*pr/(w*w))*mix(.35,1.,ar);}
 float kar=pow(max(0.,yz),18.);float sis=.35+1.1*fb(p*3.+vec2(t*.12,-t*.03));
 vec3 sic=vec3(1.,.62,.26);vec3 col=vec3(0.);col+=sic*bm*sis*1.15*on;col+=sic*(.018/(r*r*9.+.03))*on*(.30+1.3*kar);col+=vec3(1.,.80,.5)*exp(-r*r*900.)*on*(.6+2.5*kar);
 float yzi=sm(-.27,-.29,p.y)*sm(-.44,-.42,p.y);float x=p.x/.42+.5;float ac=yzi>.5?sm(0.,.35,(t-2.)*.55-x*.35):1.;float is=yzi>.5?1.:clamp(.05*on+sm(.9,2.4,t)*.95,0.,1.);float ca=max(g.r,max(g.g,g.b));col+=g*ac*is*(1.+.5*bm);
 vec2 yv=vec2(p.x/.50+.5,(p.y+.468)/.050+.5);if(yv.x>0.&&yv.x<1.&&yv.y>0.&&yv.y<1.)col+=vec3(.93,.88,.80)*texture2D(y,yv).a*sm(3.,4.2,t)*.8;
 col*=bit;gl_FragColor=vec4(col,0.);}`,ADU);
const yzM=sh(`uniform sampler2D y;uniform float a;void main(){gl_FragColor=vec4(texture2D(y,v).rgb*a,0.);}`,U({y:null,a:0}));let hz=0;
async function adHazir(){if(hz)return;hz=1;for(const[w,f]of[[500,'Medium'],[400,'Regular']]){const x=new FontFace('G','url(/yazi/Geist-'+f+'.woff2)',{weight:w});await x.load();document.fonts.add(x)}
 ADU.l.value=await yuk('/cek/lumen/0122.jpg');ADU.l.value.minFilter=T.LinearMipmapLinearFilter;const c=new OffscreenCanvas(1488,149),x=c.getContext('2d');x.font='500 92px G';x.letterSpacing='34px';x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.fillText('TOPLANTI',744+17,78);ADU.y.value=new T.CanvasTexture(c);
 const k=new OffscreenCanvas(W,H),q=k.getContext('2d');q.fillStyle='#000';q.fillRect(0,0,W,H);const u=(DIK?1.25:1.05)*OL;q.textAlign='center';const S_=[['400','Müzik','Peter Fancher — “Your Redemption Is Nigh” (CC BY-NC 3.0)'],['400','Karakterler','Caminandes · Big Buck Bunny · Cosmos Laundromat','© Blender Foundation (CC BY)']];let y=H/2-86*u;for(const[,b,...s]of S_){q.font=`400 ${20*u}px G`;q.fillStyle='rgba(255,255,255,.42)';q.fillText(b,W/2,y);y+=36*u;q.fillStyle='rgba(255,255,255,.82)';q.font=`500 ${25*u}px G`;for(const m of s){q.fillText(m,W/2,y);y+=34*u}y+=30*u}
 yzM.uniforms.y.value=new T.CanvasTexture(k);yzM.uniforms.y.value.colorSpace=T.SRGBColorSpace}
async function adKare(D){await adHazir();let m;if(D.yazi!=null){m=yzM;const t=D.yazi;yzM.uniforms.a.value=Math.min(1,Math.max(0,t/.35))*Math.min(1,Math.max(0,(2.2-t)/.35))}else{m=adM;ADU.t.value=D.ad}gec(m,TOP[0])}
window.kare=async(z)=>{const c=CEKIM.find(c=>z>=c.b&&z<c.s)||CEKIM.at(-1),t=z-c.b,N=c.ornek||ORN;sd=(Math.round(c.b*1000)*7919+13)%2147483646+1; // tohum plan boyunca aynı: kareler arasında yalnız film greni oynar

 const D=c.kur(t,DIK);if(D.ac===0){R.setRenderTarget(null);R.setClearColor(0,1);R.clear();return 1}yerles(D.yer);for(const k in EK){const e=EK[k],s=D.ekran[k];e.l.visible=false;e.o.visible=true;e.on=0;if(!s||!s.g||!e.o.parent)continue;let vis=O[k].visible;if(!vis)continue;const im=await resim(s.u);
  e.kare2(im,s.k||[0,0,1,1]);e.on=s.g;e.l.visible=true;e.guc=s.guc??1}
 const l=D.lamba||{g:0};O.lam.visible=l.g>0;O.ay.intensity=D.ay??.35;O.ort.intensity=D.ort??.16;O.dis.material.color.setScalar(D.dis??.85);masaMat.userData.g.value=D.yansi??.8;O.kon.visible=!!D.kon;if(D.kon){O.kon.position.set(...D.kon.p);O.kon.target.position.set(...D.kon.h);O.kon.target.updateMatrixWorld();O.kon.color.set(D.kon.c);O.kon.intensity=D.kon.g}
 for(const[p,k]of[[O.kar,1],[O.toz,0]]){const a=p.geometry.attributes.position;p.B.forEach((b,i)=>{const T0=z+50;a.setXYZ(i,b[0]+Math.sin(T0*.6+b[4])*b[5],k?((b[1]-T0*b[3])%2.4+2.4)%2.4:b[1]+Math.sin(T0*.3+b[4])*.02+0,b[2]+(k?0:T0*b[3]))});a.needsUpdate=true;p.visible=k?!!D.kar:!!D.toz}
 const dt=(D.obt??.5)/24;let top=0;const ozel=D.ad!=null||D.yazi!=null;if(ozel)await adKare(D);
 for(let i=0;i<N&&!ozel;i++){const ti=t+((i+rnd())/N-.5)*dt,K=c.kam(ti,DIK),s=K.sars??1;const P=new T.Vector3(...K.p),B=new T.Vector3(...K.h);const e=P.distanceTo(B)*.004*s;P.x+=gur(ti+c.b,1)*e;P.y+=gur(ti+c.b,5)*e;B.x+=gur(ti+c.b,9)*e*.6;B.y+=gur(ti+c.b,13)*e*.6;
  const od=K.od??P.distanceTo(B),ac=K.ac??.004;cam.fov=DIK?Math.min(62,2*Math.atan(Math.tan(K.f*Math.PI/360)*(K.dk??c.dk??1.6))*180/Math.PI):K.f;cam.aspect=W/H;cam.near=K.near||.01;cam.clearViewOffset();cam.position.copy(P);cam.up.set(0,1,0);if(K.ust)cam.up.set(...K.ust);cam.lookAt(B);cam.rotateZ((K.r||0)*Math.PI/180);cam.updateMatrixWorld();
  const a=i*2.39996+rnd()*.3,r=Math.sqrt((i+.5)/N)*ac,ax=Math.cos(a)*r,ay=Math.sin(a)*r;const e0=cam.matrixWorld.elements,X=new T.Vector3(e0[0],e0[1],e0[2]),Y=new T.Vector3(e0[4],e0[5],e0[6]);cam.position.addScaledVector(X,ax).addScaledVector(Y,ay);cam.updateMatrixWorld();cam.updateProjectionMatrix();
  const M=cam.projectionMatrix.elements;M[8]+= -ax/od*M[0]+(rnd()-.5)*2/W;M[9]+= -ay/od*M[5]+(rnd()-.5)*2/H;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  for(const k in EK)if(EK[k].on)EK[k].ornekle(EK[k].on,i,N);if(l.g>0){O.lam.position.set(l.p[0]+(rnd()-.5)*.05,l.p[1],l.p[2]+(rnd()-.5)*.05);O.lam.target.position.set(...l.h);O.lam.target.updateMatrixWorld();O.lam.intensity=l.g;O.lam.color.set(l.c||0xffa457)}
  R.shadowMap.needsUpdate=true;
  if(cam.position.y>0&&(D.yansi??.8)>0){aynaCam.copy(cam);const m=new T.Matrix4().makeScale(1,-1,1);aynaCam.matrixAutoUpdate=false;aynaCam.matrixWorldAutoUpdate=false;aynaCam.matrixWorld.multiplyMatrices(m,cam.matrixWorld).scale(new T.Vector3(-1,1,1));aynaCam.matrixWorldInverse.copy(aynaCam.matrixWorld).invert();aynaCam.projectionMatrix.copy(cam.projectionMatrix);aynaCam.projectionMatrix.elements[8]*=-1;aynaCam.projectionMatrixInverse.copy(aynaCam.projectionMatrix).invert();
   O.masa.visible=false;const p=[O.toz.visible,O.kar.visible];O.toz.visible=O.kar.visible=false;R.setRenderTarget(YANSI);R.render(S,aynaCam);O.masa.visible=true;[O.toz.visible,O.kar.visible]=p;const j=Math.sqrt(rnd())*.045,q=rnd()*6.283;masaMat.userData.j.value.set(Math.cos(q)*j*H/W,Math.sin(q)*j*2.2)}
  R.setRenderTarget(A);R.render(S,cam);const u=topla.uniforms;u.a.value=A.texture;u.d.value=A.depthTexture;u.o.value=TOP[top].texture;u.w.value=1/N;u.ilk.value=i?0:1;u.n.value=cam.near;u.f.value=cam.far;u.od.value=od;u.ap.value=ac/od*H/2/Math.tan(cam.fov*Math.PI/360);gec(topla,TOP[1-top]);top=1-top}
 const F=TOP[top].texture,b=(t,h,x,y,s,e=-1)=>{boz.uniforms.t.value=t;boz.uniforms.p.value.set(x,y);boz.uniforms.s.value=s;boz.uniforms.esik.value=e;gec(boz,h)};
 const g=D.renk||{},E=g.esik??.45;b(F,B1[0],1/W,0,3.5,E);b(B1[0].texture,B1[1],0,4/H,1);b(B1[1].texture,B2[0],4/W,0,3.5);b(B2[0].texture,B2[1],0,16/H,1.2);b(F,B3[0],0,1/H,3,g.sesik??.95);b(B3[0].texture,B3[1],8/W,0,2.4);b(B3[1].texture,B3[0],8/W,0,6.5);
 yumus.uniforms.t.value=F;gec(yumus,TMP);const u=son.uniforms;u.t.value=TMP.texture;u.b1.value=B1[1].texture;u.b2.value=B2[1].texture;u.b3.value=B3[0].texture;u.z.value=z;const v=(a,k,d)=>u[a].value=g[k]??d;v('gr','gren',.034);v('vi','vin',.5);v('ex','poz',1);v('bl','isil',.5);v('st','serit',.18);v('ks','kay',.01);v('sat','doy',1);u.sr.value=D.ac??1;u.fl.value=D.flas??0;u.li.value.set(...(g.golge||[.0,.003,.010]));u.ga.value.set(...(g.gama||[1.02,1,.97]));gec(son,null);return 1};
Ekran.prototype.kare2=function(im,k){if(this.im!==im){this.tex.dispose();this.tex.flipY=false;this.tex.image=im.f;this.tex.needsUpdate=true;this.im=im;this.pk=''}const s=k.join();if(this.pk!==s){this.pk=s;this.u.k.value.set(k[2],k[3],k[0],1-k[1]-k[3]);const d=im.d;this.x.drawImage(d,k[0]*d.width,k[1]*d.height,k[2]*d.width,k[3]*d.height,0,0,12,8);this.px=this.x.getImageData(0,0,12,8).data}};
window.al=()=>new Promise(r=>cv.toBlob(b=>{const f=new FileReader;f.onload=()=>r(f.result.split(',')[1]);f.readAsDataURL(b)},'image/jpeg',.96));
Object.assign(window,{R,S,T,masaMat,CEKIM,EK});monitor();telefon();dizustu();klavye();fare();kupa();kulaklik();await Promise.all([oda(),modeller()]);window.O=O;window.hazir=1;
