# Claude Göz — harita

Standart kamerayla göz takibi: baktığın yeri ekranda bir nokta gösterir. Sayfa tek başına (tam ekranda) çalışır; `download/ClaudeGoz.exe` aynı sayfayı WebView2'de açıp noktayı bütün pencerelerin üstüne çizer.

- `cekirdek.mjs` — tarayıcısız beyin (Node'da test edilir):
  - `irisBul`: iris merkezini görüntüden piksel altı bulur (Daugman çember türevi, kapağın örttüğü yaylar sayılmaz). MediaPipe'ın kendi iris noktası dikeyde neredeyse kıpırdamaz, ona güvenme.
  - `isin`: 3B göz modeli (kafa duruşu + göz küresi + kappa + ekran düzlemi, 17 parametre). `Model.fit`: önce bu model (LM), sonra göz yaması + kapak + kafa ölçüleriyle ridge düzeltme; güven katsayısını hedefleri tek tek dışarıda bırakıp seçer, işe yaramazsa eklemez.
  - `Kirpma`: açıklık kişinin kendi açıklığına göre; kırparken nokta kilitlenir, son 70 ms geri alınır. `Suzgec`: sabitken ortalama uzar, sıçrayınca beklemeden geçer. `Kayma`: tıklanan yere bakıldığı varsayımıyla küçük düzeltme (kaydedilmez). `ayikla`: kötü kalibrasyon kareleri.
- `plan.mjs` 13 nokta + baş hareketi (yaw, pitch) + 5 sınav noktası. `isci.mjs` öğrenmeyi ayrı iş parçacığında yapar.
- `uygulama.mjs` durumlar `bos → yuk → yer → kal → son → can`. **MediaPipe `numFaces:2` bilerek:** tek yüzde noktaları kendi yumuşatıyor, göz geriden geliyor (hata iki kat). Kareler `MediaStreamTrackProcessor`'dan okunur (gizli pencerede de sürer). Kayıtlar `claude-goz:ayar`, `claude-goz:set`. Kanca `window.__goz`.
- `tools/goz-exe/` Go: `nokta.go` katmanlı pencere, `main.go` köprü (`gozNative` / `__gozOlay`), tepsi, Ctrl+Alt+G. WebView2 katmanı `tools/toplanti-exe/wv2` ile ortak. Değişince `build.sh`. `--deneme` yalnız noktayı 5 sn gezdirir (Wine'da denendi).
- Test: `tools/claude-goz/ekran.js` (uçtan uca), `kayit.js` + `olcum.mjs` (isabet tablosu), `sanal-yuz.mjs` (nereye baktığı belli 3B yüz).
- Ölçüm (sanal yüz, gerçek insan DEĞİL): süzülmüş ortalama 0,4–0,6 cm, baş gezinirken 0,5–1,2 cm, gecikme 0–1 kare. Gerçek yüz, gözlük ve gerçek Windows'ta gizli pencere denenmedi.
