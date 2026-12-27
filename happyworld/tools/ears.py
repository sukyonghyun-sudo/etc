"""Ears that are sewn on, not let into a hole. The shade at the root of an ear was as wide as the ear itself and stopped dead where the head began. Here it stays in the seam, where cloth meets cloth, and runs out softly on both sides.
usage: python tools/ears.py game/3d [who ...]      once, after glove.py and before hulls.mjs"""
import sys, json, numpy as np
D_, WHO_ = sys.argv[1], sys.argv[2:] or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu', 'oks', 'dani']
sys.argv = ['x', 'x', 'none']
from carve import F, z_, ss, nm, un, pieces
from scipy.spatial import cKDTree, ConvexHull
import scipy.sparse as sp
PUFF, BLEND = .55, .7
def main(n):
    f = f'{D_}/{n}.json'; J = json.load(open(f)); assert not J.get('eared'), 'done already'; J['eared'] = 1; a = np.frombuffer(un(J['v']), F).copy(); ix = np.frombuffer(un(J['i']), '<u2' if J['verts'] < 65536 else '<u4').reshape(-1, 3).astype(int); P = a['p'] / 32767 * 4; L = pieces(P, ix)
    H = np.flatnonzero(L == np.argmax(np.bincount(L[(a['b'][:, 0] == 2) & (a['w'][:, 0] > 200)]))); T = cKDTree(P[H]); Hn = a['n'][H] / 127.; done = 0
    for l in np.unique(L[a['b'][:, 0] == 2]):
        q = np.flatnonzero(L == l); X = P[q]; c = X.mean(0)
        if not (200 < len(q) < 700 and abs(c[0]) > .55 and X[:, 2].max() < .6 and np.ptp(X[:, 1]) > .25): continue
        k = T.query(X, 4)[1]; up = ((X[:, None] - P[H][k]) * Hn[k]).sum(2).mean(1)     # how far off the head
        # the hollow in front is stuffed: one plump pad, as wadding between two bits of cloth
        _, one, inv = np.unique(np.round(X, 5), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); Y = X[one].copy(); U = up[one]; m = len(Y); t = inv[np.searchsorted(q, ix[np.isin(ix[:, 0], q)])]; e = np.unique(np.sort(np.r_[t[:, :2], t[:, 1:], t[:, ::2]], 1), axis=0); A = sp.coo_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (m, m)).tocsr(); A = sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
        h = ConvexHull(Y); D = h.equations[:, :3] @ Y.T + h.equations[:, 3:]; i = D.argmax(0); fill = h.equations[i, :3] * -D.max(0)[:, None]; mid, half = (Y.max(0) + Y.min(0)) / 2, np.ptp(Y, axis=0) / 2; rho = np.hypot(*((Y - mid) / half)[:, :2].T); front = ss(.1, .7, a['n'][q][one][:, 2] / 127.)
        Y += fill; Y[:, 2] += PUFF * half[2] * front * (1 - np.clip(rho, 0, 1) ** 2) ** .5 
        rim = np.bincount(e.ravel(), minlength=m) < 4; Z = Y.copy()
        for _ in range(5): Z += .5 * (A @ Z - Z); Z -= .53 * (A @ Z - Z)
        Z[rim] = Y[rim]; Y = Z; fn = np.cross(Y[t[:, 1]] - Y[t[:, 0]], Y[t[:, 2]] - Y[t[:, 0]]); g = np.zeros_like(Y); [np.add.at(g, t[:, j], fn) for j in range(3)]; g = nm(g); g *= np.sign((g * a['n'][q][one]).sum(1).mean())
        hn = nm(Hn[T.query(Y, 6)[1]].mean(1)); w = (1 - ss(-.01, .11, U))[:, None] * BLEND; g = nm(g * (1 - w) + hn * w)     # and the light runs on over the seam
        a['r'][q] += np.round((Y[inv] - X) / 4 * 32767).astype('<i2'); a['p'][q] = np.round(Y[inv] / 4 * 32767); a['n'][q] = np.round(g[inv] * 127); a['fur'][q] = np.round(a['fur'][q] * .8 * (.4 + .6 * ss(.0, .09, up)))
        o = a['ao'][q].astype(float); want = 62 + 100 * ss(-.02, .05, up) + 82 * ss(.03, .14, up); a['ao'][q] = np.round(np.where(want > o, o + (want - o) * .85, o)).clip(0, 255)
        d = cKDTree(X[up > -.03]).query(P[H])[0]; w = 1 - ss(.02, .13, d); a['ao'][H] = np.round(a['ao'][H] * (1 - .30 * w)); done += 1
    # a crease ran on from the corner of the mouth to the ear, with the pile worn off along it. Past the corner there is nothing for it to be: the cheek is one piece of cloth
    X = P[H]; at = np.full(len(P), -1); at[H] = np.arange(len(H)); t = at[ix[np.isin(ix[:, 0], H)]]; e = np.unique(np.sort(np.r_[t[:, :2], t[:, 1:], t[:, ::2]], 1), axis=0); m = len(H); A = sp.coo_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (m, m)).tocsr(); A = sp.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
    w = ss(.42, .55, np.abs(X[:, 0])) * (1 - ss(.38, .52, X[:, 2])) * ss(-.62, -.45, X[:, 1]) * (1 - ss(-.12, -.02, X[:, 1])) * (a['st'][H] == 0).reshape(m, -1).all(1) * (a['ao'][H] > 170); fu = a['fur'][H].astype(float); full = np.array([np.percentile(fu[b], 80) for b in cKDTree(X).query_ball_point(X, .14)]); a['fur'][H] = np.round(fu + np.maximum(full - fu, 0) * w)
    Y = X.copy(); g = Hn.copy()
    for _ in range(14): Y += .5 * w[:, None] * (A @ Y - Y); Y -= .52 * w[:, None] * (A @ Y - Y)
    for _ in range(6): g = nm(g + .6 * w[:, None] * (A @ g - g))
    a['r'][H] += np.round((Y - X) / 4 * 32767).astype('<i2'); a['p'][H] = np.round(Y / 4 * 32767); a['n'][H] = np.round(g * 127); print(n, 'cheek moved', np.abs(Y - X).max().round(4), 'pile', int((full - fu)[w > .5].max()))
    assert done == 2, (n, done); J['v'] = z_(a.tobytes()); json.dump(J, open(f, 'w'), separators=(',', ':')); print(n, 'ears', done)
for n in WHO_: main(n)
# yarn from one skein: a head of two colours of it looked like popcorn (Betty), and a few grey ends among the dark like moths had been at it (Dani). usage as above, done with the rest
def even(n, keep, top):
    f = f'{D_}/{n}.json'; J = json.load(open(f)); assert not J.get('even'), 'done already'; J['even'] = 1; c = np.frombuffer(un(J['hc']), 'u1').reshape(-1, 4).copy(); b = np.frombuffer(un(J['hb']), 'u1').reshape(-1, 2)[:, 1]; q = b < 4; C = c[q, :3].astype(float); m = np.median(C, 0); D = C - m; L = D.mean(1, keepdims=True); D = D * keep; L2 = L * keep; D -= np.maximum(L2 - top, 0) * .85; c[q, :3] = np.clip(np.round(m + D), 0, 255); J['hc'] = z_(c.tobytes()); json.dump(J, open(f, 'w'), separators=(',', ':')); print(n, 'yarn', C.mean(1).std().round(1), '->', c[q, :3].mean(1).std().round(1))
for n, k, t in (('oks', .55, 99), ('dani', .9, 7)):
    if n in WHO_: even(n, k, t)
