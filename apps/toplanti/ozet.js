/* Toplantı — kim ne kadar konuştu (2026-12-26, kullanıcı: “Görüşme bitince küçük bir özet: en çok konuşan, en uzun sessizlik”). Harita ek 154.
   Ölçüm bu cihazda, yalnız ses YÜKSEKLİĞİNDEN: 120 ms'de bir `level()` > ESK → konuşuyor; kelime araları TUT kadar köprülenir. Ses/söz kaydedilmez, hiçbir yere gönderilmez,
   saklanmaz (yeni görüşmeye girince silinir). Yanında biri varken sayılır; fısıltın sayılmaz. Kişi anahtarı hesap kimliği, yoksa ad → çıkıp giren aynı satır.
   Ozet.basla() enter · bitir() leaveQuiet · var (gösterilecek özet var mı) · kart() bitiş ekranı · yazi() toast · sheet() pencere. */
const Ozet=(()=>{
  const ESK=.06,TUT=700,ENAZ=60e3;
  const S0=()=>({k:new Map(),sure:0,son:0,sus:0,susT:0,on:false});let O=S0(),t=0;
  const kisi=(id,n,u)=>{let x=O.k.get(id);if(!x)O.k.set(id,x={id,n,u,ms:0,son:-1e9});x.n=n;x.u=u;return x};
  const susBit=n=>{if(O.susT)O.sus=Math.max(O.sus,n-O.susT);O.susT=0};
  /* bir ölçüm: biri konuşuyorsa geçen süre ona yazılır */
  function olc(n,l){const dt=O.son?n-O.son:0;O.son=n;if(!l){susBit(n);return}
    if(dt>5e3){O.susT=0;l.forEach(([x])=>x.son=-1e9);return} /* sekme uyumuş: arada ne oldu bilinmiyor */
    O.sure+=dt;let biri=false;l=[...l.reduce((m,[x,v])=>m.set(x,Math.max(v,m.get(x)||0)),new Map())]; /* aynı adlı iki misafir tek satır, iki kat sayılmasın */
    for(const[x,v]of l){if(v>ESK)x.son=n;if(n-x.son<TUT){x.ms+=dt;biri=true}}
    if(biri)susBit(n);else if(!O.susT)O.susT=n}
  function tik(){if(!C.in)return;const ps=[...P.values()].filter(p=>p.joined&&p.pc.connectionState==='connected');
    olc(performance.now(),ps.length?[[kisi('me',C.name||'Sen',People.uid),L.micOn&&L.raw&&!Soz.fis?level(L.an):0],...ps.map(p=>[kisi(p.st.uid||'n:'+p.name,p.name,p.st.uid),p.st.mic===false?0:level(p.an)])]:null)}
  function basla(){O=S0();O.on=true;clearInterval(t);t=setInterval(tik,120)}
  function bitir(){clearInterval(t);t=0;if(!O.on)return;susBit(performance.now());O.on=false}
  const top=()=>[...O.k.values()].reduce((a,x)=>a+x.ms,0);
  const fm=ms=>{const s=Math.round(ms/1000);return s<60?s+' sn':s<3600?Math.floor(s/60)+' dk'+(s<600&&s%60?' '+s%60+' sn':''):Math.floor(s/3600)+' sa '+Math.floor(s%3600/60)+' dk'};
  const sirali=()=>[...O.k.values()].sort((a,b)=>b.ms-a.ms),ad=x=>x.id==='me'?'Sen':x.n;
  const lider=()=>{const l=sirali();return l[0]&&l[0].ms>(l[1]?.ms||0)*1.05?l[0]:null};
  const baslik=()=>{const x=lider();return!x?'Eşit konuştunuz':x.id==='me'?'En çok sen konuştun':`En çok ${x.n} konuştu`};
  function html(mx){const l=sirali(),T=top()||1,b=l[0]?.ms||1,g=l.slice(0,mx);return`<div class="oz"><h2>${esc(baslik())}</h2><ul>${g.map(x=>`<li>${avatar(x.n,x.u||x.n,x.u)}<div><p><span>${esc(ad(x))}</span><small>${fm(x.ms)} · %${Math.round(x.ms/T*100)}</small></p><i><b style="width:${Math.max(x.ms?2:0,x.ms/b*100).toFixed(1)}%"></b></i></div></li>`).join('')}</ul>${l.length>g.length?`<button type="button" class="oz-t" data-oz="ac">Tümünü gör (${l.length} kişi)</button>`:''}<p class="oz-s">En uzun sessizlik: <b>${fm(O.sus)}</b></p></div>`}
  function sheet(){$('.sh-bg.ozs')?.remove();const bg=document.createElement('div');bg.className='sh-bg ozs';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label','Görüşme özeti');
    bg.innerHTML=`<div class="sh"><div class="sh-h"><h2>Görüşme özeti</h2><button class="sd-x" data-oz="x" aria-label="Kapat">${ic('x')}</button></div><div class="sh-b">${html(99)}${CC.has?`<button class="btn sec" data-oz="dok">${ic('cc')}Döküm ve özet</button>`:''}</div></div>`;
    const key=e=>{if(e.key==='Escape')kapat()},kapat=()=>{removeEventListener('keydown',key);outAnim(bg)};addEventListener('keydown',key);
    bg.addEventListener('click',e=>{const k=e.target.closest('[data-oz]')?.dataset.oz;if(e.target===bg||k==='x')kapat();else if(k==='dok'){kapat();CC.sheet()}});
    document.body.append(bg);if(!RM())$('.sh',bg).animate([{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0'}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'});$('.sd-x',bg).focus()}
  document.addEventListener('click',e=>{if(e.target.closest?.('[data-oz=ac]'))sheet()});
  const varMi=()=>!O.on&&O.k.size>1&&O.sure>=ENAZ&&top()>=5e3;
  return{basla,bitir,sheet,kart:()=>varMi()?html(3):'',yazi:()=>varMi()?baslik():'',get var(){return varMi()},_t:()=>O,_o:olc,_k:kisi,_f:fm}})();
