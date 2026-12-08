#!/usr/bin/env python3
"""校正用の音（ピンクノイズ −26 dBFS RMS＋220 Hz 正弦 −14 dBFS RMS＋0.5 秒ごとのキック、8 秒、48 kHz ステレオ）を作る。"""
import sys, wave
import numpy as np
out = sys.argv[1] if len(sys.argv) > 1 else 'tests/results/tmp/calib.wav'
sr = 48000; T = 8; t = np.arange(sr * T) / sr; rng = np.random.default_rng(7)
w = rng.standard_normal(len(t)); f = np.fft.rfft(w); fr = np.fft.rfftfreq(len(t), 1 / sr); f[1:] /= np.sqrt(fr[1:]); f[0] = 0
pink = np.fft.irfft(f, len(t)); pink /= np.sqrt(np.mean(pink ** 2)); pink *= 10 ** (-26 / 20)
sine = 10 ** (-14 / 20) * np.sqrt(2) * np.sin(2 * np.pi * 220 * t)
kick = np.zeros_like(t)
for k in np.arange(0, T, 0.5):
    i = int(k * sr); n = int(.15 * sr); tt = np.arange(n) / sr
    kick[i:i + n] += 0.5 * np.exp(-tt * 25) * np.sin(2 * np.pi * (55 + 90 * np.exp(-tt * 40)) * tt)
x = np.clip(pink + sine + kick, -1, 1); st = np.stack([x, np.roll(x, 24)], 1)
import os; os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
with wave.open(out, 'wb') as wv:
    wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(sr); wv.writeframes((st * 32767).astype('<i2').tobytes())
print(out)
