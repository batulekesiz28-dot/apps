package main

// Windows 10 uyumu:
//  1. Başlık çubuğu Windows'un koyu/açık temasına uyar (DWMWA_USE_IMMERSIVE_DARK_MODE = 20; 1809–1909 sürümlerinde 19).
//     Tema değişince (WM_SETTINGCHANGE "ImmersiveColorSet") yeniden uygulanır.
//  2. WebView2 yoksa kurulum: splash.go

import (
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
