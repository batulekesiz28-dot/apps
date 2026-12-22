package main

// Ekrandaki nokta: bütün pencerelerin üstünde, yarı saydam, tıklamayı ve odağı almayan katmanlı pencere.
// Kendi iş parçacığında, ekran tazelendikçe (DwmFlush) yaylı süzülerek hedefe gider; sayfa saniyede ~30 konum yollar.

import (
	"math"
	"runtime"
	"sync"
	"time"
	"unsafe"

	"golang.org/x/sys/windows"
)

type nk struct {
	sync.Mutex
	u, v   float64 // 0..1, ekrana göre
	var_   bool    // bakış var mı
	acik   bool    // kullanıcı noktayı açık tutuyor
	canli  bool    // ayar bitti, nokta yayında
	mon    rect
	dpi    uint32
	son    time.Time
	tikla  func(u, v float64) // tıklanan yer: bakışı düzeltir
	ekranD bool
}

var nok = nk{acik: true, dpi: 96}

// daire: ortası dolgun, çevresi ince halkalı yumuşak nokta (önceden çarpılmış BGRA)
func daire(n int) []byte {
	b := make([]byte, n*n*4)
	c, R := float64(n)/2, float64(n)/2-1
	sinir := func(d float64) float64 { return math.Max(0, math.Min(1, d+.5)) }
	for y := 0; y < n; y++ {
		for x := 0; x < n; x++ {
			d := math.Hypot(float64(x)+.5-c, float64(y)+.5-c)
			a := .16 * sinir(R-d)
			halka := sinir(R-d) * sinir(d-(R-float64(n)/30))
			a = math.Max(a, .78*halka)
			a = math.Max(a, .5*sinir(R*.13-d))
			i := (y*n + x) * 4
			b[i], b[i+1], b[i+2], b[i+3] = byte(255*a), byte(132*a), byte(64*a), byte(255*a)
		}
	}
	return b
}

func noktaCalis() {
	runtime.LockOSThread()
	cls := u16("ClaudeGozNokta")
	wc := wndClassEx{WndProc: windows.NewCallback(func(h, m, w, l uintptr) uintptr { r, _, _ := pDefWindowProcW.Call(h, m, w, l); return r }), ClassName: cls, Instance: hinst()}
	wc.Size = uint32(unsafe.Sizeof(wc))
	pRegisterClassExW.Call(uintptr(unsafe.Pointer(&wc)))
	// LAYERED|TRANSPARENT|TOPMOST|TOOLWINDOW|NOACTIVATE
	h, _, _ := pCreateWindowExW.Call(0x80000|0x20|0x8|0x80|0x08000000, uintptr(unsafe.Pointer(cls)), uintptr(unsafe.Pointer(u16("Claude Göz nokta"))), 0x80000000, 0, 0, 10, 10, 0, 0, hinst(), 0)
	if h == 0 {
		return
	}
	var x, y float64
	var boy int
	gorunur, basili := false, false
	once := time.Now()
	var sonUst time.Time
	for {
		var m msgT
		for {
			if r, _, _ := pPeekMessageW.Call(uintptr(unsafe.Pointer(&m)), 0, 0, 0, 1); r == 0 {
				break
			}
			pTranslateMessage.Call(uintptr(unsafe.Pointer(&m)))
			pDispatchMessageW.Call(uintptr(unsafe.Pointer(&m)))
		}
		nok.Lock()
		u, v, mon, dpi := nok.u, nok.v, nok.mon, nok.dpi
		yayin := nok.canli && nok.acik
		goster := yayin && nok.var_ && time.Since(nok.son) < 700*time.Millisecond
		tikla := nok.tikla
		nok.Unlock()
		dt := time.Since(once).Seconds()
		once = time.Now()
		gx := float64(mon.L) + math.Max(0, math.Min(1, u))*float64(mon.R-mon.L)
		gy := float64(mon.T) + math.Max(0, math.Min(1, v))*float64(mon.B-mon.T)
		if yayin { // tıklama yeri (sadece konum, başka hiçbir şey okunmaz; bilgisayardan çıkmaz)
			s, _, _ := pGetAsyncKeyState.Call(1)
			b := s&0x8000 != 0
			if b && !basili && tikla != nil {
				var p point
				pGetCursorPos.Call(uintptr(unsafe.Pointer(&p)))
				if p.X >= mon.L && p.X < mon.R && p.Y >= mon.T && p.Y < mon.B {
					tikla(float64(p.X-mon.L)/float64(mon.R-mon.L), float64(p.Y-mon.T)/float64(mon.B-mon.T))
				}
			}
			basili = b
		}
		if !goster {
			if gorunur {
				pShowWindow.Call(h, 0)
				gorunur = false
			}
			time.Sleep(16 * time.Millisecond)
			continue
		}
		n := int(64 * dpi / 96)
		if n != boy {
			boy = n
			katman(h, n)
		}
		if !gorunur {
			x, y = gx, gy
		} else {
			k := 1 - math.Exp(-dt/.026)
			x += (gx - x) * k
			y += (gy - y) * k
		}
		fl := uintptr(0x1 | 0x10 | 0x4) // NOSIZE|NOACTIVATE|NOZORDER
		if !gorunur || time.Since(sonUst) > time.Second {
			fl &^= 0x4 // arada bir yeniden en üste (sonradan açılan tam ekranlar altında kalmasın)
			sonUst = time.Now()
		}
		pSetWindowPos.Call(h, ^uintptr(0), uintptr(int32(math.Round(x))-int32(n/2)), uintptr(int32(math.Round(y))-int32(n/2)), 0, 0, fl)
		if !gorunur {
			pShowWindow.Call(h, 4) // SW_SHOWNOACTIVATE
			gorunur = true
		}
		t := time.Now()
		pDwmFlush.Call()
		if time.Since(t) < time.Millisecond {
			time.Sleep(7 * time.Millisecond)
		}
	}
}

func katman(h uintptr, n int) {
	scr, _, _ := pGetDC.Call(0)
	mem, _, _ := pCreateCompatibleDC.Call(scr)
	bi := bitmapInfo{Size: 40, Width: int32(n), Height: -int32(n), Planes: 1, BitCount: 32}
	var bits unsafe.Pointer
	bmp, _, _ := pCreateDIBSection.Call(mem, uintptr(unsafe.Pointer(&bi)), 0, uintptr(unsafe.Pointer(&bits)), 0, 0)
	if bmp != 0 && bits != nil {
		copy(unsafe.Slice((*byte)(bits), n*n*4), daire(n))
		old, _, _ := pSelectObject.Call(mem, bmp)
		sz, src := point{int32(n), int32(n)}, point{}
		bf := uint32(0) | 0<<8 | 255<<16 | 1<<24 // AC_SRC_OVER, alfa 255, AC_SRC_ALPHA
		pUpdateLayeredWindow.Call(h, scr, 0, uintptr(unsafe.Pointer(&sz)), mem, uintptr(unsafe.Pointer(&src)), 0, uintptr(unsafe.Pointer(&bf)), 2)
		pSelectObject.Call(mem, old)
		pDeleteObject.Call(bmp)
	}
	pDeleteDC.Call(mem)
	pReleaseDC.Call(0, scr)
}
