# Munazara (apps/munazara) — ayrıntılı harita

Kök `CLAUDE.md`'deki bütün kurallar burada da geçerli (Türkçe, denetçi, `?v=`, HANDOFF, KARARLAR…). Bu dosya kök haritadan taşındı (token tasarrufu): bu alana ait yeni harita notlarını BURAYA yaz, köke değil.

- `apps/munazara` — **Münazara Arenası** (AI Warfront'un yerine; Warfront ve yerel sunucusu SİLİNDİ): tek dosya. Mod `izle` (iki yapay zekâ) / `you` (bir taraf kullanıcı; rakip zorluğu `lvl`), dil tr/en. Akış `ORDER` (açılış lehte→aleyhte, çürütme lehte→aleyhte, kapanış aleyhte→lehte), `next`, konuşmacı istemi `speakerSys`, hakem `judge` (JSON: kazanan, 4 ölçüt puanı, gerekçe, kullanıcıya güçlü/geliştir/mantık hataları alıntılı/daha güçlü cümle), ipucu `hint`. Yapay zekâ `ai()`: Netleştir'deki Claude anahtarı (`netlestir:key`, model `netlestir:cfg`) varsa o, yoksa ücretsiz Pollinations. Kayıt `munazara:hist` (son 30), `munazara:cfg`.
