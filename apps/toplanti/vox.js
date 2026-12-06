/* Toplantı — ses değiştirici (Vox). Mikrofon zincirinde gürültü engellemeden SONRA, sınırlayıcıdan ÖNCE durur:
   L.fxIn → [vox-worklet: perde/titreşim/robot/çatlak] → [eşitleyici] → [yankı (konvolüsyon)] → L.fxOut.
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
    {k:'sincap',e:'🐿️',n:'Sincap',p:{pitch:1.7},eq:[['highpass',280]]},
    {k:'robot',e:'🤖',n:'Robot',p:{ring:60,rmix:1,bits:6},eq:[['peaking',1500,4,1.2],['highpass',150]],rev:[.25,.08]},
    {k:'uzayli',e:'👽',n:'Uzaylı',p:{pitch:1.3,vib:.035,vibr:7,ring:28,rmix:.45},rev:[.8,.2]},
    {k:'telsiz',e:'📻',n:'Telsiz',p:{drive:.45,hold:3,bits:8},eq:[['highpass',550],['lowpass',2700],['peaking',1400,5,1.4]]},
    {k:'hayalet',e:'👻',n:'Hayalet',p:{pitch:.8,vib:.02,vibr:4},eq:[['highpass',260]],rev:[3,.5]},
    {k:'magara',e:'🦇',n:'Mağara',rev:[3.5,.42]}];
  const ST={k:null,nodes:[],w:null,ctx:null,imp:{},seq:0};
  const key=()=>{if(ST.k===null){ST.k=lsg('toplanti:vox','none');if(!PRE.find(x=>x.k===ST.k))ST.k='none'}return ST.k};
  const cur=()=>PRE.find(x=>x.k===key())||PRE[0];
  function impulse(ctx,t){const id=t.toFixed(2);if(ST.imp[id]&&ST.ctx===ctx)return ST.imp[id];const n=Math.round(ctx.sampleRate*t),b=ctx.createBuffer(2,n,ctx.sampleRate);
    for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++){const k=i/n;d[i]=(Math.random()*2-1)*Math.pow(1-k,2.2)*(i<ctx.sampleRate*.004?i/(ctx.sampleRate*.004):1)}}
    return ST.imp[id]=b}
  /* zinciri kur: fi → … → fo. Önceki düğümleri söker. */
  async function wire(ctx,fi,fo){if(ST.ctx!==ctx){ST.ctx=ctx;ST.w=null;ST.imp={}}
    const P=cur(),seq=++ST.seq;
    if(P.p&&!ctx._vox){await ctx.audioWorklet.addModule('vox-worklet.js?v=2');ctx._vox=1}
    if(seq!==ST.seq)return; /* bu arada başka seçim yapıldı */
    ST.nodes.forEach(n=>{try{n.disconnect()}catch{}});ST.nodes=[];try{fi.disconnect()}catch{}
    if(P.k==='none'){fi.connect(fo);return}
    let last=fi;const add=n=>{last.connect(n);ST.nodes.push(n);last=n;return n};
    if(P.p){const w=new AudioWorkletNode(ctx,'toplanti-vox',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1],channelCount:1,channelCountMode:'explicit'});w.onprocessorerror=e=>console.warn('vox işlemci hatası',e);w.port.postMessage(P.p);add(w)}
    for(const [t,f,g,q] of P.eq||[]){const b=ctx.createBiquadFilter();b.type=t;b.frequency.value=f;if(g!=null&&/shelf|peaking/.test(t))b.gain.value=g;if(q)b.Q.value=q;else if(/pass/.test(t))b.Q.value=.7;add(b)}
    if(P.rev){const [t,wet]=P.rev,dry=ctx.createGain(),cv=ctx.createConvolver(),wg=ctx.createGain(),mx=ctx.createGain();dry.gain.value=1-wet*.5;wg.gain.value=wet*1.6;cv.buffer=impulse(ctx,t);
      cv.channelCount=1;cv.channelCountMode='explicit';last.connect(dry);last.connect(cv);cv.connect(wg);dry.connect(mx);wg.connect(mx);ST.nodes.push(dry,cv,wg,mx);last=mx}
    last.connect(fo)}
  async function set(k){ST.k=k;lss('toplanti:vox',k);if(typeof L!=='undefined'&&L.fxIn&&L.ctx)await wire(L.ctx,L.fxIn,L.fxOut).catch(e=>console.warn('vox',e));
    try{bcast()}catch{}}
  function html(){const c=key(),P=cur(),mon=typeof L!=='undefined'&&!!L.monWant;
    return`<div class="vx"><div class="vx-h"><b>Sesin</b><span>${P.k==='none'?'Değiştirilmiyor':esc(P.e+' '+P.n)}</span>
      <button class="vx-m${mon?' on':''}" data-voxmon aria-pressed="${mon}" data-tip="Kendi sesini duy — kulaklıkla">${mon?'Dinliyorsun':'Kendini duy'}</button></div>
      <div class="vx-g" role="radiogroup" aria-label="Ses değiştirici">${PRE.map(x=>`<button class="vx-b${x.k===c?' on':''}" role="radio" aria-checked="${x.k===c}" data-vox="${x.k}" ${x.d?`data-tip="${esc(x.d)}"`:''}><i>${x.e}</i><span>${esc(x.n)}</span></button>`).join('')}</div></div>`}
  return{PRE,wire,set,html,key,cur}})();
