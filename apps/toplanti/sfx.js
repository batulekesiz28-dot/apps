/* Toplantı — ses efektleri (soundboard) + tuş atama.
   Hazır efektler burada sayıyla üretilir (dosya yok, telif yok). Kendi seslerini de ekleyebilirsin: SADECE bu cihazda (IndexedDB 'toplanti-sfx').
   Çalınan efekt giden sese karışır (L.mg → L.dest) → herkes duyar, kayda da girer; mikrofon kapalıyken efekt süresince iz açılır ama mikrofon sıfırlanır.
   Karşı tarafa {t:'fx',e,n} gider → konuşanın kutucuğunda emoji uçar. Ayar 'toplanti:sfx' {vol, keys:{id:tuş}}.
   Ana betiğin yardımcılarını (C, L, P, $, $$, esc, ic, toast, lsg, lss, ensureCtx, send, TL, RM) çalışırken kullanır. */
const Sfx=(()=>{
  const SR=48000,K='toplanti:sfx';
  const BUILT=[['tada','Tada','🎉'],['clap','Alkış','👏'],['drum','Ba dum tss','🥁'],['womp','Olmadı','😬'],['ding','Doğru','✅'],['buzz','Yanlış','❌'],['whoosh','Vuuş','💨'],['horn','Korna','📯'],['pop','Pop','🫧'],
    ['hurda','Hurdacı geliyeeh','📢'],['air','Hava kornası','📣'],['boom','Vine boom','💥'],['pipe','Metal boru','🔩'],['bruh','Bruh','🗿'],['cricket','Cırcır (sessizlik)','🦗'],['dun','Dun dun duuun','🎺']].map(([id,n,e])=>({id,n,e}));
  const DEFKEYS={tada:'1',clap:'2',drum:'3',womp:'4',ding:'5',buzz:'6',whoosh:'7',horn:'8',pop:'9',hurda:'0'};
  const BAN=new Set([' ','enter','tab','escape','backspace','delete','shift','control','alt','meta','capslock','contextmenu']);
  let cf0=null;/* ana betikteki lsg/lss bu dosyadan SONRA tanımlanır → ilk kullanımda oku */
  const CF=()=>{if(!cf0){cf0=Object.assign({vol:.7,keys:null},lsg(K,{}));if(!cf0.keys)cf0.keys={...DEFKEYS}}return cf0};
  const save=()=>lss(K,CF());
  const ST={own:[],buf:new Map(),play:new Map(),cap:'',edit:false,live:0,pop:null};

  /* ── sentez ── */
  const arr=s=>new Float32Array(Math.ceil(s*SR));
  const rnd=()=>Math.random()*2-1;
  function bq(x,type,f,q){const w=2*Math.PI*f/SR,c=Math.cos(w),a=Math.sin(w)/(2*q);let b0,b1,b2;
    if(type==='bp'){b0=a;b1=0;b2=-a}else if(type==='hp'){b0=(1+c)/2;b1=-(1+c);b2=(1+c)/2}else{b0=(1-c)/2;b1=1-c;b2=(1-c)/2}
    const a0=1+a,a1=-2*c,a2=1-a;let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<x.length;i++){const v=x[i],y=(b0*v+b1*x1+b2*x2-a1*y1-a2*y2)/a0;x2=x1;x1=v;y2=y1;y1=y;x[i]=y}return x}
  const norm=(x,pk=.8)=>{let m=0;for(const v of x)m=Math.max(m,Math.abs(v));if(m)for(let i=0;i<x.length;i++)x[i]*=pk/m;return x};
  function tone(x,t0,dur,f,{h=6,roll=1,at=.01,dec=3,vib=0,glide=0,amp=1}={}){const s=t0*SR|0,n=dur*SR|0;let ph=0;
    for(let i=0;i<n&&s+i<x.length;i++){const t=i/SR,fr=f*(1+glide*t/dur)*(1+vib*Math.sin(2*Math.PI*5.5*t));ph+=2*Math.PI*fr/SR;let v=0;for(let k=1;k<=h;k++)v+=Math.sin(k*ph)/Math.pow(k,roll);
      const e=Math.min(1,t/at)*Math.exp(-dec*t)*Math.min(1,(dur-t)/.03);x[s+i]+=v*e*amp}}
  /* ── küçük formant sentezi (troll sesleri; gerçek kimsenin sesi değil): testere dişi gırtlak + 3 formant süzgeci, ünsüzler gürültü patlaması ── */
  const VOW={a:[800,1200,2500],e:[500,1750,2500],i:[300,2250,3000],ı:[420,1550,2450],o:[500,900,2400],u:[350,800,2300]};
  function sing(x,t0,syl){let t=t0;for(const [c,v,f0,d,f1] of syl){
      if(c){const n=(c==='h'?.07:c==='r'?0:.03)*SR|0,s0=t*SR|0;for(let i=0;i<n&&s0+i<x.length;i++)x[s0+i]+=rnd()*(c==='h'?.25:.5)*Math.exp(-i/(SR*.02));t+=n/SR}
      const n=d*SR|0,s0=t*SR|0,g=new Float32Array(n);let ph=0;for(let i=0;i<n;i++){const u=i/SR,fr=(f0+((f1??f0)-f0)*Math.min(1,u/d))*(1+.012*Math.sin(2*Math.PI*5.2*u))*(c==='r'&&u<.08?1+.06*Math.sin(2*Math.PI*28*u):1);ph+=fr/SR;g[i]=((ph%1)*2-1)}
      const F=VOW[v]||VOW.a,out=new Float32Array(n);F.forEach((f,k)=>{const b=bq(g.slice(),'bp',f,k?9:6);for(let i=0;i<n;i++)out[i]+=b[i]*[1,.6,.35][k]});
      for(let i=0;i<n&&s0+i<x.length;i++){const u=i/SR;x[s0+i]+=out[i]*Math.min(1,u/.03)*Math.min(1,(d-u)/.06)}t+=d}return t}
  /* megafon: bant geçiren + sert doyurma + sokak yankısı */
  function megaphone(x){bq(x,'hp',420,.8);bq(x,'lp',3300,.8);norm(x,1);for(let i=0;i<x.length;i++)x[i]=Math.tanh(x[i]*3.2);const y=new Float32Array(x.length+SR*.6|0);
    for(let i=0;i<x.length;i++){y[i]+=x[i];const a=i+(SR*.19|0),b=i+(SR*.37|0);if(a<y.length)y[a]+=x[i]*.32;if(b<y.length)y[b]+=x[i]*.14}return y}
  const SYN={
    hurda(){const x=arr(4.6);let t=.05;/* “Hurdacııı geliyoor, hurdalar alıyoruum” — seyyar satıcı tonlaması */
      t=sing(x,t,[['h','u',196,.18],['d','a',220,.16],['c','ı',247,.75,233]]);t+=.12;t=sing(x,t,[['g','e',220,.14],['l','i',247,.14],['y','o',262,.8,247]]);t+=.18;
      t=sing(x,t,[['h','u',196,.16],['d','a',220,.14],['l','a',247,.36],['a','ı',220,.14],['l','ı',220,.14],['y','o',247,.14],['r','u',220,.85,196]]);return megaphone(x)},
    air(){const x=arr(2.2);[[0,.32],[.42,.32],[.84,1.1]].forEach(([t0,d])=>{const s0=t0*SR|0,n=d*SR|0;for(let i=0;i<n&&s0+i<x.length;i++){const u=i/SR;let v=0;for(const f of [349,440,523,527])v+=((u*f*(1+.004*Math.sin(2*Math.PI*6*u)))%1)*2-1;x[s0+i]+=Math.tanh(v*.9)*Math.min(1,u/.01)*Math.min(1,(d-u)/.03)}});return bq(x,'lp',5200,.7)},
    boom(){const x=arr(2.4);let ph=0;for(let i=0;i<x.length;i++){const t=i/SR;ph+=2*Math.PI*(48+70*Math.exp(-t*9))/SR;x[i]=Math.tanh((Math.sin(ph)+.5*Math.sin(2*ph)*Math.exp(-t*3))*2.4*Math.exp(-t*1.6))+rnd()*.25*Math.exp(-t*40)}
      const y=new Float32Array(x.length);for(let i=0;i<x.length;i++){y[i]=x[i];for(const [dl,g] of [[.061,.3],[.113,.22],[.171,.15]]){const j=i-(dl*SR|0);if(j>=0)y[i]+=y[j]*g}}return bq(y,'lp',900,.7)},
    pipe(){const x=arr(3);const hit=(t0,a)=>{const s0=t0*SR|0;[[523,1],[1342,.7],[2580,.55],[3954,.4],[5203,.3],[7110,.2]].forEach(([f,g])=>{for(let i=0;i<SR*2.4&&s0+i<x.length;i++){const u=i/SR;x[s0+i]+=Math.sin(2*Math.PI*f*u)*g*a*Math.exp(-u*(1.4+f/3000))*Math.min(1,u/.0008)}});for(let i=0;i<SR*.02;i++)if(s0+i<x.length)x[s0+i]+=rnd()*a*.9};
      hit(0,1);hit(.34,.45);hit(.52,.22);hit(.63,.1);return x},
    bruh(){const x=arr(1.1);sing(x,.03,[['b','u',98,.55,82]]);bq(x,'lp',2600,.7);for(let i=0;i<x.length;i++)x[i]=Math.tanh(x[i]*2);return x},
    cricket(){const x=arr(3.2);for(let k=0;k<7;k++){const s0=(.25+k*.42)*SR|0;for(let c=0;c<3;c++){const b=s0+(c*.045*SR|0);for(let i=0;i<SR*.03&&b+i<x.length;i++){const u=i/SR;x[b+i]+=Math.sin(2*Math.PI*4600*u)*Math.sin(Math.PI*u/.03)*.6}}}return x},
    dun(){const x=arr(3.4);[[0,.32,[196,233,294]],[.42,.32,[185,220,277]],[.84,2.3,[175,208,262]]].forEach(([t,d,ch])=>ch.forEach(f=>tone(x,t,d,f,{h:14,roll:.85,at:.02,dec:t>.8?.7:2,vib:t>.8?.01:0,amp:.6})));return bq(x,'lp',3800,.7)},
    tada(){const x=arr(1.6);tone(x,0,.13,523,{h:7,roll:1.1,dec:4});[523,659,784,1047].forEach(f=>tone(x,.17,1.4,f,{h:7,roll:1.15,dec:2.2,vib:.006}));return x},
    clap(){const x=arr(2.4);for(let k=0;k<110;k++){const t=Math.pow(Math.random(),.8)*2.1,s=t*SR|0,a=(1-t/2.4)*(.6+Math.random()*.4),b=new Float32Array(900);
        for(let i=0;i<b.length;i++)b[i]=rnd()*Math.exp(-i/(SR*.011));bq(b,'bp',1000+Math.random()*1400,1.4);for(let i=0;i<b.length&&s+i<x.length;i++)x[s+i]+=b[i]*a}return x},
    drum(){const x=arr(1.6);[[0,190],[.17,150]].forEach(([t0,f])=>{const s=t0*SR|0;let ph=0;for(let i=0;i<SR*.25;i++){const t=i/SR;ph+=2*Math.PI*f*(1+1.4*Math.exp(-t*30))/SR;x[s+i]+=(Math.sin(ph)*.9+rnd()*.35*Math.exp(-t*40))*Math.exp(-t*14)}});
      const s=.4*SR|0,cy=new Float32Array(SR*1.2),fs=[205,284,304,370,523,540];for(let i=0;i<cy.length;i++){const t=i/SR;let v=rnd()*.6;for(const f of fs)v+=Math.sign(Math.sin(2*Math.PI*f*7.1*t))*.12;cy[i]=v*Math.exp(-t*3.2)*Math.min(1,t/.002)}
      bq(cy,'hp',6500,.7);for(let i=0;i<cy.length&&s+i<x.length;i++)x[s+i]+=cy[i]*1.3;return x},
    womp(){const x=arr(2.7);[[0,392,.42],[.45,370,.42],[.9,349,.42],[1.35,330,1.3]].forEach(([t,f,d],i)=>tone(x,t,d,f,{h:9,roll:1.25,at:.04,dec:i<3?1.2:.9,vib:i===3?.022:.004}));return x},
    ding(){const x=arr(1.4);[[0,1319],[.13,1760]].forEach(([t,f])=>{const s=t*SR|0;for(let i=0;i<SR*1.2&&s+i<x.length;i++){const u=i/SR;x[s+i]+=(Math.sin(2*Math.PI*f*u)+.35*Math.sin(2*Math.PI*f*2.76*u)*Math.exp(-u*6))*Math.exp(-u*3.4)*Math.min(1,u/.002)}});return x},
    buzz(){const x=arr(.8);for(let i=0;i<x.length;i++){const t=i/SR;x[i]=(Math.sign(Math.sin(2*Math.PI*110*t))+Math.sign(Math.sin(2*Math.PI*116.5*t)))*.5*Math.min(1,t/.01)*Math.min(1,(.8-t)/.06)}return bq(x,'lp',2400,.7)},
    whoosh(){const x=arr(.9);for(let i=0;i<x.length;i++)x[i]=rnd();const y=new Float32Array(x.length),seg=512;
      for(let s=0;s<x.length;s+=seg){const t=s/x.length,f=300*Math.pow(10,Math.sin(Math.PI*t)*1.1),b=bq(x.slice(s,s+seg+256),'bp',f,1.2);for(let i=0;i<seg&&s+i<y.length;i++)y[s+i]=b[i]*Math.pow(Math.sin(Math.PI*Math.min(1,(s+i)/y.length)),1.6)}return y},
    horn(){const x=arr(1.5);[[0,.24],[.3,.24],[.6,.85]].forEach(([t,d])=>{[466,587,698].forEach(f=>tone(x,t,d,f,{h:12,roll:.9,at:.015,dec:.4,glide:.012,amp:.7}))});return bq(x,'lp',4200,.6)},
    pop(){const x=arr(.18);let ph=0;for(let i=0;i<x.length;i++){const t=i/SR;ph+=2*Math.PI*(220+900*Math.exp(-t*55))/SR;x[i]=Math.sin(ph)*Math.exp(-t*28)*Math.min(1,t/.001)}return x}};

  /* ── kendi seslerin (sadece bu cihaz) ── */
  let dbp=null;const db=()=>dbp||(dbp=new Promise((ok,no)=>{const r=indexedDB.open('toplanti-sfx',1);r.onupgradeneeded=()=>r.result.createObjectStore('f',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}));
  const tx=async(m,f)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction('f',m),s=t.objectStore('f'),r=f(s);t.oncomplete=()=>ok(r?.result);t.onerror=()=>no(t.error)})};
  async function loadOwn(){try{ST.own=(await tx('readonly',s=>s.getAll())||[]).sort((a,b)=>a.at-b.at).map(({id,n,e,at})=>({id,n,e,at,own:1}))}catch(e){console.warn('sfx db',e)}}
  async function addOwn(files){for(const f of files){if(!/^audio\//.test(f.type)&&!/\.(mp3|wav|ogg|m4a|aac|flac|webm|opus)$/i.test(f.name)){toast(`${f.name}: ses dosyası değil`);continue}
      if(f.size>4e6){toast(`${f.name}: en çok 4 MB olabilir`);continue}if(ST.own.length>=16){toast('En çok 16 kendi sesin olabilir');break}
      try{const ctx=ensureCtx(),ab=await f.arrayBuffer();await ctx.decodeAudioData(ab.slice(0));const id='o'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),n=f.name.replace(/\.[^.]+$/,'').slice(0,22)||'Ses';
        await tx('readwrite',s=>s.put({id,n,e:'🔊',at:Date.now(),b:new Blob([ab],{type:f.type||'audio/mpeg'})}));ST.own.push({id,n,e:'🔊',at:Date.now(),own:1});toast(`“${n}” eklendi — sadece bu cihazda saklanır`)}
      catch(e){console.warn(e);toast(`${f.name} açılamadı`)}}
    paintPop()}
  async function delOwn(id){await tx('readwrite',s=>s.delete(id)).catch(()=>{});ST.own=ST.own.filter(x=>x.id!==id);ST.buf.delete(id);for(const k in CF().keys)if(k===id)delete CF().keys[k];save();paintPop()}
  const all=()=>[...BUILT,...ST.own];
  const byId=id=>all().find(x=>x.id===id);
  async function bufOf(id){if(ST.buf.has(id))return ST.buf.get(id);const ctx=ensureCtx();let b;
    if(SYN[id]){const d=norm(SYN[id]());b=ctx.createBuffer(1,d.length,SR);b.copyToChannel(d,0)}
    else{const r=await tx('readonly',s=>s.get(id));if(!r)return null;b=await ctx.decodeAudioData(await r.b.arrayBuffer());
      if(b.duration>20){const n=ctx.createBuffer(b.numberOfChannels,20*b.sampleRate,b.sampleRate);for(let c=0;c<b.numberOfChannels;c++)n.copyToChannel(b.getChannelData(c).subarray(0,n.length),c);b=n}}
    ST.buf.set(id,b);return b}

  /* ── çal ── */
  async function play(id,quiet){const x=byId(id);if(!x||!C.in)return;const cur=ST.play.get(id);if(cur){try{cur.stop()}catch{}return}
    const ctx=ensureCtx(),b=await bufOf(id);if(!b)return;const s=ctx.createBufferSource(),g=ctx.createGain(),lg=ctx.createGain();s.buffer=b;g.gain.value=CF().vol;lg.gain.value=CF().vol*.8;
    s.connect(g);g.connect(L.mg||L.dest);s.connect(lg);lg.connect(ctx.destination);
    const muted=!(L.micOn&&L.raw);if(muted&&L.mg){L.mg.gain.value=0;L.proc.enabled=true}ST.live++;ST.play.set(id,s);paintPop();
    s.onended=()=>{ST.play.delete(id);ST.live=Math.max(0,ST.live-1);if(!ST.live&&L.mg){L.mg.gain.value=1;L.proc.enabled=!!L.micOn}try{g.disconnect();lg.disconnect()}catch{}paintPop()};
    s.start();float('me',x.e);P.forEach(p=>send(p,{t:'fx',e:x.e,n:x.n.slice(0,30)}));if(!quiet)pulse(id)}
  /* gelen efekt: konuşanın kutucuğunda emoji */
  function incoming(p,m){if(typeof m.e!=='string'||m.e.length>8)return;float(p.id,m.e)}
  function float(k,e){if(RM())return;const t=TL.get(k)?.el;if(!t||!t.isConnected)return;const r=t.getBoundingClientRect();
    for(let i=0;i<5;i++){const s=document.createElement('span');s.className='fxf';s.textContent=e;s.setAttribute('aria-hidden','true');
      const x=r.left+r.width*(.3+Math.random()*.4),y=r.bottom-24;s.style.left=x+'px';s.style.top=y+'px';document.body.append(s);const dx=(Math.random()-.5)*90,h=r.height*(.45+Math.random()*.3),sc=.8+Math.random()*.7;
      s.animate([{opacity:0,translate:'0 0',scale:'.4',rotate:'0deg'},{opacity:1,translate:`${dx*.3}px ${-h*.25}px`,scale:String(sc),offset:.18},{opacity:0,translate:`${dx}px ${-h}px`,scale:String(sc*1.1),rotate:`${(Math.random()-.5)*40}deg`}],
        {duration:1500+Math.random()*700,delay:i*90,easing:'cubic-bezier(.2,.7,.3,1)',fill:'both'}).onfinish=()=>s.remove()}}

  /* ── panel ── */
  const kbd=k=>k?(k.length===1?k.toUpperCase():k[0].toUpperCase()+k.slice(1)):'';
  const keyOf=id=>CF().keys[id]||'';
  function padHTML(x){const k=keyOf(x.id),cap=ST.cap===x.id,on=ST.play.has(x.id);
    return`<button class="fx-b${on?' on':''}${cap?' cap':''}" data-fx="${esc(x.id)}" aria-label="${esc(x.n)}${k?' — tuş '+esc(kbd(k)):''}"><i>${x.e}</i><span>${esc(x.n)}</span>${cap?'<kbd class="w">Tuşa bas…</kbd>':k?`<kbd>${esc(kbd(k))}</kbd>`:ST.edit?'<kbd class="n">Tuş yok</kbd>':''}${x.own&&ST.edit?`<em data-fxdel="${esc(x.id)}" role="button" aria-label="${esc(x.n)} sil">×</em>`:''}</button>`}
  function popHTML(){return`<div class="fx-h"><b>Ses efektleri</b><label class="fx-v" data-tip="Ses düzeyi">${ic('wave')}<input type="range" min="0" max="100" value="${Math.round(CF().vol*100)}" aria-label="Efekt ses düzeyi" id="fxVol"></label>
      <button class="fx-e${ST.edit?' on':''}" data-fxedit aria-pressed="${ST.edit}">${ST.edit?'Bitti':'Tuş ata'}</button></div>
    ${!ST.edit&&typeof Vox!=='undefined'?Vox.html():''}
    ${ST.edit?'<p class="fx-n">Bir efekte dokun, sonra atamak istediğin tuşa bas. Silmek için ⌫.</p>':''}
    <div class="fx-g">${BUILT.map(padHTML).join('')}${ST.own.map(padHTML).join('')}<label class="fx-b fx-add"><i>＋</i><span>Ses ekle</span><input type="file" accept="audio/*" multiple hidden id="fxFile"></label></div>
    <p class="fx-f">Herkes duyar. Tuşlar yazı yazmıyorken çalışır. Eklediğin sesler sadece bu cihazda kalır.</p>`}
  function paintPop(){const p=ST.pop;if(!p)return;const f=document.activeElement?.dataset?.fx;p.innerHTML=popHTML();if(f)$(`[data-fx="${CSS.escape(f)}"]`,p)?.focus();wire()}
  function wire(){const p=ST.pop;$('#fxVol',p).addEventListener('input',e=>{CF().vol=e.target.value/100;save()});$('#fxFile',p).addEventListener('change',e=>{addOwn([...e.target.files]);e.target.value=''})}
  function pulse(id){const b=ST.pop&&$(`[data-fx="${CSS.escape(id)}"]`,ST.pop);if(b&&!RM())b.animate([{scale:'1'},{scale:'.9'},{scale:'1.04'},{scale:'1'}],{duration:380,easing:'cubic-bezier(.3,1.4,.5,1)'})}
  function open(btn){if(ST.pop){close();return}const p=document.createElement('div');p.className='fxp';p.setAttribute('role','dialog');p.setAttribute('aria-label','Ses efektleri');ST.pop=p;document.body.append(p);
    paintPop();place(btn);btn?.setAttribute('aria-pressed','true');
    p.addEventListener('click',async e=>{const v=e.target.closest('[data-vox]');if(v){await Vox.set(v.dataset.vox);paintPop();return}
      if(e.target.closest('[data-voxmon]')){if(typeof monSet==='function'){await monSet(!L.monWant);const m=$('[data-a=mon]');if(m)m.setAttribute('aria-checked',!!L.monWant)}paintPop();return}
      const d=e.target.closest('[data-fxdel]');if(d){e.preventDefault();e.stopPropagation();delOwn(d.dataset.fxdel);return}
      if(e.target.closest('[data-fxedit]')){ST.edit=!ST.edit;ST.cap='';paintPop();return}
      const b=e.target.closest('[data-fx]');if(!b)return;const id=b.dataset.fx;if(ST.edit){ST.cap=ST.cap===id?'':id;paintPop();return}play(id)});
    p.addEventListener('contextmenu',e=>{const b=e.target.closest('[data-fx]');if(!b)return;e.preventDefault();ST.edit=true;ST.cap=b.dataset.fx;paintPop()});
    if(!RM())p.animate([{opacity:0,translate:'0 12px',scale:'.96'},{opacity:1,translate:'0 0',scale:'1'}],{duration:320,easing:'cubic-bezier(.2,1.2,.4,1)'});
    setTimeout(()=>addEventListener('pointerdown',outside,true),0)}
  function outside(e){if(!ST.pop)return;if(e.target.closest('.fxp,[data-a=sfx]'))return;close()}
  function place(btn){const p=ST.pop,r=(btn||$('[data-a=sfx]'))?.getBoundingClientRect();if(!p||!r)return;const w=Math.min(420,innerWidth-16);p.style.width=w+'px';
    p.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';p.style.bottom=(innerHeight-r.top+10)+'px'}
  function close(now){const p=ST.pop;if(!p)return;ST.pop=null;ST.cap='';ST.edit=false;removeEventListener('pointerdown',outside,true);$('[data-a=sfx]')?.setAttribute('aria-pressed','false');
    if(now||RM())p.remove();else{p.style.pointerEvents='none';p.animate([{opacity:1},{opacity:0,translate:'0 8px',scale:'.97'}],{duration:160,easing:'ease-in',fill:'forwards'}).onfinish=()=>p.remove();setTimeout(()=>p.remove(),400)}}

  /* ── tuşlar ── */
  addEventListener('keydown',e=>{if(!C.in||e.ctrlKey||e.metaKey||e.altKey||typeof Atis!=='undefined'&&Atis.capturing()||typeof Masa!=='undefined'&&Masa.rec?.())return;const k=(e.key||'').toLowerCase();
    if(ST.cap){e.preventDefault();e.stopImmediatePropagation();if(k==='escape'){ST.cap='';paintPop();return}
      if(k==='backspace'||k==='delete'){delete CF().keys[ST.cap];save();ST.cap='';paintPop();return}
      if(BAN.has(k)||k.length>3&&!/^f\d{1,2}$/.test(k)){toast('Bu tuş atanamaz — harf, rakam ya da F tuşu seç');return}
      for(const id in CF().keys)if(CF().keys[id]===k)delete CF().keys[id];CF().keys[ST.cap]=k;save();if(typeof Atis!=='undefined')Atis.freeKey(k);const n=byId(ST.cap)?.n;ST.cap='';paintPop();toast(`“${n}” → ${kbd(k)}`);return}
    if(e.key==='Escape'&&ST.pop){e.stopPropagation();close();return}
    if(e.repeat||e.target.closest?.('input,textarea,select,[contenteditable]'))return;
    for(const id in CF().keys)if(CF().keys[id]===k&&byId(id)){e.preventDefault();play(id);return}},true);
  addEventListener('resize',()=>{if(ST.pop)place()});

  loadOwn();
  /* /efekt [ad] — görüşmede herkese çalar; görüşme dışında sadece sana (önizleme). Ad yoksa rastgele troll sesi. */
  const TROLL=['hurda','air','boom','pipe','bruh','cricket','dun','womp','horn'];
  async function troll(a){const q=String(a||'').toLocaleLowerCase('tr').trim();const id=q?(all().find(x=>x.id===q||x.n.toLocaleLowerCase('tr').includes(q))?.id||TROLL.find(k=>k.startsWith(q))):TROLL[Math.random()*TROLL.length|0];
    if(!id){toast('Böyle bir efekt yok — hurda, air, boom, pipe, bruh, cricket, dun');return}
    if(C.in){play(id);return}const ctx=ensureCtx();if(ctx.state==='suspended')await ctx.resume().catch(()=>{});const b=await bufOf(id);if(!b)return;const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;g.gain.value=CF().vol;s.connect(g).connect(ctx.destination);s.start();toast(byId(id).e+' '+byId(id).n+' — görüşmede herkes duyar')}
  /* bir tuş tek işe bakar: Ekrana at (atis.js) alınca buradan düşer; eski sahibinin adını döndürür */
  const freeKey=k=>{let n='';for(const id in CF().keys)if(CF().keys[id]===k){n=byId(id)?.n||'';delete CF().keys[id]}if(n)save();return n};
  return{open,close,play,freeKey,kbd,okKey:k=>!BAN.has(k)&&!(k.length>3&&!/^f\d{1,2}$/.test(k)),incoming,troll,TROLL,isOpen:()=>!!ST.pop,stopAll:()=>{ST.play.forEach(s=>{try{s.stop()}catch{}});close(true)},__t:ST}})();
