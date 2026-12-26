/* Yenilikler (geliştirici notları, 2026-12-10): her yeni sürümde bir kez kendiliğinden açılır (toplanti:news = görülen son sürüm),
   sonra ana sayfadaki “📰 Yenilikler”, + menüsü ve Ayarlar › Kişiselleştir'den açılır. Yeni sürüm çıkınca LOG'un BAŞINA ekle.
   İlk kez açan (kurulum ekranını gören) kullanıcıya gösterilmez — sadece görüldü sayılır. */
/* TARİH KURALI (2026-12-09, kullanıcı: “9 Aralık'tayken 11 Aralık'ta özellik gelmiş gibi yanlış tarihler”): d = BUGÜNÜN gerçek tarihi
   (`TZ=Europe/Istanbul date +%-d` — kullanıcı Türkiye'de; makine UTC olabilir), v = 'YYYY.MM.DD.NN' aynı gün sıra numarası (bir öncekinden +1).
   Tarihi asla tahmin etme, ileri atma ya da önceki kaydın tarihini kopyalama. */
const News=(()=>{
  /* daha önce kullanmış mı? (bu dosya yüklenirken bakılır — yepyeni tarayıcıda henüz hiçbir toplanti: kaydı yok; kendiliğinden yazılanlar sayılmaz) */
  const AUTO=/^toplanti:(uid|back|relay|turnauto|news|onb|tour|intro|intro:last|trailer|trlsnd|theme)$/; /* intro:last (intro.js) ve theme (look.js) bu dosyadan ÖNCE kendiliğinden yazılır — sayılsaydı herkes “eski kullanıcı” olurdu */
  let PEND=false; /* açılmayı bekliyor → başlangıç rehberi sonra gelir */
  const OLD=(()=>{try{return Object.keys(localStorage).some(k=>k.startsWith('toplanti:')&&!AUTO.test(k))}catch{return false}})();
  const LOG=[
    {v:'2026.12.26.25',d:'26 Aralık 2026',t:'Gün ve saat her yerde çevirerek',items:[
      ['📅','Etkinlik ve ileri tarihli mesaj','Kapsüldeki dönen seçici artık burada da var: Bugün, Yarın ya da istediğin gün, yanında saat. Etkinliğe bitiş saati de ekleyebilirsin.'],
      ['⏳','Kapsül bir tane','Günü gelen kapsül sohbette iki kez görünüyordu, birini açınca ikisi de açılıyordu. Artık tek kapsül var; eski yerindeki satır seni ona götürür.']]},
    {v:'2026.12.26.24',d:'26 Aralık 2026',t:'Görüldü mavisi geri geldi',items:[
      ['✅','Görüldü mavisi','Herkes gördüyse iki tik, grupta bazıları gördüyse tek tik mavi yanar. Artık her balon renginde ve stilinde belli oluyor.']]},
    {v:'2026.12.26.23',d:'26 Aralık 2026',t:'⏳ Kapsülün günü çevirerek seçiliyor',items:[
      ['⏳','Çevir, bırak','Gün, ay, yıl ve saat tek tamburda. Parmağınla ya da farenle çevir, bıraktığın yerde durur. Ayrı takvim sayfası yok.'],
      ['✨','Tek dokunuşluk günler','Yılbaşı, 1 ay sonra ya da 1 yıl sonra: dokun, tambur oraya döner. Açılmasına ne kadar kaldığı altında yazar.']]},
    {v:'2026.12.26.21',d:'26 Aralık 2026',t:'Yaklaşanlar sadeleşti',items:[
      ['📅','Yaklaşan','Ana ekrandaki planlar ve kapsüller artık rahat okunuyor, tarih sırasında duruyor. Satıra dokunman yeterli.']]},
    {v:'2026.12.26.20',d:'26 Aralık 2026',t:'🎬 Gecenin filmi',items:[
      ['🎬','Gecenin filmi','Görüşmede “Film”e bas, gerisini düşünme. Güldüğünüz anlar yakalanır, bitince yaklaşık bir dakikalık film hazır olur.'],
      ['🙋','Önce herkese sorulur','“Olsun” demeyenin yüzü ve sesi filme girmez. İstediğin an çıkarsın, olduğun anlar da silinir.'],
      ['🔒','Sende kalır','Film bilgisayarında hazırlanır. Sen “Sohbete at” demeden kimse görmez.']]},
    {v:'2026.12.26.19',d:'26 Aralık 2026',t:'⏳ Zaman kapsülü, ekranının önünde sen, geçen yıl bugün',items:[
      ['⏳','Zaman kapsülü','Sohbette + › Zaman kapsülü. Mesaj, fotoğraf ya da ses göm; seçtiğin günde herkese aynı anda açılır.'],
      ['🎮','Ekranının önünde sen','Bilgisayarda ekran paylaşırken “Beni göster”e bas: odan silinir, oyunun köşesinde sen durursun. Sürükle, büyüt.'],
      ['📸','Geçen yıl bugün','Ana ekranda arada bir eski bir fotoğraf ya da en çok gülünen mesaj çıkar. Dokun, o güne git.']]},
    {v:'2026.12.26.18',d:'26 Aralık 2026',t:'Görüldü tikleri düzeldi',items:[
      ['✅','Görüldü tikleri','İki tik artık birbirine yapışmıyor. Mavisi pembe, sarı, yeşil, her balon renginde belli oluyor.']]},
    {v:'2026.12.26.17',d:'26 Aralık 2026',t:'Her yerden hızlı mesaj',items:[
      ['⚡','Her yerden hızlı mesaj','Windows uygulamasında bir tuşa bas: hangi programda olursan ol küçük bir kutu açılır. “ayşe geliyorum” yaz, Enter. Tuşunu Ayarlar › Ses’ten seç.']]},
    {v:'2026.12.26.16',d:'26 Aralık 2026',t:'Mini karakterler sohbetlere geldi',items:[
      ['💬','Sohbetlerde de yanında','Ana ekrandaki karakterin özel mesajlara ve gruplara gelir. Mesaja bıraktığında yerini o sohbette hatırlar. Grupta paylaşımı sen açarsın.'],
      ['🧗','Çatı Katı hareketlendi','Karakterler sıkılınca gezinir, mesajlara tırmanır, dengelerini kaybedip düşer ve toparlanır. Birini tutarak istediğin yere taşıyabilirsin.']]},
    {v:'2026.12.26.15',d:'26 Aralık 2026',t:'Sağ tık menüsü farenin yanında',items:[
      ['🖱️','Sağ tık menüsü','Sohbetin neresine sağ tıklarsan menü artık orada açılır, uzun mesajlarda da.']]},
    {v:'2026.12.26.14',d:'26 Aralık 2026',t:'💬 Çok daha doğru altyazı + Kaçırdıklarım',items:[
      ['🎯','Çok doğru altyazı','Bilgisayarda Ayarlar › Altyazı’dan aç. Bir kez 560 MB iner; sonra sesin bilgisayarından çıkmadan yazıya dökülür.'],
      ['🏷️','Özel kelimeler','Arkadaşlarının adları kendiliğinden tanınır; oyun adı gibi kelimeleri sen eklersin.'],
      ['📝','Kaçırdıklarım','Altyazı açıkken geç katılan, o ana kadar konuşulanların özetini alır.'],
      ['🎙️','Altyazı düzeltmeleri','Artık seçtiğin mikrofonu dinliyor; susup yeniden başlayınca söz kaybolmuyor.']]},
    {v:'2026.12.26.13',d:'26 Aralık 2026',t:'Mini karakterleri taşıma',items:[
      'Karakteri tutunca boyu değişmez ve tuttuğun yerde iz kalmaz. Sürüklerken fareyi ya da parmağını doğrudan takip eder.'
    ]},
    {v:'2026.12.26.12',d:'26 Aralık 2026',t:'Çatı Katı karakterleri',items:[
      'Mini karakter menüsünde 16 yeni piksel karakter var. Birini seçip bir mesajın üzerine bırak. Sohbeti kaydırdığında karakter de mesajla ilerler.',
      'Yüksekten bırakırsan düşüp toparlanır. Hareketsiz kalınca esner, uzanır ve uyur. Dokunarak uyandırabilirsin.',
      'Bir grup sohbetinde iki kişi de paylaşımı açınca karakterleriniz buluşabilir. Birini diğerinin üzerine bırakarak sarılın. Diğer hareketler için sağ tıkla veya basılı tut.'
    ]},
    {v:'2026.12.26.11',d:'26 Aralık 2026',t:'Odan görünmesin, kapı kilitlensin',items:[
      ['🖼️','Kameranın arka planı','Arkandaki oda bulanık olur ya da yerine bir resim gelir. İstersen kendi resmini koy. Görüşme öncesi ekranda resim düğmesinden, görüşmedeyken Diğer › Kamera arka planı’ndan, her zaman da Ayarlar › Görüntü’den. Görüntün bu cihazda işlenir.'],
      ['💡','Loş odayı aydınlat','Oda karanlıksa yüzün daha aydınlık görünür. Ayarlar › Görüntü.'],
      ['🔒','Kapıyı kilitle','Görüşmeyi başlatansan Kişiler’den kapıyı kilitle. Girmek isteyen bekler, sana sorulur: içeri al ya da reddet.'],
      ['🔇','Sustur','Başlatan, Kişiler’den birinin ya da herkesin mikrofonunu kapatabilir. Kapatılan kişi isterse yine açar.'],
      ['✦','Okunmayanları özetle','Bir grupta en az 20 yeni mesaj birikince üstte Özetle çıkar: ne konuşulduğunu üç cümlede okursun.']]},
    {v:'2026.12.26.10',d:'26 Aralık 2026',t:'🗣️ Kim ne kadar konuştu?',items:[
      ['🗣️','Görüşme özeti','Görüşme bitince en çok konuşanı, herkesin süresini ve en uzun sessizliği görürsün.'],
      ['🔒','Kayıt yok','Sadece ses yüksekliğine bakılır; hesap senin cihazında yapılır, hiçbir yere gönderilmez.']]},
    {v:'2026.12.26.09',d:'26 Aralık 2026',t:'🤫 Fısılda, el kaldır, giriş sesin',items:[
      ['🤫','Fısılda','Üç kişi ve üstünde: Kişiler’de birinin “Fısılda” düğmesini basılı tut, seni sadece o duyar. İstersen Ayarlar › Ses’ten bir tuş seç.'],
      ['✋','El kaldır','Söz istediğini herkes görür, sıra numarası kutucuklarda yazar.'],
      ['👋','Giriş sesin','Ayarlar › Ses’ten seç ya da kendi sesini ekle; görüşmeye girince herkes duyar (en çok 3 saniye).']]},
    {v:'2026.12.26.08',d:'26 Aralık 2026',t:'🎬 Yeni fragman: bu kez gerçekten film gibi',items:[
      ['🌃','Karanlık bir oda, bir telefon','Gece yarısı mesaj geliyor, sonra herkes ekranda. Kamera masanın üstünde dolaşıyor, ekranlara yaklaşıyor, her vuruşta başka bir açıdan bakıyor. Ekranlardaki her şey uygulamanın kendisi.'],
      ['🎼','Müzik ve sesler baştan','Gürültü büyüyor, tek tıkla susuyor, sonra film patlıyor. Ekranda açıklama yazısı yok.'],
      ['▶️','Nereden izlerim','Ana ekrandaki “Fragman” düğmesinden. Telefonda dik sürüm açılıyor.']]},
    {v:'2026.12.26.07',d:'26 Aralık 2026',t:'🧩 Kutular sohbetin üstüne binmiyor',items:[
      ['↔️','Pencere daralınca yer açılıyor','“Masam” ve “Çalışma” gibi tasarımlarda sohbet, yandaki hava, takvim ve yapılacaklar kutularının önünde duruyor. Gönder düğmesi hep açıkta.'],
    ]},
    {v:'2026.12.26.06',d:'26 Aralık 2026',t:'✨ Sesimi düzelt',items:[
      ['🎙️','Kötü mikrofon derdi bitti','Ayarlar › Ses › “Sesimi düzelt”i aç: cızırtı, uğultu, yankı ve patlama gider, sesin net çıkar. Görüşmede alttaki ✨ düğmesiyle de açılır.'],
      ['🖥️','Bilgisayarında çalışır','Onarımı NVIDIA’nın yapay zekâsı yapar, sesin başka yere gitmez. Yavaş bilgisayarda kendiliğinden hafif temizliğe geçer. “Stüdyo ses”in yerine geldi.']]},
    {v:'2026.12.26.05',d:'26 Aralık 2026',t:'🎬 Ekrana at: 30 saniye',items:[
      ['⏱️','Daha uzun klipler','Ekrana attığın videolar artık 30 saniyeye kadar oynuyor (eskiden 15). Dosya da 50 MB olabiliyor.']]},
    {v:'2026.12.26.04',d:'26 Aralık 2026',t:'🎮 Ekrana at: oyundayken de',items:[
      ['🎮','F tuşları her yerden','Windows uygulamasında bir klibe F tuşu verirsen oyundayken ya da başka penceredeyken de çalışır. Ekranda küçük bir “atıldı” yazısı çıkar.'],
      ['⌨️','Harf ve rakamlar','Oyunda sürekli bastığın için onlar sadece Toplantı öndeyken çalışır.']]},
    {v:'2026.12.26.03',d:'26 Aralık 2026',t:'🧹 Efektler sadeleşti',items:[
      ['🎵','Yalnız ses efektleri','Efektler penceresinde sadece ses düğmeleri kaldı; ses değiştirici kaldırıldı.'],
      ['⌨️','Kendiliğinden tuş yok','Hazır gelen 1–0 tuşları silindi. Tuşu artık sadece sen “Tuş ata” ile verirsin.'],
      ['🔇','GIF seslerini kapat','Ekrana at panelinde tek dokunuşla atılan GIF ve videoların sesi sende kapanır; görüşme sesi etkilenmez.']]},
    {v:'2026.12.26.02',d:'26 Aralık 2026',t:'📐 Kendi görüntün köşesinde durur',items:[
      ['🎥','Altı yer','İki kişilik görüşmede kendi görüntün artık ortada kalmıyor. Sürükleyip bırakınca en yakın yere oturuyor: üstte ya da altta; solda, ortada ya da sağda. Çerçeve nereye oturacağını gösteriyor.'],
      ['🏝️','Adayı gizle','Windows uygulamasında yüzen adanın üstüne gel, sağdaki küçük göz simgesine bas. O görüşme boyunca görünmez, sonraki görüşmede geri gelir.']]},
    {v:'2026.12.26.01',d:'26 Aralık 2026',t:'🍿 Reklam gelince beklenir',items:[
      ['⏳','Kimse geride kalmıyor','Birlikte izlerken birine YouTube reklamı çıkarsa video diğerlerinde de durur, reklam bitince hep birlikte sürer. İstersen “Beklemeden devam et”.'],
      ['⭐','Premium hesabını görebiliyor','YouTube artık normal oynatıcısıyla açılıyor. Tarayıcında Premium hesabın açıksa reklamsız izleyebilirsin.']]},
    {v:'2026.12.25.13',d:'25 Aralık 2026',t:'⌨️ Ekrana at: tuş atama',items:[
      ['⌨️','Kliplerine tuş ver','Ekrana at panelinde “Tuş ata”ya bas, klibi seç, tuşuna bas. Görüşmede o tuşa basınca klip herkesin ekranına gider; panel açık olmasa da olur.'],
      ['❤️','Favori videoların burada','Favori videolar’a eklediğin video dosyaları da panelde çıkıyor, onlara da tuş verebilirsin.']]},
    {v:'2026.12.25.12',d:'25 Aralık 2026',t:'🔊 Ekrana at: ses ayarları',items:[
      ['📢','Atış sesi','Attığın klibi herkesin ne kadar yüksek duyacağını sen ayarlarsın.'],
      ['🎧','Kendi duyduğum','Kendi attığını kısabilir ya da tamamen kapatabilirsin, karşı taraf yine duyar. Klip oynarken de değişir.'],
      ['🎚️','Gelenler','Başkalarının attıklarının sende ne kadar yüksek çıkacağı ayrı.']]},
    {v:'2026.12.25.11',d:'25 Aralık 2026',t:'📞 Bir yerde aç, her yerde sussun',items:[
      ['📵','Telefon artık susuyor','Aramayı bilgisayarda açınca ya da reddedince telefonun hemen susar; tersi de olur. Arayan vazgeçince de zil durur.'],
      ['⌨️','Yazma kutusu sıkışmıyor','Görüşmenin yanındaki dar sohbette “Mesaj” yazısı alt alta düşmüyor; sığmayan düğmeler + menüsünde.']]},
    {v:'2026.12.25.10',d:'25 Aralık 2026',t:'✓✓ Tikler hep görünür',items:[
      ['👀','Üstüne gelmeden görünüyor','“Kendi arayüzün”de saat kapalıyken tikler de gizleniyordu. Artık balonun içinde hep duruyor. Saat, üstüne gelince balonun yanında çıkıyor; yazının ya da “Görüldü”nün üstüne binmiyor.'],
      ['🎨','Renkli balonda okunuyor','Pembe, sarı gibi balonlarda görüldü tikleri koyu mavi, koyu balonlarda açık mavi.']]},
    {v:'2026.12.25.09',d:'25 Aralık 2026',t:'🚀 Bilgisayarda akıcılık',items:[
      ['🌌','Ağır arka planlar takılmıyor','Galaksi, kara delik, bulutsu, yağmur ve diğerleri artık sohbetten ayrı çiziliyor. Bilgisayar yetişemezse arka planın çözünürlüğü kendiliğinden biraz iner, yazışma akıcı kalır.'],
      ['✋','Basılı tutunca kasma yok','Efektler duruyor ama çok daha az iş yapıyor. Balonlar yazısıyla birlikte tek parça kayıyor.'],
      ['↩️','Yanıt çubuğu yumuşak kapanıyor','✕ düğmesine basınca çubuk yazma kutusunun arkasına kayarak iniyor, mesajlar da onunla birlikte yerine oturuyor. Düzenleme çubuğu da öyle.']]},
    {v:'2026.12.25.08',d:'25 Aralık 2026',t:'🎬 Yeni fragman: daha çok özellik',items:[
      ['❄️','Yalnız burada olanlar önde','Mesajların üstünde biriken ve fareyle süpürülen kar, balonlardan akan yağmur, mesajları çeken kara delik.'],
      ['🖥️','Ekran paylaşımı','Paylaşılan ekranın üstüne arkadaşların çiziyor, istediğin resmi herkesin ekranına atıyorsun.'],
      ['🔇','Gürültü engellemeyi duy','Korna sesi önce açık, sonra kapalı. Duyduğun ses uygulamanın kendi gürültü engellemesinden geçti; robot, sincap ve canavar sesleri de öyle.'],
    ]},
    {v:'2026.12.25.07',d:'25 Aralık 2026',t:'🧩 Kendi arayüzün: daha kolay',items:[
      ['↔️','Her şeyin boyu değişiyor','Bir parçaya dokun, kenarından ya da köşesinden çek: liste, başlık, mesaj yazısı, yazma çubuğu, arkadaşlar, çubuklar, telefonda alt menü. Artık telefonda da çekebilirsin.'],
      ['🧲','Hazır tasarımdan beğendiğin yeri al','Tasarıma dokun, üstten “Liste”, “Mesajlar”, “Zemin ve renk” gibi istediğini seç. Sadece o gelir, senin yaptıkların durur.'],
      ['🖼️','Resimden seç','Düzenle’de her parçanın hazır görünümleri resim olarak duruyor. Ayarlarla uğraşmadan dokun, o parça değişsin.'],
      ['🧹','Daha az ayar','Sayfada boyut, görünüm, yer ve renk var; gerisi “Daha fazla”da. Yeri: Ayarlar › Kişiselleştir › Arayüz › Arayüzünü yap.'],
      ['🏴‍☠️','Emoji saati okunuyor','Tek emoji gönderince altındaki saat koyu kutuda kayboluyordu.']]},
    {v:'2026.12.25.06',d:'25 Aralık 2026',t:'🧩 Kendi arayüzün yenilendi',items:[
      ['🌤️','Canlı widget’lar','Hava, takvim, mesajlar, yapılacaklar, zamanlayıcı, çevrimiçi, not, geri sayım, yaklaşan ve saat. Ekle sekmesinden dokun; sohbet daralır, yanına yerleşir. Telefonda sohbet listesinin üstüne gelir.'],
      ['📐','Kesin boyut ve yer','Küçük, Orta, Büyük seç ya da genişliği, yüksekliği ve yerini sayıyla yaz. Dört köşeden çekebilir, dokuz noktadan birine hizalayabilirsin.'],
      ['🗂️','Dört sekme','Hazır, Ekle, Parçalar, Renkler. Ekrandaki her şey Parçalar’da tek listede. Sohbet satırlarının ve yazma çubuğunun boyu da artık değişiyor.'],
      ['👁️','Önizle ve kilitle','Göz düğmesi tasarımını tam ekranda gösterir. Seçili parçanın yanındaki çubuktan kilitle, çoğalt, öne al ya da sil.'],
      ['✨','Yeni hazır tasarımlar','Bilgisayarda “Masam” ve “Çalışma”, telefonda “Günüm”. Yeri: Ayarlar › Kişiselleştir › Arayüz › Arayüzünü yap.']]},
    {v:'2026.12.25.05',d:'25 Aralık 2026',t:'🎬 Yeni tanıtım filmi',items:[
      ['🎬','Baştan yapıldı','77 saniyede uygulamanın kendisi: mesajlar, oyun, görüntülü arama, birlikte film, beyaz tahta, yanan mesaj, arka planlar ve kendi arayüzün. Hepsi gerçek ekran kaydı.'],
      ['🎵','Yeni müzik','Görüntüler müziğin vuruşuyla değişiyor. Ana ekrandaki “Fragman”dan, telefonda Ayarlar listesinden açılır.']]},
    {v:'2026.12.25.04',d:'25 Aralık 2026',t:'❄️ Yeni kar, sade ayarlar',items:[
      ['❄️','Yeni kar','Kar artık sade ve yumuşak yağıyor, yazma kutusunun üstünde birikiyor. İki minik kardan adam var. Parmağınla ya da fareyle yana süpür, kar savrulur ve yeniden birikir.'],
      ['⚙️','Ayarlar kısaldı','Telefonda ana liste sekiz satır: ses, kamera ve altyazı “Görüşmeler”de, engellenenler ve yedek “Gizlilik ve yedek”te. Yazılar kısaldı. Aradığını “Ayar ara”dan da bulursun.'],
      ['⌨️','Klavye artık işini bozmaz','Telefonda anket ve etkinlik oluştururken pencere kapanmıyor. Yazmaya başlayınca sohbet en alta iniyor.'],
      ['✋','Metin seç','Telefonda mesaja basılı tut → Metin seç: istediğin kelimelere dokun, kopyala. Tarayıcının kendi seçme menüsü artık çıkmıyor.']]},
    {v:'2026.12.25.03',d:'25 Aralık 2026',t:'📱 Telefon baştan düzenlendi',items:[
      ['📞','Aramalar sekmesi','Altta dört sekme var: Sohbetler, Aramalar, Arkadaşlar, Ayarlar. Yeni toplantı, kodla katılma, planlama ve son aramaların tek yerde.'],
      ['🗂️','Aradığın hep orada','Yenilikler, Yardımcı, Kaydedilenler, Favori videolar, Fragman ve Yıl özeti artık telefonda Ayarlar listesinde.'],
      ['🌌','Bütün arka planlar telefonda','Galaksi, kara delik, gezegenler, gerçekçi yağmur ve kar… Ayarlar › Kişiselleştir › Arka plan’dan seç. Sohbeti yavaşlatmaz.'],
      ['✨','Daha akıcı','Sohbet yandan kayarak açılır, yeni mesaj yumuşakça yerine oturur, sekmeler beklemeden değişir. Mesaj silerken ilk seferdeki takılma da bitti.']]},
    {v:'2026.12.25.02',d:'25 Aralık 2026',t:'🔥 Silme animasyonu yavaşladı',items:[
      ['🔥','Daha sakin yanıyor','Mesaj silince çakmak, yanma ve üstteki mesajların inişi yavaşladı. Bu sırada yazmaya devam edebilirsin, sohbet beklemez.'],
      ['🖱️','Fareyle çekme kalktı','Bilgisayarda mesajlar fareyle çekilmiyor, yazı seçmek eskisi gibi. Telefondaki çekme hareketleri duruyor.']]},
    {v:'2026.12.24.11',d:'24 Aralık 2026',t:'📱 Eski telefonlarda da açılıyor',items:[
      ['👴','Eski telefonlar','Tarayıcısı yıllardır güncellenmeyen telefonlarda da mesajlaşma, ayarlar ve görüşme çalışıyor. Bir şey seçmene gerek yok, telefonuna göre kendi ayarlanır.'],
      ['⚡','Beklemeden açılış','Dokunduğun anda ekran geliyor, boş ekran yok. Yavaş internette fark çok büyük.'],
      ['🪶','Daha hafif','Telefonda az kullanılan parçalar sonradan yükleniyor. Sohbete girmek ve listeyi kaydırmak daha akıcı.']]},
    {v:'2026.12.24.10',d:'24 Aralık 2026',t:'🧩 Arayüzünü baştan kendin kur',items:[
      ['🖼️','Ekranına istediğini koy','“Arayüzünü yap”ta yeni “Ekle” sekmesi: fotoğraf, GIF, yazı, emoji, şekil, düğme, saat ve arkadaşın. Hepsini istediğin yere sürükle, köşesinden büyüt, döndür, öne ya da arkaya al.'],
      ['🪟','Sohbet pencere olabiliyor','Bilgisayarda “Sohbet › Pencere” de: istediğin boyda, ekranın istediğin yerinde dursun. Etrafı sana kalır.'],
      ['✋','Telefonda da','Parmağınla taşı, iki parmakla büyüt ve döndür.'],
      ['🧹','Daha sade ayarlar','Az kullanılanlar her bölümün altındaki “İnce ayar”da.'],
      ['✨','Yeni hazır tasarımlar','Odam, Afiş, Balonlar, Cep telefonu, Yıldızlı, Kalp. Sıfırdan başlamak istersen Boş tuval.']]},
    {v:'2026.12.24.09',d:'24 Aralık 2026',t:'🎬 Fragman baştan çekildi',items:[
      ['🎬','Yeni film','Bir cuma akşamı, dört arkadaş ve yanlış gruba yazılan bir mesaj. Mesajlar, arka planlar ve görüşme uygulamanın kendi ekranı. Ana ekrandaki “Fragman” düğmesinden aç; telefonda + menüsünde.'],
      ['🎵','Yeni müzik','Broke For Free’nin “Night Owl” parçası. Gerçek bir müzisyenin kaydı.'],
      ['🎆','Havai fişek arka planı','Fişekler artık küre gibi açılıyor, iz bırakıyor ve rengini koruyor. Altın sarısı da geldi.']]},
    {v:'2026.12.24.08',d:'24 Aralık 2026',t:'🎨 Kendi arayüzünde arka plan düzeldi',items:[
      ['🌌','Son seçtiğin arka plan görünür','“Arayüzünü yap”ta Duman gibi bir zemin seçtikten sonra Kuasar’a dokununca artık Kuasar gelir. Tema rengi ve balon rengi de öyle.'],
      ['🪟','Dar listede saydamlık kalıyor','Listeyi dar şeride aldığında üstüne gelince siyaha dönmüyor, arka planın görünmeye devam ediyor.']]},
    {v:'2026.12.24.07',d:'24 Aralık 2026',t:'🪟 Windows uygulaması yenilendi',items:[
      ['🪟','Tek parça pencere','Üstteki gri şerit gitti, rengin en tepeye kadar çıkıyor. Boş yerinden sürükle, çift tıklayıp büyüt. Uygulama kendini günceller.'],
      ['🏝️','Yüzen görüşme adası','Görüşmedeyken başka programa geç: konuşanlar ve süre ekranın üstünde küçük bir kapsülde durur. Üstüne gel, mikrofonunu kapat ya da görüşmeden çık.'],
      ['🔔','Bildirimden yanıtla','Windows bildiriminde kişinin fotoğrafı, yazı kutusu ve “Okundu” var. Aramayı da bildirimden aç ya da reddet.'],
      ['🎙️','Oyundayken mikrofon tuşu','Ctrl + Alt + M her yerden mikrofonunu açıp kapatır. Bas-konuş ve sesleri kapatma tuşunu Ayarlar › Ses’ten seç.'],
      ['🕘','İleri tarihli ve sessiz mesaj','Gönder’e sağ tıkla (telefonda basılı tut): “Bu akşam”, “Yarın sabah”, “Saat seç” ya da “Sessiz gönder”. Bütün cihazlarda.']]},
    {v:'2026.12.24.06',d:'24 Aralık 2026',t:'🧩 Her şeyi istediğin yere koy',items:[
      ['✋','Düğmeleri tek tek taşı','“Arayüzünü yap”ta düğmeyi tut: başka çubuğa bırak, boş yere bırak yeni çubuk olsun, dışarı at kalksın. Görüntülü ara, GIF, emoji, saat… hepsi her çubukta durur.'],
      ['🧲','Parçaları birleştir','Arkadaşları kısayol çubuğunun ya da listenin içine bırak. İki çubuğu üst üste bırakınca tek çubuk olur. En çok 3 çubuğun olabilir.'],
      ['🪟','Liste, başlık ve yazma çubuğu da taşınır','Bilgisayarda liste ve başlık serbest yüzer; yazma çubuğunun ve sohbetin genişliğini, soldan sağa yerini sen seçersin.'],
      ['🎨','İki tasarımı karıştır','Hazır bölümünde “Yerleşim”, “Renk” ya da “Mesajlar”ı seç: tasarımın sadece o yönü alınır.'],
      ['⚡','Tıklayınca bekleme yok','Ayarlarda ve düğmelerde tıkladıktan sonra süren hareketler kısaldı; ekran hemen durulur.']]},
    {v:'2026.12.24.05',d:'24 Aralık 2026',t:'🧩 Kendi arayüzün baştan yapıldı',items:[
      ['🧩','Gerçek ekranın üstünde düzenle','Ayarlar › Kişiselleştir › Stiller (telefonda Görünüm) › “Arayüzünü yap”. Parçaya dokun, sürükle, kenarından çekip boyutlandır; sonuç anında görünür.'],
      ['🎨','22 yeni tasarım, renkler ve zeminler','Kuzey ışığı, Gün batımı, Dok, Sunucu, Neon… Her parçanın rengi, köşesi, gölgesi ve yüzeyi değişir. 🎲 rastgele dener.'],
      ['⚡','Kısayol çubuğu ve serbest yer','Görüşme, gece/gündüz, saat gibi düğmeler ekranda dursun. Kısayolları ve arkadaşlarını bilgisayarda ekranın ortasına bile koyabilirsin.'],
      ['💬','Sohbetin her ayrıntısı','Balon biçimi ve rengi, yazı boyutu, sohbet genişliği, başlıkta ve yazma çubuğunda hangi düğmelerin duracağı.']]},
    {v:'2026.12.24.04',d:'24 Aralık 2026',t:'🎬 Fragman tuşu',items:[
      ['🎬','Fragman ana ekranda','İki dakikalık tanıtım filmini ana ekrandaki “Fragman” düğmesinden aç. Telefonda + menüsünde.']]},
    {v:'2026.12.24.03',d:'24 Aralık 2026',t:'🧩 Kendi arayüzünü yap',items:[
      ['🧩','Parçaların yerini sen seç','Ayarlar › Kişiselleştir › Stiller (telefonda Görünüm) › “Kendi arayüzün”: listeyi sağa, arkadaşları alta, menüyü dok gibi aşağıya sürükle. Tasarımını kaydet, bağlantıyla arkadaşına gönder. Bilgisayar ve telefon ayrı.'],
      ['🎞️','Hareketli profil fotoğrafı','GIF ya da kısa bir video seç, profil fotoğrafın olsun. Ayarlar › Hesap’ta fotoğrafına dokun.'],
      ['🎬','Yepyeni tanıtım filmi','Müziği de sahneleri de değişti: mesajların üstünde biriken kardan ekran kontrolüne kadar iki dakikada her şey. Ana ekranda “Fragman”.'],
      ['🔥','Zippo aç / kapat','Ayarlar › Kişiselleştir › Zippo’daki anahtar ya da sohbette + › Zippo. Kapalıyken silinen mesaj hemen gider.'],
      ['🧹','Savaş modları kalktı','Mesaj Savaşı ve Gladyatör artık yok.']]},
    {v:'2026.12.24.02',d:'24 Aralık 2026',t:'❄️ Telefonda kar ve yağmur, yeni ayarlar',items:[
      ['❄️','Arka planlar telefonda çalışır','Kar, yağmur, yıldızlar, kutup ışığı ve kabarcık telefonu yormadan oynar. Ayarlar › Kişiselleştir › Arka plan.'],
      ['⚙️','Sade ayarlar','Telefonda ayarlar WhatsApp gibi kısa bir liste. Dokun, kendi sayfası açılır; üstteki kutudan ayar ara.'],
      ['⚡','Daha az takılma','Arka plan seçince uygulama artık ağırlaşmaz. Sohbetler ile Arkadaşlar arası geçiş ve emojiler hızlandı.'],
      ['🛠️','Düzelenler','Ayarlar › Bağlantı’daki Gecikme düğmeleri çalışıyor. Açık temada emoji mesajının saati okunuyor.']]},
    {v:'2026.12.24.01',d:'24 Aralık 2026',t:'⚡ Telefon çok daha akıcı',items:[
      ['⚡','Takılmadan kayar','Sohbet listesi, mesajlar ve menüler telefonda baştan hafifletildi. Uygun fiyatlı telefonlar düşünülerek yapıldı.'],
      ['🚀','Beklemeden açılır','Toplantı telefonunda saklanır: ikinci açılıştan sonra yavaş internette bile hemen gelir, yenilikler yine kendiliğinden iner.'],
      ['🧹','Daha sade','Artı menüsünde sekiz temel şey var; Spoiler, +18 ve Geçici “Daha fazla”da. Arkadaş satırında sadece arama düğmesi kaldı: dokun mesaj yaz, basılı tut etiket ekle.'],
      ['🛠️','Düzelenler','Emoji sekmesine dokununca doğru yere gidiyor, uzun bilgi balonları dar sütun gibi görünmüyor.']]},
    {v:'2026.12.23.07',d:'23 Aralık 2026',t:'⚡ Beklemeyen animasyonlar',items:[
      ['🔥','Silerken sohbet durmaz','Mesaj yanarken yazdıkların ve gelen mesajlar hemen görünür. Çakmak ve yanma da çok daha hızlı.'],
      ['⌨️','Yazarken harfler çekilir','Kutuda sildiğin harfler, yeni harf yazdığın anda yazının üstünden kaybolur.'],
      ['❄️','Kar balonda kalır','Çok hızlı yukarı kaydırınca kar artık yazının ortasına düşmez.']]},
    {v:'2026.12.23.06',d:'23 Aralık 2026',t:'📱 Android uygulaması',items:[
      ['📱','Gerçek Android uygulaması','Tarayıcı kısayolu değil. Telefonda siteyi aç, listenin başındaki “İndir”e dokun ve kur. Görmüyorsan Ayarlar › Uygulamayı indir; bilgisayardan da karekodla kurulur. Hesabın ve sohbetlerin aynı kalır.'],
      ['📞','Kapalıyken de çalar','Uygulama kapalı, ekran kapalı olsa bile arama tam ekran gelir ve telefonunun kendi zil sesiyle çalar.'],
      ['💬','Bildirimden yanıtla','Mesajlar kişi kişi toplanır; uygulamayı açmadan yanıt yazar ya da “Okundu” dersin.'],
      ['🔔','Tek yerden izinler','Ayarlar › Bildirimler’de telefonunun üç izni var; hepsi “Açık ✓” olunca hiçbir şey kaçmaz.']]},
    {v:'2026.12.23.05',d:'23 Aralık 2026',t:'🐉 Oymalı Zippo’lar, profil açıklaması, akıllı yardımcı',items:[
      ['🔥','Gerçekçi Zippo’lar','23 oymalı model: siyah üstüne altın art deco, kıvrımlı ejder madalyonu, kabartma kartal, güller, büyük dalga… 13 fantastik model: ejderha başı, kraken, samuray, kristal… Rengi, yüzeyi, yazısı senin. Kişiselleştir › Zippo.'],
      ['🪪','Açıklama ve bağlantılar','Profil kartında “＋ Açıklama ekle” ve “Bağlantı ekle”. Instagram, YouTube ya da istediğin adres; profiline bakan herkes görür.'],
      ['🎨','Daha ayrıntılı Kişiselleştir','Mesaj balonuna istediğin renk, sıkı ya da ferah mesajlar, profil fotoğrafı şekli. İlk kurulum artık yazı tipini, balonları, çakmağını ve profilini de soruyor.'],
      ['🤖','Yardımcı gelişti','Birkaç işi birden yapar (“arka planı galaksi yap ve yazıyı büyüt”), “onu ara” deyince kimi dediğini anlar, yazım hatasını düzeltir, yazarken öneri verir, “geri al” ve “bana göre ayarla” der. Ctrl+J.'],
      ['🖥️','Yeni Windows uygulaması','Kendini kuran, kendi penceresinde açılan gerçek uygulama. Tarayıcı açmaz, okunmamış sayısını simgede gösterir, kendini günceller. Sağ üstteki indir simgesinden.']]},
    {v:'2026.12.23.04',d:'23 Aralık 2026',t:'↩️ Sağa çek, yanıtla',items:[
      ['↩️','Telefonda sağa çekerek yanıt','Bir mesajı sağa çek; ok maviye dönünce bırak, yanıt kutusu açılır. Kendi mesajlarında da olur.'],
      ['💬','Son mesaj görünür kalıyor','Yanıt kutusu açılınca en alttaki mesajın üstünü artık örtmüyor.']]},
    {v:'2026.12.23.03',d:'23 Aralık 2026',t:'📱 Telefonda daha sade',items:[
      ['❄️','Sadece sade arka planlar','Telefonda Sade, Kutup ışığı ve Kar kaldı. Ötekiler kırmızı görünür ve altında “Telefonda kullanılamaz” yazar; bilgisayarda hepsi duruyor.'],
      ['✋','Basılı tutma etkisi kalktı','Telefonda ekrana dokununca ya da basılı tutunca arka plan artık tepki vermiyor. Bilgisayarda aynen sürüyor.'],
      ['🔤','Adlar tam sığıyor','Sohbet listesinde ve sohbetin başlığında uzun adlar artık üç noktayla kesilmiyor.']]},
    {v:'2026.12.23.02',d:'23 Aralık 2026',t:'🖼️ Önizleme artık siteye atmıyor',items:[
      ['💬','Reddit ve X yorumları burada','Gönderiyi açınca yorumlar altında gelir. Yanıtları aç, yorumu katla, daha fazlasını yükle; hepsi sohbetin içinde.'],
      ['⛶','Gerçek tam ekran','Gönderi bütün ekranı kaplar. Resme dokununca büyür, bir daha dokununca yakınlaşır. Geri tuşu sohbetten çıkmaz.'],
      ['↔️','Çekerek boyutlandır','Önizlemenin altındaki çizgiyi tutup çek. Açmadan da olur, bağlantı kartlarında da. Çift dokununca ilk boyuna döner.']]},
    {v:'2026.12.23.01',d:'23 Aralık 2026',t:'✏️ Sohbetin istediğin yerine çiz',items:[
      ['✏️','Çizdiğin yerde kalıyor','Bir mesajı daire içine al, yanına ok çiz. Çizim o mesajla birlikte kayar, karşı tarafta da aynı mesajın üstünde çıkar.'],
      ['🎞️','Sen de çizilirken görüyorsun','Kendi çizimin de çizildiği sırayla oynuyor. Arkasındaki renkli kutu kalktı, artık fotoğraf gibi durmuyor. Çizgiye dokununca yeniden oynar.'],
      ['🙈','Çizimleri gizle','Sohbette ⋯ menüsünden çizimleri kapatabilirsin. Sadece sende gizlenir.']]},
    {v:'2026.12.22.07',d:'22 Aralık 2026',t:'🌧️ Su ve kar mesajla birlikte iniyor',items:[
      ['🌧️','Havada asılı kalmıyor','Mesaj silinince üsttekiler inerken balonun üstündeki yağmur suyu ve kar artık onunla birlikte iniyor.']]},
    {v:'2026.12.22.06',d:'22 Aralık 2026',t:'🫧 Titreme bitti, önizlemeler büyüyor',items:[
      ['🧷','Mesajlar yerinde duruyor','Kar, yağmur, okyanus gibi arka planlarda balonlar artık geri ileri titremiyor. Ekrana basılı tutunca eskisi gibi hareket ederler.'],
      ['🔍','Önizlemeyi istediğin kadar büyüt','Reddit, X, Instagram, TikTok ve YouTube önizlemesini aç, alttaki çizgiden sürükle. Boyu hatırlanır, çift dokununca ilk boya döner. Üstünde tam ekran düğmesi de var. Yazılar ve düğmeler artık gönderinin üstüne binmiyor.'],
      ['🫧','Sade iniş','Mesaj silinince üsttekiler dümdüz iner, çevrelerinde ince bir hava balonu belirip söner.'],
      ['⚡','Görüşme hafifledi','Ses parıltısı aynı ama telefonu çok daha az yoruyor.']]},
    {v:'2026.12.22.05',d:'22 Aralık 2026',t:'⚡ Telefonda çok daha akıcı',items:[
      ['⚡','Kasma gitti','Canlı arka planlar artık telefonun ayrı bir çekirdeğinde çiziliyor. Yazarken, kaydırırken ve mesaj gönderirken takılmıyor. Görüntü aynı.'],
      ['💬','Sohbet daha hızlı','Mesaj gelince ya da gönderince bütün liste baştan çizilmiyor, sadece yeni satır ekleniyor.'],
      ['🔋','Boşta dinleniyor','Bir şey olmuyorken efektler uyuyor, telefon daha az ısınır.']]},
    {v:'2026.12.22.04',d:'22 Aralık 2026',t:'❄️ Kar ve yağmur baştan yapıldı',items:[
      ['❄️','Gerçek kar','Taneler artık yuvarlak nokta değil: uzaktakiler ince ve sık, yakındakiler iri ve bulanık, esintiyle birlikte savruluyor. Arkada sisli bir çam ormanı var.'],
      ['🧤','Balonda biriken kar','Her tane düştüğü yeri yükseltir. Fareyle üstünden geç, karı süpür. Boş bir yere basılı tut, tipi çıksın.'],
      ['🌧️','Gerçek yağmur','Damlalar ince ışık izleri gibi yağıyor, ıslak yerde halkalar açılıyor. Su balonun kenarından dolanıp altta sallanıyor, sonra damlıyor.'],
      ['📱','Telefonda daha net','Sohbet listesinin arkasındaki kar ve yağmur artık bulanıklaşmıyor.']]},
    {v:'2026.12.22.03',d:'22 Aralık 2026',t:'👻 Geçici sohbet Instagram’daki gibi',items:[
      ['👻','Kapatınca hepsi yok olur','Geçici sohbet açılınca boş, karanlık bir ekran gelir. Kapattığın an orada yazılanların hepsi iki tarafta da silinir, eski sohbetin geri gelir.'],
      ['☝️','Yukarı çek','Telefonda sohbetin en altındayken yukarı çek, halka dolunca bırak: geçici sohbet açılır ya da kapanır.'],
      ['🔥','Zippo küçüldü','Çakmak artık daha küçük ve mesajı tam ortasından yakıyor.']]},
    {v:'2026.12.22.02',d:'22 Aralık 2026',t:'🔥 Kendi Zippo’n ve canlı balonlar',items:[
      ['🔥','Kendi Zippo’n','Ayarlar → Kişiselleştir → Şekil → Zippo’n: 19 model (kurukafa, iskelet, aslan, kaplan, kurt, kartal arması, motor kulübü…), gövde, kazıma ve alev rengi, üstüne kendi yazın. Çakmağa dokun, yansın.'],
      ['🗑️','Silinen mesaj yanar','Herkesten sildiğin mesajı artık hep senin çakmağın yakar. Karşı taraf da senin çakmağını görür.'],
      ['🌌','Galaksi yerinde durur','Basılı tutarken galaksi ve kara delik artık kaymaz, tam yerinde kalır.'],
      ['✨','Balonlar sahnenin parçası','Galaksi, ay, ateş, şimşek ve havai fişek balonun o yöne bakan kenarını aydınlatır. Kara delik balonu huni gibi uzatır, kenarından kopan toz sarmal çizerek içine düşer. Yağmur üst kenarda birikip uçlardan damlar.'],
      ['🔎','Yazılar net','Hareketli arka planda mesaj yazıları bulanıklaşmıyor.']]},
    {v:'2026.12.22.01',d:'22 Aralık 2026',t:'🔒 Şifreli grup, çizim, yardımcı ve çok daha fazlası',items:[
      ['🔒','Şifreli gruplar','Yeni grup açarken “Şifre koy”u aç: gruba sadece şifreyi bilen girer ve mesajlar, fotoğraflar, dosyalar cihazında şifrelenip gönderilir. Şifreyi unutursan geri getirilemez. Var olan gruba da Grup bilgisi’nden konur.'],
      ['👻','Geçici sohbet','Sohbette + → Geçici: görülen mesajlar sohbetten çıkınca iki tarafta da silinir.'],
      ['🎨','Sohbete çiz','+ → Çiz: doğrudan sohbetin üstüne çiz, gönder. Karşı tarafta çizgiler çizildiği sırayla canlanır.'],
      ['🤖','Yardımcı','Ana ekranda “Yardımcı” (Ctrl+J): “Ali ve Ayşe ile grup kur”, “Cem’i engelle”, “Ayşe’ye yoldayım yaz” de, yapsın. Engelleme ve gönderme gibi işlerde önce sorar.'],
      ['📣','Toplu mesaj','+ → Toplu mesaj: bir mesajı seçtiğin herkese ayrı ayrı gönder. Kimse başkasına da gittiğini görmez.'],
      ['▶️','Video sohbetin içinde oynar','TikTok, Instagram, X, Facebook, Twitch ve Reddit videoları siteye gitmeden sohbette açılır.'],
      ['❤️','Favori videolar','Beğendiğin videoyu favorilere ekle (bağlantı ya da dosya), sonra istediğin sohbete tek dokunuşla gönder.'],
      ['🌌','Arka planı izle','Ana ekranda “İzle” ya da Z: her şey kaybolur, sadece arka plan kalır. Herhangi bir tuş geri getirir.'],
      ['🌧️','Yağmurlu cam','Yeni canlı arka plan: gece şehir ışıkları önünde camdan süzülen damlalar. Kişiselleştir › Arka plan.'],
      ['📅','Etkinlik saati','Etkinliğe başlangıç ve bitiş saati, hatırlatma süresi seçilir; kuran sonradan saati değiştirebilir.'],
      ['⬆️','İlk mesaja git','Sohbetin ⋯ menüsünden ya da bilgi ekranından sohbetin en başına atla.'],
      ['🔔','WhatsApp gibi bildirim','Uygulama kapalıyken grup mesajları da bildirim olur. Android ve bilgisayarda Chrome’da bildirimin içinden yanıtlayabilir ya da “Okundu” diyebilirsin.'],
      ['☄️','Silme animasyonları','Göndermeden sildiğin harfler arka plana göre yok olur (galakside yutulur). Silinen mesajın üstündekiler meteor gibi yerine iner.'],
      ['✨','Daha derli toplu','Profil kartı ve sohbetteki + menüsü yenilendi, her simgenin kendi hareketi var, dar kenar şeridi beklemeden kapanıyor. Özel sohbetten gruba mesaj taşınamaz; gruptan özele yanıtlanabilir.']]},
    {v:'2026.12.21.02',d:'21 Aralık 2026',t:'🌧️ Balonlar arka plana tepki veriyor',items:[
      ['🌧️','Yağmur balona çarpar','Yağmurlu arka planda damlalar mesaj balonlarına çarpar: balon hafifçe çöker, üstünde damlacıklar birikir ve yüzünden süzülüp alttan damlar.'],
      ['🕳️','Kara delik çeker','Kara delik, galaksi ve kuasar balonları kendine çeker: balonun yakın ucu ona doğru uzar, yazılar içeride ona kayar. Galakside balonlar spiral kol yönünde kıvrılır. Çekim sadece boş bir yere basılı tutunca başlar; bırakınca balonlar yerine döner.'],
      ['🍂','Her arka planın kendi tepkisi','Rüzgârlı sahnelerde balonlar salınır, suda iner kalkar, karda üstlerinde kar birikir, ateşte sıcak hava titrer, ışık hızında dışa itilir; tıklayınca şok dalgası, müzikte nabız. Kişiselleştir › Arka plan › “Balonlar tepki versin” ile kapatabilirsin.'],
      ['🔥','Zippo ile yakma','Mesaj yanarak silinirken önce düz çizim bir Zippo zıplayarak gelir: kapağı çınlayarak açılır, çakmak taşı çakar ve alev balonun ucundan tutuşturur. Silme artık iki efektten biri: yanma ya da toz olup yok olma.'],
      ['↔️','Ray daha akıcı','Dar kenar şeridi açılıp kapanırken yazılar artık kayan kenarla uyumlu: içerik çekmece gibi açılır, simgeler yerine süzülür.']]},
    {v:'2026.12.21.01',d:'21 Aralık 2026',t:'📷 Kamera, çıkartma ve Ekrana at',items:[
      ['📷','Sohbette kamera','Yazma çubuğundaki kamera düğmesiyle fotoğraf çek (ön/arka kamera) ve hemen gönder.'],
      ['😎','Çıkartma ekle','Çektiğin fotoğrafın üstüne emoji çıkartmaları koy: sürükle, iki parmakla büyüt ve döndür, silmek için çöpe sürükle.'],
      ['🎬','Ekrana at','Görüşmede “Ekrana at” ile bir video (MP4, WebM, MOV) ya da GIF seç: Twitch uyarısı gibi herkesin ekranında adınla ve sesiyle oynar. Altına mesaj da yazabilirsin.'],
      ['🌌','Arka plan telefonda görünüyor','Telefonda seçtiğin arka plan artık sohbet listesinin arkasında büyük ve net; üstündeki koyu katman inceldi.']]},
    {v:'2026.12.16.04',d:'16 Aralık 2026',t:'🌐 Tarayıcıda da her şey, indirmeden',items:[
      ['🎮','Oyun durumu tarayıcıda','Steam hesabın bağlıysa (Ayarlar › Steam) oynadığın oyun arkadaşlarına kendiliğinden görünür — uygulama indirmen gerekmez.'],
      ['🔊','Bilgisayar sesi tek dokunuşla','Arka planın müziğe göre oynaması için açılan pencerede “sesi de paylaş”ı işaretlemen yeterli.'],
      ['📲','Uygulama olarak yükle','İndirme simgesi artık tarayıcının kendi kurulumunu açar: simgesi, penceresi ve kapalıyken arama bildirimi gelir. Windows uygulaması sadece isteğe bağlı.'],
      ['🖍️','Çizim tarayıcıda','Ekranını paylaşırken Çiz ile herkes çizgini görür; artık indirme istenmiyor.']]},
    {v:'2026.12.16.03',d:'16 Aralık 2026',t:'🌌 Arka planlar telefonda',items:[
      ['🌌','Arka planlar telefonda','Telefonda arka plan seçince artık görünüyor: Sade görünümdeysen kendiliğinden Zengin’e geçer.']]},
    {v:'2026.12.16.02',d:'16 Aralık 2026',t:'🖍️ Beyaz tahta, Kaydedilenler, büyük dosya',items:[
      ['🖍️','Beyaz tahta','Görüşmede Paylaş › Beyaz tahta: herkes aynı sayfaya aynı anda çizer, çizenin adı kalemin ucunda görünür. Silgi, geri al (Ctrl+Z), 5 renk, resim olarak kaydet.'],
      ['⭐','Kaydedilenler','Bir mesaja sağ tıkla (telefonda basılı tut) › Kaydet. Hepsi + menüsü › Kaydedilenler’de toplanır; dokununca o sohbete ve mesaja gider. Aranabilir.'],
      ['📦','Büyük dosya','Görüşmedeyken 25 MB’tan büyük dosyaları (2 GB’a kadar) gönderebilirsin: sunucuya yüklenmeden doğrudan görüşmedekilere gider. Kaydedilmez, gelen dosyayı indir.'],
      ['🧹','Toplu silme daha akıcı','3’ten fazla mesajı birden silince efekt oynamaz, mesajlar hemen kalkar. Silinen mesajın yeri hep yumuşakça kapanır; üstteki mesajlar tak diye düşmez.']]},
    {v:'2026.12.16.01',d:'16 Aralık 2026',t:'📱 Telefonda daha düzgün',items:[
      ['📱','Menüler okunuyor','+ ve “Diğer” menülerinin zemini artık düz; arkadaki düğmeler içinden görünmüyor. “Diğer” alt çubuğu örtmüyor.'],
      ['⬆️','Pencereler alttan kayar','Telefonda pencereler ekranın altından yumuşakça gelir ve aşağı kayarak kapanır.'],
      ['🎥','Katılma ekranı','“Şimdi katıl” hep görünür; kamera uyarısı düğmelerin altında kalmıyor.'],
      ['🧭','Yerli yerinde','Geri oku solda, görüşme adası üst çubuktaki düğmeyi örtmüyor, tanıtım filmindeki etiketler üst üste binmiyor.']]},
    {v:'2026.12.13.07',d:'13 Aralık 2026',t:'✨ Yenilikler düğmesi',items:[
      ['✨','Yenilikler düğmesi','Ana ekranda Yenilikler artık “Sesi dene”nin yanında bir düğme.']]},
    {v:'2026.12.13.06',d:'13 Aralık 2026',t:'⚙️ Daha sade Ayarlar',items:[
      ['🔎','Ayar ara','Ayarlar’ın en üstünde arama kutusu var: “kamera”, “bildirim”, “yedek” yaz, doğru sayfa gelsin. Enter’a basınca açılır.'],
      ['💬','Her sayfa ne işe yarıyor','Her ayar sayfasının başında tek cümlelik açıklama var. Uzun teknik yazılar kısaldı.'],
      ['🎚️','Gelişmiş ayarlar kapalı','Ses’teki uzman ayarlar (stüdyo ses, yankı, ses kalitesi…) “Gelişmiş ayarlar”ın altında; çoğu kişinin açmasına gerek yok.'],
      ['🚪','Atılınca grup görünmez','Bir gruptan çıkarılan kişiye artık “Bu gruptan çıkarıldın” ekranı çıkmıyor; grup listesinden tamamen kalkıyor. Ancak yönetici geri alıp yeniden davet ederse girebilir.'],
      ['⛔','Profil kartından at','Bir kişinin adına ya da fotoğrafına dokun: grubun yöneticisiysen kartta “Gruptan at” var (profili olmayan yeni gelenlerde de). Atılanı aynı yerden “Gruba geri al”.'],
      ['👤','Yeni hesap eski grupları görmez','Aynı cihazda başka bir hesapla giriş yapınca önceki hesabın grupları ona geçmiyor; sadece davet edildiği gruplar görünür.']]},
    {v:'2026.12.13.05',d:'13 Aralık 2026',t:'⚡ Mesajlar anında',items:[
      ['⚡','Geciken mesajlar','Telefon uyuyup uyanınca ya da internet değişince bağlantı açık görünüp kopuk kalabiliyordu; mesajlar geç ya da sadece bildirim olarak geliyordu. Artık bağlantı birkaç saniyede kontrol edilip kendiliğinden yenileniyor, gönderdiğin mesaj da takılmıyor.'],
      ['🛠️','Ayarlar kaymıyor','Ayarlar’da bir anahtarı (ör. Görüşme çubuğu) açıp kapatınca bütün sayfa yukarı kayıp yarım kalıyordu — düzeldi.']]},
    {v:'2026.12.13.04',d:'13 Aralık 2026',t:'🟢 Çevrimiçi arkadaşlar',items:[
      ['🟢','Ana ekranda görünüyor','“Çevrimiçi arkadaşlar” bölümü bazen boş bir kutu olarak kalıyordu (arkadaş bilgisi sayfa açıldıktan sonra geldiği için). Artık bilgi gelince kendiliğinden doluyor; kimse yoksa boş kutu da çıkmıyor.']]},
    {v:'2026.12.13.03',d:'13 Aralık 2026',t:'🌿 Sade ya da Zengin',items:[
      ['🌿','Sade görünüm (telefonda varsayılan)','WhatsApp gibi: düz arka plan, sadece sohbet listesi; hareketli arka plan, mini karakter, widget ve arama çubuğu telefonda gizli. Sohbetin üstünde düz simgeler.'],
      ['✨','İstersen Zengin','Şimdiki dolu hâli isteyen + › “Zengin görünüm”e basar (geri dönmek için “Sade görünüm”). Ayarlar › Kişiselleştir › Stiller › Telefon görünümü’nde de var. Bilgisayarı etkilemez.']]},
    {v:'2026.12.13.02',d:'13 Aralık 2026',t:'💬 Telefonda sade düzen',items:[
      ['🧭','Alt çubuk','Telefonda sekmeler artık en altta: Sohbetler · Arkadaşlar · Ayarlar — tek elle ulaşılıyor.'],
      ['📹','Yüzen düğme','Yeni toplantı sağ alttaki yuvarlak düğmede; koda katılmak için üstteki + › Kodla katıl.'],
      ['⌨️','Sade yazma çubuğu','Yazarken yanda sadece + ve emoji; GIF, dosya ve diğerleri + menüsünde. Sohbetin üstünde sesli/görüntülü arama ve ⋯.'],
      ['⇄','Ayarlar eşitleniyor','Telefonda değiştirdiğin bir ayar (tema, sesler, araç çubuğu, sabitlenenler…) bilgisayarda da geçerli olur, tersi de. Kamera/mikrofon seçimi cihazda kalır.']]},
    {v:'2026.12.13.01',d:'13 Aralık 2026',t:'📱 Telefonda akıcı',items:[
      ['⚡','Takılma yok','Hareketli arka planlar telefonda daha hafif çiziliyor; telefon zorlanırsa kalite kendiliğinden biraz düşer, yazma ve kaydırma takılmaz.'],
      ['🔋','Arkadayken uyur','AppShell’de başka uygulamaya geçince Toplantı’nın arka planı ve mini karakterin çizilmeyi bırakıyor — pil ve ısınma için.'],
      ['⌨️','Geniş yazma kutusu','Telefonda yazarken yanda sadece + ve emoji kalıyor; GIF, dosya ve diğerleri + menüsünde.'],
      ['🔒','İzin rehberi','Mikrofon ya da kamera izni kapalıysa Ayarlar’da nedenini ve telefonda nereden açılacağını yazıyor.']]},
    {v:'2026.12.12.16',d:'12 Aralık 2026',t:'📁 GIF’lerim — KLIPY’siz GIF arşivin',items:[
      ['📁','Kendi GIF’lerin','GIF panelinde 📁 sekmesi: “GIF ekle” ile telefonundan ya da bilgisayarından GIF seç; cihazında saklanır, dokununca sohbete gider. KLIPY olmasa da çalışır.'],
      ['💬','Sohbetlerden gelenler','Sohbetlerde gelip giden GIF’ler de aynı sekmede birikir; arama sınırı harcamadan tekrar gönderebilirsin.'],
      ['🔎','Önce kendi arşivin','Aramada önce kendi GIF’lerin ve kaydettiklerin çıkar; KLIPY’nin sınırı dolsa bile onlar görünür.']]},
    {v:'2026.12.12.15',d:'12 Aralık 2026',t:'Silinen mesajın boşluğu yumuşak kapanır',items:[
      ['🎞️','GIF’ler hafızada','Açtığın GIF kategorileri ve aramalar cihazında saklanıyor: tekrar açınca anında gelir, KLIPY’nin saatlik sınırı dolsa bile son sonuçlar görünür.'],
      ['🔥','Silme sonrası zıplama yok','Yanma, toz gibi silme efekti bitince boşluk artık birden kapanmıyor: üstteki mesajlar akarak yerine iniyor. “Benden sil” de aynı.']]},
    {v:'2026.12.12.14',d:'12 Aralık 2026',t:'GIF’ler artık KLIPY’den',items:[
      ['🎞️','KLIPY’ye geçtik','GIF’ler artık KLIPY’den geliyor (Tenor’u kuran ekibin ücretsiz GIF servisi). Arama, trend, kaydırınca devamı, kayıtlılar ve son gönderilenler aynen çalışıyor.'],
      ['🔑','Bir kez bağla','GIF paneli ilk açılışta anahtar ister: partner.klipy.com’da ücretsiz anahtar al, panele yapıştır, bitti.']]},
    {v:'2026.12.12.13',d:'12 Aralık 2026',t:'Her yerde canlı animasyon',items:[
      ['✨','Her dokunuş canlı','Düğmeler basınca hafifçe içeri çöker ve dokunduğun yerden ışık dalgası yayılır. Seçili sekme yeni yerine kayarak geçer.'],
      ['🎞️','GIF paneli akıyor','Kategori şeridi açılırken sırayla belirir, GIF’ler bulanıktan netleşerek dökülür, yüklenirken ışıltı geçer. GIF’e basınca yazma kutusuna uçar; ⭐ kaydedince yıldız patlaması çıkar.'],
      ['➕','Artı menüsü ve emojiler','+ düğmesi açılınca döner, menü öğeleri sırayla gelir; emoji paneli dalga gibi açılır, seçtiğin emoji yazma kutusuna uçar.'],
      ['🔎','Arama ve pencereler','Aramada sonuçlar kademeli gelir, sayaç zıplar. Pencereler yaylı açılır, ana ekran girişte sırayla belirir. Hareketi azalt açıksa hepsi kapalı.']]},
    {v:'2026.12.12.12',d:'12 Aralık 2026',t:'Sohbete özel arka plan, favori ayarları, GIF’ler WhatsApp gibi',items:[
      ['🎨','Her sohbete kendi arka planı','Sohbetin üstündeki palet düğmesine bas: o sohbet için ayrı bir arka plan seç (Ayşe’yle Sakura, oyun grubunda Matrix gibi). Sadece o sohbet açıkken görünür; “Genel arka planı kullan” ile geri dönersin. İstemezsen düğmeyi araç çubuğu düzenlemeden gizleyebilirsin.'],
      ['⭐','Favoriler ayarlarıyla saklanır','Favori bir arka planın hızını, yoğunluğunu, belirginliğini, bulanıklığını değiştirdiysen o hâliyle kaydedilir; favoriyi her seçtiğinde aynı ayarlarla gelir.'],
      ['🔀','Favorileri karıştır','İki ya da daha fazla favorin varsa FAVORİLER başlığının altında “Karıştır” çıkar: her açılışta ya da saatte bir favorilerinden biri kendiliğinden gelir.'],
      ['🖼️','GIF’ler WhatsApp gibi','GIF’ler artık sadece GIPHY’den (WhatsApp’ın kullandığı yer) geliyor, Reddit kaldırıldı. Üstte emoji şeridi: 🕘 son gönderdiklerin, ⭐ kayıtlıların, 🔥 trend ve ruh halleri. GIF’ler iki sütunda kendi boylarıyla dizilir.'],
      ['🌌','Açık temada evren arka planları belirgin','Galaksi, sarmal gökada, çarpışma, yıldız kümesi, kuasar, ışık hızı ve bulutsu açık temada artık soluk değil: aynı sahne kâğıda basılmış yıldız haritası gibi koyu ve renkli çiziliyor.']]},
    {v:'2026.12.12.11',d:'12 Aralık 2026',t:'Favori arka planlar',items:[
      ['⭐','Sevdiğin arka planları işaretle','Kişiselleştir › Arka plan: bir kutunun üstüne gelince köşesinde yıldız çıkar (telefonda hep görünür). Yıldıza bas, sağ tıkla ya da kutu seçiliyken F’ye bas — arka plan en üstteki FAVORİLER bölümüne eklenir. Tekrar basınca çıkar.'],
      ['🎲','Şansıma bırak favorilerden seçer','En az iki favorin varsa “Şansıma bırak” sadece onların arasından seçer.']]},
    {v:'2026.12.12.10',d:'12 Aralık 2026',t:'Kuasar daha gerçekçi',items:[
      ['🕳️','Işık kara deliğin etrafında bükülüyor','Kuasar arka planında diskin arka tarafı, kütle çekimi yüzünden kara deliğin üstünden kemer gibi (altından da ince bir halka olarak) görünüyor; filmlerdeki kara delik görüntüsü gibi. Yaklaşan taraf daha parlak ve mavimsi, uzaklaşan taraf sönük ve kızıl.'],
      ['🌀','Gaz içeri akıyor, jetler ışık sütunu','Diskteki gaz kara deliğe yaklaştıkça hızlanıp iz bırakıyor ve sarmal çizerek içine düşüyor. Jetler artık parlak, sarmal iplikli ışık sütunları. Tıklayınca çekirdek parlıyor, basılı tutunca her şey hızlanıyor; müziğe göre oynasın açıksa çekirdek ritimle atıyor.']]},
    {v:'2026.12.12.09',d:'12 Aralık 2026',t:'Bilgisayar sesi ekran paylaşımı olmadan + arka plan büyüdü',items:[
      ['🔊','Bilgisayar sesi artık ekran paylaşımı istemiyor','Kişiselleştir › Arka plan › Müziğe göre oynasın › Bilgisayar sesi: Toplantı\'nın Windows uygulamasında ya da bilgisayarında Jarvis açıkken hoparlörünü doğrudan dinler, hiçbir pencere açılmaz. Ses kaydedilmez, sadece ne kadar yüksek olduğu ölçülür. Windows uygulamasını bir kez yeniden indirmen gerekir; Jarvis kendini günceller.'],
      ['🎵','Müzik çal','Müzik dosyanı seç, Toplantı’nın içinde çalsın ve arka plan ritmine göre oynasın. Hiç izin istemez; duraklatabilirsin.'],
      ['🌌','Arka plan ana ekranda büyük','Galaksi ve benzerleri ana ekranda artık küçülüp kenara kaçmıyor: ortada, büyük ve yazıların arkasından görünüyor. Sohbette de eskisi kadar küçülmüyor. Yazıların arkasındaki zemini Kişiselleştir › Arka plan › Yazı zemini ile ayarlayabilirsin.']]},
    {v:'2026.12.12.08',d:'12 Aralık 2026',t:'Gezegenler artık gerçekçi',items:[
      ['🪐','Gerçek görünüşlü Güneş sistemi','Gezegenler arka planındaki 8 gezegen gerçek yüzeyleriyle çiziliyor: Merkür kraterli, Venüs bulutlu, Dünya kıtalar, bulutlar ve gece şehir ışıklarıyla (yanında Ay), Mars kutup başlıklı, Jüpiter bantlı ve Büyük Kırmızı Lekeli, Satürn bantlı halkalı, Uranüs yan yatık, Neptün koyu lekeli. Her biri kendi ekseninde döner; Güneş\'in önünden geçerken hilal gibi görünür.']]},
    {v:'2026.12.12.07',d:'12 Aralık 2026',t:'Arka planlar kategorili + 10 yeni sahne',items:[
      ['🗂️','Arka planlar kategori kategori','Kişiselleştir › Arka plan artık alt alta başlıklarla: EVREN, SADE, DOĞA, ŞEHİR VE NEON, SOYUT. “Daha fazla göster”e basmadan hepsini görürsün.'],
      ['✨','5 yeni sade ve etkileşimli arka plan','Nokta ızgarası, Pusula, Zen bahçesi, Halkalar, Yüzen küreler. Az renkli ve sakin; fareyi gezdirince tepki verir (noktalar kayar, iğneler döner, kum çizgileri imlecin etrafından akar, küreleri itebilirsin). Tıkla ya da basılı tut.'],
      ['🌌','5 yeni ayrıntılı evren sahnesi','Sarmal gökada (tıkla → süpernova), Gökada çarpışması (iki gökada çarpışıp birleşir), Kuasar (dönen disk ve jetler), Yıldız kümesi (3B döner), Gezegenler (tıkla → kuyruklu yıldız). Fareyle bakış açısı değişir, basılı tutunca hızlanır.']]},
    {v:'2026.12.12.06',d:'12 Aralık 2026',t:'Daha basit: kurulum her şeyi soruyor, 6 yeni canlı arka plan',items:[
      ['👋','İlk açılışta her şey ayarlanır','Kurulum artık arayüz, tema, renk, arka plan, yazı boyutu, mikrofon (ses seviyesi göstergesiyle), kamera (önizlemeyle), hoparlör, gürültü engelleme, bildirimler ve ana ekranda ne görüneceğini adım adım soruyor. Bitince Ayarlar’a girmene gerek kalmıyor.'],
      ['🧹','Ana ekran sadeleşti','Arama çubuğu ve kullanım özeti artık sen istersen çıkıyor (kurulumda seçilir). “Widget ekle”, “Tanıtımı izle” ve “Windows uygulaması” bağlantıları ana ekrandan kalktı; widget sağ tık / + menüsünde, tanıtım Rehber’de, indirme sağ üstteki simgede.'],
      ['⚙️','Ayarlar kısaldı','Ayarlarda önce 5 ana sekme (Kişiselleştir, Ses, Görüntü, Bildirimler, Hesap) görünür; gerisi “Daha fazla”da. Ses sayfasında temel ayarlar üstte, ince ayarlar “Gelişmiş” başlığı altında.'],
      ['🌊','6 yeni canlı arka plan','Okyanus (ay ışığı ve dalgalar), Gece şehri (tıklayınca bina yanar), Bulutlar (gün batımı), Kamp ateşi (kıvılcımlar), Sonbahar (yapraklar balonlara konar), Lav lambası. Hepsi fareye ve basılı tutmaya tepki verir.'],
      ['🖥️','Klasik masaüstü akıcı','Klasik masaüstü stilinde menüler, pencereler ve sohbet geçişleri anında sıçramak yerine kısa ve yumuşak açılıyor; takılma hissi gitti.']]},
    {v:'2026.12.12.05',d:'12 Aralık 2026',t:'Mini karakter artık attığın resmin kendisi',items:[
      ['🧣','Karakter = senin resmin','Mini karakter artık elle çizilmiyor: attığın resimdeki karakter kesilip kullanılıyor. Yürüme, oturma, el sallama, göz kırpma, mutlu gözler ve uyuma pozları o resimden üretildi; atkının ucu rüzgârda kıpırdar. Varsayılan (dikenli saç + kırmızı atkı) karakterde görünür.']]},
    {v:'2026.12.12.04',d:'12 Aralık 2026',t:'Yeni mini karakter, grup yöneticisi, fotoğraflı ve müzikli arka plan',items:[
      ['🧣','Mini karakter baştan çizildi','Attığın karakterin aynısı: büyük dikenli saç, kırmızı atkı (ucu rüzgârda dalgalanır), koyu palto, botlar. Yürürken adım atar, oturur, uzanıp uyur, el sallar, göz kırpar. Eski mavi paltolu karakterin de kendiliğinden bu renklere geçti.'],
      ['🔐','Giriş artık düşmüyor','Bir saat sonra oturum sessizce bitiyor, “giriş yap / sunucu kabul etmedi” hataları çıkıyordu. Artık oturum arkada kendiliğinden tazelenir; bir istek reddedilirse önce tazelenip yeniden denenir. Açılışta bağlantı kopuksa “Giriş yap” yerine “Bağlanıyor…” kalır.'],
      ['👑','Grubu kuran yöneticidir','Yeni grubu kuran kişi o grubun yöneticisi olur: kişiyi gruptan atar, mesajı herkesten kaldırır, grubu kapatır. Üye listesinde 👑 ile görünür.'],
      ['🚪','Atılan kişi üstten de kalkar','Gruptan atılan kişi sohbetin üstündeki profil resimlerinden ve “X ve sen” yazısından da silinir.'],
      ['↩️','Görüşmeden çıkınca sohbete dön','Görüşmeden çıkınca bitiş ekranı yerine en son açık olan sohbete dönersin; süre ve “Yeniden katıl” küçük bildirimde.'],
      ['🖼️','Kendi fotoğrafın arka plan','Kişiselleştir › Arka plan › Fotoğraf seç (sürükle-bırak ya da Ctrl+V de olur). Fotoğraf yavaşça yakınlaşıp kayar.'],
      ['🔊','Müziğe göre oynayan arka plan','Kişiselleştir › Arka plan › Müziğe göre oynasın: bilgisayar sesini ya da mikrofonu dinler, galaksi ritimle nabız atar ve vuruşlarda parlar.'],
      ['⏱','FPS sayacı','Kişiselleştir › Diğer › Performans: sağ altta saniyedeki kare sayısı.'],
      ['✨','Daha akıcı geçişler','Ekranlar arasında yumuşak geçiş; Sohbetler/Gruplar/Arkadaşlar sekmesi değişince satırlar sırayla belirir.']]},
    {v:'2026.12.12.03',d:'12 Aralık 2026',t:'Menüler açık kalır, medya her sohbetten, misafir onayı',items:[
      ['📌','Mesaj gelince hiçbir şey kapanmaz','Biri yazınca açık olan sağ tık menüsü, + ve ⋯ menüleri artık kendiliğinden kapanmaz. Yeni gelen bildirime yanlışlıkla basınca da başka sohbete atılmazsın.'],
      ['↩️','Geri tuşu sohbetten çıkarmaz','Telefonda Sohbet görünümü (yazı boyutu) gibi küçük bir pencere açıkken geri tuşu önce o pencereyi kapatır, ana menüye atmaz.'],
      ['⚡','Menü zemini hemen gelir','Mesaja sağ tıklayınca menünün arka planı artık animasyon bitmeden, anında görünür.'],
      ['🖼️','Medya bütün sohbetlerden','Medya, bağlantılar ve dosyalar artık bütün sohbetlerini birlikte gösterir; eski mesajlardakiler de gelir. Üstten “Bu sohbet” seçilebilir. Başka sohbetteki bir şeye dokununca o sohbete gidilir.'],
      ['📜','Sohbet geçmişi aynı sohbette','“Sohbeti gönder” ile gelen geçmişte “Sohbette aç”a dokun: mesajlar aynı sohbette balon olarak açılır, birine dokunup yanıtlayabilir ya da kopyalayabilirsin.'],
      ['🔐','Misafirler de onayla girer','Hesapsız (misafir) girenler de önce adını yazıp istek gönderir; yönetici “Onay bekleyenler”den onaylayınca açılır.']]},
    {v:'2026.12.12.02',d:'12 Aralık 2026',t:'Sohbet kendi kendine aşağı inmiyor',items:[
      ['📍','Okuduğun yerde kalırsın','Yukarıda eski mesajları okurken biri yazınca, ✅ Yapıldı’ya basınca, tepki verince ya da çeviri gelince sohbet artık en alta atlamaz. En alta sadece sen mesaj gönderince, sohbeti açınca ya da aşağı ok düğmesine basınca iner. Zaten en alttaysan yeni mesajlar gelince orada kalırsın.']]},
    {v:'2026.12.12.01',d:'12 Aralık 2026',t:'Şikâyetlerden 5 düzeltme',items:[
      ['🔥','Yeni silme efektleri: kül ve buhar','Kayma, sönme ve katlanma kalktı. Yerine iki yeni efekt geldi: “kül” (mesajda yanık bir delik açılır, kenarı kor gibi parlar, kül pulları savrulur) ve “buhar” (mesaj yukarıdan buharlaşıp sise dönüşür). Toz, yanma ve TV kapanışı duruyor.'],
      ['👀','Sildiğini karşı taraf da görür','Bir mesajı herkesten silince sohbeti açık olan herkes aynı efekti aynı anda görür; mesaj artık birden yok olmaz.'],
      ['🎞️','GIF’ler kendiliğinden oynar','Gönderilen GIF dosyaları ekrana gelince tıklamadan hareket eder.'],
      ['📌','Ray kenar çubuğu açık kalmıyor','Kenar çubuğunda bir şeye tıklayıp fareyi çekince çubuk yine daralır; tıklamayı beklemez.'],
      ['👥','Arkadaşlar sekmesi dar şeritte','Ray daraltılmışken Arkadaşlar sekmesinde “Mesaj” düğmesi yerine kişinin fotoğrafı görünür.']]},
    {v:'2026.12.10.04',d:'10 Aralık 2026',t:'Yeni, daha hızlı sunucu (Cloudflare)',items:[
      ['⚡','Mesajlar daha hızlı','Sohbet, kişiler ve arama bağlantısı artık Cloudflare’in sunucusunda: mesaj tek bir açık bağlantıdan anında gider, yazdığın an ekranda görünür. Ücretsiz ve günlük kotası çok daha geniş.'],
      ['🔒','Aynı güvenlik kuralları','Kim neyi okuyup yazabilir, hepsi eskisiyle birebir aynı: özel mesajları sadece ikiniz görürsünüz, grup kodu bilmeyen giremez. Giriş yine Google hesabınla.'],
      ['📦','Eski mesajlar da geliyor','Geçişte bütün eski mesajlar, fotoğraflar, arkadaşlar ve gruplar yeni sunucuya kopyalanır; hiçbir şey kaybolmaz. Açık Toplantı pencereleri arka plandayken kendiliğinden yenilenip geçer.']]},
    {v:'2026.12.10.03',d:'10 Aralık 2026',t:'Mini karakterler oyundan çıkmış gibi',items:[
      ['👾','Piksel oyun görünümü','Mini karakterler artık düz renkli, keskin pikselli küçük oyun karakterleri: tek gölge tonu, kesintisiz dış çizgi, piksel gözler. Eski yumuşak çizim istersen Düzenle › Görünüm › Yumuşak.'],
      ['🧣','Dikenli saç ve atkı','Yeni saç: Dikenli. Yeni aksesuar: Atkı — yürürken, zıplarken, sürüklerken rüzgârda dalgalanır. Yeni karakter bu küçük kahramanla başlar.'],
      ['💃','Bir sürü yeni hareket','Dans eder (notalar uçuşur), zıplar, el sallar (imleci uzun süre sonra yanına getirince), kafasını kaşır, kedi/köpek kuyruğunu kovalar, hapşırır, canı sıkılınca iç çeker; mesaj gönderince sevinip kollarını kaldırır. Yürürken ayağından toz kalkar.'],
      ['💬','Balon ifadeler','Kafasının üstünde küçük oyun balonları: şaşırınca !, düşününce ?, mutlu olunca ♥, sıkılınca …']]},
    {v:'2026.12.10.02',d:'10 Aralık 2026',t:'Her arka planda zirve',items:[
      ['✋','Bütün arka planlarda basılı tut = zirve','Artık her canlı arka planda (sade olanlar dahil: Kutup ışığı, Yıldızlar, Dalga, Kabarcık, Renk akışı, Kar) basılı tutunca etki giderek güçlenir, bırakınca yumuşakça söner. Sakura, akım, bokeh, bulutsu, yağmur, retro, meteor, koi, denizanası ve ipekte zirve çok daha belirgin.'],
      ['🌌','Galaksi ve diğerleri artık küçük kalmıyor','Ekranda boşluk dar olsa da galaksi, kara delik, kristal ve retro güneşi en az belli bir boyutta çizilir; galaksi daha büyük ve parlak.']]},
    {v:'2026.12.10.01',d:'10 Aralık 2026',t:'Mini karakterler canlandı',items:[
      ['✨','Baştan çizildi','Piksel görüntü yerine ayrıntılı, yumuşak gölgeli çizim: ifadeli gözler, göz kırpma, kulak seğirmesi, nefes alma, kuyruk sallama. Dönerken aniden ters dönmez, yüzü yavaşça döner.'],
      ['🚶','Doğal hareket','Hızlanıp yavaşlayarak yürür, ileri geri titremez. Dolaşır, kenara gidip aşağı bakar, oturup etrafı izler, uzanıp dinlenir, kendini temizler, kelebek kovalar; imlecine ve yazdığın yere bakar.'],
      ['😴','Gerçek uyku','Yorulunca gözleri ağırlaşır, esner, rahat bir köşeye gider, döner, oturur, yavaşça uzanır, gözleri kapanır ve nefes alarak uyur. Dinlenince gözleri kırpışarak açılır, esner, gerinir, mahmur mahmur kalkar.'],
      ['🍽️','Kendi kendine yaşar','Besle/Uyut düğmeleri kalktı: acıkınca kabından yer, yorulunca uyur. Dokununca sevinir; uyurken dokunursan uykusunda gülümser, üç kez dokunursan uyanır.']]},
    {v:'2026.12.09.29',d:'9 Aralık 2026',t:'Basılı tut, zirveye çık',items:[
      ['✋','Basılı tutunca sahne giderek güçlenir','Canlı arka planda boş bir yere basılı tut: etki yavaş yavaş zirveye çıkar (galaksi hızlanır, bulutsu girdap olur, yağmur fırtınaya döner, meteorlar sıklaşır…). Bırakınca her şey yumuşakça eski hâline döner, dağınık kalmaz.'],
      ['🕳️','Kara delik daha büyük ve daha güzel','Sıcak renkli dönen disk, deliğin üstünde ışık halkası, ince foton halkası. Basılı tutunca disk hızlanır, ışık yoğunlaşır, zirvede parlar.']]},
    {v:'2026.12.09.28',d:'9 Aralık 2026',t:'Mini karakterler',items:[
      ['🐾','Kendi küçük karakterin','Widget ekle › Mini karakter (sohbette ⋯ menüsünde). Kartların ya da yazma çubuğunun üstüne oturur, dolaşır, yemek yer, uyur; dokununca sevinir.'],
      ['📷','Fotoğraftan karakter','“Fotoğraftan oluştur” ile fotoğraftaki kişi ya da hayvan piksel karaktere uyarlanır.'],
      ['✋','Sürükle, besle','Tutup başka bir yere bırak, düşüp oturur. Sağ tık ya da basılı tut: besle, uyut, düzenle.']]},
    {v:'2026.12.09.27',d:'9 Aralık 2026',t:'Bütün arayüzler akıcı',items:[
      ['⚡','Klasik, Piksel ve Terminal artık Material kadar akıcı','Pencere ve menülerin arkasındaki ağır bulanıklık kalktı (canlı arka planla her karede bütün ekranı yeniden işliyordu). Piksel’in takılır gibi görünen kademeli geçişleri yumuşadı; Klasik’te kenar şeridi gecikmeden açılıyor.']]},
    {v:'2026.12.09.26',d:'9 Aralık 2026',t:'8 yeni canlı arka plan',items:[
      ['🌌','Yeni sahneler','Kuzey ışıkları, Kara delik, Bulutsu, Kayan yıldızlar, Havai fişek, Denizanası, Koi gölü ve Kristal. Ayarlar › Kişiselleştir › Arka plan. Boş bir yere dokun ya da basılı tut, sahne tepki versin.'],
      ['🪐','Galaksi yazıların arkasına geçmiyor','Galaksi, kara delik ve kristal ekrandaki en geniş boş yere kendiliğinden kayıyor, sığacak kadar küçülüyor. Sohbette de mesajların arkasına geçmiyor.']]},
    {v:'2026.12.09.25',d:'9 Aralık 2026',t:'Daha az, daha net arayüz',items:[
      ['🧹','Arayüzler sadeleşti','Ayarlar › Kişiselleştir › Stiller artık 4 seçenek: Material, Klasik masaüstü, Piksel ve Terminal. Diğerlerini seçtiysen kendiliğinden Material’e döner.']]},
    {v:'2026.12.09.24',d:'9 Aralık 2026',t:'Bambaşka arayüzler',items:[
      ['✨','5 yeni arayüz','Ayarlar › Kişiselleştir › Stiller: Vibe (süzülen renk sisi, degrade balonlar), Su (ışık huzmeleri, damla balonlar, dalgalı yazma çubuğu), Klasik masaüstü (90’lar pencereleri), Brütal (kalın çerçeve, sert gölge) ve Defter (çizgili sayfa, yapışkan notlar).'],
      ['👾','Piksel yenilendi','Artık sadece yazı tipi değil: bantlı 8-bit gökyüzü, sert gölgeli kutular, HUD başlık.'],
      ['🎬','Her stilin kendi hareketi','Yeni mesaj her stilde başka gelir: Su’da damla gibi düşer, Brütal’da çarpar, Defter’de kâğıt gibi kayar, Piksel’de kare kare.']]},
    {v:'2026.12.09.23',d:'9 Aralık 2026',t:'Açık temada okunaklı sohbet',items:[
      ['🎨','Renk düzeltmesi','Açık temada arama/davet kartları, “Katıl” düğmesi, mesaj saati ve tikler artık okunuyor; balonlar açık zeminde koyu yazıyla.']]},
    {v:'2026.12.09.22',d:'9 Aralık 2026',t:'İngilizce çeviri her zaman çalışır',items:[
      ['🇬🇧','Çeviri artık takılmıyor','Gemini anahtarı çalışmazsa ya da hiç yoksa İngilizce çeviri anında Google Çeviri ile yapılır. Yeni “AQ.” anahtarlar için de iki ayrı bağlanma yolu deneniyor; “Dene” hangi çevirmenin çalıştığını söyler.']]},
    {v:'2026.12.09.21',d:'9 Aralık 2026',t:'Parlaklık düzeldi',items:[
      ['☀️','Parlaklık sayfayı beyazlatmıyor','Parlaklığı artırınca sayfa artık griye/beyaza dönmüyor; zemin sadece hafifçe aydınlanıyor.']]},
    {v:'2026.12.09.20',d:'9 Aralık 2026',t:'Daha saydam görünüm, düzgün silme',items:[
      ['✨','Daha saydam arka planlar','Kenar çubuğu, ana ekran kartları ve menüler daha saydam; arkadaki renk ışıması daha belirgin.'],
      ['🗑','Özel sohbetler de kaldırılır','Özel sohbete sağ tıklayıp (telefonda basılı tutup) Listeden kaldır. Bir cihazda kaldırdığın sohbet ve grup öbür cihazdan da kalkar; yeni mesaj gelirse geri gelir.'],
      ['🔔','Okunmamış rozeti takılmıyor','Okuduğun sohbetin rozeti artık gidiyor; bir cihazda okuduğun sohbet öbüründe de okundu sayılıyor.']]},
    {v:'2026.12.09.19',d:'9 Aralık 2026',t:'Daha iyi İngilizce çeviri',items:[
      ['🇬🇧','Hızlı ve doğru çeviri','Şikayet ve Öneriler grubundaki İngilizce çeviri artık özet değil, mesajın tam ve doğal çevirisi. Mesajlar toplu ve beklemeden çevriliyor; eski çeviriler yeniden yapılıyor.']]},
    {v:'2026.12.09.18',d:'9 Aralık 2026',t:'Kişi engelleme',items:[
      ['🚫','Engelle','Profil kartında, kişi bilgisinde ya da gelen arkadaşlık isteğinde “Engelle”: o kişi sana yazamaz, seni arayamaz, isteği gelmez; gruplarda mesajlarını görmezsin.'],
      ['📋','Engellenenler listesi','Ayarlar › Engellenenler: kimi ne zaman engellediğini gör, tek dokunuşla engeli kaldır.']]},
    {v:'2026.12.09.17',d:'9 Aralık 2026',t:'Daha şık silme',items:[
      ['✨','Yeni silme efektleri','Girdap, erime ve cam kırılması kalktı; yerine sade ve şık üç efekt geldi: kenara kayma, bulanıklaşarak sönme ve kart gibi katlanma. Yanma, yok olma (toz) ve neon TV kaldı.'],
      ['🔥','Yanma akıcı','Yanma artık sonunda takılmadan yumuşakça biter; alev balonun köşelerinden taşmaz. Silinen mesajın yerine gelen satır da yavaşça belirir.']]},
    {v:'2026.12.09.16',d:'9 Aralık 2026',t:'Silmede sürpriz efekt',items:[
      ['🎲','Rastgele silme animasyonu','Mesajı herkesten silince her seferinde farklı bir efekt geliyor (toz, yanma, cam, erime, girdap, TV). Seçim kaldırıldı; aynı efekt art arda gelmez.']]},
    {v:'2026.12.09.15',d:'9 Aralık 2026',t:'Şikayet ve Öneriler grubu',items:[
      ['📣','Şikayet ve Öneriler','Eski Şikayetler grubu kalktı. Yeni “Şikayet ve Öneriler” grubu sadece yönetici, Mokoko ve Cryptic’ten oluşuyor; ikisi gruba kendiliğinden eklenir.'],
      ['🇬🇧','AQ. anahtarları','Gemini’nin yeni “AQ.” ile başlayan anahtarları da kabul ediliyor; Dene’ye basınca çalışmazsa sebebi yazıyor.']]},
    {v:'2026.12.09.14',d:'9 Aralık 2026',t:'Telefonla giriş ve sade menüler',items:[
      ['📱','Telefonla giriş','Bilgisayarda “Telefonla giriş”e bas, çıkan karekodu telefonla okut, telefonda “Giriş yap”a dokun — bilgisayarda da hesabın açılır. Oturum şifreli geçer.'],
      ['🧹','Sade menüler','Sağ tık ve basılı tut menüleri artık emojisiz, her satırda aynı boy simge; daha kolay okunuyor.'],
      ['🏠','Sade ana ekran','Ana ekrandaki kutular kalktı; daha az kalabalık.']]},
    {v:'2026.12.09.13',d:'9 Aralık 2026',t:'Hızlı arama ve silme efektleri',items:[
      ['🔎','Google / YouTube çubuğu','Ana ekranın üstünde (telefonda listenin başında) arama çubuğu: Enter Google’da, Shift+Enter ya da kırmızı düğme YouTube’da arar; adres yazarsan doğrudan açar.'],
      ['🔥','5 yeni silme animasyonu','Herkesten silerken mesaj yanabilir, cam gibi kırılabilir, eriyebilir, girdapta kaybolabilir ya da eski TV gibi kapanabilir. Sohbet görünümü › Silme animasyonu (dokununca önizler; “Rastgele” de var).'],
      ['😀','WhatsApp / Discord emojileri','Emoji panelinin üstünden seç: WhatsApp tarzı yuvarlak emojiler ya da Discord’un emojileri. Gereksiz Karanlık mizah ve Yeni kategorileri kaldırıldı, Bayraklar eklendi.'],
      ['🎨','Daha iyi önizleme','Kişiselleştir’deki önizleme artık gerçek bir sohbet gibi: saat, mavi tik, vurgu, tepki ve yazıyor balonu; sayfa geniş ekranda da rahat.'],
      ['⚙️','Ayarlar simgesi düzeldi','Dişli simgesi artık düzgün ve simetrik.']]},
    {v:'2026.12.09.12',d:'9 Aralık 2026',t:'Daha düzgün ekranlar',items:[
      ['📐','Görüşme çubuğu sığıyor','Tablet ve dar pencerede sığmayan görüşme düğmeleri artık “Diğer” menüsüne geçiyor; hiçbir düğme ekrandan taşmıyor.'],
      ['🎨','Sakin arka plan','Ana ekrandaki renkli parlama artık sadece seçtiğin temanın renginden; renk karmaşası yok.'],
      ['👆','Telefonda kolay dokunma','Parlaklık çubuğu, mesaj tikleri ve emoji sekmeleri parmakla rahat basılacak kadar büyüdü.'],
      ['🧭','Rehber kartı ekranda','Başlangıç rehberi hedefi ekranın altında kalınca önce oraya kayıyor; kart artık taşmıyor.']]},
    {v:'2026.12.09.11',d:'9 Aralık 2026',t:'Otomatik test aracı',items:[
      ['🧪','Gemini test aracı','Bilgisayarda çalışan bir test aracı uygulamayı gerçek kullanıcı gibi bilgisayar, telefon ve tablet ekranında durmadan gezer; bozuk, taşan, tepki vermeyen her şeyi raporlar, istenirse Şikayetler grubuna yazar. 5-6 Gemini anahtarını sırayla kullanır.']]},
    {v:'2026.12.09.10',d:'9 Aralık 2026',t:'Tek gösterimlik fotoğraf ve renkli vurgu',items:[
      ['①','Tek gösterimlik fotoğraf','Fotoğraf seçince küçük “1” düğmesine bas: karşı taraf onu sadece bir kez açabilir. Sen “Açıldı” bilgisini görürsün.'],
      ['🖍️','Vurguda renk seçimi','Yazıyı seçip V’ye basınca altı renk çıkar: sarı, yeşil, mavi, mor, kırmızı, turuncu.'],
      ['✍️','Kim yazıyor','Grup listesinde artık “Mokoko yazıyor…” gibi yazanın adı görünüyor. Yazıyor balonundaki fotoğrafa ya da ada dokununca profili açılır.'],
      ['✅','Şikayet gruplarında durum','Adında “şikayet” ya da “öneri” geçen gruplarda yönetici her mesajı “Yapıldı” ya da “Yapılmadı” diye işaretler; herkes görür.'],
      ['👤','Adın kesilmiyor','Kenar çubuğunun üstünde adın artık tam görünüyor.']]},
    {v:'2026.12.09.09',d:'9 Aralık 2026',t:'Şikayetlerin İngilizcesi',items:[
      ['🇬🇧','Şikayetler İngilizce','Şikayetler ve öneriler grubu geri açıldı. Yönetici “🇬🇧 Gemini” ile kendi Gemini anahtarlarını ekler (en fazla 6, sadece o cihazda); her şikayetin altında anlaşılır İngilizcesi görünür, “📋 English” aldığın şikayetleri İngilizce kopyalar.']]},
    {v:'2026.12.09.08',d:'9 Aralık 2026',t:'Lumen açılışı 3 saniye',items:[
      ['🏮','Daha kısa, sakin açılış','Fener ve LUMEN yazısı çizilerek gelir, ışık yanıp sönmeden sakince yanar; kamera ışığa dalar ve uygulama o ışığın içinden açılır. Hepsi 3 saniyeden kısa.']]},
    {v:'2026.12.09.07',d:'9 Aralık 2026',t:'Altyazı düzeldi',items:[
      ['💬','Altyazı kesilmiyor','Canlı altyazıda yazı dar bir sütuna sıkışıp kelimeler kesiliyordu; artık satırın tamamını kullanıyor.']]},
    {v:'2026.12.09.06',d:'9 Aralık 2026',t:'Lumen açılışı geri geldi',items:[
      ['🏮','Her açılışta Lumen','Uygulama her açıldığında fener çizilir, LUMEN yazısı belirir, ışık yanar. Geçmek için dokun ya da bir tuşa bas.']]},
    {v:'2026.12.09.05',d:'9 Aralık 2026',t:'Sohbet arka planı seçimi kalktı',items:[
      ['🧹','Sohbetlerde ayrı duvar kâğıdı yok','Sohbet artık seçtiğin temanın arka planını gösteriyor. Sohbet görünümünde yazı tipi ve yazı boyutu duruyor.']]},
    {v:'2026.12.09.04',d:'9 Aralık 2026',t:'Açık görüşmeye üstten katıl',items:[
      ['📞','Arkadaşın görüşmedeyse üstte “Görüşmeye katıl”','Çıkmış olsan da, hiç girmemiş olsan da: sohbetindeki görüşmede biri varken üstte çıkar, dokun ve katıl.'],
      ['🔁','Ara’ya basınca aynı görüşme','Arkadaşın hâlâ görüşmedeyse yeni arama açılmaz, doğrudan ona katılırsın.']]},
    {v:'2026.12.09.03',d:'9 Aralık 2026',t:'Arkadaşların Steam’ine bak',items:[
      ['🎮','Steam profilin arkadaşlarına açık','Bir arkadaşının fotoğrafına dokun → “Steam profili ve başarımlar”: seviyesi, rozetleri, oyunları ve her oyundaki başarımları.'],
      ['🔒','İstersen kapat','Ayarlar › Steam › “Arkadaşlarım görsün” anahtarı. Sadece arkadaşların görür.'],
      ['✨','Arka plana tıklama sadeleşti','Havai fişek gibi halkalar ve kıvılcımlar yok; dokunduğun yerde kısa, yumuşak bir ışık ve sahnenin kendi tepkisi.']]},
    {v:'2026.12.09.02',d:'9 Aralık 2026',t:'Steam yeniden çalışıyor',items:[
      ['🎮','Steam’e ulaşılamadı hatası düzeldi','Profilin, seviyen, rozetlerin ve oyun sayın yine görünüyor; aracı servisler kapanınca yedek yoldan okunuyor.'],
      ['🏆','Başarımlar','Steam başarım sayfasını değiştirdi; uygulama yeni sayfayı okuyor, açtığın başarımlar tarihleriyle görünüyor.']]},
    {v:'2026.12.09.01',d:'9 Aralık 2026',t:'Düzeltmeler',items:[
      ['👋','Arkadaş ekleme bağlantısı','Birinin “beni ekle” bağlantısını açınca Ekle kartı artık görünüyor (dar kenar şeridinde gizli kalıyordu); kenar şeridi kart kapanana kadar açık durur.'],
      ['📰','Yenilikler','Son sürümlerin maddeleri bozuk görünüyordu, düzeldi; maddelerin açıklamaları da artık görünüyor.']]},
    {v:'2026.12.08z',d:'8 Aralık 2026',t:'Ada her zaman görüşmeye götürür',items:[
      ['📞','Dokun, dön','Adaya (kişinin adına, süreye ya da fotoğrafa) dokunmak da görüşmeye götürür; bir şey araya girerse görüşme ekranı baştan çizilir, eski ekranda kalmaz.'],
      ['🏝️','Hep üstte','Ada artık her şeyin üstünde durur, hiçbir pencere onu örtmez.']
    ]},
    {v:'2026.12.08y',d:'8 Aralık 2026',t:'Windows uygulaması güncel kalır',items:[
      ['🪟','Kendini günceller','Toplantı.exe tepsiye gizlenince ya da küçülünce artık uygulamaya bunu söylüyor: arkadayken yeni sürüm gelirse sessizce yenilenir, geri açınca eski ekran kalmaz (ada düzeltmesi gibi güncellemeler hemen gelir).'],
      ['↗️','Tekrar açınca','Toplantı.exe zaten açıkken tekrar açınca pencere öne gelir ve görüşmede değilsen en yeni sürüme geçer.']
    ]},
    {v:'2026.12.08x',d:'8 Aralık 2026',t:'Ada her zaman görüşmeyi gösterir',items:[
      'Dar ekranda görüşmenin sohbeti bütün ekranı kaplarken adaya dokunmak artık sohbeti kapatıp görüşmeyi gösteriyor.'
    ]},
    {v:'2026.12.08w',d:'8 Aralık 2026',t:'Material + Ray',items:[
      ['▥','Ray artık Material ile birlikte','Sohbet listesi solda dar bir şerit; üstüne gelince açılır, sohbet hep geniş. Her stilde çalışır.'],
      ['↔️','Kapatmak istersen','Sol üstteki ▥ düğmesiyle Ray modunu kapat ya da aç — seçimin hatırlanır.']]},
    {v:'2026.12.08v',d:'8 Aralık 2026',t:'Arama düzeltmeleri',items:[
      ['📵','Kapatınca kapanır','Arama bağlanırken kapatırsan görüşme artık arkadan yine de başlamıyor.'],
      ['↩️','Geri dönebilirsin','Görüşmede başkaları kalıyorsa çıktıktan sonra “Yeniden katıl” / “Görüşmeye dön” var.'],
      ['📞','Yeni oda yok','Görüşmedeyken aynı kişiyi ya da grubu yeniden ararsan yeni arama açılmaz, görüşmeye dönersin; az önce çıktığın ve hâlâ süren görüşmeye geri girersin.'],
      ['💬','Yeni sohbet yok','Bildirimden katıldığın aramadan sonra “Sohbete devam et” o kişinin özel sohbetini açar, yeni sohbet oluşturmaz.']]},
    {v:'2026.12.08u',d:'8 Aralık 2026',t:'Adaya dokun → görüşme',items:[
      ['📞','Her zaman görüşmeye','Üstteki görüşme adasına (ya da süresine) dokununca her zaman anında görüşmeye dönersin — görüşmedeyken ana ekrana adres değişmeden geçtiysen de.']]},
    {v:'2026.12.08t',d:'8 Aralık 2026',t:'Bambaşka arayüzler',items:[
      ['🧭','Yeni düzenler','Akış (balonsuz satırlar), Ray (dar simge şeridi), Yüzen (ayrı yüzen paneller), Odak (ortada sütun, liste sağda) — Ayarlar › Kişiselleştir › Stiller.'],
      ['🧹','Sadeleşti','Birbirine çok benzeyen Cesur, Kâğıt, Neon ve Metro kaldırıldı.']]},
    {v:'2026.12.08s',d:'8 Aralık 2026',t:'Taslak, favori emoji, düzeltmeler',items:[
      ['📝','Taslak','Yazıp sohbetten çıkarsan yazdığın kaybolmaz; listede “Taslak:” diye görünür.'],
      ['💖','Favori emojiler','Emoji panelinde bir emojiye sağ tıkla ya da basılı tut — en üstte hep elinin altında.'],
      ['📞','Arama çıkınca biter','Görüşmeden ayrılınca arama biter; açık kalsın istersen ⋯ Diğer › Açık oda.'],
      ['💬','Kendiliğinden sohbet yok','Görüşmeler artık sohbet listesine eklenmiyor — sohbeti sadece sen açarsın.'],
      ['🏝️','Adaya dokun','Görüşme sürerken adanın herhangi bir yerine dokununca görüşmeye dönersin.'],
      ['🎙️','Mikrofon testi','Test sürerken görüşmedekiler seni duymaz.'],
      ['🖱️','Uzaktan kontrol','“İzin ver”e basınca kontrol gerçekten başlıyor (tıklama yutuluyordu).']]},
    {v:'2026.12.08r',d:'8 Aralık 2026',t:'Arayüz stilleri',items:[
      ['🎨','Uygulamanın görünümünü sen seç: Ayarlar › Kişiselleştir › Stiller › Arayüz stili. 12 stil var — Material, Klasik, Cam, Akıcı, Yumuşak gölge, Cesur, Piksel, Kâğıt, Neon, Pastel, Terminal, Metro.'],
      ['👀','Her stilin küçük canlı önizlemesi var; dokununca hemen uygulanır. Renk teması, gece/gündüz ve vurgu rengin her stilde çalışır.']]},
    {v:'2026.12.08q',d:'8 Aralık 2026',t:'Silinen mesaj iz bırakmaz',items:[
      ['🗑️','Herkesten silinen mesaj artık “Bu mesaj silindi” diye kalmıyor — tamamen kayboluyor.']]},
    {v:'2026.12.08p',d:'8 Aralık 2026',t:'Özel yanıtla',items:[
      ['💬','Gruptaki bir mesaja yazanla özel sohbette yanıt ver: mesaja basılı tut / sağ tık › Özel yanıtla. Alıntıya dokununca gruptaki mesaja gider.']]},
    {v:'2026.12.08o',d:'8 Aralık 2026',t:'Görüldü düzeltmeleri',items:[
      ['✓✓','Grupta biri gördüyse iki tikin biri mavi olur, herkes görünce ikisi de.'],
      ['👍','Mesaja tepki verince “Görüldü” artık kaybolmuyor.'],
      ['😀','Tek başına gönderilen büyük emojinin etrafındaki balon/boşluk kalktı.']]},
    {v:'2026.12.08n',d:'8 Aralık 2026',t:'Toz olup uçan mesajlar',items:[
      ['💨','Herkesten sil: mesaj tozlara ayrılıp uçarak kaybolur.'],
      ['📱','Telefonda basılı tutma menüsü artık ekrandan taşmıyor — altta açılır, kendi içinde kayar.'],
      ['✕','Basılı tutunca çıkan parlayan top ve halkalar kaldırıldı.']]},
    {v:'2026.12.08m',d:'8 Aralık 2026',t:'Grup kapatma, hızlı sohbet, GIF',items:[
      ['🔒','Yönetici istediği grubu kapatabilir: kapalı grupta kimse yazamaz, mesajlar okunur. Grup bilgisi › Grubu kapat / aç.'],
      ['⚡','Sohbet açılırken sadece son 50 mesaj çizilir; yukarı kaydırdıkça eskiler gelir (WhatsApp gibi).'],
      ['⇲','Yanda yer yoksa widget’lar artık yazıların üstüne binmez, ana ekranın altına dizilir.'],
      ['🎞️','GIF aramasında alakalı sonuçlar önce gelir; aktarıcıya GIPHY anahtarı eklenirse herkes GIPHY ile arar.']]},
    {v:'2026.12.08l',d:'8 Aralık 2026',t:'Düzen ve temizlik',items:[
      ['⇲','Widget’lar artık üst üste binmiyor; Widget ekle › “Widget’ları hizala” ile tek dokunuşta düzenlenir.'],
      ['⛔','Grup bilgisinde yönetici üyeyi atabilir (iki dokunuş), atılanı geri alabilir.'],
      ['⋯','Sohbet menüsü sadeleşti; diğerleri + menüsünde. Yazı biçimlendirme seçenekleri + menüsünden kalktı.'],
      ['📣','Şikayet ve öneri grubu kapatıldı.']]},
    {v:'2026.12.08k',d:'8 Aralık 2026',t:'Sabitle, Steam, sohbeti gönder',items:[
      ['📌','Sohbetleri sabitle, favorile, listelere ayır — sağ tık ya da basılı tut.'],
      ['📜','Sohbeti gönder: bir sohbetin geçmişini başka bir sohbete kart olarak yolla. Gruba eklenen arkadaş eskileri de okuyabilir.'],
      ['🎮','Steam hesabını bağla: seviye, rozetler, en çok oynadıkların, başarımlar.'],
      ['✕','Açılış animasyonu kaldırıldı — uygulama hemen açılıyor.']]},
    {v:'2026.12.08j',d:'8 Aralık 2026',t:'Yeni görünüm: Material',items:[
      ['🎨','Uygulama Material 3 tasarımına geçti: sade düğmeler, net sekmeler, dokununca dalga.'],
      ['↩️','Eski görünümü mü sevdin? Ayarlar › Kişiselleştir › Stiller › Tasarım dili › Klasik.']]},
    {v:'2026.12.08i',d:'8 Aralık 2026',t:'Yıl özeti, konular, etiketler',items:[
      ['🔍','Arama sol üstte: sohbetleri, kişileri ve eski mesajları tek yerden bul.'],
      ['⏱️','Ana ekranda bugün, bu hafta ve bu yıl uygulamada geçen süren.'],
      ['🎁','Yıl özetin: en aktif günün, mesajların, yılın konuları.'],
      ['🧭','Sohbet başlığının altında şu an konuşulan konu yazar.'],
      ['🏷','Arkadaşlarını etiketle (Okul, İş, Aile…) ve etikete göre süz.'],
      ['📖','Rehber büyüdü; tanıtım turu artık her şeyi gösteriyor.']]},
    {v:'2026.12.08h',d:'8 Aralık 2026',t:'Şikayetlerde düzen',items:[
      ['⛔','Yönetici, şikayetler grubunu rahatsız eden birini gruptan çıkarabilir.']]},
    {v:'2026.12.08g',d:'8 Aralık 2026',t:'Şikayetler geri döndü',items:[
      ['📣','“Şikayetler ve öneriler” grubu yeniden açıldı — bozuk bir şey ya da fikrin varsa yaz.'],
      ['🙋','Yönetici bir şikayeti üstlenince altında “Yönetici aldı” yazar; çözülünce listeden kalkar.'],
      ['🤖','“Claude\'a yaz” grubu kapatıldı.']]},
    {v:'2026.12.08f',d:'8 Aralık 2026',t:'Claude grubu yenilendi',items:[
      ['✅','Başkalarının Claude\'a yazdıkları artık yönetici onaylayınca yapılıyor; onay bekleyen istek balonda görünür.'],
      ['✻','Claude çalışırken ne yaptığını Claude Code\'daki gibi canlı görürsün: adımlar, yapılacaklar, değiştirdiği dosyalar.'],
      ['👀','Claude mesajı okurken ya da çalışırken artık yanlışlıkla “hazır” yazmıyor.'],
      ['❓','Claude bir isteği anlamazsa net bir soru sorar; yanıtlayınca kaldığı yerden devam eder.']]},
    {v:'2026.12.08e',d:'8 Aralık 2026',t:'Şikayetler grubu kapandı',items:[
      ['📣','“Şikayetler ve öneriler” grubu kapatıldı; artık listende görünmüyor.']]},
    {v:'2026.12.08d',d:'8 Aralık 2026',t:'Claude ekibi',items:[
      ['📋','Claude’a yaz grubuna bir seferde çok iş yazabilirsin: her satır ayrı bir iş olur. Claude’lar işleri kendi aralarında paylaşır (“Ben şunları yaparım”), boşalan öbürünün sırasından alır.'],
      ['✻','Sohbet artık Claude Code gibi: kim ne üzerinde çalışıyor, şu an hangi dosyaya bakıyor, hangi iş bitti — yazma kutusunun üstünde canlı görünür.'],
      ['⏹','Durdur, duraklat, tek işi iptal et ya da yapılamayanı tekrar dene — düğmeler görev listesinde.']]},
    {v:'2026.12.08c',d:'8 Aralık 2026',t:'Discord tarzı yüzler',items:[
      ['🟢','Kamerası kapalı olanlar artık profil fotoğrafıyla, fotoğrafın bulanık renkli zemininde görünüyor; konuşan kişinin çevresinde net yeşil halka yanıyor.'],
      ['🙂','Eski çizgi karakter isteyene kaldı: Ayarlar › Görüntü › Konuşan avatar.'],
    ]},
    {v:'2026.12.08b',d:'8 Aralık 2026',t:'Claude’a yaz',items:[
      ['📊','“Claude’a yaz” grubunun bilgi sayfasında artık kimin kaç sorun ve öneri yazdığı görünüyor.'],
      ['🤖','Yeni grup “Claude’a yaz”:buraya yazılan her sorun ve öneri bilgisayardaki Claude’a gider. Claude düzeltir, dener, yayınlar ve sonucu buraya yazar.'],
      ['🐞','Yazmadan önce 🐞 Sorun ya da 💡 Öneri seç. Selam, sohbet, GIF gönderilmez — grup sadece bunun için.'],
      ['👥','Grubu sadece yönetici ve onun eklediği kişiler görür. Eklemek için grup bilgisi › Kişi ekle.']]},
    {v:'2026.12.08a',d:'8 Aralık 2026',t:'Tanıtım filmi',items:[
      ['🎬','Toplantı’yı 78 saniyede anlatan bir tanıtım filmi: görüşme, ses, sohbet, oyunlar, birlikte izleme, altyazı, çizim, kişiselleştirme — müziğiyle.'],
      ['▶️','Ana ekranda “Tanıtımı izle”ye dokun. Bölümlere atla, sar, sesi kapat ya da tam ekran izle.']]},
    {v:'2026.12.07n',d:'7 Aralık 2026',t:'Widget’lar, yedekleme, yeni kurulum, görüşme türleri',items:[
      ['🧩','Widget’lar: ana ekranda “Widget ekle” → saat, takvim, not, yaklaşan toplantılar, hava durumu, Mayın Tarlası. Tutup istediğin yere sürükle, yeri hatırlanır.'],
      ['🗄️','Ayarlar → Yedekleme: mesajlarını tek dosyaya indir, istediğin zaman geri yükle (birleştirir, hiçbir şey silmez).'],
      ['📞','İki kişilik aramalar biri kapatınca biter; toplantılar açık oda olarak devam eder. ⋯ Diğer’den değiştirilebilir.'],
      ['🎙️','Sesli mesajı göndermeden dinle: ■ ile durdur, ▶ ile dinle, beğenirsen gönder. Göndermeden önce eke dokun → büyük önizleme.'],
      ['🙈','Spoiler ve +18 artık ayrı düğmeler. Bildirimler üstte çıkıyor. Boş yere sağ tık = hızlı menü. Son toplantılar satırına tıkla → sohbet açılır.'],
      ['☀️','Sol altta parlaklık düğmesi; Kişiselleştir sekmelere ayrıldı; retro sahnenin güneşi panellerin altındaki boş alana kayar.'],
      ['✨','Yeni kurulum ekranı (hoş geldin, stil seçimi, konfetili bitiş), daha çok animasyon, çözülen şikayetler gruptan kendiliğinden kalkar.'],
      ['↪️','Mesaj iletme: mesaja sağ tık (telefonda basılı tut) → İlet, ya da birkaçını seç → İlet. En çok 5 sohbete birden; fotoğraf ve dosyalar da gider.'],
      ['🟢','WhatsApp sohbetini aktar: WhatsApp’ta sohbeti dışa aktar (medyasız) → Ayarlar → Yedekleme → Dosya seç. Arşivde ara, altından WhatsApp grubuna hızlıca yaz.'],
      ['🔔','Üstteki bildirimler artık altındaki düğmelere tıklamayı engellemiyor. Oynadığın oyun sol üstte adının altında da görünüyor. Takımyıldız ağında fare yine sahneyi oynatıyor.']]},
    {v:'2026.12.07m',d:'7 Aralık 2026',t:'6 farklı açılış',items:[
      ['🎬','Açılış animasyonunu seçebilirsin: Işık çizgileri, Dört köşeden, Çiçek açar, Işık perdesi, Yıldız tozu, Kalemle çizim. Her açılışta rastgele biri gelir; istersen birini sabitle ya da Kapalı yap.'],
      ['👆','Ayarlar › Kişiselleştir › Açılış: birine dokun, seçilir ve hemen gösterilir.']]},
    {v:'2026.12.07l',d:'7 Aralık 2026',t:'Açılış ve düzeltmeler',items:[
      ['✦','Açılıştaki logo artık birebir bizim Origo logomuz. Dört ışık çizgisi iki yandan süzülüp logoyu çiziyor; yazı ve arka plan en son geliyor.'],
      ['🧭','Alçak ekranlı bilgisayarlarda ilk açılış penceresindeki İleri/Geri düğmeleri artık hep görünüyor.'],
      ['📱','Telefonda görüşmede sohbet paneli açıkken alttaki düğmeler arkada kalıp yanlışlıkla basılmıyor.']]},
    {v:'2026.12.07k',d:'7 Aralık 2026',t:'Mayın Tarlası, cevapsız aramaya not, konuşan avatar',items:[
      ['💣','Mayın Tarlası geldi: sohbette 🎮 Oyunlar → Tek kişilik. Klasik kurallar — ilk tık hep güvenli, sağ tık bayrak/?, sayıya tıkla etrafını aç, rekor süren kaydedilir. Telefonda basılı tut = bayrak.'],
      ['📞','Aradığın kişi açmazsa ekranda “Not bırak” çıkar: 🎙️ sesli ya da 📹 görüntülü kısa not kaydet, sohbetine düşsün.'],
      ['📝','Sesli mesajlar yazıya dökülür: konuşurken metin hazırlanır, mesajın altında okunur (dokun → tamamı). Ayarlar → Altyazı’dan kapatılabilir.'],
      ['🙂','Kamera kapalıyken kutucuğunda konuşan bir avatar var: sen konuştukça ağzı oynar, göz kırpar. Ayarlar → Görüntü’den kapatılabilir.']]},
    {v:'2026.12.07j',d:'7 Aralık 2026',t:'Yeni açılış',items:[
      ['✦','Uygulama açılırken ince ışık çizgileri iki yandan gelip Origo logosunu çiziyor; renk mordan turkuaz ve bakıra dönüyor.'],
      ['👆','Beklemek istemezsen ekrana dokun ya da bir tuşa bas, hemen geçer.']]},
    {v:'2026.12.07i',d:'7 Aralık 2026',t:'Daha akıcı animasyonlar',items:[
      ['💬','Yeni mesajlar yumuşakça kayarak gelir; geçmiş yüklenince eski mesajlar artık toplu zıplamaz.'],
      ['❤️','Tepki eklenince zıplar, tik (gönderildi → görüldü) değişince küçük bir sıçrama yapar.'],
      ['🪟','Pencereler ve menüler kapanırken bir anda kaybolmaz, yavaşça söner; menüler bastığın düğmeden açılır.'],
      ['✍️','“Yazıyor…” balonu titremez; yanıt/düzenleme çubuğu ve Gönder düğmesi yumuşak girer.']]},
    {v:'2026.12.07h',d:'7 Aralık 2026',t:'Şikayetler grubu, görüldü bilgisi, grup ayarları',items:[
      ['📣','Yeni “Şikayetler ve öneriler” grubu herkesin listesinde en üstte: bir hata ya da fikir varsa yaz, ekran görüntüsü ekle — okunup düzeltilecek.'],
      ['✔️','WhatsApp gibi görüldü: gri çift tik ulaştı, mavi çift tik okundu. Tike dokun → kim ne zaman okudu. Gruplarda okuyanların fotoğrafı mesajın altında.'],
      ['👥','Grup bilgisi: başlıkta grubun adına dokun — fotoğraf, ad, açıklama, medya, sessize alma, katılımcılar, sohbeti temizle, gruptan çık.'],
      ['🖼️','Medya geçmişi: başlıktaki 🖼️ düğmesi ve profil kartındaki “Medya geçmişi” — tüm fotoğraflar, bağlantılar, dosyalar tek yerde.'],
      ['📞','Arama yaparken karşı taraf açana kadar bekleme sesi çalar.'],
      ['✨','Stüdyo ses yeniden ayarlandı: yapay/robotik tını gitti — daha doğal, yumuşak ve net.'],
      ['📖','Ayarlar → Rehber: her özelliğin ne işe yaradığı ve nasıl kullanıldığı, aranabilir.'],
      ['👆','Basılı tutma efekti her yerde (sohbetin boş alanı dahil): basılı tut, enerji toplansın, bırak patlasın. Yazıların üstünde çalışmaz — yazılara tıklamak bozulmaz.'],
      ['🎨','Kişiselleştir: her ayarın önizlemesi ve nasıl kullanılacağı. Telefonda ilk açılıştaki arka plan adımı düzeldi.'],
      ['🫧','Mikrofon sesine göre nefes alan arayüz, yazıyor balonunda kişinin fotoğrafı, sol üstte adına dokununca profil ayarları, bulanık yazılar düzeldi.']]},
    {v:'2026.12.07g',d:'7 Aralık 2026',t:'GIF arama düzeldi',items:[
      ['🔎','GIF ara yine çalışıyor (anahtarsız): yazdıkça sonuçlar gelir, Türkçe de olur — “kedi”, “gülme”, “dans”…'],
      ['⏱️','Arama artık asla “Yükleniyor…”da takılı kalmaz; bulunamazsa hemen söyler.']]},
    {v:'2026.12.07f',d:'7 Aralık 2026',t:'Kendi stilin',items:[
      ['🎨','Kişiselleştir yenilendi: üstte canlı önizleme ve 8 hazır stil (Modern, Uzay, Yumuşak, Keskin, Zarif, Neon, Kodcu, Sakin) — tek dokunuşla hepsi değişir.'],
      ['🔤','12 yazı tipi: Inter, Geist, Manrope, Outfit, Poppins, Nunito, Quicksand, Space Grotesk, Lora, Playfair, JetBrains Mono ya da sistem yazısı.'],
      ['🔘','Köşeler (keskin → yuvarlak), düğme stili (dolu, yumuşak, çizgili, gradyan, cam, kabarık) ve mesaj balonunun stili ayrı ayrı seçilir.'],
      ['👓','Hareketli arka planda yazılar buzlu bir zeminin üstünde; “Yazı zemini” ile ayarlanır. Galaksi yazıların altında kalmasın diye sağa kaydı.'],
      ['🖱','İmleç takibi kapalı geliyor; boş bir yere tıklayınca sahne tepki verir.'],
      ['🗑️','Silinen sohbetler artık geri gelmiyor: silinen gruba mesaj gelince liste onu kendiliğinden geri ekliyordu (asıl hata buydu).']]},
    {v:'2026.12.07e',d:'7 Aralık 2026',t:'Dokun, oynasın',items:[
      ['👆','Arka plana dokununca sahne tepki veriyor: galaksi hızlanıp döner, ışık hızında atılırsın, ağa yeni yıldızlar eklenir, sakura yaprakları savrulur, yağmurda şimşek çakar.'],
      ['🔢','Canlı sahneler en iyiden sıralı; daha azı “Daha fazla göster”de. Yoğunluk ve bulanıklık her arka planda ayarlanıyor (kar, kabarcık dahil).'],
      ['👓','Arka plan biraz bulanık ve hafif perdeli: üstündeki yazılar rahat okunuyor.'],
      ['📎','Telefonda ataç düğmesi menüyü açar açmaz kapatıyordu — düzeldi.'],
      ['🗑️','Bilgisayarda sildiğin grup telefonda geri gelmiyor: liste artık bulutla canlı eşitleniyor.']]},
    {v:'2026.12.07d',d:'7 Aralık 2026',t:'Canlı arka planlar',items:[
      ['🌌','12 yeni hareketli arka plan: Galaksi, Işık hızı, Ateş böcekleri, Takımyıldız ağı, Akışkan renk, İpek dalgalar, Rüzgâr akımı, Bokeh, Sakura, Yağmur, Retro ufuk, Matrix.'],
      ['🖱','Çoğu fareni izler: böcekler yaklaşır, yapraklar savrulur, ağ imlece bağlanır. Ayarlar › Kişiselleştir’den kapatabilirsin.'],
      ['🎚','Arka planın hızı, yoğunluğu ve belirginliği ayarlanır; 🎲 Şansıma rastgele tema + arka plan seçer; yazı boyutu da seçilebiliyor.']]},
    {v:'2026.12.07c',d:'7 Aralık 2026',t:'Planla, seç, oyna',items:[
      ['🧹','Menüler toparlandı: + menüsü düzgün açılıyor, emoji ve GIF panelleri yana kaydırmadan sığıyor, açık temada menüler okunuyor.'],
      ['📅','Plan / etkinlik: sohbette “Katılıyorum · Belki · Gelemem” kartı, 10 dakika önce hatırlatma; ana ekranda yaklaşan toplantılar.'],
      ['☑️','Birden çok mesajı seç: basılı tut › Seç — hepsini birden yanıtla, kopyala, yıldızla ya da sil.'],
      ['🖼️','⋯ › Medya, bağlantılar, dosyalar: sohbette paylaşılan her şey tek yerde.'],
      ['▶️','YouTube / video bağlantısı sohbetin içinde oynar; liste yenilense de durmaz.'],
      ['🖥️','Görüşmede “Düzen”: ekran paylaşımında kişiler yanda, altta, gizli ya da ızgara — kenarı sürükleyerek boyutla.'],
      ['📝','Toplantı notları: konuşulanları yazar, “Şu ana kadar” özeti çıkarır, bitince sohbete bırakır.'],
      ['✨','Emoji karıştır: iki emojiyi birleştiren çıkartmalar (emoji paneli › ✨).'],
      ['🔥','Yeni oyunlar: Kibrit ve Kutu Kapmaca.'],
      ['🎂','Profilinde adının rengi ve doğum günün; aynı odada iki cihaz varsa yankı uyarısı.']]},
    {v:'2026.12.07',d:'7 Aralık 2026',t:'Kendi Toplantı\'n',items:[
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
    {v:'2026.12.06',d:'6 Aralık 2026',t:'Sohbet büyüdü',items:[
      ['😀','Twemoji: her cihazda aynı emojiler.'],['⚔️','Mesaj Savaşı modu.'],['🙈','Spoiler ve +18 bulanıklaştırma.'],['🎙️','Sesli mesaj, anket, düzenleme, sabitleme, yıldız.']]}
  ];
  const $=(s,r=document)=>r.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const seen=()=>{try{return JSON.parse(localStorage.getItem('toplanti:news'))||''}catch{return''}},mark=()=>{try{localStorage.setItem('toplanti:news',JSON.stringify(LOG[0].v))}catch{}};
  function open(all){if($('.nws'))return;const old=seen();mark();
    const bg=document.createElement('div');bg.className='nws sh-bg';bg.setAttribute('role','dialog');bg.setAttribute('aria-modal','true');bg.setAttribute('aria-label','Yenilikler');
    /* son bakıştan beri çıkan BÜTÜN sürümler (eskiden sadece en yenisi görünürdü: arada bir gün girmeyen kaçırıyordu); en çok 6 */
    const oi=LOG.findIndex(e=>e.v===old||e.v<old),L=all?LOG:LOG.slice(0,Math.max(1,Math.min(6,oi<0?1:oi)));
    /* bütün sürümler (129 bölüm, 2200 öğe) bir kerede çizilince yavaş telefonda pencere yarım saniye geç geliyordu → ilk 8'i hemen, gerisi kaydırdıkça 8'er 8'er */
    const bol=(e,j)=>`<section class="nws-s"><header><b>${esc(e.t)}</b><small>${esc(e.d)}</small></header><ul>${e.items.map((x,i)=>{const[ic,t,d]=typeof x==='string'?['•',x]:x;return`<li style="--i:${j?0:i}"><span class="nws-i">${ic}</span><span>${d?`<b>${esc(t)}</b> ${esc(d)}`:esc(t)}</span></li>`}).join('')}</ul></section>`;let n=8;
    bg.innerHTML=`<div class="nws-c"><button class="sd-x nws-x" aria-label="Kapat">✕</button><div class="nws-hd"><span class="nws-tag">Sürüm ${esc(LOG[0].v)}</span><h2>Yenilikler</h2></div>
      <div class="nws-b">${L.slice(0,n).map(bol).join('')}
      ${all?'':'<button class="lnk nws-all" data-nws="all">Önceki sürümler</button>'}</div>
      <div class="nws-f"><button class="btn pri" data-nws="ok">Harika</button></div></div>`;
    document.body.append(bg);
    if(L.length>n){const B=$('.nws-b',bg);B.addEventListener('scroll',()=>{if(n<L.length&&B.scrollHeight-B.scrollTop-B.clientHeight<1400)B.insertAdjacentHTML('beforeend',L.slice(n,n+=8).map(e=>bol(e,1)).join(''))},{passive:true})}
    const close=()=>{removeEventListener('keydown',key);bg.classList.add('out');setTimeout(()=>bg.remove(),matchMedia('(prefers-reduced-motion: reduce)').matches?0:220)},key=e=>{if(e.key==='Escape')close()};addEventListener('keydown',key);
    bg.addEventListener('click',e=>{if(e.target===bg||e.target.closest('.nws-x,[data-nws=ok]')){close();return}if(e.target.closest('[data-nws=all]')){bg.remove();removeEventListener('keydown',key);open(true)}});
    setTimeout(()=>$('[data-nws=ok]',bg)?.focus(),60)}
  /* kendiliğinden: kurulum gösterilmişse (eski kullanıcı) ve bu sürüm görülmediyse; görüşmede/kurulumda bekler */
  function auto(){const s=seen();if(s>=LOG[0].v)return;/* daha yeni sürümü başka cihazda görmüş (eşitlenir) → eski sayfa açıkken yeniden gösterme */let onb=0;try{onb=JSON.parse(localStorage.getItem('toplanti:onb'))}catch{}
    if(!onb&&!s){const t=setInterval(()=>{try{if(JSON.parse(localStorage.getItem('toplanti:onb'))){mark();clearInterval(t)}}catch{}},2000);return}/* yepyeni kullanıcı: kurulum bitince görüldü say */
    PEND=true;const tryOpen=()=>{if(window.Intro&&Intro.on||/oda=/.test(location.hash)||typeof C!=='undefined'&&C.in||$('.onb,.sh-bg,.idl,.tt')){setTimeout(tryOpen,1000);return}PEND=false;open(false)};setTimeout(tryOpen,1200)}
  /* açık kalan uygulama (tepside / arka sekmede günlerce): yeni sürüm yayınlanınca, 10 dk'dan uzun arkadaysa ve görüşme / yazılmış metin / kayıt yoksa
     sessizce yenilenir → döndüğünde Yenilikler önünde. Sürüm = news.js'deki ilk v (önbelleksiz okunur). */
  let hidAt=document.hidden?Date.now():0;
  const busy=()=>typeof C!=='undefined'&&(C.in||C.isl)||typeof Rec!=='undefined'&&Rec.on||[...document.querySelectorAll('textarea,input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=search])')].some(e=>e.value&&e.value.trim()&&!e.readOnly&&e.offsetParent!==null);
  async function remote(){try{const x=await(await fetch('news.js?nc='+Date.now(),{cache:'no-store'})).text();return(/v:'([^']+)'/.exec(x)||[])[1]||''}catch{return''}}
  async function check(){if(!document.hidden||!hidAt||Date.now()-hidAt<10*60e3||busy())return;const v=await remote();
    if(v&&v!==LOG[0].v&&document.hidden&&!busy())location.reload()}
  document.addEventListener('visibilitychange',()=>{hidAt=document.hidden?Date.now():0;if(document.hidden)setTimeout(check,10*60e3+2e3)});
  setInterval(check,15*60e3);
  document.addEventListener('click',e=>{if(e.target.closest('[data-news]')){e.preventDefault();open(true)}});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',auto);else auto();
  return{open,LOG,get v(){return LOG[0].v},old:OLD,check,remote,get pending(){return PEND}}})();
window.News=News;
