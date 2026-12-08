# Toplantı gerçek akış testleri (Playwright)

Önce repo kökünde: `python3 -m http.server 8811`, sonra bu klasörde:

- `node gorusme.js` — iki gerçek WebRTC kişisi (sinyal Firebase yerine BroadcastChannel): bağlantı, aynı anda kamera/paylaşım (çakışma), mikrofon durumu, açık oda çık-gir, çöken kişi, üç kişi, iki kişilik arama bitişi.
- `node gorusme-zor.js` — aynı anda katılma ×5, hızlı çık-gir ×5, bağlanırken çıkış (hayalet kişi), lobi yolu, başka koda geçiş, atma.
- `node duman.js [tel]` — bütün ayar sekmeleri, ana ekran, katıl formu, goOda, görüşme aç/kapat; sayfa ve konsol hataları.
- `node ada.js [pc|dar|tel]` — görüşmedeyken her ekrandan adaya dokun → görüşme ekranı (55 senaryo).

Ortak kurulum `h.js` (tek kişi, sahte sinyal) ve `two.js` (iki kişi). Firebase'e erişim gerekmez. Çıktıda ✗ olan satır = hata.
