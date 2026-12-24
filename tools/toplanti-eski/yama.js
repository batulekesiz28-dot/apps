/* Eski telefon yaması — ELLE YAZILMIŞ ES5 (buraya yeni sözdizimi KOYMA). derle.js bunu eski/yama.js'e koyar, başına YAMA verisini ekler:
   YAMA={cm:[renk karışımları],has:[[öğe,içinde]],ar:[[seçici,oran,yön]],v:sürüm}. Sıra: eksik işlevler → doğru stil dosyası → sayfa çizilirken renk/:has/oran hesabı. */
(function(){'use strict';
var W=window,D=document,H=D.documentElement,Y=W.YAMA||{};
function ekle(o,k,f){if(o&&!o[k])try{Object.defineProperty(o,k,{value:f,writable:true,configurable:true})}catch(e){o[k]=f}}
/* ── dil ── */
if(typeof globalThis==='undefined')W.globalThis=W;
var A=Array.prototype;
ekle(A,'flat',function(n){n=n===undefined?1:n;var o=[];this.forEach(function(x){if(Array.isArray(x)&&n>0)o.push.apply(o,x.flat(n-1));else o.push(x)});return o});
ekle(A,'flatMap',function(f,t){return this.map(f,t).flat()});
ekle(A,'at',function(i){i=Math.trunc(i)||0;return this[i<0?this.length+i:i]});ekle(String.prototype,'at',A.at);
[Int8Array,Uint8Array,Uint8ClampedArray,Int16Array,Uint16Array,Int32Array,Uint32Array,Float32Array,Float64Array].forEach(function(T){ekle(T.prototype,'at',A.at)});
ekle(A,'findLast',function(f){for(var i=this.length-1;i>=0;i--)if(f(this[i],i,this))return this[i]});
ekle(A,'findLastIndex',function(f){for(var i=this.length-1;i>=0;i--)if(f(this[i],i,this))return i;return-1});
ekle(Object,'fromEntries',function(l){var o={};Array.from(l).forEach(function(e){o[e[0]]=e[1]});return o});
ekle(Object,'hasOwn',function(o,k){return Object.prototype.hasOwnProperty.call(o,k)});
ekle(String.prototype,'trimStart',function(){return this.replace(/^\s+/,'')});ekle(String.prototype,'trimEnd',function(){return this.replace(/\s+$/,'')});
ekle(String.prototype,'replaceAll',function(a,b){return a instanceof RegExp?this.replace(a,b):this.split(a).join(typeof b==='function'?b(a):b)});
ekle(String.prototype,'matchAll',function(r){r=new RegExp(r.source,r.flags);var o=[],m;while(m=r.exec(this)){o.push(m);if(m[0]==='')r.lastIndex++}return o[Symbol.iterator]()});
ekle(Promise,'allSettled',function(l){return Promise.all(Array.from(l).map(function(p){return Promise.resolve(p).then(function(v){return{status:'fulfilled',value:v}},function(e){return{status:'rejected',reason:e}})}))});
ekle(Promise,'any',function(l){l=Array.from(l);return new Promise(function(ok,no){var n=l.length,h=[];if(!n)no(new Error('hepsi olmadı'));l.forEach(function(p,i){Promise.resolve(p).then(ok,function(e){h[i]=e;if(!--n){var x=new Error('hepsi olmadı');x.errors=h;no(x)}})})})});
ekle(Promise.prototype,'finally',function(f){return this.then(function(v){return Promise.resolve(f()).then(function(){return v})},function(e){return Promise.resolve(f()).then(function(){throw e})})});
if(!W.queueMicrotask)W.queueMicrotask=function(f){Promise.resolve().then(f)};
if(!W.requestIdleCallback){W.requestIdleCallback=function(f){return setTimeout(function(){var t=Date.now();f({didTimeout:false,timeRemaining:function(){return Math.max(0,12-(Date.now()-t))}})},60)};W.cancelIdleCallback=clearTimeout}
if(!W.structuredClone)W.structuredClone=function(o){return JSON.parse(JSON.stringify(o))};
if(W.crypto&&!crypto.randomUUID)try{crypto.randomUUID=function(){var b=crypto.getRandomValues(new Uint8Array(16));b[6]=b[6]&15|64;b[8]=b[8]&63|128;return Array.from(b).map(function(x,i){return([4,6,8,10].indexOf(i)>=0?'-':'')+(x<16?'0':'')+x.toString(16)}).join('')}}catch(e){}
if(W.AbortSignal){if(!AbortSignal.timeout)AbortSignal.timeout=function(ms){var c=new AbortController();setTimeout(function(){c.abort()},ms);return c.signal};if(!AbortSignal.any)AbortSignal.any=function(l){var c=new AbortController();Array.from(l).forEach(function(s){if(s.aborted)c.abort();else s.addEventListener('abort',function(){c.abort()})});return c.signal}}
/* ── dosya ── */
function oku(b,t){return new Promise(function(ok,no){var r=new FileReader();r.onload=function(){ok(r.result)};r.onerror=function(){no(r.error)};r[t](b)})}
if(W.Blob){ekle(Blob.prototype,'arrayBuffer',function(){return oku(this,'readAsArrayBuffer')});ekle(Blob.prototype,'text',function(){return oku(this,'readAsText')})}
/* ── sayfa ── */
var EP=Element.prototype;
function dug(l){var f=D.createDocumentFragment();A.forEach.call(l,function(x){f.appendChild(typeof x==='object'&&x?x:D.createTextNode(String(x)))});return f}
[EP,D.constructor.prototype,DocumentFragment.prototype].forEach(function(P){ekle(P,'replaceChildren',function(){while(this.lastChild)this.removeChild(this.lastChild);if(arguments.length)this.appendChild(dug(arguments))})});
ekle(EP,'toggleAttribute',function(k,v){v=v===undefined?!this.hasAttribute(k):!!v;v?this.setAttribute(k,''):this.removeAttribute(k);return v});ekle(EP,'checkVisibility',function(o){if(!this.getClientRects().length)return false;var s=getComputedStyle(this);return s.visibility!=='hidden'&&!(o&&(o.opacityProperty||o.checkOpacity)&&s.opacity==='0')});
ekle(EP,'getAnimations',function(){return[]});ekle(D,'getAnimations',function(){return[]});
if(W.HTMLFormElement)ekle(HTMLFormElement.prototype,'requestSubmit',function(b){if(b)return b.click();var x=D.createElement('button');x.type='submit';x.hidden=true;this.appendChild(x);x.click();x.remove()});
if(!('inert' in EP))Object.defineProperty(HTMLElement.prototype,'inert',{configurable:true,get:function(){return this.hasAttribute('inert')},set:function(v){if(v){this.setAttribute('inert','');this.style.pointerEvents='none'}else{this.removeAttribute('inert');this.style.pointerEvents=''}}});
/* tanınmayan seçici hata fırlatmasın: :focus-visible → :focus, e.matches(':has(X)') → içinde X var mı */
(function(){var c=D.createElement('i'),fv=true,hv=true;try{c.matches(':focus-visible')}catch(e){fv=false}try{c.matches(':has(a)')}catch(e){hv=false}if(fv&&hv)return;var Z=function(s){return fv?s:String(s).replace(/:focus-visible/g,':focus')};
  [EP,D.constructor.prototype,Document.prototype,DocumentFragment.prototype].forEach(function(P){['matches','closest','querySelector','querySelectorAll'].forEach(function(k){if(!Object.prototype.hasOwnProperty.call(P,k))return;var e=P[k];P[k]=function(s){var m;if(!hv&&k==='matches'&&(m=/^:has\((.*)\)$/.exec(s)))return!!this.querySelector(m[1]);return e.call(this,Z(s))}})})})();
/* canlandırma yoksa: anında son hâl */
if(!EP.animate)EP.animate=function(){var a={currentTime:0,playState:'finished',effect:null,onfinish:null,oncancel:null,play:function(){},pause:function(){},cancel:function(){},finish:function(){},reverse:function(){},commitStyles:function(){},persist:function(){},updatePlaybackRate:function(){},addEventListener:function(t,f){if(t==='finish')a._f.push(f)},removeEventListener:function(){},_f:[]};
  a.finished=new Promise(function(ok){setTimeout(function(){try{a.onfinish&&a.onfinish({target:a})}catch(e){}a._f.forEach(function(f){try{f({target:a})}catch(e){}});ok(a)},0)});a.ready=Promise.resolve(a);return a};
else try{var d0=D.createElement('i').animate([{opacity:0},{opacity:1}],1);if(!('finished' in d0))Object.defineProperty(Object.getPrototypeOf(d0),'finished',{configurable:true,get:function(){var a=this;return a._bt||(a._bt=new Promise(function(ok,no){if(a.playState==='finished')ok(a);a.addEventListener('finish',function(){ok(a)});a.addEventListener('cancel',function(){no(new Error('iptal'))})}))}});d0.cancel()}catch(e){}
/* matchMedia(...).addEventListener — iOS <14 */
if(W.MediaQueryList&&!MediaQueryList.prototype.addEventListener){MediaQueryList.prototype.addEventListener=function(t,f){this.addListener(typeof f==='function'?f:function(e){f.handleEvent(e)})};MediaQueryList.prototype.removeEventListener=function(t,f){this.removeListener(f)}}
/* kaydırma seçenekleri — iOS <15.4 */
if(!('scrollBehavior' in H.style)){['scrollTo','scrollBy','scroll'].forEach(function(k){var e=EP[k];EP[k]=function(o,y){var g=k==='scrollBy';if(typeof o==='object'&&o){if(o.left!=null)this.scrollLeft=(g?this.scrollLeft:0)+o.left;if(o.top!=null)this.scrollTop=(g?this.scrollTop:0)+o.top}else if(arguments.length){this.scrollLeft=(g?this.scrollLeft:0)+o;this.scrollTop=(g?this.scrollTop:0)+y}};var w=W[k];W[k]=function(o,y){typeof o==='object'&&o?w.call(W,o.left==null?W.pageXOffset:o.left,o.top==null?W.pageYOffset:o.top):w.call(W,o,y)}});
  var si=EP.scrollIntoView;EP.scrollIntoView=function(o){if(!o||typeof o!=='object')return si.call(this,o);var p=this.parentElement,e=this.getBoundingClientRect();for(;p&&p!==D.body;p=p.parentElement){var s=getComputedStyle(p),q=p.getBoundingClientRect();
    if(/auto|scroll/.test(s.overflowY)&&p.scrollHeight>p.clientHeight){var b=o.block||'start';if(b==='center')p.scrollTop+=e.top+e.height/2-q.top-q.height/2;else if(b==='end')p.scrollTop+=e.bottom-q.bottom;else if(b==='nearest'){if(e.top<q.top)p.scrollTop+=e.top-q.top;else if(e.bottom>q.bottom)p.scrollTop+=e.bottom-q.bottom}else p.scrollTop+=e.top-q.top;return}
    if(/auto|scroll/.test(s.overflowX)&&p.scrollWidth>p.clientWidth){if(o.inline==='center')p.scrollLeft+=e.left+e.width/2-q.left-q.width/2;else if(e.left<q.left)p.scrollLeft+=e.left-q.left;else if(e.right>q.right)p.scrollLeft+=e.right-q.right;return}}}}
if(!W.ResizeObserver){var RO=[];W.ResizeObserver=function(f){this.f=f;this.m=new Map();RO.push(this)};ResizeObserver.prototype={observe:function(e){this.m.set(e,'')},unobserve:function(e){this.m.delete(e)},disconnect:function(){this.m.clear()}};
  setInterval(function(){if(D.hidden)return;RO.forEach(function(o){var l=[];o.m.forEach(function(v,e){var w=e.clientWidth,h=e.clientHeight,k=w+'x'+h;if(k!==v){o.m.set(e,k);l.push({target:e,contentRect:{x:0,y:0,left:0,top:0,width:w,height:h,right:w,bottom:h},borderBoxSize:[{inlineSize:e.offsetWidth,blockSize:e.offsetHeight}],contentBoxSize:[{inlineSize:w,blockSize:h}]})}});if(l.length)try{o.f(l,o)}catch(e){}})},250)}
if(!W.IntersectionObserver){W.IntersectionObserver=function(f){this.f=f};IntersectionObserver.prototype={observe:function(e){var s=this;setTimeout(function(){s.f([{target:e,isIntersecting:true,intersectionRatio:1,boundingClientRect:e.getBoundingClientRect()}],s)},0)},unobserve:function(){},disconnect:function(){},takeRecords:function(){return[]}}}
if(!W.PointerEvent)H.setAttribute('data-noptr','');
if(W.CSS&&!CSS.escape)CSS.escape=function(s){return String(s).replace(/[^\w-]/g,function(c){return'\\'+c}).replace(/^(\d)/,'\\3$1 ')};
/* ── görüşme (WebRTC): Chrome <80 / iOS <14.5 ── */
(function(){var R=W.RTCPeerConnection;if(!R)return;var P=R.prototype;
  if(/Chrome\/(69|70|71)\./.test(navigator.userAgent)){var N=function(c,o){c=Object.assign({sdpSemantics:'unified-plan'},c);return new R(c,o)};N.prototype=P;Object.setPrototypeOf(N,R);W.RTCPeerConnection=N}
  /* Chrome ≤68: çoklu akış (unified plan) yok → görüşme kurulamaz; sessizce takılmasın, söylesin */
  if(!P.getTransceivers)addEventListener('load',function(){var f=function(){W.toast&&W.toast('Tarayıcın görüşme için çok eski. Mesajlaşma çalışır; görüşme için tarayıcıyı güncelle.')};W.goOda=f;W.enter=function(){f();return Promise.resolve()}});
  if(!('connectionState' in P)){Object.defineProperty(P,'connectionState',{configurable:true,get:function(){var s=this.iceConnectionState;return s==='completed'?'connected':s==='checking'?'connecting':s}});Object.defineProperty(P,'onconnectionstatechange',{configurable:true,set:function(f){this.addEventListener('iceconnectionstatechange',f)}})}
  if(P.setLocalDescription.length>0){var sl=P.setLocalDescription;P.setLocalDescription=function(d){var p=this;if(d&&d.type)return sl.apply(p,arguments);if(/remote-offer|local-pranswer/.test(p.signalingState))return p.createAnswer().then(function(x){return sl.call(p,x)});
    /* bu tarayıcılar verdiği tekliften geri dönemez: nazik taraf (p._kib) önce kısa bekler; o arada karşının teklifi gelirse kendi teklifini hiç vermez */
    var n=p._tk|0;return new Promise(function(r){setTimeout(r,p._kib?(p._ilk?350:2200):0)}).then(function(){p._ilk=1;if((p._tk|0)!==n||p.signalingState!=='stable')return;return p.createOffer(p._yb?{iceRestart:true}:{}).then(function(x){if((p._tk|0)!==n||p.signalingState!=='stable')return;p._yb=0;return sl.call(p,x)})})};
    var sr=P.setRemoteDescription;P.setRemoteDescription=function(d){if(d&&d.type==='offer')this._tk=(this._tk|0)+1;return sr.apply(this,arguments)}}
  if(!P.restartIce)P.restartIce=function(){this._yb=1;var p=this;setTimeout(function(){p.dispatchEvent(new Event('negotiationneeded'))},0)};
})();
if(W.HTMLMediaElement&&!('srcObject' in HTMLMediaElement.prototype))Object.defineProperty(HTMLMediaElement.prototype,'srcObject',{set:function(s){this.src=s?URL.createObjectURL(s):''}});
/* ── stil düzeyi ── */
var S=function(a,b){try{return!!(W.CSS&&CSS.supports&&CSS.supports(a,b))}catch(e){return false}},BIR=S('translate','0px'),ORAN=S('aspect-ratio','1'),ESKI=!BIR,BOS=(function(){try{var d=D.createElement('div'),k=D.createElement('div');d.style.cssText='display:flex;flex-direction:column;row-gap:1px;position:absolute;visibility:hidden';d.appendChild(D.createElement('div'));d.appendChild(D.createElement('div'));H.appendChild(d);var r=d.scrollHeight===1;H.removeChild(d);return r}catch(e){return true}})();
H.setAttribute('data-eski',!ESKI?'1':BOS?'2':'3');
if(ESKI){/* bireysel dönüşüm yok: betikten verilen translate/rotate/scale tek transform olur; animasyonlar kapalı (sıçramasın, zayıf telefon yorulmasın) */
  var ST=(W.CSSStyleDeclaration||{}).prototype;if(ST)['translate','rotate','scale'].forEach(function(k){Object.defineProperty(ST,k,{configurable:true,get:function(){return(this._bd||{})[k]||''},set:function(v){var o=this._bd=this._bd||{};o[k]=v==null?'':String(v);var t='',b=function(x){return x.trim().split(/\s+(?![^(]*\))/)};if(o.translate&&o.translate!=='none')t+='translate('+b(o.translate).slice(0,2).join(',')+') ';if(o.rotate&&o.rotate!=='none')t+='rotate('+o.rotate+') ';if(o.scale&&o.scale!=='none')t+='scale('+b(String(o.scale)).slice(0,2).join(',')+')';this.transform=t.trim()}})});
  var kap=function(){if(H.getAttribute('data-motion')!=='off')H.setAttribute('data-motion','off')};kap();new MutationObserver(kap).observe(H,{attributes:true,attributeFilter:['data-motion']})}
/* gerçek ekran boyu (dvh yerine) */
if(!S('height','1dvh')){var vh=function(){H.style.setProperty('--vh',(W.innerHeight/100)+'px')};vh();addEventListener('resize',vh);addEventListener('orientationchange',function(){setTimeout(vh,250)})}
/* ── renk karışımları: kökteki değişkenlerden hesaplanır, tema değişince yenilenir ── */
var SOND,RB={};
function say(s){s=s.trim();if(!s)return null;if(s==='transparent')return[0,0,0,0];if(RB[s])return RB[s];var m;
  if(m=/^#([0-9a-f]{3,8})$/i.exec(s)){var h=m[1];if(h.length<5)h=h.replace(/./g,'$&$&');return RB[s]=[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16),h.length>6?parseInt(h.slice(6,8),16)/255:1]}
  if(m=/^rgba?\(([^)]*)\)$/i.exec(s)){var p=m[1].split(/[\s,\/]+/).filter(Boolean).map(function(x){return/%$/.test(x)?parseFloat(x)*2.55:parseFloat(x)});if(p.length>=3&&!p.some(isNaN)){if(/%\s*$/.test(m[1])&&p.length>3)p[3]/=255;return RB[s]=[p[0],p[1],p[2],p[3]===undefined?1:p[3]]}}
  if(!SOND){SOND=D.createElement('i');SOND.style.display='none'}if(!SOND.parentNode)H.appendChild(SOND);SOND.style.color='';SOND.style.color=s;if(!SOND.style.color)return null;m=getComputedStyle(SOND).color;return/^rgb/.test(m)?RB[s]=say(m):null}
function bol(s){var o=[],d=0,b='';for(var i=0;i<s.length;i++){var c=s[i];if(c==='(')d++;if(c===')')d--;if(c===','&&!d){o.push(b.trim());b=''}else b+=c}o.push(b.trim());return o}
var KS;
function coz(s,n){if(n>12)return null;s=s.trim();if(/^var\(/.test(s)){var a=bol(s.slice(4,-1)),v=KS.getPropertyValue(a[0]).trim();if(v){var r=coz(v,n+1);if(r)return r}return a.length>1?coz(a.slice(1).join(','),n+1):null}
  if(/^color-mix\(/.test(s)){var q=bol(s.slice(10,-1)).slice(1),pr=[],rk=[];q.forEach(function(x,i){var m=/\s+([\d.]+)%$/.exec(x);pr[i]=m?+m[1]:NaN;rk[i]=coz(m?x.slice(0,m.index):x,n+1)});if(!rk[0]||!rk[1])return null;if(isNaN(pr[0])&&isNaN(pr[1]))pr=[50,50];else if(isNaN(pr[0]))pr[0]=100-pr[1];else if(isNaN(pr[1]))pr[1]=100-pr[0];
    var t=pr[0]+pr[1]||1,k=Math.min(1,t/100),x=pr[0]/t,y=pr[1]/t,al=rk[0][3]*x+rk[1][3]*y;return[0,1,2].map(function(i){return al?(rk[0][i]*rk[0][3]*x+rk[1][i]*rk[1][3]*y)/al:0}).concat(al*k)}
  return say(s)}
var RS,RSON='';function renkler(){if(!Y.cm)return;KS=getComputedStyle(H);if(!RS){RS=D.createElement('style');RS.id='eskirenk'}if(!RS.parentNode)(D.head||H).appendChild(RS);
  for(var g=0;g<3;g++){var t=Y.cm.map(function(x,i){var c=coz(x,0);return c?'--cm'+i+':rgba('+Math.round(c[0])+','+Math.round(c[1])+','+Math.round(c[2])+','+(+c[3].toFixed(3))+')':''}).filter(Boolean).join(';');if(t===RSON)return;RSON=t;RS.textContent=':root{'+t+'}'}}
/* ── :has ── */
var HV=S('selector(:has(a))');
function icin(e,p){try{return!!e.querySelector((/^>/.test(p)?':scope':'')+p)}catch(x){return false}}
var HS=(Y.has||[]).map(function(h,i){return[/(^|[\s>+~])$/.test(h[0])?h[0]+'*':h[0],bol(h[1]),'h-'+i]});
function hasla(){HS.forEach(function(h){var l;try{l=D.querySelectorAll(h[0])}catch(e){return}for(var i=0;i<l.length;i++){var v=h[1].some(function(p){return icin(l[i],p)});if(v!==l[i].hasAttribute(h[2]))v?l[i].setAttribute(h[2],''):l[i].removeAttribute(h[2])}})}
/* ── en-boy oranı ── */
function oranla(){var T=[],R=[];(Y.ar||[]).forEach(function(a){var l;if(a[3]&&!matchMedia(a[3]).matches)return;try{l=D.querySelectorAll(a[0])}catch(e){return}for(var i=0;i<l.length;i++){var k=T.indexOf(l[i]);if(k<0)k=T.push(l[i])-1;R[k]=a}});T.forEach(function(e,i){if(R[i][1])oran(e,R[i][1],R[i][2]);else if(e._or){e._or='';e.style.height=''}});
  var s=D.querySelectorAll('[style*="aspect-ratio"]');for(var i=0;i<s.length;i++){var m=/aspect-ratio:\s*([\d.]+)(?:\s*\/\s*([\d.]+))?/.exec(s[i].getAttribute('style'));if(m)oran(s[i],m[1]/(m[2]||1),'h')}}
/* esnek satırda düz yazı + simge: boşluk (gap) yoksa simgeye kenar payı */
function metin(k){if(BOS||!k||k.nodeType!==1&&k.nodeType!==9)return;var w=D.createTreeWalker(k.nodeType===9?k.body:k,4,null,false),t,P=[];while(t=w.nextNode()){var p=t.parentNode;if(!/\S/.test(t.data)||!p.childElementCount||P.indexOf(p)>=0)continue;P.push(p);var s=getComputedStyle(p);if(!/flex/.test(s.display)||/column/.test(s.flexDirection))continue;var g=parseFloat(s.columnGap);if(!g)continue;
  for(var c=p.firstElementChild;c;c=c.nextElementSibling){var n=c.nextSibling,o=c.previousSibling;if(n&&n.nodeType===3&&/\S/.test(n.data)&&!c.style.marginRight)c.style.marginRight=g+'px';if(o&&o.nodeType===3&&/\S/.test(o.data)&&!c.style.marginLeft)c.style.marginLeft=g+'px'}}}
function oran(e,r,y){if(!e.isConnected)return;if(y==='w'){var h=e.offsetHeight;if(h&&(e._or!==h||!e.style.width)){e._or=h;e.style.setProperty('width',h*r+'px','important')}}else{var w=e.offsetWidth;if(w&&(e._or!==w+'/'+r||!e.style.height)){e._or=w+'/'+r;e.style.setProperty('height',w/r+'px','important')}}}
/* ── betiklerin yazdığı satır içi stil: karışım → hazır renk, cqw → vw, translate/rotate → transform, oran → yükseklik ── */
var OKU=/color-mix\(|\dcqw|(^|;)\s*(translate|rotate|scale):/;
function cev(t){if(!KS)KS=getComputedStyle(H);t=t.replace(/([\d.]+)cqw/g,'$1vw');var i;while((i=t.indexOf('color-mix('))>=0){var d=0,j=i;for(;j<t.length;j++){if(t[j]==='(')d++;if(t[j]===')'&&!--d)break}var c=coz(t.slice(i,j+1).replace('in oklab','in srgb'),0);t=t.slice(0,i)+(c?'rgba('+Math.round(c[0])+','+Math.round(c[1])+','+Math.round(c[2])+','+c[3].toFixed(3)+')':'rgba(128,132,145,.3)')+t.slice(j+1)}
  if(ESKI){var o={};t=t.replace(/(^|;)\s*(translate|rotate|scale):([^;]*)/g,function(m,a,k,v){o[k]=v.trim();return a});var x='';if(o.translate)x+='translate('+o.translate.split(/\s+/).join(',')+') ';if(o.rotate)x+='rotate('+o.rotate+') ';if(o.scale)x+='scale('+o.scale.split(/\s+/).join(',')+')';if(x)t=t.replace(/;?$/,';')+'transform:'+x.trim()}
  if(!ORAN)t=t.replace(/((?:^|;)\s*width:([^;]+);)aspect-ratio:1(?=;|$)/,'$1height:$2');return t}
(function(){var P=CSSStyleDeclaration.prototype,d=Object.getOwnPropertyDescriptor(P,'cssText');if(d&&d.set)Object.defineProperty(P,'cssText',{configurable:true,enumerable:true,get:d.get,set:function(v){d.set.call(this,OKU.test(v)?cev(String(v)):v)}})})();
function satir(){var l=D.querySelectorAll('[style*="color-mix("],[style*="cqw"]'+(ESKI?',[style*="translate:"],[style*="rotate:"],[style*="scale:"]':'')),i;for(i=0;i<l.length;i++){var e=l[i],t=e.getAttribute('style');if(OKU.test(t)){e._sk=t;SKL.push(e);e.setAttribute('style',cev(t))}}}
var SKL=[];function yenile(){var y=SKL;SKL=[];y.forEach(function(e){if(e.isConnected&&/color-mix/.test(e._sk)&&cev(e._sk)!==e.getAttribute('style'))e.setAttribute('style',e._sk)})}
var bk=0,rn=1,EKL=[];function is(){bk=0;if(rn){rn=0;renkler();yenile()}satir();hasla();if(!ORAN)oranla();var y=EKL;EKL=[];for(var i=0;i<y.length;i++)if(y[i].isConnected)metin(y[i])}
function iste(){if(!bk)bk=setTimeout(function(){requestAnimationFrame(is)},ESKI?50:24)}
D.addEventListener('DOMContentLoaded',function(){rn=1;is();metin(D);new MutationObserver(function(l){if(!BOS)l.forEach(function(m){if(m.type==='childList')A.forEach.call(m.addedNodes,function(n){if(n.nodeType===1)EKL.push(n)})});iste()}).observe(H,{childList:true,subtree:true,attributes:true,attributeFilter:['class','hidden']});
  new MutationObserver(function(){rn=1;iste()}).observe(H,{attributes:true});new MutationObserver(function(l){for(var i=0;i<l.length;i++){var n=l[i].addedNodes[0]||l[i].target;if(n!==RS&&n.parentNode!==RS&&(l[i].addedNodes.length||l[i].type==='characterData')){rn=1;iste();return}}}).observe(D.head,{childList:true,subtree:true,characterData:true});D.addEventListener('change',iste);addEventListener('resize',iste);addEventListener('load',function(){rn=1;iste()})});
W.EskiYama={stil:function(){D.write('<link rel="stylesheet" href="eski/'+(!ESKI?'orta':BOS?'eski':'enski')+'.css?v='+Y.v+'">')},renkler:renkler,hasla:hasla,gb:BOS?0:10,duzey:ESKI?2:1};
})();
