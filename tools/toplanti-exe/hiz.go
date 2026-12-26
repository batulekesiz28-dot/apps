package main

// Her yerden hızlı mesaj (2026-12-26, kullanıcı: “her yerden hızlı mesaj olsun”): seçilen tuşa basınca o an hangi program açıksa
// onun ekranında küçük bir kutu açılır; kişi seçilir, yazılır, Enter → gider, kutu kapanır, önceki program yeniden öne gelir.
// Kutu ikinci bir WebView2 penceresidir ve yalnız apps/toplanti/hizli.html'i gösterir. Mesajı kutu değil asıl sayfa gönderir
// (masaustu.js, BroadcastChannel) → ikinci bir oturum, ikinci bir veri bağlantısı yok.
// Tuş Windows'a kaydedilir (RegisterHotKey): başka hiçbir tuş okunmaz. Sayfa {t:'hiz',list:[tuş]} yollar, boş liste = kapalı.

import (
	"encoding/json"
	"log"
	"strings"
	"time"
	"unsafe"

	"toplanti-exe/wv2/pkg/edge"
)

var pUnregisterHotKey = user32.NewProc("UnregisterHotKey")

const hizHot = 2 // 1 = Ekrana çiz

var hiz struct {
	h             uintptr
	c             *edge.Chromium
	ready         bool // sayfa “hazır” dedi
	want          bool // hazır olunca göster
	vis, opening  bool
	making        bool
	hgt           int32 // sayfanın istediği yükseklik (ölçeksiz)
	prev          uintptr
	url           string
	key           hotKey
	keyOn, warmed bool
	bg            uint32
}

// hizKey: tuşu kaydet / bırak. Windows tuşu vermezse (başka program almış) ok:false döner
func hizKey(l []hotKey, src string) map[string]any {
	if hiz.keyOn {
		pUnregisterHotKey.Call(mainHwnd, hizHot)
		hiz.keyOn = false
	}
	if len(l) == 0 {
		return map[string]any{"t": "hiz", "on": false, "ok": true}
	}
	k := l[0]
	// tek başına harf ya da Ctrl+harf bütün programlarda o tuşu yutardı (Ctrl+C gibi)
	if k.VK < 0x08 || k.VK > 254 || !(k.VK >= 0x70 && k.VK <= 0x87 || k.VK == 0x13 || k.VK == 0x91 || k.A || k.C && k.S) {
		return map[string]any{"t": "hiz", "on": false, "ok": false}
	}
	mod := uintptr(0x4000) // NOREPEAT
	if k.A {
		mod |= 1
	}
	if k.C {
		mod |= 2
	}
	if k.S {
		mod |= 4
	}
	r, _, _ := pRegisterHotKey.Call(mainHwnd, hizHot, mod, uintptr(k.VK))
	hiz.keyOn, hiz.key = r != 0, k
	if i := strings.IndexAny(src, "?#"); i >= 0 {
		src = src[:i]
	}
	if i := strings.LastIndex(src, "/"); i > 0 {
		hiz.url = src[:i+1] + "hizli.html"
	}
	if hiz.keyOn && !hiz.warmed { // ilk basışta beklemesin: uygulama açıldıktan biraz sonra arkada hazırlanır
		hiz.warmed = true
		time.AfterFunc(6*time.Second, func() { mainW.Dispatch(hizMake) })
	}
	return map[string]any{"t": "hiz", "on": hiz.keyOn, "ok": hiz.keyOn}
}

func hizSay(m map[string]any) {
	if hiz.c != nil && hiz.ready {
		b, _ := json.Marshal(m)
		hiz.c.Eval("window.__hiz&&window.__hiz(" + string(b) + ")")
	}
}

func hizMake() {
	if hiz.c != nil || hiz.making || !originOK(hiz.url) {
		return
	}
	hiz.making = true
	defer func() { hiz.making = false }()
	wc := wndClassEx{Size: uint32(unsafe.Sizeof(wndClassEx{})), Style: 0x20000, WndProc: newProcOnce("hiz", hizProc), Instance: hinst(), Cursor: loadCursor(32512), ClassName: u16("ToplantiHizli")} // CS_DROPSHADOW
	pRegisterClassExW.Call(uintptr(unsafe.Pointer(&wc)))
	h, _, _ := pCreateWindowExW.Call(wsExTopmost|wsExToolwindow, uintptr(unsafe.Pointer(u16("ToplantiHizli"))), uintptr(unsafe.Pointer(u16("Hızlı mesaj"))),
		wsPopup|0x02000000, 0, 0, 600, 72, 0, 0, hinst(), 0) // WS_CLIPCHILDREN
	if h == 0 {
		return
	}
	url := hiz.url
	round := uint32(2) // Windows 11: yuvarlak köşe + gölge; 10'da kenarlığı sayfa çizer
	if pDwmSetWindowAttribute.Find() != nil {
		url += "?k=1"
	} else if r, _, _ := pDwmSetWindowAttribute.Call(h, 33, uintptr(unsafe.Pointer(&round)), 4); int32(r) != 0 {
		url += "?k=1"
	}
	if !devMode {
		pSetWinAffinity.Call(h, 0x11) // ekran paylaşırken karşı taraf kime ne yazdığını görmesin
	}
	c := edge.NewChromium()
	c.DataPath, c.Timeout = dataDir(), 10*time.Second
	c.MessageCallback = hizMsg
	c.NewWindowCallback = func(string) bool { return true } // buradan pencere açılmaz
	c.ProcessFailedCallback = func(int) { mainW.Dispatch(hizDrop) }
	ok := c.Embed(h)
	mainW.Dispatch(func() {}) // Embed beklerken gelen uyandırma iletileri düşmüş olabilir
	if !ok {
		log.Print("hızlı mesaj açılamadı: ", c.Err)
		pDestroyWindow.Call(h)
		if c.Err == edge.ErrClosed {
			pPostQuitMessage.Call(0)
		}
		return
	}
	hiz.h, hiz.c, hiz.ready = h, c, false
	if hiz.hgt == 0 {
		hiz.hgt = 72
	}
	if st, err := c.GetSettings(); err == nil {
		_ = st.PutAreDefaultContextMenusEnabled(true)
		_ = st.PutAreDevToolsEnabled(devMode)
		_ = st.PutIsStatusBarEnabled(false)
		_ = st.PutIsZoomControlEnabled(false)
		_ = st.PutIsBuiltInErrorPageEnabled(false)
	}
	hiz.bg = rgb(bgR, bgG, bgB)
	c.Background(bgR, bgG, bgB)
	c.Resize()
	c.Navigate(url)
	if !hiz.want {
		_ = c.Hide() // gizli pencerede kurulan sayfa, Show denmeden hiç çizilmiyor ve klavyeyi almıyor (hizShow)
	}
}

func hizDrop() {
	if hiz.h != 0 {
		h := hiz.h
		hiz.h, hiz.c, hiz.ready, hiz.vis = 0, nil, false, false
		pDestroyWindow.Call(h)
	}
}

func hizToggle() {
	if hiz.vis {
		hizHide(true)
		return
	}
	if hiz.want || hiz.making {
		return
	}
	hiz.prev, _, _ = pGetForegroundWindow.Call()
	if hiz.c != nil && hiz.ready {
		hizShow()
		return
	}
	hiz.want = true
	if hiz.c != nil { // sayfa açılamamıştı (internet yoktu) → yeniden dene
		hiz.c.Navigate(hiz.url)
	}
	mainW.Dispatch(hizMake)
	time.AfterFunc(5*time.Second, func() {
		mainW.Dispatch(func() {
			if hiz.want { // kutu gelmedi: tuş boşa gitmesin
				hiz.want = false
				showMain()
			}
		})
	})
}

// hizPlace: önceki programın ekranında, ortada, üstten beşte birde
func hizPlace(show bool) {
	var r rect
	p := cursorPos()
	if hiz.prev != 0 {
		pGetWindowRect.Call(hiz.prev, uintptr(unsafe.Pointer(&r)))
		if ic, _, _ := pIsIconic.Call(hiz.prev); ic == 0 && r.R-r.L > 100 {
			p = point{(r.L + r.R) / 2, (r.T + r.B) / 2}
		}
	}
	mon, dpi := monitorAt(p)
	w, h := 600*int32(dpi)/96, hiz.hgt*int32(dpi)/96
	if m := (mon.R - mon.L) * 92 / 100; w > m {
		w = m
	}
	fl := uintptr(0x10) // NOACTIVATE
	if show {
		fl |= 0x40
	}
	place(hiz.h, mon.L+(mon.R-mon.L-w)/2, mon.T+(mon.B-mon.T)*20/100, w, h, fl)
}

func hizShow() {
	hiz.want, hiz.vis, hiz.opening = false, true, true
	hizSay(map[string]any{"e": "ac"})
	hizPlace(true)
	_ = hiz.c.Hide()
	_ = hiz.c.Show()
	hiz.c.Resize()
	toFront(hiz.h)
	hiz.c.Focus()
	hiz.opening = false
}

// hizHide: back → önceki program yeniden öne gelir (dışarı tıklanıp kapandıysa zaten başka program öndedir)
func hizHide(back bool) {
	if !hiz.vis {
		return
	}
	hiz.vis = false
	if back && hiz.prev != 0 && hiz.prev != hiz.h {
		pSetForegroundWindow.Call(hiz.prev)
	}
	pShowWindow.Call(hiz.h, swHide)
	hizSay(map[string]any{"e": "gizli"})
	time.AfterFunc(200*time.Millisecond, func() { // kutu temizlendikten sonra uyut: bir dahaki açılışta eski yazı görünmesin
		mainW.Dispatch(func() {
			if !hiz.vis && hiz.c != nil {
				_ = hiz.c.Hide()
			}
		})
	})
}

// hizMsg: kutunun sayfasından gelenler — yalnız boy, kapat, uygulamayı aç
func hizMsg(s string) {
	if hiz.c == nil || !originOK(hiz.c.Source()) {
		return
	}
	var m struct {
		E  string   `json:"e"`
		H  float64  `json:"h"`
		Bg [3]uint8 `json:"bg"`
	}
	if json.Unmarshal([]byte(s), &m) != nil {
		return
	}
	switch m.E {
	case "hazir":
		hiz.ready = true
		if hiz.want {
			mainW.Dispatch(func() {
				if hiz.want && hiz.c != nil {
					hizShow()
				}
			})
		}
	case "boy":
		if m.H >= 40 && m.H <= 560 && int32(m.H+.5) != hiz.hgt {
			hiz.hgt = int32(m.H + .5)
			hizPlace(false)
		}
	case "zemin":
		hiz.bg = rgb(m.Bg[0], m.Bg[1], m.Bg[2])
		hiz.c.Background(m.Bg[0], m.Bg[1], m.Bg[2])
	case "kapat":
		hizHide(true)
	case "yenile": // site yenilendi: kutu da yeni sürümünü açsın
		hiz.ready = false
		hiz.c.Navigate(hiz.url)
	case "uygulama":
		hizHide(false)
		showMain()
	}
}

func hizProc(h, msg, wp, lp uintptr) uintptr {
	if h == hiz.h && hiz.c != nil {
		switch msg {
		case 0x0006: // WM_ACTIVATE
			if wp&0xFFFF == 0 {
				if !hiz.opening {
					hizHide(false) // dışarı tıklandı
				}
			} else {
				hiz.c.Focus()
			}
			return 0
		case wmSize:
			hiz.c.Resize()
			return 0
		case 0x0003: // WM_MOVE
			_ = hiz.c.NotifyParentWindowPositionChanged()
		case wmClose: // Alt+F4
			hizHide(true)
			return 0
		case wmEraseBkgnd:
			var r rect
			pGetClientRectU(h, &r)
			br, _, _ := pCreateSolidBrush.Call(uintptr(hiz.bg))
			pFillRect.Call(wp, uintptr(unsafe.Pointer(&r)), br)
			pDeleteObject.Call(br)
			return 1
		}
	}
	r, _, _ := pDefWindowProcW.Call(h, msg, wp, lp)
	return r
}

var procs = map[string]uintptr{}

// newProcOnce: Windows'a verilen geri çağrılar hiç serbest kalmaz → pencere yeniden kurulunca aynısı kullanılır
func newProcOnce(k string, f func(h, msg, wp, lp uintptr) uintptr) uintptr {
	if procs[k] == 0 {
		procs[k] = newProc(f)
	}
	return procs[k]
}
