"""python tools/tailtip.py game/3d : the dog's tail has its white tip back, as a piece of its own sewn on with a ring of stitches. After spine.py; once only."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1]; sys.argv = ['x', 'x', 'none']
from drape import F, un
from pack import tight
f = f'{D}/button.json'; J = json.load(open(f))
if J.get('tailtip'): raise SystemExit('done before')
K = 4 / 32767; a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); P = a['p'] * K; B = a['b'][np.arange(len(a)), a['w'].argmax(1)]; q = np.flatnonzero(np.isin(B, (17, 18))); rg = np.random.default_rng(5)
CUT = 1.93; lo, hi = P[q][abs(P[q, 1] - CUT + .1) < .04].mean(0), P[q][abs(P[q, 1] - CUT - .1) < .04].mean(0); d = (hi - lo) / np.linalg.norm(hi - lo); mid = (lo + hi) / 2; t = (P[q] - mid) @ d
# the tail is woven of rings of corners: the ring nearest the cut is the seam, dark and drawn in; above it the white cloth
w = (t > .004).astype(float); white = np.array((216, 207, 187.)); a['c'][q] = np.clip(np.round(a['c'][q] * (1 - w)[:, None] + white * w[:, None] * (1 + rg.normal(0, .008, (len(q), 1)))), 0, 255)
s = np.exp(-(t / .016) ** 2); a['ao'][q] = np.round(a['ao'][q] * (1 - .35 * s)); ax = mid + t[:, None] * d; a['p'][q] = np.round((ax + (P[q] - ax) * (1 - .16 * s)[:, None]) / K)
kn = J['knots']; hs = np.frombuffer(un(J['hs']), '<i2').reshape(-1, kn, 4); hc = np.frombuffer(un(J['hc']), 'u1').reshape(-1, 4); hb = np.frombuffer(un(J['hb']), 'u1').reshape(len(hs), -1); dark = int(np.median(hs[..., 3])); X, C, H = [], [], []
near = q[abs(t) < .06]; r = np.linalg.norm((P[near] - mid) - ((P[near] - mid) @ d)[:, None] * d, axis=1).mean(); e1 = np.cross(d, (0, 0, 1.)); e1 /= np.linalg.norm(e1); e2 = np.cross(d, e1); num = 7; print('tail', r.round(3), 'round the cut; bone', np.unique(B[near]), 'white corners', int(w.sum()))
for i in range(num):
    g = (i + rg.uniform(-.13, .13)) / num * 2 * np.pi; n = np.cos(g) * e1 + np.sin(g) * e2; ta = np.cross(n, d); l = rg.uniform(.030, .038); k = .010 + rg.uniform(-.006, .006); A = mid + n * (r - .002) + d * l + ta * k; Z = mid + n * (r - .002) - d * l - ta * k; m = mid + n * (r + .016); u = np.linspace(0, 1, kn)[:, None]
    cv = (1 - u) ** 2 * A + 2 * u * (1 - u) * (2 * m - (A + Z) / 2) + u ** 2 * Z; X.append(np.c_[np.round(cv / K), np.full(kn, dark)]); C.append([*np.clip(np.array((66, 48, 36)) * rg.uniform(.92, 1.08), 0, 255), 30]); h = np.zeros(hb.shape[1]); h[0] = np.bincount(B[near]).argmax(); h[1] = 64; H.append(h)
hs = np.r_[hs, np.array(X).astype('<i2')]; hc = np.r_[hc, np.round(C).astype('u1')]; hb = np.r_[hb, np.array(H).astype('u1')]; J['strands'] = len(hs); J['lint'] += len(X); J['hs'] = tight(hs.astype('<i2').tobytes(), 'hs', kn); J['hc'] = tight(hc.tobytes(), 'v', 4); J['hb'] = tight(hb.tobytes(), 'v', hb.shape[1])
J['v'] = tight(a.tobytes(), 'v', 32); J['tailtip'] = 1; json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)
