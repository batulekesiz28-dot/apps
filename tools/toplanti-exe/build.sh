#!/bin/sh
# Toplanti.exe derleme (Linux/Mac'ten de olur): simge + Windows GUI (konsol penceresi açılmaz)
# Gerekli: go, rsrc (go install github.com/akavel/rsrc@latest), Python + Pillow (simge için)
# wv2/ = github.com/jchv/go-webview2 (MIT) kopyası + Toplantı ekleri (izin türü hatası, yeni pencere, köken, pencere kancası)
set -e
cd "$(dirname "$0")"
python3 -c "from PIL import Image;Image.open('../../apps/toplanti/icon-512.png').convert('RGBA').save('toplanti.ico',sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])"
"${RSRC:-rsrc}" -arch amd64 -ico toplanti.ico -manifest app.manifest -o rsrc_windows_amd64.syso
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-H windowsgui -s -w" -o ../../download/Toplanti.exe .
rm -f rsrc_windows_amd64.syso
ls -la ../../download/Toplanti.exe
