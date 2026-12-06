package edge

// Toplantı eki: window.open / target=_blank isteklerini yakalar. NewWindowCallback true dönerse istek işlenmiş sayılır
// (ör. bağlantı varsayılan tarayıcıda açıldı); false → WebView2'nin kendi açılır penceresi (Google girişi gibi window.opener gerekenler).

import (
	"unsafe"

	"golang.org/x/sys/windows"
)

type iCoreWebView2NewWindowRequestedEventArgsVtbl struct {
	_IUnknownVtbl
	GetUri              ComProc
	PutNewWindow        ComProc
	GetNewWindow        ComProc
	PutHandled          ComProc
	GetHandled          ComProc
	GetIsUserInitiated  ComProc
	GetDeferral         ComProc
	GetWindowFeatures   ComProc
}

type ICoreWebView2NewWindowRequestedEventArgs struct {
	vtbl *iCoreWebView2NewWindowRequestedEventArgsVtbl
}

func (a *ICoreWebView2NewWindowRequestedEventArgs) Uri() string {
	var p *uint16
	_, _, _ = a.vtbl.GetUri.Call(uintptr(unsafe.Pointer(a)), uintptr(unsafe.Pointer(&p)))
	if p == nil {
		return ""
	}
	s := windows.UTF16PtrToString(p)
	windows.CoTaskMemFree(unsafe.Pointer(p))
	return s
}

func (a *ICoreWebView2NewWindowRequestedEventArgs) SetHandled(v bool) {
	b := uintptr(0)
	if v {
		b = 1
	}
	_, _, _ = a.vtbl.PutHandled.Call(uintptr(unsafe.Pointer(a)), b)
}

type iCoreWebView2NewWindowRequestedEventHandlerVtbl struct {
	_IUnknownVtbl
	Invoke ComProc
}

type iCoreWebView2NewWindowRequestedEventHandler struct {
	vtbl *iCoreWebView2NewWindowRequestedEventHandlerVtbl
	impl *Chromium
}

func _nwQI(this *iCoreWebView2NewWindowRequestedEventHandler, refiid, object uintptr) uintptr {
	return this.impl.QueryInterface(refiid, object)
}
func _nwAddRef(this *iCoreWebView2NewWindowRequestedEventHandler) uintptr  { return this.impl.AddRef() }
func _nwRelease(this *iCoreWebView2NewWindowRequestedEventHandler) uintptr { return this.impl.Release() }
func _nwInvoke(this *iCoreWebView2NewWindowRequestedEventHandler, sender *ICoreWebView2, args *ICoreWebView2NewWindowRequestedEventArgs) uintptr {
	if cb := this.impl.NewWindowCallback; cb != nil && cb(args.Uri()) {
		args.SetHandled(true)
	}
	return 0
}

var iCoreWebView2NewWindowRequestedEventHandlerFn = iCoreWebView2NewWindowRequestedEventHandlerVtbl{
	_IUnknownVtbl{NewComProc(_nwQI), NewComProc(_nwAddRef), NewComProc(_nwRelease)},
	NewComProc(_nwInvoke),
}

var keepNW []*iCoreWebView2NewWindowRequestedEventHandler

func (e *Chromium) addNewWindowHandler() {
	h := &iCoreWebView2NewWindowRequestedEventHandler{vtbl: &iCoreWebView2NewWindowRequestedEventHandlerFn, impl: e}
	keepNW = append(keepNW, h)
	var token _EventRegistrationToken
	_, _, _ = e.webview.vtbl.AddNewWindowRequested.Call(
		uintptr(unsafe.Pointer(e.webview)),
		uintptr(unsafe.Pointer(h)),
		uintptr(unsafe.Pointer(&token)),
	)
}
