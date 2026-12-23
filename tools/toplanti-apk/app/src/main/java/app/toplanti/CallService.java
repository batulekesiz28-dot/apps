package app.toplanti;
import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.os.*;
import androidx.core.app.*;
import androidx.core.content.ContextCompat;

/** Görüşme sürerken: başka uygulamaya geçince mikrofon/ses kesilmesin */
public class CallService extends Service {
  @Override public IBinder onBind(Intent i) { return null; }
  static void set(Context c, boolean on, String t) { Intent i = new Intent(c, CallService.class).putExtra("t", t); try { if (on) ContextCompat.startForegroundService(c, i); else c.stopService(i); } catch (Exception ignored) { } }
  boolean ok(String p) { return ContextCompat.checkSelfPermission(this, p) == PackageManager.PERMISSION_GRANTED; }
  @Override public int onStartCommand(Intent i, int f, int id) {
    String t = i == null ? "" : i.getStringExtra("t"); PendingIntent o = PendingIntent.getActivity(this, 3, new Intent(this, MainActivity.class).setAction("gorusme").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | Notif.IM);
    Notification n = new NotificationCompat.Builder(this, Notif.LIVE).setSmallIcon(R.drawable.ic_stat).setColor(0xFF3DDC84).setContentTitle("Görüşme sürüyor").setContentText(t == null || t.isEmpty() ? "Dönmek için dokun" : t).setOngoing(true).setSilent(true).setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE).setUsesChronometer(true).setCategory(NotificationCompat.CATEGORY_CALL)
      .setContentIntent(o).addAction(0, "Görüşmeyi bitir", Notif.act(this, "bitir", App.SITE, Notif.IM)).build();
    int ty = 0; if (Build.VERSION.SDK_INT >= 29) { ty = ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK; if (Build.VERSION.SDK_INT >= 30) { if (ok(Manifest.permission.RECORD_AUDIO)) ty |= ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE; if (ok(Manifest.permission.CAMERA)) ty |= ServiceInfo.FOREGROUND_SERVICE_TYPE_CAMERA; } }
    try { ServiceCompat.startForeground(this, Notif.ID_LIVE, n, ty); } catch (Exception e) { try { ServiceCompat.startForeground(this, Notif.ID_LIVE, n, Build.VERSION.SDK_INT >= 29 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK : 0); } catch (Exception x) { stopSelf(); } }
    return START_NOT_STICKY;
  }
  @Override public void onDestroy() { ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE); Notif.nm(this).cancel(Notif.ID_LIVE); super.onDestroy(); }
  @Override public void onTaskRemoved(Intent i) { stopSelf(); }
}
