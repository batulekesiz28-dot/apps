# Tanıtım filminin sesi

`apps/toplanti/fragman.mp3` buradan üretilir (müzik + geçiş efektleri, filmin saniyelerine göre).

- **muzik.ogg** — bu proje için üretildi: ACE-Step 1.5 (MIT lisanslı açık müzik modeli), yerelde, işlemcide. İstek: “Uplifting future bass and melodic house instrumental, bright plucks, lush sidechained chords, crisp claps, deep sub bass, catchy hook melody, euphoric drop, clean modern production, energetic app commercial, no vocals”, 120 BPM, Fa majör, 116 sn, tohum 11. Hazır şarkı ya da örnek (sample) paketi kullanılmadı.
- Altı adaydan seçildi: ses kalitesi puanı (Audiobox Aesthetics) hepsinde yakındı; tekrar ölçümünde bölümleri gerçekten değişen (sakin bölümü ve son yükselişi olan) buydu.
- **mix.py** — müziği keser, efektleri üretir (hışırtı, vuruş, yükseliş, çakmak), sesi eşitler.

```bash
python3 mix.py muzik.ogg cikti.wav .023 120.06
ffmpeg -i cikti.wav -c:a libmp3lame -b:a 160k -ar 44100 ../../apps/toplanti/fragman.mp3
```

Film değişirse: `trailer.js` `CH`/`HITS`/`END` ile `mix.py` `KES`/`WH`/`IM` aynı saniyelerde kalmalı; sonra `fragman.mp3?v=` artırılır.
