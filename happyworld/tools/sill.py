# sill.py <game> [name ...] : how high the clothes stand round the neck, and the underside of the head that comes down on them (any time after drape.py; may be run again)
import sys, json; G, *NN = sys.argv[1:]; sys.path.insert(0, __file__.rsplit('/', 1)[0]); sys.argv = ['x', 'x', 'none']
from drape import names, F, un
import numpy as np
from scipy.ndimage import maximum_filter
Q, STEP = 24, .07   # cells each way, and the size of one; the middle of the grid is the middle of the neck
for n in NN:
    f = f'{G}/3d/{n}.json'; J = json.load(open(f)); a = np.frombuffer(un(J['v']), np.dtype(F)); ix = np.frombuffer(un(J['i']), '<u2' if J['verts'] < 65536 else '<u4').reshape(-1, 3).astype(int); g, N, nb, w = names(J, a, ix); X = a['p'] / 32767 * 4
    flesh = [N.index(k) for k in N if k in ('head', 'mouth', 'face', 'ear', 'neck', 'hand')]; c = ~np.isin(g, flesh) & (X[:, 1] > (1.6 if n == 'button' else 2.0)) & (nb[:, [1, 13, 15]].sum(1) > .6) & (np.abs(X[:, 0]) < .84) & (np.abs(X[:, 2]) < .84)
    if n == 'button': c = np.isin(g, [N.index('leather0')]) | (c & (X[:, 1] < 2.5))   # the neck is one with the head there; the collar is what the jaw meets
    T = ix[c[ix].all(1)]; r = np.random.default_rng(2); u = r.random((6, len(T), 2)); u = np.where(u.sum(-1, keepdims=True) > 1, 1 - u, u); P = np.r_[X[c], (X[T[:, 0]] + (X[T[:, 1]] - X[T[:, 0]]) * u[..., :1] + (X[T[:, 2]] - X[T[:, 0]]) * u[..., 1:]).reshape(-1, 3)]
    i = np.round(P[:, 0] / STEP + Q / 2 - .5).astype(int); j = np.round(P[:, 2] / STEP + Q / 2 - .5).astype(int); k = (i >= 0) & (j >= 0) & (i < Q) & (j < Q); H = np.zeros((Q, Q)); np.maximum.at(H, (i[k], j[k]), P[k, 1])
    m = np.isin(g, [N.index(k) for k in ('head',)]) & (X[:, 1] < -.28); 

    V = np.flatnonzero(m); p = X[V]; hull = [int(np.argmin(p[:, 1]))]; d = np.linalg.norm(p - p[hull[0]], axis=1)
    while len(hull) < 120: k = int(d.argmax()); hull.append(k); d = np.minimum(d, np.linalg.norm(p - p[k], axis=1))
    J['sill'] = [Q, STEP, [int(round(v * 1000)) for v in H.ravel()]]; J['chin'] = [round(float(v), 3) for k in hull for v in (*p[k], nb[V[k], 3])]; json.dump(J, open(f, 'w')); print(n, 'top', H.max().round(2), 'cells', int((H > 0).sum()), 'chin', p[:, 1].min().round(2), 'gap', d.max().round(3))
