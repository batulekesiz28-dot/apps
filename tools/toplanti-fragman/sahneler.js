/* Filmin uygulama çekimleri: hepsi gerçek uygulamada, sahte hesaplarla oynanır (cekim.js). Süreler müziğin ölçüsüne göre: ölçü B = 2.2505 sn, vuruş = B/4 (bkz. film.js).
   Kişiler Blender açık filmlerinden (varlik/): Deniz ve Ece = Caminandes, Mert = Big Buck Bunny, Can = Cosmos Laundromat. KAM=kamera kareleri klasörü (README). */
const fs=require('fs'),path=require('path');const {K}=require('./cekim.js');
const B=2.2505,v=n=>n*B/4,KAM=process.env.KAM||path.join(__dirname,'kam');
const res=n=>'data:image/jpeg;base64,'+fs.readFileSync(path.join(__dirname,'varlik',n+'.jpg')).toString('base64');
const ph=()=>({deniz:res('deniz'),ece:res('ece'),mert:res('mert'),can:res('can')});
const G='toplanti/CUMAEK',LS={'toplanti:tpm':'"kapali"','toplanti:tpn':'1','toplanti:gowns':'{}','toplanti:ray':'0'};
const oda=(S,b,kod,ad,uid=K.deniz.uid)=>{S.set(`toplanti/${kod}/meta/info`,{n:ad});S.set(`toplanti_users/${uid}/rooms/${kod}`,{at:{__ts:b}})};
const eski=(S,b,g,l)=>l.forEach(([k,t,sn],i)=>S.set(`${g}/msgs/e${i}`,{u:K[k].uid,n:K[k].name,t,at:{__ts:b-sn*1000}}));
/* yan listede dolu görünsün diye birkaç sohbet */
const liste=(S,b)=>{oda(S,b,'CUMAEK','Cuma ekibi');[['OKULEK','Okul','can','Yarın 08.30',600],['HALISA','Halı saha','mert','Perşembe tamam mı?',2400],['KITAPK','Kitap kulübü','ece','Üçüncü bölümdeyim',7300],['AILEEE','Aile','ece','Fotoğrafları attım',9800]].forEach(([k,ad,kim,t,sn])=>{oda(S,b-sn*1000,k,ad);S.set(`toplanti/${k}/msgs/e0`,{u:K[kim].uid,n:K[kim].name,t,at:{__ts:b-sn*1000}});S.set(`toplanti/${k}/seen/${K.deniz.uid}`,{n:'Deniz',at:{__ts:b}})})};
const ty=(g,k,on=1)=>A=>A.S.set(`${g}/seen/${K[k].uid}`,{n:K[k].name,at:{__ts:Math.floor(A.now)},ty:{__ts:on?Math.floor(A.now):0}});
const m=(id,k,t,x)=>A=>{ty(G,k,0)(A);A.msj(G,id,k,t,x)};
const re=(id,o)=>A=>{const d=A.S.get(G+'/msgs/'+id);A.S.set(G+'/msgs/'+id,{...d,re:{...(d.re||{}),...Object.fromEntries(Object.entries(o).map(([k,e])=>[K[k].uid,e]))}})};
const git=async(A,kod='CUMAEK',ms=3500)=>{await A.ev(k=>People.go('sohbet='+k),kod);await A.sar(ms);await A.ev(()=>document.activeElement?.blur())};
const yaz=(sn,metin,hiz,gonder)=>{const l=[[sn-.2,A=>A.ev(()=>document.querySelector('.ch-f textarea').focus())]];[...metin].forEach((h,i)=>l.push([sn+i/hiz+(i%5===3?.05:0),A=>A.ev(t=>{const e=document.querySelector('.ch-f textarea');e.value=t;e.dispatchEvent(new Event('input',{bubbles:true}))},[...metin].slice(0,i+1).join(''))]));l.push([gonder,A=>A.ev(()=>document.querySelector('.ch-f .ch-s').click())]);return l};
const TEL={w:390,h:844,dsf:3,tel:1},PC={w:1120,h:700,dsf:2},ACIK={ui:'md3',p:'gece',mode:'light',anim:''},KOYU={ui:'md3',p:'gece',mode:'dark',anim:''};
const foto=n=>'data:image/jpeg;base64,'+fs.readFileSync(path.join(KAM,n)).toString('base64');
/* görüşme: kamera kutucuklarına karakter kareleri çizilir */
const KISI={ece:136,mert:384,can:127,deniz:46};
async function gorusme(ac,o,ek={}){const A=await ac({...PC,ph:ph(),saat:'2026-12-25T21:00:08+03:00',ls:{...LS,'toplanti:cfg':{},'toplanti:sbx':'1',...(ek.ls||{})},tema:KOYU,kur:liste,...o});
  await A.p.exposeFunction('__jpg',(k,i)=>fs.readFileSync(path.join(KAM,k,String(i).padStart(4,'0')+'.jpg')).toString('base64'));
  await A.ev(async k=>{const an=u=>{const a={fftSize:32,u,getFloatTimeDomainData(d){const t=performance.now()/1000,s=window.__kon===u?(.09+.07*Math.abs(Math.sin(t*7.3))+.05*Math.abs(Math.sin(t*17))):0;for(let i=0;i<d.length;i++)d[i]=i%2?s:-s}};return a};
    C.code='CUMAEK';C.name='Deniz';C.in=true;C.t0=Date.now()-1000*8;C.mode='open';L.micOn=true;L.raw={getTracks:()=>[],getAudioTracks:()=>[]};window.level=x=>{if(!x?.u)return 0;const d=new Float32Array(32);x.getFloatTimeDomainData(d);let s=0;for(const v of d)s+=v*v;return Math.min(1,Math.sqrt(s/32)*4.2)};window.sig=async()=>{};window.netTick=()=>{};window.toast=()=>{};
    window.__kisi=(u,ad)=>{const x=k[u];P.set(x.uid,{id:x.uid,name:x.name,pc:{connectionState:'connected',signalingState:'stable',getReceivers:()=>[],getSenders:()=>[],getTransceivers:()=>[],getStats:async()=>new Map(),close(){}},dc:{readyState:'open',send(){},close(){}},fd:{readyState:'open',send(){},close(){}},st:{cam:true,mic:true,uid:x.uid},streams:new Map(),an:an(x.uid),joined:1,stats:{},at:Date.now()-4e3,lvl:0});paintStage()};
    window.__uid=Object.fromEntries(Object.entries(k).map(([a,b])=>[a==='deniz'?'me':b.uid,a]));L.cam=Object.assign(document.createElement('canvas'),{width:16,height:9}).captureStream(0).getVideoTracks()[0];callUI();
    /* kamera karesi: kutucuğun üstünde tuval */
    window.__kam=async i=>{const L_=[...TL].filter(([q])=>__uid[q]);await Promise.all(L_.map(async([q,t])=>{let c=t.el.querySelector('canvas.__k');if(!c){c=document.createElement('canvas');c.className='__k';c.width=960;c.height=540;c.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0';t.v.after(c);const a=t.el.querySelector('.av');if(a)a.style.display='none'}
      t.el.classList.remove('off','mirror');const kim=__uid[q],n=__N[kim],f=Math.floor(i*24/60+(kim==='mert'?60:0)),y=f%(2*n-2),j=(y<n?y:2*n-2-y)+1;if(c._j===j)return;c._j=j;const im=new Image();im.src='data:image/jpeg;base64,'+await __jpg(kim,j);await im.decode();c.getContext('2d').drawImage(im,0,0,960,540)}))};
    window.__film=async i=>{const c=window.__fc,j=Math.floor(i*24/60)%330+1;if(!c||c._j===j)return;c._j=j;const im=new Image();im.src='data:image/jpeg;base64,'+await __jpg('film',j);await im.decode();c.drawImage(im,0,0,1600,900)}},K);
  await A.ev(n=>{window.__N=n},KISI);return A}
const temizle=A=>A.ev(()=>document.querySelectorAll('.toast,.nws').forEach(x=>x.remove()));
const kon=k=>A=>A.ev(u=>{window.__kon=u},k?K[k].uid:'');
const cap=(u,id,l,f)=>A=>A.ev(([u,n,id,x,f])=>{window.__kon=f===2?'':u;if(f<2)CC.recv({id:u,name:n},{id,x,f})},[K[u].uid,K[u].name,id,l,f]);
const soz=(sn,u,id,t)=>{const w=t.split(' ');return[...w.map((_,i)=>[sn+i*.24,cap(u,id,w.slice(0,i+1).join(' '),i===w.length-1?1:0)]),[sn+w.length*.24+.2,cap(u,id,'',2)]]};
/* tahtaya çizgi: p = [x,y…] 0–10000, sn boyunca akar */
const ciz=(sn,sure,kim,id,c,w,p)=>{const N=p.length/2,ad=Math.max(2,Math.round(sure*60)),l=[[sn,A=>A.ev(([u,n,id,c,w,x,y])=>WB.recv({id:u,name:n},{a:'b',id,c,w,x,y}),[K[kim].uid,K[kim].name,id,c,w,p[0],p[1]])]];
  for(let i=1;i<=ad;i++){const a=Math.floor((i-1)/ad*(N-1))+1,b=Math.floor(i/ad*(N-1))+1;if(b>a)l.push([sn+i/60,A=>A.ev(([u,id,p])=>WB.recv({id:u},{a:'m',id,p}),[K[kim].uid,id,p.slice(a*2,b*2)])])}
  l.push([sn+sure+.02,A=>A.ev(([u,id])=>WB.recv({id:u},{a:'e',id}),[K[kim].uid,id])]);return l};
const egri=(f,n=60)=>{const p=[];for(let i=0;i<=n;i++){const[x,y]=f(i/n);p.push(Math.round(x),Math.round(y))}return p};
const egri2=(f,n=40)=>Array.from({length:n+1},(_,i)=>f(i/n).map(x=>+x.toFixed(4)));
const hat=(...q)=>{const p=[];for(let i=0;i<q.length-1;i++)for(let j=0;j<14;j++){const t=j/14;p.push(Math.round(q[i][0]+(q[i+1][0]-q[i][0])*t),Math.round(q[i][1]+(q[i+1][1]-q[i][1])*t))}p.push(...q.at(-1));return p};
/* imleç: sayfanın üstünde görünür ok; im(A,[[sn,x,y]…]) → her(i) içinde çağrılacak işlev. Gerçek pointermove da gider (kar süpürme, balon itme). Noktalar arası yumuşak. */
const yumus=x=>x<=0?0:x>=1?1:x*x*x*(x*(6*x-15)+10);
const imlec=async(A,yol,o={})=>{await A.ev(()=>{const d=document.createElement('div');d.id='__im';d.style.cssText='position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;width:24px;height:30px;will-change:transform;transform-origin:3px 3px';d.innerHTML='<svg width="24" height="30" viewBox="0 0 24 30" style="filter:drop-shadow(0 2px 3px rgba(0,0,0,.45))"><path d="M3 2.2v20.6l5-4.7 3.2 7.4 3.7-1.6-3.2-7.3h6.9z" fill="#111" stroke="#fff" stroke-width="1.7" stroke-linejoin="round"/></svg>';document.body.append(d);window.__imk=(x,y,b,sy)=>{d.style.transform=`translate(${x-3}px,${y-3}px) scale(${b?.86:1})`;if(sy)return;const e=document.elementFromPoint(x,y)||document.body;e.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:x,clientY:y,pointerId:1,pointerType:'mouse',isPrimary:true}));e.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:x,clientY:y}))}});
  return i=>{const t=i/60;let a=yol[0],b=yol[0];for(const q of yol){if(q[0]<=t)a=b=q;else{b=q;break}}const k=a===b?0:yumus((t-a[0])/(b[0]-a[0])),bas=(o.bas||[]).some(z=>t>=z&&t<z+(o.sure||.14));return A.ev(([x,y,b,s])=>__imk(x,y,b,s),[a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k,bas,!!o.sessiz])}};
const orta=(A,q)=>A.ev(q=>{const r=(typeof q==='string'?document.querySelector(q):null)?.getBoundingClientRect();return r?[r.left+r.width/2,r.top+r.height/2,r.width,r.height]:null},q);
/* ses.py ile aynı: “En güçlü”ye basıldığı an ve üç karaktere basış anları (sahne içi sn) */
const GURULTU_TIK=2.75,VOX_TIK=[.45,2.0,3.55];
const YAKIN={w:900,h:600,dsf:3}; /* balonlara yakın planlar */
/* görüşmede Ece'nin ekranı: kutucuğun üstüne oyun kareleri (asfalt.js) */
const ekranKur=A=>A.ev(()=>{const p=P.get(window.__eid),c=document.createElement('canvas');c.width=1600;c.height=900;const s=c.captureStream(0);p.st.scr=true;p.st.scrId=s.id;p.streams.set(s.id,s);paintStage();
  window.__oyn=async i=>{const t=TL.get(p.id+':s');if(!t)return;let k=t.el.querySelector('canvas.__o');if(!k){k=document.createElement('canvas');k.className='__o';k.width=1600;k.height=900;k.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain;z-index:0;background:#000';t.v.after(k);const a=t.el.querySelector('.av');if(a)a.style.display='none';t.el.classList.remove('off');Object.defineProperty(t.v,'videoWidth',{get:()=>1600});Object.defineProperty(t.v,'videoHeight',{get:()=>900})}
    const im=new Image();im.src='data:image/jpeg;base64,'+await __jpg('oyun',i+1);await im.decode();k.getContext('2d').drawImage(im,0,0)}});
const murekkep=(sn,sure,kim,id,c,p)=>{const N=p.length,ad=Math.max(2,Math.round(sure*60)),l=[];let o=0;for(let i=0;i<=ad;i++){const n=Math.ceil((i/ad)*N);if(n>o||i===ad){const q=p.slice(o,n);o=n;l.push([sn+i/60,A=>A.ev(([u,m])=>Ink.recv({id:u.uid,name:u.name},{...m,o:window.__eid}),[K[kim],{id,c,n:K[kim].name,p:q,e:i===ad?1:0}])])}}return l};
const S_={
  /* 1 · telefon: yaz, gönder, cevaplar (0 → 6 ölçü) */
  async zengin(ac,dz){const f=path.join(KAM,'foto.jpg');const A=await ac({...TEL,dsf:4,ph:ph(),saat:'2026-12-25T20:52:30+03:00',ls:LS,tema:ACIK,kur:(S,b)=>{liste(S,b);eski(S,b,G,[['ece','tamam',300],['can','mısır benden',240]])}});await git(A);
    await A.cek(dz,2.2*B,[[v(0),m('f1','can','',{ek:{f:{nm:'IMG_2041.jpg',sz:fs.statSync(f).size,ty:'image/jpeg',w:1280,h:720,th:foto('foto.jpg'),id:'fdagmz1abc234',np:1}}})],[v(1.5),re('f1',{ece:'😍'})],[v(2),re('f1',{ece:'😍',mert:'😍'})],
      [v(3),m('p1','mert','\u2064📊 Ne izleyelim?\n1️⃣ Caminandes\n2️⃣ Big Buck Bunny\n3️⃣ Cosmos Laundromat')],[v(4),re('p1',{ece:'1️⃣'})],[v(4.5),re('p1',{can:'3️⃣'})],[v(4.9),re('p1',{mert:'1️⃣',deniz:'1️⃣'})],
      [v(5.6),A=>{const t=new Date('2026-12-25T21:00:00+03:00').getTime();m('q1','ece','\u2065📅 Film gecesi\n🔔10\n⏱'+t)(A)}]]);await A.kapat()},
  /* 4 · sohbette oyun: Dört Bağla */
  async oyun(ac,dz){const p=[K.deniz.uid,K.can.uid],n=['Deniz','Can'];let b='.'.repeat(42).split(''),x=0;const koy=c=>{for(let r=5;r>=0;r--)if(b[r*7+c]==='.'){b[r*7+c]=x?'Y':'R';break}x^=1};[3,3,2,4,4,2,3].forEach(koy);
    const g=()=>({t:'c4',p,n,b:b.join(''),x,w:''});const A=await ac({...TEL,dsf:4,ph:ph(),saat:'2026-12-25T20:55:30+03:00',ls:LS,tema:ACIK,kur:(S,bb)=>{liste(S,bb);eski(S,bb,G,[['can','film başlayana kadar bir el?',40]]);S.set(G+'/msgs/g1',{u:K.deniz.uid,n:'Deniz',t:'',k:'game',g:g(),at:{__ts:bb-30000}})}});await git(A);
    await A.ev(()=>{window.toast=()=>{};const s=document.createElement('style');s.textContent='.toast{display:none!important}';document.head.append(s)});const oyna=(c,w)=>A=>{koy(c);const d=A.S.get(G+'/msgs/g1');A.S.set(G+'/msgs/g1',{...d,g:{...g(),...(w?{w,sc:{[p[0]]:1,[p[1]]:0,d:0}}:{})}})};
    await A.cek(dz,2.2*B,[[v(1),oyna(5)],[v(2),oyna(1)],[v(3),oyna(2)],[v(4),oyna(0,K.deniz.uid)],[v(6),m('g2','can','rövanş')]]);await A.kapat()},
  /* 5 · görüntülü arama: herkes sırayla girer */
  async arama(ac,dz){const A=await gorusme(ac,{});await A.ev(()=>__kisi('ece'));await A.sar(1500);await temizle(A);await A.ev(()=>__kam(0));
    await A.cek(dz,3.2*B,[[v(1.5),A=>A.ev(()=>__kisi('mert'))],[v(3),A=>A.ev(()=>__kisi('can'))],[v(4),kon('can')],[v(6.5),kon('mert')],[v(8),A=>A.ev(u=>Sfx.incoming?.({id:u},{e:'🎉'}),K.ece.uid)],[v(8.2),kon('ece')],[v(9.5),A=>A.ev(u=>Sfx.incoming?.({id:u},{e:'👏'}),K.mert.uid)]],{her:i=>A.ev(i=>__kam(i),i)});await A.kapat()},
  /* 6 · birlikte izle + canlı altyazı */
  async izle(ac,dz){const A=await gorusme(ac,{});await A.ev(k=>{['ece','mert','can'].forEach(u=>__kisi(u));Watch.start({k:'vid',id:'about:blank#film.mp4',u:'about:blank',s:0,play:false},k.ece.uid,{name:'Ece'});paintStage()},K);await A.sar(700);
    await A.ev(async()=>{const w=document.querySelector('.wt-p');w.innerHTML='<canvas width="1600" height="900" style="width:100%;height:100%;object-fit:cover;display:block;background:#000"></canvas>';window.__fc=w.firstChild.getContext('2d');CC.toggle(true);await __film(0);await __kam(0)});await A.sar(3500);await temizle(A);
    await A.cek(dz,3.2*B,[...soz(v(4),'ece','c1','bu benim en sevdiğim yer'),...soz(v(7.6),'mert','c2','üzümü bırakma!')],{her:i=>A.ev(async i=>{await __film(i);await __kam(i+120)},i)});await A.kapat()},
  /* 7 · beyaz tahta: üç kişi aynı anda çizer */
  async tahta(ac,dz){const A=await gorusme(ac,{});await A.ev(()=>{['ece','mert','can'].forEach(u=>__kisi(u));WB.open()});await A.sar(1500);await temizle(A);await A.ev(()=>__kam(0));const T=Math.PI*2;
    await A.cek(dz,2.2*B,[
      /* dağlar + güneş (Ece) */...ciz(v(0),v(2.2),'ece','s1','#2f6fed',7,hat([700,7300],[2300,3500],[3150,5300],[4300,2500],[6100,7300])),...ciz(v(2.6),v(1.2),'ece','s2','#f08c00',7,egri(t=>[7000+620*Math.cos(t*T),2700+1080*Math.sin(t*T)])),
      ...[0,1,2,3,4,5,6,7].flatMap(i=>{const a=i/8*T;return ciz(v(4+i*.22),.1,'ece','g'+i,'#f08c00',6,hat([7000+900*Math.cos(a),2700+1560*Math.sin(a)],[7000+1200*Math.cos(a),2700+2080*Math.sin(a)]))}),
      /* göl (Mert) */...ciz(v(.8),v(2),'mert','m1','#2fa86b',7,egri(t=>[500+8600*t,8200+260*Math.sin(t*T*4)])),...ciz(v(3.4),v(1.6),'mert','m2','#2fa86b',7,egri(t=>[1300+6900*t,8950+220*Math.sin(t*T*3.5)])),
      /* çadır (Can) */...ciz(v(1.4),v(2),'can','k1','#e5484d',7,hat([6900,7200],[7850,4700],[8800,7200],[6900,7200])),...ciz(v(4),v(1.2),'can','k2','#e5484d',7,hat([7550,7200],[7850,5900],[8150,7200]))
      ],{her:i=>A.ev(i=>__kam(i+60),i)});await A.kapat()},
  /* 8 · yanlış mesaj: Zippo gelir, balon yanar */
  async yak(ac,dz){const A=await ac({...TEL,dsf:4,ph:ph(),saat:'2026-12-25T23:18:06+03:00',ls:{...LS,'toplanti:zippo':{m:'#c9a24b',d:'kurt',s:'p',i:'k',f:'o',t:''}},tema:KOYU,kur:(S,b)=>{liste(S,b);eski(S,b,G,[['ece','çok iyiydi',200],['mert','devamı yok mu',160],['can','iyi geceler',90]]);S.set(G+'/msgs/x1',{u:K.deniz.uid,n:'Deniz',t:'anne geliyorum 5 dk',at:{__ts:b-6000}})}});await git(A);
    await A.cek(dz,2.7*B,[[v(1.6),A=>{const d=A.S.get(G+'/msgs/x1');A.S.set(G+'/msgs/x1',{u:d.u,n:d.n,at:d.at,x:true,t:'',re:{}})}]]);await A.kapat()},
  /* 9 · bu sohbetin arka planı: listede gez, Kara delik'i seç, pencere kapansın */
  async secici(ac,dz){const A=await ac({...PC,w:1280,h:720,ph:ph(),saat:'2026-12-25T21:40:06+03:00',ls:LS,tema:KOYU,kur:(S,b)=>{liste(S,b);eski(S,b,G,[['ece','arka planı değiştirsene',30],['mert','uzay olsun',12]])}});await git(A);
    const yum=x=>x<=0?0:x>=1?1:x*x*x*(x*(6*x-15)+10);let ust=0;
    await A.cek(dz,3.3*B,[[v(.6),A=>A.ev(()=>{Look.chatBgSheet('CUMAEK');document.activeElement?.blur()})],[v(8.4),A=>A.ev(()=>{const e=document.querySelector('.lk-a[data-v=karadelik]');e.click();document.activeElement?.blur()})],[v(9.4),A=>A.bas('[data-cb=x]')]],
      {her:i=>{const t=i/60/v(1);if(t<1.8||t>8)return;const y=1120*yum((t-2)/3.2)-1050*yum((t-5.1)/2.6);return A.ev(y=>{const e=document.querySelector('.lk-cbg .sh-b');if(e){let q=e;while(q&&q.scrollHeight<=q.clientHeight+4)q=q.parentElement;(q||e).scrollTop=y}},y)}});await A.kapat()},
  /* 10 · arka planlar: tam ekran sohbet, her biri ayrı çekim. ZEMIN=ad,ad ile bir kısmı */
  async zemin(ac,dz){for(const [q,[an,p]] of ZEMIN.entries()){if(process.env.ZEMIN&&!process.env.ZEMIN.split(',').includes(an))continue;const A=await ac({...PC,w:1280,h:720,ph:ph(),saat:'2026-12-25T21:40:06+03:00',ls:{...LS,'toplanti:sbx':'1'},tema:{...KOYU,p,anim:an},kur:(S,b)=>{liste(S,b);eski(S,b,G,[['ece','Bu nasıl?',30],['mert','güzelmiş',12]])}});
      await git(A,'CUMAEK',an==='kar'||an==='sakura'||an==='sehir'?9000:3500);await A.cek(path.join(dz,an),1.6);await A.kapat()}},
  /* 11 · kendi arayüzün: uygulamanın hazır tasarımları */
  async tasarim(ac,dz){for(const ad of TASARIM){if(process.env.TASARIM&&!process.env.TASARIM.split(',').includes(ad))continue;const A=await ac({...PC,w:1500,h:891,ph:ph(),saat:'2026-12-25T21:40:06+03:00',ls:{...LS,'toplanti:duzen':'{}','toplanti:pw:hava':{at:Date.parse('2026-12-25T21:40:00+03:00'),n:'',t:-2,c:73,g:[]},'toplanti:pw:yap:masam':{at:1,l:[{t:'Mısır al'},{t:'Filmi seç',d:1},{t:'Kürek bul'}]}},tema:KOYU,kur:(S,b)=>{liste(S,b);eski(S,b,G,[['ece','Bu akşam film?',300],['mert','ben varım',240],['can','mısır benden',100]]);S.set(G+'/msgs/d1',{u:K.deniz.uid,n:'Deniz',t:'9’da arıyorum',at:{__ts:b-60000}})}});
      await A.ev(ad=>{const p=Duzen._PRE.pc.find(x=>x[0]===ad)[1];localStorage.setItem('toplanti:duzen',JSON.stringify(p?{pc:p}:{}));Duzen.apply()},ad);await git(A);await A.cek(path.join(dz,ad),1.6);await A.kapat()}},
  /* 12 · uygulamanın kendi açılışı */
  async lumen(ac,dz){const A=await ac({w:1280,h:720,dsf:2,tema:KOYU,ls:LS});await A.ev(()=>{Intro.play('lumen');Intro.seek(0)});for(let i=0;i<12;i++){await A.uyu(60);await A.ev(()=>Intro.seek(0));await A.sar(17)}await A.cek(dz,2.05,[],{her:i=>A.ev(ms=>Intro.seek(ms),i*1000/60)});await A.kapat()},
  /* ── 4. film (2026-12-25): balonlara dokunan arka planlar, ekran paylaşma, ses ── */
  /* kar: balonların ve yazma kutusunun üstünde birikir, fareyle süpürülür */
  async kar(ac,dz){const A=await ac({...YAKIN,ph:ph(),saat:'2026-12-25T21:40:06+03:00',ls:{...LS,'toplanti:sbx':'1','toplanti:sbw':'0'},tema:{...KOYU,anim:'kar'},kur:(S,b)=>{liste(S,b);eski(S,b,G,[['ece','kar tutmuş mu orada',60],['mert','bahçe bembeyaz',40],['mert','arabayı bulamıyorum',36],['ece','kürek getirin',25]])}});
    await git(A,'CUMAEK',16000);await A.ev(()=>{const s=document.createElement('style');s.textContent='.sb{display:none!important}.ch-f textarea:focus{outline:none}';document.head.append(s)});await A.sar(3500);
    const y=await A.ev(()=>{const r=document.querySelector('.ch-f textarea').getBoundingClientRect();return[r.left,r.top,r.width]});await A.ev(()=>{window.__bal=t=>{const b=[...document.querySelectorAll('.ch-b')].find(x=>x.textContent.includes(t)).getBoundingClientRect();return[b.left,b.top,b.width]}});
    /* süpürme yolu, mesaj gelince yerleri kaydığı için o an ölçülür */let im=null;const yol=[[v(8.6),async()=>{const e=await A.ev(()=>[__bal('kürek'),__bal('arabayı'),__bal('bahçe')]),[k,a,b]=e;im=await imlec(A,[[0,820,240],[v(8.6),820,240],[v(10),b[0]+b[2]+26,b[1]-4],[v(11),b[0]-6,b[1]-3],[v(11.7),k[0]-6,k[1]-3],[v(12.5),k[0]+k[2]+20,k[1]-4],[v(13.1),y[0]+y[2]*.97,y[1]-3],[v(15.2),y[0]+y[2]*.17,y[1]-3],[v(17),y[0]+y[2]*.12,y[1]-70]])}]];
    await A.cek(dz,4.3*B,[...yaz(v(.8),'yarın okul yok 🎉',11,v(3.6)),[v(5),ty(G,'can')],[v(7),m('k1','can','kardan adama geliyorum')],...yol],{her:i=>im?.(i)});await A.kapat()},
  async yagmur(ac,dz){const A=await ac({...YAKIN,ph:ph(),saat:'2026-12-25T21:40:06+03:00',ls:{...LS,'toplanti:sbx':'1'},tema:{...KOYU,p:'okyanus',anim:'yagmur'},kur:(S,b)=>{liste(S,b);eski(S,b,G,[['ece','şemsiyen var mı',60],['mert','yok, koşacağım',40],['can','ıslanma kardeşim',10],['can','durakta bekliyorum',8]])}});
    await git(A,'CUMAEK',9000);await A.ev(()=>{const s=document.createElement('style');s.textContent='.sb{display:none!important}';document.head.append(s)});await A.sar(2500);await A.cek(dz,1.6*B);await A.kapat()},
  /* kara delik: basılı tutunca balonları kendine çeker, bırakınca geri yaylanır */
  async delik(ac,dz){const A=await ac({...YAKIN,ph:ph(),saat:'2026-12-25T21:40:06+03:00',ls:{...LS,'toplanti:sbx':'1'},tema:{...KOYU,anim:'karadelik'},kur:(S,b)=>{liste(S,b);eski(S,b,G,[['ece','bu ne',60],['mert','mesajlar gidiyor',40],['can','tutun',10],['can','bırakma beni',8]]);S.set(G+'/msgs/d1',{u:K.deniz.uid,n:'Deniz',t:'ben kaçtım',at:{__ts:b-5000}})}});
    await git(A,'CUMAEK',6000);await A.ev(()=>{const s=document.createElement('style');s.textContent='.sb{display:none!important}';document.head.append(s)});await A.sar(1500);const o=await A.ev(()=>{const i=LookFX.info();return JSON.stringify(i)});const q=JSON.parse(o),X=q.g?.x??q.fx,Y=q.g?.y??q.fy;const im=await imlec(A,[[0,700,560],[v(1),X,Y],[9,X,Y]],{bas:[v(1.2)],sure:v(3)});
    const pt=(t,x,y)=>A=>A.ev(([t,x,y])=>{const e=document.elementFromPoint(x,y);e.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:x,clientY:y,pointerId:1,button:0,buttons:t==='pointerup'?0:1,pointerType:'mouse',isPrimary:true}))},[t,x,y]);
    await A.cek(dz,2*B,[[v(1.2),pt('pointerdown',X,Y)],[v(4.6),pt('pointerup',X,Y)]],{her:im});await A.kapat()},
  /* ekran paylaşma: Ece oynuyor, herkes izliyor ve üstüne çiziyor */
  async paylas(ac,dz){const A=await gorusme(ac,{});await A.ev(k=>{['ece','mert','can'].forEach(u=>__kisi(u));window.__eid=k.ece.uid},K);await A.sar(900);await A.ev(()=>__kam(0));await ekranKur(A);await A.ev(async()=>{await __oyn(0);await __kam(0)});await A.sar(1500);await temizle(A);const T=Math.PI*2;
    /* Mert “sola kaç” oku çizer (karşıdan gelen araba), Can parayı daireye alır */
    await A.cek(dz,3.8*B,[[v(1),kon('mert')],[v(2.4),kon('')],[v(4.6),kon('mert')],...murekkep(v(5),v(1.1),'mert','i1','#ffb020',egri2(t=>[.50-.20*t,.60-.05*t-.07*Math.sin(t*3)])),...murekkep(v(6.2),v(.5),'mert','i2','#ffb020',[...egri2(t=>[.345-.045*t,.49+.06*t],8),...egri2(t=>[.30+.05*t,.55+.045*t],8)]),[v(8),kon('')],[v(9),kon('can')],...murekkep(v(9.6),v(1.3),'can','i3','#2fd27a',egri2(t=>[.525+.045*Math.cos(t*T*1.04-1.9),.49+.08*Math.sin(t*T*1.04-1.9)])),[v(12),kon('ece')]],{her:i=>A.ev(async i=>{await __oyn(i);await __kam(i+40)},i)});await A.kapat()},
  /* ekrana at: klip herkesin ekranında, ses efektleriyle */
  async at(ac,dz){const A=await gorusme(ac,{});await A.ev(()=>['ece','mert','can'].forEach(u=>__kisi(u)));await A.sar(1500);await temizle(A);await A.ev(()=>__kam(0));const f=foto('foto.jpg');
    await A.cek(dz,2.2*B,[[v(1),A=>A.ev(async f=>{const b=await(await fetch(f)).blob();Atis.show?Atis.show(b,{n:'Mert',t:'Ece sabah alarmı duyunca',ty:'image/jpeg'}):console.error('Atis.show yok')},f)],[v(3.4),A=>A.ev(u=>Sfx.incoming({id:u},{e:'😂'}),K.can.uid)],[v(4),A=>A.ev(u=>Sfx.incoming({id:u},{e:'😂'}),K.ece.uid)],[v(5),A=>A.ev(u=>Sfx.incoming({id:u},{e:'👏'}),K.can.uid)]],{her:i=>A.ev(i=>__kam(i+200),i)});await A.kapat()},
  /* gürültü engelleme: görüşmede Ayarlar › Ses › En güçlü (duyulan ses ses.py'de, gerçek süzgeçten) */
  async gurultu(ac,dz){const A=await gorusme(ac,{},{ls:{'toplanti:cfg':{ns:'off'}}});await A.ev(()=>['ece','mert','can'].forEach(u=>__kisi(u)));await A.sar(900);await A.ev(()=>__kam(0));
    await A.ev(()=>{const M=navigator.mediaDevices;M.enumerateDevices=async()=>[{kind:'audioinput',deviceId:'a',label:'Dahili mikrofon'},{kind:'audiooutput',deviceId:'b',label:'Hoparlör'}];window.buildMic=async()=>{};SH.tab='ses';document.querySelector('#dock [data-a=set],[data-a=set]')?.click()});await A.sar(1800);await temizle(A);
    const d=await orta(A,'[data-ns=max]'),T=GURULTU_TIK;const im=await imlec(A,[[0,d[0]-150,d[1]+190],[T-1.25,d[0]-150,d[1]+190],[T-.12,d[0]+4,d[1]+5],[T+.7,d[0]+4,d[1]+5],[T+2,d[0]+90,d[1]+150]],{bas:[T]});
    await A.cek(dz,2.9*B,[[T+.05,A=>A.bas('[data-ns=max]')]],{her:async i=>{await A.ev(i=>__kam(i),i);await im(i)}});await A.kapat()},
  /* ses değiştirici: üç karakter, tıklayınca o ses konuşur */
  async vox(ac,dz){const A=await gorusme(ac,{});await A.ev(()=>['ece','mert','can'].forEach(u=>__kisi(u)));await A.sar(900);await A.ev(()=>__kam(0));await A.bas('#dock [data-a=sfx]');await A.sar(1200);await temizle(A);
    const q=[];for(const x of ['robot','sincap','canavar'])q.push(await orta(A,`[data-vox=${x}]`));const T=VOX_TIK,yol=[[0,q[0][0]+190,q[0][1]+150]];q.forEach((d,i)=>yol.push([T[i]-.12,d[0]+3,d[1]+6],[T[i]+.35,d[0]+3,d[1]+6]));const im=await imlec(A,yol,{bas:T});
    await A.cek(dz,2.4*B,T.map((t,i)=>[t+.05,A=>A.bas(`[data-vox=${['robot','sincap','canavar'][i]}]`)]),{her:async i=>{await A.ev(i=>__kam(i+400),i);await im(i)}});await A.kapat()},
  /* geçici sohbet: açılır, yazılır, kapanınca hepsi gider */
  async gecici(ac,dz){const A=await ac({...YAKIN,ph:ph(),saat:'2026-12-25T21:40:06+03:00',ls:{...LS,'toplanti:sbx':'1'},tema:KOYU,kur:(S,b)=>{liste(S,b);eski(S,b,G,[['ece','bir şey diyeceğim',30],['mert','ne',12]])}});await git(A);await A.ev(()=>{const s=document.createElement('style');s.textContent='.sb{display:none!important}';document.head.append(s);window.toast=()=>{}});await A.sar(900);
    await A.cek(dz,1.2*B,[[.12,A=>A.ev(()=>Chat.vanish(Chat.code,true))],[.75,m('g1','ece','sürpriz parti cumartesi')],[1.25,m('g2','mert','kimseye söylemem')]]);await A.kapat()},
  /* sohbetin üstüne çizim */
  async ciz(ac,dz){const A=await ac({...YAKIN,ph:ph(),saat:'2026-12-25T21:40:06+03:00',ls:{...LS,'toplanti:sbx':'1'},tema:KOYU,kur:(S,b)=>{liste(S,b);eski(S,b,G,[['ece','kaçta buluşuyoruz',70],['ece','cumartesi 20.00',60],['mert','geç kalmayın',30],['can','ben hep zamanında gelirim',20]])}});await git(A);await A.ev(()=>{const s=document.createElement('style');s.textContent='.sb{display:none!important}';document.head.append(s)});await A.sar(900);
    await A.ev(()=>Cizim.open(Chat.code));await A.sar(500);const b=await A.ev(()=>{const r=[...document.querySelectorAll('.ch-b')].find(x=>x.textContent.includes('cumartesi')).getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2,r.width/2+16,r.height/2+12]}),n=52;let ind=0;
    await A.cek(dz,1.2*B,[],{her:async i=>{const k=i-14;if(k<0||k>n)return;const a=-2.4+k/n*6.7,x=b[0]+Math.cos(a)*b[2]*(1+.05*k/n),y=b[1]+Math.sin(a)*b[3]*(1+.05*k/n);await A.ev(([t,x,y])=>document.querySelector('.cz-s').dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,clientX:x,clientY:y,pointerId:1,button:0,buttons:1,pointerType:'mouse',isPrimary:true})),[k===n?'pointerup':ind?'pointermove':'pointerdown',x,y]);ind=1}});await A.kapat()},
};
const ZEMIN=[['koi','okyanus'],['retro','mor'],['kuzey','orman'],['ates','lav'],['okyanus','okyanus'],['sakura','gul'],['sehir','gece'],['nebula','mor'],['galaksi','gece']];
const TASARIM=['Afiş','Odam','Masam','Balonlar','Şeker','Kumanda','Kuzey ışığı','Neon','Orman','Çizgi','Uçan paneller','Gün batımı'];
module.exports=S_;Object.defineProperty(module.exports,'_',{value:{B,ZEMIN,TASARIM}});
