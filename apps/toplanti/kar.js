/* ❄️ Yazma kutusunda biriken kar (2026-12-25, kullanıcı: “kar modundaki karları Claude'un karlarına benzet”).
   Yalnız arka plan “Kar” iken: yazma hapının üst kenarında yavaşça kar birikir, üstünde iki minik kardan adam durur. Parmakla/fareyle yandan süpür → kar savrulur, bir süre sonra yeniden birikir.
   Hafif: tuval sadece hapın üstü kadar (≈80 px), birikirken saniyede 2 kez, süpürürken 1 sn'lik kısa animasyonda çizilir; dolunca hiç iş yok. Dokunmaları almaz (pointer-events:none).
   look.js `karY` yükler ve açıp kapatır (`Kar.ac`), chat.js sohbeti kurunca `Kar.bak()` çağırır. Düşen taneler: lookfx.js / telgl.js `kar`. */
window.Kar=(()=>{
  const AD=3,UST=58,ALT=14,H=document.documentElement; /* sütun eni; hapın üstünde / içinde kalan tuval payı */
  let on=false,f=null,cv=null,c=null,ro=null,K=null,Y=[],HD=[],tk=0,raf=0,Z=[],son=0,px=null;
  const hiz=()=>H.dataset.motion==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G=[{x:0,s:1,b:1,w:0},{x:16,s:.74,b:1,w:0}]; /* kardan adamlar: b boy (0–1), w yeniden yapılmadan önce bekleme */
  /* hap: telefonda .ch-f::before, bilgisayarda yazı kutusu */
  function hap(){const r=f.getBoundingClientRect(),s=getComputedStyle(f,'::before'),n=v=>parseFloat(v)||0;if(!r.width)return null;
    if(s.content!=='none'&&s.position==='absolute')return{l:n(s.left),t:n(s.top),w:r.width-n(s.left)-n(s.right),r:n(s.borderTopLeftRadius)};
    const t=f.querySelector('textarea');if(!t)return null;const q=t.getBoundingClientRect(),z=r.width/f.offsetWidth||1;return q.width?{l:(q.left-r.left)/z,t:(q.top-r.top)/z,w:q.width/z,r:n(getComputedStyle(t).borderTopLeftRadius)}:null}
  /* kenar yuvarlağı: x'te hapın üst çizgisi ne kadar aşağıda */
  const eg=x=>{const r=Math.min(K.r,K.h/1),d=Math.min(x,K.w-x);return d>=r?0:r-Math.sqrt(Math.max(0,r*r-(r-d)*(r-d)))};
  const kn=x=>{const d=Math.min(x,K.w-x)-K.d0;return d<=0?0:Math.min(1,Math.sqrt(d/30))};
  const yuk=x=>{const i=Math.max(0,Math.min(Y.length-1,x/AD)),a=Math.floor(i),b=Math.min(Y.length-1,a+1);return(Y[a]+(Y[b]-Y[a])*(i-a))*kn(x)};
  function yer(){if(!on||!f?.isConnected)return;const h=hap();if(!h||h.w<80){if(cv)cv.hidden=true;return}cv.hidden=false;h.h=24;const r=Math.min(h.r,24);h.r=r;h.d0=Math.max(0,r-Math.sqrt(Math.max(0,r*r-(r-7)*(r-7))));
    const n=Math.ceil(h.w/AD)+1,D=Math.min(3,devicePixelRatio||1);if(K&&K.w===h.w&&K.t===h.t&&K.l===h.l&&K.D===D&&K.r===h.r&&cv.width)return;K=h;K.D=D;
    cv.style.cssText=`left:${h.l}px;top:${h.t-UST}px;width:${h.w}px;height:${UST+ALT}px`;cv.width=Math.round(h.w*D);cv.height=(UST+ALT)*D;
    if(HD.length!==n){const p=Math.random()*9;HD=Array.from({length:n},(_,i)=>{const x=i*AD;return 5.6+1.7*Math.sin(x*.021+p)+1.1*Math.sin(x*.057+p*2)+.5*Math.sin(x*.13+p*3)});Y=HD.map(v=>v*(hiz()?1:.55))}
    G[0].x=h.d0+Math.min(74,h.w*.17);G[1].x=G[0].x+15;ciz();kur()}
  function adam(g){if(g.b<.05)return;const x=g.x,y=UST+eg(x)-yuk(x)+1.5,s=g.s*g.b,A=getComputedStyle(H).getPropertyValue('--acc').trim()||'#7AA2FF',L=H.classList.contains('lk-light');c.save();c.translate(x,y);c.scale(s,s);
    const top=(cy,r)=>{const q=c.createRadialGradient(-r*.3,cy-r*.4,r*.2,0,cy,r);q.addColorStop(0,'#fff');q.addColorStop(1,L?'#C9D7EC':'#C6D3EA');c.fillStyle=q;c.beginPath();c.arc(0,cy,r,0,7);c.fill()};
    c.strokeStyle=L?'#7A6452':'#A58B75';c.lineWidth=.9;c.lineCap='round';c.beginPath();c.moveTo(-5,-7);c.lineTo(-9.5,-10.5);c.moveTo(5,-7);c.lineTo(9.5,-10);c.stroke();
    top(-5.5,6.3);top(-14.2,4.5);c.strokeStyle=A;c.lineWidth=2;c.beginPath();c.moveTo(-3.4,-10.6);c.quadraticCurveTo(0,-9.2,3.4,-10.6);c.moveTo(2.2,-10.2);c.lineTo(3,-6.8);c.stroke();
    c.fillStyle='#232A38';for(const[a,b,r]of[[-1.6,-15.2,.75],[1.6,-15.2,.75],[0,-6.6,.6],[0,-4,.6]]){c.beginPath();c.arc(a,b,r,0,7);c.fill()}c.fillStyle='#F0893A';c.beginPath();c.moveTo(-.3,-14.3);c.lineTo(3.4,-13.5);c.lineTo(-.3,-12.9);c.fill();c.restore()}
  function ciz(){if(!K)return;c.setTransform(K.D,0,0,K.D,0,0);c.clearRect(0,0,K.w,UST+ALT);const L=H.classList.contains('lk-light'),a=K.d0,b=K.w-K.d0;
    c.beginPath();c.moveTo(a,UST+eg(a)+1);for(let x=a;x<=b;x+=AD)c.lineTo(x,UST+eg(x)-yuk(x));c.lineTo(b,UST+eg(b)+1);for(let x=b;x>=a;x-=AD)c.lineTo(x,UST+eg(x)+(yuk(x)>.4?1.6:0));c.closePath();
    const g=c.createLinearGradient(0,UST-9,0,UST+3);g.addColorStop(0,'#fff');g.addColorStop(1,L?'#D3DFF1':'#CBD7EC');c.fillStyle=g;c.fill();if(L){c.strokeStyle='rgba(96,124,170,.5)';c.lineWidth=.8;c.stroke()}
    G.forEach(adam);c.fillStyle=L?'#B9CAE6':'#EEF3FF';for(const p of Z){c.globalAlpha=Math.max(0,1-p.t/.9);c.beginPath();c.arc(p.x,p.y,p.r,0,7);c.fill()}c.globalAlpha=1}
  /* birikme: dolana dek saniyede iki adım */
  function adim(){tk=0;if(!on||!f?.isConnected)return;if(document.hidden||cv.hidden){kur(2000);return}let d=0;
    for(let i=0;i<Y.length;i++){const e=HD[i]-Y[i];if(e>.12){Y[i]+=Math.min(e,.03+e*.035)*(.4+Math.random()*1.2);d=1}}
    for(const q of G)if(q.b<1){d=1;if(q.w>0)q.w-=.5;else q.b=Math.min(1,q.b+.06)}if(!d)return;if(!raf)ciz();kur()}
  const kur=(ms=500)=>{if(!tk)tk=setTimeout(adim,ms)};
  function savur(t){raf=0;const dt=Math.min(.04,(t-son)/1000||.016);son=t;Z=Z.filter(p=>{p.t+=dt;p.vy+=460*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;return p.t<.9&&p.y<UST+ALT});ciz();if(Z.length)raf=requestAnimationFrame(savur)}
  function kop(x,y,vx,n,r){if(hiz())return;for(let i=0;i<n&&Z.length<140;i++)Z.push({x:x+(Math.random()-.5)*14,y:y-Math.random()*5,vx:vx*(.35+Math.random()*.8)+(Math.random()-.5)*70,vy:-50-Math.random()*130,r:.7+Math.random()*r,t:Math.random()*.2})}
  /* süpür: a→b arası kar kalkar, hızın yönüne savrulur */
  function supur(a,b,vx){let n=0;const l=Math.min(a,b)-8,s=Math.max(a,b)+8;for(let i=Math.max(0,Math.floor(l/AD));i<=Math.min(Y.length-1,s/AD);i++){n+=Y[i];Y[i]*=.08}if(n>3)kop((a+b)/2,UST-2,vx,Math.min(26,n/3|0),1.9);
    for(const g of G)if(g.b>.3&&g.x>l&&g.x<s){g.b=0;g.w=14;kop(g.x,UST-12,vx,16,2.6);n=9}if(n<=3)return;if(!raf){son=performance.now();raf=requestAnimationFrame(savur)}kur()}
  let R=null,Rt=0;
  function hrk(e){if(!on||!K||!cv||cv.hidden||!f.isConnected){px=null;return}const t=e.touches?.[0]||e,n=performance.now();if(n-Rt>400){R=cv.getBoundingClientRect();Rt=n}
    const y=t.clientY-R.top-UST,x=t.clientX-R.left;if(y<-26||y>10||x<-20||x>K.w+20){px=null;return}const o=px;px={x,y,n};if(!o||n-o.n>300)return;const dx=x-o.x;if(Math.abs(dx)<1||Math.abs(dx)<Math.abs(y-o.y))return;supur(o.x,x,Math.max(-420,Math.min(420,dx/Math.max(8,n-o.n)*420)))}
  document.addEventListener('mousemove',hrk,{passive:true});document.addEventListener('touchmove',hrk,{passive:true});document.addEventListener('touchstart',e=>{px=null;hrk(e)},{passive:true});
  function sil(){ro?.disconnect();ro=null;clearTimeout(tk);tk=0;cancelAnimationFrame(raf);raf=0;Z=[];cv?.remove();cv=c=f=K=null}
  function bak(){if(!on)return;const n=document.querySelector('.pane .ch-host .ch-f');if(!n){if(f)sil();return}if(n!==f||!cv?.isConnected){sil();f=n;cv=document.createElement('canvas');cv.className='kr';cv.setAttribute('aria-hidden','true');c=cv.getContext('2d');f.append(cv);ro=new ResizeObserver(yer);ro.observe(f);const t=f.querySelector('textarea');if(t)ro.observe(t)}K=null;yer()}
  return{ac(v){if(v===on){if(v)bak();return}on=v;if(v)bak();else sil()},bak,_y:()=>Y,_g:G}})();
