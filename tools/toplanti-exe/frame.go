package main

// Tek parça pencere (2026-12-24): Windows'un başlık şeridi yok, sayfa pencerenin en üstünden başlar; küçült/büyüt/kapat
// düğmelerini sayfa çizer (apps/toplanti/masaustu.js) ve {t:'win',e:…} ile buraya söyler. Pencere türü DEĞİŞMEZ (WS_OVERLAPPEDWINDOW):
// gölge, köşe, kenardan büyütme, ekrana yaslama ve Win+Z aynen çalışır; sadece istemci alanı en üste kadar uzatılır (WM_NCCALCSIZE).
// GÜVENLİK AĞI: şerit ancak sayfa “düğmelerim hazır” ({e:'bar'}) deyince kalkar. Sayfa açılmazsa, internetsiz ekranda ya da sayfa
// 8 sn içinde haber vermezse şerit kendiliğinden geri gelir → pencere hiçbir zaman düğmesiz kalmaz.

import (
	"os"
	"path/filepath"
	"unsafe"
)

var (
	pIsZoomed          = user32.NewProc("IsZoomed")
	pGetSystemMenu     = user32.NewProc("GetSystemMenu")
	pGetMetricsDpi     = user32.NewProc("GetSystemMetricsForDpi")
	pMonitorFromWindow = user32.NewProc("MonitorFromWindow")
	pSHAppBarMessage   = shell32.NewProc("SHAppBarMessage")
)

const (
	frameTimer     = 78
	wmNcCalcSize   = 0x0083
	wmNcHitTest    = 0x0084
	wmNcLButtonDwn = 0x00A1
	wmSysCommand   = 0x0112
)

var frameOn bool

func frameFile() string { return filepath.Join(dataDir(), "tek-parca.txt") }

// frameSaved: son açılışta tek parçaydı → açılış ekranı da öyle başlar (şerit görünüp kaybolmasın)
func frameSaved() bool { _, err := os.Stat(frameFile()); return err == nil }

func frameSet(h uintptr, on bool) {
	if h == 0 || frameOn == on {
		return
	}
	frameOn = on
	pSetWindowPos.Call(h, 0, 0, 0, 0, 0, 0x1|0x2|0x4|0x10|0x20) // NOSIZE|NOMOVE|NOZORDER|NOACTIVATE|FRAMECHANGED
}

// frameWait: sayfa haber vermezse (8 sn) şerit geri gelir
func frameWait(h uintptr) { pSetTimer.Call(h, frameTimer, 8000, 0) }

func frameLost(h uintptr) {
	pKillTimer.Call(h, frameTimer)
	frameSet(h, false)
	_ = os.Remove(frameFile())
}

func zoomed(h uintptr) bool { r, _, _ := pIsZoomed.Call(h); return r != 0 }

func frameEdge(h uintptr) int32 {
	d := uintptr(winDPI(h))
	if pGetMetricsDpi.Find() == nil {
		a, _, _ := pGetMetricsDpi.Call(33, d) // SM_CYFRAME
		b, _, _ := pGetMetricsDpi.Call(92, d) // SM_CXPADDEDBORDER
		return int32(a + b)
	}
	a, _, _ := pGetSystemMetrics.Call(33)
	b, _, _ := pGetSystemMetrics.Call(92)
	return int32(a + b)
}

type appBarData struct {
	Size  uint32
	Wnd   uintptr
	Msg   uint32
	Edge  uint32
	Rc    rect
	Param uintptr
}

// frameHook: tek parçayken pencere iletileri
func frameHook(h, msg, wp, lp uintptr) (uintptr, bool) {
	switch msg {
	case wmNcCalcSize:
		if !frameOn || wp == 0 {
			return 0, false
		}
		rc := *(**rect)(unsafe.Pointer(&lp))
		top := rc.T
		if r, _, _ := pDefWindowProcW.Call(h, msg, wp, lp); r != 0 {
			return r, true
		}
		rc.T = top
		if zoomed(h) {
			rc.T += frameEdge(h)
			// kendiliğinden gizlenen görev çubuğu çıkabilsin: o kenarda 2 piksel bırak
			mon, _, _ := pMonitorFromWindow.Call(h, 2)
			mi := monitorInfo{Size: uint32(unsafe.Sizeof(monitorInfo{}))}
			pGetMonitorInfoW.Call(mon, uintptr(unsafe.Pointer(&mi)))
			d := appBarData{Rc: mi.Monitor}
			d.Size = uint32(unsafe.Sizeof(d))
			if s, _, _ := pSHAppBarMessage.Call(4, uintptr(unsafe.Pointer(&d))); s&1 != 0 { // ABM_GETSTATE, ABS_AUTOHIDE
				for e := uint32(0); e < 4; e++ {
					d.Edge = e
					if b, _, _ := pSHAppBarMessage.Call(11, uintptr(unsafe.Pointer(&d))); b == 0 { // ABM_GETAUTOHIDEBAREX
						continue
					}
					switch e {
					case 0:
						rc.L += 2
					case 1:
						rc.T += 2
					case 2:
						rc.R -= 2
					case 3:
						rc.B -= 2
					}
				}
			}
		}
		return 0, true
	case wmNcHitTest: // sayfa gelmeden (açılış ekranı) üst kısımdan sürüklenebilsin
		if !frameOn {
			return 0, false
		}
		r, _, _ := pDefWindowProcW.Call(h, msg, wp, lp)
		if r == 1 {
			var w rect
			pGetWindowRect.Call(h, uintptr(unsafe.Pointer(&w)))
			_, y := lpXY(lp)
			if d := winDPI(h); y < w.T+40*d/96 {
				if y < w.T+6*d/96 && !zoomed(h) {
					return 12, true // HTTOP
				}
				return 2, true // HTCAPTION
			}
		}
		return r, true
	case wmTimer:
		if wp == frameTimer {
			frameLost(h)
			return 0, true
		}
	}
	return 0, false
}

// winCmd: sayfanın pencere istekleri. Uzun süren işler (taşıma döngüsü, menü) iletiyle başlatılır; köprü beklemez.
func winCmd(m inMsg) []map[string]any {
	h := mainHwnd
	nc := func(ht uintptr) {
		p := cursorPos()
		pReleaseCapture.Call()
		pPostMessageW.Call(h, wmNcLButtonDwn, ht, uintptr(uint32(uint16(p.X))|uint32(uint16(p.Y))<<16))
	}
	switch m.E {
	case "bar":
		pKillTimer.Call(h, frameTimer)
		if !frameSaved() {
			_ = os.WriteFile(frameFile(), []byte("1"), 0o644)
		}
		frameSet(h, true)
	case "off":
		frameLost(h)
	case "drag":
		nc(2)
	case "top": // üst kenardan büyüt; x: -1 sol köşe, 1 sağ köşe
		switch {
		case m.X < 0:
			nc(13) // HTTOPLEFT
		case m.X > 0:
			nc(14) // HTTOPRIGHT
		default:
			nc(12) // HTTOP
		}
	case "min":
		pShowWindow.Call(h, 6)
	case "max":
		if zoomed(h) {
			pShowWindow.Call(h, swRestore)
		} else {
			pShowWindow.Call(h, 3)
		}
	case "close":
		pPostMessageW.Call(h, wmClose, 0, 0)
	case "menu":
		mainW.Dispatch(func() {
			sm, _, _ := pGetSystemMenu.Call(h, 0)
			p := cursorPos()
			if c, _, _ := pTrackPopupMenu.Call(sm, 0x0100, uintptr(p.X), uintptr(p.Y), 0, h, 0); c != 0 { // TPM_RETURNCMD
				pPostMessageW.Call(h, wmSysCommand, c, 0)
			}
		})
	}
	return []map[string]any{winState()}
}

func winState() map[string]any {
	return map[string]any{"t": "win", "on": frameOn, "max": zoomed(mainHwnd)}
}
