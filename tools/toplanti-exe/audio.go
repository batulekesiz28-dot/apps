package main

// Bilgisayar sesi → arka plan (2026-12-12, kullanıcı: “bilgisayar sesi için ekran paylaşımı istiyor, başka çözüm bul”).
// Windows'un hoparlör ölçeri (IAudioMeterInformation::GetPeakValue, varsayılan çıkış aygıtı) ~100 kez/sn okunur,
// en yüksek değer ~30 kez/sn sayfaya {t:'aud',lv} olarak gider. SES KAYDEDİLMEZ, sadece seviye. İzin penceresi yok.
// Aygıt değişirse (kulaklık takıldı) 5 sn'de bir varsayılan aygıt yeniden alınır.

import (
	"math"
	"runtime"
	"sync"
	"time"
	"unsafe"

	"golang.org/x/sys/windows"
)

var (
	clsidMMDevEnum = windows.GUID{Data1: 0xBCDE0395, Data2: 0xE52F, Data3: 0x467C, Data4: [8]byte{0x8E, 0x3D, 0xC4, 0x57, 0x92, 0x91, 0x69, 0x2E}}
	iidMMDevEnum   = windows.GUID{Data1: 0xA95664D2, Data2: 0x9614, Data3: 0x4F35, Data4: [8]byte{0xA7, 0x46, 0xDE, 0x8D, 0xB6, 0x36, 0x17, 0xE6}}
	iidAudioMeter  = windows.GUID{Data1: 0xC02216F6, Data2: 0x8C67, Data3: 0x4B5B, Data4: [8]byte{0x9D, 0x00, 0xD0, 0x08, 0xE7, 0x3E, 0x00, 0x64}}
)

var aud struct {
	sync.Mutex
	stop chan struct{}
}

// audOpen: varsayılan çıkış aygıtının ölçeri (nil = yok)
func audOpen() unsafe.Pointer {
	var en, dev, meter unsafe.Pointer
	if r, _, _ := pCoCreateInstance.Call(uintptr(unsafe.Pointer(&clsidMMDevEnum)), 0, 23, // CLSCTX_ALL
		uintptr(unsafe.Pointer(&iidMMDevEnum)), uintptr(unsafe.Pointer(&en))); r != 0 || en == nil {
		return nil
	}
	defer comCall(en, 2)                                                          // Release
	if comCall(en, 4, 0, 1, uintptr(unsafe.Pointer(&dev))) != 0 || dev == nil { // GetDefaultAudioEndpoint(eRender, eMultimedia)
		return nil
	}
	defer comCall(dev, 2)
	if comCall(dev, 3, uintptr(unsafe.Pointer(&iidAudioMeter)), 23, 0, uintptr(unsafe.Pointer(&meter))) != 0 { // Activate
		return nil
	}
	return meter
}

func audLoop(stop chan struct{}) {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	windows.CoInitializeEx(0, windows.COINIT_MULTITHREADED)
	defer windows.CoUninitialize()
	var meter unsafe.Pointer
	opened := time.Time{}
	tk := time.NewTicker(10 * time.Millisecond)
	defer tk.Stop()
	peak, n := float32(0), 0
	defer func() {
		if meter != nil {
			comCall(meter, 2)
		}
	}()
	for {
		select {
		case <-stop:
			return
		case <-tk.C:
		}
		if meter == nil || time.Since(opened) > 5*time.Second {
			if meter != nil {
				comCall(meter, 2)
			}
			meter, opened = audOpen(), time.Now()
		}
		var v float32
		if meter != nil && comCall(meter, 3, uintptr(unsafe.Pointer(&v))) != 0 { // GetPeakValue
			comCall(meter, 2)
			meter, v = nil, 0
		}
		if v > peak {
			peak = v
		}
		if n++; n >= 3 {
			emit(map[string]any{"t": "aud", "lv": math.Round(float64(peak)*1000) / 1000})
			peak, n = 0, 0
		}
	}
}

// audSet: dinlemeyi aç/kapat
func audSet(on bool) {
	aud.Lock()
	defer aud.Unlock()
	if aud.stop != nil {
		close(aud.stop)
		aud.stop = nil
	}
	if on {
		aud.stop = make(chan struct{})
		go audLoop(aud.stop)
	}
}
