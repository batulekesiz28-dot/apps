# DEVİR NOTU — iki Claude hesabı arasında köprü

> Kullanıcının iki Claude hesabı var; biri limite yaklaşınca öbürüne geçer. Hesaplar birbirinin
> konuşmasını görmez — **ortak hafıza bu repo**. Uzun süreli bilgi `CLAUDE.md` (harita + kurallar),
> `docs/KARARLAR.md` ve `audit/log.json`'da. Bu dosya sadece **“şu an nerede kaldık”** içindir: kısa tut,
> her anlamlı adımdan sonra güncelle (eskiyi sil, üstüne yazma — geçmiş zaten git'te).

**Son güncelleme:** 2026-12-06 (Hesap B, devralırken yazıldı)
**Son commit:** `28289cf` — Toplantı: bildirim aktarıcısı kuruldu (relay.json, KV kimliği)

## Şu an üzerinde çalışılan
**Toplantı** (`apps/toplanti`) — Teams/Zoom benzeri görüntülü görüşme + sohbet uygulaması. Hata düzeltme aşaması.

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
- GIF araması için kullanıcının ücretsiz GIPHY anahtarı girmesi gerekiyor.

## Sıradaki adım
- Kullanıcıya hangi hatanın hâlâ sürdüğünü sor / kullanıcının yeni bildirdiği hatadan devam et.

## Token tasarrufu ayarları
- Kullanıcının bilgisayarında (`%USERPROFILE%\.claude\settings.json`) RTK kancası + caveman eklentisi var; aynısı repoda `.claude/settings.json`.
- Bulut oturumunda `rtk` kurulu değilse: `cargo install --locked --git https://github.com/rtk-ai/rtk rtk` (~4 dk; crates.io'daki “rtk” BAŞKA proje, `rtk gain` çalışmalı). Kurulu değilken kanca hata verir ama komutları engellemez.

## Bu dosyayı ne zaman güncelle
- Her commit'te (bir satır bile olsa) — limit aniden dolabilir.
- Kullanıcı **“limit doluyor, devir yap”** derse: yarım işi çalışır hâlde bırak, bu dosyayı eksiksiz yaz, commit + push, kullanıcıya öbür hesapta yazacağı cümleyi ver:
  > “HANDOFF.md ve CLAUDE.md'yi oku, kaldığımız yerden devam et.”
