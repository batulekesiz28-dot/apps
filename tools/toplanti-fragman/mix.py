#!/usr/bin/env python3
"""Toplantı tanıtım filminin sesi: müziği filmin saniyelerine göre dizer, geçiş efektlerini ekler, fragman.mp3 yazar.

  python3 mix.py muzik.ogg cikti.wav .023 120.06      (numpy, scipy, soundfile; son iki sayı müziğin faz ve temposu)
  ffmpeg -i cikti.wav -c:a libmp3lame -b:a 160k -ar 44100 apps/toplanti/fragman.mp3

Müziğin kaynağı ve isteği: README.md. Saniyeler trailer.js'teki CH/HITS/END ile AYNI olmalı; biri değişirse öbürü de.
KES: [filmde başlangıç, müzikte başlangıç, uzunluk] — müzik 120 BPM, ölçü 2 sn, cümle 8 sn; ekler hep ölçü başında, 60 ms geçişli.
"""
import sys
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

T = 118.0
FAZ = float(sys.argv[3]) if len(sys.argv) > 3 else 0.0      # müziğin ilk vuruş kayması (sn)
BPM = float(sys.argv[4]) if len(sys.argv) > 4 else 120.0
KES = [(0, 11.5, 92.5), (92.5, 32, 18), (110.5, 104, 7.5)]
GIRIS = 3.0                            # soğuk açılışta (0–4.3 sn) müzik çok kısık: bu kadar yükselt
SUS = [(37.0, 37.5), (110.0, 110.5)]   # büyük vuruştan önce yarım saniye nefes
WH = [8.5, 16.5, 22.5, 32.5, 44.5, 52.5, 58.5, 64.5, 68.5, 74.5, 80.5, 86.5, 92.5, 98.5, 104.5]   # sahne geçişleri: hışırtı
IM = [(4.5, 1), (37.5, .9), (45.5, .55), (50, .5), (110.5, 1)]                                   # vuruş (flaş anları)
TIK = [(.5, .5), (1.2, .5), (1.9, .55)]                                                          # soğuk açılış kelimeleri

x, SR = sf.read(sys.argv[1], dtype='float64', always_2d=True)
x = np.repeat(x, 2, 1)[:, :2] if x.shape[1] == 1 else x
N = int(T * SR)
rng = np.random.default_rng(7)
k = 120.0 / BPM                       # müzik saniyesi = film saniyesi * k
tt = lambda d: np.arange(int(d * SR)) / SR


def kes(m0, d):                       # müzikten parça: küçük tempo sapmasını da düzeltir
    t = (np.arange(int(d * SR)) / SR + m0) * k + FAZ
    p = np.clip(t * SR, 0, len(x) - 2)
    i = p.astype(int)
    f = (p - i)[:, None]
    return x[i] * (1 - f) + x[i + 1] * f


mus = np.zeros((N, 2))
F = int(.06 * SR)
for n, (a, m, d) in enumerate(KES):
    bas = .03 if n else 0             # ek yerinde önceki parça biraz sürer, yenisi vuruştan hemen önce girer
    s = kes(m - bas, d + bas + .03)
    r = np.sin(np.linspace(0, np.pi / 2, F))[:, None]
    if n:
        s[:F] *= r
    if n < len(KES) - 1:
        s[-F:] *= r[::-1]
    i = int((a - bas) * SR)
    s = s[:N - i]
    mus[i:i + len(s)] += s

fx = np.zeros((N, 2))


def koy(t, s, g=1.0, pan=0.0):
    i = int(t * SR)
    s = s[:max(0, N - i)]
    s = s if s.ndim == 2 else np.stack([s * (1 - max(0, pan)), s * (1 + min(0, pan))], 1)
    fx[i:i + len(s)] += s * g


def bant(s, lo, hi):
    return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), s, axis=0)


def hisirti(d=.62):                   # iki yana açılan hava sesi; en yüksek yeri geçiş anı
    t = tt(d)
    s = rng.standard_normal((len(t), 2))
    a, b = bant(s, 300, 1400), bant(s, 1400, 7000)
    e = np.minimum((t / (d * .62)) ** 2.4, np.exp(-(t - d * .62) * 13) * (t > d * .62) + (t <= d * .62))
    u = np.clip(t / (d * .62), 0, 1)[:, None]
    return (a * (1 - u * .5) + b * u) * e[:, None]


def vurus(d=2.6):                     # derin vuruş + kısa patlama + hava kuyruğu
    t = tt(d)
    f = 34 + 62 * np.exp(-t * 9)
    alt = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.4)
    h = rng.standard_normal((len(t), 2))
    p = bant(h, 90, 2600) * np.exp(-t * 9)[:, None] * .55
    q = bant(h, 2000, 9000) * np.exp(-t * 2.6)[:, None] * .10
    return np.tanh((alt[:, None] + p + q) * 1.3)


def yukselis(d):                      # vuruştan önce büyüyen ses
    t = tt(d)
    s = rng.standard_normal((len(t), 2))
    u = (t / d)[:, None]
    return (bant(s, 400, 2500) * (1 - u) + bant(s, 2500, 10000) * u) * u ** 2.6


for t in WH:
    koy(t - .40, hisirti(), .26)
for t, g in IM:
    koy(t, vurus(), .55 * g)
for t, g in TIK:
    koy(t, vurus(.9), .42 * g)
koy(2.7, yukselis(1.8), .22)
koy(36.3, yukselis(1.2), .24)
koy(108.5, yukselis(2.0), .26)
koy(66.7, yukselis(1.8), .2)
# Zippo: kapak + çark (40.85, 41.1), yanma çıtırtısı 41.6–43.5
for t, f, g in [(40.86, 3200, .5), (40.9, 5200, .4), (41.08, 6800, .35), (41.12, 7400, .3), (43.86, 2400, .55)]:
    n = tt(.09)
    koy(t, (np.sin(2 * np.pi * f * n) * .4 + bant(rng.standard_normal(len(n)), 1500, 9000) * .6) * np.exp(-n * 70), g * .5)
t = 41.55
while t < 43.5:
    n = tt(.03)
    koy(t, bant(rng.standard_normal(len(n)), 1200, 8000) * np.exp(-n * 160), rng.uniform(.06, .3), rng.uniform(-.5, .5))
    t += rng.exponential(.035)

# müziğin sesini eşitle, vuruşlarda müziği hafifçe geri çek
mus *= .2 / np.sqrt((mus[int(6 * SR):int(50 * SR)] ** 2).mean())
g = np.ones(N)
g[:int(4.42 * SR)] = GIRIS
i, j = int(55.5 * SR), int(68.3 * SR)   # sakin bölüm (altyazı, Yardımcı) telefonda duyulsun
g[i:j] = np.interp(np.arange(j - i) / SR, [0, 4, 9, 12.8], [1, 2.4, 2.4, 1])
for a, b in SUS:
    i, j = int(a * SR), int(b * SR)
    g[i:j] = np.interp(np.arange(j - i) / SR, [0, .05, b - a - .02, b - a], [1, .06, .06, 1])
for t, v in IM + TIK:
    i = int(t * SR)
    n = tt(.45)[:N - i]
    g[i:i + len(n)] = np.minimum(g[i:i + len(n)], 1 - .45 * v * np.exp(-n * 7))
out = mus * g[:, None] + fx * .75
# yumuşak sınırlayıcı: tepe −1 dB
a = np.abs(out).max(1)
w = int(.004 * SR)
from scipy.ndimage import maximum_filter1d, uniform_filter1d
C = .8
gr = np.minimum(1, C / np.maximum(maximum_filter1d(a, 2 * w + 1), 1e-9))
out *= uniform_filter1d(gr, 2 * w + 1)[:, None]
out *= .89 / np.abs(out).max()
f = int(2.6 * SR)
out[-f:] *= np.cos(np.linspace(0, np.pi / 2, f))[:, None] ** 1.5
out[:int(.01 * SR)] *= np.linspace(0, 1, int(.01 * SR))[:, None]
sf.write(sys.argv[2], out, SR, subtype='PCM_16')
print('sn', len(out) / SR, 'tepe', round(20 * np.log10(np.abs(out).max()), 1), 'rms', round(20 * np.log10(np.sqrt((out ** 2).mean())), 1),
      'en çok kısma dB', round(20 * np.log10(gr.min()), 1))
