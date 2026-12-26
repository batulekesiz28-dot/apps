/* Gecenin filmi (ek 163): 48 kHz mikrofon sesini 16 kHz'e indirir, 0,48 sn'lik parçalarla doğrudan kulağa (film-kulak.js) verir; ana sayfaya hiç uğramaz. */
const S=15,A=Float32Array.from({length:S},(_,i)=>{const n=i-(S-1)/2,x=n*2/3*.92,h=.54-.46*Math.cos(2*Math.PI*i/(S-1));return(n?Math.sin(Math.PI*x)/(Math.PI*x):1)*h}),T=A.reduce((a,b)=>a+b,0);
class Film extends AudioWorkletProcessor{constructor(o){super();this.g=new Float32Array(S);this.i=0;this.f=0;this.b=new Float32Array(7680);this.n=0;this.c=null;this.port.onmessage=e=>{if(e.data==='bit')this.son=1;else this.c=e.data}}
  process(i){if(this.son)return false;const x=i[0]?.[0];if(!x||!this.c)return true;for(let k=0;k<x.length;k++){this.g[this.i]=x[k];this.i=(this.i+1)%S;if(++this.f<3)continue;this.f=0;let t=0;for(let j=0;j<S;j++)t+=this.g[(this.i+j)%S]*A[j];
      this.b[this.n++]=t/T;if(this.n===7680){this.c.postMessage(this.b,[this.b.buffer]);this.b=new Float32Array(7680);this.n=0}}return true}}
registerProcessor('toplanti-film',Film);
