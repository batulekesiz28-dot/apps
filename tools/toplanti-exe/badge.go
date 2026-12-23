package main

// Görev çubuğu simgesinde okunmamış sayısı (sayfa {t:'badge',n} gönderir) + tepsi ipucunda aynı sayı.

import (
	"fmt"
	"math"
	"unsafe"

	"golang.org/x/sys/windows"
)

var (
	clsidTaskbar      = windows.GUID{Data1: 0x56FDF344, Data2: 0xFD6D, Data3: 0x11D0, Data4: [8]byte{0x95, 0x8A, 0, 0x60, 0x97, 0xC9, 0xA0, 0x90}}
	iidTaskbar3       = windows.GUID{Data1: 0xEA1AFB91, Data2: 0x9E28, Data3: 0x4B86, Data4: [8]byte{0x90, 0xE9, 0x9E, 0x9F, 0x8A, 0x5E, 0xEF, 0xAF}}
	pCreateDIBSection = gdi32.NewProc("CreateDIBSection")
	pCreateBitmap     = gdi32.NewProc("CreateBitmap")
	pCreateIconInd    = user32.NewProc("CreateIconIndirect")
	pDestroyIcon      = user32.NewProc("DestroyIcon")
	pRegisterMsg      = user32.NewProc("RegisterWindowMessageW")

	taskbar    unsafe.Pointer
	badgeN     int
	badgeIcon  uintptr
	msgTaskbar uintptr // gezgin yeniden başladı → tepsi simgesi yeniden eklenir
	msgTaskBtn uintptr // görev çubuğu düğmesi (yeniden) oluştu → sayı yeniden konur
)

func badgeInit() {
	msgTaskbar, _, _ = pRegisterMsg.Call(uintptr(unsafe.Pointer(u16("TaskbarCreated"))))
	msgTaskBtn, _, _ = pRegisterMsg.Call(uintptr(unsafe.Pointer(u16("TaskbarButtonCreated"))))
}

func badgeSet(n int) {
	if n < 0 {
		n = 0
	}
	if n == badgeN {
		return
	}
	badgeN = n
	if badgeIcon != 0 {
		pDestroyIcon.Call(badgeIcon)
		badgeIcon = 0
	}
	if n > 0 {
		badgeIcon = badgeDraw(n)
	}
	badgeApply()
	t := nid()
	t.Flags = 0x4 // TIP
	s := title
	if n > 0 {
		s = fmt.Sprintf("%s — %d okunmamış", title, n)
	}
	copyU16(t.Tip[:], s)
	pShellNotifyIconW.Call(1, uintptr(unsafe.Pointer(&t)))
}

func badgeApply() {
	if taskbar == nil {
		windows.CoInitializeEx(0, windows.COINIT_APARTMENTTHREADED)
		if r, _, _ := pCoCreateInstance.Call(uintptr(unsafe.Pointer(&clsidTaskbar)), 0, 1, uintptr(unsafe.Pointer(&iidTaskbar3)), uintptr(unsafe.Pointer(&taskbar))); r != 0 || taskbar == nil {
			taskbar = nil
			return
		}
		comCall(taskbar, 3) // HrInit
	}
	comCall(taskbar, 18, mainHwnd, badgeIcon, uintptr(unsafe.Pointer(u16(fmt.Sprintf("%d okunmamış", badgeN))))) // SetOverlayIcon
}

type bmiHeader struct {
	Size          uint32
	W, H          int32
	Planes, Bits  uint16
	Comp, SizeImg uint32
	X, Y          int32
	Used, Imp     uint32
}

type iconInfo struct {
	Icon   int32
	Hx, Hy uint32
	Mask   uintptr
	Color  uintptr
}

func badgeText(n int) string {
	if n > 99 {
		return "99"
	}
	return fmt.Sprint(n)
}

// badgeDraw: kırmızı daire + beyaz sayı, kenarları yumuşak (32×32, saydam)
func badgeDraw(n int) uintptr {
	const S = 32
	h := bmiHeader{W: S, H: -S, Planes: 1, Bits: 32}
	h.Size = uint32(unsafe.Sizeof(h))
	var bits unsafe.Pointer
	dc, _, _ := pCreateCompatibleDC.Call(0)
	defer pDeleteDC.Call(dc)
	bmp, _, _ := pCreateDIBSection.Call(dc, uintptr(unsafe.Pointer(&h)), 0, uintptr(unsafe.Pointer(&bits)), 0, 0)
	if bmp == 0 || bits == nil {
		return 0
	}
	defer pDeleteObject.Call(bmp)
	old, _, _ := pSelectObject.Call(dc, bmp)
	t := badgeText(n)
	size := 25
	if len(t) > 1 {
		size = 20
	}
	f, _, _ := pCreateFontW.Call(uintptr(-size), 0, 0, 0, 700, 0, 0, 0, 1, 0, 0, 4, 0, uintptr(unsafe.Pointer(u16("Segoe UI")))) // ANTIALIASED
	of, _, _ := pSelectObject.Call(dc, f)
	pSetBkMode.Call(dc, 1)
	pSetTextColor.Call(dc, uintptr(rgb(255, 255, 255)))
	r := rect{0, 0, S, S}
	u := u16s(t)
	pDrawTextW.Call(dc, uintptr(unsafe.Pointer(&u[0])), uintptr(len(u)-1), uintptr(unsafe.Pointer(&r)), 0x1|0x4|0x20)
	pSelectObject.Call(dc, of)
	pDeleteObject.Call(f)
	pSelectObject.Call(dc, old)
	px := unsafe.Slice((*[4]byte)(bits), S*S)
	for y := 0; y < S; y++ {
		for x := 0; x < S; x++ {
			p := &px[y*S+x]
			lum := float64(p[1]) / 255
			d := math.Hypot(float64(x)-15.5, float64(y)-15.5)
			a := math.Max(0, math.Min(1, 16-d))
			mix := func(c float64) byte { return byte((c + (255-c)*lum) * a) }
			p[0], p[1], p[2], p[3] = mix(70), mix(58), mix(229), byte(a*255)
		}
	}
	mask, _, _ := pCreateBitmap.Call(S, S, 1, 1, 0)
	defer pDeleteObject.Call(mask)
	ii := iconInfo{Icon: 1, Mask: mask, Color: bmp}
	ic, _, _ := pCreateIconInd.Call(uintptr(unsafe.Pointer(&ii)))
	return ic
}
