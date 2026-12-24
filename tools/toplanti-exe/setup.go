package main

// Kurulum: indirilen Toplanti.exe'ye çift tıklanınca uygulama GERÇEKTEN kurulur (yönetici izni istemez):
//   %LOCALAPPDATA%\Programs\Toplanti\Toplanti.exe + Başlat menüsü + masaüstü simgesi + Ayarlar › Uygulamalar'da kaldırma kaydı.
// Sonra kurulu kopya açılır; indirilen dosya silinebilir. Daha eski bir dosya yanlışlıkla açılırsa kurulu yeni sürüm bozulmaz.
// Güncelleme: site download/toplanti.json'da yeni sürüm varsa arkada iner, SHA-256 tutarsa yerine geçer (update.go).

import (
	"fmt"
	"io"
	"log"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"syscall"
	"time"
	"unsafe"

	"golang.org/x/sys/windows"
	"golang.org/x/sys/windows/registry"
)

const uninstKey = `Software\Microsoft\Windows\CurrentVersion\Uninstall\Toplanti`

func dataDir() string { return filepath.Join(os.Getenv("LOCALAPPDATA"), "Toplanti") }

// ── günlük: %LOCALAPPDATA%\Toplanti\toplanti.log (bir sorun olursa nedeni burada yazar; en çok ~256 KB) ──
func openLog() {
	_ = os.MkdirAll(dataDir(), 0o755)
	p := filepath.Join(dataDir(), "toplanti.log")
	if st, err := os.Stat(p); err == nil && st.Size() > 256<<10 {
		_ = os.Rename(p, p+".eski")
	}
	if f, err := os.OpenFile(p, os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0o644); err == nil {
		log.SetOutput(f)
		os.Stderr = f
	}
	log.Printf("── Toplantı %s açılıyor: %s", appVer, strings.Join(os.Args[1:], " "))
}

// installedVer: kurulu sürüm ("" → kurulu değil, "0" → kaydı olmayan eski kurulum)
func installedVer() string {
	if _, err := os.Stat(installPath()); err != nil {
		return ""
	}
	k, err := registry.OpenKey(registry.CURRENT_USER, uninstKey, registry.QUERY_VALUE)
	if err != nil {
		return "0"
	}
	defer k.Close()
	v, _, err := k.GetStringValue("DisplayVersion")
	if err != nil || v == "" {
		return "0"
	}
	return v
}

func register(ver string, size int64) {
	k, _, err := registry.CreateKey(registry.CURRENT_USER, uninstKey, registry.SET_VALUE)
	if err != nil {
		log.Print("kaldırma kaydı yazılamadı: ", err)
		return
	}
	defer k.Close()
	exe := installPath()
	for n, v := range map[string]string{"DisplayName": title, "DisplayVersion": ver, "DisplayIcon": exe, "Publisher": title,
		"InstallLocation": filepath.Dir(exe), "URLInfoAbout": appURL,
		"UninstallString": `"` + exe + `" --uninstall`, "QuietUninstallString": `"` + exe + `" --uninstall --quiet`} {
		_ = k.SetStringValue(n, v)
	}
	_ = k.SetDWordValue("EstimatedSize", uint32(size>>10))
	_ = k.SetDWordValue("NoModify", 1)
	_ = k.SetDWordValue("NoRepair", 1)
}

// swapIn: src'yi kurulu exe'nin yerine koyar. Çalışan exe'nin üzerine yazılamaz ama ADI değiştirilebilir → eskisi kenara alınır.
func swapIn(src string) error {
	dst := installPath()
	old := dst + ".eski"
	_ = os.Remove(old)
	if _, err := os.Stat(old); err == nil { // önceki de hâlâ açık
		old = fmt.Sprintf("%s.%d", old, time.Now().Unix())
	}
	had := os.Rename(dst, old) == nil
	if err := os.Rename(src, dst); err != nil {
		if had {
			_ = os.Rename(old, dst)
		}
		return err
	}
	_ = os.Remove(old) // açıksa kalır; bir sonraki açılışta silinir
	return nil
}

func sweepOld() {
	l, _ := filepath.Glob(installPath() + ".*")
	for _, p := range l {
		_ = os.Remove(p)
	}
}

func copyFile(from, to string) error {
	in, err := os.Open(from)
	if err != nil {
		return err
	}
	defer in.Close()
	if err := os.MkdirAll(filepath.Dir(to), 0o755); err != nil {
		return err
	}
	out, err := os.Create(to)
	if err != nil {
		return err
	}
	_, err = io.Copy(out, in)
	if e := out.Close(); err == nil {
		err = e
	}
	if err != nil {
		os.Remove(to)
	}
	return err
}

func findRunning() uintptr {
	h, _, _ := pFindWindowW.Call(uintptr(unsafe.Pointer(u16("webview"))), uintptr(unsafe.Pointer(u16(title))))
	return h
}

// closeRunning: açık kopyaya “Çıkış” der (tepsi menüsündekiyle aynı komut; eski sürümler de anlar) ve kapanmasını bekler
func closeRunning(h uintptr) bool {
	var pid uint32
	pGetWindowThreadProcessId.Call(h, uintptr(unsafe.Pointer(&pid)))
	pPostMessageW.Call(h, wmCommand, 9, 0)
	waitPid(pid, 8*time.Second)
	return findRunning() == 0
}

func waitPid(pid uint32, d time.Duration) {
	p, err := windows.OpenProcess(windows.SYNCHRONIZE, false, pid)
	if err != nil {
		return
	}
	defer windows.CloseHandle(p)
	_, _ = windows.WaitForSingleObject(p, uint32(d/time.Millisecond))
}

// setup: indirilen dosyadan açıldıysa kurar, kurulu kopyayı başlatır. true → bu süreç bitebilir.
func setup(args []string) bool {
	me, dst := exePath(), installPath()
	cur := installedVer()
	extra := ""
	if cur == "" || cur < appVer {
		if h := findRunning(); h != 0 {
			if msgBox("Toplantı'nın önceki sürümü şu anda açık (tepside olabilir).\n\nKapatılıp yeni sürüm açılsın mı? Görüşmedeysen önce onu bitir.", title, 0x4|0x20|0x10000) != 6 {
				return true
			}
			if !closeRunning(h) {
				msgBox("Önceki sürüm kapanmadı. Tepsideki Toplantı simgesine sağ tıkla → Çıkış de, sonra bu dosyayı yeniden aç.", title, 0x30)
				return true
			}
		}
		tmp := dst + ".yeni"
		err := copyFile(me, tmp)
		if err == nil {
			err = swapIn(tmp)
		}
		if err != nil {
			log.Print("kurulamadı, olduğu yerden açılıyor: ", err)
			os.Remove(tmp)
			return false
		}
		_, asked := os.Stat(askedFile())
		register(appVer, fileSize(dst))
		link(startPath(), dst)
		if cur == "" || (cur == "0" && asked != nil) || shortcutExists() { // eski sürümde masaüstü simgesine “hayır” dediyse ekleme
			link(shortcutPath(), dst)
		}
		if autostartOn() {
			setAutostart(true)
		}
		extra = "--kuruldu"
		if cur != "" {
			extra = "--yenilendi"
		}
		log.Printf("kuruldu: %s → %s", cur, appVer)
	}
	if extra != "" {
		args = append(args, extra)
	}
	if err := exec.Command(dst, args...).Start(); err != nil {
		log.Print("kurulu kopya açılamadı: ", err)
		return false
	}
	return true
}

func fileSize(p string) int64 {
	if st, err := os.Stat(p); err == nil {
		return st.Size()
	}
	return 0
}

// restart: kendini yeniden açar (yeni sürüm ya da WebView2 çökmesi)
func restart(args ...string) {
	args = append(args, "--after="+strconv.Itoa(os.Getpid()))
	if err := exec.Command(appExe(), args...).Start(); err != nil {
		log.Print("yeniden açılamadı: ", err)
		return
	}
	quitting = true
	rc.stop()
	pDestroyWindow.Call(mainHwnd)
}

// uninstall: Ayarlar › Uygulamalar › Toplantı › Kaldır
func uninstall(quiet bool) {
	if !quiet && msgBox("Toplantı bu bilgisayardan kaldırılsın mı?\n\nHesabın ve mesajların silinmez; tarayıcıdan ya da yeniden kurup girebilirsin.", title, 0x4|0x20) != 6 {
		return
	}
	if h := findRunning(); h != 0 && !closeRunning(h) {
		if !quiet {
			msgBox("Toplantı hâlâ açık. Tepsideki simgeye sağ tıkla → Çıkış de, sonra yeniden dene.", title, 0x30)
		}
		return
	}
	setAutostart(false)
	os.Remove(shortcutPath())
	os.Remove(startPath())
	_ = registry.DeleteKey(registry.CURRENT_USER, uninstKey)
	_ = registry.DeleteKey(registry.CURRENT_USER, toastKey)
	log.SetOutput(io.Discard)
	os.Stderr.Close()
	time.Sleep(600 * time.Millisecond)                         // WebView2 süreçleri dosyaları bıraksın
	for i := 0; i < 5 && os.RemoveAll(dataDir()) != nil; i++ { // bu bilgisayardaki oturum
		time.Sleep(700 * time.Millisecond)
	}
	sweepOld()
	dir := filepath.Dir(installPath())
	if samePath(exePath(), installPath()) { // çalışan exe kendini silemez → geçici klasöre taşınır, süreç bitince silinir
		tmp := filepath.Join(os.TempDir(), fmt.Sprintf("toplanti-kaldirildi-%d.exe", os.Getpid()))
		if os.Rename(installPath(), tmp) == nil {
			c := exec.Command("cmd.exe", "/d", "/c", `ping -n 3 127.0.0.1 >nul & del /q "%TPDEL%"`)
			c.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CmdLine: `cmd.exe /d /c "ping -n 3 127.0.0.1 >nul & del /q "%TPDEL%""`}
			c.Env = append(os.Environ(), "TPDEL="+tmp)
			_ = c.Start()
		}
	} else {
		os.Remove(installPath())
	}
	os.Remove(dir) // sadece boşsa gider
	if !quiet {
		msgBox("Toplantı kaldırıldı.", title, 0x40)
	}
}
