# Claude Klavye — harita

Boş masa klavye olur: kamera elleri görür, masaya vurulan parmak harfe çevrilir. (ChatGPT/Codex aynı fikri ayrı yapıyor; onun klasörüne dokunma.)

- `cekirdek.mjs` — tarayıcısız beyin. `KEYS` Türkçe Q (1 birim = 19 mm). `place(hs,W,H)`: 8 parmak ucu A S D F · J K L Ş → kameranın masaya göre duruşu (en küçük kare, 6 bilinmeyen) → 4 köşe + `down` (inişin görüntüdeki yönü) + `vis` (iniş ne kadar görünüyor; tepeden bakınca ~0). `sides`: sol/sağ el modelin etiketinden değil yerinden.
- `Taps`: parmak ucu işareti = görüntüde masa yönünde iniş + avuç düzlemine göre bükülme (`vis`'e göre karışır). Vuruş = hızlı iniş + ani duruş; güçlüyse hemen, zayıfsa parmak kalkınca. Komşu parmaklardan en güçlüsü sayılır. Eşik parmağın kendi titremesinin (`G.n`) altına inmez. `sound(t)`: masadaki tık (AudioWorklet `WK`), güven `tr` kendini ayarlar.
- `cand` tuş olasılıkları → `Words.fix` boşlukta en olası kelime (±1 harf, noktasız yazım) · `more` tamamlama · `learn` kişisel kayma (`claude-klavye:off`).
- `uygulama.mjs` — durumlar `idle → load → yer → yaz`. MediaPipe HandLandmarker CDN'den (Dudak ile aynı sürüm). `turn` karşıdaki kamerada görüntüyü 180° çevirir, `fit` klavyeye yakınlaşır, köşeler/klavye sürüklenir. Test kancası `window.__ck`.
- `tr.txt` / `en.txt` — sıklık sırasıyla kelimeler. Kaynak: hermitdave/FrequencyWords (OpenSubtitles 2018), CC BY-SA 4.0; ayıklandı ve kısaltıldı.
- Test: `node tools/claude-klavye/test.mjs [-v]` (sanal elle isabet tablosu, `sanal-el.mjs`) · `node tools/claude-klavye/ekran.js [--png=] [--mp=]` (sunucu 8766; `--mp` gerçek MediaPipe + sahte kamera). Eşik değiştirince ilkini mutlaka çalıştır.
- Bilinen sınır: tam tepeden bakan kamerada dokunuş görünmez. Tarayıcı başka programlara yazamaz, metin kopyalanır. Gerçek masada ölçülmedi.
