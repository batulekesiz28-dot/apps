#!/bin/sh
# “Kamera arka planı” motorunu derler → apps/toplanti/vendor/zemin/{zemin,zemin-r}.wasm (-r = FMA'lı, yeni Chromium). Gerekli: clang + wasm-ld. Model ayrı: model.py
set -e;cd "$(dirname "$0")";O=../../apps/toplanti/vendor/zemin;mkdir -p $O
F="--target=wasm32 -O3 -ffp-contract=off -fno-builtin -nostdlib -fvisibility=hidden -msimd128 -mbulk-memory -Wl,--no-entry -Wl,--export-dynamic -Wl,--strip-all -Wl,-z,stack-size=65536"
clang $F -o $O/zemin.wasm zemin.c;clang $F -mrelaxed-simd -o $O/zemin-r.wasm zemin.c
ls -l $O/*.wasm
