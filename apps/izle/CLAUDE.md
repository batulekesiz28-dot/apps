# Izle (apps/izle) — ayrıntılı harita

Kök `CLAUDE.md`'deki bütün kurallar burada da geçerli (Türkçe, denetçi, `?v=`, HANDOFF, KARARLAR…). Bu dosya kök haritadan taşındı (token tasarrufu): bu alana ait yeni harita notlarını BURAYA yaz, köke değil.

- `apps/izle` — **Nerede İzlenir**: arama `search` (TMDB `search/multi` tr-TR → ilk sonuç, diğerleri “Bunu mu demek istedin?” `data-pick`), sağlayıcılar `watch/providers` → `results.TR` {free, ads, flatrate, rent, buy, link}, Internet Archive `archive` (advancedsearch, koleksiyonlar feature_films/classic_cinema/silent_films/film_noir/sci-fi_horror; oynat `archive.org/embed/<id>`), anahtar `mc:tmdb` (Medya ile ortak, JSON metin), son aramalar `izle:recent`, `?q=` ile doğrudan arama. Anahtarsızken her aramada `jwHTML` (JustWatch TR araması `justwatch.com/tr/arama?q=`) kartı + `.plat` platform listesi; anahtar kutusu `details.key` (isteğe bağlı, kapalı). Korsan kaynak YOK.
