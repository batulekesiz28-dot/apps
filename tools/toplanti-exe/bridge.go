package main

// Sayfa ↔ uygulama köprüsü. Toplantı'nın sayfası window.tpNative(JSON) çağırır; cevap mesaj listesi döner.
// Protokol Jarvis'in WebSocket'iyle aynı (hello/auth/ready, game, draw/drawst, rc) → sayfadaki kod iki yolu da kullanır.
// GÜVENLİK: sadece Toplantı'nın kendi adresi (appURL) çağırabilir; başka bir sayfa açılırsa köprü hiçbir şey yapmaz.

import (
	"encoding/json"
	"strings"
	"unsafe"
)

const appVer = "2026.12.26b"

var emitFn func(m map[string]any)

func emit(m map[string]any) {
	if emitFn != nil {
		emitFn(m)
	}
}

func originOK(src string) bool {
	if strings.HasPrefix(src, appURL) { // sadece Toplantı (hub'daki başka uygulamalar değil)
		return true
	}
	return devMode && (strings.HasPrefix(src, "http://127.0.0.1:") || strings.HasPrefix(src, "http://localhost:"))
}

type inMsg struct {
	T     string          `json:"t"`
	E     string          `json:"e"`
	On    *bool           `json:"on"`
	Q     any             `json:"q"`
	Set   map[string]any  `json:"set"`
	W     float64         `json:"w"`
	H     float64         `json:"h"`
	X     float64         `json:"x"`
	Y     float64         `json:"y"`
	B     int             `json:"b"`
	Dy    float64         `json:"dy"`
	K     string          `json:"k"`
	Text  string          `json:"text"`
	N     string          `json:"n"`
	Title string          `json:"title"`
	Body  string          `json:"body"`
	URL   string          `json:"url"`
	Call  bool            `json:"call"`
	Img   string          `json:"img"`
	Big   string          `json:"big"`
	Rc    []islRect       `json:"rc"`
	List  []hotKey        `json:"list"`
	Ms    int             `json:"ms"`
	Tag   string          `json:"tag"`
	Reply bool            `json:"reply"`
	Raw   json.RawMessage `json:"-"`
}

func handle(src, s string) []map[string]any {
	out := []map[string]any{}
	if !originOK(src) {
		return out
	}
	var m inMsg
	if json.Unmarshal([]byte(s), &m) != nil {
		return out
	}
	switch m.T {
	case "hello":
		out = append(out, map[string]any{"t": "hello", "v": appVer, "os": "windows", "native": true})
	case "auth":
		out = append(out, map[string]any{"t": "ready", "v": appVer})
	case "aud": // bilgisayar sesi seviyesi (audio.go) — {on:true|false}
		audSet(m.On != nil && *m.On)
		if m.On == nil || !*m.On {
			out = append(out, map[string]any{"t": "aud", "off": true})
		}
	case "game":
		out = append(out, map[string]any{"t": "game", "name": gameNow()})
	case "draw":
		if m.Set != nil {
			if v, ok := m.Set["fade"].(bool); ok {
				inkSetFade(v)
			}
			if v, ok := m.Set["col"].(string); ok {
				for _, c := range inkCols {
					if c == v {
						inkSetCol(c)
					}
				}
			}
		} else if m.Q == nil {
			on := !ink.on
			if m.On != nil {
				on = *m.On
			}
			inkShow(on)
		}
		out = append(out, inkState())
	case "rc":
		switch m.E {
		case "start":
			rc.start(m.W, m.H)
			rcBarShow(m.N)
		case "stop":
			rc.stop()
			rcBarShow("")
		default:
			rc.do(m.E, m.X, m.Y, m.B, m.Dy, m.K, m.Text)
		}
	case "notify":
		pageNotify(m)
	case "untoast":
		toastHide(m.Tag)
	case "win": // tek parça pencere (frame.go)
		out = append(out, winCmd(m)...)
	case "isl": // yüzen görüşme adası (layer.go)
		islMsg(m)
	case "hud":
		hudMsg(m)
	case "keys": // her yerden tuşlar (keys.go)
		keysSet(m.On != nil && *m.On, m.List)
	case "hiz": // her yerden hızlı mesaj tuşu (hiz.go)
		out = append(out, hizKey(m.List, src))
	case "badge": // okunmamış sayısı → görev çubuğu simgesi
		if n, ok := m.Q.(float64); ok {
			badgeSet(int(n))
		}
	case "restart": // quietRestart: sayfa boşta
		if v, _, _ := pIsWindowVisible.Call(mainHwnd); v == 0 && updReady != "" {
			mainW.Dispatch(func() { restart("--tray") })
		}
	case "focus":
		showMain()
	case "auto":
		if m.On != nil {
			setAutostart(*m.On)
		}
		out = append(out, map[string]any{"t": "auto", "on": autostartOn()})
	}
	return out
}

// ── uzaktan kontrol sürerken her zaman görünen kırmızı şerit (uygulama arkada olsa bile) ──
var rcBarW uintptr
var rcBarText string

func rcBarShow(name string) {
	if name == "" && !rc.on {
		if rcBarW != 0 {
			pShowWindow.Call(rcBarW, swHide)
		}
		return
	}
	if !rc.on {
		return
	}
	if rcBarW == 0 {
		registerClass("ToplantiRcBar", newProc(rcBarProc), loadCursor(32649)) // el imleci
		rcBarW = mkWin("ToplantiRcBar", wsExTopmost|wsExToolwindow|wsExNoActivate)
	}
	who := strings.TrimSpace(name)
	if r := []rune(who); len(r) > 24 {
		who = string(r[:24]) + "…"
	}
	if who == "" {
		who = "Biri"
	}
	rcBarText = who + " ekranını kontrol ediyor · fareni oynatınca kontrol sende · DURDUR"
	mon := rc.r
	_, dpi := monitorAt(point{mon.L + 10, mon.T + 10})
	s := func(v int32) int32 { return v * int32(dpi) / 96 }
	w, h := s(560), s(34)
	place(rcBarW, mon.L+(mon.R-mon.L-w)/2, mon.T+s(6), w, h, 0x0040|0x0010)
	pInvalidateRect.Call(rcBarW, 0, 1)
}

func rcBarProc(h, msg, wp, lp uintptr) uintptr {
	switch msg {
	case wmMouseActivate:
		return 3
	case wmPaint:
		var ps paintStruct
		dc, _, _ := pBeginPaint.Call(h, uintptr(unsafe.Pointer(&ps)))
		var r rect
		pGetClientRectU(h, &r)
		br, _, _ := pCreateSolidBrush.Call(uintptr(rgb(214, 40, 48)))
		pFillRect.Call(dc, uintptr(unsafe.Pointer(&r)), br)
		pDeleteObject.Call(br)
		hpx := r.B - r.T
		font, _, _ := pCreateFontW.Call(uintptr(-(hpx * 42 / 100)), 0, 0, 0, 600, 0, 0, 0, 1, 0, 0, 5, 0, uintptr(unsafe.Pointer(u16("Segoe UI"))))
		of, _, _ := pSelectObject.Call(dc, font)
		pSetBkMode.Call(dc, 1)
		pSetTextColor.Call(dc, uintptr(rgb(255, 255, 255)))
		t := u16s(rcBarText)
		pDrawTextW.Call(dc, uintptr(unsafe.Pointer(&t[0])), uintptr(len(t)-1), uintptr(unsafe.Pointer(&r)), 0x1|0x4|0x20)
		pSelectObject.Call(dc, of)
		pDeleteObject.Call(font)
		pEndPaint.Call(h, uintptr(unsafe.Pointer(&ps)))
		return 0
	case wmLButtonUp: // şeride bas = durdur
		rc.stop()
		rcBarShow("")
		emit(map[string]any{"t": "rc", "ok": false, "why": "Durdurdun"})
		return 0
	}
	r, _, _ := pDefWindowProcW.Call(h, msg, wp, lp)
	return r
}
