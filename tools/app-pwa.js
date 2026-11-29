// Her uygulamayı AYRI yüklenebilir (PWA) yapar: apps/<slug>/manifest.webmanifest + icon-192.png + icon-512.png.
// Simgeler hub'daki ICONS/COLORS'tan (index.html) Playwright ile çizilir. Yeni uygulama ekleyince: node tools/app-pwa.js
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const root = path.join(__dirname, '..'), hub = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const grab = name => { const i = hub.indexOf(`const ${name}={`), j = hub.indexOf('};', i); return eval('(' + hub.slice(i + `const ${name}=`.length, j + 1) + ')') };
const ICONS = grab('ICONS'), COLORS = grab('COLORS');
const apps = JSON.parse(fs.readFileSync(path.join(root, 'apps.json'), 'utf8')).apps.filter(a => !a.url && fs.existsSync(path.join(root, 'apps', a.slug, 'index.html')));
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 512, height: 512 } });
  for (const a of apps) {
    const [bg, fg] = COLORS[a.color] || COLORS.gray, ic = ICONS[a.icon];
    const glyph = ic ? `<svg viewBox="0 0 24 24" style="width:52%;height:52%;fill:none;stroke:${fg};stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round">${ic}</svg>`
      : `<span style="font:600 200px system-ui;color:${fg}">${a.name[0]}</span>`;
    await p.setContent(`<html><body style="margin:0;width:512px;height:512px;display:grid;place-items:center;background:${bg}">${glyph}</body></html>`);
    const dir = path.join(root, 'apps', a.slug);
    await p.screenshot({ path: path.join(dir, 'icon-512.png') });
    await p.setViewportSize({ width: 192, height: 192 });
    await p.setContent(`<html><body style="margin:0;width:192px;height:192px;display:grid;place-items:center;background:${bg}">${glyph}</body></html>`);
    await p.screenshot({ path: path.join(dir, 'icon-192.png') });
    await p.setViewportSize({ width: 512, height: 512 });
    const dark = a.color === 'ink';
    const m = { name: a.name, short_name: a.name.length > 12 ? a.name.split(/\s+/)[0] : a.name, description: a.desc || '', id: `./apps/${a.slug}/`,
      start_url: './', scope: './', display: 'standalone', background_color: dark ? '#0E0E10' : '#FFFFFF', theme_color: bg,
      icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] };
    m.id = './'; /* her uygulamanın kimliği kendi klasörü (start_url ile aynı) */
    if (a.slug === 'galeri') { const rm = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8')); if (rm.share_target) m.share_target = { ...rm.share_target, action: './?share=1' } } /* telefonda “Paylaş → Galeri” */
    fs.writeFileSync(path.join(dir, 'manifest.webmanifest'), JSON.stringify(m, null, 2) + '\n');
    console.log('✓', a.slug);
  }
  await b.close()
})();
