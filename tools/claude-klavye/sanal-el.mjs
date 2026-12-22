/* Sanal el: masada yazan iki elin 3B modeli + kamera. Gerçek vuruş zamanı ve tuşu bilindiği için dokunuş algılamanın isabeti ölçülür.
   Gerçek kameranın yerini TUTMAZ: titreme, gecikme ve derinlik hatası MediaPipe'ınkine benzetilmiştir ama aynısı değildir. */
import {key,HOME,TIPS} from '../../apps/claude-klavye/cekirdek.mjs';
export function rnd(seed){let a=seed>>>0;const u=()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};u.g=()=>Math.sqrt(-2*Math.log(u()+1e-12))*Math.cos(6.2832*u());return u}
const U=.019;
/* hangi parmak hangi tuş (on parmak) */
const FG={};for(const[f,s]of Object.entries({L4:'1qaz',L3:'2wsx',L2:'3edc',L1:'45rtfgvb',R1:'67yuhjnm',R2:'8ıkö',R3:'9olç',R4:'0pşiğü.'}))for(const c of s)FG[c]=f;FG.space='R0';
/* kamera: c konum (m), a baktığı yer, f odak (px) */
export function cam({c,a,W=1280,H=720,fov=62,roll=0}){const s=(p,q)=>p.map((v,i)=>v-q[i]),nz=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)},X=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const z=nz(s(a,c));let up=[0,0,1];if(Math.abs(z[2])>.98)up=[0,-1,0];
  /* masa eksenleri sol elli (x sağ, y kullanıcıya, z yukarı) → sağ = yukarı×bakış */let x=nz(X(up,z)),y=X(x,z);const dt=y[0]*up[0]+y[1]*up[1]+y[2]*up[2];if(dt>0)y=y.map(v=>-v);const f=W/2/Math.tan(fov*Math.PI/360),cr=Math.cos(roll),sr=Math.sin(roll);[x,y]=[x.map((v,i)=>v*cr+y[i]*sr),y.map((v,i)=>v*cr-x[i]*sr)];const D=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2];
  return{W,H,p(P){const d=s(P,c),k=D(d,z);return{x:W/2+f*D(d,x)/k,y:H/2+f*D(d,y)/k}},v:P=>{const d=s(P,c);return[D(d,x),D(d,y),D(d,z)]}}}
export const CAMS={
  'karşıdan eğik (laptop/ekran üstü)':{c:[.1,-.42,.42],a:[.1,.02,0]},
  'arkadan/yukarıdan eğik':{c:[.1,.38,.5],a:[.1,0,0]},
  'yandan yüksek (telefon ayaklığı)':{c:[-.3,-.25,.42],a:[.1,.02,0]},
  'tam tepeden':{c:[.1,.03,.55],a:[.1,.02,0]}
};
export function sim(text,o={}){const R=rnd(o.seed||1),cps=o.cps||3,fps=o.fps||30,C=cam(o.cam||CAMS['karşıdan eğik (laptop/ekran üstü)']),peck=!!o.peck,noise=o.noise??1;
  const T=[];let t=1200;for(const ch of text){const id=ch===' '?'space':ch,f=peck?(id==='space'?'R1':(key(id).x<5?'L1':'R1')):FG[id];if(!f)continue;t+=1000/cps*(.75+.5*R());T.push({t,id,f,ex:R.g()*.13,ey:R.g()*.13})}
  const end=t+900,hov=.013,frames=[],st={},ar={};
  const home=f=>f[1]==='0'?[f[0]==='L'?3.6:5.6,1.9]:(k=>[k.x,k.y])(key(HOME[f])),ph={},ho={},BY=.86+R()*.3;for(const S of'LR')for(let i=0;i<5;i++){ph[S+i]=R()*6;ho[S+i]=[R.g()*.12,R.g()*.15+(i===4?.25:i===2?-.2:0)]}/* herkesin eli ve duruşu biraz farklı */
  const tip=(f,t)=>{const h=home(f);let x=h[0]+ho[f][0],y=h[1]+ho[f][1],z=(hov+.003*Math.sin(t/700+ph[f]))*Math.min(1,Math.max(0,(t-750)/250));let mx=0,my=0,mz=0;
    for(const s of T){const d=t-s.t;if(d<-260||d>330)continue;const me=s.f===f,same=s.f[0]===f[0];if(!same)continue;const H=home(s.f),k=key(s.id),dx=(s.id==='space'?H[0]:k.x+s.ex)-H[0],dy=k.y+s.ey-H[1];
      const sm=v=>v<=0?0:v>=1?1:v*v*(3-2*v),r=d<0?sm((d+250)/170):1-sm((d-110)/200),press=d<-65?0:d<0?sm((d+65)/65):d<55?1:1-sm((d-55)/90),lift=Math.max(0,Math.sin(Math.PI*Math.min(1,Math.max(0,(d+250)/200))))*.006;
      const pf=peck?1:.3;mx=dx*r*pf;my=dy*r*pf;mz=peck?-(hov*.55)*press+lift:0;
      if(me){x+=dx*r*(1-pf);y+=dy*r*(1-pf);z+=lift*(peck?0:1);z=z+(0-(z+mz))*press}else if(!peck)z-=hov*.28*press*(Math.abs(+f[1]-+s.f[1])===1?1:.4)}
    return[x+mx,y+my,Math.max(0,z+mz),mx,my,mz]};
  for(let ft=0;ft<end;ft+=1000/fps*(1+R.g()*.04)){const hands=[];for(const S of'LR'){const tp=[0,1,2,3,4].map(i=>tip(S+i,ft)),[,,,mx,my,mz]=tp[1],sg=S==='L'?1:-1,mid=home(S+2)[0]+mx,P=Array(21);
      const w=o.drift?[Math.sin(ft/2100+(S==='L'?0:2))*o.drift,Math.cos(ft/1700)*o.drift]:[0,0];const at=(x,y,z)=>[(x+w[0])*U,(y+w[1])*U,z];
      P[0]=at(mid+sg*.4,8*BY+my,.03+mz*.6);const mc=[[2.6,6.2],[1.35,3.9],[.25,3.7],[-.85,3.9],[-1.85,4.3]];
      for(let i=0;i<5;i++){const m=at(mid+sg*mc[i][0],mc[i][1]*BY+my,(i?.045:.03)+mz*.7),q=at(tp[i][0],tp[i][1],tp[i][2]),j=[4*i+1,4*i+2,4*i+3,4*i+4];P[j[0]]=m;const L=(a,b)=>[m[0]+(q[0]-m[0])*a,m[1]+(q[1]-m[1])*a,m[2]+(q[2]-m[2])*a+b];P[j[1]]=L(.45,.02);P[j[2]]=L(.78,.014);P[j[3]]=q}
      P[1]=P[0].map((v,k)=>v+(P[1][k]-v)*.35);
      const hs=Math.hypot(C.p(P[0]).x-C.p(P[9]).x,C.p(P[0]).y-C.p(P[9]).y)+20,V=P.map(C.v),cc=V[9],lm=[],wl=[];
      for(let i=0;i<21;i++){const id=S+i,a=ar[id]||=[0,0,0],s=st[id]||={};a[0]=a[0]*.5+R.g()*hs*.0045*noise;a[1]=a[1]*.5+R.g()*hs*.0045*noise;a[2]=a[2]*.6+R.g()*.0022*noise;const p=C.p(P[i]);/* takip gecikmesi */s.x=s.x==null?p.x:s.x+(p.x-s.x)*.78;s.y=s.y==null?p.y:s.y+(p.y-s.y)*.78;
        lm.push({x:s.x+a[0],y:s.y+a[1]});wl.push({x:V[i][0]-cc[0]+a[0]*.0002,y:V[i][1]-cc[1]+a[1]*.0002,z:(V[i][2]-cc[2])*.8+a[2]})}
      hands.push({side:S,lm,w:wl})}
    frames.push({t:ft,hands})}
  return{frames,truth:T,C,U}}
