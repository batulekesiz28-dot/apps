# DEVİR NOTU — iki Claude hesabı arasında köprü

> Kullanıcının iki Claude hesabı var; biri limite yaklaşınca öbürüne geçer. Hesaplar birbirinin
> konuşmasını görmez — **ortak hafıza bu repo**. Uzun süreli bilgi `CLAUDE.md` (harita + kurallar),
> `docs/KARARLAR.md` ve `audit/log.json`'da. Bu dosya sadece **“şu an nerede kaldık”** içindir: kısa tut,
> her anlamlı adımdan sonra güncelle (eskiyi sil, üstüne yazma — geçmiş zaten git'te).

**Son güncelleme:** 2026-12-16 (Toplantı telefon turu 2)
**Son commit:** Toplantı telefonda düzen: menüler düz zemin, alt pencereler alttan kayar, “Diğer” alt çubuğun üstünde, ada Arena'yı örtmüyor, “Şimdi katıl” yapışık, önizleme uyarısı düğmelere binmiyor, Geri oku solda, kurulum kartı boyu yumuşak, film etiketleri, kendi “Sesli oda” hayaleti. Ayrıntı apps/toplanti/CLAUDE.md ek 103, KARARLAR “Toplantı telefonda düzen”.
- **Açık:** Playwright yok → `audit/run.py` çalışmadı; Toplantı Denetçisi kurulum/ayar adımlarında eskiden beri takılıyor (denetçinin kendisi güncellenmeli). Gerçek telefonda ve girişli hesapla (sohbet balonları, arkadaş listesi) denenmedi.
**Önceki commit:** Notlar › Program 26 haftaya indi (3 sa/gün, 7 gün, hedef Oyun 4).
**Önceki commit:** Toplantı Ray'deki bütün yeni animasyonlar geri alındı (kullanıcı beğenmedi) → ilk hâl.
**Önceki commit:** Ray hızlandırma (geri alındı).
- **Açık:** GitHub Pages yayını df09b75 için kuyrukta takılı kaldı (40+ dk, iptal edilemedi); bu commit yeni yayın başlatır.
**Önceki commit:** Ray v3 sıralı animasyon (ek 100).
**Önceki commit:** Ray v2 — fare konumuyla aç/kapa, widget kayması (ek 99).
**Önceki commit:** Ray clip-path ile açılıyor (ek 98) — kapanırken yarım yazı + takılı kalabiliyordu, v2 düzeltti.
**Önceki commit:** Toplantı profil kartından gruptan at (ek 97).
**Önceki commit:** Toplantı: atılan kişiye grup görünmez (`kicked`), başka hesap eski grupları almaz (`acctCheck`), Ayarlar sade (ek 96).
- **Açık:** Hesap değişimi ve atma gerçek Firebase/iki kişiyle denenmedi. Atılma engeli sunucu kuralında yok.
**Önceki commit:** Hub ayar eşitlemesi anlık (`HubPrefLive`), arayüz dünyası da eşitleniyor.
**Önceki commit:** Hub'da uygulama gizleme: sağ tık › Gizle (`setHidden`, `appshell:hidden`, PrefSync).
**Önceki commit:** Ayarlar'da anahtara basınca uygulama yukarı kayıyordu (`.tb-r` relative + `.shell` clip); mesaj gecikmesi/sadece bildirim → cfs.js canlılık yoklaması (`probe/kick`, ek 95).
- **Açık:** Gerçek sunucu + telefonla denenmedi (sahte ws sunucusunda ölü soket 5 sn'de yenilendi). Gecikme sürerse: sunucu tarafı (store.js `push`) ve push bildirimi yolu incelenmeli.
**Önceki commit:** Toplantı ana ekranında “Çevrimiçi arkadaşlar” boş kutu kalıyordu (sadece açılışta çiziliyordu) → `hmSideSync` her `paint()`'te günceller, boşken gizli (ek 94).
**Önceki commit:** Toplantı telefonda Sade görünüm varsayılan (WhatsApp gibi: düz arka plan, süs/şerit yok, düz başlık simgeleri), + › “Zengin görünüm” ile önceki dolu hâl; Kişiselleştir › Stiller › Telefon görünümü. Ayrıntı apps/toplanti/CLAUDE.md ek 93.
**Önceki commit:** Ayarlar telefon ↔ bilgisayar eşitleniyor (`shared/prefsync.js`, sahibin `hub/prefs-toplanti` / `hub/prefs-hub` belgesi, REST; sadece sahip hesabı) + Toplantı telefon düzeni: alt çubuk Sohbetler·Arkadaşlar·Ayarlar, yüzen “Yeni toplantı”, + › Kodla katıl, yazma çubuğunda hep + ve emoji, üstte ⋯·sesli·görüntülü. Ayrıntı apps/toplanti/CLAUDE.md ek 92, KARARLAR.
**Önceki commit:** Telefon turu — Toplantı arka planları telefonda 30 kare/sn + 1× piksel + uyarlamalı (lookfx `Q/adapt`), görünmeyen tuval/mini karakter çizilmez (hub'da arkadaki Toplantı %9→%0), izin hatası telefona göre (`permHow`, ayarlarda `.perr`), telefonda yazarken kutu geniş (chat.css sonu + `plusMenu`), tanıtım filmi görünmez düğme; hub: telefonda TIER 1, çerçeveye web-share/clipboard-read/geolocation/speaker-selection, durum çubuğu `.sp` çakışması. Denetçi: ayarlarda “Daha fazla”, kurulum 20 adım.
- **Açık:** KLIPY anahtarı relay.json'da (test, saatte 100). Production (video) istenmedi. Gerçek KLIPY API'siyle buradan denenemedi.
- **Açık:** KLIPY anahtarı kullanıcıda (panele yapıştıracak / relay.json `klipy`). Gerçek API ile HİÇ denenmedi. Onay alınca sınırsız anahtar.
- **Açık (bu iş):** Toplantı Denetçisi (`audit/toplanti.js`) “Daha fazla” ayar sekmelerini açamıyor + 12 adımlı kurulumu bitiremiyor — değişiklikten ÖNCE de aynı; denetçi adımları yeni Ayarlar düzenine güncellenmeli.
- **GEÇİŞ YAPILDI (2026-12-10):** kullanıcı kolay.ps1'i çalıştırıp “bitti” dedi → `relay.json` `"db":1` (Toplantı artık Cloudflare'de). Bekleyen: ~1 saat sonra aynı tek satırı bir kez daha (`--yeni`, arada Firestore'a yazılanlar). Sorun bildirilirse önce konsolda `CFS.errs`.
- **DİKKAT:** iki oturum aynı anda çalışıyorsa işe başlamadan `git fetch && git merge origin/main`; bu dal main'e birleşmeden canlıda görünmez.

- **Açık (stiller):** Bu bilgisayarda Playwright yok → `audit/run.py` ve `audit/tp-test/stiller.js` çalışmadı; denetim uygulama içi tarayıcıda `denetim.html` ile yapıldı.
- **Bekleyen (kullanıcıda):** Steam için aktarıcıyı yayınla: `tools/push-relay` içinde `npx wrangler deploy` (yeni `/steamx` yolu; ücretsiz CORS aracıları çöktü).
- **Yapıldı:** Cesur/Kâğıt/Neon/Metro silindi; düzen stilleri Akış/Ray/Yüzen/Odak eklendi (uikit.css “DÜZEN STİLLERİ”).
- **Açık:** Denetçi “Sohbet açılmıyor” (misafirde ad formu) ve “rehber İleri ile kapanmıyor” diyor — incelenmedi.
**Son güncelleme:** 2026-12-08 (PC Claude bekçisi)
**Son commit:** görüşme adasına dokununca her zaman görüşmeye dönülür (aynı adres hatası düzeltildi).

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
- **Mesaj Savaşı** (⋯ → ⚔️ Savaş modu): sağda birlik seçimi (Asker, Tank, Topçu, Uçak), kendi mesajlarına yerleştir, sırayla ateş, rakibin balonlarını kır. Arkadaşa/grupta birine meydan okuma ya da bilgisayara karşı. Kapatınca sohbet eski hâli. Bilgisayara karşı denendi; iki gerçek kişiyle DENENMEDİ.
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
