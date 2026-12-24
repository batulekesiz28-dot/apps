/* 📱 Telefon arka planları (2026-12-25, kullanıcı: “telefonda galaksi gibi ağır 3B arka planlar çalışmıyor; hiç değilse yağmur/kar optimize olsun, aşırı kasma olmasın”).
   Çizim burada YOK: telgl.js çizer (işçi + ekran kartı → uygulama meşgulken de akar). Bu dosya tuvali kurar, sahneyi/ayarı iletir, kademeyi ayarlar, küçük resimleri ister.
   İşçide WebGL açamayan eski telefonda aynı motor sayfanın içinde çalışır (`ana`); hiç açılamıyorsa `has` hep false olur, zemin düz kalır (`toplanti:bggl`, 3 gün sonra yeniden denenir).
   Kademe (`toplanti:bgkad`, 7 gün, SAHNE BAŞINA — ağır sahne ötekileri kısmasın): 3 tam → 2 ve 1 daha düşük çözünürlük + az tane + parmakla kaydırırken bekler → 0 duran resim. Ölçen: motorun ilk kareleri (`olc`), motorun gecikmesi (`yavas`), kaydırma (`say`, yalnız 3 → 2).
   look.js `telKat` kullanır; bilgisayar lookfx.js'te kalır (telefona hiç inmez). Yeni sahne = telgl.js SC + SAH + look.js FX/CATS. telgl.js değişince de telbg.js'in ?v='si artar (aynı sayıyla iner). */
window.TelBg=(()=>{
  const LSK='toplanti:bgkad',YOK='toplanti:bggl',AD=document.currentScript.src.replace(/telbg\.js/,'telgl.js'),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),oku=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}},yaz=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
  const SAH=new Set('kar yagmur yildiz aurora kabarcik dalga akis galaksi sarmal carpisma kuasar kume yorunge karadelik nebula warp ag kayan izgara pusula zen halka kure okyanus bulut kuzey sonbahar sakura koi denizanasi camda ates bocek sehir retro havai matrix lav kristal akiskan akim ipek bokeh'.split(' '));
  const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='off';
  let KIS=1,ana=!(window.Worker&&window.OffscreenCanvas&&HTMLCanvasElement.prototype.transferControlToOffscreen),GL=!!window.WebGLRenderingContext&&!(Date.now()-(oku(YOK)?.t||0)<3*864e5),W=null,CV=null,H=null,bekle=0,gecis=0,cag=0,EN=innerWidth,BOY=innerHeight;
  const K0=oku(LSK),kilit=!!K0?.s,/* s: kademe elle sabit (testler) */SV=K0?.k&&Date.now()-K0.t<7*864e5?K0.k:{},kad=k=>kilit?cl(K0.v|0,0,3):Math.min(ana?2:3,SV[k]??((navigator.deviceMemory||4)<=2?2:3));let LV=kad('');try{localStorage.removeItem('toplanti:bgsev')/* eski motorun kademesi */}catch{}
  const SEV=[{d:1,az:.6,sabit:1},{d:.75,az:.55},{d:1.1,az:.7},{d:1.5,az:1}],kal=()=>({w:EN,h:BOY,d:Math.min(devicePixelRatio||1,SEV[LV].d),az:SEV[LV].az,ara:33,sabit:SEV[LV].sabit||RM()?1:0});
  /* motora bağ: işçi ya da sayfa içi betik; ikisi de aynı mesajları konuşur */
  function bag(){if(W)return W;if(!ana){const w=new Worker(AD);w.onmessage=e=>al(e.data);w.onerror=e=>{e.preventDefault?.();boz(e.message||'işçi')};W={post:(m,t)=>w.postMessage(m,t||[]),kapat:()=>w.terminate()}}
    else{const q=[],kur=()=>{TelGL.al=al;q.splice(0).forEach(m=>TelGL.post(m))};W={post:m=>window.TelGL?.al===al?TelGL.post(m):q.push(m),kapat:()=>window.TelGL?.post({t:'bit'})};if(window.TelGL)kur();else{const s=document.createElement('script');s.src=AD;s.onload=kur;s.onerror=()=>boz('betik');document.body.append(s)}}
    W.post({t:'kis',v:KIS});if(document.hidden||cag)W.post({t:'dur',v:1});return W}
  /* açılamadı: önce sayfa içi kip, o da olmazsa düz zemin */
  function boz(x){console.warn('arka plan motoru:',x);clearTimeout(bekle);clearTimeout(gecis);gecis=0;W?.kapat();W=null;CV?.remove();CV=null;BK.clear();yol=0;if(!ana){ana=true;if(H)kur(H.el,H.k,H.o)}else{GL=false;yaz(YOK,{t:Date.now()});H=null;window.Look?.apply()}}
  function al(m){if(m.bad)return boz(m.bad);if(m.kucuk)return kucuk(m);if(m.ok){clearTimeout(bekle);bekle=0;if(CV)CV.style.opacity=1;return}if(kilit||m.s&&m.s!==H?.k)return;if(m.yavas||m.olc>[1e9,22,14,8][LV])dus()}
  function dus(){if(!LV||kilit||!H)return;SV[H.k]=--LV;yaz(LSK,{t:Date.now(),k:SV});W?.post({t:'boy',...kal()})}
  /* el içine kur; o:{sp hız, dn yoğunluk, ao belirginlik, pal:{acc,ink,bg,light}}. Aynı sahnede sadece ayar gider */
  function kur(el,k,o){const w=bag(),ayni=CV&&H?.k===k&&H.el===el&&CV.parentNode===el;clearTimeout(bekle);if(H?.k!==k||!CV)LV=kad(k);H={el,k,o};if(ayni){if(!gecis)w.post({t:'ayar',o});return tut}
    const yeni=!CV;if(yeni){CV=document.createElement('canvas');CV.style.opacity=0}if(CV.parentNode!==el){el.textContent='';el.append(CV)}CV.style.width=EN+'px';CV.style.height=BOY+'px';
    const git=()=>{gecis=0;if(!H||!CV||!W)return;const m={t:'kur',k:H.k,o:H.o,...kal()};bekle=setTimeout(()=>{if(!document.hidden)boz('süre doldu')},15000);if(yeni){m.cv=ana?CV:CV.transferControlToOffscreen();W.post(m,ana?[]:[m.cv])}else W.post(m)};
    /* sahne değişimi: eski yumuşakça söner, yenisi zeminden belirir */if(yeni)git();else{CV.style.opacity=0;clearTimeout(gecis);gecis=setTimeout(git,190)}return tut}
  const tut={stop(){const y=[...BK.values()].flatMap(b=>b.cv);H=null;clearTimeout(bekle);clearTimeout(gecis);gecis=0;CV?.remove();CV=null;W?.kapat();W=null;BK.clear();yol=0;y.forEach(c=>c._tb&&thumb(c,c._tb.k,c._tb.pal))}};
  /* küçük resimler: görünür olunca tek tek istenir (hep ekrandaki önce, sayfası kapanan hiç çizilmez), aynı oturumda saklanır. Ekran gibi dik çizilir */
  const TH=new Map(),BK=new Map();let no=0,yol=0;const bas=(cv,b)=>{cv.width=b.width;cv.height=b.height;cv.getContext('2d').drawImage(b,0,0)};
  const OR=window.CSS?.supports?.('aspect-ratio','1')?0:150/* eski tarayıcıda kutunun boyunu yama.js sonradan verir */,IO=window.IntersectionObserver?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){IO.unobserve(e.target);OR?setTimeout(iste,OR,e.target):iste(e.target)}}),{rootMargin:'300px 0px'}):null;
  function iste(cv){const{k,pal}=cv._tb||{},w=cv.clientWidth||104,h=cv.clientHeight||150,key=[k,w,h,pal?.acc,pal?.bg].join();if(!k||!GL||!cv.isConnected)return;const v=TH.get(key);if(v){bas(cv,v);return}for(const b of BK.values())if(b.key===key){b.cv.push(cv);return}BK.set(++no,{key,cv:[cv],m:{t:'kucuk',no,k,pal,w,h,d:2,vw:Math.max(w,290)}});sonraki()}
  function sonraki(){if(yol)return;for(const[n,b]of BK){if(!b.cv.some(c=>c.isConnected)){BK.delete(n);continue}yol=yol||n;if(b.cv.some(c=>{const r=c.getBoundingClientRect();return r.width&&r.bottom>0&&r.top<innerHeight})){yol=n;break}}if(yol)bag().post(BK.get(yol).m)}
  function kucuk(m){const b=BK.get(m.kucuk);BK.delete(m.kucuk);yol=0;sonraki();if(!b||!m.b){if(m.hata)console.warn('önizleme',m.hata);return}const c=document.createElement('canvas');bas(c,m.b);m.b.close?.();if(TH.size>110)TH.clear();TH.set(b.key,c);b.cv.forEach(x=>bas(x,c));if(!BK.size&&!H){clearTimeout(bekle);bekle=setTimeout(()=>{if(!H&&!BK.size)tut.stop()},20000)}}
  function thumb(cv,k,pal){cv._tb={k,pal};if(IO){IO.unobserve(cv);IO.observe(cv)}else iste(cv)}
  /* görünmüyorken dur: sekme arkada ya da görüşme ekranı (zemini dolu) açık */
  const durum=()=>W?.post({t:'dur',v:document.hidden||cag?1:0});document.addEventListener('visibilitychange',durum);
  {const a=document.getElementById('app');if(a)new MutationObserver(()=>{const c=a.querySelector(':scope>.call')?1:0;if(c!==cag){cag=c;durum()}}).observe(a,{childList:true})}
  /* kaydırma: 240 karenin beşte birinden fazlası gecikiyorsa tam kademe bırakılır; ondan sonra kaydırırken sahne zaten bekler, gecikme ona yazılmaz */
  let n=0,g=0,son=0,raf=0,bit=0,kt=0;const say=t=>{raf=0;if(son){const d=t-son;if(d<400){n++;if(d>26)g++}}son=t;if(performance.now()<bit&&H&&!document.hidden)raf=requestAnimationFrame(say);else son=0;if(n>=240){if(g/n>.2)dus();n=g=0}};
  document.addEventListener('touchmove',()=>{if(!H||!LV||!W)return;if(LV>2){bit=performance.now()+350;if(!raf)raf=requestAnimationFrame(say)}else{if(!kt)W.post({t:'kay',v:1});clearTimeout(kt);kt=setTimeout(()=>{kt=0;W?.post({t:'kay',v:0})},450)}},{passive:true,capture:true});
  /* klavye açılınca yalnız yükseklik azalır → dokunma; döndürünce ya da ekran uzayınca yeni boy */
  let rt=0;addEventListener('resize',()=>{const y=innerWidth!==EN;if(!y&&innerHeight<=BOY)return;clearTimeout(rt);rt=setTimeout(()=>{EN=innerWidth;BOY=y?innerHeight:Math.max(BOY,innerHeight);if(CV&&H){CV.style.width=EN+'px';CV.style.height=BOY+'px';W?.post({t:'boy',...kal()})}},220)});
  return{has:k=>GL&&SAH.has(k||''),mount:kur,thumb,/* yazı zeminin üstünde mi (liste, ayar) */kis(v){v=v?1:0;if(v!==KIS){KIS=v;W?.post({t:'kis',v})}},get lv(){return LV},get ana(){return ana}}})();
