# DEVİR NOTU — iki Claude hesabı arasında köprü

> Kullanıcının iki Claude hesabı var; biri limite yaklaşınca öbürüne geçer. Hesaplar birbirinin
> konuşmasını görmez — **ortak hafıza bu repo**. Uzun süreli bilgi `CLAUDE.md` (harita + kurallar),
> `docs/KARARLAR.md` ve `audit/log.json`'da. Bu dosya sadece **“şu an nerede kaldık”** içindir: kısa tut,
> her anlamlı adımdan sonra güncelle (eskiyi sil, üstüne yazma — geçmiş zaten git'te).

**Son güncelleme:** 2026-12-09 (Toplantı: QR giriş, sade menüler, İngilizce grubu)
**Son commit:** Açık temada sohbet renkleri (kart/saat `currentColor` türetme, `html.lk-light:not(.uk) .ch-b`)
**Önceki commit:** 2026.12.10t — İngilizce çeviri: Gemini düşerse Google Çeviri/Chrome/MyMemory yedeği, AQ anahtar için ?key= ve Vertex yolu, takılan “…” yeniden denenir.
**Önceki commit:** 2026.12.10s — parlaklık %130'da sayfayı beyazlatmıyor.
**Önceki commit:** 2026.12.10r — saydam arka planlar, DM listeden kaldırma + cihazlar arası, grup silme yeniden budama, okunmamış rozeti eşitleme.
**Önceki commit:** 2026.12.10q — Gemini İngilizce: birebir çeviri istemi, toplu istek, düşünme kapalı, JSON şema, yeni önbellek.
**Önceki commit:** Kişi engelleme (`People.block/unblock`, `toplanti:blk`, Ayarlar › Engellenenler `eng`)
**Önceki commit:** 2026.12.10o — silme efektleri: girdap/erime/cam yerine kayma, sönme, katlanma; yanma sonu akıcı, silinen satır yumuşak belirir.
**Önceki commit:** 2026.12.10n — silme animasyonu her seferinde rastgele, seçim paneli kaldırıldı.
**Önceki commit:** 2026.12.10m — Şikayet ve Öneriler: yöneticinin İngilizce grubu yeniden adlandırıldı, Mokoko ve Cryptic otomatik davet + kendiliğinden katılma (enInvite/enAuto); Gemini AQ. anahtarları + hata sebebi. Testler: sikayet-en.js, gemini.js, sohbet.js.
**Önceki commit:** 2026.12.10l — QR ile giriş (qr.js, ECDH+AES-GCM, sig odası), menüler emojisiz çizgi simge, ana ekran kutusuz, Şikayetler kapalı + yöneticiye “🇬🇧 İngilizce” grubu (Gemini İngilizcesi orada). Testler: qr.js, gemini.js, sohbet.js, gorusme-dugmeler.js, duman.js, denetim tel/pc (ciddi yok).
**Önceki commit:** 2026.12.10k — Google/YouTube mini bar (`mbarHTML`), 5 yeni silme animasyonu (`delFx`, `toplanti:delfx`), emoji paneli WhatsApp(Noto)/Discord(Twemoji) seçimi + gereksiz kategoriler silindi, Kişiselleştir önizlemesi gerçek sohbet gibi, dişli simgesi düzeldi
**Önceki commit:** 2026.12.10j — kalite turu 1: görüşme çubuğu sığdırma (dockFit), sakin arka plan, telefonda dokunma alanları, rehber kartı, denetim Ray/misafir uyumu
**Önceki commit:** GEMİNİ TEST ARACI (Mokoko isteği): `tools/gemini-tester/test.js` — sahte hesaplarla ya da canlıda misafir olarak uygulamayı cihaz cihaz gezer, Gemini (5-6 anahtar, sırayla) + otomatik denetimlerle bulguları `rapor/`a yazar, `--bildir` ile Şikayetler'e.
**Önceki commit:** SOHBET: ① tek gösterimlik fotoğraf (`VON`/`VOE`, `voHTML`/`voOpen`, tepside `.ch-vot`), renkli vurgu `==🟩x==` (`HLC`/`hlSel`/`.ch-fmc`), listede “X yazıyor…” (`peek().typing` = adlar, `tyName`), yazıyor balonu/mesaj fotoğrafı → profil, şikayet/öneri grubunda ✅/❌ (`skGrp`/`ykChip`, ctl T y|n|0), başlıkta ad kesilmiyor.
**Önceki commit:** ŞİKAYETLER + GEMİNİ İNGİLİZCE (Mokoko isteği): Şikayetler grubu geri açık; yönetici `gemini.js` bölmesinden anahtar ekler (sadece cihazda), şikayetlerin altında İngilizce, 📋 English. Test `audit/tp-test/gemini.js`.
**Önceki commit:** LUMEN 3 SN (Mokoko isteği): fener + LUMEN çizilir, ışık titremeden yanar, kamera ışığa dalıp sıcak ışıktan uygulamaya geçer (`lumenOut`); toplam ≈2.9 sn.
**Önceki commit:** ALTYAZI: yazı kutusu `.cap-x` (chat.css `.cc-x` ile sınıf çakışması altyazıyı 28px'e sıkıştırıyordu).
**Önceki commit:** HER AÇILIŞTA LUMEN (kullanıcı isteği): intro.js açılışı yeniden açık, her zaman lumen; testlerde (webdriver) oynamaz.
**Önceki commit:** SOHBET DUVAR KÂĞIDI KALDIRILDI (kullanıcı isteği): sohbet görünümünde sadece yazı tipi + boyut; eski seçilmiş arka planlar yok sayılıyor.
**Önceki commit:** AÇIK GÖRÜŞMEYE KATIL: sohbetlerdeki son arama kartlarının odaları `~vc` nabzıyla izlenir (`LIVE`/`liveScan`), içeride biri varsa üstte “Görüşmeye katıl” hapı (`#cback[data-k=live]`); Ara düğmesi açık görüşmeye katılır (`liveFor`). Test `audit/tp-test/canli.js`. Not: iki kişilik aramada (mod “end”) biri çıkınca görüşme karşı tarafta da biter — o durumda katılacak görüşme kalmaz.
**Önceki commit:** STEAM ARKADAŞLARA + SADE TIKLAMA: arkadaşın profil kartında “🎮 Steam profili ve başarımlar” (`Steam.show`, sadece okuma, veri bellekte `MEM`); bağlı Steam profil alanı `sm`’ye yazılır (`People.steamSet/steamOf`). **docs/firestore.rules’a `sm` eklendi — Firebase konsolunda yayınlanmalı**; yayınlanana kadar yedek kayıt `toplanti/<stmCode(uid)>/meta/info` {n:'stm:<id>:<uid8>'} ile çalışıyor. Ayarlar › Steam “Arkadaşlarım görsün” (`toplanti:steamshare`). Arka plan tıklaması: lookfx `burst` halka+kıvılcım yerine yumuşak ışık (`soft`), ag/bokeh eklemiyor itiyor, yağmur tıklamada ekran parlamıyor. Test: `audit/tp-test/steam.js [kuralsiz]` (fakefs `S.deny` kural taklidi).
**Önceki commit:** STEAM: “Steam’e ulaşılamadı” düzeldi — r.jina.ai yedeği, eski aktarıcının {ok:true} cevabı reddediliyor, başarımlar yeni SSR sayfasından (`ssrAch`). Gerçek ağla denendi (profil + TF2 başarımları). Aktarıcı (`tools/push-relay`) yayında ESKİ sürümde: /steamx, /steam, /gif yok — kullanıcı `kur.ps1` çalıştırırsa gelir. Oturum ağı: `apps` ortamı (steamcommunity, r.jina.ai, aktarıcı izinli).
**Önceki commit:** PERFORMANS: ses seviyesi değişkenleri sadece kullanan öğelere + yuvarlama (görüşmede tüm sayfa stil hesabı kalktı); `audit/tp-test/perf.js` ölçüm aracı. Toparlama turu bitti (testler: sohbet, sohbet tel, duman, ada, gorusme, gorusme-zor, gorusme-dugmeler).
**Önceki commit:** TOPARLAMA 5: kalan dağınık adres atamaları `goOda`/`People.go`/`goH`'a (katıl formu aynı kodu iki kez girince boşa düşmüyor, arama başlatma, tochat, ilet → Sohbete git); `sohbet.js tel` telefon ekranında da geçiyor. Sıradaki: performans.
**Önceki commit:** TOPARLAMA 4: sahte Firestore (`audit/tp-test/fakefs.js`) + `sohbet.js` iki-üç kullanıcılı sohbet/arama/arkadaşlık testi (internetsiz). Düzeltilen: Ray'de `#ekle=` kartı görünmüyordu (`#sb.pin`), Yenilikler maddeleri bozuktu. Sıradaki: index.html'deki kalan `location.hash=` atamaları, performans.
**Önceki commit:** TOPARLAMA 3: gezinme tek yol (`People.go`, chat.js `goH`, `goOda`); `gorusme-dugmeler.js` testi. Sıradaki: sahte Firestore ile iki sayfalı sohbet testi, performans.
**Önceki commit:** TOPARLAMA 2: `byeFrom` (DC ve sinyal ayrılma tek yol + endCheck), leaveQuiet sinyalden de bye, 20 sn kopmada endCheck. Testler `audit/tp-test/` (README). Sıradaki: sohbet/kişiler toparlama, performans.
**Önceki commit:** TOPARLAMA 1 (kullanıcı: “kodlar üst üste bindi, en iyi şekilde optimize et”): `goOda(c,d)` tek katılma girişi (index.html; people.js/chat.js çağırır), srTick yalnız görüşmede, ölü kod silindi. Sonraki adımlar: chat.js/people.js toparlama, performans (zamanlayıcılar), denetçi Ray güncellemesi.
**Önceki commit:** yeşil şerit `#cgo` kaldırıldı (kullanıcı: “sadece yeşil tuşu kaldır”); sağlam `goCall` duruyor.
**Önceki commit:** Toplantı yeşil sarkan şerit `#cgo` (`goBar`, miniBar'dan; C.in && !call0) + sağlam `goCall` (örten pencereler kapanır, C.side='', 120/600 ms doğrulama → `callUI()`); ada z 130. 135 Playwright senaryosu geçti. Kullanıcı EXE'yi tepsiden Çıkış ile kapatıp yeniden açmalı (eski EXE kopyası eski sayfada kalıyordu).
**Önceki commit:** Toplantı.exe güncel kalır: tepsiye gizlenince/küçülünce `pageVis(false)` (WebView2 `Hide` → document.hidden), geri gelince `pageVis(true)` + 10 dk'dan uzun gizliyse `freshen()`; ikinci açılış `wmFresh` → açık pencere öne + boştaysa yeni sürüme yenilenir. Ada → görüşme akışı Playwright'ta 165 senaryo geçti. EXE Windows'ta DENENMEDİ (burada Wine çalışmıyor).
**Önceki commit:** Ray düzeni Material ile birleşti (varsayılan açık), sol üstteki ▥ düğmesiyle kapatılır.
**Önceki commit:** arama hataları: kurulurken kapatınca başlamaz, başkaları kalırsa geri dönülür, aynı kişiyi yeniden arayınca yeni oda/sohbet açılmaz, bildirimden katılınca “Sohbete devam et” DM'i açar. Gerçek iki cihazla uçtan uca DENENMEDİ (bu ortamda Firestore'a erişim yok).
**Önceki commit:** Toplantı: gerçekten farklı arayüz düzenleri (Akış, Ray, Yüzen, Odak)

- **Bekleyen (kullanıcıda):** Steam için aktarıcıyı yayınla: `tools/push-relay` içinde `npx wrangler deploy` (yeni `/steamx` yolu; ücretsiz CORS aracıları çöktü).
- **Yapıldı:** Cesur/Kâğıt/Neon/Metro silindi; düzen stilleri Akış/Ray/Yüzen/Odak eklendi (uikit.css “DÜZEN STİLLERİ”).
- **Açık:** Denetçi “Sohbet açılmıyor” (misafirde ad formu) ve “rehber İleri ile kapanmıyor” diyor — incelenmedi.
**Son güncelleme:** 2026-12-08 (PC Claude bekçisi)
**Son commit:** görüşme adasına dokununca her zaman görüşmeye dönülür (aynı adres hatası düzeltildi).
**Önceki commit:** herkesten silinen mesaj “Bu mesaj silindi” bırakmadan tamamen kaybolur.
**Önceki commit:** 💬 Özel yanıtla — gruptaki mesaja yazanla özel sohbette alıntılı yanıt (gerçek iki hesapla uçtan uca denenmedi; arayüz yerelde denendi).
**Önceki commit:** grupta kısmi görüldü (iki tikin biri mavi), tepkiden sonra “Görüldü” kaybolmuyor, büyük emoji balonsuz.
**Önceki commit:** 💨 herkesten silinen mesaj tozlara ayrılıp uçar; telefonda basılı tutma menüsü altta, taşmıyor; basılı tutma küresi/halkaları kaldırıldı.
**Önceki commit:** 🔒 yönetici istediği grubu kapatır/açar (kapalıda yalnız okunur); sohbette son 50 mesaj çizilir, yukarı kaydırdıkça 50'şer; widget'lar yanda yer yoksa ana ekranın altına dizilir (üstüne binmez); GIF: alakalı sonuçlar önce + aktarıcıda isteğe bağlı GIPHY (`wrangler secret put GIPHY_KEY` + yeniden yayın gerekir).
**Önceki commit:** 📣 Şikayet ve öneri grubu kapatıldı; ⋯ menüsü sadeleşti (diğerleri + menüsünde, biçimlendirme satırı kalktı); grup bilgisinden yöneticinin üye atması (⛔ At / ↩️ Geri al); widget’lar otomatik hizalanır + “Widget’ları hizala”; arama kutusu odak karesi kaldırıldı.
**Önceki commit:** 📜 Sohbeti gönder (döküm kartı; davette “geçmişi de gönder”), 📌 sohbet sabitle / ⭐ favori / 🗂 listeler + süzgeç çipleri (sağ tık, basılı tut), 🎮 Steam bağlama (OpenID ya da profil bağlantısı; seviye, rozet, en çok oynananlar, başarımlar), Origo açılış animasyonu kaldırıldı. Steam tam veri için aktarıcıya `STEAM_KEY` + yeniden yayın gerekir (isteğe bağlı).
**Önceki commit:** Material 3 tasarımı varsayılan (material.css/js): hap düğmeler, alt çizgili sekmeler, çerçeveli alanlar, snackbar, dokununca dalga, emoji simgeleri → Material simgeleri, cam bulanıklığı/yazı gradyanı yok. Kişiselleştir › Stiller › Tasarım dili › Klasik = eski görünüm; eski kod `claude/ui-klasik-2026-12-08` dalında.
**Önceki commit:** 8 madde (1–6): yönetici @fluxus her gruptan atabilir + uygulamadan atma (sunucuda), arama sol üstte (sohbet/kişi/mesaj), kullanım süresi + yıl özeti (recap.js), konu sistemi (sohbet başlığında konu), Rehber 5 yeni bölüm + 12 adımlı tur, arkadaş etiketleri. Bu commit `claude/ui-klasik-2026-12-08` dalına yedeklendi (Material öncesi görünüm).
**Önceki commit:** 📣 Şikayetler: yönetici istediği kişiyi ⛔ Kov’abilir (kontrol mesajı K, sadece yöneticininki sayılır); kovulanın mesajları herkesten gizli, kendisi “Bu gruptan çıkarıldın” görür ve yazamaz; “Kovulanlar” menüsünden geri alınır. Engel uygulamada (kural değişmedi).
**Önceki commit:** 🤖 Claude’a yaz grubu kapatıldı (`CL_OFF`), 📣 Şikayetler ve öneriler geri açıldı; yönetici her şikayette 🙋 Al / ✓ Çözüldü, üstte aldıkların + 📋 Kopyala. Çözüldü/aldı işaretini artık sadece yönetici verebilir. PC’deki Claude bekçisi kullanıcı tarafından durdurulmalı (`--kaldir`).
**Önceki commit:** Claude grubu: yönetici onayı (üyelerin isteği ✓ Onayla’dan sonra başlar — meta/ctl `tekrar/iptal.m_<mesaj>`, kural değişmedi), “hazır” hatası düzeldi (`okuyor` durumu, çalışırken meta/bekci), istemde son konuşma + yanıt zinciri + öbür Claude’ların işi/dosyaları + son commit’ler, ❓ soru akışı, Claude Code oturum görünümü (sekmeler, ● Araç satırları, ☐/☒, ✻ Fiil…). Sahte Firestore + sahte Claude ile uçtan uca denendi. PC’deki bekçiler yeni kodu ancak yeniden başlatılınca alır.
**Önceki commit:** Toplantı: 📣 Şikayetler ve öneriler grubu kapatıldı (chat.js `rooms/watch/track` SIKAYT'ı yok sayar, rehber bölümü silindi). Ondan önce: Claude ekibi iş bölme (bekci.js, meta/pano, .cc-dock).
**Önceki commit:** Toplantı: LUMEN fener açılışı (`intro.js` `lumen`, varsayılan). Başsız Chrome ile PC+telefon kare kare denendi.
**Önceki commit:** Claude ekibi iş bölme: bekçi (`tools/claude-bekci/bekci.js`) mesajı satırlara böler, Haiku ile gruplar, çevrimiçi Claude'lara paylaştırır, iş çalma, `meta/pano` canlı durum + `meta/ctl` durdur/duraklat/iptal/tekrar (kural YAYINLANDI); Toplantı CLAUDE sohbeti Claude Code görünümü + `.cc-dock` görev listesi. İki sahte Claude ile deneme odasında (CLTST1) uçtan uca denendi. Bekçiler yeni kodla yeniden başlatıldı.
**Önceki commit:** Toplantı Discord tarzı kutucuklar (Claude'a yaz isteği): kamera kapalıyken `avBack` bulanık fotoğraf/renk zemini + yuvarlak fotoğraf, konuşunca yeşil (#23a55a) halka; çizgi karakter `talker` artık varsayılan KAPALI (`S.tk===true` açar). Başsız Chrome'da ekran görüntüsüyle denendi; Toplantı Denetçisi çalıştırılmadı (8766 portu doluydu). İstekteki “Material UI getirin” yapılmadı (KARARLAR Apple sadeliği), “var olan fragman…” yarım kaldı.
**Önceki commit:** (Google Claude bekçisi) — bekçide token tasarrufu: `modelSec` (küçük iş Sonnet, büyük/3+ mesaj Opus; `BEKCI_MODEL` elle), `--max-turns` 80 (`BEKCI_TUR`), ortam `TASARRUF_ENV` (MAX_THINKING_TOKENS 8000, BASH_MAX_OUTPUT_LENGTH 12000, arka plan model çağrıları kapalı), istemde “TOKEN TASARRUFU” kuralı; bayrak tanınmazsa bayraksız bir kez daha dener. Sahte Claude ile denendi; gerçek `claude -p` ile DENENMEDİ (bu oturumda izin yoktu). Çalışan bekçiler yeniden başlayınca alır.
**Önceki commit:** Toplantı “🤖 Claude'a yaz” grubu (`CLAUDE`; sadece 🐞/💡, sadece yönetici + `toplanti_cl`) + bilgisayar bekçisi `tools/claude-bekci/bekci.js` (Başlangıç'ta gizli `ClaudeBekci.vbs` KURULDU ve çalışıyor). Firestore kuralları YAYINLANDI. Claude Code girişi yapıldı (claude -p çalışıyor, 2026-12-08). Bekçinin durumu: `node tools/claude-bekci/bekci.js --durum`. **2026-12-08:** bekçi artık birden çok Claude ile çalışır (varsayılan ad “PC Claude”; ikinci: `node tools/claude-bekci/bekci.js --ad "Google Claude" --kur`; aynı bilgisayarda ayrı Claude hesabıysa önce `--ad "Google Claude" --hesap <klasör> --giris` ile /login, sonra `--kur`'a da `--hesap` ver). Google Claude bekçisi HENÜZ KURULMADI — kullanıcı o hesabın çalıştığı yerde bir kez kurmalı. Çalışan PC bekçisi yeni kodu yeniden başlayınca alır (kendi klonunu her işte origin/main'e çeker ama çalışan süreç eski kodla devam eder).
**Önceki commit:** bu commit — Toplantı onaylı kayıt (yeni hesap → yönetici onayı; Şikayetler sadece onaylılara) + firestore kuralları YAYINLANDI (docs/firestore.rules = canlı). Mevcut 3 hesap `toplanti_ok`'a yazıldı. Gerçek yeni hesapla uçtan uca DENENMEDİ.
**Önceki commit:** Toplantı tanıtım filmi `trailer.js`+`trailer.css` (78 sn, WAAPI zaman çizelgesi + WebAudio müzik; yeni kullanıcıya bir kez, sonra kurulum ekranı; ana ekran “Tanıtımı izle”, Ayarlar › Rehber). Başsız Chrome'da PC+telefon kare kare ve Toplantı Denetçisi “Tanıtım filmi” adımıyla denendi.
**Önceki commit:** Toplantı — Toplantı: sonradan gelen 5 şikayet — mesaj iletme (`fwdPicker`), WhatsApp sohbetini içe aktarma + “WhatsApp'ta gönder” (`wa.js`), bildirim tıklamayı engellemiyor, takımyıldızında fare varsayılan açık, kendi oyun durumun sol üstte. Playwright ile telefon+PC denendi.
**Önceki commit:** bu commit — Toplantı şikayet turu 2 (16 madde): sürüklenebilir widget'lar (`widgets.js`), Ayarlar → Yedekleme (`backup.js`), biri çıkınca biten arama / açık oda, sesli mesajı göndermeden dinleme, ek önizleme büyütme, toast üstte, spoiler/+18 ayrı, sağ tık menüsü, sekmeli Kişiselleştir + sol alt parlaklık, retro güneşi boş alana kayar, yeni kurulum, animasyon cilası, çözülen şikayetler gruptan kalkar (`oku.js --bitti`). Playwright ile telefon+PC denendi.
**Önceki commit:** bu commit — Toplantı açılışı varsayılan Rastgele (`intro.js` `pref` → 'rnd'); kapatmak Ayarlar › Kişiselleştir › Açılış › Kapalı.
**Önceki commit:** Toplantı: 6 açılış stili (`intro.js` `STY`: cizgi, kose, cekirdek, tarama, toz, murekkep) + seçici Ayarlar › Kişiselleştir › Açılış (`toplanti:intro`, Rastgele/Kapalı). Yenilikler 2026.12.07m. Hepsi başsız Chrome'da kare kare denendi.
**Önceki commit:** Toplantı açılış animasyonu `intro.js` (Origo logosu: çizgiler → yapraklar mor → turkuaz/bakır → yazı → köşe daireleri; tık/tuş geçer). Ekran görüntüleriyle denendi; gerçek cihazda kare hızı ölçülmedi.
**Önceki commit:** Toplantı animasyonları: yeni mesaj sadece sona eklenince (geçmiş toplu zıplamıyor), tepki/tik sıçraması, yazıyor balonu titremiyor, pencere kapanışı `outAnim`, menüler düğmeden açılır, `@starting-style` girişleri. Yerel sunucu bu oturumda açılamadı → tarayıcıda DENENMEDİ, `audit/run.py` çalışmadı; sıradaki hesap denesin.
**Önceki commit:** Toplantı: Şikayetler grubu + okuma aracı (tools/sikayet), WhatsApp görüldü, grup bilgisi/ayarları, medya geçmişi, bekleme sesi, doğal stüdyo ses, Rehber, basılı tutma efekti, telefon onboarding düzeltmesi (CLAUDE.md “Toplantı ek 15”)
**Önceki commit:** (Hesap B) — Kişiselleştir 2: önizleme, hazır stiller, yazı tipi, köşe, düğme, balon; arka planda yazılar buzlu zeminde
**Önceki commit (Hesap B):** silinen grup başka cihazda geri gelmiyor (canlı bulut listesi), telefonda ataç, arka plan okunurluğu/tıklama/sıralama
**Önceki commit (Hesap B):** Kişiselleştir'e 12 canlı arka plan (lookfx.js) + hız/yoğunluk/belirginlik/fare/yazı boyutu; kenar çubuğu altında sadece ⚙️
**Önceki commit (Hesap B):** sohbette Notlar'ın video oynatıcısı (ayrı pencere, köşeden boyut) + silinen gruplar geri gelmiyor
**Önceki commit (Hesap B):** yazı seçince üstünde biçim çubuğu (kalın, vurgu, çizili, kod)
**Önceki commit (Hesap A):** arayüz taraması (+ menüsü şeffaftı, emoji/GIF yana kayıyordu, görünüm menüsü sınıf çakışması, açık tema menüleri) + Yenilikler/günlük tarihleri düzeltildi; önceki: gönderilemeyen mesaj nedenini söylüyor + geçici hatada kendiliğinden yeniden deniyor (kullanıcı “mesajlar gitmiyor/gecikiyor” dedi; neden henüz bilinmiyor — kullanıcının göreceği uyarıyı sor)
**Önceki commit (Hesap B):** hizada çift tık = yanıtla, kenar çubuğu altına ⚙️ şeridi, araç çubuğu ayarında biriken dinleyiciler (çökme şikâyeti — yeniden üretilemedi, sürerse ayrıntı sor)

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
- Kullanıcı **“limit doluyor, devir yap”** derse: yarım işi çalışır hâlde bırak, bu dosyayı eksiksiz yaz, commit + push, kullanıcıya öbür hesapta yazacağı cümleyi ver:
  > “HANDOFF.md ve CLAUDE.md'yi oku, kaldığımız yerden devam et.”
