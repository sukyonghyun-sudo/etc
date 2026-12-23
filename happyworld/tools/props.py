"""Things that come and go during an episode, each its own piece so the game can move it. python tools/props.py game/3d/props.json
Same bench and same units as studio.py; kind 8 is felt, lit by the lamp over the set. Every piece is built round its own origin; at is where it belongs."""
import sys, json, zlib, base64, numpy as np, studio
from studio import *
FELT = 8; P = studio.parts; P.clear(); out = {}
def bump(p, a, f, s=0): return p + a * np.stack([np.sin(p[:, 1] * f + s) + np.sin(p[:, 2] * f * 1.7 + s), np.sin(p[:, 0] * f * 1.3 + s) + np.sin(p[:, 2] * f + 2), np.sin(p[:, 0] * f + 1) + np.sin(p[:, 1] * f * 1.5 + s)], 1) / 2
def smooth(p, i): f = np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]); n = np.zeros_like(p); [np.add.at(n, i[:, k], f) for k in range(3)]; return norm(n)
def grid(a, b): j, q = np.meshgrid(np.arange(a - 1), np.arange(b - 1), indexing='ij'); A = (j * b + q).ravel(); return np.concatenate([np.stack([A, A + 1, A + b + 1], 1), np.stack([A, A + b + 1, A + b], 1)])
def blob(c, r, col, R=np.eye(3), rough=.0, f=5., s=0, a=26, b=18, shape=None, gloss=.1, kind=FELT):
    u, v = np.meshgrid(np.linspace(0, 2 * np.pi, a), np.linspace(0, np.pi, b)); q = np.stack([np.sin(v) * np.cos(u), np.cos(v), np.sin(v) * np.sin(u)], -1).reshape(-1, 3); q = shape(q) if shape else q; q = bump(q, rough, f, s) * V(*np.broadcast_to(r, 3)); i = grid(b, a); n = smooth(q, i); n = np.where((n * q).sum(1, keepdims=True) < 0, -n, n); add(q @ R + V(*c), n @ R, i, kind, col(q) if callable(col) else col, gloss)
def hose(pts, r, col, k=22, wr=.0, n=40, bands=None):   # a stuffed tube with wrinkles
    pts = np.asarray(pts, float); t = np.linspace(0, 1, len(pts)); u = np.linspace(0, 1, n); q = np.stack([np.interp(u, t, pts[:, c]) for c in range(3)], 1)
    for _ in range(6): q[1:-1] = (q[:-2] + 2 * q[1:-1] + q[2:]) / 4
    r = np.interp(u, np.linspace(0, 1, len(np.atleast_1d(r))), np.atleast_1d(r)); g = norm(np.gradient(q, axis=0)); x = norm(np.cross(g, V(.1, .2, .97))); y = np.cross(g, x); a = np.linspace(0, 2 * np.pi, k); rr = r[:, None] * (1 + wr * (np.sin(u[:, None] * 46 + np.sin(a * 2)[None] * 1.6) * .5 + np.sin(u[:, None] * 23 + a[None] * 2) * .5)); p = (q[:, None] + (x[:, None] * np.cos(a)[None, :, None] + y[:, None] * np.sin(a)[None, :, None]) * rr[..., None]).reshape(-1, 3); i = grid(n, k); m = smooth(p, i); o = (p.reshape(n, k, 3) - q[:, None]).reshape(-1, 3); m = np.where((m * o).sum(1, keepdims=True) < 0, -m, m); c = np.broadcast_to(V(*col), (n, 3)).copy()
    if bands: c = np.array([bands[int(w * len(bands)) % len(bands)] for w in u * .999])
    add(p, m, i, FELT, np.repeat(c, k, 0), .08); return q
def done(name, at):
    p, nn, kd, c = (np.concatenate([q[k] for q in P]) for k in (0, 1, 3, 4)); o = np.cumsum([0] + [len(q[0]) for q in P]); i = np.concatenate([q[2] + b for q, b in zip(P, o)]); P.clear(); out[name] = (p, nn, kd, c, i, at)
SUIT, SKIN, SHOE, SOLE, WHITE = (.10, .115, .14), (.60, .33, .22), (.030, .022, .020), (.30, .16, .07), (.74, .72, .66)
# the producer, planted head first: two legs, one sock from each of two pairs
for s, sock, tw in ((-1, [(.50, .05, .04), (.62, .58, .48)], .25), (1, [(.06, .20, .33), (.60, .36, .04)], -.35)):
    x = s * .40; hose([(x * .9, -.22, 0), (x, .1, 0), (x * 1.05 + .02, .55, .06), (x * 1.12, 1.0, .02)], [.27, .30, .33, .37], SUIT, wr=.055); hose([(x * 1.12, .93, .02), (x * 1.12, 1.02, .02)], [.385, .385], tuple(np.array(SUIT) * .8), n=6)
    hose([(x * 1.12, .85, .02), (x * 1.14, 1.35, 0), (x * 1.15, 1.62, .02)], [.235, .225, .235], sock[0], wr=.03, bands=(sock * 4)[:7])
    a = s * .28 + tw * .5; R = basis((np.sin(a), .20, np.cos(a))); c = V(x * 1.15, 1.80, .30)   # shoe: sole up to the sky, toe toward the seats
    blob(c, (.30, .24, .62), SHOE, R, shape=lambda q: q * np.stack([1 - .16 * (q[:, 2] < 0) * np.abs(q[:, 2]) + .06 * q[:, 2], np.where(q[:, 1] > .62, .62 / np.maximum(np.abs(q[:, 1]), .01), 1.0), np.ones(len(q))], 1), gloss=.75, kind=MATTE)
    blob(c + V(0, .165, 0), (.31, .035, .64), SOLE, R, gloss=.2); blob(c + V(0, .215, 0) - R[2] * .40, (.24, .075, .20), SHOE, R, gloss=.3); blob(c + V(0, .206, 0) + R[2] * .16, (.10, .012, .11), WHITE, R)   # a hole, and what is in it
done('legs', (-3.85, 1.45, 2.76))
for k, (x, y, z, c) in enumerate(((-.50, 2.75, .30, (.62, .33, .05)), (.42, 2.95, .45, (.60, .10, .14)), (.55, 2.60, .15, (.60, .52, .40)))):
    hose([(x * .95, 1.95, .28), (x * .97 + .03, 2.35, .3), (x, y, z)], [.035, .035, .03], (.10, .24, .06), k=8, n=14); [blob(V(x, y, z) + V(np.cos(a) * .17, np.sin(a) * .17, .02), (.115, .115, .06), c, a=12, b=8) for a in np.arange(6) * np.pi / 3]; blob((x, y, z + .06), (.09, .09, .07), (.55, .36, .04), a=12, b=8); blob((x + .13, y - .42, z - .02), (.16, .05, .09), (.09, .24, .06), basis((.6, .5, .3)), a=12, b=8)
done('blooms', (-3.85, 1.45, 2.76))
# the picnic cloth, over whatever is under it; its colour is where on the flat cloth it is
n, k = 70, 121; u, a = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 2 * np.pi, k), indexing='ij'); d = u * 3.75; ex, ez = np.cos(a), np.sin(a); flat = np.stack([ex * d, ez * d], -1); top = .92 + .15 * np.abs(ex); over = np.clip(d - top, 0, None); r = np.minimum(d, top) + over * .20; fold = np.clip(over / 1.4, 0, 1) * .19 * np.sin(a * 9 + .7 * np.sin(a * 2)); h = 2.36 - .20 * (np.minimum(d, top) / top) ** 3 - .13 * np.cos(ex * np.minimum(d, top) * 3.4) * (d < top) - over * .985
p = np.stack([ex * (r + fold) * 1.12, h, .28 + ez * (r + fold) * .72], -1).reshape(-1, 3); i = grid(n, k); m = smooth(p, i); m = np.where((m * (p - V(0, 1.2, .2))).sum(1, keepdims=True) < 0, -m, m); add(p, m, i, 9, np.c_[flat.reshape(-1, 2) / 8 + .5, np.zeros(n * k)], .06); done('cloth', (-3.85, 1.45, 2.76))
# his arm, when he comes round
hose([(0, -.2, 0), (0, .1, 0), (.04, .5, .05)], [.27, .28, .30], SUIT, wr=.05); hose([(.04, .42, .05), (.05, .66, .06)], [.265, .265], WHITE, n=8); blob((.06, 1.02, .08), (.27, .34, .17), SKIN); [hose([(.06 + x, 1.15, .09), (.06 + x * 1.35, 1.15 + l * .6, .12), (.06 + x * 1.55, 1.15 + l, .20)], [.088, .085, .070], SKIN, k=12, n=14) for x, l in ((-.17, .46), (-.02, .55), (.14, .47))]; hose([(.24, .92, .1), (.42, 1.08, .14), (.50, 1.26, .20)], [.09, .085, .07], SKIN, k=12, n=14); done('hand', (-3.20, 1.42, 2.80))
# white and soft and entirely illegal
g = np.random.default_rng(5); [blob((x * .8, y * .8, z * .8), (r * .8, r * .64, r * .68), (.78, .76, .73), rough=.16, f=6, s=k * 2.1, a=22, b=16) for k, (x, y, z, r) in enumerate([(0, .30, 0, .44), (.42, .22, .08, .33), (-.40, .22, .05, .35), (.16, .62, .02, .30), (-.18, .56, .1, .27), (.75, .10, .1, .19), (-.74, .1, .12, .18)])]; done('fluff', (-1.88, 1.12, 2.52))
# the telephone comes down from the grid, like everything here that brings bad news
RED = (.44, .018, .016); sh = lambda q: q * np.stack([1 - .20 * np.clip(q[:, 1], 0, 1), np.ones(len(q)), 1 - .25 * np.clip(q[:, 1], 0, 1)], 1); blob((0, 0, 0), (.82, .46, .52), RED, shape=lambda q: sh(np.sign(q) * np.abs(q) ** .62), gloss=.8, kind=MATTE, a=44, b=30); cyl((0, .02, .40), (0, .05, .56), .33, .30, MATTE, (.62, .58, .48), .5, 32); [cyl((np.cos(t) * .215, .04 + np.sin(t) * .215, .53), (np.cos(t) * .215, .043 + np.sin(t) * .215, .565), .048, .048, MATTE, (.03, .03, .03), .2, 14) for t in np.arange(10) * .5 + .6]; cyl((0, .04, .54), (0, .045, .585), .10, .09, MATTE, RED, .7, 20)
hose([(-.78, .60, 0), (-.40, .74, 0), (.40, .74, 0), (.78, .60, 0)], [.13, .11, .11, .13], RED, n=30); [cyl((s * .80, .66, 0), (s * .80, .36, 0), .15, .23, MATTE, RED, .8, 24) for s in (-1, 1)]; [cyl((s * .34, .40, 0), (s * .34, .62, 0), .06, .10, MATTE, (.05, .05, .05), .6, 14) for s in (-1, 1)]; tube([(0, .80, 0), (.02, 5, 0), (0, 14, 0)], .035, MATTE, (.03, .03, .03), .3, 8); [tube([(s * .5, .72, 0), (0, 1.35, 0)], .018, METAL, STEEL, .6, 6) for s in (-1, 1)]; done('phone', (-.10, 5.15, 1.6))
if __name__ == '__main__':
    v0 = i0 = 0; vs, is_, J = [], [], {}
    for name, (p, nn, kd, c, i, at) in out.items(): v = np.zeros(len(p), dtype=[('p', '<i2', 4), ('n', 'i1', 3), ('k', 'u1'), ('c', 'u1', 4)]); v['p'][:, :3] = np.round(p / 48 * 32767); v['n'] = np.round(norm(nn) * 127); v['k'] = kd; v['c'] = np.round(np.clip(c, 0, 1) * 255); vs.append(v.tobytes()); is_.append(i + v0); J[name] = [int(i0), int(i.size), *at]; v0 += len(p); i0 += i.size
    def pack(b): z = zlib.compressobj(9, zlib.DEFLATED, -15); return base64.b64encode(z.compress(b) + z.flush()).decode()
    json.dump(dict(v=pack(b''.join(vs)), i=pack(np.concatenate(is_).astype('<u4').tobytes()), parts=J), open(sys.argv[1], 'w')); print(v0, 'verts', i0 // 3, 'tris', J)
