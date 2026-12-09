# Tema, renk sistemi, erişilebilirlik

> CLAUDE.md'den taşındı (token tasarrufu). Hub tema stüdyosu ve uygulamalara taşıyan `shared/skin.js`.

- `index.html` — **hub** (galaksi masaüstü). Tek dosya: CSS + JS. Önemli bölümler (`grep` ile bul):
  - Temalar `THEMES` + `themeMenu` (eski seçici, tema düğmesi), `themeStudio` (paletten; kişisel görünüm `applyLook`/`setLook` → `appshell:look` {accent,font}, `skin.js` uygulamalara taşır; görünüm profilleri `appshell:profiles`), Firebase senkron `saveMeta` (Firestore `hub/meta`)
  - **Renk sistemi** (tema stüdyosu `lookHTML` “Renkler”): `look.pal` {mode ''|own|mix, own{bg,surface,ink,accent}, a, b, t} → `palColors` (karıştırma `mixSmart`: ton/doygunluk karışır, açıklık baskın temadan, yazı ≥7:1 `contrast`) → `look.colors` → `SkinPal(c)`; hazır karışımlar `MIX_IDEAS` (`[data-mi]`), zar `[data-mrnd]`, tek renkten palet `palFromBase(hex,dark)` (`[data-pgen]`), fotoğraftan `palFromImage(file)` (64px örnekleme, baskın renk zemin, en doygun sık renk vurgu; `[data-pimg]`/`[data-pfile]`), okunurluk `palFix` (yazı ≥7:1, vurgu ≥3:1) 4 renkten bütün değişkenleri türetir (hub `applyLook` + `shared/skin.js` `pal()` AYNI fonksiyon — birini değiştirirsen öbürünü de). Tema renkleri `themeColors(k)` (gizli ölçüm kutusu, `TCOL` önbellek).
  - **Ayrıntılar** (tema stüdyosu): `look.corner` sharp|round, `look.lines` none|strong → `lookExtra(l)` CSS (hub `applyLook` + `shared/skin.js` AYNI fonksiyon), yüzey/yazı boyutu → `appshell:a11y` solid/zoom (`OSX.a11y()` yeniden çizer); satırlar `.lk-row` `[data-lkx]`.
  - **Erişilebilirlik** (osx.js `A11`, `appshell:a11y` {solid,contrast,zoom}): `html[data-solid]` cam yok, `html[data-contrast]`, uygulama yazı boyutu `zoom` (hub'a değil, çerçevelere + skin.js). Kontrol merkezi kutucukları.
