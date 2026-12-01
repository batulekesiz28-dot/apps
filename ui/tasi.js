/* Taşı köprüsü (hub): AppShell açıkken öbür cihazdan Taşı'ya bir şey gelirse — Taşı sekmesi önde değilse — adada bildirim.
   Veri hub/tasi/items (Taşı uygulamasıyla aynı); sadece açılıştan SONRA gelenler, bu cihazın gönderdikleri hariç (appshell:devid). */
window.TasiHub = (() => {
  let off = null;
  const fromN=n=>{n=String(n||'Öbür cihaz');const v=(n.match(/[aeıioöuü](?=[^aeıioöuü]*$)/i)||['a'])[0].toLowerCase(),c=/[fstkçşhp]$/i.test(n)?'t':'d';return n+c+('eiöü'.includes(v)?'en':'an')};
  const dev = () => { try { return JSON.parse(localStorage.getItem('appshell:devid')) || '' } catch { return '' } };
  function start(fs) {
    if (!fs || off) return; const t0 = Date.now();
    off = fs.collection('hub').doc('tasi').collection('items').where('at', '>', t0).onSnapshot(q => {
      q.docChanges().forEach(c => {
        if (c.type !== 'added') return; const d = c.doc.data(); if (!d || d.dev === dev()) return;
        const H = window.HUB; if (!H) return; const cur = H.cur?.(); if (cur?.open && cur.slug === 'tasi' && !document.hidden) return;
        const link = d.k === 'text' && /^\s*https?:\/\/\S+\s*$/.test(d.text || '');
        const what = d.k === 'text' ? (link ? 'Bağlantı' : String(d.text).slice(0, 90)) : (/^image\//.test(d.type || '') ? 'Fotoğraf' : d.name);
        const acts = [['Aç', () => H.open?.('p:tasi'), 1]];
        if (d.k === 'text') acts.push([link ? 'Bağlantıyı aç' : 'Kopyala', () => link ? open(d.text.trim(), '_blank', 'noopener') : navigator.clipboard?.writeText(d.text).catch(() => { })]);
        H.alert?.({ ic: '⇄', img: d.th || '', t: `${fromN(d.devn)} geldi`, sub: what, acts, ms: 9000, key: 'tasi-' + d.id });
      });
    }, () => { });
  }
  return { start };
})();
