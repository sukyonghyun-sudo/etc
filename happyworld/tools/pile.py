"""Puppet fleece from above: hundreds of thousands of short curled fibres, even all over, brushed into a fine pebble.
usage: python tools/pile.py <out.webp>      left half: shade, right half: height; repeats in both directions, covers .5 units"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, maximum_filter
n = 1024; g = np.random.default_rng(7)
def band(lo, hi, seed):   # noise of one size only
    r = np.random.default_rng(seed); f = np.fft.fftfreq(n) * n; k = np.hypot(*np.meshgrid(f, f)); a = np.fft.ifft2(np.fft.fft2(r.normal(size=(n, n))) * np.exp(-((k - (lo + hi) / 2) / ((hi - lo) / 2)) ** 2)).real; return a / a.std()
tuft = band(12, 34, 1) * .78 + band(40, 84, 2) * .36; gy, gx = np.gradient(gaussian_filter(tuft, 3, mode='wrap')); H = np.zeros((n, n), 'f4'); L = np.full((n, n), .5, 'f4')
for part in range(15):
    m = 13000; k = 36; x, y = g.uniform(0, n, (2, m)); i, j = y.astype(int) % n, x.astype(int) % n; t = tuft[i, j]; a0 = np.arctan2(gy[i, j], gx[i, j]) + g.normal(0, 1.1, m); ln = g.uniform(16, 44, m); w = g.normal(0, .085, m); u = np.linspace(0, 1, k)[None]; a = a0[:, None] + w[:, None] * u * ln[:, None] + .5 * np.sin(u * 5 + g.uniform(0, 6.3, (m, 1))); d = ln[:, None] / k
    X = x[:, None] + np.cumsum(np.cos(a), 1) * d; Y = y[:, None] + np.cumsum(np.sin(a), 1) * d; top = np.clip(.56 + .135 * t + g.normal(0, .085, m), .24, 1.0)[:, None]; Z = top * np.sin(np.minimum(u * 1.25, 1.18) * np.pi / 2 * 1.05) * (1 - .25 * np.maximum(u - .8, 0) / .2); shade = np.repeat((1 + g.normal(0, .09, m))[:, None], k, 1) * (.90 + .16 * u)
    for ox, oy, dz in ((0, 0, 0), (1, 0, .02), (0, 1, .02), (-1, 0, .03), (0, -1, .03), (1, 1, .07), (-1, 1, .07)):
        c, r = (X + ox).astype(int).ravel() % n, (Y + oy).astype(int).ravel() % n; z = (Z - dz).ravel(); o = np.argsort(z); q = r[o] * n + c[o]; zz = z[o]; hv = H.ravel(); new = zz > hv[q]; q, zz, s_ = q[new], zz[new], shade.ravel()[o][new]; hv[q] = zz; L.ravel()[q] = s_   # sorted, so the highest fibre lands last
H = gaussian_filter(H, .6, mode='wrap'); L = gaussian_filter(L, .5, mode='wrap'); flat = lambda a, s: a - gaussian_filter(a, s, mode='wrap') + a.mean(); H = flat(H, 50); deep = gaussian_filter(H, 5, mode='wrap') - H; S = L * (1 - .55 * np.clip(deep, -.25, .5)) * (.80 + .36 * H) * (1 + .055 * np.clip(gaussian_filter(tuft, 4, mode='wrap'), -2.4, 2.4)); S = flat(S, 60); S /= S.mean(); S = np.where(S < .72, .72 - (.72 - S) * .35, S); S /= S.mean(); lo, hi = np.percentile(H, (.5, 99.7)); H = .15 + .85 * np.clip((H - lo) / (hi - lo), 0, 1);   # brushed cloth has valleys, but no holes
u8 = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype('u1'); Image.fromarray(np.concatenate([u8(np.sqrt(S / 3)), u8(H)], 1)).save(sys.argv[1], quality=90, method=6); print('pile', S.std().round(3), 'height', np.percentile(H, (5, 25, 50, 75, 95)).round(2))
