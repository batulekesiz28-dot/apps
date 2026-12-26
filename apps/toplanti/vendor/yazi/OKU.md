`deneme.pcm` — çok doğru altyazının kurulum sonrası kendini sınaması (16 kHz, 16 bit, tek kanal, 2,5 sn: “Araba çarptığında”).
Kaynak: Google FLEURS Türkçe, CC BY 4.0 (huggingface.co/datasets/google/fleurs), kırpıldı ve sesi yükseltildi.
Model repoda DEĞİL: Whisper large-v3-turbo (OpenAI, MIT), kullanıcının bilgisayarına huggingface.co/onnx-community'den iner. Motor Transformers.js (Apache-2.0) ve ONNX Runtime Web (MIT), jsdelivr'den.

## Akan altyazı (akar.js)
Model `mihuai/turkish-stt-66m-v2` (Hunters AI / mihu, 66 M parametre, int8, 70 MB). **Repoda DEĞİL**, huggingface.co'dan sabit sürümle iner. Lisans: mihu Community License 1.0 (https://huggingface.co/mihuai/turkish-stt-66m-v2/blob/main/LICENSE).
Şartları: kişisel kullanım serbest; “Powered by mihu” görünür yerde durmalı (Ayarlar › Altyazı, SİLME); dosyaları yeniden dağıtma (repoya koyma); çıktısıyla rakip model eğitme.
Motor `onnxruntime-web` 1.27 (Microsoft, MIT), jsdelivr'den. Özellik çıkarımı ve ışın araması kendi kodumuz (`akar-isci.js`), sherpa-onnx ile birebir aynı sonucu verdi.
