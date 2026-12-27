# drape.py <game> [name ...] : what is worn on top goes where the cloth under it goes, and lies on it. (once; then hulls, seen, shade, pack, weigh)
# A collar used to hang on the chest alone while the shoulder under it went up with the arm, and came through it; a scarf was laid through the lapels, not over them.
import sys, json; G, *NN = sys.argv[1:]; sys.path.insert(0, __file__.rsplit('/', 1)[0]); sys.argv = ['x', 'x', 'none']
from carve import z_, un, pieces
import numpy as np
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix, diags
import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
F = [('p', '<i2', 3), ('st', '<i2'), ('r', '<i2', 3), ('fur', '<i2'), ('n', 'i1', 3), ('m', 'u1'), ('c', 'u1', 3), ('ao', 'u1'), ('b', 'u1', 4), ('w', 'u1', 4)]
MID = np.array([0, 1.62, 0.])   # the middle of the chest: what is further from it is further out
# what lies under what, the outermost first
LAY = {'bang': 'body<cord2 polo1<cord2 polo0<cord2 polo2<cord2 polo2<polo1', 'nugu': 'body<denim2 ribs0<denim2 tee1<ribs0', 'dani': 'body<melton2 melton2<scarf0 body<scarf0 jumper1<scarf0 scarf1<scarf0 scarf2<scarf0 body<scarf1 scarf1<scarf2', 'chuk': 'body<plaid0 ribs0<plaid0 ribs1<plaid0', 'yeong': 'body<floral0 blouse0<floral0', 'nubi': 'body<denim1 stripes0<denim1 body<denim2 stripes0<denim2', 'oks': 'body<crepe1 body<crepe2 ribs2<crepe2 ribs3<crepe1 crepe4<crepe1 crepe4<crepe2', 'band': 'body<ribs0', 'button': 'body<leather0'}
LIFT = {('dani', 'melton2', 'scarf0')}   # here it is the upper one that gives way: a thick scarf is laid over the lapels
TIED = {'bang': 'polo1 cord2', 'nugu': 'denim2', 'dani': 'melton2 scarf2 scarf1 scarf0', 'chuk': 'plaid0', 'yeong': '', 'nubi': 'stripes0 denim1 denim2', 'oks': 'crepe1 crepe2 floss0 floss1', 'band': 'ribs0', 'button': 'leather0'}
FAR = {'dani': .15}
def names(J, a, ix):
    w = pieces(a['p'], ix); P = a['p'] / 32767 * 4; W = a['w'] / 255.; nb = np.zeros((len(a), 19)); M = [m['name'] for m in J['mats']]; g = np.full(len(a), -1); N = []; big = None
    for k in range(4): np.add.at(nb, (np.arange(len(a)), a['b'][:, k]), W[:, k])
    u, c = np.unique(w, return_counts=True)
    def add(q, s):
        if s not in N: N.append(s)
        g[q] = N.index(s)
    for q in u[np.argsort(-c)]:
        m = w == q; b = nb[m].mean(0); mat = M[np.bincount(a['m'][m]).argmax()]; k = m.sum()
        if b[[2, 3]].sum() > .5: add(m, 'mouth' if mat == 'mouth' else 'head') if mat in ('fleece', 'mouth') else add(m, 'face')
        elif b[[10, 11]].sum() > .5: add(m, 'ear')
        elif mat == 'fleece' and b[[6, 9]].sum() > .4: add(m, 'hand')
        elif mat == 'fleece' and .2 < b[12] and k < 1000: add(m, 'neck')
        elif k < 400: add(m, 'trim')
        elif big is None: big = q; add(m, 'body')
        else: add(m, f'{mat}{sum(s.startswith(mat) for s in N)}')
    return g, N, nb, w
def run(n):
    f = f'{G}/3d/{n}.json'; J = json.load(open(f)); assert not J.get('draped'), 'done already'; J['draped'] = 1
    a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); ix = np.frombuffer(un(J['i']), '<u2' if J['verts'] < 65536 else '<u4').reshape(-1, 3).astype(int); g, N, nb, w = names(J, a, ix); X = a['p'] / 32767 * 4; X0 = X.copy(); tg = g[ix[:, 0]]; L = LAY[n].split(); say = []
    weld = np.unique(a['p'], axis=0, return_inverse=True)[1].ravel(); nw = weld.max() + 1; e = weld[ix]; A = coo_matrix((np.ones(len(e) * 6), (np.r_[e[:, 0], e[:, 1], e[:, 2], e[:, 1], e[:, 2], e[:, 0]], np.r_[e[:, 1], e[:, 2], e[:, 0], e[:, 0], e[:, 1], e[:, 2]])), (nw, nw)).tocsr(); A.data[:] = 1; A = diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A; first = np.zeros(nw, int); first[weld] = np.arange(len(a))
    def tree(k): return BVHTree.FromPolygons([tuple(x) for x in X], ix[tg == N.index(k)].tolist(), epsilon=0.)
    far, gap = FAR.get(n, .10), .014
    # 1. from the outside in: a cloth that comes out through the one over it is tucked under
    if True:
        for lo, hi in (k.split('<') for k in L):
            if lo not in N or hi not in N: print('no', lo, hi); continue
            T = tree(hi); q = X[g == N.index(hi)]; lo_, hi_ = q.min(0) - .12, q.max(0) + .12
            if (n, lo, hi) in LIFT:
                T = tree(lo); m = g == N.index(hi); v = np.flatnonzero(m); v = v[np.unique(weld[v], return_index=True)[1]]; own = np.zeros(nw, bool); own[weld[m]] = True; tot = 0
                for turn in range(5):
                    need = np.zeros(nw)
                    for k in v:
                        u = X[k] - MID; u /= np.linalg.norm(u); h = T.ray_cast(Vector(X[k] + u * far), Vector(-u), far + gap)   # the outermost of the lower cloth on this line
                        if h[0] is not None and h[3] > .02: need[weld[k]] = far + gap - h[3]
                    if need.max() < .004: break
                    # all its windings go out together, or they would be pressed into one another
                    p_ = X[first]; o_ = np.flatnonzero(own); K = cKDTree(p_[o_]); nb_ = K.query_ball_point(p_[o_], .13); q_ = np.array([need[o_[i]].max() for i in nb_]); 
                    for _ in range(3): q_ = np.array([q_[i].mean() for i in nb_])
                    d = np.zeros(nw); d[o_] = q_
                    D = d[weld]; u = X - MID; u /= np.linalg.norm(u, axis=1)[:, None]; X[m] += (u * D[:, None])[m]; tot = max(tot, need.max())
                say.append(f'{lo}^{hi} {tot:.3f}')
                # and a thick scarf sinks into its place by its own weight, closer round the neck at the top; what sticks out then is tucked under
                m = np.flatnonzero(m); c = X[m][:, [0, 2]].mean(0); u = np.clip((X[m, 1] - 2.45) / .4, 0, 1); X[m, 1] -= .05 + .05 * u; X[np.ix_(m, [0, 2])] = c + (X[m][:, [0, 2]] - c) * (1 - .06 * u * u)[:, None]; T = tree(hi); q = X[m]; lo_, hi_ = q.min(0) - .12, q.max(0) + .12
            tot = 0
            for turn in range(3):
                need = np.zeros(nw); v = np.flatnonzero((g == N.index(lo)) & (X > lo_).all(1) & (X < hi_).all(1) & (X[:, 1] > 1.35)); v = v[np.unique(weld[v], return_index=True)[1]]
                for k in v:
                    u = X[k] - MID; l = np.linalg.norm(u); u /= l; h = T.ray_cast(Vector(X[k] - u * far), Vector(u), far + gap)
                    if h[0] is not None and h[3] > .3 * far: need[weld[k]] = far + gap - h[3]
                if need.max() < .002: break
                d = need.copy(); own = np.zeros(nw, bool); own[weld[g == N.index(lo)]] = True
                for _ in range(10): d = np.maximum(need, (A @ d) * .96 * own)
                tot = max(tot, need.max()); D = d[weld]; u = X - MID; u /= np.linalg.norm(u, axis=1)[:, None]; m = g == N.index(lo); X[m] -= (u * D[:, None])[m]
            if tot > .004: say.append(f'{lo}<{hi} {tot:.3f}')
    # 2. and what lies on top hangs on the same bones as what it lies on
    B = nb.copy(); body = np.flatnonzero(g == N.index('body')); 
    if 'floral0' in TIED[n] or n == 'nubi': body = body[(np.abs(X[body, 0]) < 1.0)]
    KT = cKDTree(X[body]); m = 0
    for k in TIED[n].split():
        m = np.flatnonzero(g == N.index(k)); d, i = KT.query(X[m], 12); wt = 1 / (d + .02) ** 2; wt /= wt.sum(1, keepdims=True); W = np.einsum('nk,nkb->nb', wt, B[body][i]); keep = B[m][:, 12:13] * (.35 if k == 'scarf0' else 0); W = W * (1 - keep); W[:, 12:13] += keep
        full = np.zeros((nw, 19)); full[weld[m]] = W; own = np.zeros(nw, bool); own[weld[m]] = True
        for _ in range(6): s = A @ full; full[own] = .5 * full[own] + .5 * s[own] / np.maximum(s[own].sum(1, keepdims=True), 1e-6)
        B[m] = full[weld[m]] / full[weld[m]].sum(1, keepdims=True); say.append(f'{k} arm {B[m][:, [4, 5, 7, 8, 13, 14, 15, 16]].sum(1).max():.2f}')
    # buttons, stitches, pearls and pins stay whole: each goes with the cloth it is sewn to
    if 'trim' in N:
        hold = np.flatnonzero(~np.isin(g, [N.index(k) for k in N if k in ('trim', 'head', 'mouth', 'face', 'ear', 'hand', 'neck')])); K2 = cKDTree(X0[hold]); tied = np.zeros(len(a), bool); tied[np.isin(g, [N.index(k) for k in TIED[n].split()])] = True
        for q in np.unique(w[g == N.index('trim')]):
            m = np.flatnonzero(w == q); d, i = K2.query(X0[m], 1)
            if d.min() > .12 or nb[m].mean(0)[1] < .4: continue
            i = hold[i[d < d.min() + .02]]; X[m] += (X[i] - X0[i]).mean(0)
            if tied[i].mean() > .5: B[m] = B[i].mean(0)
    if n == 'button':   # the one tooth he has left stands in the lip, not beside it
        m = a['m'] == [k['name'] for k in J['mats']].index('ivory'); X[m] += np.array([.128, -.705, .955]) - X[m].mean(0)
    o = np.argsort(-B, 1)[:, :4]; W = np.take_along_axis(B, o, 1); W /= W.sum(1, keepdims=True); w8 = np.round(W * 255).astype(int); w8[:, 0] += 255 - w8.sum(1); ch = np.abs(B - nb).sum(1) > .004; a['b'][ch] = o[ch]; a['w'][ch] = w8[ch]; a['p'] = np.round(X * 32767 / 4).astype('<i2')
    J['v'] = z_(a.tobytes()); json.dump(J, open(f, 'w')); print(n, 'moved', int((np.abs(X - X0).sum(1) > .002).sum()), 'tied', int(ch.sum()), '|', ' ; '.join(say), flush=True)
if __name__ == '__main__':
    for n in NN: run(n)
