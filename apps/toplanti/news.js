/* Yenilikler (geliştirici notları, 2026-12-10): her yeni sürümde bir kez kendiliğinden açılır (toplanti:news = görülen son sürüm),
   sonra ana sayfadaki “📰 Yenilikler”, + menüsü ve Ayarlar › Kişiselleştir'den açılır. Yeni sürüm çıkınca LOG'un BAŞINA ekle.
   İlk kez açan (kurulum ekranını gören) kullanıcıya gösterilmez — sadece görüldü sayılır. */
const News=(()=>{
  const LOG=[
    {v:'2026.12.10b',d:'10 Aralık 2026',t:'Planla, seç, oyna',items:[
      ['📅','Plan / etkinlik: sohbette “Katılıyorum · Belki · Gelemem” kartı, 10 dakika önce hatırlatma; ana ekranda yaklaşan toplantılar.'],
      ['☑️','Birden çok mesajı seç: basılı tut › Seç — hepsini birden yanıtla, kopyala, yıldızla ya da sil.'],
      ['🖼️','⋯ › Medya, bağlantılar, dosyalar: sohbette paylaşılan her şey tek yerde.'],
      ['▶️','YouTube / video bağlantısı sohbetin içinde oynar; liste yenilense de durmaz.'],
      ['🖥️','Görüşmede “Düzen”: ekran paylaşımında kişiler yanda, altta, gizli ya da ızgara — kenarı sürükleyerek boyutla.'],
      ['📝','Toplantı notları: konuşulanları yazar, “Şu ana kadar” özeti çıkarır, bitince sohbete bırakır.'],
      ['✨','Emoji karıştır: iki emojiyi birleştiren çıkartmalar (emoji paneli › ✨).'],
      ['🔥','Yeni oyunlar: Kibrit ve Kutu Kapmaca.'],
      ['🎂','Profilinde adının rengi ve doğum günün; aynı odada iki cihaz varsa yankı uyarısı.']]},
    {v:'2026.12.10',d:'10 Aralık 2026',t:'Kendi Toplantı\'n',items:[
      ['🎨','Kişiselleştir: 8 tema, kendi rengin, gece/gündüz, parlaklık ayarı ve hareketli arka planlar (kutup ışığı, yıldızlar, dalga, kar…). Ayarlar › Kişiselleştir.'],
      ['🌍','“Dünyayla eş”: bulunduğun yerde güneş batarken ekran yavaş yavaş kararır, doğunca aydınlanır.'],
      ['📷','Grup fotoğrafı: sohbetin üstündeki grup resmine dokun (ya da ⋯ › Grup fotoğrafı) — grubu kurarken de seçebilirsin.'],
      ['👥','Gruplar sekmesi: tek dokunuşla grup kur (ad isteğe bağlı), koda/bağlantıya katıl.'],
      ['➕','Sohbet sadeleşti: emoji, GIF, dosya ve diğerleri tek + menüsünde. Hangisinin çubukta duracağını sen seç (⚙️ Araç çubuğunu düzenle).'],
      ['⌨️','/ komutları (/gif, /zar, /yazitura, /shrug, /tableflip…) ve **kalın**, ==vurgu==, ~~çizili~~, `kod` yazımı. Ctrl+B kalın, Ctrl+Shift+E vurgu.'],
      ['🎵','Görüşmede herkese müzik: YouTube / YouTube Music bağlantısını yapıştır, herkeste aynı anda çalsın.'],
      ['🎧','360° ses: herkesin sesi ekrandaki yerinden gelir. Ayarlar › Ses.'],
      ['✨','Stüdyo ses yenilendi: kelime aralarındaki oda yankısı kısılıyor, ses “ağzının dibinde” geliyor. “Önce / sonra dinle” ile farkı duy.'],
      ['🚪','Görüşmeyi başlatan, Kişiler panelinden birini görüşmeden çıkarabilir.'],
      ['🌙','Dışarıda durumu (sarı ay). 3 dakika hareketsiz kalırsan kendiliğinden Dışarıda olursun.'],
      ['🔗','Sohbette bağlantı önizlemesi: kapak, başlık, açıklama; YouTube içinde oynar.'],
      ['📯','Yeni troll efektleri: hurdacı, korna, hüzünlü trompet, vine boom… (/efekt ya da Efektler).'],
      ['🇬🇧','English: Ayarlar › Kişiselleştir › Dil.']]},
    {v:'2026.12.09',d:'9 Aralık 2026',t:'Sohbet büyüdü',items:[
      ['😀','Twemoji: her cihazda aynı emojiler.'],['⚔️','Mesaj Savaşı modu.'],['🙈','Spoiler ve +18 bulanıklaştırma.'],['🎙️','Sesli mesaj, anket, düzenleme, sabitleme, yıldız.']]}
  ];
  const $=(s,r=document)=>r.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const seen=()=>{try{return JSON.parse(localStorage.getItem('toplanti:news'))||''}catch{return''}},mark=()=>{try{localStorage.setItem('toplanti:news',JSON.stringify(LOG[0].v))}catch{}};
  function open(all){if($('.nws'))return;mark();const old=seen();
    const bg=document.createElement('div');bg.className='nws sh-bg';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label','Yenilikler');
    const L=all?LOG:LOG.slice(0,1);
    bg.innerHTML=`<div class="nws-c"><button class="sd-x nws-x" aria-label="Kapat">✕</button><div class="nws-hd"><span class="nws-tag">Sürüm ${esc(LOG[0].v)}</span><h2>Yenilikler</h2></div>
      <div class="nws-b">${L.map((e,j)=>`<section class="nws-s"><header><b>${esc(e.t)}</b><small>${esc(e.d)}</small></header><ul>${e.items.map(([ic,t],i)=>`<li style="--i:${j?0:i}"><span class="nws-i">${ic}</span><span>${esc(t)}</span></li>`).join('')}</ul></section>`).join('')}
      ${all?'':'<button class="lnk nws-all" data-nws="all">Önceki sürümler</button>'}</div>
      <div class="nws-f"><button class="btn pri" data-nws="ok">Harika</button></div></div>`;
    document.body.append(bg);
    const close=()=>{removeEventListener('keydown',key);bg.classList.add('out');setTimeout(()=>bg.remove(),matchMedia('(prefers-reduced-motion: reduce)').matches?0:220)},key=e=>{if(e.key==='Escape')close()};addEventListener('keydown',key);
    bg.addEventListener('click',e=>{if(e.target===bg||e.target.closest('.nws-x,[data-nws=ok]')){close();return}if(e.target.closest('[data-nws=all]')){bg.remove();removeEventListener('keydown',key);open(true)}});
    setTimeout(()=>$('[data-nws=ok]',bg)?.focus(),60)}
  /* kendiliğinden: kurulum gösterilmişse (eski kullanıcı) ve bu sürüm görülmediyse; görüşmede/kurulumda bekler */
  function auto(){const s=seen();if(s===LOG[0].v)return;let onb=0;try{onb=JSON.parse(localStorage.getItem('toplanti:onb'))}catch{}
    if(!onb&&!s){const t=setInterval(()=>{try{if(JSON.parse(localStorage.getItem('toplanti:onb'))){mark();clearInterval(t)}}catch{}},2000);return}/* yepyeni kullanıcı: kurulum bitince görüldü say */
    const tryOpen=()=>{if(/oda=/.test(location.hash)||typeof C!=='undefined'&&C.in||$('.onb,.sh-bg,.idl')){setTimeout(tryOpen,4000);return}open(false)};setTimeout(tryOpen,1800)}
  document.addEventListener('click',e=>{if(e.target.closest('[data-news]')){e.preventDefault();open(true)}});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',auto);else auto();
  return{open,LOG,get v(){return LOG[0].v}}})();
window.News=News;
