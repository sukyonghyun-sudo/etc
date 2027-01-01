"""Puppet fleece from above, out of a scan of the real thing: brushed cloth has lumps of every size, from a tuft down to a single hair, and no drawing of fibres ever had them all.
usage: python tools/pile.py <HD> <out.webp>      HD: the folder tools/fetch_ph.py filled (t/polar_fleece_diff.jpg, t/polar_fleece_disp.jpg; Poly Haven, CC0). left half: shade, sqrt(S / 3); right half: height; repeats in both directions"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
n, edge, at = 1024, 150, (300, 300); G = lambda a, s: gaussian_filter(a, s, mode='wrap')
SIZE = [1.1, 2.2, 4.5, 9, 18, 36, 72]            # points: from the single hair to the slow unevenness of a worn cloth
SHADE = [9, 6.2, 5.4, 5.4, 4.6, 3.9, 2.1]        # per cent: how much lighter and darker each of these is, set by eye and by numbers against a photograph of hand puppets
HIGH = [.5, 1, 1.6, 1.9, 1.5, .8, .3]            # and how much it stands up
def load(f, mode): return np.asarray(Image.open(f'{sys.argv[1]}/t/polar_fleece_{f}.jpg').convert(mode)).astype('f4') / 255
def tile(a):                                     # a square out of it that repeats: the far edge fades into the near one, and both together stay as rough as the rest
    y, x = at; c = a[y:y + n + edge, x:x + n + edge].copy(); m = c.mean(); c -= m; t = np.linspace(0, 1, edge, dtype='f4') * np.pi / 2; s, k = np.sin(t), np.cos(t)
    c[:, :edge] = c[:, :edge] * s + c[:, n:] * k; c = c[:, :n]; c[:edge] = c[:edge] * s[:, None] + c[n:] * k[:, None]; return c[:n] + m
def split(a):
    o = []
    for s in SIZE: q = G(a, s); o.append((a - q) / (a - q).std()); a = q
    return o
c = load('diff', 'RGB'); light = (np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4) * np.array([.2126, .7152, .0722], 'f4')).sum(-1)
B, H = split(tile(np.log(light + 1e-3))), split(tile(load('disp', 'L'))); s = sum(b * w / 100 for b, w in zip(B, SHADE)); S = np.exp(np.where(s < 0, s * 1.25, s * .85)); S /= S.mean()   # the hollows are deeper than the tufts are high
h = sum((b + c) * .5 * w for b, c, w in zip(B, H, HIGH)); lo, hi = np.percentile(h, (.5, 99.7)); h = .15 + .85 * np.clip((h - lo) / (hi - lo), 0, 1)
u8 = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype('u1'); Image.fromarray(np.concatenate([u8(np.sqrt(S / 3)), u8(h)], 1)).save(sys.argv[2], quality=92, method=6); print('pile', S.std().round(3), 'height', np.percentile(h, (5, 25, 50, 75, 95)).round(2))
