/* Açılış animasyonu — Origo logosu (kullanıcının iki görselinden BİREBİR: yapraklar ve “Origo” yazısı resimden vektöre izlendi,
   veriler PET/WORD; merkez 0,0 = yaprak arası boşlukların kesiştiği nokta).
   6 farklı açılış (STY), hepsi aynı son görüntüde biter: logo turkuaz/bakır + “Origo” + köşe daireleri; sonra açılır, uygulama görünür.
     cizgi    Işık çizgileri — 4 çizgi (2 soldan 2 sağdan) süzülüp yaprakları çizer (ilk sürüm, varsayılan)
     kose     Dört köşeden — yapraklar ekranın köşelerinden dönerek uçup birleşir, harfler yukarıdan düşer
     cekirdek Çiçek açar — ortada ışık atar, şok dalgası, yapraklar merkezden dönerek açılır, harfler ortadan yayılır
     tarama   Işık perdesi — dikey ışık şeridi soldan sağa geçip logoyu ortaya çıkarır
     toz      Yıldız tozu — dağınık tanecikler toplanıp logonun ve yazının kenarlarını oluşturur, sonra dolar
     murekkep Kalemle çizim — yapraklar ve harfler ince kalemle çizilip boyanır
   Seçim `toplanti:intro` = stil | 'rnd' (VARSAYILAN — her açılışta farklı, son oynayan `toplanti:intro:last`) | 'off'; ayar ekranı look.js “Açılış”.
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
@media (hover:none){#intro .it-sk{display:none}}`;

  function line(i){const d=PET[i],m=d.slice(1).split(' ')[0].split(',').map(Number),[fx,fy]=FROM[i];
    return `M${fx},${fy} C${(fx*.42).toFixed(1)},${fy} ${(m[0]*2.1).toFixed(1)},${m[1].toFixed(1)} ${m[0]},${m[1]} L${d.slice(1)}`}

  function build(st){
    const el=document.createElement('div');el.id='intro';el.dataset.st=st;el.setAttribute('role','img');el.setAttribute('aria-label','Origo');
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
  const pref=()=>{try{const v=localStorage.getItem(PK)||'rnd';return v==='rnd'||v==='off'||STY[v]?v:'rnd'}catch{return 'rnd'}};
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
    st=STY[st]?st:choose();if(!STY[st])st='cizgi';
    if(EL)EL.remove();DONE=false;
    if(!document.getElementById('itCss')){const s=document.createElement('style');s.id='itCss';s.textContent=css;document.head.append(s)}
    EL=build(st);(document.body||document.documentElement).prepend(EL);
    /* ekran oranına göre sahne: dikey ekranda (telefon) logo ve yazı ekranı doldursun. İçerik merkezi y=99 (yaprakların altında yazı) */
    const fitVB=()=>{if(!EL)return;const sv=EL.querySelector('svg'),r=innerWidth/Math.max(1,innerHeight);sv.setAttribute('viewBox',r<.8?'-380 -316 760 830':r<1.15?'-470 -301 940 800':'-580 -286 1160 770')};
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
  if(document.visibilityState==='hidden'||OFF()||pref()==='off'){DONE=true;return}
  play();
})();
