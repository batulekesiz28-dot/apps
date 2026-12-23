package app.toplanti;
import android.app.Application;
import android.content.Context;
import android.content.SharedPreferences;

/** Toplantı Android uygulaması. Site canlı açılır (WebView) → site değişince uygulama güncellemesi gerekmez.
    Burada sadece tarayıcının yapamadığı işler var: kapalıyken bildirim, tam ekran çalan arama, arkada süren görüşme, bildirimden yanıt. */
public class App extends Application {
  static final String ORIGIN = "https://batulekesiz28-dot.github.io", SITE = ORIGIN + "/apps/apps/toplanti/", KOK = ORIGIN + "/apps/";
  static Context ctx;
  @Override public void onCreate() { super.onCreate(); ctx = this; Notif.channels(this); }
  static SharedPreferences sp() { return ctx.getSharedPreferences("tp", Context.MODE_PRIVATE); }
}
