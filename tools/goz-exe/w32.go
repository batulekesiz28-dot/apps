package main

import (
	"unsafe"

	"golang.org/x/sys/windows"
)

var (
	user32   = windows.NewLazySystemDLL("user32.dll")
	gdi32    = windows.NewLazySystemDLL("gdi32.dll")
	kernel32 = windows.NewLazySystemDLL("kernel32.dll")
	shell32  = windows.NewLazySystemDLL("shell32.dll")
	dwmapi   = windows.NewLazySystemDLL("dwmapi.dll")

	pRegisterClassExW    = user32.NewProc("RegisterClassExW")
	pCreateWindowExW     = user32.NewProc("CreateWindowExW")
	pDefWindowProcW      = user32.NewProc("DefWindowProcW")
	pDestroyWindow       = user32.NewProc("DestroyWindow")
	pShowWindow          = user32.NewProc("ShowWindow")
	pSetForegroundWindow = user32.NewProc("SetForegroundWindow")
	pFindWindowW         = user32.NewProc("FindWindowW")
	pSetWindowPos        = user32.NewProc("SetWindowPos")
	pGetWindowRect       = user32.NewProc("GetWindowRect")
	pGetWindowLongPtrW   = user32.NewProc("GetWindowLongPtrW")
	pSetWindowLongPtrW   = user32.NewProc("SetWindowLongPtrW")
	pMonitorFromWindow   = user32.NewProc("MonitorFromWindow")
	pGetMonitorInfoW     = user32.NewProc("GetMonitorInfoW")
	pGetDpiForWindow     = user32.NewProc("GetDpiForWindow")
	pGetDpiForSystem     = user32.NewProc("GetDpiForSystem")
	pRegisterHotKey      = user32.NewProc("RegisterHotKey")
	pGetCursorPos        = user32.NewProc("GetCursorPos")
	pGetAsyncKeyState    = user32.NewProc("GetAsyncKeyState")
	pPeekMessageW        = user32.NewProc("PeekMessageW")
	pTranslateMessage    = user32.NewProc("TranslateMessage")
	pDispatchMessageW    = user32.NewProc("DispatchMessageW")
	pPostMessageW        = user32.NewProc("PostMessageW")
	pSendMessageW        = user32.NewProc("SendMessageW")
	pCreatePopupMenu     = user32.NewProc("CreatePopupMenu")
	pAppendMenuW         = user32.NewProc("AppendMenuW")
	pTrackPopupMenu      = user32.NewProc("TrackPopupMenu")
	pDestroyMenu         = user32.NewProc("DestroyMenu")
	pMessageBoxW         = user32.NewProc("MessageBoxW")
	pGetDC               = user32.NewProc("GetDC")
	pReleaseDC           = user32.NewProc("ReleaseDC")
	pUpdateLayeredWindow = user32.NewProc("UpdateLayeredWindow")
	pCreateCompatibleDC  = gdi32.NewProc("CreateCompatibleDC")
	pCreateDIBSection    = gdi32.NewProc("CreateDIBSection")
	pSelectObject        = gdi32.NewProc("SelectObject")
	pDeleteObject        = gdi32.NewProc("DeleteObject")
	pDeleteDC            = gdi32.NewProc("DeleteDC")
	pCreateMutexW        = kernel32.NewProc("CreateMutexW")
	pGetModuleHandleW    = kernel32.NewProc("GetModuleHandleW")
	pShellExecuteW       = shell32.NewProc("ShellExecuteW")
	pShellNotifyIconW    = shell32.NewProc("Shell_NotifyIconW")
	pExtractIconExW      = shell32.NewProc("ExtractIconExW")
	pDwmFlush            = dwmapi.NewProc("DwmFlush")
)

type point struct{ X, Y int32 }
type rect struct{ L, T, R, B int32 }
type msgT struct {
	Hwnd    uintptr
	Message uint32
	WParam  uintptr
	LParam  uintptr
	Time    uint32
	Pt      point
	Private uint32
}
type monitorInfo struct {
	Size    uint32
	Monitor rect
	Work    rect
	Flags   uint32
}
type wndClassEx struct {
	Size, Style                        uint32
	WndProc                            uintptr
	ClsExtra, WndExtra                 int32
	Instance, Icon, Cursor, Background uintptr
	MenuName, ClassName                *uint16
	IconSm                             uintptr
}
type bitmapInfo struct {
	Size                         uint32
	Width, Height                int32
	Planes, BitCount             uint16
	Compression, SizeImage       uint32
	XPels, YPels                 int32
	ClrUsed, ClrImportant, Color uint32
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

func u16(s string) *uint16 { p, _ := windows.UTF16PtrFromString(s); return p }
func hinst() uintptr       { h, _, _ := pGetModuleHandleW.Call(0); return h }
func copyU16(dst []uint16, s string) {
	t := windows.StringToUTF16(s)
	if len(t) > len(dst) {
		t = t[:len(dst)]
		t[len(t)-1] = 0
	}
	copy(dst, t)
}

func pencereDPI(h uintptr) uint32 { // Windows 10 1607 öncesinde bu işlev yok
	if pGetDpiForWindow.Find() == nil {
		if d, _, _ := pGetDpiForWindow.Call(h); d != 0 {
			return uint32(d)
		}
	}
	return 96
}

func pencereEkrani(h uintptr) rect {
	m, _, _ := pMonitorFromWindow.Call(h, 2)
	mi := monitorInfo{}
	mi.Size = uint32(unsafe.Sizeof(mi))
	pGetMonitorInfoW.Call(m, uintptr(unsafe.Pointer(&mi)))
	return mi.Monitor
}
