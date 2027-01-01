"""python tools/corner.py <names..|all> [folder] : where the front of a jacket meets its collar. The collar ended in the air there: the corner of the front had been eaten away under it, and the shirt showed through the notch.
The edge of the front is turned in now, as a tailor does it: a narrow strip of the same cloth, folded over the edge, comes out of the front little by little, runs straight up and goes in under the foot of the collar.
And the two layers of the collar, which gaped at the front end, are sewn together. Dani's front has had such a strip for long (placket.py); the end of it no longer makes a step.
Once for each, before pockets.py and stud.py."""
import os, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from stud import Puppet, tree, under, unit, ss, V
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d as g1
# the cloth; how far from the middle the edge stands; where the strip starts, where it is full, where the foot of the collar is, where it ends
WHO = {'nugu': ('denim', .1732, 2.150, 2.190, 2.298, 2.314), 'bang': ('cord', .1795, 2.160, 2.200, 2.306, 2.322)}
def side(s, sd, cl, edge, y0, y1, y2, y3):
    D = s.D; P = D['p']; m = s.names.index(cl); t = s.T[D['m'][s.T[:, 0]] == m]; c = P[t].mean(1); t = t[(c[:, 0] * sd > .10) & (c[:, 0] * sd < .32) & (c[:, 1] > y0 - .06) & (c[:, 1] < y3 + .05) & (c[:, 2] > .2)]; fall = top(s, t, sd, y2); t = t[~np.isin(t, fall).any(1)]; TC = tree(P, t); vs = np.unique(t)
    Y = np.r_[np.linspace(y0, y2, 15), np.linspace(y2, y3, 4)[1:]]; XX = np.array([.0305, .0215, .0125, .0055, .0012, 0., .0012, .0030])   # across: from the front, round the edge, to the back of it
    def z_(x, y):
        h = TC.ray_cast(V((sd * x, y, .8)), V((0, 0, -1)), .7); return h[0][2] if h[0] is not None else np.nan
    pane = lambda y: np.nanmin([next((x for x in np.arange(edge - .006, edge + .05, .0008) if np.isfinite(z_(x, y)) and z_(x + .004, y) - z_(x, y) < .02), np.nan), edge + .03])
    was = np.array([pane(y) for y in Y]); face = np.array([[z_(max(edge + x, w + .0035), y) for x in XX[:3]] for y, w in zip(Y, was)])
    for k in range(3): g = np.isfinite(face[:, k]); face[:, k] = g1(np.interp(Y, Y[g], face[g, k]), 1.1, mode='nearest')
    up = ss(y0, y1, Y); tuck = ss(y2 - .012, y2 + .004, Y); e = edge + .0030 * (1 - up) * 1. + .0035 * tuck; lift = -.0040 * (1 - up) + .0026 * up - .0042 * tuck
    lo = was - .0006; e = np.where(up < .98, np.maximum(e, np.minimum(lo + .0022 * (1 - up), edge + .008)), e); e = g1(e, 1.0, mode='nearest')
    X = np.zeros((len(Y), 8, 3)); X[..., 0] = e[:, None] + XX; X[..., 1] = Y[:, None]; f = face[:, 1]   # the front face near the edge, then down its thickness, then back inside
    X[:, 0, 2] = face[:, 0] - .0055; X[:, 1, 2] = face[:, 1] + lift * .8; X[:, 2, 2] = face[:, 2] + lift; X[:, 3, 2] = face[:, 2] + lift - .0016; X[:, 4, 2] = face[:, 2] + lift - .0060; X[:, 5, 2] = face[:, 2] + lift - .0110; X[:, 6, 2] = face[:, 2] + lift - .0165; X[:, 7, 2] = face[:, 2] + lift - .0300
    X[..., 0] *= sd; dy, dx = np.gradient(X, axis=0), np.gradient(X, axis=1); N = unit(np.cross(dx, dy)); N *= np.sign((N * np.array([-sd * .4, 0, 1.]))[:, 2:3].sum((1, 2), keepdims=True)) if True else 1; n = X.shape[0] * X.shape[1]; Xf = X.reshape(-1, 3)
    # the pattern goes on from the front, as if the strip were unfolded
    k = vs[(D['n'][vs, 2] > .5) & (np.abs(P[vs, 0]) < .27) & (P[vs, 1] < y2)]; A = np.c_[P[k], np.ones(len(k))]; B = np.linalg.lstsq(A, D['r'][k, :2], rcond=None)[0]; flat = np.cumsum(np.r_[0, np.linalg.norm(np.diff(X[len(Y) // 2], axis=0), axis=1)]); base = np.c_[X[:, 1], np.ones(len(Y))] @ B; dr = B[0] * sd + 0.; r2 = base[:, None] - (flat - flat[1])[None, :, None] * dr
    K = cKDTree(P[k]); i = k[K.query(Xf)[1]]; new = {j: D[j][i].copy() for j in D}; new['p'] = Xf; new['n'] = N.reshape(-1, 3); new['r'][:, :2] = r2.reshape(-1, 2); new['r'][:, 2] = 0; new['fur'][:] = 0; new['ao'] = np.median(D['ao'][k]) * np.tile([.95, 1., 1., .96, .86, .74, .62, .45], len(Y)) * (1 - .45 * np.repeat(ss(y2 - .018, y2 + .002, Y), 8)); worn = np.median(D['c'][k], 0); new['c'][:] = worn; new['c'][:, 0] = np.clip(worn[0] - np.tile([0, 4, 14, 30, 34, 22, 8, 0], len(Y)), 0, 255); new['m'][:] = m
    v = (np.arange(len(Y) - 1)[:, None] * 8 + np.arange(7)).ravel(); q = np.c_[v, v + 1, v + 9, v + 8]; tr = np.r_[q[:, :3], q[:, [0, 2, 3]]]; g = (np.cross(Xf[tr[:, 1]] - Xf[tr[:, 0]], Xf[tr[:, 2]] - Xf[tr[:, 0]]) * new['n'][tr].sum(1)).sum(1) < 0; tr[g] = tr[g][:, ::-1]
    # what is left of the eaten corner lies under it
    a = np.abs(P[:, 0]); bad = np.zeros(len(P), bool); bad[vs] = True; bad &= (P[:, 0] * sd > 0) & (P[:, 1] > y1) & (P[:, 1] < y3 + .01) & (a < edge + .019); E = np.interp(P[:, 1], Y, e); Z = np.array([np.interp(y, Y, X[:, 3, 2]) for y in P[bad, 1]]); moved = int(bad.sum()); P[bad, 0] = sd * np.maximum(a[bad], E[bad] + .0050); P[bad, 2] = np.minimum(P[bad, 2], Z - .0050)
    o = s.add(new); s.T = np.r_[s.T, tr + o]; return f'the front came to {1000 * (was - edge).max():.0f} thousandths short of the edge, {moved} corners under the strip'
def close(s, cl):
    """the two layers of the collar along its front end, from the point to the fold and down to its foot: one seam"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    D = s.D; P = D['p']; m = s.names.index(cl); a = s.T[D['m'][s.T[:, 0]] == m]; weld = np.unique(np.round(P * 32767 / 4).astype(int), axis=0, return_inverse=True)[1].ravel(); t = weld[a]; rep_ = np.zeros(weld.max() + 1, int); rep_[weld] = np.arange(len(P)); e = np.r_[t[:, :2], t[:, 1:]]; g = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (weld.max() + 1,) * 2), False)[1]; Q = P[rep_]; col = [k for k in np.unique(g[t[:, 0]]) if (z := Q[t[g[t[:, 0]] == k].ravel(), 1]).min() > 1.95 and z.max() > 2.4]; n_ = 0
    for k in col:
        b = t[g[t[:, 0]] == k]; e = np.sort(np.r_[b[:, :2], b[:, 1:], b[:, [2, 0]]], 1); u, c = np.unique(e, axis=0, return_counts=True); u = u[c == 1]; u = u[(Q[u][:, :, 2] > .29).all(1) & (np.abs(Q[u][:, :, 0]) < .36).all(1)]; adj = {}
        for i, j in u: adj.setdefault(i, []).append(j); adj.setdefault(j, []).append(i)
        for sd in (-1, 1):
            left = {x for x in adj if Q[x, 0] * sd > 0}; R = []
            while left:
                st = next((x for x in left if sum(y in left for y in adj[x]) == 1), next(iter(left))); w = [st]; left.discard(st)
                while (nx := [x for x in adj[w[-1]] if x in left]): w.append(nx[0]); left.discard(nx[0])
                R.append(w)
            R = sorted(R, key=len)[-2:]
            if len(R) < 2: continue
            A, B = ([x for x in (w if Q[w[0], 1] < Q[w[-1], 1] else w[::-1])] for w in R); A, B = ((w if np.abs(Q[w[0], 0]) > np.abs(Q[w[-1], 0]) else w[::-1]) for w in (A, B)); i = j = 0; tr = []
            while i < len(A) - 1 or j < len(B) - 1:
                da = np.linalg.norm(Q[A[i + 1]] - Q[B[j]]) if i < len(A) - 1 else 9; db = np.linalg.norm(Q[A[i]] - Q[B[j + 1]]) if j < len(B) - 1 else 9
                if min(da, db) > .024: break
                if da < db: tr.append((A[i], A[i + 1], B[j])); i += 1
                else: tr.append((A[i], B[j + 1], B[j])); j += 1
            if not tr: continue
            tr = np.array(tr); v, q = np.unique(tr.ravel(), return_inverse=True); q = q.reshape(-1, 3); src = rep_[v]; new = {x: D[x][src].copy() for x in D}; mid = Q[np.r_[A, B]].mean(0) + np.array([0, .02, -.03]); X = new['p']; out = unit(np.array([-sd * .8, -.25, .55])); new['n'] = unit(new['n'] * .35 + out); new['ao'] = new['ao'] * .9; g_ = np.cross(X[q[:, 1]] - X[q[:, 0]], X[q[:, 2]] - X[q[:, 0]]) @ out < 0; q[g_] = q[g_][:, ::-1]; o = s.add(new); s.T = np.r_[s.T, q + o]; P = D['p']; n_ += len(q)
    return f'collar closed with {n_} triangles'
def sink(s, cl):   # the strip that is there already: its lower end goes down into the cloth, it does not stop short; the upper one goes in under the foot of the collar
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    P = s.D['p']; weld = np.unique(np.round(P * 32767 / 4).astype(int), axis=0, return_inverse=True)[1].ravel(); a = s.T[s.D['m'][s.T[:, 0]] == s.names.index(cl)]; e = weld[np.r_[a[:, :2], a[:, 1:]]]; g = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (weld.max() + 1,) * 2), False)[1][weld]; n_ = 0
    for k in np.unique(g[a[:, 0]]):
        v = np.unique(a[g[a[:, 0]] == k]); X = P[v]; sd = np.sign(X[:, 0].mean())
        if 40 < len(v) < 260 and np.ptp(X[:, 0]) < .06 and np.ptp(X[:, 1]) > .12 and X[:, 1].max() > 2.3 and X[:, 2].min() > .2: w = 1 - ss(0, .058, X[:, 1] - X[:, 1].min()); u = ss(.034, .010, X[:, 1].max() - X[:, 1]); P[v, 0] += sd * (.0042 * w + .0085 * u); P[v, 2] -= .0085 * w + .0070 * u; n_ += 1
    return f'{n_} strips sunk in at both ends'
def top(s, t, sd, y2):   # the corners of the collar: the piece that reaches over the neck
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    P = s.D['p']; weld = np.unique(np.round(P * 32767 / 4).astype(int), axis=0, return_inverse=True)[1].ravel(); m = s.D['m'][t[0, 0]]; a = s.T[s.D['m'][s.T[:, 0]] == m]; e = weld[np.r_[a[:, :2], a[:, 1:]]]; g = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (weld.max() + 1,) * 2), False)[1][weld]; vs = np.unique(t); hi = [(P[a[g[a[:, 0]] == k].ravel(), 1].max(), P[a[g[a[:, 0]] == k].ravel(), 1].min(), k) for k in np.unique(g[vs])]; col = {k for h, l, k in hi if l > 1.95 and h > 2.4}; return vs[np.isin(g[vs], list(col))]
if __name__ == '__main__':
    G = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game', '3d')
    for n in (['nugu', 'bang', 'dani'] if sys.argv[1] == 'all' else sys.argv[1].split(',')):
        s = Puppet(f'{G}/{n}.json'); assert not s.J.get('corner'), n + ': done already'; out = [side(s, sd, *WHO[n]) for sd in (-1, 1)] + [close(s, WHO[n][0])] if n in WHO else [sink(s, 'melton'), close(s, 'melton')]; s.J['corner'] = 1; s.save(); s.J.pop('stud', None); import json; json.dump(s.J, open(s.f, 'w'), separators=(',', ':'), ensure_ascii=False); print(n, '|', ' | '.join(out))
