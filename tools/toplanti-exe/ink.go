package main

// Ekrana çiz (Jarvis'siz): Toplantı açıkken her yerden Ctrl+Alt+D. Gerçek ekranın üstünde saydam katman —
// ekranını paylaşırken karşı taraf da görür. Çizimler hiçbir yere gönderilmez/kaydedilmez.
// Üç pencere: çizim katmanı (renk anahtarlı saydam, tıklamaları geçirir), yakalayıcı (neredeyse görünmez,
// fareyi yakalar — “Fare” kipinde gizlenir, tıklamalar alttaki uygulamaya geçer) ve araç çubuğu.

import (
	"strconv"
	"strings"
	"time"
	"unicode/utf8"
	"unsafe"

	"golang.org/x/sys/windows"
)

var inkCols = []string{"#FF4D4F", "#FFC53D", "#4ADE80", "#5B9DFF", "#FFFFFF", "#16161A"}

const inkKey = 0x00FF00FF // magenta: saydam sayılan renk (çizgi renklerinde yok)

type stroke struct {
	col  uint32
	w    int32
	pts  []point
	done time.Time
}

type barItem struct {
	kind string // col, undo, clear, fade, mouse, close
	val  string
	r    rect
}

var ink = struct {
	on, fade, mouse bool
	col             string
	strokes         []*stroke
	cur             *stroke
	mon             rect
	dpi             uint32
	inkW, catchW    uintptr
	barW            uintptr
	memDC, memBmp   uintptr
	oldBmp          uintptr
	cw, ch          int32
	items           []barItem
	hover           int
	drag            *point
	fwd             bool // yakalayıcıya düşen tıklama çubuğa iletiliyor (bırakana kadar)
	hk              string
	emit            func(map[string]any)
}{col: inkCols[0], hover: -1}

func inkState() map[string]any {
	return map[string]any{"t": "drawst", "on": ink.on, "fade": ink.fade, "col": ink.col, "hk": ink.hk, "mouse": ink.mouse}
}

func inkNotify() {
	if ink.emit != nil {
		ink.emit(inkState())
	}
}

func hexCol(h string) uint32 {
	h = strings.TrimPrefix(h, "#")
	if len(h) != 6 {
		return rgb(255, 77, 79)
	}
	v, err := strconv.ParseUint(h, 16, 32)
	if err != nil {
		return rgb(255, 77, 79)
	}
	return rgb(byte(v>>16), byte(v>>8), byte(v))
}

func sc(v int32) int32 { return v * int32(ink.dpi) / 96 }

var inkClassesDone bool

func inkClasses() {
	if inkClassesDone {
		return
	}
	inkClassesDone = true
	registerClass("ToplantiInk", windows.NewCallback(inkProc), loadCursor(32512))
	registerClass("ToplantiInkCatch", windows.NewCallback(catchProc), loadCursor(32515)) // artı imleci
	registerClass("ToplantiInkBar", windows.NewCallback(barProc), loadCursor(32512))
}

func mkWin(cls string, ex uintptr) uintptr {
	h, _, _ := pCreateWindowExW.Call(ex, uintptr(unsafe.Pointer(u16(cls))), uintptr(unsafe.Pointer(u16("Toplantı çizim"))),
		wsPopup, 0, 0, 10, 10, 0, 0, hinst(), 0)
	return h
}

func inkCreate() {
	inkClasses()
	if ink.inkW != 0 {
		return
	}
	ink.inkW = mkWin("ToplantiInk", wsExLayered|wsExTopmost|wsExToolwindow|wsExTransparent|wsExNoActivate)
	pSetLayeredWindowAttribs.Call(ink.inkW, inkKey, 255, 1) // LWA_COLORKEY
	ink.catchW = mkWin("ToplantiInkCatch", wsExLayered|wsExTopmost|wsExToolwindow)
	pSetLayeredWindowAttribs.Call(ink.catchW, 0, 1, 2) // LWA_ALPHA 1/255: görünmez ama fareyi yakalar
	ink.barW = mkWin("ToplantiInkBar", wsExTopmost|wsExToolwindow|wsExNoActivate)
}

func place(h uintptr, x, y, w, hh int32, flags uintptr) {
	pSetWindowPos.Call(h, ^uintptr(0), uintptr(x), uintptr(y), uintptr(w), uintptr(hh), flags) // HWND_TOPMOST
}

func inkCanvas() {
	w, h := ink.mon.R-ink.mon.L, ink.mon.B-ink.mon.T
	if ink.memDC != 0 && w == ink.cw && h == ink.ch {
		return
	}
	if ink.memDC != 0 {
		pSelectObject.Call(ink.memDC, ink.oldBmp)
		pDeleteObject.Call(ink.memBmp)
		pDeleteDC.Call(ink.memDC)
	}
	sdc, _, _ := pGetDC.Call(0)
	ink.memDC, _, _ = pCreateCompatibleDC.Call(sdc)
	ink.memBmp, _, _ = pCreateCompatibleBitmap.Call(sdc, uintptr(w), uintptr(h))
	pReleaseDC.Call(0, sdc)
	ink.oldBmp, _, _ = pSelectObject.Call(ink.memDC, ink.memBmp)
	ink.cw, ink.ch = w, h
}

func inkShow(on bool) {
	if on == ink.on {
		return
	}
	if !on {
		ink.on, ink.cur, ink.strokes, ink.mouse, ink.drag, ink.fwd = false, nil, nil, false, nil, false
		for _, h := range []uintptr{ink.barW, ink.catchW, ink.inkW} {
			if h != 0 {
				pShowWindow.Call(h, swHide)
			}
		}
		pKillTimer.Call(ink.inkW, 1)
		inkNotify()
		return
	}
	inkCreate()
	ink.mon, ink.dpi = monitorAt(cursorPos())
	if ink.dpi < 96 {
		ink.dpi = 96
	}
	inkCanvas()
	ink.on, ink.mouse, ink.strokes, ink.cur = true, false, nil, nil
	inkRedraw()
	w, h := ink.mon.R-ink.mon.L, ink.mon.B-ink.mon.T
	place(ink.inkW, ink.mon.L, ink.mon.T, w, h, 0x0040|0x0010) // SHOWWINDOW|NOACTIVATE
	place(ink.catchW, ink.mon.L, ink.mon.T, w, h, 0x0040)      // SHOWWINDOW
	barLayout()
	bw, bh := barSize()
	place(ink.barW, ink.mon.L+(w-bw)/2, ink.mon.T+sc(18), bw, bh, 0x0040|0x0010)
	pSetForegroundWindow.Call(ink.catchW)
	barTop() // öne gelen yakalayıcı çubuğun üstüne çıkıyordu → Kapat'a basınca çiziyordu
	pSetTimer.Call(ink.inkW, 1, 100, 0)
	inkNotify()
}

func inkSetMouse(m bool) {
	if !ink.on {
		return
	}
	ink.mouse = m
	if m {
		pShowWindow.Call(ink.catchW, swHide)
	} else {
		pShowWindow.Call(ink.catchW, swShow)
		pSetForegroundWindow.Call(ink.catchW)
		barTop() // çubuk yine en üstte (öne getirmeden SONRA — yoksa yakalayıcı üstüne çıkar)
	}
	barPaint()
	inkNotify()
}

func penFor(s *stroke) uintptr {
	lb := logBrush{Style: 0, Color: s.col}
	p, _, _ := pExtCreatePen.Call(0x10000, uintptr(s.w), uintptr(unsafe.Pointer(&lb)), 0, 0) // PS_GEOMETRIC|SOLID|ROUND
	return p
}

func drawStroke(dc uintptr, s *stroke) {
	if len(s.pts) == 1 {
		br, _, _ := pCreateSolidBrush.Call(uintptr(s.col))
		np, _, _ := pGetStockObject.Call(8) // NULL_PEN
		ob, _, _ := pSelectObject.Call(dc, br)
		op, _, _ := pSelectObject.Call(dc, np)
		p, r := s.pts[0], s.w/2+1
		pEllipse.Call(dc, uintptr(p.X-r), uintptr(p.Y-r), uintptr(p.X+r), uintptr(p.Y+r))
		pSelectObject.Call(dc, ob)
		pSelectObject.Call(dc, op)
		pDeleteObject.Call(br)
		return
	}
	pen := penFor(s)
	op, _, _ := pSelectObject.Call(dc, pen)
	pPolyline.Call(dc, uintptr(unsafe.Pointer(&s.pts[0])), uintptr(len(s.pts)))
	pSelectObject.Call(dc, op)
	pDeleteObject.Call(pen)
}

func inkRedraw() {
	if ink.memDC == 0 {
		return
	}
	br, _, _ := pCreateSolidBrush.Call(inkKey)
	r := rect{0, 0, ink.cw, ink.ch}
	pFillRect.Call(ink.memDC, uintptr(unsafe.Pointer(&r)), br)
	pDeleteObject.Call(br)
	for _, s := range ink.strokes {
		drawStroke(ink.memDC, s)
	}
	if ink.cur != nil {
		drawStroke(ink.memDC, ink.cur)
	}
	pInvalidateRect.Call(ink.inkW, 0, 0)
}

func inkProc(h, msg, wp, lp uintptr) uintptr {
	switch msg {
	case wmPaint:
		var ps paintStruct
		dc, _, _ := pBeginPaint.Call(h, uintptr(unsafe.Pointer(&ps)))
		r := ps.RcPaint
		if ink.memDC != 0 {
			pBitBlt.Call(dc, uintptr(r.L), uintptr(r.T), uintptr(r.R-r.L), uintptr(r.B-r.T), ink.memDC, uintptr(r.L), uintptr(r.T), 0x00CC0020)
		}
		pEndPaint.Call(h, uintptr(unsafe.Pointer(&ps)))
		return 0
	case wmEraseBkgnd:
		return 1
	case wmTimer:
		if ink.fade && len(ink.strokes) > 0 { // lazer kalem: biten çizgi 3 sn sonra kaybolur
			keep := ink.strokes[:0]
			for _, s := range ink.strokes {
				if time.Since(s.done) < 3*time.Second {
					keep = append(keep, s)
				}
			}
			if len(keep) != len(ink.strokes) {
				ink.strokes = keep
				inkRedraw()
			}
		}
		return 0
	}
	r, _, _ := pDefWindowProcW.Call(h, msg, wp, lp)
	return r
}

func lpXY(lp uintptr) (int32, int32) {
	return int32(int16(lp & 0xFFFF)), int32(int16((lp >> 16) & 0xFFFF))
}

func inkUndo() {
	if len(ink.strokes) > 0 {
		ink.strokes = ink.strokes[:len(ink.strokes)-1]
		inkRedraw()
	}
}

func inkClear() { ink.strokes = nil; ink.cur = nil; inkRedraw() }

func inkSetCol(c string) { ink.col = c; barPaint(); inkNotify() }

func inkSetFade(f bool) {
	ink.fade = f
	now := time.Now()
	for _, s := range ink.strokes {
		s.done = now
	}
	barPaint()
	inkNotify()
}

// barTop: çubuğu yerinden oynatmadan en üste alır (etkinleştirmeden).
func barTop() {
	if ink.barW != 0 {
		place(ink.barW, 0, 0, 0, 0, 0x0001|0x0002|0x0010) // NOSIZE|NOMOVE|NOACTIVATE
	}
}

// inBar: yakalayıcının istemci noktası çubuğun üstüne düşüyorsa çubuğun istemci koordinatı.
func inBar(x, y int32) (int32, int32, bool) {
	if ink.barW == 0 {
		return 0, 0, false
	}
	var r rect
	pGetWindowRect.Call(ink.barW, uintptr(unsafe.Pointer(&r)))
	sx, sy := x+ink.mon.L, y+ink.mon.T
	if sx < r.L || sx >= r.R || sy < r.T || sy >= r.B {
		return 0, 0, false
	}
	return sx - r.L, sy - r.T, true
}

func mkLP(x, y int32) uintptr { return uintptr(uint32(uint16(x)) | uint32(uint16(y))<<16) }

func catchProc(h, msg, wp, lp uintptr) uintptr {
	/* Yedek: yakalayıcı bir şekilde çubuğun üstünde kalırsa (başka pencere sırayı bozarsa),
	   çubuğun alanındaki tıklama çizgi olmasın — çubuğa gitsin (Kapat her zaman çalışsın). */
	if ink.cur == nil && (msg == wmLButtonDown || msg == wmLButtonUp || msg == wmMouseMove) {
		x, y := lpXY(lp)
		if bx, by, ok := inBar(x, y); ok || (ink.fwd && msg != wmMouseMove) {
			if msg == wmLButtonDown {
				ink.fwd = true
				barTop()
			}
			if msg == wmLButtonUp {
				ink.fwd = false
			}
			if !ok { // bırakma çubuğun dışında: yine de çubuğa bildir (sürükleme biter)
				var r rect
				pGetWindowRect.Call(ink.barW, uintptr(unsafe.Pointer(&r)))
				bx, by = x+ink.mon.L-r.L, y+ink.mon.T-r.T
			}
			return barProc(ink.barW, msg, wp, mkLP(bx, by))
		}
	}
	switch msg {
	case wmLButtonDown:
		x, y := lpXY(lp)
		ink.cur = &stroke{col: hexCol(ink.col), w: sc(5), pts: []point{{x, y}}}
		pSetCapture.Call(h)
		inkSegment(ink.cur, 0)
		return 0
	case wmMouseMove:
		if ink.cur != nil && wp&1 != 0 {
			x, y := lpXY(lp)
			l := ink.cur.pts[len(ink.cur.pts)-1]
			if abs32(x-l.X)+abs32(y-l.Y) >= 2 {
				ink.cur.pts = append(ink.cur.pts, point{x, y})
				inkSegment(ink.cur, len(ink.cur.pts)-2)
			}
		}
		return 0
	case wmLButtonUp:
		pReleaseCapture.Call()
		if ink.cur != nil {
			ink.cur.done = time.Now()
			ink.strokes = append(ink.strokes, ink.cur)
			ink.cur = nil
		}
		return 0
	case wmRButtonUp:
		inkUndo()
		return 0
	case wmKeyDown, wmSysKeyDown:
		ctrl, _, _ := pGetKeyState.Call(0x11)
		switch k := wp; {
		case k == 0x1B:
			inkShow(false)
		case k >= '1' && k <= '6':
			inkSetCol(inkCols[k-'1'])
		case k == 'Z' && int16(ctrl) < 0:
			inkUndo()
		case k == 'C':
			inkClear()
		case k == 'F':
			inkSetFade(!ink.fade)
		case k == 'M':
			inkSetMouse(true)
		}
		return 0
	case wmEraseBkgnd:
		return 1
	case wmPaint:
		var ps paintStruct
		dc, _, _ := pBeginPaint.Call(h, uintptr(unsafe.Pointer(&ps)))
		br, _, _ := pGetStockObject.Call(4) // BLACK_BRUSH
		pFillRect.Call(dc, uintptr(unsafe.Pointer(&ps.RcPaint)), br)
		pEndPaint.Call(h, uintptr(unsafe.Pointer(&ps)))
		return 0
	}
	r, _, _ := pDefWindowProcW.Call(h, msg, wp, lp)
	return r
}

// inkSegment: sadece yeni parçayı tuvale çizer ve o bölgeyi yeniler (4K ekranda da akıcı)
func inkSegment(s *stroke, from int) {
	if ink.memDC == 0 {
		return
	}
	seg := &stroke{col: s.col, w: s.w, pts: s.pts[from:]}
	drawStroke(ink.memDC, seg)
	r := rect{1 << 30, 1 << 30, -(1 << 30), -(1 << 30)}
	for _, p := range seg.pts {
		r.L, r.T = min(r.L, p.X), min(r.T, p.Y)
		r.R, r.B = max(r.R, p.X), max(r.B, p.Y)
	}
	pad := s.w + 2
	r = rect{r.L - pad, r.T - pad, r.R + pad, r.B + pad}
	pInvalidateRect.Call(ink.inkW, uintptr(unsafe.Pointer(&r)), 0)
}

// ── araç çubuğu ──
var barLabels = []struct{ kind, text string }{{"undo", "Geri al"}, {"clear", "Temizle"}, {"fade", "Solsun"}, {"mouse", "Fare"}, {"close", "Kapat"}}

func barLayout() {
	ink.items = ink.items[:0]
	x := sc(30) // solda tutamak
	h := sc(48)
	for _, c := range inkCols {
		d := sc(26)
		ink.items = append(ink.items, barItem{"col", c, rect{x, (h - d) / 2, x + d, (h + d) / 2}})
		x += d + sc(8)
	}
	x += sc(8)
	for _, b := range barLabels {
		w := sc(20) + int32(utf8.RuneCountInString(b.text))*sc(8)
		ink.items = append(ink.items, barItem{b.kind, "", rect{x, sc(8), x + w, h - sc(8)}})
		x += w + sc(4)
	}
}

func barSize() (int32, int32) {
	if len(ink.items) == 0 {
		return sc(200), sc(48)
	}
	return ink.items[len(ink.items)-1].r.R + sc(10), sc(48)
}

func barPaint() {
	if ink.barW != 0 {
		pInvalidateRect.Call(ink.barW, 0, 0)
	}
}

func barHit(x, y int32) int {
	for i, it := range ink.items {
		if x >= it.r.L && x < it.r.R && y >= it.r.T && y < it.r.B {
			return i
		}
	}
	return -1
}

func fillRound(dc uintptr, r rect, rad int32, col uint32) {
	br, _, _ := pCreateSolidBrush.Call(uintptr(col))
	np, _, _ := pGetStockObject.Call(8)
	ob, _, _ := pSelectObject.Call(dc, br)
	op, _, _ := pSelectObject.Call(dc, np)
	pRoundRect.Call(dc, uintptr(r.L), uintptr(r.T), uintptr(r.R+1), uintptr(r.B+1), uintptr(rad), uintptr(rad))
	pSelectObject.Call(dc, ob)
	pSelectObject.Call(dc, op)
	pDeleteObject.Call(br)
}

func barProc(h, msg, wp, lp uintptr) uintptr {
	switch msg {
	case wmMouseActivate:
		return 3 // MA_NOACTIVATE: çubuğa basınca çizim katmanı klavyeyi kaybetmesin
	case wmEraseBkgnd:
		return 1
	case wmPaint:
		var ps paintStruct
		sdc, _, _ := pBeginPaint.Call(h, uintptr(unsafe.Pointer(&ps)))
		w, hh := barSize()
		dc, _, _ := pCreateCompatibleDC.Call(sdc)
		bmp, _, _ := pCreateCompatibleBitmap.Call(sdc, uintptr(w), uintptr(hh))
		ob, _, _ := pSelectObject.Call(dc, bmp)
		bg := rgb(28, 28, 33)
		all := rect{0, 0, w, hh}
		br, _, _ := pCreateSolidBrush.Call(uintptr(bg))
		pFillRect.Call(dc, uintptr(unsafe.Pointer(&all)), br)
		pDeleteObject.Call(br)
		// tutamak (sürükle)
		for i := int32(0); i < 3; i++ {
			for j := int32(0); j < 2; j++ {
				fillRound(dc, rect{sc(11) + j*sc(6), sc(17) + i*sc(6), sc(14) + j*sc(6), sc(20) + i*sc(6)}, sc(3), rgb(110, 110, 120))
			}
		}
		font, _, _ := pCreateFontW.Call(uintptr(-sc(14)), 0, 0, 0, 500, 0, 0, 0, 1, 0, 0, 5, 0, uintptr(unsafe.Pointer(u16("Segoe UI"))))
		of, _, _ := pSelectObject.Call(dc, font)
		pSetBkMode.Call(dc, 1)
		for i, it := range ink.items {
			r := it.r
			switch it.kind {
			case "col":
				if it.val == ink.col {
					fillRound(dc, rect{r.L - sc(3), r.T - sc(3), r.R + sc(3), r.B + sc(3)}, r.R-r.L+sc(6), rgb(245, 245, 248))
					fillRound(dc, rect{r.L - sc(1), r.T - sc(1), r.R + sc(1), r.B + sc(1)}, r.R-r.L+sc(2), bg)
				}
				fillRound(dc, rect{r.L + sc(2), r.T + sc(2), r.R - sc(2), r.B - sc(2)}, r.R-r.L, hexCol(it.val))
				if it.val == "#16161A" {
					pen, _, _ := pCreatePen.Call(0, 1, uintptr(rgb(90, 90, 100)))
					op, _, _ := pSelectObject.Call(dc, pen)
					nb, _, _ := pGetStockObject.Call(5) // NULL_BRUSH
					obb, _, _ := pSelectObject.Call(dc, nb)
					pEllipse.Call(dc, uintptr(r.L+sc(2)), uintptr(r.T+sc(2)), uintptr(r.R-sc(2)), uintptr(r.B-sc(2)))
					pSelectObject.Call(dc, op)
					pSelectObject.Call(dc, obb)
					pDeleteObject.Call(pen)
				}
			default:
				on := (it.kind == "fade" && ink.fade) || (it.kind == "mouse" && ink.mouse)
				if on {
					fillRound(dc, r, sc(10), rgb(91, 157, 255))
				} else if i == ink.hover {
					fillRound(dc, r, sc(10), rgb(52, 52, 60))
				}
				txt := ""
				for _, b := range barLabels {
					if b.kind == it.kind {
						txt = b.text
					}
				}
				tc := rgb(236, 236, 240)
				if it.kind == "close" && i == ink.hover {
					fillRound(dc, r, sc(10), rgb(220, 60, 64))
				}
				pSetTextColor.Call(dc, uintptr(tc))
				t := windows.StringToUTF16(txt)
				rr := r
				pDrawTextW.Call(dc, uintptr(unsafe.Pointer(&t[0])), uintptr(len(t)-1), uintptr(unsafe.Pointer(&rr)), 0x1|0x4|0x20) // ORTA|DİKEY ORTA|TEK SATIR
			}
		}
		pSelectObject.Call(dc, of)
		pDeleteObject.Call(font)
		pBitBlt.Call(sdc, 0, 0, uintptr(w), uintptr(hh), dc, 0, 0, 0x00CC0020)
		pSelectObject.Call(dc, ob)
		pDeleteObject.Call(bmp)
		pDeleteDC.Call(dc)
		pEndPaint.Call(h, uintptr(unsafe.Pointer(&ps)))
		return 0
	case wmMouseMove:
		x, y := lpXY(lp)
		if ink.drag != nil {
			p := cursorPos()
			w, hh := barSize()
			place(h, p.X-ink.drag.X, p.Y-ink.drag.Y, w, hh, 0x0010)
			return 0
		}
		trackLeave(h)
		if i := barHit(x, y); i != ink.hover {
			ink.hover = i
			barPaint()
		}
		return 0
	case wmLButtonDown:
		x, y := lpXY(lp)
		if barHit(x, y) < 0 { // boş yer / tutamak → sürükle
			ink.drag = &point{x, y}
			pSetCapture.Call(h)
		}
		return 0
	case wmLButtonUp:
		if ink.drag != nil {
			ink.drag = nil
			pReleaseCapture.Call()
			return 0
		}
		x, y := lpXY(lp)
		i := barHit(x, y)
		if i < 0 {
			return 0
		}
		switch it := ink.items[i]; it.kind {
		case "col":
			inkSetCol(it.val)
		case "undo":
			inkUndo()
		case "clear":
			inkClear()
		case "fade":
			inkSetFade(!ink.fade)
		case "mouse":
			inkSetMouse(!ink.mouse)
		case "close":
			inkShow(false)
		}
		return 0
	case 0x02A3: // WM_MOUSELEAVE
		ink.hover = -1
		barPaint()
		return 0
	}
	r, _, _ := pDefWindowProcW.Call(h, msg, wp, lp)
	return r
}
