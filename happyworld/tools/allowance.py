"""The seam of the armhole, looked at closely: the cut edge of the sleeve goes in under the body and stays there, the edge of the body lies on the sleeve all the way round,
and the stripes of a striped body go on right up to it.
python tools/allowance.py <names..|all> [folder]   run it after seen.mjs (and armhole.py), before layers.py. Once for each puppet.
What used to be seen: scraps of the sleeve's colour on the shoulder, as if the cloth were torn there, and a strap of it beside a breast pocket."""
import json, os, sys, numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.sparse.csgraph import connected_components, dijkstra
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
_a = sys.argv; sys.argv = ['x', 'x', 'none']
from drape import F, un, BVHTree, Vector
from pack import tight
from armhole import four, line
sys.argv = _a
ss = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
def rim(t, weld):
    e = np.sort(weld[np.r_[t[:, :2], t[:, 1:], t[:, [2, 0]]]], 1); u, c = np.unique(e, axis=0, return_counts=True); return np.unique(u[c == 1])
def evenly(q, W, tS, tB, eB, ix, weld, wide=.14, soft=.12):
    """how much of the cloth goes with the arm and how much stays with the chest, at the armhole and on both sides of it. That went up and down from one corner to the next, and with the arm in the air the cloth was drawn into teeth there. Now it changes little by little, along the seam as well as across it; what lies on the cloth goes with it"""
    n = len(q); W1 = W.copy()
    for sd in (-1, 1):
        r = eB[(q[eB, 0] * sd > .35) & (q[eB, 1] > 1.3)]; C, L = line(q[r]); f = np.arange(len(C) * 10) / 10; dense = np.stack([np.interp(f, np.arange(len(C) + 1), np.r_[C[:, j], C[0, j]]) for j in range(3)], 1); K = cKDTree(dense); U, S, A, D = [], [], [], []
        for t, way in ((tB, -1), (tS, 1)):
            t = t[(q[t][:, :, 0] * sd > .1).all(1)]; v = np.unique(t); e = np.r_[t[:, :2], t[:, 1:], t[:, [2, 0]]]; l = np.linalg.norm(q[e[:, 0]] - q[e[:, 1]], axis=1) + 1e-6; side = np.full(n, float(way)); seed = r; T = BVHTree.FromPolygons([tuple(x) for x in q], t.tolist(), epsilon=0.)
            if way < 0: TB = T; b_ = np.sort(e, 1); b_, m_ = np.unique(b_, axis=0, return_counts=True); b_ = b_[(m_ == 1) & np.isin(b_, r).all(1)]; RIM = cKDTree(np.concatenate([q[b_[:, 0]] * (1 - f) + q[b_[:, 1]] * f for f in np.linspace(0, 1, 9)])); c_ = q[t]; m_ = np.cross(c_[:, 1] - c_[:, 0], c_[:, 2] - c_[:, 0]); c_ = c_.mean(1); k = np.abs(c_[:, 1] - 1.7) < .2; out = np.sign((m_[k] * (c_[k] * [1, 0, 1])).sum()) or 1.   # which side of the body's cloth is the outer one
            else:   # where the edge of the body lies on the sleeve, there the seam is: a knot of its own at each such place
                f_ = [(i, h) for i, h in ((i, T.find_nearest(Vector(q[i]), .05)) for i in r) if h[0] is not None]; seed = n + np.arange(len(f_)); i_ = np.array([t[h[2]] for _, h in f_]); x_ = np.array([h[0] for _, h in f_]); e = np.r_[e, np.c_[np.repeat(seed, 3), i_.ravel()]]; l = np.r_[l, np.linalg.norm(q[i_] - x_[:, None], axis=2).ravel() + 1e-6]
            far, _, src = dijkstra(coo_matrix((l, (e[:, 0], e[:, 1])), (n + len(r),) * 2).tocsr(), directed=False, indices=seed, min_only=True, limit=.46, return_predecessors=True); v = v[np.isfinite(far[v])]; from_ = q[src[v]] if way < 0 else q[np.array([i for i, _ in f_])[src[v] - n]]
            if way > 0:   # the turned edge of the sleeve lies under the body and goes with it
                for i in v[far[v] < .12]: h = TB.find_nearest(Vector(q[i]), .04); side[i] = -1. if h[0] is not None and RIM.query(np.array(h[0]))[0] > .003 and (q[i] - np.array(h[0])) @ np.array(h[1]) * out < .004 else 1.
                g = np.zeros(n, bool); g[v] = far[v] > .013; k = g[t[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 3, 2)].all(2).ravel(); e_ = t[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2)[k]; c = connected_components(coo_matrix((np.ones(len(e_)), (e_[:, 0], e_[:, 1])), (n, n)), False)[1]; z = np.zeros(n); np.add.at(z, c[v[g[v]]], side[v[g[v]]]); i = v[g[v]]; side[i] = np.where(z[c[i]] < 0, -1., 1.)   # a piece of it is under the body as a whole or not at all
            a = np.zeros(n); g = np.linalg.norm(np.cross(q[t[:, 1]] - q[t[:, 0]], q[t[:, 2]] - q[t[:, 0]]), axis=1) / 6; [np.add.at(a, t[:, j], g) for j in range(3)]; near_, j_ = RIM.query(q[v]); w = ss((far[v] - .04) / .08); U.append(K.query(np.where((w < .5)[:, None], RIM.data[j_], from_))[1] / len(dense) * L); S.append((np.minimum(near_, far[v]) * (1 - w) + far[v] * w) * side[v]); A.append(np.where(side[v] == way, a[v], 0)); D.append(v)
        u, s, a, v = (np.concatenate(x) for x in (U, S, A, D)); NU = 100; gs = np.linspace(-.28, .28, 29); gu = np.arange(NU) / NU * L; ku = np.exp(-.5 * (((u[None] - gu[:, None] + L / 2) % L - L / 2) / .13) ** 2); ks = np.exp(-.5 * ((s[None] - gs[:, None]) / .055) ** 2) * a; G = np.stack([(lambda k: k @ W[v] / k.sum(1, keepdims=True))(ku * x) for x in ks], 1)
        x, y = u / L * NU, np.clip((s + .28) / .02, 0, 27.999); i, j = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = (x - i)[:, None], (y - j)[:, None]; to = (G[i % NU, j] * (1 - fx) + G[(i + 1) % NU, j] * fx) * (1 - fy) + (G[i % NU, j + 1] * (1 - fx) + G[(i + 1) % NU, j + 1] * fx) * fy; lam = 1 - ss((np.abs(s) - wide) / soft); best = np.full(n, 9.); np.minimum.at(best, v, np.abs(s)); k = np.abs(s) <= best[v] + 1e-9; W1[v[k]] = W[v[k]] * (1 - lam[k, None]) + to[k] * lam[k, None]; W1[v[k], 1] += W1[v[k], 0] * lam[k]; W1[v[k], 0] *= 1 - lam[k]   # the waist and the chest turn as one here: no need to hang on both
    # what lies on it: another garment goes with the body's cloth under it, a button or a stitch as one piece with whatever it is sewn to
    def at(T, t, X, x):
        i = t[T.find_nearest(Vector(x))[2]]; h = np.array(T.find_nearest(Vector(x))[0]); A_, B_, C_ = q[i]; g, k, y = B_ - A_, C_ - A_, h - A_; gg, gk, kk, yg, yk = g @ g, g @ k, k @ k, y @ g, y @ k; z = gg * kk - gk * gk + 1e-15; c = np.clip([1 - (kk * yg - gk * yk + gg * yk - gk * yg) / z, (kk * yg - gk * yk) / z, (gg * yk - gk * yg) / z], 0, 1); return (c / c.sum()) @ X[i], np.linalg.norm(h - x)
    dW = W1 - W; cloth = np.unique(np.r_[tS.ravel(), tB.ravel()]); rest = np.ones(n, bool); rest[cloth] = False; rest = np.flatnonzero(rest); t = weld[ix]; e = np.r_[t[:, :2], t[:, 1:]]; whole = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), False)[1]; c = whole[rest]; m = np.bincount(c); mid = np.stack([np.bincount(c, q[rest, j]) for j in range(3)], 1) / np.maximum(m, 1)[:, None]; size = np.zeros(len(m)); np.maximum.at(size, c, np.linalg.norm(q[rest] - mid[c], axis=1)); ch = np.abs(dW).sum(1) > 1e-5; K = cKDTree(q[ch]); near_ = (np.abs(q[rest, 0]) < 1.05) & (K.query(q[rest])[0] < .11)
    T = BVHTree.FromPolygons([tuple(x) for x in q], tB.tolist(), epsilon=0.)
    arm = np.array([4, 5, 13, 14, 7, 8, 15, 16]); k = np.flatnonzero(near_ & (size[c] >= .07)); got = [at(T, tB, np.c_[dW, W[:, arm].sum(1)], q[i]) for i in rest[k]]; own, its = np.zeros(len(m)), np.zeros(len(m)); np.add.at(own, c[k], W[rest[k]][:, arm].sum(1)); np.add.at(its, c[k], np.array([w[-1] for w, _ in got]))
    for j, (w, d) in zip(k, got):
        if own[c[j]] > .3 * its[c[j]]: W1[rest[j]] = np.maximum(W[rest[j]] + w[:-1] * (1 - ss((d - .05) / .04)), 0)   # a waistcoat hangs on the chest alone: the blouse slides under it
    big = np.zeros(n, bool); big[rest[size[c] >= .07]] = True; big[cloth] = True; t = t[big[t].all(1)]; t = t[K.query(q[t].mean(1))[0] < .3]; T = BVHTree.FromPolygons([tuple(x) for x in q], t.tolist(), epsilon=0.); W1 /= np.maximum(W1.sum(1, keepdims=True), 1e-12); moved = (np.abs(W1 - W).sum(1) > 1e-5).astype(float)
    for j in np.unique(c[near_ & (size[c] < .07)]):
        w, d = at(T, t, np.c_[W1, moved], mid[j])
        if w[-1] > 0 and d < .05: W1[rest[c == j]] = w[:-1]
    W[:] = W1 / W1.sum(1, keepdims=True)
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
    if sewn: evenly(q, W, tS, tB, eB, ix, weld)
    else:
        J_ = np.array([(W[k] + w) / 2 if (w := on(TS, tS, W, q[k])) is not None else W[k] for k in eB]); K = cKDTree(q[eB]); g_ = np.exp(-(K.sparse_distance_matrix(K, .05).toarray() / .018) ** 2) * (K.sparse_distance_matrix(K, .05).toarray() > 0) + np.eye(len(eB)); J_ = g_ @ J_ / g_.sum(1, keepdims=True)
        gB2 = near(tB, eB, .12); k = np.flatnonzero(gB2 < .10); dd, ii = K.query(q[k], 3); w = 1 / (dd + 1e-4); w /= w.sum(1, keepdims=True); to = (J_[ii] * w[..., None]).sum(1); lam = (1 - ss(gB2[k] / .10))[:, None]; W[k] = W[k] * (1 - lam) + to * lam; hung[k] = True; WB = W.copy()
        only = np.unique(tS); only = only[~np.isin(only, np.unique(tB))]; dd, ii = K.query(q[only], 3); c = dd[:, 0] < .10; only, dd, ii = only[c], dd[c], ii[c]; w = 1 / (dd + 1e-4); w /= w.sum(1, keepdims=True); to = (J_[ii] * w[..., None]).sum(1); lam = 1 - ss(dd[:, 0] / .10)
        for j, k in enumerate(only):   # the part that lies under the body goes with the body, the rest of the sleeve comes free of it little by little
            h = hit(TB, q[k], .035); inn = h is not None and K.query(h[0])[0] > .004 and (q[k] - h[0]) @ h[1] < .004; W[k] = on(TB, tB, WB, q[k]) if inn else W[k] * (1 - lam[j]) + to[j] * lam[j]
        hung[only] = True; kt = cKDTree(q[hung]); ci = np.flatnonzero(hung); dd, ii = kt.query(q[w_]); c = dd < .02; W[w_[c]] = W[ci[ii[c]]]; hung[w_[c]] = True
    o, v = four(W); v = np.round(v * 255).astype(int); v[:, 0] += 255 - v.sum(1); o = np.where(v > 0, o, 0); c = (np.abs(W - W0).sum(1) > 1e-4)[weld]; a['b'][c] = o[weld[c]]; a['w'][c] = v[weld[c]]; say.append(f'bones shared along {len(eB)} points, by up to {np.abs(W - W0).sum(1).max() / 2:.2f}')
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
