package main

// Her yerden tuşlar (2026-12-24): mikrofon, kulaklık, bas-konuş. SADECE görüşmedeyken bakılır (sayfa {t:'keys',on:true,list} yollar),
// görüşme bitince durur. Tuşların durumu okunur (GetAsyncKeyState), hiçbir tuş yutulmaz ya da kaydedilmez: yalnız listedeki
// tuşun basılıp basılmadığına bakılır. Yönetici olarak çalışan oyun öndeyken Windows bunu engeller (Discord'da da öyle).

import (
	"strings"
	"sync/atomic"
	"time"
)

type hotKey struct {
	ID string `json:"id"` // mic | deaf | ptt | at:<klip> (Ekrana at, 2026-12-26)
	VK int    `json:"vk"` // Windows tuş kodu; 5/6 = farenin yan tuşları
	C  bool   `json:"c"`
	A  bool   `json:"a"`
	S  bool   `json:"s"`
}

var keyList atomic.Pointer[[]hotKey]
var keyRun atomic.Bool

func keysSet(on bool, l []hotKey) {
	ok := []hotKey{}
	for _, k := range l {
		if k.VK > 0 && k.VK < 255 && (k.ID == "mic" || k.ID == "deaf" || k.ID == "ptt" || strings.HasPrefix(k.ID, "at:")) && len(ok) < 64 {
			ok = append(ok, k)
		}
	}
	if !on || len(ok) == 0 {
		keyList.Store(nil)
		return
	}
	keyList.Store(&ok)
	if keyRun.CompareAndSwap(false, true) {
		go keysLoop()
	}
}

func keyDown(vk int) bool { r, _, _ := pGetAsyncKeyState.Call(uintptr(vk)); return r&0x8000 != 0 }

func keyHit(k hotKey, was bool) bool {
	if !keyDown(k.VK) {
		return false
	}
	if was || k.VK >= 0x10 && k.VK <= 0x12 { // basılı tutarken yardımcı tuş bırakılabilir; tuş kendisi Ctrl/Alt/Shift olabilir
		return true
	}
	c, a, s := keyDown(0x11), keyDown(0x12), keyDown(0x10)
	if k.ID == "ptt" { // oyunda koşarken (Shift) de çalışsın
		return (!k.C || c) && (!k.A || a) && (!k.S || s)
	}
	if strings.HasPrefix(k.ID, "at:") { // koşarken (Shift) de atılsın; Alt+F4 gibi birleşik tuşlar atmasın
		return k.C == c && k.A == a
	}
	return k.C == c && k.A == a && k.S == s
}

func keysLoop() {
	down := map[string]bool{}
	first := true // liste gelirken zaten basılı olan tuş sayılmaz
	for {
		l := keyList.Load()
		if l == nil {
			if down["ptt"] {
				emit(map[string]any{"t": "key", "id": "ptt", "e": "up"})
			}
			keyRun.Store(false)
			if keyList.Load() != nil && keyRun.CompareAndSwap(false, true) {
				down, first = map[string]bool{}, true
				continue
			}
			return
		}
		for _, k := range *l {
			d := keyHit(k, down[k.ID])
			if d == down[k.ID] {
				continue
			}
			down[k.ID] = d
			if first {
				continue
			}
			e := "down"
			if !d {
				e = "up"
			}
			if d || k.ID == "ptt" {
				front, _ := mainFront()
				_, dpi := monitorAt(cursorPos())
				emit(map[string]any{"t": "key", "id": k.ID, "e": e, "front": front, "s": float64(dpi) / 96})
			}
		}
		first = false
		time.Sleep(15 * time.Millisecond)
	}
}
