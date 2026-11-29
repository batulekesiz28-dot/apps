/* Study Log — PLAN sekmesi: “Bugün ne kadar vaktin var?” → saatleri öğrenme hedeflerine dağıtır, her blok için sıradaki somut işi söyler.
   Kullanıcı isteği: Python, FL Studio, İngilizce (B2 → C1), Blender öğrenmek; “bugün şu kadar vaktim var” deyince 2 saat şuna, 1 saat buna.
   Yöntem (araştırma): kısa ve sık oturum > seyrek uzun oturum (aralıklı tekrar), aynı gün birkaç beceriyi karıştırmak (interleaving),
   her blokta izlemek değil ÜRETMEK (kod yaz, beat yap, sahne modelle, konuş/yaz), dil için her gün en az 20 dk.
   Kaynaklar ücretsiz ve resmi/tanınmış: CS50P, Automate the Boring Stuff, Image-Line FL Studio eğitimleri, Blender Studio / Blender Guru,
   BBC Learning English, Cambridge C1 Advanced örnekleri.
   Veri: set.plan {on:{id:bool}, w:{id:1-3}, at:{id:sıradaki bölüm}, map:{id:dersId}, last:{min, blocks}} — Study Log'un kendi kaydında (bulut dahil).
   Ana betikten ÖNCE yüklenir; Study Log global'lerini (set, saveSet, startRun, addTask, list, uid…) sadece çalışırken kullanır. */
const TRACKS = [
  { id: 'py', name: 'Python', color: '#3B82F6', w: 3, how: 'İzleme değil yazma: her bölümde örneği kendin yaz, sonra küçük bir değişiklik ekle.',
    units: [
      ['Kurulum + ilk program', 'Python ve VS Code kur, print/input ile selamlaşan bir program yaz.', 'https://cs50.harvard.edu/python/', 1],
      ['Değişkenler ve türler', 'Sayı, metin, bool; kullanıcıdan yaş al, 10 yıl sonraki yaşını yaz.', 'https://cs50.harvard.edu/python/weeks/0/', 2],
      ['Koşullar', 'if/elif/else: not hesaplayıcı (puan → harf notu).', 'https://cs50.harvard.edu/python/weeks/1/', 2],
      ['Döngüler', 'for/while: çarpım tablosu ve sayı tahmin oyunu.', 'https://cs50.harvard.edu/python/weeks/2/', 3],
      ['Listeler ve sözlükler', 'Alışveriş listesi programı: ekle, sil, göster.', 'https://automatetheboringstuff.com/', 3],
      ['Fonksiyonlar', 'Kendi fonksiyonlarınla basit hesap makinesi.', 'https://cs50.harvard.edu/python/weeks/0/', 2],
      ['Hatalar (try/except)', 'Yanlış girişte çökmeyen hesap makinesi.', 'https://cs50.harvard.edu/python/weeks/3/', 2],
      ['Kütüphaneler + pip', 'random, datetime; pip ile requests kur, bir siteden veri çek.', 'https://cs50.harvard.edu/python/weeks/4/', 3],
      ['Dosyalar', 'Not defteri: notları .txt dosyasına kaydet ve geri oku.', 'https://cs50.harvard.edu/python/weeks/6/', 3],
      ['Düzenli ifadeler', 'E-posta/telefon doğrulayan program.', 'https://cs50.harvard.edu/python/weeks/7/', 3],
      ['Nesneler (class)', 'Banka hesabı sınıfı: yatır, çek, bakiye.', 'https://cs50.harvard.edu/python/weeks/8/', 4],
      ['Otomasyon projesi', 'İndirilenler klasörünü türe göre düzenleyen betik.', 'https://automatetheboringstuff.com/', 5],
      ['Kendi projen', 'Sevdiğin bir şeye küçük bir uygulama: fikir → çalışan sürüm.', 'https://cs50.harvard.edu/python/project/', 8]] },
  { id: 'en', name: 'İngilizce', color: '#F59E0B', w: 3, daily: 20, how: 'Her gün az ama mutlaka; dinle → taklit et (shadowing) → kendi cümlenle yaz/konuş.',
    cycle: [
      ['Kelime (aralıklı tekrar)', 'C1 kelime destesinden 20 yeni kelime + dünkü tekrarlar (Anki).', 'https://apps.ankiweb.net/'],
      ['Dinleme + shadowing', 'BBC 6 Minute English / bir podcast: 10 dk dinle, 5 dk aynen tekrar et.', 'https://www.bbc.co.uk/learningenglish/'],
      ['Okuma', 'Bir uzun makale (The Guardian/BBC Future): bilinmeyen 10 kelimeyi not al.', 'https://www.bbc.com/future'],
      ['Yazma', '150–250 kelimelik görüş yazısı; yapay zekâya C1 düzeltmesi yaptır, hataları not al.', 'https://www.cambridgeenglish.org/exams-and-tests/qualifications/advanced/'],
      ['Konuşma', 'Bir konu seç, 3 dk kendini kaydet; dinle, takıldığın kelimeleri çalış.', 'https://www.bbc.co.uk/learningenglish/'],
      ['İzleme (altyazı İngilizce)', 'Sevdiğin bir dizi/YouTube kanalı İngilizce altyazıyla; 5 kalıp cümle çıkar.', 'https://www.youtube.com/'],
      ['Dil bilgisi (C1)', 'İleri yapılar: inversion, cleft sentences, mixed conditionals — örnek yaz.', 'https://learnenglish.britishcouncil.org/grammar/c1-grammar']] },
  { id: 'bl', name: 'Blender', color: '#F97316', w: 2, how: 'Her bölümün sonunda bir şeyi render al; takılınca kısayolu not et.',
    units: [
      ['Arayüz ve gezinme', 'Görünüm döndürme/kaydırma, nesne seçme, G/R/S kısayolları.', 'https://www.youtube.com/@BlenderGuru', 2],
      ['Donut 1: modelleme', 'Blender Guru Donut serisi: simit modeli.', 'https://www.youtube.com/@BlenderGuru', 3],
      ['Donut 2: malzeme + krema', 'Krema, renkler, temel malzemeler.', 'https://www.youtube.com/@BlenderGuru', 3],
      ['Donut 3: ışık + render', 'Işık, kamera, ilk render.', 'https://www.youtube.com/@BlenderGuru', 3],
      ['Modifier’lar', 'Subdivision, Mirror, Array, Bevel ile bir sandalye.', 'https://studio.blender.org/training/', 3],
      ['Low-poly sahne', 'Küçük bir ada/oda sahnesi (Grant Abbitt tarzı).', 'https://www.youtube.com/@grabbitt', 4],
      ['UV ve doku', 'UV açma, bir kutuya resim kaplama.', 'https://studio.blender.org/training/', 3],
      ['Shader düğümleri', 'Node ile ahşap/metal malzeme.', 'https://studio.blender.org/training/', 3],
      ['Işık ve kompozisyon', 'Üç nokta ışık, renk sıcaklığı, kamera açısı.', 'https://studio.blender.org/training/', 3],
      ['Animasyon temelleri', 'Anahtar kare, zıplayan top, graph editor.', 'https://studio.blender.org/training/', 4],
      ['Geometry Nodes giriş', 'Dağıtılmış çimen/taşlar.', 'https://studio.blender.org/training/', 4],
      ['Kendi sahnen', 'Kendi fikrin: model + malzeme + ışık + render.', 'https://studio.blender.org/', 8]] },
  { id: 'fl', name: 'FL Studio', color: '#A855F7', w: 2, how: 'Her oturumda 8 ölçülük bir şey bitir; dinlediğin bir şarkıyı taklit ederek öğren.',
    units: [
      ['Arayüz', 'Channel rack, playlist, piano roll, mixer nerede; ilk ses.', 'https://www.youtube.com/@ImageLine', 1],
      ['İlk davul kalıbı', 'Kick-snare-hihat ile 4 ölçü; tempo ve swing.', 'https://www.youtube.com/@ImageLine', 2],
      ['Piano roll + akorlar', 'Do majör/La minör akorlarla 4 akorluk döngü.', 'https://www.youtube.com/@ImageLine', 3],
      ['Melodi', 'Akorların üstüne gam içinden melodi.', 'https://www.youtube.com/@ImageLine', 3],
      ['Bas hattı', 'Kökten bas + davulla uyum (kick-bas).', 'https://www.youtube.com/@ImageLine', 2],
      ['Sample kullanımı', 'Sample kesme, pitch, Fruity Slicer.', 'https://www.image-line.com/fl-studio-learning/', 2],
      ['Mixer temelleri', 'Kanal yönlendirme, ses seviyeleri, pan.', 'https://www.image-line.com/fl-studio-learning/', 3],
      ['EQ + kompresör', 'Parametric EQ 2, Fruity Limiter ile temizlik.', 'https://www.image-line.com/fl-studio-learning/', 3],
      ['Efektler', 'Reverb, delay, sidechain.', 'https://www.image-line.com/fl-studio-learning/', 3],
      ['Şarkı düzeni', 'Intro-verse-chorus-drop; 2 dakikalık parça.', 'https://www.youtube.com/@ImageLine', 4],
      ['Otomasyon + geçişler', 'Filtre süpürme, riser, geçiş efektleri.', 'https://www.youtube.com/@ImageLine', 3],
      ['Bitir ve dışa aktar', 'Mastering temelleri, mp3 dışa aktar, birine dinlet.', 'https://www.image-line.com/fl-studio-learning/', 4]] }];

const plan = () => {
  set.plan ||= {}; const P = set.plan;
  P.on ||= {}; P.w ||= {}; P.at ||= {}; P.map ||= {}; P.cyc ||= {};
  for (const t of TRACKS) { if (!(t.id in P.on)) P.on[t.id] = true; if (!P.w[t.id]) P.w[t.id] = t.w; if (!(t.id in P.at)) P.at[t.id] = 0 }
  return P
};
/* her hedefin Study Log'da bir dersi olsun (aynı adlı ders varsa o kullanılır) — Notlar'ın ders defteri de bunu görür */
function planSubj(t) {
  const P = plan(); let s = set.subjects.find(x => x.id === P.map[t.id]) || set.subjects.find(x => x.name.toLocaleLowerCase('tr') === t.name.toLocaleLowerCase('tr'));
  if (!s) { s = { id: 's' + uid(), name: t.name, color: t.color, goalW: 0 }; set.subjects.push(s) }
  P.map[t.id] = s.id; return s
}
function weekMin(subjId) { const ws = weekStart(today()); return list().filter(s => s.subj === subjId && s.date >= ws && s.date <= addDays(ws, 6)).reduce((a, s) => a + s.min, 0) }
function nextOf(t) {
  const P = plan();
  if (t.cycle) { const i = (P.cyc[t.id] || 0) % t.cycle.length; const c = t.cycle[i]; return { t: c[0], what: c[1], url: c[2], i, cyc: true } }
  const i = Math.min(P.at[t.id] || 0, t.units.length - 1), u = t.units[i]; return { t: u[0], what: u[1], url: u[2], h: u[3], i, n: t.units.length, done: (P.at[t.id] || 0) >= t.units.length }
}
/* süreyi dağıt: öncelik payı + bu hafta geride kalana fazla; en az 25 dk blok, 15 dk'ya yuvarla; dil her gün en az 20 dk */
function allocate(T) {
  const P = plan(), act = TRACKS.filter(t => P.on[t.id]); if (!act.length || T < 15) return [];
  const sw = act.reduce((a, t) => a + P.w[t.id], 0), wk = {}; let wkAll = 0;
  for (const t of act) { wk[t.id] = weekMin(planSubj(t).id); wkAll += wk[t.id] }
  const need = act.map(t => { const want = (wkAll + T) * P.w[t.id] / sw; return { t, d: Math.max(5, want - wk[t.id]) } });
  let blocks = []; const sd = need.reduce((a, x) => a + x.d, 0);
  for (const x of need) blocks.push({ t: x.t, m: T * x.d / sd });
  const en = blocks.find(b => b.t.daily); if (en && T >= 60 && en.m < en.t.daily) { const add = en.t.daily - en.m; en.m = en.t.daily; for (const b of blocks) if (b !== en) b.m -= add * b.m / (T - en.m + add) }
  const MIN = T >= 90 ? 25 : 15;
  while (blocks.length > 1 && blocks.some(b => b.m < MIN)) { const s = blocks.reduce((a, b) => b.m < a.m ? b : a); blocks = blocks.filter(b => b !== s); const tot = blocks.reduce((a, b) => a + b.m, 0); for (const b of blocks) b.m += s.m * b.m / tot }
  for (const b of blocks) b.m = Math.max(15, Math.round(b.m / 15) * 15);
  let diff = T - blocks.reduce((a, b) => a + b.m, 0); const big = [...blocks].sort((a, b) => b.m - a.m)[0]; if (big) big.m = Math.max(15, big.m + diff);
  const ord = { py: 0, bl: 1, en: 2, fl: 3 }; /* zihni en çok zorlayan önce, yaratıcı/rahat olan sona */
  return blocks.sort((a, b) => ord[a.t.id] - ord[b.t.id]).map(b => ({ id: b.t.id, m: b.m }))
}
let planT = null;
function vPlan() {
  const P = plan(); planT ??= P.last?.min || 180;
  const blocks = allocate(planT), now = new Date(); let clock = now.getHours() * 60 + now.getMinutes();
  const hhmm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const rows = blocks.map((b, i) => {
    const t = TRACKS.find(x => x.id === b.id), n = nextOf(t), from = clock; clock += b.m + (i < blocks.length - 1 ? 10 : 0);
    return `<article class="pb" style="--pc:${t.color}"><div class="pt"><span class="num">${hhmm(from)}</span><i></i></div>
      <div class="pm"><div class="ph"><b>${esc(t.name)}</b><span class="num">${fs2(b.m)}</span></div>
        <p class="pn">${n.done ? 'Yol haritası bitti — kendi projeni geliştir.' : `<span class="pk">${n.cyc ? 'Bugün' : `Bölüm ${n.i + 1}/${n.n}`}</span> ${esc(n.t)}`}</p>
        <p class="pw">${esc(n.what)} <a href="${esc(n.url)}" target="_blank" rel="noopener">Kaynak ↗</a></p>
        <div class="pa"><button class="pbtn pri" data-pgo="${t.id}" data-pm="${b.m}">Başlat</button>${n.cyc ? `<button class="pbtn" data-pnx="${t.id}">Başka etkinlik</button>` : `<button class="pbtn" data-pdn="${t.id}">Bu bölümü bitirdim</button>`}</div></div></article>`
  }).join('');
  const brk = blocks.length > 1 ? `<p class="pnote">Bloklar arasında 10 dk mola var. Zihni en çok yoran (Python, Blender) önce; İngilizce her gün en az 20 dk.</p>` : '';
  return `<div class="view plan">
    <section class="card pq"><div class="h">Bugün ne kadar vaktin var?</div>
      <div class="row">${[60, 120, 180, 240, 300, 360].map(v => `<button class="chip num${planT === v ? ' on' : ''}" data-pt="${v}">${v / 60} sa</button>`).join('')}
        <label class="pcu"><input type="number" min="15" max="720" step="15" value="${planT}" id="ptIn" aria-label="Dakika"> dk</label></div>
      ${blocks.length ? '' : '<p class="pnote">Aşağıdan en az bir hedef aç.</p>'}</section>
    ${blocks.length ? `<section class="pl">${rows}</section>${brk}
      <div class="row pend"><button class="chip" data-pall>Hepsini görevlere ekle</button><span class="pnote">Görevler sayacın altında, derslerin içinde görünür.</span></div>` : ''}
    <section class="card pset"><div class="h">Hedeflerin</div>
      ${TRACKS.map(t => { const n = nextOf(t); return `<div class="ps"><button class="psw" role="switch" aria-checked="${!!P.on[t.id]}" data-pon="${t.id}" aria-label="${esc(t.name)}"><i style="background:${t.color}"></i></button>
        <div class="pi"><b>${esc(t.name)}</b><small>${t.cycle ? 'Her gün dönen etkinlikler' : n.done ? 'Bitti' : `Bölüm ${n.i + 1}/${n.n} · ${esc(n.t)}`} · bu hafta ${fs2(weekMin(planSubj(t).id))}</small><small class="ph2">${esc(t.how)}</small></div>
        <div class="pw2" role="group" aria-label="Öncelik">${[1, 2, 3].map(v => `<button class="chip${P.w[t.id] === v ? ' on' : ''}" data-pw="${t.id}" data-v="${v}">${['Az', 'Orta', 'Çok'][v - 1]}</button>`).join('')}</div></div>` }).join('')}
    </section></div>`
}
function planClick(e) {
  const P = plan(), b = e.target.closest('[data-pt],[data-pgo],[data-pdn],[data-pnx],[data-pon],[data-pw],[data-pall]'); if (!b) return;
  if (b.dataset.pt) { planT = +b.dataset.pt; P.last = { min: planT }; saveSet(); render(); return }
  if (b.dataset.pon) { P.on[b.dataset.pon] = !P.on[b.dataset.pon]; saveSet(); render(); return }
  if (b.dataset.pw) { P.w[b.dataset.pw] = +b.dataset.v; saveSet(); render(); return }
  if (b.dataset.pnx) { P.cyc[b.dataset.pnx] = (P.cyc[b.dataset.pnx] || 0) + 1; saveSet(); render(); return }
  if (b.dataset.pdn) { const t = TRACKS.find(x => x.id === b.dataset.pdn); P.at[t.id] = Math.min(t.units.length, (P.at[t.id] || 0) + 1); saveSet(); toast(`${t.name}: sıradaki bölüme geçildi`); render(); return }
  if (b.dataset.pgo) {
    const t = TRACKS.find(x => x.id === b.dataset.pgo), s = planSubj(t), n = nextOf(t);
    if (set.run) { toast('Önce çalışan sayacı bitir'); return }
    if (t.cycle) P.cyc[t.id] = (P.cyc[t.id] || 0) + 1; /* dil: yarın başka etkinlik */
    set.sel = s.id; saveSet(); startRun({ subj: s.id, topic: n.t, mode: 'down', target: +b.dataset.pm * 60, date: today() }); go('days'); return
  }
  if ('pall' in b.dataset) {
    for (const x of allocate(planT)) { const t = TRACKS.find(y => y.id === x.id), n = nextOf(t); addTask(planSubj(t).id, `${n.t} — ${fs2(x.m)}`) }
    saveSet(); toast('Bugünün planı görevlere eklendi'); return
  }
}
document.addEventListener('change', e => { if (e.target.id === 'ptIn') { const v = Math.max(15, Math.min(720, Math.round((+e.target.value || 0) / 15) * 15)); planT = v; plan().last = { min: v }; saveSet(); render() } });
