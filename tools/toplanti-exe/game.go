package main

// Şu an oynanan oyun (Discord gibi, elle yazmadan). Jarvis'teki game_now'ın Go hâli:
// SADECE ekranda görünür, başlıklı, büyük (≥400×300) ya da simge durumunda penceresi olan süreçlere bakılır
// → arkada çalışan servis/araç/duvar kâğıdı oyun sayılmaz. Öndeki pencere önce.

import (
	"path/filepath"
	"regexp"
	"strings"
	"sync"
	"time"
	"unsafe"

	"golang.org/x/sys/windows"
)

var gameExe = map[string]string{"robloxplayerbeta.exe": "Roblox", "fortniteclient-win64-shipping.exe": "Fortnite", "cs2.exe": "Counter-Strike 2",
	"gta5.exe": "Grand Theft Auto V", "gta5_enhanced.exe": "Grand Theft Auto V", "r5apex.exe": "Apex Legends",
	"r5apex_dx12.exe": "Apex Legends", "overwatch.exe": "Overwatch 2", "valorant-win64-shipping.exe": "VALORANT",
	"league of legends.exe": "League of Legends", "minecraft.windows.exe": "Minecraft", "javaw.exe": "", "rocketleague.exe": "Rocket League",
	"dota2.exe": "Dota 2", "eldenring.exe": "Elden Ring", "cod.exe": "Call of Duty", "rainbowsix.exe": "Rainbow Six Siege",
	"eafc25.exe": "EA SPORTS FC 25", "fc25.exe": "EA SPORTS FC 25", "eafc26.exe": "EA SPORTS FC 26", "fc26.exe": "EA SPORTS FC 26",
	"pubg.exe": "PUBG", "tslgame.exe": "PUBG", "genshinimpact.exe": "Genshin Impact", "zenlesszonezero.exe": "Zenless Zone Zero",
	"starrail.exe": "Honkai: Star Rail", "deadlock.exe": "Deadlock", "marvel-win64-shipping.exe": "Marvel Rivals",
	"brawlhalla.exe": "Brawlhalla", "among us.exe": "Among Us", "terraria.exe": "Terraria", "stardew valley.exe": "Stardew Valley",
	"witcher3.exe": "The Witcher 3", "cyberpunk2077.exe": "Cyberpunk 2077", "rdr2.exe": "Red Dead Redemption 2",
	"hollow_knight.exe": "Hollow Knight", "palworld-win64-shipping.exe": "Palworld", "helldivers2.exe": "Helldivers 2",
	"eurotrucks2.exe": "Euro Truck Simulator 2", "fallguys_client_game.exe": "Fall Guys", "destiny2.exe": "Destiny 2",
	"wow.exe": "World of Warcraft", "hearthstone.exe": "Hearthstone", "diablo iv.exe": "Diablo IV", "osu!.exe": "osu!",
	"mount & blade ii bannerlord.exe": "Mount & Blade II: Bannerlord", "bannerlord.exe": "Mount & Blade II: Bannerlord"}

var gameSkip = regexp.MustCompile(`(?i)(launcher|crash|report|helper|setup|install|unins|update|anticheat|easyanticheat|battleye|redist|vc_redist|dxsetup|cefprocess|webhelper|overlay|steamservice|steam\.exe|epicgames|eossdk|ue4prereq|be(service|launcher)|wallpaper|webwallpaper|server|dedicated|editor|tool|config|settings)`)
var gameNot = regexp.MustCompile(`(?i)(wallpaper|steamworks|steamvr|steam ?link|soundpad|lossless ?scaling|obs|voicemeeter|vtube|vseeface|rivatuner|msi afterburner|fps ?monitor|aseprite|blender|rpg ?maker|game ?maker|godot|unity hub|unreal engine|spacewar|proton|steamlinuxruntime|dedicated server|sdk|benchmark|3dmark|furmark|desktop ?mate|bongo ?cat|shimeji|ark tools|mod ?manager|vortex|launcher|riot client|directx|redist)`)

var gameMarks = []string{`\steamapps\common\`, `\epic games\`, `\xboxgames\`, `\riot games\`, `\gog galaxy\games\`, `\ubisoft game launcher\games\`, `\ea games\`}

func gameName(paths []string) string {
	for _, p := range paths {
		if n, ok := gameExe[strings.ToLower(filepath.Base(p))]; ok && n != "" {
			return n
		}
	}
	for _, p := range paths {
		p = strings.ReplaceAll(p, "/", `\`)
		low := strings.ToLower(p)
		if gameSkip.MatchString(filepath.Base(low)) {
			continue
		}
		for _, m := range gameMarks {
			if i := strings.Index(low, m); i >= 0 {
				rest := strings.Split(p[i+len(m):], `\`)
				if len(rest) > 1 {
					nm := strings.TrimSpace(rest[0])
					if nm != "" && !gameNot.MatchString(nm) {
						if len(nm) > 60 {
							nm = nm[:60]
						}
						return nm
					}
				}
			}
		}
	}
	return ""
}

func procPath(pid uint32) string {
	h, err := windows.OpenProcess(0x1000, false, pid) // PROCESS_QUERY_LIMITED_INFORMATION
	if err != nil {
		return ""
	}
	defer windows.CloseHandle(h)
	buf := make([]uint16, 1024)
	n := uint32(len(buf))
	if r, _, _ := pQueryFullProcessImageNameW.Call(uintptr(h), 0, uintptr(unsafe.Pointer(&buf[0])), uintptr(unsafe.Pointer(&n))); r == 0 {
		return ""
	}
	return windows.UTF16ToString(buf[:n])
}

var (
	gwMu     sync.Mutex
	gwPids   []uint32
	gwSeen   map[uint32]bool
	gwEnumCb = windows.NewCallback(func(h, _ uintptr) uintptr { gwAdd(h); return 1 })
)

func gwAdd(h uintptr) {
	if v, _, _ := pIsWindowVisible.Call(h); v == 0 {
		return
	}
	if o, _, _ := pGetWindow.Call(h, 4); o != 0 { // GW_OWNER: sahipli pencere (iletişim kutusu) sayılmaz
		return
	}
	if n, _, _ := pGetWindowTextLengthW.Call(h); n == 0 {
		return
	}
	if ic, _, _ := pIsIconic.Call(h); ic == 0 {
		var r rect
		pGetWindowRect.Call(h, uintptr(unsafe.Pointer(&r)))
		if r.R-r.L < 400 || r.B-r.T < 300 {
			return
		}
	}
	var pid uint32
	pGetWindowThreadProcessId.Call(h, uintptr(unsafe.Pointer(&pid)))
	if pid != 0 && !gwSeen[pid] {
		gwSeen[pid] = true
		gwPids = append(gwPids, pid)
	}
}

func gameWinPaths() []string {
	gwMu.Lock()
	defer gwMu.Unlock()
	gwPids, gwSeen = nil, map[uint32]bool{}
	if fg, _, _ := pGetForegroundWindow.Call(); fg != 0 {
		gwAdd(fg)
	}
	pEnumWindows.Call(gwEnumCb, 0)
	var out []string
	for _, pid := range gwPids {
		if p := procPath(pid); p != "" {
			out = append(out, p)
		}
	}
	return out
}

var gameCache struct {
	at time.Time
	v  string
}

func gameNow() string {
	if time.Since(gameCache.at) < 15*time.Second {
		return gameCache.v
	}
	v := gameName(gameWinPaths())
	gameCache.at, gameCache.v = time.Now(), v
	return v
}
