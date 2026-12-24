#!/bin/sh
# Toplanti.exe derleme (Linux/Mac'ten de olur): simge + sürüm bilgisi + Windows GUI (konsol penceresi açılmaz)
# Gerekli: go, goversioninfo (go install github.com/josephspurrier/goversioninfo/cmd/goversioninfo@latest), Python + Pillow (simge için)
# wv2/ = github.com/jchv/go-webview2 (MIT) kopyası + Toplantı ekleri (izin türü hatası, yeni pencere, köken, pencere kancası,
#        yükleyici diskten, hata kodları, süreç çökmesi, arka plan rengi)
# Sürüm: bridge.go `appVer` (YYYY.MM.DD + harf). Her değişiklikte artır → download/toplanti.json → kurulu uygulamalar kendini günceller.
# Gerçek Windows'ta deneme: .github/workflows/toplanti-exe.yml (itince GitHub'ın Windows makinesinde kurar, açar, kaldırır).
set -e
cd "$(dirname "$0")"
OUT=../../download/Toplanti.exe
python3 -c "from PIL import Image;Image.open('../../apps/toplanti/icon-512.png').convert('RGBA').save('toplanti.ico',sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(128,128),(256,256)])"
# bildirimdeki simge (toast.go): açık renkli simgeyi Windows açık temada ters çevirip karartıyor → yeşil zemin, beyaz kamera, yuvarlak köşe
python3 - <<'P'
from PIL import Image,ImageDraw,ImageOps
a=Image.open('../../apps/toplanti/icon-512.png').convert('L');lo,hi=a.getextrema();m=a.point(lambda v:255-int((v-lo)*255/(hi-lo)))
o=Image.new('RGBA',(512,512),(15,118,107,255));o.paste((255,255,255,255),(0,0),m);b=o.crop((96,96,416,416)).resize((512,512),Image.LANCZOS)
k=Image.new('L',(512,512),0);ImageDraw.Draw(k).rounded_rectangle((0,0,511,511),112,fill=255);b.putalpha(k);b.resize((128,128),Image.LANCZOS).save('simge.png',optimize=True)
P
python3 - <<'P'
import json,re
v=re.search(r'const appVer = "(\d+)\.(\d+)\.(\d+)([a-z]?)"',open('bridge.go',encoding='utf8').read())
n=[int(v[1]),int(v[2]),int(v[3]),ord(v[4])-96 if v[4] else 0];f=dict(zip(('Major','Minor','Patch','Build'),n));s=v[0].split('"')[1]
json.dump({'FixedFileInfo':{'FileVersion':f,'ProductVersion':f,'FileFlagsMask':'3f','FileFlags':'00','FileOS':'040004','FileType':'01','FileSubType':'00'},
 'StringFileInfo':{'FileDescription':'Toplantı','ProductName':'Toplantı','CompanyName':'Toplantı','FileVersion':s,'ProductVersion':s,'OriginalFilename':'Toplanti.exe','InternalName':'Toplanti','LegalCopyright':''},
 'VarFileInfo':{'Translation':{'LangID':'041F','CharsetID':'04B0'}},'IconPath':'toplanti.ico','ManifestPath':'app.manifest'},open('versioninfo.json','w',encoding='utf8'),ensure_ascii=False)
P
"${GOVI:-goversioninfo}" -64 -o rsrc_windows_amd64.syso versioninfo.json
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-H windowsgui -s -w" -o "$OUT" .
rm -f rsrc_windows_amd64.syso versioninfo.json
python3 - "$OUT" <<'P'
import hashlib,json,re,sys
b=open(sys.argv[1],'rb').read();v=re.search(r'const appVer = "([^"]+)"',open('bridge.go',encoding='utf8').read())[1]
json.dump({'v':v,'sha256':hashlib.sha256(b).hexdigest(),'size':len(b)},open('../../download/toplanti.json','w'));print(v,len(b))
P
