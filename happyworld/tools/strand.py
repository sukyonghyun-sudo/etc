"""What the wigs are made of, laid down fibre by fibre, then lit from nowhere: only its relief, its outline and the shade in its grooves are kept.
usage: python tools/strand.py game/3d [yarn fur lock]
writes strand_<kind>.webp, four pictures side by side: shade | outline | faces left..right | faces root..tip. Eight strands to a picture, tips at the bottom.
  yarn   0-3 twisted wool, two plies: whole length .6        4-7 thick soft cord, four plies
  fur    combed mohair, whole length .4
  lock   0-3 a few thin threads that wander over each other, whole length 1.0        4-7 carded wool in a wave"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, distance_transform_edt
S = 2; W, N = 128 * S, 1024 * S; ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
class Lane:   # heights are in dots, like widths, so that slopes come out true
    def __init__(s): s.z = np.full(W * N, -999., 'f4'); s.c = np.zeros(W * N, 'f4'); s.r = np.zeros(W * N, 'f4')
    def lay(s, x, y, z, c, on=True, wide=2, r=0.):   # fibres are laid down one on another; what is on top is what shows
        x, y, z, c, r = np.broadcast_arrays(x, y, z, c, r); m = np.broadcast_to(on, x.shape) & (x > 1) & (x < W - 3) & (y >= 0) & (y < N); x, y, z, c, r = (a[m].astype('f4') for a in (x, y, z, c, r))
        for k in range(wide): q = y.astype(int) * W + (x + k).astype(int); o = np.argsort(z, kind='stable'); q, zz = q[o], z[o]; up = zz > s.z[q]; q, zz = q[up], zz[up]; s.z[q] = zz; s.c[q] = c[o][up]; s.r[q] = r[o][up]
    def out(s, groove, flat, along=1., round_=.55):   # groove: how dark it gets between the plies; flat: how tall the relief really is
        a = (s.z > -900).reshape(N, W); z, c, rd = s.z.reshape(N, W), s.c.reshape(N, W), s.r.reshape(N, W); i = distance_transform_edt(~a, return_distances=False, return_indices=True); z, c, rd = z[tuple(i)], c[tuple(i)], rd[tuple(i)]; f = gaussian_filter(a.astype('f4'), 1.2 * S) + 1e-3
        zs = gaussian_filter(z, 1.1 * S); d1 = np.maximum(gaussian_filter(z, 3 * S) - z, 0) / (3 * S); d2 = np.maximum(gaussian_filter(z, 8 * S) - zs, 0) / (6 * S); c = c * np.exp(-groove * (d1 * 1.0 + d2 * 1.7)); gy, gx = np.gradient(zs * flat); gy = gy * along; l = np.sqrt(1 + gx * gx + gy * gy); nx, ny = -gx / l, -gy / l; nx = np.clip(nx * (1 - round_ * .45) + np.clip(gaussian_filter(rd, S), -1, 1) * round_, -.97, .97); f = lambda v: v.reshape(N // S, S, W // S, S).mean((1, 3)); a_ = f(a.astype('f4')); return f(c * a) / np.maximum(a_, .02), a_, f(nx), f(ny)
def fill(v, a): i = distance_transform_edt(a < .25, return_distances=False, return_indices=True); return v[tuple(i)]
Y = np.arange(N, dtype='f4'); U = (Y / N)[None]
def wander(g, amp, lo, hi): return amp * (.6 * np.sin(U[0] * g.uniform(lo, hi) + g.uniform(0, 6.3)) + .4 * np.sin(U[0] * g.uniform(hi, hi * 2) + g.uniform(0, 6.3)))
def thread(L, g, x0, R, plies, twist, end, fibres=150, z0=0., tone=1., fuzz=300, long_=1., soft=0., fray=.07, wob=5., even=0., wrap=.3, splay=1., cap=False):
    """One thread of woollen yarn: plies wound round each other by somebody who was not counting, stray fibres wound over all of them, and what stands off."""
    path = x0 + wander(g, wob * S, 6, 14); ph0 = g.uniform(0, 6.3); w_ = lambda f, a: a * np.sin(U[0] * f * g.uniform(.7, 1.4) + g.uniform(0, 6.3)); jit = w_(9, .9) + w_(23, .55) + w_(47, .3); R_ = R * (1 + w_(16, .10) + w_(38, .09) + w_(90, .05)); open_ = ss(end - fray, end, U[0]) * splay; R_ = R_ * np.sqrt(np.clip((end - U[0]) / .045, .02, 1)) if cap else R_; tw = 2 * np.pi * twist; core = {1: 0., 2: .40, 3: .46, 4: .52}[plies] * (1 - even); own = {1: 1., 2: .62, 3: .56, 4: .50}[plies] + even * .4
    for p in range(plies):
        ph = ph0 + p * 2 * np.pi / plies + tw * U[0] + jit; fat = 1 + w_(20, .14) + w_(55, .08); cx, cz = path + np.cos(ph) * R_ * core * (1 + .8 * open_), np.sin(ph) * R_ * core; a0 = g.uniform(0, 2 * np.pi, (fibres, 1)); r = np.sqrt(g.uniform(.2, 1, (fibres, 1))); r = r * (1 + .16 * np.sin(U * g.uniform(20, 120, (fibres, 1)) + a0 * 5)); a = a0 - tw * g.uniform(.7, 1.7, (fibres, 1)) * U + .5 * np.sin(U * g.uniform(10, 50, (fibres, 1)) + a0 * 3); rr = own * fat * R_ * (1 + 1.3 * open_ * g.uniform(.2, 1.3, (fibres, 1))); x = cx + np.cos(a) * r * rr + g.normal(0, 1, (fibres, 1)) * open_ * R * .5; z = cz + np.sin(a) * r * rr
        t = tone * g.uniform(.80, 1.20, (fibres, 1)) * (1 + .12 * np.sin(U * g.uniform(8, 30, (fibres, 1)) + a0)); on = U < end + g.normal(0, fray * .35, (fibres, 1)); L.lay(x, Y[None], z + z0, t, on, 2, (x - path) / (R_ * 1.08))
    q = int(fibres * wrap); a = g.uniform(0, 6.3, (q, 1)) + tw * g.uniform(-1.2, 1.6, (q, 1)) * U + .8 * np.sin(U * g.uniform(8, 40, (q, 1))); rr = R_ * g.uniform(.80, 1.10, (q, 1)) * (1 + open_ * g.uniform(0, 1.2, (q, 1))); on = (np.sin(U * g.uniform(12, 60, (q, 1)) + g.uniform(0, 6.3, (q, 1))) > -.2) & (U < end + g.normal(0, fray * .4, (q, 1))); L.lay(path + np.cos(a) * rr, Y[None], np.sin(a) * rr + z0, tone * g.uniform(.85, 1.25, (q, 1)), on, 1, np.cos(a) * .92)   # strays wound over everything
    m = fuzz; k = 90; t = np.linspace(0, 1, k)[None]; s0 = g.uniform(0, end, (m, 1)) * N; l = g.gamma(2.2, .62, (m, 1)) * R * long_; an = g.uniform(0, 2 * np.pi, (m, 1)); lean = g.uniform(-.6, 1.6, (m, 1)); cr = g.normal(0, 1, (m, 1)); d = R * (.80 + soft) + l * (t * .8 - .35 * t * t * g.uniform(0, 1.6, (m, 1))); x = np.interp(np.clip(s0[:, 0], 0, N - 1), Y, path)[:, None] + np.cos(an) * d + cr * l * .5 * t * t; y = s0 + l * lean * t + np.sin(t * 5 + cr * 3) * l * .22; z = np.sin(an) * d + z0; L.lay(x, y, z, tone * g.uniform(1.0, 1.35, (m, 1)), y < (end + .01) * N, 1, np.cos(an) * .8)
def yarn(g, k):
    L = Lane(); q = W / 2
    if k < 4: thread(L, g, q, g.uniform(.28, .32) * W, 2 + k % 2, g.uniform(6.0, 9.0) * (1 if k % 2 == 0 else .8), g.uniform(.88, .985), 170, fuzz=1300, fray=.12, wob=4, wrap=1.0, even=.12, splay=.55); return L.out(1.1, .72, round_=.62)
    thread(L, g, q, g.uniform(.32, .35) * W, 2 + k % 2, g.uniform(9.5, 12.5), g.uniform(.95, .985), 130, fuzz=4200, long_=.34, soft=-.06, fray=.02, wob=2, wrap=.8, even=.10, splay=.0, cap=True); return L.out(1.9, .85, round_=.85)
def fur(g, k):   # combed mohair: single hairs that drift apart, never a blade
    L = Lane()
    for c in range(g.integers(15, 20)):
        x0 = g.uniform(.16, .84) * W; x1 = np.clip(x0 + g.normal(0, .16) * W, .07 * W, .93 * W); bow = g.normal(0, .06) * W; z0 = g.normal(0, 13); q = 17; spread = g.uniform(.07, .15) * W; e = g.normal(0, 1, (q, 1)).clip(-2.2, 2.2); d = g.normal(0, 1, (q, 1)).clip(-2.2, 2.2); end = np.clip(g.uniform(.55, 1.05) - np.abs(g.normal(0, .20, (q, 1))), .20, .995); x = x0 + (x1 - x0) * U + bow * np.sin(U * g.uniform(2, 4)) + e * spread * (1 - .16 * U) + g.normal(0, 10, (q, 1)) * np.sin(U * g.uniform(3, 9, (q, 1)) + e * 5) * np.minimum(U * 3, 1); z = z0 + d * spread * .6
        tone = g.uniform(.90, 1.08) * g.choice([.74, 1.0, 1.26], (q, 1), p=[.28, .50, .22]) * g.uniform(.9, 1.1, (q, 1)); L.lay(x, Y[None], z, tone, U < end, 1); L.lay(x + 1, Y[None], z - .4, tone, U < end - .16, 1)
    return L.out(.75, .40, round_=0.)
def lock(g, k):
    L = Lane()
    if k < 4:   # four or five thin threads in company
        m = 4 if k % 2 else 5; R = .098 * W; at = (np.arange(m) + .5) / m + g.normal(0, .03, m); at = at[g.permutation(m)]
        for j in range(m): thread(L, g, W * (.13 + .74 * at[j]), R * g.uniform(.88, 1.12), 2, g.uniform(9, 14), g.uniform(.78, .985), 60, z0=g.normal(0, .55) * R * 2, tone=g.uniform(.80, 1.20), fuzz=260, fray=.05, wob=8, even=.45, wrap=.4, splay=.7)
        return L.out(1.2, .70, round_=.6)
    if k > 5:   # carded wool rolled loosely between two hands: full in the middle, and nobody could say where it ends
        q = 460; e = g.normal(0, 1, (q * 2, 1)); e = e[np.abs(e[:, 0]) < 2.7][:q]; w1 = wander(g, .020 * W, 3, 7); c = g.integers(0, 11, q); cx = np.stack([wander(g, .030 * W, 4, 9) for _ in range(11)])[c]; ct = g.uniform(.86, 1.15, 11)[c][:, None]; x = W / 2 + w1 + (e * .165 * W + cx) * (1 - .30 * ss(.80, 1, U)) + g.normal(0, 4.5, (q, 1)) * np.sin(U * g.uniform(6, 22, (q, 1)) + e * 5); u_ = (x - W / 2) / (.40 * W); z = 26 * np.sqrt(np.clip(1 - u_ * u_, 0, 1)) + g.normal(0, 3.5, (q, 1)) + 3 * np.sin(U * g.uniform(8, 20, (q, 1)) + e * 9)
        tone = ct * g.uniform(.90, 1.10, (q, 1)) * (1 + .07 * np.sin(U * g.uniform(5, 16, (q, 1)) + e * 3)); a0 = np.where(g.random((q, 1)) < .22, g.uniform(0, .85, (q, 1)), -1); end = np.where(a0 > -1, a0 + g.uniform(.10, .45, (q, 1)), g.uniform(.80, 1.0, (q, 1))); on = (U < end) & (U > a0); L.lay(x, Y[None], z, tone, on, 1, u_ * .9); L.lay(x + 1, Y[None], z - .4, tone, on & (np.abs(u_) < .50), 1, u_ * .9)
        m, kk = 170, 120; t = np.linspace(0, 1, kk)[None]; s0 = g.uniform(-.02, .92, (m, 1)) * N; l = g.uniform(70, 300, (m, 1)); sd = g.choice([-1, 1], (m, 1)); x = W / 2 + sd * W * (.20 + .25 * np.sin(np.pi * t * g.uniform(.6, 1, (m, 1))) * g.uniform(.4, 1, (m, 1))) + 4 * np.sin(t * g.uniform(4, 14, (m, 1)) + s0); L.lay(x, s0 + l * t, 4., g.uniform(.95, 1.2, (m, 1)), True, 1); return L.out(.34, .16, round_=.26)
    for c in range(9):   # carded wool: hundreds of hairs that all make the same wave
        x0 = (.16 + .68 * (c + .5) / 9) * W + g.normal(0, 5); w1, w2 = wander(g, .035 * W, 7, 13), wander(g, .02 * W, 18, 30); q = 46; e = g.normal(0, 1, (q, 1)).clip(-2.2, 2.2); d = g.normal(0, 1, (q, 1)).clip(-2.2, 2.2); sp = g.uniform(.030, .050) * W * (1 + .35 * np.sin(U * g.uniform(6, 14) + g.uniform(0, 6))); close = 1 - .55 * ss(.75, 1, U); x = W / 2 + (x0 + w1 + w2 - W / 2 + e * sp) * close + g.normal(0, 3, (q, 1)) * np.sin(U * g.uniform(8, 26, (q, 1)) + e * 5); z = g.normal(0, 7) + 9 * np.sin(U * g.uniform(9, 16) + c * 1.7) + d * sp * .8; end = g.uniform(.86, .995) - np.abs(g.normal(0, .05, (q, 1))); tone = g.uniform(.88, 1.12) * g.choice([.80, 1.0, 1.24], (q, 1), p=[.25, .5, .25]); L.lay(x, Y[None], z, tone, U < end, 1, (x - W / 2) / (.38 * W)); L.lay(x + 1, Y[None], z - .4, tone, U < end - .05, 1, (x - W / 2) / (.38 * W))
    m, kk = 90, 120; t = np.linspace(0, 1, kk)[None]; s0 = g.uniform(0, .9, (m, 1)) * N; l = g.uniform(60, 240, (m, 1)); sd = g.choice([-1, 1], (m, 1)); x = W / 2 + sd * W * (.30 + .17 * np.sin(np.pi * t * g.uniform(.5, 1, (m, 1)))) + g.normal(0, 6, (m, 1)); L.lay(x, s0 + l * t, 4., g.uniform(1.05, 1.35, (m, 1)), True, 1); return L.out(.58, .36, round_=.55)
def fuzz(g, k):   # the outside of any woolly thread: short crimped fibres standing off it all the way along, thick at the core and thinning out to nothing
    L = Lane(); m, kk = 2600, 60; t = np.linspace(0, 1, kk)[None]; y0 = g.uniform(-.02, 1, (m, 1)) * N; sd = g.choice([-1, 1], (m, 1)); out = g.gamma(2.0, .085, (m, 1)).clip(.03, .40) * W; l = g.uniform(30, 120, (m, 1)); w = lambda f, a: a * np.sin(t * f * g.uniform(.5, 1.5, (m, 1)) + g.uniform(0, 6.3, (m, 1)))
    lump = 1 + .45 * np.sin(y0 / N * g.uniform(60, 90) + g.uniform(0, 6)) * np.sin(y0 / N * g.uniform(25, 40)); x = W / 2 + sd * (W * g.uniform(-.06, .12, (m, 1)) + out * lump * np.sin(t * np.pi * g.uniform(.45, 1.0, (m, 1)))) + w(11, 5) + w(4, 6); y = y0 + l * t * g.choice([-1, 1], (m, 1)) + w(9, 5); L.lay(x, y, g.normal(0, 6, (m, 1)), g.uniform(.85, 1.15, (m, 1)), y < .985 * N, 1); return L.out(.3, .3, round_=.3)
if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    for kind in sys.argv[2:] or ('yarn', 'fur', 'lock', 'fuzz'):
        with ProcessPoolExecutor(4) as ex: o = list(ex.map(globals()[kind], [np.random.default_rng(500 + k) for k in range(8)], range(8)))
        c, a, n, m = (np.concatenate([q[i] for q in o], 1) for i in range(4)); c, n, m = (fill(v, a) for v in (c, n, m)); lane = lambda v: v.reshape(1024, 8, 128)
        for k in range(8): s = slice(k * 128, k * 128 + 128); c[:, s] /= (c[:, s] * a[:, s]).sum() / a[:, s].sum()   # every strand is as light as the next; its colour is dyed on later
        u8 = lambda v: (np.clip(v, 0, 1) * 255 + .5).astype('u1'); Image.fromarray(np.concatenate([u8(np.sqrt(c / 3)), u8(a), u8(n * .5 + .5), u8(m * .5 + .5)], 1)).save(f'{sys.argv[1]}/strand_{kind}.webp', quality=78, method=6); print(kind, 'covers', a.mean().round(2), 'shade', c[a > .5].std().round(2), 'slopes', n[a > .5].std().round(2), m[a > .5].std().round(2))
