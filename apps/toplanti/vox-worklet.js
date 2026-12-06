/* Toplantı — ses değiştirici ('toplanti-vox'): perde kaydırma (WSOLA: okuma kafası sınıra gelince yeni yeri ses dalgasıyla en iyi
   örtüşen noktadan seçilir → eski yöntemdeki saniyede ~15 “tırtık/titreme” yok; kısa çapraz geçiş), titreşim (vibrato),
   halka modülasyonu (robot), sertleştirme (çatlak/kalın ses), bit azaltma (eski telsiz),
   telsiz sesleri: konuşma başlayınca/bitince “kşşt” (sq), bitişte onay bipi (beep), Apollo tarzı başlama/bitiş tonları (quin), konuşurken cızırtı (hiss).
   Ayarlar port'tan gelir: {pitch, vib, vibr, ring, rmix, drive, bits, hold, sq, beep, quin, hiss}. */
class Vox extends AudioWorkletProcessor{
  constructor(){super();this.N=1<<15;this.m=this.N-1;this.b=new Float32Array(this.N);this.w=0;const sr=sampleRate;
    this.J=Math.round(sr*.026);this.S=Math.round(sr*.0085);this.CF=Math.round(sr*.012);this.L=Math.round(sr*.006); /* sıçrama, arama (±1 periyot ~118 Hz), geçiş, benzerlik penceresi */
    this.dA=0;this.dB=0;this.cf=-1;this.vp=0;this.rp=0;this.hc=0;this.hv=0;this.ev=0;
    this.env=0;this.open=false;this.cnt=0;this.q=[];this.rs=22222;this.tp=0;this.set({});this.port.onmessage=e=>this.set(e.data||{})}
  set(p){this.p=Object.assign({pitch:1,vib:0,vibr:5,ring:0,rmix:0,drive:0,bits:0,hold:0,sq:0,beep:0,quin:0,hiss:0},p);this.dA=0;this.cf=-1;this.q=[]}
  /* base çevresinde, şu an okunan yerle en çok örtüşen gecikmeyi bul (normalize çapraz ilinti) */
  best(base){const b=this.b,m=this.m,w=this.w,a=Math.round(this.dA),L=this.L,S=this.S,lo=Math.max(2,base-S),hi=Math.min(this.N-L-8,base+S);
    const sc=d=>{let c=0,e=1e-9;for(let j=0;j<L;j+=2){const y=b[(w-d-j)&m];c+=b[(w-a-j)&m]*y;e+=y*y}return c/Math.sqrt(e)};
    let bd=Math.min(hi,Math.max(lo,base)),bv=-1e9;for(let d=lo;d<=hi;d+=3){const v=sc(d);if(v>bv){bv=v;bd=d}}
    for(let d=Math.max(lo,bd-2);d<=Math.min(hi,bd+2);d++){const v=sc(d);if(v>bv){bv=v;bd=d}}return bd}
  noise(){let x=this.rs;x^=x<<13;x^=x>>>17;x^=x<<5;this.rs=x;return(x>>>0)/2147483648-1}
  /* telsiz sesleri sırası: [tür n=gürültü|t=ton, frekans, örnek sayısı, genlik] */
  cue(on){const sr=sampleRate,P=this.p,add=(k,f,s,a)=>this.q.push({k,f,n:Math.round(s*sr),N:Math.round(s*sr),a});
    if(on){if(P.quin)add('t',2525,.25,.22);if(P.sq)add('n',0,.07,.22)}
    else{if(P.quin)add('t',2475,.25,.22);if(P.beep){add('t',1000,.07,.2);add('g',0,.03,0);add('t',1400,.09,.2)}if(P.sq)add('n',0,.17,.3)}}
  rd(d){const b=this.b,m=this.m,x=this.w-d,i=Math.floor(x),f=x-i;return b[i&m]*(1-f)+b[(i+1)&m]*f}
  process(ins,outs){const x=ins[0]?.[0],o=outs[0]?.[0];if(!o)return true;if(!x){o.fill(0);return true}
    const P=this.p,sr=sampleRate,TP=2*Math.PI,shift=P.pitch!==1||P.vib>0,pre=1+P.drive*18,norm=.3/Math.tanh(pre*.3),q=P.bits?Math.pow(2,P.bits-1):0,radio=P.sq||P.beep||P.quin||P.hiss;
    for(let i=0;i<x.length;i++){this.b[this.w&this.m]=x[i];let y=x[i];
      if(shift){let r=P.pitch;if(P.vib){this.vp+=TP*P.vibr/sr;if(this.vp>TP)this.vp-=TP;r*=1+P.vib*Math.sin(this.vp)}
        const dv=1-r,Dmin=4+this.S+Math.ceil(this.CF*Math.max(0,r-1)),Dmax=Dmin+2*this.J+Math.ceil(this.CF*Math.max(0,1-r));
        if(!this.dA)this.dA=Dmin+this.J;this.dA+=dv;if(this.cf>=0)this.dB+=dv;
        if(this.cf<0&&(this.dA<Dmin||this.dA>Dmax)){const base=Math.round(this.dA<Dmin?this.dA+this.J:this.dA-this.J);this.dB=this.best(base)+(this.dA-Math.round(this.dA));this.cf=0}
        if(this.cf>=0){const g=.5-.5*Math.cos(Math.PI*this.cf/this.CF);y=this.rd(this.dA)*(1-g)+this.rd(this.dB)*g;if(++this.cf>=this.CF){this.dA=this.dB;this.cf=-1}}
        else y=this.rd(this.dA)}
      if(P.rmix){this.rp+=TP*P.ring/sr;if(this.rp>TP)this.rp-=TP;y*=1-P.rmix+P.rmix*Math.sin(this.rp)}
      if(P.drive)y=Math.tanh(pre*y)*norm;
      if(P.hold>1){if(this.hc++%P.hold===0)this.hv=y;y=this.hv}
      if(q){const a=Math.abs(y);this.ev=a>this.ev?a:this.ev*.9997+1e-6;const k=q/Math.max(this.ev,1e-3);y=Math.round(y*k)/k} /* basamak sesin o anki düzeyine göre: sessiz mikrofonda ses sıfıra yuvarlanmasın */
      if(radio){const a=Math.abs(x[i]);this.env=a>this.env?a:this.env*.9993;
        if(!this.open){if(this.env>.035){if(++this.cnt>sr*.03){this.open=true;this.cnt=0;this.cue(true)}}else this.cnt=0}
        else{if(this.env<.012){if(++this.cnt>sr*.4){this.open=false;this.cnt=0;this.cue(false)}}else this.cnt=0}
        if(this.open&&P.hiss)y+=this.noise()*P.hiss;
        const c=this.q[0];if(c){const k=1-(c.N-c.n)/c.N,fade=Math.min(1,(c.N-c.n)/(sr*.004),c.n/(sr*.004));
          if(c.k==='t'){this.tp+=TP*c.f/sr;if(this.tp>TP)this.tp-=TP;y+=Math.sin(this.tp)*c.a*fade}else if(c.k==='n')y+=this.noise()*c.a*(.35+.65*k)*fade;
          if(--c.n<=0)this.q.shift()}}
      o[i]=y;this.w++}
    if(this.w>1e9)this.w&=this.m;
    return true}}
registerProcessor('toplanti-vox',Vox);
