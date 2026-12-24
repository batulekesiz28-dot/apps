# Tanıtım filmi

`apps/toplanti/fragman.mp4` (yatay 1920×1080) ve `fragman-dik.mp4` (telefon, 1080×1350) buradan üretilir. Oynatıcı `apps/toplanti/trailer.js`.

**Hikâye (~90 sn):** cuma akşamı → Can pasta mesajını yanlış gruba yazar → mesaj yanarak silinir → “Ece’siz” grubunda plan → hep birlikte film → herkes “uykum geldi” der → gece yarısı doğum günü → “kapıyı aç” → mum üflenir. Ekranda slogan yok; bütün yazılar uygulamanın kendi mesajları.

## Adımlar

Çalışma klasörü (`W`) depoda değildir; büyük dosyalar orada durur.

1. **Uygulama çekimleri** — `cekim.js` gerçek uygulamayı sahte Firestore ile açar ve saati kare kare ilerletir (30 kare/sn, hiç takılma yok). Sahneler ve konuşmalar `sahneler.js`.
   `python3 -m http.server 8811` (depo kökü) · `FILM_KARE=W/film node cekim.js hepsi W/c` · telefon sürümü: `DIK=1 … node cekim.js gorusme,hava,dogum W/cd`
2. **3B çekimler** — `3b/oda.py` + `cekim_*.py`, Blender 5 (Cycles): `blender -b -P oda.py -- acilis W/r/acilis 1 247 6 1280 18` · `film … 1 181 10` · `pasta W/r/pasta_oda 1 271 10 1280 18 oda` ve `… pasta_mum … mum` (mum ışığı ayrı, kurguda titrer ve söner). `MASKE=1` pencerenin dışını, `IZ=1` ekran/pencere/alev koordinatlarını verir.
3. **Kurgu** — `kurgu.py W cikti.mp4 [--dik] [--foto 3,12 klasör]`: ara kareler optik akışla, şehir ışıkları, kar, alev, alan derinliği, gren. Kesmeler müziğin ölçüsünde (`olcu(n)`).
4. **Ses** — `ses.py W film.wav`: müzik + gerçek ses kayıtları + uygulamanın kendi bildirim notaları.
5. **Birleştir** — `ffmpeg -i cikti.mp4 -i film.wav -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart fragman.mp4`, sonra `trailer.js` `SUR` ve `?v=` artır. Bölüm saniyeleri değişirse `trailer.js` `CH/T/END` de değişir.

## Kaynaklar ve lisanslar

- **Müzik:** Broke For Free (Tom Cascino), “Night Owl”, *Directionless EP* — CC BY 3.0. Adı filmin sonunda yazar.
- **Akşam izlenen film:** *Sintel* — © Blender Foundation, durian.blender.org — CC BY 3.0. Adı filmin sonunda yazar.
- **3B modeller, dokular, ışık haritaları:** Poly Haven — CC0. Kişi resimleri de Poly Haven fotoğraflarından kırpıldı (gerçek kişi yok).
- **Sesler (freesound.org, CC0; FSD50K üzerinden):** 369839 (telefon titreşimi), 378644 (çakmak), 398448 (kibrit), 406648 (mum üfleme), 402443 (kapı), 394175 (havai fişek), 410427 (yazma).
