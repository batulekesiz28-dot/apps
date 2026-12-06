package main

// Uzaktan kontrol (Jarvis'siz). Sadece ekranını paylaşan kişi Toplantı'da “İzin ver”e bastıktan sonra başlar.
// Koordinatlar 0..1 (paylaşılan görüntüye göre) → paylaşılan monitöre eşlenir. Yerel kullanıcı fareyi oynatınca
// uzaktaki 2 sn bekler. Bitince basılı kalan tuş/düğme bırakılır.

import (
	"math"
	"strings"
	"time"
	"unicode/utf16"
	"unsafe"

	"golang.org/x/sys/windows"
)

var vkNames = map[string]uint16{"enter": 0x0D, "return": 0x0D, "tab": 0x09, "esc": 0x1B, "space": 0x20, "backspace": 0x08, "delete": 0x2E, "del": 0x2E,
	"home": 0x24, "end": 0x23, "pageup": 0x21, "pagedown": 0x22, "up": 0x26, "down": 0x28, "left": 0x25, "right": 0x27,
	"ctrl": 0x11, "alt": 0x12, "shift": 0x10, "win": 0x5B, "meta": 0x5B, "menu": 0x5D, "printscreen": 0x2C, "insert": 0x2D, "capslock": 0x14,
	"f1": 0x70, "f2": 0x71, "f3": 0x72, "f4": 0x73, "f5": 0x74, "f6": 0x75, "f7": 0x76, "f8": 0x77, "f9": 0x78, "f10": 0x79, "f11": 0x7A, "f12": 0x7B}

var extKeys = map[uint16]bool{0x21: true, 0x22: true, 0x23: true, 0x24: true, 0x25: true, 0x26: true, 0x27: true, 0x28: true, 0x2D: true, 0x2E: true, 0x5B: true, 0x5D: true}

func keyName(n string) string {
	switch n {
	case "ContextMenu":
		return "menu"
	case "AltGraph":
		return "alt"
	case "OS":
		return "win"
	case " ":
		return "space"
	}
	k := strings.ToLower(strings.ReplaceAll(n, " ", ""))
	k = strings.ReplaceAll(k, "arrow", "")
	k = strings.ReplaceAll(k, "control", "ctrl")
	switch k {
	case "escape":
		return "esc"
	case "pgup":
		return "pageup"
	case "pgdn":
		return "pagedown"
	}
	return k
}

func vkOf(n string) (uint16, bool) {
	k := keyName(n)
	if v, ok := vkNames[k]; ok {
		return v, true
	}
	r := []rune(k)
	if len(r) == 1 {
		c := r[0]
		if c < 128 && (c >= 'a' && c <= 'z' || c >= '0' && c <= '9') {
			return uint16(strings.ToUpper(string(c))[0]), true
		}
		if v, _, _ := pVkKeyScanW.Call(uintptr(c)); v&0xFF != 0xFF { // Türkçe klavye düzeni (ö, ç, ş…)
			return uint16(v & 0xFF), true
		}
	}
	return 0, false
}

func kb(vk uint16, up bool, scan uint16, uni bool) inputK {
	var f uint32
	if up {
		f |= 2
	}
	if uni {
		f |= 4
	}
	if extKeys[vk] {
		f |= 1
	}
	return inputK{Type: 1, Ki: keybdInput{Vk: vk, Scan: scan, Flags: f}}
}

func sendK(items []inputK) {
	if len(items) > 0 {
		pSendInput.Call(uintptr(len(items)), uintptr(unsafe.Pointer(&items[0])), unsafe.Sizeof(inputK{}))
	}
}

func sendM(flags, data uint32) {
	in := inputM{Type: 0, Mi: mouseInput{Flags: flags, Data: data}}
	pSendInput.Call(1, uintptr(unsafe.Pointer(&in)), unsafe.Sizeof(inputM{}))
}

func typeText(s string) {
	var items []inputK
	for _, ch := range s {
		if ch == '\r' {
			continue
		}
		if ch == '\n' {
			items = append(items, kb(0x0D, false, 0, false), kb(0x0D, true, 0, false))
			continue
		}
		for _, cu := range utf16.Encode([]rune{ch}) {
			items = append(items, kb(0, false, cu, true), kb(0, true, cu, true))
		}
	}
	sendK(items)
}

type monInfo struct {
	r    rect
	prim bool
}

var monList []monInfo
var monCb uintptr

func monitors() []monInfo {
	monList = nil
	if monCb == 0 {
		monCb = windows.NewCallback(func(h, _, _, _ uintptr) uintptr {
			mi := monitorInfo{Size: uint32(unsafe.Sizeof(monitorInfo{}))}
			if r, _, _ := pGetMonitorInfoW.Call(h, uintptr(unsafe.Pointer(&mi))); r != 0 {
				monList = append(monList, monInfo{mi.Monitor, mi.Flags&1 != 0})
			}
			return 1
		})
	}
	pEnumDisplayMonitors.Call(0, 0, monCb, 0)
	return monList
}

type remoteCtl struct {
	on    bool
	r     rect
	last  *point
	pause time.Time
	btn   map[int]bool
	keys  map[uint16]bool
}

var rc = &remoteCtl{btn: map[int]bool{}, keys: map[uint16]bool{}}

// start: paylaşılan görüntünün boyutuna (w×h) en uygun monitör
func (c *remoteCtl) start(w, h float64) {
	c.stop()
	ms := monitors()
	if len(ms) == 0 {
		sw, _, _ := pGetSystemMetrics.Call(0)
		sh, _, _ := pGetSystemMetrics.Call(1)
		ms = []monInfo{{rect{0, 0, int32(sw), int32(sh)}, true}}
	}
	ar := 0.0
	if w > 0 && h > 0 {
		ar = w / h
	}
	best, bs := ms[0], math.MaxFloat64
	for _, m := range ms {
		mw, mh := float64(m.r.R-m.r.L), float64(m.r.B-m.r.T)
		s := 0.0
		if !(mw == w && mh == h) {
			s += 100
		}
		if ar > 0 {
			s += math.Abs(mw/math.Max(mh, 1) - ar)
		}
		if !m.prim {
			s += 0.001
		}
		if s < bs {
			best, bs = m, s
		}
	}
	c.r, c.on, c.last, c.pause = best.r, true, nil, time.Time{}
}

func (c *remoteCtl) stop() {
	if c.on {
		var items []inputK
		for v := range c.keys {
			items = append(items, kb(v, true, 0, false))
		}
		sendK(items)
		ups := map[int]uint32{1: 0x4, 2: 0x10, 4: 0x40}
		for b := range c.btn {
			sendM(ups[b], 0)
		}
	}
	c.on = false
	c.btn = map[int]bool{}
	c.keys = map[uint16]bool{}
}

func clamp01(v float64) float64 { return math.Max(0, math.Min(1, v)) }

func (c *remoteCtl) xy(x, y float64) (int32, int32) {
	w, h := float64(c.r.R-c.r.L), float64(c.r.B-c.r.T)
	return c.r.L + int32(clamp01(x)*(w-1)), c.r.T + int32(clamp01(y)*(h-1))
}

// local: imleç bizim koyduğumuz yerde değilse yerel kullanıcı oynatmıştır → 2 sn ona bırak
func (c *remoteCtl) local() bool {
	if c.last == nil {
		return false
	}
	p := cursorPos()
	if abs32(p.X-c.last.X)+abs32(p.Y-c.last.Y) > 24 {
		c.pause = time.Now().Add(2 * time.Second)
		c.last = &p
		return true
	}
	return false
}

func abs32(v int32) int32 {
	if v < 0 {
		return -v
	}
	return v
}

func (c *remoteCtl) do(e string, x, y float64, b int, dy float64, k, text string) {
	if !c.on || time.Now().Before(c.pause) {
		return
	}
	if (e == "mv" || e == "dn" || e == "up" || e == "wh") && c.local() {
		return
	}
	if e == "mv" || e == "dn" || e == "up" {
		px, py := c.xy(x, y)
		pSetCursorPos.Call(uintptr(px), uintptr(py))
		c.last = &point{px, py}
	}
	switch e {
	case "dn", "up":
		bb := map[int]int{0: 1, 1: 4, 2: 2}[b]
		if bb == 0 {
			bb = 1
		}
		fl := map[int][2]uint32{1: {0x2, 0x4}, 2: {0x8, 0x10}, 4: {0x20, 0x40}}[bb]
		if e == "dn" {
			sendM(fl[0], 0)
			c.btn[bb] = true
		} else {
			sendM(fl[1], 0)
			delete(c.btn, bb)
		}
	case "wh":
		d := int32(math.Max(-1200, math.Min(1200, -dy)))
		if d != 0 {
			sendM(0x800, uint32(d))
		}
	case "kd", "ku":
		v, ok := vkOf(k)
		if !ok {
			return
		}
		sendK([]inputK{kb(v, e == "ku", 0, false)})
		if e == "kd" {
			c.keys[v] = true
		} else {
			delete(c.keys, v)
		}
	case "tx":
		r := []rune(text)
		if len(r) > 8 {
			r = r[:8]
		}
		typeText(string(r))
	}
}
