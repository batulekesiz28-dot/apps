/* Toplantı — gürültü engellemeden SONRA ses düzeltici ('toplanti-post').
   giriş 0: temizlenmiş ses · giriş 1 (isteğe bağlı): ham sesin 8 kHz üstü (GTCRN 16 kHz model → tizler kaybolur) · giriş 2: ham ses (aynı gecikmeyle).
   1) Seviye koruması: gürültü engelleme konuşmayı da kısarsa, ham sesteki KONUŞMA gücüne (gürültü tabanı çıkarılmış) göre geri yükseltir.
      Sadece konuşurken ayarlanır, susunca kazanç olduğu yerde kalır → gürültü büyütülmez. Asla kısmaz (en az 1×), en çok +8 dB (fazlası kalıntıları da büyütüp sesi bozuyordu).
   2) Tiz geri getirme: konuşma varken ham sesin tizini ekler, sessizlikte kapatır.
   3) Yumuşak sınırlayıcı: yükseltilen ses patlamasın. */
class Post extends AudioWorkletProcessor{
  constructor(){super();const sr=sampleRate,B=128;
    this.env=0;this.g=0;this.a=Math.exp(-1/(sr*.02));this.r=Math.exp(-1/(sr*.18));this.ga=Math.exp(-1/(sr*.008));this.gr=Math.exp(-1/(sr*.12));
    this.sD=0;this.sR=0;this.nR=-1;this.G=1;this.bs=Math.exp(-B/(sr*.3));this.bg=Math.exp(-B/(sr*.6));this.nUp=Math.pow(10,2.5/10*B/sr);
    this.port.onmessage=e=>{if(e.data==='stat')this.port.postMessage({G:this.G,sD:this.sD,sR:this.sR,nR:this.nR})}}
  process(ins,outs){const a=ins[0]?.[0],h=ins[1]?.[0],w=ins[2]?.[0],o=outs[0]?.[0];if(!o)return true;
    if(!a){o.fill(0);return true}
    const n=o.length;let pD=0,pR=0;for(let i=0;i<n;i++){pD+=a[i]*a[i];if(w)pR+=w[i]*w[i]}pD/=n;pR/=n;
    /* seviye koruması (blok başına) */
    const G0=this.G;
    if(w){this.sD=this.bs*this.sD+(1-this.bs)*pD;this.sR=this.bs*this.sR+(1-this.bs)*pR;
      if(this.nR<0)this.nR=this.sR;else this.nR=Math.min(this.nR*this.nUp,this.sR);
      const sp=10*Math.log10(this.sD+1e-12)>-55&&this.sR>2.5*this.nR+1e-10;
      if(sp){const t=Math.min(2.51,Math.max(1,Math.sqrt(Math.max(this.sR-this.nR,0)/(this.sD+1e-12))));this.G=this.bg*this.G+(1-this.bg)*t}}
    const G1=this.G;
    for(let i=0;i<n;i++){const x=a[i],p=x*x;this.env=p>this.env?this.a*this.env+(1-this.a)*p:this.r*this.env+(1-this.r)*p;
      const db=10*Math.log10(this.env+1e-12),t=db<=-50?0:db>=-38?1:(db+50)/12;
      this.g=t>this.g?this.ga*this.g+(1-this.ga)*t:this.gr*this.g+(1-this.gr)*t;
      const G=G0+(G1-G0)*i/n;let y=x*G+(h?h[i]*this.g:0);
      const m=Math.abs(y);if(m>.9)y=Math.sign(y)*(.9+.1*Math.tanh((m-.9)/.1));o[i]=y}
    return true}}
registerProcessor('toplanti-post',Post);
