"""Puppet fleece from above: hundreds of thousands of crimped fibres no thicker than a hair, felted by hands into soft little pills.
usage: python tools/pile.py <out.webp>      left half: shade, right half: height; repeats in both directions, covers .5 units (a head is two units wide, so one point here is a twentieth of a millimetre)"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
n = 1024; g = np.random.default_rng(7)
def band(lo, hi, seed):   # noise of one size only
    r = np.random.default_rng(seed); f = np.fft.fftfreq(n) * n; k = np.hypot(*np.meshgrid(f, f)); a = np.fft.ifft2(np.fft.fft2(r.normal(size=(n, n))) * np.exp(-((k - (lo + hi) / 2) / ((hi - lo) / 2)) ** 2)).real; return a / a.std()
def pills(m, seed):   # soft mounds of many sizes, each with a valley round it
    r = np.random.default_rng(seed); p = r.uniform(0, n, (m, 2)); s = r.uniform(.75, 1.35, m); q = np.concatenate([p + (a * n, b * n) for a in (-1, 0, 1) for b in (-1, 0, 1)]); s = np.tile(s, 9); y, x = np.mgrid[:n, :n].astype('f4'); x = x + band(6, 26, seed + 5) * 7; y = y + band(6, 26, seed + 6) * 7
    d, i = cKDTree(q).query(np.stack([x.ravel(), y.ravel()], 1), k=6); w = d / s[i]; w.sort(1); z = 1 - (w[:, 0] / np.maximum(w[:, 1], 1e-3)) ** 1.6; z = gaussian_filter(z.reshape(n, n), 3, mode='wrap'); return (z - z.mean()) / z.std()
tuft = pills(1500, 1) * .62 + pills(640, 2) * .36 + band(8, 22, 3) * .30; gy, gx = np.gradient(gaussian_filter(tuft, 4, mode='wrap')); H = np.zeros((n, n), 'f4'); L = np.zeros((n, n), 'f4'); W = np.zeros((n, n), 'f4')
for part in range(34):
    m = 9000; k = 64; x, y = g.uniform(0, n, (2, m)); i, j = y.astype(int) % n, x.astype(int) % n; a0 = np.arctan2(gy[i, j], gx[i, j]) + g.normal(0, 1.5, m); ln = g.uniform(26, 78, m); w = g.normal(0, .055, m); u = np.linspace(0, 1, k)[None]; f = g.uniform(6, 15, (m, 1)); a = a0[:, None] + w[:, None] * u * ln[:, None] + g.uniform(.3, 1.0, (m, 1)) * np.sin(u * f + g.uniform(0, 6.3, (m, 1))); d = ln[:, None] / k
    X = x[:, None] + np.cumsum(np.cos(a), 1) * d; Y = y[:, None] + np.cumsum(np.sin(a), 1) * d; c, r = X.astype(int).ravel() % n, Y.astype(int).ravel() % n; q = r * n + c
    z = (.50 + .044 * tuft.ravel()[q].reshape(m, k) + g.normal(0, .095, (m, 1)) + .07 * np.sin(u * np.pi)).ravel(); s_ = np.repeat(1 + g.normal(0, .15, m), k); e = np.exp((z - .5) * 34)   # not only the top one is seen: a fibre is as good as clear, and the ones under it show through
    np.add.at(H.ravel(), q, z * e); np.add.at(L.ravel(), q, s_ * e); np.add.at(W.ravel(), q, e)
W += 1e-4; H = (H + .3e-4) / W; L = (L + 1e-4) / W; H = gaussian_filter(H, .55, mode='wrap'); L = gaussian_filter(L, .5, mode='wrap'); flat = lambda a, s: a - gaussian_filter(a, s, mode='wrap') + a.mean(); H = flat(H, 60)
deep = .5 * gaussian_filter(H, 3, mode="wrap") + .5 * gaussian_filter(H, 9, mode='wrap') - H; pit = -np.clip(gaussian_filter(tuft, 3, mode='wrap'), -2.4, 2.0); S = L * (1 - .85 * np.clip(deep, -.22, .4)) * (1 - .045 * pit); S = flat(S, 70); S /= S.mean(); lo, hi = np.percentile(H, (.5, 99.7)); H = .15 + .85 * np.clip((H - lo) / (hi - lo), 0, 1)   # brushed cloth has valleys, but no holes
u8 = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype('u1'); Image.fromarray(np.concatenate([u8(np.sqrt(S / 3)), u8(H)], 1)).save(sys.argv[1], quality=90, method=6); print('pile', S.std().round(3), 'height', np.percentile(H, (5, 25, 50, 75, 95)).round(2))
