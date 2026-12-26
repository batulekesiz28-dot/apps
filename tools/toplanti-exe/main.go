// Toplantı.exe — Toplantı'nın kendi penceresi olan Windows uygulaması (tarayıcı kısayolu DEĞİL).
// WebView2 (Windows 10/11'de hazır gelen Microsoft bileşeni) ile siteyi CANLI açar → güncellemeler kendiliğinden gelir.
// Tarayıcının yapamadıklarını kendisi yapar: oynadığın oyunu kendiliğinden bulur (Discord gibi), izin verdiğin kişiye
// uzaktan kontrol verir, Toplantı dışında da ekranın üstüne çizer (Ctrl+Alt+D). Kapatınca tepside kalır → aramalar gelir.
// Çift tıklayınca kurulur (setup.go: Başlat menüsü, masaüstü, kaldırma kaydı), kendini günceller (update.go).
// WebView2 yoksa kendi penceresinde kurar (splash.go); tarayıcıya hiç düşmez, sorun olursa nedenini söyler + günlüğe yazar.
// Kaynak: tools/toplanti-exe, derleme: build.sh → download/Toplanti.exe
package main

import (
	"encoding/json"
	"log"
	"os"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"time"
	"unsafe"

	"golang.org/x/sys/windows"
	"golang.org/x/sys/windows/registry"

	webview2 "toplanti-exe/wv2"
	"toplanti-exe/wv2/pkg/edge"
	"toplanti-exe/wv2/webviewloader"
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

var (
	pGetClientRect     = user32.NewProc("GetClientRect")
	pAttachThreadInput = user32.NewProc("AttachThreadInput")
	pBringWindowToTop  = user32.NewProc("BringWindowToTop")
)

func pGetClientRectU(h uintptr, r *rect) { pGetClientRect.Call(h, uintptr(unsafe.Pointer(r))) }

func u16s(s string) []uint16 { return windows.StringToUTF16(s) }

func main() {
	url := appURL
	hidden, quiet, removing := false, false, false
	news := ""
	var pass []string // kurulu kopyaya aktarılacaklar
	for _, a := range os.Args[1:] {
		switch {
		case a == "--uninstall":
			removing = true
		case a == "--quiet":
			quiet = true
		case a == "--kuruldu":
			news = "Toplantı kuruldu"
		case a == "--yenilendi":
			news = "Toplantı yeni sürüme geçti"
		case strings.HasPrefix(a, "--after="): // kendini yeniden açtı: öncekinin kapanmasını bekle
			if pid, err := strconv.Atoi(a[8:]); err == nil {
				waitPid(uint32(pid), 10*time.Second)
			}
		case devMode && strings.HasPrefix(a, "--site="):
			siteBase = a[7:]
		case a == "--tray":
			hidden = true
			pass = append(pass, a)
		case a == "--dev":
			devMode = true
		case strings.HasPrefix(a, siteRoot):
			url = a
			pass = append(pass, a)
		case devMode && strings.HasPrefix(a, "http://"):
			url = a
		}
	}

	if removing {
		uninstall(quiet)
		return
	}
	openLog()
	if !devMode && !samePath(exePath(), installPath()) && setup(pass) {
		return
	}

	// tek kopya: ikinci kez açılınca var olan pencere öne gelir
	_, _, merr := pCreateMutexW.Call(0, 0, uintptr(unsafe.Pointer(u16(`Local\ToplantiApp`))))
	if merr == windows.ERROR_ALREADY_EXISTS {
		if h := findRunning(); h != 0 {
			pShowWindow.Call(h, swShow)
			if ic, _, _ := pIsIconic.Call(h); ic != 0 {
				pShowWindow.Call(h, swRestore)
			}
			pSetForegroundWindow.Call(h)
			pPostMessageW.Call(h, wmFresh, 0, 0) // açık kopya sayfayı tazelesin (eski kod kalmasın)
		}
		return
	}

	sweepOld()
	badgeInit()
	loadSplashIcon()
	if err := webviewloader.UseDisk(filepath.Join(dataDir(), "bin")); err != nil {
		log.Print("yükleyici diskten açılamadı, bellekten denenecek: ", err)
	}
	if v, err := webviewloader.GetInstalledVersion(); err != nil || v == "" {
		log.Printf("WebView2 sürümü bulunamadı (%v)", err)
	} else {
		log.Print("WebView2 ", v)
	}
	// gelen arama sesi: sayfaya hiç tıklanmamışken de çalsın (tepsiden açılış)
	const wvArgs = "WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS"
	_ = os.Setenv(wvArgs, strings.TrimSpace(os.Getenv(wvArgs)+" --autoplay-policy=no-user-gesture-required"))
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
	wantURL = url
	w := webview2.NewWithOptions(webview2.WebViewOptions{
		Debug:         devMode,
		AutoFocus:     true,
		DataPath:      dataDir(),
		WindowOptions: webview2.WindowOptions{Title: title, Width: ww, Height: wh, Center: true},
		Hook:          hook,
		Placed: func(h uintptr) bool {
			themeTitleBar(h)
			frameSet(h, frameSaved())
			splashSay(h, "Açılıyor…", true)
			return restorePlace(h, !hidden) || hidden
		},
		Retry: webviewRetry,
	})
	if w == nil {
		log.Print("açılamadı, çıkılıyor")
		return
	}
	log.Print("pencere hazır")
	mainW = w
	mainHwnd = uintptr(w.Window())
	splashDone(mainHwnd)
	if frameOn {
		frameWait(mainHwnd)
	}
	setIcon()

	c := w.Browser()
	if st, err := c.GetSettings(); err == nil {
		_ = st.PutAreDefaultContextMenusEnabled(true) // yazı alanlarında sağ tık → Yapıştır
		_ = st.PutIsStatusBarEnabled(false)           // altta tarayıcı gibi adres çıkmasın
		_ = st.PutIsBuiltInErrorPageEnabled(false)    // Edge'in hata sayfası yerine kendi ekranımız (navDone)
	}
	c.Background(bgR, bgG, bgB)
	c.NavigationCompletedCallback = func(_ *edge.ICoreWebView2, a *edge.ICoreWebView2NavigationCompletedEventArgs) { navDone(a.Success()) }
	c.ProcessFailedCallback = func(kind int) {
		log.Print("WebView2 süreci durdu: ", kind)
		switch kind {
		case 0: // tarayıcı süreci öldü → pencere boş kalırdı
			w.Dispatch(func() { restart() })
		case 1: // sayfa süreci öldü
			w.Dispatch(c.Reload)
		}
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

	w.Navigate(url)
	if hidden {
		pShowWindow.Call(mainHwnd, swHide)
		pageVis(false)
	}
	if news != "" {
		body := "Başlat menüsünden ya da masaüstündeki simgeden açarsın. İndirdiğin dosyayı silebilirsin."
		if news != "Toplantı kuruldu" {
			body = "Sürüm " + appVer
		}
		balloon(news, body, false)
	}
	if !devMode || siteBase != siteRoot {
		go func() { runtime.LockOSThread(); updateLoop() }()
	}
	w.Run()
	trayRemove()
	rc.stop()
}

// ── pencere iletileri: kapatınca tepsiye, tepsi, kısayol ──
func hook(h, msg, wp, lp uintptr) (uintptr, bool) {
	if msg >= 0xC000 { // kayıtlı iletiler
		switch msg {
		case msgTaskbar:
			if mainW != nil {
				trayAdd()
			}
		case msgTaskBtn:
			if badgeN > 0 {
				badgeApply()
			}
		}
		return 0, false
	}
	if r, done := frameHook(h, msg, wp, lp); done {
		return r, true
	}
	switch msg {
	case wmPaint:
		splashPaint(h)
		return 0, true
	case wmEraseBkgnd:
		return 1, true
	case wmTimer:
		if wp == splashTimer {
			pInvalidateRect.Call(h, 0, 0)
			return 0, true
		}
	case 0x0232: // WM_EXITSIZEMOVE
		savePlace(h)
		if mainW != nil {
			mainW.Dispatch(func() {}) // taşırken Windows kendi döngüsünde: bekleyen işler şimdi yürüsün
		}
	case wmSettingChange: // Windows teması değişti
		if lp != 0 && windows.UTF16PtrToString(*(**uint16)(unsafe.Pointer(&lp))) == "ImmersiveColorSet" {
			themeTitleBar(h)
		}
	case wmClose:
		if quitting || mainW == nil { // daha açılmadan kapatıldı → tamamen çık
			return 0, false
		}
		savePlace(h)
		pShowWindow.Call(h, swHide)
		pageVis(false)
		if !tipShown {
			tipShown = true
			balloon("Toplantı arka planda açık", "Aramalar ve mesajlar gelmeye devam eder. Tamamen kapatmak için tepsideki simgeye sağ tıkla → Çıkış.", false)
		}
		return 0, true
	case wmHotkey:
		if wp == hizHot {
			hizToggle()
			return 0, true
		}
		inkShow(!ink.on)
		return 0, true
	case wmSize: // simge durumu → sayfa gizli sayılır; geri gelince görünür
		switch wp {
		case 1:
			pageVis(false)
		case 0, 2:
			pageVis(true)
		}
		if mainW != nil && wp != 1 {
			emit(map[string]any{"t": "win", "on": frameOn, "max": wp == 2})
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
			if v, _, _ := pIsWindowVisible.Call(h); v != 0 {
				savePlace(h)
			}
			pDestroyWindow.Call(h)
		case 5:
			if mainW != nil {
				mainW.Browser().Reload()
			}
		case 6:
			restart()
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
	toFront(mainHwnd)
	if badgeN > 0 {
		badgeApply()
	}
	pageVis(true)
}

// toFront: Windows başka program öndeyken öne geçmeyi bazen reddeder (bildirimden, adadan) → öndeki programın girişine bağlanıp yeniden dene
func toFront(h uintptr) {
	pSetForegroundWindow.Call(h)
	fg, _, _ := pGetForegroundWindow.Call()
	if fg == h || fg == 0 {
		return
	}
	ft, _, _ := pGetWindowThreadProcessId.Call(fg, 0)
	me := uintptr(windows.GetCurrentThreadId())
	if ft == 0 || ft == me {
		return
	}
	if r, _, _ := pAttachThreadInput.Call(me, ft, 1); r != 0 {
		pBringWindowToTop.Call(h)
		pSetForegroundWindow.Call(h)
		pAttachThreadInput.Call(me, ft, 0)
	}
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

// pageNotify: sayfanın bildirimi (mesaj/arama). Pencere öndeyse sayfa zaten kendi sesini çalar → bildirim gösterilmez.
// Önce fotoğraflı Windows bildirimi (toast.go); olmazsa tepsi balonu.
func pageNotify(m inMsg) {
	if front, _ := mainFront(); front {
		return
	}
	// arama sürerken sayfa bildirimi birkaç saniyede bir yineler → aynı arama için tek Windows bildirimi, pencere yanıp söner
	key := m.Title + "\n" + m.Body
	if m.Call && key == lastCall && time.Since(lastCallAt) < 40*time.Second {
		lastCallAt = time.Now()
	} else {
		if m.Call {
			lastCall, lastCallAt = key, time.Now()
		}
		if !toastShow(m) {
			lastURL = ""
			if originOK(m.URL) {
				lastURL = m.URL
			}
			balloon(m.Title, m.Body, m.Call)
		}
	}
	if m.Call {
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
	add(5, "Sayfayı yenile", 0)
	var chk uintptr
	if autostartOn() {
		chk = 0x8 // MF_CHECKED
	}
	add(3, "Windows açılınca başlat", chk)
	if !shortcutExists() {
		add(4, "Masaüstüne simge ekle", 0)
	}
	add(0, "", 0x800) // ayırıcı
	if updReady != "" {
		add(6, "Yeni sürüme geç (yeniden açılır)", 0)
	}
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
