package app.toplanti;
import android.content.*;
import android.os.Bundle;
import androidx.core.app.RemoteInput;
import org.json.*;

/** bildirim düğmeleri: Reddet, Yanıtla, Okundu, kaydırıp atma, çalma süresi doldu */
public class ActReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) {
    String a = i.getStringExtra("a"), url = i.getStringExtra("url"); if (a == null || url == null) return; String t = Notif.tag(url), code = Notif.room(Notif.hash(url)); if (code.isEmpty()) code = "TEST";
    switch (a) {
      case "reddet": Notif.end(c, code); MainActivity.js("{\"t\":\"red\"}"); break;
      case "sure": if (Notif.ringing(c) && (Notif.ring.isEmpty() || code.equals(Notif.ring))) { Notif.end(c, code); Notif.missed(c, App.sp().getString("arayan", "Biri") + " aradı"); } break;
      case "bitir": MainActivity.js("{\"t\":\"bitir\"}"); break;
      case "sil": App.sp().edit().remove("l:" + t).apply(); Notif.sum(c, false); break;
      case "okundu": Notif.clear(c, t); add(url, ""); ActService.go(c, url); break;
      case "yanit": Bundle r = RemoteInput.getResultsFromIntent(i); CharSequence x = r == null ? null : r.getCharSequence("y"); String s = x == null ? "" : x.toString().trim(); if (s.isEmpty()) break;
        add(url, s); new Thread(() -> Notif.mine(c, url, s)).start(); ActService.go(c, url); break;
    }
  }
  /** iş sıraya yazılır; oturum sayfada olduğu için gönderen sayfadır (notify.js acts) */
  static synchronized void add(String url, String text) {
    try { JSONArray q = queue(); q.put(new JSONObject().put("url", url).put("text", text).put("at", System.currentTimeMillis())); App.sp().edit().putString("isler", q.toString()).commit(); } catch (JSONException ignored) { }
  }
  static JSONArray queue() { try { return new JSONArray(App.sp().getString("isler", "[]")); } catch (JSONException e) { return new JSONArray(); } }
  static synchronized String take() { String s = App.sp().getString("isler", "[]"); App.sp().edit().remove("isler").commit(); return s; }
}
