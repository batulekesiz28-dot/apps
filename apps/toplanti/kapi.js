/* 🔒 Başlatanın yetkileri (2026-12-26, ek 153; kullanıcı: “Birini susturma, görüşmeden çıkarma ve kapıyı kilitleme. Şu an bağlantıyı bilen herkes doğrudan giriyor.”)
   Çıkarma index.html'de (kick). Burada: susturma ({t:'sus'}, alan kişi gönderenin başlatan olduğunu kendi doğrular; isterse mikrofonunu yine açar) ve kapı kilidi.
   Kilit görüşme durumuyla (st: lk + iz) yalnız başlatandan yayılır. Kilitliyken HERKES, izin listesinde olmayanın 'hello'/'sdp' mesajını yok sayar → tanımadığı kişiyle bağlantı hiç kurulmaz.
   Gelen kişi 'kapi' {s:'bekle'|'ret'} cevabı alır, beklerken 20 sn'de bir yeniden çalar. Başlatan çıkarsa kilit kalır, sıradaki kişi başlatan olur.
   Sıra (C.sira) görüşme süresinden (C.t0) ayrı: saati geri kalan bir bilgisayar sonradan girince başlatan sanılmasın. */
const Kapi=(()=>{
  let CAL=new Map(),GOR=new Map(),bekT=0,yerT=0,temT=0;
  function sifirla(){C.kilit=false;C.izin=new Set();C.ret=new Set();C.kapi='';C.yerli=false;C.sira=C.t0||Date.now();CAL.clear();GOR.clear();clearInterval(bekT);clearTimeout(yerT);clearInterval(temT);boya()}
  /* ── kim önce girdi ── */
  function yeni(p,init){p.once=!init&&!C.yerli}
  function acildi(){if(!C.yerli){clearTimeout(yerT);yerT=setTimeout(()=>{C.yerli=true},15e3)}if(C.kapi){C.kapi='';clearInterval(bekT);bekle()}}
  function sira(p,m){const t=+m.t0;if(!(t>0)){return}const g=GOR.get(p.id);
    if(p.once&&!C.yerli){if(t>=C.sira){C.sira=t+1;setTimeout(bcast)}GOR.set(p.id,t)}
    else GOR.set(p.id,g===undefined?(C.yerli&&!p.once?Math.max(t,C.sira+1):t):Math.max(g,t));m.t0=GOR.get(p.id)}
  /* ── kilit ── */
  const girer=id=>!C.kilit||C.izin.has(id)||P.has(id);
  const durum=()=>C.kilit&&amHost()?{lk:1,iz:[...new Set([me,...C.izin,...P.keys()])].slice(-60)}:{};
  function durumGeldi(p,m){if(!C.in||hostId()!==p.id)return;const lk=!!m.lk,once=C.kilit;C.kilit=lk;C.izin=new Set(Array.isArray(m.iz)?m.iz.slice(0,80).map(String):[]);
    if(lk!==once&&p.lkG)toast(lk?`${p.name} kapıyı kilitledi`:`${p.name} kapıyı açtı`);p.lkG=1;suz()}
  /* izni gelenlerin bekleyen 'merhaba'sını işle */
  function suz(){for(const[id,k]of[...CAL])if(girer(id)){CAL.delete(id);onSig(k.m)}boya()}
  /* onSig başında: true → mesajı burada bitir */
  function sinyal(m){if(m.t==='kapi'){if(P.size||!C.in)return true;if(m.s==='bekle'){C.kapiN=String(m.name||'').slice(0,40);if(C.kapi!=='bekle'){C.kapi='bekle';bekT=setInterval(()=>{if(C.in&&!P.size&&C.kapi)sig({t:'hello'}).catch(()=>{});else clearInterval(bekT)},20e3)}bekle()}
      else if(m.s==='ret'){const n=String(m.name||'').slice(0,40);leave();setTimeout(()=>toast(`${n||'Başlatan'} seni görüşmeye almadı`),260)}return true}
    if(m.t==='bye'){if(CAL.delete(m.from))boya();return false}
    if(m.t!=='hello'&&m.t!=='sdp')return false;
    if(C.ban.has(m.from)||C.ret.has(m.from)&&C.kilit){if(m.t==='hello'&&amHost())sig({t:'kapi',to:m.from,s:'ret'}).catch(()=>{});return true}
    if(girer(m.from)){if(m.t==='hello')C.yerli=true;return false}
    if(m.t==='sdp')return true;
    const vardi=CAL.get(m.from)?.d;if(!CAL.has(m.from)&&CAL.size>=20)return true;CAL.set(m.from,{m,d:vardi||amHost(),n:String(m.name||'').trim().slice(0,40)||'Biri',t:Date.now()});
    clearInterval(temT);temT=setInterval(()=>{let d=0;for(const[id,k]of CAL)if(Date.now()-k.t>55e3){CAL.delete(id);d=1}if(d)boya();if(!CAL.size)clearInterval(temT)},5e3);
    if(!amHost())return true;sig({t:'kapi',to:m.from,s:'bekle'}).catch(()=>{});boya();
    if(!vardi){Bil.play('notify');if(document.hidden)try{Bil.show('Toplantı',CAL.get(m.from).n+' görüşmeye girmek istiyor',{tag:'kapi'})}catch{}}return true}
  function al(id){const k=CAL.get(id);if(!k||!amHost())return;C.izin.add(id);bcast();suz();yenile()}
  function reddet(id){if(!amHost())return;CAL.delete(id);C.ret.add(id);sig({t:'kapi',to:id,s:'ret'}).catch(()=>{});boya()}
  function kilitle(b){if(!amHost())return;C.kilit=b;C.ret.clear();C.izin=new Set(b?[me,...P.keys()]:[]);bcast();suz();yenile();toast(b?'Kapı kilitli. Girmek isteyeni sana soracağız.':'Kapı açık. Bağlantısı olan herkes girer.')}
  const yenile=()=>{if(C.side==='people')paintSide()};
  /* ── susturma ── */
  function sustur(id){if(!amHost())return;const l=id?[P.get(id)]:[...P.values()];let n=0;for(const p of l)if(p&&p.st.mic!==false&&p.dc.readyState==='open')try{p.dc.send('{"t":"sus"}');n++}catch{}
    if(n)toast(id?`${P.get(id).name} susturuldu`:'Herkes susturuldu')}
  function susGeldi(p){if(hostId()!==p.id||!L.micOn)return;micSet(false);Bil.play('off');toast(`${p.name} mikrofonunu kapattı`,'Aç',()=>micSet(true),6000)}
  /* ── görünüm ── */
  function boya(){let e=$('#kapi');const l=C.in&&amHost()?[...CAL]:[];if(!l.length){if(e){e.removeAttribute('id');if(RM())e.remove();else e.animate([{opacity:1},{opacity:0,translate:'-50% -10px'}],{duration:160,fill:'forwards'}).onfinish=()=>e.remove()}return}
    const ilk=!e;if(ilk){e=document.createElement('div');e.id='kapi';e.className='kapi';e.setAttribute('role','alertdialog');e.setAttribute('aria-label','Görüşmeye girmek isteyenler');document.body.append(e)}
    const od=document.activeElement?.dataset?.kp,ok=document.activeElement?.dataset?.k;
    e.innerHTML=l.slice(0,3).map(([id,k])=>`<div class="kp-r">${avatar(k.n,id)}<span><b>${esc(k.n)}</b> girmek istiyor</span><button class="btn sm sec" data-kp="ret" data-k="${esc(id)}" aria-label="${esc(k.n)}: reddet">Reddet</button><button class="btn sm pri" data-kp="al" data-k="${esc(id)}" aria-label="${esc(k.n)}: içeri al">İçeri al</button></div>`).join('')+(l.length>3?`<p>${l.length-3} kişi daha bekliyor</p>`:'');
    if(od)$$('[data-kp]',e).find(b=>b.dataset.kp===od&&b.dataset.k===ok)?.focus();
    if(ilk&&!RM())e.animate([{opacity:0,translate:'-50% -14px'},{opacity:1,translate:'-50% 0'}],{duration:240,easing:'cubic-bezier(.2,.8,.2,1)'})}
  function bekle(){const a=$('#alone');if(!a)return;const s=$('span',a),b=$('.btn',a);if(!a._e)a._e=[s.textContent,b.innerHTML];
    if(C.kapi){s.textContent=`Kapı kilitli. ${C.kapiN||'Başlatan'} seni içeri alınca görüşme başlar.`;b.dataset.a='leave';b.className='btn sec';b.textContent='Vazgeç'}
    else{s.textContent=a._e[0];b.dataset.a='invite';b.className='btn pri';b.innerHTML=a._e[1]}}
  /* Kişiler panelinin üstü */
  function html(){const n=[...P.values()].filter(p=>p.st.mic!==false).length;
    if(amHost())return C.dm&&P.size<2?'':`<div class="opt kp-o"><div><b>Kapıyı kilitle</b><small>Girmek isteyeni önce sana sorar.</small></div><button class="sw" role="switch" data-kp="kilit" aria-checked="${!!C.kilit}" aria-label="Kapıyı kilitle"></button></div>${P.size>1?`<button class="btn sm sec kp-h" data-kp="herkes"${n?'':' disabled'}>Herkesi sustur</button>`:''}`;
    return C.kilit?`<p class="kp-n">${ic('lock')}Kapı kilitli. Girmek isteyeni ${esc(P.get(hostId())?.name||'başlatan')} içeri alır.</p>`:''}
  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-kp]');if(!b)return;const k=b.dataset.k,a=b.dataset.kp;if(a==='al')al(k);else if(a==='ret')reddet(k);else if(a==='kilit')kilitle(!C.kilit);else if(a==='herkes')sustur();else if(a==='sus')sustur(k)});
  return{sifirla,yeni,acildi,sira,durum,durumGeldi,sinyal,kilitle,sustur,susGeldi,boya,html,get calan(){return CAL}}})();
