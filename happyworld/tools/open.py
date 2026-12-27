"""python tools/open.py game/3d [who ...] : a turned-up cuff that was hidden inside the sleeve when its light was worked out stays black in the open. Corners of cloth that are written down as buried are asked
again how much of the sky they see over them; those that lie open get the light that goes with it. May be run again."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D, *WHO = sys.argv[1:]; sys.argv = ['x', 'x', 'none']
from drape import F, un
from pack import tight
from mathutils.bvhtree import BVHTree
from mathutils import Vector
np.seterr(all='ignore'); K = 4 / 32767; k_ = np.arange(40) + .5; z_ = np.sqrt(1 - k_ / 40); f_ = k_ * 2.399963; RAY = np.stack([np.sqrt(1 - z_ ** 2) * np.cos(f_), np.sqrt(1 - z_ ** 2) * np.sin(f_), z_], 1)   # as many upwards as the light from there counts
for n in WHO or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu', 'dani', 'oks']:
    f = f'{D}/{n}.json'; J = json.load(open(f)); a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); P = a['p'] * K; N = a['n'] / 127.; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-6); M = [q['name'] for q in J['mats']]; m = a['m'] & 15; ity = '<u2' if J['verts'] < 65536 else '<u4'; t = np.frombuffer(un(J['i']), ity).reshape(-1, 3).astype(int)
    head = np.isin(a['b'][:, 0], (2, 3, 10, 11)); cloth = ~head & ~np.isin(m, [k for k, q in enumerate(M) if q in ('fleece', 'mouth', 'eye')]); B = BVHTree.FromPolygons([tuple(v) for v in P], t[~head[t].any(1)].tolist()); used = np.zeros(len(a), bool); used[t] = True
    v = np.flatnonzero(cloth & used & (a['ao'] < 90)); key = np.unique(np.c_[a['p'][v], a['n'][v]], axis=0, return_inverse=True); new = np.zeros(key[1].max() + 1)
    for q in range(len(new)):
        p, w = key[0][q, :3] * K, key[0][q, 3:] / 127.; w = w / max(np.linalg.norm(w), 1e-6); x = np.cross(w, [0, 1, .1] if abs(w[1]) < .9 else [1, 0, 0]); x /= np.linalg.norm(x); y = np.cross(w, x); hit = 0
        for r in RAY: h = B.ray_cast(Vector(p + w * .006), Vector(r[0] * x + r[1] * y + r[2] * w), .45); hit += h[0] is not None and 1 - (h[3] / .45) ** 2
        new[q] = 1 - hit / len(RAY)
    new = (np.clip(new, 0, 1) ** .9 * 235)[key[1].ravel()]; up = np.where(abs(P[v, 0]) > 1.1, (new > a['ao'][v] + 45) & (new > 95), (a['ao'][v] < 40) & (new > 200)); a['ao'] = a['ao'].copy(); a['ao'][v[up]] = new[up]; X = abs(P[v[up], 0]); J['v'] = tight(a.tobytes(), 'v', 32); json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print(n, 'asked', len(v), 'opened', int(up.sum()), 'on the sleeves', int((X > 1.1).sum()), {M[k]: int(c) for k, c in zip(*np.unique(m[v[up]], return_counts=True))}, flush=True)
