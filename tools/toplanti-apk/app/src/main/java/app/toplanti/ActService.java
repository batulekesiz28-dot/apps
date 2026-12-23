package app.toplanti;
import android.app.*;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.os.*;
import android.webkit.WebView;
import androidx.core.app.*;

/** Bildirimden yanıt/okundu: uygulama kapalıysa sayfayı görünmeden açar, iş bitince kapatır (en çok 60 sn) */
public class ActService extends Service {
  static ActService cur; WebView web; String url = App.SITE; final Handler h = new Handler(Looper.getMainLooper()); final Runnable son = () -> bit(false);
  static void go(Context c, String url) { try { androidx.core.content.ContextCompat.startForegroundService(c, new Intent(c, ActService.class).putExtra("url", url)); } catch (Exception e) { MainActivity.js("{\"t\":\"isler\"}"); } }
  @Override public IBinder onBind(Intent i) { return null; }
  @Override public int onStartCommand(Intent i, int f, int id) {
    Notification n = new NotificationCompat.Builder(this, Notif.ARKA).setSmallIcon(R.drawable.ic_stat).setContentTitle("Toplantı").setContentText("Gönderiliyor…").setPriority(NotificationCompat.PRIORITY_MIN).setSilent(true).build();
    try { ServiceCompat.startForeground(this, Notif.ID_ACT, n, Build.VERSION.SDK_INT >= 34 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_SHORT_SERVICE : 0); } catch (Exception e) { stopSelf(); return START_NOT_STICKY; }
    cur = this; if (i != null && i.getStringExtra("url") != null) url = i.getStringExtra("url"); h.removeCallbacks(son); h.postDelayed(son, 60000);
    if (MainActivity.alive()) MainActivity.js("{\"t\":\"isler\"}");
    else if (web == null) try { web = new WebView(this); new Web(web, null, true).start(App.SITE); } catch (Exception e) { bit(false); }
    else web.evaluateJavascript("window.__tpAnd&&__tpAnd({\"t\":\"isler\"})", null);
    return START_NOT_STICKY;
  }
  static void done() { ActService s = cur; if (s != null) s.h.post(() -> s.bit(true)); }
  void bit(boolean ok) { if (cur != this) return; cur = null; h.removeCallbacks(son); if (!ok && ActReceiver.queue().length() > 0) Notif.fail(this, url); if (web != null) { web.destroy(); web = null; } stopForeground(true); stopSelf(); }
  @Override public void onTimeout(int id) { bit(false); }
  @Override public void onDestroy() { if (cur == this) cur = null; if (web != null) web.destroy(); super.onDestroy(); }
}
