/* Toplantı — başlangıç rehberi (ilk açılışta bir kez; Ayarlar → Hesap → “Rehberi yeniden göster”).
   Hedefin etrafı açık kalır (box-shadow ile karartma), yanında kısa açıklama + İleri / Geç. Görünmeyen hedefin adımı atlanır.
   Ayar `toplanti:tour` = bitti. Tuşlar: → / Enter ileri, ← geri, Esc kapat. */
const TpTour=(()=>{
  const STEPS=[
    {t:'Hoş geldin 👋',d:'Toplantı; görüntülü görüşme, sohbet ve arkadaşların tek yerde. Kısaca göstereyim — 20 saniye.'},
    {s:'.hm-new,.sb-acts [data-a=new]',t:'Yeni toplantı',d:'Tek dokunuşla görüşme başlar. Açılan bağlantıyı arkadaşına gönder, o da katılsın.'},
    {s:'.hm-j,.sb-acts [data-p=join]',t:'Bir toplantıya katıl',d:'Biri sana kod ya da bağlantı gönderdiyse buraya yapıştır, “Katıl”a bas.'},
    {s:'.sb [role=tablist]',t:'Sohbetler ve arkadaşlar',d:'Mesajlaş, sesli mesaj, GIF, anket ve mini oyun gönder. Bir mesaja basılı tut → tepki, yanıtla, sil, seç.'},
    {s:'.hm-ib[data-p=set],.sb [data-p=set]',t:'Ayarlar',d:'Ses, kamera ve bildirimler burada. Bildirimleri aç: arama ya da mesaj gelince uygulama kapalıyken de haberin olur.'},
    {t:'Hazırsın 🎉',d:'Rehberi istediğin zaman Ayarlar → Hesap’tan yeniden açabilirsin.'}];
  let el=null,i=0,kd=null;
  const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.motion==='off';
  const vis=s=>{if(!s)return null;for(const e of document.querySelectorAll(s)){const r=e.getBoundingClientRect();if(r.width>4&&r.height>4&&r.bottom>0&&r.top<innerHeight)return e}return null}; /* telefonda ana ekran yerine kenar çubuğu görünür → ilk görünen hedef */
  function close(done){if(!el)return;document.removeEventListener('keydown',kd,true);removeEventListener('resize',draw);const x=el;el=null;try{localStorage.setItem('toplanti:tour','1')}catch{}
    if(RM())x.remove();else{x.animate([{opacity:1},{opacity:0}],{duration:180,fill:'forwards'});setTimeout(()=>x.remove(),190)}}
  function go(d){let n=i+d;while(n>0&&n<STEPS.length-1&&STEPS[n].s&&!vis(STEPS[n].s))n+=d>0?1:-1;if(n<0)n=0;if(n>=STEPS.length){close(true);return}i=n;draw()}
  function draw(){if(!el)return;const st=STEPS[i],t=vis(st.s),hole=el.querySelector('.tt-h'),card=el.querySelector('.tt-c');
    card.querySelector('b').textContent=st.t;card.querySelector('p').textContent=st.d;card.querySelector('.tt-n').textContent=`${i+1} / ${STEPS.length}`;
    card.querySelector('[data-tt=back]').hidden=i===0;card.querySelector('[data-tt=next]').textContent=i===STEPS.length-1?'Başla':'İleri';card.querySelector('[data-tt=skip]').hidden=i===STEPS.length-1;
    const W=innerWidth,H=innerHeight;
    if(t){const r=t.getBoundingClientRect(),p=8;Object.assign(hole.style,{left:r.left-p+'px',top:r.top-p+'px',width:r.width+p*2+'px',height:r.height+p*2+'px',borderRadius:'16px',opacity:1});
      const cw=Math.min(320,W-24),below=r.bottom+p+16+170<H;card.style.width=cw+'px';card.style.left=Math.max(12,Math.min(W-cw-12,r.left+r.width/2-cw/2))+'px';
      card.style.top=(below?r.bottom+p+12:Math.max(12,r.top-p-12-card.offsetHeight))+'px'}
    else{Object.assign(hole.style,{left:W/2+'px',top:H/2+'px',width:'0px',height:'0px',opacity:1});const cw=Math.min(340,W-24);card.style.width=cw+'px';card.style.left=(W-cw)/2+'px';card.style.top=Math.max(12,(H-card.offsetHeight)/2)+'px'}
    if(!RM())card.animate([{opacity:0,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:220,easing:'cubic-bezier(.2,.9,.3,1)'});
    card.querySelector('[data-tt=next]').focus({preventScroll:true})}
  function start(){if(el)return;i=0;el=document.createElement('div');el.className='tt';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Başlangıç rehberi');
    el.innerHTML=`<div class="tt-h" aria-hidden="true"></div><div class="tt-c" aria-live="polite"><span class="tt-n"></span><b></b><p></p><div class="tt-a"><button class="lnk" data-tt="skip">Geç</button><span></span><button class="btn sec" data-tt="back">Geri</button><button class="btn pri" data-tt="next">İleri</button></div></div>`;
    document.body.append(el);el.addEventListener('click',e=>{const b=e.target.closest('[data-tt]');if(!b)return;const a=b.dataset.tt;if(a==='skip')close();else if(a==='back')go(-1);else go(1)});
    kd=e=>{if(!el)return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}else if(e.key==='ArrowRight'){e.preventDefault();go(1)}else if(e.key==='ArrowLeft'){e.preventDefault();go(-1)}};
    document.addEventListener('keydown',kd,true);addEventListener('resize',draw);draw();if(!RM())el.animate([{opacity:0},{opacity:1}],{duration:220})}
  /* ilk açılış: ana ekrandayken, görüşmede/açık pencere yokken */
  function maybe(){try{if(localStorage.getItem('toplanti:tour'))return}catch{return}
    if(document.querySelector('.onb,.nws,.trl')||window.News?.pending||(typeof Trailer!=='undefined'&&Trailer.pending)){setTimeout(maybe,1500);return} /* önce Kişiselleştir'in ilk açılış penceresi (look.js) ve Yenilikler biter, rehber sonra */
    if(location.hash.replace(/^#/,'')||!vis('.hm-new,.sb-acts [data-a=new]')||document.querySelector('.sh-bg,.pcard-bg,.ch-vw,.rg-bg')||(typeof C!=='undefined'&&C.in))return;start()}
  setTimeout(maybe,1800);
  return{start,close,maybe,get on(){return!!el}}})();
document.addEventListener('click',e=>{if(!e.target.closest('[data-tour]'))return;e.preventDefault();try{localStorage.removeItem('toplanti:tour')}catch{}if(typeof People!=='undefined'&&People.go)People.go('');else location.hash='';setTimeout(TpTour.start,450)});
