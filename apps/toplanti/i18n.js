/* Dil (2026-12-10): şimdilik Türkçe + İngilizce. Arayüz Türkçe yazılı; İngilizce seçilince bu katman ekrandaki arayüz yazılarını
   (metin düğümleri + placeholder, aria-label, data-tip, title) sözlükten çevirir, sonradan eklenenleri MutationObserver ile yakalar.
   Mesajlar, adlar ve yazdıkların ÇEVRİLMEZ (.ch-b balonları, giriş alanları, [data-noi18n]). Seçim: Ayarlar › Kişiselleştir › Dil (look.js cfg.lang).
   Yeni arayüz yazısı eklersen İngilizcesini D'ye ekle. Türkçeye dönünce sayfa yenilenir (orijinaller zaten Türkçe). */
const I18N=(()=>{
  const D={
    'Toplantı':'Meetings','Toplantılar':'Meetings','Sohbetler':'Chats','Gruplar':'Groups','Arkadaşlar':'Friends','Ana sayfa':'Home','Ayarlar':'Settings','Kişiselleştir':'Personalize',
    'Yeni toplantı':'New meeting','Katıl':'Join','Şimdi katıl':'Join now','Yeniden katıl':'Rejoin','Ayrıl':'Leave','Kapat':'Close','Kaydet':'Save','Gönder':'Send','Kopyala':'Copy','Paylaş':'Share','Dene':'Try','Dinle':'Listen','Tamam':'OK','Geri al':'Undo','Tekrar dene':'Try again','İleri':'Next','Geri':'Back','Atla':'Skip','Başla':'Start','Sıfırla':'Reset','Ekle':'Add','Kaldır':'Remove','Düzenle':'Edit','Sil':'Delete','Çıkar':'Remove','Emin misin?':'Sure?','Durdur':'Stop','Kabul et':'Accept','Reddet':'Decline','Aç':'Open','Diğer':'More',
    'Yeni grup':'New group','Gruba katıl':'Join a group','Kod ya da bağlantı ile':'With a code or link','Henüz grup yok':'No groups yet','Arkadaş ekle':'Add friend','Arkadaşlarınla konuş':'Talk to your friends','Google ile giriş yap':'Sign in with Google','Çıkış yap':'Sign out','Profili düzenle':'Edit profile','Profili oluştur':'Create profile',
    'Henüz sohbet yok':'No chats yet','Henüz mesaj yok':'No messages yet','Yükleniyor…':'Loading…','Sonrası için bağlantı al':'Get a link for later','Sesi ve görüntüyü dene':'Test audio and video','Windows uygulamasını indir':'Download the Windows app','Son toplantılar':'Recent meetings','Şu an oynuyor':'Playing now','Yenilikler':'What\'s new','📰 Yenilikler':'📰 What\'s new',
    'Kod ya da bağlantı':'Code or link','Adın':'Your name','Mesaj':'Message','Mesaj yaz':'Write a message','Ara':'Search','Sohbette ara':'Search in chat','Arkadaş ara':'Search friends',
    'Müsait':'Available','Meşgul':'Busy','Rahatsız etmeyin':'Do not disturb','Dışarıda':'Away','Görüşmede':'In a call','çevrimiçi':'online','Durumun':'Your status',
    'Aramalar ve bildirimler gelir':'Calls and notifications come through','Bilgisayardan uzaktasın — mesajlar telefonuna düşer':'You\'re away — messages go to your phone','Aramalar yine çalar, durumun görünür':'Calls still ring, your status is shown','Arama çalmaz, bildirim gelmez':'No ringing, no notifications',
    'Dışarıdasın 🌙':'You\'re away 🌙','Dönmek için fareyi oynat ya da bir tuşa bas':'Move the mouse or press a key to come back',
    'Görüntülü ara':'Video call','Sesli ara':'Voice call','Sesli oda':'Voice room','Bağlantıyı kopyala':'Copy link','Sabitlenenler':'Pinned','Yıldızlı mesajlar':'Starred messages','Kaydedilenler':'Saved messages','Kaydedilenlerden çıkar':'Remove from saved','Kaydedilenlerde ara':'Search saved','Bu sohbet':'This chat','Tüm sohbetler':'All chats','Beyaz tahta':'Whiteboard','Beyaz tahtaya dön':'Back to whiteboard','Kalem':'Pen','Silgi':'Eraser','Geri al':'Undo','Resim olarak kaydet':'Save as image','Herkes için kapat':'Close for everyone','Sohbet görünümü':'Chat appearance','Savaş modu':'War mode','Araç çubuğunu düzenle':'Edit toolbar',
    'Emoji':'Emoji','Dosya / fotoğraf':'File / photo','Mini oyun':'Mini game','Anket':'Poll','Spoiler / +18':'Spoiler / 18+','Kalın':'Bold','Vurgula':'Highlight','Üstü çizili':'Strikethrough','Kod':'Code','/ Komutlar':'/ Commands','Komutlar':'Commands',
    'Yanıtla':'Reply','Tepki':'React','Kopyalandı':'Copied','düzenlendi':'edited','Bu mesaj silindi':'This message was deleted','Herkesten sil':'Delete for everyone','Benden sil':'Delete for me','Sabitle':'Pin','Yıldızla':'Star','Yazıyor…':'Typing…','yazıyor…':'typing…',
    'Ses':'Audio','Bildirimler':'Notifications','Görüntü':'Video','Ekran paylaşımı':'Screen sharing','Altyazı':'Captions','Kayıt':'Recording','Ekrana çiz':'Draw on screen','Bağlantı':'Connection','Hesap':'Account',
    'Tema':'Theme','Kendi rengin':'Your color','Temanınkine dön':'Back to theme color','Gece / gündüz':'Night / day','Parlaklık':'Brightness','Hareketli arka plan':'Animated background','FAVORİLER':'FAVORITES','Favorilere ekle':'Add to favorites','Favorilerden çıkar':'Remove from favorites','Dil · Language':'Language','Araç çubukları':'Toolbars',
    '🌙 Gece':'🌙 Night','☀️ Gündüz':'☀️ Day','🌍 Dünyayla eş':'🌍 Sync with the world','💻 Cihaza göre':'💻 Follow device','Konumumu kullan':'Use my location','Konumu yenile':'Refresh location','📍 Konumumu kullan':'📍 Use my location','📍 Konumu yenile':'📍 Refresh location',
    'Daha koyu':'Darker','Daha parlak':'Brighter','Soldaki kare zar zor görünene kadar ayarla':'Adjust until the left square is barely visible',
    'Gece':'Night','Okyanus':'Ocean','Orman':'Forest','Lav':'Lava','Mor':'Purple','Gül':'Rose','Altın':'Gold','Simsiyah':'Pitch black',
    'Sade':'Plain','Kutup ışığı':'Aurora','Yıldızlar':'Stars','Dalga':'Waves','Kabarcık':'Bubbles','Renk akışı':'Color flow','Kar':'Snow',
    '✨ Kurulumu yeniden göster':'✨ Show setup again','Seni nasıl çağıralım?':'What should we call you?','Rengini seç':'Pick your color','Gece mi gündüz mü?':'Night or day?','Arka plan':'Background',
    'Adın sohbette ve görüşmede görünür.':'Your name shows in chats and calls.','İstersen hareketli bir arka plan.':'An animated background, if you like.',
    'Sohbet — yazma çubuğu':'Chat — composer','Sohbet — üst çubuk':'Chat — header','Görüşme çubuğu':'Call toolbar','Çubukta görünenler':'Shown on the bar',
    'Mikrofon':'Microphone','Hoparlör':'Speaker','Kamera':'Camera','Gürültü engelleme':'Noise suppression','Yankı önleme':'Echo cancellation','Ses kalitesi':'Sound quality','Kamera kalitesi':'Camera quality','Gelen ses':'Incoming volume','Çözünürlük':'Resolution','Konuşma dili':'Spoken language','Ne paylaşacaksın?':'What will you share?',
    'Kapalı':'Off','Standart':'Standard','Yapay zekâ':'AI','En güçlü':'Strongest','Otomatik':'Auto','Açık':'On','Konuşma':'Voice','Yüksek kalite':'High quality','Müzik':'Music',
    '✨ Stüdyo ses':'✨ Studio sound','Stüdyo ses':'Studio sound','Stüdyo açık':'Studio on','Önce / sonra dinle':'Before / after','Karşılaştır':'Compare','🎧 360° ses':'🎧 360° audio','Kendini canlı dinle':'Hear yourself live','Ses testi':'Sound test','Kaydet ve dinle':'Record and play',
    'Sesler':'Sounds','Ses seviyesi':'Volume','Bu cihazda':'On this device','Toplantı kapalıyken de':'Even when closed','Bildirimlere izin ver':'Allow notifications','Mesaj dene':'Test message','Arama dene':'Test call','Bildirimler açık ✓':'Notifications on ✓','Bu cihazda açık ✓':'On for this device ✓',
    'Sesi kapat':'Mute','Sesi aç':'Unmute','Kamerayı kapat':'Stop video','Kamerayı aç':'Start video','Kulaklık':'Deafen','Duymuyorsun':'Deafened','Paylaşımı durdur':'Stop sharing','Efektler':'Effects','Sohbet':'Chat','Kişiler':'People',
    'Ekranını paylaş':'Share your screen','Birlikte izle':'Watch together','Herkese müzik aç':'Play music for everyone','Müziği kapat':'Stop music','Birlikte izlemeyi bitir':'End watch together','🎵 Herkese müzik aç':'🎵 Play music for everyone','Çal':'Play','Duraklat':'Pause',
    'Görüşmeden çıkar':'Remove from call','başlatan':'host','sen':'you','Döküm':'Transcript','Bağlanıyor…':'Connecting…','Kayıt başladı':'Recording started',
    'Akıcı · 60 kare/sn':'Smooth · 60 fps','Oyun · 120 kare/sn':'Game · 120 fps','Net yazı · 30 kare/sn':'Sharp text · 30 fps','Dengeli':'Balanced','En düşük':'Lowest',
    'Mesaj Savaşı':'Message War','Rövanş':'Rematch','Sıra sende':'Your turn','Kazandın!':'You won!','Berabere':'Draw',
    'Görüşmeye dön':'Back to call',
    /* 2026-12-23: profil açıklaması, ayrıntılı kurulum, Zippo */
    'Açıklama':'Bio','Bağlantılar':'Links','＋ Açıklama ekle':'＋ Add a bio','Bağlantı ekle':'Add a link','＋ Bağlantı ekle':'＋ Add a link','Açıklamanı değiştir':'Edit your bio','Kendinden kısaca bahset':'A few words about you','Bağlantı (instagram.com/…)':'Link (instagram.com/…)','Adı (isteğe bağlı)':'Name (optional)','Davet et':'Invite',
    'Mesajlar':'Messages','Mesaj balonun':'Your bubble','Balon rengi':'Bubble color','Mesaj aralığı':'Message spacing','Sıkı':'Compact','Ferah':'Roomy','Profil fotoğrafları':'Profile photos','Daire':'Circle','Yumuşak kare':'Rounded square','Damla':'Drop',
    'Yazı':'Text','Yazı tipini ve boyutunu seç — yukarıda hemen görürsün.':'Pick a font and size — you see it above right away.','Köşeler ve düğmeler':'Corners and buttons','Keskin mi, yumuşak mı? Düğmelerin ve profil fotoğraflarının biçimi de burada.':'Sharp or soft? Buttons and profile photos too.','Mesajların':'Your messages','Gönderdiğin balonların biçimi, rengi ve mesajların sıklığı.':'Shape and color of your bubbles, and message spacing.','Hızlı kurulum':'Quick setup',
    'Zippo’n':'Your Zippo','Herkesten sildiğin mesajları bu çakmak yakar; arkadaşların da senin çakmağını görür.':'It burns the messages you delete for everyone; friends see your lighter too.','Profilin':'Your profile','Oymalı':'Engraved','Fantastik':'Fantasy','Lake':'Lacquer','Yüzey':'Finish','Kazıma':'Engraving','Alev':'Flame','Dokun: yak / söndür':'Tap: light / put out',
    'Ejderha başı':'Dragon head','Kafatası':'Skull','Buharlı makine':'Steam engine','Lav taşı':'Lava rock','Samuray':'Samurai','Vampir tabutu':'Vampire coffin','Kale kulesi':'Castle tower','Siber':'Cyber','Anka kuşu':'Phoenix','Hazine sandığı':'Treasure chest','Ejder gözü':'Dragon eye',
    'Tarayıcıyla yükle':'Install with the browser','İndirme yok — Chrome ya da Edge kurar':'No download — Chrome or Edge installs it',
    'Henüz sadece sen · bağlantıyı gönder':'Just you so far · send the link','Giriş yap: adın ve fotoğrafın olsun, arkadaş ekle, özel mesajlaş, tek dokunuşla ara.':'Sign in: get a name and photo, add friends, message privately, call with one tap.',
    'Giriş yaparsan arkadaş ekleyip özel mesajlaşabilirsin.':'Sign in to add friends and message privately.','Görüntülü görüşme başlat ya da bir toplantıya katıl.':'Start a video call or join a meeting.','Hesapsız kullanıyorsun':'Using without an account',
    'Toplantılara ve gruplara hesapsız da katılabilirsin.':'You can join meetings and groups without an account.','Henüz toplantı yok.':'No meetings yet.','Mikrofon bulunamadı':'No microphone found','Hoparlör bulunamadı':'No speaker found','Kamera bulunamadı':'No camera found',
    'Harika':'Great','Önceki sürümler':'Earlier versions','Herkesin sesi ekrandaki yerinden gelir: soldaki soldan, sağdaki sağdan. Kalabalık görüşmede kimin konuştuğunu kulağınla ayırırsın. Kulaklıkla gerçek 3B.':'Everyone sounds like they come from where their tile is: left from the left, right from the right. Tell speakers apart by ear in busy calls. True 3D with headphones.',
    '5 saniye konuş: önce mikrofonunun ham sesi, sonra karşı tarafa giden işlenmiş ses çalar — farkı kendin duy.':'Talk for 5 seconds: first your raw mic plays, then the processed sound others hear — hear the difference yourself.','Cevapsız arama':'Missed call','Gelen arama':'Incoming call','Arıyor…':'Calling…','Cevapla':'Answer'
  };
  const P=[[/^İyi (sabahlar|günler|akşamlar|geceler), (.+)$/,(m,a,n)=>({sabahlar:'Good morning',günler:'Good afternoon',akşamlar:'Good evening',geceler:'Good night'}[a])+', '+n],
    [/^Kişiler \((\d+)\)$/,'People ($1)'],[/^(\d+) kişi$/,'$1 people'],[/^Konuş… (\d)$/,'Speak… $1'],[/^Durumun: (.+)$/,(m,a)=>'Your status: '+(D[a]||a)],[/^· (\d+) seçili$/,'· $1 selected'],
    [/^(.+) herkese açtı$/,'$1 played it for everyone'],[/^(.+) oynuyor$/,'Playing $1'],[/^Sohbet · (.+)$/,'Chat · $1']];
  const AT=['placeholder','aria-label','data-tip','title'];
  const SKIP='.ch-b,.ch-t,.ch-bw,input,textarea,[contenteditable],[data-noi18n],script,style,code';
  let on=false,mo=null;
  const tr=s=>{const t=s.trim();if(!t)return null;if(D[t])return s.replace(t,D[t]);for(const [rx,r] of P){if(rx.test(t))return s.replace(t,t.replace(rx,r))}return null};
  function node(n){if(n.nodeType===3){const p=n.parentElement;if(!p||p.closest(SKIP))return;const x=tr(n.nodeValue);if(x!=null&&x!==n.nodeValue)n.nodeValue=x;return}
    if(n.nodeType!==1||n.closest?.(SKIP)&&!n.matches?.('input,textarea'))return;
    const els=[n,...n.querySelectorAll('*')];for(const e of els){for(const a of AT){const v=e.getAttribute(a);if(v){const x=tr(v);if(x!=null&&x!==v)e.setAttribute(a,x)}}}
    const w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT);let t;while((t=w.nextNode()))node(t)}
  function set(l){const want=l==='en';if(want===on)return;if(!want){if(mo){mo.disconnect();mo=null}on=false;if(document.body)location.reload();return}
    on=true;document.documentElement.lang='en';const go=()=>{node(document.body);mo=new MutationObserver(L=>{for(const m of L){if(m.type==='characterData')node(m.target);else if(m.type==='attributes')node(m.target.nodeType===1?m.target:m.target.parentNode);else m.addedNodes.forEach(node)}});
      mo.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:AT})};
    if(document.body)go();else document.addEventListener('DOMContentLoaded',go,{once:true})}
  const t=s=>on?(tr(s)??s):s;
  try{const c=JSON.parse(localStorage.getItem('toplanti:theme')||'{}');if(c?.lang==='en')set('en')}catch{}
  return{set,t,D,get on(){return on}}})();
window.I18N=I18N;
