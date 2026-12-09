# Istatistik (apps/istatistik) — ayrıntılı harita

Kök `CLAUDE.md`'deki bütün kurallar burada da geçerli (Türkçe, denetçi, `?v=`, HANDOFF, KARARLAR…). Bu dosya kök haritadan taşındı (token tasarrufu): bu alana ait yeni harita notlarını BURAYA yaz, köke değil.

- `apps/istatistik` — **İstatistik merkezi**: sadece gerçek veri (bulut: `hub/notes/pages`, `hub/studylog`+`sessions`, `hub/kb/items`, `hub/time/acts`; yerel: `notlar:v1`, `studylog:v1`, `kb:v1`, `time:v1`). `derive()` olayları (`EV`: note/study/lib/task) ve görevleri (`TODOS`: Notlar `todo` blokları + Study Log görevleri) çıkarır; aralık `R` (gün/hafta/ay/yıl/özel), grafikler `colChart`/`lineChart` (SVG, tek eksen, `axMax`), ısı haritası, ayrıntı çekmecesi `det()`, her grafikte Tablo görünümü. Palet: dataviz kategorik 1–4 (`--s1..--s4`).
