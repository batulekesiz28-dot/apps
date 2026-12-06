/* Toplantı — Gladyatör modu (Arena): sağ üstteki “Arena” düğmesi.
   Konuştukça senin gladyatörün saldırır; ikiniz aynı anda konuşursanız kılıçlar çarpışır. Can biterse K.O., tur ve skor.
   Çizimler tamamen kod (kanvas) — özgün, dosya yok. Oyunu açan kişi “hakem”dir: sesi ölçer, durumu 10 kez/sn herkese yollar
   ({t:'arena',on,h,r,sc,f:[[id,ad,ton,can,hareket,yaş]]}); diğerleri sadece çizer → herkes aynı maçı görür.
   Sesli komutlar: “kalkan” (savun, blok, koru) → 1 sn kalkan; o sırada gelen kılıç ya da ateş topu SAVRULUR (hasar yok, saldıran sendeler).
   “ateş” (vur, saldır, hücum) → ateş topu, kalkansız rakibe 12–18 hasar. Klavye: K kalkan, A ateş. Ses tanıma tarayıcınınki (tr-TR, Chrome/Edge);
   altyazı açıkken onun tanıması paylaşılır (CC → Arena.hear). Hakem değilsen komut veri kanalıyla hakeme gider {t:'arena',cmd}. */
const Arena=(()=>{
  const ST={on:false,host:'',cv:null,ctx:null,raf:0,F:new Map(),round:1,sc:{},ko:0,koAt:0,winner:'',parts:[],last:0,tick:0,said:new Map()};
  const SHOUT=['Hiyaa!','Al bakalım!','Haa!','Ses mi o?','Yaa!','Dur bakalım!','Hop!','Şimdi gör!','Oha!','Kılıcım konuşur!'];
  const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='off';
  const myId=()=>typeof me!=='undefined'?me:'me';
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  const KW={blk:/(^|[^\p{L}])(kalkan|savun|blok|koru|defans|shield|block)/gu,atk:/(^|[^\p{L}])(ateş|ates|vur|saldır|saldir|hücum|hucum|fire)/gu};
  const V={rec:null,err:0,seen:new Map(),sid:0,chk:0};
  const hueOf=k=>{let h=0;for(const c of String(k))h=(h*31+c.charCodeAt(0))>>>0;return h%360};
  /* ── sesler (WebAudio, sentez) ── */
  let AC=null;const ac=()=>{try{if(!AC)AC=new AudioContext();if(AC.state==='suspended')AC.resume();return AC}catch{return null}};
  function sfx(k){if(typeof Bil!=='undefined'&&!Bil.cfg().on)return;const c=ac();if(!c)return;const t=c.currentTime,o=c.createGain();o.gain.value=.22;o.connect(c.destination);
    const noise=(d,f,q,g)=>{const b=c.createBuffer(1,c.sampleRate*d,c.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*(1-i/x.length)**2;
      const s=c.createBufferSource(),bp=c.createBiquadFilter(),gg=c.createGain();s.buffer=b;bp.type='bandpass';bp.frequency.value=f;bp.Q.value=q;gg.gain.value=g;s.connect(bp).connect(gg).connect(o);s.start(t)};
    const ping=(f,d,g)=>{const s=c.createOscillator(),gg=c.createGain();s.type='triangle';s.frequency.value=f;gg.gain.setValueAtTime(g,t);gg.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(gg).connect(o);s.start(t);s.stop(t+d)};
    if(k==='swing')noise(.18,1800,1.2,.5);
    else if(k==='hit'){noise(.12,500,1,.9);ping(140,.18,.25)}
    else if(k==='clash'){ping(2400,.35,.25);ping(3170,.3,.18);noise(.06,5000,2,.5)}
    else if(k==='ko'){noise(1.6,900,.4,.5);ping(110,.6,.3)}
    else if(k==='bell'){ping(880,1.2,.3);ping(1320,1,.18)}
    else if(k==='fire'){noise(.5,700,.6,.8);ping(220,.3,.15)}
    else if(k==='guard'){ping(660,.25,.18);ping(990,.2,.1)}
    else if(k==='parry'){ping(1800,.5,.3);ping(2650,.45,.2);noise(.1,3500,1.5,.6)}
    setTimeout(()=>{try{o.disconnect()}catch{}},2000)}

  /* ── hakem: ses seviyesinden saldırı / çarpışma / hasar ── */
  function lv(id){try{if(id===myId())return L.micOn&&L.raw?level(L.an):0;const p=P.get(id);return p?level(p.an):0}catch{return 0}}
  function roster(){const ids=[myId(),...P.keys()];for(const id of ids)if(!ST.F.has(id))ST.F.set(id,{id,name:id===myId()?(C.name||'Sen'):(P.get(id)?.name||'Biri'),hue:hueOf(id),hp:100,act:'in',t0:performance.now(),talk:0,next:0});
    for(const id of [...ST.F.keys()])if(!ids.includes(id))ST.F.delete(id);ST.F.forEach(f=>{if(f.id!==myId()&&P.get(f.id))f.name=P.get(f.id).name})}
  const order=()=>[...ST.F.values()].sort((a,b)=>a.id<b.id?-1:1);
  function setAct(f,a){f.act=a;f.t0=performance.now()}
  const foeOf=(f,L2)=>{const i=L2.indexOf(f);return L2[i%2===0?i+1:i-1]||L2[(i+1)%L2.length]};
  /* vuruş iner: kalkan açıksa savrulur (saldıran sendeler), değilse hasar + K.O. kontrolü */
  function land(f,tg,dmg,kind){const now=performance.now();if(!ST.on||ST.ko||tg.act==='ko')return;
    if(tg.blkUntil>now){tg.lastDmg=[0,now,2];setAct(f,'hit');f.hp=Math.max(1,f.hp-3);ST.parts.push({k:'spark',between:[tg.id],t0:now});sfx('parry');ST.said.set(tg.id,['Savurdum!',now]);return}
    tg.hp=Math.max(0,tg.hp-dmg);tg.lastDmg=[dmg,now,kind==='both'?1:0];
    if(kind==='both'){ST.parts.push({k:'spark',x:0,y:0,between:[f.id,tg.id],t0:now});sfx('clash')}else{setAct(tg,'hit');sfx('hit')}
    if(tg.hp<=0){setAct(tg,'ko');setAct(f,'win');ST.ko=1;ST.koAt=now;ST.winner=f.id;ST.sc[f.id]=(ST.sc[f.id]||0)+1;sfx('ko')}}
  /* sesli/klavye komutu (hakemde çalışır) */
  function cmd(id,k){roster();const now=performance.now(),L2=order(),f=ST.F.get(id);if(!f||L2.length<2||ST.ko||['ko','win'].includes(f.act))return;
    if(k==='blk'){if(now<(f.blkCd||0))return;f.blkUntil=now+1000;f.blkCd=now+1300;setAct(f,'blk');ST.said.set(f.id,['Kalkan!',now]);sfx('guard')}
    else if(k==='atk'){if(now<(f.fireCd||0))return;const tg=foeOf(f,L2);if(!tg||tg===f||tg.act==='ko')return;f.fireCd=now+1100;f.blkUntil=0;setAct(f,'fire');ST.said.set(f.id,['Ateş!',now]);sfx('fire');
      setTimeout(()=>{if(f.act==='fire')land(f,tg,Math.round(12+Math.random()*6),'fire')},380)}}
  function referee(now){roster();const L2=order();if(L2.length<2){L2.forEach(f=>{if(f.act!=='idle'&&now-f.t0>700)setAct(f,'idle')});return}
    if(ST.ko){if(now-ST.koAt>4200){ST.ko=0;ST.winner='';ST.round++;L2.forEach(f=>{f.hp=100;setAct(f,'in')});sfx('bell')}return}
    for(const f of L2){const v=lv(f.id);f.talk=v>.075?Math.min(1,f.talk+.35):Math.max(0,f.talk-.2);
      if(['atk','hit'].includes(f.act)&&now-f.t0<(f.act==='atk'?620:420))continue;if(['in'].includes(f.act)&&now-f.t0<700)continue;
      if(f.act==='fire'&&now-f.t0<600)continue;if(f.blkUntil>now)continue;
      if(f.talk>.6&&now>f.next){const tg=foeOf(f,L2);if(!tg||tg===f||tg.act==='ko')continue;
        setAct(f,'atk');f.next=now+780;f.v=v;if(Math.random()<.45)ST.said.set(f.id,[SHOUT[Math.floor(Math.random()*SHOUT.length)],now]);
        setTimeout(()=>{if(!ST.on||f.act!=='atk'||tg.act==='ko')return;const both=tg.act==='atk'&&performance.now()-tg.t0<500;
          land(f,tg,Math.round((both?2:6+Math.min(1,f.v*3)*8)*(1+Math.random()*.3)),both?'both':'sword')},230)}
      else if(f.act!=='idle'&&f.act!=='ko'&&f.act!=='win'&&now-f.t0>700)setAct(f,'idle')}}
  function snapshot(){const now=performance.now();return{t:'arena',on:1,h:ST.host,r:ST.round,sc:ST.sc,ko:ST.ko,w:ST.winner,
    f:order().map(f=>[f.id,f.name.slice(0,24),f.hue,f.hp,f.act,Math.round(now-f.t0),f.lastDmg&&now-f.lastDmg[1]<900?[f.lastDmg[0],Math.round(now-f.lastDmg[1]),f.lastDmg[2]|0]:0,ST.said.has(f.id)&&now-ST.said.get(f.id)[1]<900?ST.said.get(f.id)[0]:''])}}
  function bcast(m){try{P.forEach(p=>{if(p.dc?.readyState==='open')p.dc.send(JSON.stringify(m))})}catch{}}
  /* gelen durum (hakem değilsen) */
  function recv(p,m){if(m.cmd){if(ST.on&&ST.host===myId()&&(m.cmd==='blk'||m.cmd==='atk'))cmd(p.id,m.cmd);return}
    if(!m.on){if(ST.on&&(!ST.host||ST.host===p.id)){stop(false);toast(`${p.name} Arena'yı kapattı`)}return}
    if(!ST.on){ST.host=m.h||p.id;start(false);toast(`${p.name} Arena'yı açtı — konuştukça gladyatörün saldırır ⚔️`)}
    if(ST.host===myId())return;ST.host=m.h||p.id;const now=performance.now();ST.round=m.r;ST.sc=m.sc||{};const wasKo=ST.ko;ST.ko=m.ko;ST.winner=m.w||'';if(m.ko&&!wasKo)sfx('ko');
    const ids=new Set();for(const [id,name,hue,hp,act,age,dm,say] of m.f||[]){ids.add(id);let f=ST.F.get(id);if(!f){f={id};ST.F.set(id,f)}
      const was=f.act;f.name=id===myId()?(C.name||'Sen'):name;f.hue=hue;f.hp=hp;const ns=now-age;if(act!==was||ns>f.t0+150){f.act=act;f.t0=ns;if(act==='atk')sfx('swing');if(act==='hit')sfx('hit');if(act==='fire')sfx('fire');if(act==='blk')sfx('guard')}
      if(dm){f.lastDmg=[dm[0],now-dm[1],dm[2]];if(dm[2]===2&&dm[1]<120&&!ST.parts.some(x=>x.k==='spark'&&now-x.t0<300)){ST.parts.push({k:'spark',between:[id],t0:now});sfx('parry')}else if(dm[2]===1&&dm[1]<120&&!ST.parts.some(x=>x.k==='spark'&&now-x.t0<300)){ST.parts.push({k:'spark',between:[id],t0:now});sfx('clash')}}
      if(say&&(!ST.said.has(id)||ST.said.get(id)[0]!==say))ST.said.set(id,[say,now])}
    for(const id of [...ST.F.keys()])if(!ids.has(id))ST.F.delete(id)}

  /* ── çizim ── */
  function mount(){const st=$('#stage');if(!st)return false;let cv=$('#arena',st);if(!cv){cv=document.createElement('canvas');cv.id='arena';cv.className='arena';cv.setAttribute('aria-hidden','true');st.append(cv)}
    ST.cv=cv;ST.ctx=cv.getContext('2d');return true}
  function size(){const cv=ST.cv,r=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1),w=Math.round(r.width*d),h=Math.round(r.height*d);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}return[w,h,d]}
  const ease=x=>1-(1-x)**3,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
  function gladiator(g,f,x,y,s,dir,now){const t=now-f.t0,a=f.act,hue=f.hue;g.save();g.translate(x,y);g.scale(s*dir,s);
    let lunge=0,arm=-0.6,shield=0,tilt=0,bob=RM()?0:Math.sin(now/260+hue)*1.6,flash=0,lift=0;
    if(a==='in'){lunge=-60*(1-ease(cl(t/650)))}
    if(a==='atk'){const k=t/600;lunge=k<.35?ease(k/.35)*26:26*(1-ease(cl((k-.35)/.65)));arm=k<.3?-0.6-1.6*ease(k/.3):-2.2+3.2*ease(cl((k-.3)/.25))}
    if(a==='hit'){const k=cl(t/420);lunge=-14*Math.sin(k*Math.PI);tilt=-.18*Math.sin(k*Math.PI);flash=1-k;shield=.6}
    if(a==='win'){lift=RM()?0:Math.abs(Math.sin(t/180))*10;arm=-2.6}
    let guard=0;if(a==='blk'){guard=t<1000?Math.min(1,t/120):0;lunge=-4*guard}
    if(a==='fire'){const k=cl(t/380);arm=-0.2*(1-k);lunge=10*Math.sin(Math.min(1,k*1.4)*Math.PI/2)*(1-cl((t-380)/300))}
    if(a==='ko'){tilt=-Math.PI/2*ease(cl(t/520));lunge=-10*ease(cl(t/520))}
    g.translate(lunge,-lift);g.rotate(tilt);if(a!=='ko')g.translate(0,bob);
    const skin=`hsl(${(hue+25)%50+18} 45% 62%)`,cloth=`hsl(${hue} 62% 44%)`,metal='#C9CED6',dark='#2A2D36',gold='#E2B84B';
    g.lineCap='round';g.lineJoin='round';
    /* bacaklar */
    g.strokeStyle=skin;g.lineWidth=7;const st=a==='atk'?6:0;
    g.beginPath();g.moveTo(-5,-38);g.lineTo(-10-st,-2);g.moveTo(5,-38);g.lineTo(9+st,-2);g.stroke();
    g.strokeStyle='#6B4A2E';g.lineWidth=8;g.beginPath();g.moveTo(-14-st,0);g.lineTo(-6-st,0);g.moveTo(5+st,0);g.lineTo(13+st,0);g.stroke();
    /* kılıç kolu (arkada) */
    g.save();g.translate(-3,-64);g.rotate(arm);g.strokeStyle=skin;g.lineWidth=6;g.beginPath();g.moveTo(0,0);g.lineTo(20,0);g.stroke();
    g.fillStyle=dark;g.fillRect(19,-3,4,6);g.fillStyle=gold;g.fillRect(22,-6,3,12);g.fillStyle=metal;g.beginPath();g.moveTo(25,-3);g.lineTo(52,-1.5);g.lineTo(56,0);g.lineTo(52,1.5);g.lineTo(25,3);g.fill();
    g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=1;g.beginPath();g.moveTo(27,0);g.lineTo(50,0);g.stroke();g.restore();
    /* gövde: tunik + kemer + göğüs kayışı */
    g.fillStyle=cloth;g.beginPath();g.moveTo(-13,-40);g.lineTo(13,-40);g.lineTo(16,-24);g.lineTo(-16,-24);g.closePath();g.fill();
    g.fillStyle=skin;g.beginPath();g.roundRect?g.roundRect(-11,-70,22,32,6):g.rect(-11,-70,22,32);g.fill();
    g.fillStyle='#6B4A2E';g.fillRect(-13,-42,26,5);g.strokeStyle='#6B4A2E';g.lineWidth=3;g.beginPath();g.moveTo(-10,-68);g.lineTo(10,-44);g.stroke();
    g.fillStyle=metal;g.beginPath();g.ellipse(-8,-66,7,5,0,0,Math.PI*2);g.fill();
    /* kask (galea): kubbe, ızgara siperlik, renkli tepe tüyü */
    g.fillStyle=skin;g.beginPath();g.arc(2,-80,10,0,Math.PI*2);g.fill();
    g.fillStyle=metal;g.beginPath();g.arc(2,-82,12,Math.PI,0);g.lineTo(14,-74);g.lineTo(-10,-74);g.closePath();g.fill();
    g.fillStyle='#9AA1AB';g.fillRect(3,-82,11,12);g.strokeStyle=dark;g.lineWidth=1.2;for(let i=0;i<3;i++){g.beginPath();g.moveTo(5+i*3.5,-81);g.lineTo(5+i*3.5,-71);g.stroke()}
    g.beginPath();g.moveTo(4,-77);g.lineTo(14,-77);g.stroke();
    g.fillStyle=cloth;g.beginPath();g.moveTo(-12,-88);g.quadraticCurveTo(0,-108,16,-92);g.quadraticCurveTo(4,-96,-12,-88);g.fill();
    g.strokeStyle=`hsl(${hue} 70% 62%)`;g.lineWidth=1.4;for(let i=0;i<5;i++){g.beginPath();g.moveTo(-9+i*5,-90-i*.6);g.lineTo(-6+i*5,-99+Math.abs(i-2)*2);g.stroke()}
    /* kalkan (önde): scutum */
    if(guard>0){g.save();g.globalAlpha=.55*guard;g.strokeStyle='#7FD3FF';g.lineWidth=4;g.beginPath();g.arc(16,-56,44,-1.1,1.1);g.stroke();g.globalAlpha=.18*guard;g.fillStyle='#7FD3FF';g.fill();g.restore()}
    g.save();g.translate(12+guard*10,-54-shield*10-guard*8);g.rotate(shield*-.3);g.fillStyle=cloth;g.strokeStyle=gold;g.lineWidth=2;
    g.beginPath();g.roundRect?g.roundRect(-6,-20,14,40,5):g.rect(-6,-20,14,40);g.fill();g.stroke();g.fillStyle=gold;g.beginPath();g.arc(1,0,4,0,Math.PI*2);g.fill();
    g.strokeStyle='rgba(0,0,0,.25)';g.beginPath();g.moveTo(1,-17);g.lineTo(1,-5);g.moveTo(1,5);g.lineTo(1,17);g.stroke();g.restore();
    if(flash>0){g.globalCompositeOperation='source-atop';g.fillStyle=`rgba(255,255,255,${flash*.8})`;g.fillRect(-40,-120,100,125);g.globalCompositeOperation='source-over'}
    g.restore()}
  function bar(g,f,x,y,w,d,now){const h=7*d;g.fillStyle='rgba(0,0,0,.55)';g.beginPath();g.roundRect?g.roundRect(x-w/2,y,w,h,h/2):g.rect(x-w/2,y,w,h);g.fill();
    const k=f.hp/100;g.fillStyle=k>.5?'#3DD68C':k>.25?'#F5B83D':'#E5484D';if(k>0){g.beginPath();g.roundRect?g.roundRect(x-w/2,y,w*k,h,h/2):g.rect(x-w/2,y,w*k,h);g.fill()}
    g.font=`600 ${12*d}px Geist,system-ui,sans-serif`;g.textAlign='center';g.fillStyle='#fff';g.shadowColor='rgba(0,0,0,.8)';g.shadowBlur=4*d;
    const sc=ST.sc[f.id]||0;g.fillText(f.name+(sc?'  🏆'+sc:''),x,y-5*d);g.shadowBlur=0;
    if(f.lastDmg&&now-f.lastDmg[1]<900){const k=(now-f.lastDmg[1])/900;g.globalAlpha=1-k;g.font=`800 ${16*d}px Geist,system-ui,sans-serif`;g.fillStyle=f.lastDmg[2]===2?'#7FD3FF':f.lastDmg[2]?'#FFD66B':'#FF6B6B';g.fillText(f.lastDmg[2]===2?'SAVURDU!':f.lastDmg[2]?'ÇAT!':'-'+f.lastDmg[0],x+18*d,y-18*d-k*26*d);g.globalAlpha=1}}
  function bubble(g,txt,x,y,d,k){g.globalAlpha=1-k;g.font=`700 ${13*d}px Geist,system-ui,sans-serif`;const w=g.measureText(txt).width+16*d,h=24*d;
    g.fillStyle='#fff';g.beginPath();g.roundRect?g.roundRect(x-w/2,y-h-k*8*d,w,h,h/2):g.rect(x-w/2,y-h,w,h);g.fill();g.fillStyle='#16161A';g.textAlign='center';g.fillText(txt,x,y-8*d-k*8*d);g.globalAlpha=1}
  function draw(now){const g=ST.ctx;if(!g)return;const[w,h,d]=size();g.clearRect(0,0,w,h);
    /* arena zemini: kum, alçak duvar, gölge */
    const fy=h-18*d;const gr=g.createLinearGradient(0,fy-30*d,0,h);gr.addColorStop(0,'rgba(196,150,92,0)');gr.addColorStop(.35,'rgba(196,150,92,.55)');gr.addColorStop(1,'rgba(150,108,62,.85)');g.fillStyle=gr;g.fillRect(0,fy-30*d,w,h);
    const L2=order(),n=L2.length,s=Math.min(1.25,h/150/ (n>2?1.15:1))*d;
    if(n<2){g.font=`600 ${14*d}px Geist,system-ui,sans-serif`;g.textAlign='center';g.fillStyle='rgba(255,255,255,.85)';g.fillText('Rakip bekleniyor… ⚔️',w/2,fy-50*d)}
    const xs=n<=1?[w/2]:n===2?[w*.36,w*.64]:L2.map((_,i)=>w*(.12+.76*i/(n-1)));
    L2.forEach((f,i)=>{const dir=n===2?(i===0?1:-1):(i%2===0?1:-1),x=xs[i];
      g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(x,fy+2*d,22*s,5*s,0,0,Math.PI*2);g.fill();
      gladiator(g,f,x,fy,s,dir,now);bar(g,f,x,fy-122*s,Math.min(140*d,w/(n+1)),d,now);
      const sd=ST.said.get(f.id);if(sd&&now-sd[1]<900)bubble(g,sd[0],x+dir*30*s,fy-96*s,d,(now-sd[1])/900);
      f._x=x;f._y=fy-60*s});
    /* ateş topları: atışın ilk 380 ms'si, atandan rakibe */
    if(n>=2)for(const f of L2){if(f.act!=='fire')continue;const t=now-f.t0;if(t>380)continue;const tg=foeOf(f,L2);if(!tg||tg._x==null)continue;
      const k=t/380,x=f._x+(tg._x-f._x)*k,y=fy-66*s-Math.sin(k*Math.PI)*14*s,r=9*s;
      for(let j=4;j>0;j--){const kk=Math.max(0,k-j*.05),tx=f._x+(tg._x-f._x)*kk;g.globalAlpha=.12*(5-j);g.fillStyle='#FF9A3D';g.beginPath();g.arc(tx,fy-66*s-Math.sin(kk*Math.PI)*14*s,r*(1-j*.15),0,Math.PI*2);g.fill()}
      g.globalAlpha=1;const rg=g.createRadialGradient(x,y,0,x,y,r*1.6);rg.addColorStop(0,'#FFF4C2');rg.addColorStop(.4,'#FFB23D');rg.addColorStop(1,'rgba(255,80,30,0)');g.fillStyle=rg;g.beginPath();g.arc(x,y,r*1.6,0,Math.PI*2);g.fill()}
    /* çarpışma kıvılcımları */
    ST.parts=ST.parts.filter(p=>now-p.t0<450);for(const p of ST.parts){const k=(now-p.t0)/450,x=n===2?w/2:(L2.find(f=>f.id===p.between[0])?._x||w/2),y=fy-70*s;
      g.strokeStyle=`rgba(255,214,107,${1-k})`;g.lineWidth=2.5*d;for(let i=0;i<10;i++){const an=i/10*Math.PI*2,r1=6*d+k*10*d,r2=r1+14*d*(1-k*.4);g.beginPath();g.moveTo(x+Math.cos(an)*r1,y+Math.sin(an)*r1);g.lineTo(x+Math.cos(an)*r2,y+Math.sin(an)*r2);g.stroke()}}
    /* üst bilgi: tur + K.O. */
    g.textAlign='center';g.shadowColor='rgba(0,0,0,.85)';g.shadowBlur=5*d;g.font=`700 ${12*d}px Geist,system-ui,sans-serif`;g.fillStyle='rgba(255,255,255,.85)';g.fillText(`ARENA · ${ST.round}. TUR`,w/2,16*d);
    if(n>=2&&!ST.ko){g.font=`500 ${11.5*d}px Geist,system-ui,sans-serif`;g.fillStyle='rgba(255,255,255,.8)';g.fillText(SR?'“kalkan” de: savur · “ateş” de: vur':'K: kalkan · A: ateş',w/2,32*d)}g.shadowBlur=0;
    if(ST.ko){const k=cl((now-ST.koAt)/600),wn=ST.F.get(ST.winner);g.save();g.translate(w/2,h*.42);g.scale(.6+.4*ease(k),.6+.4*ease(k));g.globalAlpha=k;
      g.font=`900 ${46*d}px Geist,system-ui,sans-serif`;g.fillStyle='#FFD66B';g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=6*d;g.strokeText('K.O.!',0,0);g.fillText('K.O.!',0,0);
      if(wn){g.font=`700 ${17*d}px Geist,system-ui,sans-serif`;g.fillStyle='#fff';g.strokeText(wn.name+' kazandı!',0,30*d);g.fillText(wn.name+' kazandı!',0,30*d)}g.restore()}}
  /* ── sesli komutlar ── */
  function command(k){if(!ST.on)return;if(ST.host===myId())cmd(myId(),k);else try{const p=P.get(ST.host);if(p?.dc?.readyState==='open')p.dc.send(JSON.stringify({t:'arena',cmd:k}))}catch{}}
  /* aynı konuşma parçası tekrar tekrar gelir (ara sonuçlar) → sadece yeni geçen kelime sayısı kadar */
  function hear(key,text){if(!ST.on)return;const t=String(text||'').toLocaleLowerCase('tr'),prev=V.seen.get(key)||{blk:0,atk:0};
    for(const k of ['blk','atk']){const c=(t.match(KW[k])||[]).length;if(c>prev[k]){prev[k]=c;command(k)}}V.seen.set(key,prev);if(V.seen.size>80)V.seen.delete(V.seen.keys().next().value)}
  function vSync(){const ccLive=typeof CC!=='undefined'&&CC.live,want=ST.on&&C.in&&L.micOn&&!!L.raw&&!!SR&&!ccLive&&V.err<6;
    if(want&&!V.rec)vRun();else if(!want&&V.rec){const r=V.rec;V.rec=null;try{r.abort()}catch{}}}
  function vRun(){let r;try{r=new SR()}catch{V.err=9;return}r.lang='tr-TR';r.continuous=true;r.interimResults=true;r.maxAlternatives=1;const sid=++V.sid;
    r.onresult=e=>{V.err=0;for(let i=e.resultIndex;i<e.results.length;i++)hear(sid+':'+i,e.results[i][0].transcript)};
    r.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed')V.err=9;else if(e.error==='network')V.err++};
    r.onend=()=>{if(V.rec===r)V.rec=null};
    try{r.start();V.rec=r}catch{V.rec=null}}
  addEventListener('keydown',e=>{if(!ST.on||e.ctrlKey||e.metaKey||e.altKey||e.repeat||e.target.closest?.('input,textarea,select,[contenteditable]'))return;
    if(e.code==='KeyK'){e.preventDefault();command('blk')}else if(e.code==='KeyA'){e.preventDefault();command('atk')}});
  function loop(){if(!ST.on)return;const now=performance.now();if(now-V.chk>800){V.chk=now;vSync()}
    if(ST.host===myId()){referee(now);if(now-ST.last>100){ST.last=now;bcast(snapshot())}}
    else if(!P.has(ST.host)&&ST.host){/* hakem ayrıldı → hakemlik bana geçer */ST.host=myId()}
    if(ST.cv&&!ST.cv.isConnected){if(!mount()){ST.raf=requestAnimationFrame(loop);return}}draw(now);ST.raf=requestAnimationFrame(loop)}
  function start(host){if(ST.on)return;ST.on=true;if(host){ST.host=myId();ST.round=1;ST.sc={};ST.ko=0;ST.F.clear();roster()}document.body.classList.add('arena-on');mount();paint();cancelAnimationFrame(ST.raf);ST.raf=requestAnimationFrame(loop);sfx('bell')}
  function stop(tell){if(!ST.on)return;ST.on=false;if(V.rec){const r=V.rec;V.rec=null;try{r.abort()}catch{}}cancelAnimationFrame(ST.raf);document.body.classList.remove('arena-on');$('#arena')?.remove();ST.F.clear();if(tell&&ST.host===myId())bcast({t:'arena',on:0,h:myId()});ST.host='';paint()}
  function toggle(){if(ST.on)stop(true);else{start(true);toast(P.size?'Arena açıldı ⚔️ Konuştukça saldırırsın · “kalkan” de: savurursun · “ateş” de: vurursun':'Arena açıldı — arkadaşın gelince dövüş başlar ⚔️')}}
  function paint(){$$('[data-a=arena]').forEach(b=>{b.setAttribute('aria-pressed',String(ST.on));b.classList.toggle('on',ST.on)})}
  /* görüşme ekranı yeniden çizilince tuval geri gelir */
  function remount(){if(ST.on){mount();paint()}}
  return{toggle,recv,hear,command,stop:()=>stop(false),remount,get on(){return ST.on},__t:ST}})();
