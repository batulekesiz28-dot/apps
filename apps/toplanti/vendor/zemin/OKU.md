# Kamera arka planı dosyaları

- `yatay.bin` (256×144), `kare.bin` (256×256) — Google **MediaPipe Selfie Segmenter** ağırlıkları, 16 bit. Lisans: Apache 2.0 (https://www.apache.org/licenses/LICENSE-2.0). Biçimi değiştirildi; dönüştürücü: `tools/toplanti-zemin/model.py`.
- `zemin.wasm`, `zemin-r.wasm` — kendi motorumuz (`tools/toplanti-zemin/zemin.c`, `build.sh`). `zemin-r` relaxed SIMD'li.
- `loft|oda|kafe|gol|agac.webp` ve küçükleri (`-k`) — Poly Haven HDRI'lerinden kesildi (brown_photostudio_02, photo_studio_loft_hall, comfy_cafe, lakeside_sunrise, green_sanctuary). Lisans: CC0.
