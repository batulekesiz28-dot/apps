# Toplanti sunucusunu Cloudflare'e kurar - TEK SATIR, klasor bulmak yok. cmd ya da PowerShell'e yapistir:
#   powershell -ExecutionPolicy Bypass -c "irm https://raw.githubusercontent.com/batulekesiz28-dot/apps/main/tools/push-relay/kolay.ps1 | iex"
# Ne yapar: gerekirse Node.js kurar (winget), kur.ps1 + sunucu dosyalarini gecici klasore indirir, kur.ps1 -Kolay calistirir.
# Bu dosya BILEREK sadece ASCII (irm|iex eski PowerShell'de Turkce harfleri bozabilir).
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$ErrorActionPreference = 'Stop'
$b = 'https://raw.githubusercontent.com/batulekesiz28-dot/apps/main/tools/push-relay/'
$d = Join-Path $env:TEMP 'toplanti-kur'
New-Item -ItemType Directory -Force -Path $d | Out-Null
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host 'Node.js yok, kuruluyor (birkac dakika)...' -ForegroundColor Cyan
  try { winget install -e --id OpenJS.NodeJS.LTS --silent --accept-source-agreements --accept-package-agreements } catch {}
  $env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')
  if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host 'Node.js kurulamadi. https://nodejs.org adresinden LTS surumunu kur, sonra ayni satiri tekrar yapistir.' -ForegroundColor Red
    return
  }
}
Write-Host 'Dosyalar indiriliyor...' -ForegroundColor Cyan
$t = [DateTime]::Now.Ticks
foreach ($f in 'kur.ps1','worker.js','store.js','tasi.js','wrangler.toml','relay.json') {
  Invoke-WebRequest -UseBasicParsing -Uri ($b + $f + '?t=' + $t) -OutFile (Join-Path $d $f)
}
powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $d 'kur.ps1') -Kolay
