# Tanıtım filmi

`apps/toplanti/fragman.mp4` (yatay 1920×1080, 60 kare/sn) ve `fragman-dik.mp4` (telefon, 1080×1350) buradan üretilir. Oynatıcı `apps/toplanti/trailer.js`.

**Film (77 sn):** uygulamanın kendi ekranı, baştan sona gerçek kayıt. Yaz, gönder, cevaplar → telefon ve bilgisayar aynı anda → fotoğraf, anket, plan → sohbette oyun → görüntülü arama → birlikte film, canlı altyazı → beyaz tahta → yanan mesaj → arka plan seçici → müzik dönünce arka planlar vuruşta değişir → kendi arayüzün → fener (LUMEN). Ekranda aynı anda tek kısa cümle; o an görünen özelliğin adı, slogan değil.

## Adımlar

Çalışma klasörü (`W`) depoda değildir.

1. **Kamera ve film kareleri** — `W/kam/` (24 kare/sn, JPEG). `ece` `mert` `can` `deniz` 960×540, `film` 1600×900:
   - `ece`: Caminandes 2, 28 sn'den 5,8 sn, `crop=1500:844:260:120` · `deniz`: Caminandes 3, 75,85'ten 2 sn, `crop=1200:675:420:60`
   - `mert`: Big Buck Bunny (720p), 128'den 16 sn, `crop=900:506:200:180` · `can`: Cosmos Laundromat, 585,9'dan 5,3 sn, `crop=960:540:350:60`
   - `film`: Caminandes 3, 78,95'ten 14 sn · `foto.jpg`: Caminandes 3, 117. sn, `crop=1280:720:500:110`
2. **Uygulama çekimleri** — `cekim.js` gerçek uygulamayı sahte Firestore ile açar ve saati kare kare ilerletir (60 kare/sn, hiç takılma yok). Sahneler `sahneler.js`.
   `python3 -m http.server 8811` (depo kökü) · `KAM=W/kam node cekim.js hepsi W/cek`. Parçalamak için `ZEMIN=koi,retro` / `TASARIM=Neon`. Hızlı bakış: `KABA=30`.
3. **Kurgu** — `CEK=W/cek YAZI=<Geist woff2 klasörü> node film.js [--dik] [--bas ölçü] [--son ölçü] [--her n] W/kare`. Zaman çizelgesi `kurgu.html` (birim ölçü; kesmeler vuruşta; hızlı kamerada gerçek hareket bulanıklığı). Geist: npm `geist` paketi.
4. **Ses** — `python ses.py W/muzik.wav W/ses W/ses.wav`.
5. **Birleştir** — `ffmpeg -framerate 60 -i W/kare/%05d.jpg -i W/ses.wav -c:v libx264 -crf 21 -maxrate 5M -bufsize 10M -pix_fmt yuv420p -vf scale=out_color_matrix=bt709:out_range=tv -c:a aac -b:a 192k -movflags +faststart fragman.mp4`; sonra `trailer.js` `SUR` ve `?v=` artır. Bölüm saniyeleri değişirse `trailer.js` `CH/T/END` de değişir.

## Kaynaklar ve lisanslar

- **Müzik:** Tours, “Enthusiast” — CC BY 3.0 (freemusicarchive.org/music/Tours/Enthusiast). Adı filmin sonunda yazar.
- **Karakterler ve birlikte izlenen film:** *Caminandes 2: Gran Dillama*, *Caminandes 3: Llamigos*, *Big Buck Bunny*, *Cosmos Laundromat* — © Blender Foundation, CC BY 3.0 / 4.0. Adları filmin sonunda yazar. Gerçek kişi yok.
- **Sesler (freesound.org, CC0; FSD50K üzerinden):** 378644 (çakmak), 398448 (kibrit), 410427 (yazma). Bildirim sesleri uygulamanın kendi notaları.
- **Yazı tipi:** Geist — SIL OFL 1.1.
