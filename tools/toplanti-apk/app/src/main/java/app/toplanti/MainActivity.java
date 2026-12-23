package app.toplanti;
import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.*;
import android.net.*;
import android.os.*;
import android.provider.Settings;
import android.view.*;
import android.webkit.*;
import android.webkit.CookieManager;
import android.widget.*;
import androidx.core.content.*;
import org.json.*;
import java.io.*;
import java.net.*;
import java.security.MessageDigest;
import java.util.*;

public class MainActivity extends Activity {
  static MainActivity cur; static boolean front;
  FrameLayout root; WebView v; Web web; View full; WebChromeClient.CustomViewCallback fullCb; ValueCallback<Uri[]> pick; PermissionRequest media; JSONObject asking; ConnectivityManager.NetworkCallback net; long crashAt;
  static final int P_MEDIA = 1, P_BIL = 2, R_FILE = 3;
  static boolean alive() { return cur != null && cur.web != null && cur.web.ready; }
  static void js(String j) { MainActivity m = cur; if (m != null) m.runOnUiThread(() -> { if (m.web != null) m.web.js(j); }); }

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b); cur = this; root = new FrameLayout(this); root.setBackgroundResource(R.drawable.acilis); setContentView(root);
    if (BuildConfig.DEBUG && getIntent().getStringExtra("site") != null) { String s = getIntent().getStringExtra("site"); Web.origin = s.replaceAll("^(https?://[^/]+).*", "$1"); Web.base = Web.origin + "/"; dev = s; }
    if (!Web.modern()) { old(); return; }
    build(first(getIntent()));
    ConnectivityManager c = getSystemService(ConnectivityManager.class); net = new ConnectivityManager.NetworkCallback() { @Override public void onAvailable(Network n) { runOnUiThread(() -> { if (web != null && web.err) web.start(site()); }); } };
    try { c.registerDefaultNetworkCallback(net); } catch (Exception | NoSuchMethodError e) { net = null; }
  }
  static String dev; static String site() { return dev != null ? dev : App.SITE; }
  void build(String url) { v = new WebView(this); web = new Web(v, this, false); root.addView(v, new FrameLayout.LayoutParams(-1, -1)); v.requestFocus(); web.start(url); }
  /** Çok eski “Android System WebView”: Play Store'dan güncellet */
  void old() {
    LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); l.setGravity(Gravity.CENTER); l.setPadding(64, 0, 64, 0); l.setBackgroundColor(0xFF0B0C10); TextView t = new TextView(this); t.setTextColor(Color.WHITE); t.setTextSize(17); t.setGravity(Gravity.CENTER); t.setText("Telefonundaki “Android System WebView” çok eski. Güncelleyince Toplantı açılır.\n");
    Button b = new Button(this); b.setText("Güncelle"); b.setOnClickListener(x -> Web.out("https://play.google.com/store/apps/details?id=com.google.android.webview")); l.addView(t); l.addView(b, new LinearLayout.LayoutParams(-2, -2)); root.addView(l);
  }
  void crashed() { if (v != null) { root.removeView(v); v.destroy(); } v = null; web = null; CallService.set(this, false, ""); if (System.currentTimeMillis() - crashAt < 15000) { finish(); return; } crashAt = System.currentTimeMillis(); build(site()); }

  /* ── bildirimden açılış ── */
  String first(Intent i) { String u = go(i, true); return u != null ? u : site(); }
  String go(Intent i, boolean cold) {
    if (i == null || (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return null; String u = i.getStringExtra("url"); if (u == null || !Notif.ours(u)) return null; String h = Notif.hash(u); i.removeExtra("url");
    if (i.getBooleanExtra("cevap", false)) { Notif.end(this, h.startsWith("#test") ? "TEST" : Notif.room(h)); if (h.startsWith("#test")) return null; send("{\"t\":\"cevapla\",\"c\":\"" + Notif.room(h) + "\",\"v\":" + (i.getBooleanExtra("v", false) ? 1 : 0) + "}"); return null; }
    if (h.startsWith("#test")) return null; if (h.length() > 1) Notif.clear(this, Notif.tag(u)); if (cold) return site() + h; try { send(new JSONObject().put("t", "git").put("h", h).toString()); } catch (JSONException ignored) { } return null;
  }
  void send(String j) { if (web != null) web.js(j); else new Handler(Looper.getMainLooper()).post(() -> { if (web != null) web.js(j); }); }
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); go(i, false); }

  @Override protected void onResume() { super.onResume(); front = true; js("{\"t\":\"st\",\"st\":" + perms(this) + "}"); if (v != null) v.requestFocus(); }
  @Override protected void onPause() { front = false; super.onPause(); }
  @Override protected void onStop() { super.onStop(); CookieManager.getInstance().flush(); }
  @Override protected void onDestroy() {
    if (cur == this) { cur = null; front = false; } CallService.set(this, false, ""); if (net != null) try { getSystemService(ConnectivityManager.class).unregisterNetworkCallback(net); } catch (Exception ignored) { }
    if (v != null) { root.removeView(v); v.destroy(); v = null; web = null; } super.onDestroy();
  }
  @Override public void onBackPressed() { if (full != null) { fullCb.onCustomViewHidden(); return; } if (web == null || !web.ready) { moveTaskToBack(true); return; } v.evaluateJavascript("window.__tpGeri?__tpGeri():false", r -> { if (!"true".equals(r)) moveTaskToBack(true); }); }
  @Override public void onConfigurationChanged(Configuration c) { super.onConfigurationChanged(c); }
  void awake(boolean on) { if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); }

  /* ── izin durumu ── */
  static boolean has(Context c, String p) { return ContextCompat.checkSelfPermission(c, p) == PackageManager.PERMISSION_GRANTED; }
  static JSONObject perms(Context c) {
    boolean n = Notif.nm(c).areNotificationsEnabled(), asked = App.sp().getBoolean("soruldu", false); PowerManager p = c.getSystemService(PowerManager.class);
    try { return new JSONObject().put("bil", n ? "granted" : Build.VERSION.SDK_INT >= 33 && !asked ? "default" : "denied").put("tam", Notif.canFull(c)).put("pil", p.isIgnoringBatteryOptimizations(c.getPackageName())); } catch (JSONException e) { return new JSONObject(); }
  }
  void on(JSONObject m, Web w) throws Exception {
    switch (m.optString("t")) {
      case "izin": if (Build.VERSION.SDK_INT >= 33 && !has(this, Manifest.permission.POST_NOTIFICATIONS) && (!App.sp().getBoolean("soruldu", false) || shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS))) { asking = m; App.sp().edit().putBoolean("soruldu", true).apply(); requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, P_BIL); }
        else { if (!Notif.nm(this).areNotificationsEnabled()) ayar("bil"); w.reply(m, new JSONObject().put("st", perms(this))); } break;
      case "ayar": ayar(m.optString("k")); break;
      case "tema": { int c; try { c = Color.parseColor(m.optString("bg")); } catch (Exception e) { break; } boolean l = m.optBoolean("acik"); Window x = getWindow(); x.setStatusBarColor(c); x.setNavigationBarColor(c); View d = x.getDecorView(); int f = d.getSystemUiVisibility(); f = l ? f | View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR : f & ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
        if (Build.VERSION.SDK_INT >= 26) f = l ? f | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : f & ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR; else if (l) x.setNavigationBarColor(Color.BLACK); d.setSystemUiVisibility(f); root.setBackgroundColor(c); v.setBackgroundColor(c); break; }
      case "paylas": { Intent s = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, (m.optString("text") + " " + m.optString("url")).trim()); startActivity(Intent.createChooser(s, null)); break; }
      case "guncelle": new Thread(() -> guncelle(m, w)).start(); break;
    }
  }
  void ayar(String k) {
    Intent i; Uri me = Uri.parse("package:" + getPackageName());
    if (k.equals("tam") && Build.VERSION.SDK_INT >= 34) i = new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, me);
    else if (k.equals("pil")) i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, me);
    else if (k.equals("bil") && Build.VERSION.SDK_INT >= 26) i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName());
    else i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, me);
    try { startActivity(i); } catch (Exception e) { try { startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, me)); } catch (Exception ignored) { } }
  }
  /** Yeni sürüm: sadece kendi adresimizden iner, özeti (sha256) denetlenir; Android ayrıca imzanın aynı olmasını şart koşar */
  void guncelle(JSONObject m, Web w) {
    String why = null; try {
      JSONObject j = new JSONObject(new String(get(App.KOK + "download/toplanti-android.json?" + System.currentTimeMillis(), 1 << 16), "UTF-8")); byte[] b = get(App.KOK + "download/Toplanti.apk?" + j.getString("v"), 80 << 20);
      StringBuilder h = new StringBuilder(); for (byte x : MessageDigest.getInstance("SHA-256").digest(b)) h.append(String.format("%02x", x)); if (!h.toString().equals(j.getString("sha256"))) throw new IOException("Dosya eksik indi");
      File d = new File(getCacheDir(), "guncel"); d.mkdirs(); File f = new File(d, "Toplanti.apk"); try (OutputStream o = new FileOutputStream(f)) { o.write(b); }
      startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(FileProvider.getUriForFile(this, "app.toplanti.dosya", f), "application/vnd.android.package-archive").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
    } catch (Exception e) { why = e instanceof IOException && e.getMessage() != null && e.getMessage().startsWith("Dosya") ? e.getMessage() : "İndirilemedi"; }
    final String y = why; runOnUiThread(() -> { try { w.reply(m, new JSONObject().put("ok", y == null).put("why", y)); } catch (JSONException ignored) { } });
  }
  static byte[] get(String u, int max) throws IOException {
    HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection(); c.setConnectTimeout(10000); c.setReadTimeout(20000); if (c.getResponseCode() != 200) throw new IOException("HTTP"); ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[65536]; int n;
    try (InputStream i = c.getInputStream()) { while ((n = i.read(b)) > 0) { o.write(b, 0, n); if (o.size() > max) throw new IOException("büyük"); } } return o.toByteArray();
  }

  @Override public void onRequestPermissionsResult(int q, String[] p, int[] g) {
    if (q == P_BIL) { JSONObject m = asking; asking = null; if (m != null && web != null) try { web.reply(m, new JSONObject().put("st", perms(this))); } catch (JSONException ignored) { } }
    if (q == P_MEDIA && media != null) { PermissionRequest r = media; media = null; grant(r); }
  }
  void grant(PermissionRequest r) {
    List<String> ok = new ArrayList<>(); for (String x : r.getResources()) { if (x.equals(PermissionRequest.RESOURCE_AUDIO_CAPTURE) && has(this, Manifest.permission.RECORD_AUDIO) || x.equals(PermissionRequest.RESOURCE_VIDEO_CAPTURE) && has(this, Manifest.permission.CAMERA) || x.equals(PermissionRequest.RESOURCE_PROTECTED_MEDIA_ID)) ok.add(x); }
    if (ok.isEmpty()) r.deny(); else r.grant(ok.toArray(new String[0]));
  }
  @Override protected void onActivityResult(int q, int r, Intent d) {
    if (q != R_FILE || pick == null) return; ValueCallback<Uri[]> p = pick; pick = null; List<Uri> l = new ArrayList<>();
    if (r == RESULT_OK && d != null) { ClipData c = d.getClipData(); if (c != null) for (int i = 0; i < c.getItemCount(); i++) l.add(c.getItemAt(i).getUri()); else if (d.getData() != null) l.add(d.getData()); }
    l.removeIf(u -> !"content".equals(u.getScheme())); p.onReceiveValue(l.isEmpty() ? null : l.toArray(new Uri[0]));
  }

  final class Chrome extends WebChromeClient {
    @Override public void onPermissionRequest(PermissionRequest r) {
      String o = r.getOrigin().toString().replaceAll("/$", ""); if (!o.equals(Web.origin)) { r.deny(); return; } List<String> n = new ArrayList<>();
      for (String x : r.getResources()) { if (x.equals(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) { if (!has(MainActivity.this, Manifest.permission.RECORD_AUDIO)) n.add(Manifest.permission.RECORD_AUDIO); if (Build.VERSION.SDK_INT >= 31 && !has(MainActivity.this, Manifest.permission.BLUETOOTH_CONNECT) && !App.sp().getBoolean("bt", false)) { n.add(Manifest.permission.BLUETOOTH_CONNECT); App.sp().edit().putBoolean("bt", true).apply(); } } if (x.equals(PermissionRequest.RESOURCE_VIDEO_CAPTURE) && !has(MainActivity.this, Manifest.permission.CAMERA)) n.add(Manifest.permission.CAMERA); }
      if (n.isEmpty()) { grant(r); return; } if (media != null) media.deny(); media = r; requestPermissions(n.toArray(new String[0]), P_MEDIA);
    }
    @Override public void onPermissionRequestCanceled(PermissionRequest r) { if (media == r) media = null; }
    @Override public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> cb, FileChooserParams p) {
      if (pick != null) pick.onReceiveValue(null); pick = cb; List<String> ty = new ArrayList<>(); for (String x : p.getAcceptTypes()) for (String y : x.split(",")) { y = y.trim(); if (y.startsWith(".")) { String z = MimeTypeMap.getSingleton().getMimeTypeFromExtension(y.substring(1).toLowerCase(Locale.ROOT)); y = z == null ? "" : z; } if (y.contains("/")) ty.add(y); }
      Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(ty.size() == 1 ? ty.get(0) : "*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE); if (ty.size() > 1) i.putExtra(Intent.EXTRA_MIME_TYPES, ty.toArray(new String[0]));
      try { startActivityForResult(i, R_FILE); } catch (Exception e) { pick = null; return false; } return true;
    }
    @Override public boolean onCreateWindow(WebView w, boolean dialog, boolean user, Message m) {
      WebView t = new WebView(MainActivity.this); t.setWebViewClient(new WebViewClient() { @Override public boolean shouldOverrideUrlLoading(WebView x, WebResourceRequest r) { Web.out(r.getUrl().toString()); x.post(x::destroy); return true; } }); ((WebView.WebViewTransport) m.obj).setWebView(t); m.sendToTarget(); return true;
    }
    @Override public void onShowCustomView(View x, CustomViewCallback cb) { if (full != null) { cb.onCustomViewHidden(); return; } full = x; fullCb = cb; x.setBackgroundColor(Color.BLACK); root.addView(x, new FrameLayout.LayoutParams(-1, -1)); getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN); }
    @Override public void onHideCustomView() { if (full == null) return; root.removeView(full); full = null; getWindow().clearFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN); }
    @Override public Bitmap getDefaultVideoPoster() { return Bitmap.createBitmap(1, 1, Bitmap.Config.ARGB_8888); }
  }
}
