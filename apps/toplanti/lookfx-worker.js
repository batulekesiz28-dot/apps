/* Arka plan sahnesini AYRI iş parçacığında çizer (2026-12-22, kullanıcı: “telefonda deli kasıyor, en optimize hâline getir”).
   Aynı lookfx.js burada bir kez daha yüklenir (sahne kodu tek yerde kalır); sayfanın olmayan parçaları (document, matchMedia…) aşağıda küçük taklitlerdir.
   Sayfa → işçi: boot, mount, rect, set, stop, obs, focus, pal, hold… · işçi → sayfa: {I: LookFX.info(), ev: çarpma olayları}. Sayfa tarafı lookfx.js sonunda (`WK`). */
let RECT={left:0,top:0,width:0,height:0},ST=0,HID=false,LIS=0,OBS=[],EV=[],last=0,cur=null;const CV=new Map();
self.window=self;self.__LFX_WK=1;
const no=()=>{};
self.document={get hidden(){return HID},documentElement:{dataset:{get motion(){return ST?'off':''}},classList:{contains:()=>false}},currentScript:null,addEventListener:no,
  createElement:()=>new OffscreenCanvas(1,1)};
self.onmessage=e=>{const m=e.data;try{go(m)}catch(x){postMessage({bad:String(x&&x.message||x)})}};
function go(m){const L=self.LookFX;switch(m.t){
  case'boot':{const x=new OffscreenCanvas(2,2).getContext('2d');if(!x||!self.requestAnimationFrame)throw Error('desteklenmiyor');
    self.CanvasRenderingContext2D=self.OffscreenCanvasRenderingContext2D;self.innerWidth=m.iw;self.innerHeight=m.ih;self.devicePixelRatio=m.dpr;ST=m.still;
    self.__LFX_LOW=m.low;self.matchMedia=q=>({matches:/coarse/.test(q)?!!m.low:false});importScripts(m.src);const F=self.LookFX;if(m.pal)F.pal(m.pal);
    /* sahne bir balona çarptı mı: sayfadaki balon yerleri (k) ile bakılır, haber kare sonunda toplu gider */
    F.on((t,x,y,k,col)=>{if(!LIS)return false;if(EV.length<80)EV.push([t,x,y,k,col]);if(t!=='rain'&&t!=='snow'&&t!=='land')return false;for(const o of OBS)if(o.k&&x>=o.l&&x<=o.r&&Math.abs(o.t-y)<8)return true;return false});
    /* balonlar dinliyorken (LIS) basılı tutma ya da olay varsa her karede, sakin sahnede saniyede 12 kez */
    F._after(()=>{const n=performance.now();if(!EV.length&&n-last<(LIS?F.locked()?0:80:200))return;last=n;postMessage({I:F.info(),ev:EV,nf:F._n(),q:F._q()});EV=[]});
    F._kad(0,(n,l)=>postMessage({kad:[n,l]}));
    postMessage({ok:1});break}
  case'mount':{let c=CV.get(m.id);if(m.cv){for(const o of CV.values()){o.isConnected=false;o.width=o.height=1}CV.clear();c=m.cv;c.getBoundingClientRect=()=>RECT;c.isConnected=true;CV.set(m.id,c)}if(!c)return;RECT=m.rect;cur?.stop();EV=[];L._kad(m.kad|0);cur=L.mount(c,m.n,m.o);break}
  case'stop':cur?.stop();cur=null;if(m.id){const c=CV.get(m.id);if(c){c.isConnected=false;c.width=c.height=1;CV.delete(m.id)}}break;
  case'rect':RECT=m.rect;self.innerWidth=m.iw;self.innerHeight=m.ih;self.devicePixelRatio=m.dpr;L.kick();break;
  case'vis':HID=m.h;if(!HID)L.kick();break;
  case'set':cur?.set(m.o);break;
  case'obs':OBS=m.a;L.obs(m.a);break;
  case'lis':LIS=m.v;break;
  case'ptr':L._ptr(m.x,m.y);break;
  default:if(typeof L[m.t]==='function')L[m.t](...m.a)}}
