package app.toplanti;
import android.content.*;
import android.util.Log;
import org.json.JSONObject;

/** Google'ın hattından gelen bildirim (uygulama kapalıyken de çalışır) */
public class PushReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) {
    boolean ord = isOrderedBroadcast(); PendingResult pr = goAsync();
    if (BuildConfig.DEBUG) Log.i("Toplanti", "geldi " + i.getAction() + " " + i.getStringExtra("subtype") + " " + i.getStringExtra("google.delivered_priority"));
    new Thread(() -> {
      try {
        if ("com.google.android.c2dm.intent.REGISTRATION".equals(i.getAction())) {
          String id = i.getStringExtra("registration_id"); String[] a = id == null ? new String[0] : id.split(":", 3); if (a.length == 3 && "0".equals(a[0]) && Push.alt().equals(a[1])) Push.renew(a[2]);
        } else if (BuildConfig.DEBUG && i.hasExtra("duz")) { /* sadece deneme sürümü: sanal telefon testi Google'sız bildirim yollar */
          Notif.push(c, new JSONObject(new String(Push.ub(i.getStringExtra("duz")), "UTF-8")));
        } else if (("wp:" + Push.alt()).equals(i.getStringExtra("subtype"))) {
          Push.ack(i); byte[] raw = i.getByteArrayExtra("rawData"); if (raw != null) Notif.push(c, new JSONObject(Push.decrypt(raw)).optJSONObject("message"));
        }
      } catch (Exception e) { Log.w("Toplanti", "bildirim çözülemedi", e); }
      finally { try { if (ord) pr.setResultCode(-1); pr.finish(); } catch (Exception ignored) { } }
    }).start();
  }
}
