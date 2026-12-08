// Toplantı.exe — Toplantı'nın kendi penceresi olan Windows uygulaması (tarayıcı kısayolu DEĞİL).
// WebView2 (Windows 10/11'de hazır gelen Microsoft bileşeni) ile siteyi CANLI açar → güncellemeler kendiliğinden gelir.
// Tarayıcının yapamadıklarını kendisi yapar: oynadığın oyunu kendiliğinden bulur (Discord gibi), izin verdiğin kişiye
// uzaktan kontrol verir, Toplantı dışında da ekranın üstüne çizer (Ctrl+Alt+D). Kapatınca tepside kalır → aramalar gelir.
// WebView2 yoksa (çok eski Windows) eski yol: Chrome/Edge'de uygulama penceresi.
// Kaynak: tools/toplanti-exe, derleme: build.sh → download/Toplanti.exe
package main

import (
	"encoding/json"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"time"
	"unsafe"

	"golang.org/x/sys/windows"
	"golang.org/x/sys/windows/registry"

	webview2 "toplanti-exe/wv2"
	"toplanti-exe/wv2/pkg/edge"
)

const siteRoot = "https://batulekesiz28-dot.github.io/apps/"
const appURL = siteRoot + "apps/toplanti/"
const title = "Toplantı"

var devMode bool

func init() { runtime.LockOSThread() }

var (
	mainW      webview2.WebView
	mainHwnd   uintptr
	quitting   bool
	trayIcon   uintptr
	lastURL    string
	tipShown   bool
	lastCall   string
	lastCallAt time.Time
)

func newProc(f func(h, msg, wp, lp uintptr) uintptr) uintptr { return windows.NewCallback(f) }

var pGetClientRect = user32.NewProc("GetClientRect")

func pGetClientRectU(h uintptr, r *rect) { pGetClientRect.Call(h, uintptr(unsafe.Pointer(r))) }

func u16s(s string) []uint16 { return windows.StringToUTF16(s) }

func main() {
	url := appURL
	hidden := false
	for _, a := range os.Args[1:] {
		switch {
		case a == "--tray":
			hidden = true
		case a == "--dev":
			devMode = true
		case strings.HasPrefix(a, siteRoot):
			url = a
		case devMode && strings.HasPrefix(a, "http://"):
			url = a
		}
	}

	// tek kopya: ikinci kez açılınca var olan pencere öne gelir
	_, _, merr := pCreateMutexW.Call(0, 0, uintptr(unsafe.Pointer(u16(`Local\ToplantiApp`))))
	if merr == windows.ERROR_ALREADY_EXISTS {
		if h, _, _ := pFindWindowW.Call(uintptr(unsafe.Pointer(u16("webview"))), uintptr(unsafe.Pointer(u16(title)))); h != 0 {
			pShowWindow.Call(h, swShow)
			if ic, _, _ := pIsIconic.Call(h); ic != 0 {
				pShowWindow.Call(h, swRestore)
			}
			pSetForegroundWindow.Call(h)
			pPostMessageW.Call(h, wmFresh, 0, 0) // açık kopya sayfayı tazelesin (eski kod kalmasın)
		}
		return
	}

	updateInstalled() // yeni indirilen sürüm, masaüstü simgesinin açtığı kopyayı günceller
	dpi := systemDPI()
	sw, _, _ := pGetSystemMetrics.Call(16) // SM_CXFULLSCREEN
	sh, _, _ := pGetSystemMetrics.Call(17)
	ww, wh := uint(1280*dpi/96), uint(820*dpi/96)
	if ww > uint(sw)*92/100 {
		ww = uint(sw) * 92 / 100
	}
	if wh > uint(sh)*92/100 {
		wh = uint(sh) * 92 / 100
	}
	data := filepath.Join(os.Getenv("LOCALAPPDATA"), "Toplanti")
	mk := func() webview2.WebView {
		return webview2.NewWithOptions(webview2.WebViewOptions{
			Debug:         devMode,
			AutoFocus:     true,
			DataPath:      data,
			WindowOptions: webview2.WindowOptions{Title: title, Width: ww, Height: wh, Center: true},
		})
	}
	w := mk()
	if w == nil && installWebView2() { // Windows 10'da WebView2 yoksa kur, yeniden dene
		w = mk()
	}
	if w == nil {
		fallback(url)
		return
	}
	mainW = w
	mainHwnd = uintptr(w.Window())
	setIcon()
	themeTitleBar(mainHwnd) // Windows 10/11 koyu tema → koyu başlık çubuğu

	c := w.Browser()
	if st, err := c.GetSettings(); err == nil {
		_ = st.PutAreDefaultContextMenusEnabled(true) // yazı alanlarında sağ tık → Yapıştır
	}
	for _, k := range []edge.CoreWebView2PermissionKind{edge.CoreWebView2PermissionKindMicrophone, edge.CoreWebView2PermissionKindCamera,
		edge.CoreWebView2PermissionKindNotifications, edge.CoreWebView2PermissionKindClipboardRead} {
		c.SetPermission(k, edge.CoreWebView2PermissionStateAllow)
	}
	// target=_blank / window.open: Google girişi uygulamada kalır (window.opener gerekir), diğer siteler varsayılan tarayıcıda
	c.NewWindowCallback = func(u string) bool {
		low := strings.ToLower(u)
		if low == "" || strings.HasPrefix(low, "about:") || strings.HasPrefix(low, "blob:") || strings.HasPrefix(low, "data:") ||
			strings.HasPrefix(low, "https://accounts.google.com/") || strings.HasPrefix(low, "https://apis.google.com/") ||
			strings.Contains(low, "/__/auth/") {
			return false
		}
		if strings.HasPrefix(low, "https://") || strings.HasPrefix(low, "http://") || strings.HasPrefix(low, "mailto:") {
			shellOpen(u)
			return true
		}
		return false
	}

	emitFn = func(m map[string]any) {
		b, _ := json.Marshal(m)
		w.Dispatch(func() { w.Eval("window.__tpNativeEv&&window.__tpNativeEv(" + string(b) + ")") })
	}
	ink.emit = emitFn
	_ = w.Bind("tpNative", func(s string) []map[string]any { return handle(w.Source(), s) })
	w.Init(`window.__tpNativeVer="` + appVer + `";`)

	registerHotkey()
	trayAdd()
	w.SetHook(hook)

	w.Navigate(url)
	if hidden {
		pShowWindow.Call(mainHwnd, swHide)
		pageVis(false)
	} else {
		go func() { time.Sleep(1800 * time.Millisecond); w.Dispatch(askShortcut) }()
	}
	w.Run()
	trayRemove()
	rc.stop()
}

// ── pencere iletileri: kapatınca tepsiye, tepsi, kısayol ──
func hook(h, msg, wp, lp uintptr) (uintptr, bool) {
	switch msg {
	case wmSettingChange: // Windows teması değişti
		if lp != 0 && windows.UTF16PtrToString(*(**uint16)(unsafe.Pointer(&lp))) == "ImmersiveColorSet" {
			themeTitleBar(h)
		}
	case wmClose:
		if quitting {
			return 0, false
		}
		pShowWindow.Call(h, swHide)
		pageVis(false)
		if !tipShown {
			tipShown = true
			balloon("Toplantı arka planda açık", "Aramalar ve mesajlar gelmeye devam eder. Tamamen kapatmak için tepsideki simgeye sağ tıkla → Çıkış.", false)
		}
		return 0, true
	case wmHotkey:
		inkShow(!ink.on)
		return 0, true
	case wmSize: // simge durumu → sayfa gizli sayılır; geri gelince görünür
		switch wp {
		case 1:
			pageVis(false)
		case 0, 2:
			pageVis(true)
		}
		return 0, false
	case wmFresh:
		showMain()
		freshen()
		return 0, true
	case wmTray:
		switch lp & 0xFFFF {
		case wmLButtonUp, 0x0203, 0x0400: // tek / çift tık / NIN_SELECT
			showMain()
		case wmRButtonUp, 0x007B: // sağ tık / WM_CONTEXTMENU
			trayMenu()
		case ninBalloonClick:
			showMain()
			if lastURL != "" {
				b, _ := json.Marshal(lastURL)
				mainW.Eval("window.__tpNativeGo&&window.__tpNativeGo(" + string(b) + ")")
			}
		}
		return 0, true
	case wmCommand:
		switch wp & 0xFFFF {
		case 1:
			showMain()
		case 2:
			inkShow(!ink.on)
		case 3:
			setAutostart(!autostartOn())
		case 4:
			shortcutNow()
		case 9:
			quitting = true
			rc.stop()
			pDestroyWindow.Call(h)
		}
		return 0, true
	}
	return 0, false
}

func showMain() {
	if mainHwnd == 0 {
		return
	}
	pShowWindow.Call(mainHwnd, swShow)
	if ic, _, _ := pIsIconic.Call(mainHwnd); ic != 0 {
		pShowWindow.Call(mainHwnd, swRestore)
	}
	pSetForegroundWindow.Call(mainHwnd)
	pageVis(true)
}

// pageVis: pencere tepsiye gizlenince / simge durumuna küçülünce WebView2'ye de söyler.
// Söylenmezse sayfa kendini hep "görünür" sanır: document.hidden hiç true olmaz → Toplantı'nın
// "arkadayken yeni sürüme geç" denetimi (news.js check) hiç çalışmaz, tepside günlerce açık kalan
// uygulama ESKİ kodla çalışmaya devam eder (ada düzeltmesi gibi güncellemeler hiç gelmez).
var hiddenAt time.Time

func pageVis(on bool) {
	if mainW == nil {
		return
	}
	c := mainW.Browser()
	if c == nil {
		return
	}
	if on {
		_ = c.Show()
		if !hiddenAt.IsZero() && time.Since(hiddenAt) > 10*time.Minute {
			freshen() // uzun süre gizli kaldı: yeni sürüm geldiyse eski ekranı gösterme
		}
		hiddenAt = time.Time{}
	} else {
		if hiddenAt.IsZero() {
			hiddenAt = time.Now()
		}
		_ = c.Hide()
	}
}

// freshen: sayfa boştaysa (görüşme/kayıt/yazılmış metin yoksa) yeni sürüm var mı bakar, varsa yeniler.
func freshen() {
	if mainW == nil {
		return
	}
	mainW.Eval(`(async()=>{try{if(typeof News==='undefined'||!News.remote)return;const busy=typeof C!=='undefined'&&(C.in||C.isl)||typeof Rec!=='undefined'&&Rec.on;if(busy)return;const v=await News.remote();if(v&&v!==News.v)location.reload()}catch(e){}})()`)
}

var hkText = "Ctrl+Alt+D"

func registerHotkey() {
	if r, _, _ := pRegisterHotKey.Call(mainHwnd, 1, 0x0002|0x0001|0x4000, 'D'); r != 0 { // CTRL|ALT|NOREPEAT
		hkText = "Ctrl+Alt+D"
	} else if r, _, _ := pRegisterHotKey.Call(mainHwnd, 1, 0x0001|0x0004|0x4000, 'D'); r != 0 { // ALT|SHIFT
		hkText = "Alt+Shift+D"
	} else {
		hkText = ""
	}
	ink.hk = hkText
}

// ── simge ──
func exePath() string { p, _ := os.Executable(); return p }

var iconBig, iconSmall uintptr

func setIcon() {
	pExtractIconExW.Call(uintptr(unsafe.Pointer(u16(exePath()))), 0, uintptr(unsafe.Pointer(&iconBig)), uintptr(unsafe.Pointer(&iconSmall)), 1)
	if iconBig != 0 {
		pSendMessageW.Call(mainHwnd, 0x0080, 1, iconBig) // WM_SETICON ICON_BIG
	}
	if iconSmall != 0 {
		pSendMessageW.Call(mainHwnd, 0x0080, 0, iconSmall)
	}
	trayIcon = iconSmall
	if trayIcon == 0 {
		trayIcon = iconBig
	}
}

// ── tepsi ──
func nid() notifyIconData {
	n := notifyIconData{Size: uint32(unsafe.Sizeof(notifyIconData{})), Wnd: mainHwnd, ID: 1}
	return n
}

func copyU16(dst []uint16, s string) {
	t := windows.StringToUTF16(s)
	if len(t) > len(dst) {
		t = t[:len(dst)]
		t[len(t)-1] = 0
	}
	copy(dst, t)
}

func trayAdd() {
	n := nid()
	n.Flags = 0x1 | 0x2 | 0x4 // MESSAGE|ICON|TIP
	n.CallbackMsg = wmTray
	n.Icon = trayIcon
	copyU16(n.Tip[:], title)
	pShellNotifyIconW.Call(0, uintptr(unsafe.Pointer(&n))) // NIM_ADD
	n.Version = 4
	pShellNotifyIconW.Call(4, uintptr(unsafe.Pointer(&n))) // NIM_SETVERSION
}

func trayRemove() {
	n := nid()
	pShellNotifyIconW.Call(2, uintptr(unsafe.Pointer(&n))) // NIM_DELETE
}

func balloon(t, body string, loud bool) {
	n := nid()
	n.Flags = 0x10 // NIF_INFO
	copyU16(n.InfoTitle[:], t)
	if body == "" {
		body = " "
	}
	copyU16(n.Info[:], body)
	n.InfoFlags = 0x4 // NIIF_USER (uygulamanın simgesi)
	if !loud {
		n.InfoFlags |= 0x10 // NIIF_NOSOUND
	}
	n.BalloonIcon = iconBig
	pShellNotifyIconW.Call(1, uintptr(unsafe.Pointer(&n))) // NIM_MODIFY
}

// trayBalloon: sayfanın bildirimi (mesaj/arama). Pencere öndeyse sayfa zaten kendi sesini çalar → bildirim gösterilmez.
func trayBalloon(t, body, url string, call bool) {
	if fg, _, _ := pGetForegroundWindow.Call(); fg == mainHwnd {
		if v, _, _ := pIsWindowVisible.Call(mainHwnd); v != 0 {
			return
		}
	}
	if url != "" && originOK(url) {
		lastURL = url
	} else {
		lastURL = ""
	}
	// arama sürerken sayfa bildirimi birkaç saniyede bir yineler → aynı arama için tek Windows bildirimi, pencere yanıp söner
	key := t + "\n" + body
	if call && key == lastCall && time.Since(lastCallAt) < 40*time.Second {
		lastCallAt = time.Now()
	} else {
		if call {
			lastCall, lastCallAt = key, time.Now()
		}
		balloon(t, body, call)
	}
	if call {
		fi := flashInfo{Size: uint32(unsafe.Sizeof(flashInfo{})), Wnd: mainHwnd, Flags: 0x3 | 0xC, Count: 0} // ALL|TIMERNOFG
		pFlashWindowEx.Call(uintptr(unsafe.Pointer(&fi)))
	}
}

func trayMenu() {
	m, _, _ := pCreatePopupMenu.Call()
	add := func(id uintptr, s string, flags uintptr) {
		pAppendMenuW.Call(m, flags, id, uintptr(unsafe.Pointer(u16(s))))
	}
	add(1, "Toplantı'yı aç", 0)
	dr := "Ekrana çiz"
	if hkText != "" {
		dr += "\t" + hkText
	}
	add(2, dr, 0)
	var chk uintptr
	if autostartOn() {
		chk = 0x8 // MF_CHECKED
	}
	add(3, "Windows açılınca başlat", chk)
	if !shortcutExists() {
		add(4, "Masaüstüne simge ekle", 0)
	}
	add(0, "", 0x800) // ayırıcı
	add(9, "Çıkış", 0)
	p := cursorPos()
	pSetForegroundWindow.Call(mainHwnd)
	pTrackPopupMenu.Call(m, 0x0022, uintptr(p.X), uintptr(p.Y), 0, mainHwnd, 0) // TPM_RIGHTBUTTON|TPM_BOTTOMALIGN
	pPostMessageW.Call(mainHwnd, 0, 0, 0)
	pDestroyMenu.Call(m)
}

// ── Windows açılınca başlat (tepside, sessiz) ──
const runKey = `Software\Microsoft\Windows\CurrentVersion\Run`

func autostartOn() bool {
	k, err := registry.OpenKey(registry.CURRENT_USER, runKey, registry.QUERY_VALUE)
	if err != nil {
		return false
	}
	defer k.Close()
	v, _, err := k.GetStringValue("Toplanti")
	return err == nil && v != ""
}

func setAutostart(on bool) {
	k, _, err := registry.CreateKey(registry.CURRENT_USER, runKey, registry.SET_VALUE)
	if err != nil {
		return
	}
	defer k.Close()
	if on {
		_ = k.SetStringValue("Toplanti", `"`+appExe()+`" --tray`)
	} else {
		_ = k.DeleteValue("Toplanti")
	}
}

// ── WebView2 yoksa: tarayıcıda uygulama penceresi ──
func fallback(url string) {
	pf, pf86, local := os.Getenv("ProgramFiles"), os.Getenv("ProgramFiles(x86)"), os.Getenv("LOCALAPPDATA")
	var c []string
	for _, base := range []string{pf86, pf, local} {
		if base != "" {
			c = append(c, filepath.Join(base, "Microsoft", "Edge", "Application", "msedge.exe"))
		}
	}
	for _, base := range []string{pf, pf86, local} {
		if base != "" {
			c = append(c, filepath.Join(base, "Google", "Chrome", "Application", "chrome.exe"))
		}
	}
	for _, b := range c {
		if _, err := os.Stat(b); err == nil && exec.Command(b, "--app="+url).Start() == nil {
			return
		}
	}
	if exec.Command("rundll32", "url.dll,FileProtocolHandler", url).Start() == nil {
		return
	}
	msgBox("Toplantı açılamadı. Tarayıcında şu adresi aç:\n"+url, title, 0x40)
}
