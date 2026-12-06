package main

// Masaüstü simgesi: ilk açılışta “Masaüstüne Toplantı simgesi eklensin mi?” diye sorar (bir kez), tepsi menüsünde de var.
// Simge, exe'nin %LOCALAPPDATA%\Programs\Toplanti\ altındaki kopyasını açar → İndirilenler'deki dosya silinse de çalışır.
// Kısayol PowerShell'siz, doğrudan Windows'un kısayol bileşeniyle (IShellLink) yazılır.

import (
	"io"
	"os"
	"path/filepath"
	"strings"
	"syscall"
	"time"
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

// install: çalışan exe'yi kalıcı yere kopyalar (yeni indirilen sürüm eskisinin yerine geçer)
func install() string {
	me, dst := exePath(), installPath()
	if samePath(me, dst) {
		return dst
	}
	src, err := os.Open(me)
	if err != nil {
		return appExe()
	}
	defer src.Close()
	_ = os.MkdirAll(filepath.Dir(dst), 0o755)
	tmp := dst + ".yeni"
	out, err := os.Create(tmp)
	if err != nil {
		return appExe()
	}
	_, err = io.Copy(out, src)
	out.Close()
	if err != nil {
		os.Remove(tmp)
		return appExe()
	}
	if err := os.Rename(tmp, dst); err != nil { // kopya çalışıyorsa üzerine yazılamaz → eskisi kalır
		os.Remove(tmp)
		return appExe()
	}
	return dst
}

// updateInstalled: kalıcı kopya varsa ve bu exe daha yeniyse sessizce günceller
func updateInstalled() {
	me, dst := exePath(), installPath()
	if samePath(me, dst) {
		return
	}
	a, e1 := os.Stat(me)
	b, e2 := os.Stat(dst)
	if e1 == nil && e2 == nil && (a.Size() != b.Size() || a.ModTime().After(b.ModTime())) {
		install()
	}
}

func desktopDir() string {
	if p, err := windows.KnownFolderPath(windows.FOLDERID_Desktop, 0); err == nil && p != "" { // OneDrive\Masaüstü da doğru bulunur
		return p
	}
	return filepath.Join(os.Getenv("USERPROFILE"), "Desktop")
}

func shortcutPath() string { return filepath.Join(desktopDir(), title+".lnk") }

func shortcutExists() bool { _, err := os.Stat(shortcutPath()); return err == nil }

func comCall(obj unsafe.Pointer, idx int, args ...uintptr) uintptr {
	vtbl := *(*unsafe.Pointer)(obj)
	fn := *(*uintptr)(unsafe.Add(vtbl, idx*int(unsafe.Sizeof(uintptr(0)))))
	r, _, _ := syscall.SyscallN(fn, append([]uintptr{uintptr(obj)}, args...)...)
	return r
}

func makeShortcut() bool {
	target := install()
	windows.CoInitializeEx(0, windows.COINIT_APARTMENTTHREADED) // zaten açıksa zararsız
	var sl unsafe.Pointer
	if r, _, _ := pCoCreateInstance.Call(uintptr(unsafe.Pointer(&clsidShellLink)), 0, 1, // CLSCTX_INPROC_SERVER
		uintptr(unsafe.Pointer(&iidShellLinkW)), uintptr(unsafe.Pointer(&sl))); r != 0 || sl == nil {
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
	return comCall(pf, 6, uintptr(unsafe.Pointer(u16(shortcutPath()))), 1) == 0 // IPersistFile::Save
}

func askedFile() string {
	return filepath.Join(os.Getenv("LOCALAPPDATA"), "Toplanti", "masaustu-soruldu")
}

// askShortcut: ilk açılışta bir kez sorar (pencere görününce)
func askShortcut() {
	if shortcutExists() {
		return
	}
	if _, err := os.Stat(askedFile()); err == nil {
		return
	}
	_ = os.MkdirAll(filepath.Dir(askedFile()), 0o755)
	_ = os.WriteFile(askedFile(), []byte(time.Now().Format(time.RFC3339)), 0o644)
	r, _, _ := pMessageBoxW.Call(mainHwnd,
		uintptr(unsafe.Pointer(u16("Masaüstüne Toplantı simgesi eklensin mi?\n\nBir dahaki sefere masaüstünden çift tıklayıp açarsın. İstersen sonra tepsideki simgeye sağ tıklayıp da ekleyebilirsin."))),
		uintptr(unsafe.Pointer(u16(title))), 0x4|0x20) // MB_YESNO | MB_ICONQUESTION
	if r == 6 { // IDYES
		shortcutNow()
	}
	// soru penceresi açıkken sayfanın köprü cevapları (iş parçacığı iletileri) sırada bekledi → şimdi akıt
	if mainW != nil {
		mainW.Dispatch(func() {})
	}
}

func shortcutNow() {
	if makeShortcut() {
		msg := "Toplantı simgesi masaüstünde."
		if !samePath(exePath(), installPath()) && samePath(appExe(), installPath()) {
			msg += " İndirdiğin dosyayı silebilirsin, simge kendi kopyasını açar."
		}
		balloon("Masaüstüne eklendi", msg, false)
	} else {
		msgBox("Masaüstü simgesi oluşturulamadı.", title, 0x30)
	}
}
