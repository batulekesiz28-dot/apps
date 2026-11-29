// AppShell.exe — AppShell'i kendi penceresinde açan küçük başlatıcı (Windows).
// Siteyi CANLI açar (https://batulekesiz28-dot.github.io/apps/): her güncelleme kendiliğinden gelir, exe'yi yeniden indirmek gerekmez.
// Tarayıcı sırası: Chrome (girişin ve eklentin oradaysa) → Edge (Windows 10/11'de hep var) → varsayılan tarayıcı.
// --app= kipi: sekme/adres çubuğu yok, uygulama gibi tek pencere. Kaynak: tools/appshell-exe, derleme: build.sh
package main

import (
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"
	"syscall"
	"unsafe"
)

const appURL = "https://batulekesiz28-dot.github.io/apps/"

var slugRe = regexp.MustCompile(`^[a-z0-9][a-z0-9-]{1,30}$`)

func candidates() []string {
	pf, pf86, local := os.Getenv("ProgramFiles"), os.Getenv("ProgramFiles(x86)"), os.Getenv("LOCALAPPDATA")
	var c []string
	for _, base := range []string{pf, pf86, local} {
		if base != "" {
			c = append(c, filepath.Join(base, "Google", "Chrome", "Application", "chrome.exe"))
		}
	}
	for _, base := range []string{pf86, pf, local} {
		if base != "" {
			c = append(c, filepath.Join(base, "Microsoft", "Edge", "Application", "msedge.exe"))
		}
	}
	return c
}

func msg(text string) {
	u := syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW")
	t, _ := syscall.UTF16PtrFromString(text)
	c, _ := syscall.UTF16PtrFromString("AppShell")
	u.Call(0, uintptr(unsafe.Pointer(t)), uintptr(unsafe.Pointer(c)), 0x40)
}

func main() {
	url := appURL
	// Dosya adı bir uygulamanın kısa adıysa (ör. notlar.exe, studylog.exe) doğrudan o uygulama açılır;
	// AppShell.exe (ya da başka ad) → ana ekran. Hub'daki “.exe” düğmesi aynı dosyayı bu adla indirir.
	if exe, err := os.Executable(); err == nil {
		n := strings.ToLower(strings.TrimSuffix(filepath.Base(exe), filepath.Ext(exe)))
		if i := strings.Index(n, " ("); i > 0 { // tarayıcının eklediği “ (1)” gibi ekler
			n = n[:i]
		}
		if n != "appshell" && slugRe.MatchString(n) {
			url = appURL + "apps/" + n + "/"
		}
	}
	if len(os.Args) > 1 && len(os.Args[1]) > 8 && os.Args[1][:8] == "https://" {
		url = os.Args[1]
	}
	for _, b := range candidates() {
		if _, err := os.Stat(b); err == nil {
			if exec.Command(b, "--app="+url).Start() == nil {
				return
			}
		}
	}
	// Chrome/Edge bulunamadı: varsayılan tarayıcıda aç
	if exec.Command("rundll32", "url.dll,FileProtocolHandler", url).Start() == nil {
		return
	}
	msg("AppShell açılamadı. Tarayıcında şu adresi aç:\n" + url)
}
