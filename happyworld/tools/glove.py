"""Hands that read as sewn gloves. The pile on them was as long as on the face, and on something this small it filled the gaps between the fingers and blurred the outline. Here it is clipped short, more so between the fingers,
the small dents are smoothed out of the cloth, and it is darker where two fingers meet and little light gets in. The size and the shape stay as they are.
usage: python tools/glove.py game/3d [who ...]      once, after felted.py and before hulls.mjs"""
import sys, json, numpy as np
D_, WHO_ = sys.argv[1], sys.argv[2:] or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu', 'oks', 'dani']
from carve import F, z_, ss, nm, un, pieces
from scipy.spatial import cKDTree
import scipy.sparse as sp
CLIP, DEEP = .68, .72
def main(n):
    f = f'{D_}/{n}.json'; J = json.load(open(f)); assert not J.get('clipped'), 'done already'; J['clipped'] = 1; a = np.frombuffer(un(J['v']), F).copy(); ix = np.frombuffer(un(J['i']), '<u2' if J['verts'] < 65536 else '<u4').reshape(-1, 3).astype(int); P = a['p'] / 32767. * 4; N = nm(a['n'] / 127.); L = pieces(a['p'], ix); size = np.bincount(L); done = 0
    for l in np.flatnonzero(size == 2128):
        q = np.flatnonzero(L == l); X = P[q]; _, one, inv = np.unique(np.round(X, 5), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); Y = X[one].copy(); T = inv[np.searchsorted(q, ix[np.isin(ix[:, 0], q)])]; m = len(Y); e = np.r_[T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]; e = np.r_[e, e[:, ::-1]]; A = sp.csr_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (m, m)); A.data[:] = 1; A = sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
        Z = Y.copy()
        for _ in range(4): Z += .5 * (A @ Z - Z); Z -= .53 * (A @ Z - Z)      # dents go, the volume stays
        rim = np.bincount(np.unique(np.sort(e, 1), axis=0).ravel(), minlength=m) < 3; Z[rim] = Y[rim]
        fn = np.cross(Z[T[:, 1]] - Z[T[:, 0]], Z[T[:, 2]] - Z[T[:, 0]]); g = np.zeros_like(Z); [np.add.at(g, T[:, i], fn) for i in range(3)]; g = nm(g); g *= np.sign((g * N[q][one]).sum(1).mean())
        # how much of what a spot looks at is another finger
        cloud = cKDTree(Z); shut = np.zeros(m); near = cloud.query_ball_point(Z + g * .040, .095)
        for i, b in enumerate(near):
            b = np.array(b); d = Z[b] - Z[i]; h = d @ g[i]; r = np.linalg.norm(d, axis=1); k = (h > .35 * r) & (r > .012) & ((g[b] @ g[i]) < .3); shut[i] = k.sum()
        shut = np.clip(shut / 15, 0, 1)
        for _ in range(3): shut = .5 * shut + .5 * (A @ shut)
        a['p'][q] = np.round(Z[inv] / 4 * 32767); a['r'][q] += np.round((Z[inv] - X) / 4 * 32767).astype('<i2'); a['n'][q] = np.round(g[inv] * 127); a['fur'][q] = np.round(a['fur'][q] * CLIP * (1 - .5 * shut[inv])); a['ao'][q] = np.round(a['ao'][q] * (1 - DEEP * shut[inv])); done += 1; far = np.linalg.norm(Z - Y, axis=1); print(n, 'hand', done, 'moved', far.mean().round(4), far.max().round(4), 'shut', (shut > .4).mean().round(3))
    J['v'] = z_(a.tobytes()); json.dump(J, open(f, 'w'), separators=(',', ':'))
for n in WHO_: main(n)
