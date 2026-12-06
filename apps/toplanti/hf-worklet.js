/* Toplantı — yapay zekâ gürültü engellemenin (GTCRN, 16 kHz model) kestiği tiz sesleri geri getirir.
   giriş 0: temizlenmiş ses (8 kHz'e kadar) · giriş 1: aynı gecikmeyle hizalanmış ham sesin 8 kHz üstü.
   Konuşma varken (temiz seste enerji) tizi açar, sessizlikte kapatır → gürültü geri gelmez, ses "telefon" gibi boğuk kalmaz. */
class HfRestore extends AudioWorkletProcessor{
  constructor(){super();this.env=0;this.g=0;const sr=sampleRate;this.a=Math.exp(-1/(sr*.02));this.r=Math.exp(-1/(sr*.18));this.ga=Math.exp(-1/(sr*.008));this.gr=Math.exp(-1/(sr*.12))}
  process(ins,outs){const a=ins[0]?.[0],h=ins[1]?.[0],o=outs[0]?.[0];if(!o)return true;
    if(!a){o.fill(0);return true}
    for(let i=0;i<o.length;i++){const x=a[i],p=x*x;this.env=p>this.env?this.a*this.env+(1-this.a)*p:this.r*this.env+(1-this.r)*p;
      const db=10*Math.log10(this.env+1e-12),t=db<=-50?0:db>=-38?1:(db+50)/12;
      this.g=t>this.g?this.ga*this.g+(1-this.ga)*t:this.gr*this.g+(1-this.gr)*t;
      o[i]=x+(h?h[i]*this.g:0)}
    return true}}
registerProcessor('toplanti-hf',HfRestore);
