'use strict';
/* ════════════════════════════════════════════════════════════
   Galeri › Meme — komik videolar, kısa YouTube kesitleri, GIF'ler, görseller ve bağlantılar tek tür kartta.
   Esinlenme: Are.na (her şey aynı “blok”), Raindrop (bağlantı → kapaklı kart), Pinterest (taş duvar ızgara),
   Memeory / MeMemes (Paylaş menüsünden kaydet, etiket + arama, otomatik etiket).
   Kayıt: yerelde IndexedDB 'galeri' › blobs 'meme:list' (dizi) + dosyalar 'mf:<id>'; girişliyken bulut
   hub/gallery/memes/<id> (kart) + hub/gallery/memef/<id>_<i> (dosya parçaları, ≤700 KB; en çok 40 MB).
   Kart {id,k,url,vid,s,e,vert,title,site,author,th,w,h,dur,at,fav,tags,ut,note,joke,f{n,size,type},up,local,ai}
   k: yt (YouTube) · tt (TikTok) · ig (Instagram) · x (X/Twitter) · rd (Reddit) · vm (Vimeo) · vid (video) · img (görsel/GIF) · link
   ════════════════════════════════════════════════════════════ */
Object.assign(IC, {
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="8.8" cy="8.8" r="1.1" fill="currentColor"/><circle cx="15.2" cy="15.2" r="1.1" fill="currentColor"/><circle cx="12" cy="12" r="1.1" fill="currentColor"/>',
  smile: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.2a4.2 4.2 0 0 0 7 0M9.2 9.6v.4M14.8 9.6v.4"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.6"/><rect x="13" y="4" width="7" height="7" rx="1.6"/><rect x="4" y="13" width="7" height="7" rx="1.6"/><rect x="13" y="13" width="7" height="7" rx="1.6"/>',
  sync: '<path d="M19.5 12a7.5 7.5 0 0 1-13 5.1M4.5 12a7.5 7.5 0 0 1 13-5.1M17.5 3.5v3.4h-3.4M6.5 20.5v-3.4h3.4"/>',
  pen: '<path d="M4.5 19.5l1-4L15 6a2 2 0 0 1 3 3l-9.5 9.5z"/>',
  ext: '<path d="M14 4.5h5.5V10M19.5 4.5L11 13M17 13.5v4.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 5 18v-9a1.5 1.5 0 0 1 1.5-1.5H11"/>' });
const Meme = (() => {
  const M = new Map(); let fs = null, ready = false, F = lsg('meme:f', 'all'), G = lsg('meme:grp', false), cur = null, upQ = [], upRun = 0, aiQ = [], aiRun = false;
  const CH = 700000, MAXC = 40e6;
  const enc = encodeURIComponent;
  const KN = { yt: 'YouTube', tt: 'TikTok', ig: 'Instagram', x: 'X', rd: 'Reddit', vm: 'Vimeo', vid: 'Video', img: 'Görsel', link: 'Bağlantı' };
  const isVid = it => ['yt', 'tt', 'ig', 'vm', 'vid'].includes(it.k) && !(it.k === 'ig' && !it.vert);
  const list = () => [...M.values()].filter(x => !x.del).sort((a, b) => b.at - a.at);
  const host = u => { try { return new URL(u).hostname.replace(/^www\.|^m\./, '') } catch { return '' } };
  const fav = u => `https://www.google.com/s2/favicons?domain=${enc(host(u))}&sz=64`;
  const fmtT = s => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') };
  const parseT = x => { x = String(x || '').trim(); if (!x) return 0; if (/^\d+(\.\d+)?$/.test(x)) return +x; let m = x.match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/); if (m) return m[3] != null ? (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) : (+m[1]) * 60 + (+m[2]);
    m = x.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/i); return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0 };
  const uid = () => 'M' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const fetchT = (u, ms = 8000, o = {}) => { const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms); return fetch(u, { ...o, signal: ac.signal }).finally(() => clearTimeout(t)) };

  /* ── bağlantıyı tanı ── */
  function parseUrl(raw) {
    let u; try { u = new URL(String(raw).trim()) } catch { return null } if (!/^https?:$/.test(u.protocol)) return null;
    const h = u.hostname.replace(/^www\.|^m\./, ''), p = u.pathname;
    if (/(^|\.)youtube\.com$|^youtu\.be$|^youtube-nocookie\.com$/.test(h)) {
      if (p.startsWith('/clip/')) return { k: 'yt', url: u.href, clip: 1 };
      let id = h === 'youtu.be' ? p.slice(1).split('/')[0] : u.searchParams.get('v'), vert = 0; const m = p.match(/^\/(shorts|embed|live|v)\/([\w-]{11})/); if (m) { id = m[2]; vert = m[1] === 'shorts' ? 1 : 0 }
      if (id && /^[\w-]{11}$/.test(id)) return { k: 'yt', vid: id, vert, s: parseT(u.searchParams.get('t') || u.searchParams.get('start')), e: parseT(u.searchParams.get('end')), url: u.href }
    }
    if (/(^|\.)tiktok\.com$/.test(h)) { const m = p.match(/\/video\/(\d+)/); return { k: 'tt', vid: m?.[1] || '', vert: 1, url: u.href } }
    if (/(^|\.)instagram\.com$/.test(h)) { const m = p.match(/^\/(?:[\w.]+\/)?(reels?|p|tv)\/([\w-]+)/); if (m) return { k: 'ig', vid: m[2], vert: /reel|tv/.test(m[1]) ? 1 : 0, url: u.href } }
    if (/^(twitter|x|mobile\.twitter|fxtwitter|vxtwitter)\.com$/.test(h)) { const m = p.match(/status(?:es)?\/(\d+)/); if (m) return { k: 'x', vid: m[1], url: u.href } }
    if (/(^|\.)reddit\.com$|^redd\.it$/.test(h)) { const m = p.match(/\/r\/[\w]+\/comments\/\w+/); return { k: 'rd', vid: m ? m[0] : '', url: u.href } }
    if (/(^|\.)vimeo\.com$/.test(h)) { const m = p.match(/^\/(?:video\/)?(\d+)/); if (m) return { k: 'vm', vid: m[1], url: u.href } }
    if (/\.(mp4|webm|mov|m4v)(\?|$)/i.test(p)) return { k: 'vid', src: u.href, url: u.href };
    if (/\.(gif|jpe?g|png|webp|avif)(\?|$)/i.test(p) || /^i\.(imgur|redd)\.it$|^media\d*\.giphy\.com$/.test(h)) return { k: 'img', src: u.href, th: u.href, url: u.href };
    return { k: 'link', url: u.href };
  }

  /* ── bağlantının adı, kapağı, sitesi (noembed → TikTok oEmbed → sayfanın og: etiketleri) ── */
  async function meta(it) {
    const o = {}; if (it.k === 'yt' && it.vid) o.th = `https://i.ytimg.com/vi/${it.vid}/hqdefault.jpg`;
    let j = null; try { j = await (await fetchT('https://noembed.com/embed?url=' + enc(it.url), 8000)).json(); if (j.error) j = null } catch { }
    if (!j && it.k === 'tt') try { j = await (await fetchT('https://www.tiktok.com/oembed?url=' + enc(it.url), 8000)).json() } catch { }
    if (j) {
      if (j.title) o.title = String(j.title).slice(0, 200); if (j.author_name) o.author = j.author_name; if (j.provider_name) o.site = j.provider_name;
      if (j.thumbnail_url && !o.th) o.th = j.thumbnail_url; if (j.width && j.height && it.k !== 'yt') { o.w = j.width; o.h = j.height }
      const html = String(j.html || ''); if (it.k === 'tt' && !it.vid) { const m = html.match(/data-video-id="(\d+)"/) || String(j.embed_product_id || '').match(/^(\d+)$/); if (m) o.vid = m[1] }
      if (it.clip) { const m = html.match(/embed\/([\w-]{11})\?([^"']*)/); if (m) { o.vid = m[1]; o.cq = m[2].replace(/&amp;/g, '&'); o.th = `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg` } }
    }
    if ((!o.title || !o.th) && window.Cors && !['img', 'vid'].includes(it.k)) try {
      const { xml } = await Cors.get(it.url, { rss: false }); const d = new DOMParser().parseFromString(String(xml || '').slice(0, 400000), 'text/html');
      const mt = n => d.querySelector(`meta[property="${n}"],meta[name="${n}"]`)?.content?.trim() || '';
      if (!o.title) o.title = (mt('og:title') || mt('twitter:title') || d.title || '').slice(0, 200);
      if (!o.th) { let im = mt('og:image') || mt('twitter:image'); if (im) { try { im = new URL(im, it.url).href } catch { } o.th = im } }
      if (!o.site) o.site = mt('og:site_name'); if (!o.note && !it.note) { const ds = mt('og:description'); if (ds) o.desc = ds.slice(0, 300) }
    } catch { }
    if (!o.site) o.site = KN[it.k] !== 'Bağlantı' ? KN[it.k] : host(it.url);
    return o;
  }

  /* ── depo ── */
  const col = () => fs.collection('hub').doc('gallery').collection('memes'), fcol = () => fs.collection('hub').doc('gallery').collection('memef');
  let saveT = 0; const saveLocal = () => { clearTimeout(saveT); saveT = setTimeout(() => IDB.tx('blobs', 'readwrite', s => s.put([...M.values()], 'meme:list')).catch(() => { }), 200) };
  const clean = it => { const o = {}; for (const [k, v] of Object.entries(it)) if (v !== undefined && !k.startsWith('_')) o[k] = v; return o };
  async function put(it) { M.set(it.id, it); saveLocal(); if (fs) col().doc(it.id).set(clean(it)).then(() => { it.synced = 1; saveLocal() }).catch(e => toast('Meme buluta kaydedilemedi', e.code || e.message)) }
  async function patch(id, p) { const it = M.get(id); if (!it) return; Object.assign(it, p); saveLocal(); if (fs) col().doc(id).set(clean(p), { merge: true }).catch(() => { }) }
  async function kill(id) { const it = M.get(id); M.delete(id); saveLocal(); IDB.tx('blobs', 'readwrite', s => s.delete('mf:' + id)).catch(() => { });
    if (fs) { col().doc(id).delete().catch(() => { }); for (let i = 0; i < (it?.f?.n || 0); i++) fcol().doc(id + '_' + i).delete().catch(() => { }) } }
  async function start(f) {
    fs = f; const loc = await IDB.tx('blobs', 'readonly', s => s.get('meme:list')).catch(() => null); for (const it of loc || []) M.set(it.id, it); for (const it of [...M.values()]) if (it.del) kill(it.id); /* silinip sayfa kapanmış olanlar */ ready = true; repaint();
    if (fs) {
      let first = true; col().onSnapshot(q => {
        if (first) { const ids = new Set(q.docs.map(d => d.id)); for (const it of [...M.values()]) if (!ids.has(it.id)) { if (!it.synced) put(it); else M.delete(it.id) } } /* hiç buluta gitmemiş (çevrimdışı eklenen) gönderilir; gitmiş ama bulutta olmayan başka cihazda silinmiştir */
        q.docChanges().forEach(c => { if (c.type === 'removed') M.delete(c.doc.id); else M.set(c.doc.id, { ...M.get(c.doc.id), ...c.doc.data(), synced: 1 }) });
        first = false; saveLocal(); repaint(); for (const it of M.values()) if (it.f && !it.up && !it.local) queueUp(it.id);
      }, () => { });
    }
    setTimeout(() => { for (const it of list()) if (!it.ai) aiQ.push(it.id); aiPump() }, 4000);
  }
  /* dosya: önce bu cihaz, yoksa buluttan parçaları birleştir */
  async function file(it) {
    let b = await IDB.tx('blobs', 'readonly', s => s.get('mf:' + it.id)).catch(() => null); if (b) return b;
    if (!fs || !it.up || !it.f?.n) return null;
    try { const parts = await Promise.all([...Array(it.f.n)].map((_, i) => fcol().doc(it.id + '_' + i).get().then(d => d.data()?.d || '')));
      const bytes = parts.map(s => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++)u[i] = bin.charCodeAt(i); return u });
      b = new Blob(bytes, { type: it.f.type || 'application/octet-stream' }); IDB.tx('blobs', 'readwrite', s => s.put(b, 'mf:' + it.id)).catch(() => { }); return b } catch { return null }
  }
  function queueUp(id) { if (!upQ.includes(id)) upQ.push(id); upPump() }
  async function upPump() {
    if (upRun || !fs || !upQ.length) return; upRun = 1;
    while (upQ.length) { const id = upQ.shift(), it = M.get(id); if (!it || it.up) continue; const b = await IDB.tx('blobs', 'readonly', s => s.get('mf:' + id)).catch(() => null); if (!b) continue;
      try { const n = Math.ceil(b.size / CH); for (let i = 0; i < n; i++) { const d = await b2url(b.slice(i * CH, (i + 1) * CH)); await fcol().doc(id + '_' + i).set({ d: d.slice(d.indexOf(',') + 1), i, n }) }
        await patch(id, { up: 1, f: { ...it.f, n } }) } catch (e) { console.warn('meme yükle', e); upQ.push(id); break } }
    upRun = 0;
  }

  /* ── ekleme ── */
  async function addText(txt, extra = {}) {
    const urls = String(txt || '').match(/https?:\/\/[^\s<>"']+/g) || []; if (!urls.length) { toast('Bağlantı bulunamadı', 'YouTube, TikTok, Instagram, X, Reddit ya da herhangi bir site adresi yapıştır'); return 0 }
    let n = 0; for (const u of urls.slice(0, 20)) { const p = parseUrl(u.replace(/[).,;!?]+$/, '')); if (!p) continue;
      const dupe = list().find(x => x.url === p.url); if (dupe) { toast('Bu zaten var', dupe.title || host(p.url), ['Aç', () => open(dupe.id)]); continue }
      const it = { id: uid(), at: Date.now(), tags: [], ut: [], ...p, ...extra }; if (it.k === 'yt' && it.vid) it.th = `https://i.ytimg.com/vi/${it.vid}/hqdefault.jpg`; if (!it.site) it.site = KN[it.k] !== 'Bağlantı' ? KN[it.k] : host(it.url);
      await put(it); n++; repaint([it.id]);
      meta(it).then(async o => { const keep = extra.title ? { ...o, title: extra.title } : o; await patch(it.id, keep); repaint(); aiQ.push(it.id); aiPump() }) }
    if (n) toast(n > 1 ? `${n} meme eklendi` : 'Meme eklendi', 'kartı hazırlanıyor…'); return n;
  }
  async function addFiles(files) {
    files = [...files].filter(f => /^(video|image)\//.test(f.type) || /\.(mp4|webm|mov|m4v|gif|jpe?g|png|webp)$/i.test(f.name)); if (!files.length) return toast('Video ya da görsel değil', 'mp4, mov, webm, gif, jpg, png eklenebilir');
    let n = 0; for (const f of files) {
      try { const v = /^video\//.test(f.type) || /\.(mp4|webm|mov|m4v)$/i.test(f.name); const info = v ? await vidThumb(f) : await imgThumb(f);
        let b = f; if (!v && !/gif/i.test(f.type) && f.size > 3e6) { try { b = await shrink(await createImageBitmap(f), 2000, 1.6e6) } catch { } }
        const it = { id: uid(), at: Date.now(), k: v ? 'vid' : 'img', title: f.name.replace(/\.\w+$/, '').replace(/[_-]+/g, ' ').slice(0, 120), site: v ? 'Video' : /gif/i.test(f.type) ? 'GIF' : 'Görsel', tags: [], ut: [], ...info,
          f: { size: b.size, type: b.type || f.type, n: Math.ceil(b.size / CH) }, local: b.size > MAXC ? 1 : 0, fname: 1 };
        await IDB.tx('blobs', 'readwrite', s => s.put(b, 'mf:' + it.id)); await put(it); n++; repaint([it.id]); if (!it.local) queueUp(it.id); aiQ.push(it.id) }
      catch (e) { toast('Eklenemedi: ' + f.name, e.message) } }
    if (n) { const big = list().slice(0, n).some(x => x.local); toast(n > 1 ? `${n} meme eklendi` : 'Meme eklendi', big ? '40 MB’tan büyük dosya sadece bu cihazda durur' : fs ? 'buluta da gönderiliyor' : '') } aiPump();
  }
  function vidThumb(f) {
    return new Promise((ok, no) => { const v = document.createElement('video'), u = URL.createObjectURL(f); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = u;
      const fail = () => { URL.revokeObjectURL(u); no(new Error('video açılamadı')) }; const tm = setTimeout(fail, 15000);
      v.onerror = () => { clearTimeout(tm); fail() };
      v.onloadedmetadata = () => { v.currentTime = Math.min(1, (v.duration || 2) / 3) };
      v.onseeked = () => { clearTimeout(tm); const k = Math.min(1, 520 / Math.max(v.videoWidth, v.videoHeight || 1)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(v.videoWidth * k)); c.height = Math.max(1, Math.round(v.videoHeight * k));
        c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); const o = { th: c.toDataURL('image/jpeg', .76), w: v.videoWidth, h: v.videoHeight, dur: v.duration || 0, vert: v.videoHeight > v.videoWidth ? 1 : 0 }; URL.revokeObjectURL(u); ok(o) } })
  }
  async function imgThumb(f) { const bm = await createImageBitmap(f), k = Math.min(1, 520 / Math.max(bm.width, bm.height)), c = document.createElement('canvas'); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); return { th: c.toDataURL('image/jpeg', .8), w: bm.width, h: bm.height } }

  /* ── otomatik etiket (Galeri'nin ücretsiz Gemini anahtarıyla; yoksa başlıktaki kelimeler) ── */
  async function aiPump() {
    if (aiRun || !aiQ.length || typeof gemKey !== 'function' || !gemKey() || lsg('galeri:aiOff', false)) return; aiRun = true;
    while (aiQ.length) { const it = M.get(aiQ.shift()); if (!it || it.ai || it.del) continue;
      try { const parts = []; if (it.th?.startsWith('data:')) parts.push({ inlineData: { mimeType: 'image/jpeg', data: it.th.split(',')[1] } });
        else if (it.th) try { const r = await fetchT(it.th, 6000); if (r.ok) { const d = await b2url(await r.blob()); if (/^data:image\//.test(d) && d.length < 900000) parts.push({ inlineData: { mimeType: d.slice(5, d.indexOf(';')), data: d.split(',')[1] } }) } } catch { }
        parts.push({ text: `Bu bir meme / komik içerik kartı. Tür: ${KN[it.k]}. Başlık: ${it.title || '-'}. Kanal/kişi: ${it.author || '-'}. Site: ${it.site || '-'}.${it.desc ? ' Açıklama: ' + it.desc : ''}
Sadece JSON döndür: {"ad":"başlık anlamsız ya da dosya adıysa 2-6 kelimelik Türkçe ad, değilse boş","etiket":["6-10 kısa Türkçe arama kelimesi: konu, kişi/karakter, duygu (komik, utanç, sinir…), meme şablonu adı varsa"],"en":["aynı etiketlerin İngilizcesi"],"espri":"neden komik, tek kısa cümle (bilmiyorsan boş)"}` });
        let ok = false; for (let tr = 0; tr < 4 && !ok; tr++) { const Ms = await gemList(); if (!Ms.length) break; const m = Ms[0];
          const r = await fetchT(`${GM}models/${m}:generateContent`, 30000, { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': gemKey() }, body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 900 } }) }).catch(() => null);
          if (!r) continue; if (!r.ok) { if (r.status === 429 || r.status === 404) { gemBad[m] = 1; continue } break }
          const j = await r.json(), t = (j.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join(''); let A = {}; try { A = JSON.parse((t.match(/\{[\s\S]*\}/) || ['{}'])[0]) } catch { }
          const low = s => String(s).toLocaleLowerCase('tr').trim(); const tags = [...new Set([...(A.etiket || []), ...(A.en || [])].map(low).filter(s => s && s.length < 30))].slice(0, 20);
          const p = { ai: 1, tags }; if (A.espri) p.joke = String(A.espri).slice(0, 160); if (A.ad && (it.fname || !it.title)) p.title = String(A.ad).slice(0, 80);
          await patch(it.id, p); ok = true; repaint() }
        if (!ok) await patch(it.id, { ai: 1 }) } catch (e) { console.warn('meme ai', e) }
      await new Promise(r => setTimeout(r, 600)) }
    aiRun = false;
  }

  /* ── çizim ── */
  const norm = s => String(s || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
  const textOf = it => norm([it.title, it.author, it.site, it.note, it.joke, it.desc, KN[it.k], ...(it.tags || []), ...(it.ut || []), host(it.url || '')].join(' '));
  function filtered() {
    let L = list(); const q = norm(V.q || '').trim();
    if (F === 'vid') L = L.filter(isVid); else if (F === 'img') L = L.filter(x => x.k === 'img'); else if (F === 'link') L = L.filter(x => !isVid(x) && x.k !== 'img'); else if (F === 'fav') L = L.filter(x => x.fav); else if (F.startsWith('#')) { const t = F.slice(1); L = L.filter(x => [...(x.ut || []), ...(x.tags || [])].includes(t)) }
    if (q) { const W = q.split(/\s+/); L = L.map(x => { const t = textOf(x); let s = 0; for (const w of W) if (t.includes(w)) s += norm(x.title).includes(w) ? 3 : 1; return [s, x] }).filter(([s]) => s >= W.length).sort((a, b) => b[0] - a[0]).map(x => x[1]) }
    return L;
  }
  /* türlere ayır (kullanıcı: “meme kartları bir tarafa, komedi videoları bir tarafa”) — sadece Hepsi süzgecinde ve aramasızken */
  const GR = [['vid', 'Komedi videoları', 'play', isVid], ['img', 'Meme kartları', 'smile', x => x.k === 'img'], ['link', 'Gönderiler ve bağlantılar', 'link', x => !isVid(x) && x.k !== 'img']];
  const grouping = () => G && F === 'all' && !norm(V.q || '').trim();
  const groups = L => GR.map(([k, n, i, f]) => ({ k, n, i, L: L.filter(f) })).filter(g => g.L.length);
  const ordered = () => grouping() ? groups(filtered()).flatMap(g => g.L) : filtered();
  const photoMemes = () => { try { return typeof live === 'function' && typeof catOf === 'function' ? live().filter(x => catOf(x) === 'meme') : [] } catch { return [] } };
  function topTags() { const c = new Map(); for (const it of list()) for (const t of it.ut || []) c.set(t, (c.get(t) || 0) + 5); for (const it of list()) for (const t of (it.tags || []).slice(0, 6)) c.set(t, (c.get(t) || 0) + 1); return [...c].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 10).map(x => x[0]) }
  const hue = s => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) % 360; return h };
  function card(it, neu) {
    const ar = it.w && it.h ? Math.max(.56, Math.min(1.9, it.w / it.h)) : it.vert ? .5625 : it.k === 'link' || it.k === 'x' || it.k === 'rd' ? 1.78 : 1.33;
    const badge = isVid(it) ? `<span class="me-k">${ic('play')}${it.s || it.e ? `${fmtT(it.s)}–${it.e ? fmtT(it.e) : ''}` : it.dur ? fmtT(it.dur) : ''}</span>` : it.k === 'link' || it.k === 'x' || it.k === 'rd' ? `<span class="me-k">${ic('link')}</span>` : '';
    const ph = `<span class="me-ph" style="--h:${hue(it.title || it.url || it.id)}"><b>${E((it.title || host(it.url) || '').slice(0, 80))}</b></span>`;
    const media = it.th ? `<img src="${E(it.th)}" alt="" loading="lazy" decoding="async" draggable="false" referrerpolicy="no-referrer" data-meimg>${ph.replace('class="me-ph"', 'class="me-ph alt" aria-hidden="true"')}` : ph.replace('class="me-ph"', 'class="me-ph" aria-hidden="true"');
    const sub = [it.author, it.site].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(' · ');
    return `<article class="me-c${neu ? ' new' : ''}" data-mid="${it.id}">
      <button class="me-m" data-mopen="${it.id}" style="aspect-ratio:${ar}" aria-label="${E(it.title || KN[it.k])} — aç">${media}${badge}</button>
      <div class="me-b"><b>${E(it.title || (it.k === 'link' ? host(it.url) : KN[it.k]))}</b>${sub ? `<span class="me-s">${it.url ? `<img src="${fav(it.url)}" alt="" loading="lazy">` : ''}${E(sub)}</span>` : ''}${it.joke ? `<span class="me-j">${E(it.joke)}</span>` : ''}</div>
      <button class="me-fv${it.fav ? ' on' : ''}" data-mfav="${it.id}" title="Favori" aria-label="${it.fav ? 'Favoriden çıkar' : 'Favorilere ekle'}" aria-pressed="${!!it.fav}">${ic('heart')}</button>
      <button class="me-mo" data-mmore="${it.id}" title="Diğer" aria-label="Diğer işlemler">${ic('more')}</button></article>`;
  }
  function html(neu = []) {
    if (!ready) return `<div class="me-g" style="margin-top:20px">${'<div class="skel me-sk"></div>'.repeat(8)}</div>`;
    const N = new Set(neu), all = list(), L = filtered(), tt = topTags();
    const chips = [['all', 'Hepsi'], ['vid', 'Videolar'], ['img', 'Görseller'], ['link', 'Bağlantılar'], ['fav', '♥ Favoriler'], ...tt.map(t => ['#' + t, '#' + t])];
    let h = `<div class="me-add"><label class="me-in">${ic('link')}<input id="meUrl" type="url" inputmode="url" placeholder="Bağlantı yapıştır: YouTube, Shorts, TikTok, Instagram, X, Reddit…" aria-label="Meme bağlantısı yapıştır" autocomplete="off" enterkeyhint="done"></label><button class="btn" data-maddurl>Ekle</button><button class="btn ghost" data-mfile>${ic('dl')}Dosya</button></div>`;
    if (all.length) h += `<div class="me-f" role="toolbar" aria-label="Süz">${chips.map(([k, l]) => `<button data-mf="${E(k)}" class="${F === k ? 'on' : ''}" aria-pressed="${F === k}">${E(l)}</button>`).join('')}<span class="me-sp"></span><button class="ib${G ? ' on' : ''}" data-mgrp title="Türlere ayır: videolar, meme kartları, bağlantılar (T)" aria-label="Türlere ayır" aria-pressed="${!!G}">${ic('grid')}</button><button class="ib" data-mrand title="Rastgele meme (R)" aria-label="Rastgele meme">${ic('dice')}</button></div>`;
    if (!all.length) return h + `<div class="empty fade"><div class="art">${ic('smile')}</div><h2>Meme koleksiyonun boş</h2><p>Komik bir YouTube kesitini, Shorts'u, TikTok'u ya da herhangi bir bağlantıyı yukarı yapıştır; video, GIF ya da görseli sürükle bırak. Hepsi karta dönüşür, sonra adıyla ya da içeriğiyle bulursun.<br><br>Telefonda Galeri’yi uygulama olarak yüklersen YouTube/TikTok’ta <b>Paylaş → Galeri</b> de çalışır.</p></div>`;
    if (!L.length) return h + `<div class="empty fade"><div class="art">${ic('smile')}</div><h2>Bulunamadı</h2><p>${V.q ? `“${E(V.q)}” ile eşleşen meme yok.` : 'Bu süzgeçte meme yok.'}</p><button class="btn ghost" data-mf="all">Hepsini göster</button></div>`;
    if (grouping()) {
      const pm = photoMemes();
      return h + groups(L).map(g => `<section class="me-gs" data-mg="${g.k}"><div class="me-sh"><h2>${E(g.n)}</h2><span>${g.L.length}</span></div><div class="me-g">${g.L.map(x => card(x, N.has(x.id))).join('')}</div></section>`).join('')
        + (pm.length ? `<section class="me-gs" data-mg="ph"><div class="me-sh"><h2>Fotoğraflarındaki memeler</h2><span>${pm.length}</span><small>yapay zekâ ayırdı · Fotoğraflar’dan</small></div><div class="gr">${pm.slice(0, 60).map(x => tile(x)).join('')}</div></section>` : '');
    }
    return h + `<div class="me-g">${L.map(x => card(x, N.has(x.id))).join('')}</div>`;
  }
  function toggleGroup() { G = !G; lss('meme:grp', G); if (G && F !== 'all') { F = 'all'; lss('meme:f', F) } const m = $('#main'); anim(m, [{ opacity: .4, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.16,1,.3,1)' }); repaint(); toast(G ? 'Türlere ayrıldı' : 'Tek liste', G ? 'videolar, meme kartları ve bağlantılar ayrı bölümlerde' : 'en yeniler önce') }
  function repaint(neu) { if (V.tab !== 'me' || !ready) return; const m = $('#main'), y = scrollY, a = document.activeElement?.id; m.innerHTML = html(neu); if (a === 'meUrl') { const i = $('#meUrl'); i.focus() } scrollTo(0, y); sub() }
  function sub() { if (V.tab !== 'me') return; const n = list().length, v = list().filter(isVid).length; $('#sub').textContent = n ? `${n} meme${v ? ` · ${v} video` : ''}` : 'Henüz meme yok' }

  /* ── görüntüleyici ── */
  let vl = [];
  function embed(it) {
    const s = Math.floor(it.s || 0), e = Math.floor(it.e || 0);
    if (it.k === 'yt' && it.vid) return it.cq ? `https://www.youtube.com/embed/${it.vid}?autoplay=1&playsinline=1&rel=0&${it.cq}` : `https://www.youtube-nocookie.com/embed/${it.vid}?autoplay=1&playsinline=1&rel=0&modestbranding=1${s ? '&start=' + s : ''}${e ? '&end=' + e : ''}`;
    if (it.k === 'tt' && it.vid) return `https://www.tiktok.com/embed/v2/${it.vid}?autoplay=1`;
    if (it.k === 'ig' && it.vid) return `https://www.instagram.com/${it.vert ? 'reel' : 'p'}/${it.vid}/embed/`;
    if (it.k === 'x' && it.vid) return `https://platform.twitter.com/embed/Tweet.html?id=${it.vid}&dnt=true${document.documentElement.dataset.theme === 'dark' ? '&theme=dark' : ''}`;
    if (it.k === 'rd' && it.vid) return `https://embed.reddit.com${it.vid}/?embed=true&theme=${document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'}`;
    if (it.k === 'vm' && it.vid) return `https://player.vimeo.com/video/${it.vid}?autoplay=1${s ? '#t=' + s + 's' : ''}`;
    return '';
  }
  function box(it) {
    const ar = it.k === 'tt' ? .5625 : it.k === 'ig' ? (it.vert ? .56 : .8) : it.k === 'x' ? .8 : it.k === 'rd' ? .9 : it.w && it.h ? it.w / it.h : it.vert ? .5625 : 16 / 9;
    const mw = Math.min(innerWidth - (PHONE() ? 0 : 140), 1200), mh = innerHeight - (PHONE() ? 210 : 190); let w = Math.min(mw, mh * ar); return [Math.round(w), Math.round(w / ar)];
  }
  async function open(id, L) {
    vl = (L || ordered()).map(x => x.id); if (!vl.includes(id)) vl.unshift(id); cur = id;
    let v = $('.me-v'); if (!v) { v = document.createElement('div'); v.className = 'me-v'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', 'Meme'); document.body.appendChild(v); document.body.style.overflow = 'hidden'; history.pushState({ me: 1 }, '', location.hash || '#meme'); wire(v) }
    paintV(true);
  }
  async function paintV(first) {
    const v = $('.me-v'), it = M.get(cur); if (!v || !it) return close(); const i = vl.indexOf(cur), [w, h] = box(it), src = embed(it);
    let st;
    if ((it.k === 'vid' || it.k === 'img') && (it.f || it.src)) st = `<div class="me-st" style="width:${w}px;height:${h}px"><span class="spin"></span></div>`;
    else if (src) st = `<div class="me-st fr" style="width:${w}px;height:${h}px"><iframe src="${E(src)}" title="${E(it.title || KN[it.k])}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`;
    else st = `<a class="me-st lk" href="${E(it.url)}" target="_blank" rel="noopener" style="width:${Math.min(w, 720)}px">${it.th ? `<img src="${E(it.th)}" alt="" referrerpolicy="no-referrer">` : `<span class="me-ph" style="--h:${hue(it.title || it.url)}"><b>${E(it.title || host(it.url))}</b></span>`}<span class="me-lkb">${ic('link')}${E(host(it.url))}'da aç</span></a>`;
    const tags = [...new Set([...(it.ut || []), ...(it.tags || []).slice(0, 8)])];
    v.innerHTML = `<button class="ib me-x" data-mv="x" title="Kapat (Esc)" aria-label="Kapat">${ic('x')}</button>
      ${vl.length > 1 ? `<button class="me-nv p" data-mv="p" title="Önceki (←)" aria-label="Önceki"${i <= 0 ? ' disabled' : ''}>${ic('l')}</button><button class="me-nv n" data-mv="n" title="Sonraki (→)" aria-label="Sonraki"${i >= vl.length - 1 ? ' disabled' : ''}>${ic('r')}</button>` : ''}
      <div class="me-in2">${st}
      <div class="me-info"><div class="me-tt"><b>${E(it.title || KN[it.k])}</b><small>${E([it.author, it.site].filter(Boolean).join(' · '))}${it.s || it.e ? ` · kesit ${fmtT(it.s)}–${it.e ? fmtT(it.e) : 'son'}` : ''}${vl.length > 1 ? ` · ${i + 1}/${vl.length}` : ''}</small>${it.joke || it.note ? `<p>${E(it.note || it.joke)}</p>` : ''}${tags.length ? `<div class="me-tg">${tags.map(t => `<button data-mtag="${E(t)}">#${E(t)}</button>`).join('')}</div>` : ''}</div>
      <div class="me-ac"><button class="ib${it.fav ? ' on' : ''}" data-mv="fav" title="Favori (F)" aria-label="Favori" aria-pressed="${!!it.fav}">${ic('heart')}</button><button class="ib" data-mv="edit" title="Düzenle (E)" aria-label="Düzenle">${ic('pen')}</button>${it.url ? `<a class="ib" href="${E(it.url)}" target="_blank" rel="noopener" title="Kaynakta aç" aria-label="Kaynakta aç">${ic('ext')}</a>` : ''}<button class="ib" data-mv="more" title="Diğer" aria-label="Diğer işlemler">${ic('more')}</button></div></div></div>`;
    if (first) anim(v.querySelector('.me-in2'), [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.16,1,.3,1)' });
    if ((it.k === 'vid' || it.k === 'img') && (it.f || it.src)) {
      const b = it.src ? null : await file(it); if (cur !== it.id) return; const box2 = v.querySelector('.me-st'); if (!box2) return;
      if (!b && !it.src) { box2.innerHTML = `<p class="me-err">${it.local ? 'Bu dosya sadece yüklendiği cihazda (40 MB’tan büyük).' : 'Dosya henüz buluta ulaşmadı; yüklendiği cihazda Galeri’yi bir kez aç.'}</p>`; return }
      const u = b ? URL.createObjectURL(b) : it.src; v._u && URL.revokeObjectURL(v._u); v._u = b ? u : null;
      if (it.k === 'img') box2.innerHTML = `<img src="${E(u)}" alt="${E(it.title || '')}">`;
      else { box2.innerHTML = `<video src="${E(u)}" controls autoplay loop playsinline></video>`; const vd = box2.querySelector('video'); if (it.s) vd.currentTime = it.s; vd.ontimeupdate = () => { if (it.e && vd.currentTime >= it.e) vd.currentTime = it.s || 0 }; vd.play().catch(() => { vd.muted = true; vd.play().catch(() => { }) }) }
    }
  }
  function nav(d) { const i = vl.indexOf(cur) + d; if (i < 0 || i >= vl.length) return; cur = vl[i]; const s = $('.me-v .me-in2'); paintV(); s && anim($('.me-v .me-in2'), [{ opacity: .3, transform: `translateX(${d * 36}px)` }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }) }
  function close(fromPop) { const v = $('.me-v'); if (!v) return; v._u && URL.revokeObjectURL(v._u); v.remove(); document.body.style.overflow = ''; cur = null; if (!fromPop && history.state?.me) history.back() }
  function wire(v) {
    v.addEventListener('click', e => { const b = e.target.closest('[data-mv]'), t = e.target.closest('[data-mtag]'); if (t) { close(); F = '#' + t.dataset.mtag; lss('meme:f', F); repaint(); return }
      if (!b) { if (e.target === v) close(); return } const k = b.dataset.mv, it = M.get(cur);
      if (k === 'x') close(); else if (k === 'p') nav(-1); else if (k === 'n') nav(1); else if (k === 'fav') { patch(cur, { fav: !it.fav }); paintV(); repaint() } else if (k === 'edit') edit(cur); else if (k === 'more') { const r = b.getBoundingClientRect(); more(cur, r.left - 160, r.top - 10) } });
    let sx = 0, sy = 0, on = false; v.addEventListener('pointerdown', e => { if (e.target.closest('iframe,video,button,a,input')) return; on = true; sx = e.clientX; sy = e.clientY });
    v.addEventListener('pointerup', e => { if (!on) return; on = false; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) nav(dx < 0 ? 1 : -1); else if (dy < -70) nav(1); else if (dy > 90) close() });
  }

  /* ── düzenle, menü ── */
  function edit(id) {
    const it = M.get(id); if (!it) return; $('.aik-bg.me-e')?.remove(); const w = document.createElement('div'); w.className = 'aik-bg me-e'; const clip = isVid(it) && ['yt', 'vid', 'vm'].includes(it.k);
    w.innerHTML = `<form class="aik" role="dialog" aria-modal="true" aria-labelledby="meET"><h2 id="meET">Kartı düzenle</h2>
      <label><span>Başlık</span><input name="t" value="${E(it.title || '')}" maxlength="140" autocomplete="off"></label>
      ${clip ? `<div class="me-cl"><label><span>Kesit başı</span><input name="s" value="${it.s ? fmtT(it.s) : ''}" placeholder="0:00" inputmode="numeric" autocomplete="off"></label><label><span>Kesit sonu</span><input name="e" value="${it.e ? fmtT(it.e) : ''}" placeholder="sona kadar" inputmode="numeric" autocomplete="off"></label></div><p class="aik-n">Sadece komik kısmı oynasın: başlangıç ve bitişi dakika:saniye yaz (ör. 1:12 – 1:25).</p>` : ''}
      <label><span>Etiketler <small>virgülle</small></span><input name="g" value="${E((it.ut || []).join(', '))}" placeholder="kedi, okul, tepki" autocomplete="off"></label>
      <label><span>Not</span><input name="n" value="${E(it.note || '')}" maxlength="200" placeholder="neden komik, kime atacaksın…" autocomplete="off"></label>
      <div class="aik-b"><button class="btn" type="submit">Kaydet</button><button class="btn ghost" type="button" data-mex>Vazgeç</button></div></form>`;
    document.body.appendChild(w); const f = w.querySelector('form'); f.t.focus(); f.t.select();
    const shut = () => w.remove(); w.addEventListener('click', e => { if (e.target === w || e.target.closest('[data-mex]')) shut() }); w.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); shut() } });
    f.onsubmit = async e => { e.preventDefault(); const low = s => s.toLocaleLowerCase('tr').trim().replace(/^#/, ''); const p = { title: f.t.value.trim(), ut: [...new Set(f.g.value.split(',').map(low).filter(Boolean))].slice(0, 12), note: f.n.value.trim(), fname: 0 };
      if (clip) { p.s = parseT(f.s.value); p.e = parseT(f.e.value); if (p.e && p.e <= p.s) { toast('Kesit sonu başından sonra olmalı'); return } }
      await patch(id, p); shut(); repaint(); if ($('.me-v')) paintV(); toast('Kaydedildi') };
  }
  function more(id, x, y) {
    const it = M.get(id); if (!it) return;
    menu(x, y, [['Aç', () => open(id), 'play'], [it.fav ? 'Favoriden çıkar' : 'Favori', () => { patch(id, { fav: !it.fav }); repaint(); $('.me-v') && paintV() }, 'heart'], ['Düzenle · kesit, etiket', () => edit(id), 'pen'],
      it.url ? ['Kaynakta aç', () => window.open(it.url, '_blank', 'noopener'), 'ext'] : null, it.url ? ['Bağlantıyı kopyala', () => navigator.clipboard?.writeText(it.url).then(() => toast('Kopyalandı')), 'link'] : null,
      it.f ? ['İndir', async () => { const b = await file(it); if (!b) return toast('Dosya bu cihazda yok'); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = (it.title || 'meme').replace(/[\\/:*?"<>|]+/g, ' ').slice(0, 60) + '.' + ((b.type.split('/')[1] || 'bin').replace('quicktime', 'mov').replace('jpeg', 'jpg')); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000) }, 'dl'] : null,
      '-', ['Sil', () => del(id), 'trash', 'red']].filter(Boolean));
  }
  function del(id) { const it = M.get(id); if (!it) return; it.del = 1; if ($('.me-v')) { vl = vl.filter(x => x !== id); if (vl.length) { cur = vl[Math.min(vl.length - 1, Math.max(0, vl.indexOf(cur)))] || vl[0]; paintV() } else close() } repaint();
    let undone = false; toast('Meme silindi', it.title || '', ['Geri al', () => { undone = true; delete it.del; repaint() }], 6000); setTimeout(() => { if (!undone) kill(id) }, 6500) }

  /* ── olaylar (sadece Meme sekmesinde) ── */
  document.addEventListener('click', e => {
    if (V.tab !== 'me' || e.target.closest('.me-v,.cm')) return; const t = e.target;
    const o = t.closest('[data-mopen]'); if (o) { open(o.dataset.mopen); return }
    const fv = t.closest('[data-mfav]'); if (fv) { const it = M.get(fv.dataset.mfav); patch(it.id, { fav: !it.fav }); fv.classList.toggle('on', !!it.fav); fv.setAttribute('aria-pressed', !!it.fav); if (it.fav) anim(fv, [{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.3,1.6,.5,1)' }); return }
    const mo = t.closest('[data-mmore]'); if (mo) { const r = mo.getBoundingClientRect(); more(mo.dataset.mmore, r.right - 210, r.bottom + 4); return }
    const f = t.closest('[data-mf]'); if (f) { F = f.dataset.mf; lss('meme:f', F); repaint(); return }
    if (t.closest('[data-mrand]')) return rand();
    if (t.closest('[data-mgrp]')) return toggleGroup();
    if (t.closest('[data-maddurl]')) { const i = $('#meUrl'); if (i.value.trim()) addText(i.value).then(n => { if (n) i.value = '' }); else i.focus(); return }
    if (t.closest('[data-mfile]')) return $('#mfile').click();
  });
  document.addEventListener('contextmenu', e => { if (V.tab !== 'me') return; const c = e.target.closest('#main .me-c'); if (!c) return; e.preventDefault(); more(c.dataset.mid, e.clientX, e.clientY) });
  document.addEventListener('keydown', e => {
    if (e.target.id === 'meUrl' && e.key === 'Enter') { e.preventDefault(); const i = e.target; if (i.value.trim()) addText(i.value).then(n => { if (n) i.value = '' }); return }
    if (!$('.me-v')) return; if ($('.aik-bg.me-e') || $('.cm')) return; const k = e.key;
    if (k === 'Escape') { e.stopImmediatePropagation(); close() } else if (k === 'ArrowLeft' || k === 'ArrowUp') { e.preventDefault(); nav(-1) } else if (k === 'ArrowRight' || k === 'ArrowDown') { e.preventDefault(); nav(1) }
    else if (k === 'f' || k === 'F') $('.me-v [data-mv=fav]')?.click(); else if (k === 'e' || k === 'E') { e.preventDefault(); edit(cur) } else if (k === 'Delete') del(cur);
    else if (k === ' ') { const vd = $('.me-v video'); if (vd) { e.preventDefault(); vd.paused ? vd.play() : vd.pause() } }
    e.stopImmediatePropagation();
  }, true);
  addEventListener('popstate', () => { if ($('.me-v') && !history.state?.me) close(true) }, true);
  /* kart kapağı yüklenemezse (süresi dolan Instagram/TikTok kapakları) renkli başlık kapağı kalır */
  document.addEventListener('error', e => { const im = e.target; if (im.tagName === 'IMG' && im.hasAttribute('data-meimg')) { im.remove() } }, true);
  /* fareyle üstüne gelince kendi videon sessiz oynar (Pinterest/9GAG gibi önizleme) */
  let hv = null; document.addEventListener('pointerover', async e => { if (V.tab !== 'me' || e.pointerType !== 'mouse') return; const m = e.target.closest?.('.me-m'); if (!m || m === hv) return; hv = m; const it = M.get(m.dataset.mopen); if (!it?.f || it.k !== 'vid' || m.querySelector('video')) return;
    const b = await IDB.tx('blobs', 'readonly', s => s.get('mf:' + it.id)).catch(() => null); if (!b || hv !== m) return; const u = URL.createObjectURL(b), vd = document.createElement('video'); vd.src = u; vd.muted = true; vd.loop = true; vd.playsInline = true; vd.className = 'me-pv'; if (it.s) vd.currentTime = it.s; m.appendChild(vd); vd.play().catch(() => { });
    const out = () => { if (m.matches(':hover')) return; vd.remove(); URL.revokeObjectURL(u); m.removeEventListener('pointerleave', out); if (hv === m) hv = null }; m.addEventListener('pointerleave', out) });
  function rand() { const L = filtered(); if (!L.length) return; const sh = [...L].sort(() => Math.random() - .5); open(sh[0].id, sh) }

  return { start, html, repaint, sub, addText, addFiles, open, close, rand, toggleGroup, parseUrl, get ready() { return ready }, get list() { return list() }, isOpen: () => !!$('.me-v'), _M: M };
})();
