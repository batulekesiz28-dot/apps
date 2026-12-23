package main

// Kısayollar (masaüstü + Başlat menüsü): PowerShell'siz, doğrudan Windows'un kısayol bileşeniyle (IShellLink) yazılır.
// Kurulu kopyayı (%LOCALAPPDATA%\Programs\Toplanti) açar; indirilen dosya silinse de çalışır. Kurulum: setup.go

import (
	"log"
	"os"
	"path/filepath"
	"strings"
	"syscall"
	"unsafe"

	"golang.org/x/sys/windows"
)

var (
	ole32             = windows.NewLazySystemDLL("ole32.dll")
	pCoCreateInstance = ole32.NewProc("CoCreateInstance")
	clsidShellLink    = windows.GUID{Data1: 0x00021401, Data4: [8]byte{0xC0, 0, 0, 0, 0, 0, 0, 0x46}}
	iidShellLinkW     = windows.GUID{Data1: 0x000214F9, Data4: [8]byte{0xC0, 0, 0, 0, 0, 0, 0, 0x46}}
	iidPersistFile    = windows.GUID{Data1: 0x0000010B, Data4: [8]byte{0xC0, 0, 0, 0, 0, 0, 0, 0x46}}
)

func installPath() string {
	return filepath.Join(os.Getenv("LOCALAPPDATA"), "Programs", "Toplanti", "Toplanti.exe")
}

// appExe: kısayol ve “Windows açılınca başlat” bunu açar
func appExe() string {
	if _, err := os.Stat(installPath()); err == nil {
		return installPath()
	}
	return exePath()
}

func samePath(a, b string) bool { return strings.EqualFold(filepath.Clean(a), filepath.Clean(b)) }

func desktopDir() string {
	if p, err := windows.KnownFolderPath(windows.FOLDERID_Desktop, 0); err == nil && p != "" { // OneDrive\Masaüstü da doğru bulunur
		return p
	}
	return filepath.Join(os.Getenv("USERPROFILE"), "Desktop")
}

func shortcutPath() string { return filepath.Join(desktopDir(), title+".lnk") }

// startPath: Başlat menüsündeki kısayol
func startPath() string {
	if p, err := windows.KnownFolderPath(windows.FOLDERID_Programs, 0); err == nil && p != "" {
		return filepath.Join(p, title+".lnk")
	}
	return filepath.Join(os.Getenv("APPDATA"), "Microsoft", "Windows", "Start Menu", "Programs", title+".lnk")
}

func shortcutExists() bool { _, err := os.Stat(shortcutPath()); return err == nil }

func comCall(obj unsafe.Pointer, idx int, args ...uintptr) uintptr {
	vtbl := *(*unsafe.Pointer)(obj)
	fn := *(*uintptr)(unsafe.Add(vtbl, idx*int(unsafe.Sizeof(uintptr(0)))))
	r, _, _ := syscall.SyscallN(fn, append([]uintptr{uintptr(obj)}, args...)...)
	return r
}

// link: target'i açan kısayol yazar
func link(at, target string) bool {
	windows.CoInitializeEx(0, windows.COINIT_APARTMENTTHREADED) // zaten açıksa zararsız
	var sl unsafe.Pointer
	if r, _, _ := pCoCreateInstance.Call(uintptr(unsafe.Pointer(&clsidShellLink)), 0, 1, // CLSCTX_INPROC_SERVER
		uintptr(unsafe.Pointer(&iidShellLinkW)), uintptr(unsafe.Pointer(&sl))); r != 0 || sl == nil {
		log.Printf("kısayol bileşeni açılamadı 0x%08X", uint32(r))
		return false
	}
	defer comCall(sl, 2)                                                                   // Release
	comCall(sl, 20, uintptr(unsafe.Pointer(u16(target))))                                  // SetPath
	comCall(sl, 9, uintptr(unsafe.Pointer(u16(filepath.Dir(target)))))                     // SetWorkingDirectory
	comCall(sl, 17, uintptr(unsafe.Pointer(u16(target))), 0)                               // SetIconLocation
	comCall(sl, 7, uintptr(unsafe.Pointer(u16("Toplantı — görüntülü görüşme ve sohbet")))) // SetDescription
	var pf unsafe.Pointer
	if r := comCall(sl, 0, uintptr(unsafe.Pointer(&iidPersistFile)), uintptr(unsafe.Pointer(&pf))); r != 0 || pf == nil {
		return false
	}
	defer comCall(pf, 2)
	_ = os.MkdirAll(filepath.Dir(at), 0o755)
	r := comCall(pf, 6, uintptr(unsafe.Pointer(u16(at))), 1) // IPersistFile::Save
	if r != 0 {
		log.Printf("kısayol yazılamadı 0x%08X: %s", uint32(r), at)
	}
	return r == 0
}

// askedFile: eski sürüm masaüstü simgesini sorduysa bu dosya var (simge yoksa “hayır” demiştir)
func askedFile() string {
	return filepath.Join(os.Getenv("LOCALAPPDATA"), "Toplanti", "masaustu-soruldu")
}

func shortcutNow() {
	if link(shortcutPath(), appExe()) {
		balloon("Masaüstüne eklendi", "Toplantı simgesi masaüstünde.", false)
	} else {
		msgBox("Masaüstü simgesi oluşturulamadı.", title, 0x30)
	}
}
