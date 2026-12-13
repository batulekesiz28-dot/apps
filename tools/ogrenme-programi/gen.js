// 26 haftalık (6 ay) öğrenme programı üreticisi. Eski programdaki video bölümlerini (zaman damgaları, konular) yeniden kullanır.
// Kullanım: node gen.js old.json program.html  → program.html içindeki DAYS ve PHASES satırlarını yeniler.
const fs = require('fs');
const OLD = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const OUT = process.argv[3];

// ---- eski videolar: ad → {vid, segs:[{s,e,topics}]}
const V = {};
for (const d of OLD) for (const b of d.blocks) {
  if (!b.video) continue;
  const v = b.video, x = (V[v.name] = V[v.name] || { vid: v.vid, name: v.name, segs: [] });
  if (!x.segs.some(s => s.s === v.s)) x.segs.push({ s: v.s, e: v.e, topics: b.topics || [] });
}
const vid = n => { if (!V[n]) throw new Error('video yok: ' + n); return V[n]; };
const ref = (n, s) => ({ vid: vid(n).vid, name: n, s });

// Videoyu n parçaya, sürece göre dengeli böl (bölüm sınırlarında).
function chunks(n, k) {
  const segs = vid(n).segs, L = segs.map(s => s.e - s.s), N = L.length;
  if (k > N) throw new Error(n + ': ' + N + ' bölüm var, istenen ' + k);
  // en uzun parçayı en kısa tutan bölme (DP)
  const pre = [0]; L.forEach(x => pre.push(pre.at(-1) + x));
  const best = Array.from({ length: k + 1 }, () => Array(N + 1).fill(Infinity)), cut = best.map(r => r.map(() => 0));
  best[0][0] = 0;
  for (let j = 1; j <= k; j++) for (let i = j; i <= N; i++) for (let p = j - 1; p < i; p++) {
    const v = Math.max(best[j - 1][p], pre[i] - pre[p]);
    if (v < best[j][i]) { best[j][i] = v; cut[j][i] = p; }
  }
  const out = []; let i = N;
  for (let j = k; j >= 1; j--) { const p = cut[j][i]; const part = segs.slice(p, i);
    out.unshift({ s: part[0].s, e: part.at(-1).e, topics: part.flatMap(s => s.topics) }); i = p; }
  return out.map(c => ({ video: { vid: vid(n).vid, name: n, s: c.s, e: c.e }, topics: c.topics }));
}

const T = {
  Python: 'Videoyu izlerken kodu kendin de yaz. Sonra videoya bakmadan bir örneği baştan yaz ve bir şey değiştir.',
  Godot: 'Videodakini adım adım kendi projende yap. Bitince bir şeyi kendi fikrinle değiştir (hız, renk, yeni bir düğme…).',
  Blender: 'Videodakini Blender’da birlikte yap. Bitince modele kendi dokunuşunu ekle (renk, şekil, ek parça).',
  'FL Studio': 'Videodakini FL’de birlikte yap. Kalan sürede kendi küçük denemeni yap ve kaydet.',
  Senaryo: 'Videoyu izle, aşağıdaki yazma görevini yap.'
};
// Kuyruk elemanları: video parçaları ya da görev (gün sayılı).
const V_ = (n, k) => chunks(n, k).map(c => ({ ...c, task: null }));
const G = (task, days = 1, r) => Array.from({ length: days }, (_, i) => ({ task: task + (days > 1 ? ` (${i + 1}/${days}. gün)` : ''), ref: r }));
const flat = a => a.flat();

// ================= KUYRUKLAR =================
const BRO = 'Bro Code — Python Full Course', CC = 'Clear Code — The new ultimate introduction to Godot',
  BRK = 'Brackeys — How to make a Video Game (Godot)', B3D = 'Brackeys — How to make 3D Games in Godot',
  CTRL = 'Clear Code — Godot Control nodes (menüler)', FPS = 'GDQuest — Your First 3D Game (FPS)',
  RL = 'freeCodeCamp — Godot 4 Roguelike Course';

// 1. dönem (6 hafta, 36 hafta içi gün)
const PY1 = flat([
  V_(BRO, 24),
  G('Hesap makinesi 2.0: 4 işlem, sıfıra bölmede hata yakalama (try/except), “devam mı?” döngüsü.'),
  G('Yapılacaklar listesi: ekle / sil / listele; liste bir .txt dosyasına kaydedilsin, açılınca geri gelsin.'),
  G('Adam asmaca’yı kendi kelime listenle yaz; kolay / orta / zor seviyesi ekle.'),
  G('Taş-kâğıt-makas: 3 kazanan alır, her turdan sonra skor tablosu.'),
  G('Metin macera oyunu: 5 oda, sözlükle harita (“kuzey”, “güney”…), bir oda kilitli, anahtar başka odada.'),
  G('Dünkü macera oyununu class’larla yeniden yaz: Oda ve Oyuncu sınıfları.'),
  G('Zar istatistiği: 10.000 kez 2 zar at, her toplamın kaç kez geldiğini yıldızlarla (***) çiz.'),
  G('Banka programı: bakiye dosyaya kaydedilsin, program kapanıp açılınca kalsın.'),
  G('Quiz oyunu: sorular bir JSON dosyasından okunsun (json modülü).'),
  G('Mini alıştırma günü: FizzBuzz, palindrom kontrolü, 1–100 arası asallar, ilk 20 Fibonacci — her biri 15 dk.'),
  G('Kendi fikrin: 1 saatte bitecek bir mini program yap ve bitir.'),
  G('Köprü günü: Python’da yazdığın sayı tahmin oyununu Godot’ta GDScript ile yap. İki dilin farklarını not al. Python bitti!')
]);
const GD1 = flat([
  V_(BRK, 3), V_('Brackeys — GDScript Tutorial', 2), V_(CC, 13).slice(0, 6),
  G('Oyun 1 — Pong: yeni proje; iki raket (W/S ve ↑/↓), top duvarlardan seksin (move_and_collide + bounce).'),
  G('Pong: top raketten seksin, her vuruşta biraz hızlansın; skor Label ile görünsün.', 1, ref(BRK, 3755)),
  G('Pong: vuruş ve puan sesi (ücretsiz ses: kenney.nl) ve hızı sınırlı bilgisayar rakip.', 1, ref(BRK, 4066)),
  G('Pong: Başla / Çık menüsü, Windows için export, bir arkadaşına oynat. Oyun 1 bitti!', 1, ref(BRK, 4456)),
  V_(CC, 13).slice(6), V_('GDQuest — Your First 2D Game (Survivor)', 3),
  G('Oyun 2 — Platformer: yeni proje, TileMapLayer ile ilk bölümün zemini.', 1, ref(CC, 20153)),
  G('Platformer: koşma, zıplama, yerçekimi; coyote time ekle.', 1, ref(CC, 17204)),
  G('Platformer: oyuncu animasyonları — bekleme / koşma / zıplama.', 1, ref(CC, 18550)),
  G('Platformer: kamera takibi, toplanabilir altınlar ve skor.', 1, ref(BRK, 1700)),
  G('Platformer: devriye gezen düşman; 3 can, ölünce bölüm yeniden başlasın.', 1, ref(BRK, 2518)),
  G('Platformer: bölüm sonu bayrağı, sonraki bölüme geçiş.', 1, ref(CC, 15732)),
  G('Platformer: 2. bölümü tasarla, 1. bölümden zor olsun; içinde hareketli platformlar (Tween) olsun.', 1, ref(CC, 19609)),
  G('Platformer: ateş eden düşman.', 1, ref(CC, 17837)),
  G('Platformer: ana menü, Esc ile duraklatma, HUD (can, altın, bölüm).'),
  G('Platformer: ses efektleri ve müzik (kenney.nl / opengameart.org).', 1, ref(CC, 16435)),
  G('Platformer: bir arkadaşına oynat, 3 hatayı düzelt; export al, itch.io’ya yükle. Oyun 2 bitti!', 1, ref(BRK, 4456))
]);

// 2. dönem (7 hafta, 42 gün) — 3D oyun + Blender
const GD2 = flat([
  V_(B3D, 1), V_(FPS, 4), V_(CTRL, 6),
  G('Oyun 3 — 3D macera: gri kutularla (greybox) bölüm planı.', 2, ref(B3D, 373)),
  G('3D: üçüncü şahıs karakter kontrolcüsü (yürü, koş, zıpla).', 3, ref(FPS, 2700)),
  G('3D: fareyle dönen üçüncü şahıs kamera (SpringArm3D).'),
  G('3D: Blender’da yaptığın kuyu ve varili oyuna aktar.', 1, ref('Octodemy — Exporting 3D Models to Godot 4', 0)),
  G('3D: kendi Blender karakterini aktar, bekleme/yürüme animasyonlarını AnimationTree ile bağla.', 3, ref(B3D, 2143)),
  G('3D: toplanabilir objeler ve sayaç HUD’u.'),
  G('3D: NavigationAgent3D ile oyuncuyu takip eden düşman.', 3),
  G('3D: saldırı ve can sistemi.', 3),
  G('3D: ışık, WorldEnvironment, gökyüzü.', 1, ref(B3D, 2364)),
  G('3D: ana menü ve ayarlar (ses, fare hassasiyeti).', 2, ref(CTRL, 2854)),
  G('3D: 3 farklı bölge tasarla, Blender modellerinle döşe (her bölgeye 2 gün).', 6),
  G('3D: ses ve müzik.'),
  G('3D: kaydet / yükle sistemi.'),
  G('3D: bir arkadaşına oynat, hataları düzelt.', 2),
  G('3D: export al, itch.io’ya yükle. Oyun 3 bitti!')
]);
const BL2 = flat([
  V_('Blender Guru — Beginner Blender Tutorial (2026, Donut)', 8),
  V_('Grant Abbitt — Low-Poly Well', 1), V_('Grant Abbitt — Low Poly Barrel', 1),
  V_('Octodemy — Exporting 3D Models to Godot 4', 1),
  V_('Imphenzia — Low Poly Character (Model, Rig, Animate)', 3),
  V_('CGDive — Beginner Blender Rigging Course (2026)', 2),
  V_('Joey Carlino — Character animation for impatient people', 1),
  G('Oyun 3 için model: taş ve kaya seti (3 farklı boy).'),
  G('Oyun 3 için model: low-poly ağaç (2 çeşit) ve mantar / çalı seti.'),
  G('Oyun 3 için model: ahşap sandık (kapağı açılabilen ayrı parça).'),
  G('Oyun 3 için model: çit ve tahta köprü.'),
  G('Oyun 3 için model: küçük ev (kapı, pencere, çatı).', 2),
  V_('Crashsune — Create a 3D Low Poly Character', 6),
  G('Oyun 3 için model: düşman yaratığı (basit, low-poly).'),
  G('Düşmanına rig ve yürüme animasyonu.'),
  G('Karakterine yeni animasyon: saldırı.'),
  G('Karakterine yeni animasyon: zıplama.'),
  G('Oyun 3 için model: kılıç ve kalkan.'),
  G('Oyun 3 için model: iksir şişesi (cam malzeme dene).'),
  G('Oyun 3 için model: fener (ışık yayan malzeme).'),
  G('Oyun 3 için model: hazine sandığı + altın yığını.'),
  G('Oyun 3’ün 1. bölgesi için sahne: modellerini bir araya getir.'),
  G('Oyun 3’ün 2. bölgesi için sahne.'),
  G('Oyun 3’ün 3. bölgesi için sahne.'),
  G('En iyi 3 modelini güzel ışıkla render al: portföyün başlasın.'),
  G('Eksik kalan modelleri bitir, hepsini Godot’a temiz export et.')
]);

// 3. dönem (5 hafta, 30 gün) — müzik + Oyun 4’ün temeli
const FL3 = flat([
  V_('FL Studio (resmi) — Complete Beginner’s Tutorial', 2),
  G('Müzik: 8 ölçülük davul ritmi (kick, snare, hi-hat).'),
  V_('freeCodeCamp — Music Production with FL Studio', 4),
  G('Müzik: ritmin üstüne 4 akor (Piano Roll).'),
  G('Müzik: akorların üstüne basit melodi.'),
  G('Müzik: bas hattı ekle; davul + bas + akor + melodi 4 katman.'),
  V_('Ethan Davis — Music Theory For Producers', 1),
  G('Müzik: sevdiğin bir oyun müziğinin melodisini kulaktan Piano Roll’a çıkar.'),
  V_('Zectro — A Guide to Making Video Game Music', 1),
  G('Müzik: ana menü müziği — 30 sn, döngü (loop) olabilsin.'),
  V_('Zectro — Video Game Music in 1 Min / 10 Min / 1 Hour', 1),
  G('Müzik: zıplama, altın, hasar ses efektleri (3xOsc ile).'),
  G('Müzik: savaş müziği — hızlı tempo, 45 sn döngü.'),
  G('Müzik: hüzünlü tema — yavaş, piyano.'),
  V_('Jaies — How to Make a Video Game Soundtrack', 1),
  G('Müzik: ortam (ambient) müziği — orman ya da mağara.'),
  G('Müzik: Oyun 3’ün her bölgesine ayrı tema.', 2),
  G('Müzik: mix pratiği — seviyeler ve EQ.'),
  G('Müzik: ses seviyesi otomasyonu ve yumuşak geçişler (fade).'),
  G('Müzik: parçalarını WAV + OGG dışa aktar, Godot’ta döngüye al.'),
  G('Müzik: 2 dakikalık tam bir parça bitir (giriş, ana kısım, bitiş).'),
  G('Oyun 4 için 3 kısa müzik taslağı (her biri 15–20 sn).', 2),
  G('Oyun 4’ün ana teması (taslak).', 2)
]);
const GD3 = flat([
  G('Oyun 4 — tamamen senin oyunun: 1 sayfalık plan (tür, ana mekanik, 3 bölüm + boss, hedef süre 10 dk). Küçük tut!'),
  G('Oyun 4: türündeki 2–3 oyunu 20’şer dk oyna; neyi alacağını, neyi almayacağını yaz.'),
  G('Oyun 4: oynanabilir en basit hâli (prototip) — sadece kutular.', 4),
  G('Oyun 4: prototipi 2 kişiye oynat. Eğlenceli mi? Değilse mekaniği şimdi değiştir.'),
  G('Oyun 4: ana mekaniği güçlendir.', 4),
  G('Oyun 4: 2 düşman türü.', 3),
  G('Oyun 4: can / hasar, ölme ve checkpoint.', 2),
  G('Oyun 4: kamera ve kontrol hissi (ivme, zıplama eğrisi, girdi tamponu).', 2),
  G('Oyun 4: 1. bölüm greybox.', 3),
  G('Oyun 4: 1. bölüm tam (düşmanlar, toplanabilirler, sonu).', 3),
  G('Oyun 4: HUD ve duraklatma menüsü.', 2, ref(CTRL, 4785)),
  G('Oyun 4: ayarlar ve kaydetme.', 2, ref(CTRL, 4785)),
  G('Oyun 4: ara test — 3 kişiye oynat, notlara göre düzelt.', 2)
]);

// 4. dönem (8 hafta, 48 gün) — Oyun 4’ü bitir: Godot + kendi varlıkların (Blender / FL dönüşümlü)
const GD4 = flat([
  G('Oyun 4: 2. bölüm greybox.', 3),
  G('Oyun 4: 2. bölüm tam.', 4),
  G('Oyun 4: 3. bölüm.', 5),
  G('Oyun 4: boss savaşı (önce kutularla; model sonra gelecek).', 5),
  G('Oyun 4: kendi Blender karakterini ve düşmanlarını yerleştir.', 3),
  G('Oyun 4: kendi müziğini ve ses efektlerini koy.', 3),
  G('Oyun 4: ara sahneler ve basit diyalog sistemi (Senaryo yazılarını kullan).', 3),
  G('Oyun 4: ana menü ve bitiş ekranı.', 2),
  G('Oyun 4: zorluk ayarı.'),
  G('Oyun 4: gizli oda ve küçük sürprizler.'),
  G('Oyun 4: oyun hissi (efekt, ekran sarsıntısı, ses).', 3, ref(RL, 22383)),
  G('Oyun 4: hata avı — baştan sona oyna, her hatayı listele, düzelt.', 3),
  G('Oyun 4: 3–5 kişiye oynat, notlara göre düzelt.', 4),
  G('Oyun 4: boss modelini, eşyaları ve çevre setlerini yerleştir.'),
  G('Oyun 4: performans kontrolü ve export (Windows + Web).', 2),
  G('Oyun 4: itch.io sayfası (ekran görüntüleri, açıklama, kapak).', 2),
  G('Oyun 4’ü yayınla ve arkadaşlarına duyur. Oyun 4 bitti!'),
  G('Geriye bakış: 6 ayda ne öğrendin, sıradaki oyunun 1 sayfalık planı.', 2)
]);
const BL4 = flat([
  G('Oyun 4 için ana karakter modeli.', 3),
  G('Ana karakter: rig + bekleme / koşma / zıplama / saldırı animasyonları.', 3),
  G('Oyun 4: 1. düşman modeli + animasyon.', 2),
  G('Oyun 4: 2. düşman modeli + animasyon.', 2),
  G('Oyun 4: 1. bölüm çevre seti.', 2),
  G('Oyun 4: boss modeli + animasyon.', 3),
  G('Oyun 4: 2. bölüm çevre seti.', 2),
  G('Oyun 4: 3. bölüm çevre seti.', 2),
  G('Oyun 4: eşyalar ve toplanabilirler.'),
  G('Oyun 4: menü arka planı render.'),
  G('Oyun 4: itch.io kapak görseli render.'),
  G('Modellerde son düzeltmeler (ölçek, malzeme, poligon sayısı); güncellemeyi itch.io’ya yükle.', 2)
]).map(x => ({ ...x, sub: 'Blender' }));
const FL4 = flat([
  G('Oyun 4’ün ana teması (bitmiş hâli).', 3),
  G('Oyun 4: 1. bölüm müziği.', 2),
  G('Oyun 4: 2. bölüm müziği.', 2),
  G('Oyun 4: 3. bölüm müziği.', 2),
  G('Oyun 4: boss müziği.', 2),
  G('Oyun 4: menü müziği.'),
  G('Oyun 4: ses efekti paketi — zıplama, vuruş, hasar, toplama.', 2),
  G('Oyun 4: arayüz sesleri (tıklama, açılma, kapanma).'),
  G('Oyun 4: zafer ve game over jingle’ları.'),
  G('Oyun 4: ortam (ambient) katmanları.', 2),
  G('Mix: bütün parçaların ses seviyesi birbirine denk olsun.', 2),
  G('Döngü noktalarını ayarla, OGG olarak dışa aktar.'),
  G('Tanıtım videosu için 30 sn müzik.'),
  G('Son dinleme ve düzeltmeler.', 2)
]).map(x => ({ ...x, sub: 'FL Studio' }));
// Blender / FL dönüşümlü
const ASSET4 = []; for (let i = 0; i < Math.max(BL4.length, FL4.length); i++) { if (BL4[i]) ASSET4.push(BL4[i]); if (FL4[i]) ASSET4.push(FL4[i]); }

// Pazar: Senaryo (26 hafta, oyun hikâyesi odaklı)
const SC = [
  ['Extra Credits — The Three Pillars of Game Writing', 'Oyun için aklındaki 3 hikâye fikrini ikişer cümleyle yaz. Hepsini “Senaryo” adlı bir klasörde tut.'],
  ['Tyler Mowery — How to ACTUALLY Write a Logline', '3 fikrin her biri için tek cümlelik logline yaz. En iyisini seç.'],
  ['StudioBinder — Three Act Structure Explained', 'Seçtiğin fikrin 3 perdesini birer paragraf yaz.'],
  ['Think Story — Want vs Need', 'Ana karakter kartı: ne istiyor, aslında neye ihtiyacı var, en büyük kusuru, en çok neyden korkuyor.'],
  ['Extra Credits — Design Mechanics First', 'Hikâyen oyunun mekaniğiyle nasıl bağlanıyor? Oyuncunun yaptığı şey hikâyeyi nasıl ilerletiyor? Yarım sayfa.'],
  ['Thomas Brush — Writing A Great Story For Your Game', 'Videodaki ölçülere göre hikâyeni gözden geçir; zayıf 2 yeri düzelt.'],
  ['Bookfox — 9 Character Building Techniques', 'Kötü karakter / engel kartı: ne istiyor, neden kahramanın karşısında?'],
  ['Reedsy — The Save the Cat Beat Sheet', '15 adımı kendi hikâyene uygula; her adıma tek cümle.'],
  ['Tucker Berke — How to Write Dialogue That Doesn’t Suck', 'İki karakterin tartıştığı 1 sayfalık diyalog yaz.'],
  ['StudioBinder — How to Write Great Dialogue', 'Geçen haftaki diyaloğu yeniden yaz: karakterler asıl derdini açıkça söylemesin.'],
  [null, 'Oyun 3’ün dünyası için bir paragraf “lore” (dünyanın geçmişi) yaz.'],
  [null, 'Oyun 3 için 5 NPC repliği ve 1 kısa ara sahne diyaloğu yaz.'],
  ['StudioBinder — Screenplay Formatting 101', 'Oyun 3’ün ara sahnesini senaryo formatında yaz (sahne başlığı, aksiyon, karakter adı, diyalog).'],
  [null, 'Oyun 4’ün hikâyesi: logline ve dünya (1 paragraf).'],
  ['StudioBinder — The First 10 Pages Explained', 'Oyun 4’ün ilk 5 dakikası: oyuncu ne görüyor, kanca ne? Yarım sayfa.'],
  [null, 'Oyun 4: ana karakter ve kötü karakter kartları.'],
  [null, 'Oyun 4: 3 perde ve 15 adım.'],
  ['Standard Story Company — Write better dialogue in 8 minutes', 'Oyun 4: NPC diyalogları (her NPC’ye 3 replik).'],
  [null, 'Oyun 4: açılış ara sahnesi (senaryo formatında).'],
  [null, 'Oyun 4: her bölümün başı ve sonu için kısa metinler.'],
  [null, 'Oyun 4: final ara sahnesi.'],
  ['StudioBinder — Save the Cat: Interstellar in 15 Beats', 'Oyun 4’ün hikâyesini 15 adımla yeniden kontrol et; eksik adımı ekle.'],
  [null, 'Oyundaki bütün metinleri baştan oku; her birini kısalt.'],
  [null, 'Hikâyeni bir arkadaşına 2 dakikada anlat. Nerede sıkıldı? Orayı düzelt.'],
  [null, 'itch.io sayfası için hikâye kancası: 3 cümlelik tanıtım yazısı.'],
  [null, 'Geriye bakış: ilk fikrinle son hâli yan yana oku, farkları not al.']
].map(([n, task]) => n ? { ...chunks(n, 1)[0], task } : { task });

const SUN = {
  1: 'Haftanın tekrarı: bu hafta bitmeyen Godot işini bitir, ya da bu hafta yaptığın bir şeyi videoya bakmadan baştan kendin yap.',
  2: 'Haftanın tekrarı: yetişmeyen Godot / Blender işini bitir; bittiyse Oyun 3’ü baştan sona oyna ve 3 not al.',
  3: 'Tampon gün: yetişmeyen Godot / FL işini bitir; bittiyse Oyun 4’ü oyna ve 3 not al.',
  4: 'Tampon gün: yetişmeyen Godot / Blender / FL işini bitir; bittiyse oyunu baştan sona oyna ve 3 not al.'
};

// ================= TAKVİM =================
const PH = [ // [hafta sayısı, [[ders, dk, kuyruk], ...]]
  [6, [['Python', 75, PY1], ['Godot', 105, GD1]]],
  [7, [['Godot', 105, GD2], ['Blender', 75, BL2]]],
  [5, [['Godot', 105, GD3], ['FL Studio', 75, FL3]]],
  [8, [['Godot', 120, GD4], [null, 60, ASSET4]]]
];
const start = new Date('2026-12-14T12:00:00Z'); // Pazartesi
const iso = d => d.toISOString().slice(0, 10);
const DAYS = []; let week = 0, sc = 0;
PH.forEach(([weeks, subs], pi) => {
  const phase = pi + 1;
  const need = weeks * 6;
  for (const [sub, , q] of subs) if (q.length !== need) console.error(`!! ${phase}. dönem ${sub || 'varlık'}: ${q.length} gün, gereken ${need}`);
  let k = 0;
  for (let w = 0; w < weeks; w++) {
    week++;
    for (let dd = 0; dd < 7; dd++) {
      const date = new Date(start.getTime() + (DAYS.length) * 864e5);
      if (dd === 6) {
        const s = SC[sc++];
        DAYS.push({ date: iso(date), week, phase, blocks: [
          { sub: 'Godot', min: 135, task: SUN[phase] },
          { sub: 'Senaryo', min: 45, ...(s.video ? { video: s.video, topics: s.topics } : {}), task: s.task }
        ] });
        continue;
      }
      const blocks = subs.map(([sub, min, q]) => {
        const it = q[k] || { task: 'Serbest pratik.' };
        const sb = sub || it.sub;
        const b = { sub: sb, min };
        if (it.video) { b.video = it.video; b.topics = it.topics; }
        b.task = it.task || T[sb];
        if (it.ref) b.ref = it.ref;
        return b;
      });
      DAYS.push({ date: iso(date), week, phase, blocks });
      k++;
    }
  }
});
if (sc !== SC.length) console.error('!! senaryo', sc, SC.length);

// ================= YAZ =================
let html = fs.readFileSync(OUT, 'utf8');
html = html.replace(/const DAYS = \[.*?\];\n/s, () => 'const DAYS = ' + JSON.stringify(DAYS) + ';\n');
fs.writeFileSync(OUT, html);
const last = DAYS[DAYS.length - 1];
console.log('gün', DAYS.length, DAYS[0].date, '→', last.date, 'hafta', last.week);
const mins = {}; DAYS.forEach(d => d.blocks.forEach(b => mins[b.sub] = (mins[b.sub] || 0) + b.min));
console.log('saat', Object.fromEntries(Object.entries(mins).map(([k, v]) => [k, Math.round(v / 60)])));
const per = new Set(DAYS.map(d => d.blocks.reduce((a, b) => a + b.min, 0))); console.log('günlük dk', [...per]);
