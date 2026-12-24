package main

// Fotoğraflı Windows bildirimi (2026-12-24): kişinin fotoğrafı, yanıt kutusu, “Okundu”; aramada Cevapla / Reddet.
// Windows'un kendi bildirimi (Windows.UI.Notifications) → bildirim merkezinde durur, Odaklanma'ya uyar, tema ve klavye hazır.
// Doğrudan COM ile (ek paket yok). Bir şey ters giderse eski yola (tepsi balonu) düşülür, bildirim kaybolmaz.
//   sayfa → {t:'notify',title,body,url,tag,img:<png>,reply:true,call:true} · {t:'untoast',tag}
//   burası → {t:'toast',tag,url,e:'open'|'reply'|'read'|'yes'|'no',text}

import (
	"crypto/sha256"
	_ "embed"
	"encoding/base64"
	"encoding/hex"
	"log"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"
	"unsafe"

	"golang.org/x/sys/windows"
	"golang.org/x/sys/windows/registry"
)

//go:embed simge.png
var toastIcon []byte

const toastID = "Toplanti.App"
const toastKey = `Software\Classes\AppUserModelId\` + toastID

var (
	combase              = windows.NewLazySystemDLL("combase.dll")
	pRoGetFactory        = combase.NewProc("RoGetActivationFactory")
	pRoActivate          = combase.NewProc("RoActivateInstance")
	pWindowsCreateString = combase.NewProc("WindowsCreateString")
	pWindowsDeleteString = combase.NewProc("WindowsDeleteString")
	pWindowsStringBuffer = combase.NewProc("WindowsGetStringRawBuffer")

	iidToastStatics  = windows.GUID{Data1: 0x50ac103f, Data2: 0xd235, Data3: 0x4598, Data4: [8]byte{0xbb, 0xef, 0x98, 0xfe, 0x4d, 0x1a, 0x3a, 0xd4}}
	iidToastStatics2 = windows.GUID{Data1: 0x7ab93c52, Data2: 0x0e48, Data3: 0x4750, Data4: [8]byte{0xba, 0x9d, 0x1a, 0x41, 0x13, 0x98, 0x18, 0x47}}
	iidToastFactory  = windows.GUID{Data1: 0x04124b20, Data2: 0x82c6, Data3: 0x4229, Data4: [8]byte{0xb1, 0x09, 0xfd, 0x9e, 0xd4, 0x66, 0x2b, 0x53}}
	iidToast2        = windows.GUID{Data1: 0x9dfb9fd1, Data2: 0x143a, Data3: 0x490e, Data4: [8]byte{0x90, 0xbf, 0xb9, 0xfb, 0xa7, 0x13, 0x2d, 0xe7}}
	iidXmlIO         = windows.GUID{Data1: 0x6cd0e74e, Data2: 0xee65, Data3: 0x4489, Data4: [8]byte{0x9e, 0xbf, 0xca, 0x43, 0xe8, 0x7b, 0xa6, 0x37}}
	iidToastArgs     = windows.GUID{Data1: 0xe3bf92f3, Data2: 0xc197, Data3: 0x436f, Data4: [8]byte{0x82, 0x65, 0x06, 0x25, 0x82, 0x4f, 0x8d, 0xac}}
	iidToastArgs2    = windows.GUID{Data1: 0xab7da512, Data2: 0xcc61, Data3: 0x568e, Data4: [8]byte{0x81, 0xbe, 0x30, 0x4a, 0xc3, 0x10, 0x38, 0xfa}}
	iidToastHandler  = windows.GUID{Data1: 0xab54de2d, Data2: 0x97d9, Data3: 0x5528, Data4: [8]byte{0xb6, 0xad, 0x10, 0x5a, 0xfe, 0x15, 0x65, 0x30}} // TypedEventHandler<ToastNotification,Object>
	iidMapStrObj     = windows.GUID{Data1: 0x1b0d3570, Data2: 0x0877, Data3: 0x5ec2, Data4: [8]byte{0x8a, 0x2c, 0x3b, 0x95, 0x39, 0x50, 0x6a, 0xca}} // IMap<String,Object>
	iidXmlDoc        = windows.GUID{Data1: 0xf7f3a506, Data2: 0x1e87, Data3: 0x42d6, Data4: [8]byte{0xbc, 0xfb, 0xb8, 0xc8, 0x09, 0xfa, 0x54, 0x94}}
	iidPropValue     = windows.GUID{Data1: 0x4bd682dd, Data2: 0x7554, Data3: 0x40e9, Data4: [8]byte{0x9a, 0x9b, 0x82, 0x65, 0x4e, 0xde, 0x7e, 0x62}}
	iidUnknown       = windows.GUID{Data4: [8]byte{0xC0, 0, 0, 0, 0, 0, 0, 0x46}}
	iidAgile         = windows.GUID{Data1: 0x94ea2b94, Data2: 0xe9cc, Data3: 0x49e0, Data4: [8]byte{0xc0, 0xff, 0xee, 0x64, 0xca, 0x8f, 0x5b, 0x90}}
)

func hstr(s string) uintptr {
	u := windows.StringToUTF16(s)
	var h uintptr
	pWindowsCreateString.Call(uintptr(unsafe.Pointer(&u[0])), uintptr(len(u)-1), uintptr(unsafe.Pointer(&h)))
	return h
}

// takeStr: HSTRING → Go metni, sonra bırakır
func takeStr(h uintptr) string {
	if h == 0 {
		return ""
	}
	defer pWindowsDeleteString.Call(h)
	var n uint32
	p, _, _ := pWindowsStringBuffer.Call(h, uintptr(unsafe.Pointer(&n)))
	if p == 0 || n == 0 {
		return ""
	}
	return windows.UTF16ToString(unsafe.Slice(*(**uint16)(unsafe.Pointer(&p)), n))
}

func comQI(o unsafe.Pointer, iid *windows.GUID) unsafe.Pointer {
	var r unsafe.Pointer
	if comCall(o, 0, uintptr(unsafe.Pointer(iid)), uintptr(unsafe.Pointer(&r))) != 0 {
		return nil
	}
	return r
}

func comRel(o unsafe.Pointer) {
	if o != nil {
		comCall(o, 2)
	}
}

func roFactory(cls string, iid *windows.GUID) unsafe.Pointer {
	h := hstr(cls)
	defer pWindowsDeleteString.Call(h)
	var f unsafe.Pointer
	if r, _, _ := pRoGetFactory.Call(h, uintptr(unsafe.Pointer(iid)), uintptr(unsafe.Pointer(&f))); r != 0 {
		log.Printf("bildirim: %s 0x%08X", cls, uint32(r))
		return nil
	}
	return f
}

// ── tıklanınca çağrılan küçük COM nesnesi ──
type toastH struct {
	vt       *[4]uintptr
	tag, url string
}

var (
	toastVT   [4]uintptr
	toastMu   sync.Mutex
	toastLive = map[uintptr]*toastH{}   // Windows elinde tuttuğu sürece çöp toplayıcı silmesin
	toastPtr  = map[string][2]uintptr{} // etiket → {bildirim, işleyici}
	notifier  unsafe.Pointer
	toastBad  bool
)

func toastInit() bool {
	if notifier != nil {
		return true
	}
	if toastBad || pRoGetFactory.Find() != nil {
		return false
	}
	toastBad = true // aşağıda başarılı olursa kalkar
	windows.CoInitializeEx(0, windows.COINIT_APARTMENTTHREADED)
	ic := filepath.Join(dataDir(), "simge.png")
	if _, err := os.Stat(ic); err != nil {
		_ = os.WriteFile(ic, toastIcon, 0o644)
	}
	k, _, err := registry.CreateKey(registry.CURRENT_USER, toastKey, registry.SET_VALUE)
	if err != nil {
		log.Print("bildirim kaydı: ", err)
		return false
	}
	_ = k.SetStringValue("DisplayName", title)
	_ = k.SetStringValue("IconUri", ic)
	k.Close()
	st := roFactory("Windows.UI.Notifications.ToastNotificationManager", &iidToastStatics)
	if st == nil {
		return false
	}
	defer comRel(st)
	id := hstr(toastID)
	defer pWindowsDeleteString.Call(id)
	if r := comCall(st, 7, id, uintptr(unsafe.Pointer(&notifier))); r != 0 || notifier == nil {
		log.Printf("bildirim gösterici 0x%08X", uint32(r))
		notifier = nil
		return false
	}
	toastVT = [4]uintptr{
		windows.NewCallback(func(this, iid, out uintptr) uintptr { // QueryInterface
			g, o := *(**windows.GUID)(unsafe.Pointer(&iid)), *(**uintptr)(unsafe.Pointer(&out))
			if *g == iidUnknown || *g == iidAgile || *g == iidToastHandler {
				*o = this
				return 0
			}
			*o = 0
			return 0x80004002
		}),
		windows.NewCallback(func(this uintptr) uintptr { return 2 }), // AddRef / Release: ömrü toastLive yönetir
		windows.NewCallback(func(this uintptr) uintptr { return 1 }),
		windows.NewCallback(toastInvoke),
	}
	toastBad = false
	return true
}

func toastInvoke(this, sender, args uintptr) uintptr {
	toastMu.Lock()
	h := toastLive[this]
	toastMu.Unlock()
	if h == nil || args == 0 {
		return 0
	}
	a := *(*unsafe.Pointer)(unsafe.Pointer(&args))
	what, text := "open", ""
	if q := comQI(a, &iidToastArgs); q != nil {
		var s uintptr
		if comCall(q, 6, uintptr(unsafe.Pointer(&s))) == 0 {
			if v := takeStr(s); v != "" {
				what = v
			}
		}
		comRel(q)
	}
	if what == "reply" {
		text = strings.TrimSpace(toastInput(a))
	}
	ev := map[string]any{"t": "toast", "tag": h.tag, "url": h.url, "e": what}
	if text != "" {
		ev["text"] = text
	}
	log.Print("bildirim: ", what)
	if mainW != nil {
		mainW.Dispatch(func() {
			if what == "open" || what == "yes" || what == "reply" && text == "" {
				ev["e"] = strings.Replace(what, "reply", "open", 1)
				showMain()
			}
			emit(ev)
		})
	}
	return 0
}

func toastInput(a unsafe.Pointer) string {
	q := comQI(a, &iidToastArgs2)
	if q == nil {
		return ""
	}
	defer comRel(q)
	var set unsafe.Pointer
	if comCall(q, 6, uintptr(unsafe.Pointer(&set))) != 0 || set == nil {
		return ""
	}
	defer comRel(set)
	mp := comQI(set, &iidMapStrObj)
	if mp == nil {
		return ""
	}
	defer comRel(mp)
	k := hstr("t")
	defer pWindowsDeleteString.Call(k)
	var v unsafe.Pointer
	if comCall(mp, 6, k, uintptr(unsafe.Pointer(&v))) != 0 || v == nil { // Lookup
		return ""
	}
	defer comRel(v)
	pv := comQI(v, &iidPropValue)
	if pv == nil {
		return ""
	}
	defer comRel(pv)
	var s uintptr
	if comCall(pv, 19, uintptr(unsafe.Pointer(&s))) != 0 { // GetString
		return ""
	}
	return takeStr(s)
}

var xmlEsc = strings.NewReplacer("&", "&amp;", "<", "&lt;", ">", "&gt;", `"`, "&quot;", "'", "&apos;")

func xmlText(s string) string {
	return xmlEsc.Replace(strings.Map(func(r rune) rune {
		if r < 0x20 && r != '\n' || r == 0xFFFE || r == 0xFFFF || r >= 0xD800 && r < 0xE000 {
			return ' '
		}
		return r
	}, s))
}

// toastPic: fotoğraf Windows'a dosya olarak verilir (uygulama klasöründe, en çok 40 tane durur)
func toastPic(b64 string) string {
	if len(b64) < 32 || len(b64) > 1<<20 {
		return ""
	}
	b, err := base64.StdEncoding.DecodeString(b64)
	if err != nil || !strings.HasPrefix(string(b), "\x89PNG") {
		return ""
	}
	dir := filepath.Join(dataDir(), "yuzler")
	s := sha256.Sum256(b)
	f := filepath.Join(dir, hex.EncodeToString(s[:8])+".png")
	if _, err := os.Stat(f); err == nil {
		_ = os.Chtimes(f, time.Now(), time.Now())
		return f
	}
	_ = os.MkdirAll(dir, 0o755)
	if l, _ := filepath.Glob(filepath.Join(dir, "*.png")); len(l) > 40 {
		age := func(p string) int64 {
			if st, err := os.Stat(p); err == nil {
				return st.ModTime().UnixNano()
			}
			return 0
		}
		sort.Slice(l, func(i, j int) bool { return age(l[i]) < age(l[j]) })
		for _, p := range l[:len(l)-30] {
			_ = os.Remove(p)
		}
	}
	if os.WriteFile(f, b, 0o644) != nil {
		return ""
	}
	return f
}

func toastXML(m inMsg) string {
	var x strings.Builder
	if m.Call {
		x.WriteString(`<toast launch="open" scenario="incomingCall" useButtonStyle="true">`)
	} else {
		x.WriteString(`<toast launch="open">`)
	}
	x.WriteString(`<visual><binding template="ToastGeneric"><text hint-maxLines="1">` + xmlText(m.Title) + `</text>`)
	if strings.TrimSpace(m.Body) != "" {
		x.WriteString(`<text>` + xmlText(m.Body) + `</text>`)
	}
	if f := toastPic(m.Img); f != "" {
		x.WriteString(`<image placement="appLogoOverride" hint-crop="circle" src="` + xmlText(f) + `"/>`)
	}
	x.WriteString(`</binding></visual><audio silent="true"/>`) // sesi sayfa çalar
	switch {
	case m.Call:
		x.WriteString(`<actions><action content="Reddet" arguments="no" hint-buttonStyle="Critical"/><action content="Cevapla" arguments="yes" hint-buttonStyle="Success"/></actions>`)
	case m.Reply:
		x.WriteString(`<actions><input id="t" type="text" placeHolderContent="Yanıt yaz"/><action content="Gönder" arguments="reply" hint-inputId="t"/><action content="Okundu" arguments="read"/></actions>`)
	}
	x.WriteString(`</toast>`)
	return x.String()
}

func toastShow(m inMsg) bool {
	if !toastInit() {
		return false
	}
	cls := hstr("Windows.Data.Xml.Dom.XmlDocument")
	defer pWindowsDeleteString.Call(cls)
	var doc unsafe.Pointer
	if r, _, _ := pRoActivate.Call(cls, uintptr(unsafe.Pointer(&doc))); r != 0 || doc == nil {
		return false
	}
	defer comRel(doc)
	io := comQI(doc, &iidXmlIO)
	if io == nil {
		return false
	}
	defer comRel(io)
	xs := hstr(toastXML(m))
	defer pWindowsDeleteString.Call(xs)
	if r := comCall(io, 6, xs); r != 0 {
		log.Printf("bildirim metni 0x%08X", uint32(r))
		return false
	}
	f := roFactory("Windows.UI.Notifications.ToastNotification", &iidToastFactory)
	if f == nil {
		return false
	}
	defer comRel(f)
	xd := comQI(doc, &iidXmlDoc)
	if xd == nil {
		return false
	}
	defer comRel(xd)
	var t unsafe.Pointer
	if r := comCall(f, 6, uintptr(xd), uintptr(unsafe.Pointer(&t))); r != 0 || t == nil {
		log.Printf("bildirim 0x%08X", uint32(r))
		return false
	}
	tag := toastTag(m.Tag)
	if t2 := comQI(t, &iidToast2); t2 != nil {
		a, g := hstr(tag), hstr("tp")
		comCall(t2, 6, a)
		comCall(t2, 8, g)
		pWindowsDeleteString.Call(a)
		pWindowsDeleteString.Call(g)
		comRel(t2)
	}
	h := &toastH{vt: &toastVT, tag: m.Tag}
	if originOK(m.URL) {
		h.url = m.URL
	}
	hp := uintptr(unsafe.Pointer(h))
	toastMu.Lock()
	toastLive[hp] = h
	toastMu.Unlock()
	var tok int64
	comCall(t, 11, hp, uintptr(unsafe.Pointer(&tok))) // add_Activated
	if r := comCall(notifier, 6, uintptr(t)); r != 0 {
		log.Printf("bildirim gösterilemedi 0x%08X", uint32(r))
		toastDrop([2]uintptr{uintptr(t), hp})
		return false
	}
	toastMu.Lock()
	old, had := toastPtr[tag]
	toastPtr[tag] = [2]uintptr{uintptr(t), hp}
	toastMu.Unlock()
	if had {
		toastDrop(old)
	}
	return true
}

func toastTag(s string) string {
	if r := []rune(s); len(r) > 60 {
		s = string(r[:60])
	}
	if s == "" {
		s = "toplanti"
	}
	return s
}

func toastDrop(p [2]uintptr) {
	comRel(*(*unsafe.Pointer)(unsafe.Pointer(&p[0])))
	// işleyici hemen silinmez: Windows tam o sırada çağırıyor olabilir
	time.AfterFunc(20*time.Second, func() { toastMu.Lock(); delete(toastLive, p[1]); toastMu.Unlock() })
}

// toastHide: sohbet açıldı / arama bitti → bildirim ekrandan ve merkezden kalkar
func toastHide(tag string) {
	tag = toastTag(tag)
	toastMu.Lock()
	p, ok := toastPtr[tag]
	delete(toastPtr, tag)
	toastMu.Unlock()
	if !ok || notifier == nil {
		return
	}
	comCall(notifier, 7, p[0])
	if st := roFactory("Windows.UI.Notifications.ToastNotificationManager", &iidToastStatics2); st != nil {
		var hs unsafe.Pointer
		if comCall(st, 6, uintptr(unsafe.Pointer(&hs))) == 0 && hs != nil {
			a, g, id := hstr(tag), hstr("tp"), hstr(toastID)
			comCall(hs, 8, a, g, id) // RemoveGroupedTagWithId
			for _, s := range []uintptr{a, g, id} {
				pWindowsDeleteString.Call(s)
			}
			comRel(hs)
		}
		comRel(st)
	}
	toastDrop(p)
}
