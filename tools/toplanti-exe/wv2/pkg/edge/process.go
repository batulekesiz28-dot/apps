package edge

// Toplantı ekleri: hata türü, sayfa yüklenme sonucu, WebView2 süreci çökmesi, açılıştaki arka plan rengi.

import (
	"errors"
	"fmt"
	"unsafe"

	"golang.org/x/sys/windows"
)

var (
	user32          = windows.NewLazySystemDLL("user32.dll")
	user32SetTimer  = user32.NewProc("SetTimer")
	user32KillTimer = user32.NewProc("KillTimer")
)

// ErrClosed: kullanıcı pencereyi WebView2 hazır olmadan kapattı.
var ErrClosed = errors.New("pencere kapatıldı")

// HResult: WebView2'nin döndürdüğü hata kodu.
type HResult struct {
	Step string
	Code uint32
}

func (h *HResult) Error() string { return fmt.Sprintf("WebView2 %s hatası 0x%08X", h.Step, h.Code) }

// Missing: WebView2 bilgisayarda yok (ERROR_FILE_NOT_FOUND / PATH_NOT_FOUND / ürün kurulu değil).
func (h *HResult) Missing() bool {
	return h.Code == 0x80070002 || h.Code == 0x80070003 || h.Code == 0x80070643
}

// Success: sayfa gerçekten açıldı mı; açılmadıysa COREWEBVIEW2_WEB_ERROR_STATUS.
func (i *ICoreWebView2NavigationCompletedEventArgs) Success() (bool, int) {
	var ok, st int32
	i.vtbl.GetIsSuccess.Call(uintptr(unsafe.Pointer(i)), uintptr(unsafe.Pointer(&ok)))
	i.vtbl.GetWebErrorStatus.Call(uintptr(unsafe.Pointer(i)), uintptr(unsafe.Pointer(&st)))
	return ok != 0, int(st)
}

// Reload: sayfayı yeniler.
func (e *Chromium) Reload() {
	if e.webview != nil {
		_, _, _ = e.webview.vtbl.Reload.Call(uintptr(unsafe.Pointer(e.webview)))
	}
}

// Background: sayfa çizilene kadar görünen renk (beyaz parlama olmasın). Eski WebView2'de yoksa sessizce geçer.
func (e *Chromium) Background(r, g, b uint8) {
	if e.controller == nil {
		return
	}
	if c := e.controller.GetICoreWebView2Controller2(); c != nil {
		_ = c.PutDefaultBackgroundColor(COREWEBVIEW2_COLOR{A: 255, R: r, G: g, B: b})
	}
}

type iProcessFailedArgsVtbl struct {
	_IUnknownVtbl
	GetProcessFailedKind ComProc
}
type iProcessFailedArgs struct{ vtbl *iProcessFailedArgsVtbl }

type iProcessFailedHandlerVtbl struct {
	_IUnknownVtbl
	Invoke ComProc
}
type iProcessFailedHandler struct {
	vtbl *iProcessFailedHandlerVtbl
	impl *Chromium
}

func _pfQI(this *iProcessFailedHandler, refiid, object uintptr) uintptr {
	return this.impl.QueryInterface(refiid, object)
}
func _pfAddRef(this *iProcessFailedHandler) uintptr  { return this.impl.AddRef() }
func _pfRelease(this *iProcessFailedHandler) uintptr { return this.impl.Release() }
func _pfInvoke(this *iProcessFailedHandler, sender *ICoreWebView2, args *iProcessFailedArgs) uintptr {
	var kind int32
	args.vtbl.GetProcessFailedKind.Call(uintptr(unsafe.Pointer(args)), uintptr(unsafe.Pointer(&kind)))
	if cb := this.impl.ProcessFailedCallback; cb != nil {
		cb(int(kind))
	}
	return 0
}

var iProcessFailedHandlerFn = iProcessFailedHandlerVtbl{
	_IUnknownVtbl{NewComProc(_pfQI), NewComProc(_pfAddRef), NewComProc(_pfRelease)},
	NewComProc(_pfInvoke),
}

var keepPF []*iProcessFailedHandler

func (e *Chromium) addProcessFailedHandler() {
	h := &iProcessFailedHandler{vtbl: &iProcessFailedHandlerFn, impl: e}
	keepPF = append(keepPF, h)
	var token _EventRegistrationToken
	_, _, _ = e.webview.vtbl.AddProcessFailed.Call(uintptr(unsafe.Pointer(e.webview)), uintptr(unsafe.Pointer(h)), uintptr(unsafe.Pointer(&token)))
}
