/* Toplantı — ses değiştirici (Vox). Mikrofon zincirinde gürültü engellemeden SONRA, sınırlayıcıdan ÖNCE durur:
   L.fxIn → [vox-worklet: perde/titreşim/robot/çatlak/telsiz sesleri] → [eşitleyici] → [eko (geri beslemeli gecikme)] → [yankı (konvolüsyon)] → L.fxOut.
   Ön ayar: g grup (kar|tel|yer), p worklet, eq [[tür,Hz,dB,Q]], echo [sn, geri besleme, karışım, alçak geçiren Hz], rev [sn, ıslaklık, ton 0 koyu..1 parlak].
   Kimsenin gerçek sesinin kopyası DEĞİL — karakter tarzı sesler (perde + tını + oda). Seçim bu cihazda: toplanti:vox.
   Global const (window'a yazılmaz); ana betikteki L, lsg, lss, monSet çalışırken kullanılır. */
const Vox=(()=>{
  const PRE=[
    {k:'none',e:'🙂',n:'Normal'},
    {k:'kovboy',e:'🤠',n:'Kanun kaçağı',d:'Derin, çatlak, yorgun Vahşi Batı sesi',p:{pitch:.85,drive:.22},eq:[['lowshelf',170,5],['peaking',2600,3,1],['lowpass',7200]],rev:[.35,.07]},
    {k:'serseri',e:'😎',n:'Sokak tipi',d:'Biraz kalın, net, özgüvenli',p:{pitch:.93,drive:.1},eq:[['lowshelf',150,3],['peaking',1900,3,1],['highshelf',8000,2]]},
    {k:'anlatici',e:'🎙️',n:'Belgesel anlatıcısı',d:'Sıcak, kalın, radyo gibi',p:{pitch:.9},eq:[['lowshelf',130,5],['peaking',3500,2,1]],rev:[.5,.06]},
    {k:'kalin',e:'🗿',n:'Daha kalın',p:{pitch:.82},eq:[['peaking',3000,2.5,1]]},
    {k:'ince',e:'🎈',n:'Daha ince',p:{pitch:1.25},eq:[['lowshelf',200,-3]]},
    {k:'canavar',e:'👹',n:'Canavar',p:{pitch:.62,drive:.4},eq:[['lowshelf',120,6],['lowpass',5000]],rev:[1.2,.22]},
    {k:'sincap',e:'🐿️',n:'Sincap',d:'Minik, hızlı, cıvıl cıvıl',p:{pitch:1.6},eq:[['highpass',230],['peaking',3200,2,1],['lowshelf',300,-2]]},
    {k:'robot',e:'🤖',n:'Robot',p:{ring:60,rmix:1,bits:6},eq:[['peaking',1500,4,1.2],['highpass',150]],rev:[.25,.08]},
    {k:'uzayli',e:'👽',n:'Uzaylı',p:{pitch:1.3,vib:.035,vibr:7,ring:28,rmix:.45},rev:[.8,.2]},
    {k:'hayalet',e:'👻',n:'Hayalet',p:{pitch:.8,vib:.02,vibr:4},eq:[['highpass',260]],rev:[3,.5]},
    /* telsiz ve telefon: konuşmaya başlayınca/bitince kşşt, bip, Apollo tonları */
    {k:'telsiz',g:'tel',e:'📻',n:'Telsiz',d:'Cızırtılı eski telsiz, başta ve sonda kşşt',p:{drive:.45,hold:3,bits:8,sq:1,hiss:.012},eq:[['highpass',550],['lowpass',2700],['peaking',1400,5,1.4]]},
    {k:'polis',g:'tel',e:'🚓',n:'Polis telsizi',d:'Dar, sert, kşşt ile açılıp kapanır',p:{drive:.55,bits:9,sq:1,hiss:.018},eq:[['highpass',450],['lowpass',3000],['peaking',1800,4,1.2]]},
    {k:'walkie',g:'tel',e:'📟',n:'El telsizi',d:'Çocuk telsizi: bozuk, bitince “tamam” bipi',p:{drive:.65,hold:2,bits:7,sq:1,beep:1,hiss:.022},eq:[['highpass',650],['lowpass',2400],['peaking',1300,6,1.5]]},
    {k:'astronot',g:'tel',e:'🧑‍🚀',n:'Astronot',d:'Uzaydan bağlantı: başta ve sonda bip tonları',p:{drive:.25,bits:9,quin:1,hiss:.01},eq:[['highpass',350],['lowpass',3000],['peaking',2200,3,1]],rev:[.3,.05,.6]},
    {k:'pilot',g:'tel',e:'✈️',n:'Pilot anonsu',d:'Kabin hoparlörü, hafif yankı',p:{drive:.2},eq:[['highpass',300],['lowpass',3600],['peaking',2500,3,1]],rev:[.6,.12,.6]},
    {k:'telefon',g:'tel',e:'☎️',n:'Eski telefon',d:'Ahize sesi, dar ve kalın',p:{drive:.3,bits:10},eq:[['highpass',350],['lowpass',3200],['peaking',1000,4,1]]},
    /* mekânlar: yankı ve eko */
    {k:'magara',g:'yer',e:'🦇',n:'Mağara',d:'Derin, karanlık, sesin geri döner',echo:[.32,.32,.22,2200],rev:[3.8,.42,.3]},
    {k:'dag',g:'yer',e:'🏔️',n:'Dağ yankısı',d:'Sözlerin vadide tekrar tekrar yankılanır',echo:[.55,.48,.4,3000],rev:[1.4,.18,.5]},
    {k:'kuyu',g:'yer',e:'🕳️',n:'Kuyu',d:'Dar ve metalik, içinden konuşuyor gibi',echo:[.028,.7,.45,4200],rev:[2.2,.32,.4]},
    {k:'tunel',g:'yer',e:'🚇',n:'Tünel',d:'Beton tünel, kısa geri dönüş',echo:[.11,.3,.3,5000],rev:[1.8,.33,.6]},
    {k:'katedral',g:'yer',e:'⛪',n:'Katedral',d:'Çok uzun, aydınlık yankı',rev:[5.5,.45,.85]},
    {k:'banyo',g:'yer',e:'🛁',n:'Banyo',d:'Fayanslı küçük oda',rev:[.9,.38,1],eq:[['peaking',2400,2,1]]}];
  const GR=[['kar','Karakterler'],['tel','Telsiz ve telefon'],['yer','Mekânlar']];
  const ST={k:null,nodes:[],w:null,ctx:null,imp:{},seq:0};
  const key=()=>{if(ST.k===null){ST.k=lsg('toplanti:vox','none');if(!PRE.find(x=>x.k===ST.k))ST.k='none'}return ST.k};
  const cur=()=>PRE.find(x=>x.k===key())||PRE[0];
  /* yapay oda: sönen gürültü; ton küçüldükçe gürültü süzülür (mağara koyu, banyo parlak) ve yüksekler daha çabuk söner */
  function impulse(ctx,t,tone=1){const id=t.toFixed(2)+'|'+tone;if(ST.imp[id]&&ST.ctx===ctx)return ST.imp[id];const sr=ctx.sampleRate,n=Math.round(sr*t),b=ctx.createBuffer(2,n,sr);
    for(let c=0;c<2;c++){const d=b.getChannelData(c);let lp=0;for(let i=0;i<n;i++){const k=i/n,a=Math.min(1,tone*tone*(1-.7*k)+.02);lp+=a*((Math.random()*2-1)-lp);
        d[i]=lp*(tone<1?1.6:1)*Math.pow(1-k,2.2)*(i<sr*.004?i/(sr*.004):1)}}
    return ST.imp[id]=b}
  /* zinciri kur: fi → … → fo. Önceki düğümleri söker. */
  async function wire(ctx,fi,fo){if(ST.ctx!==ctx){ST.ctx=ctx;ST.w=null;ST.imp={}}
    const P=cur(),seq=++ST.seq;
    if(P.p&&!ctx._vox){await ctx.audioWorklet.addModule('vox-worklet.js?v=3');ctx._vox=1}
    if(seq!==ST.seq)return; /* bu arada başka seçim yapıldı */
    ST.nodes.forEach(n=>{try{n.disconnect()}catch{}});ST.nodes=[];try{fi.disconnect()}catch{}
    if(P.k==='none'){fi.connect(fo);return}
    let last=fi;const add=n=>{last.connect(n);ST.nodes.push(n);last=n;return n};
    if(P.p){const w=new AudioWorkletNode(ctx,'toplanti-vox',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1],channelCount:1,channelCountMode:'explicit'});w.onprocessorerror=e=>console.warn('vox işlemci hatası',e);w.port.postMessage(P.p);add(w)}
    for(const [t,f,g,q] of P.eq||[]){const b=ctx.createBiquadFilter();b.type=t;b.frequency.value=f;if(g!=null&&/shelf|peaking/.test(t))b.gain.value=g;if(q)b.Q.value=q;else if(/pass/.test(t))b.Q.value=.7;add(b)}
    if(P.echo){const [dt,fb,mix,lp]=P.echo,dl=ctx.createDelay(1.5),fg=ctx.createGain(),lf=ctx.createBiquadFilter(),wg=ctx.createGain(),mx=ctx.createGain();
      dl.delayTime.value=dt;fg.gain.value=fb;lf.type='lowpass';lf.frequency.value=lp||4000;wg.gain.value=mix;
      last.connect(mx);last.connect(dl);dl.connect(lf);lf.connect(fg);fg.connect(dl);lf.connect(wg);wg.connect(mx);ST.nodes.push(dl,fg,lf,wg,mx);last=mx}
    if(P.rev){const [t,wet,tone]=P.rev,dry=ctx.createGain(),cv=ctx.createConvolver(),wg=ctx.createGain(),mx=ctx.createGain();dry.gain.value=1-wet*.5;wg.gain.value=wet*1.6;cv.buffer=impulse(ctx,t,tone??1);
      cv.channelCount=1;cv.channelCountMode='explicit';last.connect(dry);last.connect(cv);cv.connect(wg);dry.connect(mx);wg.connect(mx);ST.nodes.push(dry,cv,wg,mx);last=mx}
    last.connect(fo)}
  async function set(k){ST.k=k;lss('toplanti:vox',k);if(typeof L!=='undefined'&&L.fxIn&&L.ctx)await wire(L.ctx,L.fxIn,L.fxOut).catch(e=>console.warn('vox',e));
    try{bcast()}catch{}}
  function html(){const c=key(),P=cur(),mon=typeof L!=='undefined'&&!!L.monWant;
    return`<div class="vx"><div class="vx-h"><b>Sesin</b><span>${P.k==='none'?'Değiştirilmiyor':esc(P.e+' '+P.n)}</span>
      <button class="vx-m${mon?' on':''}" data-voxmon aria-pressed="${mon}" data-tip="Kendi sesini duy — kulaklıkla">${mon?'Dinliyorsun':'Kendini duy'}</button></div>
      ${GR.map(([g,gn])=>`<p class="vx-gh" id="vxg-${g}">${gn}</p><div class="vx-g" role="radiogroup" aria-labelledby="vxg-${g}">${PRE.filter(x=>(x.g||'kar')===g).map(x=>`<button class="vx-b${x.k===c?' on':''}" role="radio" aria-checked="${x.k===c}" data-vox="${x.k}" ${x.d?`data-tip="${esc(x.d)}"`:''}><i>${x.e}</i><span>${esc(x.n)}</span></button>`).join('')}</div>`).join('')}</div>`}
  return{PRE,wire,set,html,key,cur}})();
