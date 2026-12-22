/* ── Sadece arka plan (2026-12-22, kullanıcı: “galaksiyi izlemek için ana menüdeki her şeyi kaldıran, sonra bir tuşa basınca geri getiren sistem”) ──
   Zen.on(): bütün arayüz yumuşakça kaybolur, arka plan kalır (tıkla / basılı tut yine tepki verir). Herhangi bir tuş, “Geri getir” düğmesi, telefonda geri tuşu
   ya da gelen arama her şeyi geri getirir. Boş yerde Z = aç. Arka plan kapalıysa geçici olarak galaksi gösterilir (ayar değişmez). */
const Zen=(()=>{
  let P=null,T=0,WL=null;const H=document.documentElement;
  const show=()=>{if(!P)return;P.classList.add('v');H.classList.remove('zen-i');clearTimeout(T);T=setTimeout(()=>{P?.classList.remove('v');H.classList.add('zen-i')},2600)};
  function on(){if(P||typeof C!=='undefined'&&C.in&&/^#?oda=/.test(location.hash.slice(1))||document.querySelector('.rg'))return;try{Chat.closePop()}catch{}try{document.activeElement?.blur()}catch{}
    try{Look.zen(true)}catch{}P=document.createElement('button');P.type='button';P.className='zen-p';P.innerHTML='<b>Geri getir</b><span>'+(matchMedia('(pointer:coarse)').matches?'buraya dokun':'herhangi bir tuş')+'</span>';P.addEventListener('click',off);document.body.append(P);
    H.classList.add('zen');dispatchEvent(new Event('resize'));show();addEventListener('keydown',kd,true);addEventListener('pointermove',show,{passive:true});addEventListener('pointerdown',show,{passive:true});
    try{navigator.wakeLock?.request('screen').then(w=>{P?WL=w:w.release()}).catch(()=>{})}catch{}}
  function off(){if(!P)return;removeEventListener('keydown',kd,true);removeEventListener('pointermove',show);removeEventListener('pointerdown',show);clearTimeout(T);P.remove();P=null;H.classList.remove('zen','zen-i');H.classList.add('zen-b');setTimeout(()=>H.classList.remove('zen-b'),500);try{WL?.release()}catch{}WL=null;try{Look.zen(false)}catch{}}
  const kd=e=>{if(['Control','Shift','Alt','Meta','AudioVolumeUp','AudioVolumeDown','PrintScreen'].includes(e.key))return;e.preventDefault();e.stopImmediatePropagation();off()};
  addEventListener('keydown',e=>{if(e.key.toLowerCase()!=='z'||e.ctrlKey||e.metaKey||e.altKey||e.repeat||P||e.target.closest?.('input,textarea,select,[contenteditable]')||document.querySelector('.sh-bg,.ch-pop,.ch-vw,.ch-mhs,.pcard-bg,.cz-ui'))return;e.preventDefault();on()});
  document.addEventListener('click',e=>{if(e.target.closest?.('[data-zen]')){e.preventDefault();setTimeout(on,60)}});
  return{on,off,get active(){return!!P}}})();
window.Zen=Zen;
