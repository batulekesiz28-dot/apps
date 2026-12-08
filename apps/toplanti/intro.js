/* Açılış animasyonu — Origo logosu (kullanıcının iki görselinden BİREBİR: yapraklar ve “Origo” yazısı resimden vektöre izlendi,
   veriler PET/WORD; merkez 0,0 = yaprak arası boşlukların kesiştiği nokta).
   6 farklı açılış (STY), hepsi aynı son görüntüde biter: logo turkuaz/bakır + “Origo” + köşe daireleri; sonra açılır, uygulama görünür.
     cizgi    Işık çizgileri — 4 çizgi (2 soldan 2 sağdan) süzülüp yaprakları çizer (ilk sürüm, varsayılan)
     kose     Dört köşeden — yapraklar ekranın köşelerinden dönerek uçup birleşir, harfler yukarıdan düşer
     cekirdek Çiçek açar — ortada ışık atar, şok dalgası, yapraklar merkezden dönerek açılır, harfler ortadan yayılır
     tarama   Işık perdesi — dikey ışık şeridi soldan sağa geçip logoyu ortaya çıkarır
     toz      Yıldız tozu — dağınık tanecikler toplanıp logonun ve yazının kenarlarını oluşturur, sonra dolar
     murekkep Kalemle çizim — yapraklar ve harfler ince kalemle çizilip boyanır
     lumen    Fener (2026-12-08, VARSAYILAN — kullanıcı istedi): kendi logosu/sahnesi `lumenBuild`/`lumenRun`, en son ışık yavaşça yanar, altında LUMEN
   2026-12-10: HER AÇILIŞTA LUMEN (tercih artık kullanılmıyor). Eski not — seçim `toplanti:intro` = stil (varsayılan 'lumen') | 'rnd' ( — her açılışta farklı, son oynayan `toplanti:intro:last`) | 'off'; ayar ekranı look.js “Açılış”.
   Her açılışta oynar (sekme arkadayken açıldıysa ya da Ayarlar’da animasyon kapalıysa oynamaz; hareketi azalt açıksa sakin sürüm). Tık, dokunuş ya da tuş geçer.
   Bütün hareket WAAPI + transform/opacity (dolgu renkleri, çizgi çizimi, kırpma hariç) → 60 kare/sn.
   API: Intro.play(stil?) (önizleme), Intro.STY [[kimlik,ad,açıklama]], Intro.pref()/setPref(v), Intro.seek(ms) (test: o ana sarar, durdurur). */
(()=>{
  const OFF=()=>document.documentElement.dataset.motion==='off',CALM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS='http://www.w3.org/2000/svg';
  const EO='cubic-bezier(.22,1,.36,1)',EIO='cubic-bezier(.65,0,.35,1)',EIN='cubic-bezier(.55,0,.75,.2)',GLIDE='cubic-bezier(.45,.05,.25,1)';
  const OUTMS=760;
  /* yaprak sırası: sol üst, sağ üst, sol alt, sağ alt. Renkler resimlerden örneklendi: [açık uç, koyu uç] — önce mor, sonra turkuaz/bakır */
  const PUR=[['#A57AF5','#4B14A3'],['#2E0C66','#7A35EC'],['#22074A','#6A2CD0'],['#B88CFA','#351371']];
  const FIN=[['#A8E6DA','#3F8A82'],['#4A2C1B','#B07651'],['#143030','#43827A'],['#E6B385','#4E2F1E']];
  const GD=[[-22,-160,-137,-5],[13,-160,123,-45],[-147,10,-17,155],[163,15,13,155]]; /* degrade yönleri (resimdeki ışık) */
  const SG=[[-1,-1],[1,-1],[-1,1],[1,1]];
  const INK='#F3E9DA';
  /* cizgi: süzülen çizgilerin geldiği yer — sol yapraklara soldan, sağdakilere sağdan, farklı yüksekliklerden */
  const FROM=[[-1500,-250],[1500,-330],[-1500,290],[1500,210]];
  /* logo verisi: resimden izlenen yollar (merkez 0,0; yapraklar dış yan uçtan başlar, önce dış kenar) */
  const PET=["M-177.2,-6.0 -175.8,-11.0 -170.6,-23.0 -162.8,-35.0 -153.0,-46.7 -129.0,-68.1 -91.9,-96.0 -68.9,-115.0 -25.0,-155.9 -5.9,-171.0 -5.0,-171.8 -4.0,-171.4 -3.1,-169.0 -3.5,-95.0 -8.1,-77.0 -14.2,-63.0 -18.0,-56.0 -20.0,-54.1 -21.1,-51.0 -34.0,-36.0 -49.0,-23.6 -66.0,-13.4 -80.0,-7.8 -84.6,-7.0 -89.0,-5.3 -103.0,-3.2 -172.0,-3.0 -175.0,-3.2 -176.4,-4.0Z", "M174.8,-5.0 174.0,-7.0 171.0,-8.5 170.0,-9.9 163.3,-14.0 148.0,-25.0 133.0,-37.9 115.0,-56.9 110.0,-64.3 104.6,-70.0 93.7,-86.0 91.5,-88.0 81.0,-104.3 77.0,-112.0 67.0,-125.5 65.8,-128.0 52.0,-142.5 42.0,-151.4 26.0,-162.4 9.0,-170.5 6.0,-171.4 4.2,-171.0 3.2,-169.0 2.9,-105.0 3.4,-96.0 5.5,-86.0 8.2,-77.0 12.9,-66.0 20.9,-52.0 33.8,-36.0 54.0,-19.5 71.0,-10.4 87.0,-5.4 97.0,-3.5 105.0,-2.8 164.0,-3.0 171.0,-2.3 174.4,-4.0Z", "M-174.6,5.0 -173.5,6.0 -170.9,8.0 -166.0,10.2 -159.4,16.0 -150.1,22.0 -149.0,23.9 -146.7,25.0 -145.0,27.1 -136.8,33.0 -118.1,51.0 -102.0,70.4 -66.6,120.0 -49.0,139.0 -37.0,149.2 -24.0,158.2 -8.0,166.4 -5.0,167.4 -4.0,166.9 -3.1,163.0 -3.0,103.0 -5.0,89.0 -7.6,79.0 -18.0,56.7 -20.0,55.1 -25.3,47.0 -34.0,36.8 -54.0,20.3 -70.0,11.8 -87.0,5.8 -107.0,3.3 -171.0,3.1 -174.2,4.0Z", "M175.8,5.0 173.6,15.0 170.6,23.0 166.8,30.0 156.7,45.0 148.0,54.4 132.0,68.6 109.0,85.5 91.6,96.0 64.6,115.0 38.8,137.0 20.0,154.9 8.0,164.5 5.0,166.2 4.0,166.0 3.1,163.0 2.8,152.0 2.6,103.0 3.3,95.0 4.1,89.0 8.5,75.0 17.5,57.0 23.9,48.0 32.4,38.0 40.0,30.9 57.0,18.2 70.0,11.4 82.0,6.9 92.0,4.2 102.8,3.0 174.0,2.5Z"];
  const WORD=["M-213.2,181.0 -196.0,180.4 -182.0,181.9 -166.0,185.6 -148.3,193.0 -134.0,202.0 -124.5,211.0 -117.9,219.0 -111.6,231.0 -107.9,245.0 -107.5,256.0 -108.4,264.0 -109.8,269.0 -114.5,280.0 -121.0,289.8 -134.0,302.7 -142.0,308.2 -156.0,315.5 -169.0,320.2 -190.0,324.1 -213.0,324.1 -229.0,321.7 -239.0,319.1 -255.0,312.2 -269.2,303.0 -276.0,296.8 -283.5,288.0 -290.1,277.0 -294.2,264.0 -295.0,256.0 -294.7,246.0 -293.4,239.0 -290.7,231.0 -287.9,225.0 -282.5,217.0 -275.5,209.0 -269.9,204.0 -261.0,197.5 -253.0,192.8 -235.0,185.6 -223.0,182.5ZM-206.1,200.0 -198.0,199.9 -182.0,201.6 -166.0,206.1 -158.0,209.8 -150.0,214.5 -138.7,225.0 -133.2,233.0 -130.0,241.0 -128.7,249.0 -129.5,261.0 -132.5,270.0 -137.6,278.0 -148.0,288.3 -154.0,292.4 -166.0,298.6 -174.0,301.6 -190.0,304.9 -207.0,305.4 -223.0,303.2 -239.0,298.1 -253.0,290.2 -261.0,283.1 -269.5,272.0 -272.7,264.0 -274.2,254.0 -274.0,249.0 -272.4,241.0 -267.4,231.0 -259.4,221.0 -249.0,212.9 -237.0,206.7 -221.0,201.7Z", "M-48.4,219.0 -38.0,218.8 -20.0,222.5 -20.0,241.8 -21.0,242.3 -30.0,239.6 -36.0,238.6 -47.0,238.6 -53.0,239.9 -58.0,241.8 -61.0,243.5 -66.0,247.9 -71.0,257.0 -72.8,265.0 -73.0,321.0 -75.0,322.0 -93.0,321.9 -93.1,265.0 -91.6,255.0 -89.6,249.0 -85.5,241.0 -82.0,236.0 -79.0,232.6 -73.0,227.9 -61.0,221.8Z", "M8.5,188.0 19.0,189.4 19.7,190.0 21.0,197.0 20.6,202.0 18.3,206.0 15.9,208.0 12.0,209.6 6.0,209.4 3.0,208.1 -0.1,205.0 -1.4,201.0 -1.2,196.0 -0.1,193.0 3.0,189.9ZM-0.2,223.0 19.0,222.6 20.1,224.0 20.0,321.0 19.0,322.0 1.0,322.2 0.0,322.1 -0.5,321.0Z", "M87.3,220.0 99.0,219.1 114.0,220.9 125.7,225.0 134.0,229.7 140.7,235.0 149.4,245.0 154.0,254.0 156.7,265.0 157.0,320.0 155.2,330.0 153.0,336.0 146.0,346.6 140.8,352.0 132.0,358.3 122.0,363.4 106.0,367.2 94.0,367.5 83.0,366.1 67.0,360.5 59.0,355.3 52.1,349.0 48.1,344.0 45.1,337.0 63.0,330.7 66.7,337.0 68.6,339.0 79.0,345.3 91.0,348.3 106.0,348.2 116.0,345.2 123.5,341.0 128.9,336.0 134.5,328.0 135.6,325.0 136.7,320.0 137.0,304.9 136.0,304.5 126.0,312.2 122.0,314.3 111.0,318.1 99.0,319.8 86.8,319.0 75.0,316.1 67.0,312.7 61.1,309.0 55.0,304.5 49.5,299.0 42.7,288.0 40.0,280.0 39.1,272.0 39.4,265.0 41.0,257.0 48.0,243.0 56.0,234.4 65.0,227.9 75.0,223.3ZM88.6,239.0 101.0,238.2 106.0,238.6 114.0,240.8 120.0,243.6 124.0,246.4 127.0,249.0 133.3,257.0 136.0,263.0 136.8,268.0 136.9,272.0 135.6,278.0 134.0,281.7 130.4,287.0 122.0,294.4 114.0,298.3 106.0,300.3 98.0,300.9 91.0,300.4 83.0,298.6 75.0,294.9 67.0,288.7 63.9,285.0 61.3,280.0 59.6,272.0 59.7,265.0 62.5,257.0 67.0,250.6 73.0,245.5 80.0,241.6Z", "M222.8,217.0 235.0,216.3 248.0,217.9 258.0,221.1 267.3,226.0 274.0,231.2 281.0,238.0 287.8,249.0 290.7,257.0 292.1,265.0 291.5,280.0 289.1,288.0 285.3,296.0 279.3,304.0 270.5,312.0 266.0,315.2 258.0,319.2 250.0,322.2 237.0,324.3 227.0,324.3 215.0,322.2 209.0,320.3 203.0,317.5 194.2,312.0 184.3,302.0 179.7,296.0 177.6,292.0 175.9,288.0 173.8,280.0 173.1,269.0 174.8,257.0 177.7,249.0 182.5,241.0 189.7,233.0 198.6,226.0 211.0,219.9ZM226.4,236.0 234.0,235.6 242.0,236.5 254.0,240.9 261.0,246.0 265.0,250.2 269.5,257.0 271.3,263.0 271.6,276.0 270.7,280.0 266.6,288.0 258.0,296.7 250.0,301.5 242.0,304.2 234.0,305.3 227.0,305.0 219.0,303.2 211.0,299.9 204.5,295.0 199.8,290.0 195.6,283.0 193.7,277.0 193.4,268.0 194.5,262.0 197.5,255.0 201.6,249.0 207.0,243.9 211.0,241.3 219.0,237.6Z"];

  /* ── LUMEN (kullanıcının fener görselinden potrace ile izlendi; merkez 0,0 = fenerdeki ışık yuvarlağı) ──
     LW beyaz gövde parçaları (alttan üste sıralı; hepsi birlikte evenodd = korkuluk boşlukları), LG fener camları. Işık huzmeleri elle (görseldeki kenarlar uzatıldı). */
  const LW=["M-205.6,345.9C-182.5,312.9 -152.9,287.4 -116.0,268.8C-109.7,265.6 -105.0,263.0 -105.5,263.0C-107.8,263.0 -134.3,270.1 -144.4,273.4C-157.1,277.6 -181.5,289.1 -190.2,295.1C-193.5,297.3 -196.4,298.9 -196.7,298.6C-197.7,297.7 -189.8,284.1 -184.5,277.8C-159.9,247.8 -95.5,219.6 -20.0,205.5L-6.5,203.0L-31.0,203.5C-58.5,204.0 -79.1,205.8 -102.0,209.6C-154.8,218.3 -194.1,236.4 -204.4,256.7C-206.4,260.7 -207.0,264.9 -213.0,316.0C-215.7,339.4 -218.2,360.5 -218.5,363.0L-219.0,367.5L-215.3,361.1C-213.3,357.5 -208.9,350.7 -205.6,345.9Z", "M199.9,256.2C205.5,247.0 208.0,239.1 208.7,228.8C210.4,203.7 198.3,184.5 168.5,165.0C151.9,154.1 120.5,141.2 95.5,134.9C91.1,133.8 85.8,132.4 83.8,131.9L80.0,130.9L80.0,120.0C80.0,113.9 80.3,109.0 80.8,109.0C81.2,109.0 86.3,110.1 92.2,111.5C110.3,115.6 136.2,124.7 151.5,132.4L165.5,139.5L165.8,146.2L166.1,152.9L171.0,156.4L176.0,160.0L176.0,126.4C176.0,94.1 175.9,92.6 173.9,89.4C170.9,84.5 162.2,77.1 153.0,71.6C145.9,67.4 119.0,55.4 119.0,56.5C119.0,56.7 115.5,55.8 111.2,54.4C95.8,49.6 70.1,43.8 52.0,41.1C34.8,38.5 4.1,36.8 -13.1,37.4C-31.5,38.1 -57.2,40.3 -67.5,42.0C-87.3,45.5 -110.8,50.5 -118.9,53.1C-122.4,54.2 -125.5,54.9 -125.8,54.6C-126.5,53.8 -126.2,42.6 -125.0,31.0C-124.5,25.8 -123.6,14.1 -123.0,5.0C-122.5,-4.1 -121.8,-15.1 -121.5,-19.5L-121.0,-27.5L-126.0,-22.0C-128.8,-19.0 -131.7,-15.4 -132.4,-14.0C-133.2,-12.6 -134.1,-6.8 -134.5,-1.0C-135.7,16.9 -139.8,59.1 -140.4,59.7C-140.7,60.0 -144.6,61.7 -149.0,63.6C-174.2,73.9 -200.0,92.9 -201.4,102.3C-201.7,104.0 -202.8,117.4 -204.0,132.0C-207.0,171.3 -206.0,167.0 -214.0,172.9C-228.9,184.0 -240.2,199.8 -243.0,213.7C-244.6,221.2 -243.7,231.7 -240.9,240.0L-238.6,246.5L-237.4,239.1C-235.5,228.2 -231.0,219.9 -222.1,210.9C-178.9,167.7 -65.6,144.2 39.5,156.6C85.0,161.9 120.5,171.7 152.2,187.6C175.0,199.0 189.3,211.0 195.2,223.6C200.3,234.5 200.4,249.8 195.4,261.8C194.0,265.0 196.2,262.3 199.9,256.2Z", "M-195.0,154.5C-195.0,148.1 -194.2,147.0 -184.2,140.6C-164.6,127.9 -133.0,116.2 -99.8,109.4C-92.3,107.8 -85.8,106.8 -85.5,107.2C-85.1,107.5 -85.2,112.1 -85.6,117.3L-86.3,126.9L-90.4,127.5C-124.3,133.0 -163.9,144.9 -187.0,156.5C-190.8,158.4 -194.2,160.0 -194.5,160.0C-194.8,160.0 -195.0,157.5 -195.0,154.5Z", "M-192.7,124.5C-192.3,119.0 -192.0,112.3 -192.0,109.7C-192.0,105.3 -191.6,104.4 -186.8,99.4C-179.0,91.2 -165.1,82.4 -149.1,75.5L-140.7,71.9L-141.4,80.7C-141.7,85.6 -142.3,92.0 -142.5,95.0L-143.0,100.5L-141.6,96.9C-139.1,90.4 -135.8,84.5 -131.9,79.4C-129.3,76.0 -128.0,73.3 -128.0,71.2C-128.0,68.2 -127.8,68.0 -120.8,65.9C-116.8,64.8 -111.5,63.2 -109.0,62.4C-101.5,60.1 -83.7,56.0 -83.2,56.5C-82.9,56.7 -83.1,65.4 -83.6,75.7L-84.5,94.5L-92.0,96.2C-141.2,107.6 -166.7,117.0 -190.5,132.6L-193.3,134.4L-192.7,124.5Z", "M58.5,127.5C33.3,123.4 19.5,122.5 -14.0,122.5C-35.4,122.5 -52.3,123.0 -60.8,123.9C-68.1,124.6 -74.3,125.0 -74.7,124.7C-75.0,124.3 -74.9,119.7 -74.4,114.3L-73.5,104.5L-64.5,103.4C-42.7,100.6 -11.5,99.6 11.8,100.8C31.4,101.8 63.9,105.1 67.8,106.5C68.6,106.8 69.0,110.0 69.0,118.0C69.0,126.2 68.7,129.0 67.8,128.9C67.1,128.8 62.9,128.1 58.5,127.5Z", "M154.7,122.5C144.3,116.8 130.5,111.1 115.0,106.2C103.0,102.4 85.8,98.0 82.9,98.0L80.7,98.0L81.3,78.4C81.6,67.6 82.0,58.7 82.2,58.5C82.8,57.8 97.9,61.9 114.0,67.1C131.2,72.7 146.7,79.7 155.6,85.9C166.9,93.7 166.0,91.5 166.0,110.9C166.0,120.3 165.7,128.0 165.2,127.9C164.8,127.9 160.1,125.5 154.7,122.5Z", "M58.0,93.4C18.5,87.2 -26.7,86.9 -68.9,92.6L-73.3,93.2L-72.5,73.8C-72.1,63.2 -71.7,54.4 -71.6,54.3C-71.2,53.9 -47.3,50.9 -36.5,50.0C-10.3,47.8 30.5,49.4 56.5,53.5C72.3,56.0 71.0,55.2 71.0,62.9C71.0,66.5 70.7,75.2 70.3,82.2C69.8,93.1 69.4,95.0 68.1,94.9C67.2,94.8 62.7,94.2 58.0,93.4Z", "M-154.2,-8.7C-155.6,-14.0 -154.6,-25.6 -152.3,-31.0C-141.6,-55.2 -103.7,-77.2 -55.2,-87.4C-34.0,-91.9 -17.1,-93.3 8.5,-92.7C50.0,-91.7 84.2,-84.3 113.5,-69.7C122.5,-65.3 136.5,-56.3 139.4,-53.1C141.7,-50.6 142.9,-50.5 147.7,-52.5L151.4,-54.1L145.9,-59.6C140.3,-65.3 126.8,-75.1 119.1,-79.0C116.7,-80.2 110.8,-84.9 106.1,-89.3C94.1,-100.7 61.6,-129.7 46.0,-143.1C38.7,-149.3 32.8,-155.1 32.6,-156.3C32.3,-157.5 31.8,-160.3 31.5,-162.4C31.0,-165.7 30.6,-166.1 29.5,-164.9C28.8,-164.1 27.8,-161.4 27.2,-158.7C26.4,-154.6 26.5,-153.8 28.0,-152.7C28.9,-152.1 41.6,-140.0 56.1,-125.9C70.6,-111.8 84.2,-98.8 86.2,-97.0C88.3,-95.3 90.0,-93.4 90.0,-93.0C90.0,-92.6 86.5,-93.6 82.3,-95.2C76.3,-97.6 71.3,-100.8 59.1,-110.3C43.6,-122.4 21.5,-141.6 13.1,-150.3L8.7,-154.9L9.4,-161.9C10.0,-168.9 10.0,-169.0 7.2,-170.4C3.6,-172.3 -3.0,-179.5 -3.0,-181.6C-3.0,-182.8 -2.4,-183.1 -0.8,-182.5C9.2,-179.5 14.6,-179.3 21.3,-181.6C30.6,-184.7 39.7,-195.9 41.4,-206.1C42.4,-211.6 37.5,-217.5 28.4,-222.0L21.4,-225.5L20.1,-259.0C19.5,-277.4 18.6,-299.0 18.2,-307.0L17.6,-321.5L15.9,-300.0C15.0,-288.2 13.5,-269.3 12.6,-258.0C10.2,-227.4 9.9,-225.0 8.5,-225.0C5.4,-225.0 -5.3,-218.5 -9.0,-214.3C-14.2,-208.3 -17.5,-198.1 -16.6,-190.7C-15.9,-184.3 -10.9,-173.9 -7.0,-170.6C-3.9,-168.0 -3.5,-166.4 -4.7,-159.7C-5.2,-156.1 -6.2,-155.2 -21.9,-144.2C-31.0,-137.8 -52.9,-122.2 -70.5,-109.6C-88.1,-97.0 -107.0,-84.3 -112.5,-81.2C-136.3,-68.0 -148.9,-57.0 -155.6,-43.4C-159.4,-35.8 -159.5,-35.3 -159.5,-25.0C-159.5,-15.3 -159.3,-14.1 -156.7,-9.8C-155.2,-7.1 -153.7,-5.0 -153.5,-5.0C-153.3,-5.0 -153.6,-6.7 -154.2,-8.7Z"],LG=["M-120.0,53.0C-111.4,50.4 -77.6,43.3 -72.0,42.8L-68.5,42.5L-68.2,35.5C-68.1,31.6 -67.3,17.0 -66.5,3.0C-63.9,-41.2 -63.6,-53.0 -64.8,-53.0C-68.1,-53.0 -89.0,-45.2 -98.5,-40.4C-110.9,-34.1 -118.0,-29.2 -119.8,-25.8C-120.4,-24.5 -121.5,-15.9 -122.1,-6.5C-122.7,2.9 -123.5,15.7 -124.0,22.0C-126.7,58.6 -127.1,55.1 -120.0,53.0Z", "M-30.6,38.0C-12.1,36.6 11.2,36.8 28.4,38.5C36.7,39.3 43.7,39.7 44.0,39.3C44.7,38.5 47.4,-56.9 46.8,-57.6C45.9,-58.4 22.3,-60.9 9.5,-61.5C-4.4,-62.2 -23.2,-61.1 -38.3,-58.8C-44.9,-57.8 -46.1,-57.3 -46.4,-55.6C-46.7,-54.4 -47.6,-39.3 -48.5,-22.0C-49.4,-4.7 -50.6,16.0 -51.0,24.0C-52.0,39.8 -51.9,40.4 -46.5,39.5C-44.9,39.2 -37.7,38.5 -30.6,38.0Z", "M120.0,13.6L120.0,-28.8L113.7,-32.8C99.7,-41.7 72.9,-53.0 66.1,-53.0L63.2,-53.0L62.5,-20.2C62.2,-2.2 61.8,19.2 61.7,27.4L61.5,42.4L79.0,46.1C97.0,49.9 104.6,51.8 111.5,54.4C113.7,55.2 116.5,55.9 117.8,55.9L120.0,56.0L120.0,13.6Z"];
  const LBR='M135,-42 L620,-238 L620,106 L135,1Z',LBL='M-148,15 L-420,-15 L-420,138 L-150,48Z';
  const LT=[[46,'M0,0V70H46'],[52,'M0,0V42A26,26 0 0 0 52,42V0'],[62,'M0,70V0L31,44L62,0V70'],[44,'M44,0H0V70H44M0,35H36'],[52,'M0,70V0L52,70V0']];
  const LINK='#F4EEE6',LDIM='#8E8982',LGAP=38,LTY=432;
  function lumenBuild(el){const R=(a,b)=>a+Math.random()*(b-a);
    let x=-5-(LT.reduce((s,l)=>s+l[0],0)+LGAP*(LT.length-1))/2;const tx=LT.map(([w,d])=>{const o={x,w,d};x+=w+LGAP;return o});
    const star=[];for(let i=0;i<80;i++)star.push(`<circle cx="${R(-760,760).toFixed(0)}" cy="${R(-520,640).toFixed(0)}" r="${R(.5,1.7).toFixed(2)}"/>`);
    const dust=[];for(let i=0;i<34;i++){const r=i%3!==0,t=R(.12,1);dust.push(r?`<circle cx="${(135+t*430).toFixed(0)}" cy="${(-20+R(-1,1)*(20+t*150)).toFixed(0)}" r="${R(.8,2.2).toFixed(1)}"/>`:`<circle cx="${(-150-t*240).toFixed(0)}" cy="${(31+R(-1,1)*(16+t*55)).toFixed(0)}" r="${R(.8,2).toFixed(1)}"/>`)}
    const rays=[];for(let i=0;i<14;i++){const a=i/14*Math.PI*2+R(-.1,.1),w=R(.025,.07),r=900;rays.push(`<path d="M0,0L${(Math.cos(a-w)*r).toFixed(0)},${(Math.sin(a-w)*r).toFixed(0)}L${(Math.cos(a+w)*r).toFixed(0)},${(Math.sin(a+w)*r).toFixed(0)}Z"/>`)}
    const txt=cls=>tx.map(t=>`<g transform="translate(${t.x.toFixed(1)},${LTY})"><path class="${cls}" d="${t.d}" pathLength="1" data-cx="${(t.x+t.w/2).toFixed(1)}"/></g>`).join('');
    el.setAttribute('aria-label','Lumen');
    el.innerHTML=`<svg viewBox="-700 -420 1400 1040" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
<defs>
 <radialGradient id="lmHalo" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="900"><stop offset="0" stop-color="#FFB13B" stop-opacity=".42"/><stop offset=".18" stop-color="#E8861A" stop-opacity=".2"/><stop offset=".5" stop-color="#7A3E0A" stop-opacity=".07"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
 <radialGradient id="lmRay" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="900"><stop offset="0" stop-color="#FFC768" stop-opacity=".5"/><stop offset=".45" stop-color="#F29A2A" stop-opacity=".1"/><stop offset="1" stop-color="#F29A2A" stop-opacity="0"/></radialGradient>
 <linearGradient id="lmBR" gradientUnits="userSpaceOnUse" x1="135" y1="0" x2="620" y2="0"><stop offset="0" stop-color="#FFB534" stop-opacity=".96"/><stop offset=".3" stop-color="#F0961C" stop-opacity=".82"/><stop offset=".64" stop-color="#9A520C" stop-opacity=".36"/><stop offset="1" stop-color="#5A2E06" stop-opacity="0"/></linearGradient>
 <linearGradient id="lmBL" gradientUnits="userSpaceOnUse" x1="-148" y1="0" x2="-420" y2="0"><stop offset="0" stop-color="#FFB534" stop-opacity=".95"/><stop offset=".45" stop-color="#E58A18" stop-opacity=".55"/><stop offset="1" stop-color="#5A2E06" stop-opacity="0"/></linearGradient>
 <radialGradient id="lmGlass" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="150"><stop offset="0" stop-color="#FFC75C"/><stop offset=".45" stop-color="#EE9524"/><stop offset="1" stop-color="#9C560F"/></radialGradient>
 <radialGradient id="lmCore"><stop offset="0" stop-color="#FFF6DC"/><stop offset=".35" stop-color="#FFD27A"/><stop offset=".8" stop-color="#F7AD3C"/><stop offset="1" stop-color="#F7AD3C" stop-opacity="0"/></radialGradient>
 <radialGradient id="lmBloom"><stop offset="0" stop-color="#FFF3D6" stop-opacity=".95"/><stop offset=".22" stop-color="#FFC15A" stop-opacity=".55"/><stop offset=".6" stop-color="#E8861A" stop-opacity=".14"/><stop offset="1" stop-color="#E8861A" stop-opacity="0"/></radialGradient>
 <linearGradient id="lmSh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
 <linearGradient id="lmUl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#F4EEE6" stop-opacity="0"/><stop offset=".5" stop-color="#FFD9A0"/><stop offset="1" stop-color="#F4EEE6" stop-opacity="0"/></linearGradient>
 <clipPath id="lmClip"><path d="${LW.join('')}" clip-rule="evenodd"/></clipPath>
 <filter id="lmGl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
 <filter id="lmBl" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="16"/></filter>
 <filter id="lmTg" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>
</defs>
<g class="lm-cam">
 <g class="lm-st" fill="#E9E2FF">${star.join('')}</g>
 <circle class="lm-halo" r="900" fill="url(#lmHalo)" opacity="0"/>
 <g class="lm-rays" fill="url(#lmRay)" opacity="0">${rays.join('')}</g>
 <g class="lm-bv" filter="url(#lmBl)" opacity="0"><path class="lm-br" d="${LBR}" fill="url(#lmBR)"/><path class="lm-bl" d="${LBL}" fill="url(#lmBL)"/></g>
 <g class="lm-bm"><path class="lm-br" d="${LBR}" fill="url(#lmBR)" opacity="0"/><path class="lm-bl" d="${LBL}" fill="url(#lmBL)" opacity="0"/></g>
 <path class="lm-g0" d="${LG.join('')}" fill="#1B140C" opacity="0"/>
 <path class="lm-gl" d="${LG.join('')}" fill="url(#lmGlass)" opacity="0"/>
 <circle class="lm-core" r="46" fill="url(#lmCore)" opacity="0"/>
 <g class="lm-o" fill="none" stroke="${LINK}" stroke-width="1.6" stroke-linejoin="round" filter="url(#lmGl)">${LW.map(d=>`<path pathLength="1" d="${d}"/>`).join('')}</g>
 <path class="lm-w" d="${LW.join('')}" fill="${LDIM}" fill-rule="evenodd" opacity="0"/>
 <g clip-path="url(#lmClip)"><rect class="lm-sh" x="-420" y="-360" width="150" height="760" fill="url(#lmSh)" opacity="0"/></g>
 <circle class="lm-bloom" r="170" fill="url(#lmBloom)" opacity="0"/>
 <path class="lm-spk" d="M0,-16L2.6,-2.6L16,0L2.6,2.6L0,16L-2.6,2.6L-16,0L-2.6,-2.6Z" fill="#FFF7E8" transform="translate(17.6,-321.5)" opacity="0"/>
 <g class="lm-du" fill="#FFE2A8">${dust.join('')}</g>
 <g class="lm-tg" fill="none" stroke="#FFB547" stroke-width="10" stroke-linejoin="miter" filter="url(#lmTg)" opacity="0">${txt('lm-tgp')}</g>
 <g class="lm-tx" fill="none" stroke="${LINK}" stroke-width="7" stroke-linejoin="miter" stroke-linecap="butt">${txt('lm-t')}</g>
 <rect class="lm-ul" x="-180" y="${LTY+104}" width="350" height="1.4" fill="url(#lmUl)" opacity="0"/>
</g>
</svg><span class="it-sk">Geç</span>`;
    return el}
  const lumenCss=`
#intro[data-st=lumen]{background:#040405}
#intro[data-st=lumen] :is(.lm-cam,.lm-rays,.lm-halo,.lm-bloom,.lm-core){transform-box:view-box;transform-origin:0 0}
#intro[data-st=lumen] :is(.lm-spk,.lm-t,.lm-tgp,.lm-ul,.lm-du circle,.lm-st circle){transform-box:fill-box;transform-origin:center}
#intro[data-st=lumen] .lm-br{transform-box:view-box;transform-origin:135px -20px}
#intro[data-st=lumen] .lm-bl{transform-box:view-box;transform-origin:-149px 31px}
#intro[data-st=lumen] :is(.lm-halo,.lm-rays,.lm-bloom,.lm-bm,.lm-bv){mix-blend-mode:screen}
#intro[data-st=lumen]::after{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(130% 95% at 50% 42%,transparent 45%,rgba(0,0,0,.7) 100%)}`;
  /* fener sahnesi: yıldızlar → gövde ince ışıkla alttan üste çizilir → dolar, parlama geçer, tepede yıldız → LUMEN harfleri iki yandan toplanıp çizilir
     → EN SON ışık yavaşça yanar: kıvılcım titrer, camlar ısınır, huzmeler uzar, hale ve ışınlar açılır, gövde ve yazı ışıkla aydınlanır, ışıkta toz uçuşur */
  function lumenRun(X){const T={st:0,draw:350,fill:2250,sh:2650,spk:3050,txt:3150,ul:4150,ign:4900};const R=(a,b)=>a+Math.random()*(b-a),q=X.q,qa=X.qa,add=X.add;
    add(q('.lm-cam'),[{transform:'translateY(26px) scale(1.07)'},{transform:'none'}],{duration:9300,easing:'cubic-bezier(.25,.1,.25,1)'});
    qa('.lm-st circle').forEach(c=>{const d=R(0,1400),o=R(.25,.85);add(c,[{opacity:0},{opacity:o,offset:.25},{opacity:o*.35,offset:.5},{opacity:o,offset:.75},{opacity:o*.6}],{duration:R(3500,7000),delay:d,easing:'ease-in-out'})});
    qa('.lm-o path').forEach((p,i)=>X.draw(p,T.draw+i*150,1500));
    add(q('.lm-o'),[{opacity:1},{opacity:0}],{duration:900,delay:T.fill+450,easing:'ease-in'});
    add(q('.lm-w'),[{opacity:0,fill:LDIM},{opacity:1,fill:LDIM,offset:.25},{opacity:1,fill:LDIM,offset:.55},{opacity:1,fill:LINK}],{duration:T.ign+2600-T.fill,delay:T.fill,easing:'ease-in-out'});
    add(q('.lm-g0'),[{opacity:0},{opacity:1}],{duration:900,delay:T.fill,easing:EIO});
    add(q('.lm-sh'),[{opacity:.9,transform:'translateX(0) skewX(-18deg)'},{opacity:.9,transform:'translateX(820px) skewX(-18deg)'}],{duration:1150,delay:T.sh,easing:'cubic-bezier(.5,0,.3,1)'});
    add(q('.lm-sh'),[{opacity:.9},{opacity:0}],{duration:1,delay:T.sh+1150});
    add(q('.lm-spk'),[{opacity:0,transform:'translate(17.6px,-321.5px) scale(0) rotate(-90deg)'},{opacity:1,transform:'translate(17.6px,-321.5px) scale(1.4) rotate(0deg)',offset:.4},{opacity:0,transform:'translate(17.6px,-321.5px) scale(.2) rotate(70deg)'}],{duration:1100,delay:T.spk,easing:EO});
    /* LUMEN: harfler dışarıdan toplanır, ince çizgiyle çizilir */
    qa('.lm-t').forEach((p,i)=>{const dx=(+p.dataset.cx+5)*.55;p.style.strokeDasharray='1 1';
      add(p,[{strokeDashoffset:1,opacity:0,transform:`translateX(${dx}px)`,filter:'blur(6px)'},{opacity:1,offset:.3},{strokeDashoffset:0,opacity:1,transform:'none',filter:'blur(0px)'}],{duration:1250,delay:T.txt+i*110,easing:EO})});
    add(q('.lm-ul'),[{opacity:0,transform:'scaleX(0)'},{opacity:.55,transform:'scaleX(1)'}],{duration:1300,delay:T.ul,easing:EO});
    /* ışık YAVAŞÇA yanar: önce titreyen kıvılcım, sonra sabit, ısınan cam */
    const ig=T.ign;
    add(q('.lm-core'),[{opacity:0,transform:'scale(.25)'},{opacity:.75,offset:.05},{opacity:.05,offset:.09},{opacity:.9,transform:'scale(.45)',offset:.14},{opacity:.15,offset:.19},{opacity:.55,offset:.26},{opacity:.3,offset:.31},{opacity:.85,transform:'scale(.7)',offset:.45},{opacity:1,transform:'scale(1)'}],{duration:2600,delay:ig,easing:'linear'});
    add(q('.lm-gl'),[{opacity:0},{opacity:.35,offset:.12},{opacity:.08,offset:.18},{opacity:.5,offset:.3},{opacity:1}],{duration:3000,delay:ig+250,easing:'ease-in-out'});
    add(q('.lm-bloom'),[{opacity:0,transform:'scale(.3)'},{opacity:.45,offset:.12},{opacity:.1,offset:.2},{opacity:1,transform:'scale(1)'}],{duration:3200,delay:ig+200,easing:'cubic-bezier(.3,0,.2,1)'});
    qa('.lm-bm path').forEach((p,i)=>add(p,[{opacity:0,transform:'scaleX(0)'},{opacity:.9,offset:.35},{opacity:1,transform:'scaleX(1)'}],{duration:3000,delay:ig+1100+i*200,easing:'cubic-bezier(.2,.6,.15,1)'}));
    qa('.lm-bv path').forEach((p,i)=>add(p,[{transform:'scaleX(0) scaleY(1)'},{transform:'scaleX(1.05) scaleY(1.7)'}],{duration:3200,delay:ig+1100+i*200,easing:'cubic-bezier(.2,.6,.15,1)'}));
    add(q('.lm-bv'),[{opacity:0},{opacity:.55}],{duration:2800,delay:ig+1300,easing:'ease-out'});
    add(q('.lm-halo'),[{opacity:0,transform:'scale(.25)'},{opacity:1,transform:'scale(1)'}],{duration:3800,delay:ig+700,easing:'cubic-bezier(.25,.1,.2,1)'});
    add(q('.lm-rays'),[{opacity:0,transform:'rotate(-8deg) scale(.6)'},{opacity:.45,offset:.5},{opacity:.3,transform:'rotate(14deg) scale(1)'}],{duration:4600,delay:ig+1300,easing:'ease-out'});
    /* yazı ışıkla aydınlanır */
    qa('.lm-t').forEach((p,i)=>add(p,[{stroke:LINK},{stroke:'#FFE4BC'}],{duration:1800,delay:ig+1700+Math.abs(i-2)*140,easing:'ease-in-out'}));
    add(q('.lm-tg'),[{opacity:0},{opacity:.38,offset:.6},{opacity:.3}],{duration:2600,delay:ig+1800,easing:'ease-out'});
    add(q('.lm-st'),[{opacity:1},{opacity:.45}],{duration:2500,delay:ig+800,easing:'ease-in-out'});
    /* huzmede toz */
    qa('.lm-du circle').forEach(c=>{const a=R(0,Math.PI*2),m=R(8,26);add(c,[{opacity:0,transform:'translate(0,0)'},{opacity:R(.35,.9),offset:.35},{opacity:R(.2,.6),transform:`translate(${(Math.cos(a)*m).toFixed(1)}px,${(Math.sin(a)*m).toFixed(1)}px)`}],{duration:R(3000,4200),delay:ig+2200+R(0,900),easing:'ease-out'})})}

  const css=`
#intro{position:fixed;inset:0;z-index:2147483000;background:#050507;overflow:hidden;cursor:pointer;contain:strict;-webkit-tap-highlight-color:transparent;user-select:none}
#intro .it-v{position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 45%,transparent 40%,rgba(0,0,0,.55) 100%);pointer-events:none}
#intro .it-c{position:absolute;border-radius:50%;will-change:transform,opacity}
#intro .it-c i{position:absolute;inset:0;border-radius:50%}
#intro .it-a{width:116%;height:150%;left:-68%;top:-122%}
#intro .it-a2{width:132%;height:168%;left:-76%;top:-131%;opacity:.4}
#intro .it-b{width:104%;height:150%;left:55%;top:71%}
#intro .it-b2{width:120%;height:168%;left:47%;top:62%;opacity:.4}
#intro .ip{background:radial-gradient(closest-side,rgba(10,6,24,0) 0,rgba(40,16,96,.05) 58%,rgba(70,34,170,.32) 90%,rgba(120,80,250,.62) 98.6%,rgba(176,146,255,.9) 99.7%,rgba(176,146,255,0) 100%)}
#intro .it-a .if,#intro .it-a2 .if{background:radial-gradient(closest-side,rgba(6,20,18,0) 0,rgba(20,64,56,.06) 58%,rgba(40,112,100,.34) 90%,rgba(84,168,152,.62) 98.6%,rgba(160,226,212,.85) 99.7%,rgba(160,226,212,0) 100%)}
#intro .it-b .if,#intro .it-b2 .if{background:radial-gradient(closest-side,rgba(22,12,6,0) 0,rgba(70,38,18,.06) 58%,rgba(128,76,42,.34) 90%,rgba(186,120,76,.62) 98.6%,rgba(240,186,142,.85) 99.7%,rgba(240,186,142,0) 100%)}
#intro svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
#intro .it-lg,#intro .it-p,#intro .it-fl,#intro .it-l,#intro .it-core,#intro .it-ring{transform-box:fill-box;transform-origin:center}
#intro .it-fl,#intro .it-bm{mix-blend-mode:screen}
#intro .it-bm{position:absolute;top:-10%;bottom:-10%;left:0;width:22vw;pointer-events:none;background:linear-gradient(90deg,transparent,rgba(124,77,255,.18) 30%,rgba(205,184,255,.55) 46%,rgba(255,255,255,.95) 50%,rgba(205,184,255,.55) 54%,rgba(124,77,255,.18) 70%,transparent);filter:blur(2px)}
#intro .it-sk{position:absolute;right:max(18px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));font:500 12px/1 system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:rgba(245,237,227,.38);opacity:0;transition:opacity .4s}
#intro:hover .it-sk{opacity:1}
@media (hover:none){#intro .it-sk{display:none}}`+lumenCss;

  function line(i){const d=PET[i],m=d.slice(1).split(' ')[0].split(',').map(Number),[fx,fy]=FROM[i];
    return `M${fx},${fy} C${(fx*.42).toFixed(1)},${fy} ${(m[0]*2.1).toFixed(1)},${m[1].toFixed(1)} ${m[0]},${m[1]} L${d.slice(1)}`}

  function build(st){
    const el=document.createElement('div');el.id='intro';el.dataset.st=st;el.setAttribute('role','img');el.setAttribute('aria-label','Origo');
    if(st==='lumen')return lumenBuild(el);
    el.innerHTML=`<div class="it-c it-a2"><i class="ip"></i><i class="if"></i></div><div class="it-c it-a"><i class="ip"></i><i class="if"></i></div>
<div class="it-c it-b2"><i class="ip"></i><i class="if"></i></div><div class="it-c it-b"><i class="ip"></i><i class="if"></i></div>
<div class="it-v"></div>
<svg viewBox="-580 -286 1160 770" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
<defs>
 <linearGradient id="itLn" gradientUnits="userSpaceOnUse" x1="-1100" y1="0" x2="1100" y2="0">
  <stop offset="0" stop-color="#6D3BF0" stop-opacity="0"/><stop offset=".34" stop-color="#9B7BFF"/><stop offset=".5" stop-color="#F3EEFF"/><stop offset=".66" stop-color="#9B7BFF"/><stop offset="1" stop-color="#6D3BF0" stop-opacity="0"/></linearGradient>
 ${PUR.map((c,i)=>`<linearGradient id="itG${i}" gradientUnits="userSpaceOnUse" x1="${GD[i][0]}" y1="${GD[i][1]}" x2="${GD[i][2]}" y2="${GD[i][3]}"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient>`).join('')}
 <radialGradient id="itFl"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#CDB8FF" stop-opacity=".75"/><stop offset="1" stop-color="#7C4DFF" stop-opacity="0"/></radialGradient>
 <filter id="itGl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>
<g class="it-lg">
 ${PET.map((d,i)=>`<path class="it-p" d="${d}" fill="url(#itG${i})" opacity="0"/>`).join('')}
 ${st==='cizgi'?`<g class="it-ln" fill="none" stroke="url(#itLn)" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" filter="url(#itGl)">${PET.map((_,i)=>`<path pathLength="1" d="${line(i)}"/>`).join('')}</g>`:''}
 ${st==='murekkep'?`<g class="it-o" fill="none" stroke="#EDE4FF" stroke-width="1.6" stroke-linejoin="round" filter="url(#itGl)">${PET.map(d=>`<path pathLength="1" d="${d}"/>`).join('')}</g>`:''}
 ${st==='cekirdek'?`<circle class="it-ring" r="60" fill="none" stroke="#CDB8FF" stroke-width="2" opacity="0"/><circle class="it-ring" r="60" fill="none" stroke="#9B7BFF" stroke-width="1.2" opacity="0"/><circle class="it-core" r="9" fill="#fff" filter="url(#itGl)" opacity="0"/>`:''}
 <circle class="it-fl" cx="0" cy="0" r="190" fill="url(#itFl)" opacity="0"/>
</g>
<g class="it-w" fill="${INK}" fill-rule="evenodd">${WORD.map(d=>`<path class="it-l" d="${d}" opacity="0"/>`).join('')}</g>
${st==='murekkep'?`<g class="it-wo" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round">${WORD.map(d=>`<path pathLength="1" d="${d}"/>`).join('')}</g>`:''}
${st==='toz'?'<g class="it-pt" fill="#E4D8FF" filter="url(#itGl)"></g>':''}
</svg>${st==='tarama'?'<div class="it-bm"></div>':''}<span class="it-sk">Geç</span>`;
    return el}

  /* ── ortak parçalar ── */
  function kit(EL){const A=[],q=s=>EL.querySelector(s),qa=s=>[...EL.querySelectorAll(s)];
    const add=(e,k,o)=>{const a=e.animate(k,{fill:'both',...o});A.push(a);return a};
    return {A,q,qa,add,
      flash:at=>add(q('.it-fl'),[{opacity:0,transform:'scale(.2)'},{opacity:.9,transform:'scale(.7)',offset:.25},{opacity:0,transform:'scale(1.35)'}],{duration:1200,delay:at,easing:EO}),
      /* mor → solda turkuaz, sağda bakır */
      tint:at=>PUR.forEach((c,i)=>{const s=qa(`#itG${i} stop`);add(s[0],[{stopColor:c[0]},{stopColor:FIN[i][0]}],{duration:1500,delay:at+i*50,easing:EIO});add(s[1],[{stopColor:c[1]},{stopColor:FIN[i][1]}],{duration:1500,delay:at+i*50,easing:EIO})}),
      breathe:at=>add(q('.it-lg'),[{transform:'scale(.95)'},{transform:'scale(1)'}],{duration:2600,delay:at,easing:EO}),
      rise:(at,st=120)=>qa('.it-l').forEach((t,i)=>add(t,[{opacity:0,transform:'translateY(40px)',filter:'blur(10px)'},{opacity:1,transform:'none',filter:'blur(0)'}],{duration:1100,delay:at+i*st,easing:EO})),
      /* köşelerdeki daireler süzülür, mordan turkuaz/bakıra döner */
      corners:at=>[['.it-a',-1,-1,0],['.it-a2',-1,-1,150],['.it-b',1,1,80],['.it-b2',1,1,230]].forEach(([s,x,y,d])=>{const c=q(s);
        add(c,[{transform:`translate(${x*14}%,${y*14}%) scale(.94)`,opacity:0},{opacity:1,offset:.5},{transform:'none',opacity:1}],{duration:2000,delay:at+d,easing:EO});
        add(c.querySelector('.if'),[{opacity:0},{opacity:1}],{duration:1200,delay:at+600+d,easing:EIO});
        add(c.querySelector('.ip'),[{opacity:1},{opacity:0}],{duration:1200,delay:at+800+d,easing:EIO})}),
      /* yapraklar merkeze yakın başlayıp yerine açılır */
      bloom:at=>qa('.it-p').forEach((p,i)=>{const [sx,sy]=SG[i];add(p,[{opacity:0,transform:`translate(${-sx*10}px,${-sy*10}px) scale(.86)`},{opacity:1,offset:.45},{opacity:1,transform:'none'}],{duration:1250,delay:at+i*60,easing:EO})}),
      /* yol çizimi: pathLength=1 */
      draw:(p,at,ms)=>{p.style.strokeDasharray='1 1';return add(p,[{strokeDashoffset:1},{strokeDashoffset:0}],{duration:ms,delay:at,easing:EIO})},
      fadeOut:(e,at,ms=600)=>add(e,[{opacity:1},{opacity:0}],{duration:ms,delay:at,easing:'ease-in',fill:'forwards'})}}

  /* ── stiller: run(X) animasyonları kurar; hold = ne zaman açılır ── */
  const STY={
    lumen:{ad:'Lumen',d:'Fener çizilir, LUMEN yazısı belirir, en son ışık yavaşça yanar',hold:9400,vb:['-330 -540 660 1260','-520 -440 1040 1060','-700 -420 1400 1040'],run:lumenRun},
    cizgi:{ad:'Işık çizgileri',d:'Dört ışık iki yandan süzülüp logoyu çizer',hold:7600,run(X){const T={in:250,draw:2500,meet:2550,fill:2650,tint:3750,word:3950,bg:5100};
      X.qa('.it-ln path').forEach((p,i)=>{const a=p.getTotalLength(),d=p.getAttribute('d'),tmp=document.createElementNS(NS,'path');tmp.setAttribute('d',d.slice(0,d.indexOf(' L')));
        const e=Math.min(.92,tmp.getTotalLength()/a);p.style.strokeDasharray='1 1';
        X.add(p,[{strokeDashoffset:1,easing:GLIDE},{strokeDashoffset:1-e,offset:.46,easing:'cubic-bezier(.4,0,.3,1)'},{strokeDashoffset:0,offset:.82,easing:EIO},{strokeDashoffset:-e}],{duration:T.draw,delay:T.in+i*150});
        X.add(p,[{opacity:1},{opacity:0}],{duration:700,delay:T.fill+420,easing:'ease-in'})});
      X.flash(T.meet);X.bloom(T.fill);X.tint(T.tint);X.breathe(T.fill-250);X.rise(T.word);X.corners(T.bg)}},
    kose:{ad:'Dört köşeden',d:'Yapraklar köşelerden dönerek uçup birleşir',hold:6900,run(X){const T={fly:350,meet:2000,tint:2700,word:2950,bg:4200};
      X.qa('.it-p').forEach((p,i)=>{const [sx,sy]=SG[i];
        X.add(p,[{opacity:0,transform:`translate(${sx*820}px,${sy*560}px) rotate(${sx*sy*200}deg) scale(.35)`,filter:'blur(8px)'},{opacity:1,offset:.22,filter:'blur(4px)'},{opacity:1,transform:'none',filter:'blur(0px)'}],{duration:1700,delay:T.fly+i*110,easing:'cubic-bezier(.2,.9,.25,1.1)'})});
      X.flash(T.meet);X.breathe(T.meet-300);X.tint(T.tint);
      X.qa('.it-l').forEach((t,i)=>X.add(t,[{opacity:0,transform:'translateY(-80px) rotate(-12deg)'},{opacity:1,offset:.45},{opacity:1,transform:'none'}],{duration:1050,delay:T.word+i*110,easing:'cubic-bezier(.3,1.45,.5,1)'}));
      X.corners(T.bg)}},
    cekirdek:{ad:'Çiçek açar',d:'Ortada ışık atar, yapraklar merkezden açılır',hold:6700,run(X){const T={dot:250,burst:1500,tint:2700,word:2900,bg:4100};
      X.add(X.q('.it-core'),[{transform:'scale(0)',opacity:0},{transform:'scale(1)',opacity:1,offset:.18},{transform:'scale(.65)',offset:.42},{transform:'scale(1.25)',offset:.66},{transform:'scale(.8)',offset:.82},{transform:'scale(2.2)',opacity:0}],{duration:1500,delay:T.dot,easing:'ease-in-out'});
      X.qa('.it-ring').forEach((r,i)=>X.add(r,[{transform:'scale(.2)',opacity:.95},{transform:`scale(${5.5-i*1.5})`,opacity:0}],{duration:1300,delay:T.burst+i*160,easing:EO}));
      X.flash(T.burst);
      X.qa('.it-p').forEach((p,i)=>{p.style.transformBox='view-box';p.style.transformOrigin='0px 0px';
        X.add(p,[{opacity:0,transform:'rotate(-110deg) scale(.08)'},{opacity:1,offset:.3},{opacity:1,transform:'none'}],{duration:1700,delay:T.burst-60+i*90,easing:EO})});
      X.tint(T.tint);
      X.qa('.it-l').forEach(t=>{const b=t.getBBox(),dx=-(b.x+b.width/2);
        X.add(t,[{opacity:0,transform:`translateX(${dx*.92}px) scale(.4)`,filter:'blur(6px)'},{opacity:1,offset:.4},{opacity:1,transform:'none',filter:'blur(0px)'}],{duration:1300,delay:T.word+Math.abs(dx)*.4,easing:EO})});
      X.corners(T.bg)}},
    tarama:{ad:'Işık perdesi',d:'Bir ışık şeridi soldan sağa geçip logoyu ortaya çıkarır',hold:6300,run(X){const T={sw:450,dur:2200,tint:2900,bg:3800};
      const o={duration:T.dur,delay:T.sw,easing:'cubic-bezier(.5,0,.4,1)'};
      X.add(X.q('.it-bm'),[{transform:'translateX(-22vw)',opacity:0},{opacity:1,offset:.08},{opacity:1,offset:.9},{transform:'translateX(100vw)',opacity:0}],o);
      X.add(X.q('svg'),[{clipPath:'inset(-10% 111% -10% -10%)'},{clipPath:'inset(-10% -11% -10% -10%)'}],o);
      X.qa('.it-p,.it-l').forEach(e=>X.add(e,[{opacity:1},{opacity:1}],{duration:1}));
      X.add(X.q('.it-lg'),[{transform:'scale(.97)'},{transform:'scale(1)'}],{duration:2800,delay:T.sw,easing:EO});
      X.flash(T.sw+T.dur*.48);X.tint(T.tint);X.corners(T.bg)}},
    toz:{ad:'Yıldız tozu',d:'Dağınık ışık tanecikleri toplanıp logoyu oluşturur',hold:7100,run(X){const T={go:200,fill:2500,word:3000,tint:3400,bg:4400};
      const g=X.q('.it-pt'),R=(a,b)=>a+Math.random()*(b-a);
      const pts=(el,n)=>{const L=el.getTotalLength(),r=[];for(let k=0;k<n;k++)r.push(el.getPointAtLength((k+Math.random()*.6)/n*L));return r};
      const mk=(p,word)=>{const c=document.createElementNS(NS,'circle');c.setAttribute('cx',p.x.toFixed(1));c.setAttribute('cy',p.y.toFixed(1));c.setAttribute('r',R(1.2,2.3).toFixed(1));g.append(c);
        const a=R(0,Math.PI*2),d=R(520,1050),sx=Math.cos(a)*d,sy=Math.sin(a)*d*.7;
        X.add(c,[{transform:`translate(${(sx-p.x).toFixed(0)}px,${(sy-p.y).toFixed(0)}px)`,opacity:0},{opacity:1,offset:.25},{transform:'none',opacity:1}],{duration:R(1600,2200)+(word?300:0),delay:T.go+R(0,550)+(word?350:0),easing:EO});
        X.fadeOut(c,(word?T.word+500:T.fill+250)+R(0,250),700)};
      X.qa('.it-p').forEach(p=>pts(p,40).forEach(q=>mk(q,false)));X.qa('.it-l').forEach(l=>pts(l,16).forEach(q=>mk(q,true)));
      X.qa('.it-p').forEach((p,i)=>X.add(p,[{opacity:0,transform:'scale(.97)'},{opacity:1,transform:'none'}],{duration:1100,delay:T.fill+i*60,easing:EO}));
      X.flash(T.fill+100);X.breathe(T.fill-300);
      X.qa('.it-l').forEach((t,i)=>X.add(t,[{opacity:0,filter:'blur(6px)'},{opacity:1,filter:'blur(0px)'}],{duration:900,delay:T.word+i*90,easing:EO}));
      X.tint(T.tint);X.corners(T.bg)}},
    murekkep:{ad:'Kalemle çizim',d:'Logo ve yazı ince bir kalemle çizilip boyanır',hold:7300,run(X){const T={pen:300,fill:2100,word:2500,tint:3200,bg:4700};
      X.qa('.it-o path').forEach((p,i)=>X.draw(p,T.pen+i*170,1700));
      X.qa('.it-p').forEach((p,i)=>X.add(p,[{opacity:0},{opacity:1}],{duration:1000,delay:T.fill+i*90,easing:EIO}));
      X.fadeOut(X.q('.it-o'),T.fill+700,800);X.flash(T.fill);X.breathe(T.fill-300);
      X.qa('.it-wo path').forEach((p,i)=>X.draw(p,T.word+i*170,1300));
      X.qa('.it-l').forEach((t,i)=>X.add(t,[{opacity:0},{opacity:1}],{duration:700,delay:T.word+1050+i*130,easing:EIO}));
      X.fadeOut(X.q('.it-wo'),T.word+1900,700);
      X.tint(T.tint);X.corners(T.bg)}}};
  const KEYS=Object.keys(STY);

  /* tercih: stil | 'rnd' | 'off' */
  const PK='toplanti:intro';
  const pref=()=>{try{const v=localStorage.getItem(PK)||'lumen';return v==='rnd'||v==='off'||STY[v]?v:'lumen'}catch{return 'lumen'}};
  function choose(){const u=(location.search.match(/[?&]intro=(\w+)/)||[])[1];if(STY[u])return u; /* test: ?intro=<stil> */
    const v=pref();if(v!=='rnd')return v;let last='';try{last=localStorage.getItem(PK+':last')||''}catch{}
    const k=KEYS.filter(x=>x!==last),r=k[Math.floor(Math.random()*k.length)];try{localStorage.setItem(PK+':last',r)}catch{}return r}

  let EL=null,AN=[],OUT=null,DONE=false,TM=0,HOLD=7600;

  function finish(){if(DONE)return;DONE=true;const e=EL;
    try{dispatchEvent(new CustomEvent('intro-done'))}catch{}
    if(!e){return}
    const end=()=>{e.remove();if(EL===e){EL=null;AN=[]}};
    if(OFF()){end();return}
    if(CALM()){OUT=e.animate([{opacity:1},{opacity:0}],{duration:420,easing:'ease',fill:'forwards'});OUT.finished.then(end,end);setTimeout(end,900);return}
    /* çıkış: logo ve yazı hafif büyüyüp bulanıklaşır, daireler dışarı açılır, perde söner; altta uygulama hafifçe yerine oturur */
    const o={fill:'forwards',duration:OUTMS,easing:EIN};
    e.querySelector('svg').animate([{transform:'none',filter:'blur(0)',opacity:1},{transform:'scale(1.07)',filter:'blur(6px)',opacity:0}],o);
    e.querySelectorAll('.it-c').forEach(c=>c.animate([{scale:'1'},{scale:'1.18'}],{...o,duration:OUTMS+150}));
    OUT=e.animate([{opacity:1},{opacity:0}],{duration:OUTMS+120,delay:120,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});
    OUT.finished.then(end,end);setTimeout(end,OUTMS+900);
    const app=document.getElementById('app');if(app&&document.visibilityState==='visible')app.animate([{opacity:0,transform:'scale(.985)'},{opacity:1,transform:'none'}],{duration:OUTMS+260,delay:140,easing:EO,fill:'backwards'})}

  function play(st){
    st=STY[st]?st:choose();if(!STY[st])st='lumen';
    if(EL)EL.remove();DONE=false;
    if(!document.getElementById('itCss')){const s=document.createElement('style');s.id='itCss';s.textContent=css;document.head.append(s)}
    EL=build(st);(document.body||document.documentElement).prepend(EL);
    /* ekran oranına göre sahne: dikey ekranda (telefon) logo ve yazı ekranı doldursun. İçerik merkezi y=99 (yaprakların altında yazı) */
    const fitVB=()=>{if(!EL)return;const sv=EL.querySelector('svg'),r=innerWidth/Math.max(1,innerHeight);const v=STY[st].vb||['-380 -316 760 830','-470 -301 940 800','-580 -286 1160 770'];sv.setAttribute('viewBox',r<.8?v[0]:r<1.15?v[1]:v[2])};
    fitVB();addEventListener('resize',fitVB);
    const X=kit(EL);STY[st].run(X);AN=X.A;HOLD=STY[st].hold;
    const calm=CALM();
    if(calm){AN.forEach(a=>{a.pause();a.currentTime=HOLD-50});EL.animate([{opacity:0},{opacity:1}],{duration:450,easing:'ease'})}
    const skip=e=>{if(e.type==='keydown'&&['Shift','Control','Alt','Meta'].includes(e.key))return;e.stopPropagation?.();off();finish()},
      off=()=>{removeEventListener('keydown',skip,true);EL?.removeEventListener('pointerdown',skip)};
    addEventListener('keydown',skip,true);EL.addEventListener('pointerdown',skip);
    clearTimeout(TM);TM=setTimeout(()=>{off();finish()},calm?2200:HOLD);return st}

  window.Intro={play,finish,STY:KEYS.map(k=>[k,STY[k].ad,STY[k].d]),pref,setPref(v){try{localStorage.setItem(PK,v)}catch{}},
    seek(ms){clearTimeout(TM);AN.forEach(a=>{a.pause();a.currentTime=ms})},get on(){return !!EL&&!DONE},get hold(){return HOLD},LOGO:{PET,WORD,PUR,FIN,GD,INK}}; /* LOGO: tanıtım filmi (trailer.js) aynı logoyu çizer */
  /* arka planda açıldıysa (tepside, arka sekmede) oynamaz: gizli sayfada animasyon zamanı durur, uygulama görünmez kalırdı */
  /* 2026-12-10, kullanıcı: “her uygulama açıldığında Lumen animasyonu girsin” → her açılışta LUMEN (eski stil/kapalı tercihi yok sayılır; ?intro=<stil> deneme).
     Sayfa gizli açıldıysa (EXE tepside, arka sekme) ilk görünür olduğunda oynar. Otomatik testlerde (navigator.webdriver) ?intro= yoksa oynamaz. */
  const want=()=>{const u=(location.search.match(/[?&]intro=(\w+)/)||[])[1];return STY[u]?u:'lumen'};
  if(navigator.webdriver&&!/[?&]intro=/.test(location.search)||/[?&]denetim/.test(location.search)){DONE=true;return}
  if(document.visibilityState==='hidden'){DONE=true;const v=()=>{if(document.visibilityState!=='visible')return;removeEventListener('visibilitychange',v);document.removeEventListener('visibilitychange',v);play(want())};document.addEventListener('visibilitychange',v);return}
  play(want());
})();
