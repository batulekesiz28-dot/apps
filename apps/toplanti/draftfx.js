/* Toplantı · yazarken silinen harfler + silinen mesajın üstündekilerin düşüşü (2026-12-22).
   Kullanıcı: “taslakta sildiğimiz harfler temaya uygun yok olsun — galaksideysek galaksi yutsun; ayrılsın sohbetten” ve
   “bir mesaj silinince üstündekiler anında inmesin, meteormuş gibi hava etrafından geçsin ve insin yere”.
   DraftFX : yazma kutusunda (.ch-f textarea) silinen her harf kendi yerinden kopar, seçili arka plana göre yok olur (KIND). Metnin kendisine dokunmaz:
             beforeinput'ta eski metin saklanır, input'ta fark alınır, harflerin yeri görünmez bir ayna kutuda ölçülür. Kendiliğinden temizleme (gönder) sayılmaz.
   Fall.run: silinen satırlar kalkar, üstündekiler yerçekimiyle hızlanarak düşer; önünde ısınan hava, iki yanında rüzgâr çizgileri, yere değince toz.
   Tek sabit tuval; sadece iş varken çizer. Hareket azaltılmışsa hiçbiri çalışmaz. */
const DraftFX=(()=>{
  const D=document,root=D.documentElement,RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||root.dataset.motion==='off',R=Math.random,TAU=Math.PI*2,cl=(x,a,b)=>Math.max(a,Math.min(b,x));
  /* arka plan → yok oluş türü. Listede olmayan sahne: uzaydaysa odağa çekilir, değilse toz */
  const KIND={yut:'galaksi sarmal karadelik kuasar kume carpisma yorunge nebula warp kristal ag kayan yildiz',yagmur:'yagmur camda',yan:'ates lav',ruzgar:'sakura sonbahar bulut akim ipek kuzey aurora zen',balon:'okyanus koi denizanasi kabarcik dalga akis akiskan',kar:'kar',kod:'matrix',patla:'havai retro sehir',isik:'bocek bokeh pusula halka kure izgara'};
  const KM={};for(const k in KIND)KIND[k].split(' ').forEach(n=>KM[n]=k);
  const scene=()=>{const l=D.getElementById('lkbg');if(!l||!l.getClientRects().length)return'';const m=/\ba-([a-z0-9]+)/.exec(l.className);if(!m)return'';return m[1]==='fx'?window.LookFX?.info?.()?.n||'':m[1]};
  const kind=()=>KM[scene()]||(root.dataset.lkUi==='terminal'?'kod':'toz');
  /* ── ortak tuval ── */
  let cv=null,c=null,raf=0,last=0;const P=[],JOBS=new Set();
  function canvas(){if(!cv?.isConnected){cv=D.createElement('canvas');cv.className='dfx-c';cv.setAttribute('aria-hidden','true');D.body.append(cv);c=cv.getContext('2d')}const d=Math.min(1.5,devicePixelRatio||1),w=innerWidth,h=innerHeight;if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}c.setTransform(d,0,0,d,0,0)}
  function tick(now){raf=0;const dt=Math.min(.04,(now-(last||now))/1000);last=now;canvas();c.clearRect(0,0,innerWidth,innerHeight);
    for(const j of JOBS)if(j(dt,now)===false)JOBS.delete(j);
    for(let i=P.length-1;i>=0;i--){const p=P[i];p.t+=dt;if(p.t<0)continue;if(p.t>=p.T||p.f(p,dt,p.t/p.T)===false)P.splice(i,1)}c.globalAlpha=1;
    if(P.length||JOBS.size)raf=requestAnimationFrame(tick);else{last=0;cv.remove();cv=null}}
  const go=()=>{if(!raf)raf=requestAnimationFrame(tick)};
  const col=n=>getComputedStyle(root).getPropertyValue(n).trim();
  const glyph=(p,x,y,s,r,a,cl2,sx=1,sy=1)=>{c.save();c.translate(x,y);c.rotate(r);c.scale(s*sx,s*sy);c.globalAlpha=cl(a,0,1);c.fillStyle=cl2||p.c;c.font=p.fn;c.textAlign='center';c.textBaseline='middle';c.fillText(p.ch,0,0);c.restore()};
  const dot=(x,y,r,a,cc)=>{c.globalAlpha=cl(a,0,1);c.fillStyle=cc;c.beginPath();c.arc(x,y,Math.max(.1,r),0,TAU);c.fill()};
  const mote=(x,y,vx,vy,T,r,cc,g=0)=>{if(P.length<420)P.push({t:0,T,f(p,dt,k){x+=vx*dt;y+=vy*dt;vy+=g*dt;vx*=Math.pow(.4,dt);dot(x,y,r*(1-k*.6),1-k,cc)}})};
  /* ── harf yok oluşları: p{ch,x,y,fn,c,s} ── */
  const FX={
    /* galaksi / kara delik: harf kopar, sarmal çizerek merkeze çekilir, uzar, yutulunca küçük parıltı */
    yut(p,o,i){const x0=p.x,y0=p.y,dx=x0-o.x,dy=y0-o.y,d0=Math.hypot(dx,dy),a0=Math.atan2(dy,dx),sp=(R()*.5+1.1)*(o.dir||1);p.T=.95+Math.min(.5,d0/1600)+R()*.15;let tx=x0,ty=y0;
      p.f=(q,dt,k)=>{if(k<.14){const u=k/.14;glyph(q,x0,y0-6*u,1+.18*u,0,1);return}const u=(k-.14)/.86,ee=cl(u*u*u*.75+u*u*.25,0,1),d=d0*(1-ee),a=a0+sp*ee*2.2,X=o.x+Math.cos(a)*d,Y=o.y+Math.sin(a)*d-6*(1-u),v=Math.hypot(X-tx,Y-ty)/Math.max(dt,.001);
        glyph(q,X,Y,1.18*(1-ee*.92),Math.atan2(Y-ty,X-tx),1-ee*.35,ee>.45?o.c:q.c,1+Math.min(1.6,v/900),1-Math.min(.45,v/3200));if(R()<.5)mote(X,Y,0,0,.35,1.3*(1-ee*.6),o.c);tx=X;ty=Y;
        if(u>.97&&!q.z){q.z=1;for(let j=0;j<5;j++){const b=R()*TAU;mote(o.x,o.y,Math.cos(b)*60,Math.sin(b)*60,.4,1.5,o.c)}}}},
    /* yağmur / cam: harf erir, damlaya dönüşüp süzülür */
    yagmur(p,o){const x0=p.x,y0=p.y;p.T=1.05+R()*.4;let y=y0,v=0,ph=R()*TAU;p.f=(q,dt,k)=>{const m=cl(k/.32,0,1);v+=(k>.22?620:40)*dt;y+=v*dt;const X=x0+Math.sin(ph+k*9)*2.2*m;if(m<1)glyph(q,X,y,1,0,1-m,null,1-m*.35,1+m*.7);if(m>.35){const r=q.s*.14*(m);c.globalAlpha=(1-k)*.9;c.fillStyle=o.c;c.beginPath();c.moveTo(X,y-r*(2.4+v/260));c.quadraticCurveTo(X+r,y-r*.2,X+r,y+r*.3);c.arc(X,y+r*.3,r,0,Math.PI);c.quadraticCurveTo(X-r,y-r*.2,X,y-r*(2.4+v/260));c.fill()}
        if(y>innerHeight-4){for(let j=0;j<4;j++)mote(X,innerHeight-4,(R()-.5)*110,-40-R()*70,.4,1.3,o.c,320);return false}}},
    /* ateş: alttan tutuşur, kıvılcım olur */
    yan(p){const x0=p.x,y0=p.y;p.T=.8+R()*.3;p.f=(q,dt,k)=>{const y=y0-34*k*k;glyph(q,x0+Math.sin(k*14+q.s)*1.5,y,1-k*.4,0,1-k*1.1,k<.18?q.c:k<.5?'#ffb13d':'#ff5a24');if(R()<.7)mote(x0+(R()-.5)*q.s*.7,y+(R()-.3)*6,(R()-.5)*34,-50-R()*80,.55,1.5,R()<.5?'#ffcf5a':'#ff6a2b')}},
    /* sakura, bulut, ipek: rüzgâr alıp götürür */
    ruzgar(p){const x0=p.x,y0=p.y,v=150+R()*130,ph=R()*TAU,sg=R()<.5?-1:1;p.T=1.15+R()*.4;p.f=(q,dt,k)=>{glyph(q,x0+v*k*k*1.7+v*.3*k,y0-60*k-Math.sin(ph+k*7)*12*k,1-k*.45,sg*k*4.5,1-k*k,null,Math.cos(k*8+ph)*.5+.6,1)}},
    /* su altı: baloncuğun içinde yükselir, patlar */
    balon(p,o){const x0=p.x,y0=p.y,ph=R()*TAU;p.T=1.2+R()*.5;p.f=(q,dt,k)=>{const y=y0-130*k*(.5+k*.5),x=x0+Math.sin(ph+k*8)*7*k,r=q.s*.62*Math.min(1,k*5);if(k>.93){if(!q.z){q.z=1;for(let j=0;j<7;j++){const b=j/7*TAU;mote(x,y,Math.cos(b)*70,Math.sin(b)*70,.32,1.3,o.c)}}return}glyph(q,x,y,1-k*.35,Math.sin(ph+k*5)*.25,1-k*.5);c.globalAlpha=.75*(1-k*.3);c.strokeStyle=o.c;c.lineWidth=1.2;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();dot(x-r*.35,y-r*.4,r*.14,.8,'#fff')}},
    /* kar: donar, kristal toz olup iner */
    kar(p){const x0=p.x,y0=p.y;p.T=.9+R()*.3;p.f=(q,dt,k)=>{if(k<.35)glyph(q,x0+(k>.2?(R()-.5)*1.6:0),y0,1,0,1,k>.12?'#cfeaff':q.c);else{if(!q.z){q.z=1;for(let j=0;j<16;j++)mote(x0+(R()-.5)*q.s*.7,y0+(R()-.5)*q.s*.8,(R()-.5)*46,-10+R()*30,.8+R()*.4,1.5,'#e2f3ff',50)}return false}}},
    /* matrix / terminal: rastgele işarete bozulup akar */
    kod(p){const x0=p.x,y0=p.y,S='01<>/#$%アカサタナ';p.T=.75+R()*.3;let n=0,g=p.ch;p.f=(q,dt,k)=>{n+=dt;if(n>.055){n=0;g=S[R()*S.length|0]}const b=q.ch;q.ch=g;for(let j=0;j<4;j++)glyph(q,x0,y0+90*k*k-j*q.s*.8*k,1,0,(1-k)*(1-j*.26),j?'#2fbf60':'#c9ffd8');q.ch=b}},
    /* havai fişek, neon: kıvılcımlara patlar */
    patla(p,o){const x0=p.x,y0=p.y;p.T=.45;p.f=(q,dt,k)=>{if(k<.5)glyph(q,x0,y0-10*k,1+k*.6,0,1-k*.4,o.c);else{if(!q.z){q.z=1;const cs=[o.c,'#ffd76a','#ff7ab8','#7be0ff'];for(let j=0;j<14;j++){const b=R()*TAU,v=60+R()*120;mote(x0,y0-6,Math.cos(b)*v,Math.sin(b)*v,.6+R()*.3,1.7,cs[j&3],90)}}return false}}},
    /* bokeh, ateş böceği: ışık noktasına dönüşüp süzülür */
    isik(p,o){const x0=p.x,y0=p.y,ph=R()*TAU,v=(R()-.5)*80;p.T=1.2+R()*.4;p.f=(q,dt,k)=>{const x=x0+v*k+Math.sin(ph+k*6)*10*k,y=y0-85*k;if(k<.4)glyph(q,x,y,1-k*1.6,0,1-k*2.4);const a=Math.sin(Math.min(1,k*1.3)*Math.PI);dot(x,y,q.s*.34,a*.22,o.c);dot(x,y,q.s*.12,a,o.c)}},
    /* arka plan yok: ince toz */
    toz(p){const x0=p.x,y0=p.y;p.T=.42;p.f=(q,dt,k)=>{glyph(q,x0,y0-5*k,1,0,1-k*1.3);if(!q.z){q.z=1;for(let j=0;j<11;j++)mote(x0+(R()-.5)*q.s*.6,y0+(R()-.5)*q.s*.8,14+R()*52,-16-R()*52,.45+R()*.45,1.3,q.c)}}}};
  /* ── silinen harflerin yeri: textarea'nın birebir görünmez aynası ── */
  let mir=null;const PRS=['boxSizing','width','fontFamily','fontSize','fontWeight','fontStyle','letterSpacing','lineHeight','textTransform','textIndent','paddingTop','paddingRight','paddingBottom','paddingLeft','borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth','tabSize'];
  function rects(ta,v,a,b,st){const cs=getComputedStyle(ta),r=ta.getBoundingClientRect();if(!mir?.isConnected){mir=D.createElement('div');mir.setAttribute('aria-hidden','true');mir.className='dfx-m';D.body.append(mir)}
    PRS.forEach(k=>mir.style[k]=cs[k]);mir.style.width=r.width+'px';mir.style.borderStyle='solid';mir.textContent='';const t1=D.createTextNode(v+'​');mir.append(t1);const mr=mir.getBoundingClientRect(),out=[],rg=D.createRange();
    const seg=typeof Intl!=='undefined'&&Intl.Segmenter?[...new Intl.Segmenter('tr',{granularity:'grapheme'}).segment(v.slice(a,b))].map(s=>[s.index,s.segment]):[...v.slice(a,b)].map((ch,i)=>[i,ch]);
    const stp=Math.max(1,Math.ceil(seg.length/70));for(let i=0;i<seg.length;i+=stp){const[ix,ch]=seg[i];if(!ch.trim())continue;rg.setStart(t1,a+ix);rg.setEnd(t1,a+ix+ch.length);const q=rg.getClientRects()[0];if(!q)continue;
      const x=r.left+q.left-mr.left+q.width/2,y=r.top+q.top-mr.top-st+q.height/2;if(y<r.top-4||y>r.bottom+4)continue;out.push({ch,x,y})}mir.textContent='';
    return{l:out,fn:`${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`,c:cs.color,s:parseFloat(cs.fontSize)||16}}
  function vanish(ta,v,a,b,st){if(RM()||b<=a)return;const q=rects(ta,v,a,b,st);if(!q.l.length)return;const k=kind(),I=window.LookFX?.info?.(),acc=col('--acc')||'#7aa2ff',o={x:innerWidth*.5,y:innerHeight*.35,c:k==='yagmur'?'#bcdcff':k==='balon'?'#cfeeff':acc,dir:R()<.5?-1:1};
    if(I){const hx=I.he>.2&&I.hx!=null;o.x=hx?I.hx:I.fx;o.y=hx?I.hy:I.fy}
    q.l.forEach((g,i)=>{if(P.length>360)return;const p={ch:g.ch,x:g.x,y:g.y,fn:q.fn,c:q.c,s:q.s,t:-Math.min(.45,(q.l.length-1-i)*.014),T:1};(FX[k]||FX.toz)(p,o,i);P.push(p)});go()}
  let S0=null;const isTa=e=>e.target?.matches?.('.ch-f textarea');
  D.addEventListener('beforeinput',e=>{if(isTa(e)&&!RM())S0={ta:e.target,v:e.target.value,st:e.target.scrollTop}},true);
  D.addEventListener('input',e=>{if(!isTa(e))return;const s=S0;S0=null;if(!s||s.ta!==e.target||RM())return;const n=e.target.value,v=s.v;if(n.length>=v.length)return;
    let a=0;while(a<n.length&&n[a]===v[a])a++;let z=0;while(z<n.length-a&&n[n.length-1-z]===v[v.length-1-z])z++;if(a+z!==n.length)return;try{vanish(e.target,v,a,v.length-z,s.st)}catch(er){console.warn('draftfx',er)}},true);
  /* ── meteor düşüşü ── */
  function fall(L,rows,done){const lr=L.getBoundingClientRect(),st0=L.scrollTop,sh0=L.scrollHeight,kids=[...L.children].filter(e=>!rows.includes(e)),B=new Map();
    for(const e of kids){const r=e.getBoundingClientRect();if(r.bottom>lr.top-260&&r.top<lr.bottom+40)B.set(e,r.top)}
    rows.forEach(r=>r.style.display='none');const dh=sh0-L.scrollHeight;L.scrollTop=Math.max(0,st0-dh);
    const F=[],up=[];for(const[e,t0]of B){const t1=e.getBoundingClientRect().top,d=t1-t0;if(d>1&&t0+e.offsetHeight>lr.top-200)F.push({e,H:d});else if(d<-1)up.push([e,-d])}
    up.forEach(([e,d])=>e.animate([{translate:`0 ${d}px`},{translate:'0 0'}],{duration:320,easing:'cubic-bezier(.32,0,.18,1)'}));
    if(!F.length){setTimeout(done,up.length?330:0);return}F.reverse();const warm='#ffb05a',acc=col('--acc')||'#7aa2ff',ink=col('--ink2')||'#99a';
    F.slice(0,16).forEach((f,i)=>{f.d=i*.055;f.T=cl(.3+Math.sqrt(f.H)*.026,.38,.8);const b=f.e.querySelector('.ch-b')||f.e;const r=b.getBoundingClientRect();f.x=r.left;f.w=r.width;f.y=r.top;f.h=r.height;f.m=f.e.matches('.ch-m')});F.slice(16).forEach(f=>{f.d=.9;f.T=.3;f.w=0});
    F.forEach(f=>{f.e.style.translate=`0 ${-f.H}px`;f.e.style.willChange='translate'});let t=0,ended=0;const fin=()=>{if(ended)return;ended=1;F.forEach(f=>{f.e.style.translate=f.e.style.scale=f.e.style.transformOrigin=f.e.style.willChange=''});done()};
    JOBS.add(dt=>{t+=dt;let live=0;c.save();c.beginPath();c.rect(lr.left,lr.top,lr.width,lr.height);c.clip();
      for(const f of F){const u=(t-f.d)/f.T;if(u<0){live=1;continue}if(u<1){live=1;const k=Math.pow(u,2.1),y=-f.H*(1-k),v=2.1*Math.pow(u,1.1);f.e.style.translate=`${Math.sin(t*70+f.d*9)*.7*u}px ${y.toFixed(1)}px`;f.e.style.scale=`${1-.012*v} ${1+.02*v}`;
          if(f.w&&f.m){const X=f.x,Y=f.y+y,W=f.w,Hh=f.h,pw=cl(v/2,0,1)*cl(f.H/40,.45,1);
            /* önünde ısınan hava: yay biçimli parlama */
            const g=c.createRadialGradient(X+W/2,Y+Hh-2,2,X+W/2,Y+Hh-2,W*.62);g.addColorStop(0,'rgba(255,214,150,.85)');g.addColorStop(.35,'rgba(255,140,60,.42)');g.addColorStop(1,'rgba(255,110,40,0)');c.save();c.translate(0,Y+Hh);c.scale(1,.22);c.translate(0,-(Y+Hh));c.globalAlpha=pw*.85;c.fillStyle=g;c.fillRect(X-W*.2,Y+Hh-W*.1,W*1.4,W*.7);c.restore();
            /* iki yanından ve üstünden kayan hava */
            c.lineCap='round';for(let j=0;j<7;j++){const s=(j*37%11)/11,left=j&1,ex=j<4?(left?X-3-s*7:X+W+3+s*7):X+W*(.12+.76*s),ey=(j<4?Y+Hh*(.25+s*.7):Y-2)-((t*900+j*53)%46),l=(16+s*30)*pw*(.5+f.H/160);c.globalAlpha=pw*(.55-s*.25);c.strokeStyle=j%3?ink:warm;c.lineWidth=1.1+s;c.beginPath();c.moveTo(ex,ey);c.quadraticCurveTo(ex+(j<4?(left?-3:3):0),ey-l*.5,ex+(j<4?(left?4:-4):0),ey-l);c.stroke()}
            if(R()<.6*pw)mote(X+R()*W,Y+Hh,(R()-.5)*40,-60-R()*120,.4,1.5,R()<.5?warm:'#ff7a3a')}}
        else{const q=(u-1)*f.T/.2;if(!f.l){f.l=1;f.e.style.transformOrigin='50% 100%';if(f.w&&f.m){const n=Math.min(12,4+f.H/14|0);for(let j=0;j<n;j++){const sd=j&1?1:-1;mote(sd>0?f.x+f.w*.8+R()*8:f.x+f.w*.2-R()*8,f.y+f.h,sd*(30+R()*90),-12-R()*40,.45+R()*.3,1.6+R(),ink,90)}}}
          if(q<1){live=1;const s=Math.sin(q*Math.PI)*(1-q);f.e.style.translate=`0 ${(-Math.abs(Math.sin(q*Math.PI*2))*(1-q)*Math.min(5,f.H*.08)).toFixed(1)}px`;f.e.style.scale=`${1+.02*s} ${1-.05*s}`}else{f.e.style.translate='0 0';f.e.style.scale=''}}}
      c.restore();if(!live){fin();return false}});go();setTimeout(fin,2200)}
  return{vanish,fall,kind,FX}})();
window.DraftFX=DraftFX;
