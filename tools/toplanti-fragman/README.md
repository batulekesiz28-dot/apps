# Tanıtım filmi

`apps/toplanti/fragman.mp4` (yatay 1920×1080, siyah bantlı) ve `fragman-dik.mp4` (telefon, 1080×1350) buradan üretilir, 24 kare/sn. Oynatıcı `apps/toplanti/trailer.js`.

**Film (96 sn):** sinema fragmanı. Gece, karanlık bir masa; telefon titrer, arama gelir, herkes ekranda. Kar → kara delik → yanan mesaj → yağmur → ekran paylaşımı → hızlanan planlar → gürültü büyür, tek tıkla sessizlik (“Duyuyor musunuz?”) → patlama → kısa nefes → son yükseliş → fener (LUMEN) → ördek → eser sahipleri. Ekranlardaki görüntü uygulamanın gerçek kaydıdır; oda 3B, ışığı ekranlar verir. Açıklama yazısı yoktur.

## Adımlar

Çalışma klasörü (`W`) depoda değildir.

1. **Kamera ve film kareleri** — `W/kam/` (24 kare/sn, JPEG). `ece` `mert` `can` `deniz` 960×540, `film` 1600×900:
   - `ece`: Caminandes 2, 28 sn'den 5,8 sn, `crop=1500:844:260:120` · `deniz`: Caminandes 3, 75,85'ten 2 sn, `crop=1200:675:420:60`
   - `mert`: Big Buck Bunny (720p), 128'den 16 sn, `crop=900:506:200:180` · `can`: Cosmos Laundromat, 585,9'dan 5,3 sn, `crop=960:540:350:60`
   - `film`: Caminandes 3, 78,95'ten 14 sn · `foto.jpg`: Caminandes 3, 117. sn, `crop=1280:720:500:110`
   - `oyun/0001–0540.jpg` (paylaşılan ekrandaki oyun, hub'ın Asfalt'ı): sunucu 8811 açıkken `node asfalt.js W/kam/oyun_t 0 660`, 100. kareden sonrası alınır.
2. **Uygulama çekimleri** — `cekim.js` gerçek uygulamayı sahte Firestore ile açar ve saati kare kare ilerletir (60 kare/sn, hiç takılma yok). Sahneler `sahneler.js`.
   `python3 -m http.server 8811` (depo kökü) · `KAM=W/kam node cekim.js hepsi W/cek`. Parçalamak için `ZEMIN=koi,retro` / `TASARIM=Neon`. Hızlı bakış: `KABA=30`.
   `kar` ve `delik` yakın planda olduğu için `IMLECSIZ=1` ile çekilir. Çekimde bir panel bir-iki kare boş boyanırsa: `python onar.py W/cek/vox x0 y0 x1 y1`.
3. **Oda** — `python varlik.py W/ph` (eşyalar) · `W/yazi/Geist-*.woff2` (npm `geist`) · `W/node_modules/three` (0.170).
   Kurgu `cekimler.js` (her satır bir plan: süre, kamera, sahne), çizici `sahne.js`.
   Önizleme: `W=W node film.js /tmp/x --olcek .5 --ornek 6 --kare 12,34.5`. Tamamı (dört işlem yan yana, ~30 dk): `for i in 0 1 2 3; do W=W node film.js W/y --ornek 10 --bas 0 --son 96 --kol $i/4 & done; wait` · telefon için `--dik`.
4. **Ses** — `python konusma.py W/konus` (sokak gürültüsü + konuşma) → `node sesisle.js W/konus` (uygulamanın kendi gürültü engellemesi ve ses değiştiricisi) → `python ses.py W/muzik.wav W/ses W/konus W/ses.wav` (`-d` katman dökümü). Saniyeler `cekimler.js` ile aynı.
5. **Birleştir** — `ffmpeg -framerate 24 -i W/y/%05d.jpg -i W/ses.wav -vf "pad=1920:1080:0:138,scale=out_color_matrix=bt709:out_range=tv" -c:v libx264 -preset medium -crf 23 -maxrate 4200k -bufsize 9M -x264-params aq-mode=3 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -movflags +faststart fragman.mp4` (dikte `pad` yok); sonra `trailer.js` `SUR` ve `?v=` artır. Süreler değişirse `trailer.js` `CH/T/END` de değişir.

## Kaynaklar ve lisanslar

- **Müzik:** Peter Fancher, “Your Redemption Is Nigh” (2017) — CC BY-NC 3.0 (jamendo.com/track/1427036). Ticari kullanım yok. Adı filmin sonunda yazar.
- **Karakterler ve birlikte izlenen film:** *Caminandes 2: Gran Dillama*, *Caminandes 3: Llamigos*, *Big Buck Bunny*, *Cosmos Laundromat* — © Blender Foundation, CC BY 3.0 / 4.0. Adları filmin sonunda yazar. Gerçek kişi yok.
- **Eşyalar ve dokular:** Poly Haven (CC0): `varlik.py`. Ekran, telefon, dizüstü, klavye, fare, kupa, kulaklık `sahne.js`'te çizilir.
- **Sesler (freesound.org, CC0; FSD50K üzerinden):** 369839 (telefon titreşimi), 430977 ve 361592 (vuruş), 425694, 425701, 425704, 395264 (geçiş), 378644, 398448, 386379 (ateş), 398737 (yağmur), 413854 (rüzgâr), 406197 (kapı), 212182 (sokak, korna).
- **Konuşmalar:** Common Voice 17 Türkçe (Mozilla, CC0), validation 2197, 1897, 2318, 4865, 5969, 1581.
- **Paylaşılan ekrandaki oyun:** hub'ın kendi oyunu Asfalt (`apps/araba`).
- **Yazı tipi:** Geist — SIL OFL 1.1.
