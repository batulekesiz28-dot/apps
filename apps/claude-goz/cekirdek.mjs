/* Claude Göz — çekirdek (tarayıcısız; Node'da test edilir). Akış:
   kare → irisBul (görüntüden piksel altı iris) → olcu (kafa duruşu + göz + kapak ölçüleri) → Model.bak (3B göz modeli + kişisel düzeltme) → Kirpma → Suzgec → ekran noktası (0..1).
   Kamera uzayı MediaPipe ile aynı: cm, y yukarı, kamera −z'ye bakar. Kullanıcının sağı = −x. */

export const G={R:{dis:33,ic:133,ust:[246,161,160,159,158,157,173],alt:[7,163,144,145,153,154,155],iris:468},L:{dis:263,ic:362,ust:[466,388,387,386,385,384,398],alt:[249,390,373,374,380,381,382],iris:473}};
const FMP=.5/Math.tan(31.5*Math.PI/180);/* MediaPipe'ın varsaydığı odak (kare yüksekliği cinsinden) */
const hyp=Math.hypot,clamp=(v,a,b)=>v<a?a:v>b?b:v;

/* iki gözü içine alan bölge (tam çözünürlükten kesilir) */
export function gozKutu(lm,W,H){const p=[33,133,362,263].map(i=>lm[i]),ew=Math.max(hyp(p[1].x-p[0].x,p[1].y-p[0].y),hyp(p[3].x-p[2].x,p[3].y-p[2].y)),xs=p.map(q=>q.x),ys=p.map(q=>q.y),x=Math.max(0,Math.floor(Math.min(...xs)-ew*.35)),y=Math.max(0,Math.floor(Math.min(...ys)-ew*.6));
  return{x,y,w:Math.max(8,Math.min(W,Math.ceil(Math.max(...xs)+ew*.35))-x),h:Math.max(8,Math.min(H,Math.ceil(Math.max(...ys)+ew*.6))-y)}}

/* ── iris: karanlık diskin gözakıyla sınırı (Daugman'ın çember türevi), kapağın örttüğü yaylar sayılmaz ── */
const YAY=[];for(let i=0;i<40;i++){const a=i/40*Math.PI*2;YAY.push([Math.cos(a),Math.sin(a)])}
export const Q={ax:0,p0:.08,p1:.3,d1:.08,neg:1,cap:300,ic:.2};
export function irisBul(img,lm,g,r0,on){const{d,w,h}=img,ox=img.x,oy=img.y,px=(x,y)=>{x-=ox;y-=oy;const a=x|0,b=y|0;if(a<0||b<0||a>=w-1||b>=h-1)return-1;const u=x-a,v=y-b,i=b*w+a;return(d[i]*(1-u)+d[i+1]*u)*(1-v)+(d[i+w]*(1-u)+d[i+w+1]*u)*v};
  const A=lm[g.dis],B=lm[g.ic],ew=hyp(B.x-A.x,B.y-A.y),ux=(B.x-A.x)/ew,uy=(B.y-A.y)/ew;let vx=-uy,vy=ux;if(vy<0){vx=-vx;vy=-vy}/* v: aşağı */
  const loc=i=>{const p=lm[i],x=p.x-A.x,y=p.y-A.y;return[x*ux+y*uy,x*vx+y*vy]},U=[[0,0],...g.ust.map(loc),[ew,0]],D=[[0,0],...g.alt.map(loc),[ew,0]],ara=(P,s)=>{if(s<=0||s>=ew)return 0;for(let i=1;i<P.length;i++)if(s<=P[i][0]){const q=P[i-1],p=P[i],k=(s-q[0])/Math.max(1e-6,p[0]-q[0]);return q[1]+(p[1]-q[1])*k}return 0};
  const m=loc(g.iris);
  /* her yayda kenar gücü doyar (parlak gözakı tek başına çekmesin); kapağa yakın yaylar ve eksi kenarlar az sayılır */
  const puan=(cx,cy,r)=>{let s=0,n=0,yan=0,ic=0,kk=0;for(let i=0;i<40;i++){const c=YAY[i][0],e=YAY[i][1],ax=Math.abs(c),x=cx+c*r,y=cy+e*r;if(ax<Q.ax||x<ew*.02||x>ew*.98)continue;const uu=ara(U,x),dd=ara(D,x),pay=Math.min(y-uu,dd-y)/r;if(pay<Q.p0)continue;const X=A.x,Y=A.y,q=rr=>{const a=cx+c*rr,b=cy+e*rr;return px(X+a*ux+b*vx,Y+a*uy+b*vy)},i1=q(r*(1-Q.d1)),i2=q(r*(1-2*Q.d1)),o1=q(r*(1+Q.d1)),o2=q(r*(1+2*Q.d1));if(i1<0||o1<0||i2<0||o2<0)continue;const k=Math.min(1,(pay-Q.p0)/Q.p1+.15)*(ax>.45?1:.6);s+=k*Math.max(-Q.neg*Q.cap,Math.min(Q.cap,(o1-i1)+.5*(o2-i2)));n+=k;yan+=ax>.45?1:0}
    if(yan<4)return-1e9;for(let i=0;i<40;i+=2)for(const f of[.3,.62]){const a=cx+YAY[i][0]*r*f,b=cy+YAY[i][1]*r*f;if(b<ara(U,a)+r*Q.p0||b>ara(D,a)-r*Q.p0)continue;const v=px(A.x+a*ux+b*vx,A.y+a*uy+b*vy);if(v>=0){ic+=v;kk++}}
    return s/n*Math.min(1,n/8)-Q.ic*(kk?ic/kk:255)};
  let best=-1e9,bx=m[0],by=m[1],br=r0;const st=Math.max(.7,r0*.16);const ara2=(x0,y0,R,adim,rs)=>{for(let y=-R;y<=R+1e-6;y+=adim)for(let x=-R;x<=R+1e-6;x+=adim)for(const r of rs){const p=puan(x0+x,y0+y,r);if(p>best){best=p;bx=x0+x;by=y0+y;br=r}}};
  const c0=on||m;ara2(c0[0],c0[1],r0*.8,st,[r0]);if(on)ara2(m[0],m[1],r0*.64,st,[r0]);if(best<-1e8)return null;ara2(bx,by,st*.75,st*.375,[r0*.95,r0,r0*1.05]);
  /* piksel altı: tepe çevresinde parabol */const e=st*.45,P=(x,y)=>{const v=puan(x,y,br);return v<-1e8?best-20:v},pb=(a,b,c)=>{const q=a-2*b+c;return q<-1e-6?clamp(.5*(a-c)/q,-1,1):0};const c=P(bx,by);bx+=e*pb(P(bx-e,by),c,P(bx+e,by));by+=e*pb(P(bx,by-e),c,P(bx,by+e));
  return{s:bx,t:by,r:br,puan:best,ew,x:A.x+bx*ux+by*vx+.5,y:A.y+bx*uy+by*vy+.5,ust:ara(U,bx),alt:ara(D,bx)}}

/* ── göz yaması: köşelere hizalı, ışığı eşitlenmiş gri görüntü ── */
export const Y={w:20,h:12,pay:.2,ust:.4,boy:.85,L:[1,3,10,30,100]};
export function yama(img,lm,g){const YW=Y.w,YH=Y.h;const{d,w,h}=img,A=lm[g.dis],B=lm[g.ic],ew=hyp(B.x-A.x,B.y-A.y),ux=(B.x-A.x)/ew,uy=(B.y-A.y)/ew;let vx=-uy,vy=ux;if(vy<0){vx=-vx;vy=-vy}const o=new Float32Array(YW*YH);let k=0,m=0;const sx=ew*(1+2*Y.pay)/YW,sy=ew*Y.boy/YH,n=Math.max(1,Math.round(sx/1.3));
  for(let j=0;j<YH;j++)for(let i=0;i<YW;i++){let t=0,c=0;for(let q=0;q<n;q++)for(let r=0;r<n;r++){const a=-ew*Y.pay+(i+(r+.5)/n)*sx,b=-ew*Y.ust+(j+(q+.5)/n)*sy,x=A.x+a*ux+b*vx-img.x,y=A.y+a*uy+b*vy-img.y,p=clamp(x,0,w-1.01),z=clamp(y,0,h-1.01),e=p|0,f=z|0,u=p-e,v=z-f,I=f*w+e;t+=(d[I]*(1-u)+d[I+1]*u)*(1-v)+(d[I+w]*(1-u)+d[I+w+1]*u)*v;c++}o[k++]=t/c;m+=t/c}
  m/=o.length;let s=0;for(const x of o)s+=(x-m)**2;s=Math.sqrt(s/o.length)+4;for(let i=0;i<o.length;i++)o[i]=(o[i]-m)/s;return o}

/* ── bir karenin bütün ölçüleri. on: önceki kare (takip) ── */
export function olcu(lm,m,img,W,H,on){const z=-m[14],olc=z>5?FMP*H/z:1/* px/cm */,o={W,H,m:Array.from(m),olc,goz:{}};for(const s of['R','L']){const g=G[s],r0=.585*olc*(on?.rk||1),A=lm[g.dis],B=lm[g.ic],ew=hyp(B.x-A.x,B.y-A.y),e=on?.goz[s];
    const I=img?irisBul(img,lm,g,r0,e&&e.I?[e.I.s/e.I.ew*ew,e.I.t/e.I.ew*ew]:null):null;/* açıklık: üst-alt kapak arası / göz genişliği (kafa eğimi etkilemesin diye iki kapağın ortası) */
    const ac=[2,3,4].reduce((t,i)=>t+hyp(lm[g.ust[i]].x-lm[g.alt[i]].x,lm[g.ust[i]].y-lm[g.alt[i]].y),0)/3/ew,M=lm[g.iris];
    o.goz[s]={I,ac,mp:[M.x,M.y],A:[A.x,A.y],B:[B.x,B.y],ew,yama:img?yama(img,lm,g):null}}
  const a=o.goz.R,b=o.goz.L;o.rk=clamp((on?.rk||1)*(a.I&&b.I?1+.03*((a.I.r+b.I.r)/2/(.585*olc*(on?.rk||1))-1):1),.85,1.2);return o}

/* ── doğrusal cebir ── */
export function coz(A,b,n){/* simetrik pozitif: Cholesky; A (n×n düz dizi) bozulur, b [n×k] */const k=b.length/n;for(let i=0;i<n;i++){for(let j=0;j<=i;j++){let s=A[i*n+j];for(let q=0;q<j;q++)s-=A[i*n+q]*A[j*n+q];if(i===j){if(s<=0)return null;A[i*n+i]=Math.sqrt(s)}else A[i*n+j]=s/A[j*n+j]}}
  for(let c=0;c<k;c++){for(let i=0;i<n;i++){let s=b[i*k+c];for(let q=0;q<i;q++)s-=A[i*n+q]*b[q*k+c];b[i*k+c]=s/A[i*n+i]}for(let i=n-1;i>=0;i--){let s=b[i*k+c];for(let q=i+1;q<n;q++)s-=A[q*n+i]*b[q*k+c];b[i*k+c]=s/A[i*n+i]}}return b}

/* ── 3B göz modeli. Parametreler (ön bilgi ± sapma); kalibrasyonla kişiye ve ekrana oturur ── */
export const ON=[['odak',1.45,.3],['ex',3.17,.12],['ey',2.6,.25],['ez',2.75,.35],['r',1.12,.12],['kRx',-4.5*Math.PI/180,.05],['kRy',1.5*Math.PI/180,.05],['kLx',4.5*Math.PI/180,.05],['kLy',1.5*Math.PI/180,.05],['sx',0,2.5],['sy',-1.2,1.5],['sz',0,2],['egim',.2,.2],['don',0,.08],['gen',36,9],['dx',0,.1],['dy',0,.1]];
/* bir gözün baktığı ekran noktası (0..1); oran = ekran boy/en */
export function isin(o,s,p,oran,mp){const g=o.goz[s],q=mp||!g.I?g.mp:[g.I.x,g.I.y],m=o.m,sg=s==='R'?-1:1,e=[sg*p[1]+p[15]*.5,p[2]+sg*p[16]*.5,p[3]],T=i=>m[i]*e[0]+m[4+i]*e[1]+m[8+i]*e[2]+m[12+i],E=[T(0),T(1),T(2)*p[0]],F=FMP*p[0]*o.H;
  const d=[(q[0]-o.W/2)/F,-(q[1]-o.H/2)/F,-1],dl=hyp(...d);d[0]/=dl;d[1]/=dl;d[2]/=dl;const b=d[0]*E[0]+d[1]*E[1]+d[2]*E[2],c=E[0]**2+E[1]**2+E[2]**2-p[4]**2,t=b-Math.sqrt(Math.max(1e-4,b*b-c)),n=[d[0]*t-E[0],d[1]*t-E[1],d[2]*t-E[2]],nl=hyp(...n);
  /* kafa eksenine çevir → kappa (görme ekseni sapması) → geri */const h=[0,1,2].map(i=>(m[i*4]*n[0]+m[i*4+1]*n[1]+m[i*4+2]*n[2])/nl),k=s==='R'?5:7,y=Math.atan2(h[0],h[2])-p[k],x=Math.asin(clamp(h[1],-1,1))+p[k+1],w=[Math.sin(y)*Math.cos(x),Math.sin(x),Math.cos(y)*Math.cos(x)],v=[0,1,2].map(i=>m[i]*w[0]+m[4+i]*w[1]+m[8+i]*w[2]);
  /* ekran düzlemi: üst orta (sx,sy,sz); aşağı ekseni eğik, sağa dönüklüğü `don` */const ce=Math.cos(p[12]),se=Math.sin(p[12]),cd=Math.cos(p[13]),sd=Math.sin(p[13]),X=[-cd,0,-sd],Y=[-sd*se,-ce,cd*se],N=[X[1]*Y[2]-X[2]*Y[1],X[2]*Y[0]-X[0]*Y[2],X[0]*Y[1]-X[1]*Y[0]],O=[p[9]-E[0],p[10]-E[1],p[11]-E[2]],vn=v[0]*N[0]+v[1]*N[1]+v[2]*N[2],l=(O[0]*N[0]+O[1]*N[1]+O[2]*N[2])/(Math.abs(vn)<1e-3?1e-3:vn),P=[v[0]*l-O[0],v[1]*l-O[1],v[2]*l-O[2]];
  return[.5+(P[0]*X[0]+P[1]*X[1]+P[2]*X[2])/p[14],(P[0]*Y[0]+P[1]*Y[1]+P[2]*Y[2])/(p[14]*oran)]}

/* sayısal türevli Levenberg–Marquardt; artıklar Huber ile yumuşak */
function lm(f,p,ad,it=14){const n=p.length;let L=1e-2,r=f(p),e=r.reduce((s,x)=>s+x*x,0);for(let k=0;k<it;k++){const J=[];for(let j=0;j<n;j++){const q=[...p];q[j]+=ad[j];const s=f(q);J.push(s.map((x,i)=>(x-r[i])/ad[j]))}const A=new Float64Array(n*n),b=new Float64Array(n);for(let i=0;i<n;i++){for(let j=0;j<=i;j++){let s=0;for(let q=0;q<r.length;q++)s+=J[i][q]*J[j][q];A[i*n+j]=A[j*n+i]=s}let s=0;for(let q=0;q<r.length;q++)s-=J[i][q]*r[q];b[i]=s}
    let ok=false;for(let d=0;d<6;d++){const M=A.slice();for(let i=0;i<n;i++)M[i*n+i]*=1+L;const x=coz(M,b.slice(),n);if(x){const q=p.map((v,i)=>v+x[i]),s=f(q),z=s.reduce((t,v)=>t+v*v,0);if(z<e){const az=(e-z)/e;p=q;r=s;e=z;L=Math.max(1e-6,L*.3);ok=true;if(az<1e-5)return p;break}}L*=5}if(!ok)break}return p}

/* ── ölçüler → düzeltme katmanının girdisi ── */
function ozellik(o,p,oran){const m=o.m,a=[],f=[];for(const s of['R','L']){const g=o.goz[s],w=isin(o,s,p,oran);f.push(w);const I=g.I||{s:g.ew*.5,t:0,ust:-g.ew*.2,alt:g.ew*.1};a.push((I.s/g.ew-.5)*8,(I.t/g.ew)*12,(I.t-I.ust)/g.ew*8-2.5,(I.alt-I.t)/g.ew*8-1.5,(g.ac-.3)*8)}
  const k=[m[8]*4,-m[9]*4,m[1]*4,m[12]/6,(m[13]+6)/6,(m[14]+40)/12],u=(f[0][0]+f[1][0])/2,v=(f[0][1]+f[1][1])/2,U=u*2-1,V=v*2-1;return{f,u,v,x:[1,U,V,U*V,U*U,V*V,...a,...k,(f[0][0]-f[1][0])*4,(f[0][1]-f[1][1])*4,U*k[0],V*k[1],U*k[5],V*k[5]]}}

export class Model{constructor(j){Object.assign(this,{p:ON.map(q=>q[1]),oran:.5625,w:[.5,.5,.5,.5],A:null},j)}
  /* ham: 3B model; tam: + kişisel düzeltme */
  ham(o){const f=['R','L'].map(s=>isin(o,s,this.p,this.oran)),w=this.w;return[f[0][0]*w[0]+f[1][0]*w[1],f[0][1]*w[2]+f[1][1]*w[3],f]}
  girdi(o){const z=ozellik(o,this.p,this.oran),h=this.ham(o),x=[...z.x];if(this.yama)for(const s of['R','L'])for(const q of o.goz[s].yama)x.push(q);return{h,x}}
  bak(o){const{h,x}=this.girdi(o);let u=h[0],v=h[1];if(this.A){const n=x.length,A=this.A;let a=0,b=0;for(let i=0;i<n;i++){const q=(x[i]-A.ort[i])*A.olc[i];a+=q*A.B[i*2];b+=q*A.B[i*2+1]}u+=A.c[0]+clamp(a,-.35,.35);v+=A.c[1]+clamp(b,-.35,.35)}return{u,v,ayri:hyp(h[2][0][0]-h[2][1][0],(h[2][0][1]-h[2][1][1])*this.oran)}}
  /* ornek: [{o,u,v,g:hedef no,bas?:kafa oynarken}] */
  fit(ornek,oran){this.oran=oran;this.A=null;const N=ornek.length,adim=Math.max(1,N/260),Z=[];for(let i=0;i<N;i+=adim)Z.push(ornek[i|0]);const SG=.045,hub=x=>{const a=Math.abs(x);return a<1.5?x:Math.sign(x)*Math.sqrt(3*a-2.25)},f=p=>{const r=[];for(const z of Z)for(const s of['R','L']){const q=isin(z.o,s,p,oran);r.push(hub((q[0]-z.u)/SG),hub((q[1]-z.v)*oran/SG*.8))}ON.forEach((q,i)=>r.push((p[i]-q[1])/q[2]*2.5));return r};
    this.p=lm(f,ON.map(q=>q[1]),ON.map(q=>q[2]*1e-3));
    /* gözlerin payı: hangisi daha az şaşıyorsa o çok sayılır */const E=[0,0,0,0];for(const z of ornek)['R','L'].forEach((s,i)=>{const q=isin(z.o,s,this.p,oran);E[i]+=Math.min(.04,(q[0]-z.u)**2);E[i+2]+=Math.min(.04,(q[1]-z.v)**2)});this.w=[E[1]/(E[0]+E[1]),E[0]/(E[0]+E[1]),E[3]/(E[2]+E[3]),E[2]/(E[2]+E[3])];
    /* kişisel düzeltme: artık = hedef − 3B; hangi girdiler ve ne kadar güven → hedefleri tek tek dışarıda bırakıp dener */
    const gr=[...new Set(ornek.map(z=>z.g))],den=[];for(const y of[false,true]){this.yama=y;const X=ornek.map(z=>this.girdi(z.o)),n=X[0].x.length,M=[],R=[];ornek.forEach((z,i)=>{M.push(X[i].x);R.push([z.u-X[i].h[0],z.v-X[i].h[1]])});const h=this._hazir(M,R,n);for(const L of y?Y.L:[3,30,300])den.push({y,L,...this._dene(h,gr,ornek,L)})}
    const bos=gr.map(g=>{const q=ornek.map((z,i)=>[z,i]).filter(([z])=>z.g===g);return Math.sqrt(q.reduce((s,[z])=>{const h=this.ham(z.o);return s+(h[0]-z.u)**2+((h[1]-z.v)*oran)**2},0)/q.length)}),ort=a=>a.reduce((s,x)=>s+x,0)/a.length,iyi=den.reduce((a,b)=>b.e<a.e?b:a),e0=ort(bos);this.rapor={ham:e0,duz:iyi.e,L:iyi.L,yama:iyi.y,den:den.map(d=>[d.y?'y':'g',d.L,+d.e.toFixed(4)])};
    if(iyi.e<e0*.98){this.yama=iyi.y;const M=[],R=[];for(const z of ornek){const q=this.girdi(z.o);M.push(q.x);R.push([z.u-q.h[0],z.v-q.h[1]])}const h=this._hazir(M,R,M[0].length);this.A={ort:h.ort,olc:h.olc,...this._ridge(h,null,iyi.L)}}else this.yama=false;return this.rapor}
  _hazir(M,R,n){const N=M.length,ort=new Array(n).fill(0),olc=new Array(n).fill(0);for(const x of M)for(let i=0;i<n;i++)ort[i]+=x[i]/N;for(const x of M)for(let i=0;i<n;i++)olc[i]+=(x[i]-ort[i])**2/N;const g=n>60?n-2*Y.w*Y.h:n;for(let i=0;i<n;i++)olc[i]=olc[i]<1e-9?0:i<g?1/Math.sqrt(olc[i]+.01):.35/Math.sqrt(olc[i]+.02);const X=M.map(x=>Float64Array.from(x,(v,i)=>(v-ort[i])*olc[i]));return{X,R,n,ort,olc}}
  /* çift biçim (örnek sayısı az): K = XXᵀ. sec: kullanılacak satırlar */
  _ridge(h,sec,L){const I=sec||h.X.map((_,i)=>i),st=Math.max(1,I.length/240),J=[];for(let i=0;i<I.length;i+=st)J.push(I[i|0]);const n=J.length,c=[0,1].map(k=>J.reduce((s,i)=>s+h.R[i][k],0)/n),K=new Float64Array(n*n),b=new Float64Array(n*2);if(!h.K){const N=h.X.length;h.K=new Float32Array(N*N);h.var=new Uint8Array(N*N)}const N=h.X.length;for(let a=0;a<n;a++){const xa=h.X[J[a]];for(let d=0;d<=a;d++){const q=J[a]*N+J[d];if(!h.var[q]){const xd=h.X[J[d]];let s=0;for(let i=0;i<h.n;i++)s+=xa[i]*xd[i];h.K[q]=s;h.var[q]=1}K[a*n+d]=K[d*n+a]=h.K[q]}K[a*n+a]+=L*n/240;b[a*2]=h.R[J[a]][0]-c[0];b[a*2+1]=h.R[J[a]][1]-c[1]}coz(K,b,n);const B=new Float64Array(h.n*2);for(let a=0;a<n;a++){const x=h.X[J[a]];for(let i=0;i<h.n;i++){B[i*2]+=x[i]*b[a*2];B[i*2+1]+=x[i]*b[a*2+1]}}return{B,c}}
  _dene(h,gr,ornek,L){const e=[];for(const g of gr){const ic=[],dis=[];ornek.forEach((z,i)=>(z.g===g?dis:ic).push(i));const r=this._ridge(h,ic,L);let s=0;for(const i of dis){let a=r.c[0],b=r.c[1];for(let q=0;q<h.n;q++){a+=h.X[i][q]*r.B[q*2];b+=h.X[i][q]*r.B[q*2+1]}s+=(a-h.R[i][0])**2+((b-h.R[i][1])*this.oran)**2}e.push(Math.sqrt(s/dis.length))}return{e:e.reduce((a,b)=>a+b,0)/e.length}}
  json(){return JSON.stringify({p:this.p,oran:this.oran,w:this.w,yama:this.yama,rapor:this.rapor,A:this.A&&{ort:[...this.A.ort],olc:[...this.A.olc],B:[...this.A.B],c:this.A.c}})}}

/* ── göz kırpma: kapak açıklığı kişinin kendi açıklığına göre (aşağı bakınca kapak zaten iner, o sayılmaz) ── */
export class Kirpma{constructor(j){this.a=.3;this.b=0;this.son=-1e9;this.kapali=false;this.on=null;Object.assign(this,j)}
  static ac(o){return(o.goz.R.ac+o.goz.L.ac)/2}
  fit(ornek){const n=ornek.length,x=ornek.map(z=>z.v),y=ornek.map(z=>Kirpma.ac(z.o)),mx=x.reduce((a,b)=>a+b,0)/n,my=y.reduce((a,b)=>a+b,0)/n;let p=0,q=0;x.forEach((v,i)=>{p+=(v-mx)*(y[i]-my);q+=(v-mx)**2});this.b=q>1e-6?clamp(p/q,-.2,.05):0;this.a=my-this.b*mx}
  /* true → bu karenin bakışı güvenilmez */
  bak(o,t){const c=Kirpma.ac(o),alt=this.a+this.b*1.1,esik=alt*.7,hiz=this.on?(c-this.on.c)/Math.max(8,t-this.on.t)*33/this.a:0;this.on={c,t};
    if(c<esik||hiz<-.2){this.kapali=true;this.son=t}else if(this.kapali&&(c>alt*.85&&hiz<.1||t-this.son>260))this.kapali=false;return this.kapali||t-this.son<45}
  json(){return{a:this.a,b:this.b}}}

/* ── süzgeç: göz ya sabit durur ya sıçrar. Sabitken ortalama gittikçe uzar (titremez); sıçrayınca bekletmeden yeni yere geçer ── */
export class Suzgec{constructor(s=.02,oran=.5625){this.s=s;this.oran=oran;this.sakin=1;this.sifirla()}
  sifirla(){this.m=null;this.n=0;this.ad=[];this.iz=[]}
  uz(a,b){return hyp(a[0]-b[0],(a[1]-b[1])*this.oran)}
  kirpti(t){/* kapak inerken kayan son ~70 ms geri alınır */if(this.iz.length&&!this.tut){const g=this.iz.filter(q=>q.t<=t-70).pop();if(g&&this.uz(g.m,this.m)<.2)this.m=[...g.m]}this.tut=true;this.ad=[];return this.m}
  ver(u,v,t){const z=[u,v],dt=this.t?Math.min(100,t-this.t):33;this.t=t;this.tut=false;if(!this.m){this.m=z;this.n=1;return this.m}const d=this.uz(z,this.m),S=this.s*Math.sqrt(1+1/this.n),k=3*this.sakin;
    if(d>k*S){this.ad.push(z);const L=this.ad.length,o=L>1?this.uz(z,this.ad[L-2]):0;if(d>9*S||L>1&&o<d*.75||L>3){const a=L>1&&o<3*S?this.ad.slice(-2):[z];this.m=[a.reduce((s,q)=>s+q[0],0)/a.length,a.reduce((s,q)=>s+q[1],0)/a.length];this.n=a.length;this.ad=[]}}
    else{this.ad=[];this.n++;const g=Math.max(1/this.n,Math.min(.5,dt/(420*this.sakin)*(1+(d/S)**2*.35)));this.m=[this.m[0]+(u-this.m[0])*g,this.m[1]+(v-this.m[1])*g]}
    this.iz.push({t,m:[...this.m]});if(this.iz.length>12)this.iz.shift();return this.m}}

/* ── kalibrasyon örneklerini ayıkla: göz kapalıyken, iris bulunamamışken ya da hedeften kaçmışken alınanlar atılır ── */
export function ayikla(ornek){const ac=ornek.map(z=>Kirpma.ac(z.o)).sort((a,b)=>a-b),t=ac[ac.length*.6|0]||.3,gr={};for(const z of ornek)if(Kirpma.ac(z.o)>t*.62&&z.o.goz.R.I&&z.o.goz.L.I)(gr[z.g]??=[]).push(z);const med=a=>{a=[...a].sort((x,y)=>x-y);return a[a.length>>1]},o=[];
  for(const k in gr){const g=gr[k],f=z=>[(z.o.goz.R.I.s/z.o.goz.R.ew+z.o.goz.L.I.s/z.o.goz.L.ew*(1))/2,(z.o.goz.R.I.t/z.o.goz.R.ew+z.o.goz.L.I.t/z.o.goz.L.ew)/2,(z.o.goz.R.I.s/z.o.goz.R.ew-z.o.goz.L.I.s/z.o.goz.L.ew)/2];if(g[0].bas){o.push(...g);continue}const F=g.map(f),m=[0,1,2].map(i=>med(F.map(q=>q[i]))),s=[0,1,2].map(i=>Math.max(.012,1.48*med(F.map(q=>Math.abs(q[i]-m[i])))));g.forEach((z,i)=>{if([0,1,2].every(j=>Math.abs(F[i][j]-m[j])<3.5*s[j]))o.push(z)})}return o}
/* hedef içi kareden kareye oynama = gürültü (süzgecin ölçüsü) */
export function gurultu(m,ornek){const q=[];let p=null;for(const z of ornek){const b=m.bak(z.o);if(p&&p.g===z.g)q.push(hyp(b.u-p.u,(b.v-p.v)*m.oran)/1.41);p={u:b.u,v:b.v,g:z.g}}q.sort((a,b)=>a-b);return clamp(q[q.length*.68|0]||.015,.007,.05)}

/* ── kullandıkça düzelme: tıklanan yere bakılır; tıklama ile bakış arasındaki fark o bölgenin kaymasıdır ── */
export class Kayma{constructor(a){this.a=a||[]}
  ekle(u,v,hu,hv,guc=1){const du=hu-u,dv=hv-v;if(hyp(du,dv)>.16*Math.max(1,guc))return false;this.a.push({u,v,du,dv,g:guc});if(this.a.length>36)this.a.shift();return true}
  uygula(u,v){let s=1.2,x=0,y=0;const n=this.a.length;this.a.forEach((q,i)=>{const w=q.g*Math.exp(-((u-q.u)**2+(v-q.v)**2)/(q.g>1?.5:.08))*(.4+.6*(i+1)/n);s+=w;x+=w*q.du;y+=w*q.dv});return[u+x/s,v+y/s]}}
