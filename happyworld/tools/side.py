"""python tools/side.py game/3d : Max's cardigan. The knit no longer pokes out between the two layers of the front band, and the skin weights down its sides are evened out so a raised arm draws the side out as one soft sheet, not in teeth. Once only."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1]; sys.argv = ['x', 'x', 'none']
from drape import F, un
from pack import tight
from mathutils.bvhtree import BVHTree
from mathutils import Vector
from scipy.sparse import coo_matrix, diags
K = 4 / 32767; f = f'{D}/chuk.json'; J = json.load(open(f)); assert not J.get('side'); a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); t = np.frombuffer(un(J['i']), '<u4').reshape(-1, 3).astype(int); P = a['p'] * K; mi = a['m'] & 15; M = [q['name'] for q in J['mats']]; c, r = M.index('cardi'), M.index('ribs')
R = BVHTree.FromPolygons([tuple(p) for p in P], t[(mi[t] == r).all(1)].tolist()); k = 0
for i in np.flatnonzero((mi == c) & (abs(P[:, 0]) < .26) & (P[:, 1] > 1.05) & (P[:, 1] < 1.8) & (P[:, 2] > .45)):
    h = R.ray_cast(Vector((*P[i, :2], 2)), Vector((0, 0, -1)), 1.9)[0]
    if h is not None and P[i, 2] > h[2] - .018: P[i, 2] = h[2] - .020; k += 1
q = np.flatnonzero((mi == c) & (abs(P - (-.812, 1.266, .210)) < .004).all(1)); P[q, 0] = -.752; print('stray', len(q))
B = BVHTree.FromPolygons([tuple(p) for p in P], t[np.isin(mi[t], (c, r)).all(1)].tolist()); n_ = 0  # the worked buttonholes lay half in the band
for h in np.flatnonzero((mi == M.index('mouth')) & (P[:, 0] < 0) & (P[:, 0] > -.3) & (P[:, 1] > .9) & (P[:, 1] < 1.9) & (P[:, 2] > .4) & np.isin(a['b'][:, 0], (0, 1))):
    g = B.ray_cast(Vector((*P[h, :2], 2)), Vector((0, 0, -1)), 1.9)[0]
    if g is not None and abs(P[h, 2] - g[2]) < .03: P[h, 2] = max(P[h, 2], g[2] + .0035); n_ += 1
a['p'] = np.round(P / K); print('tucked', k, 'holes', n_)
W = np.zeros((len(a), 19)); [np.add.at(W, (np.arange(len(a)), a['b'][:, j]), a['w'][:, j] / 255.) for j in range(4)]
s = np.flatnonzero((mi == c) & (W[:, [2, 3, 12]].sum(1) < .01)); u, inv = np.unique(np.round(P[s] * 700).astype(int), axis=0, return_inverse=True); inv = inv.ravel(); id_ = np.full(len(a), -1); id_[s] = inv; n = len(u); w = np.zeros((n, 19)); cnt = np.bincount(inv, minlength=n); np.add.at(w, inv, W[s]); w /= cnt[:, None]; q = np.zeros((n, 3)); np.add.at(q, inv, P[s]); q /= cnt[:, None]; tr = id_[t[(id_[t] >= 0).all(1)]]
e = np.r_[tr[:, [0, 1]], tr[:, [1, 2]], tr[:, [2, 0]]]; e = np.r_[e, e[:, ::-1]]; A = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)).tocsr(); A.data[:] = 1; A = diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A; lone = np.asarray(A.sum(1)).ravel() == 0
g = np.clip((abs(q[:, 0]) - .50) / .12, 0, 1) * np.clip((q[:, 1] - 1.) / .15, 0, 1) * np.clip((2.05 - q[:, 1]) / .15, 0, 1) * np.clip((1.0 - abs(q[:, 0])) / .12, 0, 1) * ~lone; v = w.copy()
for _ in range(10): v += (A @ v - v) * .6 * g[:, None]
print('moved', np.abs(v - w).max(1).max().round(3), int((np.abs(v - w).max(1) > .05).sum()))
o = np.argsort(-v, 1)[:, :4]; z = np.take_along_axis(v, o, 1); z /= z.sum(1, keepdims=True); z = np.floor(z * 255); z[:, 0] += 255 - z.sum(1); hit = np.abs(v - w).max(1)[inv] > .004; a['b'][s[hit]] = o[inv[hit]]; a['w'][s[hit]] = z[inv[hit]]
J['v'] = tight(a.tobytes(), 'v', 32); J['side'] = 1; json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)
