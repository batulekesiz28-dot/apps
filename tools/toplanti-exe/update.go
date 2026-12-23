package main

// Kendini güncelleme: sitenin içi zaten hep canlı; bu sadece .exe'nin kendisi için.
// download/toplanti.json {v, sha256, size} (build.sh yazar) → yeni sürüm varsa arkada iner, özeti tutarsa yerine geçer,
// bir sonraki açılışta (ya da uygulama tepsideyken, görüşme yoksa kendiliğinden) yeni sürüm çalışır.

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"log"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"sync"
	"time"
	"unsafe"
)

var (
	siteBase  = siteRoot // --dev --site=http://127.0.0.1:…/ ile denenir
	updMu     sync.Mutex
	updReady  string // indi, yerine kondu; yeniden açılınca çalışacak sürüm
	verRe     = regexp.MustCompile(`^\d{4}\.\d{2}\.\d{2}[a-z]?$`)
	errNoLoad = fmt.Errorf("indirme bileşeni yok")
)

// fetch: Windows'un kendi indiricisi (sistem vekili/sertifikaları kullanılır). İş parçacığını bekletir → goroutine'de çağır.
func fetch(url, to string) error {
	if pURLDownloadToFileW.Find() != nil {
		return errNoLoad
	}
	if r, _, _ := pURLDownloadToFileW.Call(0, uintptr(unsafe.Pointer(u16(url))), uintptr(unsafe.Pointer(u16(to))), 0, 0); int32(r) < 0 {
		return fmt.Errorf("indirilemedi (0x%08X): %s", uint32(r), strings.SplitN(url, "?", 2)[0])
	}
	return nil
}

type relInfo struct {
	V      string `json:"v"`
	Sha256 string `json:"sha256"`
	Size   int64  `json:"size"`
}

// latest: sitedeki son sürüm bilgisi; hata → internet yok (çevrimdışı ekranı da bunu yoklar)
func latest() (relInfo, error) {
	var r relInfo
	p := filepath.Join(dataDir(), "surum.json")
	defer os.Remove(p)
	if err := fetch(fmt.Sprintf("%sdownload/toplanti.json?t=%d", siteBase, time.Now().Unix()), p); err != nil {
		return r, err
	}
	b, err := os.ReadFile(p)
	if err != nil {
		return r, err
	}
	return r, json.Unmarshal(b, &r)
}

func checkUpdate() {
	updMu.Lock()
	defer updMu.Unlock()
	if !samePath(exePath(), installPath()) {
		return
	}
	r, err := latest()
	if err != nil {
		log.Print("güncelleme bakılamadı: ", err)
		return
	}
	have := appVer
	if updReady != "" {
		have = updReady
	}
	if !verRe.MatchString(r.V) || r.V <= have || len(r.Sha256) != 64 || r.Size > 60<<20 {
		return
	}
	tmp := installPath() + ".yeni"
	defer os.Remove(tmp)
	if err := fetch(siteBase+"download/Toplanti.exe?v="+r.V, tmp); err != nil {
		log.Print(err)
		return
	}
	b, err := os.ReadFile(tmp)
	if err != nil {
		return
	}
	if s := sha256.Sum256(b); !strings.EqualFold(hex.EncodeToString(s[:]), r.Sha256) {
		log.Print("güncelleme özeti tutmadı, atıldı")
		return
	}
	if err := swapIn(tmp); err != nil {
		log.Print("güncelleme yerine konamadı: ", err)
		return
	}
	register(r.V, int64(len(b)))
	updReady = r.V
	log.Print("güncelleme hazır: ", r.V)
}

func updateLoop() {
	time.Sleep(20 * time.Second)
	for {
		checkUpdate()
		for i := 0; i < 36; i++ { // 6 saatte bir bak; hazır olan güncellemeye boş bir anda geç
			time.Sleep(10 * time.Minute)
			if updReady != "" && mainW != nil {
				mainW.Dispatch(quietRestart)
			}
		}
	}
}

// quietRestart: tepsideyken ve görüşme yokken yeni sürüme geç (pencere açıksa dokunma)
func quietRestart() {
	if v, _, _ := pIsWindowVisible.Call(mainHwnd); v != 0 || ink.on || rc.on {
		return
	}
	mainW.Eval(`(()=>{try{if(` + busyJS + `)return}catch(e){}tpNative('{"t":"restart"}')})()`)
}

const busyJS = `typeof C!=='undefined'&&(C.in||C.isl)||typeof Rec!=='undefined'&&Rec.on`
