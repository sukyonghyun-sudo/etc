"""The landlady's sleeves. Where the wool is gathered above the ribs some of it was folded three times over within a stitch, and as dark as the bottom of a pocket: it looked like a hole. Such folds are eased out and take
the shade of the wool round them. And her handkerchief, which from the front was a crooked strip of paper on her wrist, stays up her sleeve.
usage: python tools/cuff.py game/3d      once, after pick.py and before seen.mjs"""
import sys, json, numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.spatial import cKDTree
D_ = sys.argv[1]
sys.argv = ['x', 'x', 'none']
from carve import z_, un, pieces
F = [('p', '<i2', 3), ('st', '<i2'), ('r', '<i2', 3), ('fur', '<i2'), ('n', 'i1', 3), ('m', 'u1'), ('c', 'u1', 3), ('ao', 'u1'), ('b', 'u1', 4), ('w', 'u1', 4)]
nm = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
f = f'{D_}/oks.json'; J = json.load(open(f)); assert not J.get('cuffed'), 'done already'; J['cuffed'] = 1; a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); ix = np.frombuffer(un(J['i']), '<u2' if J['verts'] < 65536 else '<u4').reshape(-1, 3); P = a['p'] / 32767 * 4; L = pieces(P, ix); name = np.array([m['name'] for m in J['mats']])[a['m']]
q = np.flatnonzero((name == 'cardi') & (np.isin(a['b'][:, 0], [5, 8])) & (a['w'][:, 0] > 200) & (np.abs(P[:, 0]) > 1.0)); T = ix[np.isin(ix, q).all(1)]; at = np.full(len(P), -1); at[q] = np.arange(len(q)); T = at[T]
u, same = np.unique(a['p'][q], axis=0, return_inverse=True); same = same.ravel(); T = same[T]; k = len(u); X = u / 32767 * 4; cnt = np.bincount(same, minlength=k)      # points that lie on a seam are one point
ao = np.bincount(same, a['ao'][q], k) / cnt; N = nm(np.stack([np.bincount(same, a['n'][q][:, c], k) for c in range(3)], 1))
g = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); wide = cKDTree(X); near = [np.array(v) for v in wide.query_ball_point(X, .07)]; M = nm(np.stack([N[v].mean(0) for v in near])); turned = (nm(g) * M[T].mean(1)).sum(1) < .15; bad = np.zeros(k); np.maximum.at(bad, T.ravel(), np.repeat(turned, 3).astype(float))
E_ = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); W = coo_matrix((np.ones(len(E_) * 2), (np.r_[E_[:, 0], E_[:, 1]], np.r_[E_[:, 1], E_[:, 0]])), (k, k)).tocsr(); W.data[:] = 1; W = diags(1 / np.maximum(np.asarray(W.sum(1)).ravel(), 1)) @ W
edge = np.zeros(k, bool); e = np.sort(E_, 1); ue, ce = np.unique(e, axis=0, return_counts=True); edge[ue[ce == 1].ravel()] = True; soft = bad.copy()
for _ in range(3): soft = np.maximum(soft, W @ soft)
soft = np.clip(soft, 0, 1) * ~edge; Y = X.copy()
for _ in range(14): Y += (W @ Y - Y) * .6 * soft[:, None]
mean = np.array([np.percentile(ao[v], 65) for v in near]); ao2 = np.maximum(ao, mean * .80); g = np.cross(Y[T[:, 1]] - Y[T[:, 0]], Y[T[:, 2]] - Y[T[:, 0]]); G = np.zeros((k, 3)); [np.add.at(G, T[:, c], g) for c in range(3)]; G = nm(G); G *= np.sign((G * M).sum(1))[:, None]; N2 = nm(N * (1 - soft)[:, None] + G * soft[:, None])
print('folds', int(turned.sum()), 'of', len(T), 'left', int(((nm(g) * M[T].mean(1)).sum(1) < .15).sum()), 'moved most', np.linalg.norm(Y - X, axis=1).max().round(3), 'shade up', (ao2 - ao).max().round())
a['p'][q] = np.round(Y[same] / 4 * 32767); a['ao'][q] = np.round(ao2[same]); a['n'][q] = np.round(N2[same] * 127)
own = [l for l in np.unique(L[(P[:, 0] > 1.1) & np.isin(name, ['crepe', 'floss'])]) if P[L == l][:, 0].min() > 1.1]; h = np.isin(L, own); a['p'][h] = np.round(P[(name == 'fleece') & (P[:, 0] > 1.05)].mean(0) / 4 * 32767); print('handkerchief', int(h.sum()))      # all of it in one point inside the hand: nothing to draw
J['v'] = z_(a.tobytes()); json.dump(J, open(f, 'w'), separators=(',', ':'))
