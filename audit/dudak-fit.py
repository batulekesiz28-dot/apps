"""Hazır TR için ortalama ve ridge ağırlıklarını üretir. NumPy gerektirir.

Girdi dizininde her eğitim klibi için ifade-kimliği-NNN.npy bulunmalı.
Örn. bitir-001.npy, Auto-AVSR beşinci Conformer bloğundan T × 768 satır.
Yalnız eğitim kümesini verin. Doğrulama ve deney kliplerini ayrı tutun.
Çıktıyı incelemek için python3 audit/dudak-fit.py DIZIN > /tmp/tr.json
"""
import argparse
import base64
import json
from pathlib import Path

import numpy as np


def unit(x):
    return x / np.maximum(np.linalg.norm(x, axis=-1, keepdims=True), 1e-8)


def feature(path):
    frames = np.load(path, allow_pickle=False).astype(np.float32)
    if (frames.ndim != 2 or frames.shape[1] != 768 or len(frames) < 3
            or not np.isfinite(frames).all()):
        raise ValueError(f"Geçersiz özellikler — {path}")
    time = (np.arange(len(frames)) + .5) * 5 / len(frames)
    bins = [np.average(frames, axis=0, weights=np.maximum(0, 1 - abs(time-j-.5)))
            for j in range(5)]
    return np.rint(unit(np.ravel(bins)) * 1200).clip(-127, 127)


def encode(x):
    data = np.uint8(np.clip(np.rint(x) + 128, 1, 255))
    return base64.b64encode(data).decode("ascii")


def fit(folder):
    source = Path(__file__).resolve().parents[1] / 'apps/dudak/tr.json'
    package = json.loads(source.read_text(encoding='utf-8'))
    phrases = package['phrases']
    names = {w['id']: w['text'] for w in phrases}
    files = sorted(folder.glob('*.npy'))
    labels = np.array([names[f.stem.rsplit('-', 1)[0]] for f in files])
    classes = np.unique(labels)
    if len(classes) != len(phrases):
        raise ValueError('Her ifade için eğitim örneği gerekiyor.')
    x = np.stack([feature(f) for f in files])
    centers = np.stack([x[labels == name].mean(0) for name in classes])
    x = unit(x - centers.mean(0))
    targets = (labels[:, None] == classes).astype(np.float32)
    # Örnek sayısı boyuttan küçük olduğu için işlemi örnek uzayında yap.
    coeff = np.linalg.solve(x @ x.T + .2 * np.eye(len(x)), targets)
    weights = unit(coeff.T @ x)
    for word in phrases:
        i = np.searchsorted(classes, word['text'])
        word.update(center=encode(centers[i]), weights=encode(weights[i] * 1100))
    package['changes'] = (f'{len(x)} klipten çıkarılan sayısal hareket özellikleriyle '
                          'her ifade için ortalama örnek ve doğrusal sınıflandırıcı '
                          'hesaplandı. Görüntü içermez.')
    return package


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    print(json.dumps(fit(parser.parse_args().folder), ensure_ascii=False, indent=2))
