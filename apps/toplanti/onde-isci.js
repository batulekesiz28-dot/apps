/* Ekranının önünde sen — işçi (ek 160). Ekran karesi + kameradan kesilmiş kişi → tek görüntü. Çizim araçları ve ağ zemin-isci.js'ten gelir (aynı motor, vendor/zemin).
   İki iş parçası: bu işçi her ekran karesini hemen çizer; kişi maskesini alt işçi (#maske) hesaplar → oyun 60 karede akarken hesap onu bekletmez.
   {t:'akis',r,w} ekran · {t:'kam',r|null} kamera · {t:'yer',x,y,b} orta, alt kenar, boy (ekranın oranı). Kamera kapalıyken kare hiç işlenmeden geçer. */
const V0='1';importScripts('zemin-isci.js?v='+V0);
if(location.hash==='#maske'){let ad='',x=null,es=null,ilk=true;
  const motor=async k=>{const[m,b]=await Promise.all([der(),al(k+'.bin')]),x=(await WebAssembly.instantiate(m,{})).exports,p=x.al(b.byteLength);new Uint8Array(x.memory.buffer,p,b.byteLength).set(new Uint8Array(b));if(!x.kur(p))throw Error('model okunamadı');return x};
  onmessage=async e=>{const{k,d}=e.data;try{if(k!==ad){ad=k;x=null;for(let i=0;;i++)try{x=await motor(k);break}catch(h){if(i>1){ad='';throw h}await new Promise(r=>setTimeout(r,2000))}es=null}
      if(!x){postMessage({t:'bos'});return}const a=new Uint8Array(d),N=a.length/4,g=new Float32Array(x.memory.buffer,x.giris(),N*3);for(let i=0,j=0,q=0;i<N;i++,j+=4,q+=3){g[q]=a[j]/255;g[q+1]=a[j+1]/255;g[q+2]=a[j+2]/255}
      x.calis();const y=new Float32Array(x.memory.buffer,x.cikis(),N),m=new Uint8Array(N);ilk=!es;if(ilk)es=new Float32Array(N);for(let i=0;i<N;i++){const f=y[i]-es[i],z=Math.min(1,Math.abs(f)*2.2),v=ilk?y[i]:es[i]+f*(.35+.65*z*z);es[i]=v;m[i]=v*255+.5}postMessage({t:'maske',k,m},[m.buffer])}
    catch(h){postMessage({t:'hata',m:String(h&&h.message||h)})}}}
else{FS.ekr=H+`uniform sampler2D a;void main(){o=vec4(texture(a,u).rgb,1);}`;
  /* kenarlar: yanlar ince, ekranın altına oturmuyorsa alt kenar da yumuşar (bıçak gibi kesik görünmesin) */
  FS.kes=H+`uniform sampler2D a,m;uniform float alt;void main(){float k=smoothstep(.45,.78,texture(m,u).r);k*=smoothstep(0.,.025,u.x)*smoothstep(0.,.025,1.-u.x)*mix(1.,smoothstep(0.,.14,1.-u.y),alt);o=vec4(texture(a,u).rgb*k,k);}`;
  let W=null,sw=0,sh=0,kac=0,mv=false,bek=0,son=0,ts=0,dolu=0,sira=0,M=null,Y={x:.82,y:1,b:.42},kare=0;
  const cizT=(p,t,vp,U)=>{const P=PR[p];g.useProgram(P);g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(...vp);t.forEach(([k,ad],i)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,TX[ad].t);g.uniform1i(un(P,k),i)});g.activeTexture(g.TEXTURE0);for(const k in U)g.uniform1f(un(P,k),U[k]);g.uniform1f(un(P,'ters'),-1);g.drawArrays(g.TRIANGLES,0,3)};
  const zaman=()=>ts=Math.max(ts+1,Math.round(performance.now()*1000));
  const yolla=f=>{if(!W||dolu>1){f.close();return}dolu++;kare++;son=performance.now();W.write(f).then(()=>dolu--,()=>{dolu--;try{f.close()}catch{}})};
  function boya(){if(!sw||!g||g.isContextLost())return;if(cv.width!==sw||cv.height!==sh){cv.width=sw;cv.height=sh}cizT('ekr',[['a','ekr']],[0,0,sw,sh],{});
    if(kac&&mv){const b=Y.b*sh,e=b*w/h,x=Y.x*sw-e/2,y=sh*(1-Y.y);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);cizT('kes',[['a','kg'],['m','ince']],[Math.round(x),Math.round(y),Math.round(e),Math.round(b)],{alt:Y.y>.995?0:1});g.disable(g.BLEND)}
    yolla(new VideoFrame(cv,{timestamp:zaman(),alpha:'discard'}))}
  function ekran(f){if(!g)glKur();if(g.isContextLost()){yolla(new VideoFrame(f,{timestamp:zaman()}));return}
    /* son ekran karesi hep dokuda durur: ekran duruyorken kamera açılıp kapanınca da doğru çizilsin */doku('ekr',0,0);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,f);sw=f.displayWidth;sh=f.displayHeight;
    if(kac&&mv)boya();else yolla(new VideoFrame(f,{timestamp:zaman()}))}
  function kamera(f){if(!g)glKur();if(g.isContextLost())return;const a=f.displayWidth,b=f.displayHeight;if(a!==w||b!==h){boy(a,b);doku('kg',0,0);mv=false;bek=0}
    /* maske hangi karenin ise o kareyle çizilir (yoksa hızlı harekette kenarda eski odadan iz kalır): sonuç gelene kadar yeni kare alınmaz */if(bek&&performance.now()-bek<1500)return;
    doku('kam',0,0);g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,f);ciz('kuc',TX.q,{a:'kam'},{px:[1/w,1/h]});ciz('kuc',TX.gir,{a:'q'},{px:[.3/mW,.3/mH]});g.readPixels(0,0,mW,mH,g.RGBA,g.UNSIGNED_BYTE,MS);bek=performance.now();const d=MS.buffer.slice(0);M.postMessage({k:kur0,d},[d])}
  const oku=async(r,is,sag)=>{const R=r.getReader();for(;;){const{done,value:f}=await R.read();if(done)break;if(!sag()){f.close();R.cancel().catch(()=>{});break}try{is(f)}catch(e){hata(e)}finally{f.close()}}};
  M=new Worker(location.pathname.split('/').pop()+location.search+'#maske');M.onmessage=e=>{const d=e.data;bek=0;if(d.t==='maske'){if(d.k!==kur0||!g||g.isContextLost()||d.m.length!==mW*mH)return;g.bindTexture(g.TEXTURE_2D,TX.m.t);g.texSubImage2D(g.TEXTURE_2D,0,0,0,mW,mH,g.RED,g.UNSIGNED_BYTE,d.m);ciz('ince',TX.ince,{a:'kam',q:'q',m:'m'},{px:[1/mW,1/mH]});[TX.kam,TX.kg]=[TX.kg,TX.kam];if(!mv){mv=true;de({t:'hazir'})}
      /* ekran değişmiyorsa (duran pencere) tarayıcı kare vermez → kişi donmasın diye kamera sürer */if(kac&&performance.now()-son>27)boya()}else if(d.t==='hata')de(d)};
  M.onerror=e=>de({t:'hata',m:e.message||'alt işçi'});
  onmessage=e=>{const d=e.data;if(d.t==='akis'){W=d.w.getWriter();oku(d.r,ekran,()=>true).then(()=>W.close().catch(()=>{})).catch(hata)}else if(d.t==='kam'){const n=++sira;kac=d.r?n:0;if(d.r)oku(d.r,kamera,()=>kac===n).catch(hata);else boya()}else if(d.t==='yer'){Y=d.y;if(kac&&mv&&performance.now()-son>15)boya()}else if(d.t==='olc'){de({t:'olcum',kare,mv:mv&&!!kac,sw,sh});kare=0}};}
