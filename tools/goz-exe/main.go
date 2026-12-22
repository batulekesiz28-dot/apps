package main

// ClaudeGoz.exe — Claude Göz'ün Windows hâli. Görüntü işleme sayfada (apps/claude-goz) WebView2 içinde yapılır;
// bu uygulama ayarı tam ekran gösterir, bitince pencereyi gizler ve noktayı bütün pencerelerin üstüne çizer.
// Köprü: sayfa → gozNative(JSON) {t: hazir|tam|bitti|nokta|yok}; uygulama → __gozOlay({t: tik|kalibre|uyku}).
// GÜVENLİK: köprüyü sadece kendi adresimiz kullanabilir; kamera izni yalnız bu pencerede. Görüntü bilgisayardan çıkmaz.

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"time"
	"unsafe"

	"golang.org/x/sys/windows"

	webview2 "toplanti-exe/wv2"
	"toplanti-exe/wv2/pkg/edge"
)

const (
	appURL = "https://batulekesiz28-dot.github.io/apps/apps/claude-goz/"
	title  = "Claude Göz"
	wmTray = 0x8000 + 11
	wmOne  = 0x8000 + 12
)

var (
	mainW    webview2.WebView
	mainH    uintptr
	icB, icS uintptr
	dev      bool
	cikis    bool
	tamE     bool
	eskiSt   uintptr
	eskiR    rect
	ipucu    bool
)

func init() { runtime.LockOSThread() }

func main() {
	url := appURL
	for _, a := range os.Args[1:] {
		if a == "--deneme" { // yalnız nokta penceresi: 5 sn boyunca ekranda gezer
			deneme()
			return
		}
		if a == "--dev" {
			dev = true
		} else if dev && strings.HasPrefix(a, "http://localhost:") {
			url = a
		}
	}
	if _, _, e := pCreateMutexW.Call(0, 0, uintptr(unsafe.Pointer(u16(`Local\ClaudeGozApp`)))); e == windows.ERROR_ALREADY_EXISTS {
		if h, _, _ := pFindWindowW.Call(uintptr(unsafe.Pointer(u16("webview"))), uintptr(unsafe.Pointer(u16(title)))); h != 0 {
			pPostMessageW.Call(h, wmOne, 0, 0)
		}
		return
	}
	// pencere gizliyken de tam hız: Chromium'un arka plan kısıtlamaları kapalı
	os.Setenv("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS", "--disable-features=CalculateNativeWinOcclusion --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows")
	d := uint32(96)
	if pGetDpiForSystem.Find() == nil {
		if q, _, _ := pGetDpiForSystem.Call(); q != 0 {
			d = uint32(q)
		}
	}
	w := webview2.NewWithOptions(webview2.WebViewOptions{Debug: dev, AutoFocus: true, DataPath: filepath.Join(os.Getenv("LOCALAPPDATA"), "ClaudeGoz"),
		WindowOptions: webview2.WindowOptions{Title: title, Width: uint(1000 * d / 96), Height: uint(720 * d / 96), Center: true}})
	if w == nil {
		pMessageBoxW.Call(0, uintptr(unsafe.Pointer(u16("Microsoft Edge WebView2 bulunamadı. Tarayıcıda açılıyor; orada nokta sadece sayfanın içinde görünür."))), uintptr(unsafe.Pointer(u16(title))), 0x40)
		pShellExecuteW.Call(0, uintptr(unsafe.Pointer(u16("open"))), uintptr(unsafe.Pointer(u16(url))), 0, 0, 1)
		return
	}
	mainW, mainH = w, uintptr(w.Window())
	exe, _ := os.Executable()
	pExtractIconExW.Call(uintptr(unsafe.Pointer(u16(exe))), 0, uintptr(unsafe.Pointer(&icB)), uintptr(unsafe.Pointer(&icS)), 1)
	if icB != 0 {
		pSendMessageW.Call(mainH, 0x80, 1, icB)
		pSendMessageW.Call(mainH, 0x80, 0, icS)
	}
	w.Browser().SetPermission(edge.CoreWebView2PermissionKindCamera, edge.CoreWebView2PermissionStateAllow)
	_ = w.Bind("gozNative", func(s string) int { ileti(w.Source(), s); return 0 })
	nok.tikla = func(u, v float64) { olay(fmt.Sprintf(`{"t":"tik","u":%.4f,"v":%.4f}`, u, v)) }
	pRegisterHotKey.Call(mainH, 1, 0x1|0x2|0x4000, 'G') // Ctrl+Alt+G: noktayı gizle / göster
	tepsi(0)
	w.SetHook(kanca)
	go noktaCalis()
	w.Navigate(url)
	w.Run()
	tepsi(2)
}

func deneme() {
	h, _, _ := pFindWindowW.Call(uintptr(unsafe.Pointer(u16("Shell_TrayWnd"))), 0)
	nok.canli, nok.mon, nok.dpi = true, pencereEkrani(h), pencereDPI(h)
	go noktaCalis()
	for i := 0; i < 150; i++ {
		nok.Lock()
		nok.u, nok.v, nok.var_, nok.son = .2+.6*float64(i)/150, .5, true, time.Now()
		nok.Unlock()
		time.Sleep(33 * time.Millisecond)
	}
}

func olay(j string) {
	mainW.Dispatch(func() { mainW.Eval("window.__gozOlay&&window.__gozOlay(" + j + ")") })
}

func bizden(src string) bool {
	return strings.HasPrefix(src, appURL) || dev && strings.HasPrefix(src, "http://localhost:")
}

func ileti(src, s string) {
	if !bizden(src) {
		return
	}
	var m struct {
		T  string  `json:"t"`
		U  float64 `json:"u"`
		V  float64 `json:"v"`
		On bool    `json:"on"`
	}
	if json.Unmarshal([]byte(s), &m) != nil {
		return
	}
	switch m.T {
	case "nokta":
		nok.Lock()
		nok.u, nok.v, nok.var_, nok.son = m.U, m.V, true, time.Now()
		nok.Unlock()
	case "yok":
		nok.Lock()
		nok.var_ = false
		nok.Unlock()
	case "tam":
		tamEkran(m.On)
	case "hazir": // sayfa (yeniden) açıldı
		nok.Lock()
		nok.canli = false
		nok.Unlock()
	case "bitti":
		nok.Lock()
		nok.canli, nok.acik = true, true
		nok.mon, nok.dpi = pencereEkrani(mainH), pencereDPI(mainH)
		nok.Unlock()
		pShowWindow.Call(mainH, 0)
		tamEkran(false)
		if !ipucu {
			ipucu = true
			balon("Nokta açık", "Baktığın yeri bütün ekranda gösterir. Ctrl+Alt+G gizler. Yeniden ayarlamak için saatin yanındaki göz simgesine tıkla.")
		}
	}
}

// tamEkran: kenarlıksız, pencerenin bulunduğu ekranı tam kaplar (ayar noktaları ekranın gerçek köşelerinde olsun)
func tamEkran(on bool) {
	if on == tamE {
		return
	}
	tamE = on
	gwl := ^uintptr(15) // GWL_STYLE = -16
	if on {
		nok.Lock()
		nok.canli = false
		nok.Unlock()
		eskiSt, _, _ = pGetWindowLongPtrW.Call(mainH, gwl)
		pShowWindow.Call(mainH, 9)
		pGetWindowRect.Call(mainH, uintptr(unsafe.Pointer(&eskiR)))
		r := pencereEkrani(mainH)
		pSetWindowLongPtrW.Call(mainH, gwl, eskiSt&^0x00CF0000|0x80000000)
		pSetWindowPos.Call(mainH, ^uintptr(0), uintptr(r.L), uintptr(r.T), uintptr(r.R-r.L), uintptr(r.B-r.T), 0x20|0x40)
		pSetForegroundWindow.Call(mainH)
	} else {
		v := uintptr(0)
		if eskiSt&0x10000000 != 0 {
			v = 0x10000000
		}
		cur, _, _ := pGetWindowLongPtrW.Call(mainH, gwl)
		pSetWindowLongPtrW.Call(mainH, gwl, eskiSt&^v|cur&0x10000000) // görünürlük şimdiki gibi kalsın
		pSetWindowPos.Call(mainH, ^uintptr(1), uintptr(eskiR.L), uintptr(eskiR.T), uintptr(eskiR.R-eskiR.L), uintptr(eskiR.B-eskiR.T), 0x20|0x10)
	}
}

func canli() bool { nok.Lock(); defer nok.Unlock(); return nok.canli }

func ac() {
	pShowWindow.Call(mainH, 9)
	pSetForegroundWindow.Call(mainH)
}

func degis() { // noktayı gizle / göster; gizliyken kamera kareleri işlenmez
	nok.Lock()
	if !nok.canli {
		nok.Unlock()
		ac()
		return
	}
	nok.acik = !nok.acik
	a := nok.acik
	nok.Unlock()
	olay(fmt.Sprintf(`{"t":"uyku","on":%v}`, !a))
}

func kanca(h, msg, wp, lp uintptr) (uintptr, bool) {
	switch msg {
	case 0x10: // WM_CLOSE: nokta açıkken pencere gizlenir, değilken uygulama kapanır
		if !cikis && canli() {
			pShowWindow.Call(h, 0)
			return 0, true
		}
	case 0x312:
		degis()
		return 0, true
	case wmOne:
		if canli() {
			olay(`{"t":"kalibre"}`)
		}
		ac()
		return 0, true
	case wmTray:
		switch lp & 0xFFFF {
		case 0x202, 0x205, 0x7B:
			menu()
		}
		return 0, true
	case 0x111:
		switch wp & 0xFFFF {
		case 1:
			ac()
			olay(`{"t":"kalibre"}`)
		case 2:
			degis()
		case 9:
			cikis = true
			pDestroyWindow.Call(h)
		}
		return 0, true
	}
	return 0, false
}

func nid() notifyIconData {
	n := notifyIconData{Wnd: mainH, ID: 1}
	n.Size = uint32(unsafe.Sizeof(n))
	return n
}

func tepsi(is uintptr) {
	n := nid()
	n.Flags, n.CallbackMsg, n.Icon = 1|2|4, wmTray, icS
	copyU16(n.Tip[:], title)
	pShellNotifyIconW.Call(is, uintptr(unsafe.Pointer(&n)))
}

func balon(t, b string) {
	n := nid()
	n.Flags, n.InfoFlags, n.BalloonIcon = 0x10, 0x4|0x10, icB
	copyU16(n.InfoTitle[:], t)
	copyU16(n.Info[:], b)
	pShellNotifyIconW.Call(1, uintptr(unsafe.Pointer(&n)))
}

func menu() {
	m, _, _ := pCreatePopupMenu.Call()
	add := func(id uintptr, s string, f uintptr) { pAppendMenuW.Call(m, f, id, uintptr(unsafe.Pointer(u16(s)))) }
	nok.Lock()
	c, a := nok.canli, nok.acik
	nok.Unlock()
	if c {
		s := "Noktayı göster\tCtrl+Alt+G"
		if a {
			s = "Noktayı gizle\tCtrl+Alt+G"
		}
		add(2, s, 0)
		add(1, "Yeniden ayarla", 0)
	} else {
		add(1, "Aç", 0)
	}
	add(0, "", 0x800)
	add(9, "Çıkış", 0)
	var p point
	pGetCursorPos.Call(uintptr(unsafe.Pointer(&p)))
	pSetForegroundWindow.Call(mainH)
	pTrackPopupMenu.Call(m, 0x22, uintptr(p.X), uintptr(p.Y), 0, mainH, 0)
	pPostMessageW.Call(mainH, 0, 0, 0)
	pDestroyMenu.Call(m)
}
