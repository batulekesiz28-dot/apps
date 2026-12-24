/* Filmin uygulama sahneleri. Her sahne gerçek uygulamada, sahte hesaplarla oynanır (cekim.js). Süreler müziğin ölçüsüne göre: ölçü = 1.8606 sn, bkz. kurgu.py */
const GEN=process.env.DIK?{w:800,h:1000,dsf:2}:{w:1152,h:648,dsf:2}; /* DIK=1: telefon sürümünün dikey çekimi */
const fs=require('fs'),path=require('path');const {K}=require('./cekim.js');
const res=n=>'data:image/jpeg;base64,'+fs.readFileSync(path.join(__dirname,'varlik',n+'.jpg')).toString('base64');
const ph=()=>({deniz:res('deniz'),ece:res('ece'),mert:res('mert'),can:res('can')});
const G='toplanti/CUMAEK',GZ='toplanti/PLANEK',LS={'toplanti:tpm':'"kapali"','toplanti:tpn':'1','toplanti:gowns':'{}'};
const oda=(S,base,kod,ad,uid=K.deniz.uid)=>{S.set(`toplanti/${kod}/meta/info`,{n:ad});S.set(`toplanti_users/${uid}/rooms/${kod}`,{at:{__ts:base}})};
const eski=(S,base,g,l)=>l.forEach(([k,t,sn],i)=>S.set(`${g}/msgs/e${i}`,{u:K[k].uid,n:K[k].name,t,at:{__ts:base-sn*1000}}));
const ty=(g,k,on=1)=>A=>A.S.set(`${g}/seen/${K[k].uid}`,{n:K[k].name,at:{__ts:Math.floor(A.now)},ty:{__ts:on?Math.floor(A.now):0}});
const m=(g,id,k,t,x)=>A=>{ty(g,k,0)(A);A.msj(g,id,k,t,x)};
const git=async(A,kod,ms=3500)=>{await A.ev(k=>People.go('sohbet='+k),kod);await A.sar(ms);await A.ev(()=>document.activeElement?.blur())};
/* yazma kutusuna harf harf yaz (saniyede ~9 harf), sonra gönder */
const yaz=(sn,metin,hiz=9)=>{const l=[];[...metin].forEach((h,i)=>l.push([sn+i/hiz+(i%5===3?.05:0),A=>A.ev(t=>{const e=document.querySelector('.ch-f textarea');e.value=t;e.dispatchEvent(new Event('input',{bubbles:true}))},metin.slice(0,i+1))]));l.push([sn+metin.length/hiz+.35,A=>A.ev(()=>document.querySelector('.ch-f .ch-s').click())]);return l};
module.exports={
  /* telefon: “Bu akşam film?” → Can pastayı yanlış gruba yazar → mesaj yanar → “ne sildin” */
  async telefon(ac,dz){const A=await ac({w:390,h:844,dsf:3,ph:ph(),saat:'2026-12-25T20:47:06+03:00',ls:LS,tema:{ui:'md3',p:'gece',anim:'kar',ph:'z'},kur:(S,b)=>{oda(S,b,'CUMAEK','Cuma ekibi');eski(S,b,G,[['mert','yarın sınav yok, ilk defa',5400],['can','kutlayalım bence',5340],['ece','Bu akşam film?',9]])}});
    await git(A,'CUMAEK',9000);
    await A.cek(dz,21.9,[[.9,ty(G,'mert')],[2.1,m(G,'a1','mert','ben varım')],...yaz(2.7,'10 gibi başlayalım mı'),
      [5.6,ty(G,'ece')],[6.7,m(G,'a2','ece','olur')],[7.2,ty(G,'can')],[9.35,m(G,'a3','can','pastayı aldım, 12’de Ece’nin kapısındayız')],
      [10.7,ty(G,'mert')],[11.5,m(G,'a4','mert','CAN')],[12.15,m(G,'a5','mert','yanlış grup')],
      [13.8,A=>{const d=A.S.get(G+'/msgs/a3');A.S.set(G+'/msgs/a3',{u:d.u,n:d.n,at:d.at,x:true,t:'',re:{}})}],
      [16.3,ty(G,'ece')],[17.5,m(G,'a6','ece','ne sildin')],[18.0,ty(G,'can')],[19.3,m(G,'a7','can','hiç')],[20.0,ty(G,'ece')],[20.95,m(G,'a8','ece','peki')]]);await A.kapat()},
  /* gizli grup: pasta fotoğrafı, telaş */
  async gizli(ac,dz){const A=await ac({w:390,h:844,dsf:3,ph:ph(),saat:'2026-12-25T20:51:10+03:00',ls:LS,tema:{ui:'md3',p:'gece',anim:'kar',ph:'z'},kur:(S,b)=>{oda(S,b,'PLANEK','Ece’siz');eski(S,b,GZ,[['mert','Ece bu gece evde, sordum',7300],['can','pastayı ben hallediyorum',7200]])}});
    await git(A,'PLANEK',7000);const f=path.join(__dirname,'varlik','pasta.jpg');
    await A.cek(dz,9.4,[[.25,ty(GZ,'can')],[.55,m(GZ,'b0','can','',{ek:{f:{nm:'IMG_2041.jpg',sz:fs.statSync(f).size,ty:'image/jpeg',w:720,h:900,th:res('pasta'),id:'fpasta1abc234',np:1}}})],
      [1.3,ty(GZ,'can')],[2.35,m(GZ,'b1','can','görmemiştir di mi')],[2.9,ty(GZ,'mert')],[4.0,m(GZ,'b2','mert','“peki” yazdı')],[4.5,ty(GZ,'mert')],[5.2,m(GZ,'b3','mert','görmüş')],...yaz(5.75,'görse uyuyamazdı. plan aynı',15)]);await A.kapat()},
  /* bilgisayar: herkes aramada, film birlikte izleniyor, konuşmalar altyazıda. Film kareleri: film/ (Sintel, CC BY 3.0) */
  async gorusme(ac,dz){const A=await ac({...GEN,ph:ph(),saat:'2026-12-25T23:18:00+03:00',ls:{...LS,'toplanti:cfg':{},'toplanti:sbx':'1',...(process.env.DIK?{'toplanti:lay':{m:'bottom',h:190}}:{})},tema:{ui:'md3',p:'gece',anim:'',mode:'dark'},kur:(S,b)=>oda(S,b,'CUMAEK','Cuma ekibi')});
    const FK=process.env.FILM_KARE,N=fs.readdirSync(FK).filter(x=>/jpg$/.test(x)).length;await A.p.exposeFunction('__film',i=>fs.readFileSync(path.join(FK,String(i%N+1).padStart(4,'0')+'.jpg')).toString('base64'));
    await A.ev(async k=>{const an=u=>{const a={fftSize:32,u,getFloatTimeDomainData(d){const t=performance.now()/1000,s=window.__kon===u?(.09+.07*Math.abs(Math.sin(t*7.3))+.05*Math.abs(Math.sin(t*17))):0;for(let i=0;i<d.length;i++)d[i]=i%2?s:-s}};return a};
      C.code='CUMAEK';C.name='Deniz';C.in=true;C.t0=Date.now()-1000*(74*60+12);C.mode='open';L.micOn=true;L.raw={getTracks:()=>[],getAudioTracks:()=>[]};window.level=x=>{if(!x?.u)return 0;const d=new Float32Array(32);x.getFloatTimeDomainData(d);let s=0;for(const v of d)s+=v*v;return Math.min(1,Math.sqrt(s/32)*4.2)};window.sig=async()=>{};window.netTick=()=>{};
      for(const u of ['ece','mert','can']){const x=k[u];P.set(x.uid,{id:x.uid,name:x.name,pc:{connectionState:'connected',signalingState:'stable',getReceivers:()=>[],getSenders:()=>[],getTransceivers:()=>[],getStats:async()=>new Map(),close(){}},dc:{readyState:'open',send(){},close(){}},fd:{readyState:'open',send(){},close(){}},st:{cam:false,mic:true,uid:x.uid},streams:new Map(),an:an(x.uid),joined:1,stats:{},at:Date.now()-4e6,lvl:0})}
      window.toast=()=>{};callUI();Watch.start({k:'vid',id:'about:blank#film.mp4',u:'about:blank',s:0,play:false},k.ece.uid,{name:'Ece'});paintStage()},K);
    await A.sar(600);await A.ev(()=>{const w=document.querySelector('.wt-p');w.innerHTML='<canvas width="1920" height="818" style="width:100%;height:100%;object-fit:contain;display:block;background:#000"></canvas>';document.querySelectorAll('.toast').forEach(x=>x.remove());window.__fi=0;window.__fc=w.firstChild.getContext('2d')});
    const cap=(u,id,l,f)=>A=>A.ev(([u,n,id,x,f])=>{window.__kon=f===2?'':u;if(f<2)CC.recv({id:u,name:n},{id,x,f})},[K[u].uid,K[u].name,id,l,f]);
    const soz=(sn,u,id,t)=>{const w=t.split(' ');return[...w.map((_,i)=>[sn+i*.24,cap(u,id,w.slice(0,i+1).join(' '),i===w.length-1?1:0)]),[sn+w.length*.24+.2,cap(u,id,'',2)]]};
    await A.ev(()=>{CC.toggle(true)});await A.sar(3500);
    const kare0=A.kare;let i=0,n=0;const film=async()=>{const b=await A.ev(async i=>{const im=new Image();im.src='data:image/jpeg;base64,'+await __film(i);await im.decode();const c=window.__fc;c.drawImage(im,0,0,1920,818)},i++)};
    const l=[];for(let q=0;q<13.2*30;q++)l.push([q/30,film]);
    await A.cek(dz,13.1,[...l,...soz(1.2,'ece','c1','bu sahneyi üçüncü kez izliyorum'),...soz(5.9,'mert','c2','ve üçüncü kez ağlıyorsun'),...soz(8.4,'ece','c3','ağlamıyorum toz kaçtı')]);await A.kapat()},
  /* saat ilerler, sohbetin havası değişir: aynı sohbet, beş arka plan (her biri bir ölçü) */
  async hava(ac,dz){const L=[['can','bittim ben, iyi film',23*60+41],['mert','uykum geldi',23*60+46],['can','benim de',23*60+52],['ece','bu kadar mı, cuma akşamı??',23*60+56],['ece','iyi geceler o zaman',23*60+59]];
    const T=[['kar','gece'],['camda','okyanus'],['galaksi','mor'],['kuzey','orman'],['ates','lav']];const sec=process.env.HAVA;
    for(let q=0;q<5;q++){if(sec&&!sec.includes(q))continue;const [an,p]=T[q],dk=L[q][2],h=`2026-12-25T${dk/60|0}:${String(dk%60).padStart(2,'0')}:20+03:00`;
      const A=await ac({...GEN,ph:ph(),saat:h,ls:{...LS,'toplanti:sbx':'1'},tema:{ui:'md3',p,anim:an},kur:(S,b)=>{oda(S,b,'CUMAEK','Cuma ekibi');[['ece','başlıyoruz, herkes burada mı',22*60+3],['deniz','burdayım',22*60+3],['mert','mısır patlattım gelin',22*60+4],...L.slice(0,q)].forEach(([k,t,d],i)=>S.set(`${G}/msgs/h${i}`,{u:K[k].uid,n:K[k].name,t,at:{__ts:b-(dk-d)*6e4-9000+i*900}}))}});
      await git(A,'CUMAEK',an==='kar'?26000:9000);await A.cek(dz+q,2.3,[[.45,m(G,'y'+q,L[q][0],L[q][1])]]);await A.kapat()}},
  /* gece yarısı */
  async dogum(ac,dz){const A=await ac({...GEN,ph:ph(),saat:'2026-12-26T00:00:01+03:00',ls:{...LS,'toplanti:sbx':'1'},tema:{ui:'md3',p:'gece',anim:'havai'},kur:(S,b)=>{oda(S,b,'CUMAEK','Cuma ekibi');eski(S,b,G,[['can','benim de',500],['ece','bu kadar mı, cuma akşamı??',250],['ece','iyi geceler o zaman',42]])}});
    await git(A,'CUMAEK',5000);
    const fis=[[.0,.62,.30],[.35,.80,.42],[.9,.50,.22],[1.25,.70,.55],[1.9,.86,.25],[2.6,.58,.40],[3.6,.76,.30],[4.5,.60,.62],[5.6,.82,.48],[6.4,.50,.52],[7.3,.66,.72],[8.2,.52,.62],[8.7,.42,.72],[9.6,.55,.80],[10.3,.40,.62]].map(([t,x,y])=>[t,A=>A.ev(([x,y])=>LookFX.burst(x*innerWidth,y*innerHeight),[x,y])]);
    await A.cek(dz,11.4,[...fis,[.05,m(G,'d0','mert','İYİ Kİ DOĞDUN')],[.5,m(G,'d1','can','iyi ki doğdun ece')],[.95,m(G,'d2','deniz','iyi ki doğdun 🎂')],[1.4,m(G,'d3','mert','🎉🎉🎉')],
      [2.9,ty(G,'ece')],[4.6,m(G,'d4','ece','siz')],[4.9,ty(G,'ece')],[6.5,m(G,'d5','ece','hani uykunuz gelmişti')],[7.1,ty(G,'can')],[8.45,m(G,'d6','can','kapıyı aç')]]);await A.kapat()},
  /* pasta sahnesindeki telefonun ekranı (tek kare) */
  async son(ac,dz){const A=await ac({w:390,h:844,dsf:3,ph:ph(),saat:'2026-12-26T00:00:40+03:00',ls:LS,tema:{ui:'md3',p:'gece',anim:'kar',ph:'z'},kur:(S,b)=>{oda(S,b,'CUMAEK','Cuma ekibi');eski(S,b,G,[['mert','İYİ Kİ DOĞDUN',39],['can','iyi ki doğdun ece',38],['deniz','iyi ki doğdun 🎂',37],['ece','siz',22],['ece','hani uykunuz gelmişti',20],['can','kapıyı aç',9]])}});
    await git(A,'CUMAEK',5000);fs.mkdirSync(dz,{recursive:true});await A.foto(path.join(dz,'0000.jpg'));await A.kapat()},
};
