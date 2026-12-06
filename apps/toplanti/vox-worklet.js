/* Toplantı — ses değiştirici ('toplanti-vox'): perde kaydırma (iki okuma kafalı gecikme hattı, sin² çapraz geçiş),
   titreşim (vibrato), halka modülasyonu (robot), sertleştirme (çatlak/kalın ses), bit azaltma (eski telsiz).
   Ayarlar port'tan gelir: {pitch, vib, vibr, ring, rmix, drive, bits, hold}. */
class Vox extends AudioWorkletProcessor{
  constructor(){super();this.N=1<<15;this.m=this.N-1;this.b=new Float32Array(this.N);this.w=0;this.W=Math.round(sampleRate*.045);
    this.ph=0;this.vp=0;this.rp=0;this.hc=0;this.hv=0;this.ev=0;this.set({});this.port.onmessage=e=>this.set(e.data||{})}
  set(p){this.p=Object.assign({pitch:1,vib:0,vibr:5,ring:0,rmix:0,drive:0,bits:0,hold:0},p)}
  rd(d){const b=this.b,m=this.m,x=this.w-d,i=Math.floor(x),f=x-i;return b[i&m]*(1-f)+b[(i+1)&m]*f}
  process(ins,outs){const x=ins[0]?.[0],o=outs[0]?.[0];if(!o)return true;if(!x){o.fill(0);return true}
    const P=this.p,W=this.W,sr=sampleRate,TP=2*Math.PI,shift=P.pitch!==1||P.vib>0,pre=1+P.drive*18,norm=.3/Math.tanh(pre*.3),q=P.bits?Math.pow(2,P.bits-1):0;
    for(let i=0;i<x.length;i++){this.b[this.w&this.m]=x[i];let y=x[i];
      if(shift){let r=P.pitch;if(P.vib){this.vp+=TP*P.vibr/sr;if(this.vp>TP)this.vp-=TP;r*=1+P.vib*Math.sin(this.vp)}
        this.ph+=(1-r)/W;this.ph-=Math.floor(this.ph);const p2=(this.ph+.5)%1,g1=Math.sin(Math.PI*this.ph),g2=Math.sin(Math.PI*p2);
        y=this.rd(this.ph*W+2)*g1*g1+this.rd(p2*W+2)*g2*g2}
      if(P.rmix){this.rp+=TP*P.ring/sr;if(this.rp>TP)this.rp-=TP;y*=1-P.rmix+P.rmix*Math.sin(this.rp)}
      if(P.drive)y=Math.tanh(pre*y)*norm;
      if(P.hold>1){if(this.hc++%P.hold===0)this.hv=y;y=this.hv}
      if(q){const a=Math.abs(y);this.ev=a>this.ev?a:this.ev*.9997+1e-6;const k=q/Math.max(this.ev,1e-3);y=Math.round(y*k)/k} /* basamak sesin o anki düzeyine göre: sessiz mikrofonda ses sıfıra yuvarlanmasın */
      o[i]=y;this.w++}
    if(this.w>1e9)this.w&=this.m;
    return true}}
registerProcessor('toplanti-vox',Vox);
