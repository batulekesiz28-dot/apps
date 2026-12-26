# DEVİR NOTU — iki Claude hesabı arasında köprü

> Kullanıcının iki Claude hesabı var; biri limite yaklaşınca öbürüne geçer. Hesaplar birbirinin
> konuşmasını görmez — **ortak hafıza bu repo**. Uzun süreli bilgi `CLAUDE.md` (harita + kurallar),
> `docs/KARARLAR.md` ve `audit/log.json`'da. Bu dosya sadece **“şu an nerede kaldık”** içindir: kısa tut,
> her anlamlı adımdan sonra güncelle (eskiyi sil, üstüne yazma — geçmiş zaten git'te).

**Son güncelleme:** 2026-12-26 (Toplantı, sürükleme)
**Son commit:** Toplantı — Mini karakter her fare ve dokunma hareketinde hemen taşınır. Basma dalgası ve küçülme kaldırıldı. Harita ek 157, test `audit/tp-test/miniler.js`.
- **Açık:** Chromium ve telefon benzetiminde denendi. Windows WebView2 ve fiziksel monitörde iz kontrolü yapılmadı.
**Önceki commit:** Toplantı — Mini karakter › Çatı Katı. 16 karakter, 64 hareket, yüksekliğe göre iniş, mesajı izleme, uyku ve grup etkileşimleri. Harita ek 156, test `audit/tp-test/miniler.js`.
- **Açık:** İki kullanıcı gerçek arayüz ve test veritabanıyla denendi. Canlı sunucuda ve Windows WebView2 içinde denenmedi. Paylaşım yalnızca şifresiz gruplarda ve isteğe bağlı.
**Önceki commit:** Toplantı — kamera arka planı + loş oda (`zemin.js`), başlatanın yetkileri: sustur, kapı kilidi (`kapi.js`), grupta okunmayanların özeti (chat.js `oz*`). Harita ek 155, KARARLAR son üç madde, test `zemin.js`, `kapi.js`, `okunmayan.js`.
- **Açık:** gerçek kamerada, Safari'de ve gerçek telefonda denenmedi; hız yalnız ekran kartsız test makinesinde ölçüldü. Özet gerçek yapay zekâ hizmetiyle denenmedi (ağ kapalıydı).
**Önceki commit:** Toplantı — görüşme bitince kim ne kadar konuştu özeti (`ozet.js`). Harita ek 154, KARARLAR “görüşme özeti”, test `ozet.js [tel]`.
**Önceki commit:** Toplantı — Fısılda, El kaldır, Giriş sesin (`konus.js`). Harita ek 153, KARARLAR “fısılda, el kaldır, giriş sesi”, test `konus.js [tel]`.
- **Açık:** fısıldama tuşu yalnız Toplantı penceresi öndeyken çalışır (oyundayken için keys.go'da `ptt` gibi “up” gönderen yeni kimlik gerekir). Öneri listesinde kalanlar: son 30 sn klip, konuşunca kısılma, herkesi eşit duy, uyku modu.
**Önceki commit:** Toplantı — tanıtım filmi 5: sinema fragmanı (karanlık oda, 45 kadar ayrı kamera açısı, yazısız, yeni müzik), 96 sn, yatay + telefon. Üretim `tools/toplanti-fragman/README.md`, harita ek 152, KARARLAR “Tanıtım filmi”, test `film.js`.
- **Açık:** gerçek telefonda ve Safari'de denenmedi. Müzik CC BY-NC: uygulama para kazanırsa değişmeli.
- **Bu dalda ayrıca:** “Masam”/“Çalışma”da widget'lar dar pencerede sohbetin üstüne binmiyor (duzen.js `yer()`, test `ek124.js masam`).
**Önceki commit:** Toplantı — Stüdyo ses kalktı, yerine “Sesimi düzelt” (NVIDIA RE-USE, cihazda). Harita ek 151, KARARLAR “Sesimi düzelt”, test `onar.js`.
- **Açık:** gerçek kötü mikrofonla ve Windows uygulamasında denenmedi; hız sınırı (`SINIR`) gerçek bilgisayarlarda ayarlanabilir. `apps/toplanti/vendor/ns/studio-worklet.js` artık kullanılmıyor, silinmesi kullanıcıya bırakıldı.
**Önceki commit:** Toplantı — Ekrana at videoları 30 sn’ye, dosya 50 MB’a çıktı. Harita ek 150, KARARLAR “Ekrana at süresi”, test `atis-uzun.js`.
**Önceki commit:** Toplantı — Ekrana at F tuşları oyundayken de çalışıyor; Toplanti.exe 2026.12.26a. Harita ek 149, KARARLAR “Ekrana at oyundayken”, test `ek129.js klip` + `pencere.ps1` (GitHub Windows makinesinde geçti).
- **Açık:** gerçek bir oyunla denenmedi; yönetici olarak açılan oyunda Windows tuşu engeller.
- **⚠️ Kural:** bilgisayar ana ekranına/kenar çubuğuna yeni düğme eklersen telefonda da yeri olsun (index.html `STEL` satırı).
**Bekleyen fikirler:** Toplanti.exe için kalan 6 öneri `audit/ideas.json`’da (`ex*`).

- **Bekleyen (kullanıcıda):** aktarıcıyı yayınla: `tools/push-relay` içinde `npx wrangler deploy` (Steam için yeni `/steamx` yolu, ücretsiz CORS aracıları çöktü; her şey kapalıyken giden ileri tarihli mesaj da buna bağlı). Toplanti.exe 2026.12.24a kullanıcının kendi bilgisayarında denenmedi.
- **Yapıldı:** Cesur/Kâğıt/Neon/Metro silindi; düzen stilleri Akış/Ray/Yüzen/Odak eklendi (uikit.css “DÜZEN STİLLERİ”).

**Bekçi işi (8 Aralık, Google Claude):** “Claude'a yaz” bilgi sayfasına “Kim kaç tane yazdı” (chat.js `clTally`: 🐞/💡 mesajlarını kişi başına sayar, botlar hariç; görülen mesajlar `toplanti:clsay`'de birikir → yüklenen mesaj penceresinden eski olanlar da sayılır, ama sadece o cihazın gördükleri). Gerçek grupta denenmedi (giriş + bulut gerekiyor).

## Şu an üzerinde çalışılan
- 2026-12-08x: Toplantı adası — yan sohbet sahneyi kaplarken (≤900px) adaya dokununca panel kapanır, görüşme görünür (`stageOn/goStage/call0`).
**Toplantı** (`apps/toplanti`). Kullanıcının 20+ maddelik isteği bitti; hepsi Playwright'ta denendi (konsol hatası yok), iki gerçek kişiyle DENENMEDİ.

## Son biten işler (Hesap A, 10 Aralık — DM listesi, 24 madde)
- Çoklu seçim, modern mesaj menüsü (telefonda basılı tutunca Google menüsü çıkmaz), medya geçmişi, bağlantıdaki video sohbette oynar, plan/etkinlik + RSVP + hatırlatma, ana ekranda “Yaklaşan”, Meet gibi görüşme düzeni, aynı oda uyarısı, otomatik TURN, toplantı notları, emoji karıştır (Emoji Kitchen), Kibrit + Kutu Kapmaca, ad rengi + doğum günü, başlangıç rehberi, kurulumsuz bildirim. Ayrıntı CLAUDE.md “Toplantı ek 6”.
- **Kullanıcıda bekleyen:** `tools/push-relay` içinde `npx -y wrangler@4 deploy` (cron + /later + /turn). TURN için Cloudflare › Realtime › TURN anahtarı → `wrangler secret put TURN_KEY_ID` ve `TURN_KEY_TOKEN`.
- Birleştirme: video bağlantısı → video kartı, diğerleri → B'nin bağlantı kartı; 📅 araç çubuğu sisteminde (`data-tb=plan`); “Diğer” menüsü telefonda gizlenenleri de listeler.

## Son biten işler (Hesap B, 10 Aralık)
- **Grup fotoğrafı** (“gruba pp koyma”): sohbet üstündeki grup resmine dokun ya da ⋯ › 📷 Grup fotoğrafı; grubu kurarken de 📷. Kural değişmedi ('G' işlem mesajı + meta adında gizli kimlik — CLAUDE.md “ek 5”).
- Yeni dosyalar: `look.js/css` (Kişiselleştir + ilk açılış), `news.js` (Yenilikler — yeni sürümde `LOG` başına ekle), `i18n.js` (İngilizce sözlük), `vendor/ns/studio-worklet.js` (stüdyo ses). Ayrıntı CLAUDE.md “Toplantı ek 4”, kararlar KARARLAR “2026-12-10”.
- Sohbet: Gruplar sekmesi, + menüsü, araç çubuğu düzenleme, / komutları, **kalın** ==vurgu==, bağlantı kartları, GIF ruh hali çipleri, kara mizah emojileri (Hitler/Nazi istendi, eklenmedi).
- Görüşme: herkese müzik (alt çubuk), 360° ses, başlatan atar, stüdyo ses + önce/sonra, arama düğmeleri yeşil+çalma animasyonu, “Diğer” ile çubuk düzenleme, troll efektleri (hurdacı…).
- Durum: Dışarıda (sarı ay, `aw` alanıyla — kural değişmedi) + 3 dk hareketsiz uyku ekranı.
- Kullanıcıya anlatıldı: WhatsApp anahtarsız bildirimi kendi sunucusu + FCM/APNs ile yapar; bizdeki karşılığı `tools/push-relay`.

## Sıradaki adaylar
- **Firestore kuralını yayınla** (docs/firestore.rules → Firebase konsolu): ad rengi ve doğum günü ancak o zaman başkalarına görünür.
- İngilizce sözlüğe uzun açıklamaları ekle. Troll seslerini kullanıcıya dinlet (sentez; “hurdacı” megafonlu formant).
- Gerçek görüşmede stüdyo/360/müzik/atma denemesi.

## Son biten işler (Hesap B, 9 Aralık)
- Emojiler artık her cihazda Twemoji (Discord/Twitter görünümü).
- Video gönderirken tepside önizleme yoktu → ilk kare + süre. Yazarken basılan düğme kayboluyordu → “yazıyor” ve basılıyken liste yeniden çizilmiyor; telefonda 🙈 yazarken de görünüyor.
- Sohbet büyük paket: dosyalar önce tepside (Claude gibi), kopyalama düzeldi, mesaj düzenleme/sabitleme/yıldız, :emoji (Steam), @bahsetme, sesli mesaj, anket, arka plan + yazı tipi, kalıcı sesli oda (Discord). Kural DEĞİŞMEDİ (işlem mesajları, KARARLAR'a bak). GIF arama: Reddit engellenirse aracı servis, o da olmazsa Wikimedia Commons.
- Sohbet: Discord gibi spoiler ve +18 (🙈 düğmesi, bulanık, dokununca açılır; `||metin||`), GIF arama anahtarsız (Reddit, Türkçe de), GIF kaydet (☆ → GIF ve emoji panelinde ⭐), emoji arama (WhatsApp gibi). Windows 10: Noto emoji yazı tipi, exe'de koyu başlık + WebView2 yoksa kurulum.
- Rakip analizi `docs/RAKIP-ANALIZI.md`: bizde olmayan ve en çok sevilen özellikler, önerilen sıra (el kaldır, kişi başına ses, global bas-konuş → sesli mesaj, @bahsetme → mesaj düzenleme/sabitleme → arka plan bulanıklaştırma → kalıcı sesli oda).

## Önceki (Hesap B, 8 Aralık)
- Sohbet resim görüntüleyicisinde çift tıkla yakınlaştırma (chat.js `zoomable`), GIF'ler de orada açılıyor. Exe ilk açılışta masaüstü simgesi soruyor (`shortcut.go`).
- **Toplanti.exe** (`tools/toplanti-exe`, `download/Toplanti.exe`): gerçek Windows uygulaması (WebView2 penceresi, tepside kalır). Oyunu kendisi bulur, Jarvis'siz uzaktan kontrol + her yerde ekrana çizim (Ctrl+Alt+D). Sayfa `window.tpNative` köprüsüyle konuşur (ink.js `NSock`). Ayrıntı CLAUDE.md haritası. Windows'ta DENENMEDİ (Wine bu ortamda açılmıyor).
- Mini oyunlar “sürekli baştan başlıyordu”: sohbet her yenilenişte bütün taş animasyonları yeniden oynuyordu → sadece yeni taş canlanıyor.
- Bildirim sadece ilk mesajda geliyordu (45 sn aralık) → 6 sn, arada gelenler “N yeni mesaj” olarak gidiyor; aynı sohbetin mesajları bildirimde birikiyor.
- Telefonda geri tuşu açık pencereyi kapatıyor; profil kartına × geldi.
- Ana ekran sadeleşti (tek Yeni toplantı + Katıl satırı + son toplantılar; masaüstünde kenardaki tekrar düğmeler gizli).
- Tarayıcıyla ekran denetimi bu oturumda çalıştırılamadı (izin engeli) → kullanıcı gerçek cihazda denemeli.

## Son biten işler (Hesap A, 6 Aralık akşamı)
- Bildirim aktarıcısı (Cloudflare Worker `tools/push-relay`) kuruldu, canlıda denendi: uygulama kapalıyken de mesaj/arama bildirimi geliyor (`toplanti-push.lekesiz.workers.dev`).
- “Oynuyor” durumu artık sadece ekranda gerçekten açık olan oyunu gösteriyor (Jarvis `2026.12.07a`).
- GIF paneli mesaj atınca kapanmıyor.
- Arkadayken bildirim gelmeme hatası düzeldi (hub Toplantı'yı uyutmuyor).

## Açık kalanlar (audit/log.json'da `status: open`)
- Ses düzeltmeleri ve gürültü engelleme gerçek iki kişilik görüşmede / gerçek mikrofonla denenmedi.
- TURN (aracı) sunucu yok → çok sıkı şirket/okul ağlarında bağlanmayabilir (isteğe bağlı TURN ayarı var).
- Google girişi + iki kişinin gerçekten arkadaş olması iki ayrı hesapla denenmedi.
- Sohbet bağlantısını bilen misafir okuyup yazabilir.
- Anahtarsız GIF arama (Reddit) gerçek tarayıcıda denenmedi (bu ortamdan Reddit kapalı).

## Sıradaki adım
- Kullanıcı yeni sohbet özelliklerini iki cihazla denesin (sesli oda, düzenleme, anket). Sıradaki öneri: el kaldır, kişi başına ses, oyunda bas-konuş kısayolu.
- Kural yayınlama yetkisi olan hesap: istenirse düzenleme/sabitleme gerçek alanlara taşınabilir (şimdilik gerek yok).
- Kullanıcı Toplanti.exe'yi indirip denesin: açılıyor mu, Google girişi, kamera/mikrofon, ekran paylaşımı, oyun durumu, uzaktan kontrol (iki bilgisayar), Ctrl+Alt+D çizim, kapatınca tepside kalma, bildirim. Hata söylerse `tools/toplanti-exe` düzelt → `build.sh` (rsrc: `go install github.com/akavel/rsrc@latest`) → `download/Toplanti.exe` commit.
- Google girişi uygulama penceresinde engellenirse: sistem tarayıcısında giriş + uygulamaya aktarma gerekir (henüz yok).
- Kullanıcı önceki üç düzeltmeyi (oyun, bildirim, geri tuşu) gerçek cihazda denesin.
- İmkân olunca `python3 audit/run.py toplanti` ile ekran denetimi.

## Token tasarrufu ayarları
- Kullanıcının bilgisayarında (`%USERPROFILE%\.claude\settings.json`) RTK kancası + caveman eklentisi var; aynısı repoda `.claude/settings.json`.
- Bulut oturumunda `rtk` kurulu değilse: `cargo install --locked --git https://github.com/rtk-ai/rtk rtk` (~4 dk; crates.io'daki “rtk” BAŞKA proje, `rtk gain` çalışmalı). Kurulu değilken kanca hata verir ama komutları engellemez.

## Bu dosyayı ne zaman güncelle
- Her commit'te (bir satır bile olsa) — limit aniden dolabilir.
- **Önceki commit** satırı en çok 5 tane (eskisini sil — geçmiş `git log`'da). Bu dosya her oturumda okunur; uzadıkça her oturum boşa token harcar.
- Kullanıcı **“limit doluyor, devir yap”** derse: yarım işi çalışır hâlde bırak, bu dosyayı eksiksiz yaz, commit + push, kullanıcıya öbür hesapta yazacağı cümleyi ver:
  > “HANDOFF.md ve CLAUDE.md'yi oku, kaldığımız yerden devam et.”
