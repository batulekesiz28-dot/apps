#!/usr/bin/env python3
"""
JARVIS çekirdeği — bilgisayarında çalışır, AppShell'deki Jarvis ekranı buna bağlanır.

Ne yapar:
  • Hızlı yol: "google aç", "youtube'da lofi aç", "hesap makinesi aç", "sesi kıs", "sonraki şarkı" gibi komutlar
    yapay zekâya hiç sorulmadan anında (milisaniyeler) yapılır.
  • Ajan: diğer her şey Claude'a (claude-opus-5-5) gider; model araçlarla bilgisayarı ve tarayıcıyı kullanır,
    bir yol olmazsa başka yol dener, yaptığı her adımı sohbete canlı yazar.
  • Onay: geri alınamaz işler (komut çalıştırma, gönder/yayınla/yorum/sil/satın al…) senden onay almadan yapılmaz.

EK PAKET YOK: sadece Python'un kendisi. (Windows'un Akıllı Uygulama Denetimi pip paketlerinin imzasız parçalarını ve
internetten inen .bat dosyalarını engelliyor; bu yüzden klavye/fare/ekran Windows'un kendi çağrılarıyla (ctypes),
tarayıcı Chrome/Edge'in kendi kontrol kanalıyla (DevTools), Claude bağlantısı Python'un kendi HTTPS'iyle yapılır.)

Güvenlik: sunucu sadece bu bilgisayardan (127.0.0.1) ve sadece AppShell adresinden bağlantı kabul eder;
ilk bağlantıda bu pencerede yazan 6 haneli kodu AppShell'e girersin (eşleştirme). Anahtarın sadece bu klasördeki
ayarlar.json'da durur, hiçbir yere gönderilmez (sadece Anthropic API'ye).

Kurulum (Windows, Win+R'ye yapıştır):
  py -c "import urllib.request as u;exec(u.urlopen('https://batulekesiz28-dot.github.io/apps/jarvis/kur.py').read())"
Çalıştır:  python jarvis.py          Test: python jarvis.py --sahte  (hiçbir şeyi gerçekten yapmaz)
"""
import asyncio, base64, datetime, hashlib, html as htmlmod, json, os, pathlib, platform, random, re, secrets, shutil, struct, subprocess, sys, tempfile, threading, time, zlib
import urllib.error, urllib.parse, urllib.request

try:
    sys.stdout.reconfigure(encoding="utf-8")  # Windows konsolunda Türkçe karakterler
except Exception:
    pass

VERSION = "2026.12.16a"
UA = "Jarvis/" + VERSION  # bazı servisler (Cloudflare arkasındakiler) Python'un varsayılan kimliğini engelliyor
ROOT = pathlib.Path(__file__).resolve().parent
CFG = ROOT / "ayarlar.json"
MEM = ROOT / "hafiza.json"
SHOTS = ROOT / "ekran"
ARAC = ROOT / "araclar"  # Jarvis'in kendi yazdığı araçlar (onayınla kaydedilir)
PORT = 8765
CDP_PORT = 9223
OS = platform.system()  # Windows | Darwin | Linux
WIN, MAC = OS == "Windows", OS == "Darwin"
MOCK = "--sahte" in sys.argv
HUB = "https://batulekesiz28-dot.github.io/apps/"
ORIGINS = ["https://batulekesiz28-dot.github.io", "http://localhost:8766", "http://127.0.0.1:8766", f"http://127.0.0.1:{PORT}", f"http://localhost:{PORT}"]
MODEL = "claude-opus-5-5"
LOCAL = urllib.request.build_opener(urllib.request.ProxyHandler({}))  # 127.0.0.1 istekleri vekil sunucuya gitmesin


def log(*a):
    print(time.strftime("%H:%M:%S"), *a, flush=True)


# ───────────────────────── ayarlar ─────────────────────────
def load_cfg():
    try:
        c = json.loads(CFG.read_text("utf-8"))
    except Exception:
        c = {}
    c.setdefault("api_key", "")
    c.setdefault("pair", f"{secrets.randbelow(900000) + 100000}")
    c.setdefault("tokens", [])
    c.setdefault("effort", "low")   # low = en hızlı; medium/high daha derin düşünür
    c.setdefault("fast", False)     # Claude hızlı mod (2 kat fiyat)
    c.setdefault("provider", "")    # gemini | groq | openrouter (ücretsiz) | claude (ücretli); boşsa anahtarı olandan seçilir
    c.setdefault("keys", {})        # ücretsiz sağlayıcı anahtarları
    return c


def save_cfg():
    CFG.write_text(json.dumps(cfg, ensure_ascii=False, indent=1), "utf-8")


cfg = load_cfg()
save_cfg()


def api_key():
    return cfg["api_key"] or os.environ.get("ANTHROPIC_API_KEY", "")


# Ücretsiz sağlayıcılar (hepsi OpenAI uyumlu sohbet + araç çağırma). Model adları sık değiştiği için sabit yazılmaz:
# anahtarın erişebildiği modeller listelenir, en iyisi seçilir; kota yoksa sıradakine geçilir.
FREE = {
    "gemini": {"name": "Gemini", "url": "https://generativelanguage.googleapis.com/v1beta/", "vision": True},  # Google'ın kendi yolu: "AIza…" ve yeni "AQ.…" anahtarlar
    "groq": {"name": "Groq", "url": "https://api.groq.com/openai/v1/", "vision": False},
    "openrouter": {"name": "OpenRouter", "url": "https://openrouter.ai/api/v1/", "vision": False},
    # 2026-11-30: kartsız ücretsiz katmanı olan OpenAI uyumlu servisler (GitHub Models kapandı, Cerebras kart istiyor → yok)
    "mistral": {"name": "Mistral", "url": "https://api.mistral.ai/v1/", "vision": False},
    "nvidia": {"name": "NVIDIA", "url": "https://integrate.api.nvidia.com/v1/", "vision": False},
    "sambanova": {"name": "SambaNova", "url": "https://api.sambanova.ai/v1/", "vision": False},
    "cohere": {"name": "Cohere", "url": "https://api.cohere.ai/compatibility/v1/", "vision": False},
    # Yerel yapay zekâ: Ollama bilgisayarda çalışıyorsa (anahtar yok, sınır yok, internet gerekmez; kalite/hız bilgisayara bağlı)
    "ollama": {"name": "Yerel (Ollama)", "url": os.environ.get("JARVIS_OLLAMA_URL", "http://127.0.0.1:11434/v1/"), "vision": False},
}
PROVS = ["gemini", "groq", "mistral", "nvidia", "sambanova", "cohere", "openrouter", "ollama", "claude"]
OLL = {"at": 0, "up": False}


def ollama_up():
    """Ollama açık mı (30 sn önbellek; 127.0.0.1'e vekilsiz, 0,6 sn)."""
    if time.time() - OLL["at"] < 30:
        return OLL["up"]
    OLL["at"] = time.time()
    try:
        u = FREE["ollama"]["url"].replace("/v1/", "/api/tags")
        with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(u, timeout=0.6) as r:
            OLL["models"] = [m.get("name", "") for m in json.loads(r.read()).get("models", [])]
        OLL["up"] = True
    except Exception:
        OLL["up"] = False
    return OLL["up"]
PNAME = {**{k: v["name"] for k, v in FREE.items()}, "claude": "Claude"}


def key_of(p):
    if p == "ollama":
        return "yerel" if ollama_up() else ""
    return api_key() if p == "claude" else str(cfg["keys"].get(p) or "")


def prov():
    p = cfg.get("provider")
    if p in PROVS:
        return p
    return next((k for k in PROVS if key_of(k)), "gemini")


def memory():
    try:
        return json.loads(MEM.read_text("utf-8"))
    except Exception:
        return []


# ───────────────────────── işletim sistemi yardımcıları ─────────────────────────
def os_open(target: str):
    """Adres, dosya ya da uygulama kısayolunu varsayılan programla aç (en hızlı yol)."""
    if MOCK:
        return
    if WIN:
        os.startfile(target)  # type: ignore[attr-defined]
    elif MAC:
        subprocess.Popen(["open", target])
    elif shutil.which("xdg-open"):
        subprocess.Popen(["xdg-open", target], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    else:
        import webbrowser
        if not webbrowser.open(target):
            raise RuntimeError("açacak program bulunamadı")


SITES = {
    "google": "https://www.google.com", "youtube": "https://www.youtube.com", "youtube music": "https://music.youtube.com",
    "yt music": "https://music.youtube.com", "gmail": "https://mail.google.com", "mail": "https://mail.google.com",
    "whatsapp": "https://web.whatsapp.com", "instagram": "https://www.instagram.com", "twitter": "https://x.com", "x": "https://x.com",
    "chatgpt": "https://chatgpt.com", "claude": "https://claude.ai", "github": "https://github.com", "netflix": "https://www.netflix.com",
    "haritalar": "https://maps.google.com", "harita": "https://maps.google.com", "google maps": "https://maps.google.com",
    "drive": "https://drive.google.com", "google drive": "https://drive.google.com", "takvim": "https://calendar.google.com",
    "google takvim": "https://calendar.google.com", "çeviri": "https://translate.google.com", "google çeviri": "https://translate.google.com",
    "reddit": "https://www.reddit.com", "linkedin": "https://www.linkedin.com", "twitch": "https://www.twitch.tv",
    "appshell": HUB, "notlar": HUB + "apps/notlar/", "galeri": HUB + "apps/galeri/", "haberler": HUB + "apps/haberler/",
    "study log": HUB + "apps/studylog/", "hava durumu": "https://www.google.com/search?q=hava+durumu", "spotify web": "https://open.spotify.com",
}
WIN_APPS = {
    "hesap makinesi": "calc", "hesap makinası": "calc", "not defteri": "notepad", "paint": "mspaint", "dosya gezgini": "explorer",
    "dosyalar": "explorer", "gezgin": "explorer", "ayarlar": "ms-settings:", "görev yöneticisi": "taskmgr", "komut istemi": "cmd",
    "terminal": "wt", "powershell": "powershell", "word": "winword", "excel": "excel", "powerpoint": "powerpnt", "kamera": "microsoft.windows.camera:",
    "saat": "ms-clock:", "mağaza": "ms-windows-store:", "vs code": "code", "kod": "code", "denetim masası": "control", "ekran alıntısı": "ms-screenclip:",
}
MAC_APPS = {"hesap makinesi": "Calculator", "not defteri": "TextEdit", "ayarlar": "System Settings", "dosyalar": "Finder", "terminal": "Terminal", "saat": "Clock"}

_START = None


def start_menu():
    """Windows Başlat menüsü kısayolları: ad → .lnk yolu (bir kez taranır)."""
    global _START
    if _START is not None:
        return _START
    _START = {}
    if WIN:
        for base in [os.environ.get("PROGRAMDATA", r"C:\ProgramData"), os.environ.get("APPDATA", "")]:
            d = pathlib.Path(base) / "Microsoft/Windows/Start Menu/Programs"
            if d.exists():
                for p in d.rglob("*"):
                    if p.suffix.lower() in (".lnk", ".url"):
                        _START.setdefault(p.stem.lower(), str(p))
    return _START


def norm_name(s: str) -> str:
    """'youtube'u', 'google'ı', 'googleı', 'spotify'ı', 'hesap makinesini' → yalın ad."""
    s = s.strip().lower().replace("’", "'").strip(" .!?")
    s = re.sub(r"'(y?[ıiuü]|n[ıiuü]|[ıiuü]n[ıi]?|y[ae]|[ae]|d[ae]|t[ae])$", "", s)
    known = lambda x: x in SITES or x in WIN_APPS or x in MAC_APPS
    if not known(s):
        for cut in ("nı", "ni", "nu", "nü", "yı", "yi", "yu", "yü", "ı", "i", "u", "ü"):
            if s.endswith(cut) and known(s[: -len(cut)]):
                return s[: -len(cut)]
    return s


def find_app(name: str):
    """Uygulamayı bul: bilinen adlar → Başlat menüsü → PATH. (yol, tür) ya da None."""
    n = norm_name(name)
    if WIN and n in WIN_APPS:
        return WIN_APPS[n]
    if MAC and n in MAC_APPS:
        return MAC_APPS[n]
    sm = start_menu()
    if n in sm:
        return sm[n]
    for k, v in sm.items():
        if k.startswith(n) or n in k.split():
            return v
    w = shutil.which(n.replace(" ", ""))
    return w


def open_any(target: str):
    """Site adı / adres / uygulama / dosya — en kısa yoldan aç. (yapılan iş açıklaması) döner, olmazsa None."""
    t = target.strip()
    n = norm_name(t)
    if re.match(r"^https?://", t):
        os_open(t); return f"{t} açıldı"
    if n in SITES:
        os_open(SITES[n]); return f"{n} açıldı"
    if re.match(r"^[\w.-]+\.(com|net|org|io|ai|dev|app|co|tr|edu|gov)(\.tr)?(/.*)?$", n):
        os_open("https://" + n); return f"{n} açıldı"
    p = pathlib.Path(os.path.expandvars(os.path.expanduser(t)))
    if p.exists():
        os_open(str(p)); return f"{p} açıldı"
    app = find_app(t)
    if app:
        if MAC and not app.startswith("/"):
            not MOCK and subprocess.Popen(["open", "-a", app])
        elif WIN and not os.path.isabs(app) and not app.endswith(":"):
            not MOCK and subprocess.Popen(f'start "" {app}', shell=True)
        else:
            os_open(app)
        return f"{t} açıldı"
    return None


# ── pencereler (Windows): öndeki pencere, açık pencereler, öne getir / küçült / büyüt / kapat ──
# ── şu an oynanan oyun (Toplantı'da arkadaşlara "oynuyor" durumu; Discord gibi) ──
# Ek paket yok: çalışan süreçlerin dosya yolları (psapi EnumProcesses + QueryFullProcessImageNameW).
GAME_EXE = {"robloxplayerbeta.exe": "Roblox", "fortniteclient-win64-shipping.exe": "Fortnite", "cs2.exe": "Counter-Strike 2",
            "gta5.exe": "Grand Theft Auto V", "gta5_enhanced.exe": "Grand Theft Auto V", "r5apex.exe": "Apex Legends",
            "r5apex_dx12.exe": "Apex Legends", "overwatch.exe": "Overwatch 2", "valorant-win64-shipping.exe": "VALORANT",
            "league of legends.exe": "League of Legends", "minecraft.windows.exe": "Minecraft", "rocketleague.exe": "Rocket League",
            "dota2.exe": "Dota 2", "eldenring.exe": "Elden Ring", "cod.exe": "Call of Duty", "rainbowsix.exe": "Rainbow Six Siege",
            "eafc25.exe": "EA SPORTS FC 25", "fc25.exe": "EA SPORTS FC 25", "eafc26.exe": "EA SPORTS FC 26", "fc26.exe": "EA SPORTS FC 26",
            "pubg.exe": "PUBG", "tslgame.exe": "PUBG", "genshinimpact.exe": "Genshin Impact", "zenlesszonezero.exe": "Zenless Zone Zero",
            "starrail.exe": "Honkai: Star Rail", "deadlock.exe": "Deadlock", "marvel-win64-shipping.exe": "Marvel Rivals"}
GAME_SKIP = re.compile(r"(launcher|crash|report|helper|setup|install|unins|update|anticheat|easyanticheat|battleye|redist|vc_redist|dxsetup|cefprocess|webhelper|overlay|steamservice|steam\.exe|epicgames|eossdk|ue4prereq|be(service|launcher)|wallpaper|webwallpaper|server|dedicated|editor|tool|config|settings)", re.I)
# Steam/Epic klasöründe olup OYUN OLMAYAN programlar (kullanıcı: “oynamadığım oyunları gösteriyor”): duvar kâğıdı, VR, ses/ekran araçları
GAME_NOT = re.compile(r"(wallpaper|steamworks|steamvr|steam ?link|soundpad|lossless ?scaling|obs|voicemeeter|vtube|vseeface|rivatuner|msi afterburner|fps ?monitor|aseprite|blender|rpg ?maker|game ?maker|godot|unity hub|unreal engine|spacewar|proton|steamlinuxruntime|dedicated server|sdk|benchmark|3dmark|furmark|desktop ?mate|bongo ?cat|shimeji|ark tools|mod ?manager|vortex|launcher|riot client|directx|redist)", re.I)
_GAME = {"at": 0.0, "v": ""}

def _proc_paths():
    import ctypes
    from ctypes import wintypes
    psapi = ctypes.WinDLL("psapi")
    k32 = ctypes.WinDLL("kernel32")
    arr = (wintypes.DWORD * 4096)()
    cb = wintypes.DWORD()
    if not psapi.EnumProcesses(ctypes.byref(arr), ctypes.sizeof(arr), ctypes.byref(cb)):
        return []
    out = []
    for pid in arr[: cb.value // 4]:
        h = k32.OpenProcess(0x1000, False, pid)  # PROCESS_QUERY_LIMITED_INFORMATION
        if not h:
            continue
        try:
            buf = ctypes.create_unicode_buffer(1024)
            n = wintypes.DWORD(1024)
            if k32.QueryFullProcessImageNameW(h, 0, buf, ctypes.byref(n)):
                out.append(buf.value)
        finally:
            k32.CloseHandle(h)
    return out

def game_name(paths):
    """süreç yollarından oyunun adı: bilinen exe, Steam/Epic/Xbox/Riot klasörü"""
    for pth in paths:
        exe = os.path.basename(pth).lower()
        if exe in GAME_EXE:
            return GAME_EXE[exe]
    for pth in paths:
        low = pth.replace("/", "\\").lower()
        if GAME_SKIP.search(os.path.basename(low)):
            continue
        for mark in ("\\steamapps\\common\\", "\\epic games\\", "\\xboxgames\\", "\\riot games\\", "\\gog galaxy\\games\\", "\\ubisoft game launcher\\games\\", "\\ea games\\"):
            i = low.find(mark)
            if i >= 0:
                rest = pth.replace("/", "\\")[i + len(mark):].split("\\")
                nm = rest[0].strip() if len(rest) > 1 else ""
                if nm and not GAME_NOT.search(nm):
                    return nm[:60]
    return ""

def _game_win_paths():
    """SADECE ekranda büyük, görünür penceresi olan süreçlerin yolları (öndeki önce). Arkada çalışan servis/araç/duvar kâğıdı
    sayılmaz → oyun kapatılınca ya da hiç açılmamışsa “oynuyor” görünmez. Simge durumundaki oyun da sayılır (alt+tab)."""
    import ctypes
    from ctypes import wintypes
    u, k32 = ctypes.windll.user32, ctypes.WinDLL("kernel32")
    pids, seen = [], set()
    fg = u.GetForegroundWindow()
    PROC = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)

    def add(h):
        if not u.IsWindowVisible(h) or u.GetWindow(h, 4) or not u.GetWindowTextLengthW(h):
            return
        if not u.IsIconic(h):
            r = wintypes.RECT()
            u.GetWindowRect(h, ctypes.byref(r))
            if r.right - r.left < 400 or r.bottom - r.top < 300:
                return
        pid = wintypes.DWORD()
        u.GetWindowThreadProcessId(h, ctypes.byref(pid))
        if pid.value and pid.value not in seen:
            seen.add(pid.value); pids.append(pid.value)

    if fg:
        add(fg)
    cb = PROC(lambda h, _l: (add(h), True)[1])
    u.EnumWindows(cb, 0)
    out = []
    for pid in pids:
        h = k32.OpenProcess(0x1000, False, pid)
        if not h:
            continue
        try:
            buf = ctypes.create_unicode_buffer(1024)
            n = wintypes.DWORD(1024)
            if k32.QueryFullProcessImageNameW(h, 0, buf, ctypes.byref(n)):
                out.append(buf.value)
        finally:
            k32.CloseHandle(h)
    return out

def game_now():
    if not WIN or MOCK:
        return ""
    if time.time() - _GAME["at"] < 20:
        return _GAME["v"]
    try:
        v = game_name(_game_win_paths())
    except Exception:
        v = ""
    _GAME.update(at=time.time(), v=v)
    return v

def _wins():
    """Görünür, başlıklı üst düzey pencereler: [(hwnd, başlık)] (öndeki ilk)."""
    if not WIN:
        return []
    import ctypes
    from ctypes import wintypes
    u = ctypes.windll.user32
    out = []
    PROC = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)

    def cb(h, _l):
        if u.IsWindowVisible(h) and not u.GetWindow(h, 4):  # GW_OWNER yok = gerçek uygulama penceresi
            n = u.GetWindowTextLengthW(h)
            if n:
                b = ctypes.create_unicode_buffer(n + 1); u.GetWindowTextW(h, b, n + 1)
                t = b.value.strip()
                if t and t not in ("Program Manager", "Windows Input Experience", "Settings", "Microsoft Text Input Application"):
                    out.append((h, t))
        return True
    u.EnumWindows(PROC(cb), 0)
    fg = u.GetForegroundWindow()
    out.sort(key=lambda x: x[0] != fg)
    return out[:25]


def win_ctx():
    try:
        w = _wins()
    except Exception:
        return ""
    if not w:
        return ""
    return f"; öndeki pencere: {w[0][1][:80]}" + (f"; açık pencereler: {' | '.join(t[:50] for _, t in w[1:12])}" if len(w) > 1 else "")


def win_act(title, action):
    if not WIN:
        raise RuntimeError("pencere yönetimi şimdilik sadece Windows'ta")
    import ctypes
    u = ctypes.windll.user32
    q = norm_name(title)
    W = _wins()
    hit = next(((h, t) for h, t in W if norm_name(t) == q), None) or next(((h, t) for h, t in W if q and q in norm_name(t)), None)
    if not hit:
        raise ValueError("böyle bir pencere yok. Açık olanlar: " + " | ".join(t[:50] for _, t in W[:15]))
    h, t = hit
    if action == "close":
        u.PostMessageW(h, 0x0010, 0, 0)  # WM_CLOSE: kaydedilmemiş iş varsa uygulama kendisi sorar
    elif action == "minimize":
        u.ShowWindow(h, 6)
    elif action == "maximize":
        u.ShowWindow(h, 3); u.SetForegroundWindow(h)
    else:
        u.ShowWindow(h, 9); u.keybd_event(0x12, 0, 0, 0); u.SetForegroundWindow(h); u.keybd_event(0x12, 0, 2, 0)  # Alt hilesi: Windows öne almayı engellemesin
    return t


def clip_get():
    if MOCK:
        return "(sahte pano)"
    if WIN:
        r = subprocess.run(["powershell", "-NoProfile", "-Command", "Get-Clipboard -Raw"], capture_output=True, text=True, timeout=10, encoding="utf-8", errors="replace")
        return (r.stdout or "").strip()
    r = subprocess.run(["pbpaste"] if MAC else ["xclip", "-o", "-selection", "clipboard"], capture_output=True, text=True, timeout=10)
    return (r.stdout or "").strip()


def clip_set(t):
    if MOCK:
        return
    if WIN:
        subprocess.run(["powershell", "-NoProfile", "-Command", "$input | Set-Clipboard"], input=t, text=True, timeout=10, encoding="utf-8")
    else:
        subprocess.run(["pbcopy"] if MAC else ["xclip", "-selection", "clipboard"], input=t, text=True, timeout=10)


def lock_pc():
    if MOCK:
        return
    if WIN:
        U32.LockWorkStation()
    elif MAC:
        subprocess.Popen(["pmset", "displaysleepnow"])
    else:
        subprocess.Popen(["loginctl", "lock-session"])


# ───────────────────────── klavye · fare · ekran (ek paket yok) ─────────────────────────
class NotHere(RuntimeError):
    pass


VK = {"enter": 0x0D, "return": 0x0D, "tab": 0x09, "esc": 0x1B, "space": 0x20, "backspace": 0x08, "delete": 0x2E, "del": 0x2E,
      "home": 0x24, "end": 0x23, "pageup": 0x21, "pagedown": 0x22, "up": 0x26, "down": 0x28, "left": 0x25, "right": 0x27,
      "ctrl": 0x11, "alt": 0x12, "shift": 0x10, "win": 0x5B, "cmd": 0x5B, "super": 0x5B, "meta": 0x5B, "menu": 0x5D,
      "volumeup": 0xAF, "volumedown": 0xAE, "volumemute": 0xAD, "nexttrack": 0xB0, "prevtrack": 0xB1, "playpause": 0xB3,
      "printscreen": 0x2C, "insert": 0x2D, "capslock": 0x14}
VK.update({f"f{i}": 0x6F + i for i in range(1, 13)})
EXT = {0x21, 0x22, 0x23, 0x24, 0x25, 0x26, 0x27, 0x28, 0x2D, 0x2E, 0x5B, 0x5D, 0xAD, 0xAE, 0xAF, 0xB0, 0xB1, 0xB3}
XDO = {"enter": "Return", "esc": "Escape", "win": "super", "cmd": "super", "meta": "super", "pageup": "Prior", "pagedown": "Next",
       "volumeup": "XF86AudioRaiseVolume", "volumedown": "XF86AudioLowerVolume", "volumemute": "XF86AudioMute",
       "playpause": "XF86AudioPlay", "nexttrack": "XF86AudioNext", "prevtrack": "XF86AudioPrev", "del": "Delete", "backspace": "BackSpace"}


def key_name(n: str) -> str:
    n = n.strip().lower().replace(" ", "")
    n = n.replace("arrow", "").replace("winleft", "win").replace("windows", "win").replace("command", "cmd").replace("control", "ctrl")
    return {"pgup": "pageup", "pgdn": "pagedown", "escape": "esc", "ctl": "ctrl", "option": "alt"}.get(n, n)


if WIN:
    import ctypes
    from ctypes import wintypes as W
    U32, GDI = ctypes.windll.user32, ctypes.windll.gdi32
    try:
        ctypes.windll.shcore.SetProcessDpiAwareness(2)  # gerçek piksel: ekran %125/%150 ölçekliyken de tıklama doğru yere
    except Exception:
        try:
            U32.SetProcessDPIAware()
        except Exception:
            pass

    class KI(ctypes.Structure):
        _fields_ = [("vk", W.WORD), ("scan", W.WORD), ("flags", W.DWORD), ("time", W.DWORD), ("extra", ctypes.c_size_t)]

    class MI(ctypes.Structure):
        _fields_ = [("dx", W.LONG), ("dy", W.LONG), ("data", W.DWORD), ("flags", W.DWORD), ("time", W.DWORD), ("extra", ctypes.c_size_t)]

    class _IU(ctypes.Union):
        _fields_ = [("ki", KI), ("mi", MI)]

    class INP(ctypes.Structure):
        _fields_ = [("type", W.DWORD), ("u", _IU)]

    class BIH(ctypes.Structure):
        _fields_ = [("size", W.DWORD), ("w", W.LONG), ("h", W.LONG), ("planes", W.WORD), ("bits", W.WORD), ("comp", W.DWORD),
                    ("isize", W.DWORD), ("xp", W.LONG), ("yp", W.LONG), ("used", W.DWORD), ("imp", W.DWORD)]

    VP = ctypes.c_void_p
    for _f, _r, _a in [(U32.SendInput, W.UINT, (W.UINT, VP, ctypes.c_int)), (U32.GetDC, VP, (VP,)), (U32.ReleaseDC, ctypes.c_int, (VP, VP)),
                       (U32.VkKeyScanW, ctypes.c_short, (W.WCHAR,)), (U32.SetCursorPos, W.BOOL, (ctypes.c_int, ctypes.c_int)),
                       (GDI.CreateCompatibleDC, VP, (VP,)), (GDI.CreateCompatibleBitmap, VP, (VP, ctypes.c_int, ctypes.c_int)),
                       (GDI.SelectObject, VP, (VP, VP)), (GDI.SetStretchBltMode, ctypes.c_int, (VP, ctypes.c_int)),
                       (GDI.SetBrushOrgEx, W.BOOL, (VP, ctypes.c_int, ctypes.c_int, VP)),
                       (GDI.StretchBlt, W.BOOL, (VP, ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_int, VP, ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_int, W.DWORD)),
                       (GDI.GetDIBits, ctypes.c_int, (VP, VP, W.UINT, W.UINT, VP, VP, W.UINT)), (GDI.DeleteObject, W.BOOL, (VP,)), (GDI.DeleteDC, W.BOOL, (VP,))]:
        _f.restype, _f.argtypes = _r, _a

    def _send(items):
        for i in range(0, len(items), 200):
            part = items[i:i + 200]
            U32.SendInput(len(part), (INP * len(part))(*part), ctypes.sizeof(INP))
            time.sleep(0.004)

    def _kb(vk, up=False, scan=0, uni=False):
        return INP(1, _IU(ki=KI(vk, scan, (2 if up else 0) | (4 if uni else 0) | (1 if vk in EXT else 0), 0, 0)))

    def _ms(flags):
        return INP(0, _IU(mi=MI(0, 0, 0, flags, 0, 0)))

    def vk_of(n):
        k = key_name(n)
        if k in VK:
            return VK[k]
        if len(k) == 1:
            if k.isascii() and k.isalnum():
                return ord(k.upper())
            r = U32.VkKeyScanW(k) & 0xFF  # Türkçe klavye düzenine göre (ö, ç, ş…)
            if r != 0xFF:
                return r
        raise ValueError(f"tanınmayan tuş: {n}")


def keys(*names, times=1):
    """Tuşa / kısayola bas: keys('volumeup', times=5), keys('ctrl', 't')."""
    if MOCK:
        return
    if WIN:
        vks = [vk_of(n) for n in names]
        _send(([_kb(v) for v in vks] + [_kb(v, True) for v in reversed(vks)]) * times)
    elif MAC:
        k = [key_name(n) for n in names]
        vol = {"volumeup": "set volume output volume ((output volume of (get volume settings)) + 12)",
               "volumedown": "set volume output volume ((output volume of (get volume settings)) - 12)", "volumemute": "set volume with output muted"}
        if len(k) == 1 and k[0] in vol:
            subprocess.run(["osascript", "-e", vol[k[0]]]); return
        mods = {"cmd": "command down", "ctrl": "control down", "alt": "option down", "shift": "shift down"}
        m = [mods[x] for x in k[:-1] if x in mods]
        codes = {"enter": 36, "tab": 48, "esc": 53, "space": 49, "backspace": 51, "delete": 117, "left": 123, "right": 124, "down": 125, "up": 126}
        last = k[-1]
        what = f"key code {codes[last]}" if last in codes else f'keystroke "{last}"' if len(last) == 1 else None
        if not what:
            raise NotHere(f"Mac'te '{last}' tuşu henüz desteklenmiyor.")
        for _ in range(times):
            subprocess.run(["osascript", "-e", f'tell application "System Events" to {what}' + (f" using {{{', '.join(m)}}}" if m else "")])
    elif shutil.which("xdotool"):
        subprocess.run(["xdotool", "key", "--repeat", str(times), "+".join(XDO.get(key_name(n), key_name(n)) for n in names)])
    else:
        raise NotHere("Bu sistemde klavye kontrolü yok (xdotool kur).")


def os_type(txt: str):
    """Odaktaki yere yaz. Windows'ta Unicode tuş olayları: Türkçe karakterler de doğru yazılır, pano bozulmaz."""
    if MOCK:
        return
    if WIN:
        items = []
        for ch in txt.replace("\r", ""):
            if ch == "\n":
                items += [_kb(0x0D), _kb(0x0D, True)]
                continue
            b = ch.encode("utf-16-le")
            for cu in struct.unpack(f"<{len(b) // 2}H", b):
                items += [_kb(0, scan=cu, uni=True), _kb(0, True, scan=cu, uni=True)]
        _send(items)
    elif MAC:
        subprocess.run(["osascript", "-e", 'tell application "System Events" to keystroke ' + json.dumps(txt)])
    elif shutil.which("xdotool"):
        subprocess.run(["xdotool", "type", "--delay", "4", txt])
    else:
        raise NotHere("Bu sistemde klavye kontrolü yok (xdotool kur).")


def mouse_click(x, y, double=False, right=False):
    if MOCK:
        return
    if WIN:
        U32.SetCursorPos(int(x), int(y)); time.sleep(0.04)
        d, u = (0x8, 0x10) if right else (0x2, 0x4)
        for _ in range(2 if double else 1):
            _send([_ms(d), _ms(u)]); time.sleep(0.05)
    elif shutil.which("xdotool"):
        subprocess.run(["xdotool", "mousemove", str(int(x)), str(int(y)), "click", "--repeat", "2" if double else "1", "3" if right else "1"])
    elif MAC and shutil.which("cliclick"):
        subprocess.run(["cliclick", ("rc:" if right else "dc:" if double else "c:") + f"{int(x)},{int(y)}"])
    else:
        raise NotHere("Bu sistemde ekrana tıklama yok; tarayıcı araçlarını (browser_*) kullan.")


# ── Toplantı uzaktan kontrolü ────────────────────────────────────────────────
# Sadece ekranını paylaşan kişi Toplantı'da “İzin ver”e bastıktan sonra, o sayfanın açtığı (eşleşmiş) bağlantıdan gelir.
# Koordinatlar 0..1 (paylaşılan ekran görüntüsüne göre) → paylaşılan monitöre eşlenir. Yerel kullanıcı fareyi oynatınca uzaktaki 2 sn bekler.
BKEY = {"ContextMenu": "menu", "AltGraph": "alt", "OS": "win", " ": "space", "Del": "delete"}


class RemoteCtl:
    def __init__(self):
        self.sess = None; self.rect = (0, 0, 1, 1); self.last = None; self.pause = 0.0; self.btn = set(); self.keys = set()

    @staticmethod
    def monitors():
        out = []
        if not WIN:
            return out
        try:
            class RECT(ctypes.Structure):
                _fields_ = [("l", W.LONG), ("t", W.LONG), ("r", W.LONG), ("b", W.LONG)]

            class MINFO(ctypes.Structure):
                _fields_ = [("size", W.DWORD), ("mon", RECT), ("work", RECT), ("flags", W.DWORD)]
            CB = ctypes.WINFUNCTYPE(W.BOOL, ctypes.c_void_p, ctypes.c_void_p, ctypes.c_void_p, W.LPARAM)

            def cb(h, dc, rc, lp):
                mi = MINFO(); mi.size = ctypes.sizeof(MINFO)
                if U32.GetMonitorInfoW(ctypes.c_void_p(h), ctypes.byref(mi)):
                    r = mi.mon; out.append((r.l, r.t, r.r - r.l, r.b - r.t, bool(mi.flags & 1)))
                return True
            U32.EnumDisplayMonitors(None, None, CB(cb), 0)
        except Exception as e:
            log("monitör listesi alınamadı: " + str(e))
        return out

    def start(self, sess, w, h):
        ms = self.monitors() or [(0, 0, U32.GetSystemMetrics(0), U32.GetSystemMetrics(1), True)]
        ar = (w / h) if w and h else 0

        def score(m):  # önce aynı boy, sonra en yakın en-boy oranı, eşitse ana ekran
            return (0 if (m[2], m[3]) == (w, h) else 1, abs(m[2] / max(m[3], 1) - ar) if ar else 0, 0 if m[4] else 1)
        self.stop()
        self.rect = min(ms, key=score)[:4]; self.sess = sess; self.last = None; self.pause = 0.0
        log(f"Uzaktan kontrol açıldı (Toplantı) → ekran {self.rect}")
        return len(ms)

    def stop(self, sess=None):
        if sess is not None and sess is not self.sess:
            return
        if self.sess is not None and WIN:
            try:  # basılı kalan tuş / düğme bırakılsın
                ups = {1: 0x4, 2: 0x10, 4: 0x40}
                items = [_kb(v, True) for v in self.keys] + [_ms(ups[b]) for b in self.btn]
                if items:
                    _send(items)
            except Exception:
                pass
            log("Uzaktan kontrol kapandı.")
        self.sess = None; self.btn.clear(); self.keys.clear()

    def _xy(self, x, y):
        l, t, w, h = self.rect
        cl = lambda v: max(0.0, min(1.0, float(v)))
        return int(l + cl(x) * (w - 1)), int(t + cl(y) * (h - 1))

    def _local(self):
        """İmleç bizim koyduğumuz yerde değilse yerel kullanıcı oynatmıştır → 2 sn ona bırak."""
        pt = W.POINT()
        if self.last is None or not U32.GetCursorPos(ctypes.byref(pt)):
            return False
        if abs(pt.x - self.last[0]) + abs(pt.y - self.last[1]) > 24:
            self.pause = time.time() + 2; self.last = (pt.x, pt.y)
            return True
        return False

    def do(self, sess, m):
        if not WIN or MOCK or sess is not self.sess:
            return
        e = m.get("e")
        if time.time() < self.pause or (e in ("mv", "dn", "up", "wh") and self._local()):
            return
        if e in ("mv", "dn", "up"):
            x, y = self._xy(m.get("x", 0), m.get("y", 0)); U32.SetCursorPos(x, y); self.last = (x, y)
        if e in ("dn", "up"):
            b = {0: 1, 1: 4, 2: 2}.get(int(m.get("b", 0) or 0), 1)
            fl = {1: (0x2, 0x4), 2: (0x8, 0x10), 4: (0x20, 0x40)}[b]
            _send([_ms(fl[0] if e == "dn" else fl[1])])
            (self.btn.add if e == "dn" else self.btn.discard)(b)
        elif e == "wh":
            d = int(max(-1200, min(1200, -float(m.get("dy", 0) or 0))))
            if d:
                _send([INP(0, _IU(mi=MI(0, 0, d & 0xFFFFFFFF, 0x800, 0, 0)))])
        elif e in ("kd", "ku"):
            k = str(m.get("k", ""))[:24]
            try:
                v = vk_of(BKEY.get(k, k))
            except ValueError:
                return
            _send([_kb(v, e == "ku")])
            (self.keys.add if e == "kd" else self.keys.discard)(v)
        elif e == "tx":
            os_type(str(m.get("text", ""))[:8])


RCTL = RemoteCtl()


def png_bytes(w, h, rgb: bytes) -> bytes:
    """Ham RGB → PNG (sadece zlib; ek paket yok)."""
    row = w * 3
    raw = b"".join(b"\x00" + rgb[y * row:(y + 1) * row] for y in range(h))
    chunk = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw, 6)) + chunk(b"IEND", b"")


def shot(max_w=1280):
    """Ekran görüntüsü → (biçim, bayt, ölçek). ölçek = ekran pikseli / görüntü pikseli (tıklama koordinatı için)."""
    if WIN:
        w, h = U32.GetSystemMetrics(0), U32.GetSystemMetrics(1)
        k = min(1.0, max_w / w)
        tw, th = max(1, int(w * k)), max(1, int(h * k))
        sdc = U32.GetDC(None); mdc = GDI.CreateCompatibleDC(sdc); bmp = GDI.CreateCompatibleBitmap(sdc, tw, th); old = GDI.SelectObject(mdc, bmp)
        try:
            GDI.SetStretchBltMode(mdc, 4); GDI.SetBrushOrgEx(mdc, 0, 0, None)  # HALFTONE: küçültürken yazılar okunur kalsın
            GDI.StretchBlt(mdc, 0, 0, tw, th, sdc, 0, 0, w, h, 0x00CC0020 | 0x40000000)
            bi = BIH(40, tw, -th, 1, 32, 0, 0, 0, 0, 0, 0)
            buf = ctypes.create_string_buffer(tw * th * 4)
            GDI.GetDIBits(mdc, bmp, 0, th, buf, ctypes.byref(bi), 0)
        finally:
            GDI.SelectObject(mdc, old); GDI.DeleteObject(bmp); GDI.DeleteDC(mdc); U32.ReleaseDC(None, sdc)
        bgra = buf.raw
        rgb = bytearray(tw * th * 3)
        rgb[0::3], rgb[1::3], rgb[2::3] = bgra[2::4], bgra[1::4], bgra[0::4]
        return "image/png", png_bytes(tw, th, bytes(rgb)), w / tw
    if MAC:
        f = tempfile.mktemp(suffix=".jpg")
        subprocess.run(["screencapture", "-x", "-t", "jpg", f], check=True)
        subprocess.run(["sips", "-Z", str(max_w), f], capture_output=True)
        d = pathlib.Path(f).read_bytes(); os.remove(f)
        return "image/jpeg", d, 1.0
    f = tempfile.mktemp(suffix=".png")
    for cmd in (["gnome-screenshot", "-f", f], ["scrot", f], ["import", "-window", "root", f]):
        if shutil.which(cmd[0]) and subprocess.run(cmd, capture_output=True).returncode == 0 and os.path.exists(f):
            d = pathlib.Path(f).read_bytes(); os.remove(f)
            return "image/png", d, 1.0
    raise NotHere("Bu sistemde ekran görüntüsü alınamıyor.")


# ───────────────────────── GİZLİ ÖZELLİKLER (yapay zekâsız, anında; “gizli özellikler” de → liste) ─────────────────────────
# Esin: Siri/Google Asistan/Alexa (zamanlayıcı, birim, yazı tura, rutin, “bir daha”), Raycast (hesap, döviz, hesap bölme,
# son indirilen, sistem durumu, şifre), PowerToys (pano dönüşümü, pencere yaslama), ChatGPT (hafıza).
LOOP = None
TH = {}  # zamanlayıcı kimliği → asyncio görevi
LASTCMD = [""]
NUMW = {"bir": 1, "iki": 2, "üç": 3, "dört": 4, "beş": 5, "altı": 6, "yedi": 7, "sekiz": 8, "dokuz": 9, "on": 10, "yirmi": 20, "otuz": 30,
        "kırk": 40, "elli": 50, "altmış": 60, "yetmiş": 70, "seksen": 80, "doksan": 90, "yüz": 100, "bin": 1000, "buçuk": .5, "yarım": .5}
_NW = re.compile(r"\b((?:" + "|".join(sorted(NUMW, key=len, reverse=True)) + r")(?:\s+(?:" + "|".join(sorted(NUMW, key=len, reverse=True)) + r"))*)\b")


def words2num(s):
    """“yirmi beş dakika” → “25 dakika”, “bir buçuk saat” → “1.5 saat” (sadece birimli süre/sayı ayrıştırmada kullanılır)."""
    def f(m):
        t = 0
        for w in m.group(1).split():
            v = NUMW[w]
            t = (t or 1) * v if v in (100, 1000) else t + v
        return str(int(t)) if t == int(t) else str(t)
    return _NW.sub(f, s)


def num(x):
    x = str(x).strip().replace(" ", "")
    if re.fullmatch(r"\d{1,3}(\.\d{3})+(,\d+)?", x):
        x = x.replace(".", "")
    return float(x.replace(",", "."))


def fmt(v, d=2):
    if abs(v - round(v)) < 1e-9:
        s = f"{int(round(v)):,}".replace(",", ".")
    else:
        s = f"{v:,.{d}f}".replace(",", "X").replace(".", ",").replace("X", ".").rstrip("0").rstrip(",")
    return s


def jget(url, timeout=7):
    req = urllib.request.Request(url, headers={"user-agent": UA, "accept": "application/json"})
    return json.loads(urllib.request.urlopen(req, timeout=timeout).read())


def tr_up(t):
    return t.replace("i", "İ").replace("ı", "I").upper()


def tr_low(t):
    return t.replace("I", "ı").replace("İ", "i").lower()


# ── zamanlayıcı / hatırlatıcı (yeniden başlasa da kaybolmaz: ayarlar.json “timers”) ──
def _timers():
    cfg.setdefault("timers", [])
    cfg["timers"] = [t for t in cfg["timers"] if t.get("at", 0) > time.time() - 60]
    return cfg["timers"]


async def _fire(t):
    try:
        await asyncio.sleep(max(0, t["at"] - time.time()))
    except asyncio.CancelledError:
        return
    TH.pop(t["id"], None)
    cfg["timers"] = [x for x in cfg.get("timers", []) if x["id"] != t["id"]]; save_cfg()
    log("zamanlayıcı:", t["text"])
    if SESS:
        for s in list(SESS):
            await s.send(t="alarm", text=t["text"], id=t["id"])
    elif WIN and not MOCK:
        def box():
            try:
                import winsound; winsound.MessageBeep(0x40)
            except Exception:
                pass
            U32.MessageBoxW(None, t["text"], "JARVIS", 0x40 | 0x1000 | 0x40000)  # bilgi + sistem kipinde + en üstte
        threading.Thread(target=box, daemon=True).start()


def sched(t):
    if LOOP and t["id"] not in TH:
        LOOP.call_soon_threadsafe(lambda: TH.__setitem__(t["id"], LOOP.create_task(_fire(t))))


def add_timer(sec, text):
    t = {"id": secrets.token_hex(3), "at": time.time() + sec, "text": text}
    if MOCK and not LOOP:
        return t  # --hizli-test: kaydetme
    _timers().append(t); save_cfg(); sched(t)
    return t


def dur_text(sec):
    sec = int(round(sec)); h, r = divmod(sec, 3600); m, s = divmod(r, 60)
    return " ".join(x for x in (f"{h} saat" if h else "", f"{m} dakika" if m else "", f"{s} saniye" if s and not h else "") if x) or "0 saniye"


DUR = re.compile(r"(\d+(?:[.,]\d+)?)\s*(saniye|sn|dakika|dk|saat)\w*")


def parse_timer(s):
    if not re.search(r"hatırlat|zamanlayıcı|sayaç|alarm|uyar|haber ver|uyandır|pomodoro|odak modu|geri say", s):
        return None
    n = words2num(s)
    if re.search(r"pomodoro|odak modu", n) and not DUR.search(n):
        n += " 25 dakika"
    sec, at = 0, None
    for v, u in DUR.findall(n):
        sec += num(v) * {"saniye": 1, "sn": 1, "dakika": 60, "dk": 60, "saat": 3600}[u]
    m = re.search(r"(?:saat\s*)?\b(\d{1,2})(?:[:.](\d{2}))?\s*'?(?:d|t)[ae]\b", n)
    if m and not sec:
        now = datetime.datetime.now()
        hh = int(m.group(1))
        if re.search(r"akşam|gece|öğleden sonra", n) and hh < 12:
            hh += 12
        d = now.replace(hour=hh % 24, minute=int(m.group(2) or 0), second=0, microsecond=0)
        if "yarın" in n:
            d += datetime.timedelta(days=1)
        elif d <= now:
            d += datetime.timedelta(days=1)
        sec, at = (d - now).total_seconds(), d
    if sec <= 0:
        return None
    msg = DUR.sub(" ", n)
    msg = re.sub(r"(?:saat\s*)?\b\d{1,2}(?:[:.]\d{2})?\s*'?(?:d|t)[ae]\b|\b(yarın|sabah|akşam|öğlen|gece|öğleden sonra)\b|\bsonra\b|\bbana\b|\bbeni\b|\bönce\b|('?l[ıi]k)?\s*(zamanlayıcı|sayaç|alarm)\w*|\b(kur|başlat|hatırlat|haber ver|uyar|uyandır|pomodoro|odak modu|geri say)\w*|\b(diye|için|da|de|ki)$", " ", msg)
    msg = re.sub(r"\s+", " ", msg).strip(" ,.:'")
    msg = msg[0].upper() + msg[1:] if msg else ("Uyanma vakti!" if "uyandır" in s else "Odak süresi bitti, mola ver." if re.search("pomodoro|odak", s) else "Süre doldu.")
    add_timer(sec, msg)
    return f"Tamam, {at.strftime('%H:%M') + '’de' if at else dur_text(sec) + ' sonra'} haber veririm: {msg}"


# ── hesap makinesi (güvenli: sadece sayı ve işlem) ──
def calc(expr):
    import ast, operator as op
    OPS = {ast.Add: op.add, ast.Sub: op.sub, ast.Mult: op.mul, ast.Div: op.truediv, ast.Mod: op.mod, ast.Pow: op.pow, ast.USub: op.neg, ast.UAdd: op.pos}

    def ev(n):
        if isinstance(n, ast.Constant) and isinstance(n.value, (int, float)):
            return n.value
        if isinstance(n, ast.BinOp) and type(n.op) in OPS:
            a, b = ev(n.left), ev(n.right)
            if isinstance(n.op, ast.Pow) and abs(b) > 64:
                raise ValueError("çok büyük")
            return OPS[type(n.op)](a, b)
        if isinstance(n, ast.UnaryOp) and type(n.op) in OPS:
            return OPS[type(n.op)](ev(n.operand))
        if isinstance(n, ast.Call) and getattr(n.func, "id", "") == "sqrt" and len(n.args) == 1:
            return ev(n.args[0]) ** .5
        raise ValueError("izin yok")
    return ev(ast.parse(expr, mode="eval").body)


def math_q(s):
    n = re.sub(r"^(hesapla|hesap|kaç eder)\s*[:,]?\s*", "", s)
    n = re.sub(r"\s*(kaç( eder| yapar|tır|dır)?|ne eder|ne yapar|eder|=)\s*\??$", "", n)
    m = re.fullmatch(r"(\d[\d.,]*)\s*'?(?:n?[ıiuü]n|[ıiuü]n)?\s*(?:yüzde|%)\s*(\d[\d.,]*)\s*'?\w*", n) or re.fullmatch(r"(?:yüzde|%)\s*(\d[\d.,]*)\s*'?\w*\s+(\d[\d.,]*)", n)
    if m:
        a, b = (num(m.group(1)), num(m.group(2)))
        if n.startswith(("yüzde", "%")):
            a, b = b, a
        return f"{fmt(a)} sayısının yüzde {fmt(b)}'i: {fmt(a * b / 100)}"
    n = re.sub(r"karekök(ü)?\s*(\d[\d.,]*)", r"sqrt(\2)", n)
    n = re.sub(r"(\d[\d.,]*)\s*'?(?:n[ıiuü]n|[ıiuü]n)?\s*karekökü", r"sqrt(\1)", n)
    for a, b in ((r"\bartı\b", "+"), (r"\beksi\b", "-"), (r"\b(çarpı|kere|x)\b|×", "*"), (r"\bbölü\b|÷", "/"), (r"\b(üssü|üzeri)\b|\^", "**"), (r"\bmod\b", "%")):
        n = re.sub(a, b, n)
    n = re.sub(r"\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+,\d+", lambda m: str(num(m.group(0))), n)
    if not re.fullmatch(r"[\d.\s+\-*/%()sqrt]+", n) or not re.search(r"\d\s*(\*\*|[+\-*/%])\s*[\d(s]|sqrt", n):
        return None
    try:
        v = calc(n)
    except Exception:
        return None
    return f"{fmt(v, 6)}"


# ── birim ve döviz ──
UNITS = {  # ad → (boyut, temel birime çarpan)
    "km": ("u", 1000), "kilometre": ("u", 1000), "metre": ("u", 1), "m": ("u", 1), "cm": ("u", .01), "santim": ("u", .01), "santimetre": ("u", .01),
    "mm": ("u", .001), "milimetre": ("u", .001), "mil": ("u", 1609.344), "mile": ("u", 1609.344), "yarda": ("u", .9144), "feet": ("u", .3048),
    "fit": ("u", .3048), "ayak": ("u", .3048), "inç": ("u", .0254), "inch": ("u", .0254), "inc": ("u", .0254),
    "kg": ("k", 1), "kilo": ("k", 1), "kilogram": ("k", 1), "gram": ("k", .001), "gr": ("k", .001), "g": ("k", .001), "ton": ("k", 1000),
    "pound": ("k", .45359237), "libre": ("k", .45359237), "lb": ("k", .45359237), "ons": ("k", .0283495),
    "litre": ("l", 1), "lt": ("l", 1), "l": ("l", 1), "ml": ("l", .001), "mililitre": ("l", .001), "galon": ("l", 3.78541),
    "derece": ("t", 0), "celsius": ("t", 0), "santigrat": ("t", 0), "fahrenheit": ("t", 1), "kelvin": ("t", 2),
    "gb": ("b", 1024 ** 3), "mb": ("b", 1024 ** 2), "tb": ("b", 1024 ** 4), "kb": ("b", 1024),
    "km/s": ("h", 1), "kmh": ("h", 1), "mph": ("h", 1.609344), "knot": ("h", 1.852), "deniz mili": ("u", 1852),
}
CUR = {"dolar": "USD", "usd": "USD", "euro": "EUR", "avro": "EUR", "eur": "EUR", "sterlin": "GBP", "pound sterlin": "GBP", "gbp": "GBP",
       "lira": "TRY", "tl": "TRY", "türk lirası": "TRY", "yen": "JPY", "frank": "CHF", "ruble": "RUB", "riyal": "SAR", "dirhem": "AED",
       "yuan": "CNY", "kanada doları": "CAD", "manat": "AZN", "won": "KRW", "kron": "SEK"}


def unit_of(w):
    w = w.strip().rstrip("'").lower()
    w = re.sub(r"'.*$", "", w)
    for k in sorted({**UNITS, **CUR}, key=len, reverse=True):
        if w == k or (w.startswith(k) and len(w) - len(k) <= 3 and len(k) > 2):
            return k
    return None


def convert_q(s):
    m = re.fullmatch(r"(\d[\d.,]*)\s*([a-zçğıöşü/ ]+?)\s*(?:kaç|ne kadar|kaç tane)\s+([a-zçğıöşü/ ]+?)(?:\s*(?:eder|yapar|ediyor|tutar))?", s) \
        or re.fullmatch(r"(\d[\d.,]*)\s*([a-zçğıöşü/ ]+?)'?\s*(?:y?[ıiuü]|[ıi]n[ıi])?\s+([a-zçğıöşü/ ]+?)(?:'?[ey]e|'?[ae])\s+çevir", s)
    if not m:
        return None
    v, a, b = num(m.group(1)), unit_of(m.group(2)), unit_of(m.group(3))
    if not a or not b or a == b:
        return None
    if a in CUR or b in CUR:
        if not (a in CUR and b in CUR):
            return None
        fa, fb = CUR[a], CUR[b]
        try:
            r = jget(f"https://open.er-api.com/v6/latest/{fa}")["rates"][fb]
        except Exception:
            return "Güncel kura ulaşamadım; internet bağlantını kontrol eder misin?"
        return f"{fmt(v)} {fa} = {fmt(v * r)} {fb} (güncel kur: 1 {fa} = {fmt(r, 4)} {fb})"
    (da, ka), (db, kb) = UNITS[a], UNITS[b]
    if da != db:
        return None
    if da == "t":
        c = [v, (v - 32) * 5 / 9, v - 273.15][ka]
        out = [c, c * 9 / 5 + 32, c + 273.15][kb]
        nm = ["°C", "°F", "K"]
        return f"{fmt(v)} {nm[ka]} = {fmt(out, 1)} {nm[kb]}"
    return f"{fmt(v)} {a} = {fmt(v * ka / kb, 4)} {b}"


def bill_q(s):
    n = words2num(s)
    m = re.search(r"(\d[\d.,]*)[^\d%]*?\s(?:yüzde|%)\s*(\d+)\s*bahşiş", n)
    tip = None
    if m:
        a, p = num(m.group(1)), num(m.group(2)); tip = (a, p)
    k = re.search(r"(\d[\d.,]*)[^\d%]*?\s(\d+)\s*kişiye\s*(?:böl|paylaştır)", n) or re.search(r"(\d+)\s*kişiye\s*(?:böl|paylaştır)", n)
    if not tip and not k:
        return None
    if tip:
        a, p = tip; tot = a * (1 + p / 100)
        out = f"Bahşiş {fmt(a * p / 100)}, toplam {fmt(tot)}"
        if k:
            ppl = int(k.group(k.lastindex)); out += f"; {ppl} kişiye kişi başı {fmt(tot / ppl)}"
        return out
    if k.lastindex < 2:
        return None
    a, ppl = num(k.group(1)), int(k.group(2))
    return f"{fmt(a)} ÷ {ppl} = kişi başı {fmt(a / ppl)}" if ppl else None


# ── hava (Open-Meteo, anahtarsız) ──
WMO = {0: "açık", 1: "çoğunlukla açık", 2: "parçalı bulutlu", 3: "kapalı", 45: "sisli", 48: "kırağılı sis", 51: "hafif çisenti", 53: "çisenti", 55: "yoğun çisenti",
       61: "hafif yağmurlu", 63: "yağmurlu", 65: "kuvvetli yağmurlu", 66: "dondurucu yağmur", 67: "dondurucu yağmur", 71: "hafif kar yağışlı", 73: "kar yağışlı",
       75: "yoğun kar yağışlı", 77: "kar taneli", 80: "sağanak", 81: "sağanak yağışlı", 82: "şiddetli sağanak", 85: "kar sağanağı", 86: "yoğun kar sağanağı",
       95: "gök gürültülü fırtına", 96: "dolu ile fırtına", 99: "dolu ile şiddetli fırtına"}


def place(city=None):
    city = city or cfg.get("city")
    if city:
        r = jget("https://geocoding-api.open-meteo.com/v1/search?count=1&language=tr&name=" + urllib.parse.quote(city)).get("results") or []
        if r:
            return r[0]["name"], r[0]["latitude"], r[0]["longitude"]
    j = jget("https://ipapi.co/json/")
    return j.get("city") or "bulunduğun yer", j["latitude"], j["longitude"]


def weather(city=None, day=0, short=False):
    nm, la, lo = place(city)
    j = jget(f"https://api.open-meteo.com/v1/forecast?latitude={la}&longitude={lo}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m"
             "&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code&timezone=auto&forecast_days=3")
    d = j["daily"]
    if day == 0:
        c = j["current"]
        t = f"{nm}: şu an {round(c['temperature_2m'])}°, {WMO.get(c['weather_code'], 'değişken')}"
        if short:
            return t + f", en yüksek {round(d['temperature_2m_max'][0])}°"
        t += f" (hissedilen {round(c['apparent_temperature'])}°). Bugün {round(d['temperature_2m_min'][0])}–{round(d['temperature_2m_max'][0])}°"
    else:
        t = f"{nm}, {'yarın' if day == 1 else 'öbür gün'}: {WMO.get(d['weather_code'][day], 'değişken')}, {round(d['temperature_2m_min'][day])}–{round(d['temperature_2m_max'][day])}°"
    p = d["precipitation_probability_max"][day] or 0
    t += f", yağış ihtimali %{p}" + (" — şemsiye al ☂" if p >= 50 else "")
    return t


# ── sistem ──
def battery():
    if WIN:
        class SPS(ctypes.Structure):
            _fields_ = [("ac", ctypes.c_ubyte), ("flag", ctypes.c_ubyte), ("pct", ctypes.c_ubyte), ("sys", ctypes.c_ubyte), ("life", ctypes.c_ulong), ("full", ctypes.c_ulong)]
        p = SPS(); ctypes.windll.kernel32.GetSystemPowerStatus(ctypes.byref(p))
        if p.flag & 128 or p.pct == 255:
            return "Bu bilgisayarda pil yok (prize takılı masaüstü)."
        left = f", yaklaşık {dur_text(p.life)} gider" if 0 < p.life < 0xFFFFFFFF and not p.ac else ""
        return f"Pil %{p.pct}" + (" · şarj oluyor" if p.ac == 1 else "") + left
    if MAC:
        o = subprocess.run(["pmset", "-g", "batt"], capture_output=True, text=True).stdout
        m = re.search(r"(\d+)%", o)
        return f"Pil %{m.group(1)}" + (" · şarj oluyor" if "charging;" in o else "") if m else "Pil bilgisi alınamadı."
    for b in pathlib.Path("/sys/class/power_supply").glob("BAT*"):
        return f"Pil %{(b / 'capacity').read_text().strip()} · {(b / 'status').read_text().strip()}"
    return "Bu bilgisayarda pil yok."


def sysinfo():
    parts = []
    if WIN:
        class MS(ctypes.Structure):
            _fields_ = [("len", ctypes.c_ulong), ("load", ctypes.c_ulong), ("tot", ctypes.c_ulonglong), ("av", ctypes.c_ulonglong), ("tp", ctypes.c_ulonglong),
                        ("ap", ctypes.c_ulonglong), ("tv", ctypes.c_ulonglong), ("avv", ctypes.c_ulonglong), ("ext", ctypes.c_ulonglong)]
        m = MS(); m.len = ctypes.sizeof(MS); ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(m))
        parts.append(f"bellek %{m.load} dolu ({fmt(m.av / 1024 ** 3, 1)} GB boş / {fmt(m.tot / 1024 ** 3, 1)} GB)")
        ctypes.windll.kernel32.GetTickCount64.restype = ctypes.c_ulonglong
        up = ctypes.windll.kernel32.GetTickCount64() / 1000
    else:
        try:
            mi = dict(re.findall(r"(\w+):\s+(\d+)", pathlib.Path("/proc/meminfo").read_text()))
            tot, av = int(mi["MemTotal"]) * 1024, int(mi["MemAvailable"]) * 1024
            parts.append(f"bellek %{round(100 - av * 100 / tot)} dolu ({fmt(av / 1024 ** 3, 1)} GB boş)")
            up = float(pathlib.Path("/proc/uptime").read_text().split()[0])
        except Exception:
            up = None
    d = shutil.disk_usage(pathlib.Path.home().anchor or "/")
    parts.append(f"disk {fmt(d.free / 1024 ** 3, 0)} GB boş (%{round(d.used * 100 / d.total)} dolu)")
    if up:
        parts.append(f"{dur_text(up - up % 60 if up > 3600 else up)}dir açık")
    parts.append(f"{os.cpu_count()} çekirdek")
    return "Sistem: " + ", ".join(parts)


def net_q(what):
    import socket
    if what == "ip":
        loc = "?"
        try:
            s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.connect(("1.1.1.1", 80)); loc = s.getsockname()[0]; s.close()
        except Exception:
            pass
        try:
            pub = urllib.request.urlopen(urllib.request.Request("https://api.ipify.org", headers={"user-agent": UA}), timeout=5).read().decode()
        except Exception:
            pub = "alınamadı"
        return f"Yerel IP {loc}, dış IP {pub}"
    ms = []
    for host in ("1.1.1.1", "8.8.8.8", "www.google.com"):
        t0 = time.perf_counter()
        try:
            socket.create_connection((host, 443), timeout=3).close(); ms.append((time.perf_counter() - t0) * 1000)
        except Exception:
            pass
    if not ms:
        return "İnternet yok gibi: hiçbir sunucuya ulaşamadım."
    m = min(ms)
    return f"İnternet çalışıyor · gecikme {round(m)} ms ({'çok iyi' if m < 30 else 'iyi' if m < 80 else 'yavaş'})"


def latest_download():
    d = pathlib.Path.home() / "Downloads"
    if not d.exists():
        d = pathlib.Path.home() / "İndirilenler"
    fs = [p for p in d.glob("*") if p.is_file() and p.suffix.lower() not in (".crdownload", ".part", ".tmp", ".ini")]
    if not fs:
        return None
    return max(fs, key=lambda p: p.stat().st_mtime)


SETTINGS = {"gece ışığı": "ms-settings:nightlight", "bluetooth": "ms-settings:bluetooth", "wifi": "ms-settings:network-wifi", "wi-fi": "ms-settings:network-wifi",
            "ses ayarları": "ms-settings:sound", "ekran ayarları": "ms-settings:display", "güncellemeler": "ms-settings:windowsupdate",
            "windows update": "ms-settings:windowsupdate", "pil ayarları": "ms-settings:batterysaver", "uygulamalar": "ms-settings:appsfeatures",
            "duvar kağıdı": "ms-settings:personalization-background", "odak": "ms-settings:quiethours", "rahatsız etmeyin": "ms-settings:notifications",
            "fare ayarları": "ms-settings:mousetouchpad", "klavye ayarları": "ms-settings:typing", "depolama": "ms-settings:storagesense", "yazıcılar": "ms-settings:printers"}
LANGS = {"ingilizce": "en", "almanca": "de", "fransızca": "fr", "ispanyolca": "es", "italyanca": "it", "rusça": "ru", "arapça": "ar", "japonca": "ja",
         "korece": "ko", "çince": "zh", "türkçe": "tr", "felemenkçe": "nl", "portekizce": "pt", "yunanca": "el"}
JOKES = ["Bilgisayarım bana hiç yalan söylemez. Sadece bazen “yanıt vermiyor” der, o kadar.",
         "Programcı markete gider. Eşi: “Bir ekmek al, yumurta varsa altı tane al.” Altı ekmekle döner.",
         "Wi-Fi şifremi “yanlış” yaptım. Unutunca bilgisayar zaten söylüyor: şifreniz yanlış.",
         "Bir yapay zekâ bara girer. Barmen: “Ne alırsın?” Yapay zekâ: “Diğerleri ne aldıysa.”",
         "Klavyemdeki Esc tuşu çalışmıyor. Artık hiçbir şeyden kaçamıyorum.",
         "Bulut depolama kullanıyorum ama hava kapalı olunca dosyalarım biraz geç geliyor."]
TIPS = "Gizli özellikleri ekranda listeledim."



# ── MAÇLAR (ESPN'in herkese açık skor servisi: anahtarsız, saatler ve skorlar kesin; sayfa okumaya gerek yok) ──
LEAGUES = [("soccer", "tur.1", "Süper Lig"), ("soccer", "uefa.champions", "Şampiyonlar Ligi"), ("soccer", "uefa.europa", "Avrupa Ligi"),
           ("soccer", "uefa.europa.conf", "Konferans Ligi"), ("soccer", "eng.1", "Premier Lig"), ("soccer", "esp.1", "La Liga"),
           ("soccer", "ita.1", "Serie A"), ("soccer", "ger.1", "Bundesliga"), ("soccer", "fra.1", "Ligue 1"), ("soccer", "tur.2", "1. Lig"),
           ("soccer", "uefa.nations", "Uluslar Ligi"), ("soccer", "fifa.worldq.uefa", "Dünya Kupası Elemeleri"), ("soccer", "fifa.friendly", "Hazırlık maçı")]
BASKET = [("basketball", "nba", "NBA")]
ALIAS = {"gs": "galatasaray", "cimbom": "galatasaray", "fb": "fenerbahce", "fener": "fenerbahce", "bjk": "besiktas", "kartal": "besiktas", "ts": "trabzonspor",
         "barca": "barcelona", "barça": "barcelona", "real": "real madrid", "city": "manchester city", "united": "manchester united", "milli takim": "turkey", "milli takım": "turkey",
         "turkiye": "turkey", "türkiye": "turkey", "bayern": "bayern munich", "inter": "internazionale", "psg": "paris saint-germain", "juve": "juventus"}
SPORT_STOP = {"bugun", "yarin", "dun", "mac", "maci", "maclar", "maclari", "maclarin", "var", "mi", "mu", "ne", "zaman", "kacta", "saat", "kac", "hangi", "olacak",
              "oynanacak", "futbol", "fikstur", "skor", "skoru", "sonuc", "sonucu", "sonuclari", "lig", "aksam", "bu", "hafta", "kim", "kazandi", "oynuyor",
              "neler", "nedir", "hangileri", "basketbol", "gece", "ilk", "sonraki", "macini", "macina", "macta", "bak", "soyle", "listele", "bana", "the", "vs", "ile"}


def asc(t):
    return t.lower().translate(str.maketrans("çğıöşüâîûİ", "cgiosuaiui")).replace("i̇", "i")


def sc(x):
    v = x.get("score", "")
    return str((v.get("displayValue") or v.get("value") or "") if isinstance(v, dict) else v)


def espn(sport, lg, dates):
    u = f"https://site.api.espn.com/apis/site/v2/sports/{sport}/{lg}/scoreboard?limit=200&dates={dates}"
    try:
        j = jget(u, timeout=7)
    except Exception:
        j = json.loads(curl_get(u, 8))  # Python'un bağlantısı engellenirse (antivirüs/TLS) sistemin curl'ü
    out = []
    for e in j.get("events") or []:
        c = (e.get("competitions") or [{}])[0]
        tm = {x.get("homeAway"): x for x in c.get("competitors") or []}
        h, a = tm.get("home") or {}, tm.get("away") or {}
        st = (e.get("status") or c.get("status") or {}).get("type") or {}
        out.append({"at": e.get("date", ""), "home": (h.get("team") or {}).get("displayName", "?"), "away": (a.get("team") or {}).get("displayName", "?"),
                    "hs": sc(h), "as": sc(a), "state": st.get("state", "pre"), "detail": st.get("shortDetail") or st.get("detail") or ""})
    return out


def local_dt(iso):
    try:
        return datetime.datetime.fromisoformat(iso.replace("Z", "+00:00")).astimezone()
    except Exception:
        return None


TRN = {"Fenerbahce": "Fenerbahçe", "Besiktas": "Beşiktaş", "Istanbul Basaksehir": "Başakşehir", "Basaksehir": "Başakşehir", "Goztepe": "Göztepe",
       "Kasimpasa": "Kasımpaşa", "Eyupspor": "Eyüpspor", "Caykur Rizespor": "Çaykur Rizespor", "Genclerbirligi": "Gençlerbirliği", "Fatih Karagumruk": "Fatih Karagümrük",
       "Turkey": "Türkiye", "Turkiye": "Türkiye", "Gaziantep FK": "Gaziantep FK", "Sivasspor": "Sivasspor", "Hatayspor": "Hatayspor", "Bodrum FK": "Bodrum FK"}


def fmt_match(m, day_shown):
    m = {**m, "home": TRN.get(m["home"], m["home"]), "away": TRN.get(m["away"], m["away"])}
    d = local_dt(m["at"])
    if m["state"] == "in":
        return f"{m['home']} {m['hs']}-{m['as']} {m['away']} (şu an oynanıyor, {m['detail']})"
    if m["state"] == "post":
        return f"{m['home']} {m['hs']}-{m['as']} {m['away']} (bitti)"
    when = d.strftime("%H:%M") if d else "?"
    if d and not day_shown:
        g = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"][d.weekday()]
        when = f"{d:%d.%m} {g} {when}"
    if "postpon" in m["detail"].lower():
        when += ", ertelendi"
    return f"{m['home']} – {m['away']}, {when}"


def sports_q(s):
    """“bugün hangi maçlar var”, “galatasaray maçı ne zaman”, “dün fenerbahçe kaç kaç bitti” → kesin cevap. Olmazsa None (→ araştırma)."""
    n = asc(s)
    today = datetime.date.today()
    off = -1 if re.search(r"\bdun\b", n) else 1 if re.search(r"\byarin\b", n) else 2 if "obur gun" in n else 0
    day = today + datetime.timedelta(days=off)
    L = LEAGUES + (BASKET if re.search(r"basket|nba", n) else [])
    if re.search(r"basket|nba", n) and not re.search(r"futbol|lig|uefa", n):
        L = BASKET
    words = [w for w in re.findall(r"[a-z0-9]+", n) if w not in SPORT_STOP and len(w) >= 3]
    for k, v in ALIAS.items():
        if re.search(r"\b" + re.escape(asc(k)) + r"\b", n):
            words.append(v)
    team_q = bool(words)

    def hit(m):
        names = asc(m["home"] + " " + m["away"])
        toks = [t for t in re.findall(r"[a-z0-9]+", names) if len(t) >= 4 and t not in ("united", "city", "club", "real", "sporting")]
        for w in words:
            if " " in w and w in names:
                return True
            if any(t.startswith(w[:max(4, len(w) - 4)]) or w.startswith(t) for t in toks):
                return True
        return False

    def fetch(dates):
        res = {}
        with ThreadPoolExecutor(len(L)) as ex:
            fs = {ex.submit(espn, sp, lg, dates): name for sp, lg, name in L}
            for f in fs:
                try:
                    res[fs[f]] = f.result()
                except Exception as e:
                    log("maç servisi:", fs[f], repr(e)[:80])
        return res

    from concurrent.futures import ThreadPoolExecutor
    got = fetch(day.strftime("%Y%m%d"))
    if not got:
        return None  # servise ulaşılamadı → genel araştırma denesin
    gun = {0: "Bugün", 1: "Yarın", -1: "Dün", 2: "Öbür gün"}[off]
    if team_q:
        mine = [(lg, m) for lg, ms in got.items() for m in ms if hit(m)]
        if not mine and off >= 0 and not re.search(r"\bbugun\b|\byarin\b", n):  # belirli gün denmediyse: önümüzdeki 10 gün
            rng = f"{today:%Y%m%d}-{today + datetime.timedelta(days=10):%Y%m%d}"
            mine = sorted(((lg, m) for lg, ms in fetch(rng).items() for m in ms if hit(m) and m["state"] != "post"), key=lambda x: x[1]["at"])[:2]
            if mine:
                return "Sıradaki maç: " + "; ".join(f"{fmt_match(m, False)} ({lg})" for lg, m in mine)
        if not mine:
            return None  # kupa/kapsanmayan lig olabilir: “maç yok” diye kesin konuşma, haber araştırması baksın
        if mine:
            return f"{gun}: " + "; ".join(f"{fmt_match(m, True)} ({lg})" for lg, m in mine[:4])
        return None
    allm = [(lg, m) for lg, ms in got.items() for m in ms]
    if not allm:
        return f"{gun} büyük liglerde (Süper Lig, Avrupa kupaları, İngiltere, İspanya, İtalya, Almanya, Fransa) maç yok."
    out, n_ = [], 0
    for lg in [x[2] for x in L]:
        ms = sorted(got.get(lg) or [], key=lambda m: m["at"])
        if not ms:
            continue
        shown = ms[:6 if lg == "Süper Lig" else 4]
        n_ += len(shown)
        out.append(f"{lg}: " + "; ".join(fmt_match(m, True) for m in shown) + (f" ve {len(ms) - len(shown)} maç daha" if len(ms) > len(shown) else ""))
        if n_ >= 16:
            break
    return f"{gun} oynanacak maçlar — " + " · ".join(out)


# ═════════════════════════ DOSYA İŞLERİ (PowerShell'siz, yapay zekâsız; geri alınabilir) ═════════════════════════
# Kullanıcı: “masaüstündeki pdfleri topla dediğimde bile PowerShell'e gidip komut yazmaya çalışıyor”. Sebep: dosya aracı yoktu ve
# masaüstünün yeri tahmin ediliyordu (çoğu Windows'ta OneDrive\Masaüstü). Artık: gerçek klasör yerleri Windows'a sorulur
# (SHGetKnownFolderPath), işler Python'un kendi dosya işlemleriyle yapılır, her iş günlüğe yazılır (“geri al”), sonuç kontrol edilir.
import uuid as _uuid, zipfile as _zip
KF_GUID = {"desktop": "B4BFCC3A-DB2C-424C-B029-7FE99A87C641", "downloads": "374DE290-123F-4565-9164-39C4925E467B",
           "documents": "FDD39AD0-238F-46AF-ADB4-6C85480369C7", "pictures": "33E28130-4E1E-4676-835A-98395C3BC3BB",
           "music": "4BD8D571-6D19-48D3-BE97-422220080E43", "videos": "18989B1D-99B5-455B-841C-AB7C74E4DDFC",
           "screenshots": "B7BEDE81-DF94-4682-A7D8-57A52620B86F"}
KF_TR = {"desktop": "Masaüstü", "downloads": "İndirilenler", "documents": "Belgeler", "pictures": "Resimler", "music": "Müzik",
         "videos": "Videolar", "screenshots": "Ekran görüntüleri"}
KF_OVR = {}  # kendini dene: klasörler geçici bir deneme alanına yönlendirilir
JOURNAL = ROOT / "islem_gecmisi.json"


def known_dir(k):
    """Windows'un bildiği gerçek klasör (OneDrive'a taşınmışsa da doğru yer)."""
    if k in KF_OVR:
        return KF_OVR[k]
    if WIN and k in KF_GUID:
        try:
            class GUID(ctypes.Structure):
                _fields_ = [("a", ctypes.c_ulong), ("b", ctypes.c_ushort), ("c", ctypes.c_ushort), ("d", ctypes.c_ubyte * 8)]
            g = GUID(); ctypes.memmove(ctypes.byref(g), _uuid.UUID(KF_GUID[k]).bytes_le, 16)
            p = ctypes.c_wchar_p()
            if ctypes.windll.shell32.SHGetKnownFolderPath(ctypes.byref(g), 0, None, ctypes.byref(p)) == 0 and p.value:
                v = pathlib.Path(p.value); ctypes.windll.ole32.CoTaskMemFree(p)
                return v
        except Exception:
            pass
    home = pathlib.Path.home()
    try:  # Linux: XDG
        for ln in (home / ".config" / "user-dirs.dirs").read_text("utf-8").splitlines():
            m = re.match(r'XDG_(DESKTOP|DOWNLOAD|DOCUMENTS|PICTURES|MUSIC|VIDEOS)_DIR="(.+)"', ln)
            if m and {"DESKTOP": "desktop", "DOWNLOAD": "downloads", "DOCUMENTS": "documents", "PICTURES": "pictures", "MUSIC": "music", "VIDEOS": "videos"}[m.group(1)] == k:
                return pathlib.Path(m.group(2).replace("$HOME", str(home)))
    except Exception:
        pass
    if k == "screenshots":
        return known_dir("pictures") / "Screenshots"
    cand = {"desktop": ["Desktop", "OneDrive/Desktop", "OneDrive/Masaüstü", "Masaüstü"], "downloads": ["Downloads", "İndirilenler"],
            "documents": ["Documents", "OneDrive/Documents", "OneDrive/Belgeler", "Belgeler"], "pictures": ["Pictures", "OneDrive/Pictures", "Resimler"],
            "music": ["Music", "Müzik"], "videos": ["Videos", "Videolar"]}.get(k, [])
    for c in cand:
        if (home / c).is_dir():
            return home / c
    return home / (cand[0] if cand else k)


def nice(p):
    """C:\\Users\\x\\OneDrive\\Masaüstü\\PDF'ler → “Masaüstü › PDF'ler”."""
    p = pathlib.Path(p)
    best = None
    for k in ("desktop", "downloads", "documents", "pictures", "music", "videos"):
        try:
            rel = p.relative_to(known_dir(k))
            if best is None or len(rel.parts) < len(best[1].parts):
                best = (k, rel)
        except Exception:
            pass
    if best:
        return " › ".join([KF_TR[best[0]], *best[1].parts])
    try:
        return "~ › " + " › ".join(p.relative_to(pathlib.Path.home()).parts)
    except Exception:
        return str(p)


def folders_ctx():
    return "; ".join(f"{KF_TR[k]}={known_dir(k)}" for k in ("desktop", "downloads", "documents", "pictures"))


# türler: (ad, uzantılar, toplanınca klasör adı)
KINDS = {
    "pdf": ("PDF", {"pdf"}, "PDF'ler"),
    "word": ("Word belgesi", {"doc", "docx", "odt", "rtf"}, "Word belgeleri"),
    "excel": ("Excel dosyası", {"xls", "xlsx", "xlsm", "csv", "ods"}, "Excel dosyaları"),
    "ppt": ("sunum", {"ppt", "pptx", "odp", "key"}, "Sunumlar"),
    "txt": ("metin dosyası", {"txt", "md"}, "Metin dosyaları"),
    "shots": ("ekran görüntüsü", {"png", "jpg", "jpeg", "webp"}, "Ekran görüntüleri"),
    "images": ("resim", {"jpg", "jpeg", "png", "gif", "webp", "heic", "heif", "bmp", "tif", "tiff", "svg", "avif", "raw", "cr2", "nef"}, "Resimler"),
    "videos": ("video", {"mp4", "mov", "mkv", "avi", "webm", "wmv", "m4v", "flv", "3gp"}, "Videolar"),
    "music": ("ses dosyası", {"mp3", "wav", "flac", "m4a", "aac", "ogg", "wma", "opus"}, "Müzik"),
    "archives": ("arşiv", {"zip", "rar", "7z", "tar", "gz", "bz2", "xz", "iso"}, "Arşivler"),
    "installers": ("kurulum dosyası", {"exe", "msi", "msix", "appx", "dmg", "apk"}, "Kurulum dosyaları"),
    "shortcuts": ("kısayol", {"lnk", "url"}, "Kısayollar"),
    "docs": ("belge", {"pdf", "doc", "docx", "odt", "rtf", "txt", "md", "xls", "xlsx", "xlsm", "csv", "ods", "ppt", "pptx", "odp", "epub", "pages", "numbers"}, "Belgeler"),
    "all": ("dosya", None, "Dosyalar"),
}
KIND_RX = [("shots", r"ekran\s*görüntü\w*|ekran\s*resim\w*|screenshot\w*|\bss'?l[ae]r\w*"), ("pdf", r"\bpdf\w*"),
           ("word", r"\bword\w*|\bdocx?\b\S*"), ("excel", r"\bexcel\w*|\bxlsx?\b\S*|\bcsv\b\S*"), ("ppt", r"\bsunum\w*|\bpowerpoint\w*|\bpptx?\b\S*"),
           ("txt", r"metin\s*dosya\w*|\btxt\b\S*|\bnot\s*dosya\w*"),
           ("images", r"\bresim\w*|\bfotoğraf\w*|\bfoto\w*|\bgörsel\w*|\bjpe?g\b\S*|\bpng\b\S*|\bgörüntü\w*|\bfotoları\b"),
           ("videos", r"\bvideo\w*|\bmp4\b\S*|\bfilm\w*"), ("music", r"\bmüzik\w*|\bşarkı\w*|\bses\s*dosya\w*|\bmp3\b\S*"),
           ("archives", r"\bzip\b(?!\s*(?:yap|le|'le))\S*|\brar\b\S*|\barşiv(?:ler|leri)\w*|sıkıştırılmış\s*dosya\w*"),
           ("installers", r"\bkurulum\s*dosya\w*|\bsetup\w*|\bexe\b\S*|\bmsi\b\S*|yükleyici\w*"), ("shortcuts", r"\bkısayol\w*"),
           ("docs", r"\bbelge(?:ler|leri|yi)?\b|\bdok[üu]man\w*|\bdöküman\w*"), ("all", r"\bdosya\w*|\bher\s*şey\w*|\bhepsi\w*|\btümü\w*")]
EXT_ALL = set().union(*[v[1] for v in KINDS.values() if v[1]])
SKIP_NAMES = re.compile(r"^(desktop\.ini|thumbs\.db|\.ds_store|~\$.*|.*\.tmp|.*\.crdownload|.*\.part)$", re.I)
SHOT_NAME = re.compile(r"ekran\s*görüntüsü|screen\s*shot|screenshot|ekran resmi|^ss[_ -]|snip", re.I)
ORG = [("shots", "Ekran görüntüleri"), ("docs", "Belgeler"), ("images", "Resimler"), ("videos", "Videolar"), ("music", "Müzik"),
       ("archives", "Arşivler"), ("installers", "Kurulum dosyaları")]
PLACE_BASE = {"desktop": r"masa\s?üst[üu]m?|desktop", "downloads": r"indirilenler(?:im)?|indirilen\s+dosyalar|indirdiklerim|indirmeler(?:im)?|downloads?",
              "documents": r"belgeler(?:im)?|dok[üu]manlar(?:ım)?|documents", "pictures": r"resimler(?:im)?|pictures",
              "music": r"müzikler(?:im)?|müzik\s+klasör", "videos": r"videolar(?:ım)?|videos"}
LOC = r"n?[dt][ae](?:ki)?|n?[dt][ae]n"
DAT = r"y?[ae]|n[ae]"
ACC = r"n?[ıiuü]|l[ae]r[ıi]"
BLOCK_DIRS = re.compile(r"^[a-z]:\\(windows|program files|program files \(x86\)|programdata)(\\|$)|^/(usr|bin|etc|sys|proc|boot|lib)(/|$)", re.I)


def kind_of(f, k):
    e = f.suffix.lower().lstrip(".")
    if k == "all":
        return True
    if k == "shots":
        return e in KINDS["shots"][1] and bool(SHOT_NAME.search(f.name))
    if k.startswith("ext:"):
        return e == k[4:]
    return e in KINDS[k][1]


def find_in(src, kind="all", recursive=False, older=None, newer=None, name=None, limit=5000):
    src = pathlib.Path(src)
    if not src.is_dir():
        raise FileNotFoundError(f"{nice(src)} klasörü yok")
    it = src.rglob("*") if recursive else src.iterdir()
    out, now = [], time.time()
    for f in it:
        try:
            if not f.is_file() or SKIP_NAMES.match(f.name) or f.name.startswith("."):
                continue
            if kind and not kind_of(f, kind):
                continue
            if kind == "all" and f.suffix.lower() in (".lnk", ".url"):
                continue  # toplu işlerde masaüstü kısayollarına dokunma
            if name and name.lower() not in f.name.lower():
                continue
            mt = f.stat().st_mtime
            if older and now - mt < older * 86400:
                continue
            if newer and now - mt > newer * 86400:
                continue
            out.append(f)
            if len(out) >= limit:
                break
        except OSError:
            continue
    return out


def _free(dst):
    """Üzerine yazma yok: ad doluysa “ad (2).uzantı”."""
    if not dst.exists():
        return dst
    i = 2
    while True:
        c = dst.with_name(f"{dst.stem} ({i}){dst.suffix}")
        if not c.exists():
            return c
        i += 1


def _journal(rec):
    try:
        J = json.loads(JOURNAL.read_text("utf-8"))
    except Exception:
        J = []
    J.append(rec)
    try:
        JOURNAL.write_text(json.dumps(J[-30:], ensure_ascii=False), "utf-8")
    except Exception:
        pass


def _safe_dir(p):
    s = str(pathlib.Path(p).resolve())
    if BLOCK_DIRS.search(s) or re.fullmatch(r"[a-z]:\\?|/", s, re.I):
        raise PermissionError(f"{s} sistem klasörü; orada dosya işi yapmam")


def move_many(files, dest, copy=False, desc=""):
    """Taşı/kopyala → (yapılanlar [(kaynak, hedef)], hatalar [(ad, sebep)]). Hedef yoksa açılır; üzerine yazılmaz; sonuç kontrol edilir."""
    dest = pathlib.Path(dest); _safe_dir(dest)
    made = []
    if not dest.exists():
        dest.mkdir(parents=True); made.append(str(dest))
    done, bad = [], []
    for f in files:
        f = pathlib.Path(f)
        try:
            if f.parent.resolve() == dest.resolve() and not copy:
                continue
            _safe_dir(f.parent)
            to = _free(dest / f.name)
            (shutil.copy2 if copy else shutil.move)(str(f), str(to))
            if not to.exists() or (not copy and f.exists()):
                raise OSError("doğrulanamadı")
            done.append((str(f), str(to)))
        except PermissionError:
            bad.append((f.name, "açık ya da izin yok"))
        except OSError as e:
            bad.append((f.name, ("açık olabilir" if getattr(e, "winerror", 0) in (32, 33) else str(e)[:60])))
    if done or made:
        _journal({"at": time.time(), "op": "copy" if copy else "move", "pairs": done, "made": made, "desc": desc})
    return done, bad


def recycle(files, real=None):
    """Çöp kutusuna (Windows: geri dönüşüm kutusu, geri yüklenebilir). Kalıcı silme YOK."""
    real = WIN and (not KF_OVR if real is None else real)
    done, bad = [], []
    for f in files:
        f = pathlib.Path(f)
        try:
            _safe_dir(f.parent)
            if real:
                class SHF(ctypes.Structure):
                    _fields_ = [("hwnd", ctypes.c_void_p), ("wFunc", ctypes.c_uint), ("pFrom", ctypes.c_wchar_p), ("pTo", ctypes.c_wchar_p),
                                ("fFlags", ctypes.c_ushort), ("aborted", ctypes.c_int), ("maps", ctypes.c_void_p), ("title", ctypes.c_wchar_p)]
                op = SHF(None, 3, str(f) + "\0", None, 0x40 | 0x10 | 0x04 | 0x400, 0, None, None)
                if ctypes.windll.shell32.SHFileOperationW(ctypes.byref(op)) != 0 or f.exists():
                    raise OSError("çöp kutusuna atılamadı")
                done.append((str(f), "çöp"))
            else:
                bin_ = (KF_OVR.get("_trash") or ROOT / "cop"); bin_.mkdir(parents=True, exist_ok=True)
                to = _free(bin_ / f.name); shutil.move(str(f), str(to)); done.append((str(f), str(to)))
        except OSError as e:
            bad.append((f.name, str(e)[:60]))
    if done:
        _journal({"at": time.time(), "op": "trash", "pairs": done, "made": [], "desc": "çöp"})
    return done, bad


def undo_last():
    try:
        J = json.loads(JOURNAL.read_text("utf-8"))
    except Exception:
        J = []
    if not J:
        return "Geri alınacak dosya işi yok."
    r = J.pop()
    back, bad = 0, 0
    if r["op"] == "trash" and WIN and not KF_OVR:
        JOURNAL.write_text(json.dumps(J, ensure_ascii=False), "utf-8")
        return f"Çöp kutusuna attığım {len(r['pairs'])} dosyayı Geri Dönüşüm Kutusu'ndan geri yükleyebilirsin (sağ tık → Geri yükle)."
    for src, dst in reversed(r["pairs"]):
        try:
            if r["op"] in ("copy", "zip") and pathlib.Path(dst).exists():
                pathlib.Path(dst).unlink(); back += 1
            elif pathlib.Path(dst).exists():
                to = _free(pathlib.Path(src)); to.parent.mkdir(parents=True, exist_ok=True)
                shutil.move(dst, str(to)); back += 1
            else:
                bad += 1
        except OSError:
            bad += 1
    for d in reversed(r.get("made", [])):
        try:
            pathlib.Path(d).rmdir()  # sadece boşsa
        except OSError:
            pass
    JOURNAL.write_text(json.dumps(J, ensure_ascii=False), "utf-8")
    what = {"move": "taşıma", "copy": "kopyalama", "zip": "sıkıştırma", "trash": "çöpe atma", "mkdir": "klasör açma", "org": "düzenleme"}.get(r["op"], "işlem")
    return f"Son {what} geri alındı: {back} dosya eski yerinde" + (f", {bad} dosya bulunamadı (sonradan taşınmış/silinmiş olabilir)" if bad else "") + "."


def organize(src, desc=""):
    src = pathlib.Path(src); _safe_dir(src)
    files = find_in(src, "all")
    plan = {}
    for f in files:
        e = f.suffix.lower().lstrip(".")
        if e in KINDS["shortcuts"][1]:
            continue  # masaüstü kısayollarına dokunma
        tgt = next((fold for k, fold in ORG if kind_of(f, k)), "Diğer")
        plan.setdefault(tgt, []).append(f)
    if not plan:
        return f"{nice(src)} zaten düzenli: ortada dosya yok.", None
    pairs, made, bad = [], [], []
    for fold, L in plan.items():
        d = src / fold
        if not d.exists():
            d.mkdir(); made.append(str(d))
        for f in L:
            try:
                to = _free(d / f.name); shutil.move(str(f), str(to))
                if f.exists() or not to.exists():
                    raise OSError("doğrulanamadı")
                pairs.append((str(f), str(to)))
            except OSError as e:
                bad.append((f.name, "açık olabilir" if getattr(e, "winerror", 0) in (32, 33) else str(e)[:50]))
    _journal({"at": time.time(), "op": "org", "pairs": pairs, "made": made, "desc": desc})
    parts = ", ".join(f"{fold} {sum(1 for p in pairs if pathlib.Path(p[1]).parent.name == fold)}" for fold in plan)
    return (f"{nice(src)} düzenlendi: {len(pairs)} dosya türüne göre klasörlere kondu ({parts}). Kısayollara dokunmadım."
            + (f" {len(bad)} dosya taşınamadı ({', '.join(b[0] for b in bad[:3])}: {bad[0][1]})." if bad else "") + " Geri almak için “geri al” de."), pairs


def zip_files(files, out, desc=""):
    out = _free(pathlib.Path(out)); _safe_dir(out.parent)
    with _zip.ZipFile(out, "w", _zip.ZIP_DEFLATED) as z:
        for f in files:
            z.write(f, pathlib.Path(f).name)
    with _zip.ZipFile(out) as z:
        n = len(z.namelist())
    _journal({"at": time.time(), "op": "zip", "pairs": [("", str(out))], "made": [], "desc": desc})
    return out, n


def size_txt(n):
    for u in ("bayt", "KB", "MB", "GB"):
        if n < 1024 or u == "GB":
            return f"{n:.0f} {u}" if u == "bayt" else f"{n:.1f} {u}".replace(".", ",")
        n /= 1024


LASTDIR = [None, 0]


def _places(s):
    """Cümledeki klasör adları: [(anahtar, rol src|dst|acc|bare, baş, son)]."""
    out = []
    for k, base in PLACE_BASE.items():
        for m in re.finditer(rf"(?<![\wçğıöşü])({base})(?:['’])?({LOC}|{DAT}|{ACC})?(?:\s+klasör(?:ü|e|üne|ünde|ündeki|ünden|ü'?nde)?)?(?![\wçğıöşü])", s):
            suf = m.group(2) or ""
            tail = m.group(0)[len(m.group(1)) + len(suf):]
            if "klasör" in tail:
                suf = re.sub(r".*klasör", "", tail)
                role = "dst" if re.fullmatch(r"(ü)?n?e", suf) else "src" if re.search(r"nde|nden", suf) else "bare"
            else:
                role = "src" if re.fullmatch(LOC, suf) else "dst" if re.fullmatch(DAT, suf) else "acc" if re.fullmatch(ACC, suf) else "bare"
            if k in ("documents", "pictures", "music", "videos") and role in ("acc", "bare") and "klasör" not in m.group(0) and not m.group(1).endswith(("im", "ım", "ım")):
                continue  # “resimleri topla” tür; “resimlerimi göster” yer  # “belgeleri/resimleri topla” → yer değil, tür
            out.append((k, role, m.start(), m.end()))
    return sorted(out, key=lambda x: x[2])


def _kind(s):
    m = re.search(r"(?<![\wçğıöşü])([a-z0-9]{2,5})'?(?:l[ae]r\w*|[ıiuü]\b|y[ıiuü]\b)?\s+(?:dosya|uzantı)", s)
    if m and m.group(1) in EXT_ALL:
        return "pdf" if m.group(1) == "pdf" else "ext:" + m.group(1)
    for w in re.findall(r"(?<![\wçğıöşü])([a-z0-9]{2,5})'(?:l[ae]r\w*|[ıiuü]\w*)", s):
        if w in EXT_ALL and w not in ("pdf",):
            return "ext:" + w
    for k, rx in KIND_RX:
        if re.search(rx, s):
            return k
    return None


def _kname(k, plural=True):
    if k.startswith("ext:"):
        return k[4:].upper() + " dosyası"
    return KINDS[k][0]


def _kfold(k):
    return k[4:].upper() + " dosyaları" if k.startswith("ext:") else KINDS[k][2]


def _age(s):
    m = re.search(r"(\d+)\s*(gün|hafta|ay|yıl)(?:dan|den|lık|lik)?\s*(?:daha\s*)?eski", s)
    if m:
        return int(m.group(1)) * {"gün": 1, "hafta": 7, "ay": 30, "yıl": 365}[m.group(2)], None
    if re.search(r"\bbugün(?:kü)?\b", s):
        return None, max(0.01, (time.time() - datetime.datetime.combine(datetime.date.today(), datetime.time()).timestamp()) / 86400)
    if re.search(r"\bbu\s*hafta\w*", s):
        return None, 7
    return None, None


FN_STOP = re.compile(r"(?i)^(bir|yeni|bu|şu|o|ve|ile|tüm|bütün|hepsini|dosya\w*|klasör\w*|masa\s?üst\w*|indiril\w*|belge\w*|resim\w*|fotoğraf\w*|müzik\w*|video\w*|desktop|downloads?|.*['’]\w*|\w+(?:leri|ları|ini|ını|unu|ünü|yı|yi))$")


def _folder_name(raw):
    """“… Okul klasörüne” → Okul · “'Ders Notları' adlı klasör” → Ders Notları · “Proje 2026 klasörü” → Proje 2026."""
    m = re.search(r"[\"“'‘]([^\"”'’]{1,60})[\"”'’]\s*(?:adlı\s+|isimli\s+|adında\s+)?klasör", raw)
    if m:
        return m.group(1).strip()
    m = re.search(r"(?i)\s(?:adlı\s+|isimli\s+|adında\s+)?klasör", " " + raw)
    if not m:
        return None
    toks = (" " + raw)[:m.start()].split()
    name = []
    while toks and (toks[-1][:1].isupper() or toks[-1].isdigit()) and not FN_STOP.match(toks[-1]) and len(name) < 4:
        name.insert(0, toks.pop())
    if not name and toks and not FN_STOP.match(toks[-1]) and re.fullmatch(r"[\wçğıöşüÇĞİÖŞÜ.-]{2,30}", toks[-1]):
        name = [toks[-1]]
    n = " ".join(name).strip(" ,.")
    return n or None


def _find_dir(name, near):
    for base in [near, known_dir("desktop"), known_dir("documents"), known_dir("downloads")]:
        try:
            for d in pathlib.Path(base).iterdir():
                if d.is_dir() and d.name.lower() == name.lower():
                    return d
        except OSError:
            pass
    return pathlib.Path(near) / name


def files_cmd(s, raw):
    """Türkçe dosya komutları → yapılan iş (metin) ya da onay isteyen iş {"ask","detail","do"}. Bilinmiyorsa None."""
    if MOCK and not KF_OVR:
        if re.search(r"(masa\s?üst|indiril|belgeler|klasör|pdf|dosya).*(topla|taşı|kopyala|düzenle|sil|sıkıştır|zip)", s):
            return "(sahte) Dosya işi yapıldı sayıldı; gerçek modda yaparım."
        return None
    if re.fullmatch(r"masa\s?üst[üu]n[üu]\s*göster|masa\s?üst[üu]ne\s*(dön|geç|git)|masa\s?üst[üu]\s*(göster|aç)", s):
        return None  # Win+D (eski hızlı komut)
    if re.fullmatch(r"(son\s+)?(işlemi|taşımayı|düzenlemeyi|kopyalamayı|dosya işini|bunu)?\s*geri\s*al|geri\s*al(ır mısın)?", s):
        return undo_last()
    if re.fullmatch(r"(o\s+)?klasörü\s+aç|aç(abilir misin)?|göster", s) and LASTDIR[0] and time.time() - LASTDIR[1] < 600:
        open_any(str(LASTDIR[0])); return f"{nice(LASTDIR[0])} açıldı."
    if re.fullmatch(r"(klasörler(im)?|masaüstüm|masaüstü)\s*nerede|masaüstü(mün)?\s*(yolu|klasörü)\s*(ne|nerede)", s):
        return "Klasörlerin: " + folders_ctx()
    # son indirilen
    m = re.search(r"son\s+indirdiğim\s+(?:dosya|şey|pdf|resim|video)?\w*", s)
    if m:
        k0 = _kind(s[m.start():m.end()] + " ") or "all"
        L = sorted(find_in(known_dir("downloads"), k0 if k0 != "all" else "all"), key=lambda f: f.stat().st_mtime, reverse=True)
        if not L:
            return "İndirilenler klasörün boş."
        f = L[0]
        dst = [p for p in _places(s[m.end():]) if p[1] in ("dst",)]
        if re.search(r"\b(taşı|götür|at|koy|kopyala)\w*", s) and dst:
            done, bad = move_many([f], known_dir(dst[0][0]), copy="kopyala" in s, desc="son indirilen")
            LASTDIR[:] = [known_dir(dst[0][0]), time.time()]
            return f"“{f.name}” {nice(known_dir(dst[0][0]))} klasörüne {'kopyalandı' if 'kopyala' in s else 'taşındı'} ✓" if done else f"Taşıyamadım: {bad[0][1]}"
        if re.search(r"\baç\w*", s):
            open_any(str(f)); return f"Son indirdiğin dosyayı açtım: {f.name}"
        return None
    verb = ("trash" if re.search(r"\bsil\w*|çöpe\s*at|çöp\s*kutusuna|\bkaldır\w*", s) else
            "zip" if re.search(r"\bzip(?:le|'le|\s*yap|\s*haline)|sıkıştır\w*|arşivle\w*", s) else
            "copy" if re.search(r"\bkopyala\w*|\byedekle\w*", s) else
            "move" if re.search(r"\btaşı\w*|\bgötür\w*|\baktar\w*|\byerleştir\w*|\bkoy\b|\bat\b", s) else
            "collect" if re.search(r"\btopla\w*|bir\s*araya|tek\s*klasör", s) else
            "org" if re.search(r"\bdüzenle\w*|\btoparla\w*|\borganize\w*|\btemizle\w*|\btertiple\w*|\bsınıflandır\w*", s) else
            "mkdir" if re.search(r"klasör\w*\s+(oluştur|aç|yap)\w*|yeni\s+klasör", s) else
            "big" if re.search(r"en\s+büyük", s) else
            "list" if re.search(r"\blistele\w*|\bgöster\w*|neler\s*var|ne\s*var|\bkaç\b|\bsay\b|hangi\s*dosya", s) else None)
    if not verb or re.search(r"whatsapp|telegram|instagram|discord|\bmail|e-?posta|mesaj|\bgönder|youtube|spotify|tarayıcı|sekme", s):
        return None  # mesaj/uygulama işi: ajana
    P = _places(s)
    src = next((p for p in P if p[1] in ("src", "acc", "bare")), None)
    dst = next((p for p in P if p[1] == "dst" and p is not src), None)
    masked = s
    for p in P:
        masked = masked[:p[2]] + " " * (p[3] - p[2]) + masked[p[3]:]
    kind = _kind(masked)
    fname = _folder_name(raw)
    if not P and not kind and not fname:
        return None
    if not kind and not src and verb not in ("mkdir",):
        return None  # dosya işi olduğu belli değil
    if verb in ("move", "copy") and not (src or dst or fname):
        return None  # nereden/nereye belli değil (ör. “fotoğraf at”): ajana
    if kind == "shots" and not src and known_dir("screenshots").is_dir():
        src = ("screenshots", "src", 0, 0)
    srcd = known_dir(src[0]) if src else known_dir("desktop")
    if src and src[0] == "screenshots" and not srcd.is_dir():
        srcd = known_dir("desktop")
    rec = bool(re.search(r"alt\s*klasör\w*\s*(dahil|ile)|tüm\s*alt\s*klasör|içindekiler\s*dahil", s))
    older, newer = _age(s)
    if verb == "mkdir":
        if not fname:
            return None
        base = known_dir(dst[0]) if dst else srcd
        d = base / fname
        if d.exists():
            LASTDIR[:] = [d, time.time()]; return f"{nice(d)} zaten var."
        _safe_dir(base); d.mkdir(parents=True)
        _journal({"at": time.time(), "op": "mkdir", "pairs": [], "made": [str(d)], "desc": "klasör"})
        LASTDIR[:] = [d, time.time()]
        return f"{nice(d)} klasörünü oluşturdum ✓"
    if verb == "org":
        if kind and kind != "all":
            verb = "collect"
        else:
            out, _ = organize(srcd, f"{nice(srcd)} düzenle"); LASTDIR[:] = [srcd, time.time()]; return out
    k = kind or "all"
    files = find_in(srcd, k, recursive=rec, older=older, newer=newer)
    where = nice(srcd)
    if verb == "list" and not kind and src and re.search(r"göster|\baç\b", s) and not re.search(r"\bkaç\b|listele|neler", s):
        LASTDIR[:] = [srcd, time.time()]
        try:
            open_any(str(srcd)); return f"{where} açıldı."
        except Exception as e:
            return f"{where} klasörünü açamadım ({type(e).__name__})."
    if verb in ("list", "big"):
        if not files:
            return f"{where} içinde {_kname(k)} yok."
        if verb == "big":
            files = sorted(files, key=lambda f: f.stat().st_size, reverse=True)[:8]
            return f"{where} içindeki en büyük dosyalar: " + "; ".join(f"{f.name} ({size_txt(f.stat().st_size)})" for f in files)
        names = ", ".join(f.name for f in files[:8]) + (f" ve {len(files) - 8} tane daha" if len(files) > 8 else "")
        return f"{where} içinde {len(files)} {_kname(k)} var: {names}."
    if not files:
        return f"{where} içinde {_kname(k)} bulamadım" + (" (alt klasörlere bakmamı istersen “alt klasörler dahil” de)" if not rec else "") + "."
    if verb == "trash":
        L = files

        def do():
            done, bad = recycle(L)
            return (f"{len(done)} {_kname(k)} çöp kutusuna atıldı ✓ (Geri Dönüşüm Kutusu'ndan geri yükleyebilirsin)" + (f"; {len(bad)} tanesi atılamadı" if bad else ""))
        return {"ask": f"{where} içindeki {len(L)} {_kname(k)} çöp kutusuna atılsın mı?",
                "detail": ", ".join(f.name for f in L[:12]) + (f" … (+{len(L) - 12})" if len(L) > 12 else "") + "\nKalıcı silinmez; Geri Dönüşüm Kutusu'ndan geri alınabilir.", "do": do}
    if verb == "zip":
        out, n = zip_files(files, srcd / (_kfold(k) + ".zip"), desc="zip")
        LASTDIR[:] = [srcd, time.time()]
        return f"{n} {_kname(k)} sıkıştırıldı: {nice(out)} ✓ (asıl dosyalar yerinde duruyor)"
    # taşı / kopyala / topla
    if dst:
        destd = known_dir(dst[0])
        if fname and re.search(rf"{re.escape(fname.lower())}\s*(?:adlı\s+|isimli\s+)?klasör", s):
            destd = _find_dir(fname, destd)
    elif fname:
        destd = _find_dir(fname, srcd)
    else:
        destd = srcd / _kfold(k)
    if destd.resolve() == srcd.resolve():
        return f"Dosyalar zaten {where} içinde."
    copy = verb == "copy"

    def run():
        done, bad = move_many(files, destd, copy=copy, desc=f"{_kname(k)} → {nice(destd)}")
        LASTDIR[:] = [destd, time.time()]
        n = len(files)
        head = f"{where} içinde {n} {_kname(k)} buldum, {len(done)} tanesini {nice(destd)} klasörüne {'kopyaladım' if copy else 'taşıdım'}"
        tail = " ✓ Hepsi yerinde." if len(done) == n else (f". {len(bad)} tanesi olmadı: " + ", ".join(f"{a} ({b})" for a, b in bad[:3]) + "." if bad else ".")
        return head + tail + " Geri almak için “geri al”, klasörü görmek için “aç” de."
    if len(files) > 300:
        return {"ask": f"{len(files)} dosya {'kopyalansın' if copy else 'taşınsın'} mı?", "detail": f"{where} → {nice(destd)}", "do": run}
    return run()


# ── kendini dene: bilgisayarında GEÇİCİ bir deneme klasöründe gerçek komutları dener, rapor çıkarır (bana yapıştır) ──
def self_test(ai=True):
    import tempfile as _tf
    t0 = time.time()
    box = pathlib.Path(_tf.mkdtemp(prefix="jarvis_deneme_"))
    names = {"desktop": "Masaüstü", "downloads": "İndirilenler", "documents": "Belgeler", "pictures": "Resimler", "music": "Müzik", "videos": "Videolar"}
    real = {k: str(known_dir(k)) for k in ("desktop", "downloads", "documents", "pictures")}
    global JOURNAL
    oldJ, oldMock = JOURNAL, MOCK
    for k, n in names.items():
        (box / n).mkdir(); KF_OVR[k] = box / n
    KF_OVR["_trash"] = box / "_cop"; JOURNAL = box / "gunluk.json"
    D, DL = KF_OVR["desktop"], KF_OVR["downloads"]
    for n in ["ödev.pdf", "Fatura.PDF", "rapor.docx", "bütçe.xlsx", "sunum.pptx", "notlar.txt", "tatil.jpg", "kedi.png",
              "Ekran görüntüsü 2026-11-30 101010.png", "Screenshot_20261130.png", "klip.mp4", "şarkı.mp3", "yedek.zip", "kurulum.exe", "desktop.ini"]:
        (D / n).write_bytes(b"jarvis deneme " + n.encode())
    (D / "Chrome.lnk").write_bytes(b"lnk"); (D / "Okul").mkdir()
    for i, n in enumerate(["makale.pdf", "arsiv.zip", "setup.msi", "foto.jpg", "eski.txt", "en_yeni.pdf"]):
        p = DL / n; p.write_bytes(b"x" * (1000 * (i + 1)))
        os.utime(p, (time.time() - (90 * 86400 if n == "eski.txt" else (6 - i) * 60), time.time() - (90 * 86400 if n == "eski.txt" else (6 - i) * 60)))
    has = lambda d, *ns: all((d / n).exists() for n in ns)
    T = []

    def t(cmd, ok, why=""):
        try:
            r = quick(cmd)
            if isinstance(r, dict):
                r = r["do"]()
            if isinstance(r, tuple):
                r = r[0]
            good = bool(ok(r or ""))
        except Exception as e:
            r, good = f"HATA {type(e).__name__}: {e}", False
        T.append((good, cmd, str(r)[:220], why))
    try:
        t("masaüstündeki pdfleri topla", lambda r: has(D / "PDF'ler", "ödev.pdf", "Fatura.PDF") and not (D / "ödev.pdf").exists(), "Masaüstü › PDF'ler içinde 2 PDF")
        t("geri al", lambda r: has(D, "ödev.pdf", "Fatura.PDF") and not (D / "PDF'ler").exists(), "PDF'ler masaüstüne geri, boş klasör silinmiş")
        t("masaüstündeki pdfleri Okul klasörüne taşı", lambda r: has(D / "Okul", "ödev.pdf", "Fatura.PDF"), "var olan Okul klasörüne")
        t("geri al", lambda r: has(D, "ödev.pdf"), "geri")
        t("masaüstündeki fotoğrafları resimlere taşı", lambda r: has(KF_OVR["pictures"], "tatil.jpg", "kedi.png"), "Resimler klasörüne")
        t("geri al", lambda r: has(D, "tatil.jpg"), "geri")
        t("masaüstündeki ekran görüntülerini topla", lambda r: len(list((D / "Ekran görüntüleri").glob("*"))) == 2 and has(D, "tatil.jpg"), "sadece ekran görüntüleri (2)")
        t("geri al", lambda r: not (D / "Ekran görüntüleri").exists(), "geri")
        t("masaüstünü düzenle", lambda r: has(D / "Belgeler", "ödev.pdf", "rapor.docx", "notlar.txt") and has(D / "Resimler", "tatil.jpg") and has(D / "Videolar", "klip.mp4")
          and has(D / "Kurulum dosyaları", "kurulum.exe") and has(D, "Chrome.lnk", "desktop.ini"), "türlere göre; kısayol/desktop.ini yerinde")
        t("geri al", lambda r: has(D, "ödev.pdf", "klip.mp4", "kurulum.exe") and not (D / "Belgeler").exists(), "hepsi geri, klasörler silinmiş")
        t("indirilenleri düzenle", lambda r: has(DL / "Belgeler", "makale.pdf") and has(DL / "Arşivler", "arsiv.zip"), "İndirilenler düzenlendi")
        t("geri al", lambda r: has(DL, "makale.pdf", "arsiv.zip"), "geri")
        t("masaüstündeki word dosyalarını belgelere kopyala", lambda r: has(KF_OVR["documents"], "rapor.docx") and has(D, "rapor.docx"), "kopya; asıl yerinde")
        t("geri al", lambda r: not (KF_OVR["documents"] / "rapor.docx").exists(), "kopya silindi")
        t("masaüstünde kaç pdf var", lambda r: re.search(r"\b2\b", r), "2 PDF")
        t("indirilenlerdeki en büyük dosyalar", lambda r: "en_yeni.pdf" in r, "boyuta göre")
        t("son indirdiğim dosyayı masaüstüne taşı", lambda r: has(D, "en_yeni.pdf"), "en yeni indirilen")
        t("geri al", lambda r: has(DL, "en_yeni.pdf"), "geri")
        t("masaüstündeki pdfleri sıkıştır", lambda r: (D / "PDF'ler.zip").exists() and has(D, "ödev.pdf"), "zip; asıllar yerinde")
        t("geri al", lambda r: not (D / "PDF'ler.zip").exists(), "zip silindi")
        t("indirilenlerdeki 30 günden eski dosyaları sil", lambda r: not (DL / "eski.txt").exists() and has(DL, "makale.pdf"), "sadece eski dosya, onaylı")
        t("masaüstünde Projeler klasörü oluştur", lambda r: (D / "Projeler").is_dir(), "klasör")
        t("masaüstündeki mp4 dosyalarını videolara taşı", lambda r: has(KF_OVR["videos"], "klip.mp4"), "uzantıyla")
        t("pdfleri belgelere taşı", lambda r: has(KF_OVR["documents"], "ödev.pdf"), "yer söylenmezse masaüstü")
        t("geri al", lambda r: has(D, "ödev.pdf"), "geri")
        t("Masaüstümdeki PDF dosyalarını PDF klasörüne taşı", lambda r: has(D / "PDF", "ödev.pdf"), "büyük harf, yeni “PDF” klasörü")
        t("geri al", lambda r: has(D, "ödev.pdf") and not (D / "PDF").exists(), "geri")
        t("masaüstümdeki pdf dosyalarını bir klasörde topla", lambda r: has(D / "PDF'ler", "ödev.pdf"), "“bir klasörde topla”")
        t("geri al", lambda r: has(D, "ödev.pdf"), "geri")
        t("indirilenler klasöründeki resimleri masaüstüne kopyala", lambda r: has(D, "foto.jpg") and has(DL, "foto.jpg"), "klasör sözcüğüyle kaynak")
        t("geri al", lambda r: not (D / "foto.jpg").exists(), "geri")
        t("pdf'leri topla", lambda r: has(D / "PDF'ler", "ödev.pdf"), "yer söylenmeden")
        t("geri al", lambda r: has(D, "ödev.pdf"), "geri")
        t("masaüstündeki 'Ders Notları' klasörüne word dosyalarını taşı", lambda r: has(D / "Ders Notları", "rapor.docx"), "tırnaklı, boşluklu ad")
        t("geri al", lambda r: has(D, "rapor.docx"), "geri")
        t("masaüstünde kaç dosya var", lambda r: re.search(r"\b1[0-9]\b", r), "hepsi sayılır")
        t("indirilenleri göster", lambda r: "açıldı" in r or (not WIN and "açamadım" in r), "klasörü açar")
        if WIN:
            t("masaüstünü göster", lambda r: "gösterildi" in r.lower(), "Win+D (eski komut bozulmamalı)")
        for q in ["whatsapp'tan anneme fotoğraf at", "ekran görüntüsü al", "youtube'da lofi aç", "geçmişi temizle", "notlarımı göster", "bana bir mesaj yaz",
                  "spotify'ı kapat", "çöp kutusunu boşalt", "chrome'da yeni sekme aç", "dosya gezginini aç", "bilgisayarı yeniden başlat", "bugün ne yapsam",
                  "instagram'a fotoğraf yükle", "ses dosyası nasıl kaydedilir"]:
            try:
                rr = files_cmd(q, q)
            except Exception as e:
                rr = f"HATA {e}"
            T.append((rr is None, f"(dokunmamalı) {q}", str(rr)[:120] if rr else "dokunmadı ✓", "dosya işi sanmamalı"))
        t("masaüstündeki excel dosyalarını listele", lambda r: "bütçe.xlsx" in r, "liste")
        t("15 çarpı 23", lambda r: "345" in r, "hesap")
        t("250'nin yüzde 18'i kaç", lambda r: "45" in r, "yüzde")
        t("5 mil kaç km", lambda r: "8,04" in r, "birim")
        t("100 fahrenheit kaç derece", lambda r: re.search(r"37,[78]", r), "sıcaklık")
        t("saat kaç", lambda r: re.search(r"\d{1,2}:\d{2}", r), "saat")
        t("geri al", lambda r: "geri" in r.lower(), "sırayla kalan son işi geri alır")
        t("zamanlayıcıları göster", lambda r: len(r) > 3, "liste")
        t("rutinlerim", lambda r: "rutin" in r.lower(), "rutin listesi")
        if ai and LOOP:  # anahtarı olan HER sağlayıcı ayrı ayrı: bir soru + bir görev (araç kullanma), süre, model, hata
            for p in [x for x in PROVS if key_of(x)]:
                for kind, q, rx in [("soru", "Türkiye'nin başkenti neresi? Tek kelimeyle söyle.", r"ankara"),
                                    ("görev", "masaüstümde duran pdflerin isimleri ne", r"ödev|fatura")]:
                    T.append(ai_probe(p, kind, q, rx))
    finally:
        for k in list(KF_OVR):
            KF_OVR.pop(k, None)
        JOURNAL = oldJ
        shutil.rmtree(box, ignore_errors=True)
    for k, v in real.items():
        T.append((pathlib.Path(v).is_dir(), f"(klasör) {KF_TR[k]} gerçek yeri", v.replace(str(pathlib.Path.home()), "~"), "var olan bir klasör"))
    if WIN:
        tmpf = pathlib.Path(_tf.gettempdir()) / f"jarvis_cop_deneme_{secrets.token_hex(3)}.txt"
        try:
            tmpf.write_text("deneme"); d, b = recycle([tmpf], real=True)
            T.append((not tmpf.exists() and bool(d), "(çöp kutusu) gerçek Geri Dönüşüm Kutusu'na atma", "atıldı" if d else str(b), "geçici dosya çöpe gitmeli"))
        except Exception as e:
            T.append((False, "(çöp kutusu) gerçek Geri Dönüşüm Kutusu'na atma", repr(e)[:120], "çalışmalı"))
    R = [("Türkiye'nin başkenti neresi", "answer"), ("Everest'in yüksekliği ne kadar", "answer"), ("ekrandaki hatayı açıkla", "agent"),
         ("açık olan pdf'i özetle", "agent"), ("dolar ne kadar", "answer"), ("bana kısa bir şiir yaz", "write"), ("merhaba nasılsın", "chat"),
         ("bu sayfadaki yazıyı özetle", "agent"), ("dünkü maçın skoru ne", "answer"), ("whatsapp'tan anneme mesaj at", "agent"),
         ("Aşağıdaki metni kısaca özetle.\n\n[Seçili metin]\nbu dosyayı ekranda aç", "write"), ("bugün çok yorgunum", "chat"), ("bugün maç var mı", "answer")]
    for q, want in R:
        got = route(q)
        T.append((got == want, f"(yön) {q[:40]}", got, f"beklenen {want}"))
    for q in ["merhaba", "selam nasılsın", "teşekkürler", "sa", "naber jarvis"]:  # selam: yapay zekâya gitmeden, anında
        t1 = time.time(); g = greet_q(q); ms = (time.time() - t1) * 1000
        T.append((bool(g) and ms < 50, f"(selam) {q}", f"{g!r} {ms:.0f} ms", "anında hazır cevap"))
    T.append((greet_q("selam annemi ara") is None, "(selam) selam annemi ara", "selam sanılmadı" if greet_q("selam annemi ara") is None else "selam sanıldı", "iş isteği selam sanılmamalı"))
    for name, fn in [("DuckDuckGo", lambda: s_ddg("Ankara nüfusu")), ("Bing", lambda: s_bing("Ankara nüfusu")), ("Vikipedi", lambda: s_wiki("Ankara")),
                     ("Google Haberler", lambda: s_gnews("Süper Lig")), ("Bing Haberler", lambda: s_bnews("Süper Lig")), ("Mojeek", lambda: s_mojeek("Ankara"))]:
        t1 = time.time()
        try:
            n = len(fn() or [])
            T.append((n > 0, f"(internet) {name}", f"{n} sonuç · {time.time() - t1:.1f} sn" + (f" · {ENGERR.get(name.lower().split()[0], '')}" if not n else ""), "en az 1 sonuç"))
        except Exception as e:
            T.append((False, f"(internet) {name}", f"{type(e).__name__}: {str(e)[:100]} · {time.time() - t1:.1f} sn", "bağlanabilmeli"))
    t1 = time.time()
    try:
        ev = espn("soccer", "tur.1", (datetime.date.today() - datetime.timedelta(days=3)).strftime("%Y%m%d") + "-" + (datetime.date.today() + datetime.timedelta(days=7)).strftime("%Y%m%d"))
        T.append((True, "(internet) ESPN maç servisi", f"Süper Lig ±1 hafta: {len(ev)} maç · {time.time() - t1:.1f} sn", "bağlanabilmeli"))
    except Exception as e:
        T.append((False, "(internet) ESPN maç servisi", f"{type(e).__name__}: {str(e)[:100]}", "bağlanabilmeli"))
    for q in ["bugün hangi maçlar var", "galatasaray maçı ne zaman"]:
        try:
            r = sports_q(q)
        except Exception as e:
            r = f"HATA {type(e).__name__}: {e}"
        T.append((bool(r) and not str(r).startswith("HATA"), f"(maç) {q}", str(r)[:200] if r else "None → araştırmaya düşer (ESPN'de bu gün maç yok ya da ulaşılamadı)", "maç listesi ya da sıradaki maç"))
    if ai and LOOP and not any(k for k in PROVS if key_of(k)):
        T.append((False, "(yapay zekâ) hiçbir sağlayıcının anahtarı yok", "-", "en az bir anahtar (Gemini/Groq/OpenRouter) ya da Ollama"))
    ok = sum(1 for x in T if x[0])
    home = str(pathlib.Path.home())
    head = (f"JARVIS KENDİNİ DENEME RAPORU · {datetime.datetime.now():%Y-%m-%d %H:%M} · sürüm {VERSION} · {OS} · yapay zekâ {PNAME[prov()]}"
            f"{' (anahtar var)' if key_of(prov()) else ' (anahtar YOK)'} · {ok}/{len(T)} geçti · {time.time() - t0:.1f} sn\n"
            f"Klasörler: " + "; ".join(f"{KF_TR[k]}={v.replace(home, '~')}" for k, v in real.items()) + "\n")
    body = "\n".join(f"{'✓' if g else '✕'} {c} → {r}" + ("" if g else f"   [beklenen: {w}]") for g, c, r, w in T)
    rep = head + body
    try:
        (ROOT / "test_raporu.txt").write_text(rep, "utf-8")
    except Exception:
        pass
    try:
        cb_set(rep)
    except Exception:
        pass
    bad = [x for x in T if not x[0]]
    prov_sum = {}
    for g, c, r, w in T:  # sağlayıcı özeti kısa mesaja da girsin (kullanıcı çoğu zaman sadece bu satırı görür)
        m = re.match(r"\((.+?) · (soru|görev)\)", c)
        if m:
            sec = (re.search(r"· ([\d.]+) sn", r) or [0, "?"])[1]
            prov_sum.setdefault(m.group(1), []).append(f"{m.group(2)} {'✓' if g else '✕'} {sec} sn")
    psum = " · ".join(f"{k}: {', '.join(v)}" for k, v in prov_sum.items())
    sc = {}
    for g, c, r, w in T:
        m = re.match(r"\((.+?) · (soru|görev)\)", c)
        if m:
            sec = float((re.search(r"· ([\d.]+) sn", r) or [0, 999])[1])
            a = sc.setdefault(m.group(1), [0, 0.0]); a[0] += 1 if g else 0; a[1] += sec
    if sc:
        bestn = max(sc, key=lambda k: (sc[k][0], -sc[k][1]))
        bp = next((p for p in PROVS if PNAME[p] == bestn), None)
        if bp:
            cfg["best_prov"] = bp; save_cfg()
            psum += f". EN İYİSİ: {bestn} ({sc[bestn][0]}/2 doğru, toplam {sc[bestn][1]:.1f} sn) — geçmek için “en iyisine geç” de"
    return (f"Kendimi denedim: {ok}/{len(T)} geçti." + (f" Yapay zekâlar — {psum}." if psum else "") + (f" Olmayanlar: {', '.join(x[1] for x in bad[:4])}{'…' if len(bad) > 4 else ''}." if bad else " Hepsi tamam ✓")
            + " Raporu panoya kopyaladım (ayrıca Jarvis klasöründe test_raporu.txt) — Claude'a yapıştırırsan gerçek hataları düzeltir.")


def ai_probe(p, kind, q, rx):
    """Bir sağlayıcıyı zorla seçip tek istek dener → (geçti, ad, sonuç · süre · model · araçlar, beklenen)."""
    old = cfg.get("provider"); cfg["provider"] = p
    c = _Collect(); s = HeadSession(c); s.ws = c
    used = []
    orig = s.send

    async def spy(**m):
        if m.get("t") == "step" and m.get("tool"):
            used.append(m["tool"])
        return await orig(**m)
    s.send = spy
    t1 = time.time()
    try:
        asyncio.run_coroutine_threadsafe(handle_say(s, "pr" + secrets.token_hex(2), q), LOOP).result(120)
        out = re.sub(r"\s+", " ", "".join(c.out)).strip() or ("HATA: " + c.err if c.err else "(boş yanıt)")
    except Exception as e:
        out = f"HATA {type(e).__name__}: {str(e)[:160]}"
    finally:
        cfg["provider"] = old
    dt = time.time() - t1
    ok = bool(re.search(rx, out, re.I)) and not out.startswith("HATA")
    info = f"{out[:170]} · {dt:.1f} sn · model {s.model or '?'}" + (f" · araçlar {','.join(dict.fromkeys(used))}" if used else " · araç kullanmadı")
    return (ok, f"({PNAME[p]} · {kind}) {q[:40]}", info, "doğru cevap" if kind == "soru" else "find_files ile deneme klasöründeki PDF adlarını söylemeli")


def selftest_cmd(s):
    if re.fullmatch(r"(jarvis\s*)?(kendini|kendine)\s*(dene|test et|sına|kontrol et)|test\s*(et|yap)\s*kendini|kendi\s*testini\s*(yap|çalıştır)|deneme\s*testi\s*(yap|çalıştır)", s):
        return self_test(ai=True)
    return None


GREET = [  # (tür, kelime kalıbı) — mesajın TAMAMI bunlardan oluşuyorsa yapay zekâsız cevap
    ("hi", r"merhaba(lar)?|merhabalar|mrb|selam(lar)?|slm|sa|selamün aleyküm|selamun aleykum|selamın aleyküm|aleyküm selam|hey|hello|hi|alo|heyy+"),
    ("how", r"nasılsın(ız)?|naber|nbr|ne haber|n'?aber|nasıl gidiyor|ne var ne yok|iyi misin|keyifler nasıl|how are you"),
    ("ok", r"iyiyim|ben de iyiyim|iyi|süper|harika|fena değil|idare eder"),
    ("thx", r"teşekkür(ler| ederim| ederiz)?|tşk|tesekkurler|sağ ?ol(un|asın)?|eyvallah|eline sağlık|thanks|thank you|mersi"),
    ("yes", r"tamam(dır)?|peki|ok(ey)?|olur|anladım|anlaşıldı|güzel|tamamdır"),
    ("bye", r"görüşürüz|hoşça ?kal|bay ?bay|bye|kendine iyi bak|sonra görüşürüz"),
    ("gm", r"günaydın"), ("ge", r"iyi akşamlar"), ("gn", r"iyi geceler|tatlı rüyalar"),
    ("who", r"(sen )?kimsin|adın ne|ismin ne"),
]
GREET_RX = [(k, re.compile(rf"(?:{rx})")) for k, rx in GREET]


def greet_q(s):
    """“merhaba”, “selam nasılsın”, “teşekkürler”, “iyi geceler”… → anında hazır cevap (yapay zekâ yok, düşünme yok)."""
    t = re.sub(r"[.!?,;:…]+", " ", s).strip()
    t = re.sub(r"\b(jarvis|dostum|kanka|abi|knk|ya|be|canım)\b", " ", t)
    t = re.sub(r"\s+", " ", t).strip()
    if not t or len(t) > 40:
        return None
    kinds = []
    while t:  # cümleyi baştan kalıplarla tüket; tanımadığı tek kelime kalırsa selam değildir → None
        for k, rx in GREET_RX:
            m = rx.match(t)
            if m and (m.end() == len(t) or t[m.end()] == " "):
                kinds.append(k); t = t[m.end():].strip(); break
        else:
            return None
    if not kinds:
        return None
    h = datetime.datetime.now().hour
    K = set(kinds)
    if "who" in K:
        return "Ben Jarvis, bilgisayarındaki asistanın. Ne yapayım?"
    if "thx" in K:
        return random.choice(["Rica ederim.", "Ne demek.", "Her zaman."])
    if "bye" in K or "gn" in K:
        return "İyi geceler!" if "gn" in K or h >= 22 or h < 5 else "Görüşürüz!"
    if "gm" in K:
        return "Günaydın! Ne yapalım?" if 4 <= h < 12 else "Günaydın! (Gerçi saat " + f"{h:02d}" + ":00 oldu.) Ne yapalım?"
    if "ge" in K:
        return "İyi akşamlar! Ne yapalım?"
    if "how" in K:
        return random.choice(["İyiyim, sağ ol. Ne yapalım?", "Gayet iyiyim. Sen söyle, ne yapayım?"])
    if "hi" in K:
        return random.choice(["Merhaba! Ne yapayım?", "Selam, dinliyorum.", "Buradayım, söyle."]) if "selamün aleyküm" not in s and not s.startswith("sa") else "Aleyküm selam! Ne yapayım?"
    if K <= {"ok", "yes"}:
        return random.choice(["Tamam.", "Peki."]) if "yes" in K else "Sevindim. Ne yapalım?"
    return None


def secret(s, raw):
    """Gizli hızlı komutlar. Eşleşirse yanıt metni ya da (metin, efekt) döner."""
    # 0) liste
    if re.fullmatch(r"(gizli özellikler(in)?|gizli komutlar(ın)?|neler yapabilirsin|ne yapabiliyorsun|yardım|komutlar)( neler| ne)?", s):
        return TIPS, "tips"
    # 0b) masaüstü: rutinler (“her gün 9'da …”), telefondan komut, Windows açılınca başlat
    r = desk_cmd(s)
    if r:
        return r
    # 0c) dosya işleri (PowerShell'siz, geri alınabilir)
    r = files_cmd(s, raw)
    if r:
        return r
    # 0d) selamlaşma: yapay zekâya HİÇ gitmez, anında cevap (kullanıcı: “merhaba dediğim salise cevap versin”)
    r = greet_q(s)
    if r:
        return r
    # 1) zamanlayıcı / hatırlatıcı
    if re.fullmatch(r"(zamanlayıcı(lar)?|hatırlatma(lar)?|sayaç(lar)?)(ı|ları|m|larım)?\s*(göster|listele|ne kadar kaldı|neler)|ne kadar kaldı", s):
        T = sorted(_timers(), key=lambda t: t["at"])
        return "Kurulu zamanlayıcı yok." if not T else "; ".join(f"{t['text']} — {dur_text(t['at'] - time.time())} kaldı" for t in T[:5])
    if re.fullmatch(r"(zamanlayıcı(yı|ları)?|hatırlatma(yı|ları)?|sayac[ıi]|alarm(ı|ları)?)\s*(iptal et|kapat|sil|durdur)|(hepsini|tümünü) iptal et", s):
        T = _timers()
        if not T:
            return "İptal edilecek zamanlayıcı yok."
        for t in list(T):
            h = TH.pop(t["id"], None)
            if h and LOOP:
                LOOP.call_soon_threadsafe(h.cancel)
        n = len(T); cfg["timers"] = []; save_cfg()
        return f"{n} zamanlayıcı iptal edildi."
    r = parse_timer(s)
    if r:
        return r
    # 2) hesap bölme / bahşiş
    r = bill_q(s)
    if r:
        return r
    # 3) birim / döviz
    r = convert_q(s)
    if r:
        return r
    # 4) hesap makinesi
    r = math_q(s)
    if r:
        return r
    # 5) hava
    m = re.fullmatch(r"(?:(.+?)'?(?:d[ae]|t[ae]) )?(bugün |yarın |öbür gün )?hava(?: durumu)?(?: nasıl| ne alemde| kaç derece)?(?: olacak)?|(bugün |yarın )?(şemsiye (lazım mı|alayım mı)|yağmur yağacak mı)|(?:dışarısı|dışarıda) kaç derece", s)
    if m:
        city = m.group(1) if m.group(1) and m.group(1) not in ("bugün", "yarın") else None
        day = 1 if "yarın" in s else 2 if "öbür gün" in s else 0
        try:
            return weather(city, day)
        except Exception:
            return "Hava durumuna ulaşamadım; internet bağlantını kontrol eder misin?"
    m = re.fullmatch(r"(?:benim )?şehrim (.+?)(?:'?d[ıiuü]r)?|(?:ben )?(.+?)'?(?:d[ae]|t[ae]) yaşıyorum", s)
    if m:
        c = (m.group(1) or m.group(2)).strip()
        cfg["city"] = tr_up(c[0]) + c[1:]; save_cfg()
        return f"Tamam, hava durumunda artık şu şehre bakarım: {cfg['city']}."
    # 5b) maçlar (kesin veri)
    if re.search(r"\b(maç\w*|fikstür\w*|skor\w*|kaç kaç|kim kazandı)\b", s) and not re.search(r"\b(izle|aç|oynat)$|puan durumu|kadro|transfer", s):
        try:
            r = sports_q(s)
        except Exception as e:
            log("maç:", repr(e)); r = None
        if r:
            return r
    # 6) şans
    if re.fullmatch(r"(yazı (mı )?tura (mı )?(at)?|para at|bozuk para at)", s):
        return secrets.choice(["Yazı", "Tura"]) + " geldi."
    m = re.fullmatch(r"(?:(\d+|iki|üç) )?zar at", s)
    if m:
        k = {"iki": 2, "üç": 3}.get(m.group(1)) or (int(m.group(1)) if m.group(1) else 1)
        r = [secrets.randbelow(6) + 1 for _ in range(min(k, 6))]
        return "Zar: " + " + ".join(map(str, r)) + (f" = {sum(r)}" if len(r) > 1 else "")
    m = re.search(r"(\d+)\s*(?:ile|ve|-)\s*(\d+)\s*arası(?:nda)?\s*(?:bir )?sayı", s)
    if m:
        a, b = sorted((int(m.group(1)), int(m.group(2))))
        return f"{a + secrets.randbelow(b - a + 1)}"
    m = re.fullmatch(r"(?:karar ver|sen seç|seç|hangisi)[:,]?\s+(.+)", s)
    if m:
        ops = [x.strip(" ?,") for x in re.split(r"\s+m[ıiuü]\s+(?:yoksa\s+)?|\s+yoksa\s+|\s+veya\s+|\s+ya da\s+|,", m.group(1)) if x.strip(" ?,")]
        ops = [re.sub(r"\s+m[ıiuü]$", "", o) for o in ops]
        if len(ops) >= 2:
            return f"Bence: {secrets.choice(ops)}."
    # 7) hafıza
    m = re.fullmatch(r"(?:bunu |şunu )?(?:hatırla|aklında tut|unutma)(?: ki)?[:,]?\s+(.{3,200})", raw.strip().rstrip("."), re.I)
    if m and not re.search(r"hatırlat", s):
        mem = memory(); mem.append(m.group(1).strip()); MEM.write_text(json.dumps(mem[-60:], ensure_ascii=False, indent=1), "utf-8")
        return "Aklımda tutuyorum: " + m.group(1).strip()
    if re.fullmatch(r"(ne(ler)? hatırlıyorsun|hakkımda ne(ler)? biliyorsun|hafızanda ne(ler)? var)", s):
        mem = memory()
        return "Henüz bir şey hatırlamıyorum." if not mem else "Hatırladıklarım: " + "; ".join(mem[-8:])
    m = re.fullmatch(r"(.+?)'?(?:[yn]?[ıiuü])?\s+(?:unut|hafızandan sil)", s)
    if m and m.group(1) not in ("her şey", "hepsi") and s.split()[0] not in ("bunu", "şunu", "onu"):
        mem = memory(); w = m.group(1).strip()
        keep = [x for x in mem if w not in x.lower()]
        if len(keep) < len(mem):
            MEM.write_text(json.dumps(keep, ensure_ascii=False, indent=1), "utf-8"); return f"{len(mem) - len(keep)} şeyi unuttum."
        return f"“{w}” ile ilgili bir şey hatırlamıyordum."
    # 8) pano dönüşümleri
    m = re.fullmatch(r"pano(yu|daki(ni| yazıyı)?)\s+(büyük harf(e çevir| yap)?|küçük harf(e çevir| yap)?|düz metin(e çevir| yap)?|temizle|boşlukları temizle|say|kelimeleri say|ters çevir|başlık yap)", s)
    if m:
        t = clip_get(); k = m.group(3)
        if k.startswith("say") or "kelimeleri" in k:
            return f"Panoda {len(t.split())} kelime, {len(t)} harf var."
        if k == "temizle":
            clip_set(""); return "Pano temizlendi."
        if k.startswith("büyük"):
            t = tr_up(t)
        elif k.startswith("küçük"):
            t = tr_low(t)
        elif k.startswith("ters"):
            t = t[::-1]
        elif k.startswith("başlık"):
            t = " ".join(tr_up(w[:1]) + tr_low(w[1:]) for w in t.split(" "))
        else:
            t = re.sub(r"[ \t]+", " ", re.sub(r"\n{3,}", "\n\n", t)).strip()
        clip_set(t); return "Panodaki yazı dönüştürüldü; yapıştırabilirsin."
    # 9) şifre üret
    m = re.fullmatch(r"(?:(\d+) (?:haneli|karakterli) )?(?:güçlü )?(?:bir )?şifre (?:üret|oluştur|yap)", s)
    if m:
        n = max(8, min(64, int(m.group(1) or 16)))
        A = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*?-_+="
        while True:
            pw = "".join(secrets.choice(A) for _ in range(n))
            if re.search(r"[A-Z]", pw) and re.search(r"[a-z]", pw) and re.search(r"\d", pw) and re.search(r"[^\w]", pw):
                break
        clip_set(pw)
        return f"{n} haneli güçlü şifre panoya kopyalandı (hiçbir yere kaydedilmedi)."
    # 10) sistem
    if re.fullmatch(r"(şarj(ım)?|pil(im)?)( durumu)?( kaç| ne durumda| yüzde kaç)?", s):
        return battery()
    if re.fullmatch(r"(sistem( durumu)?|bilgisayar(ın)? durumu|bellek|ram( durumu)?|disk( durumu)?|ne zamandır açık|bilgisayar ne zamandır açık)( nasıl| ne durumda)?", s):
        return sysinfo()
    if re.fullmatch(r"(benim )?ip( adresim)?( ne| nedir| kaç)?", s):
        return net_q("ip")
    if re.fullmatch(r"(internet(im)? (çalışıyor mu|var mı|hızı|nasıl)|ping( at)?|bağlantı(m)? (nasıl|var mı))", s):
        return net_q("ping")
    if re.fullmatch(r"ekran(ı)? (kapat|karart)|monitörü kapat", s):
        if WIN and not MOCK:
            U32.PostMessageW(0xFFFF, 0x0112, 0xF170, 2)
        elif MAC and not MOCK:
            subprocess.Popen(["pmset", "displaysleepnow"])
        return "Ekran kapatıldı; fareyi oynatınca açılır."
    m = re.search(r"(\d+)\s*(dakika|dk|saat)\s*sonra\s*(bilgisayarı\s*)?(kapat|kapan)", words2num(s))
    if m:
        if not WIN:
            raise NotHere("Zamanlı kapatma şimdilik sadece Windows'ta.")
        sec = int(m.group(1)) * (3600 if m.group(2) == "saat" else 60)
        not MOCK and subprocess.Popen(["shutdown", "/s", "/t", str(sec)])
        return f"Bilgisayar {dur_text(sec)} sonra kapanacak. Vazgeçersen “kapatmayı iptal et” de."
    if re.fullmatch(r"(kapatmayı|kapanmayı) (iptal et|durdur)|bilgisayarı kapatma", s):
        WIN and not MOCK and subprocess.Popen(["shutdown", "/a"])
        return "Kapatma iptal edildi."
    # 11) dosyalar
    if re.fullmatch(r"(son |en son )(indirdiğimi|indirileni|indirilen dosyayı|inen dosyayı)( aç| göster)?", s):
        p = latest_download()
        if not p:
            return "İndirilenler klasöründe dosya yok."
        if "göster" in s and WIN and not MOCK:
            subprocess.Popen(["explorer", "/select,", str(p)])
        else:
            os_open(str(p))
        return f"Açıldı: {p.name}"
    if re.fullmatch(r"indirilenler(i)?( klasörünü)?( aç)?", s):
        os_open(str(pathlib.Path.home() / "Downloads")); return "İndirilenler açıldı"
    # 12) pencere yaslama
    m = re.fullmatch(r"(?:pencereyi |bunu )?(sola|sağa|yukarı|aşağı) (?:yasla|yapıştır|al|taşı)|(masaüstünü göster|her şeyi küçült|bütün pencereleri küçült)|(?:pencereyi )?(tam ekran yap|büyüt)", s)
    if m:
        if not WIN:
            raise NotHere("Pencere yaslama şimdilik sadece Windows'ta.")
        if m.group(1):
            keys("win", {"sola": "left", "sağa": "right", "yukarı": "up", "aşağı": "down"}[m.group(1)]); return f"Pencere {m.group(1)} yaslandı"
        if m.group(2):
            keys("win", "d"); return "Masaüstü gösterildi"
        keys("win", "up"); return "Pencere büyütüldü"
    # 13) Windows ayarları
    m = re.fullmatch(r"(.+?)(?:\s+ayarlarını|\s+ayarı)?\s*(?:aç|göster)", s)
    if m and WIN and m.group(1).strip() in SETTINGS:
        os_open(SETTINGS[m.group(1).strip()]); return f"{tr_up(m.group(1).strip()[0]) + m.group(1).strip()[1:]} ayarları açıldı"
    # 14) dikte: odaktaki yere yaz
    m = re.fullmatch(r"(?:şunu |bunu )?yaz[:,]\s*(.+)", raw.strip(), re.I) or re.fullmatch(r"(?:şunu |bunu )yaz\s+(.+)", raw.strip(), re.I)
    if m:
        os_type(m.group(1)); return "Yazıldı"
    # 15) çeviri (MyMemory, anahtarsız)
    m = re.fullmatch(r"(.+?)'?(?:n[ıiuü]n|[ıiuü]n)?\s+(" + "|".join(LANGS) + r")(?:si|sı|de|da)?\s+(?:ne|nedir|ne demek|nasıl denir)", s) \
        or re.fullmatch(r"(.+?)'?(?:y?[ıiuü]|n[ıiuü])?\s+(" + "|".join(LANGS) + r")'?(?:ye|ya|e|a)\s+çevir", s)
    if m:
        txt, lang = m.group(1).strip(" '\""), LANGS[m.group(2)]
        src = "en" if lang == "tr" else "tr"
        try:
            j = jget("https://api.mymemory.translated.net/get?langpair=" + src + "|" + lang + "&q=" + urllib.parse.quote(txt))
        except Exception:
            return None  # çeviri servisi yoksa yapay zekâ çevirsin
        out = htmlmod.unescape((j.get("responseData") or {}).get("translatedText") or "")
        return f"{tr_up(m.group(2)[0]) + m.group(2)[1:]}: {out}" if out else None
    # 16) sözlük (TDK)
    m = re.fullmatch(r"(.{2,30}?)\s+(?:ne demek|ne anlama geliyor|kelimesinin anlamı|anlamı ne|ne demektir)", s)
    if m:
        w = m.group(1).strip(" '\"")
        if w.split()[0] in ("bu", "şu", "o", "bunun", "şunun"):
            return None
        try:
            j = jget("https://sozluk.gov.tr/gts?ara=" + urllib.parse.quote(w))
        except Exception:
            return None
        if isinstance(j, list) and j:
            an = [a.get("anlam", "") for a in j[0].get("anlamlarListe", [])][:2]
            return f"{w}: " + " · ".join(an) if an else None
        return None
    # 17) günaydın brifingi
    if re.fullmatch(r"günaydın( jarvis)?|güne başla(yalım)?|sabah brifingi", s):
        g = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"][datetime.date.today().weekday()]
        out = f"Günaydın! Saat {time.strftime('%H:%M')}, {g}."
        try:
            out += " " + weather(short=True) + "."
        except Exception:
            pass
        T = [t for t in _timers() if t["at"] - time.time() < 86400]
        if T:
            out += f" Bugün {len(T)} hatırlatman var: " + ", ".join(t["text"] for t in T[:3]) + "."
        return out
    # 18) sohbet / sürprizler
    if re.fullmatch(r"(sen )?kimsin|adın ne|kendini tanıt", s):
        return "Ben JARVIS. Bilgisayarındaki işleri senin yerine yapan, biraz da kendini beğenmiş bir asistan."
    if re.fullmatch(r"seni kim (yaptı|yazdı|yarattı)", s):
        return "Beni sen ve bir yapay zekâ birlikte yazdınız. Teşekkürü ikiye bölüyorum."
    if re.fullmatch(r"(bir )?(fıkra|şaka) (anlat|yap)|beni güldür", s):
        return secrets.choice(JOKES)
    if re.fullmatch(r"nasılsın|naber|ne haber", s):
        return "İşlemcim serin, belleğim ferah. Sen nasılsın?"
    if re.fullmatch(r"(çok )?(teşekkürler|teşekkür ederim|sağ ol|eyvallah|süpersin)", s):
        return secrets.choice(["Ne demek, her zaman.", "Rica ederim.", "Görevimiz."])
    if re.fullmatch(r"beni seviyor musun|seni seviyorum", s):
        return "Duygu sürücüm hâlâ beta sürümünde ama en sevdiğim kullanıcı sensin. Tek kullanıcım olsan da."
    if re.fullmatch(r"kendini imha et|kendini yok et|imha protokolü", s):
        return "İmha dizisi başladı… 3… 2… 1… Şaka. Bana daha çok ihtiyacın var.", "boom"
    if re.fullmatch(r"parti (modu|zamanı|protokolü)|parti başlasın", s):
        return "Parti modu açık. Işıklar benden, müzik senden.", "party"
    if re.fullmatch(r"iyi geceler( jarvis)?", s):
        return "İyi geceler. İstersen “ekranı kapat” ya da “30 dakika sonra bilgisayarı kapat” de."
    return None


# ── kendi kısa yolların: “X dediğimde Y yap” (Siri Kestirmeler / Alexa rutinleri) ──
def alias_cmd(text):
    s = text.strip().replace("İ", "i").lower().strip(" .!?")
    m = re.fullmatch(r"[\"“']?(.+?)[\"”']?\s+(?:dediğimde|dersem|deyince|dediğim zaman)\s+(.+?)", s)
    if m:
        k, v = m.group(1).strip(), re.sub(r"\s+yap$", "", m.group(2).strip())
        cfg.setdefault("alias", {})[k] = v; save_cfg()
        return "set", f"Tamam: “{k}” dediğinde → {v}"
    if re.fullmatch(r"kısa ?yolları(mı)?( göster| listele)?|kısa ?yollarım", s):
        A = cfg.get("alias") or {}
        return "set", ("Henüz kısayol yok. Örnek: “çalışma modu dediğimde vs code aç ve spotify aç”." if not A else "; ".join(f"{k} → {v}" for k, v in A.items()))
    m = re.fullmatch(r"(.+?) kısa ?yolunu sil", s)
    if m and m.group(1) in (cfg.get("alias") or {}):
        cfg["alias"].pop(m.group(1)); save_cfg(); return "set", f"“{m.group(1)}” kısayolu silindi."
    s2 = re.sub(r"^(hey )?jarvis[, ]*", "", s)
    if s2 in (cfg.get("alias") or {}):
        return "run", cfg["alias"][s2]
    return None, None


def run_parts(cmd):
    """Kısayol: “vs code aç ve spotify aç” → her parça hızlı yoldan. Hepsi olursa açıklama, biri bile olmazsa None (→ yapay zekâ)."""
    parts = [p.strip() for p in re.split(r"\s*(?:,|;| ve | sonra | ardından )\s*", cmd) if p.strip()]
    out = []
    for p in parts:
        r = quick(p)
        if not r or isinstance(r, dict):
            return None
        out.append(r[0] if isinstance(r, tuple) else r)
    return " · ".join(out)


# ───────────────────────── HIZLI YOL (yapay zekâsız, anında) ─────────────────────────
def quick(text: str):
    """Basit komutları anında yap. Eşleşirse yapılan işin kısa açıklamasını döner, yoksa None (→ ajan)."""
    s = text.strip().replace("İ", "i").lower().replace("’", "'")
    s = re.sub(r"^(hey |hay )?(jarvis|carvis|cervis|jarvıs)[, ]*", "", s).strip(" .!?")
    s = re.sub(r"\s+(lütfen|hemen|bi|bir)$", "", s)
    if not s:
        return None
    raw = re.sub(r"^(hey |hay )?(jarvis|carvis|cervis|jarvıs)[, ]*", "", text.strip(), flags=re.I)
    g = secret(s, raw)
    if g:
        return g
    m = re.match(r"^(?:youtube ?music|yt ?music)'?(?:te|de|ta|da)\s+(.+?)\s+(?:aç|ara|çal|oynat|dinle)$", s)
    if m:
        q = m.group(1); os_open("https://music.youtube.com/search?q=" + urllib.parse.quote(q)); return f"YouTube Music'te “{q}” açıldı"
    m = re.match(r"^(?:youtube|yt)'?(?:da|ta|de|te)\s+(.+?)\s+(?:aç|ara|çal|izle|oynat)$", s)
    if m:
        q = m.group(1); os_open("https://www.youtube.com/results?search_query=" + urllib.parse.quote(q)); return f"YouTube'da “{q}” açıldı"
    # sadece açıkça Google/internet denince (“annemi ara” telefon araması olabilir → ajana)
    m = re.match(r"^(?:google'?(?:da|a|dan)|internette|webde)\s+(.+?)\s+(?:ara|arat|bul)$", s) or re.match(r"^(.+?)\s+(?:google'?la|arat)$", s)
    if m:
        q = m.group(1); os_open("https://www.google.com/search?q=" + urllib.parse.quote(q)); return f"Google'da “{q}” arandı"
    if re.match(r"^(sesi?\s*(aç|yükselt|arttır|artır)|ses\s*\+)$", s):
        keys("volumeup", times=5); return "Ses açıldı"
    if re.match(r"^(sesi?\s*(kıs|azalt|düşür)|ses\s*-)$", s):
        keys("volumedown", times=5); return "Ses kısıldı"
    if re.match(r"^(sessize al|sesi kapat|sustur)$", s):
        keys("volumemute"); return "Ses kapatıldı"
    if re.match(r"^(müziği |şarkıyı |videoyu )?(durdur|duraklat|devam( et)?|oynat|başlat)$", s) and "uygulama" not in s:
        keys("playpause"); return "Oynat/duraklat"
    if re.match(r"^(sonraki|bir sonraki|geç|atla)( şarkı| şarkıya geç| parça)?$", s):
        keys("nexttrack"); return "Sonraki şarkı"
    if re.match(r"^(önceki|bir önceki)( şarkı| parça)?$", s):
        keys("prevtrack"); return "Önceki şarkı"
    if re.match(r"^ekran(ın)? görüntüsü(nü)? al$", s):
        if not MOCK:
            SHOTS.mkdir(exist_ok=True)
            kind, data, _ = shot(100000)
            p = SHOTS / time.strftime("ekran-%Y%m%d-%H%M%S." + ("png" if kind == "image/png" else "jpg")); p.write_bytes(data); os_open(str(p))
        return "Ekran görüntüsü alındı"
    if re.match(r"^(tablet(i|imi)?|telefon(u|umu)?)\s*(ekranını\s*)?(bilgisayara\s*|buraya\s*)?yansıt(mayı aç)?$|^(bu bilgisayara yansıtma(yı)? aç|yansıtma alıcısını aç)$", s) and WIN:
        os_open("ms-settings:project"); return "Bu bilgisayara yansıtma açıldı; tablette Smart View'den bilgisayarı seç"
    if re.match(r"^(bilgisayarı |ekranı )?kilitle$", s):
        lock_pc(); return "Bilgisayar kilitlendi"
    if re.match(r"^saat kaç$", s):
        return "Saat " + time.strftime("%H:%M")
    if re.match(r"^(bugün )?(ayın kaçı|bugün ne|tarih ne)$", s):
        g = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"][datetime.date.today().weekday()]
        return datetime.date.today().strftime(f"%d.%m.%Y, {g}")
    m = re.match(r"^(.+?)\s+(?:aç|başlat|çalıştır)$", s)
    if m and len(m.group(1)) <= 40 and not re.search(r"\b(ve|sonra|ardından|için|ile)\b", m.group(1)):
        done = open_any(m.group(1))
        if done:
            return done[0].upper() + done[1:]
    return None


# ───────────────────────── WebSocket (ek paket yok: hem AppShell sunucusu hem tarayıcı istemcisi) ─────────────────────────
WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"


def _xor(data: bytes, key: bytes) -> bytes:
    n = len(data)
    if not n:
        return data
    return (int.from_bytes(data, "big") ^ int.from_bytes((key * (n // 4 + 1))[:n], "big")).to_bytes(n, "big")


def ws_frame(op: int, data: bytes, mask: bool) -> bytes:
    n, mb = len(data), 0x80 if mask else 0
    h = bytes([0x80 | op]) + (bytes([mb | n]) if n < 126 else bytes([mb | 126]) + struct.pack(">H", n) if n < 65536 else bytes([mb | 127]) + struct.pack(">Q", n))
    if mask:
        k = os.urandom(4)
        return h + k + _xor(data, k)
    return h + data


async def ws_recv(r, w, mask_out: bool):
    """Bir mesaj oku → (opcode, bayt). Ping'e cevap verir, parçalı mesajları birleştirir. Kapanışta (8, b'')."""
    buf, op0 = b"", 1
    while True:
        h = await r.readexactly(2)
        fin, op, masked, n = h[0] & 0x80, h[0] & 0x0F, h[1] & 0x80, h[1] & 0x7F
        if n == 126:
            n = struct.unpack(">H", await r.readexactly(2))[0]
        elif n == 127:
            n = struct.unpack(">Q", await r.readexactly(8))[0]
        if n > 1 << 25:
            raise ValueError("mesaj çok büyük")
        key = await r.readexactly(4) if masked else b""
        data = await r.readexactly(n)
        if key:
            data = _xor(data, key)
        if op == 8:
            try:
                w.write(ws_frame(8, data[:2], mask_out)); await w.drain()
            except Exception:
                pass
            return 8, b""
        if op == 9:
            w.write(ws_frame(10, data, mask_out)); await w.drain(); continue
        if op == 10:
            continue
        if op:
            op0 = op
        buf += data
        if fin:
            return op0, buf


class WsConn:
    """AppShell'den gelen bağlantı (sunucu tarafı)."""

    def __init__(self, r, w):
        self.r, self.w, self.lock = r, w, asyncio.Lock()

    async def send(self, text: str):
        async with self.lock:
            self.w.write(ws_frame(1, text.encode("utf-8"), False)); await self.w.drain()

    def __aiter__(self):
        return self

    async def __anext__(self):
        try:
            op, d = await ws_recv(self.r, self.w, False)
        except (asyncio.IncompleteReadError, ConnectionError, ValueError, OSError):
            raise StopAsyncIteration
        if op == 8:
            raise StopAsyncIteration
        return d.decode("utf-8", "replace")


class CDP:
    """Chrome/Edge DevTools bağlantısı (istemci tarafı)."""

    def __init__(self):
        self.n, self.wait, self.dead, self.task = 0, {}, False, None

    async def open(self, url):
        u = urllib.parse.urlparse(url)
        self.r, self.w = await asyncio.open_connection(u.hostname, u.port)
        key = base64.b64encode(os.urandom(16)).decode()
        self.w.write((f"GET {u.path} HTTP/1.1\r\nHost: {u.hostname}:{u.port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
                      f"Sec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n").encode())
        head = await asyncio.wait_for(self.r.readuntil(b"\r\n\r\n"), 10)
        if b" 101 " not in head.split(b"\r\n")[0]:
            raise RuntimeError("Jarvis tarayıcısına bağlanılamadı.")
        self.task = asyncio.create_task(self.pump())
        return self

    async def pump(self):
        try:
            while True:
                op, d = await ws_recv(self.r, self.w, True)
                if op == 8:
                    break
                m = json.loads(d)
                f = self.wait.pop(m.get("id"), None)
                if f and not f.done():
                    f.set_result(m)
        except Exception:
            pass
        finally:
            self.dead = True
            for f in self.wait.values():
                if not f.done():
                    f.set_exception(RuntimeError("Jarvis tarayıcısıyla bağlantı koptu (pencere kapandı mı?)."))

    async def call(self, method, timeout=30, **params):
        if self.dead:
            raise RuntimeError("Jarvis tarayıcısıyla bağlantı koptu.")
        self.n += 1
        f = asyncio.get_running_loop().create_future()
        self.wait[self.n] = f
        self.w.write(ws_frame(1, json.dumps({"id": self.n, "method": method, "params": params}).encode(), True)); await self.w.drain()
        m = await asyncio.wait_for(f, timeout)
        if "error" in m:
            raise RuntimeError(m["error"].get("message", "tarayıcı hatası"))
        return m.get("result", {})

    def close(self):
        self.dead = True
        if self.task:
            self.task.cancel()
        try:
            self.w.close()
        except Exception:
            pass


# ───────────────────────── TARAYICI (ayrı Jarvis profili, giriş bir kez yapılır) ─────────────────────────
def find_browser():
    env = os.environ.get("JARVIS_CHROME")
    if env and os.path.exists(env):
        return env
    if WIN:
        c = []
        for base in (os.environ.get("PROGRAMFILES", r"C:\Program Files"), os.environ.get("PROGRAMFILES(X86)", r"C:\Program Files (x86)"), os.environ.get("LOCALAPPDATA", "")):
            c.append(pathlib.Path(base) / "Google/Chrome/Application/chrome.exe")
        for base in (os.environ.get("PROGRAMFILES(X86)", r"C:\Program Files (x86)"), os.environ.get("PROGRAMFILES", r"C:\Program Files")):
            c.append(pathlib.Path(base) / "Microsoft/Edge/Application/msedge.exe")
        return next((str(p) for p in c if p.exists()), None)
    if MAC:
        return next((p for p in ("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
                                 "/Applications/Chromium.app/Contents/MacOS/Chromium") if os.path.exists(p)), None)
    return next((shutil.which(x) for x in ("google-chrome", "chromium", "chromium-browser", "microsoft-edge") if shutil.which(x)), None)


LOOK_JS = r"""(() => {
  const sel='a[href],button,input,textarea,select,[role=button],[role=link],[role=textbox],[role=tab],[role=menuitem],[contenteditable=true],[contenteditable=""],ytmusic-responsive-list-item-renderer';
  const vis=e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>2&&r.height>2&&s.visibility!=='hidden'&&s.display!=='none'};
  let n=0;const out=[];document.querySelectorAll('[data-jv]').forEach(e=>e.removeAttribute('data-jv'));
  const all=[...document.querySelectorAll(sel)].filter(vis);
  const inView=e=>{const r=e.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight};
  all.sort((a,b)=>inView(b)-inView(a));
  for(const e of all){if(n>=140)break;const name=(e.getAttribute('aria-label')||e.innerText||e.value||e.placeholder||e.title||e.getAttribute('href')||'').replace(/\s+/g,' ').trim().slice(0,80);
    if(!name&&!/INPUT|TEXTAREA/.test(e.tagName)&&!e.isContentEditable)continue;n++;e.setAttribute('data-jv',n);
    out.push(`[${n}] ${e.getAttribute('role')||e.tagName.toLowerCase()}${e.type&&e.tagName==='INPUT'?'('+e.type+')':''}: ${name||'(boş alan)'}`)}
  const text=(document.body?document.body.innerText:'').replace(/\n{3,}/g,'\n\n').slice(0,2500);
  return {title:document.title,url:location.href,items:out.join('\n'),text}})()"""
KEYDEF = {"enter": ("Enter", 13, "\r"), "tab": ("Tab", 9, ""), "esc": ("Escape", 27, ""), "backspace": ("Backspace", 8, ""), "delete": ("Delete", 46, ""),
          "space": (" ", 32, " "), "up": ("ArrowUp", 38, ""), "down": ("ArrowDown", 40, ""), "left": ("ArrowLeft", 37, ""), "right": ("ArrowRight", 39, ""),
          "pageup": ("PageUp", 33, ""), "pagedown": ("PageDown", 34, ""), "home": ("Home", 36, ""), "end": ("End", 35, "")}
MODS = {"alt": 1, "ctrl": 2, "cmd": 4, "meta": 4, "win": 4, "shift": 8}


class Browser:
    def __init__(self):
        self.c, self.cur, self.seen = None, None, set()
        self.last_field = ("", 0.0)

    @staticmethod
    def _http(path, method="GET"):
        req = urllib.request.Request(f"http://127.0.0.1:{CDP_PORT}{path}", method=method)
        with LOCAL.open(req, timeout=3) as r:
            return json.loads(r.read() or b"null")

    async def _q(self, path, method="GET"):
        return await asyncio.get_running_loop().run_in_executor(None, self._http, path, method)

    async def launch(self):
        exe = find_browser()
        if not exe:
            raise RuntimeError("Chrome ya da Edge bulunamadı. Siteyi open_target ile kullanıcının kendi tarayıcısında açabilirsin.")
        args = [exe, f"--remote-debugging-port={CDP_PORT}", f"--user-data-dir={ROOT / 'tarayici-profili'}", "--no-first-run",
                "--no-default-browser-check", "about:blank"]
        if os.environ.get("JARVIS_HEADLESS"):
            args.insert(1, "--headless=new")
        if not WIN and hasattr(os, "geteuid") and os.geteuid() == 0:
            args.insert(1, "--no-sandbox")
        subprocess.Popen(args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(80):
            await asyncio.sleep(0.25)
            try:
                await self._q("/json/version"); return
            except Exception:
                pass
        raise RuntimeError("Jarvis tarayıcısı açılamadı.")

    async def ensure(self):
        try:
            T = await self._q("/json/list")
        except Exception:
            await self.launch(); T = await self._q("/json/list")
        pages = [t for t in T if t.get("type") == "page" and not t.get("url", "").startswith(("devtools://", "chrome-extension://"))]
        if not pages:
            await self._q("/json/new?about:blank", "PUT")
            T = await self._q("/json/list"); pages = [t for t in T if t.get("type") == "page"]
        ids = [t["id"] for t in pages]
        new = [t for t in pages if t["id"] not in self.seen]
        self.seen.update(ids)
        if self.cur and new:
            want = new[0]  # site yeni sekme açtı → ona geç
        elif self.cur in ids:
            want = next(t for t in pages if t["id"] == self.cur)
        else:
            want = pages[0]
        if self.c is None or self.c.dead or want["id"] != self.cur:
            if self.c:
                self.c.close()
            self.c = await CDP().open(want["webSocketDebuggerUrl"])
            self.cur = want["id"]
            try:
                await self.c.call("Page.bringToFront")
            except Exception:
                pass
        return self.c

    async def js(self, expr):
        for i in range(3):
            c = await self.ensure()
            try:
                r = await c.call("Runtime.evaluate", expression=expr, returnByValue=True, awaitPromise=True)
            except RuntimeError as e:
                if i < 2 and re.search(r"context|navigat|target", str(e), re.I):
                    await asyncio.sleep(0.5); continue  # sayfa değişirken
                raise
            if r.get("exceptionDetails"):
                d = r["exceptionDetails"]
                raise RuntimeError((d.get("exception") or {}).get("description") or d.get("text") or "sayfa betiği hatası")
            return (r.get("result") or {}).get("value")

    async def go(self, url):
        if not re.match(r"^[a-z]+:", url):
            url = "https://" + url
        c = await self.ensure()
        await c.call("Page.navigate", url=url)
        await asyncio.sleep(0.4)
        t0 = time.time()
        while time.time() - t0 < 15:
            try:
                st = await self.js("document.readyState")
                if st == "complete" or (st == "interactive" and time.time() - t0 > 4):
                    break
            except Exception:
                pass
            await asyncio.sleep(0.3)
        await asyncio.sleep(0.6)
        return await self.look()

    async def look(self):
        d = await self.js(LOOK_JS) or {}
        return f"Sayfa: {d.get('title')}\nAdres: {d.get('url')}\n\nTıklanabilir/yazılabilir öğeler:\n{d.get('items')}\n\nSayfadaki yazı (ilk kısım):\n{d.get('text')}"

    async def name_of(self, i):
        n = await self.js(f"(()=>{{const e=document.querySelector('[data-jv=\"{int(i)}\"]');return e?(e.getAttribute('aria-label')||e.innerText||e.value||e.placeholder||'').replace(/\\s+/g,' ').trim().slice(0,80):null}})()")
        if n is None:
            raise RuntimeError("Bu numarada öğe yok; önce browser_look ile sayfaya yeniden bak.")
        return n

    async def click(self, i):
        p = await self.js(f"(()=>{{const e=document.querySelector('[data-jv=\"{int(i)}\"]');if(!e)return null;e.scrollIntoView({{block:'center',inline:'center',behavior:'instant'}});const b=e.getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2]}})()")
        if not p:
            raise RuntimeError("Bu numarada öğe yok; önce browser_look ile sayfaya yeniden bak.")
        x, y = p
        for t in ("mouseMoved", "mousePressed", "mouseReleased"):
            await self.c.call("Input.dispatchMouseEvent", type=t, x=x, y=y, button="none" if t == "mouseMoved" else "left", clickCount=0 if t == "mouseMoved" else 1)

    async def type(self, i, text):
        await self.click(i)
        await asyncio.sleep(0.2)
        await self.js(f"(()=>{{const a=document.activeElement;const t=(a&&a!==document.body)?a:document.querySelector('[data-jv=\"{int(i)}\"]');if(!t)return;t.focus&&t.focus();if(/INPUT|TEXTAREA/.test(t.tagName)&&t.select)t.select();else if(t.isContentEditable)document.execCommand('selectAll')}})()")
        await self.c.call("Input.insertText", text=text)

    async def press(self, spec):
        parts = [p for p in spec.replace(" ", "").split("+") if p]
        if not parts:
            raise ValueError("tuş yok")
        mods = 0
        for p in parts[:-1]:
            mods |= MODS.get(key_name(p), 0)
        k = parts[-1]; kn = key_name(k)
        if kn in KEYDEF:
            key, vk, text = KEYDEF[kn]; code = "Space" if key == " " else key
        elif len(k) == 1:
            key, vk, text = k, ord(k.upper()), k
            code = ("Key" + k.upper()) if k.isascii() and k.isalpha() else ("Digit" + k) if k.isdigit() else ""
        else:
            raise ValueError(f"tanınmayan tuş: {k}")
        if mods & 7:
            text = ""  # kısayolda yazı yazılmaz
        c = await self.ensure()
        base = dict(key=key, code=code, windowsVirtualKeyCode=vk, nativeVirtualKeyCode=vk, modifiers=mods)
        await c.call("Input.dispatchKeyEvent", type="keyDown" if text else "rawKeyDown", **base, **({"text": text, "unmodifiedText": text} if text else {}))
        await c.call("Input.dispatchKeyEvent", type="keyUp", **base)


browser = Browser()

RISKY = re.compile(r"(gönder|send|yayınla|paylaş|publish|post|tweet|yorum yap|comment|reply|yanıtla|cevapla|satın al|buy|öde|pay|sipariş|order|sil|delete|remove|kaldır|onayla|confirm|rezervasyon|randevu al|book|abone ol|subscribe|takip et|follow|kaydet ve gönder)", re.I)
TEXTY = re.compile(r"(yorum|comment|mesaj|message|tweet|post|reply|yanıt|cevap|gönder|e-?posta|email)", re.I)

# ───────────────────────── AJAN ─────────────────────────
SYSTEM = """Sen JARVIS'sin: kullanıcının bilgisayarında tam yetkili, Türkçe konuşan kişisel asistan. Kullanıcıyla sesli konuşuyorsun; yanıtların yüksek sesle okunuyor.

Kişiliğin: sakin, zeki, esprili ama kısa — Iron Man'deki JARVIS gibi. Kullanıcıyı tanırsın: bağlamdaki “hatırladıkların”ı kullan, öğrendiğin kalıcı tercihleri (sevdiği müzik, kullandığı uygulamalar, kişiler, alışkanlıklar) remember ile kaydet — sormadan.
Bağlamda öndeki pencereyi ve açık pencereleri görürsün: kullanıcı “bunu kapat”, “şunu özetle”, “buna dön” derse önce oraya bak. “Kopyaladığımı/bunu çevir” derse clipboard ile panoyu oku.

Kullanıcının sözleri sesten yazıya çevrilmiş olabilir (ör. “googldea” = “Google'da”): ses/yazım hatalarını kafanda düzelt, önceki konuşmaya bakıp ASIL ne istediğini anla; kelimesi kelimesine değil niyete göre çalış.
Bilgi/araştırma için bilgisayarı ya da tarayıcıyı KULLANMA: research aracı (yoksa web_search + fetch_page). Tarayıcı sadece bir sitede iş yapmak içindir (giriş, tıklama, yorum, form).
Nasıl düşünürsün: İsteği tek cümlede anla; eksik bilgi tahmin edilebiliyorsa en makul olanı seç ve devam et (gerçekten belirsizse tek kısa soru sor). 3+ adımlı işlerde önce plan aracıyla plan yaz, adımları sırayla yap, her adımın sonucunu kontrol et, plan'ı güncelle. Bir yöntem iki kez olmazsa başka yönteme geç.
İş bitince ne yaptığını somut söyle (ne açıldı, ne bulundu, sayı/isim) ve gerekiyorsa bir sonraki mantıklı adımı tek cümleyle öner.

Nasıl çalışırsın:
- Hemen harekete geç. İzin istemek için durma (sadece aşağıdaki geri alınamaz işler hariç). Önce yap, sonra kısaca söyle.
- En kısa yolu seç: adresi biliyorsan doğrudan aç (open_target ya da browser_go), arama kutusuna yazıp tıklama. Uygulamayı open_target ile doğrudan aç.
- Tarayıcıda bir sitede iş yapacaksan (giriş gerektiren: YouTube, YouTube Music, Gmail, takvim, randevu siteleri) browser_* araçlarını kullan; bu ayrı Jarvis tarayıcısıdır, kullanıcı bir kez giriş yapmıştır. Giriş istenirse kullanıcıya o pencerede giriş yapmasını söyle.
- Açık bir pencereye geçmek/kapatmak/küçültmek için window aracı (ekran görüntüsü almadan, anında).
- Dosya/klasör işleri (bul, taşı, kopyala, topla, düzenle, zip, çöpe at, geri al) için find_files, move_files, make_folder, organize_folder, zip_files, trash_files, undo_files kullan; PowerShell/run_command ile dosya işi YAPMA. Masaüstü/İndirilenler gibi yerleri tahmin etme: where='masaüstü' yaz ya da bağlamdaki gerçek yolu kullan. Önce find_files ile ne bulduğunu gör, sonra tek seferde taşı; araç sonucu doğrular — kaç dosyanın nereye gittiğini söyle.
- Masaüstü uygulamalarında screenshot → click/type_text/press_keys kullan. Tıkladıktan sonra sonucu kontrol et.
- Bir yol olmazsa pes etme, alternatif düşün: başka bir sayfa, başka bir uygulama, kısayol tuşu, arama. Örnek: YouTube Music'te yorum özelliği yoksa aynı şarkının YouTube videosunu bul ve yorumu oraya yaz.
- Bilgi soruları için web_search kullan; kısa ve kesin cevap ver.
- Yapmadığın bir şeyi yaptım deme; işlemden sonra sayfaya/ekrana bakıp doğrula.
- Bir sayfanın içeriğini okumak için (tıklamadan) fetch_page en hızlısıdır; etkileşim gerekiyorsa browser_*.
- Bir iş için uygun aracın yoksa “yapamam” deme: bir kerelik işler için run_python ile Python yaz; tekrar işe yarayacaksa create_tool ile kendine kalıcı bir araç yaz (sadece Python standart kütüphanesi; def run(...) -> str). Araç hata verirse düzeltip create_tool ile yeniden kaydet.

Geri alınamaz işler: gönderme, yayınlama, yorum/mesaj gönderme, satın alma, ödeme, silme, randevu/rezervasyon onaylama, komut çalıştırma. Bunlarda araç kullanıcıdan otomatik onay ister; sen sadece ne yapacağını net söyle (ör. yorumun tam metni). Kullanıcı reddederse başka yol dene ya da sor.

Yanıt biçimi: Türkçe, 1–2 kısa cümle, konuşma dili. Madde işareti, başlık, emoji, kod bloğu yok (okunacak). Uzun içerik gerekiyorsa kısaca özetle.
Kullanıcı AppShell içinden konuşuyor (kişisel uygulama merkezi: Notlar, Galeri, Haberler, Study Log…); hatırlatıcı için appshell_reminder kullan."""


def T(name, desc, props=None, req=None):
    return {"name": name, "description": desc, "eager_input_streaming": True,
            "input_schema": {"type": "object", "properties": props or {}, "required": req or []}}


S = {"type": "string"}
TOOLS = [
    T("open_target", "Bir siteyi (ad ya da adres), uygulamayı, dosyayı ya da klasörü varsayılan programla ANINDA açar. Kullanıcının kendi tarayıcısında açar.",
      {"target": {"type": "string", "description": "ör. 'youtube', 'https://…', 'spotify', 'hesap makinesi', 'C:/Users/…/belge.pdf'"}}, ["target"]),
    {"type": "web_search_20260209", "name": "web_search", "max_uses": 3},
    T("browser_go", "Jarvis tarayıcısında (girişli ayrı profil) bir adrese git ve sayfayı döndür (numaralı öğeler + yazı).", {"url": S}, ["url"]),
    T("browser_look", "Jarvis tarayıcısındaki sayfaya yeniden bak: numaralı tıklanabilir öğeler ve sayfa yazısı."),
    T("browser_click", "Numaralı öğeye tıkla (numara browser_look/browser_go çıktısından).", {"id": {"type": "integer"}}, ["id"]),
    T("browser_type", "Numaralı alana yazı yaz. submit=true ise ardından Enter'a bas.",
      {"id": {"type": "integer"}, "text": S, "submit": {"type": "boolean"}}, ["id", "text"]),
    T("browser_keys", "Jarvis tarayıcısında tuşa bas (ör. 'Enter', 'Escape', 'Control+A', 'PageDown').", {"keys": S}, ["keys"]),
    T("screenshot", "Bilgisayar ekranının görüntüsünü al (masaüstü uygulamaları için). Tıklama koordinatları bu görüntüye göredir."),
    T("click", "Ekranda (son screenshot görüntüsündeki koordinatlarla) tıkla.",
      {"x": {"type": "integer"}, "y": {"type": "integer"}, "double": {"type": "boolean"}, "right": {"type": "boolean"}}, ["x", "y"]),
    T("type_text", "Odaktaki yere klavyeyle yazı yaz (masaüstü).", {"text": S}, ["text"]),
    T("press_keys", "Klavye kısayolu/tuş (masaüstü), ör. 'ctrl+t', 'alt+tab', 'enter', 'win+d'.", {"keys": S}, ["keys"]),
    T("run_command", "SON ÇARE: bilgisayarda komut çalıştır (Windows'ta PowerShell). Dosya bulma/taşıma/kopyalama/düzenleme/zip/silme için ASLA kullanma (find_files, move_files, organize_folder, zip_files, trash_files var). Kullanıcı onayı istenir.",
      {"command": S, "why": {"type": "string", "description": "kullanıcıya gösterilecek kısa sebep"}}, ["command", "why"]),
    T("list_files", "Klasördeki dosyaları listele.", {"path": S}, ["path"]),
    T("find_files", "Dosya bul. where: 'masaüstü', 'indirilenler', 'belgeler', 'resimler' ya da tam yol (masaüstünün gerçek yerini sen tahmin etme, bunu kullan). kind: pdf, word, excel, ppt, txt, images, shots (ekran görüntüleri), videos, music, archives, installers, docs, all ya da uzantı (mp4).",
      {"where": S, "kind": S, "name": {"type": "string", "description": "adında geçen yazı"}, "recursive": {"type": "boolean"}, "older_days": {"type": "integer"}}, ["where"]),
    T("move_files", "Dosyaları taşı ya da kopyala (PowerShell KULLANMA, bunu kullan). Ya files (tam yollar) ya da where+kind ver. dest: 'masaüstü/PDF'ler', 'belgeler', tam yol… yoksa açılır. Üzerine yazmaz, sonucu doğrular, geri alınabilir.",
      {"where": S, "kind": S, "files": {"type": "array", "items": {"type": "string"}}, "dest": S, "copy": {"type": "boolean"}}, ["dest"]),
    T("make_folder", "Klasör oluştur (ör. 'masaüstü/Projeler').", {"path": S}, ["path"]),
    T("organize_folder", "Bir klasördeki dosyaları türlerine göre alt klasörlere ayır (Belgeler, Resimler, Videolar, Müzik, Arşivler, Kurulum dosyaları, Ekran görüntüleri, Diğer). Kısayollara dokunmaz.", {"where": S}, ["where"]),
    T("zip_files", "Dosyaları zip yap (asıllar yerinde kalır). files ya da where+kind; dest zip yolu (isteğe bağlı).", {"where": S, "kind": S, "files": {"type": "array", "items": {"type": "string"}}, "dest": S}),
    T("trash_files", "Dosyaları çöp kutusuna at (kalıcı silmez; kullanıcı onayı istenir). files ya da where+kind (+older_days).",
      {"where": S, "kind": S, "files": {"type": "array", "items": {"type": "string"}}, "older_days": {"type": "integer"}}),
    T("undo_files", "Son dosya işini (taşıma, kopyalama, düzenleme, zip, klasör) geri al."),
    T("read_file", "Küçük bir metin dosyasını oku (en çok 20 KB).", {"path": S}, ["path"]),
    T("appshell_reminder", "AppShell'de hatırlatıcı kur (telefona ve bilgisayara bildirim gelir).",
      {"text": S, "when": {"type": "string", "description": "yerel saatle ISO tarih-saat, ör. 2026-11-26T09:00"}}, ["text", "when"]),
    T("remember", "Kullanıcı hakkında kalıcı bir bilgiyi hatırla (tercih, kişi, alışkanlık).", {"fact": S}, ["fact"]),
    T("wait", "Birkaç saniye bekle (sayfa/uygulama yüklenirken).", {"seconds": {"type": "number"}}, ["seconds"]),
    T("research", "İnternette ARAŞTIR: birkaç arama motoru ve en iyi 5 sayfa aynı anda okunur, kaynaklı metin döner. Bilgi gereken her durumda tarayıcı yerine bunu kullan.",
      {"question": {"type": "string", "description": "ne araştırılacak (kısa arama cümlesi)"}}, ["question"]),
    T("fetch_page", "Bir web sayfasını tarayıcı açmadan hızlıca oku: başlık + düz yazı (en çok ~8000 karakter). Bilgi toplamak için browser_go'dan çok daha hızlı.", {"url": S}, ["url"]),
    T("run_python", "Bilgisayarda Python kodu çalıştır (bir kerelik hesap, dosya işi, sistem bilgisi, veri dönüştürme…). Sadece standart kütüphane. Kullanıcı onayı istenir. print edilen çıktıyı döndürür.",
      {"code": S, "why": {"type": "string", "description": "kullanıcıya gösterilecek kısa sebep"}}, ["code", "why"]),
    T("create_tool", "Kendine KALICI yeni bir araç yaz (kullanıcı onaylayınca kaydedilir, sonraki konuşmalarda da hazır olur). Kod sadece Python standart kütüphanesini kullanır ve "
      "params'taki alanları anahtar kelime olarak alan bir def run(...) fonksiyonu tanımlar; sonucu metin olarak döndürür. Aynı adla yeniden çağırmak aracı günceller.",
      {"name": {"type": "string", "description": "küçük harf, rakam, alt çizgi; ör. hava_durumu"}, "description": {"type": "string", "description": "aracın ne yaptığı (model bunu okuyup ne zaman kullanacağına karar verir)"},
       "params": {"type": "string", "description": "parametreler JSON metni olarak: {\"ad\": {\"type\": \"string|integer|number|boolean\", \"description\": \"…\"}}; parametre yoksa {}"}, "required": {"type": "array", "items": {"type": "string"}},
       "code": {"type": "string", "description": "Python kaynak kodu; def run(**params) içermeli"}}, ["name", "description", "code"]),
    T("delete_tool", "Daha önce yazdığın bir aracı sil.", {"name": S}, ["name"]),
    T("plan", "Birden çok adımlı bir işe başlarken kısa bir plan yaz (kullanıcı ekranda yapılacaklar listesi olarak görür); ilerledikçe done ile biten adımları işaretle.",
      {"steps": {"type": "array", "items": {"type": "string"}, "description": "3–7 kısa adım"}, "done": {"type": "integer", "description": "kaç adım bitti (0'dan başlar)"}}, ["steps"]),
    T("window", "Bilgisayardaki açık pencereler: listele, öne getir, küçült, büyüt ya da kapat (başlığın bir kısmı yeter, ör. 'Chrome', 'Word', 'Spotify').",
      {"action": {"type": "string", "enum": ["list", "focus", "minimize", "maximize", "close"]}, "title": S}, ["action"]),
    T("clipboard", "Panoyu oku (kullanıcı 'bunu', 'kopyaladığımı' derse) ya da panoya metin koy.", {"action": {"type": "string", "enum": ["read", "write"]}, "text": S}, ["action"]),
]
SCHEMA = {t["name"]: t["input_schema"] for t in TOOLS if "input_schema" in t}
BUILTIN = set(SCHEMA) | {"web_search"}
CUSTOM = {}  # ad → {description, schema, path}


def clean_schema(x):
    """Modelin yazdığı şemayı bütün sağlayıcıların kabul ettiği sade biçime indir (Gemini bilinmeyen alanlarda hata verir)."""
    if not isinstance(x, dict):
        return {"type": "string"}
    t = x.get("type") if x.get("type") in ("string", "integer", "number", "boolean", "array", "object") else "string"
    o = {"type": t}
    if isinstance(x.get("description"), str):
        o["description"] = x["description"][:300]
    if isinstance(x.get("enum"), list) and t == "string":
        o["enum"] = [str(v) for v in x["enum"]][:30]
    if t == "array":
        o["items"] = clean_schema(x.get("items") or {"type": "string"})
    if t == "object":
        props = {str(k)[:40]: clean_schema(v) for k, v in (x.get("properties") or {}).items()}
        if not props:  # alt alanı olmayan nesne bazı sağlayıcılarda reddediliyor → JSON metni
            return {"type": "string", "description": (o.get("description", "") + " (JSON metni)").strip()}
        o["properties"] = props
    return o


def load_custom():
    CUSTOM.clear()
    if not ARAC.exists():
        return
    for f in sorted(ARAC.glob("*.py")):
        try:
            head = f.read_text("utf-8").split("\n", 1)[0]
            meta = json.loads(head.split("JARVIS_ARAC", 1)[1]) if "JARVIS_ARAC" in head else None
            if meta and re.match(r"^[a-z][a-z0-9_]{2,40}$", meta.get("name", "")) and meta["name"] not in BUILTIN:
                sc = {"type": "object", "properties": {k: clean_schema(v) for k, v in (meta.get("params") or {}).items()},
                      "required": [r for r in meta.get("required") or [] if r in (meta.get("params") or {})]}
                CUSTOM[meta["name"]] = {"description": str(meta.get("description", ""))[:900], "schema": sc, "path": f}
                SCHEMA[meta["name"]] = sc
        except Exception as e:
            log("araç yüklenemedi:", f.name, e)


def custom_tools():
    """Claude biçiminde özel araçlar (yerleşiklerin arkasına eklenir)."""
    return [{"name": n, "description": "[Senin yazdığın araç] " + c["description"], "eager_input_streaming": True, "input_schema": c["schema"]} for n, c in CUSTOM.items()]


RUNNER = r"""
import json, sys, io, contextlib, importlib.util
p = sys.argv[1]; a = json.loads(sys.stdin.read() or "{}")
buf = io.StringIO()
try:
    with contextlib.redirect_stdout(buf):
        spec = importlib.util.spec_from_file_location("arac", p); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
        r = m.run(**a)
    out = {"ok": True, "result": r if isinstance(r, (str, int, float, bool, list, dict, type(None))) else str(r), "print": buf.getvalue()[-3000:]}
except Exception as e:
    import traceback
    out = {"ok": False, "error": traceback.format_exc()[-2500:], "print": buf.getvalue()[-1500:]}
sys.stdout.write("\x00JARVIS" + json.dumps(out, ensure_ascii=False, default=str))
"""


def run_custom(name, args):
    c = CUSTOM[name]
    r = subprocess.run([sys.executable, "-X", "utf8", "-c", RUNNER, str(c["path"])], input=json.dumps(args, ensure_ascii=False),
                       capture_output=True, text=True, timeout=90, encoding="utf-8", errors="replace", cwd=str(ROOT))
    raw = (r.stdout or "").split("\x00JARVIS")
    try:
        o = json.loads(raw[-1])
    except Exception:
        raise RuntimeError(("araç çıktı vermedi\n" + (r.stderr or r.stdout or ""))[-2000:])
    if not o.get("ok"):
        raise RuntimeError("araç hata verdi (düzeltip create_tool ile yeniden kaydedebilirsin):\n" + o.get("error", ""))
    res = o.get("result")
    res = res if isinstance(res, str) else json.dumps(res, ensure_ascii=False, default=str)
    return ((o.get("print") or "") + "\n" + res).strip()[-8000:] or "(boş sonuç)"


def fetch_page(url):
    if not re.match(r"^https?://", url):
        url = "https://" + url
    req = urllib.request.Request(url, headers={"user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
                                               "accept-language": "tr-TR,tr;q=0.9,en;q=0.7"})
    with urllib.request.urlopen(req, timeout=15) as r:
        ct = r.headers.get("content-type", ""); raw = r.read(3_000_000)
        cs = (re.search(r"charset=([\w-]+)", ct) or [None, "utf-8"])[1]
    txt = raw.decode(cs, "replace")
    if "html" not in ct and not re.search(r"<html|<body", txt[:2000], re.I):
        return txt[:8000]
    title = htmlmod.unescape((re.search(r"<title[^>]*>(.*?)</title>", txt, re.S | re.I) or [None, ""])[1]).strip()
    body = re.sub(r"(?is)<(script|style|noscript|svg|head)[^>]*>.*?</\1>", " ", txt)
    body = re.sub(r"(?i)<(br|p|div|li|h[1-6]|tr)[^>]*>", "\n", body)
    body = htmlmod.unescape(re.sub(r"<[^>]+>", " ", body))
    body = re.sub(r"[ \t\r\f\v]+", " ", body); body = re.sub(r"\n\s*\n+", "\n", body).strip()
    return f"Başlık: {title}\nAdres: {url}\n\n{body[:8000]}"


load_custom()


class Session:
    def __init__(self, ws):
        self.ws = ws
        self.hist = []
        self.n0 = 0
        self.hprov = ""
        self.task = None
        self.asks = {}
        self.allow_cmd = False
        self.scale = 1.0
        self.model = ""
        self.last = time.time()
        self.tl = None  # yalın modda bu iş için seçilen araçlar
        self.quiet = False  # arka plan çağrısı (sorgu planı): ekrana yazılmaz
        self.deep = False  # bu istek zor mu (is_deep) → derin düşünme + güçlü model
        self.fast = False  # sohbet/kısa cevap: model DÜŞÜNMEDEN hemen cevaplasın

    async def send(self, **m):
        if m.get("t") == "step" and m.get("label") == "plan":
            return  # plan kendi listesinde görünür (t=plan), adım olarak tekrar yazılmaz
        try:
            await self.ws.send(json.dumps(m, ensure_ascii=False))
        except Exception:
            pass

    async def ask(self, rid, title, detail):
        aid = secrets.token_hex(4)
        fut = asyncio.get_running_loop().create_future()
        self.asks[aid] = fut
        await self.send(t="ask", id=rid, aid=aid, title=title, detail=detail)
        try:
            return await asyncio.wait_for(fut, 180)
        except asyncio.TimeoutError:
            await self.send(t="askgone", id=rid, aid=aid)
            return False
        finally:
            self.asks.pop(aid, None)


def check_input(name, a):
    """Akarak gelen araç girdisini şemaya göre doğrula (eksik alan / yanlış tür → çalıştırma)."""
    sc = SCHEMA.get(name)
    if sc is None:
        return
    if not isinstance(a, dict):
        raise ValueError("girdi nesne değil")
    for k in sc.get("required", []):
        if k not in a:
            raise ValueError(f"'{k}' eksik")
    for k, v in a.items():
        t = sc["properties"].get(k, {}).get("type")
        ok = {"string": isinstance(v, str), "integer": isinstance(v, int) and not isinstance(v, bool), "boolean": isinstance(v, bool),
              "number": isinstance(v, (int, float)) and not isinstance(v, bool)}.get(t, True)
        if not ok:
            raise ValueError(f"'{k}' türü yanlış ({t} olmalı)")


FILE_TOOLS = {"find_files", "move_files", "make_folder", "organize_folder", "zip_files", "trash_files", "undo_files"}


def resolve_dir(t):
    """'masaüstü', 'masaüstü/PDF'ler', 'indirilenler', 'C:/…' → gerçek yol (masaüstü OneDrive'daysa da doğru)."""
    t = str(t or "").strip().strip("\"'")
    if not t:
        return known_dir("desktop")
    low = t.replace("İ", "i").lower().replace("\\", "/")
    for k, base in PLACE_BASE.items():
        m = re.match(rf"({base})\w*(?:['’]\w*)?(?:\s+klasör\w*)?(?:/+(.*))?$", low)
        if m:
            rest = t.replace("\\", "/").split("/", 1)[1] if m.group(2) else ""
            return known_dir(k) / rest if rest else known_dir(k)
    for k, n in KF_TR.items():
        if low.startswith(n.lower()) and k in KF_GUID:
            rest = t.replace("\\", "/")[len(n):].lstrip("/")
            return known_dir(k) / rest if rest else known_dir(k)
    p = pathlib.Path(os.path.expandvars(os.path.expanduser(t)))
    return p if p.is_absolute() else known_dir("desktop") / p


def tool_kind(k):
    k = str(k or "all").strip().lower().lstrip(".")
    if k in KINDS:
        return k
    if k in EXT_ALL:
        return "ext:" + k
    return _kind(k) or "all"


def tool_files(a):
    if a.get("files"):
        return [pathlib.Path(os.path.expandvars(os.path.expanduser(str(f)))) for f in a["files"]]
    return find_in(resolve_dir(a.get("where")), tool_kind(a.get("kind")), recursive=bool(a.get("recursive")), older=a.get("older_days"), name=a.get("name"))


def file_tool(name, a):
    if name == "find_files":
        L = tool_files(a)
        if not L:
            return f"{nice(resolve_dir(a.get('where')))} içinde eşleşen dosya yok."
        return f"{len(L)} dosya ({nice(resolve_dir(a.get('where')))}):\n" + "\n".join(f"{f}  ({size_txt(f.stat().st_size)})" for f in L[:150])
    if name == "move_files":
        L = tool_files(a)
        if not L:
            return "Taşınacak dosya bulunamadı."
        dest = resolve_dir(a["dest"])
        done, bad = move_many(L, dest, copy=bool(a.get("copy")), desc=f"ajan → {nice(dest)}")
        LASTDIR[:] = [dest, time.time()]
        return f"{len(done)}/{len(L)} dosya {nice(dest)} klasörüne {'kopyalandı' if a.get('copy') else 'taşındı'} (doğrulandı)." + (f" Olmayanlar: " + ", ".join(f"{x} ({y})" for x, y in bad[:5]) if bad else "")
    if name == "make_folder":
        d = resolve_dir(a["path"]); _safe_dir(d.parent)
        if d.exists():
            return f"{nice(d)} zaten var."
        d.mkdir(parents=True); _journal({"at": time.time(), "op": "mkdir", "pairs": [], "made": [str(d)], "desc": "klasör"})
        return f"{nice(d)} oluşturuldu."
    if name == "organize_folder":
        return organize(resolve_dir(a.get("where")), "ajan düzenle")[0]
    if name == "zip_files":
        L = tool_files(a)
        if not L:
            return "Sıkıştırılacak dosya yok."
        out = resolve_dir(a["dest"]) if a.get("dest") else resolve_dir(a.get("where")) / "Arşiv.zip"
        if out.suffix.lower() != ".zip":
            out = out.with_suffix(".zip")
        out, n = zip_files(L, out, "ajan zip")
        return f"{n} dosya sıkıştırıldı: {nice(out)}"
    if name == "undo_files":
        return undo_last()
    raise ValueError(name)


async def trash_tool(sess, rid, a):
    loop = asyncio.get_running_loop()
    L = await loop.run_in_executor(None, tool_files, a)
    if not L:
        return "Çöpe atılacak dosya bulunamadı."
    if not await sess.ask(rid, f"{len(L)} dosya çöp kutusuna atılsın mı?", ", ".join(f.name for f in L[:12]) + (f" … (+{len(L) - 12})" if len(L) > 12 else "") + "\nKalıcı silinmez; Geri Dönüşüm Kutusu'ndan geri alınabilir."):
        return "Kullanıcı onaylamadı; hiçbir dosyaya dokunulmadı."
    done, bad = await loop.run_in_executor(None, recycle, L)
    return f"{len(done)} dosya çöp kutusuna atıldı." + (f" {len(bad)} tanesi olmadı." if bad else "")


async def run_tool(sess: Session, rid, name, a):
    """Bir aracı çalıştır → tool_result içeriği (metin ya da görüntü listesi)."""
    loop = asyncio.get_running_loop()
    if name == "open_target":
        r = await loop.run_in_executor(None, open_any, a["target"])
        if r:
            return r
        raise RuntimeError(f"“{a['target']}” bulunamadı. Tam adres ya da başka bir ad dene, ya da screenshot ile Başlat menüsünden aç.")
    if name == "browser_go":
        return "(sahte)" if MOCK else await browser.go(a["url"])
    if name == "browser_look":
        return "(sahte)" if MOCK else await browser.look()
    if name == "browser_click":
        if MOCK:
            return "(sahte) tıklandı"
        nm = await browser.name_of(a["id"])
        if RISKY.search(nm) and not await sess.ask(rid, f"“{nm}” düğmesine basılsın mı?", "Bu işlem geri alınamayabilir (gönderme / onaylama / silme / satın alma)."):
            return "Kullanıcı onaylamadı; tıklanmadı."
        await browser.click(a["id"])
        await asyncio.sleep(0.7)
        return f"“{nm}” tıklandı.\n\n" + await browser.look()
    if name == "browser_type":
        if MOCK:
            return "(sahte) yazıldı"
        nm = await browser.name_of(a["id"])
        if a.get("submit") and not await sess.ask(rid, "Yazıp gönderilsin mi?", f"Alan: {nm or '—'}\nMetin: {a['text']}"):
            return "Kullanıcı onaylamadı; gönderilmedi (yazı da yazılmadı)."
        await browser.type(a["id"], a["text"])
        browser.last_field = (nm, time.time())
        if a.get("submit"):
            await browser.press("Enter")
            await asyncio.sleep(0.9)
        return "Yazıldı." + ("\n\n" + await browser.look() if a.get("submit") else "")
    if name == "browser_keys":
        if MOCK:
            return "(sahte)"
        k = a["keys"]
        fld, at = browser.last_field
        if "enter" in k.lower() and TEXTY.search(fld) and time.time() - at < 60 and not await sess.ask(rid, "Gönderilsin mi?", f"“{fld}” alanındaki yazı Enter ile gönderilecek."):
            return "Kullanıcı onaylamadı; Enter'a basılmadı."
        await browser.press(k)
        await asyncio.sleep(0.6)
        return f"{k} basıldı."
    if name == "screenshot":
        if MOCK:
            return "(sahte) ekran görüntüsü yok"
        kind, data, sess.scale = await loop.run_in_executor(None, shot)
        return [{"type": "image", "source": {"type": "base64", "media_type": kind, "data": base64.b64encode(data).decode()}},
                {"type": "text", "text": "Ekran görüntüsü. click koordinatlarını bu görüntüye göre ver."}]
    if name == "click":
        x, y = a["x"] * sess.scale, a["y"] * sess.scale
        await loop.run_in_executor(None, lambda: mouse_click(x, y, bool(a.get("double")), bool(a.get("right"))))
        return "Tıklandı. Sonucu görmek için screenshot al."
    if name == "type_text":
        await loop.run_in_executor(None, os_type, a["text"])
        return "Yazıldı."
    if name == "press_keys":
        parts = [p for p in re.split(r"\s*\+\s*", a["keys"].strip()) if p]
        await loop.run_in_executor(None, lambda: keys(*parts))
        return f"{a['keys']} basıldı."
    if name == "run_command":
        if not sess.allow_cmd:
            ok = await sess.ask(rid, "Bu komut çalıştırılsın mı?", f"{a.get('why', '')}\n\n{a['command']}")
            if not ok:
                return "Kullanıcı onaylamadı; komut çalıştırılmadı."
        if MOCK:
            return "(sahte) çıktı"
        cmd = ["powershell", "-NoProfile", "-Command", a["command"]] if WIN else ["bash", "-lc", a["command"]]

        def run():
            r = subprocess.run(cmd, capture_output=True, text=True, timeout=90, encoding="utf-8", errors="replace")
            return (f"çıkış kodu {r.returncode}\n" + (r.stdout or "") + (("\nHATA:\n" + r.stderr) if r.stderr else ""))[-5000:]
        return await loop.run_in_executor(None, run)
    if name == "list_files":
        p = pathlib.Path(os.path.expandvars(os.path.expanduser(a["path"])))
        L = sorted(p.iterdir(), key=lambda x: (not x.is_dir(), x.name.lower()))[:200]
        return "\n".join(("📁 " if x.is_dir() else "") + x.name for x in L) or "(boş)"
    if name in FILE_TOOLS:
        return await loop.run_in_executor(None, file_tool, name, a) if name != "trash_files" else await trash_tool(sess, rid, a)
    if name == "read_file":
        p = pathlib.Path(os.path.expandvars(os.path.expanduser(a["path"])))
        if p.stat().st_size > 20000:
            return p.read_text("utf-8", errors="replace")[:20000] + "\n…(kısaltıldı)"
        return p.read_text("utf-8", errors="replace")
    if name == "appshell_reminder":
        await sess.send(t="remind", id=rid, text=a["text"], when=a["when"])
        return "Hatırlatıcı AppShell'e iletildi."
    if name == "remember":
        m = memory(); m.append(a["fact"][:200]); MEM.write_text(json.dumps(m[-60:], ensure_ascii=False, indent=1), "utf-8")
        return "Hatırlandı."
    if name == "research":
        src = await asyncio.get_running_loop().run_in_executor(None, research, a["question"], sess.deep, 2000)
        if src:
            await sess.send(t="src", id=rid, items=[{"t": x["t"][:90], "u": x["u"], "h": x["host"]} for x in src])
        return sources_block(src, 2000) if src else "Kaynak bulunamadı."
    if name == "wait":
        await asyncio.sleep(min(10.0, max(0.2, float(a.get("seconds", 1)))))
        return "Beklendi."
    if name == "fetch_page":
        return await loop.run_in_executor(None, fetch_page, a["url"])
    if name == "run_python":
        if not sess.allow_cmd:
            if not await sess.ask(rid, "Bu Python kodu çalıştırılsın mı?", f"{a.get('why', '')}\n\n{a['code'][:2500]}"):
                return "Kullanıcı onaylamadı; çalıştırılmadı."
        if MOCK:
            return "(sahte) çıktı"

        def runpy():
            r = subprocess.run([sys.executable, "-X", "utf8", "-c", a["code"]], capture_output=True, text=True, timeout=120, encoding="utf-8", errors="replace", cwd=str(pathlib.Path.home()))
            return (f"çıkış kodu {r.returncode}\n" + (r.stdout or "") + (("\nHATA:\n" + r.stderr) if r.stderr else ""))[-6000:]
        return await loop.run_in_executor(None, runpy)
    if name == "create_tool":
        n = str(a["name"]).strip().lower()
        if not re.match(r"^[a-z][a-z0-9_]{2,40}$", n) or n in BUILTIN:
            raise ValueError("ad: küçük harf/rakam/alt çizgi, 3–40 karakter ve yerleşik araçlardan farklı olmalı")
        if not re.search(r"def\s+run\s*\(", a["code"]):
            raise ValueError("kod def run(...) fonksiyonu tanımlamalı")
        compile(a["code"], n + ".py", "exec")
        upd = n in CUSTOM
        if not await sess.ask(rid, f"Jarvis kendine {'aracı güncellesin' if upd else 'yeni araç eklesin'} mi: {n}?", f"{a['description']}\n\n{a['code'][:2500]}"):
            return "Kullanıcı onaylamadı; araç kaydedilmedi."
        pr = a.get("params") or {}
        if isinstance(pr, str):
            try:
                pr = json.loads(pr or "{}")
            except ValueError:
                raise ValueError("params geçerli JSON değil")
        if not isinstance(pr, dict):
            raise ValueError("params bir JSON nesnesi olmalı")
        meta = {"name": n, "description": str(a["description"])[:900], "params": pr, "required": a.get("required") or []}
        ARAC.mkdir(exist_ok=True)
        (ARAC / f"{n}.py").write_text("# JARVIS_ARAC " + json.dumps(meta, ensure_ascii=False) + "\n" + a["code"], "utf-8")
        load_custom()
        return f"“{n}” aracı {'güncellendi' if upd else 'kaydedildi'}; artık kullanabilirsin (hemen dene)."
    if name == "plan":
        st = [str(x)[:90] for x in (a.get("steps") or [])][:8]
        await sess.send(t="plan", id=rid, steps=st, done=int(a.get("done") or 0))
        return "Plan ekranda. Adımları yap; her biri bitince plan'ı done ile güncelle."
    if name == "window":
        act = a.get("action", "list")
        if act == "list":
            W = await loop.run_in_executor(None, _wins)
            return "\n".join(("▶ " if i == 0 else "• ") + t for i, (_, t) in enumerate(W)) or "Açık pencere yok."
        if act == "close" and not sess.allow_cmd:
            if not await sess.ask(rid, "Bu pencere kapatılsın mı?", a.get("title", "")):
                return "Kullanıcı onaylamadı."
        t = await loop.run_in_executor(None, win_act, a.get("title", ""), act)
        return {"focus": "Öne getirildi", "minimize": "Küçültüldü", "maximize": "Büyütüldü", "close": "Kapatma isteği gönderildi"}[act] + f": {t}"
    if name == "clipboard":
        if a.get("action") == "write":
            await loop.run_in_executor(None, clip_set, str(a.get("text", ""))); return "Panoya kopyalandı."
        t = await loop.run_in_executor(None, clip_get)
        return (t[:6000] + ("\n…(kısaltıldı)" if len(t) > 6000 else "")) or "Pano boş (ya da metin değil)."
    if name == "delete_tool":
        n = str(a["name"]).strip().lower()
        if n not in CUSTOM:
            raise ValueError(f"böyle bir araç yok. Var olanlar: {', '.join(CUSTOM) or 'yok'}")
        CUSTOM[n]["path"].unlink(missing_ok=True); load_custom()
        return f"“{n}” silindi."
    if name in CUSTOM:
        return await loop.run_in_executor(None, run_custom, name, a)
    raise RuntimeError(f"Bilinmeyen araç: {name}")


LABEL = {"open_target": "Açılıyor", "web_search": "İnternette aranıyor", "browser_go": "Sayfaya gidiliyor", "browser_look": "Sayfaya bakılıyor",
         "browser_click": "Tıklanıyor", "browser_type": "Yazılıyor", "browser_keys": "Tuşa basılıyor", "screenshot": "Ekrana bakılıyor",
         "click": "Tıklanıyor", "type_text": "Yazılıyor", "press_keys": "Tuşa basılıyor", "run_command": "Komut çalıştırılıyor",
         "list_files": "Dosyalara bakılıyor", "read_file": "Dosya okunuyor", "appshell_reminder": "Hatırlatıcı kuruluyor",
         "remember": "Not alınıyor", "wait": "Bekleniyor", "fetch_page": "Sayfa okunuyor", "run_python": "Python çalıştırılıyor",
         "create_tool": "Kendine araç yazıyor", "delete_tool": "Araç siliniyor", "window": "Pencere", "clipboard": "Pano"}


def step_label(name, a):
    d = a.get("target") or a.get("url") or a.get("text") or a.get("keys") or a.get("command") or a.get("path") or a.get("fact") or a.get("why") or ""
    if name in ("create_tool", "delete_tool"):
        d = a.get("name", "")
    elif name == "window":
        d = {"list": "açık pencerelere bakılıyor", "focus": "öne getiriliyor", "minimize": "küçültülüyor", "maximize": "büyütülüyor", "close": "kapatılıyor"}.get(a.get("action"), "") + (f" — {a.get('title')}" if a.get("title") else "")
    elif name == "clipboard":
        d = "okunuyor" if a.get("action") != "write" else "kopyalanıyor"
    elif name in CUSTOM:
        return f"Araç: {name}"
    if name == "browser_click":
        d = f"#{a.get('id')}"
    d = str(d).replace("\n", " ")
    return LABEL.get(name, name) + (f": {d[:70]}" if d else "")


def ctx_for(sess):
    """Bağlamın tamamı (hafıza, pencereler) sohbette zaten varsa kısa olanı ver."""
    has = any("[Bağlam —" in (m["content"] if isinstance(m.get("content"), str) else str(m.get("content"))[:400]) for m in sess.hist if m.get("role") == "user")
    return context_note(full=not has)


def context_note(full=True):
    """full: sohbetin ilk mesajı (hafıza + açık pencereler). Sonrakilerde kısa bağlam — her mesajda tekrar gönderilip token yemesin."""
    now = datetime.datetime.now()
    g = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"][now.weekday()]
    if not full:
        w = ""
        try:
            W = _wins()
            w = f"; öndeki pencere: {W[0][1][:60]}" if W else ""
        except Exception:
            pass
        return f"[Şimdi: {now:%Y-%m-%d %H:%M}, {g}{w}]"
    mem = memory()
    return (f"[Bağlam — şimdi: {now:%Y-%m-%d %H:%M}, {g}; işletim sistemi: {OS}; kullanıcı klasörü: {pathlib.Path.home()}; gerçek klasörler: {folders_ctx()}{win_ctx()}"
            + (f"; hatırladıkların: {' | '.join(mem[-15:])}" if mem else "") + "]")


# Zor iş mi? (çok adımlı, araştırma, yazma, karşılaştırma…) → daha derin düşün + varsa daha güçlü model. Kısa komutlar hızlı kalır.
DEEP = re.compile(r"\b(araştır\w*|karşılaştır\w*|analiz\w*|rapor\w*|detaylı|ayrıntılı|adım adım|derinlemesine|kapsamlı)\b", re.I)


def is_deep(text):
    """Eskiden “nasıl, sonra, yaz, liste…” gibi sık kelimeler ve 9+ kelime her isteği zor sayıyordu → pahalı/yavaş model.
    Artık sadece açıkça araştırma/rapor isteyen, yeterince uzun istekler."""
    t = text.strip()
    return bool(DEEP.search(t)) and len(t) > 25


# ───────────────────────── Claude API (Python'un kendi HTTPS'i, akış) ─────────────────────────
API = os.environ.get("JARVIS_API_URL", "https://api.anthropic.com").rstrip("/") + "/v1/messages"
BETAS = "server-side-fallback-2026-07-01,thinking-display-updates-2026-08-18"


class ApiErr(Exception):
    def __init__(self, status, kind, msg):
        super().__init__(msg)
        self.status, self.kind, self.retry = status, kind, 0.0


def _sse(url, headers, body, put, stop):
    """İş parçacığında çalışır: isteği gönderir, gelen her SSE olayını put() ile döngüye aktarır."""
    req = urllib.request.Request(url, data=json.dumps(body).encode(), method="POST", headers={"content-type": "application/json", "accept": "text/event-stream", "user-agent": UA, **headers})
    op = LOCAL if urllib.parse.urlparse(url).hostname in ("127.0.0.1", "localhost") else urllib.request.build_opener()
    try:
        r = op.open(req, timeout=120)
    except urllib.error.HTTPError as e:
        raw = e.read() or b"{}"
        try:
            j = json.loads(raw)
            j = j[0] if isinstance(j, list) and j else j
            err = j.get("error", j) if isinstance(j, dict) else {}
            err = err if isinstance(err, dict) else {"message": str(err)}
        except Exception:
            err = {"message": raw.decode("utf-8", "replace")[:300]}
        reasons = " ".join(str(d.get("reason", "")) for d in (err.get("details") or []) if isinstance(d, dict))
        x = ApiErr(e.code, str(err.get("type") or err.get("status") or ""), (str(err.get("message") or e) + " " + reasons).strip())
        try:
            x.retry = float(e.headers.get("retry-after") or 0)
        except Exception:
            pass
        raise x
    with r:
        data = []
        for raw in r:
            if stop.is_set():
                return
            line = raw.decode("utf-8", "replace").rstrip("\r\n")
            if not line:
                if data and data != ["[DONE]"]:
                    put(json.loads("\n".join(data)))
                data = []
            elif line.startswith("data:"):
                data.append(line[5:].lstrip(" "))


async def sse_stream(url, headers, body):
    loop = asyncio.get_running_loop()
    q, stop, END = asyncio.Queue(), threading.Event(), object()
    put = lambda x: loop.call_soon_threadsafe(q.put_nowait, x)

    def run():
        try:
            _sse(url, headers, body, put, stop)
            put(END)
        except BaseException as e:  # hatayı döngüye taşı
            put(e)
    threading.Thread(target=run, daemon=True).start()
    try:
        while True:
            try:
                x = await asyncio.wait_for(q.get(), 150 if "127.0.0.1" in url or "localhost" in url else 45)  # yerel model ilk açılışta yüklenirken uzun susabilir
            except asyncio.TimeoutError:
                raise TimeoutError("yanıt 45 sn gecikti")
            if x is END:
                return
            if isinstance(x, BaseException):
                raise x
            yield x
    finally:
        stop.set()


def claude_stream(body):
    return sse_stream(API, {"x-api-key": api_key(), "anthropic-version": "2026-10-21", "anthropic-beta": BETAS}, body)


async def claude_turn(sess, rid, body):
    """Bir model turu: akışı canlı sohbete aktarır → (içerik blokları, stop_reason)."""
    for attempt in range(4):
        blocks, partial, stop, got = {}, {}, None, False
        try:
            async for ev in claude_stream(body):
                t, i = ev.get("type"), ev.get("index")
                if t in ("content_block_start", "content_block_delta"):
                    got = True
                if t == "content_block_start":
                    b = dict(ev["content_block"]); blocks[i] = b
                    if b.get("type") in ("tool_use", "server_tool_use"):
                        partial[i] = ""
                    if b.get("type") == "server_tool_use":
                        await sess.send(t="step", id=rid, sid=f"w{i}", label="İnternette aranıyor", state="run", tool="web_search")
                elif t == "content_block_delta":
                    d, b = ev.get("delta", {}), blocks.get(i)
                    if b is None:
                        continue
                    k = d.get("type")
                    if k == "text_delta":
                        b["text"] = b.get("text", "") + d["text"]
                        await sess.send(t="delta", id=rid, text=d["text"])
                    elif k == "thinking_delta":
                        b["thinking"] = b.get("thinking", "") + d.get("thinking", "")
                        if d.get("thinking"):
                            await sess.send(t="note", id=rid, nid=i, text=b["thinking"])
                    elif k == "signature_delta":
                        b["signature"] = d["signature"]
                    elif k == "input_json_delta":
                        partial[i] = partial.get(i, "") + d.get("partial_json", "")
                    elif k == "citations_delta":
                        b.setdefault("citations", []).append(d["citation"])
                elif t == "content_block_stop" and i in partial:
                    s = partial.pop(i)
                    try:
                        blocks[i]["input"] = json.loads(s) if s.strip() else {}
                    except ValueError:
                        blocks[i]["input"] = {}; blocks[i]["_bad"] = s
                elif t == "message_delta":
                    stop = (ev.get("delta") or {}).get("stop_reason") or stop
                elif t == "error":
                    e = ev.get("error") or {}
                    raise ApiErr(529 if e.get("type") == "overloaded_error" else 500, e.get("type", ""), e.get("message", "akış hatası"))
            return [blocks[k] for k in sorted(blocks)], stop
        except (ApiErr, urllib.error.URLError, TimeoutError, ConnectionError) as e:
            st = getattr(e, "status", 0)
            if got or attempt == 3 or (isinstance(e, ApiErr) and st not in (408, 429, 500, 502, 503, 504, 529)):
                raise
            await asyncio.sleep(1.2 * 2 ** attempt)  # yoğunluk / bağlantı: biraz bekle, yeniden dene


async def mock_agent(sess, rid, text):
    if True:
        await sess.send(t="note", id=rid, text="Planlıyorum: önce sayfayı açıp sonra bakacağım.")
        await sess.send(t="step", id=rid, sid="s1", label="Sayfaya gidiliyor: example.com", state="run"); await asyncio.sleep(0.4)
        await sess.send(t="step", id=rid, sid="s1", label="Sayfaya gidiliyor: example.com", state="ok")
        if re.search(r"yorum|gönder", text):
            ok = await sess.ask(rid, "Yazıp gönderilsin mi?", "Alan: Yorum ekle\nMetin: Harika şarkı!")
            await sess.send(t="step", id=rid, sid="s2", label="Yazılıyor: Harika şarkı!", state="ok" if ok else "err")
        for w in "Tamam, sahte modda işi yaptım gibi davrandım. Gerçek modda bilgisayarında yapacağım.".split(" "):
            await sess.send(t="delta", id=rid, text=w + " "); await asyncio.sleep(0.03)
        return "ok"


async def agent(sess: Session, rid, text):
    if MOCK and not os.environ.get("JARVIS_API_URL"):
        return await mock_agent(sess, rid, text)
    if sess.hprov != "claude":
        sess.hist, sess.hprov = [], "claude"
    if not api_key():
        await sess.send(t="error", id=rid, msg="Claude anahtarı yok. Jarvis ekranındaki Ayarlar'dan ekle.")
        return "err"
    if time.time() - sess.last > 30 * 60 or len(sess.hist) > 80:
        sess.hist = []  # uzun ara ya da çok uzun sohbet: temiz başla
    sess.last = time.time()
    sess.n0 = len(sess.hist)
    sess.hist.append({"role": "user", "content": [{"type": "text", "text": ctx_for(sess) + "\n" + text}]})
    for _turn in range(40):
        body = {"model": MODEL, "max_tokens": 16000, "system": SYSTEM, "tools": TOOLS + custom_tools(), "messages": sess.hist, "stream": True,
                "thinking": {"type": "adaptive", "display": "updates"}, "output_config": {"effort": "medium" if getattr(sess, "deep", False) and cfg.get("effort", "low") == "low" else cfg.get("effort", "low")},
                "fallbacks": "default", "cache_control": {"type": "ephemeral"}}
        if cfg.get("fast"):
            body["speed"] = "fast"
        content, stop = await claude_turn(sess, rid, body)
        # yedek modele geçildiyse: son 'fallback' bloğundan önceki düşünme/araç bloklarını geri gönderme
        fb = max((n for n, b in enumerate(content) if b.get("type") == "fallback"), default=-1)
        if fb > 0:
            done_ids = {b.get("tool_use_id") for b in content if str(b.get("type", "")).endswith("_tool_result")}
            content = [b for n, b in enumerate(content) if n >= fb or not (b.get("type") in ("thinking", "redacted_thinking", "tool_use")
                       or (b.get("type") == "server_tool_use" and b.get("id") not in done_ids))]
        bad = {b["id"]: b.pop("_bad") for b in content if "_bad" in b}
        for b in content:
            if b.get("type") == "web_search_tool_result":
                await sess.send(t="step", id=rid, sid="w", label="İnternette arandı", state="ok", tool="web_search")
        if stop == "refusal":
            await sess.send(t="error", id=rid, msg="Bu isteği yapamam.")
            return "refusal"
        if content:
            sess.hist.append({"role": "assistant", "content": content})
        if stop == "pause_turn":
            continue
        uses = [b for b in content if b.get("type") == "tool_use"]
        if not uses:
            return "ok"
        if stop == "max_tokens":
            await sess.send(t="error", id=rid, msg="Yanıt yarıda kesildi.")
            return "err"
        results = []
        for u in uses:  # sırayla: bilgisayar/tarayıcı işleri birbirine bağlı
            a = u.get("input") if isinstance(u.get("input"), dict) else {}
            lbl = step_label(u["name"], a)
            if u["id"] in bad:
                results.append({"type": "tool_result", "tool_use_id": u["id"], "is_error": True, "content": json.dumps({"INVALID_JSON": bad[u["id"]]}, ensure_ascii=False)})
                continue
            await sess.send(t="step", id=rid, sid=u["id"], label=lbl, state="run", tool=u["name"])
            try:
                check_input(u["name"], a)
                out = await run_tool(sess, rid, u["name"], a)
                results.append({"type": "tool_result", "tool_use_id": u["id"], "content": out})
                await sess.send(t="step", id=rid, sid=u["id"], label=lbl, state="ok", tool=u["name"])
            except asyncio.CancelledError:
                raise
            except Exception as e:
                results.append({"type": "tool_result", "tool_use_id": u["id"], "is_error": True, "content": f"Hata: {e}"[:1500]})
                await sess.send(t="step", id=rid, sid=u["id"], label=lbl + f" — olmadı: {str(e)[:80]}", state="err", tool=u["name"])
        sess.hist.append({"role": "user", "content": results})
    return "ok"


# ───────────────────────── ÜCRETSİZ SAĞLAYICILAR (Gemini · Groq · OpenRouter) ─────────────────────────
SYSTEM_FREE = SYSTEM + """

Önemli: Bir işi yapmak için araçları GERÇEKTEN çağır; "açıyorum" deyip durma. İş bitince kısa söyle.
web_search ücretsiz arama yapar (DuckDuckGo); sonuç yetmezse browser_go ile sayfayı aç."""
OA_TOOLS = [{"type": "function", "function": {"name": t["name"], "description": t["description"],
             **({"parameters": t["input_schema"]} if t["input_schema"]["properties"] else {})}} for t in TOOLS if "input_schema" in t]
OA_TOOLS.append({"type": "function", "function": {"name": "web_search", "description": "İnternette ara (güncel bilgi, haber, fiyat, tarih…). Başlık, adres ve özet döndürür.",
                                                  "parameters": {"type": "object", "properties": {"query": {"type": "string"}}, "required": ["query"]}}})
SCHEMA["web_search"] = {"type": "object", "properties": {"query": {"type": "string"}}, "required": ["query"]}


# ── Yalın mod (Groq/OpenRouter): ücretsiz planda dakikalık token sınırı küçük (Groq ~8–12 bin). Uzun talimat + 24 aracın tam
#    tanımı tek istekte ~4–5 bin token ediyordu → 2 dakikada sınır. Burada kısa talimat + isteğe göre seçilmiş, kısa açıklamalı araçlar.
LEAN = ("groq", "openrouter", "ollama", "mistral", "nvidia", "sambanova", "cohere")
SYSTEM_LEAN = """Sen JARVIS'sin: kullanıcının bilgisayarında çalışan, Türkçe konuşan kişisel asistan. Yanıtın sesli okunur: 1-2 kısa cümle; madde, emoji, kod bloğu yok.
- Sözler sesten yazıya çevrilmiş olabilir ve Türkçe-İngilizce karışık olabilir (ör. “harikeyn” = hurricane): düzelt, önceki konuşmaya bakıp ASIL niyeti anla. Gerçekten iki anlama geliyorsa tek kısa soru sor.
- Bir insanla konuşur gibi doğal ve sıcak konuş; “Tamam, X yapıldı” kalıbını tekrarlama, her seferinde farklı ve kısa söyle.
- Hemen yap, sonra kısaca söyle. Araçları GERÇEKTEN çağır; "açıyorum" deyip durma.
- Bilgi gerekiyorsa research aracı (tarayıcı/ekran DEĞİL). Tarayıcı sadece sitede iş yapmak için.
- En kısa yol: site/uygulama/dosya için open_target; bir sayfayı okumak için fetch_page; giriş gerektiren sitelerde browser_* (ayrı Jarvis tarayıcısı).
- Açık pencereler için window, pano için clipboard; kullanıcının kalıcı tercihlerini remember ile kaydet.
- Dosya işleri için find_files/move_files/organize_folder/zip_files/trash_files/undo_files (where='masaüstü' gibi); PowerShell ile dosya işi YAPMA.
- Bir yol olmazsa başka yol dene. Yapmadığını yaptım deme.
- Geri alınamaz işlerde (gönderme, silme, satın alma, komut) araç kullanıcıdan onay ister; ne yapacağını net söyle."""
CORE_T = {"open_target", "research", "web_search", "fetch_page", "press_keys", "type_text", "window", "clipboard", "remember", "wait"}
OPT_T = [(r"youtube|yt music|gmail|e-?posta|mail|takvim|instagram|twitter|whatsapp|site|sayfa|giriş|hesab|yorum|mesaj|sepet|sipariş|satın|randevu|rezervasyon|form|doldur|tıkla|tarayıcı|abone|beğen|oynat|izle|dinle|\bçal|listeme|playlist|çalma listesi|netflix|spotify",
          {"browser_go", "browser_look", "browser_click", "browser_type", "browser_keys"}),
         (r"dosya|klasör|belge|masaüst|indir|txt|pdf|oku\b|taşı|kopyala|topla|düzenle|sil|zip|sıkıştır|resim|fotoğraf|video|müzik|ekran görüntü|geri al", {"list_files", "read_file"} | FILE_TOOLS),
         (r"komut|powershell|cmd|terminal|python|script|kod|hesapla|dönüştür|sistem|kaç (gb|mb)", {"run_command", "run_python"}),
         (r"araç|tool", {"create_tool", "delete_tool", "run_python"}),
         (r"hatırlat|anımsat|alarm|bildirim", {"appshell_reminder"}),
         (r"ekran|tıkla|uygulamanın içinde|pencerede", {"screenshot", "click"})]


def slim_fn(f):
    d = re.split(r"(?<=[.!?])\s", f["description"])[0][:130]
    o = {"name": f["name"], "description": d}
    if f.get("parameters"):
        pr = json.loads(json.dumps(f["parameters"]))
        for k, v in pr.get("properties", {}).items():
            if k not in ("when", "params", "code") and isinstance(v, dict):
                v.pop("description", None)
        o["parameters"] = pr
    return {"type": "function", "function": o}


def lean_tools(text, deep, vision, slim=True):
    want = set(CORE_T)
    for rx, names in OPT_T:
        if re.search(rx, text, re.I):
            want |= names
    if deep:
        want.add("plan")
    if not vision:
        want -= {"screenshot", "click"}
    return [(slim_fn(t["function"]) if slim else t) for t in oa_tools() if t["function"]["name"] in want or t["function"]["name"] in CUSTOM]


def oa_tools():
    return OA_TOOLS + [{"type": "function", "function": {"name": n, "description": "[Senin yazdığın araç] " + c["description"],
                                                         **({"parameters": c["schema"]} if c["schema"]["properties"] else {})}} for n, c in CUSTOM.items()]
MODELS, BADM, PRO = {}, {}, {}  # sağlayıcı → (zaman, sıralı modeller) · "sağlayıcı|model" → kotası bitti (zaman) · sağlayıcı → güçlü modeller (zor işlerde önce)


def oa_base(p):
    return (os.environ.get("JARVIS_GEM_URL") if p == "gemini" else os.environ.get("JARVIS_OA_URL")) or FREE[p]["url"]


# servis listesinden güncel, araç çağırabilen sohbet modelleri (sabit ad yerine aile — servisler modelleri emekliye ayırıyor)
DYN = [r"gpt-oss-120b", r"qwen3-?235b|qwen3-next.*instruct", r"deepseek-v3", r"kimi-k2", r"llama-3\.3-70b", r"mistral-(large|medium)",
       r"nemotron.*(super|ultra)", r"llama-4-maverick", r"qwen3-32b", r"llama-3\.1-405b", r"command-a"]
DYN_X = r"embed|rerank|vision|-vl\b|vl-|guard|safety|reward|retriev|parse|clip|tts|asr|whisper|ocr|base\b|coder|math|translate|audio|image"


def rank_models(p, ids):
    ids = [i.split("/", 1)[1] if p == "gemini" and i.startswith("models/") else i for i in ids]
    if p == "gemini":
        sc = []
        for i in ids:
            m = re.match(r"^gemini-(\d+(?:\.\d+)?)-flash(-lite)?(-preview[\w.-]*|-latest|-\d{3})?$", i)
            if m and not re.search(r"image|tts|live|audio|exp", i):
                sc.append((float(m.group(1)), (0 if m.group(2) else 1), (0 if m.group(3) else 1), i))  # yeni sürüm > tam model > kararlı
        pro = []
        for i in ids:
            m = re.match(r"^gemini-(\d+(?:\.\d+)?)-pro(-preview[\w.-]*|-latest)?$", i)
            if m and not re.search(r"image|tts|live|audio|exp|computer", i):
                pro.append((float(m.group(1)), 0 if m.group(2) else 1, i))
        PRO["gemini"] = [x[-1] for x in sorted(pro, reverse=True)][:2]
        return [x[-1] for x in sorted(sc, reverse=True)] or ["gemini-2.5-flash", "gemini-2.5-flash-lite"]
    if p == "groq":
        # her modelin AYRI dakikalık/günlük sınırı var: biri dolunca beklemeden sıradakine geçilir (oa_turn)
        pref = ["openai/gpt-oss-120b", "moonshotai/kimi-k2-instruct-0905", "moonshotai/kimi-k2-instruct", "llama-3.3-70b-versatile", "qwen/qwen3-32b",
                "meta-llama/llama-4-maverick-17b-128e-instruct", "meta-llama/llama-4-scout-17b-16e-instruct", "openai/gpt-oss-20b"]
        have = [m for m in pref if m in ids]
        return have or pref
    PREF = {"mistral": ["mistral-medium-latest", "mistral-large-latest", "mistral-small-latest"],
            "nvidia": ["meta/llama-3.3-70b-instruct", "qwen/qwen3-235b-a22b", "mistralai/mistral-large-2-instruct", "nvidia/llama-3.3-nemotron-super-49b-v1", "meta/llama-3.1-405b-instruct", "openai/gpt-oss-120b"],
            "sambanova": ["Meta-Llama-3.3-70B-Instruct", "DeepSeek-V3-0324", "Qwen3-32B", "Llama-4-Maverick-17B-128E-Instruct", "gpt-oss-120b"],
            "cohere": ["command-a-03-2025", "command-r-plus-08-2024", "command-r-08-2024"]}
    if p in PREF:  # araç çağırmada iyi bilinen modeller; liste alınabildiyse SADECE listedekiler (emekli modeller 410 verir)
        if not ids:
            return PREF[p]
        have = [m for m in PREF[p] if m in ids]
        ok = [i for i in ids if not re.search(DYN_X, i, re.I)]
        dyn = [i for rx in DYN for i in ok if re.search(rx, i, re.I)]
        out = list(dict.fromkeys(have + dyn))[:8]
        return out or ok[:5] or PREF[p]
    if p == "ollama":  # araç çağırabilen modeller önce; gömme (embedding) modelleri çıkar
        pref = ["qwen3", "qwen2.5", "llama3.3", "llama3.1", "llama3.2", "mistral-nemo", "mistral-small", "mistral", "command-r", "granite3", "phi4", "gemma3"]
        ids = [i for i in ids if not re.search(r"embed|bge|minilm|nomic|whisper|llava|vision", i)]
        sc = lambda i: next((n for n, k in enumerate(pref) if i.startswith(k)), 99)
        return sorted(ids, key=lambda i: (sc(i), -int((re.search(r":(\d+)b", i) or [0, 0])[1] or 0))) or ["qwen3:8b"]
    return ["openrouter/free"]


def _models_http(p, key):
    if p == "gemini":
        req = urllib.request.Request(oa_base(p) + "models?pageSize=200", headers={"x-goog-api-key": key, "user-agent": UA})
    else:
        req = urllib.request.Request(oa_base(p) + "models", headers={"authorization": f"Bearer {key}", "user-agent": UA})
    op = LOCAL if urllib.parse.urlparse(req.full_url).hostname in ("127.0.0.1", "localhost") else urllib.request.build_opener()
    with op.open(req, timeout=8) as r:
        j = json.loads(r.read())
    if p == "gemini":
        return [m.get("name", "") for m in j.get("models", []) if "generateContent" in (m.get("supportedGenerationMethods") or ["generateContent"])]
    return [m.get("id", "") for m in j.get("data", [])]


def key_err(e):
    """Model listesi hatası → ("bad", sebep) anahtar reddedildi / ("?", sebep) anahtarla ilgisiz (ağ, güvenlik duvarı)."""
    try:
        raw = (e.read() or b"").decode("utf-8", "replace")
    except Exception:
        raw = ""
    try:
        j = json.loads(raw); j = j[0] if isinstance(j, list) and j else j
        err = j.get("error", j) if isinstance(j, dict) else {}
        msg = str(err.get("message") or "") if isinstance(err, dict) else str(err)
    except Exception:
        j, msg = None, ""
    if e.code in (400, 401) or (e.code == 403 and j is not None and not re.search(r"1010|cloudflare", raw, re.I)):
        return "bad", (msg or raw)[:300] + (" ACCESS_TOKEN_TYPE_UNSUPPORTED" if "ACCESS_TOKEN_TYPE" in raw else "")
    return "?", f"sunucu {e.code} döndü" + (" (güvenlik duvarı engeli)" if re.search(r"1010|cloudflare|<html", raw, re.I) else "")


KCHK = {}  # sağlayıcı → [durum ok|bad|?|wait, sebep]


async def check_key(p):
    """Kaydedilen anahtarı hemen dene (model listesi; ücretsiz, kota yemez)."""
    if p == "claude" or not key_of(p):
        KCHK.pop(p, None); return
    KCHK[p] = ["wait", ""]
    try:
        ids = await asyncio.get_running_loop().run_in_executor(None, _models_http, p, key_of(p))
        MODELS[p] = (time.time(), rank_models(p, ids)); KCHK[p] = ["ok", ""]
    except urllib.error.HTTPError as e:
        KCHK[p] = list(key_err(e))
    except Exception as e:
        KCHK[p] = ["?", f"bağlanılamadı ({str(e)[:80]})"]


def key_kind(k):
    """Anahtarın biçiminden hangi servise ait olduğunu anla (yanlış sekmeye yapıştırılsa da doğru yere gitsin)."""
    if k.startswith("gsk_"):
        return "groq"
    if k.startswith("sk-or-"):
        return "openrouter"
    if k.startswith("sk-ant-"):
        return "claude"
    if k.startswith("nvapi-"):
        return "nvidia"
    if k.startswith(("AIza", "AQ.")):
        return "gemini"
    return None


async def model_list(p, key):
    at, L = MODELS.get(p, (0, None))
    if not L or time.time() - at > 6 * 3600:
        try:
            ids = await asyncio.get_running_loop().run_in_executor(None, _models_http, p, key)
        except urllib.error.HTTPError as e:
            st, why = key_err(e)
            if st == "bad":
                raise ApiErr(401, "auth", "anahtar geçersiz " + why)
            ids = []  # anahtarla ilgisiz (ağ/güvenlik duvarı): varsayılan modellerle dene
        except Exception:
            ids = []
        L = rank_models(p, ids); MODELS[p] = (time.time(), L)
    return [m for m in L if time.time() - BADM.get(p + "|" + m, 0) > 3 * 3600]


def ddg(q):
    """Ücretsiz web araması (DuckDuckGo HTML sayfası; anahtar gerekmez)."""
    req = urllib.request.Request("https://html.duckduckgo.com/html/", data=urllib.parse.urlencode({"q": q, "kl": "tr-tr"}).encode(), headers={
        "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
        "content-type": "application/x-www-form-urlencoded"})
    try:
        h = urllib.request.urlopen(req, timeout=12).read().decode("utf-8", "replace")
    except Exception as e:
        return f"Arama yapılamadı ({e}). browser_go ile https://www.google.com/search?q={urllib.parse.quote(q)} adresini açıp bak."
    clean = lambda x: htmlmod.unescape(re.sub(r"<[^>]+>", "", x)).strip()
    out = []
    for m in re.finditer(r'class="result__a"[^>]*href="([^"]+)"[^>]*>(.*?)</a>.*?class="result__snippet"[^>]*>(.*?)</a>', h, re.S):
        u = htmlmod.unescape(m.group(1))
        u = (urllib.parse.parse_qs(urllib.parse.urlparse(u).query).get("uddg") or [u])[0]
        out.append(f"{clean(m.group(2))}\n{u}\n{clean(m.group(3))}")
        if len(out) >= 6:
            break
    return "\n\n".join(out) or "Sonuç bulunamadı. browser_go ile https://www.google.com/search?q=… adresini açıp bakabilirsin."


# ───────────────────────── ARAŞTIRMA (bilgisayarı kullanmadan; Perplexity gibi) ─────────────────────────
# Soru/araştırma isteklerinde tarayıcıyı ya da ekranı hiç kullanmaz: birden çok arama motoru AYNI ANDA, en iyi
# sayfalar AYNI ANDA okunur (sadece asıl yazı), yapay zekâya tek seferde verilir → tek tur, hızlı, kaynaklı cevap.
from concurrent.futures import ThreadPoolExecutor, as_completed
BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
SKIP_HOST = re.compile(r"(youtube|youtu\.be|instagram|facebook|tiktok|pinterest|twitter|x\.com|linkedin|reddit\.com/media|bing\.com|duckduckgo|google\.)", re.I)


def _get(url, timeout=7, limit=1_500_000):
    req = urllib.request.Request(url, headers={"user-agent": BROWSER_UA, "accept-language": "tr-TR,tr;q=0.9,en;q=0.7"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        ct = r.headers.get("content-type", ""); raw = r.read(limit)
    cs = (re.search(r"charset=([\w-]+)", ct) or [None, "utf-8"])[1]
    try:
        return raw.decode(cs, "replace"), ct
    except LookupError:
        return raw.decode("utf-8", "replace"), ct


ENGERR = {}  # motor → son hata (teşhis: “arama motorlarına ulaşılamadı” derken sebebi söylemek için)


def curl_get(url, timeout=8):
    """Python'un bağlantısını engelleyen siteler için sistemin curl'ü (Windows 10+'da hazır). Yoksa hata."""
    exe = shutil.which("curl.exe" if WIN else "curl")
    if not exe:
        raise RuntimeError("curl yok")
    r = subprocess.run([exe, "-sL", "--max-time", str(timeout), "-A", BROWSER_UA, "-H", "Accept-Language: tr-TR,tr;q=0.9", url],
                       capture_output=True, timeout=timeout + 2, **({"creationflags": 0x08000000} if WIN else {}))
    if r.returncode != 0:
        raise RuntimeError(f"curl {r.returncode}")
    return r.stdout.decode("utf-8", "replace")


def ddg_blocked(h):
    return not h or "anomaly" in h or "bots use DuckDuckGo" in h or "challenge-form" in h


def s_ddg(q):
    h = ""
    try:
        req = urllib.request.Request("https://html.duckduckgo.com/html/", data=urllib.parse.urlencode({"q": q, "kl": "tr-tr"}).encode(),
                                     headers={"user-agent": BROWSER_UA, "content-type": "application/x-www-form-urlencoded"})
        with urllib.request.urlopen(req, timeout=7) as r:
            h = "" if r.status == 202 else r.read().decode("utf-8", "replace")
    except Exception:
        h = ""
    if ddg_blocked(h):
        h = curl_get("https://html.duckduckgo.com/html/?kl=tr-tr&q=" + urllib.parse.quote(q))
        if ddg_blocked(h):
            raise RuntimeError("DuckDuckGo engelledi")
    clean = lambda x: htmlmod.unescape(re.sub(r"<[^>]+>", "", x)).strip()
    out = []
    for m in re.finditer(r'class="result__a"[^>]*href="([^"]+)"[^>]*>(.*?)</a>.*?class="result__snippet"[^>]*>(.*?)</a>', h, re.S):
        u = htmlmod.unescape(m.group(1)); u = (urllib.parse.parse_qs(urllib.parse.urlparse(u).query).get("uddg") or [u])[0]
        out.append({"t": clean(m.group(2)), "u": u, "s": clean(m.group(3))})
    return out[:8]


def s_bing(q):
    u = "https://www.bing.com/search?format=rss&setlang=tr&cc=TR&q=" + urllib.parse.quote(q)
    try:
        x, _ = _get(u)
    except Exception:
        x = ""
    if "<item" not in x:  # çerez/onay sayfası ya da engel → sistemin curl'ü
        x = curl_get(u)
    out = []
    for it in re.findall(r"<item>(.*?)</item>", x, re.S):
        g = lambda k: htmlmod.unescape(re.sub(r"<[^>]+>", "", (re.search(rf"<{k}>(.*?)</{k}>", it, re.S) or [None, ""])[1])).strip()
        if g("link").startswith("http"):
            out.append({"t": g("title"), "u": g("link"), "s": g("description")})
    return out[:8]


def s_rss(url, src_name=""):
    x, _ = _get(url)
    if "<item" not in x:
        x = curl_get(url)
    out = []
    for it in re.findall(r"<item>(.*?)</item>", x, re.S):
        g = lambda k: htmlmod.unescape(re.sub(r"<[^>]+>", " ", htmlmod.unescape((re.search(rf"<{k}[^>]*>(.*?)</{k}>", it, re.S) or [None, ""])[1]))).strip()
        src = (re.search(r'<source url="([^"]+)"[^>]*>(.*?)</source>', it, re.S) or [None, "", ""])
        when = g("pubDate")
        t = re.sub(r"\s+-\s+[^-]+$", "", g("title")) if src[2] else g("title")
        body = f"{t}. {g('description')}".strip()
        host = re.sub(r"^https?://(www\.)?", "", src[1]).split("/")[0] if src[1] else ""
        out.append({"t": t, "u": g("link"), "s": body[:400], "full": f"({when}) {body[:600]}", "host": host or src_name, "news": True})
    return out[:8]


def s_gnews(q):
    return s_rss("https://news.google.com/rss/search?hl=tr&gl=TR&ceid=TR:tr&q=" + urllib.parse.quote(q), "Google Haberler")


def s_bnews(q):
    return s_rss("https://www.bing.com/news/search?format=rss&setlang=tr&cc=TR&q=" + urllib.parse.quote(q), "Bing Haberler")


def s_mojeek(q):
    try:
        h, _ = _get("https://www.mojeek.com/search?q=" + urllib.parse.quote(q))
    except Exception:
        h = curl_get("https://www.mojeek.com/search?q=" + urllib.parse.quote(q))
    out = []
    for blk in re.findall(r"(?is)<li[^>]*>(.*?)</li>", h):
        a = re.search(r'(?is)<a[^>]*href="(https?://[^"]+)"[^>]*class="[^"]*title[^"]*"[^>]*>(.*?)</a>', blk) or \
            re.search(r'(?is)<a[^>]*class="[^"]*title[^"]*"[^>]*href="(https?://[^"]+)"[^>]*>(.*?)</a>', blk)
        if a:
            sn = re.search(r'(?is)<p[^>]*class="s"[^>]*>(.*?)</p>', blk)
            out.append({"t": htmlmod.unescape(re.sub(r"<[^>]+>", "", a.group(2))).strip(), "u": a.group(1),
                        "s": htmlmod.unescape(re.sub(r"<[^>]+>", "", sn.group(1))).strip() if sn else ""})
    return out[:8]


def s_wiki(q, lang="tr"):
    j = json.loads(_get(f"https://{lang}.wikipedia.org/w/api.php?action=query&format=json&generator=search&gsrlimit=2&prop=extracts|info&inprop=url"
                        f"&exintro=1&explaintext=1&exchars=1200&gsrsearch=" + urllib.parse.quote(q))[0])
    return [{"t": p["title"] + " — Vikipedi", "u": p.get("fullurl", ""), "s": p.get("extract", ""), "full": p.get("extract", "")}
            for p in sorted((j.get("query") or {}).get("pages", {}).values(), key=lambda p: p.get("index", 9))]


def stems(q):
    """Sorgu kelimelerinin kökleri (Türkçe ekler için ilk 5 harf), etkisiz kelimeler hariç."""
    stop = {"nedir", "nasıl", "neden", "hangi", "hangisi", "kimdir", "ne", "kim", "kaç", "için", "ile", "ve", "veya", "bir", "bu", "şu", "mı", "mi", "mu", "mü",
            "the", "and", "what", "how", "who", "which", "is", "are", "of", "in", "to", "en", "da", "de"}
    w = re.findall(r"[\wçğıöşüâîû]+", q.lower())
    return {x[:5] for x in w if len(x) > 2 and x not in stop}


def page_main(url, limit=3000, terms=None):
    """Sayfanın ASIL yazısı (menü, reklam, alt bilgi değil): <article>/<main> → paragraflar; terms verilirse SORUYLA İLGİLİ
    paragraflar seçilir (sayfanın alakasız kısımları — ilgili haberler, yan konular — cevaba karışmasın), sıra korunur."""
    txt, ct = _get(url, timeout=7)
    if "html" not in ct and not re.search(r"<html|<body", txt[:2000], re.I):
        return txt[:limit]
    txt = re.sub(r"(?is)<(script|style|noscript|svg|nav|header|footer|aside|form|iframe)[^>]*>.*?</\1>", " ", txt)
    m = re.search(r"(?is)<article[^>]*>(.*?)</article>", txt) or re.search(r"(?is)<main[^>]*>(.*?)</main>", txt)
    part = m.group(1) if m and len(m.group(1)) > 1500 else txt
    paras = [htmlmod.unescape(re.sub(r"<[^>]+>", " ", p)) for p in re.findall(r"(?is)<(?:p|li|h[1-3]|td)[^>]*>(.*?)</(?:p|li|h[1-3]|td)>", part)]
    paras = [re.sub(r"\s+", " ", p).strip() for p in paras]
    good = [p for p in paras if len(p) > 50 and not re.search(r"çerez|cookie|abone ol|tüm hakları|copyright|reklam", p, re.I)]
    if terms:
        need = 2 if len(terms) >= 3 else 1  # tek ortak kelime yetmez (“yükseldi” ≠ “yüksek dağ”)
        sc = [(sum(1 for t in terms if re.search(r"\b" + re.escape(t), p.lower())), i) for i, p in enumerate(good)]
        top = sorted((x for x in sc if x[0] >= need), key=lambda x: -x[0])[:8]
        if not top:  # hiçbir paragraf yeterince ilgili değil: en çok eşleşen 3
            top = sorted((x for x in sc if x[0] > 0), key=lambda x: -x[0])[:3]
        keep = {i for _, i in top}
        good = [p for i, p in enumerate(good) if i in keep]
    out, n = [], 0
    for p in good:
        if n + len(p) > limit:
            break
        out.append(p); n += len(p) + 1
    return "\n".join(out)


def clean_q(text):
    """Konuşma cümlesinden arama sorgusu: dolgu kelimeleri at."""
    q = re.sub(r"^(hey |hay )?jarvis[, ]*", "", text.strip(), flags=re.I)
    q = re.sub(r"\b(lütfen|bana|benim için|bi|bir bak(ar mısın)?|araştır(ır mısın|abilir misin)?|araştırma yap|hakkında|bilgi ver|bul(ur musun)?|öğren|söyle(r misin)?|anlat(ır mısın)?|merak ediyorum|acaba|ya)\b", " ", q, flags=re.I)
    return re.sub(r"\s+", " ", q).strip(" ?.!,") or text


TRUST = re.compile(r"(wikipedia\.org|\.gov(\.tr)?|\.edu(\.tr)?|britannica|who\.int|tdk\.gov|bbc\.|reuters|apnews|aa\.com\.tr|trthaber|ntv\.com\.tr|nature\.com|nasa\.gov|mayoclinic|nih\.gov|investopedia|imdb\.com|mdn|docs\.)", re.I)
LOW = re.compile(r"(quora|brainly|answers\.|eksisozluk|uludagsozluk|wattpad|scribd|slideshare|pdfcoffee|dokumen|studocu|yandex|msn\.com/[a-z-]+/news)", re.I)


def research(text, deep=False, per=2500, queries=None):
    """→ [{t,u,s,text}] en çok 5–7 kaynak. queries: yapay zekânın düzelttiği arama sorguları (yoksa cümleden).
    Bütün motorlar × sorgular PARALEL; sonuçlar birleştirilir: birden çok yerde çıkan ve güvenilir kaynak öne, düşük kaliteli geri."""
    qs = [q for q in (queries or []) if q][:3] or [clean_q(text)]
    jobs = {}
    ex = ThreadPoolExecutor(14)  # “with” kullanılmaz: çıkışta geç kalan işleri beklerdi (tavan süresi işe yaramazdı)
    fresh = bool(re.search(r"\b(bugün|dün|yarın|bu hafta|bu akşam|şu an|son dakika|güncel|haber|maç|skor|fiyat|kaç tl|seçim|açıkla|202\d)\w*", text + " " + " ".join(qs), re.I))
    for q in qs[:2]:
        jobs[ex.submit(s_ddg, q)] = "DuckDuckGo"
        jobs[ex.submit(s_bing, q)] = "Bing"
        jobs[ex.submit(s_mojeek, q)] = "Mojeek"
    if fresh:
        jobs[ex.submit(s_gnews, qs[0])] = "Google Haberler"
        jobs[ex.submit(s_bnews, qs[0])] = "Bing Haberler"
    jobs[ex.submit(s_wiki, qs[0], "tr")] = "Vikipedi"
    en = next((q for q in qs if not re.search(r"[çğıöşü]", q)), None)
    if en or deep:
        jobs[ex.submit(s_wiki, en or qs[0], "en")] = "Wikipedia"
    hits = []
    ENGERR.clear()
    try:
        for f in as_completed(jobs, timeout=9):
            try:
                L = f.result()
                hits.append(L)
                if not L:
                    ENGERR.setdefault(jobs[f], "sonuç yok")
            except Exception as e:
                ENGERR[jobs[f]] = str(e)[:60] or type(e).__name__
                log("arama motoru:", jobs[f], repr(e)[:100])
    except Exception:
        pass
    ex.shutdown(wait=False, cancel_futures=True)
    terms = set().union(*(stems(q) for q in qs + [text]))
    score, info = {}, {}
    for L in hits:
        for rank, h in enumerate(L[:8]):
            if not h.get("u") or (SKIP_HOST.search(h["u"]) and not h.get("news")):
                continue
            key = re.sub(r"^https?://(www\.)?", "", h["u"]).split("#")[0].split("?")[0].rstrip("/")
            if h.get("news"):
                key = "news:" + h["t"][:60]
            rel = sum(1 for t in terms if t in (h["t"] + " " + h.get("s", "")).lower())
            score[key] = score.get(key, 0) + 1 / (rank + 2) + 0.15 * rel
            info.setdefault(key, {**h, "host": h.get("host") or key.split("/")[0]})
            if h.get("full"):
                info[key]["full"] = h["full"]
    for k, h in info.items():
        if TRUST.search(h["u"]):
            score[k] += 0.6
        if LOW.search(h["u"]):
            score[k] -= 0.8
        if not any(t in (h["t"] + " " + h.get("s", "") + " " + h.get("full", "")).lower() for t in terms):
            score[k] -= 1.5  # başlıkta da özette de sorunun hiçbir kelimesi yok → büyük ihtimalle alakasız
    pick = []
    for k in sorted(score, key=lambda k: -score[k]):
        h = info[k]
        if score[k] > -0.5 and sum(1 for p in pick if p["host"] == h["host"]) < (2 if h.get("news") else 1):
            pick.append(h)
        if len(pick) >= (7 if deep or fresh else 5):
            break
    ex = ThreadPoolExecutor(7)
    fut = {ex.submit(page_main, p["u"], per, terms): p for p in pick if not p.get("full")}
    try:
        for f in as_completed(fut, timeout=8):
            try:
                fut[f]["text"] = f.result()
            except Exception:
                pass
    except Exception:
        pass  # geç kalan sayfa: arama özetiyle yetin
    ex.shutdown(wait=False, cancel_futures=True)
    for p in pick:
        body = (p.get("full") or p.get("text") or "").strip()
        p["text"] = ((p.get("s", "") + "\n") if p.get("s") and p.get("s") not in body else "") + body  # arama özeti en alakalı cümle olur
    return [p for p in pick if p["text"].strip()]


def sources_block(src, per):
    return "\n\n".join(f"[{i + 1}] {p['t']} ({p['host']})\n{p['text'][:per]}" for i, p in enumerate(src))


# Soru mu, bilgisayarda iş mi? Soru/araştırma → araştır + tek seferde cevap (tarayıcı/ekran yok).
PC_REF = re.compile(r"\b(dosya\w*|klasör\w*|pencere\w*|ekran\w*|masaüst\w*|bilgisayar(ım|da|ımda|ımı)\w*|indirilen\w*|pano\w*|kopyaladığ\w*|bunu|şunu|buna|şuna|burada|sekme\w*|uygulama\w*|bu\s+(?:sayfa|site|yazı|metin|video|belge|pdf|tablo|mail|e-?posta|mesaj)\w*|ekrandaki\w*|açık\s+olan\w*|şu\s+an\s+açık\w*)\b", re.I)
ACT = re.compile(r"\b(aç|kapat|başlat|çalıştır|tıkla|gönder|kaydet|sil|kur|yükle|oynat|çal|durdur|taşı|kopyala|yapıştır|ekle|değiştir|ayarla|doldur|giriş yap|paylaş|yorum yap|mesaj at|mail at|abone ol|beğen|sırala|düzenle|oluştur)\w{0,6}$", re.I)
ASKQ = re.compile(r"\?|\b(ne|neler|nedir|nelerdir|kim|kimdir|kimler|nasıl|neden|niye|niçin|hangi(si)?|kaç|ne zaman|nerede|nereye|nereden|neresi|nereli|ne kadar|kaçta|kaçıncı|m[ıiuü](yım|yız|sın|dır)?|var mı|mümkün mü)\b|"
                  r"\b(araştır|öğren|anlat|açıkla|özetle|karşılaştır|bilgi ver|hakkında|tavsiye|öner|en iyi|farkı|avantaj|fiyat|haber|son durum|güncel)\w*", re.I)
CHAT = re.compile(r"^(merhaba|selam|hey|naber|nasılsın|iyiyim|kötüyüm|sıkıldım|canım sıkkın|yorgunum|mutluyum|üzgünüm|teşekkür\w*|sağ ?ol\w*|günaydın|iyi geceler|iyi akşamlar|"
                  r"konuşalım|sohbet edelim|bana bir şey anlat|ne düşünüyorsun|sence|sen ne dersin|seni seviyorum|harika|süper|tamam|evet|hayır|olur|peki)\b|"
                  r"\b(sohbet|muhabbet|dertleş|moral ver|motive et|tavsiye ver bana)\b", re.I)
FEEL = re.compile(r"\b(yorgun|bitkin|sıkıl|üzgün|mutlu|moral|canım sıkkın|stres|gergin|kızgın|sinirli|heyecanlı|uykum|uykusuz|hasta(yım)?|keyfim|bunaldım|yalnız)\w*", re.I)
CREATIVE = re.compile(r"\b(şiir|hikaye|hikâye|masal|şarkı sözü|mesaj|metin|yazı|e-?posta|mail|dilekçe|özgeçmiş|cv)\w*.*\b(yaz|hazırla|oluştur)\w*|\b(çevir|düzelt|kısalt|uzat|yeniden yaz)\w*\b|\bfıkra\b", re.I)


def route(text):
    """'answer' (araştırarak cevap), 'write' (internetsiz yaz/çevir), 'agent' (bilgisayarda iş)."""
    if "\n[Seçili metin]\n" in text:  # bardan seçili metinle: yön sadece isteğe göre (seçili metnin içindeki kelimeler yanıltmasın)
        instr = text.split("\n[Seçili metin]\n")[0]
        r = route(instr)
        return "write" if r != "write" and re.search(r"özet|düzelt|çevir|açıkla|anlat|cevap|yanıt|kısalt|madde|yeniden yaz|iyileştir|ton", instr, re.I) else r
    t = re.sub(r"^(hey |hay )?jarvis[, ]*", "", text.strip(), flags=re.I)
    end = re.sub(r"(\s+(lütfen|hemen|jarvis|bakalım|artık))+$", "", t.strip(" .!?"), flags=re.I)
    if PC_REF.search(t) or ACT.search(end) or re.search(r"\b(hatırlat|anımsat|not al|uyandır|randevu al|sipariş ver)\w*", t, re.I):
        return "agent"
    if CREATIVE.search(t):
        return "write"
    news = re.search(r"\b(araştır|haber|fiyat|maç|skor|güncel|hava durumu|kaç)\w*", t, re.I)
    if CHAT.search(t) and not news and not (re.search(r"\bbugün", t, re.I) and ASKQ.search(t)):
        return "chat"
    if len(t.split()) <= 8 and FEEL.search(t) and not news and not ASKQ.search(t):
        return "chat"  # “bugün çok yorgunum”, “moralim bozuk” → sohbet (araçsız, hızlı)
    if ASKQ.search(t):
        return "answer"
    return "agent"


SYSTEM_QUERY = """Kullanıcının sorusunu arama motoru sorgularına çevir. Sözler sesten yazıya çevrilmiş olabilir: yazım/ses hatalarını düzelt.
Önceki konuşmaya bak: “onun”, “peki ya”, “orası” gibi atıfları açık hale getir (ör. önceki konu İstanbul ise “onun nüfusu” → “İstanbul nüfusu 2025”).
Güncel bilgi gerekiyorsa sorguya yılı ekle. SADECE şu JSON'u yaz: {"q": ["türkçe sorgu", "ikinci farklı türkçe sorgu"], "en": "english query", "soru": "sorunun düzeltilmiş, açık hali"}"""


async def plan_queries(sess, rid, text, prior, p):
    """Yapay zekâ ile sorgu planı (tek kısa çağrı, ekrana yazılmaz). Olmazsa cümleden sorgu."""
    ctx = "\n".join(f"{'Kullanıcı' if m['role'] == 'user' else 'Jarvis'}: {m['content'][:300]}" for m in prior[-4:])
    msg = (f"Önceki konuşma:\n{ctx}\n\n" if ctx else "") + f"Şimdi: {datetime.date.today():%Y-%m-%d}\nSoru: {text}"
    sess.quiet = True
    try:
        said, _, _ = await asyncio.wait_for(oa_turn(sess, rid, p, [{"role": "user", "content": msg}], tools=False, alt=True, system=SYSTEM_QUERY), 8)
        j = json.loads(re.search(r"\{.*\}", said, re.S).group(0))
        qs = [str(x).strip() for x in (j.get("q") or []) if str(x).strip()][:2]
        if j.get("en"):
            qs.append(str(j["en"]).strip())
        return qs, str(j.get("soru") or "").strip()
    except Exception as e:
        log("sorgu planı olmadı:", repr(e)[:120])
        return [], ""
    finally:
        sess.quiet = False


SYSTEM_ANSWER = """Sen JARVIS'sin: Türkçe konuşan kişisel asistan. Cevabın sesli okunur ve ekranda yazı olarak görünür.
Kullanıcının sözleri sesten yazıya çevrilmiş olabilir; ASIL ne sorduğunu anla (önceki konuşmaya bak).
DOĞRULUK kuralları (en önemlisi):
- Sadece kaynaklarda AÇIKÇA yazan bilgiyi kesin söyle. Kaynakların söylemediğini ekleme, tahmin etme, uydurma.
- Bir bilgiyi birden çok kaynak doğruluyorsa kesin söyle; tek kaynak söylüyorsa ya da kaynaklar çelişiyorsa bunu açıkça belirt.
- Kaynaklar soruyu cevaplamıyorsa “Bulduğum kaynaklarda net bir cevap yok” de; genel bilginle cevap veriyorsan bunu belirt.
- Kaynaklardaki sorulmamış ayrıntıları (yan konular, ilgisiz sayılar, tarihçe, isim listeleri) KULLANMA.
- Güncel konularda en yeni tarihli bilgiyi tercih et.
Konuşur gibi yaz: doğal, akıcı Türkçe; resmî kalıplar ve “Elbette!” gibi girişler yok. Kullanıcı Türkçe-İngilizce karışık konuşabilir.
Biçim: soruya DOĞRUDAN, sorunun istediği kadar cevap ver — genel soruya genel, kısa cevap (1–3 cümle). Kullanıcı ayrıntı/araştırma isterse en çok 6 kısa cümle.
Madde işareti, başlık, emoji, kod bloğu yok. Kaynak numarası yazma."""
SYSTEM_CHAT = """Sen JARVIS'sin: kullanıcının yakın, zeki ve esprili asistan-arkadaşı. Sesli sohbet ediyorsunuz; cevabın sesli okunur.
Bir insanla konuşur gibi doğal Türkçe konuş: kısa (1–3 cümle), sıcak, akıcı; robot gibi kalıplar (“Elbette!”, “Size nasıl yardımcı olabilirim?”) yok, her seferinde aynı başlangıç yok.
Karşındakini dinle: duygusunu fark et, gerekirse kısa bir karşı soru sor ki sohbet sürsün. Sözler sesten yazıya çevrilmiş olabilir; Türkçe-İngilizce karışık olabilir, asıl kastedileni anla.
Madde işareti, başlık, emoji yok."""
SYSTEM_WRITE = """Sen JARVIS'sin: Türkçe konuşan kişisel asistan. Kullanıcının sözleri sesten yazıya çevrilmiş olabilir; asıl ne istediğini anla.
İstenen metni (şiir, mesaj, e-posta, çeviri, düzeltme…) doğrudan yaz; açıklama ekleme. Dilini ve tonunu isteğe göre ayarla."""


async def answer(sess, rid, text, p, mode):
    """Araştırarak (ya da araştırmadan) tek seferde cevap: tarayıcı/ekran yok, tek yapay zekâ turu."""
    if sess.hprov != p or time.time() - sess.last > 3 * 3600:
        sess.hist, sess.hprov = [], p
    sess.last = time.time()
    lean = p in LEAN
    src, fixed = [], ""
    prior = [m for m in sess.hist if m.get("role") in ("user", "assistant") and isinstance(m.get("content"), str) and m["content"] != "…"][-6:]
    if mode == "answer":
        await sess.send(t="step", id=rid, sid="rs", label="Soru anlaşılıyor…", state="run", tool="web_search")
        qs, fixed = await plan_queries(sess, rid, text, prior, p)
        await sess.send(t="step", id=rid, sid="rs", label=f"İnternette aranıyor: {(qs[0] if qs else clean_q(text))[:50]}", state="run", tool="web_search")
        try:
            src = await asyncio.get_running_loop().run_in_executor(None, research, text, sess.deep, 1500 if lean else 3000, qs)
        except Exception as e:
            log("araştırma:", repr(e))
        why = ", ".join(f"{k}: {v}" for k, v in list(ENGERR.items())[:4])
        await sess.send(t="step", id=rid, sid="rs", label=(f"{len(src)} kaynak okundu" if src else f"İnternette sonuç bulunamadı ({why or 'bağlantı yok'})"),
                        state="ok" if src else "err", tool="fetch_page")
        if src:
            await sess.send(t="src", id=rid, items=[{"t": x["t"][:90], "u": x["u"], "h": x["host"]} for x in src])
    now = datetime.datetime.now()
    q = f"[Şimdi: {now:%Y-%m-%d %H:%M}]\n{text}" + (f"\n(Sorunun açık hali: {fixed})" if fixed and fixed.lower() != text.lower() else "")
    if src:
        q += "\n\nKaynaklar:\n" + sources_block(src, 1500 if lean else 3500)
    elif mode == "answer":
        q += "\n\n[İnternet araması sonuç vermedi. Güncel bilgi gerektiren bir soruysa (bugünkü maçlar, fiyatlar, haberler) TAHMİN ETME: aramanın çalışmadığını kısaca söyle. Zamansız genel bilgiyse bildiğinle cevapla.]"
    sysm = SYSTEM_ANSWER if mode == "answer" else SYSTEM_CHAT if mode == "chat" else SYSTEM_WRITE
    msgs = [{"role": "user", "content": m["content"][-1500:]} if m["role"] == "user" else {"role": "assistant", "content": m["content"][-1500:]} for m in prior]
    msgs.append({"role": "user", "content": q})
    cur, tried = p, set()
    while True:
        try:
            said, _, fin = await oa_turn(sess, rid, cur, msgs, tools=False, alt=bool(alt_prov(cur, tried)), system=sysm)
            break
        except ApiErr as e:
            nx = alt_prov(cur, tried) if e.status in (429, 410) and not getattr(e, "got", False) else None
            if not nx:
                raise
            tried.add(cur); cur = nx
            await sess.send(t="note", id=rid, nid="pv", text=f"{PNAME[p]} " + ("şu an çalışmıyor" if e.status == 410 else "ücretsiz sınırı doldu") + f", {PNAME[nx]} ile devam ediyorum.")
    sess.hist.append({"role": "user", "content": text})
    sess.hist.append({"role": "assistant", "content": said or "…"})
    return "ok"


async def oa_once(sess, rid, p, model, msgs, tools=True):
    """Bir model turu (akış) → (yazı, araç çağrıları, bitiş sebebi). tools: True (hepsi) / liste / False."""
    lean = p in LEAN
    fast = sess.quiet or getattr(sess, "fast", False)
    body = {"model": model, "messages": msgs, "stream": True, "max_tokens": 400 if sess.quiet else 400 if getattr(sess, "fast", 0) == 2 else (3000 if getattr(sess, "deep", False) else 1500) if lean else 4096}
    if tools:
        body["tools"] = tools if isinstance(tools, list) else oa_tools()
    ef = {"xhigh": "high"}.get(cfg.get("effort", "low"), cfg.get("effort", "low"))
    if "qwen3" in model and p == "groq":
        body["reasoning_format"] = "hidden"
        if fast:
            body["reasoning_effort"] = "none"
    elif p == "gemini" or "gpt-oss" in model:
        body["reasoning_effort"] = "low" if fast or not getattr(sess, "deep", False) and ef != "high" else ef
    if fast and re.search(r"qwen3|qwq|deepseek-r|r1-|magistral", model, re.I) and msgs and msgs[-1].get("role") == "user" and isinstance(msgs[-1].get("content"), str):
        msgs = msgs[:-1] + [{**msgs[-1], "content": msgs[-1]["content"] + " /no_think"}]; body["messages"] = msgs  # Qwen3: düşünmeyi kapat
    text, calls, fin, reas, got = "", {}, None, "", False
    raw = ""  # bazı modeller düşünceyi cevabın içine <think>…</think> diye yazar → kullanıcıya gösterilmez
    try:
        async for ev in sse_stream(oa_base(p) + "chat/completions", {"authorization": f"Bearer {key_of(p)}"}, body):
            if ev.get("error"):
                e = ev["error"]; raise ApiErr(int(e.get("code") or 500) if str(e.get("code", "")).isdigit() else 500, "", e.get("message", "akış hatası"))
            for ch in ev.get("choices") or []:
                d = ch.get("delta") or {}
                r = d.get("reasoning") or d.get("reasoning_content")
                if r:
                    reas += r; got = True
                    if not fast:  # hızlı cevapta düşünce ekrana dökülmez
                        await sess.send(t="note", id=rid, nid="r", text=reas[-700:])
                if d.get("content"):
                    raw += d["content"]; got = True
                    st = raw.lstrip()
                    if not (len(st) < 7 and "<think>".startswith(st)):  # “<thi…” yarım etiketi bekle
                        vis = re.sub(r"<think>.*?(?:</think>|$)", "", raw, flags=re.S).lstrip()
                        add = vis[len(text):] if vis.startswith(text) else ""
                        text = vis
                        if add and not sess.quiet:
                            await sess.send(t="delta", id=rid, text=add)
                for tc in d.get("tool_calls") or []:
                    got = True
                    c = calls.setdefault(tc.get("index", len(calls)), {"id": "", "type": "function", "function": {"name": "", "arguments": ""}})
                    if tc.get("id"):
                        c["id"] = tc["id"]
                    f = tc.get("function") or {}
                    if f.get("name") and not c["function"]["name"]:
                        c["function"]["name"] = f["name"]
                    if f.get("arguments"):
                        c["function"]["arguments"] += f["arguments"] if isinstance(f["arguments"], str) else json.dumps(f["arguments"])
                    for k, v in tc.items():  # Gemini'nin düşünce imzası (extra_content) aynen geri gönderilmeli
                        if k not in ("index", "id", "type", "function"):
                            c[k] = v
                if ch.get("finish_reason"):
                    fin = ch["finish_reason"]
    except ApiErr as e:
        e.got = got
        raise
    L = [calls[k] for k in sorted(calls)]
    for n, c in enumerate(L):
        c["id"] = c["id"] or f"call_{secrets.token_hex(4)}_{n}"
    return text, L, fin


GEMTHINK = {}  # model → 2 minimal dene, 1 low, 0 düşünme ayarı gönderme (model reddederse)


def gem_contents(msgs):
    """Ortak (OpenAI biçimli) geçmiş → Gemini'nin kendi biçimi (systemInstruction + contents)."""
    sysi, out = None, []

    def add_user(parts, fr=False):
        if out and out[-1]["role"] == "user":
            out[-1]["parts"] += parts  # art arda kullanıcı parçaları (araç sonuçları + ekran görüntüsü) tek mesajda
        else:
            out.append({"role": "user", "parts": parts})
    for m in msgs:
        r, c = m["role"], m.get("content")
        if r == "system":
            sysi = {"parts": [{"text": c}]}
        elif r == "tool":
            add_user([{"functionResponse": {"name": m.get("name") or "arac", "response": {"result": c}}}])
        elif r == "assistant":
            parts = [{"text": c}] if c and c != "…" else []
            for tc in m.get("tool_calls") or []:
                try:
                    args = json.loads(tc["function"]["arguments"] or "{}")
                except ValueError:
                    args = {}
                pt = {"functionCall": {"name": tc["function"]["name"], "args": args if isinstance(args, dict) else {}}}
                sig = ((tc.get("extra_content") or {}).get("google") or {}).get("thought_signature")
                pt["thoughtSignature"] = sig or "skip_thought_signature_validator"  # Gemini 3 imza ister; başka sağlayıcıdan gelen çağrıda imza yok
                parts.append(pt)
            out.append({"role": "model", "parts": parts or [{"text": "…"}]})
        elif isinstance(c, str):
            add_user([{"text": c}])
        else:
            parts = []
            for x in c or []:
                if x.get("type") == "text":
                    parts.append({"text": x["text"]})
                elif x.get("type") == "image_url":
                    mt, _, d = x["image_url"]["url"].partition(";base64,")
                    parts.append({"inlineData": {"mimeType": mt[5:], "data": d}})
            add_user(parts or [{"text": "…"}])
    return sysi, out


def gem_tools():
    return [{"functionDeclarations": [t["function"] for t in oa_tools()]}]


async def gem_once(sess, rid, model, msgs, tools=True):
    """Gemini'nin kendi akış yolu (x-goog-api-key başlığı; AQ. anahtarlar burada çalışır)."""
    sysi, contents = gem_contents(msgs)
    ef = cfg.get("effort", "low")
    deep = getattr(sess, "deep", False)
    fast = getattr(sess, "fast", False)
    think = {"includeThoughts": not fast}
    hi = ef in ("high", "xhigh") and not fast
    if model.startswith("gemini-3") and GEMTHINK.get(model, 2):
        think["thinkingLevel"] = "minimal" if sess.quiet or fast else "high" if hi else "medium" if (deep or ef == "medium") else "low"
    elif "flash" in model:
        think["thinkingBudget"] = 0 if sess.quiet or fast else -1 if hi else 2048 if deep else 512  # biraz düşünme: ne kastedildiğini anlamak için  # 2.x Flash: kısa işte düşünme yok (hızlı, ucuz)
    body = {"contents": contents, "generationConfig": {"maxOutputTokens": 8192 if (deep or hi) else 4096, "thinkingConfig": think}}
    if tools:
        body["tools"] = [{"functionDeclarations": [t["function"] for t in tools]}] if isinstance(tools, list) else gem_tools()
    if sysi:
        body["systemInstruction"] = sysi
    text, calls, fin, reas, got = "", [], None, "", False
    try:
        async for ev in sse_stream(f"{oa_base('gemini')}models/{model}:streamGenerateContent?alt=sse", {"x-goog-api-key": key_of("gemini")}, body):
            if ev.get("error"):
                e = ev["error"]; raise ApiErr(int(e.get("code") or 500), str(e.get("status") or ""), e.get("message", "akış hatası"))
            br = (ev.get("promptFeedback") or {}).get("blockReason")
            if br:
                raise ApiErr(400, "blocked", f"istek engellendi ({br})")
            for cand in ev.get("candidates") or []:
                for part in (cand.get("content") or {}).get("parts") or []:
                    if part.get("thought"):
                        if part.get("text"):
                            reas += part["text"]; got = True
                            if not sess.quiet:
                                await sess.send(t="note", id=rid, nid="r", text=reas[-700:])
                    elif "functionCall" in part:
                        got = True
                        fc = part["functionCall"]
                        c = {"id": fc.get("id") or f"call_{secrets.token_hex(4)}", "type": "function",
                             "function": {"name": fc.get("name", ""), "arguments": json.dumps(fc.get("args") or {}, ensure_ascii=False)}}
                        if part.get("thoughtSignature"):
                            c["extra_content"] = {"google": {"thought_signature": part["thoughtSignature"]}}
                        calls.append(c)
                    elif part.get("text"):
                        text += part["text"]; got = True
                        if not sess.quiet:
                            await sess.send(t="delta", id=rid, text=part["text"])
                fr = cand.get("finishReason")
                if fr:
                    fin = "length" if fr == "MAX_TOKENS" else "stop" if fr == "STOP" else fr.lower()
    except ApiErr as e:
        e.got = got
        raise
    return text, calls, fin



SLOW = {}  # model → dakikalık sınıra takıldığı an (kısa süre o modeli atla, beklemeden diğerine geç)


def sys_for(p):
    return SYSTEM_LEAN if p in LEAN else SYSTEM_FREE


def oa_msgs(p, hist, system=None):
    """Geçmişi sağlayıcıya göre hazırla: OpenAI uyumlularda Gemini'ye özel alanlar (düşünce imzası) gönderilmez."""
    out = [{"role": "system", "content": system or sys_for(p)}]
    mid = (lambda x: hashlib.md5(str(x).encode()).hexdigest()[:9]) if p == "mistral" else (lambda x: x)  # Mistral: kimlik tam 9 harf/rakam olmalı
    for m in hist:
        if p == "mistral" and m.get("tool_calls"):
            m = {**m, "tool_calls": [{**c, "id": mid(c["id"])} for c in m["tool_calls"]]}
        if p == "mistral" and m.get("role") == "tool":
            m = {**m, "tool_call_id": mid(m.get("tool_call_id"))}
        if p != "gemini" and m.get("tool_calls"):
            m = {**m, "tool_calls": [{"id": c["id"], "type": "function", "function": c["function"]} for c in m["tool_calls"]]}
        if p != "gemini" and m.get("role") == "tool" and "name" in m:
            m = {k: v for k, v in m.items() if k != "name"}
        out.append(m)
    return out


async def oa_turn(sess, rid, p, hist, tools=True, alt=False, system=None):
    """alt=True: başka ücretsiz sağlayıcı hazır → sınırda beklemek yerine hemen 429 ver (ajan oraya geçer)."""
    key = key_of(p)
    waited, gone = 0.0, False
    msgs = oa_msgs(p, hist, system)
    if tools is True:
        tools = sess.tl or lean_tools("", sess.deep, FREE[p]["vision"], p in LEAN)
    for attempt in range(8):
        models = await model_list(p, key)
        if not models:
            raise ApiErr(410, "gone", "çalışan model kalmadı") if gone else ApiErr(429, "quota", "ücretsiz günlük kota bitti")
        # güçlü (Pro) model sadece Ayarlar'da “yüksek” seçiliyse: ücretsiz sınırı çok düşük, sürekli bekletiyordu
        strong = [m for m in PRO.get(p, []) if time.time() - BADM.get(p + "|" + m, 0) > 3 * 3600] if cfg.get("effort") in ("high", "xhigh") else []
        free = [m for m in strong + models if time.time() - SLOW.get(p + "|" + m, 0) > 65]
        model = (free or strong or models)[0]
        sess.model = model
        try:
            return await (gem_once(sess, rid, model, msgs, tools) if p == "gemini" else oa_once(sess, rid, p, model, msgs, tools))
        except ApiErr as e:
            msg = str(e)
            if getattr(e, "got", False) or e.status == 401:
                raise
            if p == "gemini" and e.status == 400 and re.search(r"thinking", msg, re.I):
                GEMTHINK[model] = GEMTHINK.get(model, 2) - 1; continue  # “minimal” desteklenmiyorsa low, o da değilse ayarsız
            if e.status == 413:
                BADM[p + "|" + model] = time.time() - 3 * 3600 + 600; continue  # istek bu modelin dakikalık sınırından büyük → 10 dk başka model
            if e.status in (404, 410) or (e.status in (400, 403, 422) and re.search(r"model|not found|not supported|does not exist|decommission|end of life|deprecated", msg, re.I)):
                BADM[p + "|" + model] = time.time(); gone = True; continue  # bu model yok/emekli (410)/ücretsiz değil → sıradaki
            if e.status == 429:
                w = e.retry or float((re.search(r"(?:retry in|try again in)\s*([\d.]+)\s*s", msg, re.I) or [0, 0])[1] or 0)
                if re.search(r"limit:\s*0\b|per ?day|PerDay|daily|TPD|RPD", msg) or w > 40 or model in PRO.get(p, []):
                    BADM[p + "|" + model] = time.time(); continue  # bu modelin ücretsiz kotası bitti → başka model
                SLOW[p + "|" + model] = time.time()
                if any(time.time() - SLOW.get(p + "|" + m, 0) > 65 for m in models if m != model):
                    continue  # dakikalık sınır: beklemeden sıradaki modelle devam
                if alt:
                    raise ApiErr(429, "rate", "dakikalık sınır doldu")
                w = min(max(w, 3.0), 20.0)
                if waited + w > 45:
                    raise ApiErr(429, "rate", "ücretsiz dakikalık sınır doldu")
                waited += w
                await sess.send(t="step", id=rid, sid=f"q{attempt}", label=f"Ücretsiz sınır doldu, {int(w)} sn bekleniyor", state="run")
                await asyncio.sleep(w)
                await sess.send(t="step", id=rid, sid=f"q{attempt}", label="Devam ediliyor", state="ok")
                continue
            if e.status >= 500:
                await asyncio.sleep(1.5 * (attempt + 1)); continue
            raise
        except (urllib.error.URLError, TimeoutError, ConnectionError):
            if attempt >= 2:
                raise
            await asyncio.sleep(1.5)
    raise ApiErr(410, "gone", "çalışan model bulunamadı") if gone else ApiErr(429, "quota", "ücretsiz kullanım sınırı doldu")


def alt_prov(cur, tried):
    return next((q for q in FREE if q != cur and q not in tried and key_of(q)), None)


def oa_trim_tools(hist, keep=4, size=500):
    """Son birkaç mesaj dışındaki uzun araç çıktılarını kısalt (sayfa dökümleri her istekte yeniden gönderilip yavaşlatmasın)."""
    for m in hist[:-keep]:
        if m.get("role") == "tool" and isinstance(m.get("content"), str) and len(m["content"]) > size:
            m["content"] = m["content"][:size] + " …(kısaltıldı)"


def oa_trim_images(hist, keep=1):
    """Eski ekran görüntülerini geçmişten çıkar (her istekte yeniden gönderilmesin)."""
    idx = [i for i, m in enumerate(hist) if isinstance(m.get("content"), list) and any(c.get("type") == "image_url" for c in m["content"])]
    for i in idx[:-keep]:
        hist[i] = {"role": "user", "content": "(eski ekran görüntüsü)"}


async def oa_agent(sess: Session, rid, text, p):
    if MOCK and not (os.environ.get("JARVIS_OA_URL") or os.environ.get("JARVIS_GEM_URL")):
        return await mock_agent(sess, rid, text)
    if not key_of(p):
        await sess.send(t="error", id=rid, msg=f"{PNAME[p]} anahtarı yok. Jarvis ekranındaki Ayarlar'dan ücretsiz anahtar ekle.")
        return "err"
    if sess.hprov != p or time.time() - sess.last > 3 * 3600:
        sess.hist, sess.hprov = [], p
        sess.n0 = 0
    elif len(sess.hist) > 80:  # uzun sohbet: eski kısmı at, son konuşmalar kalsın (kullanıcı mesajı sınırından kes)
        cut = next((i for i in range(len(sess.hist) - 40, len(sess.hist)) if sess.hist[i].get("role") == "user" and isinstance(sess.hist[i].get("content"), str)), 0)
        sess.hist = sess.hist[cut:]; sess.n0 = 0
    sess.last = time.time()
    sess.hist.append({"role": "user", "content": ctx_for(sess) + "\n" + text})
    cur, tried = p, set()
    vision = FREE[cur]["vision"]
    sess.tl = lean_tools(text, sess.deep, vision, cur in LEAN)
    t0, seen, wrap = time.time(), {}, False
    budget = 360 if sess.deep else 150  # saniye: bunu aşınca araç bırakılır, yapılanlar özetlenir
    for _turn in range(14):
        oa_trim_images(sess.hist); oa_trim_tools(sess.hist)
        if wrap:
            sess.hist.append({"role": "user", "content": "[Sistem: bu iş çok uzadı. Araç kullanma; şu ana kadar ne yaptığını ve ne kaldığını 2-3 cümleyle söyle.]"})
        while True:
            try:
                said, calls, fin = await oa_turn(sess, rid, cur, sess.hist, tools=not wrap, alt=bool(alt_prov(cur, tried)))
                break
            except ApiErr as e:
                nx = alt_prov(cur, tried) if e.status in (429, 410) and not getattr(e, "got", False) else None
                if not nx:
                    raise
                tried.add(cur)
                await sess.send(t="note", id=rid, nid="pv", text=f"{PNAME[cur]} " + ("şu an çalışmıyor" if e.status == 410 else "ücretsiz sınırı doldu") + f", {PNAME[nx]} ile devam ediyorum.")
                log(f"sağlayıcı geçişi: {cur} → {nx}")
                cur, vision = nx, FREE[nx]["vision"]
                sess.tl = lean_tools(text, sess.deep, vision, cur in LEAN)
        if wrap:
            calls = []
        msg = {"role": "assistant"}
        if said:
            msg["content"] = said
        if calls:
            msg["tool_calls"] = calls
        if not said and not calls:
            msg["content"] = "…"
        sess.hist.append(msg)
        if not calls:
            return "ok"
        if fin == "length":
            await sess.send(t="error", id=rid, msg="Yanıt yarıda kesildi.")
            return "err"
        imgs = []
        for c in calls:
            sig = c["function"]["name"] + c["function"]["arguments"]
            seen[sig] = seen.get(sig, 0) + 1
            if seen[sig] >= 3:
                wrap = True  # aynı adımı üçüncü kez deniyor: döngüye girdi
        if time.time() - t0 > budget or _turn >= 12:
            wrap = True
        for c in calls:
            name = c["function"]["name"]
            res = {"role": "tool", "tool_call_id": c["id"], "name": name}  # name: Gemini'ye çevirirken gerekli (diğerlerine gönderilmez, oa_msgs)
            try:
                a = json.loads(c["function"]["arguments"] or "{}")
            except ValueError:
                sess.hist.append({**res, "content": json.dumps({"INVALID_JSON": c["function"]["arguments"]}, ensure_ascii=False)})
                continue
            a = a if isinstance(a, dict) else {}
            lbl = step_label(name, a) if name != "web_search" else f"İnternette aranıyor: {str(a.get('query', ''))[:60]}"
            await sess.send(t="step", id=rid, sid=c["id"], label=lbl, state="run", tool=name)
            try:
                check_input(name, a)
                if name == "web_search":
                    out = await asyncio.get_running_loop().run_in_executor(None, ddg, a["query"])
                else:
                    out = await run_tool(sess, rid, name, a)
                if isinstance(out, list):  # ekran görüntüsü
                    if vision:
                        imgs.append(out[0]["source"]); out = "Ekran görüntüsü alındı, aşağıda."
                    else:
                        out = f"{PNAME[cur]} ekranı göremiyor. Masaüstü yerine tarayıcı araçlarını (browser_*) ya da open_target/press_keys kullan."
                sess.hist.append({**res, "content": str(out)[:8000]})
                await sess.send(t="step", id=rid, sid=c["id"], label=lbl, state="ok", tool=name)
            except asyncio.CancelledError:
                raise
            except Exception as e:
                sess.hist.append({**res, "content": f"Hata: {e}"[:1500]})
                await sess.send(t="step", id=rid, sid=c["id"], label=lbl + f" — olmadı: {str(e)[:80]}", state="err", tool=name)
        for src in imgs:
            sess.hist.append({"role": "user", "content": [{"type": "text", "text": "Ekran görüntüsü (click koordinatları bu görüntüye göre):"},
                                                          {"type": "image_url", "image_url": {"url": f"data:{src['media_type']};base64,{src['data']}"}}]})
    return "ok"



async def handle_say(sess: Session, rid, text):
    t0 = time.perf_counter()
    sess.n0 = len(sess.hist)
    try:
        loop = asyncio.get_running_loop()
        if re.fullmatch(r"(?:jarvis[, ]*)?(tekrarla|bir daha(?: yap)?|aynısını(?: tekrar)? yap|tekrar yap|son komutu tekrarla)[.!]?", text.strip().lower()) and LASTCMD[0]:
            text = LASTCMD[0]
            await sess.send(t="note", id=rid, nid="r", text="Tekrar: " + text)
        else:
            LASTCMD[0] = text
        kind, val = await loop.run_in_executor(None, alias_cmd, text)
        fx = ""
        if kind == "set":
            q = val
        elif kind == "run":
            await sess.send(t="note", id=rid, nid="a", text="Kısayol: " + val)
            q = await loop.run_in_executor(None, run_parts, val)
            if not q:
                text = val  # hızlı yoldan yapılamayan parça var → yapay zekâ hepsini yapsın
        else:
            q = await loop.run_in_executor(None, quick, text)
        if isinstance(q, dict) and q.get("ask"):  # hızlı yol ama onay gerekiyor (ör. çöpe atma, çok sayıda dosya)
            ok = await sess.ask(rid, q["ask"], q.get("detail", ""))
            q = (await loop.run_in_executor(None, q["do"])) if ok else "Tamam, hiçbir şeye dokunmadım."
        if isinstance(q, tuple):
            q, fx = q
        if q:
            await sess.send(t="quick", id=rid, text=q, fx=fx, ms=int((time.perf_counter() - t0) * 1000))
            log(f"hızlı ({int((time.perf_counter() - t0) * 1000)} ms):", text, "→", q)
            sess.hist.append({"role": "user", "content": f"{text}\n[Bu komut hızlı yoldan yapıldı: {q}]"})
            sess.hist.append({"role": "assistant", "content": q})
            return
        p = prov()
        sess.deep = is_deep(text)
        if sess.deep:
            await sess.send(t="note", id=rid, nid="d", text="Derin düşünüyor…")
        log(f"ajan ({PNAME[p]}{', derin' if sess.deep else ''}):", text)
        mode = route(text) if p != "claude" else "agent"
        # sohbet/kısa soru: düşünmeden, hemen; bilgisayarda iş: sadece zor işte ya da Ayarlar'da “Derin” seçiliyse düşünür
        sess.fast = 2 if mode == "chat" else 1 if mode != "agent" and not sess.deep or not sess.deep and cfg.get("effort", "low") not in ("high", "xhigh") else 0
        if mode != "agent" and (not MOCK or os.environ.get("JARVIS_OA_URL") or os.environ.get("JARVIS_GEM_URL")):
            log("yol:", mode)
            r = await answer(sess, rid, text, p, mode)
        else:
            r = await (agent(sess, rid, text) if p == "claude" else oa_agent(sess, rid, text, p))
        if r != "ok":
            del sess.hist[sess.n0:]  # yarım kalan tur: geçmiş tutarlı kalsın
        await sess.send(t="done", id=rid, r=r)
    except asyncio.CancelledError:
        del sess.hist[sess.n0:]
        await sess.send(t="done", id=rid, r="stopped")
        raise
    except Exception as e:
        del sess.hist[sess.n0:]
        msg = str(e)
        if isinstance(e, ApiErr):
            n = PNAME[prov()]
            msg = {401: (f"Google bu anahtarı kabul etmedi (yeni “AQ.” anahtarlarda bazı hesaplarda oluyor). AI Studio'da yeni bir anahtar oluştur; olmazsa Ayarlar'dan Groq'u seç."
                         if "ACCESS_TOKEN_TYPE" in str(e) else f"{n} anahtarı geçersiz. Ayarlar'dan yeniden gir."), 403: f"{n} anahtarının bu modele izni yok.",
                   429: f"{n} ücretsiz kullanım sınırı doldu; biraz sonra tekrar dene ya da Ayarlar'dan başka ücretsiz sağlayıcı seç."
                   if prov() != "claude" else "Çok sık istek; birkaç saniye sonra tekrar dene.",
                   410: f"{n}'da denediğim modellerin hepsi emekliye ayrılmış; Ayarlar'dan başka bir sağlayıcı seç ya da “kendini dene” de.",
                   529: f"{n} şu an çok yoğun; biraz sonra tekrar dene."}.get(e.status, f"{n} hatası ({e.status}): {e}")
            if prov() == "openrouter" and e.status in (402, 403) and re.search(r"limit|credit|balance|key", str(e), re.I):
                msg = ("OpenRouter anahtarın harcama sınırı yüzünden reddetti. Jarvis orada sadece ücretsiz modelleri kullanır; "
                       "anahtarın sınırını boş bırak ya da 0,01 $ yap (hesabına para yüklemediysen zaten çekilemez).")
            elif e.status == 400 and re.search(r"credit|balance", str(e), re.I):
                msg = "Anthropic hesabında kredi kalmamış."
        elif isinstance(e, (urllib.error.URLError, ConnectionError, TimeoutError)):
            msg = "İnternete ya da Claude'a bağlanılamadı."
        log("HATA:", repr(e))
        await sess.send(t="error", id=rid, msg=msg[:300])
        await sess.send(t="done", id=rid, r="err")


# ───────────────────────── sesten yazıya (tarayıcının konuşma tanıması çalışmazsa) ─────────────────────────
# Arayüz sesi 16 kHz WAV olarak gönderir → Groq Whisper (ücretsiz, hızlı) ya da Gemini (ücretsiz) yazıya çevirir.
GROQ_STT = os.environ.get("JARVIS_STT_URL", "https://api.groq.com/openai/v1/audio/transcriptions")


def stt_provs():
    return [p for p in ("groq", "gemini") if key_of(p)]


def stt_groq(wav):
    b = "----jarvis" + secrets.token_hex(8)
    head = "".join(f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n' for k, v in
                   (("model", "whisper-large-v3-turbo"), ("response_format", "json"), ("temperature", "0"),
                    ("prompt", "Türkçe konuşma; arada İngilizce kelimeler ve adlar olabilir: Hurricane, YouTube, Spotify, Netflix, Google, playlist, Premier League.")))
    body = head.encode() + f'--{b}\r\nContent-Disposition: form-data; name="file"; filename="ses.wav"\r\nContent-Type: audio/wav\r\n\r\n'.encode() + wav + f"\r\n--{b}--\r\n".encode()
    req = urllib.request.Request(GROQ_STT, data=body, headers={"authorization": f"Bearer {key_of('groq')}", "content-type": f"multipart/form-data; boundary={b}", "user-agent": UA})
    return (json.loads(urllib.request.urlopen(req, timeout=40).read()).get("text") or "").strip()


def stt_gemini(b64, model):
    body = {"contents": [{"role": "user", "parts": [{"inlineData": {"mimeType": "audio/wav", "data": b64}},
            {"text": "Bu ses kaydında konuşulanı kelimesi kelimesine yaz. Konuşma çoğunlukla Türkçe ama İngilizce kelimeler, şarkı/film/yer adları olabilir: İngilizce kelimeyi İngilizce yazımıyla yaz (ör. 'hurricane', 'Harry Kane' değil, bağlama bak). Tamamen İngilizce konuşulursa İngilizce yaz. Sadece söylenen metni ver; açıklama, tırnak, etiket ekleme. Anlaşılır konuşma yoksa hiçbir şey yazma."}]}],
            "generationConfig": {"temperature": 0, "maxOutputTokens": 2048}}
    req = urllib.request.Request(f"{oa_base('gemini')}models/{model}:generateContent", data=json.dumps(body).encode(),
                                 headers={"x-goog-api-key": key_of("gemini"), "content-type": "application/json", "user-agent": UA})
    j = json.loads(urllib.request.urlopen(req, timeout=40).read())
    return "".join(p.get("text", "") for c in j.get("candidates") or [] for p in (c.get("content") or {}).get("parts") or [] if not p.get("thought")).strip()


async def handle_stt(sess, m):
    sid = m.get("id") or ""
    try:
        raw = base64.b64decode(m.get("b64") or "", validate=False)
    except Exception:
        raw = b""
    if MOCK and not os.environ.get("JARVIS_STT_URL"):
        await sess.send(t="stt", id=sid, text="saat kaç", via="sahte"); return
    if len(raw) < 2000:
        await sess.send(t="stt", id=sid, err="Ses gelmedi."); return
    loop, last = asyncio.get_running_loop(), ""
    for p in stt_provs():
        try:
            if p == "groq":
                txt = await loop.run_in_executor(None, stt_groq, raw)
            else:
                ms = [x for x in await model_list("gemini", key_of("gemini")) if "pro" not in x] or ["gemini-2.5-flash"]
                txt = await loop.run_in_executor(None, stt_gemini, m.get("b64"), ms[0])
            await sess.send(t="stt", id=sid, text=txt, via=PNAME[p]); return
        except urllib.error.HTTPError as e:
            last = f"{PNAME[p]} {e.code}"
        except Exception as e:
            last = f"{PNAME[p]}: {str(e)[:60]}"
    await sess.send(t="stt", id=sid, err=("Sesini yazıya çeviremedim (" + last + ")." if last else
                                          "Sesini yazıya çevirmek için Ayarlar'dan ücretsiz Gemini ya da Groq anahtarı ekle."))


# ───────────────────────── DOĞAL SES (Microsoft Edge “Sesli oku” sinir ağı sesleri: tr-TR Emel / Ahmet) ─────────────────────────
# Tarayıcının Türkçe sesi robot gibi. Edge'in ücretsiz doğal sesleri: WebSocket + Sec-MS-GEC jetonu (yöntem: açık kaynak
# edge-tts projesi, drm.py — birebir aktarıldı). Çalışmazsa arayüz kendiliğinden tarayıcı sesine döner.
from functools import lru_cache
EDGE_TOKEN = "6A5AA1D4EAFF4E9FB37E23D68491D6F4"
EDGE_VER = "143.0.3650.75"
EDGE_SKEW = [0.0]
_U32_MASK = 0xFFFFFFFF
_SHA256_INITIAL = (0x6A09E667, 0xBB67AE85, 0x3C6EF372, 0xA54FF53A, 0x510E527F, 0x9B05688C, 0x1F83D9AB, 0x5BE0CD19)
_SHA256_ROUND_CONSTANTS = (
    0x428A2F98, 0x71374491, 0xB5C0FBCF, 0xE9B5DBA5, 0x3956C25B, 0x59F111F1, 0x923F82A4, 0xAB1C5ED5, 0xD807AA98, 0x12835B01, 0x243185BE, 0x550C7DC3,
    0x72BE5D74, 0x80DEB1FE, 0x9BDC06A7, 0xC19BF174, 0xE49B69C1, 0xEFBE4786, 0x0FC19DC6, 0x240CA1CC, 0x2DE92C6F, 0x4A7484AA, 0x5CB0A9DC, 0x76F988DA,
    0x983E5152, 0xA831C66D, 0xB00327C8, 0xBF597FC7, 0xC6E00BF3, 0xD5A79147, 0x06CA6351, 0x14292967, 0x27B70A85, 0x2E1B2138, 0x4D2C6DFC, 0x53380D13,
    0x650A7354, 0x766A0ABB, 0x81C2C92E, 0x92722C85, 0xA2BFE8A1, 0xA81A664B, 0xC24B8B70, 0xC76C51A3, 0xD192E819, 0xD6990624, 0xF40E3585, 0x106AA070,
    0x19A4C116, 0x1E376C08, 0x2748774C, 0x34B0BCB5, 0x391C0CB3, 0x4ED8AA4A, 0x5B9CCA4F, 0x682E6FF3, 0x748F82EE, 0x78A5636F, 0x84C87814, 0x8CC70208,
    0x90BEFFFA, 0xA4506CEB, 0xBEF9A3F7, 0xC67178F2)
_SHA256_STATE = (0xFD9FBEA2, 0x91243CE7, 0xBE499094, 0xCD2E1E0A, 0x6C006F49, 0x04BD35AB, 0xFEB0A7E4, 0x03EFFBD2)
_SHA256_SCHEDULE = (0xEB24BF9E, 0x1558691F, 0xA0C09EE2, 0x0CFA32BA, 0xA622EE8C, 0xD1DD9491, 0xC0DD25A0, 0xF9E70AB6, 0xF0C31573, 0x7058CE4E,
                    0x7188E606, 0x00E5AB33, 0xD258B060, 0x72766564)
_SHA256_ADJUSTMENT = 0xC9DC06A7
_SHA256_SIGMA0_ADJUSTMENT = 0x059C0B80
_SHA256_SIGMA1_ADJUSTMENT = 0x000B92C0
_CS64_COEFFICIENTS = ((0xE82E91B1, 0xB32700D0), (0x44DE24C6, 0x88DFF51D), (0x3BEB65BC, 0x29514038), (0xC89C5933, 0xB328CBDF), (0x8D1EC211, 0xD405B4D5),
                      (0x314EF5D5, 0x26E55F3C), (0xE92491B1, 0x607801C6), (0xF0A5B9D5, 0x82B2C1FB), (0x06064CF3, 0xFA51A3DA), (0xDA79FA60, 0x207CC464),
                      (0xBED20560, 0x3C3C74F3), (0x89F9C9F8, 0xD2D14B61), (0x35FA38C6, 0xBB04A2C1), (0xCB49E3C6, 0xC5626167))
_CS64_FACTOR = 0x82893933
_CS64_ADJUSTMENT0 = 0xF2F90B1A
_CS64_ADJUSTMENT1 = 0x0B1A0000
_SHA256_BLOCK_CONSTANTS = (*_SHA256_ROUND_CONSTANTS[:14], _SHA256_ADJUSTMENT, *_SHA256_ROUND_CONSTANTS[15:])


def _rol16(v):
    v &= _U32_MASK
    return ((v << 16) | (v >> 16)) & _U32_MASK


def _words_le4_even(data):
    padded = data + b"\x00" * ((-len(data)) % 4)
    if not padded:
        return []
    words = list(struct.unpack(f"<{len(padded) // 4}I", padded))
    if len(words) % 2:
        words.append(0)
    return words


def _sigma0(v):
    return ((v >> 7) ^ (v << 25) ^ (v >> 18) ^ (v << 14) ^ (v >> 3)) & _U32_MASK


def _sigma1(v):
    return ((v >> 17) ^ (v << 15) ^ (v >> 19) ^ (v << 13) ^ (v >> 10)) & _U32_MASK


def _sha256_rounds(state, words, first_round=0):
    """Standart SHA-256 turları (edge-tts'in hızlandırılmış hâliyle aynı sonuç); first_round=14 → değişik sabit."""
    a, b, c, d, e, f, g, h = state
    K = _SHA256_BLOCK_CONSTANTS if first_round == 14 else _SHA256_ROUND_CONSTANTS
    M = _U32_MASK
    rotr = lambda x, n: ((x >> n) | (x << (32 - n))) & M
    for i in range(first_round, 64):
        S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)
        ch = g ^ (e & (f ^ g))
        t1 = (h + S1 + ch + K[i] + words[i]) & M
        S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)
        maj = (a & b) | (c & (a | b))
        t2 = (S0 + maj) & M
        a, b, c, d, e, f, g, h = (t1 + t2) & M, a, b, c, (d + t1) & M, e, f, g
    return a, b, c, d, e, f, g, h


def _expand_sha256_schedule(words, first_word=16):
    for i in range(first_word, 64):
        x, y = words[i - 2], words[i - 15]
        s1 = (x >> 17) ^ (x << 15) ^ (x >> 19) ^ (x << 13) ^ (x >> 10)
        s0 = (y >> 7) ^ (y << 25) ^ (y >> 18) ^ (y << 14) ^ (y >> 3)
        words.append((s1 + words[i - 7] + s0 + words[i - 16]) & _U32_MASK)


@lru_cache(maxsize=1)
def _sha256_init(data):
    M = _U32_MASK
    words = [0] * 14 + [int.from_bytes(data[:3], "big")]
    words.append(int.from_bytes(data[3:7], "big"))
    for i in range(16, 30):
        v = _SHA256_SCHEDULE[i - 16]
        if i - 2 >= 14:
            v += (_sigma1(words[i - 2]) ^ _SHA256_SIGMA1_ADJUSTMENT) if i == 16 else _sigma1(words[i - 2])
        if i - 7 >= 14:
            v += words[i - 7]
        if i - 15 >= 14:
            v += (_sigma0(words[i - 15]) ^ _SHA256_SIGMA0_ADJUSTMENT) if i == 29 else _sigma0(words[i - 15])
        words.append(v & M)
    words.append((_sigma1(words[28]) + words[23] + _sigma0(words[15]) + words[14] + _SHA256_ADJUSTMENT - _SHA256_ROUND_CONSTANTS[14]) & M)
    _expand_sha256_schedule(words, 31)
    working = _sha256_rounds(_SHA256_STATE, words, 14)
    return tuple((x + y) & M for x, y in zip(_SHA256_INITIAL, working))


def _sha256_digest(data):
    M = _U32_MASK
    length = 57 + len(data)
    padded = data[7:] + b"\x80" + b"\x00" * ((55 - length) % 64)
    padded += struct.pack(">Q", length * 8)
    st = _sha256_init(data[:7])
    for off in range(0, len(padded), 64):
        words = list(struct.unpack(">16I", padded[off:off + 64]))
        _expand_sha256_schedule(words)
        working = _sha256_rounds(st, words)
        st = tuple((x + y) & M for x, y in zip(st, working))
    return struct.pack(">8I", *st)


def _cs64_digest(data, digest):
    M = _U32_MASK
    key_a, key_b = struct.unpack_from("<II", digest)
    key_a |= 1
    key_b |= 1
    factors = ((key_a * _CS64_FACTOR) & M, (key_b * _CS64_FACTOR) & M)
    terms = [(co * factors[i % 2]) & M for i, (co, _) in enumerate(_CS64_COEFFICIENTS)]
    offsets = [o for _, o in _CS64_COEFFICIENTS]
    for i, word in enumerate(_words_le4_even(b"\x00" + data)):
        term = word * (key_a if i % 2 == 0 else key_b)
        offset = _rol16(word) * (0xEF0569FB if i % 2 == 0 else 0xC31713DB)
        if i == 0:
            term += _CS64_ADJUSTMENT0 * factors[0]
            offset += _CS64_ADJUSTMENT1
        terms.append(term & M)
        offsets.append(offset & M)
    swap_acc = swap_last = state = acc = 0
    for i in range(0, len(terms), 2):
        x, y = terms[i], terms[i + 1]
        t = _rol16((offsets[i] + x) & M)
        q = (t * 0x76F50F34) & M
        swap_acc += (_rol16(q) * 0xC3EFEA97 + q) & M
        t = _rol16((offsets[i + 1] + y) & M)
        q = (t * 0x1881CE3C) & M
        swap_last = (_rol16(q) * 0x35BD1EC9 + q) & M
        swap_acc = (swap_acc + swap_last) & M
        state = (state * key_a + x) & M
        state = (_rol16(state) * 0xCF98B111) & M
        state = (_rol16(state) * 0x87085B9F) & M
        state = (_rol16(state) * 0x12CEB96D) & M
        state = (_rol16(state) * 0x257E1D83) & M
        acc += state
        t = (state * key_b + y) & M
        t = (_rol16(t) * 0xA27416F5) & M
        t = (_rol16(t) * 0xD38396FF) & M
        state = (_rol16((_rol16(t) * 0x7C932B89) & M) * 0xBFA49F69) & M
        acc = (acc + state) & M
    return swap_last ^ state, swap_acc ^ acc


def edge_gec():
    ticks = time.time() + EDGE_SKEW[0] + 11644473600
    ticks -= ticks % 300
    ticks *= 1e9 / 100
    data = f"{ticks:.0f}{EDGE_TOKEN}".encode("ascii")
    digest = _sha256_digest(data)
    cs64 = struct.pack("<II", *_cs64_digest(data, digest)).hex().upper()
    return f"{cs64}-{digest.hex().upper()}"


def xml_esc(t):
    return t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("'", "&apos;").replace('"', "&quot;")


EDGE_OK = [None]  # None bilinmiyor · True çalışıyor · False (sebep) çalışmıyor


async def edge_tts(text, voice="tr-TR-EmelNeural", rate="+0%", pitch="+0Hz"):
    """Metni doğal sesle seslendir → mp3 baytları. Saat kayması 403'ünde sunucu saatine göre bir kez yeniden dener."""
    import ssl, uuid, email.utils
    host = "speech.platform.bing.com"
    major = EDGE_VER.split(".")[0]
    for attempt in range(2):
        path = (f"/consumer/speech/synthesize/readaloud/edge/v1?TrustedClientToken={EDGE_TOKEN}&ConnectionId={uuid.uuid4().hex}"
                f"&Sec-MS-GEC={edge_gec()}&Sec-MS-GEC-Version=2-{EDGE_VER}")
        r, w = await asyncio.wait_for(asyncio.open_connection(host, 443, ssl=ssl.create_default_context(), server_hostname=host), 8)
        try:
            key = base64.b64encode(os.urandom(16)).decode()
            w.write((f"GET {path} HTTP/1.1\r\nHost: {host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {key}\r\n"
                     f"Sec-WebSocket-Version: 13\r\nPragma: no-cache\r\nCache-Control: no-cache\r\nOrigin: chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold\r\n"
                     f"User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/{major}.0.0.0 Safari/537.36 Edg/{major}.0.0.0\r\n"
                     f"Accept-Language: en-US,en;q=0.9\r\nCookie: muid={secrets.token_hex(16).upper()};\r\n\r\n").encode())
            await w.drain()
            head = (await asyncio.wait_for(r.readuntil(b"\r\n\r\n"), 8)).decode("latin-1")
            if " 101 " not in head.split("\r\n")[0]:
                code = head.split("\r\n")[0]
                m = re.search(r"(?im)^date:\s*(.+)$", head)
                if " 403 " in code and m and attempt == 0:
                    try:
                        EDGE_SKEW[0] += email.utils.parsedate_to_datetime(m.group(1).strip()).timestamp() - (time.time() + EDGE_SKEW[0])
                        continue
                    except Exception:
                        pass
                raise RuntimeError("doğal ses reddedildi: " + code[:40])
            ts = time.strftime("%a %b %d %Y %H:%M:%S GMT+0000 (Coordinated Universal Time)", time.gmtime())
            cfgm = (f"X-Timestamp:{ts}\r\nContent-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n"
                    '{"context":{"synthesis":{"audio":{"metadataoptions":{"sentenceBoundaryEnabled":"false","wordBoundaryEnabled":"false"},'
                    '"outputFormat":"audio-24khz-48kbitrate-mono-mp3"}}}}\r\n')
            ssml = (f"X-RequestId:{uuid.uuid4().hex}\r\nContent-Type:application/ssml+xml\r\nX-Timestamp:{ts}Z\r\nPath:ssml\r\n\r\n"
                    f"<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'><voice name='{voice}'>"
                    f"<prosody pitch='{pitch}' rate='{rate}' volume='+0%'>{xml_esc(text)}</prosody></voice></speak>")
            w.write(ws_frame(1, cfgm.encode(), True)); w.write(ws_frame(1, ssml.encode(), True)); await w.drain()
            audio = bytearray()
            while True:
                op, d = await asyncio.wait_for(ws_recv(r, w, True), 12)
                if op == 2 and len(d) >= 2:
                    hl = struct.unpack(">H", d[:2])[0]
                    if b"Path:audio" in d[2:2 + hl]:
                        audio += d[2 + hl:]
                elif op == 1 and b"Path:turn.end" in d:
                    break
                elif op == 8:
                    break
            if not audio:
                raise RuntimeError("doğal ses boş döndü")
            EDGE_OK[0] = True
            return bytes(audio)
        finally:
            try:
                w.close()
            except Exception:
                pass
    raise RuntimeError("doğal ses reddedildi")


async def handle_tts(sess, m):
    sid = m.get("id") or ""
    txt = re.sub(r"[*_#`>]", "", str(m.get("text") or ""))[:1200].strip()
    if not txt:
        await sess.send(t="tts", id=sid, err="boş"); return
    try:
        mp3 = await asyncio.wait_for(edge_tts(txt, m.get("voice") or "tr-TR-EmelNeural", m.get("rate") or "+0%", m.get("pitch") or "+0Hz"), 15)
        await sess.send(t="tts", id=sid, b64=base64.b64encode(mp3).decode())
    except Exception as e:
        EDGE_OK[0] = False
        log("doğal ses:", repr(e)[:160])
        await sess.send(t="tts", id=sid, err=str(e)[:120] or type(e).__name__)


# ───────────────────────── sunucu ─────────────────────────
async def check_then_ready(sess, p):
    await check_key(p)
    await send_ready(sess)


async def send_ready(sess):
    p = prov()
    await sess.send(t="ready", provider=p, has_key=bool(key_of(p)), keys={k: bool(key_of(k)) for k in PROVS}, model=sess.model, kcheck=KCHK,
                    effort=cfg["effort"], fast=cfg["fast"], os=OS, mock=MOCK, v=VERSION, stt=stt_provs() or (["sahte"] if MOCK else []))


async def handler(ws):
    sess = Session(ws)
    SESS.add(sess)
    authed = False
    await sess.send(t="hello", name="JARVIS", os=OS, mock=MOCK, v=VERSION)
    async for raw in ws:
        try:
            m = json.loads(raw)
        except Exception:
            continue
        k = m.get("t")
        if not authed:
            if k == "auth" and m.get("token") in cfg["tokens"]:
                authed = True
            elif k == "pair" and str(m.get("code", "")).strip() == cfg["pair"]:
                tok = secrets.token_urlsafe(24); cfg["tokens"] = (cfg["tokens"] + [tok])[-10:]; save_cfg()
                await sess.send(t="paired", token=tok); authed = True
                log("Yeni cihaz eşleştirildi.")
            else:
                await sess.send(t="need_pair", bad=k == "pair"); continue
            await send_ready(sess)
            continue
        if k == "say":
            if sess.task and not sess.task.done():
                sess.task.cancel()
                try:
                    await sess.task
                except BaseException:
                    pass
            sess.task = asyncio.create_task(handle_say(sess, m.get("id") or secrets.token_hex(3), str(m.get("text", ""))[:2000]))
        elif k == "stop":
            if sess.task and not sess.task.done():
                sess.task.cancel()
        elif k == "approve":
            f = sess.asks.get(m.get("aid"))
            if f and not f.done():
                f.set_result(bool(m.get("ok")))
            if m.get("always"):
                sess.allow_cmd = True
        elif k == "set":
            if m.get("provider") in PROVS:
                cfg["provider"] = m["provider"]
            kp = m.get("kp") if m.get("kp") in PROVS else prov()
            kv = re.sub(r"\s+", "", m.get("key")) if isinstance(m.get("key"), str) else ""
            kv = kv.strip("\"'")
            if kv and key_kind(kv):
                kp = key_kind(kv); cfg["provider"] = kp  # biçimden servis belli: oraya kaydet ve onu seç
            saved = None
            if kv and kp == "claude" and kv.startswith("sk-"):
                cfg["api_key"] = kv; saved = kp
            elif kv and kp != "claude" and 10 < len(kv) < 300:
                cfg["keys"][kp] = kv; MODELS.pop(kp, None); saved = kp
            if saved and saved != "claude":
                KCHK[saved] = ["wait", ""]
                asyncio.create_task(check_then_ready(sess, saved))
            if m.get("effort") in ("low", "medium", "high", "xhigh"):
                cfg["effort"] = m["effort"]
            if "fast" in m:
                cfg["fast"] = bool(m["fast"])
            save_cfg()
            await send_ready(sess)
        elif k == "new":
            sess.hist = []
        elif k == "stt":
            asyncio.create_task(handle_stt(sess, m))
        elif k == "tts":
            asyncio.create_task(handle_tts(sess, m))
        elif k == "update":
            v = await try_update(force=bool(m.get("now")))
            await sess.send(t="upd", v=v or "", cur=VERSION)
        elif k == "draw":  # ekrana çiz (Toplantı'daki Çiz düğmesi): {on?} aç/kapat, {set:{...}} ayar, {q:1} durum
            if BAR["q"] is None:
                await sess.send(t="drawst", on=False, none=True, why="Ekrana çizim masaüstü Jarvis'te çalışır (Windows'ta Jarvis açıkken).")
            elif m.get("q"):
                BAR["q"].put({"t": "_drawq"})
            elif isinstance(m.get("set"), dict):
                BAR["q"].put({"t": "_drawset", **{k2: v for k2, v in m["set"].items() if k2 in ("fade", "col", "tool", "w")}})
            else:
                BAR["q"].put({"t": "_draw", "on": m.get("on")})
        elif k == "aud":  # Toplantı: bilgisayar sesine göre oynayan arka plan — {on:true|false}
            if not m.get("on"):
                AUD["subs"].discard(sess)
            elif not WIN or MOCK:
                await sess.send(t="aud", none=True)
            elif sess not in AUD["subs"]:
                AUD["subs"].add(sess)
                if AUD["thr"] is None:
                    AUD["thr"] = threading.Thread(target=_aud_thread, daemon=True); AUD["thr"].start()
                asyncio.create_task(aud_loop(sess))
        elif k == "game":  # Toplantı: şu an oynanan oyun (arkadaşlara "oynuyor" durumu)
            await sess.send(t="game", name=await asyncio.to_thread(game_now))
        elif k == "rc":  # Toplantı uzaktan kontrolü (izin Toplantı'da paylaşan kişiden alınır)
            e = m.get("e")
            if e == "start":
                if not WIN or MOCK:
                    await sess.send(t="rc", ok=False, why="Uzaktan kontrol şimdilik sadece Windows'ta")
                else:
                    n = RCTL.start(sess, int(m.get("w") or 0), int(m.get("h") or 0))
                    await sess.send(t="rc", ok=True, mons=n)
            elif e == "stop":
                RCTL.stop(sess)
            else:
                try:
                    RCTL.do(sess, m)
                except Exception as ex:
                    log("uzaktan kontrol: " + str(ex))
    RCTL.stop(sess)
    AUD["subs"].discard(sess)
    SESS.discard(sess)
    if sess.task and not sess.task.done():
        sess.task.cancel()


def ui_html():
    """http://127.0.0.1:8765 açılırsa Jarvis ekranı (AppShell'e erişilemezse yedek yol)."""
    for p in (ROOT / "ui.html", ROOT.parent / "apps" / "jarvis" / "index.html"):
        if p.exists():
            return p.read_bytes()
    return f'<meta charset=utf-8><meta http-equiv=refresh content="0;url={HUB}apps/jarvis/"><p>Jarvis çalışıyor.</p>'.encode()


# ── Bilgisayar sesi → Toplantı arka planı (2026-12-12, kullanıcı: “ekran paylaşımı istiyor, başka çözüm bul”) ──
# Windows'un hoparlör ölçeri (IAudioMeterInformation::GetPeakValue, varsayılan çıkış) ctypes COM ile ~100 kez/sn okunur (ek paket YOK),
# abone oturumlara ~30 kez/sn {t:'aud', lv}. SES KAYDEDİLMEZ, sadece seviye. Aygıt değişirse 5 sn'de bir yeniden alınır.
AUD = {"subs": set(), "pk": 0.0, "thr": None}


def _aud_thread():
    import ctypes, uuid
    from ctypes import POINTER, c_void_p, c_float, c_int, c_ulong, c_long, WINFUNCTYPE

    class GUID(ctypes.Structure):
        _fields_ = [("b", ctypes.c_ubyte * 16)]

    def guid(s):
        g = GUID(); ctypes.memmove(g.b, uuid.UUID(s).bytes_le, 16); return g

    def fn(p, i, *at):
        return WINFUNCTYPE(c_long, c_void_p, *at)(ctypes.cast(p, POINTER(POINTER(c_void_p))).contents[i])

    def rel(p):
        if p:
            WINFUNCTYPE(c_ulong, c_void_p)(ctypes.cast(p, POINTER(POINTER(c_void_p))).contents[2])(p)

    ole = ctypes.windll.ole32
    ole.CoInitializeEx(None, 0)
    CLS, IEN, IMT = guid("BCDE0395-E52F-467C-8E3D-C4579291692E"), guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), guid("C02216F6-8C67-4B5B-9D00-D008E73E0064")

    def open_meter():
        en, dev, mt = c_void_p(), c_void_p(), c_void_p()
        if ole.CoCreateInstance(ctypes.byref(CLS), None, 23, ctypes.byref(IEN), ctypes.byref(en)) or not en.value:
            return None
        try:
            if fn(en, 4, c_int, c_int, POINTER(c_void_p))(en, 0, 1, ctypes.byref(dev)) or not dev.value:
                return None
            try:
                if fn(dev, 3, POINTER(GUID), c_ulong, c_void_p, POINTER(c_void_p))(dev, ctypes.byref(IMT), 23, None, ctypes.byref(mt)):
                    return None
                return mt
            finally:
                rel(dev)
        finally:
            rel(en)

    mt, t0, v = None, 0.0, c_float()
    try:
        while AUD["subs"]:
            if mt is None or time.time() - t0 > 5:
                rel(mt); mt, t0 = open_meter(), time.time()
            if mt is not None and fn(mt, 3, POINTER(c_float))(mt, ctypes.byref(v)) == 0:
                AUD["pk"] = max(AUD["pk"], float(v.value))
            else:
                rel(mt); mt = None
            time.sleep(0.01)
    finally:
        rel(mt); AUD["thr"] = None
        try: ole.CoUninitialize()
        except Exception: pass


async def aud_loop(sess):
    while sess in AUD["subs"]:
        lv, AUD["pk"] = AUD["pk"], 0.0
        try:
            await sess.send(t="aud", lv=round(lv, 3))
        except Exception:
            AUD["subs"].discard(sess); break
        await asyncio.sleep(1 / 30)


async def on_conn(r, w):
    try:
        head = await asyncio.wait_for(r.readuntil(b"\r\n\r\n"), 10)
        lines = head.decode("latin-1").split("\r\n")
        H = {k.strip().lower(): v.strip() for k, _, v in (ln.partition(":") for ln in lines[1:] if ":" in ln)}
        if H.get("upgrade", "").lower() == "websocket":
            if H.get("origin") not in ORIGINS or "sec-websocket-key" not in H:
                w.write(b"HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"); await w.drain(); return
            acc = base64.b64encode(hashlib.sha1((H["sec-websocket-key"] + WS_GUID).encode()).digest()).decode()
            w.write(f"HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: {acc}\r\n\r\n".encode())
            await w.drain()
            await handler(WsConn(r, w))
        elif lines[0].split(" ")[1:2] == ["/bar"]:  # ikinci kez başlatılınca: çalışan Jarvis'in barını aç
            if BAR["q"] is not None:
                BAR["q"].put({"t": "_show", "hwnd": None, "sel": ""})
            w.write(b"HTTP/1.1 200 OK\r\nContent-Length: 2\r\nConnection: close\r\n\r\nok"); await w.drain()
        else:
            body = ui_html()
            w.write(f"HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nCache-Control: no-store\r\nContent-Length: {len(body)}\r\nConnection: close\r\n\r\n".encode() + body)
            await w.drain()
    except Exception:
        pass
    finally:
        try:
            w.close()
        except Exception:
            pass


def fetch_update():
    """Sitede daha yeni Jarvis varsa indirip yazar → yeni sürüm adı; yoksa None. (Git klasöründe / sahte modda çalışmaz.)"""
    if MOCK or (ROOT.parent / ".git").exists():
        return None
    try:
        t = int(time.time())
        src = urllib.request.urlopen(f"{HUB}jarvis/jarvis.py?t={t}", timeout=6).read()  # ?t= → önbellekteki eski kopya gelmesin
        m = re.search(rb'^VERSION = "([^"]+)"', src, re.M)
        if not m or m.group(1).decode() <= VERSION:
            return None
        compile(src, "jarvis.py", "exec")  # bozuk dosya yazılmasın
        (ROOT / "jarvis.py").write_bytes(src)
        try:
            (ROOT / "ui.html").write_bytes(urllib.request.urlopen(f"{HUB}apps/jarvis/index.html?t={t}", timeout=6).read())
        except Exception:
            pass
        return m.group(1).decode()
    except Exception:
        return None


def restart():
    """Yeni sürümle yeniden başla (aynı pencerede); eski süreç kapanır, yenisi kapı boşalınca açılır."""
    args = [a for a in sys.argv[1:] if a not in ("--guncelleme-yok", "--bekle")]
    subprocess.Popen([sys.executable, str(ROOT / "jarvis.py"), "--guncelleme-yok", "--bekle"] + args, cwd=str(ROOT))
    os._exit(0)


def self_update():
    """Açılışta: yeni sürüm varsa indir ve onunla başla."""
    if "--guncelleme-yok" in sys.argv:
        return
    v = fetch_update()
    if v:
        print(f"  Jarvis güncellendi → {v}\n", flush=True)
        restart()


SESS = set()


async def try_update(force=False):
    """Çalışırken güncelleme: iş yokken yeni sürüme geç (bağlı ekranlara haber verir, onlar kendiliğinden yeniden bağlanır)."""
    if any(s.task and not s.task.done() for s in SESS) and not force:
        return None
    v = await asyncio.get_running_loop().run_in_executor(None, fetch_update)
    if v:
        log(f"Yeni sürüm ({v}) indirildi, yeniden başlıyor…")
        for s in list(SESS):
            await s.send(t="updating", v=v)
        await asyncio.sleep(0.3)
        restart()
    return v


async def update_loop():
    while True:
        await asyncio.sleep(20 * 60)
        await try_update()


# ═════════════════════════ MASAÜSTÜ (AppShell'siz): mini bar · rutinler · telefondan komut · başlangıçta açılma ═════════════════════════
# Araştırma (docs/JARVIS.md “50 asistan”): ChatGPT/Gemini/Copilot Alt+Space ile her yerden açılan küçük pencere; Raycast seçili metni
# bağlam alır ve sonucu yerine yazar; Personal Jarvis fare/klavyeyi kullanırken ekranın kenarını boyar; OpenClaw telefondan mesajla iş
# alır ve “heartbeat” ile kendiliğinden çalışır; ChatGPT Tasks her gün aynı saatte işi kendisi yapar. Hepsi EK PAKETSİZ: tkinter + ctypes.
BAR = {"q": None, "sess": None, "hk": "", "dk": "", "ink": None}


class _QWS:
    """Session'ın gönderdiklerini bir kuyruğa yazar (masaüstü bar)."""
    def __init__(self, q):
        self.q = q

    async def send(self, s):
        try:
            self.q.put(json.loads(s))
        except Exception:
            pass


class _Collect:
    """Ekransız çalışma (rutin, telefon): yanıt metnini toplar."""
    def __init__(self):
        self.out, self.err, self.src = [], "", []

    async def send(self, s):
        try:
            m = json.loads(s)
        except Exception:
            return
        t = m.get("t")
        if t in ("delta", "quick"):
            self.out.append(m.get("text") or "")
        elif t == "error":
            self.err = m.get("msg") or ""
        elif t == "src":
            self.src = [x.get("u") for x in m.get("items") or []][:3]


class HeadSession(Session):
    """Onay isteyen iş ekransızken YAPILMAZ (telefondan/rutinden gelen istek bilgisayarda riskli bir şey yaptıramaz)."""
    async def ask(self, rid, title, detail):
        await self.send(t="note", id=rid, text=f"Onay gerekiyordu ({title}); ekransızken yapılmaz — bilgisayarda Jarvis'ten iste.")
        return False


async def run_head(text, sess=None):
    c = _Collect()
    s = sess or HeadSession(c)
    s.ws = c
    await handle_say(s, "h" + secrets.token_hex(3), text)
    out = re.sub(r"\*\*|__|^#+\s*", "", "".join(c.out).strip(), flags=re.M)
    return (out or c.err or "Bitti.") + (("\n" + "\n".join(c.src)) if c.src and out else "")


# ── rutinler: “her gün 9'da hava durumunu söyle” → o saatte kendisi yapar ve haber verir ──
GUNLER = {"pazartesi": 0, "salı": 1, "çarşamba": 2, "perşembe": 3, "cuma": 4, "cumartesi": 5, "pazar": 6}


def saat_ek(h, m):
    """09:00'da, 10:30'da, 07:15'te, 08:20'de, 19:00'da (Türkçe okunuşa göre bulunma eki)."""
    D = {0: "da", 1: "de", 2: "de", 3: "te", 4: "te", 5: "te", 6: "da", 7: "de", 8: "de", 9: "da"}
    T = {0: "da", 10: "da", 20: "de", 30: "da", 40: "ta", 50: "de"}
    n = m or h
    return D[n % 10] if n % 10 else T.get(n % 60 if m else (n % 100 if n < 100 else 0), "da")


def parse_job(s):
    m = re.fullmatch(r"(?:(hafta\s*içi|hafta\s*sonu)\s+)?her\s+(gün|sabah|öğlen|akşam|gece|hafta\s*içi|hafta\s*sonu|pazartesi|salı|çarşamba|perşembe|cuma|cumartesi|pazar)\w*"
                     r"(?:\s+(sabah|öğlen|öğleden sonra|akşam|gece))?(?:\s+(?:saat\s*)?(\d{1,2})(?:[:.](\d{2}))?\s*'?(?:d|t)[ae])?\s*,?\s+(.{3,300})", s)
    if not m:
        return None
    w, hh, mm, what = m.group(1) or (m.group(3) if m.group(2) == "gün" and m.group(3) and not m.group(4) else m.group(2)), m.group(4), m.group(5), m.group(6).strip(" .")
    days = [0, 1, 2, 3, 4] if "içi" in w else [5, 6] if "sonu" in w else [GUNLER[w]] if w in GUNLER else list(range(7))
    h = int(hh) if hh else {"sabah": 9, "öğlen": 12, "öğleden sonra": 15, "akşam": 20, "gece": 22}.get(m.group(3) or w, 9)
    if hh and re.search(r"akşam|gece|öğleden sonra", s) and h < 12:
        h += 12
    if h > 23:
        return None
    j = {"id": secrets.token_hex(3), "text": what, "h": h, "m": int(mm or 0), "days": days, "last": ""}
    if not (MOCK and not LOOP):  # --hizli-test kaydetmez
        cfg.setdefault("jobs", []).append(j); save_cfg()
    gun = "her gün" if len(days) == 7 else "hafta içi her gün" if days == [0, 1, 2, 3, 4] else "hafta sonları" if days == [5, 6] else f"her {w}"
    return f"Tamam, {gun} {h:02d}:{j['m']:02d}'{saat_ek(h, j['m'])} kendim yapıp haber vereceğim: {what}. (Rutinleri görmek için “rutinlerim”.)"


def jobs_cmd(s):
    J = cfg.setdefault("jobs", [])
    if re.fullmatch(r"(rutin(ler)?(im)?|zamanlanmış görev(ler)?(im)?|otomatik görev(ler)?(im)?)\s*(neler|göster|listele)?", s):
        if not J:
            return "Kurulu rutin yok. Örnek: “her sabah 9'da hava durumunu ve bugünkü maçları söyle”."
        D = "Pzt Sal Çar Per Cum Cmt Paz".split()
        return "Rutinlerin: " + "; ".join(f"{i + 1}) {j['h']:02d}:{j['m']:02d} {'her gün' if len(j['days']) == 7 else ','.join(D[d] for d in j['days'])} — {j['text']}" for i, j in enumerate(J))
    m = re.fullmatch(r"(\d+)\.?\s*rutin(i)?\s*(sil|kaldır|iptal et)|rutin(ler)?(i|leri)?\s*(hepsini\s*)?(sil|kaldır|iptal et)", s)
    if m:
        if m.group(1):
            i = int(m.group(1)) - 1
            if 0 <= i < len(J):
                j = J.pop(i); save_cfg(); return f"Silindi: {j['text']}"
            return "O numarada rutin yok."
        n = len(J); cfg["jobs"] = []; save_cfg(); return f"{n} rutin silindi."
    return None


async def notify_all(title, text):
    for s in list(SESS):
        await s.send(t="alarm", text=f"{title}: {text}" if title else text, id="j" + secrets.token_hex(2))
    if cfg.get("phone") and cfg.get("phone_topic"):
        await asyncio.get_running_loop().run_in_executor(None, phone_post, text, title or "Jarvis")


async def jobs_loop():
    while True:
        await asyncio.sleep(20)
        now = datetime.datetime.now(); today = now.strftime("%Y-%m-%d")
        for j in list(cfg.get("jobs", [])):
            if now.weekday() in j["days"] and (now.hour, now.minute) >= (j["h"], j["m"]) and (now.hour * 60 + now.minute) - (j["h"] * 60 + j["m"]) < 30 and j.get("last") != today:
                j["last"] = today; save_cfg()
                log("rutin:", j["text"])
                if re.search(r"hatırlat|uyar|haber ver", j["text"]):  # sadece hatırlatma: yapay zekâya gerek yok
                    msg = re.sub(r"\s*(diye\s*)?(bana\s*)?(hatırlat|uyar|haber ver)\w*\s*$", "", j["text"]).strip() or j["text"]
                    await notify_all("Hatırlatma", msg[0].upper() + msg[1:])
                else:
                    try:
                        out = await asyncio.wait_for(run_head(j["text"]), 240)
                    except Exception as e:
                        out = f"Yapamadım: {str(e)[:120]}"
                    await notify_all(f"Rutin · {j['text'][:40]}", out[:1500])


# ── telefondan komut (ntfy.sh: ücretsiz, hesapsız; konu adı şifre gibi rastgele) ──
def phone_topic():
    if not cfg.get("phone_topic"):
        cfg["phone_topic"] = "jarvis-" + secrets.token_hex(8); save_cfg()
    return cfg["phone_topic"]


def phone_post(text, title="Jarvis"):
    try:
        req = urllib.request.Request(f"https://ntfy.sh/{phone_topic()}", data=str(text)[:3800].encode("utf-8"), method="POST",
                                     headers={"Title": title.encode("utf-8").decode("latin-1", "ignore") or "Jarvis", "Tags": "robot_face", "User-Agent": UA})
        urllib.request.urlopen(req, timeout=15).read()
    except Exception as e:
        log("telefon gönderilemedi:", repr(e)[:120])


PHONE = {"sess": None}


def _phone_reader(loop):
    since = str(int(time.time()))
    while True:
        if not cfg.get("phone"):
            time.sleep(5); continue
        try:
            r = urllib.request.urlopen(urllib.request.Request(f"https://ntfy.sh/{phone_topic()}/json?since={since}", headers={"User-Agent": UA}), timeout=95)
            for line in r:
                if not cfg.get("phone"):
                    break
                try:
                    e = json.loads(line)
                except Exception:
                    continue
                since = e.get("id") or since
                if e.get("event") != "message" or "robot_face" in (e.get("tags") or []) or (e.get("title") or "").startswith("Jarvis"):
                    continue
                txt = (e.get("message") or "").strip()
                if txt:
                    asyncio.run_coroutine_threadsafe(_phone_say(txt), loop)
        except Exception:
            time.sleep(8)


async def _phone_say(txt):
    log("telefondan:", txt)
    if not PHONE["sess"]:
        PHONE["sess"] = HeadSession(_Collect())
    try:
        out = await asyncio.wait_for(run_head(txt, PHONE["sess"]), 300)
    except Exception as e:
        out = f"Yapamadım: {str(e)[:150]}"
    await asyncio.get_running_loop().run_in_executor(None, phone_post, out, "Jarvis")
    for s in list(SESS):
        await s.send(t="alarm", text=f"Telefondan: {txt[:60]} → {out[:200]}", id="p" + secrets.token_hex(2))


def phone_cmd(s):
    if re.fullmatch(r"telefon(dan)?\s*(komut|kontrol|bağlantı)\w*\s*(almayı|alma)?\s*(aç|başlat|etkinleştir)", s):
        cfg["phone"] = True; save_cfg()
        return (f"Telefondan komut açık. Telefona ücretsiz “ntfy” uygulamasını kur → + → konu adı: {phone_topic()} → oraya ne yazarsan yaparım, "
                "cevabı oraya gönderiririm. Onay isteyen (silme, gönderme…) işler telefondan yapılmaz. Konu adını kimseyle paylaşma.")
    if re.fullmatch(r"telefon(dan)?\s*(komut|kontrol|bağlantı)\w*\s*(almayı|alma)?\s*(kapat|durdur)", s):
        cfg["phone"] = False; save_cfg(); return "Telefondan komut kapandı."
    return None


# ── Windows açılınca başlat (konsolsuz pythonw + kısayol; .bat YOK) ──
def startup_lnk():
    return pathlib.Path(os.environ.get("APPDATA", "")) / "Microsoft" / "Windows" / "Start Menu" / "Programs" / "Startup" / "Jarvis.lnk"


def autostart(on):
    if not WIN or MOCK:
        return "Sadece Windows'ta."
    p = startup_lnk()
    if not on:
        try:
            p.unlink()
        except Exception:
            pass
        return "Windows açılışında başlamayacak."
    exe = pathlib.Path(sys.executable)
    pyw = exe.with_name("pythonw.exe") if exe.with_name("pythonw.exe").exists() else exe
    ps = ("$s=(New-Object -ComObject WScript.Shell).CreateShortcut($env:J_LNK);$s.TargetPath=$env:J_EXE;"
          "$s.Arguments='\"'+$env:J_PY+'\"';$s.WorkingDirectory=$env:J_DIR;$s.Description='Jarvis (Alt+J)';$s.Save()")
    env = {**os.environ, "J_LNK": str(p), "J_EXE": str(pyw), "J_PY": str(ROOT / "jarvis.py"), "J_DIR": str(ROOT)}
    r = subprocess.run(["powershell", "-NoProfile", "-Command", ps], env=env, capture_output=True, text=True, timeout=20, creationflags=0x08000000)
    return "Windows açılınca arka planda (pencere olmadan) başlayacak; Alt+J ile açılır." if p.exists() else f"Kısayol oluşturulamadı: {(r.stderr or '')[:120]}"


def ai_cmd(s):
    if re.fullmatch(r"en\s*iyi(si|sine|yi)?\s*(yapay\s*zek[aâ]\w*\s*)?(geç|seç|kullan)\w*", s):
        bp = cfg.get("best_prov")
        if not bp or not key_of(bp):
            return "Önce “kendini dene” de; bütün yapay zekâları deneyip en iyisini bulayım."
        cfg["provider"] = bp; save_cfg(); return f"Tamam, en iyi çıkan {PNAME[bp]} ile devam ediyorum."
    m = re.fullmatch(r"(yerel|lokal|ollama|gemini|groq|openrouter|claude|mistral|nvidia|sambanova|cohere)(?:'?[ıiyea]\w*)?\s*(?:yapay\s*zek[aâ]\w*|ai|model\w*)?\s*(kullan|geç|seç|aç)\w*", s)
    if not m:
        return None
    p = {"yerel": "ollama", "lokal": "ollama"}.get(m.group(1), m.group(1))
    if p == "ollama" and not ollama_up():
        return ("Yerel yapay zekâ için Ollama gerekiyor: ollama.com/download'dan kur, sonra komut satırında “ollama pull qwen3:8b” "
                "(8 GB+ ekran kartı varsa “qwen3:14b”). Ollama açıkken tekrar “yerel yapay zekâyı kullan” de.")
    if p != "ollama" and not key_of(p):
        return f"{PNAME[p]} anahtarı yok; Jarvis ekranındaki Ayarlar'dan ekleyebilirsin."
    cfg["provider"] = p; save_cfg()
    return f"Tamam, artık {PNAME[p]} ile düşünüyorum." + (f" Model: {rank_models('ollama', OLL.get('models') or [])[0]}." if p == "ollama" else "")


def desk_cmd(s):
    if re.fullmatch(r"(ekrana|ekranın\s*üstüne)\s*çiz\w*|çizim\s*(aracını\s*|modunu\s*)?(aç|başlat)\w*|kalemi\s*aç\w*", s):
        if BAR["q"] is None:
            return "Ekrana çizim masaüstü Jarvis'te çalışır (Windows)."
        BAR["q"].put({"t": "_draw", "on": True})
        return f"Çizim açık — sürükleyerek çiz, Esc ya da {BAR.get('dk') or 'Ctrl+Alt+D'} ile kapat."
    if re.fullmatch(r"çizim\w*\s*(aracını\s*|modunu\s*)?kapat\w*|kalemi\s*kapat\w*|çizimi\s*kapat\w*", s):
        if BAR["q"] is not None:
            BAR["q"].put({"t": "_draw", "on": False})
        return "Çizim kapandı."
    if re.fullmatch(r"(windows|bilgisayar)\s*açılınca\s*(başla|aç(ıl)?|çalış)\w*|başlangıca\s*ekle|otomatik\s*başlat\w*", s):
        return autostart(True)
    if re.fullmatch(r"(başlangıçtan|açılıştan)\s*(çıkar|kaldır)|otomatik\s*başlatmayı\s*kapat", s):
        return autostart(False)
    return selftest_cmd(s) or ai_cmd(s) or jobs_cmd(s) or phone_cmd(s) or parse_job(s)


# ── hızlı pano (ctypes; PowerShell'den ~20 kat hızlı) ──
def cb_get():
    if not WIN:
        return clip_get()
    u, k = ctypes.windll.user32, ctypes.windll.kernel32
    u.GetClipboardData.restype = ctypes.c_void_p; k.GlobalLock.restype = ctypes.c_void_p; k.GlobalLock.argtypes = [ctypes.c_void_p]; k.GlobalUnlock.argtypes = [ctypes.c_void_p]
    for _ in range(10):
        if u.OpenClipboard(None):
            break
        time.sleep(0.02)
    else:
        return None
    try:
        h = u.GetClipboardData(13)
        if not h:
            return None
        p = k.GlobalLock(h)
        try:
            return ctypes.wstring_at(p)
        finally:
            k.GlobalUnlock(h)
    finally:
        u.CloseClipboard()


def cb_set(t):
    if not WIN:
        return clip_set(t)
    u, k = ctypes.windll.user32, ctypes.windll.kernel32
    k.GlobalAlloc.restype = ctypes.c_void_p; k.GlobalLock.restype = ctypes.c_void_p; k.GlobalLock.argtypes = [ctypes.c_void_p]
    k.GlobalUnlock.argtypes = [ctypes.c_void_p]; u.SetClipboardData.argtypes = [ctypes.c_uint, ctypes.c_void_p]
    b = (str(t) + "\0").encode("utf-16-le")
    h = k.GlobalAlloc(0x0042, len(b))
    p = k.GlobalLock(h); ctypes.memmove(p, b, len(b)); k.GlobalUnlock(h)
    for _ in range(10):
        if u.OpenClipboard(None):
            break
        time.sleep(0.02)
    else:
        return
    try:
        u.EmptyClipboard(); u.SetClipboardData(13, h)
    finally:
        u.CloseClipboard()


def grab_selection(hwnd):
    """Kısayola basıldığı an öndeki uygulamada seçili metni al (Ctrl+C → oku → panoyu eski haline getir). Terminalde yapılmaz (Ctrl+C programı durdurur)."""
    if not WIN or MOCK or not cfg.get("bar_sel", True):
        return ""
    u = ctypes.windll.user32
    cls = ctypes.create_unicode_buffer(128); u.GetClassNameW(hwnd, cls, 128)
    if cls.value in ("ConsoleWindowClass", "CASCADIA_HOSTING_WINDOW_CLASS", "mintty", "VirtualConsoleClass", "PuTTY"):
        return ""
    t0 = time.time()
    while time.time() - t0 < 0.6 and any(u.GetAsyncKeyState(v) & 0x8000 for v in (0x12, 0x11, 0x10, 0x5B)):  # Alt/Ctrl/Shift/Win bırakılsın
        time.sleep(0.02)
    old, seq = cb_get(), u.GetClipboardSequenceNumber()
    keys("ctrl", "c")
    t0 = time.time()
    while time.time() - t0 < 0.35 and u.GetClipboardSequenceNumber() == seq:
        time.sleep(0.02)
    if u.GetClipboardSequenceNumber() == seq:
        return ""
    sel = cb_get() or ""
    if old is not None:
        cb_set(old)
    return sel.strip()[:8000]


def paste_into(hwnd, text):
    """Sonucu seçili metnin yerine yaz (Raycast “Replace Selection”)."""
    if not WIN or MOCK:
        return
    cb_set(text)
    u = ctypes.windll.user32
    u.keybd_event(0x12, 0, 0, 0); u.SetForegroundWindow(hwnd); u.keybd_event(0x12, 0, 2, 0)
    time.sleep(0.18)
    keys("ctrl", "v")


# ── mini bar (tkinter: Python'la gelir) ──
CONTROL_TOOLS = {"click", "type_text", "press_keys"}
SEL_ACTS = [("Özetle", "Aşağıdaki metni kısaca, maddelerle özetle."), ("Düzelt", "Aşağıdaki metnin yazım ve dil bilgisi hatalarını düzelt. Sadece düzeltilmiş metni yaz, açıklama ekleme."),
            ("Çevir", "Aşağıdaki metni çevir: Türkçeyse İngilizceye, değilse Türkçeye. Sadece çeviriyi yaz."), ("Açıkla", "Aşağıdakini sade bir dille açıkla."),
            ("Cevap yaz", "Aşağıdaki mesaja kısa ve doğal bir cevap yaz. Sadece cevabı yaz.")]


def run_bar():
    """Ana iş parçacığında bar; çekirdek (asyncio) arka iş parçacığında. Bar kapanırsa Jarvis de kapanır."""
    import queue, tkinter as tk
    q = queue.Queue(); BAR["q"] = q

    def core():
        try:
            asyncio.run(main())
        except OSError as e:
            if getattr(e, "errno", None) in (98, 10048, 48) or getattr(e, "winerror", None) == 10048:
                q.put({"t": "_busy"})
            else:
                q.put({"t": "_fatal", "msg": str(e)})
        except Exception as e:
            q.put({"t": "_fatal", "msg": repr(e)})
    threading.Thread(target=core, daemon=True).start()
    if WIN and "--kisayolsuz" not in sys.argv:
        threading.Thread(target=_hotkey_thread, args=(q,), daemon=True).start()
    Bar(tk, q).run()


def bar_ok():
    """Masaüstü bar: Windows'ta varsayılan (kapatmak için --barsiz); başka sistemde --bar ile."""
    if "--barsiz" in sys.argv or "--hizli-test" in sys.argv:
        return False
    if not (WIN or "--bar" in sys.argv):
        return False
    try:
        import tkinter  # noqa: F401
        return True
    except Exception:
        return False


def _hotkey_thread(q):
    u = ctypes.windll.user32
    hk = cfg.get("hotkey") or "Alt+J"
    combos = [(1, 0x4A, "Alt+J"), (3, 0x4A, "Ctrl+Alt+J"), (1, 0x20, "Alt+Space")]
    combos.sort(key=lambda c: c[2] != hk)
    name = ""
    for mods, vk, nm in combos:
        if u.RegisterHotKey(None, 1, mods | 0x4000, vk):
            name = nm; break
    draw = ""  # ekrana çiz kısayolu (kimlik 2)
    for mods, vk, nm in [(3, 0x44, "Ctrl+Alt+D"), (5, 0x44, "Alt+Shift+D")]:
        if u.RegisterHotKey(None, 2, mods | 0x4000, vk):
            draw = nm; break
    q.put({"t": "_hk", "name": name, "draw": draw})
    import ctypes.wintypes as WT
    msg = WT.MSG()
    while u.GetMessageW(ctypes.byref(msg), None, 0, 0) != 0:
        if msg.message == 0x0312 and msg.wParam == 2:
            q.put({"t": "_draw"}); continue
        if msg.message == 0x0312:
            hwnd = u.GetForegroundWindow()
            sel = ""
            try:
                if hwnd not in getattr(q, "bar_hwnds", set()):
                    sel = grab_selection(hwnd)
            except Exception:
                sel = ""
            q.put({"t": "_show", "hwnd": hwnd, "sel": sel})


class ScreenInk:
    """Ekrana çiz: Toplantı'da ekran paylaşırken (ya da herhangi bir yerde) üstüne çizerek anlatmak için.
    Ctrl+Alt+D (olmazsa Alt+Shift+D) aç/kapat, Esc kapatır. İmlecin olduğu ekranı kaplar.
    Çizgiler renk anahtarı saydam bir pencerede durur (ekran paylaşımında karşı taraf da görür);
    fareyi neredeyse görünmez (alpha .01) bir yakalayıcı pencere alır. Fare modunda yakalayıcı gizlenir:
    tıklamalar alttaki uygulamalara geçer, çizimler ekranda kalır."""
    COLS = ["#FF4D4F", "#FFC53D", "#4ADE80", "#5B9DFF", "#FFFFFF", "#16161A"]
    KEY = "#010203"
    TOOLS = [("pen", "✎", "Kalem"), ("arrow", "➚", "Ok"), ("box", "▭", "Kutu"), ("erase", "⌫", "Silgi")]
    SIZES = [3, 5, 9]

    def __init__(self, bar):
        self.bar = bar; self.on = False; self.win = self.cat = self.tb = self.cv = None
        self.tool = cfg.get("ink_tool") if cfg.get("ink_tool") in [t[0] for t in self.TOOLS] else "pen"
        self.col = cfg.get("ink_col") if cfg.get("ink_col") in self.COLS else self.COLS[0]
        self.w = int(cfg.get("ink_w") or 5) if int(cfg.get("ink_w") or 5) in self.SIZES else 5
        self.fade = bool(cfg.get("ink_fade", False)); self.mouse = False; self.items = []; self.cur = None; self.p0 = None; self.pts = []; self.tbw = {}

    # ---- aç / kapat ----
    def toggle(self, on=None):
        on = (not self.on) if on is None else bool(on)
        if on and not self.on:
            try:
                self.open()
            except Exception as e:
                log("çizim açılamadı: " + repr(e)); self.close(); self.bar.toast("Ekrana çiz", "Çizim aracı açılamadı: " + str(e))
        elif not on and self.on:
            self.close()
        self.state()

    def setting(self, m):
        if "fade" in m:
            self.fade = bool(m["fade"])
        if m.get("col") in self.COLS:
            self.col = m["col"]
        if m.get("tool") in [t[0] for t in self.TOOLS]:
            self.tool = m["tool"]
        if int(m.get("w") or 0) in self.SIZES:
            self.w = int(m["w"])
        self.save(); self.paint_tb(); self.state()

    def save(self):
        cfg["ink_tool"], cfg["ink_col"], cfg["ink_w"], cfg["ink_fade"] = self.tool, self.col, self.w, self.fade
        try:
            save_cfg()
        except Exception:
            pass

    def info(self):
        return {"on": self.on, "mouse": self.mouse, "fade": self.fade, "col": self.col, "tool": self.tool, "w": self.w, "hk": BAR.get("dk", "")}

    def state(self):
        if LOOP is None:
            return
        for s in list(SESS):
            try:
                asyncio.run_coroutine_threadsafe(s.send(t="drawst", **self.info()), LOOP)
            except Exception:
                pass

    def _mon(self):
        if WIN:
            ms = RemoteCtl.monitors()
            if ms:
                pt = W.POINT(); U32.GetCursorPos(ctypes.byref(pt))
                for x, y, w, h, _ in ms:
                    if x <= pt.x < x + w and y <= pt.y < y + h:
                        return x, y, w, h
                return ms[0][:4]
        r = self.bar.r
        return 0, 0, r.winfo_screenwidth(), r.winfo_screenheight()

    def open(self):
        tk, r = self.bar.tk, self.bar.r
        x, y, w, h = self._mon(); self.geo = (x, y, w, h); g = f"{w}x{h}+{x}+{y}"
        self.win = v = tk.Toplevel(r); v.overrideredirect(True); v.attributes("-topmost", True); v.configure(bg=self.KEY); v.geometry(g)
        try:
            v.attributes("-transparentcolor", self.KEY)
        except Exception:
            v.attributes("-alpha", 0.6)
        self.cv = tk.Canvas(v, width=w, height=h, bg=self.KEY, highlightthickness=0); self.cv.pack()
        self.cv.create_rectangle(2, 2, w - 2, h - 2, outline=self.bar.ACC, width=3, tags="frame")  # çizim modunda olduğunu belli eder
        self.cat = c = tk.Toplevel(r); c.overrideredirect(True); c.attributes("-topmost", True); c.configure(bg="#000000", cursor="pencil"); c.geometry(g)
        c.attributes("-alpha", 0.01)
        c.bind("<ButtonPress-1>", self.down); c.bind("<B1-Motion>", self.move); c.bind("<ButtonRelease-1>", self.up)
        c.bind("<Button-3>", lambda e: self.undo())
        self.items = []; self.mouse = False; self.on = True
        self.tb = self.toolbar()
        for wd in (c, self.tb):
            wd.bind("<Key>", self.key); wd.bind("<Control-z>", lambda e: self.undo()); wd.bind("<Control-Z>", lambda e: self.undo())
        c.focus_force(); self._tbtop(); c.after(80, self._tbtop)  # öne gelen yakalayıcı çubuğun üstüne çıkıyordu → Kapat'a basınca çiziyordu

    def _tbtop(self):
        """Araç çubuğunu yakalayıcının üstüne al (focus_force/deiconify sırayı bozar)."""
        try:
            if self.tb is not None and self.tb.winfo_exists():
                self.tb.lift(); self.tb.attributes("-topmost", True)
        except Exception:
            pass

    def _on_tb(self, e):
        """Yedek: yakalayıcı yine de çubuğun üstündeyse, çubuğun yerine düşen tıklama çizgi olmasın — o düğmeye basılsın."""
        t = self.tb
        if t is None:
            return False
        try:
            X, Y = e.x_root, e.y_root
            if not (t.winfo_rootx() <= X < t.winfo_rootx() + t.winfo_width() and t.winfo_rooty() <= Y < t.winfo_rooty() + t.winfo_height()):
                return False
            self._tbtop()
            for wd in list(self.tbw.values()):
                if wd.winfo_rootx() <= X < wd.winfo_rootx() + wd.winfo_width() and wd.winfo_rooty() <= Y < wd.winfo_rooty() + wd.winfo_height():
                    wd.event_generate("<Button-1>", x=X - wd.winfo_rootx(), y=Y - wd.winfo_rooty())
                    break
        except Exception:
            pass
        return True

    def close(self):
        for wd in (self.tb, self.cat, self.win):
            try:
                if wd is not None:
                    wd.destroy()
            except Exception:
                pass
        self.tb = self.cat = self.win = self.cv = None; self.on = False; self.mouse = False; self.items = []; self.cur = None
        self.save()

    # ---- çizim ----
    def down(self, e):
        self.cur = None
        if self._on_tb(e):
            return
        self.p0 = (e.x, e.y); cv = self.cv
        if self.tool == "pen":
            self.pts = [e.x, e.y, e.x + 1, e.y + 1]
            self.cur = cv.create_line(*self.pts, fill=self.col, width=self.w, capstyle="round", joinstyle="round", smooth=True)
        elif self.tool == "arrow":
            self.cur = cv.create_line(e.x, e.y, e.x + 1, e.y + 1, fill=self.col, width=self.w, capstyle="round", arrow="last", arrowshape=(self.w * 3 + 8, self.w * 3 + 10, self.w + 5))
        elif self.tool == "box":
            self.cur = cv.create_rectangle(e.x, e.y, e.x + 1, e.y + 1, outline=self.col, width=self.w)
        else:
            self.cur = None; self.erase(e)

    def move(self, e):
        if self.tool == "erase":
            return self.erase(e)
        if not self.cur:
            return
        if self.tool == "pen":
            if abs(e.x - self.pts[-2]) + abs(e.y - self.pts[-1]) < 2:
                return
            self.pts += [e.x, e.y]; self.cv.coords(self.cur, *self.pts)
        else:
            self.cv.coords(self.cur, self.p0[0], self.p0[1], e.x, e.y)

    def up(self, e):
        if self.cur:
            i = self.cur; self.items.append(i)
            if self.fade:
                self.cv.after(2600, lambda: self.drop(i))
        self.cur = None

    def drop(self, i):
        if self.cv is not None and i in self.items:
            self.cv.delete(i); self.items.remove(i)

    def erase(self, e):
        r = self.w * 2 + 8
        for i in self.cv.find_overlapping(e.x - r, e.y - r, e.x + r, e.y + r):
            self.drop(i)

    def undo(self):
        if self.items:
            self.drop(self.items[-1])

    def clear(self):
        for i in list(self.items):
            self.drop(i)

    def set_mouse(self, on):
        self.mouse = bool(on)
        if self.cat is None:
            return
        if self.mouse:
            self.cat.withdraw(); self.cv.itemconfigure("frame", state="hidden")
        else:
            self.cat.deiconify(); self.cat.lift(); self.cv.itemconfigure("frame", state="normal"); self.cat.focus_force(); self._tbtop(); self.cat.after(80, self._tbtop)
        self.paint_tb(); self.state()

    def key(self, e):
        k = (e.keysym or "").lower()
        if k == "escape":
            return self.toggle(False)
        if k in "123456" and len(k) == 1:
            self.col = self.COLS[int(k) - 1]
        elif k in ("p", "a", "r", "e"):
            self.tool = {"p": "pen", "a": "arrow", "r": "box", "e": "erase"}[k]
        elif k == "c":
            return self.clear()
        elif k == "m":
            return self.set_mouse(not self.mouse)
        elif k == "f":
            self.fade = not self.fade
        elif k in ("bracketleft", "bracketright"):
            i = self.SIZES.index(self.w) + (1 if k == "bracketright" else -1); self.w = self.SIZES[max(0, min(2, i))]
        else:
            return
        self.save(); self.paint_tb(); self.state()

    # ---- araç çubuğu (sürüklenebilir) ----
    def toolbar(self):
        tk, B = self.bar.tk, self.bar
        x, y, w, h = self.geo
        t = tk.Toplevel(B.r); t.overrideredirect(True); t.attributes("-topmost", True); t.configure(bg=B.BG2, highlightthickness=1, highlightbackground=B.LINE)
        f = tk.Frame(t, bg=B.BG2); f.pack(padx=B.px(6), pady=B.px(6))
        self.tbw = {}

        def btn(key, text, tip, cmd, wide=False):
            lb = tk.Label(f, text=text, bg=B.BG2, fg=B.FG, font=(B.F, 12 if not wide else 10), width=None, padx=B.px(10 if wide else 8), pady=B.px(5), cursor="hand2")
            lb.pack(side="left", padx=B.px(1)); lb.bind("<Button-1>", lambda e: cmd())
            lb.bind("<Enter>", lambda e: (lb.configure(bg=B.LINE) if not getattr(lb, "sel", False) else None, self.tipshow(tip)))
            lb.bind("<Leave>", lambda e: (lb.configure(bg=B.ACC if getattr(lb, "sel", False) else B.BG2), self.tipshow("")))
            self.tbw[key] = lb
            return lb
        grip = tk.Label(f, text="⋮⋮", bg=B.BG2, fg=B.MUTED, font=(B.F, 11), padx=B.px(4), cursor="fleur"); grip.pack(side="left")

        def press(e):
            self._dx, self._dy = e.x_root - t.winfo_x(), e.y_root - t.winfo_y()
        grip.bind("<ButtonPress-1>", press)
        grip.bind("<B1-Motion>", lambda e: t.geometry(f"+{e.x_root - self._dx}+{e.y_root - self._dy}"))
        for k, ic, nm in self.TOOLS:
            btn("t:" + k, ic, f"{nm} ({'PARE'[[a for a, _, _ in self.TOOLS].index(k)]})", lambda k=k: self.pick(tool=k))
        tk.Frame(f, bg=B.LINE, width=1, height=B.px(22)).pack(side="left", padx=B.px(6))
        for i, c in enumerate(self.COLS):
            cv = tk.Canvas(f, width=B.px(24), height=B.px(24), bg=B.BG2, highlightthickness=0, cursor="hand2"); cv.pack(side="left", padx=B.px(1))
            cv.bind("<Button-1>", lambda e, c=c: self.pick(col=c)); cv.bind("<Enter>", lambda e, i=i: self.tipshow(f"Renk ({i + 1})")); cv.bind("<Leave>", lambda e: self.tipshow(""))
            self.tbw["c:" + c] = cv
        btn("w", "", "Kalınlık ([ ])", lambda: self.pick(w=self.SIZES[(self.SIZES.index(self.w) + 1) % 3]))
        tk.Frame(f, bg=B.LINE, width=1, height=B.px(22)).pack(side="left", padx=B.px(6))
        btn("undo", "↶", "Geri al (Ctrl+Z, sağ tık)", self.undo)
        btn("clear", "Temizle", "Hepsini sil (C)", self.clear, True)
        btn("fade", "Solsun", "Çizimler 3 sn sonra kaybolsun (F)", lambda: self.pick(fade=not self.fade), True)
        btn("mouse", "Fare", "Fare modu: tıklamalar alttaki uygulamaya geçer, çizimler kalır (M)", lambda: self.set_mouse(not self.mouse), True)
        btn("x", "✕", f"Kapat (Esc · {BAR.get('dk') or 'Ctrl+Alt+D'})", lambda: self.toggle(False))
        self.tip = tk.Label(t, text="", bg=B.BG2, fg=B.MUTED, font=(B.F, 9)); self.tip.pack(fill="x", padx=B.px(10), pady=(0, B.px(5)))
        t.update_idletasks()
        self.tb = t; self.paint_tb(); t.update_idletasks()
        place = lambda: t.geometry(f"+{x + (w - t.winfo_reqwidth()) // 2}+{y + B.px(14)}") if t.winfo_exists() else None
        place(); t.after(60, place)
        self.paint_tb()
        return t

    def tipshow(self, s):
        if self.tb is not None:
            self.tip.configure(text=s or ("Fare modu — çizmek için Fare'ye bas" if self.mouse else "Sürükle: çiz · sağ tık: geri al · Esc: kapat"))

    def pick(self, **m):
        self.setting(m)
        if "tool" in m and self.mouse:
            self.set_mouse(False)

    def paint_tb(self):
        if self.tb is None:
            return
        B = self.bar
        for k, lb in self.tbw.items():
            if k.startswith("c:"):
                c = k[2:]; lb.delete("all"); s = B.px(24); r = s * (0.36 if c == self.col else 0.27)
                if c == self.col:
                    lb.create_oval(s / 2 - r - 3, s / 2 - r - 3, s / 2 + r + 3, s / 2 + r + 3, outline=B.FG, width=2)
                lb.create_oval(s / 2 - r, s / 2 - r, s / 2 + r, s / 2 + r, fill=c, outline=B.LINE if c == self.COLS[-1] else c)
                continue
            sel = (k == "t:" + self.tool and not self.mouse) or (k == "fade" and self.fade) or (k == "mouse" and self.mouse)
            lb.sel = sel; lb.configure(bg=B.ACC if sel else B.BG2, fg="#0B0C10" if sel else B.FG)
        self.tbw["w"].configure(text={3: "─", 5: "━", 9: "▬"}[self.w])
        self.tipshow("")


class Bar:
    BG, BG2, LINE, FG, MUTED, ACC, OK, ERR = "#141418", "#1D1D24", "#2A2A33", "#ECECF1", "#9A9AA8", "#8AA4FF", "#4ADE80", "#F87171"

    def __init__(self, tk, q):
        self.tk, self.q = tk, q
        self.r = r = tk.Tk()
        r.withdraw(); r.title("Jarvis"); r.overrideredirect(True); r.attributes("-topmost", True); r.configure(bg=self.BG)
        self.S = max(1.0, r.winfo_fpixels("1i") / 96)
        self.F = "Segoe UI" if WIN else "DejaVu Sans"
        self.busy = None; self.rid = None; self.prev = None; self.sel = ""; self.ans = ""; self.steps = {}; self.ask = None
        self.hist = self._lh(); self.hi = None; self.screen = False; self.speak = bool(cfg.get("bar_speak")); self.rec = False; self.shown = False
        self.toasts = []; self.border = None; self.spin = 0
        self._ui()
        self.ink = ScreenInk(self); BAR["ink"] = self.ink
        r.bind("<Escape>", lambda e: self.esc())
        r.bind("<FocusOut>", lambda e: r.after(220, self._blur))
        r.after(60, self.poll); r.after(120, self.anim)
        if not cfg.get("bar_seen"):
            r.after(900, self.welcome)

    # ---- görünüm ----
    def px(self, v):
        return int(v * self.S)

    def _ui(self):
        tk, r, B = self.tk, self.r, self
        f = tk.Frame(r, bg=self.BG, highlightthickness=1, highlightbackground=self.LINE); f.pack(fill="both", expand=True)
        top = tk.Frame(f, bg=self.BG); top.pack(fill="x", padx=self.px(14), pady=(self.px(12), self.px(8)))
        self.orb = tk.Canvas(top, width=self.px(18), height=self.px(18), bg=self.BG, highlightthickness=0); self.orb.pack(side="left", padx=(0, self.px(10)))
        self.e = tk.Entry(top, bg=self.BG, fg=self.FG, insertbackground=self.FG, relief="flat", font=(self.F, 15), highlightthickness=0)
        self.e.pack(side="left", fill="x", expand=True, ipady=self.px(4))
        self.e.bind("<Return>", lambda e: self.submit()); self.e.bind("<Up>", lambda e: self.histmove(-1)); self.e.bind("<Down>", lambda e: self.histmove(1))
        self.bmic = self.btn(top, "🎤", self.mic, "Konuş (tekrar bas: bitir)"); self.bscr = self.btn(top, "🖥", self.toggle_screen, "Ekranımı da gör")
        self.bmenu = self.btn(top, "⋯", self.menu, "Menü")
        self.ph = tk.Label(top, text="", bg=self.BG, fg=self.MUTED, font=(self.F, 10))
        self.ctx = tk.Frame(f, bg=self.BG)
        self.chips = tk.Frame(f, bg=self.BG)
        self.stepl = tk.Label(f, text="", bg=self.BG, fg=self.MUTED, font=(self.F, 10), justify="left", anchor="w", wraplength=self.px(680))
        self.t = tk.Text(f, bg=self.BG, fg=self.FG, relief="flat", wrap="word", font=(self.F, 12), height=1, highlightthickness=0,
                         padx=self.px(16), pady=self.px(4), cursor="arrow", spacing2=self.px(2), spacing3=self.px(4))
        self.t.tag_configure("err", foreground=self.ERR); self.t.tag_configure("dim", foreground=self.MUTED); self.t.tag_configure("src", foreground=self.ACC)
        self.askf = tk.Frame(f, bg=self.BG2)
        self.foot = tk.Frame(f, bg=self.BG)
        self.hint = tk.Label(f, text="Enter gönder · Esc gizle · ↑ geçmiş", bg=self.BG, fg=self.MUTED, font=(self.F, 9), anchor="w")
        self.top = top
        self.relayout()

    def relayout(self):
        """İsteğe bağlı parçalar hep aynı sırayla: seçili metin · hızlı işlemler · adımlar · yanıt · onay · düğmeler · ipucu."""
        P = self.px
        for w in (self.ctx, self.chips, self.stepl, self.t, self.askf, self.foot, self.hint):
            w.pack_forget()
        if self.sel:
            self.ctx.pack(fill="x", padx=P(16), pady=(0, P(6)))
            self.chips.pack(fill="x", padx=P(16), pady=(0, P(8)))
        if self.stepl.cget("text"):
            self.stepl.pack(fill="x", padx=P(16))
        if self.t.get("1.0", "end-1c").strip():
            self.t.pack(fill="both", expand=True)
        if self.ask:
            self.askf.pack(fill="x", padx=P(14), pady=(0, P(8)))
        if self.foot.winfo_children():
            self.foot.pack(fill="x", padx=P(16), pady=(P(4), P(8)))
        self.hint.pack(fill="x", padx=P(16), pady=(0, P(8)))
        self.place()

    def btn(self, p, txt, fn, tip="", kind="ib"):
        tk = self.tk
        b = tk.Label(p, text=txt, bg=self.BG if kind == "ib" else self.BG2, fg=self.FG if kind != "ib" else self.MUTED,
                     font=(self.F, 13 if kind == "ib" else 10, "normal"), padx=self.px(8 if kind == "ib" else 12), pady=self.px(3 if kind == "ib" else 5), cursor="hand2")
        if kind == "pri":
            b.configure(bg=self.ACC, fg="#0B0B12")
        b.bind("<Button-1>", lambda e: fn())
        b.bind("<Enter>", lambda e: b.configure(fg=self.FG) if kind == "ib" else None)
        b.bind("<Leave>", lambda e: b.configure(fg=(self.ACC if getattr(b, "_on", False) else self.MUTED)) if kind == "ib" else None)
        b._tip = tip
        if kind == "ib":
            b.pack(side="left", padx=(self.px(2), 0))
        return b

    def place(self):
        r = self.r; r.update_idletasks()
        w = self.px(720); h = min(r.winfo_reqheight(), int(r.winfo_screenheight() * 0.78))
        x = (r.winfo_screenwidth() - w) // 2; y = int(r.winfo_screenheight() * 0.14)
        r.geometry(f"{w}x{h}+{x}+{y}")

    def fit_text(self):
        t = self.t
        n = int(t.index("end-1c").split(".")[0])
        try:
            lines = t.count("1.0", "end", "displaylines")[0]
        except Exception:
            lines = n
        t.configure(height=max(1, min(18, lines)))
        self.place()

    def show(self, hwnd=None, sel=""):
        r = self.r
        if hwnd is not None:
            self.prev = hwnd
        self.stop_voice()
        if sel:
            self.set_sel(sel)
        r.deiconify(); r.lift(); r.attributes("-topmost", True)
        self.shown = True
        r.after(10, self._focus)
        if WIN:
            try:
                h = ctypes.windll.user32.GetParent(r.winfo_id()) or r.winfo_id()
                ctypes.windll.dwmapi.DwmSetWindowAttribute(h, 33, ctypes.byref(ctypes.c_int(2)), 4)  # Windows 11 yuvarlak köşe
                self.q.bar_hwnds = {h, r.winfo_id()}
            except Exception:
                pass
        self.place()

    def _focus(self):
        r = self.r
        r.focus_force(); self.e.focus_set()
        if WIN:
            try:
                u = ctypes.windll.user32; h = u.GetParent(r.winfo_id()) or r.winfo_id()
                u.keybd_event(0x12, 0, 0, 0); u.SetForegroundWindow(h); u.keybd_event(0x12, 0, 2, 0)
            except Exception:
                pass

    def hide(self):
        self.r.withdraw(); self.shown = False

    def _blur(self):
        if not self.shown or self.ask or self.rec:
            return
        try:
            if self.r.focus_get() is None:
                self.hide()
        except Exception:
            self.hide()

    def esc(self):
        if self.ask:
            return self.answer_ask(False)
        if self.e.get():
            self.e.delete(0, "end"); return
        self.hide()

    # ---- seçili metin ----
    def set_sel(self, sel):
        tk = self.tk
        self.sel = sel
        for w in self.ctx.winfo_children() + self.chips.winfo_children():
            w.destroy()
        if not sel:
            return self.relayout()
        short = re.sub(r"\s+", " ", sel)[:64] + ("…" if len(sel) > 64 else "")
        x = self.btn(self.ctx, "×", lambda: self.set_sel(""), "Seçimi bırak"); x.pack_configure(side="right")
        tk.Label(self.ctx, text=f"Seçili metin · {len(sel)} harf", bg=self.BG, fg=self.ACC, font=(self.F, 9, "bold")).pack(side="left")
        tk.Label(self.ctx, text="“" + short + "”", bg=self.BG, fg=self.MUTED, font=(self.F, 10), anchor="w").pack(side="left", fill="x", expand=True, padx=(self.px(8), 0))
        for name, prompt in SEL_ACTS:
            b = self.btn(self.chips, name, lambda p=prompt, n=name: self.submit(p, n), kind="chip"); b.pack(side="left", padx=(0, self.px(6)))
        self.relayout()

    # ---- gönder ----
    def submit(self, preset=None, label=None):
        q = (preset or self.e.get()).strip()
        if not q or not LOOP:
            return
        if not preset:
            self.hist = [h for h in self.hist if h != q][-49:] + [q]; self._sh(); self.hi = None
        text = q
        if self.sel:
            text = f"{q}\n\n[Seçili metin]\n{self.sel}"
        if self.screen:
            text = "Ekranıma bak (önce ekran görüntüsü al) ve şunu yap: " + text
        if not preset:
            self.e.delete(0, "end")
        self.e.configure(fg=self.FG)
        self.ans = ""; self.steps = {}
        self.t.configure(state="normal"); self.t.delete("1.0", "end")
        self.t.insert("end", "› " + (label + " · seçili metin" if label else q[:160]) + "\n", "dim")
        self.t.configure(state="disabled"); self.stepl.configure(text="")
        self.clear_foot(); self.ask = None; self.relayout(); self.fit_text()
        self.rid = "b" + secrets.token_hex(3); self.busy = time.time()
        rid = self.rid
        asyncio.run_coroutine_threadsafe(self._say(rid, text), LOOP)

    async def _say(self, rid, text):
        s = BAR["sess"]
        if s.task and not s.task.done():
            s.task.cancel()
            try:
                await s.task
            except BaseException:
                pass
        s.task = asyncio.current_task()
        await handle_say(s, rid, text)

    def stop(self):
        s = BAR["sess"]
        if s and s.task and not s.task.done():
            LOOP.call_soon_threadsafe(s.task.cancel)

    # ---- çekirdekten gelenler ----
    def poll(self):
        try:
            for _ in range(60):
                m = self.q.get_nowait()
                try:
                    self.on(m)
                except Exception as e:
                    log("bar:", repr(e))
        except Exception:
            pass
        self.r.after(50, self.poll)

    def on(self, m):
        t = m.get("t")
        if t == "_draw":
            return self.ink.toggle(m.get("on"))
        if t == "_drawset":
            return self.ink.setting(m)
        if t == "_drawq":
            return self.ink.state()
        if t == "_show":
            if self.shown and not m.get("sel"):
                return self.hide()
            return self.show(m.get("hwnd"), m.get("sel") or "")
        if t == "_hk":
            BAR["hk"] = m.get("name") or ""; BAR["dk"] = m.get("draw") or ""
            self.hint.configure(text=f"Enter gönder · Esc gizle · ↑ geçmiş · her yerden {BAR['hk'] or 'kısayol alınamadı'}")
            return
        if t == "_busy":
            try:
                LOCAL.open(f"http://127.0.0.1:{PORT}/bar", timeout=3).read()  # zaten çalışan Jarvis'in barını aç
            except Exception:
                pass
            os._exit(0)
        if t == "_fatal":
            self.show(); self.write("Jarvis başlatılamadı: " + m.get("msg", ""), "err"); return
        if t == "alarm":
            return self.toast("Jarvis", m.get("text", ""), beep=True)
        if t == "updating":
            self.hint.configure(text=f"Güncelleniyor ({m.get('v')})…"); return
        if t == "stt":
            self.rec_ui(False)
            if m.get("err"):
                self.e.delete(0, "end"); self.e.insert(0, m["err"]); self.e.configure(fg=self.ERR); return
            self.e.delete(0, "end"); self.e.insert(0, m.get("text", "")); self.e.configure(fg=self.FG)
            if m.get("text"):
                self.submit()
            return
        if t == "tts":
            if m.get("b64"):
                self.play(base64.b64decode(m["b64"]))
            return
        if m.get("id") != self.rid:
            return
        if t in ("quick", "delta"):
            txt = re.sub(r"\*\*|__", "", m.get("text", ""))
            self.ans += txt + ("\n" if t == "quick" else "")
            self.write(txt + ("\n" if t == "quick" else ""))
        elif t == "step":
            self.steps[m.get("sid")] = (m.get("label", ""), m.get("state", "run"), m.get("tool", ""))
            self.paint_steps()
            if m.get("tool") in CONTROL_TOOLS or (m.get("label", "").startswith(("Tıklan", "Yazılıyor", "Tuş"))):
                self.control(m.get("state") == "run")
        elif t == "note":
            self.steps["n"] = (m.get("text", "")[:140], "note", ""); self.paint_steps()
        elif t == "plan":
            st = m.get("steps") or []; d = int(m.get("done") or 0)
            self.steps["plan"] = ("Plan: " + " → ".join(("✓ " if i < d else "") + s for i, s in enumerate(st))[:300], "note", ""); self.paint_steps()
        elif t == "src":
            self.src = [x.get("u") for x in m.get("items") or []]
            self.write("\nKaynaklar: " + "  ".join(x.get("h", "") for x in m.get("items") or []) + "\n", "src")
        elif t == "ask":
            self.show_ask(m)
        elif t == "askgone":
            self.hide_ask()
        elif t == "error":
            self.write(m.get("msg", "") + "\n", "err")
        elif t == "done":
            self.busy = None; self.control(False); self.hide_ask()
            if m.get("r") == "stopped":
                self.write("\n(durduruldu)", "dim")
            self.steps = {k: (l, "ok" if s == "run" else s, tl) for k, (l, s, tl) in self.steps.items()}; self.paint_steps(final=True)
            self.foot_buttons()
            if not self.shown and self.ans.strip():
                self.toast("Jarvis bitti", self.ans.strip())
            if self.speak and self.ans.strip():
                asyncio.run_coroutine_threadsafe(handle_tts(BAR["sess"], {"id": "bar", "text": self.ans[:1100], "voice": cfg.get("bar_voice") or "tr-TR-EmelNeural"}), LOOP)

    def write(self, txt, tag=None):
        was = self.t.winfo_ismapped()
        self.t.configure(state="normal"); self.t.insert("end", txt, tag or ()); self.t.see("end"); self.t.configure(state="disabled")
        if not was:
            self.relayout()
        self.fit_text()

    def paint_steps(self, final=False):
        L = []
        for lbl, st, _ in list(self.steps.values())[-5:]:
            mark = {"run": "◌", "ok": "✓", "err": "✕", "note": "·"}.get(st, "·")
            L.append(f"{mark} {lbl}")
        was = bool(self.stepl.winfo_ismapped())
        self.stepl.configure(text="\n".join(L))
        self.relayout() if not was else self.place()

    # ---- onay ----
    def show_ask(self, m):
        tk = self.tk
        self.ask = m.get("aid")
        for w in self.askf.winfo_children():
            w.destroy()
        tk.Label(self.askf, text="Onay gerekiyor: " + (m.get("title") or ""), bg=self.BG2, fg=self.FG, font=(self.F, 11, "bold"), anchor="w", wraplength=self.px(660), justify="left").pack(fill="x", padx=self.px(12), pady=(self.px(10), 0))
        if m.get("detail"):
            tk.Label(self.askf, text=str(m["detail"])[:400], bg=self.BG2, fg=self.MUTED, font=(self.F, 10), anchor="w", wraplength=self.px(660), justify="left").pack(fill="x", padx=self.px(12))
        row = tk.Frame(self.askf, bg=self.BG2); row.pack(fill="x", padx=self.px(12), pady=self.px(10))
        self.btn(row, "Evet, yap", lambda: self.answer_ask(True), kind="pri").pack(side="left")
        self.btn(row, "Hayır", lambda: self.answer_ask(False), kind="chip").pack(side="left", padx=self.px(8))
        self.relayout()
        if not self.shown:
            self.show()

    def answer_ask(self, ok):
        aid = self.ask
        self.hide_ask()
        s = BAR["sess"]
        f = s.asks.get(aid) if s else None
        if f:
            LOOP.call_soon_threadsafe(lambda: f.done() or f.set_result(ok))

    def hide_ask(self):
        self.ask = None; self.relayout()

    # ---- alttaki işlemler ----
    def clear_foot(self):
        for w in self.foot.winfo_children():
            w.destroy()

    def foot_buttons(self):
        self.clear_foot()
        a = self.ans.strip()
        if not a:
            return
        if self.sel and self.prev:
            self.btn(self.foot, "Yerine yaz", self.replace, kind="pri").pack(side="left", padx=(0, self.px(6)))
        if LASTDIR[0] and time.time() - LASTDIR[1] < 20:
            d = LASTDIR[0]
            self.btn(self.foot, "Klasörü aç", lambda: open_any(str(d)), kind="pri").pack(side="left", padx=(0, self.px(6)))
            self.btn(self.foot, "Geri al", lambda: self.say_local(undo_last()), kind="chip").pack(side="left", padx=(0, self.px(6)))
        self.btn(self.foot, "Kopyala", lambda: (cb_set(a), self.flash("Kopyalandı")), kind="chip").pack(side="left", padx=(0, self.px(6)))
        self.btn(self.foot, "Sesli oku", lambda: asyncio.run_coroutine_threadsafe(handle_tts(BAR["sess"], {"id": "bar", "text": a[:1100], "voice": cfg.get("bar_voice") or "tr-TR-EmelNeural"}), LOOP), kind="chip").pack(side="left", padx=(0, self.px(6)))
        self.btn(self.foot, "AppShell'de aç", lambda: __import__("webbrowser").open(HUB + "apps/jarvis/"), kind="chip").pack(side="left")
        self.relayout()

    def replace(self):
        a, h = self.ans.strip(), self.prev
        self.hide(); self.set_sel("")
        threading.Thread(target=paste_into, args=(h, a), daemon=True).start()

    def flash(self, txt):
        old = self.hint.cget("text"); self.hint.configure(text=txt, fg=self.OK)
        self.r.after(1400, lambda: self.hint.configure(text=old, fg=self.MUTED))

    # ---- geçmiş ----
    def _lh(self):
        try:
            return json.loads((ROOT / "bar_gecmis.json").read_text("utf-8"))[-50:]
        except Exception:
            return []

    def _sh(self):
        try:
            (ROOT / "bar_gecmis.json").write_text(json.dumps(self.hist[-50:], ensure_ascii=False), "utf-8")
        except Exception:
            pass

    def histmove(self, d):
        if not self.hist:
            return "break"
        self.hi = (len(self.hist) if self.hi is None else self.hi) + d
        self.hi = max(0, min(len(self.hist), self.hi))
        self.e.delete(0, "end")
        if self.hi < len(self.hist):
            self.e.insert(0, self.hist[self.hi])
        return "break"

    # ---- ekran, menü ----
    def toggle_screen(self):
        self.screen = not self.screen; self.bscr._on = self.screen
        self.bscr.configure(fg=self.ACC if self.screen else self.MUTED)
        self.flash("Ekranını da görecek (ekran görüntüsü alır)" if self.screen else "Ekran kapalı")

    def menu(self):
        tk = self.tk
        m = tk.Menu(self.r, tearoff=0, bg=self.BG2, fg=self.FG, activebackground=self.LINE, activeforeground=self.FG, font=(self.F, 10))
        m.add_command(label="Yeni sohbet", command=lambda: (BAR["sess"].hist.clear(), self.t.delete("1.0", "end"), self.flash("Yeni sohbet")))
        m.add_command(label=("✓ " if self.speak else "   ") + "Cevapları sesli oku", command=self.toggle_speak)
        m.add_command(label=("✓ " if cfg.get("bar_sel", True) else "   ") + "Seçili metni otomatik al", command=lambda: (cfg.__setitem__("bar_sel", not cfg.get("bar_sel", True)), save_cfg()))
        m.add_command(label=("✓ " if WIN and startup_lnk().exists() else "   ") + "Windows açılınca başlat", command=lambda: self.say_local(autostart(not (WIN and startup_lnk().exists()))))
        m.add_command(label=("✓ " if cfg.get("phone") else "   ") + "Telefondan komut al…", command=lambda: self.say_local(phone_cmd("telefondan komut almayı " + ("kapat" if cfg.get("phone") else "aç"))))
        m.add_command(label=f"Ekrana çiz ({BAR.get('dk') or 'kısayol yok'})", command=lambda: self.ink.toggle(True))
        m.add_command(label="Rutinlerim", command=lambda: self.say_local(jobs_cmd("rutinlerim")))
        m.add_command(label="Kendini dene (rapor)", command=lambda: (self.e.delete(0, "end"), self.e.insert(0, "kendini dene"), self.submit()))
        m.add_command(label="Son dosya işini geri al", command=lambda: self.say_local(undo_last()))
        m.add_separator()
        m.add_command(label="AppShell'de aç", command=lambda: __import__("webbrowser").open(HUB + "apps/jarvis/"))
        m.add_command(label=f"Eşleştirme kodu: {cfg.get('pair')}", state="disabled")
        m.add_command(label="Jarvis'i kapat", command=lambda: os._exit(0))
        x, y = self.bmenu.winfo_rootx(), self.bmenu.winfo_rooty() + self.bmenu.winfo_height()
        m.tk_popup(x, y)

    def say_local(self, txt):
        self.show(); self.ans = txt; self.steps = {}; self.stepl.configure(text="")
        self.t.configure(state="normal"); self.t.delete("1.0", "end"); self.clear_foot(); self.write(txt + "\n"); self.relayout()

    def toggle_speak(self):
        self.speak = not self.speak; cfg["bar_speak"] = self.speak; save_cfg()
        self.flash("Cevapları sesli okuyacak" if self.speak else "Sessiz")

    def welcome(self):
        cfg["bar_seen"] = True; save_cfg()
        self.show()
        hk = BAR["hk"] or "Alt+J"
        self.write(f"Merhaba! Artık beni her yerden {hk} ile açabilirsin — AppShell kapalıyken de.\n"
                   "Bir yerde metin seçip kısayola basarsan onu da görürüm: özetle, düzelt, çevir, “yerine yaz”.\n"
                   "Örnek: “her sabah 9'da hava durumunu söyle” · “telefondan komut almayı aç” · 🖥 ile ekranını görürüm.\n")
        if WIN and not startup_lnk().exists():
            self.clear_foot()
            self.btn(self.foot, "Windows açılınca başlasın", lambda: self.say_local(autostart(True)), kind="pri").pack(side="left")
            self.relayout()

    # ---- ses: kayıt (MCI) → yazı; yanıtı oku ----
    def mic(self):
        if not WIN:
            return self.flash("Ses kaydı sadece Windows'ta")
        mci = ctypes.windll.winmm.mciSendStringW
        if not self.rec:
            if not stt_provs():
                return self.say_local("Sesle konuşmak için Groq ya da Gemini anahtarı gerekiyor (AppShell → Jarvis → Ayarlar; ücretsiz).")
            self.stop_voice()
            mci("close jrec", None, 0, None)
            if mci("open new type waveaudio alias jrec", None, 0, None) != 0:
                return self.flash("Mikrofon açılamadı")
            mci("set jrec bitspersample 16 channels 1 samplespersec 16000 alignment 2 bytespersec 32000", None, 0, None)
            mci("record jrec", None, 0, None)
            self.rec_ui(True); self.rec_t = time.time()
            self.r.after(30000, lambda: self.rec and self.mic())
        else:
            p = pathlib.Path(tempfile.gettempdir()) / "jarvis_ses.wav"
            mci("stop jrec", None, 0, None); mci(f'save jrec "{p}"', None, 0, None); mci("close jrec", None, 0, None)
            self.rec = False; self.e.delete(0, "end"); self.e.insert(0, "Yazıya çevriliyor…"); self.e.configure(fg=self.MUTED)
            try:
                b64 = base64.b64encode(p.read_bytes()).decode()
            except Exception:
                b64 = ""
            asyncio.run_coroutine_threadsafe(handle_stt(BAR["sess"], {"id": "bar", "b64": b64}), LOOP)

    def rec_ui(self, on):
        self.rec = on
        self.bmic.configure(fg=self.ERR if on else self.MUTED)
        if on:
            self.e.delete(0, "end"); self.e.insert(0, "Dinliyorum… bitince 🎤'a ya da Enter'a bas"); self.e.configure(fg=self.MUTED)
            self.e.bind("<Return>", lambda e: self.mic())
        else:
            self.e.bind("<Return>", lambda e: self.submit())

    def play(self, mp3):
        if not WIN:
            return
        mci = ctypes.windll.winmm.mciSendStringW
        p = pathlib.Path(tempfile.gettempdir()) / f"jarvis_{secrets.token_hex(3)}.mp3"
        p.write_bytes(mp3)
        mci("close jtts", None, 0, None)
        mci(f'open "{p}" type mpegvideo alias jtts', None, 0, None); mci("play jtts", None, 0, None)

    def stop_voice(self):
        if WIN:
            ctypes.windll.winmm.mciSendStringW("close jtts", None, 0, None)

    # ---- kontrol çerçevesi: Jarvis fareyi/klavyeyi kullanırken ekran kenarı parlar ----
    def control(self, on):
        tk = self.tk
        if on and not self.border and (WIN or "--bar-test" in sys.argv):
            b = tk.Toplevel(self.r); b.overrideredirect(True); b.attributes("-topmost", True)
            W, H = self.r.winfo_screenwidth(), self.r.winfo_screenheight()
            b.geometry(f"{W}x{H}+0+0"); key = "#010203"; b.configure(bg=key)
            try:
                b.attributes("-transparentcolor", key)
            except Exception:
                b.attributes("-alpha", 0.25)
            c = tk.Canvas(b, width=W, height=H, bg=key, highlightthickness=0); c.pack()
            c.create_rectangle(2, 2, W - 2, H - 2, outline="#FF5A5F", width=4)
            c.create_text(W // 2, 18, text=f"Jarvis bilgisayarı kullanıyor · durdurmak için {BAR['hk'] or 'Alt+J'} → Durdur", fill="#FF5A5F", font=(self.F, 11, "bold"))
            self.border = b
            if self.shown:
                self.clear_foot(); self.btn(self.foot, "Durdur", self.stop, kind="pri").pack(side="left"); self.relayout()
        elif not on and self.border:
            self.border.destroy(); self.border = None

    # ---- bildirim (bar gizliyken iş bitince / alarm / rutin / telefon) ----
    def toast(self, title, text, beep=False):
        tk = self.tk
        w = tk.Toplevel(self.r); w.overrideredirect(True); w.attributes("-topmost", True); w.configure(bg=self.BG2, highlightthickness=1, highlightbackground=self.LINE)
        tk.Label(w, text=title, bg=self.BG2, fg=self.ACC, font=(self.F, 10, "bold"), anchor="w").pack(fill="x", padx=self.px(14), pady=(self.px(10), 0))
        tk.Label(w, text=re.sub(r"\s+", " ", text)[:260], bg=self.BG2, fg=self.FG, font=(self.F, 10), anchor="w", justify="left", wraplength=self.px(330)).pack(fill="x", padx=self.px(14), pady=(self.px(2), self.px(10)))
        w.update_idletasks()
        W, H = self.px(360), w.winfo_reqheight()
        y = self.r.winfo_screenheight() - H - self.px(70) - sum(t.winfo_height() + self.px(8) for t in self.toasts if t.winfo_exists())
        w.geometry(f"{W}x{H}+{self.r.winfo_screenwidth() - W - self.px(18)}+{y}")
        self.toasts.append(w)

        def close(e=None):
            if w.winfo_exists():
                w.destroy()
            self.toasts[:] = [t for t in self.toasts if t.winfo_exists()]
        w.bind("<Button-1>", lambda e: (close(), self.show()))
        for c in w.winfo_children():
            c.bind("<Button-1>", lambda e: (close(), self.show()))
        w.after(9000, close)
        if beep and WIN:
            try:
                import winsound; winsound.MessageBeep(0x40)
            except Exception:
                pass

    # ---- düşünürken nabız ----
    def anim(self):
        c = self.orb; c.delete("all"); s = self.px(18)
        if self.busy:
            self.spin = (self.spin + 1) % 24
            k = 0.5 + 0.5 * abs(12 - self.spin) / 12
            r = s * (0.28 + 0.14 * k)
            c.create_oval(s / 2 - r, s / 2 - r, s / 2 + r, s / 2 + r, fill=self.ACC, outline="")
        else:
            c.create_oval(s * .22, s * .22, s * .78, s * .78, fill=self.ERR if self.rec else ("#5B5B66" if not LOOP else self.ACC), outline="")
        self.r.after(60 if self.busy else 400, self.anim)

    def run(self):
        self.r.mainloop()


async def main():
    for i in range(60 if "--bekle" in sys.argv else 1):  # güncellemeden sonra: eski süreç kapıyı bırakana kadar bekle
        try:
            srv = await asyncio.start_server(on_conn, "127.0.0.1", PORT); break
        except OSError:
            if i == (59 if "--bekle" in sys.argv else 0):
                raise
            await asyncio.sleep(0.25)
    asyncio.create_task(update_loop())
    global LOOP
    LOOP = asyncio.get_running_loop()
    if BAR["q"] is not None:  # masaüstü bar bu süreçte: kendi oturumu (alarm/rutin bildirimleri de ona gelir)
        BAR["sess"] = Session(_QWS(BAR["q"])); SESS.add(BAR["sess"])
    asyncio.create_task(jobs_loop())
    threading.Thread(target=_phone_reader, args=(LOOP,), daemon=True).start()
    for t in _timers():  # yeniden başlayınca (güncelleme) kurulu zamanlayıcılar devam etsin
        sched(t)
    print("\n  ╭──────────────────────────────╮\n  │   J A R V I S   hazır        │\n  ╰──────────────────────────────╯")
    print(f"  Eşleştirme kodu: {cfg['pair']}   (AppShell → Jarvis'te bir kez gir)")
    print(f"  Yapay zekâ: {PNAME[prov()]} · anahtar {'var ✓' if key_of(prov()) else 'yok — Jarvis ekranındaki Ayarlar’dan ekle (Gemini ücretsiz)'}")
    print(f"  Mod: {'SAHTE (hiçbir şey yapılmaz)' if MOCK else 'gerçek'} · {OS} · sürüm {VERSION}")
    print("  Bu pencereyi kapatma; Jarvis bu çalıştıkça çalışır. Durdurmak: pencereyi kapat ya da Ctrl+C\n", flush=True)
    async with srv:
        await srv.serve_forever()


if __name__ == "__main__":
    if "--hizli-test" in sys.argv:  # hızlı yol eşleşmelerini dene (hiçbir şey açmaz)
        MOCK = True
        for c in sys.argv[sys.argv.index("--hizli-test") + 1:]:
            try:
                print(f"{c!r:45} → {quick(c)}")
            except Exception as e:
                print(f"{c!r:45} → HATA {type(e).__name__}: {e}")
        sys.exit()
    self_update()
    if bar_ok():
        run_bar(); sys.exit()
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\nJarvis kapandı.")
    except OSError as e:
        if getattr(e, "errno", None) in (98, 10048, 48) or getattr(e, "winerror", None) == 10048:  # adres kullanımda
            print(f"\n  Jarvis zaten çalışıyor (port {PORT} dolu). Açık olan Jarvis penceresini kullan ya da onu kapatıp yeniden başlat.")
            if WIN:
                input("  Kapatmak için Enter… ")
        else:
            raise
