/* Claude Klavye — çekirdek (tarayıcısız da çalışır; test: node tools/claude-klavye/test.mjs)
   1) Düzen: Türkçe Q, tuş birimi 1 = 19 mm (gerçek klavye aralığı). x sağa, y kullanıcıya doğru.
   2) Yerleştirme: 8 parmak ucu A S D F · J K L Ş üstünde → görüntü ↔ masa dönüşümü (homografi).
   3) Dokunuş: parmak ucu kamerada masaya doğru hızlanır ve ANİDEN durur. Havada gezinme durur ama hızlanmaz, el kaydırma hızlanır ama bütün el birlikte gider.
      Mikrofon açıksa masadaki “tık” sesi de tanık olur (ses varsa eşik düşer, yoksa yükselir).
   4) Kelime: her dokunuş tek harf değil olasılıktır; boşlukta kelime listesiyle birlikte en olası kelime seçilir. */
export const ROWS=[
  {y:-2,x:-1.75,k:[...'1234567890']},
  {y:-1,x:-.25,k:[...'qwertyuıopğü']},
  {y:0,x:0,k:[...'asdfghjklşi']},
  {y:1,x:.5,k:[...'zxcvbnmöç.']}
];
ROWS[0].x=-.75;
export const KEYS=[];
for(const r of ROWS)r.k.forEach((c,i)=>KEYS.push({id:c,t:c,x:r.x+i,y:r.y,w:1}));
KEYS.push({id:'back',t:'⌫',x:10.25,y:-2,w:2.5},{id:'enter',t:'↵',x:11.4,y:0,w:1.8},{id:'?',t:'?',x:10.5,y:1,w:1},{id:',',t:',',x:1,y:2,w:1},{id:'space',t:'boşluk',x:5,y:2,w:6},{id:'shift',t:'⇧',x:-.6,y:1,w:1.2});
export const BOX={x0:-1.35,y0:-2.6,x1:12.45,y1:2.6};
/* parmaklar: el L/R, 0 baş … 4 serçe. Evdeki yerleri (A S D F  J K L Ş), başparmak boşlukta */
export const HOME={L4:'a',L3:'s',L2:'d',L1:'f',R1:'j',R2:'k',R3:'l',R4:'ş'};
export const key=id=>KEYS.find(k=>k.id===id);
export const TIPS=[4,8,12,16,20],MCP=[2,5,9,13,17];

/* ── küçük matematik ── */
export function solve(A,b){const n=b.length;A=A.map((r,i)=>[...r,b[i]]);for(let i=0;i<n;i++){let p=i;for(let r=i+1;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;if(Math.abs(A[p][i])<1e-12)return null;[A[i],A[p]]=[A[p],A[i]];for(let r=0;r<n;r++)if(r!==i){const f=A[r][i]/A[i][i];if(f)for(let c=i;c<=n;c++)A[r][c]-=f*A[i][c]}}return A.map((r,i)=>r[n]/r[i])}
/* 4 köşe → homografi (from → to) */
export function homo(from,to){const A=[],b=[];for(let i=0;i<4;i++){const[x,y]=from[i],[u,v]=to[i];A.push([x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]);b.push(u,v)}const h=solve(A,b);return h&&[...h,1]}
export const map=(H,x,y)=>{const w=H[6]*x+H[7]*y+H[8];return[(H[0]*x+H[1]*y+H[2])/w,(H[3]*x+H[4]*y+H[5])/w]};
export function inv(H){const[a,b,c,d,e,f,g,h,i]=H,A=e*i-f*h,B=f*g-d*i,C=d*h-e*g,D=a*A+b*B+c*C;return Math.abs(D)<1e-15?null:[A,c*h-b*i,b*f-c*e,B,a*i-c*g,c*d-a*f,C,b*g-a*h,a*e-b*d].map(v=>v/D)}
export const CORN=[[BOX.x0,BOX.y0],[BOX.x1,BOX.y0],[BOX.x1,BOX.y1],[BOX.x0,BOX.y1]];
/* köşeler dışbükey ve düz sırada mı (tutup ters çevrilmesin) */
export function quadOK(q){let s=0;for(let i=0;i<4;i++){const[a,b,c]=[q[i],q[(i+1)%4],q[(i+2)%4]],z=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);if(Math.abs(z)<200)return false;if(s&&Math.sign(z)!==s)return false;s=Math.sign(z)}return true}

/* ── eller: lm = görüntü pikseli [{x,y}], w = dünya noktaları (metre) ── */
/* Hangi el sol hangi el sağ: model etiketi yerine yerlerine bakılır (kamera karşıdan ya da arkadan baksa da doğru).
   yukarı = bilekten parmaklara; sol el = yukarı bakınca solda kalan */
export function sides(hs){if(hs.length<2)return hs;const up=hs.reduce((a,h)=>[a[0]+h.lm[9].x-h.lm[0].x,a[1]+h.lm[9].y-h.lm[0].y],[0,0]),c=h=>[h.lm[9].x,h.lm[9].y],[a,b]=hs,[ax,ay]=c(a),[bx,by]=c(b),z=(bx-ax)*-up[1]+(by-ay)*up[0];a.side=z>0?'L':'R';b.side=z>0?'R':'L';return hs}
/* 8 parmak ucundan klavyenin yeri: kameranın masaya göre duruşu (yön, yükseliş, dönme, uzaklık, bakış noktası) en küçük kareyle bulunur.
   Uçlar tek çizgide olduğu için eğimi tek başına söyleyemez → baş parmaklar, parmak kökleri ve bilekler zayıf ağırlıkla yardım eder (ortalama el ölçüsü, dünya noktalarıyla ölçeklenir).
   Dönen: {q:[4 köşe], down:[x,y] masaya inişin görüntüdeki yönü, vis: 1 cm inişin görüntüde el boyuna oranı, el: yükseliş (derece), e: hata (tuş)} */
export const UNIT=.019;
function pose(p,W,H,F){const[az,el,ro,d,ax,ay]=p,ce=Math.cos(el),se=Math.sin(el),sa=Math.sin(az),ca=Math.cos(az),cr=Math.cos(ro),sr=Math.sin(ro);
  /* masa: x sağ, y kullanıcıya, z yukarı. az=0 → kamera karşıda (−y), 180° → kullanıcının arkasında */
  const c=[ax+d*ce*sa,ay-d*ce*ca,d*se],z=[-ce*sa,ce*ca,-se],x0=[-ca,-sa,0],y0=[-se*sa,se*ca,ce].map(v=>-v);
  const x=x0.map((v,i)=>v*cr+y0[i]*sr),y=y0.map((v,i)=>v*cr-x0[i]*sr);
  return(X,Y,Z)=>{const a=X-c[0],b=Y-c[1],e=Z-c[2],k=Math.max(.02,a*z[0]+b*z[1]+e*z[2]);return[W/2+F*(a*x[0]+b*x[1]+e*x[2])/k,H/2+F*(a*y[0]+b*y[1]+e*y[2])/k]}}
export function place(hs,W=1280,H=720,fov=64){const L=hs.find(h=>h.side==='L'),R=hs.find(h=>h.side==='R');if(!L||!R)return null;const O=[],F=Math.max(W,H)/2/Math.tan(fov*Math.PI/360);
  const len=h=>Math.hypot(h.w[0].x-h.w[9].x,h.w[0].y-h.w[9].y,h.w[0].z-h.w[9].z),g=Math.min(1.2,Math.max(.8,(len(L)+len(R))/2/.09));
  for(const f in HOME){const h=f[0]==='L'?L:R,q=h.lm[TIPS[+f[1]]],k=key(HOME[f]);O.push([k.x*UNIT,0,0,q.x,q.y,1])}
  for(const[h,m,sg]of[[L,2,1],[R,8-1,-1]]){const c=m*UNIT;O.push([c+sg*1.6*UNIT,1.9*UNIT,0,h.lm[4].x,h.lm[4].y,.12]);[[5,1.35],[9,.25],[13,-.85],[17,-1.85]].forEach(([i,x])=>O.push([c+sg*x*UNIT,3.9*UNIT*g,.043*g,h.lm[i].x,h.lm[i].y,.1]));O.push([c+sg*.4*UNIT,8*UNIT*g,.03,h.lm[0].x,h.lm[0].y,.14])}
  const px=Math.hypot(R.lm[20].x-L.lm[20].x,R.lm[20].y-L.lm[20].y)/9;if(px<4)return null;
  const cost=p=>{const P=pose(p,W,H,F),r=[];for(const[x,y,z,u,v,w]of O){const[a,b]=P(x,y,z);r.push((a-u)*w/px,(b-v)*w/px)}
    /* zayıf ön bilgi: kamera genelde düz durur, çok yatık ya da çok yakın değildir */r.push(p[2]*.12,Math.max(0,.3-p[1])*3,Math.max(0,p[1]-1.56)*3);return r},sq=r=>r.reduce((s,v)=>s+v*v,0);
  let best=null;for(const az of[0,.8,-.8,Math.PI,Math.PI-.8,Math.PI+.8])for(const el of[.6,1.1,1.45]){let p=[az,el,0,F*UNIT/px,4.5*UNIT,0],r=cost(p),c=sq(r),lam=.01;
    for(let it=0;it<28;it++){const J=p.map((v,k)=>{const h=k<3?1e-4:1e-5,q=[...p];q[k]+=h;const rr=cost(q);return rr.map((x,i)=>(x-r[i])/h)}),A=J.map((a,i)=>J.map((b,j)=>a.reduce((s,v,n)=>s+v*b[n],0)+(i===j?0:0))),g=J.map(a=>-a.reduce((s,v,n)=>s+v*r[n],0));A.forEach((a,i)=>a[i]*=1+lam);const d=solve(A,g);if(!d)break;const q=p.map((v,i)=>v+d[i]);if(q[3]<.05){lam*=10;continue}const r2=cost(q),c2=sq(r2);if(c2<c){const ok=c-c2<1e-7*c;p=q;r=r2;c=c2;lam=Math.max(1e-6,lam*.3);if(ok)break}else{lam*=8;if(lam>1e6)break}}
    if(!best||c<best.c)best={c,p}}
  const P=pose(best.p,W,H,F),q=CORN.map(([x,y])=>P(x*UNIT,y*UNIT,0)),e=Math.sqrt(cost(best.p).slice(0,16).reduce((s,v)=>s+v*v,0)/8);const a=P(4.5*UNIT,0,.01),b=P(4.5*UNIT,0,0),v=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...v),hsz=(size(L)+size(R))/2;
  return{q,down:l>1e-6?v.map(x=>x/l):[0,1],vis:l/hsz,el:best.p[1]*180/Math.PI,e}}
export const size=h=>Math.max(20,(Math.hypot(h.lm[5].x-h.lm[17].x,h.lm[5].y-h.lm[17].y)+Math.hypot(h.lm[0].x-h.lm[9].x,h.lm[0].y-h.lm[9].y))/2);

/* ── dokunuş ── */
/* Her kare: tap.push({t, hands:[{side,lm,w}]}) → [{t,f,x,y,s}] (f='L1', x,y görüntü pikseli, s güven).
   T: sens .5–2 · gain parmak → kişisel eşik · mic ses dinleniyor mu · only sadece bu parmaklar (iki parmakla yazanlar) · down/vis `place`ten */
export class Taps{
  constructor(){this.F={};this.H={};this.on=[];this.w=[];this.last={};this.tr=.5;this.T={sens:1,gain:{},mic:false,only:null,down:[0,1],vis:.08}}
  reset(){this.F={};this.H={};this.w=[];this.last={}}
  sound(t){this.on.push({t});if(this.on.length>12)this.on.shift()}
  /* bu vuruşa ait, henüz kullanılmamış tık */heard(t){return this.on.find(o=>!o.u&&o.t>t-95&&o.t<t+70)}
  push({t,hands}){const seen={},T=this.T,wb=Math.min(1,Math.max(.12,1.25-T.vis/.05)),wi=1.25-wb;this.th0=wi*T.vis*.5+wb*.045;
    for(const h of hands){const S=h.side,s=size(h);let H=this.H[S];if(!H||t-H.t>250)H=this.H[S]={s};H.s+=(s-H.s)*.08;H.t=t;seen[S]=1;
      const c=[5,9,13,17].reduce((a,i)=>[a[0]+h.lm[i].x/4,a[1]+h.lm[i].y/4],[0,0]),N=pn(h.w);
      for(let i=0;i<5;i++){const f=S+i,p=h.lm[TIPS[i]],w=h.w[TIPS[i]],m=h.w[i?MCP[i]:1];let G=this.F[f];if(!G||t-G.t>250)G=this.F[f]={q:[],arm:1,lt:-1e9};
        /* iki işaret: (a) uç görüntüde masa yönünde iner, (b) uç avuç düzlemine göre bükülür (kamera tepeden bakarken a görünmez) */
        const[dx,dy]=T.down,a=(p.x*dx+p.y*dy)/H.s,r=((p.x-c[0])*dx+(p.y-c[1])*dy)/H.s,b=((w.x-m.x)*N[0]+(w.y-m.y)*N[1]+(w.z-m.z)*N[2])/.085,sl=(p.x*dy-p.y*dx)/H.s;
        G.q.push({t,x:p.x,y:p.y,z:wi*(r*.6+a*.4)+wb*b,sl});G.t=t;if(G.q.length>30)G.q.shift();
        /* bu parmağın kendi titremesi (ani hareketler sayılmaz): eşik hiçbir zaman gürültünün içine inmez */const Q=G.q,l=Q.length;if(l>2){const d=Math.abs(Q[l-1].z-2*Q[l-2].z+Q[l-3].z);G.n=G.n==null?d:G.n+(Math.min(d,G.n*2.5+1e-4)-G.n)*.05}const e=(!T.only||T.only.includes(f))&&this.find(f,G);if(e)this.w.push(e)}}
    for(const S in this.H)if(!seen[S]&&t-this.H[S].t>250){delete this.H[S];for(let i=0;i<5;i++)delete this.F[S+i]}
    return this.pick(t)}
  /* tek parmak: son ~150 ms'de inişin tepe hızı + toplam iniş + ŞİMDİ durmuş/dönmüş olması */
  find(f,G){const q=G.q,n=q.length;if(n<5)return null;const now=q[n-1],v=k=>(q[k].z-q[k-1].z)/Math.max(4,q[k].t-q[k-1].t)*33,vn=v(n-1);
    if(!G.arm){if(vn<-this.th0*.15||now.t-G.lt>240)G.arm=1;return null}
    let pk=0,pi=-1;for(let k=n-1;k>0&&now.t-q[k].t<150;k--){const x=v(k);if(x>pk){pk=x;pi=k}}if(pi<1||pi===n-1||vn>pk*.3)return null;
    let lo=pi-1,hi=pi;while(lo>0&&now.t-q[lo-1].t<270&&q[lo-1].z<q[lo].z)lo--;while(hi<n-1&&q[hi+1].z>q[hi].z)hi++;
    const drop=q[hi].z-q[lo].z,side=Math.abs(q[hi].sl-q[lo].sl),th=Math.max(this.th0,(G.n||0)*3.2)*(this.T.gain[f]||1)/this.T.sens
    if(drop<th||pk<th*.38||side>drop*3&&side>.3)return null;
    let s=drop/th*Math.min(1.4,pk/(th*.5));
    /* mikrofon: tık duyulduysa eşik iner, duyulmadıysa çıkar. Güven `tr` kendini ayarlar: çok belirgin vuruşlarda hiç ses gelmiyorsa (yumuşak yüzey, kapalı mikrofon) sese bakılmaz */
    if(this.T.mic){const h=!!this.heard(q[hi].t);if(s>2.2&&now.t-(G.tm||-1e9)>200){G.tm=now.t;this.tr+=((h?1:0)-this.tr)*.12}s*=h?1.25:1/(1+1.6*Math.max(0,this.tr-.2)/.8)}return s<1.25?null:{t:q[hi].t,f,x:q[hi].x,y:q[hi].y,s,now:now.t,z:q[hi].z,drop}}
  /* Aynı vuruşta komşu parmaklar da oynar → 60 ms içinde en güçlüsü sayılır. Güçlü vuruş hemen, zayıf olan ancak parmak geri kalkınca yazılır. */
  pick(t){const out=[];for(const S of['L','R']){let g=this.w.filter(e=>e.f[0]===S);if(!g.length)continue;const b=g.reduce((a,e)=>e.s>a.s?e:a),age=t-Math.min(...g.map(e=>e.now)),G=this.F[b.f],q=G?.q;if(age<25)continue;
      const cur=q?.[q.length-1],up=cur?b.z-cur.z:0,snd=this.T.mic&&this.heard(b.t),sure=b.s>2.6||snd&&(b.s>1.6||age>45),ok=sure||up>b.drop*.3;if(!ok&&age<150)continue;
      this.w=this.w.filter(e=>e.f[0]!==S);for(const e of g){const x=this.F[e.f];if(x){x.arm=0;x.lt=t}}if(!ok||b.t-(this.last[S]??-1e9)<90)continue;
      this.last[S]=b.t;if(snd)snd.u=1;out.push(b)}
    return out.sort((a,b)=>a.t-b.t)}
}
/* avuç normali (dünya noktalarından), parmakların bükülme yönüne bakar */
function pn(w){const s=(a,b)=>[a.x-b.x,a.y-b.y,a.z-b.z],u=s(w[5],w[0]),v=s(w[17],w[0]);let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n)||1;n=n.map(x=>x/l);
  /* bükülü parmak uçları avuç tarafındadır */
  let k=0;for(const[i,j]of[[8,5],[12,9],[16,13],[20,17]]){const d=s(w[i],w[j]);k+=d[0]*n[0]+d[1]*n[1]+d[2]*n[2]}return k<0?n.map(x=>-x):n}

/* ── tuş seçimi ── */
/* Dönen: olasılığa göre sıralı [{k,p}] */
export function cand(x,y,o={}){const sx=o.sx||.42,sy=o.sy||.46,L=[];for(const k of KEYS){const ex=Math.max(0,Math.abs(x-k.x)-Math.max(0,k.w-1)/2),ey=Math.abs(y-k.y),d=(ex/sx)**2/2+(ey/sy)**2/2;if(d<9)L.push({k,p:Math.exp(-d)})}
  const s=L.reduce((a,c)=>a+c.p,0);if(!L.length||Math.min(...L.map(c=>Math.abs(y-c.k.y)))>.95)return[];L.forEach(c=>c.p/=s);return L.sort((a,b)=>b.p-a.p)}

/* kişisel kayma: herkes tuşun biraz yanına basar. Kabul edilen kelimelerden yavaşça öğrenilir. off: parmak → [dx,dy] (tuş birimi) */
export function learn(off,f,dx,dy){const o=off[f]||=[0,0];o[0]=Math.max(-.6,Math.min(.6,o[0]+(dx-o[0])*.06));o[1]=Math.max(-.6,Math.min(.6,o[1]+(dy-o[1])*.06))}

/* ── kelimeler ── */
const DUZ={ç:'c',ğ:'g',ı:'i',i:'ı',ö:'o',ş:'s',ü:'u'},fold=w=>w.replace(/[çğıöşü]/g,c=>DUZ[c]);
export class Words{
  constructor(txt=''){this.L=txt.split('\n').filter(Boolean);this.n=this.L.length;this.R=new Map(this.L.map((w,i)=>[w,i]));this.B={};this.L.forEach((w,i)=>(this.B[w.length]||=[]).push(i))}
  lp(i){return-Math.log(i+12)}
  /* taps: [[{k,p}…]…] → aynı uzunlukta en olası kelimeler; ±1 harf eksik/fazla dokunuş da denenir */
  best(taps,n=3){const m=taps.length;if(!m||!this.n)return[];const P=taps.map(c=>{const o={};for(const a of c)if(a.k.id.length===1)o[a.k.id]=Math.log(a.p+1e-9);return o}),MISS=-7.2,out=[];
    /* “cok” yazana “çok”: noktasız eşi basılmışsa küçük bir ceza */const at=(i,ch)=>Math.max(MISS,P[i][ch]??MISS,DUZ[ch]?(P[i][DUZ[ch]]??MISS)-2.6:MISS);
    const add=(i,s)=>{const v=s+this.lp(i)*.9;if(out.length<n||v>out[out.length-1].v){out.push({w:this.L[i],v,i});out.sort((a,b)=>b.v-a.v);if(out.length>n)out.pop()}};
    for(const i of this.B[m]||[]){const w=this.L[i];let s=0;for(let j=0;j<m&&s>-22;j++)s+=at(j,w[j]);if(s>-22)add(i,s)}
    if(m>=3){for(const i of this.B[m+1]||[]){const w=this.L[i];let b=-1e9,pre=0;const suf=[0];for(let j=m-1;j>=0;j--)suf[m-j]=suf[m-j-1]+at(j,w[j+1]);for(let k=0;k<=m;k++){b=Math.max(b,pre+suf[m-k]);if(k<m)pre+=at(k,w[k])}if(b-6.5>-22)add(i,b-6.5)}
      for(const i of this.B[m-1]||[]){const w=this.L[i];let b=-1e9,pre=0;const suf=[0];for(let j=m-2;j>=0;j--)suf[m-1-j]=suf[m-2-j]+at(j+1,w[j]);for(let k=0;k<m;k++){b=Math.max(b,pre+suf[m-1-k]);if(k<m-1)pre+=at(k,w[k])}if(b-5.5>-22)add(i,b-5.5)}}
    return out}
  /* devamı: “teşek” → teşekkür (Türkçe karakter şart değil) */
  more(raw,n=2){if(raw.length<2)return[];const q=fold(raw),o=[];for(const w of this.L){if(w.length>raw.length&&fold(w).startsWith(q)){o.push(w);if(o.length>=n)break}}return o}
  /* boşlukta: yazılanı değiştirelim mi? Yazılan zaten kelimeyse ya da emin değilsek dokunma */
  fix(taps,raw){const b=this.best(taps,3);if(!b.length||b[0].w===raw)return{w:raw,b};const self=taps.reduce((s,c)=>s+Math.log((c[0]?.p||1e-9)),0)+(this.R.has(raw)?this.lp(this.R.get(raw))*.9:-13.5);return{w:b[0].v>self+(this.R.has(raw)?1.5:0)?b[0].w:raw,b}}
}
