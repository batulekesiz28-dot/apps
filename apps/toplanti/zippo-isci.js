/* 🔥 Zippo ressamı — işçi (2026-12-25, telefon akıcılığı): oymalı bir çakmağın gövdesi + kapağı ilk kez çizilirken yavaş telefon çeyrek saniye donuyordu
   (ilk mesaj silmede ve Zippo ayar sayfasında, orada 49 resim art arda). Parçalar burada, arkada çizilir; sayfa hazır resmi alıp sadece basar (`ZipModel.koy`).
   Çizim kodu burada YOK: zippo-model.js + zippo-oyma.js'in aynısı yüklenir. İsteyen, sıraya koyan ve işçi yoksa eski yoldan (sayfada) çizen: zippo.js `RES`.
   Bu dosya zippo.js'in ?v='siyle iner → burası değişince zippo.js'in sayısı da artar. */
self.window=self;self.document={createElement:()=>new OffscreenCanvas(1,1)};
self.onmessage=e=>{const m=e.data;try{
  if(m.dosya){importScripts(...m.dosya);Object.assign(ZipModel.ART,m.art);return}
  const r=['b','l'].map(k=>ZipModel.yap(k,m.Z,m.res,m.ink).transferToImageBitmap());postMessage({r},r)}catch(x){postMessage({hata:String(x)})}};
