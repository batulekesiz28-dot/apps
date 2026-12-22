# Masa Klavyesi
- index.html ve style.css ile kamera, Türkçe Q tuşları, metin ve ayarlar. AppShell teması shared/skin.js ile gelir. Yazı ve görüntü saklanmaz. klavye:settings yalnızca tarayıcıdaki ayarlar ve dört köşe.
- app.js içinde start/stop kamera ömrünü, draw ve edit hizalamayı yönetir. İlk açılışta jsDelivr üzerinden MediaPipe Tasks Vision ve Google Storage üzerinden Hand Landmarker modeli yüklenir. İki elin işaret parmakları (8) ekranda izlenir. Basış ve dokunma aynı press yolunu izler.
- motion.js project birim dikdörtgeni seçilen dörtgene taşır. Stroke kısa iniş ve geri dönüşte en alt noktadaki tuşu seçer. Kamera hafif eğik olmalı, tam tepeden görüntüde düşey hareket küçük kalabilir. Tek kamerayla gerçek yüzey teması ölçülmez.
- Deneme için kökten node apps/klavye/motion.test.mjs (Node 22.7+) ve python3 audit/run.py klavye. Kamerada parmak sabitken harf çıkmamalı, masaya kısa vuruşta tek harf gelmeli. Kamera iznini reddetmeyi ve kapatmayı da dene.
