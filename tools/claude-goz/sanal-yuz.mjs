/* Sanal yüz: nereye baktığı KESİN bilinen 3B kafa (MediaPipe'ın kanonik yüz ağı + göz küreleri + bakışla inen kapaklar).
   Göz takibini uçtan uca ölçmek için: görüntü → MediaPipe → cekirdek.mjs → ekrandaki nokta. Gerçek insan değil; gerçekte hata daha büyük olur.
   Dünya: kamera başta, −z yönüne bakar (cm). Kullanıcı karşıda (z<0). Kullanıcının sağı = −x. Ekran kameranın altında. */
import * as T from 'three';
export const EKRAN={w:34.4,h:19.4,ust:-1.0,egim:12*Math.PI/180};// 15,6" laptop; kamera ekranın 1 cm üstünde
/* ekran noktası (0..1) → dünya */
export function nokta(u,v,S=EKRAN){const d=v*S.h-S.ust;return new T.Vector3((.5-u)*S.w,-d*Math.cos(S.egim),d*Math.sin(S.egim))}
const RE=[33,7,163,144,145,153,154,155,133,173,157,158,159,160,161,246],LE=[263,249,390,373,374,380,381,382,362,398,384,385,386,387,388,466];
const UST=[[246,161,160,159,158,157,173],[466,388,387,386,385,384,398]],ALT=[[7,163,144,145,153,154,155],[249,390,373,374,380,381,382]];
const DUDAK=new Set([61,146,91,181,84,17,314,405,321,375,291,185,40,39,37,0,267,269,270,409,78,95,88,178,87,14,317,402,318,324,308,191,80,81,82,13,312,311,310,415]);
const rnd=s=>{let a=s*1e9|0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
export async function yuz(obj,o={}){const W=o.W||1280,H=o.H||720,ps={ten:'#c99a7c',iris:'#5a3a22',goz:1.25,derin:2.62,kappa:[4.5,1.5],fov:44,isik:1,gren:5,...o};
  const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(W,H,false);r.outputColorSpace=T.SRGBColorSpace;const sc=new T.Scene();sc.background=new T.Color('#6d7178');const cam=new T.PerspectiveCamera(ps.fov,W/H,1,500);
  const V=[],F=[];for(const l of obj.split('\n')){const a=l.trim().split(/\s+/);if(a[0]==='v')V.push(a.slice(1).map(Number));else if(a[0]==='f')F.push(a.slice(1).map(q=>parseInt(q)-1))}
  const kafa=new T.Group(),eyes=[new Set(RE),new Set(LE)],idx=F.filter(f=>!eyes.some(e=>f.every(i=>e.has(i)))).flat();
  const g=new T.BufferGeometry(),pos=new Float32Array(V.flat()),col=new Float32Array(V.length*3),ten=new T.Color(ps.ten),du=new T.Color(ps.ten).lerp(new T.Color('#a03a3a'),.55);V.forEach((v,i)=>{const c=DUDAK.has(i)?du:ten;col.set([c.r,c.g,c.b],i*3)});
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();kafa.add(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.75,side:T.DoubleSide})));
  const mat=(c,k={})=>new T.MeshStandardMaterial({color:c,roughness:.8,...k}),add=(geo,m,x,y,z,s)=>{const e=new T.Mesh(geo,m);e.position.set(x,y,z);if(s)e.scale.set(...s);kafa.add(e);return e},S=new T.SphereGeometry(1,40,30);
  add(S,mat('#2a1d16'),0,3.6,-5.2,[8.6,10,9]);add(S,mat(ps.ten),0,-.5,-3.6,[7.4,9.2,7]);add(new T.CylinderGeometry(5,6,14,24),mat(ps.ten),0,-13.5,-4.5);add(S,mat('#34435c'),0,-27,-5,[22,11,10]);
  const tup=(ids,rad,c,dz=.05)=>{const cr=new T.CatmullRomCurve3(ids.map(i=>new T.Vector3(...V[i]).add(new T.Vector3(0,0,dz))));return new T.Mesh(new T.TubeGeometry(cr,24,rad,6),mat(c))};
  kafa.add(tup([70,63,105,66,107],.32,'#2b1c14'),tup([300,293,334,296,336],.32,'#2b1c14'));add(S,mat('#4a2a22'),-.75,-1.75,5.35,[.4,.22,.3]);add(S,mat('#4a2a22'),.75,-1.75,5.35,[.4,.22,.3]);
  /* göz: küre + iris + bebek; dokusu küreye boyanır */const cv=document.createElement('canvas');cv.width=1024;cv.height=512;{const c=cv.getContext('2d');c.fillStyle='#e9e4df';c.fillRect(0,0,1024,512);const ax=256,ay=256,R=.585/ps.goz/Math.PI*512/* iris yarıçapı 5,85 mm */;const gr=c.createRadialGradient(ax,ay,R*.3,ax,ay,R);gr.addColorStop(0,ps.iris);gr.addColorStop(.85,ps.iris);gr.addColorStop(1,'#1c130d');c.fillStyle=gr;c.beginPath();c.arc(ax,ay,R,0,7);c.fill();c.fillStyle='#070506';c.beginPath();c.arc(ax,ay,R*.38,0,7);c.fill()}
  const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;const gm=new T.MeshStandardMaterial({map:tx,roughness:.25}),goz=[-1,1].map(s=>{const p=new T.Group();p.position.set(s*3.17,2.6,ps.derin);const m=new T.Mesh(new T.SphereGeometry(ps.goz,48,32),gm);p.add(m);kafa.add(p);const b=add(S,mat('#8c5a4c'),s*3.17,2.6,ps.derin-.25,[1.75,1.1,1.05]);return p});
  const kirp=[0,1].map(()=>{const m=new T.Mesh(new T.BufferGeometry(),mat('#1d1410'));kafa.add(m);return m});
  sc.add(kafa,new T.HemisphereLight('#ffffff','#8a7f78',1.5*ps.isik));const dl=new T.DirectionalLight('#fff3e2',1.6*ps.isik);dl.position.set(20,30,30);sc.add(dl);
  const out=document.createElement('canvas');out.width=W;out.height=H;const oc=out.getContext('2d',{willReadFrequently:true}),R=rnd(ps.seed||.37),gren=[0,1,2,3].map(()=>{const n=document.createElement('canvas');n.width=256;n.height=256;const c=n.getContext('2d'),d=c.createImageData(256,256);for(let i=0;i<d.data.length;i+=4){const q=128+(R()+R()+R()-1.5)*ps.gren*8;d.data[i]=d.data[i+1]=d.data[i+2]=q;d.data[i+3]=40}c.putImageData(d,0,0);return n});let fr=0;
  /* q: {u,v (ekran 0..1), x,y,z (kafa yeri), yaw,pitch,roll (derece), kapak 0 açık..1 kapalı} */
  const ciz=q=>{const D=Math.PI/180;kafa.scale.set(...(ps.olcek||[1,1,1]));kafa.position.set(q.x||0,q.y??-6,-(q.z||55));kafa.rotation.set((q.pitch||0)*D,(q.yaw||0)*D,(q.roll||0)*D,'YXZ');kafa.updateMatrixWorld(true);const hedef=nokta(q.u,q.v,ps.ekran||EKRAN),inv=kafa.matrixWorld.clone().invert(),h=hedef.applyMatrix4(inv);
    goz.forEach((p,i)=>{const s=i?1:-1,d=h.clone().sub(p.position).normalize();/* görme ekseni → optik eksen: kappa (içe doğru bakış, eksen dışa kayık) */let y=Math.atan2(d.x,d.z)+s*ps.kappa[0]*D,x=Math.asin(d.y)-ps.kappa[1]*D;p.rotation.set(-x,y,0,'YXZ');
      const k=q.kapak||0,P=g.attributes.position,bak=x/D;/* üst kapak bakışla iner */UST[i].forEach((id,n)=>{const v=V[id],a=ALT[i][n]!==undefined?V[ALT[i][n]]:v,w=Math.sin((n+1)/8*Math.PI),up=v[1]+w*(.3+bak*.018),yy=up+(a[1]-w*.05-up)*k;P.setXYZ(id,v[0],yy,v[2]+.12*w*(1-k)+.25*w*k)});ALT[i].forEach((id,n)=>{const v=V[id],w=Math.sin((n+1)/8*Math.PI);P.setXYZ(id,v[0],v[1]-w*(.02-bak*.006)*(1-k),v[2]+.05*w)});
      const uc=[i?263:33,...UST[i],i?362:133].map(id=>new T.Vector3(P.getX(id),P.getY(id),P.getZ(id)+.03));kirp[i].geometry.dispose();kirp[i].geometry=new T.TubeGeometry(new T.CatmullRomCurve3(uc),20,.055,5)});
    g.attributes.position.needsUpdate=true;g.computeVertexNormals();r.render(sc,cam);oc.globalCompositeOperation='source-over';oc.drawImage(r.domElement,0,0);if(ps.gren){oc.globalCompositeOperation='overlay';const n=gren[fr++%4],ox=-(R()*200|0),oy=-(R()*200|0);for(let y=oy;y<H;y+=256)for(let x=ox;x<W;x+=256)oc.drawImage(n,x,y)}return out};
  return{ciz,canvas:out,ps,W,H}}

/* sanal kişi: hedefe ~200 ms gecikmeyle sıçrar, bakışı titrer, başı hafif salınır, 3–5 sn'de bir göz kırpar.
   plan: [{u,v,ms,bas:0|'yaw'|'pitch'|'gez'}] → kareler [{t,i(hedef),u,v(gerçek bakış),q}] */
export function oyna(plan,o={}){const R=rnd(o.seed||.5),fps=o.fps||30,z0=o.z||55,k=[],n=()=>(R()+R()+R()+R()-2)*1.0;let t=0,u=.5,v=.5,fu=.5,fv=.5,sw={x:0,y:0,z:0,yaw:0,pitch:0,roll:0},bl=1500+R()*2000,dr=[0,0];const say=(a,b)=>a+(b-a);
  plan.forEach((p,i)=>{const t0=t;let from=[u,v],lat=180+R()*60;for(;t<t0+p.ms;t+=1000/fps){const e=t-t0,s=Math.max(0,Math.min(1,(e-lat)/45));u=from[0]+(p.u-from[0])*s;v=from[1]+(p.v-from[1])*s;dr[0]=dr[0]*.93+n()*.0035;dr[1]=dr[1]*.93+n()*.005;
      const A={x:.9,y:.6,z:1.2,yaw:2.2,pitch:1.6,roll:1};for(const a in sw)sw[a]=sw[a]*.985+n()*A[a]*.17*(o.sal??1);const g=p.bas==='gez'?2.2:1,w=(e/p.ms)*Math.PI*2,q={u:u+dr[0]*(s?1:0),v:v+dr[1]*(s?1:0),x:(o.x||0)+sw.x*g,y:(o.y??-6)+sw.y*g,z:z0+sw.z*g,yaw:sw.yaw*g+(u-.5)*-(o.don??6),pitch:(o.pitch||0)+sw.pitch*g+(v-.5)*(o.don??6)*.6,roll:sw.roll*g,kapak:0};
      if(p.bas==='yaw'){q.yaw+=Math.sin(w)*13;q.x+=Math.sin(w)*2.5}if(p.bas==='pitch'){q.pitch+=Math.sin(w)*9;q.z+=Math.sin(w*.5)*4;q.y+=Math.sin(w)*1.5}
      if(t>bl){const b=t-bl;q.kapak=b<70?b/70:b<120?1:b<230?1-(b-120)/110:0;if(b>=230)bl=t+2600+R()*2600}k.push({t,i,u:q.u,v:q.v,q})}});return k}
