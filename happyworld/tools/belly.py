"""python tools/belly.py game/3d : the white front of Button the dog was a cloudy square, as if sprayed on. It is a piece of white cloth now, cut out by hand and sewn on with big stitches, like the patch round his eye. Once only."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1]; sys.argv = ['x', 'x', 'none']
from drape import F, un
from pack import tight
from mathutils.bvhtree import BVHTree
from mathutils import Vector
K = 4 / 32767; f = f'{D}/button.json'; J = json.load(open(f)); assert not J.get('belly'), 'already sewn'
a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); w = 2 if J['verts'] < 65536 else 4; t = np.frombuffer(un(J['i']), f'<u{w}').reshape(-1, 3).astype(int); m = a['m'] & 15; cut = J['fur'] // 3; rg = np.random.default_rng(3); unit = lambda v: v / max(np.linalg.norm(v), 1e-9)
def half(y, s):   # how far out the scissors went, on this side
    e = np.sqrt(np.clip(1 - np.clip((1.27 - y) / .47, 0, 1.2) ** 2, 0, 1)); q = np.clip((y - 1.27) / .62, 0, 1); q = q * q * (3 - 2 * q); z = np.clip((y - 2.12) / .30, 0, 1); return e * (.425 - .115 * q - .085 * z * z * (3 - 2 * z)) + .010 * np.sin(y * 11 + s) * e + .007 * np.sin(y * 23 + 2 * s)
def val(p): y = p[..., 1]; x = p[..., 0]; return np.where(y > .80, half(y, np.sign(x) + 1) - abs(x), (y - .80) * 1.0 - .002)
P = a['p'] * K; N = a['n'] / 127.; body = (m == 0) & np.isin(a['b'][:, 0], (0, 1, 12)); front = body & (N[:, 2] > -.05) & (P[:, 1] > .5) & (abs(P[:, 0]) < .62) & (P[:, 2] > 0); v = np.where(front, val(P), -1.)
R = a.copy(); fur = t[:cut]; rest = t[cut:]; into = v > 0; k = into[fur]; full, part = k.all(1), k.any(1) & ~k.all(1); out = [fur[~k.any(1)]]; inn = [fur[full]]; new = []; seen = {}; nv = len(a)
def at(i, j):
    global nv
    q = (min(i, j), max(i, j))
    if q not in seen:
        g = np.clip(v[q[0]] / (v[q[0]] - v[q[1]]), .02, .98); r = a[q[0]].copy()
        for c in ('p', 'st', 'r', 'fur', 'c', 'ao'): r[c] = np.round(a[q[0]][c] * (1 - g) + a[q[1]][c].astype(float) * g)
        n_ = N[q[0]] * (1 - g) + N[q[1]] * g; r['n'] = np.round(unit(n_) * 127); b_ = a[q[0 if g < .5 else 1]]; r['b'], r['w'] = b_['b'], b_['w']; seen[q] = nv; new.append(r); nv += 1
    return seen[q]
o_, i_ = [], []; edge = []
for tr in fur[part]:
    s = into[tr]; r = int(np.flatnonzero(s if s.sum() == 1 else ~s)[0]); A, B, C = tr[r], tr[(r + 1) % 3], tr[(r + 2) % 3]; x, y = at(A, B), at(A, C); one, two = (i_, o_) if s.sum() == 1 else (o_, i_); one.append([A, x, y]); two += [[x, B, C], [x, C, y]]; edge.append((x, y) if s.sum() == 1 else (y, x))   # the patch lies to the left of x -> y
a = np.r_[a, np.array(new, a.dtype)]; inn = np.r_[inn[0], np.array(i_)]; out = np.r_[out[0], np.array(o_)]
# the white piece is its own cloth: a copy of what lies inside, lifted by its thickness, rolling down at the cut edge
ids = np.unique(inn); mp = np.full(len(a), -1); mp[ids] = len(a) + np.arange(len(ids)); q = a[ids].copy(); p, n = q['p'] * K, q['n'] / 127.; x_ = np.zeros(len(ids)); rim = np.isin(ids, list(seen.values())); x_ = np.where(rim, 0, val(p)); up = .010 + .012 * np.clip(x_ / .03, 0, 1) ** .5; up *= np.clip((2.20 - p[:, 1]) / .10, 0, 1) + .0; q['p'] = np.round((p + n * up[:, None]) / K)
old = a['c'][np.unique(inn)].astype(float); col = np.array((216, 207, 187.)); shade = rg.normal(0, .006, len(ids)); q['c'] = np.clip(np.round(col * (1 + .02 * np.sin(p[:, 0] * 9 + p[:, 1] * 7) + shade)[:, None] * (1 - .10 * np.exp(-np.clip(x_, 0, 1) / .02))[:, None]), 0, 255)
grey = a['c'][:, 2] > 120; tan = np.array((164, 136, 109.)); print('white was', a['c'][np.flatnonzero(front & (a['c'][:len(front), 2] > 170))].mean(0).round(1), 'tan', a['c'][np.flatnonzero(front & (a['c'][:len(front), 2] < 112))].mean(0).round(1))
fr = np.flatnonzero((np.r_[body, np.ones(nv - len(body), bool)]) & grey & (a['p'][:, 1] * K < 2.45)); tanm = a['c'][np.flatnonzero(front & (a['c'][:len(front), 2] < 112))].mean(0); a['c'][fr] = np.round(tanm); Pn = a['p'] * K
back = np.flatnonzero(np.r_[body, np.zeros(nv - len(body), bool)] & (a['c'][:, 0] < 152)); a['c'][back] = np.clip(np.round(tanm * (1 + .02 * np.sin(Pn[back, 0] * 7 + Pn[back, 1] * 5))[:, None]), 0, 255); print('back', len(back))   # no cloud on his back either
near = np.minimum(1, abs(val(Pn[fr])) / .05)   # it presses the cloth beside it down, and shades it
sh = np.flatnonzero(np.r_[front, np.ones(nv - len(front), bool)]); dd = -np.where(np.isin(sh, list(seen.values())), 0, val(Pn[sh])); s_ = (dd >= -1e-6) & (dd < .06); a['ao'][sh[s_]] = np.round(a['ao'][sh[s_]] * (.62 + .38 * dd[s_] / .06))
E_ = np.array(edge); lip = a[E_.ravel()].copy(); base = len(a) + len(q); a = np.r_[a, q]; L1 = mp[E_]   # a wall under the edge
pa = np.stack([np.r_[E_[:, 0]], E_[:, 1], L1[:, 1]], 1); pb = np.stack([E_[:, 0], L1[:, 1], L1[:, 0]], 1); wall = np.r_[pa, pb]; Pn = a['p'] * K; Na = a['n'] / 127.
a['c'][E_.ravel()] = a['c'][E_.ravel()]
fur2 = np.r_[out, mp[inn], wall]; g = np.cross(Pn[fur2[:, 1]] - Pn[fur2[:, 0]], Pn[fur2[:, 2]] - Pn[fur2[:, 0]]); s = np.einsum('ij,ij->i', g, Na[fur2].mean(1)) < 0; fur2[s] = fur2[s][:, [0, 2, 1]]
J['fur'] = len(fur2) * 3; J['tris'] = len(fur2) + len(rest); J['verts'] = len(a); assert len(a) < 65536; J['i'] = tight(np.r_[fur2, rest].astype('<u2').tobytes(), 'i', 2); J['v'] = tight(a.tobytes(), 'v', 32)
# stitches: the outline in order, then one every so often, from the brown cloth over the edge into the white
adj = {}
for x, y in edge: adj.setdefault(x, []).append(y); adj.setdefault(y, []).append(x)
ends = [k for k, u in adj.items() if len(u) == 1]; cur = max(ends or adj, key=lambda k: Pn[k, 1]); path = [cur]; been = {cur}
while True:
    nx = [u for u in adj[cur] if u not in been]
    if not nx: break
    cur = nx[0]; been.add(cur); path.append(cur)
L = Pn[path]; per = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L, axis=0), axis=1))]; print('outline', len(path), 'of', len(adj), 'long', per[-1].round(2), L[0].round(2), L[-1].round(2)); T = BVHTree.FromPolygons([tuple(x) for x in Pn], np.r_[out, mp[inn]].tolist()); kn = J['knots']; hs = np.frombuffer(un(J['hs']), '<i2').reshape(-1, kn, 4); hc = np.frombuffer(un(J['hc']), 'u1').reshape(-1, 4); hb = np.frombuffer(un(J['hb']), 'u1').reshape(len(hs), -1); X, C, H = [], [], []; dark = int(np.median(hs[..., 3])); num = int(per[-1] / .088)
for i in range(num):
    u = (i + .5 + rg.uniform(-.14, .14)) / num * per[-1]; j = min(np.searchsorted(per, u, 'right') - 1, len(L) - 2); g = (u - per[j]) / max(per[j + 1] - per[j], 1e-6); p0 = L[j] * (1 - g) + L[j + 1] * g
    if p0[1] > 2.17: continue   # the collar
    ta = unit(L[min(j + 3, len(L) - 1)] - L[max(j - 2, 0)]); hn = unit(Na[path[j]] + Na[path[j + 1]]); c = np.array((0, max(min(p0[1], 1.8), 1.27), p0[2])); inw = np.cross(hn, ta); inw *= np.sign(inw @ (c - p0)); inw = unit(inw - hn * (inw @ hn)); lt = rg.uniform(-.014, .014); A_ = np.array(T.find_nearest(Vector(p0 + inw * rg.uniform(.056, .072) + ta * lt))[0]) - hn * .004; B_ = np.array(T.find_nearest(Vector(p0 - inw * rg.uniform(.034, .046) - ta * lt))[0]) - hn * .004; mid = p0 + hn * .046 + inw * .010; s = np.linspace(0, 1, kn)[:, None]; cv = (1 - s) ** 2 * A_ + 2 * s * (1 - s) * (2 * mid - (A_ + B_) / 2) + s ** 2 * B_
    X.append(np.c_[np.round(cv / K), np.full(kn, dark)]); C.append([*np.clip(np.array((66, 48, 36)) * rg.uniform(.92, 1.08), 0, 255), 46]); near_ = np.linalg.norm(Pn[path] - p0, axis=1).argmin(); h = np.zeros(hb.shape[1]); h[0] = a['b'][path[near_], a['w'][path[near_]].argmax()]; h[1] = 64; H.append(h)
hs = np.r_[hs, np.array(X).astype('<i2')]; hc = np.r_[hc, np.round(C).astype('u1')]; hb = np.r_[hb, np.array(H).astype('u1')]; J['strands'] = len(hs); J['lint'] = J.get('lint', 0) + len(X); J['hs'] = tight(hs.astype('<i2').tobytes(), 'hs', kn); J['hc'] = tight(hc.tobytes(), 'v', 4); J['hb'] = tight(hb.tobytes(), 'v', hb.shape[1]); J['belly'] = 1
json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print('verts', len(a), 'tris', J['tris'], 'stitches', len(X))
