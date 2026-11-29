#!/bin/sh
# AppShell.exe derleme (Linux/Mac'ten de olur): simge + Windows GUI (konsol penceresi açılmaz)
# Gerekli: go, rsrc (go install github.com/akavel/rsrc@latest), Python + Pillow (simge için)
set -e
cd "$(dirname "$0")"
python3 -c "from PIL import Image;Image.open('../../icon-512.png').convert('RGBA').save('appshell.ico',sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])"
rsrc -arch amd64 -ico appshell.ico -manifest app.manifest -o rsrc_windows_amd64.syso
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-H windowsgui -s -w" -o ../../download/AppShell.exe .
rm -f rsrc_windows_amd64.syso
ls -la ../../download/AppShell.exe
