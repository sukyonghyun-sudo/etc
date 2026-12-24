"""How much light finds its way through a head of wool. Shared by wig.py and heads.py."""
import numpy as np
V = lambda *a: np.array(a, dtype=np.float64)
class Sky:
    """How much light finds its way through the wool: the wig is poured into small boxes, and the light walks through them."""
    h = .02; lo = V(-1.7, -1.45, -1.6); n = (170, 160, 160)
    def __init__(s, H, P, wide):
        from scipy.ndimage import map_coordinates, gaussian_filter; s.m = map_coordinates; d = np.linalg.norm(np.diff(P, axis=1), axis=2); k = 3; a, b = P[:, :-1], P[:, 1:]; u = (np.arange(k) + .5) / k; q = (a[:, :, None] * (1 - u[None, None, :, None]) + b[:, :, None] * u[None, None, :, None]).reshape(-1, 3); w = np.repeat((d * wide[:, None] / k).ravel(), k); i = np.floor((q - s.lo) / s.h).astype(int); ok = ((i >= 0) & (i < s.n)).all(1); f = np.ravel_multi_index(i[ok].T, s.n); s.g = gaussian_filter(np.bincount(f, w[ok], int(np.prod(s.n))).reshape(s.n) / s.h ** 3, .6).astype('f4')
        c = [np.arange(0, m, 2) for m in s.n]; X = np.stack(np.meshgrid(*c, indexing='ij'), -1).reshape(-1, 3) * s.h + s.lo + s.h / 2; s.k = H.shell(X).reshape([len(x) for x in c]).astype('f4')
    def walk(s, at, d, far=.9, step=.03, start=.034, skull=True):   # what is left of a ray of light when it gets here
        t = np.arange(start, far, step); q = (at[:, None] + d * t[None, :, None] - s.lo) / s.h - .5; c = q.reshape(-1, 3).T; a = s.m(s.g, c, order=1, mode='constant').reshape(len(at), -1).sum(1) * step * .85; o = np.exp(-a)
        if skull: o = o * (s.m(s.k, c / 2, order=1, mode='nearest').reshape(len(at), -1) > -.012).all(1)
        return o
    def sky(s, at, n, dirs, soft=.25, **k): W = np.zeros(len(at)); A = np.zeros(len(at)); [(A.__iadd__(w * s.walk(at, d, **k)), W.__iadd__(w)) for d in dirs for w in [np.maximum(n @ d + soft, 0) * (1 + .5 * d[1])]]; return A / np.maximum(W, 1e-6)
