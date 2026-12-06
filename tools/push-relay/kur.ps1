# Toplantı bildirim aktarıcısını Cloudflare'e kurar (ücretsiz, bir kez). Uygulama kapalıyken de bildirim gelmesi için.
# Çalıştır (repo kökünde):  powershell -ExecutionPolicy Bypass -File tools\push-relay\kur.ps1
# Ne yapar: Cloudflare girişi → KV deposu → aktarıcıyı yayınla → gizli anahtar (sadece Cloudflare'de durur, diske yazılmaz)
#           → relay.json (adres + açık anahtar) → git push. Tekrar çalıştırmak güvenli: var olanı yeniden kurmaz.
$ErrorActionPreference = 'Continue'
Set-Location $PSScriptRoot
$env:WRANGLER_SEND_METRICS = 'false'
$W = @('-y', 'wrangler@4')
function Adim($t) { Write-Host ''; Write-Host $t -ForegroundColor Cyan }
function Dur($t) { Write-Host ''; Write-Host "DURDU: $t" -ForegroundColor Red; Write-Host "Bu pencerenin yazısını kopyalayıp Claude'a gönder."; exit 1 }

if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Dur 'Node.js yok. https://nodejs.org adresinden kur, sonra bu komutu tekrar çalıştır.' }

Adim "1/6 Cloudflare girişi"
$who = (& npx @W whoami | Out-String)
if ($who -notmatch 'logged in') {
  Write-Host "Tarayıcı açılacak: Cloudflare hesabınla giriş yap ve 'Allow' düğmesine bas."
  & npx @W login
  $who = (& npx @W whoami | Out-String)
  if ($who -notmatch 'logged in') { Dur 'Giriş tamamlanmadı.' }
}
Write-Host 'Giriş tamam.' -ForegroundColor Green

Adim "2/6 Abonelik deposu (KV)"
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

Adim "3/6 Aktarıcıyı yayınla (ilk kez soru sorarsa: workers.dev alt adı için kısa bir ad yaz, Enter)"
& npx @W deploy
if ($LASTEXITCODE) { Dur 'Yayınlanamadı.' }

Adim "4/6 Gizli anahtar"
$sec = (& npx @W secret list | Out-String)
if ($sec -notmatch 'VAPID_PRIV') {
  $jwk = & node -e "crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign']).then(k=>crypto.subtle.exportKey('jwk',k.privateKey)).then(j=>process.stdout.write(JSON.stringify({kty:j.kty,crv:j.crv,x:j.x,y:j.y,d:j.d})))"
  if (-not $jwk) { Dur 'Anahtar üretilemedi.' }
  $jwk | & npx @W secret put VAPID_PRIV
  if ($LASTEXITCODE) { Dur 'Gizli anahtar kaydedilemedi.' }
  $jwk = $null
} else { Write-Host 'Anahtar zaten var (değiştirilmedi).' }

Adim "5/6 Adres ve deneme"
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
[IO.File]::WriteAllText((Join-Path $PSScriptRoot 'relay.json'), "{`"url`":`"$url`",`"key`":`"$key`"}`n")

Adim "6/6 Siteye gönder (git)"
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
& git -C $root pull --rebase --autostash
& git -C $root add tools/push-relay/relay.json tools/push-relay/wrangler.toml
& git -C $root commit -m "Toplantı: bildirim aktarıcısı kuruldu (relay.json)"
& git -C $root push
if ($LASTEXITCODE) { Dur 'Git gönderemedi. Aktarıcı kuruldu; Claude relay.json dosyasını gönderebilir.' }

Write-Host ''
Write-Host 'BİTTİ ✓  Birkaç dakika içinde site güncellenir.' -ForegroundColor Green
Write-Host 'Her cihazda: Toplantı → Ayarlar → Bildirimler → "Toplantı kapalıyken de" açık olsun (açıksa kendiliğinden yeni aktarıcıya geçer).'
