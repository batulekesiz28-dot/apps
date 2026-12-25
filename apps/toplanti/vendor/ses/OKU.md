# “Sesimi düzelt” dosyaları

- `model.bin` — **NVIDIA Real-time RE-USE** ağırlıkları (https://huggingface.co/nvidia/Real-time_RE-USE), ilk 4 katman + 4. çıkışın çözücüleri, 16 bit. Copyright (c) 2025, NVIDIA CORPORATION. Dönüştürücü: `tools/toplanti-ses/agirlik.py`.
- `ses.wasm`, `ses-r.wasm` — kendi motorumuz (`tools/toplanti-ses/ses.c`), akış NVIDIA'nın `online_inference.py`'siyle aynı. `ses-r` FMA'lı.
- **Lisans:** ağırlıklar NVIDIA One-Way Noncommercial License (`LICENSE-NVIDIA.txt`): yalnız ticari olmayan kullanım; dağıtırken lisans metni ve telif satırı kalır.
- Makaleler: arXiv 2606.25621, 2603.02641.
