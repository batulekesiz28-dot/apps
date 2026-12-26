/* 🎬 Gecenin filmi (2026-12-26, ek 163; kullanıcının seçtiği öneri: “Siz oynarken uygulama kahkahaları ve bağırışları yakalar. Gece bitince en iyi anlardan bir dakikalık film hazır olur… Kimse kaydete basmaz. Baştan herkesin onayı alınır”).
   Film BAŞLATANIN bilgisayarında çekilir ve kurgulanır (film-isci.js), dışarı çıkmaz; ancak “Sohbete at” derse gider. Kulak film-kulak.js (kahkaha/bağırış), sesi film-worklet.js verir.
   ONAY: durum mesajında `fl` {b: çektiğim film, e: sorulan film, v: 1 olsun / 0 istemiyorum}. “Olsun” diyene kadar kimsenin yüzü, sesi, ekranı filme girmez ve dinlenmez. Sonradan çıkarsa içinde olduğu anlar da silinir.
     `fl` yollamayan eski sürüme sorulamaz → o kişi filmde yoktur. Fısıltı filme girmez. Aynı anda tek film (iki kişi birden başlatırsa küçük kimlik kalır).
   AN: 0,48 sn'de bir herkesin puanı toplanır (iki kişi birden gülerse daha çok). Olay başlamadan 8,5 sn öncesi de alınır: komik olan şey kahkahadan önce olur. En iyi EN an durur.
   KURGU (plan): ~55 sn'lik en iyi anlar zaman sırasıyla, en iyisi sonda + ağır çekim, kapanışta “en çok gülen / en çok güldüren”. Film `toplanti` IndexedDB kv.film'de (yalnız sonuncusu) → Ayarlar › Kayıt.
   Yalnız bilgisayarda çekilir (WebCodecs + MediaStreamTrackProcessor); telefonda onay, izleme var. Film.durum/geldi/dustu/esle/ac/bitir/dock/ayar */
const Film=(()=>{
  const V='1',ONCE=8500,EN=16,BOY=25*1048576*.94,saat=()=>performance.timeOrigin+performance.now();let T=null,ZN=null,SOR=null,CV={},HZ=null;
  const can=()=>!MOBILE&&['MediaStreamTrackProcessor','VideoEncoder','VideoDecoder','AudioEncoder','OffscreenCanvas','AudioWorkletNode'].every(k=>typeof window[k]==='function');
  const kid=p=>p.st.uid||'n:'+p.id,tamam=p=>p.joined&&p.pc.connectionState==='connected',evet=p=>T&&p.st.fl?.e===T.id&&p.st.fl.v===1;
  const sahip=()=>[...P.values()].find(p=>p.st.fl?.b),durum=()=>({fl:{...(T?{b:T.id}:{}),...(CV.id?{e:CV.id,v:CV.v}:{})}});
  /* çekime giren herkes: ben + “olsun” diyenler */
  const kadro=()=>[{id:'me',ad:C.name||'Sen',uid:People.uid,ben:1},...[...P.values()].filter(p=>tamam(p)&&evet(p)).map(p=>({id:kid(p),ad:p.name,uid:p.st.uid,p}))];

  /* ── başlat ── */
  async function ac(){if(T||!C.in)return;if(!can()){toast('Film bu cihazda çekilemiyor. Bilgisayardaki uygulamadan ya da Chrome’dan başlat');return}const b=sahip();if(b){CV.id=b.st.fl.b;sor(b);return}
    const ctx=ensureCtx(),t=T={id:rid(),t0:Date.now(),k:C.dm||C.code,oda:C.code,iz:new Map(),mik:new Map(),kap:new Map(),adlar:new Map(),av:new Map(),h:new Map(),an:[],o:null,isi:0,gul:new Map(),guld:new Map(),no:0,soruldu:new Set()};
    try{t.w=new Worker('film-isci.js?v='+V);t.ku=new Worker('film-kulak.js?v='+V);t.w.onmessage=e=>isci(t,e.data);t.ku.onmessage=e=>{const d=e.data;if(d.t==='an')duy(t,d);else if(d.t==='hata')console.warn('film kulağı',d.m)};t.w.onerror=t.ku.onerror=e=>isci(t,{t:'hata',m:e.message||'işçi açılamadı'});
      t.w.postMessage({t:'kur'});t.dest=ctx.createMediaStreamDestination();t.dest.channelCount=2;/* herkes birden bağırınca ses patlamasın */t.lim=ctx.createDynamicsCompressor();t.lim.threshold.value=-9;t.lim.knee.value=6;t.lim.ratio.value=16;t.lim.attack.value=.002;t.lim.release.value=.18;t.lim.connect(t.dest);const pr=new MediaStreamTrackProcessor({track:t.dest.stream.getAudioTracks()[0]});t.w.postMessage({t:'ses',r:pr.readable},[pr.readable]);if(!ctx._film){await ctx.audioWorklet.addModule('film-worklet.js?v='+V);ctx._film=1}}
    catch(e){console.warn('film',e);kes(t);T=null;toast('Film başlatılamadı');return}
    if(T!==t)return;t.iv=setInterval(()=>{esle();tartis(t)},480);esle();Bil.play('on');bcast();boya();
    toast(P.size?'🎬 Film başladı. Arkadaşlarına soruldu, “olsun” diyen filme girer.':'🎬 Film başladı. Gelen arkadaşlarına da sorulacak.')}
  function kes(t){clearInterval(t.iv);t.mik.forEach(m=>{try{m.src.disconnect();m.g.disconnect()}catch{}});t.kap.forEach(k=>{try{k.n.port.postMessage('bit');k.src.disconnect()}catch{}});t.mik.clear();t.kap.clear();try{t.lim?.disconnect()}catch{}try{t.ku?.terminate()}catch{}t.dest?.stream.getTracks().forEach(x=>x.stop())}
  function isci(t,d){if(d.t==='hata'){console.warn('film',d.m);if(t===T){kes(t);t.w.terminate();T=null;bcast();boya();toast('Film çekilemiyor: bu bilgisayar görüntüyü işleyemedi')}}
    else if(d.t==='an'){const a=t.an.find(x=>x.id===d.id);if(!a)return;if(!d.ok){t.an.splice(t.an.indexOf(a),1);boya();return}a.b=d.b;a.s=d.s;a.hz=1;boya();a.uy?.()}
    else if(d.t==='yol'&&ZN){ZN.p=d.p;zemin()}else if(d.t==='olc')t.olc?.(d);
    else if(d.t==='film')bitti(t,d);else if(d.t==='bozuk'){console.warn('film kurgusu',d.m);t.w.terminate();ZN=null;zemin();toast('Film hazırlanamadı')}}

  /* ── kaynakları eşle: kimin görüntüsü, sesi, ekranı ── */
  function esle(){const t=T;if(!t)return;const k=kadro(),is=new Map(),ses=new Map(),mik=new Map(),kis=[];const canli=x=>x&&x.readyState==='live'?x:null;
    const ekr=canli(L.scr?.v)?{k:'s:me',iz:L.scr.v,on:Onde.on?'me':''}:(()=>{for(const q of k)if(q.p?.st.scr){const v=canli(scrOf(q.p)?.getVideoTracks()[0]);if(v)return{k:'s:'+q.id,iz:v,on:q.p.st.on?q.id:''}}return null})();if(ekr)is.set(ekr.k,ekr.iz);
    for(const q of k){t.adlar.set(q.id,q.ad);const v=canli(q.ben?L.cam:q.p.st.cam?camOf(q.p)?.getVideoTracks()[0]:null);if(!t.av.has(q.id))avatarla(t,q);if(ekr?.on!==q.id)kis.push({id:q.id,k:v?'c:'+q.id:null});if(v)is.set('c:'+q.id,v);
      const fis=q.ben?!!Soz.fis:Soz._t.wh.has(q.p.id);
      if(q.ben){if(L.proc)mik.set('me',[L.proc,fis]);if(L.scr?.a)ses.set('e:me',[L.scr.a,false])}
      else q.p.streams.forEach(s=>s.getAudioTracks().forEach(a=>{if(a.readyState==='live')(s.id===q.p.st.scrId?ses:mik).set((s.id===q.p.st.scrId?'e:':'')+q.id,[a,fis])}))}
    mik.forEach((v,i)=>ses.set(i,v));
    /* gürültü engelleme bazen gülüşü de siliyor (ölçüldü: ham 0,60 → temiz 0) → kendi mikrofonum açıkken kulak ham sesi de duyar; filme yine temiz ses girer */if(L.micOn&&canli(L.raw)&&L.proc?.enabled)mik.set('ham',[L.raw,false]);
    for(const[i,z]of t.iz)if(is.get(i)!==z){t.iz.delete(i);t.w.postMessage({t:'kapat',k:i})}
    for(const[i,z]of is)if(!t.iz.has(i))try{const r=new MediaStreamTrackProcessor({track:z}).readable;t.iz.set(i,z);t.w.postMessage({t:'kaynak',k:i,r},[r])}catch(e){console.warn('film kaynağı',e)}
    for(const[i,m]of t.mik)if(ses.get(i)?.[0]!==m.iz){try{m.src.disconnect();m.g.disconnect()}catch{}t.mik.delete(i)}
    for(const[i,[z,f]]of ses){let m=t.mik.get(i);if(!m)try{m={iz:z,src:L.ctx.createMediaStreamSource(new MediaStream([z])),g:L.ctx.createGain()};m.src.connect(m.g);m.g.connect(t.lim);t.mik.set(i,m)}catch(e){console.warn('film sesi',e);continue}m.g.gain.value=f?0:1}
    for(const[i,q]of t.kap)if(mik.get(i)?.[0]!==q.iz){try{q.n.port.postMessage('bit');q.src.disconnect()}catch{}t.kap.delete(i);t.ku.postMessage({t:'sil',id:i})}
    if(L.ctx._film)for(const[i,[z]]of mik)if(!t.kap.has(i))try{const c=new MessageChannel(),src=L.ctx.createMediaStreamSource(new MediaStream([z])),n=new AudioWorkletNode(L.ctx,'toplanti-film',{numberOfOutputs:0,channelCount:1,channelCountMode:'explicit'});n.port.postMessage(c.port1,[c.port1]);src.connect(n);t.kap.set(i,{iz:z,src,n});t.ku.postMessage({t:'kapi',id:i,p:c.port2},[c.port2])}catch(e){console.warn('film kulağı',e)}
    const dz={ekr:ekr?.k||null,kis,dur:false},y=JSON.stringify(dz);if(y!==t.dz){t.dz=y;t.w.postMessage({t:'duzen',...dz})}
    t.kd=k.map(q=>q.id)}
  /* fotoğrafı yoksa baş harfi */
  function avatarla(t,q){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),[r,g,b]=hue(q.p?.id||q.uid||'me');x.fillStyle=`rgb(${r},${g},${b})`;x.fillRect(0,0,256,256);x.fillStyle='#0B0C10';x.font=`650 104px ${yf()}`;x.textAlign='center';x.textBaseline='middle';x.fillText(initials(q.ad),128,134);t.av.set(q.id,1);
    const yolla=s=>createImageBitmap(s).then(b=>t.w.postMessage({t:'av',id:q.id,b},[b])).catch(()=>{});yolla(c);const u=q.uid&&People.ph(q.uid);if(u){const i=new Image();i.crossOrigin='anonymous';i.referrerPolicy='no-referrer';i.onload=()=>{x.drawImage(i,0,0,256,256);yolla(c)};i.src=u}}

  /* ── an yakalama ── */
  function duy(t,d){const q=d.id;if(q==='ham'){if(!L.micOn)return;d.id='me'}let h=t.h.get(d.id);if(!h)t.h.set(d.id,h={l:[],o:.03});const n=saat(),fis=d.id==='me'?!!Soz.fis:false;const x={t:n-500,k:fis?0:d.k,b:fis?0:d.b,s:d.s,d:d.d,q},o=h.l[h.l.length-1];if(o&&o.q!==q&&x.t-o.t<300)o.k=Math.max(o.k,x.k),o.b=Math.max(o.b,x.b),o.s=Math.max(o.s,x.s),o.d=Math.max(o.d,x.d);else h.l.push(x);if(h.l.length>110)h.l.splice(0,30);if(d.s>.3&&d.k<.15)h.o+=(d.d-h.o)*.05}
  /* bağırış ancak kişinin kendi olağan sesinden belirgin yüksekse */
  const deger=(h,x)=>Math.max(x.k>=.2?x.k:0,x.b>=.35&&x.d>h.o*1.6?x.b*.8:0);
  function tartis(t){const n=saat();let top=0,kac=0;const v={};for(const[id,h]of t.h){const x=h.l[h.l.length-1];if(!x||n-x.t>1500||!t.kd?.includes(id))continue;const e=deger(h,x);v[id]=e;top+=e;if(e>.2)kac++}
    t.isi=t.isi*.6+top;let o=t.o;if(!o){if(t.isi<.5)return;o=t.o={b:n-1400,son:n,p:0,tepe:n-500,tv:0,kim:{}}}
    if(top>.2){o.son=n;o.p+=top*(1+.5*(kac-1));if(top>o.tv){o.tv=top;o.tepe=n-500}for(const i in v)if(v[i]>.2)o.kim[i]=(o.kim[i]||0)+v[i]}
    if(n-o.son>1800||n-o.b>1e4){t.o=null;t.isi=0;if(o.p<.6)return;const on=t.an[t.an.length-1];kaydet(t,Math.max(o.b-ONCE,on?.t1||0),o.son+700,o)}}
  function kaydet(t,t0,t1,o,ms=0){const a={id:++t.no,t0,t1,tepe:o.tepe,p:o.p,kim:o.kim,kis:[...(t.kd||['me'])],at:Date.now(),el:o.el,e:{}};
    for(const i of a.kis){const h=t.h.get(i);if(h)a.e[i]=h.l.filter(x=>x.t>t0-1e3&&x.t<t1+1e3).map(x=>[Math.round(x.t),+deger(h,x).toFixed(2)]).filter(x=>x[1]>.2)}
    /* güldüren: kahkahadan önceki 5 saniyede en çok konuşan */
    if(!o.el){let en='',m=.6;for(const i of a.kis){const s=(t.h.get(i)?.l||[]).filter(x=>x.t>o.b-4500&&x.t<o.b+600&&x.s>.3&&x.k<.2).reduce((q,x)=>q+x.s,0);if(s>m){m=s;en=i}}if(en&&Object.keys(o.kim).some(i=>i!==en)){a.gd=en;t.guld.set(en,(t.guld.get(en)||0)+1)}for(const i in o.kim)t.gul.set(i,(t.gul.get(i)||0)+1)}
    t.an.push(a);const yolla=()=>{if(t.an.includes(a))t.w.postMessage({t:'an',id:a.id,t0:a.t0,t1:a.t1})};ms?setTimeout(yolla,ms):yolla();
    if(t.an.length>EN){const z=t.an.filter(x=>x.hz).sort((x,y)=>x.p-y.p)[0];if(z){t.an.splice(t.an.indexOf(z),1);t.w.postMessage({t:'at',id:z.id})}}boya(1)}
  /* “Anı ekle”: son 14 saniye */
  function ekle(){const t=T;if(!t)return;const n=saat();if(t.elT&&n-t.elT<4e3)return;t.elT=n;kaydet(t,n-14e3,n+900,{tepe:n-2500,p:50,kim:{},el:1},950);toast('🎬 Son 14 saniye filme eklendi')}
  /* kişi filmden çıktı: içinde olduğu her an gider */
  function cikar(i){const t=T;if(!t)return;t.o=null;t.isi=0;t.an.filter(a=>a.kis.includes(i)).forEach(a=>{t.an.splice(t.an.indexOf(a),1);t.w.postMessage({t:'at',id:a.id})});t.w.postMessage({t:'temizle'});t.h.delete(i);t.gul.delete(i);t.guld.delete(i);esle();boya()}

  /* ── bitir → plan → kurgu ── */
  const yf=()=>getComputedStyle(document.body).fontFamily||'sans-serif';
  function metin(s,{b=30,k=600,r='#F4F5FA',g=0}={}){const c=document.createElement('canvas'),x=c.getContext('2d'),L_=[].concat(s),z=2,ol=(q,i)=>`${i&&L_.length>1?700:k} ${(i&&L_.length>1?b*1.45:b)*z}px ${yf()}`;let w=0;L_.forEach((q,i)=>{x.font=ol(q,i);w=Math.max(w,x.measureText(q).width)});c.width=Math.ceil(w+40);c.height=Math.ceil(b*z*(L_.length>1?3.4:1.7));x.textAlign='center';x.textBaseline='middle';if(g){x.shadowColor='rgba(0,0,0,.7)';x.shadowBlur=14}
    L_.forEach((q,i)=>{x.font=ol(q,i);x.fillStyle=L_.length>1&&!i?'#B9BDCB':r;x.fillText(q,c.width/2,L_.length>1?(i?b*z*2.25:b*z*.8):c.height/2)});return createImageBitmap(c)}
  const enCok=m=>{const l=[...m].sort((a,b)=>b[1]-a[1]);return l[0]&&l[0][1]>=2&&l[0][1]>(l[1]?.[1]||0)?l[0]:null};
  async function plan(t){const l=t.an.filter(a=>a.hz);if(!l.length)return null;const sr=[...l].sort((a,b)=>b.p-a.p),az=l.length<5;let kal=az?80:50;const sc=[];for(const a of sr){if(kal<4)break;let b=Math.max(a.b,a.el?a.b:a.tepe-(az?1e4:6500)),s=Math.min(a.s,a.el?a.s:Math.min(a.t1,a.tepe+(az?6e3:3700)));const u=Math.min((s-b)/1e3,az?16:11,kal);if((s-b)/1e3>u)b=Math.max(b,Math.min(a.tepe-u*650,s-u*1e3)),s=Math.min(s,b+u*1e3);if(s-b<2500)continue;kal-=(s-b)/1e3;sc.push({id:a.id,b,s,tepe:Math.max(b,Math.min(s-200,a.tepe)),e:a.e,en:Object.entries(a.kim).sort((x,y)=>y[1]-x[1])[0]?.[0]||'',at:a.at,el:a.el})}
    if(!sc.length)return null;await document.fonts?.load?.(`700 80px ${yf()}`).catch(()=>{});const iyi=sc.find(a=>!a.el)||sc[0],sn=sc.length>1?iyi:null,klip=sc.filter(a=>a!==sn).sort((a,b)=>a.at-b.at),z={};for(const a of sc){const d=new Date(a.tepe-saat()+Date.now());z[a.id]=await metin(String(d.getHours()).padStart(2,'0')+'.'+String(d.getMinutes()).padStart(2,'0'),{b:26,g:1})}
    const od=[];for(const[m,ad]of[[t.gul,'En çok gülen'],[t.guld,'En çok güldüren']]){const e=t.adlar.size>1&&enCok(m);if(!e)continue;const k=sc.find(a=>m===t.gul?a.en===e[0]:l.find(x=>x.id===a.id)?.gd===e[0])||sc.find(a=>l.find(x=>x.id===a.id)?.kis.includes(e[0]));if(k)od.push({id:e[0],klip:k.id,t:m===t.gul?k.tepe:Math.max(k.b,k.tepe-2500),y:await metin([ad,String(t.adlar.get(e[0])||'').split(' ')[0].slice(0,16)],{b:32})})}
    const top=sc.reduce((a,k)=>a+(k.s-k.b)/1e3,0)+14;return{klip,son:sn,odul:od,saat:z,br:Math.round(Math.min(3.6e6,BOY*8/top-150e3)),yazi:{bas:await metin('Gecenin filmi',{b:92,k:700}),tarih:await metin(new Date(t.t0-6*36e5).toLocaleDateString('tr',{day:'numeric',month:'long',weekday:'long'}),{b:26,k:500,r:'#C9CCD8'}),enIyi:await metin('Gecenin anı',{b:80,k:700}),tekrar:await metin('Bir daha',{b:34,g:1})}}}
  async function bitir(){const t=T;if(!t)return;const n=saat();if(t.o&&t.o.p>=.6){const o=t.o;t.o=null;kaydet(t,Math.max(o.b-ONCE,t.an[t.an.length-1]?.t1||0),Math.min(o.son+700,n),o)}T=null;kes(t);t.w.postMessage({t:'duzen',ekr:null,kis:[],dur:false});if(C.in)bcast();boya();
    /* yoldaki anlar gelsin */await Promise.race([Promise.all(t.an.filter(a=>!a.hz).map(a=>new Promise(r=>a.uy=r))),new Promise(r=>setTimeout(r,2500))]);
    let p=null;try{p=await plan(t)}catch(e){console.warn('film planı',e)}if(!p){t.w.terminate();toast('Bu kez film çıkmadı: yakalanan bir an yok');return}
    ZN={p:0};HZ=null;zemin();t.w.postMessage({t:'film',p})}
  async function bitti(t,d){t.w.terminate();ZN=null;const g=new Date(t.t0-6*36e5),f={b:d.b,sn:d.sn,at:t.t0,k:t.k,ad:`Gecenin filmi ${g.toLocaleDateString('tr',{day:'numeric',month:'long'})}.mp4`};HZ=f;kv(f).catch(e=>console.warn('film saklanamadı',e));Bil.play('hello');zemin()}
  const kv=v=>new Promise((ok,no)=>{const r=indexedDB.open('toplanti',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onerror=()=>no(r.error);r.onsuccess=()=>{const d=r.result,t=d.transaction('kv',v===undefined?'readonly':'readwrite'),q=v===undefined?t.objectStore('kv').get('film'):v?t.objectStore('kv').put(v,'film'):t.objectStore('kv').delete('film');t.oncomplete=()=>{d.close();ok(q.result)};t.onerror=()=>{d.close();no(t.error)}}});

  /* ── onay ── */
  function geldi(p,eski){const f=p.st.fl;if(T){if(f?.b&&f.b<T.id){/* ikisi birden başlattı */const t=T;T=null;kes(t);t.w.terminate();boya();bcast()}
      else{const o=eski?.fl;if(o?.e===T.id&&o.v===1&&!(f?.e===T.id&&f.v===1)){cikar(kid(p));toast(`${p.name} filmden çıktı, olduğu anlar silindi`)}else if(evet(p)&&!(o?.e===T.id&&o.v===1)){toast(`${p.name} filmde`);esle()}else if(f?.e===T.id&&f.v===0&&!(o?.e===T.id))toast(`${p.name} filmde olmayacak`);
        else if(!f&&!T.soruldu.has(p.id)){T.soruldu.add(p.id);toast(`${p.name} eski sürümde, ona sorulamıyor. Sayfayı yenilerse sorulur`)}boya()}}
    if(!T){if(f?.b){if(CV.id!==f.b){CV={id:f.b,v:undefined};const h=lsg('toplanti:film',{});if(h.id===f.b)CV.v=h.v;if(CV.v===undefined)sor(p);else bcast()}}else if(eski?.fl?.b&&eski.fl.b===CV.id){if(CV.v===1)toast(`🎬 ${p.name} filmi bitirdi`);CV={};kapSor()}boya()}}
  const dustu=p=>{if(p?.st?.fl?.b&&p.st.fl.b===CV.id){kapSor();setTimeout(()=>{if(!sahip())boya()},50)}else boya()};
  const kapSor=()=>{SOR?.remove();SOR=null};
  function sor(p){kapSor();const d=SOR=document.createElement('div');d.className='fl-s';d.setAttribute('role','alertdialog');d.setAttribute('aria-label','Gecenin filmi');d.innerHTML=`<b>🎬 ${esc(p.name)} gecenin filmini çekiyor</b><p>Güldüğünüz anlardan bir dakikalık film olacak. Yüzün, sesin ve paylaştığın ekran girsin mi? İstediğin an çıkarsın.</p><div><button type="button" class="btn pri" data-fl="1">Olsun</button><button type="button" class="btn sec" data-fl="0">Ben olmayayım</button></div>`;document.body.append(d);Bil.play('soft');if(!RM())d.animate([{opacity:0,transform:'translate(-50%,14px)'},{opacity:1,transform:'translate(-50%,0)'}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'})}
  function cevap(v){CV.v=v;lss('toplanti:film',{id:CV.id,v});kapSor();bcast();boya();if(v)toast('🎬 Filmdesin. Yukarıdan istediğin an çıkabilirsin.')}

  /* ── görünen yerler ── */
  function dock(){const b=$('#dock [data-a=film]');if(!b)return;b.hidden=!can()&&!T;b.innerHTML=`${ic('film')}<span class="lb">${T?'Filmi bitir':'Film'}</span>`;b.classList.toggle('on-rec',!!T);b.setAttribute('aria-pressed',String(!!T));b.setAttribute('aria-label',T?'Filmi bitir':'Gecenin filmini çek');b.dataset.tip=T?'Filmi bitir ve hazırla':'Gecenin filmi — güldüğünüz anlar kendiliğinden film olur'}
  function boya(yeni){dock();const c=$('#flChip');if(!c)return;const s=!T&&sahip();if(T){const n=T.an.length;c.hidden=false;const h=`<span>🎬 ${n?n+' an':'Film'}</span><button type="button" data-fl="ekle" data-tip="Az önce olanı filme ekle">Anı ekle</button>`;if(c._h!==h)c.innerHTML=c._h=h;if(yeni&&!RM())c.firstChild.animate([{transform:'scale(1)'},{transform:'scale(1.18)',offset:.35},{transform:'scale(1)'}],{duration:420,easing:'cubic-bezier(.2,.9,.3,1.2)'})}
    else if(s&&CV.id===s.st.fl.b&&CV.v===1){c.hidden=false;const h='<span>🎬 Filmdesin</span><button type="button" data-fl="cik">Çık</button>';if(c._h!==h)c.innerHTML=c._h=h}else{c.hidden=true;c._h=''}}
  /* görüşme bitince de duran küçük kart: hazırlanıyor → hazır */
  function zemin(){let e=$('.fl-p');if(!ZN&&!HZ){e?.remove();return}if(!e){e=document.createElement('div');e.className='fl-p';e.setAttribute('role','status');document.body.append(e);if(!RM())e.animate([{opacity:0,transform:'translate(-50%,16px)'},{opacity:1,transform:'translate(-50%,0)'}],{duration:280,easing:'cubic-bezier(.2,.8,.2,1)'})}
    if(ZN){if(e.dataset.d!=='z'){e.dataset.d='z';e.innerHTML='<span>🎬 Gecenin filmi hazırlanıyor</span><i><b></b></i>'}e.querySelector('i b').style.transform=`scaleX(${ZN.p||.01})`}else{e.dataset.d='h';e.innerHTML=`<span>🎬 Gecenin filmi hazır</span><button type="button" class="btn pri" data-fl="izle">İzle</button><button type="button" class="fl-x" data-fl="kap" aria-label="Kapat">${ic('x')}</button>`}}
  function izle(f=HZ){if(!f)return;HZ=null;zemin();$('.sh-bg.fls')?.remove();const u=URL.createObjectURL(f.b),bg=document.createElement('div');bg.className='sh-bg fls';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label','Gecenin filmi');const geri=document.activeElement;
    bg.innerHTML=`<div class="sh"><div class="sh-h"><h2>Gecenin filmi</h2><button type="button" class="sd-x" data-fv="x" aria-label="Kapat">${ic('x')}</button></div><div class="sh-b"><video src="${u}" controls autoplay playsinline></video><div class="fl-d"><button type="button" class="btn pri" data-fv="at">Sohbete at</button><button type="button" class="btn sec" data-fv="in">İndir</button></div><p class="hint">Film yalnız bu bilgisayarda. Sohbete atmazsan kimse görmez.</p></div></div>`;
    const key=e=>{if(e.key==='Escape'&&!document.fullscreenElement){e.stopPropagation();kapat()}},kapat=()=>{removeEventListener('keydown',key,true);$('video',bg)?.pause();outAnim(bg);setTimeout(()=>URL.revokeObjectURL(u),6e4);try{geri?.isConnected&&geri.focus()}catch{}};addEventListener('keydown',key,true);
    bg.addEventListener('click',e=>{const k=e.target.closest('[data-fv]')?.dataset.fv;if(e.target===bg||k==='x')kapat();else if(k==='in'){const a=document.createElement('a');a.href=u;a.download=f.ad;document.body.append(a);a.click();a.remove()}else if(k==='at'){const x=e.target.closest('button');x.disabled=true;Chat.sendFiles(f.k,[new File([f.b],f.ad,{type:'video/mp4'})],'🎬 Gecenin filmi');kapat();toast('Film sohbete gidiyor')}});
    document.body.append(bg);if(!RM())$('.sh',bg).animate([{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0'}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'});$('.sd-x',bg).focus()}
  /* Ayarlar › Kayıt: son film */
  async function ayar(b){let f=null;try{f=await kv()}catch{}if(!f?.b||!b.isConnected||$('.fl-a',b))return;const d=document.createElement('div');d.className='fl-a';d.innerHTML=`<span class="lb">Gecenin filmi</span><div class="opt"><div><b>${esc(f.ad.replace(/\.mp4$/,''))}</b><small>${Math.round(f.sn)} sn · son çektiğin film</small></div><button type="button" class="btn sec sm" data-fl="son">İzle</button><button type="button" class="btn sec sm" data-fl="sil">Sil</button></div>`;b.append(d)}
  document.addEventListener('click',async e=>{const b=e.target.closest?.('[data-fl]');if(!b)return;const k=b.dataset.fl;if(k==='1'||k==='0')cevap(+k);else if(k==='ekle')ekle();else if(k==='cik')cevap(0);else if(k==='izle')izle();else if(k==='kap'){HZ=null;zemin();toast('Film Ayarlar › Kayıt’ta duruyor')}else if(k==='son'){const f=await kv().catch(()=>null);if(f)izle(f)}else if(k==='sil'){await kv(null).catch(()=>{});b.closest('.fl-a')?.remove();toast('Film silindi')}});
  addEventListener('beforeunload',e=>{if(T&&T.an.length||ZN){e.preventDefault();e.returnValue=''}});
  /* görüşmeden çıkıldı */
  const cik=()=>{CV={};kapSor();if(T)bitir()};
  return{can,ac,bitir,durum,geldi,dustu,cik,dock,boya,ayar,izle,get on(){return!!T},_t:()=>T,_z:()=>ZN,_h:()=>HZ,_kv:kv,olc:()=>new Promise(r=>{if(!T)return r(null);T.olc=r;T.w.postMessage({t:'olc'})})}})();
