/* Toplantı — stüdyo ses işlemcisi 'toplanti-studio' (2026-12-10).
   Dizüstü/kulaklık mikrofonunu “uzaktan, odada” duyuran şey çoğunlukla oda yankısının kelime aralarındaki kuyruğudur.
   1) Aşağı genişletici (expander): konuşma bitince seviye düşer düşmez kalan yankı/uğultu 1:2.5 oranında daha da kısılır (en çok −20 dB),
      konuşma sırasında hiç dokunmaz → ses kuru, yakın. Kapı (gate) gibi kesmez; yumuşak iner, yumuşak kalkar.
   2) Harmonik parlatıcı (exciter): 3 kHz üstü kopyası hafifçe doyurulup (tanh) eklenir → yayın mikrofonlarındaki “canlılık”, sıkıştırılmış Opus'ta bile net.
   2026-12-07: “yapay” şikayeti → yumuşatıldı: thr −50, ratio 1.6, en çok −8 dB, 150 ms bekleme + 300 ms yavaş iniş (kelime sonları/nefes kesilmez),
   parlatıcı neredeyse kapalı (0.025, daha az doyum) — tanh bozulması tizde cızırtı/yapaylık yapıyordu.
   Parametreler: thr (dBFS, varsayılan −50), ratio (1.6), floor (−8 dB), ex (parlatıcı karışımı, 0.025). */
class Studio extends AudioWorkletProcessor{
  static get parameterDescriptors(){return[{name:'thr',defaultValue:-50},{name:'ratio',defaultValue:1.6},{name:'floor',defaultValue:-8},{name:'ex',defaultValue:.025,minValue:0,maxValue:.5}]}
  constructor(){super();this.e=1e-6;this.g=1;this.lp=0;this.hold=0;
    const sr=sampleRate;this.aA=Math.exp(-1/(sr*.002));this.aR=Math.exp(-1/(sr*.025));this.gA=Math.exp(-1/(sr*.004));this.gR=Math.exp(-1/(sr*.3));this.hp=Math.exp(-2*Math.PI*3000/sr);this.holdN=Math.round(sr*.15)}
  process(ins,outs,P){const i=ins[0],o=outs[0];if(!i||!i[0]){return true}
    const x=i[0],y=o[0],thr=P.thr[0],R=P.ratio[0],fl=P.floor[0],ex=P.ex[0];
    for(let n=0;n<x.length;n++){const s=x[n],p=s*s;
      this.e=p>this.e?this.aA*this.e+(1-this.aA)*p:this.aR*this.e+(1-this.aR)*p;
      const db=10*Math.log10(this.e+1e-12);let tg=1;
      if(db>=thr)this.hold=this.holdN;else if(this.hold>0)this.hold--;else{const r=Math.max(fl,(db-thr)*(R-1));tg=Math.pow(10,r/20)}
      this.g=tg>this.g?this.gA*this.g+(1-this.gA)*tg:this.gR*this.g+(1-this.gR)*tg;
      this.lp=this.hp*this.lp+(1-this.hp)*s;const h=s-this.lp,sat=Math.tanh(h*2)*.5;
      y[n]=(s+sat*ex*4)*this.g}
    for(let c=1;c<o.length;c++)o[c].set(y);return true}}
registerProcessor('toplanti-studio',Studio);
