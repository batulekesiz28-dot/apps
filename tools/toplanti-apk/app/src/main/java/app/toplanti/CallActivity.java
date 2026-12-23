package app.toplanti;
import android.animation.*;
import android.app.*;
import android.graphics.*;
import android.graphics.drawable.*;
import android.os.*;
import android.view.*;
import android.widget.*;

/** Tam ekran gelen arama: kilitliyken de açılır. Zil bildirimin sesi (telefonun kendi zil sesi, sessiz/titreşim ayarına uyar) */
public class CallActivity extends Activity {
  static CallActivity cur; static void close() { CallActivity a = cur; if (a != null) a.runOnUiThread(a::finish); }
  int dp(float x) { return Math.round(x * getResources().getDisplayMetrics().density); }
  @Override protected void onCreate(Bundle b) {
    super.onCreate(b); if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true); } else getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); cur = this; draw();
  }
  @Override protected void onNewIntent(android.content.Intent i) { super.onNewIntent(i); setIntent(i); draw(); }
  @Override protected void onResume() { super.onResume(); if (!Notif.ringing(this)) finish(); /* bu arada kapandı */ }
  void draw() {
    String n = String.valueOf(getIntent().getStringExtra("n")), url = getIntent().getStringExtra("url"), ic = getIntent().getStringExtra("i"); boolean v = getIntent().getBooleanExtra("v", false);
    FrameLayout r = new FrameLayout(this); r.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[]{0xFF1C2A52, 0xFF0F1322, 0xFF0B0C10})); getWindow().setStatusBarColor(0xFF1C2A52);
    LinearLayout t = new LinearLayout(this); t.setOrientation(LinearLayout.VERTICAL); t.setGravity(Gravity.CENTER_HORIZONTAL);
    FrameLayout av = new FrameLayout(this); boolean move = Build.VERSION.SDK_INT < 26 || ValueAnimator.areAnimatorsEnabled();
    for (int k = 0; k < 2; k++) { View h = new View(this); GradientDrawable g = new GradientDrawable(); g.setShape(GradientDrawable.OVAL); g.setColor(0x387AA2FF); h.setBackground(g); av.addView(h, new FrameLayout.LayoutParams(dp(128), dp(128), Gravity.CENTER));
      if (!move) { h.setAlpha(0); continue; } ObjectAnimator a = ObjectAnimator.ofPropertyValuesHolder(h, PropertyValuesHolder.ofFloat("scaleX", 1, 1.7f), PropertyValuesHolder.ofFloat("scaleY", 1, 1.7f), PropertyValuesHolder.ofFloat("alpha", 1, 0)); a.setDuration(2200); a.setStartDelay(k * 1100L); a.setRepeatCount(ValueAnimator.INFINITE); a.setInterpolator(new android.view.animation.DecelerateInterpolator()); a.start(); }
    ImageView im = new ImageView(this); im.setImageBitmap(Notif.avatar(null, n)); av.addView(im, new FrameLayout.LayoutParams(dp(128), dp(128), Gravity.CENTER)); t.addView(av, new LinearLayout.LayoutParams(dp(230), dp(230)));
    if (ic != null && ic.startsWith("https://")) new Thread(() -> { Bitmap x = Notif.avatar(ic, n); runOnUiThread(() -> im.setImageBitmap(x)); }).start();
    TextView a = tx(n, 30, Color.WHITE); a.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL)); a.setMaxLines(2); a.setEllipsize(android.text.TextUtils.TruncateAt.END); a.setPadding(dp(28), 0, dp(28), dp(6)); t.addView(a); t.addView(tx("Toplantı · " + (v ? "Sesli" : "Görüntülü") + " arama", 16, 0xCCF3F4F8));
    boolean wide = getResources().getConfiguration().orientation == android.content.res.Configuration.ORIENTATION_LANDSCAPE;
    FrameLayout.LayoutParams tp = new FrameLayout.LayoutParams(-1, -2, wide ? Gravity.CENTER_VERTICAL : Gravity.TOP); if (wide) { tp.width = getResources().getDisplayMetrics().widthPixels / 2; tp.gravity = Gravity.CENTER_VERTICAL | Gravity.START; } else tp.topMargin = Math.round(getResources().getDisplayMetrics().heightPixels * .1f); r.addView(t, tp);
    LinearLayout bs = new LinearLayout(this); bs.setGravity(Gravity.CENTER);
    bs.addView(btn("Reddet", R.drawable.ic_kapat, 0xFFD13C41, x -> { sendBroadcast(new android.content.Intent(this, ActReceiver.class).putExtra("a", "reddet").putExtra("url", url)); finish(); }));
    bs.addView(new Space(this), new LinearLayout.LayoutParams(dp(wide ? 48 : 92), 1));
    bs.addView(btn("Cevapla", v ? R.drawable.ic_tel : R.drawable.ic_vid, 0xFF1F8F55, x -> yes(url, v)));
    FrameLayout.LayoutParams bp = new FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM); if (wide) { bp.width = getResources().getDisplayMetrics().widthPixels / 2; bp.gravity = Gravity.CENTER_VERTICAL | Gravity.END; } else bp.bottomMargin = dp(64); r.addView(bs, bp); setContentView(r);
  }
  TextView tx(String s, int sp, int c) { TextView t = new TextView(this); t.setText(s); t.setTextSize(sp); t.setTextColor(c); t.setGravity(Gravity.CENTER); return t; }
  View btn(String s, int ic, int c, View.OnClickListener f) {
    LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); l.setGravity(Gravity.CENTER); ImageButton b = new ImageButton(this); b.setImageResource(ic); b.setContentDescription(s); GradientDrawable g = new GradientDrawable(); g.setShape(GradientDrawable.OVAL); g.setColor(c);
    b.setBackground(new RippleDrawable(android.content.res.ColorStateList.valueOf(0x40FFFFFF), g, null)); b.setOnClickListener(f); l.addView(b, new LinearLayout.LayoutParams(dp(76), dp(76))); TextView t = tx(s, 14, 0xE6F3F4F8); t.setPadding(0, dp(10), 0, 0); l.addView(t); return l;
  }
  void yes(String url, boolean v) {
    Runnable go = () -> { startActivity(Notif.answer(this, url, v)); finish(); }; KeyguardManager k = getSystemService(KeyguardManager.class);
    /* kilitliyse önce kilidi aç: sohbetler kilit ekranının üstünde görünmesin */
    if (Build.VERSION.SDK_INT >= 26 && k.isKeyguardLocked()) { k.requestDismissKeyguard(this, new KeyguardManager.KeyguardDismissCallback() { @Override public void onDismissSucceeded() { go.run(); } }); } else go.run();
  }
  @Override public void onBackPressed() { finish(); /* zil bildirimde sürer */ }
  @Override protected void onDestroy() { if (cur == this) cur = null; super.onDestroy(); }
}
