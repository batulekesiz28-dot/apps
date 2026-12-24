package main

// Yüzen görüşme adası ve kısa tuş işareti (2026-12-24). Görüntüyü sayfa çizer (yazı tipi, emoji, fotoğraf, yumuşak kenar onda hazır),
// PNG olarak yollar; burası sadece ekranın üstüne koyar (UpdateLayeredWindow, piksel saydamlığı). Hiçbir programa kod sokulmaz,
// sıradan bir “hep üstte” pencere: pencereli/kenarlıksız oyunda görünür, tam ekranı tek başına alan oyunda görünmeyebilir.
// Ekran paylaşımında ve kayıtta görünmez (WDA_EXCLUDEFROMCAPTURE).
//   sayfa → {t:'isl',on:true|false} görüşme başladı/bitti (ya da ada kapalı) · {t:'isl',img,big,rc:[{x,y,w,h,e}]} yeni görüntü
//   burası → {t:'isl',vis:1,s:<ölçek>} göster, görüntü yolla · {vis:0} · {e:'mic'|'hang'|'open'}
//   sayfa → {t:'hud',img,ms} · saydam, tıklama geçirir, kendiliğinden kaybolur

import (
	"bytes"
	"encoding/base64"
	"fmt"
	"image"
	"image/draw"
	"image/png"
	"os"
	"path/filepath"
	"unsafe"
)

var (
	pUpdateLayered   = user32.NewProc("UpdateLayeredWindow")
	pSetWinAffinity  = user32.NewProc("SetWindowDisplayAffinity")
	pSysParamsInfo   = user32.NewProc("SystemParametersInfoW")
	wmMouseLeaveMsg  = uintptr(0x02A3)
	wmCaptureChanged = uintptr(0x0215)
)

type pic struct {
	w, h int32
	px   []byte // BGRA, saydamlıkla çarpılmış
}

func decodePic(b64 string) *pic {
	if len(b64) < 32 || len(b64) > 3<<20 {
		return nil
	}
	b, err := base64.StdEncoding.DecodeString(b64)
	if err != nil {
		return nil
	}
	if c, err := png.DecodeConfig(bytes.NewReader(b)); err != nil || c.Width < 1 || c.Height < 1 || c.Width > 2400 || c.Height > 900 {
		return nil
	}
	im, err := png.Decode(bytes.NewReader(b))
	if err != nil {
		return nil
	}
	r := im.Bounds()
	q := image.NewRGBA(image.Rect(0, 0, r.Dx(), r.Dy())) // image.RGBA zaten çarpılmış tutar
	draw.Draw(q, q.Bounds(), im, r.Min, draw.Src)
	for i := 0; i+3 < len(q.Pix); i += 4 {
		q.Pix[i], q.Pix[i+2] = q.Pix[i+2], q.Pix[i]
	}
	return &pic{int32(r.Dx()), int32(r.Dy()), q.Pix}
}

type sizeL struct{ W, H int32 }

// layPaint: görüntüyü pencereye koyar; hot verilirse o yuvarlak düğme hafifçe aydınlanır
func layPaint(h uintptr, p *pic, x, y int32, alpha byte, hot *islRect) {
	hd := bmiHeader{W: p.w, H: -p.h, Planes: 1, Bits: 32}
	hd.Size = uint32(unsafe.Sizeof(hd))
	var bits unsafe.Pointer
	dc, _, _ := pCreateCompatibleDC.Call(0)
	defer pDeleteDC.Call(dc)
	bmp, _, _ := pCreateDIBSection.Call(dc, uintptr(unsafe.Pointer(&hd)), 0, uintptr(unsafe.Pointer(&bits)), 0, 0)
	if bmp == 0 || bits == nil {
		return
	}
	defer pDeleteObject.Call(bmp)
	dst := unsafe.Slice((*byte)(bits), len(p.px))
	copy(dst, p.px)
	if hot != nil {
		r := hot.W / 2
		for yy := max(0, hot.Y); yy < min(p.h, hot.Y+hot.H); yy++ {
			for xx := max(0, hot.X); xx < min(p.w, hot.X+hot.W); xx++ {
				if dx, dy := xx-hot.X-r, yy-hot.Y-r; dx*dx+dy*dy < r*r {
					o := (yy*p.w + xx) * 4
					for k := int32(0); k < 3; k++ {
						dst[o+k] += (dst[o+3] - min(dst[o+k], dst[o+3])) / 6
					}
				}
			}
		}
	}
	old, _, _ := pSelectObject.Call(dc, bmp)
	pt, sz, src := point{x, y}, sizeL{p.w, p.h}, point{}
	bf := uint32(alpha)<<16 | 1<<24 // AC_SRC_OVER, AC_SRC_ALPHA
	pUpdateLayered.Call(h, 0, uintptr(unsafe.Pointer(&pt)), uintptr(unsafe.Pointer(&sz)), dc, uintptr(unsafe.Pointer(&src)), 0, uintptr(unsafe.Pointer(&bf)), 2)
	pSelectObject.Call(dc, old)
}

func layMake(cls string, proc uintptr, ex uintptr) uintptr {
	registerClass(cls, proc, loadCursor(32649))
	h := mkWin(cls, wsExLayered|wsExTopmost|wsExToolwindow|wsExNoActivate|ex)
	if !devMode { // denemede ekran görüntüsünde görünsün
		pSetWinAffinity.Call(h, 0x11)
	}
	return h
}

func animOK() bool { // Windows › Erişilebilirlik › Animasyon efektleri
	on := int32(1)
	pSysParamsInfo.Call(0x1042, 0, uintptr(unsafe.Pointer(&on)), 0)
	return on != 0
}

type islRect struct {
	X int32  `json:"x"`
	Y int32  `json:"y"`
	W int32  `json:"w"`
	H int32  `json:"h"`
	E string `json:"e"`
}

var isl = struct {
	h          uintptr
	on         bool // görüşme sürüyor ve ada açık
	vis        bool // başka programdayız → görünmeli
	shown      bool
	small, big *pic
	rc         []islRect
	hover      bool
	hot        int
	alpha      int
	at         point // üst orta noktası (ekran pikseli)
	dpi        uint32
	down       *point
	base       point
	moved      bool
	tick       int
}{hot: -1}

func islFile() string { return filepath.Join(dataDir(), "ada.txt") }

func islMsg(m inMsg) {
	if m.On != nil {
		if *m.On {
			if isl.h == 0 {
				isl.h = layMake("ToplantiAda", newProc(islProc), 0)
				if b, err := os.ReadFile(islFile()); err != nil {
					isl.at = point{}
				} else if n, _ := fmt.Sscanf(string(b), "%d %d", &isl.at.X, &isl.at.Y); n != 2 {
					isl.at = point{}
				}
			}
			if !isl.on {
				isl.on = true
				pSetTimer.Call(isl.h, 1, 250, 0)
			}
		} else if isl.on {
			isl.on = false
			pKillTimer.Call(isl.h, 1)
			islHide()
		}
		return
	}
	if !isl.on {
		return
	}
	if p := decodePic(m.Img); p != nil {
		isl.small = p
	}
	if p := decodePic(m.Big); p != nil {
		isl.big, isl.rc = p, m.Rc
	}
	if isl.vis && isl.small != nil && isl.big != nil {
		if !isl.shown {
			isl.shown, isl.hover, isl.hot, isl.alpha = true, false, -1, 255
			if animOK() {
				isl.alpha = 0
				pSetTimer.Call(isl.h, 2, 15, 0)
			}
			islPaint()
			pShowWindow.Call(isl.h, swShowNA)
			return
		}
		islPaint()
	}
}

func islHide() {
	if isl.vis {
		isl.vis = false
		emit(map[string]any{"t": "isl", "vis": 0})
	}
	if isl.shown {
		isl.shown, isl.hover, isl.down = false, false, nil
		pShowWindow.Call(isl.h, swHide)
	}
	isl.small, isl.big = nil, nil // sonraki gösterimde eski süre görünmesin
}

func mainFront() (front, known bool) {
	fg, _, _ := pGetForegroundWindow.Call()
	if fg == 0 {
		return false, false
	}
	if fg != mainHwnd {
		return false, true
	}
	v, _, _ := pIsWindowVisible.Call(mainHwnd)
	i, _, _ := pIsIconic.Call(mainHwnd)
	return v != 0 && i == 0, true
}

func islTick() {
	front, known := mainFront()
	if !known {
		return
	}
	if front {
		if isl.vis && isl.down == nil {
			islHide()
		}
		return
	}
	if !isl.vis {
		isl.vis = true
		mon, dpi := monitorAt(isl.at)
		isl.dpi = dpi
		s := int32(dpi)
		if isl.at == (point{}) {
			isl.at = point{(mon.L + mon.R) / 2, mon.T + 10*s/96}
		}
		isl.at.X = min(max(isl.at.X, mon.L+60*s/96), mon.R-60*s/96)
		isl.at.Y = min(max(isl.at.Y, mon.T), mon.B-60*s/96)
		emit(map[string]any{"t": "isl", "vis": 1, "s": float64(dpi) / 96})
		return
	}
	if isl.tick++; isl.shown && isl.tick%8 == 0 { // başka “hep üstte” pencere önüne geçtiyse
		pSetWindowPos.Call(isl.h, ^uintptr(0), 0, 0, 0, 0, 0x1|0x2|0x10)
	}
}

func islPos(p *pic) (int32, int32) { return isl.at.X - p.w/2, isl.at.Y }

func islPaint() {
	p := isl.small
	var hot *islRect
	if isl.hover {
		p = isl.big
		if isl.hot >= 0 && isl.hot < len(isl.rc) {
			hot = &isl.rc[isl.hot]
		}
	}
	if p == nil {
		return
	}
	x, y := islPos(p)
	layPaint(isl.h, p, x, y, byte(isl.alpha), hot)
}

func islHit(x, y int32) int {
	for i, r := range isl.rc {
		if x >= r.X && x < r.X+r.W && y >= r.Y && y < r.Y+r.H {
			return i
		}
	}
	return -1
}

func islProc(h, msg, wp, lp uintptr) uintptr {
	switch msg {
	case wmMouseActivate:
		return 3 // MA_NOACTIVATE: oyun öndeki yerini kaybetmesin
	case wmTimer:
		switch wp {
		case 1:
			islTick()
		case 2: // belirme
			if isl.alpha += 32; isl.alpha >= 255 {
				isl.alpha = 255
				pKillTimer.Call(h, 2)
			}
			islPaint()
		case 3: // imleç çıktı
			pKillTimer.Call(h, 3)
			c := cursorPos()
			if isl.big != nil && isl.down == nil {
				x, y := islPos(isl.big)
				if c.X < x || c.X >= x+isl.big.w || c.Y < y || c.Y >= y+isl.big.h {
					isl.hover, isl.hot = false, -1
					islPaint()
				} else {
					pSetTimer.Call(h, 3, 300, 0)
				}
			}
		}
		return 0
	case wmMouseMove:
		if isl.down != nil {
			c := cursorPos()
			dx, dy := c.X-isl.down.X, c.Y-isl.down.Y
			if !isl.moved && dx*dx+dy*dy < 25 {
				return 0
			}
			isl.moved = true
			isl.at = point{isl.base.X + dx, isl.base.Y + dy}
			islPaint()
			return 0
		}
		if !isl.shown {
			return 0
		}
		if !isl.hover {
			isl.hover = true
			trackLeave(h)
			islPaint()
			return 0
		}
		trackLeave(h)
		if i := islHit(lpXY(lp)); i != isl.hot {
			isl.hot = i
			islPaint()
		}
		return 0
	case wmMouseLeaveMsg:
		pSetTimer.Call(h, 3, 300, 0)
		return 0
	case wmLButtonDown:
		c := cursorPos()
		isl.down, isl.base, isl.moved = &c, isl.at, false
		pSetCapture.Call(h)
		return 0
	case wmCaptureChanged:
		isl.down = nil
		return 0
	case wmLButtonUp:
		was, moved := isl.down != nil, isl.moved
		isl.down = nil
		pReleaseCapture.Call()
		if !was {
			return 0
		}
		if moved {
			_ = os.WriteFile(islFile(), []byte(fmt.Sprintf("%d %d", isl.at.X, isl.at.Y)), 0o644)
			pSetTimer.Call(h, 3, 300, 0)
			return 0
		}
		e := "open"
		if i := islHit(lpXY(lp)); isl.hover && i >= 0 {
			e = isl.rc[i].E
		}
		if e == "open" {
			showMain()
		}
		emit(map[string]any{"t": "isl", "e": e})
		return 0
	}
	r, _, _ := pDefWindowProcW.Call(h, msg, wp, lp)
	return r
}

// ── tuş işareti: “mikrofon açık/kapalı”, ekranın alt ortasında bir an ──
var hudW uintptr

func hudMsg(m inMsg) {
	if hudW == 0 {
		hudW = layMake("ToplantiIsaret", newProc(hudProc), wsExTransparent)
	}
	p := decodePic(m.Img)
	if p == nil || m.Ms <= 0 {
		pShowWindow.Call(hudW, swHide)
		return
	}
	mon, dpi := monitorAt(cursorPos())
	layPaint(hudW, p, (mon.L+mon.R-p.w)/2, mon.B-p.h-96*int32(dpi)/96, 255, nil)
	pShowWindow.Call(hudW, swShowNA)
	pSetTimer.Call(hudW, 1, uintptr(min(m.Ms, 600000)), 0)
}

func hudProc(h, msg, wp, lp uintptr) uintptr {
	if msg == wmTimer {
		pKillTimer.Call(h, 1)
		pShowWindow.Call(h, swHide)
		return 0
	}
	r, _, _ := pDefWindowProcW.Call(h, msg, wp, lp)
	return r
}
