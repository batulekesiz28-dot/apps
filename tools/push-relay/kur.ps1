# Toplantı sunucusunu Cloudflare'e kurar (ücretsiz): bildirim aktarıcısı + 2026-12-10'dan beri VERİ DEPOSU (sohbet, kişiler, arama sinyali —
# Firebase Firestore'un yerine; giriş yine Google/Firebase). Tekrar çalıştırmak güvenli: sadece eksikleri tamamlar.
# Çalıştır (repo kökünde):  powershell -ExecutionPolicy Bypass -File tools\push-relay\kur.ps1
# Ne yapar: Cloudflare girişi → KV deposu → yayınla (veri deposu dahil) → gizli anahtarlar (sadece Cloudflare'de, diske yazılmaz)
#           → relay.json → Firebase'deki eski veriyi taşı (tasi.js; ilk kez hepsi, sonra sadece eksikler) → relay.json'a db:1 → git push
#           → 3 dk sonra geç kalan eski cihazların yazdıklarını da toplar.
# Kolay yol (klasör bulmadan, tek satır): kolay.ps1 bu dosyayı geçici klasöre indirip -Kolay ile çalıştırır → git adımı yok,
# sonunda kullanıcı Claude'a “bitti” der, relay.json'daki db:1'i Claude gönderir.
param([switch]$Kolay)
$ErrorActionPreference = 'Continue'
Set-Location $PSScriptRoot
$env:WRANGLER_SEND_METRICS = 'false'
$W = @('-y', 'wrangler@4')
function Adim($t) { Write-Host ''; Write-Host $t -ForegroundColor Cyan }
function Dur($t) { Write-Host ''; Write-Host "DURDU: $t" -ForegroundColor Red; Write-Host "Bu pencerenin yazısını kopyalayıp Claude'a gönder."; exit 1 }

if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Dur 'Node.js yok. https://nodejs.org adresinden kur, sonra bu komutu tekrar çalıştır.' }

Adim "1/8 Cloudflare girişi"
$who = (& npx @W whoami | Out-String)
if ($who -notmatch 'logged in') {
  Write-Host "Tarayıcı açılacak: Cloudflare hesabınla giriş yap ve 'Allow' düğmesine bas."
  & npx @W login
  $who = (& npx @W whoami | Out-String)
  if ($who -notmatch 'logged in') { Dur 'Giriş tamamlanmadı.' }
}
Write-Host 'Giriş tamam.' -ForegroundColor Green

Adim "2/8 Abonelik deposu (KV)"
$toml = Get-Content wrangler.toml -Raw
if ($toml -notmatch 'kv_namespaces') {
  $list = (& npx @W kv namespace list | Out-String)
  $id = $null
  if ($list -match '"id":\s*"([0-9a-f]{32})",\s*"title":\s*"toplanti-push-subs"') { $id = $Matches[1] }
  elseif ($list -match '"title":\s*"toplanti-push-subs"[^}]*?"id":\s*"([0-9a-f]{32})"') { $id = $Matches[1] }
  if (-not $id) {
    $out = (& npx @W kv namespace create toplanti-push-subs --binding SUBS | Out-String)
    Write-Host $out
    if ($out -match '([0-9a-f]{32})') { $id = $Matches[1] }
  }
  if (-not $id) { Dur 'KV deposu oluşturulamadı.' }
  Add-Content -Path wrangler.toml -Value "`r`n[[kv_namespaces]]`r`nbinding = `"SUBS`"`r`nid = `"$id`"" -Encoding ascii
}
Write-Host 'Depo tamam.' -ForegroundColor Green

Adim "3/8 Sunucuyu yayınla (ilk kez soru sorarsa: workers.dev alt adı için kısa bir ad yaz, Enter)"
& npx @W deploy
if ($LASTEXITCODE) { Dur 'Yayınlanamadı.' }

Adim "4/8 Gizli anahtarlar"
$sec = (& npx @W secret list | Out-String)
if ($sec -notmatch 'VAPID_PRIV') {
  $jwk = & node -e "crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign']).then(k=>crypto.subtle.exportKey('jwk',k.privateKey)).then(j=>process.stdout.write(JSON.stringify({kty:j.kty,crv:j.crv,x:j.x,y:j.y,d:j.d})))"
  if (-not $jwk) { Dur 'Anahtar üretilemedi.' }
  $jwk | & npx @W secret put VAPID_PRIV
  if ($LASTEXITCODE) { Dur 'Gizli anahtar kaydedilemedi.' }
  $jwk = $null
} else { Write-Host 'Anahtar zaten var (değiştirilmedi).' }
# veri deposu yönetici anahtarı: her çalıştırmada yeni (sadece taşıma için; hiçbir yere yazılmaz)
$adm = & node -e "process.stdout.write(require('crypto').randomBytes(24).toString('hex'))"
$adm | & npx @W secret put DB_ADMIN
if ($LASTEXITCODE) { Dur 'DB_ADMIN kaydedilemedi.' }

Adim "5/8 Adres ve deneme"
$dep = (& npx @W deploy | Out-String)
$url = $null
if ($dep -match '(https://toplanti-push\.[a-z0-9-]+\.workers\.dev)') { $url = $Matches[1] }
if (-not $url) { Write-Host $dep; $url = (Read-Host 'Yukarıdaki https://toplanti-push....workers.dev adresini yapıştır').Trim().TrimEnd('/') }
$key = $null
for ($i = 0; $i -lt 15 -and -not $key; $i++) {
  try { $key = (Invoke-RestMethod "$url/key" -TimeoutSec 10).key } catch { Start-Sleep -Seconds 2 }
}
if (-not $key) { Dur "Aktarıcı cevap vermedi: $url/key" }
Write-Host "Aktarıcı çalışıyor: $url" -ForegroundColor Green
$db = $null
for ($i = 0; $i -lt 10 -and -not $db; $i++) {
  try { $db = (Invoke-RestMethod "$url/db/stats" -TimeoutSec 10) } catch { Start-Sleep -Seconds 2 }
}
if ($null -eq $db.docs) { Dur "Veri deposu cevap vermedi: $url/db/stats" }
Write-Host "Veri deposu çalışıyor ($($db.docs) belge)." -ForegroundColor Green
$rj = Join-Path $PSScriptRoot 'relay.json'
$was = $false
try { $was = [bool]((Get-Content $rj -Raw | ConvertFrom-Json).db) } catch {}

Adim "6/8 Eski veriyi Firebase'den taşı"
$fbc = Join-Path $HOME '.config\configstore\firebase-tools.json'
if (-not (Test-Path $fbc) -or -not ((Get-Content $fbc -Raw) -match 'refresh_token')) {
  Write-Host "Tarayıcı açılacak: Firebase'e (site sahibi Google hesabınla) giriş yap."
  & npx -y firebase-tools login
}
$env:DB_ADMIN = $adm
if ($was) { Write-Host 'Geçiş zaten yapılmış: sadece eksik belgeler alınıyor.'; & node tasi.js $url --yeni }
else { & node tasi.js $url }
$ok = -not $LASTEXITCODE
Remove-Item Env:DB_ADMIN -ErrorAction SilentlyContinue
if (-not $ok) { Dur 'Taşıma bitmedi. Uygulama hâlâ Firebase kullanıyor (hiçbir şey bozulmadı). Bu pencerenin yazısını Claude''a gönder.' }

if ($Kolay) {
  Write-Host ''
  Write-Host 'BİTTİ ✓  Sunucu kuruldu, eski veriler taşındı.' -ForegroundColor Green
  if ($was) { Write-Host 'Eksik kalan mesajlar da alındı. Başka bir şey yapmana gerek yok.' }
  else { Write-Host "Son adım: Claude'a sadece “bitti” yaz — uygulamayı yeni sunucuya o geçirecek." -ForegroundColor Yellow
         Write-Host 'Geçişten bir saat kadar sonra aynı satırı BİR KEZ daha yapıştır (arada yazılan mesajları da alır).' }
  exit 0
}
Adim "7/8 Uygulamayı yeni sunucuya geçir (git)"
[IO.File]::WriteAllText($rj, "{`"url`":`"$url`",`"key`":`"$key`",`"db`":1}`n")
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
& git -C $root pull --rebase --autostash
& git -C $root add tools/push-relay/relay.json tools/push-relay/wrangler.toml
& git -C $root commit -m "Toplantı: Cloudflare sunucusu kuruldu (relay.json db:1)"
& git -C $root push
if ($LASTEXITCODE) { Dur 'Git gönderemedi. Sunucu kuruldu ve veri taşındı; Claude relay.json dosyasını gönderebilir.' }

if (-not $was) {
  Adim "8/8 Geç kalan cihazlar (3 dk bekleniyor — site güncellenirken eski sürümde yazılanlar da alınsın)"
  Start-Sleep -Seconds 180
  $adm = & node -e "process.stdout.write(require('crypto').randomBytes(24).toString('hex'))"
  $adm | & npx @W secret put DB_ADMIN | Out-Null
  $env:DB_ADMIN = $adm
  & node tasi.js $url --yeni
  Remove-Item Env:DB_ADMIN -ErrorAction SilentlyContinue
}

Write-Host ''
Write-Host 'BİTTİ ✓  Birkaç dakika içinde site güncellenir; açık Toplantı pencereleri arka plandayken kendiliğinden yenilenip yeni sunucuya geçer.' -ForegroundColor Green
Write-Host 'Bir saat kadar sonra bu komutu BİR KEZ daha çalıştır: o arada eski sürümde kalmış cihazların yazdıklarını da alır.'
Write-Host 'Her cihazda: Toplantı → Ayarlar → Bildirimler → "Toplantı kapalıyken de" açık olsun (açıksa kendiliğinden yeni aktarıcıya geçer).'
