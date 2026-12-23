#!/usr/bin/env bash
# Toplantı APK: derle + imzala + download/'a koy.   ANDROID_HOME=… ANAHTAR=/yol/toplanti-anahtar.jks SIFRE=/yol/sifre.txt tools/toplanti-apk/yap.sh
# Sürüm surum.txt (YYYY.MM.DD + harf) — her yayında artır. Anahtar DEPODA YOK (depo herkese açık); kullanıcıda. Başka anahtarla imzalanırsa telefonlar güncellemeyi reddeder.
set -euo pipefail; cd "$(dirname "$0")"; : "${ANDROID_HOME:?}" "${ANAHTAR:?}" "${SIFRE:?}"; D=../../download; V=$(tr -d '[:space:]' < surum.txt); B=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
gradle ${GRADLE_ARGS:-} -q assembleRelease --console=plain
"$B/zipalign" -f -p 4 app/build/outputs/apk/release/app-release-unsigned.apk app/build/hazir.apk
"$B/apksigner" sign --ks "$ANAHTAR" --ks-pass "file:$SIFRE" --ks-key-alias toplanti --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --out "$D/Toplanti.apk" app/build/hazir.apk; rm -f "$D/Toplanti.apk.idsig"
"$B/apksigner" verify --print-certs "$D/Toplanti.apk" | grep -i sha-256
printf '{"v":"%s","sha256":"%s","size":%s}\n' "$V" "$(sha256sum "$D/Toplanti.apk" | cut -d' ' -f1)" "$(stat -c%s "$D/Toplanti.apk")" > "$D/toplanti-android.json"; cat "$D/toplanti-android.json"
