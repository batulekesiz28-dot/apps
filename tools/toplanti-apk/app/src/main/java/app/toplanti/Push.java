package app.toplanti;
import android.content.*;
import android.os.*;
import android.util.Base64;
import org.json.JSONObject;
import java.io.OutputStream;
import java.math.BigInteger;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.security.interfaces.*;
import java.security.spec.*;
import java.util.Arrays;
import javax.crypto.*;
import javax.crypto.spec.*;

/** Google'ın bildirim hattına web push olarak kayıt: Firebase projesi YOK, kendi aktarıcımızın VAPID açık anahtarı yeter.
    Google Play servisiyle konuşma biçimi UnifiedPush “embedded-fcm-distributor” 3.1.0'dan (Apache-2.0) öğrenildi.
    Gelen içerik RFC 8291 ile şifreli: özel anahtar sadece bu telefonda. */
final class Push {
  static final String GMS = "com.google.android.gms";
  /** Bu kurulumun kayıt adı. BENZERSİZ olmalı: Google aynı adı bütün telefonlarda tek kayıt sayar, biri silinince hepsinin adresi ölür (410). Kayıt silinince yenisi üretilir. */
  static synchronized String alt() { String a = App.sp().getString("alt", ""); if (a.isEmpty()) { a = java.util.UUID.randomUUID().toString(); App.sp().edit().putString("alt", a).commit(); } return a; }
  interface Done { void on(JSONObject r); }
  static final class Hata extends Exception { Hata(String m) { super(m); } }

  static byte[] ub(String s) { return Base64.decode(s, Base64.URL_SAFE | Base64.NO_PADDING | Base64.NO_WRAP); }
  static String b(byte[] x) { return Base64.encodeToString(x, Base64.URL_SAFE | Base64.NO_PADDING | Base64.NO_WRAP); }

  /* ── anahtarlar ── */
  static synchronized void keys() throws Exception {
    SharedPreferences p = App.sp(); if (p.contains("k_priv")) return;
    KeyPairGenerator g = KeyPairGenerator.getInstance("EC"); g.initialize(new ECGenParameterSpec("secp256r1")); KeyPair k = g.generateKeyPair();
    ECPoint w = ((ECPublicKey) k.getPublic()).getW(); byte[] pub = new byte[65], auth = new byte[16]; pub[0] = 4;
    put(w.getAffineX(), pub, 1); put(w.getAffineY(), pub, 33); new SecureRandom().nextBytes(auth);
    p.edit().putString("k_priv", b(k.getPrivate().getEncoded())).putString("k_pub", b(pub)).putString("k_auth", b(auth)).commit();
  }
  static void put(BigInteger n, byte[] o, int at) { byte[] x = n.toByteArray(); int l = Math.min(32, x.length); System.arraycopy(x, x.length - l, o, at + 32 - l, l); }

  /* ── kayıt ── */
  static void register(String vapid, Done d) {
    try { keys(); } catch (Exception e) { d.on(err("Anahtar oluşturulamadı")); return; }
    Bundle x = attrs(vapid, "0:" + alt());
    gms(1, x, false, r -> {
      String id = r == null ? null : r.getString("registration_id");
      String[] a = id == null ? new String[0] : id.split(":", 3);
      if (a.length < 3) { d.on(err(r == null ? "Google Play servisi cevap vermedi. İnterneti kontrol edip tekrar dene." : "Google Play servisi kaydı kabul etmedi" + (r.getString("error") != null ? " (" + r.getString("error") + ")" : ""))); return; }
      App.sp().edit().putString("vapid", vapid).putString("tok", a[2]).apply(); d.on(sub());
    });
  }
  static void unregister() {
    String v = App.sp().getString("vapid", null); if (v == null) return;
    Bundle x = attrs(v, "2:" + alt()); x.putString("delete", "1"); gms(1, x, false, r -> { }); App.sp().edit().remove("tok").remove("alt").commit();
  }
  static Bundle attrs(String vapid, String kid) {
    Bundle x = new Bundle(); x.putString("scope", "GCM"); x.putString("sender", vapid); x.putString("subscription", vapid); x.putString("X-subscription", vapid);
    String s = "wp:" + alt(); x.putString("subtype", s); x.putString("X-subtype", s); x.putString("kid", kid); return x;
  }
  static JSONObject err(String m) { try { return new JSONObject().put("ok", false).put("why", m); } catch (Exception e) { return new JSONObject(); } }
  static JSONObject sub() {
    SharedPreferences p = App.sp(); String t = p.getString("tok", null); if (t == null) return err("Kayıt yok");
    try { return new JSONObject().put("ok", true).put("endpoint", "https://fcm.googleapis.com/fcm/send/" + t).put("p256dh", p.getString("k_pub", "")).put("auth", p.getString("k_auth", "")); }
    catch (Exception e) { return err("Kayıt okunamadı"); }
  }
  /** Google jetonu değiştirirse (nadir) uygulama açılmadan aktarıcıya yenisi yazılır. Arka plan iş parçacığında çağrılır. */
  static void renew(String tok) {
    SharedPreferences p = App.sp(); if (tok.equals(p.getString("tok", ""))) return; p.edit().putString("tok", tok).commit();
    String topic = p.getString("topic", ""), relay = p.getString("relay", ""); if (topic.isEmpty() || !relay.startsWith("https://")) return;
    try {
      JSONObject s = sub(), k = new JSONObject().put("p256dh", s.get("p256dh")).put("auth", s.get("auth"));
      byte[] body = new JSONObject().put("topic", topic).put("sub", new JSONObject().put("endpoint", s.get("endpoint")).put("keys", k)).toString().getBytes(StandardCharsets.UTF_8);
      HttpURLConnection c = (HttpURLConnection) new URL(relay + "/sub").openConnection(); c.setConnectTimeout(6000); c.setReadTimeout(6000); c.setDoOutput(true); c.setRequestMethod("POST");
      c.setRequestProperty("Content-Type", "application/json"); c.setRequestProperty("Origin", App.ORIGIN);
      try (OutputStream o = c.getOutputStream()) { o.write(body); } c.getResponseCode(); c.disconnect();
    } catch (Exception ignored) { }
  }

  /* ── Google Play servisiyle konuşma ── */
  interface Reply { void on(Bundle b); }
  static void gms(int what, Bundle data, boolean oneWay, Reply cb) {
    Context c = App.ctx; Handler main = new Handler(Looper.getMainLooper());
    main.post(() -> {
      final boolean[] done = {false}; final ServiceConnection[] sc = {null};
      Reply fin = r -> { if (done[0]) return; done[0] = true; try { c.unbindService(sc[0]); } catch (Exception ignored) { } cb.on(r); };
      Messenger me = new Messenger(new Handler(Looper.getMainLooper(), m -> { Bundle x = m.getData(); fin.on(x.getBoolean("unsupported") ? null : oneWay ? x : x.getBundle("data")); return true; }));
      sc[0] = new ServiceConnection() {
        public void onServiceConnected(ComponentName n, IBinder b) {
          try { Bundle x = new Bundle(); x.putBoolean("oneWay", oneWay); x.putString("pkg", c.getPackageName()); x.putBundle("data", data);
            Message m = Message.obtain(); m.what = what; m.arg1 = 1; m.replyTo = me; m.setData(x); new Messenger(b).send(m); } catch (Exception e) { fin.on(null); }
        }
        public void onServiceDisconnected(ComponentName n) { fin.on(null); }
        @Override public void onNullBinding(ComponentName n) { fin.on(null); }
      };
      try { if (!c.bindService(new Intent("com.google.android.c2dm.intent.REGISTER").setPackage(GMS), sc[0], Context.BIND_AUTO_CREATE)) fin.on(null); }
      catch (Exception e) { fin.on(null); }
      main.postDelayed(() -> fin.on(null), 15000);
    });
  }
  /** “aldım” bilgisi (Google acil bildirimleri kısmasın) */
  static void ack(Intent i) {
    Bundle x = new Bundle(); String id = i.getStringExtra("google.message_id"); if (id != null) x.putString("google.message_id", id);
    if (i.hasExtra("google.product_id")) x.putInt("google.product_id", i.getIntExtra("google.product_id", 0)); x.putBoolean("supports_message_handled", true); gms(2, x, true, r -> { });
  }

  /* ── içerik çözme (aes128gcm) ── */
  static byte[] mac(byte[] k, byte[]... d) throws Exception { Mac m = Mac.getInstance("HmacSHA256"); m.init(new SecretKeySpec(k, "HmacSHA256")); for (byte[] x : d) m.update(x); return m.doFinal(); }
  static byte[] hkdf(byte[] salt, byte[] ikm, byte[] info, int n) throws Exception { return Arrays.copyOf(mac(mac(salt, ikm), info, new byte[]{1}), n); }
  static byte[] s(String x) { return x.getBytes(StandardCharsets.US_ASCII); }
  static byte[] cat(byte[]... a) { int n = 0; for (byte[] x : a) n += x.length; byte[] o = new byte[n]; n = 0; for (byte[] x : a) { System.arraycopy(x, 0, o, n, x.length); n += x.length; } return o; }
  static String decrypt(byte[] raw) throws Exception { SharedPreferences p = App.sp(); return decrypt(raw, ub(p.getString("k_priv", "")), ub(p.getString("k_pub", "")), ub(p.getString("k_auth", ""))); }
  static String decrypt(byte[] raw, byte[] priv, byte[] pub, byte[] auth) throws Exception {
    if (raw.length < 104 || raw[20] != 65) throw new Hata("biçim");
    byte[] salt = Arrays.copyOf(raw, 16), as = Arrays.copyOfRange(raw, 21, 86), ct = Arrays.copyOfRange(raw, 86, raw.length);
    KeyFactory f = KeyFactory.getInstance("EC"); ECPrivateKey k = (ECPrivateKey) f.generatePrivate(new PKCS8EncodedKeySpec(priv));
    PublicKey o = f.generatePublic(new ECPublicKeySpec(new ECPoint(new BigInteger(1, Arrays.copyOfRange(as, 1, 33)), new BigInteger(1, Arrays.copyOfRange(as, 33, 65))), k.getParams()));
    KeyAgreement a = KeyAgreement.getInstance("ECDH"); a.init(k); a.doPhase(o, true);
    byte[] ikm = hkdf(auth, a.generateSecret(), cat(s("WebPush: info\0"), pub, as), 32);
    Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
    c.init(Cipher.DECRYPT_MODE, new SecretKeySpec(hkdf(salt, ikm, s("Content-Encoding: aes128gcm\0"), 16), "AES"), new GCMParameterSpec(128, hkdf(salt, ikm, s("Content-Encoding: nonce\0"), 12)));
    byte[] t = c.doFinal(ct); int n = t.length; while (n > 0 && t[n - 1] == 0) n--; if (n == 0) throw new Hata("boş");
    return new String(t, 0, n - 1, StandardCharsets.UTF_8);
  }
}
