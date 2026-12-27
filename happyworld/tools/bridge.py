"""python bridge.py <game/3d> name... : the nap on the sides of the nose was as long as it gets, so that below the nose it stood out against the face as a ragged fringe with holes in it; the same along
the edge of the upper lip away from the middle. Both are clipped short, as with scissors after sewing, and
the top of the lower lip, which shone through the closed mouth in crumbs, lies in the shade as on the others. Run once, after unfold.py, before hulls.mjs and shade.mjs."""
import sys, json, os; D, names = sys.argv[1], sys.argv[2:]; sys.argv = ['x', 'x', 'none'];
import numpy as np; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc; from carve import un, z_
F = np.dtype([('p', '<i2', 3), ('st', '<i2'), ('r', '<i2', 3), ('fur', '<i2'), ('n', 'i1', 3), ('m', 'u1'), ('c', 'u1', 3), ('ao', 'u1'), ('b', 'u1', 4), ('w', 'u1', 4)]); K = 4 / 32767
for n in names:
    f = os.path.join(D, n + '.json'); j = json.load(open(f)); v = np.frombuffer(un(j['v']), F).copy(); N = len(v); T = np.frombuffer(un(j['i']), '<u2' if N < 65536 else '<u4').reshape(-1, 3).astype(int); no = v['n'] / 127.
    w = np.unique(v['p'], axis=0, return_inverse=True)[1].ravel(); M = w.max() + 1; t = w[T]; L = cc(coo_matrix((np.ones(len(t) * 2), (np.r_[t[:, 0], t[:, 1]], np.r_[t[:, 1], t[:, 2]])), (M, M)), False)[1][w]; h = v['b'][:, 0] == 2; p = v['p'] * K
    face = L == np.bincount(L[h & (v['m'] == 0)]).argmax(); E = np.array(j['eyep'])[:2, :3].mean(0); best = None
    for l in np.unique(L[h]): # the nose: the piece in the middle that stands out furthest
        q = L == l; a, b = p[q].min(0), p[q].max(0)
        if l != L[face][0] and abs(a[0] + b[0]) < .2 and b[2] > E[2] + .25 and .2 < b[0] - a[0] < .6 and v['fur'][q].max() > 30000 and (best is None or b[2] > best[1]): best = (l, b[2])
    q = L == best[0]; g = v['fur'] / 32767; y = np.clip((-no[:, 1] - .15) / .6, 0, 1); cut = q & (g > .1); g[cut] = np.minimum(g[cut], .55 - .30 * y[cut])
    lip = face & h & (v['m'] == 0) & (p[:, 2] > .5) & (g > .25); I = np.where(lip)[0]; e = np.zeros(N); X = np.round(p[I, 0] / .03).astype(int)   # how far above the edge of the upper lip, column by column
    for x in np.unique(X): c = np.abs(p[I, 0] - x * .03) < .035; e[I[X == x]] = p[I[X == x], 1] - p[I[c], 1].min()
    k = np.clip((.075 - e[I]) / .050, 0, 1); k = k * k * (3 - 2 * k) * np.clip((.55 - np.abs(p[I, 0])) / .1, 0, 1); g[I] = np.minimum(g[I], 1 - .84 * k); print(n, 'nose clipped', cut.sum(), 'lip clipped', (k > .2).sum())
    low = ((v['b'] == 3) & (v['w'] > 90)).any(1) & (v['m'] == 0) & (p[:, 2] > .1) & (g < .45); k = np.clip((no[:, 1] - .05) / .40, 0, 1) * low; v['ao'] = np.round(np.where(k > 0, np.minimum(v['ao'], v['ao'] * (1 - .62 * k)), v['ao']))   # the top of the lower lip lies in the crease
    v['fur'] = np.round(g * 32767)
    j['v'] = z_(v.tobytes()); json.dump(j, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)
