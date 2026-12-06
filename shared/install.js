/* Her uygulama AYRI yüklenebilir (kendi simgesi, kendi penceresi): skin.js yükler.
   - apps/<slug>/manifest.webmanifest bağlanır (tools/app-pwa.js üretir), kök sw.js kaydedilir (yükleme şartı).
   - Sayfa tek başına açıkken (çerçevede değil) tarayıcı “yüklenebilir” derse küçük çubuk: “<Ad>'ı uygulama olarak yükle”.
     ?install ile açılınca hemen; yoksa bir kez (kapatınca bir daha sormaz: appshell:instno:<slug>). iPhone/iPad'de Paylaş → Ana Ekrana Ekle yönergesi.
   Hub'da: uygulamaya sağ tık → “Ayrı uygulama olarak indir”. Güncellemeler kendiliğinden gelir (site canlı açılır, önbellek yok). */
(function () {
  var m = location.pathname.match(/^(.*\/)apps\/([a-z0-9-]+)\//); if (!m) return; /* SON /apps/<slug>/ (GitHub Pages yolu da /apps/ ile başlıyor) */
  var root = m[1], slug = m[2], dir = root + 'apps/' + slug + '/', top = window.top === window;
  if (!document.querySelector('link[rel=manifest]')) { var l = document.createElement('link'); l.rel = 'manifest'; l.href = dir + 'manifest.webmanifest'; document.head.appendChild(l) }
  if (!top) return;
  try { if ('serviceWorker' in navigator && isSecureContext) { navigator.serviceWorker.register(root + 'sw.js', { scope: root }).catch(function () { }) } } catch (e) { }
  var standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone; if (standalone) return;
  var want = /[?&]install\b/.test(location.search), key = 'appshell:instno:' + slug, no = false; try { no = !!localStorage.getItem(key) } catch (e) { }
  window.ASInstall = window.ASInstall || null;
  addEventListener('beforeinstallprompt', function (e) { window.ASInstall = { prompt: function () { return e.prompt() } } });
  if (no && !want) return;
  var an = document.querySelector('meta[name="application-name"]'), name = an ? an.content : (document.title || slug).split(/[—·|-]/)[0].trim();
  function bar(html, act) {
    if (document.getElementById('asInst')) return;
    var b = document.createElement('div'); b.id = 'asInst'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Uygulamayı yükle');
    b.style.cssText = 'position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom));translate:-50% 0;z-index:2147483000;display:flex;align-items:center;gap:10px;max-width:min(520px,calc(100vw - 24px));padding:10px 10px 10px 16px;border-radius:16px;background:#18181B;color:#FAFAFA;font:500 13.5px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:0 18px 44px -14px rgba(0,0,0,.55);opacity:0;transition:opacity .3s,translate .4s cubic-bezier(.3,1.3,.5,1)';
    b.innerHTML = '<span style="flex:1;min-width:0">' + html + '</span>' + (act ? '<button data-i="y" style="height:38px;padding:0 14px;border:0;border-radius:11px;background:#FAFAFA;color:#18181B;font:600 13px system-ui;cursor:pointer">Yükle</button>' : '') +
      '<button data-i="x" aria-label="Kapat" style="width:38px;height:38px;border:0;border-radius:11px;background:transparent;color:#A1A1AA;font-size:18px;cursor:pointer">×</button>';
    document.body.appendChild(b); requestAnimationFrame(function () { b.style.opacity = 1; b.style.translate = '-50% -4px' });
    b.addEventListener('click', function (e) { var k = e.target.closest('[data-i]'); if (!k) return; if (k.dataset.i === 'y' && act) act(); try { localStorage.setItem(key, '1') } catch (er) { } b.remove() })
  }
  addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); var ev = e; window.ASInstall = { prompt: function () { return ev.prompt() } };
    setTimeout(function () { bar('<b>' + name + '</b> uygulamasını bilgisayarına/telefonuna yükle — kendi simgesi ve penceresiyle açılır.', function () { ev.prompt() }) }, want ? 300 : 4000)
  });
  if (want && /iPhone|iPad|iPod/.test(navigator.userAgent)) setTimeout(function () { bar('<b>' + name + '</b>: alttaki <b>Paylaş</b> düğmesine dokun → <b>Ana Ekrana Ekle</b>.') }, 600);
  addEventListener('appinstalled', function () { var b = document.getElementById('asInst'); if (b) b.remove() })
})();
