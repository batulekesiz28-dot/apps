#!/bin/sh
# ClaudeGoz.exe derleme (Linux'ta da olur). Gerekli: go, rsrc (go install github.com/akavel/rsrc@latest), Python + Pillow
# WebView2 katmanı ../toplanti-exe/wv2 ile ortaktır (go.mod replace).
set -e
cd "$(dirname "$0")"
python3 -c "from PIL import Image;Image.open('../../apps/claude-goz/icon-512.png').convert('RGBA').save('goz.ico',sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])"
"${RSRC:-rsrc}" -arch amd64 -ico goz.ico -manifest app.manifest -o rsrc_windows_amd64.syso
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go vet -unsafeptr=false .
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-H windowsgui -s -w" -o ../../download/ClaudeGoz.exe .
rm -f rsrc_windows_amd64.syso goz.ico
ls -la ../../download/ClaudeGoz.exe
