"""Lucy's waistcoat: a printed cotton with no two flowers alike. Blots of dye, rings of dots and little leaves, close together, in rust, ochre, brown, plum and a dusty blue, as on the waistcoat in the photograph; the dye has bled a little and gone thin where the cloth was worn.
usage: python tools/calico.py game/3d      writes c_print.webp; the tile joins on all sides"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
N = 2048; g = np.random.default_rng(5); T = np.empty((N, N, 3)); T[:] = (214, 186, 154); full = np.zeros((N, N), bool)
RUST, RED, OCHRE, BROWN, PLUM, BLUE, SAGE, ROSE = (184, 84, 48), (186, 60, 50), (204, 138, 64), (116, 70, 48), (118, 62, 72), (100, 126, 136), (122, 124, 88), (206, 118, 98)
INK = [tuple(v * .84 for v in c) for c in (RUST, RED, OCHRE, BROWN, PLUM, BLUE, SAGE, ROSE)]; ODDS = np.array([.23, .15, .20, .14, .07, .09, .04, .08])
def soft(s, seed): return gaussian_filter(np.random.default_rng(seed).normal(size=(N, N)), s, mode='wrap')
def unit(a): return (a - a.mean()) / a.std()
thin = unit(soft(26, 1)) * .10 + unit(soft(5, 2)) * .07 + unit(soft(1.6, 3)) * .06      # how much dye took
def blot(x, y, r, c, sq=1., tilt=0., wob=.12, k=1., petals=0):
    """one blot: a circle that is not quite one"""
    m = int(r * 1.6 + 4); X, Y = np.meshgrid(np.arange(-m, m + 1), np.arange(-m, m + 1)); u, v = X * np.cos(tilt) + Y * np.sin(tilt), (Y * np.cos(tilt) - X * np.sin(tilt)) / sq; a = np.arctan2(v, u); d = np.hypot(u, v); p = g.uniform(0, 6.28, 4); edge = r * (1 + wob * (np.sin(2 * a + p[0]) * .5 + np.sin(3 * a + p[1]) * .5 + np.sin(5 * a + p[2]) * .3) + (.16 * np.cos(petals * a + p[3]) if petals else 0)); q = np.clip((edge - d) / 3 + .5, 0, 1)
    iy, ix = (int(y) + Y) % N, (int(x) + X) % N; rim = .86 + .20 * np.clip(d / np.maximum(edge, 1), 0, 1) ** 3      # dye gathers at the edge of a blot
    w = (q * k * np.clip(.86 + thin[iy, ix], .35, 1))[..., None]; T[iy, ix] = T[iy, ix] * (1 - w) + np.clip(V(c) * (2 - rim)[..., None], 0, 255) * w; return iy, ix, q
V = lambda c: np.asarray(c, float)
def free(x, y, r):
    m = int(r); X, Y = np.meshgrid(np.arange(-m, m + 1, 3), np.arange(-m, m + 1, 3)); o = X * X + Y * Y < r * r; return not full[(int(y) + Y[o]) % N, (int(x) + X[o]) % N].any()
def take(x, y, r): m = int(r); X, Y = np.meshgrid(np.arange(-m, m + 1), np.arange(-m, m + 1)); o = X * X + Y * Y < r * r; full[(int(y) + Y[o]) % N, (int(x) + X[o]) % N] = True
pick = lambda: INK[g.choice(8, p=ODDS)]; tone = lambda c: V(c) * g.uniform(.86, 1.12) + g.normal(0, 5, 3)
n = {}
for size, tries in ((128, 160), (98, 700), (68, 2400), (44, 7000), (26, 16000), (14, 30000)):
    for _ in range(tries):
        x, y = g.uniform(0, N, 2); r = size * g.uniform(.78, 1.15)
        if not free(x, y, r * .86): continue
        take(x, y, r * .92); c = tone(pick()); kind = g.random(); n[size] = n.get(size, 0) + 1; sq, tl = g.uniform(.68, 1), g.uniform(0, 3.2)
        if size > 40:
            if kind < .42:      # a round bloom, with a darker or a paler heart, and dots about it
                blot(x, y, r * .92, c, sq, tl, petals=int(g.integers(5, 9)) if g.random() < .5 else 0); h = tone(pick()); blot(x + g.normal(0, r * .06), y + g.normal(0, r * .06), r * g.uniform(.3, .52), h, sq, tl, k=.8)
                if g.random() < .6: blot(x, y, r * .15, (232, 204, 150) if h.mean() < 130 else BROWN, k=.9)
            elif kind < .72:      # a ring of small petals
                k = int(g.integers(5, 9)); a0 = g.uniform(0, 6.3); [blot(x + np.cos(a0 + i * 6.283 / k) * r * .60, y + np.sin(a0 + i * 6.283 / k) * r * .60 * sq, r * .31 * g.uniform(.8, 1.15), c * g.uniform(.92, 1.08), g.uniform(.7, 1), a0 + i * 6.283 / k, .2) for i in range(k)]; blot(x, y, r * .27, tone(pick()), k=.95)
            else:      # just a blot
                blot(x, y, r * .95, c, sq, tl, .18); [blot(*(V((x, y)) + g.normal(0, r * .38, 2)), r * g.uniform(.07, .13), (226, 200, 170), k=.75) for _ in range(int(g.integers(3, 8)))]
        elif size > 20: blot(x, y, r * .95, c, g.uniform(.5, 1), tl, .2); (g.random() < .5) and blot(x, y, r * .34, tone(pick()), k=.85)
        else: blot(x, y, r * .95, c * .92, g.uniform(.45, 1), tl, .2)
T = np.stack([gaussian_filter(T[..., k], 2.0, mode='wrap') for k in range(3)], -1)
f = np.clip(1 + unit(soft(60, 7)) * .035 + unit(soft(1.2, 8)) * .02, .8, 1.2)[..., None]; T = T * f; m = T.mean((0, 1)); T = (m + (T - m) * 1.15) * V((.86, .82, .78))      # washed often
T = T.reshape(1024, 2, 1024, 2, 3).mean((1, 3)); Image.fromarray(np.clip(T, 0, 255).round().astype('u1')).save(f'{sys.argv[1]}/c_print.webp', quality=86, method=6); print('calico', n, 'mean', m.round())
