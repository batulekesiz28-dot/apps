/* Kamera görüntüsünü göz hattına göre döndür, ağız merkezini sabitle.
   Auto-AVSR referansında göz merkezlerinin arası yaklaşık 54 piksel. */
const canvas=document.createElement('canvas');
canvas.width=canvas.height=88;
const ctx=canvas.getContext('2d',{willReadFrequently:true});
let frames=[],scale,angle,worker,pending=0,idleTimer,loaded=false,streaming=false;
let current=-1,lastN=0,speed=0,previewAt=0;
let onResult,onFail,profile;
export function reset(){frames=[];scale=angle=undefined}
export function capture(video,L,t){
  const x=i=>L[i].x*video.videoWidth,y=i=>L[i].y*video.videoHeight;
  const dx=(x(263)+x(362)-x(33)-x(133))/2,dy=(y(263)+y(362)-y(33)-y(133))/2;
  if(Math.hypot(dx,dy)<8)return;
  const a=Math.atan2(dy,dx),s=54/Math.hypot(dx,dy);
  scale=scale===undefined?s:scale*.8+s*.2;
  angle=angle===undefined?a:angle*.8+a*.2;
  const cx=(x(61)+x(291))/2,cy=(y(0)+y(17))/2;
  ctx.resetTransform();ctx.fillStyle='#737373';ctx.fillRect(0,0,88,88);
  ctx.setTransform(scale,0,0,scale,44,44);
  ctx.rotate(-angle);ctx.translate(-cx,-cy);
  ctx.drawImage(video,0,0);
  const rgba=ctx.getImageData(0,0,88,88).data,gray=new Uint8Array(7744);
  for(let i=0,j=0;i<gray.length;i++,j+=4)gray[i]=(77*rgba[j]+150*rgba[j+1]+29*rgba[j+2])>>8;
  frames.push({t,gray});
  while(frames[0].t<t-5600)frames.shift();
}
function destroy(){
  clearTimeout(idleTimer);worker?.terminate();worker=null;
  loaded=streaming=false;speed=0;pending=0;
}
export function close(){
  reset();current=-1;onResult=onFail=null;
  if(!loaded||pending||document.hidden)return destroy();
  /* Görüntü ve özellikleri bırak. Yakın zamanda tekrar başlatılırsa
     yüzlerce MB modeli yeniden ayrıştırmaya gerek kalmasın. */
  worker.postMessage('reset');
  clearTimeout(idleTimer);idleTimer=setTimeout(destroy,90000);
}
addEventListener('pagehide',destroy);
export function open(result,fail,progress,kind="basic"){
  clearTimeout(idleTimer);
  if(worker&&kind!==profile)destroy();
  profile=kind;onResult=result;onFail=fail;
  if(loaded)return Promise.resolve();
  return new Promise((resolve,reject)=>{
    const w=worker=new Worker(new URL('./vision-worker.js?v=6',import.meta.url),{type:'module'});
    const error=()=>{
      if(w!==worker)return;
      const ready=loaded;destroy();ready?onFail?.():reject(new Error('model'));
    };
    w.onerror=error;
    w.onmessage=({data})=>{
      if(w!==worker)return;
      if(data.error)return error();
      if(data.checking||data.fallback)return onResult?.(data,pending);
      if(data.percent!==undefined)return progress?.(data.percent);
      if(data.ready){loaded=true;streaming=data.streaming;resolve();return}
      pending--;
      if(data.partial&&!data.preview){
        const rate=data.elapsed/Math.max(1,data.added);
        speed=speed?speed*.65+rate*.35:rate;
      }
      onResult?.(data,pending);
    };
    w.postMessage({load:profile});
  });
}
export function advance(t0,t1){
  if(!streaming||pending)return;
  if(current!==t0){current=t0;lastN=previewAt=0}
  const elapsed=t1-t0;
  if(elapsed<360||elapsed-lastN*40<260)return;
  /* Yavaş cihazlarda taslağın son metni geciktirmesine izin verme. */
  const preview=profile!=='features'&&speed>0&&speed<20&&elapsed>1100&&elapsed-previewAt>1100;
  if(submit(t0,t1,true,preview)&&preview)previewAt=elapsed;
}
export function submit(t0,t1,partial=false,preview=false,terms){
  if(!loaded||pending>=4||partial&&pending)return false;
  const f=frames.filter(v=>v.t>=t0-40&&v.t<=t1+40);
  if(f.length<6)return false;
  const n=1+Math.round((f.at(-1).t-f[0].t)/40);
  const pixels=new Uint8Array(n*7744);
  for(let i=0,j=0;i<n;i++){
    const t=f[0].t+40*i;
    while(j+1<f.length&&f[j+1].t<=t)j++;
    const u=f[j],v=f[j+1]||u,r=v===u?0:(t-u.t)/(v.t-u.t);
    for(let k=0;k<7744;k++)pixels[i*7744+k]=Math.round(u.gray[k]*(1-r)+v.gray[k]*r);
  }
  const added=n-lastN;
  if(partial)lastN=n;
  worker.postMessage({pixels,partial,preview,t0,added,terms},[pixels.buffer]);pending++;return true;
}
export function waiting(){return pending>0}
