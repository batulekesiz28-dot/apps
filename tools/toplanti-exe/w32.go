package main

// Windows API çağrıları (ek paket yok; sadece golang.org/x/sys/windows).

import (
	"unsafe"

	"golang.org/x/sys/windows"
)

var (
	user32   = windows.NewLazySystemDLL("user32.dll")
	gdi32    = windows.NewLazySystemDLL("gdi32.dll")
	kernel32 = windows.NewLazySystemDLL("kernel32.dll")
	shell32  = windows.NewLazySystemDLL("shell32.dll")
	shcore   = windows.NewLazySystemDLL("shcore.dll")

	pRegisterClassExW         = user32.NewProc("RegisterClassExW")
	pCreateWindowExW          = user32.NewProc("CreateWindowExW")
	pDefWindowProcW           = user32.NewProc("DefWindowProcW")
	pDestroyWindow            = user32.NewProc("DestroyWindow")
	pShowWindow               = user32.NewProc("ShowWindow")
	pIsWindowVisible          = user32.NewProc("IsWindowVisible")
	pIsIconic                 = user32.NewProc("IsIconic")
	pSetForegroundWindow      = user32.NewProc("SetForegroundWindow")
	pGetForegroundWindow      = user32.NewProc("GetForegroundWindow")
	pFindWindowW              = user32.NewProc("FindWindowW")
	pSetLayeredWindowAttribs  = user32.NewProc("SetLayeredWindowAttributes")
	pSetWindowPos             = user32.NewProc("SetWindowPos")
	pGetWindowRect            = user32.NewProc("GetWindowRect")
	pGetCursorPos             = user32.NewProc("GetCursorPos")
	pSetCursorPos             = user32.NewProc("SetCursorPos")
	pSendInput                = user32.NewProc("SendInput")
	pVkKeyScanW               = user32.NewProc("VkKeyScanW")
	pEnumDisplayMonitors      = user32.NewProc("EnumDisplayMonitors")
	pGetMonitorInfoW          = user32.NewProc("GetMonitorInfoW")
	pMonitorFromPoint         = user32.NewProc("MonitorFromPoint")
	pInvalidateRect           = user32.NewProc("InvalidateRect")
	pBeginPaint               = user32.NewProc("BeginPaint")
	pEndPaint                 = user32.NewProc("EndPaint")
	pGetDC                    = user32.NewProc("GetDC")
	pReleaseDC                = user32.NewProc("ReleaseDC")
	pSetTimer                 = user32.NewProc("SetTimer")
	pKillTimer                = user32.NewProc("KillTimer")
	pRegisterHotKey           = user32.NewProc("RegisterHotKey")
	pSetCapture               = user32.NewProc("SetCapture")
	pReleaseCapture           = user32.NewProc("ReleaseCapture")
	pEnumWindows              = user32.NewProc("EnumWindows")
	pGetWindow                = user32.NewProc("GetWindow")
	pGetWindowTextLengthW     = user32.NewProc("GetWindowTextLengthW")
	pGetWindowThreadProcessId = user32.NewProc("GetWindowThreadProcessId")
	pLoadCursorW              = user32.NewProc("LoadCursorW")
	pSetCursor                = user32.NewProc("SetCursor")
	pMessageBoxW              = user32.NewProc("MessageBoxW")
	pCreatePopupMenu          = user32.NewProc("CreatePopupMenu")
	pAppendMenuW              = user32.NewProc("AppendMenuW")
	pTrackPopupMenu           = user32.NewProc("TrackPopupMenu")
	pDestroyMenu              = user32.NewProc("DestroyMenu")
	pLoadImageW               = user32.NewProc("LoadImageW")
	pGetSystemMetrics         = user32.NewProc("GetSystemMetrics")
	pFillRect                 = user32.NewProc("FillRect")
	pPostMessageW             = user32.NewProc("PostMessageW")
	pFlashWindowEx            = user32.NewProc("FlashWindowEx")
	pGetDpiForSystem          = user32.NewProc("GetDpiForSystem")
	pDrawTextW                = user32.NewProc("DrawTextW")
	pScreenToClient           = user32.NewProc("ScreenToClient")
	pGetAsyncKeyState         = user32.NewProc("GetAsyncKeyState")
	pGetKeyState              = user32.NewProc("GetKeyState")
	pTrackMouseEvent          = user32.NewProc("TrackMouseEvent")
	pSendMessageW             = user32.NewProc("SendMessageW")
	pExtractIconExW           = shell32.NewProc("ExtractIconExW")

	pCreateCompatibleDC     = gdi32.NewProc("CreateCompatibleDC")
	pCreateCompatibleBitmap = gdi32.NewProc("CreateCompatibleBitmap")
	pSelectObject           = gdi32.NewProc("SelectObject")
	pDeleteObject           = gdi32.NewProc("DeleteObject")
	pDeleteDC               = gdi32.NewProc("DeleteDC")
	pBitBlt                 = gdi32.NewProc("BitBlt")
	pCreateSolidBrush       = gdi32.NewProc("CreateSolidBrush")
	pExtCreatePen           = gdi32.NewProc("ExtCreatePen")
	pPolyline               = gdi32.NewProc("Polyline")
	pMoveToEx               = gdi32.NewProc("MoveToEx")
	pLineTo                 = gdi32.NewProc("LineTo")
	pEllipse                = gdi32.NewProc("Ellipse")
	pRoundRect              = gdi32.NewProc("RoundRect")
	pSetBkMode              = gdi32.NewProc("SetBkMode")
	pSetTextColor           = gdi32.NewProc("SetTextColor")
	pCreateFontW            = gdi32.NewProc("CreateFontW")
	pGetStockObject         = gdi32.NewProc("GetStockObject")
	pCreatePen              = gdi32.NewProc("CreatePen")

	pCreateMutexW               = kernel32.NewProc("CreateMutexW")
	pQueryFullProcessImageNameW = kernel32.NewProc("QueryFullProcessImageNameW")

	pShellNotifyIconW = shell32.NewProc("Shell_NotifyIconW")
	pShellExecuteW    = shell32.NewProc("ShellExecuteW")

	pGetDpiForMonitor = shcore.NewProc("GetDpiForMonitor")
)

type point struct{ X, Y int32 }
type rect struct{ L, T, R, B int32 }

type wndClassEx struct {
	Size       uint32
	Style      uint32
	WndProc    uintptr
	ClsExtra   int32
	WndExtra   int32
	Instance   uintptr
	Icon       uintptr
	Cursor     uintptr
	Background uintptr
	MenuName   *uint16
	ClassName  *uint16
	IconSm     uintptr
}

type paintStruct struct {
	Hdc       uintptr
	Erase     int32
	RcPaint   rect
	Restore   int32
	IncUpdate int32
	Reserved  [32]byte
}

type monitorInfo struct {
	Size    uint32
	Monitor rect
	Work    rect
	Flags   uint32
}

type logBrush struct {
	Style uint32
	Color uint32
	Hatch uintptr
}

// SendInput yapıları (64 bit: INPUT 40 bayt)
type keybdInput struct {
	Vk    uint16
	Scan  uint16
	Flags uint32
	Time  uint32
	Extra uintptr
	_     [8]byte
}
type mouseInput struct {
	Dx    int32
	Dy    int32
	Data  uint32
	Flags uint32
	Time  uint32
	Extra uintptr
}
type inputK struct {
	Type uint32
	_    uint32
	Ki   keybdInput
}
type inputM struct {
	Type uint32
	_    uint32
	Mi   mouseInput
}

type notifyIconData struct {
	Size        uint32
	Wnd         uintptr
	ID          uint32
	Flags       uint32
	CallbackMsg uint32
	Icon        uintptr
	Tip         [128]uint16
	State       uint32
	StateMask   uint32
	Info        [256]uint16
	Version     uint32
	InfoTitle   [64]uint16
	InfoFlags   uint32
	GuidItem    windows.GUID
	BalloonIcon uintptr
}

type flashInfo struct {
	Size    uint32
	Wnd     uintptr
	Flags   uint32
	Count   uint32
	Timeout uint32
}

const (
	wmDestroy       = 0x0002
	wmPaint         = 0x000F
	wmClose         = 0x0010
	wmEraseBkgnd    = 0x0014
	wmSetCursor     = 0x0020
	wmKeyDown       = 0x0100
	wmSysKeyDown    = 0x0104
	wmCommand       = 0x0111
	wmTimer         = 0x0113
	wmMouseMove     = 0x0200
	wmLButtonDown   = 0x0201
	wmLButtonUp     = 0x0202
	wmRButtonUp     = 0x0205
	wmHotkey        = 0x0312
	wmApp           = 0x8000
	wmTray          = wmApp + 7
	wmFresh         = wmApp + 8
	wmSize          = 0x0005
	wmMouseActivate = 0x0021
	ninBalloonClick = 0x0405

	wsPopup         = 0x80000000
	wsExLayered     = 0x00080000
	wsExTopmost     = 0x00000008
	wsExToolwindow  = 0x00000080
	wsExTransparent = 0x00000020
	wsExNoActivate  = 0x08000000

	swHide    = 0
	swShow    = 5
	swRestore = 9
	swShowNA  = 8
)

func u16(s string) *uint16 { p, _ := windows.UTF16PtrFromString(s); return p }

func rgb(r, g, b byte) uint32 { return uint32(r) | uint32(g)<<8 | uint32(b)<<16 }

func hinst() uintptr {
	var h windows.Handle
	_ = windows.GetModuleHandleEx(0, nil, &h)
	return uintptr(h)
}

func msgBox(text, title string, flags uintptr) int {
	r, _, _ := pMessageBoxW.Call(0, uintptr(unsafe.Pointer(u16(text))), uintptr(unsafe.Pointer(u16(title))), flags)
	return int(r)
}

func shellOpen(target string) {
	pShellExecuteW.Call(0, uintptr(unsafe.Pointer(u16("open"))), uintptr(unsafe.Pointer(u16(target))), 0, 0, 1)
}

func cursorPos() point {
	var p point
	pGetCursorPos.Call(uintptr(unsafe.Pointer(&p)))
	return p
}

// monitorAt: imlecin bulunduğu ekranın sınırları ve DPI'ı
func monitorAt(p point) (rect, uint32) {
	h, _, _ := pMonitorFromPoint.Call(uintptr(*(*uint64)(unsafe.Pointer(&p))), 2) // MONITOR_DEFAULTTONEAREST
	mi := monitorInfo{Size: uint32(unsafe.Sizeof(monitorInfo{}))}
	pGetMonitorInfoW.Call(h, uintptr(unsafe.Pointer(&mi)))
	dpi := uint32(96)
	if pGetDpiForMonitor.Find() == nil {
		var x, y uint32
		if r, _, _ := pGetDpiForMonitor.Call(h, 0, uintptr(unsafe.Pointer(&x)), uintptr(unsafe.Pointer(&y))); r == 0 && x > 0 {
			dpi = x
		}
	}
	return mi.Monitor, dpi
}

func systemDPI() uint32 {
	if pGetDpiForSystem.Find() == nil {
		if r, _, _ := pGetDpiForSystem.Call(); r > 0 {
			return uint32(r)
		}
	}
	return 96
}

// registerClass: aynı süreçte bir kez kaydedilir
func registerClass(name string, proc uintptr, cursor uintptr) {
	wc := wndClassEx{
		Size:      uint32(unsafe.Sizeof(wndClassEx{})),
		WndProc:   proc,
		Instance:  hinst(),
		Cursor:    cursor,
		ClassName: u16(name),
	}
	pRegisterClassExW.Call(uintptr(unsafe.Pointer(&wc)))
}

func loadCursor(id uintptr) uintptr { c, _, _ := pLoadCursorW.Call(0, id); return c }

type trackMouse struct {
	Size  uint32
	Flags uint32
	Wnd   uintptr
	Hover uint32
	_     uint32
}

func trackLeave(h uintptr) {
	t := trackMouse{Size: uint32(unsafe.Sizeof(trackMouse{})), Flags: 2, Wnd: h} // TME_LEAVE
	pTrackMouseEvent.Call(uintptr(unsafe.Pointer(&t)))
}
