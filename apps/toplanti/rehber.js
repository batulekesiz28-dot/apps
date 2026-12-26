/* Rehber: Ayarlar → Rehber. Uygulamadaki her özelliğin ne işe yaradığı ve nasıl kullanıldığı (aranabilir, açılır kapanır konu listesi). */
(()=>{
const R=[
 ['🚀','Başlarken',[
  ['Toplantı nedir?','Tarayıcıda çalışan sesli/görüntülü görüşme ve sohbet uygulaması. Kurulum gerekmez; istersen “Uygulamayı yükle” ile ana ekrana eklenir.'],
  ['Hesap açmalı mıyım?','Hayır. Toplantılara ve gruplara hesapsız katılabilirsin. Arkadaş eklemek, özel mesaj (DM) ve profil fotoğrafı için Google ile giriş yap.'],
  ['Profil ayarları nerede?','Sol üstte adına dokun → Ayarlar → Hesap açılır. Fotoğrafına dokunursan durumunu (Müsait, Dışarıda, Meşgul, Rahatsız etmeyin) seçersin.'],
  ['İlk açılıştaki kişiselleştirme','Hoş geldin ekranından sonra adını, hazır stilini, rengini, gece/gündüz modunu, arka planı ve parlaklığı seçtirir (adım sayacı üstte, istediğinde Atla). Hepsini sonradan Ayarlar → Kişiselleştir’den değiştirebilirsin.']]],
 ['📞','Görüşmeler',[
  ['Görüşme türleri','İki kişilik aramalar biri kapatınca biter (“Görüşme bitti” ekranı: tekrar ara / sohbete git). Toplantı bağlantıları açık odadır: biri çıksa da devam eder. Görüşmede ⋯ Diğer → “Açık odaya çevir” ya da “Biri çıkınca bitsin” ile değiştirirsin; herkeste değişir.'],
  ['Görüşme başlatma','Ana ekranda “Yeni toplantı”ya bas; çıkan bağlantıyı gönder. Kod ile katılmak için kodu yazman yeter. Telefonda hepsi alttaki Aramalar sekmesinin üstünde: Yeni toplantı, Kodla katıl, Planla, Bağlantı al.'],
  ['Son aramalar (telefon)','Alttaki Aramalar sekmesi: kim aradı, sen kimi aradın, ne zaman. Sağdaki simge aynı kişiyi yeniden arar. Şu an açık bir görüşme varsa “Katıl” çıkar.'],
  ['Arkadaşını arama','Sohbet başlığındaki 📞 (sesli) ya da 📹 (görüntülü) düğmesi. Karşı taraf açana kadar “dııt… dııt” bekleme sesi çalar (en fazla 45 sn); açınca ya da aramayı kapatınca susar.'],
  ['Görüşmeden çıkmadan gezinme','Sol üstteki ← ile ana menüye dön; görüşme sürer. Üstte/altta çıkan “Görüşmeye dön” çubuğuna basınca geri girersin. Görüşmede başka kimse kalmazsa çubuk kendiliğinden kalkar.'],
  ['Mikrofon, kamera, kulaklık','Ctrl+D mikrofon, Ctrl+E kamera, Ctrl+Shift+D kulaklık (kimseyi duymazsın). Konuştukça avatarın ve düğmeler sesinle nefes alır — mikrofonun çalıştığını buradan görürsün.'],
  ['Sesimi düzelt','Görüşme çubuğunda ya da Ayarlar → Ses’te “Sesimi düzelt”. Cızırtıyı, uğultuyu ve yankıyı temizler, kötü mikrofonu da toparlar.'],
  ['Kamera arka planı','Ayarlar → Görüntü → “Arka plan”: oda bulanık olur ya da yerine resim gelir, “Resim seç” ile kendi resmini koyarsın. Görüşmede ⋯ Diğer → Kamera arka planı. Oda karanlıksa aynı yerde “Loş odayı aydınlat” var. Görüntün bu cihazda işlenir.'],
  ['Gecenin filmi','Bilgisayarda, görüşme çubuğundaki “Film”e bas (sığmıyorsa ⋯ Diğer’de). Arkadaşlarına sorulur; “olsun” diyenler filme girer. Uygulama kahkahaları ve bağırışları kendisi yakalar. Kaçırdığı bir şey olursa yukarıdaki “Anı ekle” son 14 saniyeyi alır. “Filmi bitir” deyince ya da görüşmeden çıkınca film hazırlanır: anlar, en iyisi ağır çekimde, en çok gülen. Son film Ayarlar → Kayıt’ta durur.'],
  ['Ekranının önünde sen','Bilgisayarda ekran paylaşırken üstteki çubukta “Beni göster”e bas. Kameran açıkken odan silinir, sen paylaştığın görüntünün önünde durursun. “Senin ekranın” kutusunda kendini sürükle, köşesinden ya da fare tekerleğiyle büyüt.'],
  ['Zaman kapsülü','Sohbette + → Zaman kapsülü (ya da /kapsul). Mesaj, fotoğraf ya da ses koy, tarihe dokunup gününü ve saatini seç. O güne kadar kimse açamaz, sen de. Günü gelince herkese haber gider.'],
  ['Geçen yıl bugün','Ana ekranda arada bir eski bir an çıkar. ✕ o günlük gizler. Ayarlar → Hesap’tan tamamen kapatabilirsin. WhatsApp arşivi eklediysen oradaki anılar da çıkar.'],
  ['Kapıyı kilitle, sustur, çıkar','Görüşmeyi başlatan Kişiler’den yapar. “Kapıyı kilitle” açıkken girmek isteyen bekler ve sana sorulur. “Sustur” o kişinin mikrofonunu kapatır, isterse yine açar. “Çıkar” görüşmeden atar. Başlatan ayrılırsa yetki sıradaki kişiye geçer.'],
  ['Ekran paylaşma ve birlikte izleme','Paylaş düğmesi: ekranını, bir pencereyi ya da sekmeyi paylaşırsın. “Birlikte izle” ile YouTube vb. videoyu herkes aynı anda izler.'],
  ['Efektler, altyazı, kayıt, ekrana çiz','Efektler: ses efektleri çalar (tuş atanabilir). Altyazı: konuşulanları yazıya döker. Kayıt: görüşmeyi kaydeder. Çiz: paylaşılan ekranın üstüne herkes çizebilir.'],
  ['Her yerden hızlı mesaj (Windows uygulaması)','Ayarlar › Ses › “Hızlı mesaj tuşu”ndan bir tuş seç. Hangi programda olursan ol o tuşa basınca ekranın üstünde küçük bir kutu açılır: adı yaz, boşluk bırak, mesajını yaz, Enter. Kutu kapanır ve kaldığın programa dönersin. Vazgeçmek için Esc. Ekranını paylaşırken karşı taraf kutuyu görmez. Bazı oyunlar gerçek tam ekrandayken simge durumuna küçülebilir; oyunu “kenarlıksız pencere” yaparsan olmaz.'],
  ['El kaldır, fısılda, giriş sesin','Üç kişi ve üstünde çubukta ✋ El kaldır çıkar; kutucuklarda sıra numarası görünür. Kişiler’de bir kişinin 🤫 Fısılda düğmesini basılı tut: seni sadece o duyar. Ayarlar → Ses’te fısıldama tuşu ve görüşmeye girince çalan sesini seçersin.'],
  ['Kim ne kadar konuştu','Bir dakikadan uzun görüşme bitince en çok konuşanı, herkesin konuşma süresini ve en uzun sessizliği görürsün. Sohbete dönüldüyse gelen bildirimdeki Özet’e dokun. Sadece ses yüksekliğine bakılır; hiçbir şey kaydedilmez.'],
  ['Çok doğru altyazı ve Kaçırdıklarım','Bilgisayarda Türkçe altyazı sen konuşurken yazar; ilk açışta bir kez 75 MB iner, sesin internete gitmez. Ayarlar → Altyazı → Çok doğru altyazı’yı açarsan (560 MB, iyi ekran kartı ister) cümle bitince bir kez daha dinleyip yanlışı düzeltir. Özel kelimeler’e isimleri yaz, doğru tanınır. Altyazı açıkken geç katılan arkadaşın Kaçırdıklarım’a dokunup konuşulanların özetini alır.'],
  ['Cevap vermezse not bırak','Arkadaşın 45 sn içinde açmazsa ya da aramayı kapatırsan “Not bırak” ekranı çıkar: 🎙️ sesli (en fazla 2 dk) ya da 📹 görüntülü (en fazla 1 dk) not kaydet, dinle/izle, gönder. Not sohbetinize düşer.'],
  ['Konuşan avatar','Kamera kapalıyken kutucukta çizgi film gibi bir avatar durur; konuştukça ağzı oynar, göz kırpar. Kapatmak için Ayarlar → Görüntü → “Konuşan avatar”.'],
  ['Çubuğu düzenleme','Görüşme çubuğundaki ⋯ “Diğer” menüsünden hangi düğmelerin görüneceğini seç; gizlediklerin bu menüde durur.']]],
 ['💬','Sohbet',[
  ['Okunmayanları özetle','Bir grupta 20 ya da daha çok yeni mesaj birikince sohbetin üstünde “Özetle” çıkar; ne konuşulduğunu üç cümlede yazar. Basmadan hiçbir mesaj gönderilmez, hangi hizmete gideceği düğmenin yanında yazar. Şifreli grupta ve geçici sohbette yoktur.'],
  ['Şifreli grup','Yeni grup penceresinde “Şifre koy” ya da Grup bilgisi → Şifre. Şifreyi bilmeyen mesajları göremez ve yazamaz; şifreyi sen söylersin. Grup adı, fotoğrafı, tepkiler ve aramalar şifrelenmez. Şifre unutulursa eski mesajlar geri gelmez.'],
  ['Geçici sohbet','+ → Geçici (ya da /gecici). Boş bir ekran açılır; kapatınca orada yazılanların hepsi iki tarafta da silinir, eski sohbetin geri gelir. Telefonda en alttayken yukarı çekerek de açıp kapatırsın. Ekran görüntüsünü engellemez.'],
  ['Çizim','+ → Çiz: sohbetin üstüne çiz, renk ve kalınlık seç, gönder. Gelen çizime dokununca yeniden çizilir.'],
  ['Favori videolar','+ → Favoriler. Bağlantı yapıştır ya da dosya seç; sohbetteki videoya basılı tutup da ekleyebilirsin. Dosyalar yalnız bu cihazda durur.'],
  ['Profil açıklaması ve bağlantılar','Profil kartında (fotoğrafına dokun) “＋ Açıklama ekle” ve “Bağlantı ekle”. En çok 5 bağlantı. Profiline bakan herkes görür.'],
  ['Zippo’n','Ayarlar › Kişiselleştir › Zippo: 23 oymalı, 13 fantastik model, 11 yüzey, renk, alev ve yazı. Herkesten sildiğin mesajı bu çakmak yakar; karşı taraf da görür. İstemezsen aynı yerden ya da sohbetteki + menüsünden kapat.'],
  ['Yardımcı ve toplu mesaj','Ana ekranda “Yardımcı” (Ctrl+J): grup kur, engelle, mesaj yaz, ara, plan yap, durumunu, temayı, yazıyı, çakmağını değiştir… “… ve …” ile birkaç iş birden, “onu ara”, “geri al”, “bana göre ayarla”, “kim çevrimiçi?” de olur. İnternete bir şey göndermez, komutları bu cihazda anlar. “Toplu mesaj” seçtiklerine ayrı ayrı yollar.'],
  ['Arka planı izleme','Ana ekranda “İzle” ya da Z tuşu (telefonda Ayarlar › Daha fazla › Arka planı izle): her şey gizlenir. Herhangi bir tuş, “Geri getir” ya da telefonda geri tuşu ile döner.'],
  ['Spoiler ve +18','Yazı alanındaki göz düğmesi (spoiler): mesaj dokununca açılır. Ayrı “18+” düğmesi: mesaj bulanık gider, açmadan önce uyarı çıkar. İkisi aynı anda seçilemez.'],
  ['Sesli mesajı göndermeden dinle','Kaydı ■ ile durdur: dalga çubuğu açılır, ▶ ile dinle, dalgaya dokunarak ileri sar. Beğenmezsen 🗑, beğenirsen Gönder.'],
  ['Eki büyütmek','Göndermeden önce yazı alanının üstündeki resme/videoya dokun: büyük açılır (resmi büyütüp kaydırabilirsin), Esc ile kapanır.'],
  ['Sağ tık menüsü','Sohbetin boş yerine sağ tık = ⋯ sohbet menüsü. Ana ekranda boş yere sağ tık: yeni toplantı, grup, widget ekle, kişiselleştir, ayarlar.'],
  ['Mesaj yedekleme','Ayarlar → Yedekleme: “İndir” ile bu cihazdaki tüm sohbetleri tek dosyaya al; “Dosya seç” ile geri yükle. Mesajlar birleştirilir, hiçbir şey silinmez. Gizli anahtarlar dosyaya yazılmaz.'],
  ['Mesaj iletme','Mesaja sağ tık (telefonda basılı tut) → İlet; ya da Seç ile birkaç mesaj seç → İlet. En çok 5 sohbet seçilir, fotoğraf/dosya her sohbete yeniden yüklenir. Arama ve davet kartları iletilmez.'],
  ['WhatsApp sohbetlerini aktarma','WhatsApp’ta sohbeti aç → ⋮ → Diğer → Sohbeti dışa aktar → “Medya olmadan”. Çıkan .txt’yi Ayarlar → Yedekleme → “WhatsApp sohbetini aktar”la seç. Sohbet bu cihazda arşiv olur: ara, “Sen” ile kendi mesajlarını sağa al. Alttaki “WhatsApp’ta gönder” WhatsApp’ı yazdığınla açar, grubu orada seçersin. Canlı senkron yok: WhatsApp buna izin vermiyor.'],
  ['Mesaj yazma ve gönderme','Enter gönderir, Shift+Enter yeni satır. **kalın**, _eğik_ gibi biçimler çalışır. “/” yazınca komut listesi açılır.'],
  ['Yanıtlama, tepki, düzenleme','Telefonda mesajı sağa çek: yanıtla. Mesaja basılı tut (telefonda) ya da üstüne gel: yanıtla, emoji tepkisi, kopyala, yıldızla, sabitle, düzenle, sil.'],
  ['Fotoğraf, ses kaydı, GIF','Yazma çubuğundaki + menüsü: fotoğraf/dosya, GIF, anket, plan, oyun. Mikrofona basılı tutarak sesli mesaj kaydedersin.'],
  ['Sesli mesaj yazıya dökülür','Sesli mesaj kaydederken konuşman yazıya çevrilir ve mesajın altında görünür; dokununca tamamı açılır. Ayarlar → Altyazı’dan kapatılabilir. (Chrome/Edge’de çalışır.)'],
  ['Mayın Tarlası (tek kişilik)','+ menüsü → Oyun → Tek kişilik. Sol tık aç, sağ tık bayrak (bir daha basınca ?), açık sayıya tıklarsan ya da iki tuşa birden basarsan etrafındaki kareler açılır. İlk tık hep güvenli. Telefonda basılı tut = bayrak ya da 🚩 Bayrak kipi. F2 yeni oyun, oklar + Boşluk/F klavyeyle oynatır. Kolay/Orta/Zor rekorların kaydedilir.'],
  ['Medya geçmişi','Sohbette gönderilen tüm fotoğraflar, bağlantılar ve dosyalar tek yerde: başlıktaki 🖼️ düğmesi, ⋯ menüsündeki “Medya, bağlantılar, dosyalar” ya da kişinin profil kartındaki “Medya geçmişi”.'],
  ['Sohbette arama','Başlıktaki 🔍 ya da Ctrl+F. Bulunan mesajlar arasında ↑ ↓ oklarıyla gezersin.'],
  ['Araç çubuğunu özelleştirme','⋯ → Araç çubuğu: yazma çubuğunda ve başlıkta hangi düğmelerin görüneceğini seç.']]],
 ['✔️','Görüldü bilgisi',[
  ['Tikler ne anlama geliyor?','Tek gri tik: gönderildi. Çift gri tik: karşı tarafa ulaştı (çevrimiçi oldu). Çift mavi tik: okundu.'],
  ['Kim ne zaman okudu?','Kendi mesajındaki tike dokun ya da mesaj menüsünden “Mesaj bilgisi”: okuyanlar ve okunma saatleri, iletilenler ve bekleyenler listelenir.'],
  ['Gruplarda','Her kişinin küçük fotoğrafı okuduğu son mesajın altında durur. DM’de son mesajın altında “Görüldü 14:32” yazar.']]],
 ['👥','Gruplar',[
  ['Grup kurma','Sol menüde Gruplar sekmesi → Yeni grup. Bağlantıyı paylaşan herkes katılabilir.'],
  ['Grup bilgisi ve ayarları','Sohbet başlığında grubun adına dokun: fotoğraf, ad, açıklama, medya, sessize alma, yıldızlı/sabitlenen mesajlar, katılımcılar, sohbeti temizleme, gruptan çıkma.'],
  ['Sessize alma','Grup bilgisi → Sessize al: 8 saat, 1 hafta ya da her zaman. Sessizdeki sohbetten bildirim gelmez; listede 🔕 görünür.'],
  ['Gruptan çıkma','Grup bilgisinin en altındaki “Gruptan çık” (iki kez onaylanır) ya da listede sohbete sağ tık (listeden kaldırır). Hemen ardından “Geri al” ile vazgeçebilirsin.']]],
 ['🎨','Görünüm ve kişiselleştirme',[
  ['Kişiselleştir sekmeleri','Ayarlar → Kişiselleştir: Arka plan, Renk, Mesajlar, Yazı, Arayüz, Şekiller, Zippo, Diğer. Solda canlı önizleme, 🎲 “Şansıma bırak”.'],
  ['Parlaklık','Sol alttaki ☀ düğmesi: kaydırarak hızlıca ayarla. Kişiselleştir → Diğer → Parlaklık’taki kareler de artık parlaklıkla değişir.'],
  ['Mini karakterler','Ana ekranda “Widget ekle” › Mini karakter ya da sohbette ⋯ › Mini karakter. Çatı Katı görünümünde 16 karakterden birini seç. Mesaja bırakınca onunla kayar. İki kişi de aynı şifresiz grupta paylaşımı açınca karakterlerini birbirinin üzerine bırakarak sarılabilir. Hareketler için sağ tıkla veya basılı tut. Uyku süresini düzenleyicide ayarla, uyandırmak için bir kez dokun. Klasik görünüm için Piksel veya Yumuşak seç. İnsan, kedi, köpek, tavşan ya da ayı seç; renklerini, saçını (Dikenli dahil), gözlüğünü, şapkasını, atkısını ayarla ya da “Fotoğraftan oluştur” ile bir fotoğraftaki kişiyi/hayvanı karaktere çevir. Kartların ya da yazma çubuğunun üstünde kendi kendine yaşar: dolaşır, oturup izler, acıkınca yer, yorulunca uzanıp uyur, uyanınca gerinir; keyfi yerindeyken dans eder, zıplar, el sallar; imlecine ve yazdığın yere bakar, kafasının üstünde ! ? ♥ balonları çıkar. Dokun: sev (uyurken üç dokunuş uyandırır) · sürükle: başka yere bırak · sağ tık / basılı tut: durumu, düzenle, kaldır.'],
  ['Widget’lar','Ana ekranda “🧩 Widget ekle”: saat, takvim, not, yaklaşan toplantılar, hava durumu, Mayın Tarlası. Bilgisayarda tutup istediğin yere sürükle — yeri hatırlanır; telefonda sohbet listesinin üstünde kayan sıra. Kaldırmak için ✕.'],
  ['Tema, renk, yazı tipi','Ayarlar → Kişiselleştir. Her bölümün üstünde ne işe yaradığı ve küçük bir önizleme var; seçtiğin anda tüm uygulama değişir.'],
  ['Mesajın bir kısmını kopyalama','Telefonda mesaja basılı tut → Metin seç. Kelimelere dokun ya da uçlardaki tutamağı çek, sonra Kopyala.'],
  ['Biriken kar','Arka plan “Kar” iken yazma kutusunun üstünde kar birikir. Yana doğru süpürürsen savrulur, bir süre sonra yeniden birikir.'],
  ['Canlı arka planlar','Galaksi, yağmur, ışık hızı, bokeh ve daha fazlası. Sahneler arayüzü görür: paneller nerede açıksa galaksi gibi sahneler boş alana kayar. Belirginlik ve bulanıklık ayarlanabilir. Telefonda da hepsi çalışır: Ayarlar › Arka plan. Sohbeti yavaşlatmaz; telefon yorulursa sahne kendini hafifletir.'],
  ['Basılı tutma efekti (bilgisayarda)','Boş bir yere (sohbetin boş alanı dahil) dokun: dalga yayılır. Basılı tutarsan enerji toplanır, bırakınca patlar; arka planda yağmur varsa fırtınaya döner. Yazıların üstünde çalışmaz — böylece yazı seçmek ve linklere tıklamak bozulmaz.'],
  ['Gece/gündüz','Gece, gündüz ya da “dünyayla senkron” (gün doğumu/batımına göre otomatik).']]],
 ['🧩','Kendi arayüzün',[
  ['Nasıl açılır, nasıl çalışır','Ayarlar › Kişiselleştir › Arayüz › “Arayüzünü yap”. Ekranın küçülür; dört sekme var: Hazır (tasarım seç), Düzenle (ekrandaki parçalar), Ekle (widget, fotoğraf, yazı) ve Renkler. Bir parçaya dokun; kenarından ya da köşesinden çekersen boyu, ortasından sürüklersen yeri değişir. Göz düğmesi tam ekranda gösterir, Ctrl+Z geri alır. Bilgisayar ve telefon ayrı ayarlanır.'],
  ['Widget ekleme','Ekle sekmesinde her widget’ın canlı hâli durur: hava, takvim, mesajlar, yapılacaklar, zamanlayıcı, çevrimiçi, not, geri sayım, yaklaşan, saat. Dokununca yerleşir; bilgisayarda sohbet daralır, telefonda listenin üstünde yer açılır. Yazdıkların bu cihazda kalır, paylaştığın tasarıma girmez.'],
  ['Her şeyin boyu','Parçayı seçince mavi tutamaklar çıkar. Kenardaki çizgi yalnız o yönde uzatır, köşedeki yuvarlak içindekileri de büyütür: liste satırları, başlık, mesaj yazısı, yazma çubuğu, yüzler, çubuk düğmeleri, telefonda alt menü. Bilgisayarda dar listeyi kenarından çekince açık liste olur. Aynı boylar Düzenle sayfasında kaydırıcıyla da var.'],
  ['Eklediğin parçanın boyu ve yeri','Seçtiğin parçada Küçük, Orta, Büyük seç; ya da genişlik, yükseklik ve kenar uzaklığını sayıyla yaz. Dokuz noktalı kare ekranın köşesine, kenarına ya da ortasına koyar. Kilitlersen yanlışlıkla kaymaz.'],
  ['Neleri değiştirebilirim?','Zemin, yüzey (cam, dolu, çizgi, saydam), köşe, aralık, gölge, renkler; liste (satır, kart, ızgara ve satır büyüklüğü), arkadaş şeridi, başlık, balonlar, yazı boyutu, yazma çubuğunun boyu ve düğmeleri. 🎲 sana rastgele bir tasarım kurar.'],
  ['Düğmeleri taşıma','Düzenle sekmesinde başlığı, yazma çubuğunu ya da bir kısayol çubuğunu seç, “Düğmeler”i aç, düğmeyi tut ve sürükle: başka bir çubuğa bırak, boş yere bırakırsan yeni çubuk olur, dışarı atarsan kalkar. En çok 3 çubuğun olur.'],
  ['Parçaları birleştirme ve serbest yer','Arkadaşları bir çubuğun ya da listenin içine bırak; iki çubuğu üst üste bırakırsan birleşir. Bilgisayarda liste, başlık, çubuklar ve arkadaşlar ekranın ortasına bırakılınca orada kalır. “Dışa al / İçe al” hangisinin boydan boya uzanacağını seçer.'],
  ['Hazır tasarımdan beğendiğin yeri alma','Hazır sekmesinde tasarıma dokun, üstte çıkan listeden istediğin yeri seç (Liste, Başlık, Mesajlar, Zemin ve renk…): sadece o gelir, gerisi sende kalır. Sonra başka bir tasarımdan başka bir yeri alabilirsin. Tek bir parça için kısa yol: Düzenle’de o parçanın “Hazır görünümler”i.'],
  ['Kaydetme ve paylaşma','Tasarımına ad verip sakla, “Paylaş” ile bağlantısını gönder. Bağlantıyı açan önce ön izlemesini görür, isterse “Kullan”a basar. Eski hâle dönmek için “Klasik”i seç.']]],
 ['📌','Sohbet listesi',[
  ['Sabitle, favori, liste','Bir sohbete sağ tıkla (telefonda basılı tut ya da satırdaki ⌄): 📌 Sabitle (en çok 5, hep en üstte), ⭐ Favorilere ekle, 🗂 bir listeye ekle (İş, Okul… kendin kurarsın). Sadece bu cihazda tutulur.'],
  ['Süzgeçler','Sohbetler sekmesinin üstündeki çipler: Tümü, Okunmamış, Favoriler, Gruplar ve kurduğun listeler. ＋ ile yeni liste.'],
  ['Sohbeti gönder','Sohbette ⋯ → 📜 Sohbeti gönder: son 25/50/100 ya da tüm mesajların dökümü seçtiğin sohbete kart olarak gider. Gruba arkadaş eklerken “Sohbet geçmişini de gönder” işaretliyse yeni gelen eskileri de okur.']]],
 ['🎮','Steam',[
  ['Steam hesabını bağlama','Ayarlar → Steam → “Steam ile giriş yap” (şifre Steam’in kendi sayfasında girilir, buraya sadece kimlik numaran gelir) ya da profil bağlantını yapıştır.'],
  ['Neler görünür?','Profilin, seviyen, rozet ve oyun sayın, en çok oynadığın oyunlar ve saatlerin; her oyunda “Başarımlar” ile kazandıkların ve kalanlar. Steam puan dükkânı ödüllerini dışarı vermiyor.'],
  ['Hiçbir şey görünmüyor','Steam’de Profil → Profili düzenle → Gizlilik ayarları’nda “Profilim” ve “Oyun ayrıntıları”nı Herkese açık yap, sonra Yenile.']]],
 ['👋','Arkadaşlar ve etiketler',[
  ['Arkadaş ekleme','Arkadaşlar sekmesi → arkadaşının e-postasını ya da adını yaz → İstek gönder. Kabul edince listende görünür; tek dokunuşla mesaj, sesli ya da görüntülü arama.'],
  ['Arkadaşlarını etiketle','Arkadaşlar sekmesinde bir kişinin yanındaki 🏷 düğmesine bas: Okul, İş, Aile, Oyun gibi hazır etiketlerden seç ya da kendin yaz. Etiketler sadece senin cihazında durur; arkadaşın görmez.'],
  ['Etikete göre süzme','Arkadaşlar listesinin üstündeki etiket çiplerine dokun: sadece o etiketteki kişiler kalır. “Tümü” ile geri dön.'],
  ['Hareketli profil fotoğrafı','Ayarlar › Hesap’ta fotoğrafına dokun, GIF ya da kısa bir video seç (en çok 4 saniyesi kullanılır; videoda nereden başlayacağını sen seçersin). Arkadaşların profilinde, sohbette ve görüşmede oynadığını görür. Telefon Sade ayarındayken listelerde durur.'],
  ['Durum','Fotoğrafına dokunup Müsait, Dışarıda, Meşgul ya da Rahatsız etmeyin seç. Arkadaşların adının yanında görür.']]],
 ['🧭','Konu ve yıl özeti',[
  ['Konuşulan konu','Sohbet başlığının altındaki renkli küçük yazı, o sohbette şu an ne konuşulduğunu söyler (ör. “Akşam maçı”). Yapay zekâ son mesajlara bakarak bulur; konu değişince yazı da değişir.'],
  ['Konu nasıl bulunur, kapatabilir miyim?','Renkli yazıya dokun: “Yapay zekâ ile” (son birkaç mesaj konu bulmak için yapay zekâya gider), “Sadece bu cihazda” (anahtar kelimelere bakar, hiçbir yere gönderilmez) ya da “Kapalı”.'],
  ['Kullanım süresi','Ana ekranda bugün, bu hafta ve bu yıl uygulamada geçirdiğin süre durur. Sekme açık ve sen başındayken sayılır; sadece bu cihazda tutulur.'],
  ['Yıl özeti (recap)','Ana ekrandaki “özetin hazır” düğmesi: toplam süre, en aktif günün, gönderdiğin mesajlar, en çok yazıştığın sohbetler, yılın konuları ve en çok kullandığın emojiler. İstersen yapay zekâ bu sayılardan sana kısa bir yıl hikâyesi yazar — mesajlarının kendisi gönderilmez.']]],
 ['🛡️','Yönetim',[
  ['Yönetici kim?','Uygulamanın sahibi (@fluxus) en yetkili yöneticidir; adının yanında “Yönetici” rozeti görünür.'],
  ['Gruptan çıkarma','Yönetici herhangi bir grupta mesaja basılı tutup “Gruptan at”ı seçebilir; grup bilgisindeki “Atılanlar”dan geri alır.'],
  ['Uygulamadan çıkarma','Yönetici Ayarlar → Yönetim → Kullanıcıları yönet’ten birini uygulamadan atabilir; o kişinin erişimi kapanır, yeniden istek gönderse de otomatik reddedilir. “Atılanlar”dan geri alınır.']]],
 ['🎮','Eğlence',[
  ['Mini oyunlar','Sohbette “/” → oyun: XOX, taş-kâğıt-makas ve daha fazlası. Mayın Tarlası ana ekranda widget olarak da var.'],
  ['GIF, çıkartma, efekt','Sohbet çubuğundaki GIF düğmesi; görüşmede Efektler ile ses efektleri. Boş bir yere basılı tutunca ekranda dalga ve patlama efekti çıkar.'],
  ['Birlikte izle','Görüşmede “Birlikte izle”: herkes aynı videoyu aynı anda izler; biri durdurunca herkeste durur.']]],
 ['🔒','Gizlilik ve veriler',[
  ['Mesajlarım nerede?','Mesajlar uygulamanın sunucusunda (Cloudflare; geçişten önce Firebase) tutulur, giriş Google hesabınla; görüşmeler kişiden kişiye doğrudan bağlanır. Kullanım süresi, etiketler ve yıl özeti sadece senin cihazında durur.'],
  ['Yedekleme','Ayarlar → Yedekleme: mesajlarını dosya olarak dışa aktar, başka cihazda içe aktar.'],
  ['Yapay zekâya ne gider?','Sadece sen açarsan: konu bulma (son birkaç mesaj), sesli mesajı yazıya dökme ve yıl hikâyesi (sadece sayılar ve konu başlıkları). Konu bulmayı “Sadece bu cihazda” ya da “Kapalı” yapabilirsin.']]],
 ['🔔','Bildirimler',[
  ['Bildirimleri açma','Ayarlar → Bildirimler → İzin ver. Telefonda uygulamayı ana ekrana eklersen bildirimler daha güvenilir gelir.'],
  ['Bildirimden sohbete geçme','Gelen bildirim kartına dokunursan sohbet açılır ve kart kapanır.'],
  ['Dışarıda modu','Bilgisayardan uzaklaşınca (ya da durumunu “Dışarıda” yaparsan) mesajlar telefonuna düşer.']]],
 ['⌨️','Kısayollar',[
  ['Görüşme','Ctrl+D mikrofon · Ctrl+E kamera · Ctrl+Shift+D kulaklık · Esc açık pencereyi kapatır.'],
  ['Sohbet','Ctrl+F sohbette ara · Enter gönder · Shift+Enter yeni satır.']]],
 ['🛟','Sorun giderme',[
  ['Değişiklikler görünmüyor','Sayfayı Ctrl+Shift+R ile yenile (telefonda: uygulamayı kapatıp aç).'],
  ['Mikrofon/kamera çalışmıyor','Tarayıcının adres çubuğundaki kilit simgesinden izin ver. Ayarlar → Ses / Görüntü’de cihazı seç ve test et.'],
  ['Ses kötü ya da yankı var','Kulaklık kullan; Stüdyo sesi aç. Bağlantı zayıfsa Ayarlar → Bağlantı’ya bak.'],
  ['Hâlâ olmuyor','Sayfayı yenile, olmazsa uygulamayı kapatıp aç. Sorun sürerse yöneticiye (@fluxus) özel mesajla ekran görüntüsü gönder.']]]
];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const low=s=>s.toLocaleLowerCase('tr');
function settings(b){
  b.innerHTML=`<div class="rh"><button type="button" class="btn rh-trl" data-trailer><span aria-hidden="true">🎬</span> Tanıtım filmini izle <small>1,5 dk</small></button><button type="button" class="btn sec rh-trl" data-rh="tour"><span aria-hidden="true">🧭</span> Tanıtım turunu başlat <small>1 dk</small></button><p class="hint rh-top">Uygulamadaki her şeyin ne işe yaradığı ve nasıl kullanıldığı. Bir başlığa dokun, o bölüme gidersin.</p>
    <div class="rh-ov">${R.map(([e,t,it],i)=>`<button type="button" class="rh-ot" data-rh="go" data-i="${i}"><span aria-hidden="true">${e}</span><b>${esc(t)}</b><small>${it.length} konu</small></button>`).join('')}</div>
    <input class="in rh-q" type="search" placeholder="Rehberde ara… (ör. görüldü, stüdyo, medya)" aria-label="Rehberde ara">
    ${R.map(([e,t,it],i)=>`<section class="rh-s" data-i="${i}"><h3 class="rh-h"><span aria-hidden="true">${e}</span>${esc(t)}</h3>${it.map(([q,a])=>`<details class="rh-d"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>`).join('')}
    <p class="hint rh-no" hidden>Bu aramayla eşleşen konu yok. Başka bir kelimeyle dene.</p></div>`;
  b.addEventListener('click',e=>{const x=e.target.closest('[data-rh]');if(!x)return;
    if(x.dataset.rh==='tour'){try{localStorage.removeItem('toplanti:tour')}catch{}try{if(typeof shClose==='function')shClose();else document.querySelector('.sh-bg')?.remove()}catch{}document.querySelector('.sb-ib[data-p=home]')?.click();if(typeof TpTour!=='undefined')setTimeout(()=>TpTour.start(),600);return}
    const sec=b.querySelector(`.rh-s[data-i="${x.dataset.i}"]`);if(!sec)return;sec.hidden=false;const d=sec.querySelector('.rh-d');if(d)d.open=true;sec.scrollIntoView({behavior:'smooth',block:'start'})});
  const q=b.querySelector('.rh-q');
  q.addEventListener('input',()=>{const v=low(q.value.trim());let any=0;
    b.querySelectorAll('.rh-s').forEach(s=>{let n=0;const ht=low(s.querySelector('.rh-h').textContent);
      s.querySelectorAll('.rh-d').forEach(d=>{const m=!v||ht.includes(v)||low(d.textContent).includes(v);d.hidden=!m;if(m)n++;d.open=!!v&&m&&!ht.includes(v)});
      s.hidden=!n;any+=n});
    b.querySelector('.rh-no').hidden=!!any});
}
window.Rehber={settings,data:R};
})();
