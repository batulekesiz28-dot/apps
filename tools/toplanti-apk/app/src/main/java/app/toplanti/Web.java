package app.toplanti;
import android.annotation.SuppressLint;
import android.content.*;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.*;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.*;
import androidx.webkit.*;
import org.json.*;
import java.io.*;
import java.util.*;

/** Sayfa + köprü. Köprü SADECE sitemizin adresine açık (addWebMessageListener köken kuralı); başka site/çerçeve göremez.
    Sayfa → uygulama: tpAndroid.postMessage(JSON {t,id,…}); uygulama → sayfa: window.__tpAnd({…}) (cevapta r=id). Sayfa tarafı apps/toplanti/android.js. */
final class Web {
  final WebView w; final MainActivity a; final boolean head; boolean ready, err; final List<String> wait = new ArrayList<>(); final Map<String, ByteArrayOutputStream> up = new HashMap<>();
  static String origin = App.ORIGIN, base = App.KOK;

  @SuppressLint("SetJavaScriptEnabled")
  Web(WebView w, MainActivity a, boolean head) {
    this.w = w; this.a = a; this.head = head; WebSettings s = w.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setDatabaseEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
    s.setSupportMultipleWindows(true); s.setJavaScriptCanOpenWindowsAutomatically(true); s.setTextZoom(100); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setSupportZoom(false);
    CookieManager.getInstance().setAcceptThirdPartyCookies(w, true); w.setBackgroundColor(0xFF0B0C10); w.setOverScrollMode(android.view.View.OVER_SCROLL_NEVER); if (BuildConfig.DEBUG) WebView.setWebContentsDebuggingEnabled(true);
    Set<String> o = Collections.singleton(origin);
    if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) WebViewCompat.addWebMessageListener(w, "tpAndroid", o, (v, m, src, main, r) -> { if (main) try { on(new JSONObject(m.getData())); } catch (Exception e) { android.util.Log.w("Toplanti", "köprü", e); } });
    if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) WebViewCompat.addDocumentStartJavaScript(w, "if(window.top===window)window.tpAnd=" + state() + ";", o);
    w.setWebViewClient(new Cl()); w.setWebChromeClient(a == null ? new WebChromeClient() : a.new Chrome());
  }
  static boolean modern() { return WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER) && WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT); }
  void start(String url) { ready = false; err = false; w.loadUrl(url); }
  /** sayfaya haber; sayfa hazır değilse açılınca gider */
  void js(String j) { if (!ready) { if (wait.size() < 20) wait.add(j); return; } w.evaluateJavascript("window.__tpAnd&&__tpAnd(" + j.replace("\u2028", "\\u2028").replace("\u2029", "\\u2029") + ")", null); }
  JSONObject state() { try { return new JSONObject().put("v", BuildConfig.VERSION_NAME).put("sdk", Build.VERSION.SDK_INT).put("bas", head).put("st", MainActivity.perms(App.ctx)); } catch (JSONException e) { return new JSONObject(); } }
  void reply(JSONObject m, JSONObject r) { try { js(r.put("r", m.optInt("id")).toString()); } catch (JSONException ignored) { } }

  void on(JSONObject m) throws Exception {
    Context c = App.ctx; String t = m.optString("t");
    switch (t) {
      case "hazir": ready = true; for (String x : new ArrayList<>(wait)) js(x); wait.clear(); js(new JSONObject().put("t", "st").put("st", MainActivity.perms(c)).toString()); break;
      case "push": App.sp().edit().putString("topic", m.optString("topic")).putString("relay", m.optString("relay")).apply(); Push.register(m.optString("key"), r -> reply(m, r)); break;
      case "unpush": Push.unregister(); break;
      case "dene": if (BuildConfig.DEBUG) App.sp().edit().putString("dene", m.optString("o", "{}")).commit(); break;
      case "bildir": { String u = m.optString("url"), ti = m.optString("title", "Toplantı"), b = m.optString("body"), ic = m.optString("icon"); if (!Notif.ours(u) && !BuildConfig.DEBUG) u = App.SITE; final String url = u;
        new Thread(() -> { if (m.optBoolean("call")) Notif.call(c, ti, b, url, ic); else Notif.msg(c, ti, b, url, ic); }).start(); break; }
      case "kapat": { String g = m.optString("tag"); if (g.equals("tp-call")) Notif.end(c, ""); else if (!g.isEmpty()) Notif.clear(c, g); break; }
      case "bilgi": App.sp().edit().putString("info", m.optString("j")).apply(); break;
      case "isler": reply(m, new JSONObject().put("l", new JSONArray(ActReceiver.take()))); break;
      case "isbitti": ActService.done(); break;
      case "gorusme": CallService.set(a == null ? c : a, m.optBoolean("on"), m.optString("title")); if (a != null) a.awake(m.optBoolean("on")); break;
      case "kaydet": save(m); break;
      case "ac": out(m.optString("url")); break;
      default: if (a != null) a.on(m, this);
    }
  }
  /** indirilen dosya (sayfa parça parça yollar) → İndirilenler */
  void save(JSONObject m) throws Exception {
    String k = m.optString("k"); ByteArrayOutputStream o = up.get(k); if (o == null) { if (up.size() > 3) up.clear(); up.put(k, o = new ByteArrayOutputStream()); } o.write(Base64.decode(m.optString("d"), Base64.DEFAULT)); if (!m.optBoolean("son")) { reply(m, new JSONObject().put("ok", true)); return; }
    up.remove(k); byte[] b = o.toByteArray(); String n = m.optString("n", "dosya").replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_"), ty = m.optString("ty", "application/octet-stream").split(";")[0];
    new Thread(() -> { boolean ok = false; try {
      if (Build.VERSION.SDK_INT >= 29) { ContentValues v = new ContentValues(); v.put(MediaStore.Downloads.DISPLAY_NAME, n); v.put(MediaStore.Downloads.MIME_TYPE, ty); Uri u = App.ctx.getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v); try (OutputStream s = App.ctx.getContentResolver().openOutputStream(u)) { s.write(b); } }
      else { try (OutputStream s = new FileOutputStream(new File(App.ctx.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), n))) { s.write(b); } } ok = true; } catch (Exception e) { android.util.Log.w("Toplanti", "kayıt", e); }
      final boolean r = ok; new Handler(Looper.getMainLooper()).post(() -> { try { reply(m, new JSONObject().put("ok", r)); } catch (JSONException ignored) { } }); }).start();
  }
  /** sitemiz dışındaki adresler telefonun tarayıcısında açılır */
  static void out(String u) {
    Uri x = Uri.parse(String.valueOf(u)); String s = x.getScheme(); if (s == null || !Arrays.asList("https", "http", "mailto", "tel").contains(s)) return;
    try { App.ctx.startActivity(new Intent(Intent.ACTION_VIEW, x).addCategory(Intent.CATEGORY_BROWSABLE).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception ignored) { }
  }
  static boolean in(String u) { return u != null && u.startsWith(base); }

  static final String YOK = "<!doctype html><meta name=viewport content='width=device-width'><style>body{margin:0;height:100vh;display:grid;place-content:center;justify-items:center;gap:12px;background:#0B0C10;color:#F3F4F8;font:16px/1.5 sans-serif;text-align:center;padding:24px;box-sizing:border-box}b{font-size:21px}span{color:#B9BCC8;max-width:290px}a{margin-top:10px;background:#7AA2FF;color:#0B0C10;padding:13px 26px;border-radius:14px;text-decoration:none;font-weight:600}</style><b>İnternet yok</b><span>Bağlantı gelince Toplantı kendiliğinden açılır.</span><a href='%s'>Tekrar dene</a>";
  final class Cl extends WebViewClient {
    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { if (!r.isForMainFrame() || in(r.getUrl().toString())) return false; out(r.getUrl().toString()); return true; }
    @Override public void onPageStarted(WebView v, String u, Bitmap f) { if (in(u)) ready = false; }
    @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) { if (!r.isForMainFrame()) return; err = true; v.loadDataWithBaseURL(null, String.format(YOK, App.SITE), "text/html", "utf-8", null); }
    @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { if (a != null) a.crashed(); else ActService.done(); return true; }
  }
}
