"""Fills the black holes of the street: a pleated skirt behind the rail, curtains and a lamp in the window, ivy over the landing.
python tools/drapes.py game/3d        after live.py gather, before pack.py; running it twice changes nothing. The light on them is worked out here, by hand, to match the bake."""
import sys, json, base64, zlib, os
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pack import un
f = f'{sys.argv[1]}/soft.json'; J = json.load(open(f)); G = np.random.default_rng(5); V = lambda *a: np.array(a, 'f8'); norm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
T = [('p', '<i2', 3), ('x', '<i2'), ('c', 'u1', 4)]; nv, ni = J.get('plants', (J['verts'], J['n'])); old = np.frombuffer(un(J['v']), T)[:nv]; oi = np.frombuffer(un(J['i']), '<u4')[:ni]
P, C, I = [], [], []; count = nv; L = norm(V(-7, 9, 11)); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def add(p, c, i): global count; P.append(p.reshape(-1, 3)); C.append(np.broadcast_to(c, p.shape).reshape(-1, 3)); I.append(np.asarray(i).reshape(-1) + count); count += p.size // 3
def sheet(p, c, shade):   # rows x columns of cloth; shade darkens the bottom of a fold
    r, k = p.shape[:2]; a = np.arange(r * k).reshape(r, k); q = np.stack([a[:-1, :-1], a[:-1, 1:], a[1:, 1:], a[:-1, :-1], a[1:, 1:], a[1:, :-1]], -1); n = norm(np.cross(np.gradient(p, axis=1), np.gradient(p, axis=0))); n *= np.sign(n[..., 2:] + 1e-9); add(p, c * (.38 + .95 * np.clip((n @ L + .25) / 1.25, 0, 1))[..., None] * shade[..., None], q)
def wobble(x, seed, k=5): g = np.random.default_rng(seed); return sum(np.sin(x * g.uniform(.5, 3.2) * (i + 1) * .6 + g.uniform(0, 6.3)) / (i + 1.3) for i in range(k))
# the skirt behind the rail: old velour, gathered on a string, never washed
u = np.linspace(0, 1, 900); v = np.linspace(0, 1, 26)[:, None]; g = u * 7.9; top = .92 + 2.0 * u - .20; bottom = -2.6; ph = g * 15.5 + 1.6 * wobble(g, 1); fold = np.sin(ph) + .30 * np.sin(ph * 2 + 1.3 * wobble(g, 2)); y = top * (1 - v) + bottom * v
z = 2.195 - .75 * u + (.026 + .030 * v) * fold + .012 * np.sin(y * 3 + ph); p = np.stack([np.broadcast_to(-.30 + g, y.shape), y, z], 2); worn = 1 + .16 * wobble(g, 3)[None] * np.ones_like(y); c = V(.046, .056, .088) * worn[..., None]
sheet(p, c, (.42 + .58 * ss(-1.2, 1.1, fold)[None]) * (.35 + .65 * ss(.0, .16, v)) * (1 - .35 * v))
# the window: somebody is at home
Z = -5.0
for a, b, s in ((-.27, .62, 1), (.72, 1.55, -1)):
    u = np.linspace(0, 1, 26); v = np.linspace(0, 1, 40)[:, None]; x = a + (b - a) * u; y = 5.05 + 6.9 * v; d = np.hypot((x - .62) / .8, (y - 6.9) / 1.5); glow = np.exp(-d * d * 1.3) + .10; p = np.stack([np.broadcast_to(x, y.shape + ()) if False else np.broadcast_to(x, (40, 26)), np.broadcast_to(y, (40, 26)), np.full((40, 26), Z + .064)], 2); add(p, V(.46, .245, .090) * glow[..., None] * .62, np.stack([(q := np.arange(40 * 26).reshape(40, 26))[:-1, :-1], q[:-1, 1:], q[1:, 1:], q[:-1, :-1], q[1:, 1:], q[1:, :-1]], -1))
    n = 170; u = np.linspace(0, 1, n); v = np.linspace(0, 1, 60)[:, None]; y = 5.05 + 6.9 * v; tie = 6.55; w = np.where(y > tie, .42 + .50 * ss(tie, 9.0, y), .42 + .22 * ss(tie, 5.05, y)); e0 = a if s > 0 else b; x = e0 + s * (b - a) * w * u; ph = u * 44 + 1.2 * wobble(u * 6, 7 + s); fold = np.sin(ph + .5 * np.sin(y * 1.4)); p = np.stack([x, np.broadcast_to(y, x.shape), Z + .092 + .018 * fold], 2); lamp = np.exp(-(((x - .62) / .75) ** 2 + ((y - 6.9) / 1.6) ** 2)); c = V(.52, .47, .37) * .62 + V(.50, .27, .10) * lamp[..., None] * .55
    sheet(p, c, (.50 + .50 * ss(-1, .9, fold)) * (1 - .45 * np.exp(-((y - tie) / .10) ** 2)))
# ivy that got in from outside: it hangs over the edge of the landing
leaf = np.array([(0, 0), (.42, -.16), (.36, .18), (.62, .42), (.24, .52), (0, 1.0), (-.24, .52), (-.62, .42), (-.36, .18), (-.42, -.16)]); fan = [(0, i, i + 1) for i in range(1, 9)]
for x0, ln in ((-9.6, 1.5), (-8.9, 2.3), (-8.2, 1.1), (-7.5, 2.6), (-6.9, 1.7), (-6.2, 1.2), (-5.6, 2.1), (-5.0, 1.4), (-3.4, 1.9), (-2.9, 1.2)):
    n = int(ln * 15); t = np.linspace(0, 1, n); sx = x0 + .22 * np.sin(t * 4 + x0) * t + .10 * wobble(t * 5, int(-x0 * 10)); sy = 4.36 - ln * t; sz = np.full(n, -2.60) + .10 * np.exp(-t * 14) + .035 * np.sin(t * 17)
    st = np.stack([np.stack([sx - .012, sy, sz], 1), np.stack([sx + .012, sy, sz], 1)], 1); q = np.arange(2 * n).reshape(n, 2); add(st, V(.075, .080, .030), np.stack([q[:-1, 0], q[:-1, 1], q[1:, 1], q[:-1, 0], q[1:, 1], q[1:, 0]], -1))
    for k in range(n * 2):
        j = G.integers(0, n); r = G.uniform(.15, .27) * (1.05 - .40 * t[j]); an = G.uniform(-1.1, 1.1) + (np.pi if G.random() < .9 else 0); ax = V(np.sin(an), np.cos(an), 0); ay = V(np.cos(an), -np.sin(an), 0); tilt = G.uniform(-.25, .75); ax = norm(ax + V(0, 0, tilt * .6)); nn = norm(np.cross(ay, ax)); nn *= np.sign(nn[2] + 1e-9); q = leaf * r; at = V(sx[j] + G.normal(0, .07), sy[j] + G.normal(0, .04), sz[j] + G.uniform(.02, .12)); p = at + ay * q[:, :1] + ax * q[:, 1:] + nn * (.10 * r * np.cos(leaf[:, :1] * 5)); lit = (.30 + .85 * np.clip(nn @ L, 0, 1)) * (.45 + .55 * np.clip((at[2] - sz[j]) / .12, 0, 1)); c = V(.115, .205, .060) * G.uniform(.65, 1.35) * (V(1.25, .95, .6) if G.random() < .10 else 1) * lit * (.72 + .50 * leaf[:, 1:]); add(p, c, fan)
p, c, i = np.concatenate(P), np.concatenate(C), np.concatenate(I); b = np.zeros(count, T); b[:nv] = old; b['p'][nv:] = np.clip(np.round(p / 16 * 32767), -32767, 32767); b['c'][nv:, :3] = np.round(np.clip(c / 2, 0, 1) ** (1 / 2.2) * 255); z = lambda x: base64.b64encode((lambda k: k.compress(x) + k.flush())(zlib.compressobj(9, zlib.DEFLATED, -15))).decode(); i = np.concatenate([oi, i.astype('<u4')])
J.update(plants=[int(nv), int(ni)], verts=count, n=len(i), v=z(b.tobytes()), i=z(i.astype('<u4').tobytes())); json.dump(J, open(f, 'w')); print('vertices', nv, '->', count, 'triangles', ni // 3, '->', len(i) // 3)
