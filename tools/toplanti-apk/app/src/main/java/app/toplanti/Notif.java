package app.toplanti;
import android.annotation.SuppressLint;
import android.app.*;
import android.content.*;
import android.graphics.*;
import android.media.*;
import android.net.Uri;
import android.os.*;
import androidx.core.app.*;
import androidx.core.app.Person;
import androidx.core.app.RemoteInput;
import androidx.core.graphics.drawable.IconCompat;
import org.json.*;
import java.net.*;
import java.util.regex.*;

/** Bildirimler: mesaj (kişi/grup başına alt alta, Yanıtla/Okundu), çalan arama (tam ekran), cevapsız arama.
    Karar mantığı kök sw.js tpPush ile aynı: #oda= + öncelik 5 → arama, #iptal= / #cevap= → sustur, gerisi mesaj. */
@SuppressLint("MissingPermission")
final class Notif {
  static final String MSG = "mesaj", CALL = "arama", MISS = "kacan", LIVE = "gorusme", ARKA = "arka";
  static final int ID_CALL = 1, ID_LIVE = 2, ID_ACT = 3, ID_SUM = 4;
  static String ring = ""; /* şu an çalan oda */
  static String gone = ""; static long goneAt; /* az önce reddedilen/kapanan oda: aynı arama yeniden çalmasın */

  static NotificationManager nm(Context c) { return c.getSystemService(NotificationManager.class); }
  static void channels(Context c) {
    if (Build.VERSION.SDK_INT < 26) return; NotificationManager n = nm(c);
    NotificationChannel m = new NotificationChannel(MSG, "Mesajlar", NotificationManager.IMPORTANCE_HIGH); m.enableVibration(true); m.setVibrationPattern(new long[]{0, 180, 90, 180}); n.createNotificationChannel(m);
    NotificationChannel a = new NotificationChannel(CALL, "Gelen aramalar", NotificationManager.IMPORTANCE_HIGH);
    a.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE), new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
    a.enableVibration(true); a.setVibrationPattern(new long[]{0, 900, 700, 900, 700}); a.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC); n.createNotificationChannel(a);
    n.createNotificationChannel(new NotificationChannel(MISS, "Cevapsız aramalar", NotificationManager.IMPORTANCE_DEFAULT));
    NotificationChannel l = new NotificationChannel(LIVE, "Süren görüşme", NotificationManager.IMPORTANCE_LOW); l.setShowBadge(false); n.createNotificationChannel(l);
    NotificationChannel r = new NotificationChannel(ARKA, "Yanıt gönderiliyor", NotificationManager.IMPORTANCE_MIN); r.setShowBadge(false); n.createNotificationChannel(r);
  }

  static String hash(String u) { int i = u.indexOf('#'); return i < 0 ? "" : u.substring(i); }
  static String room(String h) { Matcher m = Pattern.compile("^#(?:oda|iptal|cevap)=([A-Za-z0-9]{6})").matcher(h); return m.find() ? m.group(1).toUpperCase() : ""; }
  static boolean ours(String u) { return u != null && u.startsWith(App.SITE); }

  /** aktarıcıdan gelen (arka plan iş parçacığı) */
  static void push(Context c, JSONObject m) {
    if (m == null) return; String url = m.optString("click"); if (hash(url).startsWith("#cevap=")) { end(c, room(hash(url))); return; } /* hiçbir zaman görünmez */ if (!ours(url)) url = App.SITE; String h = hash(url), ti = m.optString("title", "Toplantı"), b = m.optString("message"), ic = m.optString("icon");
    if (h.startsWith("#iptal=")) { boolean was = room(h).equals(ring); end(c, room(h)); if (!MainActivity.front || was) missed(c, b); return; }
    boolean test = h.startsWith("#test"); if (MainActivity.front && !test) return;
    if ((h.startsWith("#oda=") || h.equals("#test-call")) && m.optInt("priority") >= 5) { call(c, ti, b, url, ic); return; }
    if (muted(h)) return; msg(c, ti, b, url, ic);
  }
  /** susturulan sohbet / üye olunmayan grup (liste notify.js swInfo'dan) */
  static boolean muted(String h) {
    try { JSONObject i = new JSONObject(App.sp().getString("info", "{}")); Matcher g = Pattern.compile("^#sohbet=([A-Z0-9]{6})").matcher(h);
      if (g.find()) return !has(i.optJSONArray("g"), g.group(1)); return h.length() > 1 && has(i.optJSONArray("m"), h.substring(1)); } catch (JSONException e) { return false; }
  }
  static boolean has(JSONArray a, String x) { if (a != null) for (int i = 0; i < a.length(); i++) if (x.equals(a.optString(i))) return true; return false; }

  static PendingIntent open(Context c, String url, int id) { return PendingIntent.getActivity(c, id, new Intent(c, MainActivity.class).setAction("ac:" + url).putExtra("url", url).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE); }
  static PendingIntent act(Context c, String a, String url, int fl) { return PendingIntent.getBroadcast(c, 0, new Intent(c, ActReceiver.class).setAction(a + ":" + url).putExtra("a", a).putExtra("url", url), PendingIntent.FLAG_UPDATE_CURRENT | fl); }
  static final int IM = PendingIntent.FLAG_IMMUTABLE, MU = Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0;

  /* ── mesaj ── */
  static String tag(String url) { String h = hash(url); return h.length() > 1 ? "tp-" + h.substring(1, Math.min(60, h.length())) : "toplanti"; }
  static synchronized void msg(Context c, String title, String body, String url, String icon) {
    if (body.trim().isEmpty()) return; String t = tag(url); boolean grp = t.startsWith("tp-sohbet="), dm = t.startsWith("tp-dm="); JSONArray l = lines(t); long now = System.currentTimeMillis();
    try { for (int i = 0; i < l.length(); i++) { JSONObject x = l.getJSONObject(i); if (!x.optBoolean("me") && key(x.optString("b")).equals(key(body)) && now - x.optLong("at") < 20000) return; } /* aynı mesaj hem sayfadan hem hattan geldi */
      l.put(new JSONObject().put("b", body).put("at", now)); while (l.length() > 7) l.remove(0); } catch (JSONException ignored) { }
    App.sp().edit().putString("l:" + t, l.toString()).apply(); show(c, title, url, icon, l, grp, dm, false);
  }
  static String key(String b) { b = b.replaceFirst("^\\d+ yeni mesaj · ", ""); return b.length() > 180 ? b.substring(0, 180) : b; }
  static JSONArray lines(String t) { try { return new JSONArray(App.sp().getString("l:" + t, "[]")); } catch (JSONException e) { return new JSONArray(); } }
  static void show(Context c, String title, String url, String icon, JSONArray l, boolean grp, boolean dm, boolean quiet) {
    String t = tag(url); Bitmap av = avatar(icon, title); int color = 0xFF7AA2FF; App.sp().edit().putString("t:" + t, title).putString("i:" + t, icon == null ? "" : icon).apply();
    NotificationCompat.Builder b = new NotificationCompat.Builder(c, MSG).setSmallIcon(R.drawable.ic_stat).setColor(color).setAutoCancel(true).setContentTitle(title).setCategory(NotificationCompat.CATEGORY_MESSAGE)
      .setPriority(NotificationCompat.PRIORITY_HIGH).setDefaults(NotificationCompat.DEFAULT_ALL).setContentIntent(open(c, url, 0)).setDeleteIntent(act(c, "sil", url, IM)).setGroup("mesaj").setSilent(quiet).setOnlyAlertOnce(quiet);
    if (grp || dm) {
      NotificationCompat.MessagingStyle s = new NotificationCompat.MessagingStyle(new Person.Builder().setName("Sen").build()); if (grp) s.setConversationTitle(title).setGroupConversation(true);
      for (int i = 0; i < l.length(); i++) { JSONObject x = l.optJSONObject(i); String m = x.optString("b"), who = title; if (x.optBoolean("me")) { s.addMessage(m, x.optLong("at"), (Person) null); continue; }
        if (grp) { int k = m.indexOf(": "); if (k > 0 && k < 60) { who = m.substring(0, k); m = m.substring(k + 2); } }
        Person.Builder p = new Person.Builder().setName(who).setKey(who); if (av != null && (dm || i == l.length() - 1)) p.setIcon(IconCompat.createWithBitmap(av)); s.addMessage(m, x.optLong("at"), p.build()); }
      b.setStyle(s); if (l.length() > 0) b.setContentText(l.optJSONObject(l.length() - 1).optString("b"));
      b.addAction(new NotificationCompat.Action.Builder(0, "Yanıtla", act(c, "yanit", url, MU)).addRemoteInput(new RemoteInput.Builder("y").setLabel("Mesaj yaz").build()).setAllowGeneratedReplies(true).setSemanticAction(NotificationCompat.Action.SEMANTIC_ACTION_REPLY).setShowsUserInterface(false).build());
      b.addAction(new NotificationCompat.Action.Builder(0, "Okundu", act(c, "okundu", url, IM)).setSemanticAction(NotificationCompat.Action.SEMANTIC_ACTION_MARK_AS_READ).setShowsUserInterface(false).build());
    } else { String x = l.length() > 0 ? l.optJSONObject(l.length() - 1).optString("b") : ""; b.setContentText(x).setStyle(new NotificationCompat.BigTextStyle().bigText(x)); }
    if (av != null) b.setLargeIcon(av);
    nm(c).notify(t, 0, b.build()); sum(c, true);
  }
  /** birden çok sohbet varsa tek başlık altında toplanır */
  static void sum(Context c, boolean add) {
    int n = 0; try { for (android.service.notification.StatusBarNotification s : nm(c).getActiveNotifications()) if (s.getTag() != null && MSG.equals(chan(s.getNotification()))) n++; } catch (Exception ignored) { }
    if (n < 2) { nm(c).cancel(ID_SUM); return; } if (!add) return;
    nm(c).notify(ID_SUM, new NotificationCompat.Builder(c, MSG).setSmallIcon(R.drawable.ic_stat).setColor(0xFF7AA2FF).setGroup("mesaj").setGroupSummary(true).setGroupAlertBehavior(NotificationCompat.GROUP_ALERT_CHILDREN).setAutoCancel(true).setContentIntent(open(c, App.SITE, 0)).build());
  }
  static String chan(Notification n) { return Build.VERSION.SDK_INT >= 26 ? n.getChannelId() : MSG; }
  static void clear(Context c, String t) { nm(c).cancel(t, 0); App.sp().edit().remove("l:" + t).remove("t:" + t).remove("i:" + t).apply(); sum(c, false); }
  /** yanıtın bildirimde de görünsün (WhatsApp gibi) */
  static void mine(Context c, String url, String text) {
    String t = tag(url); JSONArray l = lines(t); try { l.put(new JSONObject().put("b", text).put("at", System.currentTimeMillis()).put("me", true)); } catch (JSONException ignored) { }
    App.sp().edit().putString("l:" + t, l.toString()).apply(); show(c, App.sp().getString("t:" + t, "Toplantı"), url, App.sp().getString("i:" + t, ""), l, t.startsWith("tp-sohbet="), t.startsWith("tp-dm="), true);
  }
  static void fail(Context c, String url) { nm(c).notify("gitmedi", 0, new NotificationCompat.Builder(c, MSG).setSmallIcon(R.drawable.ic_stat).setContentTitle("Yanıtın henüz gitmedi").setContentText("Toplantı’yı açınca gönderilecek.").setAutoCancel(true).setContentIntent(open(c, url, 0)).build()); }

  /* ── gelen arama ── */
  static boolean canFull(Context c) { return Build.VERSION.SDK_INT < 34 || nm(c).canUseFullScreenIntent(); }
  static void call(Context c, String title, String body, String url, String icon) {
    String code = room(hash(url)); if (code.isEmpty()) code = "TEST"; long now = System.currentTimeMillis(); if (code.equals(ring) || code.equals(gone) && now - goneAt < 60000 && !code.equals("TEST")) return;
    ring = code; String name = title.replaceAll(" arıyor$", ""); boolean voice = body.startsWith("Sesli"); Bitmap av = avatar(icon, name); if (!code.equals(ring)) return;
    Intent f = new Intent(c, CallActivity.class).putExtra("n", name).putExtra("v", voice).putExtra("url", url).putExtra("i", icon).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_USER_ACTION);
    PendingIntent full = PendingIntent.getActivity(c, 1, f, PendingIntent.FLAG_UPDATE_CURRENT | IM), yes = PendingIntent.getActivity(c, 2, answer(c, url, voice), PendingIntent.FLAG_UPDATE_CURRENT | IM), no = act(c, "reddet", url, IM);
    Person.Builder p = new Person.Builder().setName(name).setImportant(true); if (av != null) p.setIcon(IconCompat.createWithBitmap(av));
    NotificationCompat.Builder b = new NotificationCompat.Builder(c, CALL).setSmallIcon(R.drawable.ic_stat).setColor(0xFF3DDC84).setContentTitle(name).setContentText((voice ? "Sesli" : "Görüntülü") + " arama").setCategory(NotificationCompat.CATEGORY_CALL)
      .setPriority(NotificationCompat.PRIORITY_MAX).setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setOngoing(true).setAutoCancel(false).setFullScreenIntent(full, true).setContentIntent(full).setDeleteIntent(no).setTimeoutAfter(46000)
      .setStyle(NotificationCompat.CallStyle.forIncomingCall(p.build(), no, yes).setIsVideo(!voice));
    if (Build.VERSION.SDK_INT < 26) b.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE), AudioManager.STREAM_RING).setVibrate(new long[]{0, 900, 700, 900, 700});
    Notification n = b.build(); n.flags |= Notification.FLAG_INSISTENT; nm(c).notify(ID_CALL, n);
    c.getSystemService(AlarmManager.class).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, now + 45000, act(c, "sure", url, IM)); App.sp().edit().putString("arayan", name).apply();
  }
  static Intent answer(Context c, String url, boolean voice) { return new Intent(c, MainActivity.class).setAction("cevapla:" + url).putExtra("url", url).putExtra("cevap", true).putExtra("v", voice).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); }
  static boolean ringing(Context c) { try { for (android.service.notification.StatusBarNotification s : nm(c).getActiveNotifications()) if (s.getId() == ID_CALL) return true; } catch (Exception ignored) { } return false; }
  /** çalmayı bitir (kod boşsa ne çalıyorsa) */
  static void end(Context c, String code) {
    if (code.isEmpty() ? ring.isEmpty() : !code.equals(ring) && !ring.isEmpty()) return; if (!ring.isEmpty() || !code.isEmpty()) { gone = code.isEmpty() ? ring : code; goneAt = System.currentTimeMillis(); }
    ring = ""; nm(c).cancel(ID_CALL); CallActivity.close();
  }
  static void missed(Context c, String body) {
    nm(c).notify("tp-miss", 0, new NotificationCompat.Builder(c, MISS).setSmallIcon(R.drawable.ic_stat).setColor(0xFFFF7378).setContentTitle("Cevapsız arama").setContentText(body.isEmpty() ? "Seni aradılar" : body).setCategory(NotificationCompat.CATEGORY_MISSED_CALL)
      .setAutoCancel(true).setContentIntent(open(c, App.SITE, 0)).build());
  }

  /* ── fotoğraf: yuvarlak; yoksa baş harf ── */
  static Bitmap avatar(String u, String name) {
    Bitmap src = null; if (u != null && u.startsWith("https://") && Looper.myLooper() != Looper.getMainLooper()) try { HttpURLConnection h = (HttpURLConnection) new URL(u).openConnection(); h.setConnectTimeout(2500); h.setReadTimeout(2500); src = BitmapFactory.decodeStream(h.getInputStream()); h.disconnect(); } catch (Exception | OutOfMemoryError ignored) { }
    int S = 192; Bitmap o = Bitmap.createBitmap(S, S, Bitmap.Config.ARGB_8888); Canvas c = new Canvas(o); Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    if (src != null) { int m = Math.min(src.getWidth(), src.getHeight()); BitmapShader s = new BitmapShader(src, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP); Matrix x = new Matrix(); x.setTranslate(-(src.getWidth() - m) / 2f, -(src.getHeight() - m) / 2f); x.postScale((float) S / m, (float) S / m); s.setLocalMatrix(x); p.setShader(s); c.drawCircle(S / 2f, S / 2f, S / 2f, p); return o; }
    int[] K = {0xFF4C6FFF, 0xFF1F9D8B, 0xFFB4532A, 0xFF7446D8, 0xFFC23B6B, 0xFF2F7D32}; p.setColor(K[Math.abs(name.hashCode() % K.length)]); c.drawCircle(S / 2f, S / 2f, S / 2f, p); p.setColor(Color.WHITE); p.setTextAlign(Paint.Align.CENTER); p.setTextSize(S * .44f); p.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
    String t = name.trim(); t = t.isEmpty() ? "?" : t.substring(0, t.offsetByCodePoints(0, 1)).toUpperCase(new java.util.Locale("tr")); c.drawText(t, S / 2f, S / 2f - (p.ascent() + p.descent()) / 2, p); return o;
  }
}
