# Toplantı ↔ Discord, Teams, Google Meet, Zoom (2026-12)

Bu belge kullanıcının şu isteğine göre hazırlandı: "Bizde olmayıp onlarda olan ne var, en çok neler seviliyor?"
Kaynaklar: ürünlerin 2026 sürüm notları, Discord'un yıl sonu özeti ve G2/Capterra yorumları (en altta).
"Sevilen" sıralaması yorum sayısına ve şirketlerin kendi anketlerine dayanan bir çıkarımdır, resmî bir liste değildir.

## Bizde zaten olanlar (rakiplerle aynı seviye ya da daha iyi)

- **Görüşme:** görüntülü ve sesli arama, hesapsız katılma bağlantısı.
- **Ekran paylaşımı:** 60 kare/sn ekran paylaşımı; birden çok ekran yan yana paylaşılabilir.
- **Ses:** yapay zekâ ile gürültü engelleme (GTCRN/RNNoise), yankı önleme.
- **Konuşma:** Bas-konuş.
- **Ses kontrolü:** sağırlaştırma (deaf), PiP ve tam ekran.
- **Altyazı ve özet:** canlı altyazı, döküm ve yapay zekâ özeti (Meet'in "Take notes for me" ve Teams'in "Recap" özelliklerine karşılık gelir).
- **Kayıt:** yerel kayıt, bulut yok; gizlilik açısından daha iyi.
- **Birlikte izleme:** Discord Activities ve Teams Together mode'a benzer.
- **Oyunlar:** mini oyunlar ve arena (Discord Activities'e benzer).
- **Ses efektleri:** hazır ve kendi eklediğin sesler (Discord Soundboard'a benzer).
- **Ekrana çizim:** ekrana çizim yapılabilir (Teams'in 2026'da eklediği "paylaşılan pencerede birlikte not alma" özelliğine benzer).
- **Uzaktan kontrol:** Zoom ve Teams'te var, Discord ve Meet'te yok.
- **Oyun algılama:** oynanan oyun otomatik algılanır (Discord Rich Presence'a benzer).
- **Arkadaşlık sistemi:** arkadaşlar, özel mesaj ve durum (Müsait / Meşgul / Rahatsız etmeyin).
- **Sohbet:** WhatsApp tarzı ✓✓ okundu bilgisi, tepkiler, yanıtla, herkesten silme, sohbette arama, dosya ve fotoğraf gönderme (25 MB), GIF, büyük emoji.
- **Bu sürümde eklenenler:**
  - Spoiler ve +18 bulanıklaştırma (Discord gibi).
  - Emoji arama (WhatsApp gibi).
  - Anahtarsız GIF arama.
  - Kayıtlı GIF'ler.
- **Windows uygulaması:** tepsi simgesi, Windows ile başlama, masaüstü simgesi, Windows 10 uyumu.

## Bizde olmayanlar, önem sırasıyla

Her öğede ⭐ sayısı ne kadar sevildiğini / ne kadar istendiğini, **İş** ise tahmini emeği gösterir.

### 1. Kesin yapılmalı (çok seviliyor, bizde hiç yok)

1. **Sesli mesaj (basılı tut, konuş, gönder)**
   - Kimde: WhatsApp, Discord (mobil), Teams.
   - Sevilme: ⭐⭐⭐⭐⭐. WhatsApp kullanıcıları alışkın.
   - İş: orta. MediaRecorder kullanılır, dosya sistemi zaten var. Dalga biçimi ve hız (1×/1,5×/2×) eklenir.
2. **Mesaj düzenleme ("düzenlendi" etiketi)**
   - Kimde: Discord, Teams, WhatsApp.
   - Sevilme: ⭐⭐⭐⭐⭐. En sık istenen sohbet özelliği.
   - İş: küçük, ama Firestore kuralı değişmeli. Şu an kural sadece `re` (tepki) alanının güncellenmesine izin veriyor; `t` + `ed` alanına sahibin güncellemesine izin verilmeli.
3. **El kaldır ✋ (görüşmede)** — YAPILDI (2026-12-26)
   - Kimde: Teams, Meet, Zoom.
   - Sevilme: ⭐⭐⭐⭐. Kalabalık toplantıda sıra verir.
   - İş: küçük. Veri kanalına `{t:'hand'}` gider, kutucukta rozet görünür, sıra numarası verilir.
4. **Arka planı bulanıklaştır / sanal arka plan**
   - Kimde: Teams, Meet, Zoom, Discord (Nitro).
   - Sevilme: ⭐⭐⭐⭐⭐. Evden görüşmede en çok kullanılan özellik.
   - İş: orta. MediaPipe Selfie Segmentation (wasm) ile kamera izi tuvalden geçer.
5. **@bahsetme (mention) ve bahsedilince özel bildirim**
   - Kimde: Discord, Teams.
   - Sevilme: ⭐⭐⭐⭐.
   - İş: küçük. `@ad` otomatik tamamlanır; bahsedilen kişi "Rahatsız etmeyin"de olsa da bildirim alır.
6. **Kişi başına ses seviyesi (sağ tık → ses kaydırıcısı)**
   - Kimde: Discord.
   - Sevilme: ⭐⭐⭐⭐. Discord kullanıcılarının vazgeçemediği özelliklerden.
   - İş: küçük. Her uzak sese bir GainNode eklenir.
7. **Sabitlenmiş mesajlar 📌**
   - Kimde: Discord, Teams, WhatsApp.
   - Sevilme: ⭐⭐⭐.
   - İş: küçük, kural gerekir (`meta/pins`).

### 2. Çok iyi olur (sevilen, farklılaştıran)

8. **Kalıcı sesli kanal ("odaya gir-çık", Discord sunucusu gibi)**
   - Sevilme: ⭐⭐⭐⭐⭐. Discord'un temel farkı budur: arama yok, kanal hep açık, isteyen girer.
   - İş: büyük. Bizim grup kodları buna temel olabilir: grupta "Sesli oda" düğmesi olur ve kimin içeride olduğu listede görünür.
9. **Global bas-konuş ve sustur kısayolu (Windows uygulamasında, oyundayken bile)**
   - Kimde: Discord.
   - Sevilme: ⭐⭐⭐⭐⭐. Oyuncular için şart.
   - İş: küçük. Exe'de zaten RegisterHotKey var; köprüye `{t:'ptt'}` eklenir.
10. **Klip: "son 30 saniyeyi kaydet"**
    - Kimde: Discord (2025–26), Xbox.
    - Sevilme: ⭐⭐⭐⭐.
    - İş: orta. Yerel kayıt altyapısı var; döngüsel MediaRecorder tamponu eklenir.
11. **Oyun içi bindirme (overlay): kim konuşuyor**
    - Kimde: Discord.
    - Sevilme: ⭐⭐⭐⭐.
    - İş: orta. Exe'nin üstte duran pencere altyapısı var (ink ve rc şeridi).
12. **Anket (sohbette ve görüşmede)**
    - Kimde: Discord, Teams, Meet, Zoom, WhatsApp.
    - Sevilme: ⭐⭐⭐⭐.
    - İş: küçük. Oyun kartı altyapısına (`k:'game'`) benzer bir kart olur.
13. **Bekleme odası, "katılımcıyı çıkar" ve "herkesi sustur" (sahip kontrolleri)**
    - Kimde: Teams, Meet, Zoom.
    - Sevilme: ⭐⭐⭐. İş toplantıları için gerekli.
    - İş: orta.
14. **Beyaz tahta (ortak çizim alanı)**
    - Kimde: Teams (Whiteboard), Zoom, Meet (eski Jamboard).
    - Sevilme: ⭐⭐⭐.
    - İş: orta. Ekrana çizim altyapısı (`Ink`) boş tuvalle yeniden kullanılır.
15. **Takvime ekle / toplantı planla (.ics, Google/Outlook takvim bağlantısı)**
    - Kimde: Teams, Meet, Zoom.
    - Sevilme: ⭐⭐⭐.
    - İş: küçük.
16. **Canlı çevirili altyazı (konuşanın dili → senin dilin)**
    - Kimde: Meet (Gemini), Teams (Interpreter).
    - Sevilme: ⭐⭐⭐⭐.
    - İş: orta. Altyazı zaten var; çeviri katmanı eklenir.

### 3. Sonra bakılabilir

- **Metin biçimlendirme:** `**kalın**`, `*italik*`, `` `kod` ``, kod bloğu (Discord, Teams). İş küçük.
- **Konu (thread) yanıtları ve forum kanalları** (Discord, Teams).
- **Çıkartmalar (sticker) ve kendi emojin** (Discord, WhatsApp).
- **Profil kapağı, hakkımda ve profil çerçevesi** (Discord 2026 "Profile Frames").
- **Grup odaları (breakout rooms)** (Zoom, Teams, Meet). Zoom kullanıcılarının "en faydalı" dediği özellik, ama eğitim ve iş odaklı.
- **Düşük ışık düzeltme, "stüdyo görünümü" ve rötuş** (Meet, Teams).
- **Toplantı videosundan otomatik kısa özet ("video recap")** (Teams 2026).
- **Büyük dosya (1 GB)** (Discord 2026'nın en sevilen yeniliği; Discord'un kendi anketine göre kullanıcıların %75'i "çok sevdim" demiş). Bizde sınır Firestore yüzünden 25 MB; P2P (görüşmedeyken veri kanalı) ile büyük dosya gönderilebilir.
- **Mesajı ileri (forward)** (WhatsApp, Discord, Teams).

## Önerilen sıra (bir sonraki adımlar)

1. El kaldır, kişi başına ses ve global bas-konuş kısayolu. Üçü de küçük iş ve hemen hissedilir.
2. Sesli mesaj ve @bahsetme.
3. Mesaj düzenleme ve sabitleme. Bu ikisi için Firestore kuralı güncellenmeli; kurallar `firebaserules` REST ile yayınlanır.
4. Arka plan bulanıklaştırma.
5. Kalıcı sesli oda (Discord tarzı), klip ve oyun içi bindirme.

## Kaynaklar

- [Discord 2025 yıl özeti](https://discord.com/blog/checkpoint-2025-discord-year-in-review)
- [Discord Eylül 2026 güncellemesi](https://discord.com/blog/discord-update-september-25-2026)
- [Discord Haziran 2026 değişiklikleri](https://discord.com/blog/discord-update-june-25-2026-changelog)
- [Discord sürüm notları özeti (Releasebot)](https://releasebot.io/updates/discord)
- [Dexerto: Discord'un çok istenen özellikleri](https://www.dexerto.com/entertainment/discord-rolls-out-huge-batch-of-highly-requested-features-after-asking-users-for-ideas-3410116/)
- [Capterra: Discord yorumları](https://www.capterra.com/p/240238/Discord/reviews/?page=2)
- [Google: Take notes for me](https://blog.google/products-and-platforms/products/workspace/take-notes-for-me/)
- [Workspace Updates: yüz yüze toplantı notları (Ağustos 2026)](https://workspaceupdates.googleblog.com/2026/08/take-notes-with-me-for-in-person-meetings-is-now-available.html)
- [Workspace Updates: Ask Gemini in Meet (Mayıs 2026)](https://workspaceupdates.googleblog.com/2026/05/ask-gemini-in-google-meet-is-becoming-more-easily-accessible-on-web.html?hl=en_EN)
- [Microsoft: What's new in Teams](https://support.microsoft.com/en-us/office/d7092a6d-c896-424c-b362-a472d5f105de)
- [Microsoft Tech Community: Teams Temmuz 2026](https://techcommunity.microsoft.com/blog/microsoftteamsblog/what’s-new-in-microsoft-teams--july-2026/4542510)
- [G2: Zoom Workplace yorumları](https://g2.com/products/zoom-workplace/reviews?page=2)
- [Capterra: Zoom Workplace](https://www.capterra.com/p/144037/Zoom-Video-Conferencing/)
