package main

// Açılış ekranı (sayfa gelene kadar koyu zemin + simge + ne yapıldığı), WebView2 yoksa AYNI pencerede kurulum,
// internet yokken kendi ekranımız. Tarayıcıya hiç düşülmez: Toplantı ya kendi penceresinde açılır ya da nedenini söyler.

import (
	"errors"
	"fmt"
	"log"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"time"
	"unsafe"

	"toplanti-exe/wv2/pkg/edge"
	"toplanti-exe/wv2/webviewloader"
)

var (
	pDrawIconEx         = user32.NewProc("DrawIconEx")
	pGetDpiForWindow    = user32.NewProc("GetDpiForWindow")
	pTranslateMessage   = user32.NewProc("TranslateMessage")
	pDispatchMessageW   = user32.NewProc("DispatchMessageW")
	pGetMessageW        = user32.NewProc("GetMessageW")
	pPostQuitMessage    = user32.NewProc("PostQuitMessage")
	pGetWindowPlacement = user32.NewProc("GetWindowPlacement")
	pSetWindowPlacement = user32.NewProc("SetWindowPlacement")
)

const bgR, bgG, bgB = 0x0B, 0x0C, 0x10

var splash = struct {
	on   bool
	busy bool // altta akan ince çizgi
	text string
	t0   time.Time
}{on: true, text: "Açılıyor…"}

const splashTimer = 77

func splashSay(h uintptr, s string, busy bool) {
	splash.text, splash.busy = s, busy
	if busy {
		pSetTimer.Call(h, splashTimer, 30, 0)
	} else {
		pKillTimer.Call(h, splashTimer)
	}
	pInvalidateRect.Call(h, 0, 0)
}

func splashDone(h uintptr) {
	splash.on = false
	pKillTimer.Call(h, splashTimer)
}

func winDPI(h uintptr) int32 {
	if pGetDpiForWindow.Find() == nil {
		if r, _, _ := pGetDpiForWindow.Call(h); r > 0 {
			return int32(r)
		}
	}
	return int32(systemDPI())
}

func splashPaint(h uintptr) {
	var ps paintStruct
	dc, _, _ := pBeginPaint.Call(h, uintptr(unsafe.Pointer(&ps)))
	defer pEndPaint.Call(h, uintptr(unsafe.Pointer(&ps)))
	var r rect
	pGetClientRectU(h, &r)
	w, ht := r.R, r.B
	if w <= 0 || ht <= 0 {
		return
	}
	// titremesin diye önce belleğe çizilir
	mem, _, _ := pCreateCompatibleDC.Call(dc)
	bmp, _, _ := pCreateCompatibleBitmap.Call(dc, uintptr(w), uintptr(ht))
	old, _, _ := pSelectObject.Call(mem, bmp)
	fill := func(q rect, c uint32) {
		b, _, _ := pCreateSolidBrush.Call(uintptr(c))
		pFillRect.Call(mem, uintptr(unsafe.Pointer(&q)), b)
		pDeleteObject.Call(b)
	}
	fill(r, rgb(bgR, bgG, bgB))
	if splash.on {
		d := winDPI(h)
		s := func(v int32) int32 { return v * d / 96 }
		cx, cy := w/2, ht/2
		if iconSplash != 0 {
			pDrawIconEx.Call(mem, uintptr(cx-s(36)), uintptr(cy-s(92)), iconSplash, uintptr(s(72)), uintptr(s(72)), 0, 0, 3)
		}
		pSetBkMode.Call(mem, 1)
		text := func(t string, size, weight, y, hh int32, c uint32) {
			f, _, _ := pCreateFontW.Call(uintptr(-s(size)), 0, 0, 0, uintptr(weight), 0, 0, 0, 1, 0, 0, 5, 0, uintptr(unsafe.Pointer(u16("Segoe UI"))))
			o, _, _ := pSelectObject.Call(mem, f)
			pSetTextColor.Call(mem, uintptr(c))
			q := rect{cx - s(230), cy + s(y), cx + s(230), cy + s(y+hh)}
			u := u16s(t)
			pDrawTextW.Call(mem, uintptr(unsafe.Pointer(&u[0])), uintptr(len(u)-1), uintptr(unsafe.Pointer(&q)), 0x1|0x10) // CENTER|WORDBREAK
			pSelectObject.Call(mem, o)
			pDeleteObject.Call(f)
		}
		text(title, 22, 600, 0, 34, rgb(237, 238, 242))
		text(splash.text, 14, 400, 38, 66, rgb(160, 164, 176))
		if splash.busy {
			bw := s(180)
			x0, y0 := cx-bw/2, cy+s(112)
			fill(rect{x0, y0, x0 + bw, y0 + s(3)}, rgb(38, 40, 50))
			p := int32(time.Since(splash.t0).Milliseconds() % 1400)
			seg := bw / 3
			a := x0 + (bw+seg)*p/1400 - seg
			b := a + seg
			if a < x0 {
				a = x0
			}
			if b > x0+bw {
				b = x0 + bw
			}
			if b > a {
				fill(rect{a, y0, b, y0 + s(3)}, rgb(124, 140, 255))
			}
		}
	}
	pBitBlt.Call(dc, 0, 0, uintptr(w), uintptr(ht), mem, 0, 0, 0x00CC0020)
	pSelectObject.Call(mem, old)
	pDeleteObject.Call(bmp)
	pDeleteDC.Call(mem)
}

var iconSplash uintptr

func loadSplashIcon() {
	splash.t0 = time.Now()
	// simge kaynağı 256 px içerir → büyük ve net
	for id := uintptr(1); id < 12 && iconSplash == 0; id++ {
		iconSplash, _, _ = pLoadImageW.Call(hinst(), id, 1, 256, 256, 0)
	}
	if iconSplash == 0 {
		pExtractIconExW.Call(uintptr(unsafe.Pointer(u16(exePath()))), 0, uintptr(unsafe.Pointer(&iconSplash)), 0, 1)
	}
}

type winMsg struct {
	Hwnd    uintptr
	Message uint32
	WParam  uintptr
	LParam  uintptr
	Time    uint32
	Pt      point
	_       uint32
}

// pump: iş arkada sürerken pencere donmasın. false → pencere kapatıldı.
func pump(h uintptr, job func()) bool {
	done := make(chan struct{})
	go func() {
		runtime.LockOSThread()
		job()
		close(done)
		pPostMessageW.Call(h, 0, 0, 0)
	}()
	var m winMsg
	for {
		select {
		case <-done:
			return true
		default:
		}
		if r, _, _ := pGetMessageW.Call(uintptr(unsafe.Pointer(&m)), 0, 0, 0); int32(r) <= 0 {
			pPostQuitMessage.Call(0)
			return false
		}
		pTranslateMessage.Call(uintptr(unsafe.Pointer(&m)))
		pDispatchMessageW.Call(uintptr(unsafe.Pointer(&m)))
	}
}

func webviewMissing(err error) bool {
	var hr *edge.HResult
	if errors.As(err, &hr) && hr.Missing() {
		return true
	}
	v, e := webviewloader.GetInstalledVersion()
	return e == nil && v == ""
}

var setupTried bool

// webviewRetry: WebView2 açılamadı → yoksa kur, varsa nedenini söyle ve yeniden dene.
func webviewRetry(h uintptr, err error) bool {
	log.Print("WebView2 açılamadı: ", err)
	frameSet(h, false) // düğmesiz kalmasın
	why := fmt.Sprint(err)
	if webviewMissing(err) || setupTried {
		var ie error
		pShowWindow.Call(h, swShow)
		splashSay(h, "İlk açılış hazırlığı: Windows'un WebView2 parçası Microsoft'tan indirilip kuruluyor. Bir iki dakika sürebilir, bir daha sormaz.", true)
		if !pump(h, func() { ie = installWebView2() }) {
			return false
		}
		if ie == nil {
			splashSay(h, "Hazır, açılıyor…", true)
			return true
		}
		log.Print("WebView2 kurulamadı: ", ie)
		why = fmt.Sprint(ie)
	}
	splashSay(h, "Açılamadı", false)
	r, _, _ := pMessageBoxW.Call(h, uintptr(unsafe.Pointer(u16("Toplantı açılamadı.\n\n"+why+
		"\n\nİnternetini kontrol edip “Yeniden Dene”ye bas. Sürerse bilgisayarı yeniden başlat; ayrıntı şu dosyada:\n"+filepath.Join(dataDir(), "toplanti.log")))),
		uintptr(unsafe.Pointer(u16(title))), 0x5|0x30) // MB_RETRYCANCEL | MB_ICONWARNING
	if r != 4 { // IDRETRY
		return false
	}
	setupTried = !setupTried // ikinci denemede WebView2'yi de yeniden kurmayı dene
	splashSay(h, "Yeniden deneniyor…", true)
	return true
}

// installWebView2: Microsoft'un resmi küçük kurucusu (go.microsoft.com, HTTPS), sessiz, yönetici izni istemez.
func installWebView2() error {
	dir, err := os.MkdirTemp("", "toplanti-wv2-")
	if err != nil {
		return err
	}
	defer os.RemoveAll(dir)
	dst := filepath.Join(dir, "MicrosoftEdgeWebview2Setup.exe")
	if err := fetch("https://go.microsoft.com/fwlink/p/?LinkId=2124703", dst); err != nil {
		return errors.New("WebView2 indirilemedi — internet bağlantını kontrol et.")
	}
	err = exec.Command(dst, "/silent", "/install").Run()
	if v, e := webviewloader.GetInstalledVersion(); e == nil && v != "" {
		return nil // zaten kurulu / kuruldu
	}
	if err != nil {
		return fmt.Errorf("WebView2 kurulamadı (%v).", err)
	}
	return errors.New("WebView2 kuruldu ama Windows onu bulamıyor — bilgisayarı yeniden başlatıp dene.")
}

// ── internet yok / site açılmadı ──
var (
	loadedOnce bool
	offline    bool
	wantURL    string
)

func navDone(ok bool, status int) {
	src := mainW.Source()
	if ok {
		if strings.HasPrefix(src, "http") {
			log.Print("sayfa açıldı: ", strings.SplitN(strings.SplitN(src, "#", 2)[0], "?", 2)[0])
			loadedOnce, offline = true, false
			if frameOn { // yeni sayfa “düğmelerim hazır” demezse şerit geri gelir
				frameWait(mainHwnd)
				mainW.Eval("window.__tpWin&&window.__tpWin()")
			}
		}
		return
	}
	log.Printf("sayfa açılmadı: durum %d, %s", status, strings.SplitN(src, "#", 2)[0])
	if status == 14 || (loadedOnce && (status == 0 || status == 9)) || offline { // iptal edildi / dosya indirmesi
		return
	}
	if originOK(src) {
		wantURL = src
	}
	offline = true
	pKillTimer.Call(mainHwnd, frameTimer)
	frameSet(mainHwnd, false)
	mainW.SetHtml(strings.ReplaceAll(offlineHTML, "{URL}", strings.NewReplacer("&", "&amp;", `"`, "&quot;", "<", "&lt;").Replace(wantURL)))
	go func() {
		for {
			time.Sleep(4 * time.Second)
			if !offline {
				return
			}
			if _, err := latest(); err == nil {
				mainW.Dispatch(func() {
					if offline {
						offline = false
						mainW.Navigate(wantURL)
					}
				})
				return
			}
		}
	}()
}

const offlineHTML = `<!doctype html><html lang="tr"><meta charset="utf-8"><title>Toplantı</title><style>
html{height:100%;background:#0B0C10;color:#EDEEF2;font:15px/1.55 "Segoe UI",system-ui,sans-serif}body{min-height:100%;margin:0;display:grid;place-items:center;height:100%}
main{max-width:380px;padding:24px;text-align:center}h1{font-size:22px;font-weight:600;margin:0 0 8px}p{margin:0 0 22px;color:#A9ADBA}
a{display:inline-block;padding:11px 22px;border-radius:12px;background:#EDEEF2;color:#0B0C10;font-weight:600;text-decoration:none}a:focus-visible{outline:2px solid #7C8CFF;outline-offset:3px}
</style><main role="alert"><h1>İnternet bağlantısı yok</h1><p>Bağlantı gelince Toplantı kendiliğinden açılır.</p><a href="{URL}">Şimdi dene</a></main></html>`

// ── pencere yeri: nerede bıraktıysan orada açılır ──
type placement struct {
	Len, Flags, Show uint32
	Min, Max         point
	Normal           rect
}

func placeFile() string { return filepath.Join(dataDir(), "pencere.txt") }

func savePlace(h uintptr) {
	p := placement{Len: uint32(unsafe.Sizeof(placement{}))}
	if r, _, _ := pGetWindowPlacement.Call(h, uintptr(unsafe.Pointer(&p))); r == 0 {
		return
	}
	mx := 0
	if p.Show == 3 || (p.Show == 2 && p.Flags&2 != 0) {
		mx = 1
	}
	_ = os.WriteFile(placeFile(), []byte(fmt.Sprintf("%d %d %d %d %d", p.Normal.L, p.Normal.T, p.Normal.R, p.Normal.B, mx)), 0o644)
}

func restorePlace(h uintptr, show bool) bool {
	b, err := os.ReadFile(placeFile())
	if err != nil {
		return false
	}
	var q rect
	var mx int
	if n, _ := fmt.Sscanf(string(b), "%d %d %d %d %d", &q.L, &q.T, &q.R, &q.B, &mx); n != 5 || q.R-q.L < 320 || q.B-q.T < 320 {
		return false
	}
	p := placement{Len: uint32(unsafe.Sizeof(placement{})), Show: 1, Normal: q}
	if mx == 1 {
		p.Show = 3
	}
	if !show {
		p.Show = 0
	}
	r, _, _ := pSetWindowPlacement.Call(h, uintptr(unsafe.Pointer(&p))) // ekran değiştiyse Windows görünür yere çeker
	return r != 0
}
