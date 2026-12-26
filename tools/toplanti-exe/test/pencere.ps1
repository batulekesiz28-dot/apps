# Tek parça pencere, yüzen ada, her yerden tuşlar ve fotoğraflı bildirim — gerçek Windows'ta, gerçek fareyle (.github/workflows/toplanti-exe.yml).
# Sayfa bu makineden verilir (8811), dış ağ kapalıdır: hiçbir hesap, hiçbir gerçek oda kullanılmaz.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$root = "$(Resolve-Path "$PSScriptRoot/../../..")"; $script:bad = 0
$log = "$env:LOCALAPPDATA\Toplanti\toplanti.log"
function Ok($n, $c, $x = '') { if ($c) { "GECTI  $n $x" } else { "KALDI  $n $x"; $script:bad++ } }
Add-Type -AssemblyName System.Windows.Forms, System.Drawing, UIAutomationClient, UIAutomationTypes
Add-Type @'
using System;using System.Text;using System.Threading;using System.Runtime.InteropServices;
public struct R{public int L,T,Rt,B;}public struct Pt{public int X,Y;}
public static class U{
[DllImport("user32.dll",CharSet=CharSet.Unicode)]public static extern IntPtr FindWindowW(string c,string t);
[DllImport("user32.dll")]public static extern bool IsWindowVisible(IntPtr h);[DllImport("user32.dll")]public static extern bool IsZoomed(IntPtr h);[DllImport("user32.dll")]public static extern bool IsIconic(IntPtr h);
[DllImport("user32.dll")]public static extern bool PostMessageW(IntPtr h,uint m,IntPtr w,IntPtr l);[DllImport("user32.dll")]public static extern bool ShowWindow(IntPtr h,int n);
[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out R r);[DllImport("user32.dll")]public static extern bool ClientToScreen(IntPtr h,ref Pt p);
[DllImport("user32.dll")]public static extern bool SetCursorPos(int x,int y);[DllImport("user32.dll")]public static extern void mouse_event(uint f,int x,int y,uint d,IntPtr e);
[DllImport("user32.dll")]public static extern void keybd_event(byte v,byte s,uint f,IntPtr e);[DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();
[DllImport("user32.dll")]public static extern bool SetForegroundWindow(IntPtr h);[DllImport("user32.dll")]public static extern bool SetWindowPos(IntPtr h,IntPtr a,int x,int y,int w,int t,uint f);
[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();
public static R Rc(IntPtr h){R r;GetWindowRect(h,out r);return r;}public static Pt Ust(IntPtr h){var p=new Pt();ClientToScreen(h,ref p);return p;}
public static void Tik(int x,int y){SetCursorPos(x,y);Thread.Sleep(250);mouse_event(2,0,0,0,IntPtr.Zero);Thread.Sleep(60);mouse_event(4,0,0,0,IntPtr.Zero);Thread.Sleep(150);}
public static void Cek(int x,int y,int a,int b){SetCursorPos(x,y);Thread.Sleep(250);mouse_event(2,0,0,0,IntPtr.Zero);Thread.Sleep(80);for(int i=1;i<=12;i++){SetCursorPos(x+(a-x)*i/12,y+(b-y)*i/12);Thread.Sleep(40);}Thread.Sleep(200);mouse_event(4,0,0,0,IntPtr.Zero);Thread.Sleep(300);}
public static void Bas(params byte[] k){foreach(var v in k){keybd_event(v,0,0,IntPtr.Zero);Thread.Sleep(30);}Thread.Sleep(80);}
public static void Birak(params byte[] k){Array.Reverse(k);foreach(var v in k){keybd_event(v,0,2,IntPtr.Zero);Thread.Sleep(30);}}}
'@
[void][U]::SetProcessDPIAware()
function Win { [U]::FindWindowW('webview', 'Toplantı') }
function JS($e) { $o = & node "$PSScriptRoot/sayfa.js" $e; if ($o -like 'HATA*') { "SAYFA: $o" | Out-Host; return $null }; $o | ConvertFrom-Json }
function Shot($name) {
  $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
  $f = New-Object System.Drawing.Bitmap $b.Width, $b.Height; $g = [System.Drawing.Graphics]::FromImage($f); $g.CopyFromScreen(0, 0, 0, 0, $f.Size)
  $m = New-Object IO.MemoryStream; $f.Save($m, [System.Drawing.Imaging.ImageFormat]::Jpeg); $t = [Convert]::ToBase64String($m.ToArray())
  "RESIM-BAS $name"; for ($i = 0; $i -lt $t.Length; $i += 2000) { $t.Substring($i, [Math]::Min(2000, $t.Length - $i)) }; "RESIM-SON $name"
}
function Nerede($sel) { JS "const r=document.querySelector('$sel').getBoundingClientRect();return{x:Math.round((r.x+r.width/2)*devicePixelRatio),y:Math.round((r.y+r.height/2)*devicePixelRatio)}" }
function TikS($sel) { $p = Nerede $sel; $o = [U]::Ust((Win)); [U]::Tik($o.X + $p.x, $o.Y + $p.y); Start-Sleep -Milliseconds 700 }
function Dugme($ad) { # ekrandaki bildirimin düğmesi (UI Automation); bizim pencere ve uçbirim atlanır
  $k = [System.Windows.Automation.AutomationElement]::RootElement; $c = New-Object System.Windows.Automation.PropertyCondition ([System.Windows.Automation.AutomationElement]::NameProperty), $ad
  for ($i = 0; $i -lt 6; $i++) { foreach ($w in $k.FindAll('Children', [System.Windows.Automation.Condition]::TrueCondition)) { try { if ($w.Current.ClassName -match '^(webview|Notepad|CASCADIA|Progman|Shell_TrayWnd|Toplanti)') { continue }; $e = $w.FindFirst('Descendants', $c); if ($e) { return $e } } catch {} }; Start-Sleep -Milliseconds 400 }
  "UIA pencereler: $(($k.FindAll('Children', [System.Windows.Automation.Condition]::TrueCondition) | ForEach-Object { try { $_.Current.ClassName + '/' + $_.Current.Name } catch {} }) -join ' ; ')" | Out-Host }

# bu makinede “rahatsız etme” açık: mesaj bildirimi ekrana çıkmaz, bildirim merkezine düşer → sağ alttaki zil
function Merkez { $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds; [U]::Tik($b.Width - 28, $b.Height - 24); Start-Sleep 3 }

$srv = Start-Process node -ArgumentList "`"$PSScriptRoot/sayfa.js`"", 'sunucu', "`"$root`"" -PassThru -WindowStyle Hidden
$dl = "$env:TEMP\indirilenler"; New-Item -ItemType Directory -Force $dl | Out-Null; Copy-Item "$root/download/Toplanti.exe" "$dl\Toplanti.exe"
Start-Process "$dl\Toplanti.exe" -ArgumentList '--dev', '--site=http://127.0.0.1:8811/', 'http://127.0.0.1:8811/apps/toplanti/'
for ($i = 0; $i -lt 40; $i++) { Start-Sleep 1; if ((Win) -ne [IntPtr]::Zero -and (JS 'return typeof Masa')) { break } }
Start-Sleep 5; $h = Win
"surum: $(JS 'return window.__tpNativeVer') · ekran: $([System.Windows.Forms.Screen]::PrimaryScreen.Bounds)"
Shot 'pencere'
# ── tek parça ──
Ok 'sayfa tek parca modunda' (JS "return document.documentElement.classList.contains('wcf')")
$r = [U]::Rc($h); $o = [U]::Ust($h); Ok 'icerik pencerenin en ustunden basliyor' ($o.Y -eq $r.T) "ust=$($r.T) icerik=$($o.Y)"
[void](JS "const o=window.__tpNativeEv;window.__tpNativeEv=m=>{_ev.push(m);o(m)};return 1")
TikS '.wcb [data-w=max]'; Start-Sleep 1; $o = [U]::Ust($h); Ok 'buyut' ([U]::IsZoomed($h) -and $o.Y -eq 0 -and (JS "return document.documentElement.classList.contains('wcm')")) "ust=$($o.Y)"; Shot 'buyuk'
$t = Nerede '.wcb [data-w=close]'; Ok 'buyukken kapat dugmesi ekranin icinde' ($t.y -ge 10 -and $t.y -le 24) "y=$($t.y)"
TikS '.wcb [data-w=max]'; Start-Sleep 1; Ok 'eski boyut' (-not [U]::IsZoomed($h))
[void][U]::SetWindowPos($h, 0, 60, 90, 880, 560, 0x14); Start-Sleep 1
$r = [U]::Rc($h); [U]::Cek($r.L + 330, $r.T + 14, $r.L + 370, $r.T + 54); $s = [U]::Rc($h); Ok 'ustten surukleme' ([Math]::Abs($s.L - $r.L - 40) -le 6 -and [Math]::Abs($s.T - $r.T - 40) -le 6) "$($r.L),$($r.T) -> $($s.L),$($s.T)"
[U]::Cek($s.L + 330, $s.T + 1, $s.L + 330, $s.T - 39); $q = [U]::Rc($h); Ok 'ust kenardan boyutlama' (($s.T - $q.T) -ge 30 -and $q.B -eq $s.B) "$($s.T) -> $($q.T), alt $($s.B) -> $($q.B)"
[U]::Cek($q.Rt - 1 - 6, $q.T + 300, $q.Rt - 47, $q.T + 300); $w = [U]::Rc($h); Ok 'sag kenardan boyutlama' (($q.Rt - $w.Rt) -ge 30) "$($q.Rt) -> $($w.Rt)"
$w = [U]::Rc($h); [U]::Tik($w.L + 330, $w.T + 14); [U]::Tik($w.L + 330, $w.T + 14); Start-Sleep 1; $z = [U]::IsZoomed($h)
if (-not $z) { [U]::SetCursorPos($w.L + 330, $w.T + 14) | Out-Null; 1..2 | ForEach-Object { [U]::mouse_event(2, 0, 0, 0, 0); [U]::mouse_event(4, 0, 0, 0, 0) }; Start-Sleep 1; $z = [U]::IsZoomed($h) }
Ok 'cift tik buyutur' $z; if ($z) { [void][U]::ShowWindow($h, 9); Start-Sleep 1 }
TikS '.wcb [data-w=min]'; Start-Sleep 1; Ok 'simge durumu' ([U]::IsIconic($h)); [void][U]::ShowWindow($h, 9); Start-Sleep 1; $r = [U]::Rc($h); $o = [U]::Ust($h); Ok 'geri gelince yine tek parca' ($o.Y -eq $r.T)
TikS '.wcb [data-w=close]'; Start-Sleep 1; Ok 'kapat tepsiye iner' ((Get-Process Toplanti -ErrorAction SilentlyContinue) -and -not [U]::IsWindowVisible($h))
Start-Process "$dl\Toplanti.exe" -ArgumentList '--dev', '--site=http://127.0.0.1:8811/', 'http://127.0.0.1:8811/apps/toplanti/'; Start-Sleep 3; Ok 'yeniden acilinca pencere gelir' ([U]::IsWindowVisible($h))
# ── görüşme + ada ──
[void](JS "window.subscribe=async()=>({close(){}});window.sig=async()=>{};location.hash='oda=ABCDEF'"); Start-Sleep 3
[void](JS "[...document.querySelectorAll('button')].find(b=>/Şimdi katıl/.test(b.textContent))?.click()"); Start-Sleep 4
Ok 'gorusme acildi' (JS 'return C.in'); Shot 'gorusme'
$ada = [U]::FindWindowW('ToplantiAda', [NullString]::Value); Ok 'pencere ondeyken ada yok' ($ada -eq [IntPtr]::Zero -or -not [U]::IsWindowVisible($ada))
$np = Start-Process notepad -PassThru; Start-Sleep 3; $nw = $np.MainWindowHandle; if ($nw -ne [IntPtr]::Zero) { [void][U]::SetWindowPos($nw, 0, 40, 40, 900, 600, 0x10); [void][U]::SetForegroundWindow($nw) }; Start-Sleep 2
"ondeki pencere degisti mi: $([U]::GetForegroundWindow() -ne $h)"
$ada = [U]::FindWindowW('ToplantiAda', [NullString]::Value); Ok 'baska programda ada gorunur' ($ada -ne [IntPtr]::Zero -and [U]::IsWindowVisible($ada)); $a = [U]::Rc($ada); "ada: $($a.L),$($a.T) $($a.Rt-$a.L)x$($a.B-$a.T)"; Shot 'ada'
$fg = [U]::GetForegroundWindow(); [void][U]::SetCursorPos(($a.L + $a.Rt) / 2, $a.T + 30); Start-Sleep 1; $g = [U]::Rc($ada); Ok 'uzerine gelince genisler' (($g.Rt - $g.L) -gt ($a.Rt - $a.L + 60)) "$($a.Rt-$a.L) -> $($g.Rt-$g.L)"; Shot 'ada-genis'
$m0 = JS 'return !!(L.micOn&&L.raw)'; $rc = JS "return 1"; [U]::Tik($g.Rt - 12 - 36 - 34 - 8 - 17, $g.T + 30); Start-Sleep 2; $m1 = JS 'return !!(L.micOn&&L.raw)'; Ok 'adadaki mikrofon' ($m0 -ne $m1) "$m0 -> $m1"
Ok 'ada odagi calmaz' ([U]::GetForegroundWindow() -eq $fg)
[void][U]::SetCursorPos(500, 500); Start-Sleep 2; $a = [U]::Rc($ada); [U]::Cek($a.L + 26, $a.T + 30, $a.L - 174, $a.T + 130); [void][U]::SetCursorPos(500, 600); Start-Sleep 2; $b = [U]::Rc($ada); Ok 'ada suruklenir' (($a.L - $b.L) -gt 120 -and ($b.T - $a.T) -gt 60) "$($a.L),$($a.T) -> $($b.L),$($b.T)"
# ── tuşlar ──
if ($nw -ne [IntPtr]::Zero) { [void][U]::SetForegroundWindow($nw) }; $m0 = JS 'return !!(L.micOn&&L.raw)'; [U]::Bas(17, 18, 77); [U]::Birak(17, 18, 77); Start-Sleep -Milliseconds 300; Shot 'isaret'; Start-Sleep 1; $m1 = JS 'return !!(L.micOn&&L.raw)'; Ok 'Ctrl+Alt+M baska programda' ($m0 -ne $m1) "$m0 -> $m1"
[void](JS "lss('toplanti:tus',{ptt:{vk:119,c:0,a:0,s:0,n:'F8'}});if(L.micOn&&L.raw)await micSet(false);return 1"); Start-Sleep 1
[U]::Bas(119); Start-Sleep 1; $m1 = JS 'return !!(L.micOn&&L.proc&&L.proc.enabled)'; [U]::Birak(119); Start-Sleep 1; $m2 = JS 'return !!(L.micOn&&L.proc&&L.proc.enabled)'; Ok 'bas-konus F8' ($m1 -and -not $m2) "$m1 / $m2"
# Ekrana at: oyundayken (başka pencere önde, Shift basılı) F9 klibi atar; Alt ile birlikte atmaz
$n = JS "const b=await new Promise(r=>{const c=document.createElement('canvas');c.width=c.height=80;c.toBlob(r)});await new Promise((o,n)=>{const q=indexedDB.open('toplanti-atis');q.onsuccess=()=>{const t=q.result.transaction('f','readwrite');t.objectStore('f').put({id:'t1',n:'Deneme',ty:'image/png',sz:b.size,at:1,b});t.oncomplete=o;t.onerror=n}});Atis._t.own.push({id:'t1',n:'Deneme',ty:'image/png',sz:b.size,at:1});lss('toplanti:atis',{keys:{t1:'f9'}});return Atis.oyun().length"; Start-Sleep 1
$at = 'return (Atis._t.cur?1:0)+Atis._t.q.length'
[U]::Bas(18, 120); [U]::Birak(18, 120); Start-Sleep 1; $k0 = JS $at; [U]::Bas(16, 120); [U]::Birak(16, 120); Start-Sleep -Milliseconds 500; Shot 'klip'; Start-Sleep 1; $k1 = JS $at; Ok 'oyundayken F9 klip atar' ("$n/$k0/$k1" -eq '1/0/1') "tus=$n alt=$k0 shift=$k1"; Start-Sleep 6
# ── her yerden hızlı mesaj: başka program öndeyken Ctrl+Shift+Boşluk → kutu; yaz, Enter → gider, önceki program geri gelir ──
$hj = JS "window._yz=[];Masa._hz.liste=()=>[['a','Ayşe Yılmaz'],['b','Ali Kaya'],['c','Zeynep']].map((x,i)=>({k:'dm:'+x[0],n:x[1],s:'',h:'',at:9-i,ph:'',c:hue(x[0]),i:initials(x[1])}));Masa._hz.yolla=(k,t)=>{window._yz.push([k,t]);return 'x'};lss('toplanti:tus',{...lsg('toplanti:tus',{}),hiz:{vk:32,c:1,a:0,s:1,n:'x'}});await new Promise(r=>setTimeout(r,9000));return _ev.filter(m=>m.t==='hiz')"
function Kutu { [U]::FindWindowW('ToplantiHizli', [NullString]::Value) }
$ku = Kutu; Ok 'hizli mesaj kutusu arkada hazir' ($ku -ne [IntPtr]::Zero -and -not [U]::IsWindowVisible($ku)) ($hj | ConvertTo-Json -Compress)
function KutuAc { [U]::Bas(17, 16, 32); [U]::Birak(17, 16, 32) }
if ($nw -ne [IntPtr]::Zero) { [void][U]::SetForegroundWindow($nw) }; Start-Sleep 1; $fg = [U]::GetForegroundWindow(); $sw = [Diagnostics.Stopwatch]::StartNew(); KutuAc
while ($sw.ElapsedMilliseconds -lt 6000 -and -not [U]::IsWindowVisible((Kutu))) { Start-Sleep -Milliseconds 20 }; $ms = $sw.ElapsedMilliseconds; Start-Sleep -Milliseconds 700
$ku = Kutu; $r = [U]::Rc($ku); Ok 'kutu acildi ve onde' ([U]::IsWindowVisible($ku) -and [U]::GetForegroundWindow() -eq $ku -and $fg -ne $ku) "$ms ms · $($r.L),$($r.T) $($r.Rt-$r.L)x$($r.B-$r.T)"; Shot 'hizli'
[U]::Bas(90); [U]::Birak(90); [U]::Bas(69); [U]::Birak(69); [U]::Bas(13); [U]::Birak(13); Start-Sleep -Milliseconds 400; Shot 'hizli-kisi'; [U]::Bas(83); [U]::Birak(83); [U]::Bas(65); [U]::Birak(65); [U]::Bas(13); [U]::Birak(13); Start-Sleep 2
$y = JS 'return window._yz'; Ok 'kutudan mesaj gitti' ("$($y | ConvertTo-Json -Compress)" -eq '["dm:c","sa"]' -or "$($y | ConvertTo-Json -Compress)" -eq '[["dm:c","sa"]]') ($y | ConvertTo-Json -Compress)
Ok 'kutu kapandi, onceki program geri geldi' (-not [U]::IsWindowVisible($ku) -and [U]::GetForegroundWindow() -eq $fg)
KutuAc; Start-Sleep 1; $a1 = [U]::IsWindowVisible($ku); [U]::Bas(27); [U]::Birak(27); Start-Sleep -Milliseconds 600; Ok 'Esc kapatir' ($a1 -and -not [U]::IsWindowVisible($ku) -and [U]::GetForegroundWindow() -eq $fg)
KutuAc; Start-Sleep 1; $a1 = [U]::IsWindowVisible($ku); KutuAc; Start-Sleep -Milliseconds 600; Ok 'ayni tus kapatir' ($a1 -and -not [U]::IsWindowVisible($ku))
KutuAc; Start-Sleep 1; $a1 = [U]::IsWindowVisible($ku); $sb = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds; [U]::Tik(300, $sb.Height - 140); Start-Sleep 1; Ok 'disari tiklayinca kapanir' ($a1 -and -not [U]::IsWindowVisible($ku))
[void](JS "lss('toplanti:tus',{...lsg('toplanti:tus',{}),hiz:null});return 1"); Start-Sleep 1; KutuAc; Start-Sleep 1; Ok 'tus kaldirilinca acilmaz' (-not [U]::IsWindowVisible($ku))
# adadan kapat
$b = [U]::Rc($ada); [void][U]::SetCursorPos(($b.L + $b.Rt) / 2, $b.T + 30); Start-Sleep 1; $g = [U]::Rc($ada); [U]::Tik($g.Rt - 12 - 36 - 17, $g.T + 30); Start-Sleep 2; Ok 'adadan kapat' (-not (JS 'return C.in')); Ok 'ada kayboldu' (-not [U]::IsWindowVisible($ada))
# ── bildirim ──
[void](JS "_ev.length=0;await Bil.show('Ayşe','Akşam geliyor musun?',{act:1,tag:'tp-dm=deneme',stack:true,face:['','Ayşe'],url:location.origin+location.pathname+'#dm=deneme'});return 1"); Start-Sleep 3; Shot 'bildirim'; Merkez; Shot 'merkez1'
$hist = powershell -NoProfile -Command "[void][Windows.UI.Notifications.ToastNotificationManager,Windows.UI.Notifications,ContentType=WindowsRuntime];@([Windows.UI.Notifications.ToastNotificationManager]::History.GetHistory('Toplanti.App')).Count"; Ok 'Windows bildirimi gosterildi' ("$hist".Trim() -eq '1') "adet=$hist"
# merkezdeki mavi düğme: rahatsız etmeyi kapat → bundan sonra bildirim ekrana çıkar
[U]::Tik(912, 33); Start-Sleep 1; [U]::Tik(996, 744); Start-Sleep 2
function Mesaj($t, $m) { [void](JS "_ev.length=0;await Bil.show('Ayşe','$m',{act:1,tag:'$t',stack:true,face:['','Ayşe'],url:location.origin+location.pathname+'#dm=deneme2'});return 1"); Start-Sleep 2 }
function Toast { JS "return _ev.filter(m=>m.t==='toast')" }
Mesaj 'tp-dm=deneme2' 'Yanıt dene'; Shot 'mesaj'
[U]::Tik(780, 628); Set-Clipboard 'Geliyorum ğüşı'; [U]::Bas(17, 86); [U]::Birak(17, 86); Start-Sleep 1; Shot 'yanit'; [U]::Tik(958, 628); Start-Sleep 2; $e = Toast; Ok 'bildirimden yanit' (@($e | Where-Object text -eq 'Geliyorum ğüşı').Count -eq 1) ($e | ConvertTo-Json -Compress)
Ok 'yanit pencereyi one getirmez' ([U]::GetForegroundWindow() -ne $h)
Mesaj 'tp-dm=deneme3' 'Okundu dene'; [U]::Tik(826, 675); Start-Sleep 2; $e = Toast; Ok 'Okundu dugmesi' (@($e | Where-Object e -eq 'read').Count -eq 1) ($e | ConvertTo-Json -Compress)
Mesaj 'tp-dm=deneme2' 'Açma dene'; [U]::Tik(870, 565); Start-Sleep 3; $e = Toast; Ok 'bildirime tiklayinca acilir' (@($e | Where-Object e -eq 'open').Count -eq 1 -and [U]::GetForegroundWindow() -eq $h) ($e | ConvertTo-Json -Compress); Shot 'acildi'; [U]::Tik(300, 55); Start-Sleep 1; Mesaj 'tp-dm=deneme2' 'Kaldır dene'
[void](JS "await Bil.closeTag('tp-dm=deneme2');return 1"); [void](JS "await tpNative(JSON.stringify({t:'notify',title:'Ayşe arıyor',body:'Sesli arama',url:location.href,call:true,tag:'tp-call',img:await Masa.face('','Ayşe')}));return 1"); Start-Sleep 3; Shot 'arama'; [void](JS '_ev.length=0;return 1'); $k = Dugme 'Cevapla'; if (-not $k) { $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds; [U]::Tik($b.Width - 113, $b.Height - 93); Start-Sleep 2; $e = JS "return _ev.filter(m=>m.t==='toast')"; Ok 'Cevapla dugmesi (fareyle)' (@($e | Where-Object e -eq 'yes').Count -eq 1) ($e | ConvertTo-Json -Compress) } elseif ($k) { $k.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern).Invoke(); Start-Sleep 2; $e = JS "return _ev.filter(m=>m.t==='toast')"; Ok 'Cevapla dugmesi' (@($e | Where-Object e -eq 'yes').Count -eq 1) ($e | ConvertTo-Json -Compress) }
[void](JS "await Bil.closeTag('tp-call');return 1"); Start-Sleep 1
$hist = powershell -NoProfile -Command "[void][Windows.UI.Notifications.ToastNotificationManager,Windows.UI.Notifications,ContentType=WindowsRuntime];@([Windows.UI.Notifications.ToastNotificationManager]::History.GetHistory('Toplanti.App')|Where-Object{`$_.Tag -match 'call|deneme2'}).Count"; Ok 'bildirim kalkti' ("$hist".Trim() -eq '0') "adet=$hist"
# ── güvenlik ağı: sayfa haber vermezse Windows şeridi geri gelir ──
[void](JS "setTimeout(()=>location.href='/apps/toplanti/bos',50)"); Start-Sleep 12; $r = [U]::Rc($h); $o = [U]::Ust($h); Ok 'sayfa yanit vermezse serit geri gelir' (($o.Y - $r.T) -ge 20) "fark=$($o.Y-$r.T)"; Shot 'serit'
[void][U]::PostMessageW($h, 0x111, 9, 0); Start-Sleep 3; Ok 'cikis' (-not (Get-Process Toplanti -ErrorAction SilentlyContinue))
'--- gunluk'; Get-Content $log -Encoding utf8 -ErrorAction SilentlyContinue | Select-Object -Last 60
Stop-Process -Id $srv.Id -ErrorAction SilentlyContinue; if ($np -and -not $np.HasExited) { Stop-Process -Id $np.Id -ErrorAction SilentlyContinue }
"SONUC: $script:bad sorun"; exit $script:bad
