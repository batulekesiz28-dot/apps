# Toplanti.exe'yi gerçek Windows'ta kullanıcı gibi dener (.github/workflows/toplanti-exe.yml). Elle: pwsh dene.ps1 -Durum normal
param([string]$Durum = 'normal')
$ErrorActionPreference = 'Stop'
$root = Resolve-Path "$PSScriptRoot/../../.."
$log = "$env:LOCALAPPDATA\Toplanti\toplanti.log"
$inst = "$env:LOCALAPPDATA\Programs\Toplanti\Toplanti.exe"
$script:bad = 0
function Ok($name, $cond) { if ($cond) { "GECTI  $name" } else { "KALDI  $name"; $script:bad++ } }
function WaitLog($text, $sec) { for ($i = 0; $i -lt $sec * 2; $i++) { if ((Test-Path $log) -and (Select-String -Path $log -SimpleMatch $text -Quiet -Encoding utf8)) { return $true }; Start-Sleep -Milliseconds 500 }; $false }
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
Add-Type @'
using System;using System.Runtime.InteropServices;
public static class U{[DllImport("user32.dll",CharSet=CharSet.Unicode)]public static extern IntPtr FindWindowW(string c,string t);
[DllImport("user32.dll")]public static extern bool IsWindowVisible(IntPtr h);
[DllImport("user32.dll")]public static extern bool PostMessageW(IntPtr h,uint m,IntPtr w,IntPtr l);}
'@
function Win { [U]::FindWindowW('webview', "Toplant$([char]0x131)") }
# Shot: ekranın küçük hâli günlüğe base64 olarak yazılır (dışarıdan bakılabilsin); renk sayısı döner (boş pencere → çok az)
function Shot($name) {
  $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
  $f = New-Object System.Drawing.Bitmap $b.Width, $b.Height
  $g = [System.Drawing.Graphics]::FromImage($f); $g.CopyFromScreen(0, 0, 0, 0, $f.Size)
  $s = New-Object System.Drawing.Bitmap $f, 720, ([int](720 * $b.Height / $b.Width))
  $m = New-Object IO.MemoryStream; $s.Save($m, [System.Drawing.Imaging.ImageFormat]::Jpeg)
  $t = [Convert]::ToBase64String($m.ToArray())
  "RESIM-BAS $name"; for ($i = 0; $i -lt $t.Length; $i += 1000) { $t.Substring($i, [Math]::Min(1000, $t.Length - $i)) }; "RESIM-SON $name"
}
if ($Durum -eq 'webview2-yok') {
  $s = Get-ChildItem "${env:ProgramFiles(x86)}\Microsoft\EdgeWebView\Application\*\Installer\setup.exe" -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($s) { Start-Process $s.FullName -ArgumentList '--uninstall --msedgewebview --system-level --force-uninstall' -Wait }
  $left = Get-ChildItem "${env:ProgramFiles(x86)}\Microsoft\EdgeWebView\Application\*\msedgewebview2.exe" -ErrorAction SilentlyContinue
  "WebView2 kaldirildi mi: $(-not $left)"
}
$dl = "$env:TEMP\indirilenler"; New-Item -ItemType Directory -Force $dl | Out-Null
Copy-Item "$root/download/Toplanti.exe" "$dl\Toplanti.exe"
# Windows Defender dosyaya ne diyor? (guncel tanimlarla) 0 = temiz, 2 = tehdit
if ($Durum -eq 'normal') {
  $mp = "$env:ProgramFiles\Windows Defender\MpCmdRun.exe"
  & $mp -SignatureUpdate | Select-Object -Last 2
  $t = (& $mp -Scan -ScanType 3 -File "$dl\Toplanti.exe" -DisableRemediation) -join ' | '; $k = $LASTEXITCODE
  "DEFENDER kod=$k $t"
  (Get-MpComputerStatus | Select-Object AMServiceEnabled, AntivirusSignatureVersion, AntivirusSignatureLastUpdated | Out-String).Trim()
  Ok 'Defender temiz buldu' ($k -eq 0 -and $t -match 'found no threats')
}
Start-Process "$dl\Toplanti.exe"
$loaded = WaitLog 'sayfa' ($Durum -eq 'normal' ? 60 : 240)
Start-Sleep 9
Shot 'acilis'
Ok 'kuruldu' (Test-Path $inst)
Ok 'sayfa kendi penceresinde acildi' (WaitLog ('sayfa a' + [char]0xE7) 1)
Ok 'baslat menusu' (Test-Path "$([Environment]::GetFolderPath('Programs'))\Toplant$([char]0x131).lnk")
Ok 'masaustu simgesi' (Test-Path "$([Environment]::GetFolderPath('Desktop'))\Toplant$([char]0x131).lnk")
Ok 'kaldirma kaydi' (Test-Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Toplanti')
Ok 'pencere gorunur' ([U]::IsWindowVisible((Win)))
Ok 'tarayici acilmadi' (-not (Get-Process chrome, msedge -ErrorAction SilentlyContinue | Where-Object MainWindowTitle))
# kapat → tepside kalir, ikinci acilista geri gelir
[void][U]::PostMessageW((Win), 0x10, 0, 0); Start-Sleep 2
Ok 'kapatinca tepside' ((Get-Process Toplanti -ErrorAction SilentlyContinue) -and -not [U]::IsWindowVisible((Win)))
Start-Process $inst; Start-Sleep 3
Ok 'ikinci acilista ayni pencere' ([U]::IsWindowVisible((Win)) -and @(Get-Process Toplanti).Count -eq 1)
[void][U]::PostMessageW((Win), 0x111, 9, 0); Start-Sleep 4
Ok 'cikis' (-not (Get-Process Toplanti -ErrorAction SilentlyContinue))
if ($Durum -eq 'normal') {
  # internetsiz: acilmayan adres → kendi ekranimiz (Edge'in hata sayfasi degil)
  Start-Process $inst -ArgumentList '--dev', '--site=http://127.0.0.1:9/', 'http://127.0.0.1:9/apps/toplanti/'
  $off = WaitLog 'durum' 40; Start-Sleep 3; Shot 'internetsiz'; Ok 'internetsiz ekrani' $off
  [void][U]::PostMessageW((Win), 0x111, 9, 0); Start-Sleep 4
}
'--- gunluk'; Get-Content $log -Encoding utf8
Start-Process $inst -ArgumentList '--uninstall', '--quiet' -Wait; Start-Sleep 5
Ok 'kaldirinca exe yok' (-not (Test-Path $inst))
Ok 'kaldirinca veri yok' (-not (Test-Path "$env:LOCALAPPDATA\Toplanti"))
Ok 'kaldirinca simge yok' (-not (Test-Path "$([Environment]::GetFolderPath('Desktop'))\Toplant$([char]0x131).lnk"))
"SONUC: $script:bad sorun"; exit $script:bad
