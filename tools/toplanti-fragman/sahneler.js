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
const yaz=(sn,metin,hiz,gonder)=>{const l=[[sn-.2,A=>A.ev(()=>document.querySelector('.ch-f textarea').focus())]];[...metin].forEach((h,i)=>l.push([sn+i/hiz+(i%5===3?.05:0),A=>A.ev(t=>{const e=document.querySelector('.ch-f textarea');e.value=t;e.dispatchEvent(new Event('input',{bubbles:true}))},metin.slice(0,i+1))]));l.push([gonder,A=>A.ev(()=>document.querySelector('.ch-f .ch-s').click())]);return l};
const TEL={w:390,h:844,dsf:3,tel:1},PC={w:1120,h:700,dsf:2},ACIK={ui:'md3',p:'gece',mode:'light',anim:''},KOYU={ui:'md3',p:'gece',mode:'dark',anim:''},SAAT='2026-12-25T20:47:06+03:00';
const ON=[['can','sınav bitti',5400],['mert','sonunda',5340]];
/* aynı konuşma iki cihazda: telefon ve bilgisayar (Deniz'in iki cihazı) */
const konusma=[[v(3.4),re('d1',{ece:'🍿'})],[v(4.6),ty(G,'ece')],[v(8),m('a1','ece','Olur, kaçta?')],[v(8.8),ty(G,'mert')],[v(11),m('a2','mert','ben varım')]];
const devam=[[v(17.2),ty(G,'ece')],[v(18),re('d2',{mert:'👍'})],[v(20),m('a3','ece','tamam')],[v(20.6),ty(G,'can')],[v(22),m('a4','can','mısır benden')],[v(23.2),re('a4',{ece:'❤️',mert:'❤️'})]];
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
const hat=(...q)=>{const p=[];for(let i=0;i<q.length-1;i++)for(let j=0;j<14;j++){const t=j/14;p.push(Math.round(q[i][0]+(q[i+1][0]-q[i][0])*t),Math.round(q[i][1]+(q[i+1][1]-q[i][1])*t))}p.push(...q.at(-1));return p};
const S_={
  /* 1 · telefon: yaz, gönder, cevaplar (0 → 6 ölçü) */
  async telefon(ac,dz){const A=await ac({...TEL,dsf:4,ph:ph(),saat:SAAT,ls:LS,tema:ACIK,kur:(S,b)=>{liste(S,b);eski(S,b,G,ON)}});await git(A);
    /* gönderilen mesajın kimliği uygulamadan gelir; tepkiler için film kimliğine bağla */
    const son=(id,o)=>A=>{const l=[...A.S.D.keys()];const k=l.filter(x=>x.startsWith(G+'/msgs/')&&A.S.get(x)?.u===K.deniz.uid).sort((a,b)=>(A.S.get(a).at?.__ts||0)-(A.S.get(b).at?.__ts||0)).at(-1);if(!k){console.log('  ✗ mesaj yok');return}re(k.split('/').pop(),o)(A)};
    await A.cek(dz,6*B,[...yaz(.45,'Bu akşam film?',9,v(4)),...yaz(v(12.2),'9’da arıyorum',10,v(16)),...konusma.map(x=>x[0]===v(3.4)?[v(5.6),son('d1',{ece:'🍿'})]:x),...devam.map(x=>x[0]===v(18)?[v(18),son('d2',{mert:'👍'})]:x)]);await A.kapat()},
  /* 2 · aynı konuşma bilgisayarda (3. ölçüden) */
  async masa(ac,dz){const A=await ac({...PC,ph:ph(),saat:SAAT,ls:LS,tema:ACIK,kur:(S,b)=>{liste(S,b);eski(S,b,G,ON);[['d1','deniz','Bu akşam film?',6],['a1','ece','Olur, kaçta?',3],['a2','mert','ben varım',1]].forEach(([i,k,t,s])=>S.set(`${G}/msgs/${i}`,{u:K[k].uid,n:K[k].name,t,at:{__ts:b-s*1000},...(i==='d1'?{re:{[K.ece.uid]:'🍿'}}:{})}))}});await git(A);
    await A.cek(dz,3.2*B,[[v(4)+.05,m('d2','deniz','9’da arıyorum')],...devam.map(([t,f])=>[t-v(12),f])]);await A.kapat()},
  /* 3 · telefon: fotoğraf, anket, plan */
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
  async tasarim(ac,dz){for(const ad of TASARIM){if(process.env.TASARIM&&!process.env.TASARIM.split(',').includes(ad))continue;const A=await ac({...PC,w:1280,h:760,ph:ph(),saat:'2026-12-25T21:40:06+03:00',ls:{...LS,'toplanti:duzen':'{}'},tema:KOYU,kur:(S,b)=>{liste(S,b);eski(S,b,G,[['ece','Bu akşam film?',300],['mert','ben varım',240],['can','mısır benden',100]]);S.set(G+'/msgs/d1',{u:K.deniz.uid,n:'Deniz',t:'9’da arıyorum',at:{__ts:b-60000}})}});
      await A.ev(ad=>{const p=Duzen._PRE.pc.find(x=>x[0]===ad)[1];localStorage.setItem('toplanti:duzen',JSON.stringify(p?{pc:p}:{}));Duzen.apply()},ad);await git(A);await A.cek(path.join(dz,ad),1.6);await A.kapat()}},
  /* 12 · uygulamanın kendi açılışı */
  async lumen(ac,dz){const A=await ac({w:1280,h:720,dsf:2,tema:KOYU,ls:LS});await A.ev(()=>{Intro.play('lumen');Intro.seek(0)});for(let i=0;i<12;i++){await A.uyu(60);await A.ev(()=>Intro.seek(0));await A.sar(17)}await A.cek(dz,2.05,[],{her:i=>A.ev(ms=>Intro.seek(ms),i*1000/60)});await A.kapat()},
};
const ZEMIN=[['koi','okyanus'],['retro','mor'],['kuzey','orman'],['ates','lav'],['okyanus','okyanus'],['sakura','gul'],['sehir','gece'],['nebula','mor'],['yagmur','okyanus'],['kar','gece'],['galaksi','gece']];
const TASARIM=['Klasik','Şeker','Kuzey ışığı','Neon','Çizgi','Orman','Gün batımı','Dok','Uçan paneller','Cep telefonu'];
module.exports=S_;Object.defineProperty(module.exports,'_',{value:{B,ZEMIN,TASARIM}});
