# Toplantı gerçek akış testleri (Playwright)

Önce repo kökünde: `python3 -m http.server 8811`, sonra bu klasörde:

- `node gorusme.js` — iki gerçek WebRTC kişisi (sinyal Firebase yerine BroadcastChannel): bağlantı, aynı anda kamera/paylaşım (çakışma), mikrofon durumu, açık oda çık-gir, çöken kişi, üç kişi, iki kişilik arama bitişi.
- `node gorusme-zor.js` — aynı anda katılma ×5, hızlı çık-gir ×5, bağlanırken çıkış (hayalet kişi), lobi yolu, başka koda geçiş, atma.
- `node duman.js [tel]` — bütün ayar sekmeleri, ana ekran, katıl formu, goOda, görüşme aç/kapat; sayfa ve konsol hataları.
- `node sohbet.js` — **sahte Firestore** (`fakefs.js`, veri Node'da tek depoda, her sayfa `exposeBinding` ile bağlanır) ile üç kullanıcı: özel sohbet gönder/al, okundu, tepki, yanıt, düzenle, herkesten sil, okunmamış rozeti, yazıyor, arama (çalma → kabul → bağlantı → kapatınca biter, sinyal Firestore'dan), grup mesajı + adı + bildirim, `#ekle=` arkadaşlık isteği → kabul.
- `node perf.js` — boştayken iş yükü (CDP: betik/stil/yerleşim ms/sn, aktif setInterval listesi, DOM değişimi, rAF): ana ekran, 120 mesajlık sohbet, görüşme.
- `node misafir.js` — misafir onayı: istek → ret → yeniden istek → onay → perde kalkar (`?gonay`, yönetici kimliğiyle).
- `node ek110.js [kilit|gecici|medya|plan|bildirim|yardimci] [tel]` — şifreli grup, geçici sohbet, çizim, favori/sosyal video, etkinlik saati, bildirimden yanıt, yardımcı.
- `node sw-bildirim.js` — kök `sw.js` bildirim mantığı (tarayıcısız): mesaj, yanıt, aramayı çalma/susturma.
- `node atis-uzun.js` — Ekrana at: 40 sn'lik klip iki ekranda da 30 sn oynar, 35 MB dosya gider (~45 sn sürer).
- `node yaklasan.js [tel]` — ana ekran / Aramalar “Yaklaşan”: 4 temada okunuyor mu, tarih sırası, satıra dokunma.
- `node tikler.js [tel]` — görüldü tikleri: iki tik ayrı mı, mavisi 14 balon renginde okunuyor mu.
- `node hizli.js` — her yerden hızlı mesaj kutusu (hizli.html + sahte Toplanti.exe köprüsü).
- `node sagtik.js` — sağ tık menüsü farenin yanında mı.
- `node altyazi.js [tel]` — altyazı: seçili mikrofon, kaybolmayan söz, geç katılana özet (sahte tanıma).
- `YZ=<klasör> node altyazi-ses.js` — çok doğru altyazı gerçek ses ve gerçek modelle; klasör yoksa atlanır.
- `node ozet.js [tel]` — kim ne kadar konuştu: süre hesabı, gerçek seste ölçüm, bitiş ekranı ve pencere.
- `node konus.js [tel]` — üç gerçek kişi: el kaldır sırası, fısıltının başkasına tek ses bile sızdırmaması (WebRTC ses enerjisi ölçülür), giriş sesi.
- `node efekt.js` — Efektler: yalnız ses düğmeleri, kendiliğinden tuş yok, eski hazır tuşlar temizleniyor, elle verilen kalıyor, mikrofon sesi geçiyor.
- `node izle.js` — birlikte izle: YouTube reklam beklemesi, beklemeden devam, durdur/sar, müzik (sahte YT oynatıcısı, iki kişi).
- `node calma.js` — aynı kişinin iki cihazı: birinde aç/reddet → öbürü susar, arayan vazgeçer, sonradan açılan sayfa çalmaz; görüşme yanındaki dar sohbette yazma kutusu.
- `node hava.js <klasör> [kar,yagmur] [--light] [--tel] [--hold]` — kar ve yağmur sahnesi: sohbet görüntüsü, kare süresi, konsol hatası.
- `node ada.js [pc|dar|tel]` — görüşmedeyken her ekrandan adaya dokun → görüşme ekranı (55 senaryo).
- `node perf-tel.js [kar,yagmur|yok] [--sade] [--ui=] [--cpu=4]` — telefonda akıcılık (Pixel 7, işlemci 4× yavaş, 120 mesaj): liste, sohbet açma, boşta, kaydırma, yazma, gönderme → kare/sn, en uzun kare, ana iş yükü. Tek başına çalıştır (paralel koşarsan sayı bozulur); sahne başına ~25 sn.
- `node ek129.js [pencere|stil|duzen|tam|ada|tus|klip|bildirim|sonra|eski] [tel] [acik]` — Windows uygulamasının sayfa yarısı (sahte köprü: pencere düğmeleri hiçbir düğmeye binmiyor mu, ada çizimi, tuşlar, bildirim yanıtı) + ileri tarihli/sessiz mesaj (yeni ve eski sunucu).
- `node zamanli.js` — ileri tarihli mesajın sunucu yarısı, gerçek store.js ile (`wrangler dev`, kurulum cfstore.js başında).
- `node ek124.js [zippo|duzen|yerles|zemin|parca|widget|boyut|kose|masam|saat|stil|pp] [tel] [acik]` — Zippo anahtarı, kendi arayüzün (düzenleyici, sürükleme, widget, paylaşım; `boyut` = çekerek boyutlandırma, hazır tasarımdan parça parça alma, tek emojinin saati; `masam` = pencere daralınca sohbet yandaki widget'ların altına girmiyor), hareketli profil fotoğrafı (GIF + video).
- `node kendim.js [tel]` — iki kişilik görüşmede kendi görüntün: altı yuva, savurma, yer çerçevesi, eski serbest yer, pencere boyu.
- `node atis.js [tel]` — Ekrana at: atış sesi, kendi duyduğum, gelenler (iki gerçek WebRTC kişisi, ffmpeg ile deneme klibi).
- `node film.js` — tanıtım filmi oynatıcısı (yatay/dikey dosya, ses, sarma, klavye, son kart, hata ekranı).
- `node ek120.js [bio|kur|ayar|zippo|yardim] [tel] [acik]` — profil açıklaması/bağlantıları (taklit denemesi dahil), 17 adımlı kurulum, balon rengi/aralık, Zippo kodları, Yardımcı'nın 60 cümlesi.
- `node akici.js` — akıcılık parçaları doğru mu: sahne işçide, tema/gizle-geri gel, işçisiz yedek, gönderince liste baştan kurulmuyor, tepki/düzenleme/yeni mesaj doğru satırda.
- `node titreme.js [sahne,…] [tel|pc|hepsi]` — dokunulmayan balonlar titriyor mu (4 sn'de yön değişimi).
- `node onizleme.js [tel] [--png=klasör]` — sosyal medya önizlemesi: taşma, üst üste binme, sürükleyip büyütme, boyun hatırlanması, tam ekran.
- `node inis.js [tel] [--png=dosya]` — mesaj silinince üstündekilerin inişi (dümdüz, sekmesiz, iz bırakmaz).
- `node okur.js [tel] [--png=klasör]` — Reddit/X okuyucu: yorumlar, tam ekran, resim, geri tuşu, siteye atmama, kapalıyken çekerek boyut.
- `node telefon.js [--png=klasör]` — telefon: açık/kapalı arka planlar, dokunma etkisi, adların sığması, sağa çekip yanıtlama.
- `node cizim.js [--png=klasör]` — sohbete çizim: zemin yok, çizen de oynarken görür, iki kişide aynı mesajın üstünde, boşluk, uzak iz, gizle/göster.
- `node acilis.js` — açılış süresi (telefon, işlemci 4× yavaş) ve dosya/işlev başına betik. Tek başına çalıştır.
- `node iz.js acilis|gorusme|sohbet|gonder [tel|pc] [sahne=kar] [sebep] [css=…]` — tarayıcı izi: stil, yerleşim, boyama ve onları tetikleyen satırlar. Tek başına çalıştır.

Ortak kurulum `h.js` (tek kişi, sahte sinyal) ve `two.js` (iki kişi). Firebase'e erişim gerekmez. Yeni Firestore özelliği kullanırsan (`where`, `arrayUnion`…) `fakefs.js`'e de ekle. Çıktıda ✗ olan satır = hata.
- `node silme.js [tel]` — silerken sohbet beklemiyor mu: yanarken yazılan/gelen mesaj, yeniden çizim, başarısız silme, kutuda silinen harfler.
- `node kaydir.js` — çok hızlı kaydırırken kar balondan ayrılmıyor mu.

## Eski telefonlar (ek 133)
Eski Chromium: `https://storage.googleapis.com/chromium-browser-snapshots/Linux_x64/<sıra>/chrome-linux.zip` — 560005=v68, 599034=v71, 652428=v75, 722276=v80, 920005=v95, 1036745=v106. Sürücü (Playwright bunları açamaz): v75 altı `puppeteer-core@1.8.0`, üstü `@2.1.1`; geçici klasöre kur, `--pp=` ile yolunu ver. Önce `node tools/toplanti-eski/derle.js`.
- `node eski.js <chrome> --pp=… [--png=önek] [--acik] [--en=360x640] [--duzen]` — liste, sohbet, yazma, emoji, ayarlar, arka plan, düzenleyici; betik hatası, taşma.
- `node eski-gorusme.js <chrome> --pp=…` — eski ↔ yeni tarayıcı gerçek görüşme: bağlantı, ses + görüntü iki yönde, mikrofon durumu, çıkış (Chrome 71+).
- `node eski-fark.js <eski chrome> <yeni chrome> --pp=… [--pp2=…] [--pay=5] [--n=6]` — 18 ekranda her öğenin yeri yenisiyle aynı mı. Bilgi verir; geri kalan farklar satır yüksekliği yuvarlaması ve sistem izinleridir.
- `node ilk.js [--intro] [--ag] [--ilk] [--png=önek]` — ilk görüntü ve listenin geliş süresi. Tek başına çalıştır.

## Telefon klavyesi ve kar (ek 136)
- `node klavye.js [--png=klasör]` — klavye açılıp kapanırken anket/etkinlik, sohbetin en alta inmesi, basılı tutma menüsü, Metin seç, iPhone klavyesi.
- `node kar.js [--png=klasör]` — yazma kutusunda biriken kar: yeri, birikme, süpürme, başka arka planda olmaması (telefon + bilgisayar).

## Bilgisayar akıcılığı (ek 141)
- `node cubuk.js` — yanıt çubuğu ✕/Esc/gönder ile yumuşak kapanıyor mu, mesajlar sıçramadan kayıyor mu, arka arkaya basınca iz kalıyor mu.
- `node pcfps.js [sahne,…|hepsi] [--light] [--nowk] [--ms=2500] [--png=klasör]` — sohbet açıkken her arka plan boşta ve basılıyken sayfaya ne kadar iş çıkarıyor. Ölçüm için tek başına çalıştır.
- `node sahne-hiz.js [sahne,…|hepsi] [--pay=0/3]` — bir sahnenin tek kare bedeli, boşta → basılı.

## Sesimi düzelt (ek 151)
- `node onar.js [--hafif] [--ses=kötü.wav] [--kayit=çıktı.wav] [--sinir=ms] [--png=klasör]` — açma/kapama, gecikme, kesinti, mikrofonu kapat/aç, boşlukla konuşma, Karşılaştır, müzik modu, dosya inmezse, telefon. Yavaş makinede `--hafif` ver (iki katman atlanır). Tek başına çalıştır.

## Kamera arka planı, kapı, okunmayanlar (ek 155)
- `node zemin.js [--kam=kişi.mjpeg] [--yedek] [--tel] [--kart] [--png=klasör]` — bütün seçenekler, loş oda, kamera gerçekten kapanıyor mu, motor inmezse oda sızıyor mu. `--kam` olmadan sahte kamerada insan yoktur; bir kişi fotoğrafından `ffmpeg` ile mjpeg yap (repoya koyma).
- `node kapi.js [--png=klasör]` — dört gerçek WebRTC kişisi: susturma, kilit, içeri al / reddet, devir, çıkarma, geri kalan saat.
- `node okunmayan.js [--tel] [--png=klasör]` — okunmayanların özeti (yapay zekâ sahte).

## Zaman kapsülü, ekranının önünde sen, geçen yıl bugün (ek 163)
- `node kapsul.js [--tel] [--png=klasör]` — gömme, kilit, iki kişide aynı anda açılma, saat ileri alma, silme, eski mesaj yüklenmeden açma.
- `node onde.js [--kam=kişi.mjpeg] [--png=klasör]` — kişi karşıdaki görüntüde mi, duran ekranda akıyor mu, taşıma/büyütme, kamera ve özellik kapanınca ekran sürüyor mu.
- `node ani.js [--tel] [--png=klasör]` — en iyi an seçimi, o güne gitme, silinen an, WhatsApp arşivi, gizleme.

## Gecenin filmi (ek 164)
- `node film.js [--ses=klasör] [--kam=kişi.mjpeg] [--png=klasör]` — üç kişi: onay, kahkaha yakalama, film oynuyor mu (süre, ses, 25 MB). `--ses` klasöründe `ali.wav veli.wav can.wav` (44 sn; gerçek kahkaha + konuşma, repoya koyma). Yavaş makinede ~2,5 dk.
- `node film.js --kisa` — elle an, fısıltı, filmden çıkma, eski sürüm, ekransız film, sohbete atma, silme (~1 dk).

## Akan altyazı (ek 167)
- `AK=klasör node akar.js` — gerçek ses, gerçek model, iki kişi: gecikme (ilk/son kelime), doğruluk, arkadan düzeltme, dil değişimi, motor durunca Google. `AK`: `mik.wav`, `mik.txt`, `m/` (Hugging Face `mihuai/turkish-stt-66m-v2`), `n/node_modules/onnxruntime-web`. `AK` yoksa yalnız “motor inemezse” bölümü.
