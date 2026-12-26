/* Çok doğru altyazı (ek 158): 16 kHz mikrofon sesini 100 ms'lik parçalarla ana sayfaya verir. */
class Yazi extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(1600);this.n=0}
  process(i){const x=i[0]?.[0];if(x)for(let k=0;k<x.length;k++){this.b[this.n++]=x[k];if(this.n===1600){this.port.postMessage(this.b,[this.b.buffer]);this.b=new Float32Array(1600);this.n=0}}return true}}
registerProcessor('toplanti-yazi',Yazi);
