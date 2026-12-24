# AppShell — çalışma kuralları (Claude için)

Bu repo kullanıcının kişisel hub'ı (GitHub Pages). Canlı adres: https://batulekesiz28-dot.github.io/apps/
Uygulamalar `apps/<slug>/index.html`, liste `apps.json`.

## ⚠️ ÖNCE BUNU OKU — devralma kuralı
Bu proje uzun bir çalışmanın ürünü ve **çalışıyor**. Sen onu devralıyorsun.
- **Başka yapay zekâ da çalışıyor (ChatGPT/Codex, `AGENTS.md`):** işe başlamadan önce `git pull` yap; onların değişikliklerini bozma/geri alma.
- **Asla sıfırdan yazma.** Yeni dosya/uygulama kurmadan önce var olanı oku (`git log --oneline -20`, ilgili dosya).
  İstenen şey büyük olsa bile mevcut koda **ekle / düzelt**; hiçbir dosyayı baştan yazma, yeniden adlandırma ya da silme.
- Bir dosya çok büyük (hub `index.html` ~2500 satır): tamamını okuma; `grep -n` ile ilgili fonksiyonu bul, sadece o bölümü değiştir.
- Kullanıcıya soru sorarak durma; en makul yorumu seç, yap, sonunda ne seçtiğini bir cümleyle söyle.
- Kullanıcıyla Türkçe, kısa ve samimi konuş. Teknik ayrıntı yerine “ne değişti, nereden görürsün” anlat. Bitince “Ctrl+Shift+R ile yenile” de.
- Değişikliği yerelde gerçekten dene (Playwright/Chrome ile ekran görüntüsü al), sonra Denetçi kuralını uygula.
- **Token tasarrufu (performans kaybı olmadan):** büyük dosyayı baştan sona okuma, `grep -n` + ilgili satırlar; uygulama haritası kendi klasöründeki `CLAUDE.md`'de (aşağıda). `HANDOFF.md`'de “Önceki commit” en çok 5 satır. Komut çıktısı RTK ile, sohbet caveman ile kısalır (`.claude/settings.json`).
- **İki Claude hesabı dönüşümlü çalışıyor:** işe başlarken `HANDOFF.md`'yi oku (nerede kalındı). Her commit'te onu da güncelle. Kullanıcı “limit doluyor, devir yap” derse işi çalışır hâlde bırak, `HANDOFF.md`'yi eksiksiz yaz, commit + push et.

## Kararlar — `docs/KARARLAR.md`
Geçerli tasarım kararlarının tek listesi. Yeni istek bir kararla çelişirse bunu söyle, kararı orada güncelle, eski kararın kodunu SİL (üstüne yama ekleme).

## Kalite standardı (kullanıcının ana talimatı) — `docs/STANDART.md`
Her işte bu dosyadaki standarda uy. Özet:
- Yeni bir şeye başlamadan önce o alanın 3–5 lider ürününü gerçekten araştır; neyin neden iyi olduğunu kısaca söyle. Kopyalama, en iyilerini birleştirip özgün yap.
- “Sadece çalışan” yetmez: tutarlı boşluk sistemi, net hiyerarşi, kaliteli tipografi, tutarlı köşe yarıçapı, gereksiz kutu/çizgi yok, her şeyi karta koyma.
- Akıcı ama yormayan animasyon: transform/opacity, 60 FPS, `prefers-reduced-motion` + kullanıcının animasyon ayarı (`appshell:motion`).
- Boş, yükleniyor, hata, başarı durumlarını; tooltip, sağ tık, klavye kısayolu, focus/hover durumlarını da tasarla.
- Teslimden önce gerçek kullanım akışlarını test et (butonlar, menüler, temalar, veri korunuyor mu, konsol hatası var mı).
- **Tasarım anlayışı (kesin, en üstte):** Apple sadeliği — az buton, kart/panel/renkli kutu yığını yok, dashboard yok, yeni ana menü yok, süs animasyon yok, istenmemiş özellik yok. “Kullanımı gerçekten kolaylaştırıyor mu?” Hayırsa ekleme. Ayrıntı `docs/STANDART.md` sonu.

## Projenin haritası (ne nerede)

**Ayrıntılı haritalar klasörlerinde** (token tasarrufu — her oturumda bütün harita yüklenmesin diye): `apps/<slug>/CLAUDE.md`, `ui/CLAUDE.md`, `jarvis/CLAUDE.md`. Bir uygulamaya (ya da ona ait `tools/…` klasörüne) dokunmadan ÖNCE o dosyayı **Read** aracıyla baştan sona oku — Claude Code onu sadece o klasördeki bir dosyayı Read ile açınca kendiliğinden yükler; `grep`/`sed`/`cat` ile okumak yüklemez. Yeni harita notunu o dosyaya yaz, köke değil. Hub (`index.html`, `ui/` modülleri) ve `shared/` haritası aşağıda kalır.

Kısa klasör yapısı (ayrıntı: aşağıdaki “Detaylı bilgi” dosyaları):
- `index.html` — **hub** (galaksi masaüstü, tek dosya CSS+JS, ~2500 satır; `grep -n` ile çalış). Köprü `window.HUB` dosyanın sonunda → docs/HUB.md, docs/HUB-ADA.md, docs/HUB-PANELLER.md, docs/TEMA-RENK.md.
- `ui/` — hub modülleri (`worlds`, `os`, `osx`, `day`, `soon`, `notify`, `tour`, `jarvis`, `tasi`). Arayüz dünyaları haritası `ui/CLAUDE.md`.
- `shared/` — uygulamalara ortak: `skin.js` (tema), `motion.js` (hareket), `install.js` (her uygulama ayrı PWA), `cors.js` (dayanıklı çekici), `newswatch.js` (haber takibi) → docs/SHARED.md.
- `apps/<slug>/` — uygulamalar (notlar, studylog, saat, denetci, oneriler, munazara, istatistik, haberler, izle, tasi, galeri, jarvis, yansit, toplanti, araba, kurulum, netlestir, claude-klavye, claude-goz); büyüklerin haritası `apps/<slug>/CLAUDE.md`, liste docs/UYGULAMALAR.md. Jarvis çekirdeği `jarvis/` (`jarvis/CLAUDE.md`).
- `audit/` — denetim (`run.py`, `engine.js`, `states.js`, `log.json`, `ideas.json`) · `tools/` — exe başlatıcılar, push-relay vb. · `extensions/appshell-gom` — gömme eklentisi · `docs/` — ayrıntılı belgeler.
- SAT Bank ve SAT Math ayrı repoda (`../sat-bank/`), `apps.json`'da `url` ile bağlı.
- Giriş: Firebase Google girişi, sadece sahibi (batulekesiz28@gmail.com). Yerelde test için adrese `?local` ekle (giriş istemez).

## Denetçi kuralı — her değişiklikten önce
Kullanıcı, yaptığım her işin kendi gözünden denetlenmesini istiyor. Her değişiklikte:

1. Yerel sunucuyu aç: `python3 -m http.server 8766` (repo kökünde).
2. `python3 audit/run.py` (ya da `python3 audit/run.py <slug>`) çalıştır. Telefon (390px) ve bilgisayar (1366px) boyutunda tarar.
3. **hata** seviyesindekileri mutlaka düzelt; **uyarı**ları mümkünse düzelt; bilerek bırakılanları açık konu olarak yaz.
4. `audit/log.json` dizisine bir kayıt ekle: `{at, change, scores:{"<app> telefon":{before,after}}, items:[{app, sev, status:"fixed"|"open", text, fix?}]}`.
   Metinler Türkçe, kısa ve kullanıcının anlayacağı dilde.
5. Sonra commit + push (main dalına; GitHub Pages oradan yayınlar).

Hub'a dokunan her değişiklikten sonra durum gezgini: `node audit/states.js [dünya] [durum]` (hata → çıkış kodu 1). Arayüzler `node audit/worlds.js`, Notlar ekranları `node audit/screens.js`, hareket `node audit/motion.js [slug] [m]`. Ayrıntı docs/DENETCI.md.
Yazı/renk ölçüleri: metin için en az 12px (telefon), dokunma alanı ≥ 24px (telefonda ≥ 40px), kontrast ≥ 4.5:1.

## Galaksi düzeni
- Kara delik = Denetçi (`p:denetci`). Yörüngesinde **sadece** `apps.json`'da `"ai": true` olan uygulamalar döner.
- Kümesiz, AI olmayan uygulamalar gri “Diğer” yıldızına düşer. `"group"` alanı yeni uygulamayı bir kez o yıldıza önerir.
- Oto senkron (akıllı kümeleme) anahtar kelimelere bakar: yeni uygulamaya iyi bir `desc` yaz.
- Yeni uygulama: `apps/<slug>/index.html` + `apps.json`'a kayıt (`slug,name,icon,color,desc`, AI ise `"ai":true`). Tasarım dili mevcut uygulamalarla aynı olsun (Geist yazı tipi, sade, açık/koyu tema `notlar:theme`).

## Kritik kurallar (haritadan; ayrıntı docs/ dosyalarında)
- Hub'a yeni tam ekran panel eklersen `COVER` seçicisine ekle.
- `fitPal`, `palFix`, `lookExtra` hub (`applyLook`) ve `shared/skin.js`'te AYNI fonksiyon: birini değiştirirsen öbürünü de. `skin.js` değişince uygulamalardaki `skin.js?v=`, `apps/notlar/tasks.js` değişince hub'daki `tasks.js?v=` numarasını artır.
- Başka sitelerin içeriğini okuyan kod `shared/cors.js` (`Cors.get`) kullansın.
- `extensions/appshell-gom`'a site eklerken: rules.json + manifest host_permissions + isaret.js hosts + sürüm artır, `extensions/appshell-gom.zip`'i yeniden üret. Exe'leri değiştirirsen `build.sh` ile yeniden derle.
- `apps/toplanti/` içinde bir dosya değişince `node tools/toplanti-eski/derle.js` çalıştır (eski telefon sürümünü yeniden üretir) ve çıktısını commit'le.
- Yeni uygulamada `node tools/app-pwa.js` çalıştır (manifest + simgeler).
- Kullanıcıya gösterilen değişiklik metni (`audit/log.json` `change`) sade Türkçe.
- **Tarih:** Yenilikler/günlük/not tarihini ASLA tahmin etme ya da ileri atma — `TZ=Europe/Istanbul date` ile bugünü al (kullanıcı Türkiye'de, makine UTC). Windows Git Bash'te TZ çalışmayabilir (UTC basar) → `date -u -d '+3 hours'`. Toplantı `news.js` sürümü `YYYY.MM.DD.NN` (aynı gün sıra no).

## Detaylı bilgi
Bir alana dokunmadan önce ilgili dosyayı Read ile oku (otomatik yüklenmez).
- docs/HUB.md — hub çekirdeği: kamera/galaksi, widget'lar, gömülemeyen uygulamalar, sekmeler, yan yana, açılış animasyonu, komut paleti, yedek, sağ tık, bilgisayara indirme, `window.HUB` köprüsü.
- docs/HUB-ADA.md — canlı ada ve çevresi: uygulama şeridi, şarkı çubuğu, şu an çalan, ada bildirimi/esnemesi/canlı işler, mini pencere, adaya uçma, OS durum çubuğu.
- docs/HUB-PANELLER.md — `ui/` panelleri: kontrol merkezi, Bugün kartı, Yaklaşıyor ekranı, hatırlatıcılar/ntfy, OS özellikleri (osx), başlangıç rehberi.
- docs/TEMA-RENK.md — temalar, tema stüdyosu renk sistemi, ayrıntılar (köşe/çizgi), erişilebilirlik ayarları.
- docs/SHARED.md — `shared/install.js`, `skin.js`, `motion.js`, `cors.js`, `newswatch.js` nasıl çalışır.
- docs/UYGULAMALAR.md — her uygulamanın bir paragraflık haritası; Denetçi'nin kullanıcı testi ve zorlama testleri dahil.
- docs/DENETCI.md — durum gezgini (11 arayüz × 10 durum) ve denetim motorunun katı kuralları.
- docs/ONERILER.md — Öneriler uygulamasının veri biçimi ve yeni araştırma kuralı.
- docs/KARARLAR.md — geçerli tasarım kararlarının tek listesi.
- docs/STANDART.md — kalite standardı ve “inanılmaz katı” Denetçi kuralları.
- docs/OS.md — `ui/osx.js` OS özelliklerinin ayrıntısı.
- docs/JARVIS.md — Jarvis sesli asistanın ayrıntılı belgesi.
- docs/ANALIZ.md — projenin ayrıntılı analiz raporu.
- docs/RAKIP-ANALIZI.md — Toplantı için rakip uygulama karşılaştırması ve önerilen sıra.
