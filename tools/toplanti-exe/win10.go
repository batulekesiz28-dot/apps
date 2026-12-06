package main

// Windows 10 uyumu:
//  1. Başlık çubuğu Windows'un koyu/açık temasına uyar (DWMWA_USE_IMMERSIVE_DARK_MODE = 20; 1809–1909 sürümlerinde 19).
//     Tema değişince (WM_SETTINGCHANGE "ImmersiveColorSet") yeniden uygulanır.
//  2. WebView2 yoksa (Windows 11'de hep var, Windows 10'da bazen yok) Microsoft'un resmi küçük kurucusunu
//     (go.microsoft.com, HTTPS) indirip sessizce kurar, sonra pencereyi yeniden açar. İstemezse tarayıcıda açılır.

import (
	"os"
	"os/exec"
	"path/filepath"
	"unsafe"

	"golang.org/x/sys/windows"
	"golang.org/x/sys/windows/registry"
)

var (
	dwmapi                 = windows.NewLazySystemDLL("dwmapi.dll")
	pDwmSetWindowAttribute = dwmapi.NewProc("DwmSetWindowAttribute")
	urlmon                 = windows.NewLazySystemDLL("urlmon.dll")
	pURLDownloadToFileW    = urlmon.NewProc("URLDownloadToFileW")
)

const wmSettingChange = 0x001A

func systemDark() bool {
	k, err := registry.OpenKey(registry.CURRENT_USER, `Software\Microsoft\Windows\CurrentVersion\Themes\Personalize`, registry.QUERY_VALUE)
	if err != nil {
		return true // Toplantı koyu → bilinmiyorsa koyu
	}
	defer k.Close()
	v, _, err := k.GetIntegerValue("AppsUseLightTheme")
	return err != nil || v == 0
}

func themeTitleBar(h uintptr) {
	if h == 0 || pDwmSetWindowAttribute.Find() != nil {
		return
	}
	var on int32
	if systemDark() {
		on = 1
	}
	if r, _, _ := pDwmSetWindowAttribute.Call(h, 20, uintptr(unsafe.Pointer(&on)), 4); r != 0 {
		pDwmSetWindowAttribute.Call(h, 19, uintptr(unsafe.Pointer(&on)), 4)
	}
}

// installWebView2: sorar, indirir, kurar. Kurulduysa true.
func installWebView2() bool {
	if msgBox("Toplantı'nın çalışması için Microsoft Edge WebView2 gerekiyor (Windows 10'da bazen yüklü olmuyor).\n\n"+
		"Şimdi Microsoft'tan indirilip kurulsun mu? (yaklaşık 2 MB indirir, kurulum bir iki dakika sürebilir)\n\n"+
		"Hayır dersen Toplantı tarayıcında açılır.", title, 0x4|0x20) != 6 { // MB_YESNO | MB_ICONQUESTION → IDYES
		return false
	}
	dir := filepath.Join(os.Getenv("LOCALAPPDATA"), "Toplanti")
	_ = os.MkdirAll(dir, 0o755)
	dst := filepath.Join(dir, "MicrosoftEdgeWebview2Setup.exe")
	defer os.Remove(dst)
	if pURLDownloadToFileW.Find() != nil {
		return false
	}
	if r, _, _ := pURLDownloadToFileW.Call(0, uintptr(unsafe.Pointer(u16("https://go.microsoft.com/fwlink/p/?LinkId=2124703"))),
		uintptr(unsafe.Pointer(u16(dst))), 0, 0); r != 0 {
		msgBox("WebView2 indirilemedi — internet bağlantını kontrol et. Toplantı tarayıcında açılacak.", title, 0x30)
		return false
	}
	if err := exec.Command(dst, "/silent", "/install").Run(); err != nil {
		msgBox("WebView2 kurulamadı. Toplantı tarayıcında açılacak.", title, 0x30)
		return false
	}
	return true
}
