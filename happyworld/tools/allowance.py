"""The seam of the armhole, looked at closely: the cut edge of the sleeve goes in under the body and stays there, the edge of the body lies on the sleeve all the way round,
and the stripes of a striped body go on right up to it.
python tools/allowance.py <names..|all> [folder]   run it after seen.mjs (and armhole.py), before layers.py. Once for each puppet.
What used to be seen: scraps of the sleeve's colour on the shoulder, as if the cloth were torn there, and a strap of it beside a breast pocket."""
import json, os, sys, numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
_a = sys.argv; sys.argv = ['x', 'x', 'none']
from drape import F, un, BVHTree, Vector
from pack import tight
sys.argv = _a
ss = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
def rim(t, weld):
    e = np.sort(weld[np.r_[t[:, :2], t[:, 1:], t[:, [2, 0]]]], 1); u, c = np.unique(e, axis=0, return_counts=True); return np.unique(u[c == 1])
def run(f, n):
    d = json.load(open(f)); a = np.frombuffer(un(d['v']), np.dtype(F)).copy(); ix = np.frombuffer(un(d['i']), '<u4' if len(a) > 65535 else '<u2').reshape(-1, 3).astype(int); M = [x['name'] for x in d['mats']]; m = a['m'] & 15
    r = d['lay']['run']; A = np.repeat(np.arange(len(r)) % 2 == 1, r); A = np.r_[A, np.zeros(len(a) - len(A), bool)]; main = np.bincount(m[A]).argmax(); say = []
    weld = np.unique(a['p'], axis=0, return_inverse=True)[1].ravel(); nw = weld.max() + 1; first = np.zeros(nw, int); first[weld] = np.arange(len(a)); q = a['p'][first] * (4 / 32767); q0 = q.copy()
    sl, bo = A[ix].all(1), (~A[ix]).all(1) & np.isin(m[ix[:, 0]], [main] + ([M.index('ribs')] if n in ('chuk', 'oks') else [])); tS, tB = weld[ix[sl]], weld[ix[bo]]; tS = tS[(np.abs(q[tS[:, 0], 0]) < 1.05)]; tB = tB[(np.abs(q[tB[:, 0], 0]) > .3) & (np.abs(q[tB[:, 0], 0]) < .95)]   # the turned end of a sleeve is of the same cloth, but not the body
    eS = rim(ix[sl], weld); eS = eS[(np.abs(q[eS, 0]) < .95) & (q[eS, 1] > 1.35)]; eB = rim(ix[bo], weld); eB = eB[np.abs(q[eB, 0]) < .95]; eB = eB[cKDTree(q[np.unique(tS)]).query(q[eB])[0] < .06]
    def near(t, seeds, far): e = np.r_[t[:, :2], t[:, 1:], t[:, [2, 0]]]; L = np.linalg.norm(q0[e[:, 0]] - q0[e[:, 1]], axis=1) + 1e-6; return dijkstra(coo_matrix((L, (e[:, 0], e[:, 1])), (nw, nw)).tocsr(), directed=False, indices=seeds, min_only=True, limit=far)
    gS, gB = near(tS, eS, .2), near(tB, eB, .12); vS, vB = np.flatnonzero(gS < .11), np.flatnonzero(gB < .045)
    e = np.r_[tS, tB]; e = np.r_[e[:, :2], e[:, 1:], e[:, [2, 0]]]; N = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (nw, nw)).tocsr(); N.data[:] = 1; N = diags(1 / np.maximum(np.asarray(N.sum(1)).ravel(), 1)) @ N
    def hit(T, x, far): h = T.find_nearest(Vector(x), far); return None if h[0] is None else (np.array(h[0]), np.array(h[1]))
    tree = lambda t: BVHTree.FromPolygons([tuple(x) for x in q], t.tolist(), epsilon=0.)
    def showing():   # how much of the sleeve lies on top of the body beyond its edge
        T = tree(tB); K = cKDTree(q[eB]); k = np.flatnonzero((gS[tS] < .11).all(1)); P = q[tS[k]]; ar = np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1) / 2; out = 0
        for w in ((.6, .2, .2), (.2, .6, .2), (.2, .2, .6)):
            for x, s in zip(np.array(w) @ P, ar):
                h = hit(T, x, .05)
                if h and K.query(h[0])[0] > .010 and (x - h[0]) @ h[1] > -.001: out += s / 3
        return out
    was = showing(); sewn = bool(d.get('setin'))   # armhole.py has laid both cloths where they belong
    for turn in range(0 if sewn else 5):
        K = cKDTree(q[eB]); T = tree(tB); D = np.zeros((nw, 3))
        for k in vS:   # the allowance goes down under the body, the further in the deeper
            h = hit(T, q[k], .09)
            if not h: continue
            inn = K.query(h[0])[0]
            if inn < .006: continue
            want = -min(.016, .003 + .40 * inn) * (1 - ss((gS[k] - .07) / .04)); s = (q[k] - h[0]) @ h[1]
            if s > want and s < .07: D[k] = h[1] * (want - s)
        L = lambda x: np.linalg.norm(x, axis=1); sm = D.copy(); own = np.zeros(nw, bool); own[vS] = True
        for _ in range(4): x = N @ sm; x[~own] = 0; sm = np.where((L(x) > L(D))[:, None], x * .92, D)   # a soft slope down, not a step
        q += sm; T = tree(tS); D = np.zeros((nw, 3))
        for k in vB:   # and the edge of the body lies on the sleeve
            h = hit(T, q[k], .05)
            if not h: continue
            s = (q[k] - h[0]) @ h[1]; lim = .0055 * (1 - ss(gB[k] / .045) * .5)
            if s < lim: D[k] = h[1] * min(lim - s, .012)
        sm = D.copy(); own = np.zeros(nw, bool); own[np.unique(tB)] = True
        for _ in range(3): x = N @ sm; x[~own] = 0; sm = np.where((L(x) > L(D))[:, None], x * .9, D)
        q += sm
    # the thread holds it down: the edge of the body lies right on the sleeve, it does not stand off it
    gB3 = near(tB, eB, .12); kB = np.flatnonzero(gB3 < .075); nB = np.zeros((nw, 3)); c_ = np.cross(q[tB[:, 1]] - q[tB[:, 0]], q[tB[:, 2]] - q[tB[:, 0]]); [np.add.at(nB, tB[:, j], c_) for j in range(3)]
    for turn in range(0 if sewn else 4):
        T = tree(tS); K = cKDTree(q[eB]); D = np.zeros((len(eB), 3))
        for i, k in enumerate(eB):
            h = hit(T, q[k], .05)
            if h: u = h[1] * (1 if h[1] @ nB[k] > 0 else -1); D[i] = u * np.clip(.0034 - (q[k] - h[0]) @ u, -.02, .02)
        w = K.sparse_distance_matrix(K, .03).toarray(); w = np.exp(-(w / .010) ** 2) * (w > 0) + np.eye(len(eB)); D = w @ D / w.sum(1, keepdims=True); dd, ii = K.query(q[kB], 3); w = 1 / (dd + 1e-4); w /= w.sum(1, keepdims=True); q[kB] += (D[ii] * w[..., None]).sum(1) * (1 - ss(gB3[kB] / .075))[:, None]; T = tree(tB); K = cKDTree(q[eB]); D = np.zeros((nw, 3))
        for k in vS:   # what lies under it gives way
            h = hit(T, q[k], .04)
            if h and K.query(h[0])[0] > .004 and -.0035 < (s := (q[k] - h[0]) @ h[1]) < .03: D[k] = h[1] * (-.0035 - s)
        sm = D.copy(); own = np.zeros(nw, bool); own[vS] = True
        for _ in range(3): x = N @ sm; x[~own] = 0; sm = np.where((L(x) > L(D))[:, None], x * .9, D)
        q += sm
    now = showing(); say.append(f'{M[main]}: {len(eS)} + {len(eB)} points round the seam; of the sleeve {was:.4f} lay on top of the body, now {now:.4f}')
    # what is sewn to it goes with it
    mv = np.linalg.norm(q - q0, axis=1) > .002; cloth = np.zeros(nw, bool); cloth[np.unique(np.r_[tS.ravel(), tB.ravel()])] = True; small = np.array([not x.get('uv') for x in d['mats']])[m]; w_ = np.unique(weld[small]); w_ = w_[~cloth[w_]]; else_ = np.unique(weld[~small & (m != main) & ~A]); else_ = else_[~cloth[else_]]; w_ = w_[cKDTree(q0[cloth]).query(q0[w_])[0] < cKDTree(q0[else_]).query(q0[w_])[0]]   # the binding of a waistcoat is not sewn to the blouse under it
    kt = cKDTree(q0[cloth]); ci = np.flatnonzero(cloth); dd, ii = kt.query(q0[w_]); b = dd < .03; q[w_[b]] += (q - q0)[ci[ii[b]]]
    # where two cloths are sewn together they hang on the same bones: they used to come apart there when the arm went up
    W = np.zeros((nw, 32)); [np.add.at(W, (weld[np.arange(len(a))], a['b'][:, k]), a['w'][:, k].astype(float)) for k in range(4)]; W /= W.sum(1, keepdims=True); W0 = W.copy(); TS, TB = tree(tS), tree(tB); hung = np.zeros(nw, bool)
    def on(T, t, X, x):   # the bones of a cloth at the place nearest to x
        h = T.find_nearest(Vector(x), .2)
        if h[0] is None: return None
        i = t[h[2]]; A_, B_, C_ = q[i]; u, v, y = B_ - A_, C_ - A_, np.array(h[0]) - A_; uu, uv, vv, yu, yv = u @ u, u @ v, v @ v, y @ u, y @ v; z = uu * vv - uv * uv + 1e-15; b = np.clip([1 - (vv * yu - uv * yv + uu * yv - uv * yu) / z, (vv * yu - uv * yv) / z, (uu * yv - uv * yu) / z], 0, 1); return (b / b.sum()) @ X[i]
    J_ = np.array([(W[k] + w) / 2 if (w := on(TS, tS, W, q[k])) is not None else W[k] for k in eB]); K = cKDTree(q[eB]); g_ = np.exp(-(K.sparse_distance_matrix(K, .05).toarray() / .018) ** 2) * (K.sparse_distance_matrix(K, .05).toarray() > 0) + np.eye(len(eB)); J_ = g_ @ J_ / g_.sum(1, keepdims=True)
    gB2 = near(tB, eB, .12); k = np.flatnonzero(gB2 < .10); dd, ii = K.query(q[k], 3); w = 1 / (dd + 1e-4); w /= w.sum(1, keepdims=True); to = (J_[ii] * w[..., None]).sum(1); lam = (1 - ss(gB2[k] / .10))[:, None]; W[k] = W[k] * (1 - lam) + to * lam; hung[k] = True; WB = W.copy()
    only = np.unique(tS); only = only[~np.isin(only, np.unique(tB))]; dd, ii = K.query(q[only], 3); c = dd[:, 0] < .10; only, dd, ii = only[c], dd[c], ii[c]; w = 1 / (dd + 1e-4); w /= w.sum(1, keepdims=True); to = (J_[ii] * w[..., None]).sum(1); lam = 1 - ss(dd[:, 0] / .10)
    for j, k in enumerate(only):   # the part that lies under the body goes with the body, the rest of the sleeve comes free of it little by little
        h = hit(TB, q[k], .035); inn = h is not None and K.query(h[0])[0] > .004 and (q[k] - h[0]) @ h[1] < .004; W[k] = on(TB, tB, WB, q[k]) if inn else W[k] * (1 - lam[j]) + to[j] * lam[j]
    hung[only] = True; kt = cKDTree(q[hung]); ci = np.flatnonzero(hung); dd, ii = kt.query(q[w_]); c = dd < .02; W[w_[c]] = W[ci[ii[c]]]; hung[w_[c]] = True
    o = np.argsort(-W, 1)[:, :4]; v = np.take_along_axis(W, o, 1); v /= v.sum(1, keepdims=True); v = np.round(v * 255).astype(int); v[:, 0] += 255 - v.sum(1); o = np.where(v > 0, o, 0); c = hung[weld]; a['b'][c] = o[weld[c]]; a['w'][c] = v[weld[c]]; say.append(f'bones shared along {len(eB)} points, by up to {np.abs(W - W0).sum(1).max() / 2:.2f}')
    a['p'] = np.clip(np.round(q * 32767 / 4), -32767, 32767)[weld]; say.append(f'moved {int(mv.sum())} by up to {np.linalg.norm(q - q0, axis=1).max():.3f}')
    d['v'] = tight(a.tobytes(), 'v', 32); json.dump(d, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print(n, '|', ' ; '.join(say), flush=True)
def lip(f, n, upper, lower, pick=None, deep=.004, far=.03):   # the edge of a cloth that lies on another is turned in: it has a thickness, and it reaches down to what it is sewn to. It was a sheet of nothing, and from the side one looked in under it
    from stud import Puppet, unit, tree, V
    s = Puppet(f); D = s.D; P = D['p']; up, lo = upper(s), lower(s); tU, tL = s.T[up], s.T[lo]; weld = np.unique(np.round(P * 32767 / 4).astype(int), axis=0, return_inverse=True)[1].ravel(); e = np.concatenate([tU[:, [0, 1, 2]], tU[:, [1, 2, 0]], tU[:, [2, 0, 1]]]); k = np.sort(weld[e[:, :2]], 1); _, i, c = np.unique(k, axis=0, return_inverse=True, return_counts=True); e = e[(c[i.ravel()] == 1) & (k[:, 0] != k[:, 1])]; T = tree(P, tL); v = np.unique(e[:, :2]); got = {}
    for j in v:
        if pick is not None and not pick(P[j]): continue
        h = T.find_nearest(V(P[j]), far)
        if h[0] is not None and h[3] > .0015: x, m = np.array(h[0]), np.array(h[1]); got[j] = (x, m if m @ D['n'][j] > 0 else -m)
    e = e[[a in got and b in got for a, b, _ in e]]
    if not len(e): return 'no edge'
    out = np.zeros((weld.max() + 1, 3)); t = unit(P[e[:, 1]] - P[e[:, 0]]); w = np.cross(t, (D['n'][e[:, 0]] + D['n'][e[:, 1]]) / 2); w *= np.sign(((P[e[:, 0]] + P[e[:, 1]]) / 2 - P[e[:, 2]])[:, None, :] @ w[:, :, None])[:, 0]; L = np.linalg.norm(P[e[:, 1]] - P[e[:, 0]], axis=1)[:, None]; np.add.at(out, weld[e[:, 0]], w * L); np.add.at(out, weld[e[:, 1]], w * L); out = unit(out + 1e-12)
    v = np.unique(e[:, :2]); at = np.full(len(P), -1); at[v] = np.arange(len(v)); m = len(v); o = out[weld[v]]; nn = D['n'][v].copy(); low = np.array([got[j][0] - got[j][1] * deep for j in v]); N = {q: np.concatenate([x[v], x[v]]) for q, x in D.items()}; N['p'] = np.r_[P[v] + o * .0006, low]; N['n'] = np.r_[unit(nn * .55 + o * .8), unit(nn * .05 + o)]; N['ao'] = np.r_[N['ao'][:m] * .92, N['ao'][m:] * .42]; N['r'][m:, :2] += .008 * 32767 / 4; N['fur'][:] = 0; n0 = s.add(N); D['n'][v] = unit(nn + o * .45)
    a, b = at[e[:, 0]] + n0, at[e[:, 1]] + n0; q = np.r_[np.c_[a, b, a + m], np.c_[b, b + m, a + m]]; X = s.D['p']; fc = np.cross(X[q[:, 1]] - X[q[:, 0]], X[q[:, 2]] - X[q[:, 0]]); q = np.where(((fc * s.D['n'][q[:, 0]]).sum(1) < 0)[:, None], q[:, ::-1], q); s.T = np.r_[s.T, q]; was = s.J.get('stud'); s.save()
    if not was: s.J.pop('stud'); json.dump(s.J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)
    return f'{len(e)} edges turned in'
def armholes(f, n):
    def parts(s):
        A = s.D['run']; main = np.bincount(s.D['m'][A]).argmax(); ok = [main] + ([s.names.index('ribs')] if n in ('chuk', 'oks') else []); x = np.abs(s.D['p'][s.T[:, 0], 0]); return A[s.T].all(1) & (x < 1.05), (~A[s.T]).all(1) & np.isin(s.D['m'][s.T[:, 0]], ok) & (x > .3) & (x < .95)
    print(n, '|', lip(f, n, lambda s: parts(s)[1], lambda s: parts(s)[0], lambda x: .33 < abs(x[0]) < .93))
if __name__ == '__main__':
    N_ = ['band', 'nubi', 'bang', 'nugu', 'dani', 'chuk', 'oks', 'yeong'] if sys.argv[1] == 'all' else sys.argv[1].split(','); G = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '..', 'game', '3d')
    for n in N_: run(f'{G}/{n}.json', n); armholes(f'{G}/{n}.json', n)
