/* Rehber: Ayarlar → Rehber. Uygulamadaki her özelliğin ne işe yaradığı ve nasıl kullanıldığı (aranabilir, açılır kapanır konu listesi). */
(()=>{
const R=[
 ['🚀','Başlarken',[
  ['Toplantı nedir?','Tarayıcıda çalışan sesli/görüntülü görüşme ve sohbet uygulaması. Kurulum gerekmez; istersen “Uygulamayı yükle” ile ana ekrana eklenir.'],
  ['Hesap açmalı mıyım?','Hayır. Toplantılara ve gruplara hesapsız katılabilirsin. Arkadaş eklemek, özel mesaj (DM) ve profil fotoğrafı için Google ile giriş yap.'],
  ['Profil ayarları nerede?','Sol üstte adına dokun → Ayarlar → Hesap açılır. Fotoğrafına dokunursan durumunu (Müsait, Dışarıda, Meşgul, Rahatsız etmeyin) seçersin.'],
  ['İlk açılıştaki kişiselleştirme','Hoş geldin ekranından sonra adını, hazır stilini, rengini, gece/gündüz modunu, arka planı ve parlaklığı seçtirir (adım sayacı üstte, istediğinde Atla). Hepsini sonradan Ayarlar → Kişiselleştir’den değiştirebilirsin.']]],
 ['📞','Görüşmeler',[
  ['Görüşme türleri','İki kişilik aramalar biri kapatınca biter (“Görüşme bitti” ekranı: tekrar ara / sohbete git). Toplantı bağlantıları açık odadır: biri çıksa da devam eder. Görüşmede ⋯ Diğer → “Açık odaya çevir” ya da “Biri çıkınca bitsin” ile değiştirirsin; herkeste değişir.'],
  ['Görüşme başlatma','Ana ekranda “Yeni toplantı”ya bas; çıkan bağlantıyı gönder. Kod ile katılmak için kodu yazman yeter.'],
  ['Arkadaşını arama','Sohbet başlığındaki 📞 (sesli) ya da 📹 (görüntülü) düğmesi. Karşı taraf açana kadar “dııt… dııt” bekleme sesi çalar (en fazla 45 sn); açınca ya da aramayı kapatınca susar.'],
  ['Görüşmeden çıkmadan gezinme','Sol üstteki ← ile ana menüye dön; görüşme sürer. Üstte/altta çıkan “Görüşmeye dön” çubuğuna basınca geri girersin. Görüşmede başka kimse kalmazsa çubuk kendiliğinden kalkar.'],
  ['Mikrofon, kamera, kulaklık','Ctrl+D mikrofon, Ctrl+E kamera, Ctrl+Shift+D kulaklık (kimseyi duymazsın). Konuştukça avatarın ve düğmeler sesinle nefes alır — mikrofonun çalıştığını buradan görürsün.'],
  ['Stüdyo ses','Görüşme çubuğunda ✨ Stüdyo ses. Sesini yakın, net ve temiz yapar: uğultu ve klavye sesi azalır, ses seviyesi dengelenir. Müzik çalıyorsan Ayarlar → Ses → “Müzik” kalitesini seç.'],
  ['Ekran paylaşma ve birlikte izleme','Paylaş düğmesi: ekranını, bir pencereyi ya da sekmeyi paylaşırsın. “Birlikte izle” ile YouTube vb. videoyu herkes aynı anda izler.'],
  ['Efektler, altyazı, kayıt, ekrana çiz','Efektler: ses efektleri çalar (tuş atanabilir). Altyazı: konuşulanları yazıya döker. Kayıt: görüşmeyi kaydeder. Çiz: paylaşılan ekranın üstüne herkes çizebilir.'],
  ['Cevap vermezse not bırak','Arkadaşın 45 sn içinde açmazsa ya da aramayı kapatırsan “Not bırak” ekranı çıkar: 🎙️ sesli (en fazla 2 dk) ya da 📹 görüntülü (en fazla 1 dk) not kaydet, dinle/izle, gönder. Not sohbetinize düşer.'],
  ['Konuşan avatar','Kamera kapalıyken kutucukta çizgi film gibi bir avatar durur; konuştukça ağzı oynar, göz kırpar. Kapatmak için Ayarlar → Görüntü → “Konuşan avatar”.'],
  ['Çubuğu düzenleme','Görüşme çubuğundaki ⋯ “Diğer” menüsünden hangi düğmelerin görüneceğini seç; gizlediklerin bu menüde durur.']]],
 ['💬','Sohbet',[
  ['Spoiler ve +18','Yazı alanındaki göz düğmesi (spoiler): mesaj dokununca açılır. Ayrı “18+” düğmesi: mesaj bulanık gider, açmadan önce uyarı çıkar. İkisi aynı anda seçilemez.'],
  ['Sesli mesajı göndermeden dinle','Kaydı ■ ile durdur: dalga çubuğu açılır, ▶ ile dinle, dalgaya dokunarak ileri sar. Beğenmezsen 🗑, beğenirsen Gönder.'],
  ['Eki büyütmek','Göndermeden önce yazı alanının üstündeki resme/videoya dokun: büyük açılır (resmi büyütüp kaydırabilirsin), Esc ile kapanır.'],
  ['Sağ tık menüsü','Sohbetin boş yerine sağ tık = ⋯ sohbet menüsü. Ana ekranda boş yere sağ tık: yeni toplantı, grup, widget ekle, kişiselleştir, ayarlar.'],
  ['Mesaj yedekleme','Ayarlar → Yedekleme: “İndir” ile bu cihazdaki tüm sohbetleri tek dosyaya al; “Dosya seç” ile geri yükle. Mesajlar birleştirilir, hiçbir şey silinmez. Gizli anahtarlar dosyaya yazılmaz.'],
  ['Mesaj iletme','Mesaja sağ tık (telefonda basılı tut) → İlet; ya da Seç ile birkaç mesaj seç → İlet. En çok 5 sohbet seçilir, fotoğraf/dosya her sohbete yeniden yüklenir. Arama ve davet kartları iletilmez.'],
  ['WhatsApp sohbetlerini aktarma','WhatsApp’ta sohbeti aç → ⋮ → Diğer → Sohbeti dışa aktar → “Medya olmadan”. Çıkan .txt’yi Ayarlar → Yedekleme → “WhatsApp sohbetini aktar”la seç. Sohbet bu cihazda arşiv olur: ara, “Sen” ile kendi mesajlarını sağa al. Alttaki “WhatsApp’ta gönder” WhatsApp’ı yazdığınla açar, grubu orada seçersin. Canlı senkron yok: WhatsApp buna izin vermiyor.'],
  ['Mesaj yazma ve gönderme','Enter gönderir, Shift+Enter yeni satır. **kalın**, _eğik_ gibi biçimler çalışır. “/” yazınca komut listesi açılır.'],
  ['Yanıtlama, tepki, düzenleme','Mesaja basılı tut (telefonda) ya da üstüne gel: yanıtla, emoji tepkisi, kopyala, yıldızla, sabitle, düzenle, sil.'],
  ['Fotoğraf, ses kaydı, GIF','Yazma çubuğundaki + menüsü: fotoğraf/dosya, GIF, anket, plan, oyun. Mikrofona basılı tutarak sesli mesaj kaydedersin.'],
  ['Sesli mesaj yazıya dökülür','Sesli mesaj kaydederken konuşman yazıya çevrilir ve mesajın altında görünür; dokununca tamamı açılır. Ayarlar → Altyazı’dan kapatılabilir. (Chrome/Edge’de çalışır.)'],
  ['Mayın Tarlası (tek kişilik)','+ menüsü → Oyun → Tek kişilik. Sol tık aç, sağ tık bayrak (bir daha basınca ?), açık sayıya tıklarsan ya da iki tuşa birden basarsan etrafındaki kareler açılır. İlk tık hep güvenli. Telefonda basılı tut = bayrak ya da 🚩 Bayrak kipi. F2 yeni oyun, oklar + Boşluk/F klavyeyle oynatır. Kolay/Orta/Zor rekorların kaydedilir.'],
  ['Medya geçmişi','Sohbette gönderilen tüm fotoğraflar, bağlantılar ve dosyalar tek yerde: başlıktaki 🖼️ düğmesi, ⋯ menüsündeki “Medya, bağlantılar, dosyalar” ya da kişinin profil kartındaki “Medya geçmişi”.'],
  ['Sohbette arama','Başlıktaki 🔍 ya da Ctrl+F. Bulunan mesajlar arasında ↑ ↓ oklarıyla gezersin.'],
  ['Araç çubuğunu özelleştirme','⋯ → Araç çubuğu: yazma çubuğunda ve başlıkta hangi düğmelerin görüneceğini seç.']]],
 ['✔️','Görüldü bilgisi',[
  ['Tikler ne anlama geliyor?','Tek gri tik: gönderildi. Çift gri tik: karşı tarafa ulaştı (çevrimiçi oldu). Çift mavi tik: okundu.'],
  ['Kim ne zaman okudu?','Kendi mesajındaki tike dokun ya da mesaj menüsünden “Mesaj bilgisi”: okuyanlar ve okunma saatleri, iletilenler ve bekleyenler listelenir.'],
  ['Gruplarda','Her kişinin küçük fotoğrafı okuduğu son mesajın altında durur. DM’de son mesajın altında “Görüldü 14:32” yazar.']]],
 ['👥','Gruplar',[
  ['Grup kurma','Sol menüde Gruplar sekmesi → Yeni grup. Bağlantıyı paylaşan herkes katılabilir.'],
  ['Grup bilgisi ve ayarları','Sohbet başlığında grubun adına dokun: fotoğraf, ad, açıklama, medya, sessize alma, yıldızlı/sabitlenen mesajlar, katılımcılar, sohbeti temizleme, gruptan çıkma.'],
  ['Sessize alma','Grup bilgisi → Sessize al: 8 saat, 1 hafta ya da her zaman. Sessizdeki sohbetten bildirim gelmez; listede 🔕 görünür.'],
  ['Gruptan çıkma','Grup bilgisinin en altındaki “Gruptan çık” (iki kez onaylanır) ya da listede sohbete sağ tık (listeden kaldırır). Hemen ardından “Geri al” ile vazgeçebilirsin.']]],
 ['📣','Şikayetler ve öneriler',[
  ['Çözülen şikayetler','Bir şikayet çözülünce grupta herkesten gizlenir; senin yazdığın mesaj uygulaman açıldığında kendiliğinden silinir. Liste böylece hep güncel kalır.'],
  ['Bu grup ne?','Herkesin listesinde en üstte duran ortak grup. Bir hata gördüysen ya da bir fikrin varsa buraya yaz; ekran görüntüsü de ekleyebilirsin.'],
  ['Nasıl iyi bir şikayet yazılır?','Ne yaptın, ne bekledin, ne oldu? Telefon mu bilgisayar mı? Ekran görüntüsü çok yardımcı olur. Yazılanlar okunup düzeltmeler yapılır, “Yenilikler” ekranında duyurulur.'],
  ['Silebilir miyim?','Bu grup herkesin listesinde sabit durur, silinemez. İstersen grup bilgisinden sessize alabilirsin.']]],
 ['🎨','Görünüm ve kişiselleştirme',[
  ['Kişiselleştir sekmeleri','Ayarlar → Kişiselleştir artık sekmeli: Stiller, Renk, Yazı, Şekil, Arka plan, Açılış, Diğer. Solda canlı önizleme, 🎲 “Şansıma bırak”.'],
  ['Parlaklık','Sol alttaki ☀ düğmesi: kaydırarak hızlıca ayarla. Kişiselleştir → Diğer → Parlaklık’taki kareler de artık parlaklıkla değişir.'],
  ['Widget’lar','Ana ekranda “🧩 Widget ekle”: saat, takvim, not, yaklaşan toplantılar, hava durumu, Mayın Tarlası. Bilgisayarda tutup istediğin yere sürükle — yeri hatırlanır; telefonda sohbet listesinin üstünde kayan sıra. Kaldırmak için ✕.'],
  ['Tema, renk, yazı tipi','Ayarlar → Kişiselleştir. Her bölümün üstünde ne işe yaradığı ve küçük bir önizleme var; seçtiğin anda tüm uygulama değişir.'],
  ['Canlı arka planlar','Galaksi, yağmur, ışık hızı, bokeh ve daha fazlası. Sahneler arayüzü görür: paneller nerede açıksa galaksi gibi sahneler boş alana kayar. Belirginlik ve bulanıklık ayarlanabilir.'],
  ['Basılı tutma efekti','Boş bir yere (sohbetin boş alanı dahil) dokun: dalga yayılır. Basılı tutarsan enerji toplanır, bırakınca patlar; arka planda yağmur varsa fırtınaya döner. Yazıların üstünde çalışmaz — böylece yazı seçmek ve linklere tıklamak bozulmaz.'],
  ['Gece/gündüz','Gece, gündüz ya da “dünyayla senkron” (gün doğumu/batımına göre otomatik).']]],
 ['🔔','Bildirimler',[
  ['Bildirimleri açma','Ayarlar → Bildirimler → İzin ver. Telefonda uygulamayı ana ekrana eklersen bildirimler daha güvenilir gelir.'],
  ['Bildirimden sohbete geçme','Gelen bildirim kartına dokunursan sohbet açılır ve kart kapanır.'],
  ['Dışarıda modu','Bilgisayardan uzaklaşınca (ya da durumunu “Dışarıda” yaparsan) mesajlar telefonuna düşer.']]],
 ['⌨️','Kısayollar',[
  ['Görüşme','Ctrl+D mikrofon · Ctrl+E kamera · Ctrl+Shift+D kulaklık · Esc açık pencereyi kapatır.'],
  ['Sohbet','Ctrl+F sohbette ara · Enter gönder · Shift+Enter yeni satır.']]],
 ['🛟','Sorun giderme',[
  ['Değişiklikler görünmüyor','Sayfayı Ctrl+Shift+R ile yenile (telefonda: uygulamayı kapatıp aç).'],
  ['Mikrofon/kamera çalışmıyor','Tarayıcının adres çubuğundaki kilit simgesinden izin ver. Ayarlar → Ses / Görüntü’de cihazı seç ve test et.'],
  ['Ses kötü ya da yankı var','Kulaklık kullan; Stüdyo sesi aç. Bağlantı zayıfsa Ayarlar → Bağlantı’ya bak.'],
  ['Hâlâ olmuyor','📣 Şikayetler ve öneriler grubuna yaz — ekran görüntüsüyle.']]]
];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const low=s=>s.toLocaleLowerCase('tr');
function settings(b){
  b.innerHTML=`<div class="rh"><button type="button" class="btn rh-trl" data-trailer><span aria-hidden="true">🎬</span> Tanıtım filmini izle <small>1:18</small></button><p class="hint rh-top">Uygulamadaki her şeyin ne işe yaradığı ve nasıl kullanıldığı. Bir konuya dokun, açılsın.</p>
    <input class="in rh-q" type="search" placeholder="Rehberde ara… (ör. görüldü, stüdyo, medya)" aria-label="Rehberde ara">
    ${R.map(([e,t,it],i)=>`<section class="rh-s" data-i="${i}"><h3 class="rh-h"><span aria-hidden="true">${e}</span>${esc(t)}</h3>${it.map(([q,a])=>`<details class="rh-d"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>`).join('')}
    <p class="hint rh-no" hidden>Bu aramayla eşleşen konu yok. 📣 Şikayetler ve öneriler grubuna sorabilirsin.</p></div>`;
  const q=b.querySelector('.rh-q');
  q.addEventListener('input',()=>{const v=low(q.value.trim());let any=0;
    b.querySelectorAll('.rh-s').forEach(s=>{let n=0;const ht=low(s.querySelector('.rh-h').textContent);
      s.querySelectorAll('.rh-d').forEach(d=>{const m=!v||ht.includes(v)||low(d.textContent).includes(v);d.hidden=!m;if(m)n++;d.open=!!v&&m&&!ht.includes(v)});
      s.hidden=!n;any+=n});
    b.querySelector('.rh-no').hidden=!!any});
}
window.Rehber={settings,data:R};
})();
