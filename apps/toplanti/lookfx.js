/* Hareketli arka plan motoru (2026-12-07) — Kişiselleştir'deki çizimli (canvas) arka planlar.
   LookFX.mount(canvas, ad, {sp hız, dn yoğunluk, mx fareyle etkileşim, thumb}) → {stop(), set(o)}; LookFX.pal({acc,ink,bg,light}) renkleri verir.
   Tek requestAnimationFrame döngüsü bütün tuvalleri çizer; sekme arkadayken durur; tuval sayfadan çıkınca kendiliğinden biter.
   “Hareketi azalt” açıksa ya da Görünüm › Hareket kapalıysa tek kare çizip durur. Sahneler SC'de: init(S) bir kez (ve boyut değişince), frame(S,dt,t) her karede. */
const LookFX=(()=>{
  const TAU=Math.PI*2,R=Math.random,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t;
  const rgb=h=>{h=String(h||'#7aa2ff').replace('#','');if(h.length===3)h=h.replace(/./g,'$&$&');const n=parseInt(h,16)||0;return[n>>16&255,n>>8&255,n&255]};
  const mixc=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
  const css=(c,a=1)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;
  let P=null,PV=0;
  function pal(o){const acc=rgb(o.acc),ink=rgb(o.ink||'#f3f4f8'),bg=rgb(o.bg||'#0b0c10');
    P={acc,ink,bg,light:!!o.light,c2:mixc(acc,[255,95,162],.55),c3:mixc(acc,[60,224,192],.5),warm:mixc(acc,[255,214,120],.6),white:[255,255,255]};PV++}
  pal({acc:'#7aa2ff'});
  const M={x:-1e4,y:-1e4,t:0};
  addEventListener('pointermove',e=>{M.x=e.clientX;M.y=e.clientY;M.t=performance.now()},{passive:true});
  addEventListener('pointerleave',()=>{M.t=0});
  /* basılı tutma (HD), engeller (OB: ekrandaki sohbet balonları/paneller, ekran koordinatı) ve odak noktası (FOC: arayüzün kapatmadığı boş alan) */
  const HD={on:0,x:0,y:0,t0:0,em:0};let OB=[];const FOC={x:.76,y:.6,r:.7,cx:null,cy:null,set:0};
  const hk=()=>HD.on?clamp((performance.now()-HD.t0)/2200,0,1):0;
  /* yerel (tuval) koordinata çevrilmiş engeller */
  const obs=S=>{if(S.thumb||!OB.length||!S.rect)return null;if(S.obv!==OB){S.obv=OB;const L=S.rect.left,T=S.rect.top;S.ob=OB.map(o=>({l:o.l-L,t:o.t-T,r:o.r-L,b:o.b-T}))}return S.ob};
  const hitTop=(ob,x,y0,y1)=>{if(!ob)return null;for(const o of ob)if(x>o.l+2&&x<o.r-2&&y0<=o.t&&y1>=o.t)return o;return null};
  const inside=(ob,x,y)=>{if(!ob)return null;for(const o of ob)if(x>o.l&&x<o.r&&y>o.t&&y<o.b)return o;return null};
  const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='off';
  /* yumuşak gürültü (değer gürültüsü, 2B) — akım alanı ve dalgalar için */
  const NP=new Uint8Array(512);{const p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(R()*(i+1));[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<512;i++)NP[i]=p[i&255]}
  const fade=t=>t*t*t*(t*(t*6-15)+10),grad=(h,x,y)=>{const g=h&3;return(g&1?-x:x)+(g&2?-y:y)};
  function noise(x,y){const X=Math.floor(x)&255,Y=Math.floor(y)&255;x-=Math.floor(x);y-=Math.floor(y);const u=fade(x),v=fade(y),a=NP[X]+Y,b=NP[X+1]+Y;
    return lerp(lerp(grad(NP[a],x,y),grad(NP[b],x-1,y),u),lerp(grad(NP[a+1],x,y-1),grad(NP[b+1],x-1,y-1),u),v)*.7}
  /* yumuşak ışık lekesi (önceden çizilmiş küçük tuval) */
  const SPR=new Map();
  function glow(c,soft=.5){const k=c.join()+soft;let s=SPR.get(k);if(s)return s;s=document.createElement('canvas');s.width=s.height=64;const x=s.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,css(mixc(c,[255,255,255],.5),1));g.addColorStop(soft*.35,css(c,.8));g.addColorStop(1,css(c,0));x.fillStyle=g;x.fillRect(0,0,64,64);if(SPR.size>60)SPR.clear();SPR.set(k,s);return s}
  const area=S=>S.w*S.h/(1280*800);
  const cnt=(S,base,min=6)=>Math.max(min,Math.round(base*S.dn*Math.min(1.6,area(S))));

  const SC={
    /* Galaksi: üç kollu sarmal, merkez yavaş döner; dış kollar daha yavaş (gerçek galaksi gibi) */
    galaksi:{op:.95,click(S){S.kv=(S.kv||0)+2.2},init(S){const n=cnt(S,1600,250);S.st=Array.from({length:n},()=>{const r=Math.pow(R(),1.7),arm=Math.floor(R()*3);return{r,a:arm*TAU/3+r*5.2+(R()-.5)*(.9-r*.5),z:R(),s:R()*1.3+.3}});
        S.bgst=Array.from({length:cnt(S,140,20)},()=>({x:R(),y:R(),s:R()*1.2+.2,p:R()*TAU}))},
      hold(S,x,y,k,dt){S.kv=Math.min(9,(S.kv||0)+dt*(2+k*10))},
      frame(S,dt,t){const c=S.c,{w,h}=S,wide=!S.thumb&&w>1000,fx=S.thumb?.5:FOC.set?FOC.x:wide?.76:.5,fy=S.thumb?.5:FOC.set?FOC.y:wide?.6:.5,fr=S.thumb?.62:FOC.set?FOC.r:wide?.7:.62;
        S.gx=S.gx==null||S.thumb?fx:S.gx+(fx-S.gx)*Math.min(1,dt*1.5);S.gy=S.gy==null||S.thumb?fy:S.gy+(fy-S.gy)*Math.min(1,dt*1.5);S.gr=S.gr==null||S.thumb?fr:S.gr+(fr-S.gr)*Math.min(1,dt*1.5);
        const cx=w*S.gx+S.mx*w*.04,cy=h*S.gy+S.my*h*.04,rad=Math.min(w,h)*S.gr;c.clearRect(0,0,w,h);
        for(const b of S.bgst){c.fillStyle=css(P.ink,.25+.25*Math.sin(t*1.5+b.p));c.fillRect(b.x*w,b.y*h,b.s,b.s)}
        c.save();c.translate(cx,cy);c.rotate(-.35);c.scale(1,.5);const core=c.createRadialGradient(0,0,0,0,0,rad*.7);core.addColorStop(0,css(mixc(P.warm,[255,255,255],.4),.6));core.addColorStop(.12,css(P.warm,.3));core.addColorStop(.45,css(P.c2,.1));core.addColorStop(1,css(P.acc,0));c.fillStyle=core;c.fillRect(-rad,-rad*2,rad*2,rad*4);c.restore();
        c.globalCompositeOperation='lighter';S.sx=(S.sx||0)+(S.kv||0)*dt;S.kv=(S.kv||0)*Math.pow(.3,dt);const rot=t*.05*S.sp+S.sx,cs=Math.cos(-.35),sn=Math.sin(-.35);
        for(const p of S.st){const a=p.a+rot/(.25+p.r)*.35,x=Math.cos(a)*p.r*rad,y=Math.sin(a)*p.r*rad*.5,X=cx+x*cs-y*sn,Y=cy+x*sn+y*cs;
          const col=p.r<.18?P.warm:p.z<.5?P.acc:p.z<.8?P.c2:P.c3;c.fillStyle=css(col,.35+.5*(1-p.r));c.fillRect(X,Y,p.s,p.s)}
        c.globalCompositeOperation='source-over'}},
    /* Işık hızı: yıldızlar merkezden sana doğru akar; fare yönü değiştirir */
    warp:{op:.95,click(S,x,y,k=0){S.bo=Math.min(10,(S.bo||0)+5+k*5)},hold(S,x,y,k){S.bo=Math.max(S.bo||0,1+k*7)},init(S){S.st=Array.from({length:cnt(S,520,60)},()=>this.mk(true))},mk(z0){return{x:(R()*2-1),y:(R()*2-1),z:z0?R()*.95+.05:1,c:R()<.25?1:0}},
      frame(S,dt,t){const c=S.c,{w,h}=S;c.fillStyle=css(P.bg,S.thumb?.5:.35);c.globalCompositeOperation='destination-out';c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over';
        const cx=w/2-S.mx*w*.25,cy=h/2-S.my*h*.25,v=.28*S.sp*dt*(1+(S.bo||0)),f=Math.max(w,h)*.5;S.bo=(S.bo||0)*Math.pow(.2,dt);c.lineCap='round';
        for(const s of S.st){const z0=s.z;s.z-=v;if(s.z<=.02){Object.assign(s,this.mk(false));continue}
          const x0=cx+s.x/z0*f*.5,y0=cy+s.y/z0*f*.5,x1=cx+s.x/s.z*f*.5,y1=cy+s.y/s.z*f*.5;if(x1<-50||x1>w+50||y1<-50||y1>h+50){Object.assign(s,this.mk(false));continue}
          c.strokeStyle=css(s.c?P.acc:P.ink,clamp(1.2-s.z,0,1));c.lineWidth=clamp((1-s.z)*2.6,.4,3);c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke()}}},
    /* Ateş böcekleri: yumuşak parıltılar dolaşır, yanıp söner; fareye doğru meraklanır */
    bocek:{op:.9,click(S,x,y){S.att={x,y,t:2.6}},hold(S,x,y){S.att={x,y,t:.3}},init(S){S.b=Array.from({length:cnt(S,70,10)},()=>({x:R()*S.w,y:R()*S.h,a:R()*TAU,v:R()*14+8,p:R()*TAU,f:R()*1.5+.6,s:R()*10+8,c:R()<.7}))},
      frame(S,dt,t){const c=S.c,{w,h}=S;c.clearRect(0,0,w,h);c.globalCompositeOperation='lighter';if(S.att)S.att.t-=dt;
        for(const b of S.b){b.a+=(noise(b.x*.004,t*.15+b.p)*2.4)*dt;let vx=Math.cos(b.a)*b.v,vy=Math.sin(b.a)*b.v;
          if(S.mon){const dx=S.px-b.x,dy=S.py-b.y,d=Math.hypot(dx,dy);if(d<260&&d>30){vx+=dx/d*22;vy+=dy/d*22}}
          if(S.att?.t>0){const dx=S.att.x-b.x,dy=S.att.y-b.y,d=Math.hypot(dx,dy)+1;vx+=dx/d*90;vy+=dy/d*90}
          {const o=inside(obs(S),b.x,b.y);if(o){const dl=b.x-o.l,dr=o.r-b.x,dt2=b.y-o.t,db=o.b-b.y,m=Math.min(dl,dr,dt2,db);if(m===dl)vx-=60;else if(m===dr)vx+=60;else if(m===dt2)vy-=60;else vy+=60}}
          b.x+=vx*dt*S.sp;b.y+=vy*dt*S.sp;if(b.x<-20)b.x=w+20;if(b.x>w+20)b.x=-20;if(b.y<-20)b.y=h+20;if(b.y>h+20)b.y=-20;
          const k=Math.pow(.5+.5*Math.sin(t*b.f*2+b.p),3),r=b.s*(S.thumb?.5:1)*(1.6+k*2.4);c.globalAlpha=.15+.85*k;c.drawImage(glow(b.c?P.warm:P.c3,.25),b.x-r,b.y-r,r*2,r*2)}
        c.globalAlpha=1;c.globalCompositeOperation='source-over'}},
    /* Takımyıldız ağı: noktalar yavaşça süzülür, yakın olanlar çizgiyle bağlanır; fare de bir yıldız olur */
    ag:{op:.9,hold(S,x,y,k,dt){for(const p of S.nd){const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy)+1;if(d<420){p.vx+=dx/d*dt*(80+k*240);p.vy+=dy/d*dt*(80+k*240);p.f=1}}},click(S,x,y){for(let i=0;i<4;i++){const a=R()*TAU,v=60+R()*80;S.nd.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:R()*1.6+1,f:1})}if(S.nd.length>220)S.nd.splice(0,S.nd.length-220)},init(S){S.nd=Array.from({length:Math.min(170,cnt(S,110,14))},()=>({x:R()*S.w,y:R()*S.h,vx:(R()-.5)*18,vy:(R()-.5)*18,r:R()*1.6+.8}))},
      frame(S,dt,t){const c=S.c,{w,h}=S,L=S.thumb?46:140,N=S.nd;c.clearRect(0,0,w,h);
        for(const p of N){if(p.f){const k=Math.pow(.35,dt);p.vx*=k;p.vy*=k;if(Math.hypot(p.vx,p.vy)<12){p.f=0;p.vx=(R()-.5)*18;p.vy=(R()-.5)*18}}p.x+=p.vx*dt*S.sp;p.y+=p.vy*dt*S.sp;if(p.x<0||p.x>w)p.vx*=-1;if(p.y<0||p.y>h)p.vy*=-1;{const o=inside(obs(S),p.x,p.y);if(o){const m=Math.min(p.x-o.l,o.r-p.x,p.y-o.t,o.b-p.y);if(m===p.x-o.l||m===o.r-p.x){p.vx*=-1;p.x+=p.vx>0?3:-3}else{p.vy*=-1;p.y+=p.vy>0?3:-3}}}
          if(S.mon){const dx=p.x-S.px,dy=p.y-S.py,d=Math.hypot(dx,dy);if(d<120&&d>1){p.x+=dx/d*40*dt;p.y+=dy/d*40*dt}}}
        c.lineWidth=1;for(let i=0;i<N.length;i++){const a=N[i];for(let j=i+1;j<N.length;j++){const b=N[j],dx=a.x-b.x,dy=a.y-b.y;if(Math.abs(dx)>L||Math.abs(dy)>L)continue;const d=Math.hypot(dx,dy);if(d<L){c.strokeStyle=css(P.acc,(1-d/L)*.55);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()}}
          if(S.mon){const d=Math.hypot(a.x-S.px,a.y-S.py);if(d<L*1.4){c.strokeStyle=css(P.c2,(1-d/(L*1.4))*.8);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(S.px,S.py);c.stroke()}}}
        for(const p of N){c.fillStyle=css(P.ink,.85);c.beginPath();c.arc(p.x,p.y,p.r,0,TAU);c.fill()}}},
    /* Matrix: vurgu renginde akan harfler */
    matrix:{op:.55,hold(S,x,y,k){const c0=Math.floor(x/S.fs);for(let i=c0-3;i<=c0+3;i++){const d=S.d[i];if(d)d.v=Math.max(d.v,1.2+k*3)}},click(S,x,y){const c0=Math.floor(x/S.fs);for(let i=c0-7;i<=c0+7;i++){const d=S.d[i];if(!d)continue;d.y=y/S.fs-Math.abs(i-c0)*.8-R()*2;d.v=1.8+R()}},init(S){S.fs=S.thumb?8:16;S.col=Math.ceil(S.w/S.fs);S.d=Array.from({length:S.col},()=>({y:R()*-S.h/S.fs*1.5,v:R()*.6+.7}));S.acc=0;S.g='アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン0123456789ÇĞİÖŞÜ'},
      frame(S,dt,t){const c=S.c,{w,h}=S,fs=S.fs;S.acc+=dt*S.sp;if(S.acc<.045)return;const st=S.acc;S.acc=0;
        c.globalCompositeOperation='destination-out';c.fillStyle=`rgba(0,0,0,${clamp(st*2.4,.08,.6)})`;c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over';c.font=`600 ${fs}px ui-monospace,Consolas,monospace`;c.textAlign='center';
        const keep=clamp(S.dn/1.2,.25,1);
        for(let i=0;i<S.col;i++){if(((i*37)%100)/100>keep)continue;const d=S.d[i];d.y+=d.v*st*22;const y=d.y*fs;if(y>0){c.fillStyle=css(mixc(P.acc,[255,255,255],.75),.95);c.fillText(S.g[Math.floor(R()*S.g.length)],i*fs+fs/2,y);
            c.fillStyle=css(P.acc,.9);c.fillText(S.g[Math.floor(R()*S.g.length)],i*fs+fs/2,y-fs)}
          if(y>h+fs*8&&R()>.9){d.y=R()*-20;d.v=R()*.6+.7}}}},
    /* Retro: 80'ler ufku — çizgili güneş, dağlar, sonsuza akan ızgara */
    retro:{op:.85,click(S,x,y,k=0){S.pu=1+k*1.5},hold(S,x,y,k){S.pu=Math.max(S.pu||0,k*1.4)},init(S){const m=(n,amp,seed)=>Array.from({length:n+1},(_,i)=>{const x=i/n;return Math.max(0,Math.sin(x*9+seed)*.5+Math.sin(x*23+seed*2)*.3+Math.sin(x*3.1+seed)*.6)*amp+amp*.15});S.m1=m(40,.13,1);S.m2=m(60,.08,4);
        S.st=Array.from({length:cnt(S,90,12)},()=>({x:R(),y:R()*.5,s:R()*1.3+.3,p:R()*TAU}))},
      frame(S,dt,t){const c=S.c,{w,h}=S,sp=S.sp;c.clearRect(0,0,w,h);
        /* ufuk + güneş arayüzü görür: panellerin altına/yanına (odak alanı) yumuşakça kayar — kullanıcı: “güneş panellerin arkasında kalıyor” */
        const fo=!S.thumb&&FOC.set,th=fo?clamp(FOC.y+.05,.42,.88):.6,tx=fo?FOC.x:.5,ts=fo?clamp(FOC.r*.42,.09,.2):.2,k=S.hzf==null||S.thumb?1:Math.min(1,dt*1.6);
        S.hzf=S.hzf==null?th:S.hzf+(th-S.hzf)*k;S.sxf=S.sxf==null?tx:S.sxf+(tx-S.sxf)*k;S.srf=S.srf==null?ts:S.srf+(ts-S.srf)*k;const hz=h*S.hzf;
        const sky=c.createLinearGradient(0,0,0,hz);sky.addColorStop(0,css(P.bg,0));sky.addColorStop(1,css(P.c2,.35));c.fillStyle=sky;c.fillRect(0,0,w,hz);
        for(const s of S.st){c.fillStyle=css(P.ink,.3+.3*Math.sin(t*2+s.p));c.fillRect(s.x*w,s.y*h,s.s,s.s)}
        S.pu=(S.pu||0)*Math.pow(.15,dt);const sr=Math.min(w,h)*S.srf*(1+(S.pu||0)*.18),sx=w*S.sxf+S.mx*w*.03,sy=hz-sr*.15,sg=c.createLinearGradient(0,sy-sr,0,sy+sr);sg.addColorStop(0,css([255,224,120],1));sg.addColorStop(.55,css(P.c2,1));sg.addColorStop(1,css(P.acc,1));
        c.save();c.beginPath();c.arc(sx,sy,sr,0,TAU);c.clip();c.fillStyle=sg;c.fillRect(sx-sr,sy-sr,sr*2,sr*2);c.globalCompositeOperation='destination-out';
        for(let i=0;i<7;i++){const y=sy+sr*(.05+i*.14)+((t*12*sp)%(sr*.14)),hh=1+i*1.6;c.fillRect(sx-sr,y,sr*2,hh)}c.restore();
        const mt=(arr,col,a)=>{c.fillStyle=css(col,a);c.beginPath();c.moveTo(0,hz);arr.forEach((v,i)=>c.lineTo(i/(arr.length-1)*w,hz-v*h));c.lineTo(w,hz);c.fill()};mt(S.m1,mixc(P.bg,P.acc,.25),.95);mt(S.m2,mixc(P.bg,P.c2,.2),1);
        const fl=c.createLinearGradient(0,hz,0,h);fl.addColorStop(0,css(mixc(P.bg,P.c2,.25),1));fl.addColorStop(1,css(P.bg,.4));c.fillStyle=fl;c.fillRect(0,hz,w,h-hz);
        c.strokeStyle=css(P.acc,.8);c.lineWidth=S.thumb?.6:1.3;const vx=sx-S.mx*w*.1;
        for(let i=-30;i<=30;i++){c.beginPath();c.moveTo(vx+i*w*.012,hz);c.lineTo(sx+i*w*.11,h);c.stroke()}
        const off=(t*.35*sp)%1;for(let i=0;i<14;i++){const z=(i+1-off),y=hz+(h-hz)*(1/z)*.9;if(y>h||y<hz)continue;c.globalAlpha=clamp((y-hz)/(h-hz)*2,0,1);c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}c.globalAlpha=1;
        c.fillStyle=css(P.c2,.4);c.fillRect(0,hz-1,w,2)}},
    /* Akışkan: Apple tarzı yumuşak renk lekeleri (düşük çözünürlükte çizilir, çok hafif) */
    akiskan:{op:.75,low:6,hold(S,x,y,k){S.hb={x,y,k}},click(S,x,y){(S.tb||(S.tb=[])).push({x,y,a:1,k:Math.floor(R()*4)});if(S.tb.length>6)S.tb.shift()},init(S){S.b=Array.from({length:6},(_,i)=>({p:R()*TAU,q:R()*TAU,fx:R()*.25+.12,fy:R()*.25+.1,r:R()*.25+.42,k:i%4}))},
      frame(S,dt,t){const c=S.c,{w,h}=S;c.clearRect(0,0,w,h);c.globalCompositeOperation=P.light?'multiply':'lighter';const T=t*S.sp,D=Math.max(w,h);
        for(const b of S.b){const x=w*(.5+.42*Math.sin(T*b.fx+b.p))+S.mx*w*.05,y=h*(.5+.42*Math.cos(T*b.fy+b.q))+S.my*h*.05,r=D*b.r,col=[P.acc,P.c2,P.c3,P.warm][b.k],g=c.createRadialGradient(x,y,0,x,y,r);
          g.addColorStop(0,css(col,P.light?.38:.3));g.addColorStop(1,css(col,0));c.fillStyle=g;c.fillRect(0,0,w,h)}
        if(S.hb){const b=S.hb,r=D*(.12+b.k*.3),g=c.createRadialGradient(b.x,b.y,0,b.x,b.y,r);g.addColorStop(0,css(P.acc,.55));g.addColorStop(1,css(P.acc,0));c.fillStyle=g;c.fillRect(0,0,w,h);if(!HD.on)S.hb=null}
        if(S.tb)S.tb=S.tb.filter(b=>{b.a-=dt*.35;if(b.a<=0)return false;const r=D*.28*(1.6-b.a*.6),g=c.createRadialGradient(b.x,b.y,0,b.x,b.y,r),col=[P.acc,P.c2,P.c3,P.warm][b.k];g.addColorStop(0,css(col,.6*b.a));g.addColorStop(1,css(col,0));c.fillStyle=g;c.fillRect(0,0,w,h);return true});c.globalCompositeOperation='source-over'}},
    /* Yağmur: eğik damlalar, yerde sıçrama, ara sıra uzakta şimşek */
    yagmur:{op:.9,hold(S,x,y,k){S.st=k;S.sx=x},click(S,x,y){S.fl=1;for(let i=0;i<6;i++)S.sp2.push({x:x+(R()-.5)*60,y:y+(R()-.5)*20,r:R()*8,a:.8})},init(S){S.d=Array.from({length:cnt(S,420,40)},()=>this.mk(S,true));S.sp2=[];S.fl=0;S.nf=8+R()*20},mk(S,any){return{x:R()*(S.w+200)-100,y:any?R()*S.h:-R()*60,l:R()*16+10,v:R()*500+700,z:R()*.7+.3}},
      frame(S,dt,t){const c=S.c,{w,h}=S;c.clearRect(0,0,w,h);const wind=(S.mon?(S.px/w-.5)*.9:.18)*S.sp;
        S.nf-=dt;if(S.nf<0){S.fl=1;S.nf=12+R()*25}if(S.fl>0){c.fillStyle=css(P.light?P.acc:mixc(P.acc,[255,255,255],.7),S.fl*.12);c.fillRect(0,0,w,h);S.fl-=dt*(S.fl>.5?1.2:3)}
        const ob=obs(S),storm=HD.on?(S.st||0):0;if(!HD.on)S.st=0;c.lineCap='round';
        for(const d of S.d){const v=d.v*d.z*S.sp*(S.thumb?.4:1)*(1+storm*.8),y0=d.y,wd=wind+(storm?(S.sx-d.x)/w*storm*1.4:0);d.y+=v*dt;d.x+=v*wd*dt;
          /* sohbet balonuna / panele çarpan damla: üst kenarında sıçrar (gerçek yağmur gibi), damlacıklar yana savrulur */
          if(d.z>.45){const o=hitTop(ob,d.x,y0,d.y);if(o){if(S.sp2.length<140){S.sp2.push({x:d.x,y:o.t-1,r:0,a:.55,e:1});if(R()<.5)S.sp2.push({x:d.x,y:o.t-1,vx:(R()-.5)*120,vy:-60-R()*90,dr:1,a:.8})}Object.assign(d,this.mk(S,false));continue}}
          if(d.y>h){if(R()<.3&&S.sp2.length<80)S.sp2.push({x:d.x,y:h-2-R()*6,r:0,a:.5});Object.assign(d,this.mk(S,false))}
          const L=d.l*d.z*(S.thumb?.4:1);c.strokeStyle=css(P.ink,.2+.45*d.z);c.lineWidth=d.z*1.5;c.beginPath();c.moveTo(d.x,d.y);c.lineTo(d.x-wind*L,d.y-L);c.stroke()}
        c.lineWidth=1;S.sp2=S.sp2.filter(s=>{if(s.dr){s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=520*dt;s.a-=dt*1.4;if(s.a<=0)return false;c.fillStyle=css(P.ink,s.a*.6);c.fillRect(s.x,s.y,1.6,1.6);return true}
          s.r+=dt*(s.e?26:40);s.a-=dt*1.6;if(s.a<=0)return false;c.strokeStyle=css(P.ink,s.a*.5);c.beginPath();c.ellipse(s.x,s.y,s.r,s.r*(s.e?.22:.3),0,s.e?Math.PI:0,TAU);c.stroke();return true})}},
    /* Sakura: dönerek düşen kiraz çiçeği yaprakları; fare rüzgâr gibi iter */
    sakura:{op:1,hold(S,x,y,k,dt){for(const p of S.p){const dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy)+1;if(d<320){const f=(1-d/320)*(60+k*260);p.kx=(p.kx||0)+(-dy/d*f-dx/d*f*.35)*dt*4;p.ky=(p.ky||0)+(dx/d*f-dy/d*f*.35)*dt*4;p.ld=0}}},click(S,x,y){for(const p of S.p){const dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy)+1;if(d<380){const f=(1-d/380)*520;p.kx=(p.kx||0)+dx/d*f;p.ky=(p.ky||0)+dy/d*f;p.va+=(R()-.5)*8}}},init(S){S.p=Array.from({length:cnt(S,46,8)},()=>this.mk(S,true))},mk(S,any){return{x:R()*S.w,y:any?R()*S.h:-20,s:(R()*6+6)*(S.thumb?.5:1),v:R()*30+28,a:R()*TAU,va:(R()-.5)*2,f:R()*TAU,vf:R()*2+1,sw:R()*TAU,c:R()}},
      frame(S,dt,t){const c=S.c,{w,h}=S;c.clearRect(0,0,w,h);const pink=mixc([255,183,197],P.acc,.18),pink2=mixc([255,214,224],P.c2,.15);
        for(const p of S.p){if(p.kx||p.ky){p.x+=p.kx*dt;p.y+=p.ky*dt;const k=Math.pow(.12,dt);p.kx*=k;p.ky*=k;p.va*=Math.pow(.5,dt);if(Math.abs(p.kx)+Math.abs(p.ky)<2)p.kx=p.ky=0}p.sw+=dt*.9;
          /* balonun üstüne konan yaprak bir süre durur, sonra kenardan kayıp düşer */
          if(p.ld){p.ld-=dt;const o=p.lo;p.x+=p.sd*dt*(p.ld<1?40:6);if(!o||p.ld<=0||p.x<o.l-4||p.x>o.r+4){p.ld=0;p.lo=null}else{p.y=o.t-p.s*.4;p.f=1.57}}
          else{const y0=p.y;p.y+=p.v*dt*S.sp;p.x+=(Math.sin(p.sw)*22+18)*dt*S.sp;p.a+=p.va*dt*S.sp;p.f+=p.vf*dt*S.sp;const o=hitTop(obs(S),p.x,y0,p.y);if(o&&!p.kx&&R()<.7){p.ld=2+R()*4;p.lo=o;p.sd=R()<.5?-1:1;p.y=o.t-p.s*.4}}
          if(S.mon){const dx=p.x-S.px,dy=p.y-S.py,d=Math.hypot(dx,dy);if(d<140&&d>1){p.x+=dx/d*90*dt;p.y+=dy/d*50*dt;p.va+=dt*2}}
          if(p.y>h+20||p.x>w+30)Object.assign(p,this.mk(S,false),{x:R()*w*1.1-w*.2});
          c.save();c.translate(p.x,p.y);c.rotate(p.a);c.scale(1,Math.max(.15,Math.abs(Math.cos(p.f))));const s=p.s;
          c.fillStyle=css(p.c<.5?pink:pink2,.9);c.beginPath();c.moveTo(0,-s);c.bezierCurveTo(s*.9,-s*.9,s*.8,s*.5,0,s);c.bezierCurveTo(-s*.8,s*.5,-s*.9,-s*.9,0,-s);c.fill();
          c.fillStyle=css([255,255,255],.35);c.beginPath();c.ellipse(-s*.15,-s*.2,s*.18,s*.45,.3,0,TAU);c.fill();c.restore()}}},
    /* Rüzgâr akımı: binlerce zerre görünmez bir akım alanını izler, ipeksi izler bırakır */
    akim:{op:.9,hold(S,x,y,k){S.ho={x,y,k}},click(S,x,y){for(let i=0;i<Math.min(260,S.q.length);i++){const p=S.q[Math.floor(R()*S.q.length)];p.x=x+(R()-.5)*30;p.y=y+(R()-.5)*30;p.l=R()*3+2}},init(S){S.q=Array.from({length:cnt(S,1100,120)},()=>this.mk(S));S.c.clearRect(0,0,S.w,S.h)},mk(S){return{x:R()*S.w,y:R()*S.h,l:R()*4+2,k:R()}},
      frame(S,dt,t){const c=S.c,{w,h}=S;c.globalCompositeOperation='destination-out';c.fillStyle=`rgba(0,0,0,${S.thumb?.12:.05})`;c.fillRect(0,0,w,h);c.globalCompositeOperation=P.light?'source-over':'lighter';
        const sc=S.thumb?.012:.0022,sp=(S.thumb?28:70)*S.sp;c.lineWidth=S.thumb?.7:1.1;
        const ob=obs(S),ho=HD.on?S.ho:null;if(!HD.on)S.ho=null;
        for(const p of S.q){let a=noise(p.x*sc,p.y*sc+t*.04)*TAU*1.6+(S.mon?Math.atan2(S.py-p.y,S.px-p.x)*.08:0);
          if(ho){const dx=ho.x-p.x,dy=ho.y-p.y,d=Math.hypot(dx,dy);if(d<360)a=lerp(a,Math.atan2(dy,dx)+1.25,clamp((1-d/360)*(.4+ho.k),0,1))}
          let nx=p.x+Math.cos(a)*sp*dt,ny=p.y+Math.sin(a)*sp*dt;if(ob&&inside(ob,nx,ny)){p.l=-1}
          const col=p.k<.45?P.acc:p.k<.75?P.c2:P.c3;c.strokeStyle=css(col,.55);c.beginPath();c.moveTo(p.x,p.y);c.lineTo(nx,ny);c.stroke();p.x=nx;p.y=ny;p.l-=dt;
          if(p.l<0||p.x<0||p.x>w||p.y<0||p.y>h)Object.assign(p,this.mk(S))}c.globalCompositeOperation='source-over'}},
    /* Bokeh: odak dışı yumuşak ışıklar, derinliğe göre fareyle kayar */
    bokeh:{op:.95,hold(S,x,y,k,dt){for(const b of S.b){b.x+=(x/S.w-b.x)*dt*(.2+k)*b.z;b.y+=(y/S.h-b.y)*dt*(.2+k)*b.z}},click(S,x,y){for(let i=0;i<4;i++)S.b.push({x:x/S.w+(R()-.5)*.08,y:y/S.h+(R()-.5)*.08,z:R(),r:R()*50+20,p:R()*TAU,v:R()*.03+.01,k:Math.floor(R()*4)});if(S.b.length>80)S.b.splice(0,S.b.length-80)},init(S){S.b=Array.from({length:cnt(S,34,8)},()=>({x:R(),y:R(),z:R(),r:R()*60+20,p:R()*TAU,v:R()*.02+.006,k:Math.floor(R()*4)}))},
      frame(S,dt,t){const c=S.c,{w,h}=S;c.clearRect(0,0,w,h);c.globalCompositeOperation=P.light?'source-over':'lighter';
        for(const b of S.b.sort((a,b)=>a.z-b.z)){b.y-=b.v*dt*S.sp;if(b.y<-.15){b.y=1.15;b.x=R()}const r=b.r*(.5+b.z)*(S.thumb?.35:1),x=b.x*w-S.mx*w*.06*b.z,y=b.y*h-S.my*h*.06*b.z+Math.sin(t*.4+b.p)*10,col=[P.acc,P.c2,P.c3,P.warm][b.k];
          const g=c.createRadialGradient(x,y,r*.55,x,y,r);g.addColorStop(0,css(col,.16+.12*b.z));g.addColorStop(.85,css(col,.24+.12*b.z));g.addColorStop(1,css(col,0));c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
        c.globalCompositeOperation='source-over'}},
    /* İpek dalgalar: ortada kabaran, iç içe geçen parlak şeritler (Siri dalgası gibi); fare yüksekliği genliği değiştirir */
    ipek:{op:.95,click(S,x,y,k=0){S.am=Math.min(3,(S.am||0)+1.4+k)},hold(S,x,y,k){S.am=Math.max(S.am||0,.3+k*2)},init(S){S.wv=Array.from({length:4},(_,i)=>({f:R()*1.5+1.2,p:R()*TAU,s:R()*.6+.5,k:i}))},
      frame(S,dt,t){const c=S.c,{w,h}=S,cy=h*.55,A=h*.2*(1+(S.am=(S.am||0)*Math.pow(.3,dt)))*(S.mon?.6+(1-S.py/h)*.8:1),T=t*S.sp,lines=S.thumb?6:Math.round(10*clamp(S.dn,.4,1.8));c.clearRect(0,0,w,h);c.globalCompositeOperation=P.light?'source-over':'lighter';c.lineWidth=S.thumb?.6:1.1;
        for(const v of S.wv){const col=[P.acc,P.c2,P.c3,P.warm][v.k];for(let j=0;j<lines;j++){const o=j/lines;c.strokeStyle=css(col,.06+.3*(1-Math.abs(o-.5)*2));c.beginPath();
          for(let x=0;x<=w;x+=S.thumb?4:8){const u=x/w,env=Math.pow(Math.sin(Math.PI*u),2),y=cy+Math.sin(u*TAU*v.f+T*v.s+v.p+o*.9)*A*env*(.6+.4*Math.sin(T*.3+v.p))+(o-.5)*30*env;x?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}}
        c.globalCompositeOperation='source-over'}}
  };
  /* tıklama: halka + kıvılcımlar (her sahnede) + sahnenin kendi tepkisi SC[ad].click */
  function fxDraw(S,dt){if(!S.fx?.length)return;const c=S.c;c.save();c.globalCompositeOperation=P.light?'source-over':'lighter';
    S.fx=S.fx.filter(f=>{f.t+=dt;if(f.t>f.T)return false;if(f.t<0)return true;const k=f.t/f.T;
      if(f.ring){const r=f.R*(1-Math.pow(1-k,3));c.strokeStyle=css(f.c,(1-k)*.8);c.lineWidth=2.5*(1-k)+.5;c.beginPath();c.arc(f.x,f.y,r,0,TAU);c.stroke()}
      else{f.x+=f.vx*dt;f.y+=f.vy*dt;if(!f.g){f.vx*=Math.pow(.2,dt);f.vy*=Math.pow(.2,dt);f.vy+=30*dt}const r=f.s*(1-k)+.5;c.globalAlpha=1-k;c.drawImage(glow(f.c,.3),f.x-r*3,f.y-r*3,r*6,r*6);c.globalAlpha=1}
      return true});c.restore()}
  /* k = basılı tutma gücü 0..1 (kısa dokunuş 0): halka büyür, kıvılcım artar, sahnenin kendi tepkisi güçlenir */
  function burst(cx,cy,k=0){if(still())return;for(const S of H){if(S.thumb||!S.rect)continue;const x=cx-S.rect.left,y=cy-S.rect.top;if(x<0||y<0||x>S.w||y>S.h)continue;
    const m=Math.min(S.w,S.h);S.fx=S.fx||[];S.fx.push({ring:1,x,y,R:m*(.22+k*.5),t:0,T:.9+k*.5,c:P.acc},{ring:1,x,y,R:m*(.12+k*.3),t:-.08,T:.8+k*.4,c:P.c2});if(k>.4)S.fx.push({ring:1,x,y,R:m*(.4+k*.6),t:-.16,T:1.4,c:P.c3});
    const n=16+Math.round(k*70);for(let i=0;i<n;i++){const a=R()*TAU,v=(120+R()*260)*(1+k*1.4);S.fx.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,s:(2+R()*3)*(1+k*.5),t:0,T:.7+R()*.5+k*.4,c:[P.acc,P.c2,P.c3,P.warm][i%4]})}
    if(S.fx.length>260)S.fx.splice(0,S.fx.length-260);try{SC[S.n].click?.(S,x,y,k)}catch(e){console.warn('lookfx',e)}}kick()}
  function hold(x,y){if(still())return;HD.on=1;HD.x=x;HD.y=y;HD.t0=performance.now();HD.em=0;kick()}
  function holdMove(x,y){if(HD.on){HD.x=x;HD.y=y}}
  function release(cancel){if(!HD.on)return 0;const k=hk(),ms=performance.now()-HD.t0;HD.on=0;if(!cancel)burst(HD.x,HD.y,ms<220?0:k);return k}
  /* basılıyken: imlecin altında dolan enerji küresi + içe doğru çekilen kıvılcımlar (kara delik gibi) + sahnenin kendi “tutma” tepkisi */
  function holdDraw(S,dt){if(!HD.on||S.thumb||!S.rect)return;const x=HD.x-S.rect.left,y=HD.y-S.rect.top,k=hk(),c=S.c,m=Math.min(S.w,S.h);try{SC[S.n].hold?.(S,x,y,k,dt)}catch{}
    HD.em+=dt*(30+k*90);S.fx=S.fx||[];while(HD.em>1){HD.em--;const a=R()*TAU,d=m*(.12+k*.12)*(.7+R()*.6);S.fx.push({x:x+Math.cos(a)*d,y:y+Math.sin(a)*d,vx:-Math.cos(a)*d*2.2+Math.sin(a)*60,vy:-Math.sin(a)*d*2.2-Math.cos(a)*60,s:1.5+R()*2,t:0,T:.45,c:[P.acc,P.c2,P.c3,P.warm][Math.floor(R()*4)],g:1})}
    c.save();c.globalCompositeOperation=P.light?'source-over':'lighter';const t=performance.now()/1000,r=10+k*m*.06+Math.sin(t*9)*2*(.3+k);
    c.globalAlpha=.55+k*.45;c.drawImage(glow(P.acc,.35),x-r*3,y-r*3,r*6,r*6);c.globalAlpha=1;
    c.strokeStyle=css(P.ink,.25);c.lineWidth=2;c.beginPath();c.arc(x,y,r*1.9,0,TAU);c.stroke();
    c.strokeStyle=css(mixc(P.acc,[255,255,255],.3),.95);c.lineWidth=2.5;c.beginPath();c.arc(x,y,r*1.9,-Math.PI/2,-Math.PI/2+TAU*k);c.stroke();
    if(k>=1){c.strokeStyle=css(P.c2,.5+.5*Math.sin(t*14));c.beginPath();c.arc(x,y,r*2.4,0,TAU);c.stroke()}c.restore()}
  /* ── döngü ── */
  const H=new Set();let raf=0,last=0;
  function size(S){const r=S.cv.getBoundingClientRect(),low=SC[S.n].low||1,dpr=S.thumb?Math.min(2,devicePixelRatio||1):Math.min(1.5,devicePixelRatio||1)/low;
    const w=Math.max(1,Math.round(r.width)),h=Math.max(1,Math.round(r.height));if(w===S.w&&h===S.h&&S.dpr===dpr)return false;S.w=w;S.h=h;S.dpr=dpr;S.cv.width=Math.max(1,Math.round(w*dpr));S.cv.height=Math.max(1,Math.round(h*dpr));S.c.setTransform(dpr,0,0,dpr,0,0);S.rect=r;return true}
  function tick(now){raf=0;const dt=Math.min(.05,(now-(last||now))/1000);last=now;const t=now/1000,st=still();
    for(const S of H){if(!S.cv.isConnected){H.delete(S);continue}if(S.thumb&&now-S.lt<33)continue;const sdt=S.thumb?Math.min(.06,(now-(S.lt||now))/1000):dt;S.lt=now;
      if(size(S)||S.pv!==PV||!S.ok){S.pv=PV;try{SC[S.n].init(S)}catch(e){console.warn('lookfx',e)}S.ok=1}
      const r=S.cv.getBoundingClientRect();S.rect=r;const on=!S.thumb&&S.mx_on&&M.t&&now-M.t<8000;S.mon=on;S.px=on?M.x-r.left:S.w/2;S.py=on?M.y-r.top:S.h/2;
      const tx=on?(M.x/innerWidth-.5):0,ty=on?(M.y/innerHeight-.5):0;S.mx+=(tx-S.mx)*Math.min(1,dt*2);S.my+=(ty-S.my)*Math.min(1,dt*2);
      try{if(st){for(let i=0;i<90;i++)SC[S.n].frame(S,1/30,9+i/30);S.done=1}else{SC[S.n].frame(S,sdt,t);try{holdDraw(S,sdt);fxDraw(S,sdt)}catch{S.fx=[]}}}catch(e){console.warn('lookfx',e);H.delete(S)}}
    if(st){for(const S of H)if(S.done)H.delete(S)}
    if(H.size&&!document.hidden)raf=requestAnimationFrame(tick)}
  const kick=()=>{if(!raf&&H.size&&!document.hidden){last=0;raf=requestAnimationFrame(tick)}};
  document.addEventListener('visibilitychange',kick);
  function mount(cv,n,o={}){if(!SC[n]||!cv)return{stop(){},set(){}};for(const S of H)if(S.cv===cv)H.delete(S);
    const S={cv,c:cv.getContext('2d'),n,sp:o.sp??1,dn:o.dn??1,mx_on:o.mx!==false,thumb:!!o.thumb,mx:0,my:0,w:0,h:0,ok:0,lt:0};H.add(S);kick();
    return{stop(){H.delete(S)},set(x){if('sp'in x)S.sp=x.sp;if('dn'in x&&x.dn!==S.dn){S.dn=x.dn;S.ok=0}if('mx'in x)S.mx_on=x.mx!==false;kick()}}}
  addEventListener('resize',kick);
  /* look.js verir: engeller (ekran koordinatlı dikdörtgenler) ve odak (arayüzün kapatmadığı en geniş boş alanın merkezi, 0..1) */
  function setObs(a){OB=Array.isArray(a)?a:[]}
  function focus(f){if(!f){FOC.set=0;return}FOC.x=clamp(f.x,.15,.85);FOC.y=clamp(f.y,.2,.92);FOC.r=clamp(f.r,.28,.75);FOC.set=1}
  return{mount,burst,hold,holdMove,release,holding:()=>!!HD.on,obs:setObs,focus,pal,has:n=>!!SC[n],op:n=>SC[n]?.op??1,kick}})();
window.LookFX=LookFX;
