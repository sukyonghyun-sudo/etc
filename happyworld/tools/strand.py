"""What the wigs are made of, fibre by fibre: twisted wool and long fur. Eight different lengths of each, side by side.
usage: python tools/strand.py game/3d [yarn|fur]      writes strand_<kind>.webp: shade | outline | which way it faces (left..right); the ends are at the bottom"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, distance_transform_edt
S = 2; W, N = 128 * S, 1024 * S; ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
class Lane:
    def __init__(s): s.z = np.full(W * N, -9.0, 'f4'); s.c = np.zeros(W * N, 'f4'); s.n = np.zeros(W * N, 'f4')
    def lay(s, x, y, z, c, n, on, wide=2):   # fibres are laid down one on another; what is on top is what shows
        x, y, z, c, n, on = (np.broadcast_to(a, x.shape) for a in (x, y, z, c, n, on)); m = on & (x > 1) & (x < W - 2) & (y >= 0) & (y < N); x, y, z, c, n = (a[m] for a in (x, y, z, c, n))
        for k in range(wide): q = y.astype(int) * W + np.clip(x.astype(int) + k, 0, W - 1); o = np.argsort(z, kind='stable'); q, zz = q[o], z[o]; up = zz > s.z[q]; q, zz = q[up], zz[up]; s.z[q] = zz; s.c[q] = c[o][up]; s.n[q] = n[o][up]
    def out(s, groove=.8):
        a = (s.z > -8).reshape(N, W); z, c, n = (v.reshape(N, W) for v in (s.z, s.c, s.n)); i = distance_transform_edt(~a, return_distances=False, return_indices=True); z, c, n = (v[tuple(i)] for v in (z, c, n))
        deep = gaussian_filter(z, 5) - z; c = c * (1 - groove * np.clip(deep, -.3, .75)); f = lambda v: v.reshape(N // S, S, W // S, S).mean((1, 3)); return f(c), f(a.astype('f4')), f(n)
def yarn(g, k):   # two or three threads to a lane, each of two plies, with the fuzz that wool always has. 1 lane = .11 wide, whole length = 1
    L = Lane(); m = 3 if k % 3 else 2; y = np.arange(N, dtype='f4'); u = y / N; px = W / .11
    for j in range(m):
        R = .0165 * px * g.uniform(.86, 1.12); x0 = W / 2 + ((j + .5) / m - .5) * (W - 2.5 * R) + g.normal(0, 4); amp = min(x0 - R, W - x0 - R, 26); path = x0 + amp * (.6 * np.sin(u * g.uniform(9, 15) + g.uniform(0, 6.3)) + .4 * np.sin(u * g.uniform(20, 32) + g.uniform(0, 6.3))); z0 = g.normal(0, .5); end = g.uniform(.86, .985); tone = g.uniform(.82, 1.14); tw = 2 * np.pi * g.uniform(8.5, 11.5); ph0 = g.uniform(0, 6.3); loose = ss(end - .07, end, u)
        for p in range(3):
            ph = ph0 + p * 2.094 + tw * u; ro = R * .50 * (1 + .9 * loose); cx, cz = path + np.cos(ph) * ro, np.sin(ph) * .50; q = 64; a = g.uniform(0, 6.3, (q, 1)); r = np.sqrt(g.uniform(.15, 1, (q, 1))); a = a - (tw * 2.4) * u[None] + np.sin(u[None] * 40 + a * 3) * .25; rr = R * .56 * (1 + 1.1 * loose); dx, dz = np.cos(a) * r, np.sin(a) * r; x = cx + dx * rr; z = z0 + cz + dz * .52; t = tone * g.uniform(.80, 1.18, (q, 1)) * (.42 + .58 * ss(-.95, .75, cz + dz * .52)); L.lay(x, y[None] + 0 * x, z, t, np.clip((x - path) / (R * 1.05) * .62 + dx * .42, -1, 1), u[None] < end + g.normal(0, .016, (q, 1)))
        f = 260; s0 = g.uniform(0, end - .02, (f, 1)) * N; l = g.uniform(30, 150, (f, 1)); t = np.linspace(0, 1, 160)[None]; sd = g.choice([-1, 1], (f, 1)); y1 = s0 + l * t * g.choice([-1, 1], (f, 1), p=[.25, .75]); xc = np.interp(np.clip(y1, 0, N - 1), y, path); x = xc + sd * (R * .80 + (l * .30) * (t * g.uniform(.2, 1.5, (f, 1)) - t * t * g.uniform(-.4, 1.1, (f, 1)))); L.lay(x, y1, z0 + .1 - t * .4, tone * g.uniform(.95, 1.25, (f, 1)), sd * .55, y1 < end * N, 1)
    return L.out()
def fur(g, k):   # long straight pile, combed: locks that come together towards the tips. whole length = .35
    L = Lane(); y = np.arange(N, dtype='f4'); u = (y / N)[None]
    for c in range(g.integers(6, 9)):
        x0 = g.uniform(.10, .90) * W; x1 = np.clip(x0 + g.normal(0, .16) * W, .12 * W, .88 * W); bow = g.normal(0, .08) * W; z0 = g.normal(0, .5); q = 46; spread = g.uniform(.10, .17) * W; e = g.normal(0, 1, (q, 1)).clip(-2, 2); end = np.clip(g.uniform(.72, 1.0) - np.abs(g.normal(0, .12, (q, 1))) - .06 * np.abs(e), .25, .995); close = 1 - .72 * (u ** 1.3); x = x0 + (x1 - x0) * u + bow * np.sin(u * 3.1) + e * spread * close + g.normal(0, 3, (q, 1)) * np.sin(u * g.uniform(4, 9, (q, 1)) + e * 5)
        tone = g.uniform(.80, 1.16) * g.choice([.72, 1.0, 1.28], (q, 1), p=[.30, .50, .20]) * g.uniform(.9, 1.1, (q, 1)); z = z0 + g.normal(0, .38, (q, 1)) - .10 * e * e; on = u < end; n = np.clip(e * .34 + g.normal(0, .18, (q, 1)), -1, 1); L.lay(x, y[None] + 0 * x, z, tone * (.62 + .38 * ss(0, .5, u)), n, on, 1); L.lay(x + 1, y[None] + 0 * x, z - .01, tone * (.62 + .38 * ss(0, .5, u)), n, on & (u < end - .18), 1)
    return L.out(.55)
if __name__ == '__main__':
    for kind in sys.argv[2:] or ('yarn', 'fur'):
        o = [globals()[kind](np.random.default_rng(100 + k), k) for k in range(8)]; c, a, n = (np.concatenate([q[i] for q in o], 1) for i in range(3)); mean = (c * a).sum() / a.sum(); u8 = lambda v: (np.clip(v, 0, 1) * 255 + .5).astype('u1'); Image.fromarray(np.concatenate([u8(np.sqrt(c / mean / 3)), u8(a), u8(n * .5 + .5)], 1)).save(f'{sys.argv[1]}/strand_{kind}.webp', quality=82, method=6); print(kind, 'covers', a.mean().round(2), 'shade', (c / mean)[a > .5].std().round(2))
