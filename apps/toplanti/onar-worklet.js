/* “Sesimi düzelt” ses düğümü 'toplanti-onar' (ek 151): mikrofonu 20 ms'lik parçalarla işçilere yollar, gelen temiz sesi kesintisiz çalar.
   dur: mikrofon kapalıyken işçilere iş gitmez, ham ses geçer (giden iz zaten kapalı; “mikrofonun kapalı” uyarısı seviyeyi buradan görür). */
class Onar extends AudioWorkletProcessor{
  constructor(o){super();this.b=new Float32Array(960);this.n=0;this.q=new Float32Array(48000);this.r=0;this.w=0;this.c=0;this.g=0;this.cal=false;this.bek=-1;this.pay=720;this.son=0;this.kes=0;this.t=0;this.az=1e9;this.bol=0;this.dur=!!o.processorOptions?.dur;this.canli=true;
    this.port.onmessage=e=>{const m=e.data;if(m.gir){this.gir=m.gir;this.cik=m.cik;this.bos();this.cik.onmessage=x=>this.al(x.data)}else if('dur' in m){this.dur=m.dur;this.bos()}else if(m.bit)this.canli=false}}
  bos(){this.r=this.w=this.c=0;this.n=0;this.cal=false;this.bek=-1;this.az=1e9}
  al(x){if(this.dur)return;const q=this.q,L=q.length;if(this.c+x.length>L)return;for(let i=0;i<x.length;i++){q[this.w]=x[i];this.w=(this.w+1)%L}this.c+=x.length;if(!this.cal&&this.bek<0)this.bek=this.pay;
    /* bilgisayar takılıp topluca yetişti: 200 ms'den fazla birikmesin, en yeni sese atla */
    if(this.c>9600){const at=this.c-Math.max(1920,this.pay);this.r=(this.r+at)%L;this.c-=at;this.g=0;this.bol=0}}
  process(I,O){const x=I[0]?.[0],o=O[0][0],N=o.length;
    if(this.dur){if(x)o.set(x);return this.canli}
    if(x&&this.gir)for(let i=0;i<N;i++){this.b[this.n++]=x[i];if(this.n===960){this.gir.postMessage(this.b,[this.b.buffer]);this.b=new Float32Array(960);this.n=0}}
    if(!this.cal&&this.bek>=0){this.bek-=N;if(this.bek<0){this.cal=true;this.bek=-1;this.az=1e9}}
    if(this.cal){const L=this.q.length;for(let i=0;i<N;i++){if(this.c){this.g=Math.min(1,this.g+1/144);this.son=this.q[this.r]*this.g;this.r=(this.r+1)%L;this.c--;o[i]=this.son}
          else{if(this.cal){this.cal=false;this.g=0;this.kes++;this.pay=Math.min(2880,this.pay+240)}this.son*=.97;o[i]=this.son}}
      if(this.c<this.az)this.az=this.c}
    else for(let i=0;i<N;i++){this.son*=.97;o[i]=this.son}
    /* kuyruk gereksiz uzadıysa sessiz bir anda biraz atla → gecikme birikmez */
    if(this.cal&&this.bol>0&&this.c>N*2){let p=0;for(let i=0;i<N;i++)p=Math.max(p,Math.abs(o[i]),Math.abs(this.q[(this.r+i)%this.q.length]));if(p<.002){this.r=(this.r+N)%this.q.length;this.c-=N;this.bol-=N}}
    if((this.t+=N)>=96000){this.t=0;this.port.postMessage({kes:this.kes,az:this.az===1e9?-1:this.az});this.kes=0;if(this.az<1e9&&this.az>this.pay+480)this.bol=this.az-this.pay;this.az=1e9}
    return this.canli}
}
registerProcessor('toplanti-onar',Onar);
