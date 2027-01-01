"""python tools/layers.py <names..|all> [folder] : what is worn on top lies on top, looked at once more when every garment has its last shape.
A shirt collar over a knitted band, a waistcoat over a blouse: later work on the sleeves and the collars had moved one of them through the other, and where two cloths cut through each other the edge looks torn.
Both give way: the upper one is lifted a little, all its layers together, the lower one goes in under it for the rest, and the hollow runs out softly beyond the edge, as a heavy collar presses into knitting.
Run it before stud.py (which needs the cloth where it will stay); then far.mjs, shade.mjs, pack.py."""
import json, os, sys, numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); _a = sys.argv; sys.argv = ['x', 'x', 'none']
from drape import F, un, BVHTree, Vector, names, MID
from pack import tight
sys.argv = _a
#       lower, upper, how much of the way the upper one goes, how far the two may be out of place
PAIRS = {'chuk': [('ribs0', 'plaid0', .45, .10), ('ribs1', 'plaid0', .45, .10), ('body', 'plaid0', 0, .10), ('cardi0', 'plaid0', 0, .10), ('cardi1', 'plaid0', 0, .10)], 'bang': [('body', 'cord2', .5, .10)], 'yeong': [('blouse0', 'floral0', .25, .12), ('blouse1', 'floral0', .25, .12)], 'oks': [('ribs2', 'crepe2', .3, .10), ('ribs3', 'crepe1', .3, .10)]}
GAP = .013
RULED = {'chuk': ['plaid0']}   # a collar is made of rows and columns (tools/collar.py); some of its corners had been pulled in through the knitting
def straighten(a, X, v, tol=.016):
    q = np.round(a['r'][v] / 32767 * 4, 3); cx = np.unique(q[:, 0]); n = 0
    for y in np.unique(q[:, 1]):
        k = v[q[:, 1] == y]; k = k[np.argsort(a['r'][k, 0])]; x = a['r'][k, 0].astype(float)
        if len(k) < 9: continue
        pad = np.pad(X[k], ((3, 3), (0, 0)), mode='edge'); m = np.median(np.stack([pad[i:i + len(k)] for i in range(7)]), 0); t = np.linalg.norm(X[k] - m, axis=1); bad = t > tol
        bad &= np.r_[False, np.ones(len(k) - 2, bool), False]
        for _ in range(3):   # those beside a bad one are looked at again, between good ones only
            good = np.flatnonzero(~bad); Y = np.stack([np.interp(x, x[good], X[k[good], j]) for j in range(3)], 1); new = bad | (np.linalg.norm(X[k] - Y, axis=1) > tol)
            for i in good[1:-1]:
                lo, hi = good[good < i][-1], good[good > i][0]; w = (x[i] - x[lo]) / max(x[hi] - x[lo], 1); d = np.linalg.norm(X[k[i]] - X[k[lo]] * (1 - w) - X[k[hi]] * w); new[i] |= d > tol * 1.2 and (bad[max(i - 1, 0)] or bad[min(i + 1, len(k) - 1)])
            if (new == bad).all(): break
            bad = new
        good = np.flatnonzero(~bad); X[k[bad]] = np.stack([np.interp(x[bad], x[good], X[k[good], j]) for j in range(3)], 1); n += bad.sum()
    return n
def run(f, n):
    J = json.load(open(f)); a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); ix = np.frombuffer(un(J['i']), '<u4' if len(a) > 65535 else '<u2').reshape(-1, 3).astype(int); g, N, nb, w = names(J, a, ix); X = a['p'] * (4 / 32767); X0 = X.copy(); tg = g[ix[:, 0]]; say = []
    weld = np.unique(a['p'], axis=0, return_inverse=True)[1].ravel(); nw = weld.max() + 1; first = np.zeros(nw, int); first[weld] = np.arange(len(a)); e = weld[ix]; e = np.r_[e[:, :2], e[:, 1:], e[:, [2, 0]]]; e = e[e[:, 0] != e[:, 1]]; A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (nw, nw)).tocsr(); A.data[:] = 1; A = diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
    tree = lambda k: BVHTree.FromPolygons([tuple(x) for x in X], ix[tg == N.index(k)].tolist(), epsilon=0.); way = lambda p: (lambda u: u / np.linalg.norm(u, axis=-1, keepdims=True))(p - MID)
    def needs(lo, hi, far):   # how far each corner of the lower cloth would have to go in, to lie under the upper one
        T = tree(hi); q = X[g == N.index(hi)]; lo_, hi_ = q.min(0) - .12, q.max(0) + .12; v = np.flatnonzero((g == N.index(lo)) & (X > lo_).all(1) & (X < hi_).all(1) & (X[:, 1] > 1.2)); v = v[np.unique(weld[v], return_index=True)[1]]; need = np.zeros(nw); U = way(X[v])
        for k, u in zip(v, U):
            h = T.ray_cast(Vector(X[k] - u * far), Vector(u), far + GAP)
            if h[0] is not None and h[3] > .2 * far and abs(Vector(u) @ h[1]) > .25: need[weld[k]] = far + GAP - h[3]
        return need
    for k in RULED.get(n, []):
        v = np.flatnonzero(g == N.index(k)); c = straighten(a, X, v); say.append(f'{k}: {int(c)} corners put back into their row')
    for lo, hi, lift, far in PAIRS.get(n, []):
        if lo not in N or hi not in N: print(n, 'no', lo, hi); continue
        was = needs(lo, hi, far)
        if was.max() <= GAP + .001: continue
        if lift:   # the upper one, all its layers together
            own = np.unique(weld[g == N.index(hi)]); P = X[first[own]]; bad = np.flatnonzero(was > GAP * .5); K = cKDTree(X[first[bad]]); d = np.zeros(len(own)); near = K.query_ball_point(P, .09)
            for i, b in enumerate(near):
                if b: d[i] = was[bad[b]].max()
            nb_ = cKDTree(P).query_ball_point(P, .10)
            for _ in range(3): d = np.array([d[i].mean() for i in nb_])
            D = np.zeros(nw); D[own] = d * lift; m = g == N.index(hi); X[m] += (way(X) * D[weld][:, None])[m]
        tot = 0
        for turn in range(5):
            need = needs(lo, hi, far)
            if need.max() < .002: break
            own = np.zeros(nw, bool); own[weld[g == N.index(lo)]] = True; d = need.copy()
            for _ in range(14): d = np.maximum(need, (A @ d) * .95 * own)
            tot = max(tot, need.max()); m = g == N.index(lo); X[m] -= (way(X) * d[weld][:, None])[m]
        now = needs(lo, hi, far); say.append(f'{lo} under {hi}: {int((was > GAP + .001).sum())} came through by up to {max(was.max() - GAP, 0):.3f}, now {int((now > GAP + .001).sum())}')
    # what is sewn on goes with what it is sewn to, and the light falls on the new shape
    mv = np.linalg.norm(X - X0, axis=1); cloth = np.isin(g, [i for i, k in enumerate(N) if k != 'trim']); tr = np.flatnonzero((g == N.index('trim')) if 'trim' in N else np.zeros(len(g), bool)); ci = np.flatnonzero(cloth & (mv > .0015))
    if len(ci) and len(tr):
        K = cKDTree(X0[cloth]); cw = np.flatnonzero(cloth); pc = w[tr]
        for p in np.unique(pc):
            k = tr[pc == p]; dd, ii = K.query(X0[k].mean(0), 3)
            if dd[0] < .035: X[k] += (X - X0)[cw[ii]].mean(0)
    def normals(Y): t = weld[ix]; c = np.cross(Y[ix[:, 1]] - Y[ix[:, 0]], Y[ix[:, 2]] - Y[ix[:, 0]]); o = np.zeros((nw, 3)); [np.add.at(o, t[:, k], c) for k in range(3)]; return o / np.maximum(np.linalg.norm(o, axis=1, keepdims=True), 1e-12)
    d = normals(X) - normals(X0); k = (np.linalg.norm(d, axis=1) > .01); nn = a['n'] / 127. + d[weld]; nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9); ch = k[weld]; a['n'][ch] = np.clip(np.round(nn[ch] * 127), -127, 127); a['p'] = np.clip(np.round(X * 32767 / 4), -32767, 32767)
    J['v'] = tight(a.tobytes(), 'v', 32); json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print(n, '|', ' ; '.join(say) or 'nothing to do', '| moved by up to %.3f' % np.linalg.norm(X - X0, axis=1).max(), flush=True)
if __name__ == '__main__':
    Q = list(PAIRS) if sys.argv[1] == 'all' else sys.argv[1].split(','); G_ = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '..', 'game', '3d')
    for n in Q: run(f'{G_}/{n}.json', n)
