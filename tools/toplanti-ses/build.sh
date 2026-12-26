#!/bin/sh
# “Sesimi düzelt” motorunu derler → apps/toplanti/vendor/ses/{ses,ses-r}.wasm (ses-r = FMA'lı, yeni Chromium/WebView2)
# Gerekli: clang + wasm-ld (Ubuntu: clang lld). Ağırlıklar ayrı: agirlik.py
set -e;cd "$(dirname "$0")";O=../../apps/toplanti/vendor/ses;mkdir -p $O
F="--target=wasm32 -O3 -ffp-contract=off -fno-builtin -nostdlib -fvisibility=hidden -msimd128 -mbulk-memory -Wl,--no-entry -Wl,--export-dynamic -Wl,--strip-all -Wl,-z,stack-size=65536"
clang $F -o $O/ses.wasm ses.c & clang $F -mrelaxed-simd -o $O/ses-r.wasm ses.c & wait
ls -l $O/*.wasm
