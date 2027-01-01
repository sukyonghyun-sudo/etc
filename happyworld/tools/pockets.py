"""python tools/pockets.py <names..|all> [folder] : the pockets, their flaps and the patches sewn on a jacket, made again in the shape the jacket has now.
They had been cut for an earlier jacket: the cloth of Danny's came up through his pockets in strips, the flaps of Sam and Josh were dented and one was torn.
Each keeps its outline, its place and the threads it is sewn with. It is laid on the cloth under it, bridging the hollows; its edge is turned in, so it is round and a little thicker there;
the seam draws it down and puckers it slightly; between the seams it stands off the cloth. A flap is sewn along its top only, and hangs free below, with a shadow under it.
It goes where the cloth under it goes, and has the dye of that cloth, rubbed paler along the folds.
Run it after layers.py and before stud.py (buttons sit on the new flaps); then far.mjs, shade.mjs, pack.py."""
import os, sys, numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter, maximum_filter, grey_closing, map_coordinates
from scipy.spatial import ConvexHull, Delaunay, cKDTree
from skimage.measure import find_contours
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); _a = sys.argv; sys.argv = ['x', 'x', 'none']
from stud import Puppet, unit, tree, V, ss
sys.argv = _a
#        about where it is, what it is; a pocket before the flap that lies on it
SEWN = {'nugu': [((-.44, 1.60, .41), 'pocket'), ((-.46, 1.77, .39), 'flap'), ((.44, 1.60, .41), 'pocket'), ((.45, 1.77, .40), 'flap')],
        'bang': [((-.44, 1.60, .43), 'pocket'), ((-.45, 1.77, .42), 'flap'), ((.44, 1.62, .42), 'pocket'), ((.45, 1.77, .42), 'flap')],
        'dani': [((-.51, 1.16, .34), 'pocket'), ((.53, 1.16, .37), 'pocket'), ((.40, 1.73, .43), 'scrap')]}
#         how far in from the edge, and how high over the cloth there
EDGE = {'pocket': ([0, .0035, .009, .015, .0215, .029, .042, .30], [.0035, .0110, .0158, .0162, .0112, .0150, .0178, .0200]), 'scrap': ([0, .003, .009, .016, .0215, .030, .30], [.0025, .0078, .0098, .0098, .0062, .0100, .0118])}
EDGE['flap'] = EDGE['pocket']; RINGS = {'pocket': (0, .0045, .012, .0215, .031), 'flap': (0, .0045, .012, .0215, .031), 'scrap': (0, .004, .012, .0215, .031)}; CELL = .0025; STEP = {'pocket': .016, 'flap': .015, 'scrap': .014}; FILL = .024
def outline(xy, kind, rng):   # its own edge, with round corners: how far inside it every place of a fine grid is
    lo = xy.min(0) - .05; n = np.ceil((np.ptp(xy, 0) + .10) / CELL).astype(int) + 1; gx, gy = np.meshgrid(lo[0] + np.arange(n[0]) * CELL, lo[1] + np.arange(n[1]) * CELL); h = ConvexHull(xy); E = h.equations; d = np.max(gx[..., None] * E[:, 0] + gy[..., None] * E[:, 1] + E[:, 2], 2)
    r = {'pocket': .020, 'flap': .016, 'scrap': .008}[kind]; core = d <= -r; d = r - distance_transform_edt(~core) * CELL; ins = distance_transform_edt(core) * CELL + r; D = np.where(core, ins, d)
    w = gaussian_filter(rng.standard_normal(D.shape), 9); D += w / w.std() * (.0016 if kind != 'scrap' else .0030); return lo, D
def ring(lo, D, at, step, rng=None):
    c = max(find_contours(D, at), key=len)[:, ::-1] * CELL + lo; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; n = max(int(round(L[-1] / step)), 8); u = np.arange(n) / n * L[-1]; return np.c_[np.interp(u, L, c[:, 0]), np.interp(u, L, c[:, 1])], u, L[-1]
def made(s, o, kind, rng):
    D = s.D; P = D['p']; cl = [x['name'] for x in s.J['mats'] if x.get('uv')]; parts = [q for q in s.parts(cl) if 40 < len(q) < 700]; q = min(parts, key=lambda q: np.linalg.norm(P[q].mean(0) - o)); assert np.linalg.norm(P[q].mean(0) - o) < .05, (o, kind)
    uv = np.array([bool(x.get('uv')) for x in s.J['mats']]); mine = np.zeros(len(P), bool); mine[q] = True; off = mine | D.get('run', np.zeros(len(P), bool)) | ~uv[D['m']]; 
    for k in parts:   # what will be laid on it later is not under it
        if kind == 'pocket' and k is not q and np.linalg.norm(P[k].mean(0) - P[q].mean(0)) < .25: off[k] = True
    tri = s.T[~off[s.T].any(1)]; TC = tree(P, tri); c = P[q].mean(0); ns = [TC.find_nearest(V(x), .12) for x in P[q][::3]]; f = unit(np.array([c[0], .12, c[2]])); ns = np.array([np.array(h[1]) * np.sign(np.array(h[1]) @ f) for h in ns if h[0] is not None]); n = unit(np.median(ns, 0)); r = unit(np.cross([0, 1., 0], n)); u = np.cross(n, r); loc = lambda X: np.c_[(X - c) @ r, (X - c) @ u, (X - c) @ n]
    xy = loc(P[q])[:, :2]; lo, E = outline(xy, kind, rng); H, W = E.shape; gx, gy = lo[0] + np.arange(W) * CELL, lo[1] + np.arange(H) * CELL; bed = np.full((H, W), np.nan)
    for j in range(0, H, 2):
        for i in range(0, W, 2):
            if E[j, i] < -.030: continue
            h = TC.ray_cast(V(c + r * gx[i] + u * gy[j] + n * .16), V(-n), .30)
            if h[0] is not None: bed[j, i] = .16 - h[3]
    ok = np.isfinite(bed); near = cKDTree(np.argwhere(ok)); jj, ii = np.mgrid[:H, :W]; dd, k = near.query(np.c_[jj.ravel(), ii.ravel()], 4); w = 1 / (dd + .3) ** 2; bed = ((bed[ok][k] * w).sum(1) / w.sum(1)).reshape(H, W); c_ = lambda x: int(round(x / CELL))
    top = gaussian_filter(grey_closing(bed, size=(c_(.055),) * 2), c_(.014)); t = np.interp(E, *EDGE[kind])
    w_ = gaussian_filter(rng.standard_normal((H, W)), 4.5); t = t + w_ / w_.std() * .0011 * ss(.045, .020, E) * ss(.002, .010, E)   # the thread draws it together
    w_ = gaussian_filter(rng.standard_normal((H, W)), 16); t = t + w_ / w_.std() * .0016 * ss(.02, .06, E)
    if kind == 'flap': lowy = ss(.35, -.9, (jj * CELL + lo[1]) / (np.ptp(xy[:, 1]) / 2)); t = t + .0095 * lowy * (1 + .25 * w_ / w_.std())
    base = bed + (top - bed) * ss(.0, .030, E)
    for _ in range(4): need = np.maximum(bed + .003 - base - t * .8, 0) * (E > -.004); base = base + gaussian_filter(maximum_filter(need, c_(.016)), c_(.008)) * 1.15
    base = np.maximum(base, bed + .0035 - t); Z = base + t; at = lambda G, p: map_coordinates(G, [(p[:, 1] - lo[1]) / CELL, (p[:, 0] - lo[0]) / CELL], order=1, mode='nearest')
    R = [ring(lo, E, d + 1e-6, STEP[kind] * (1 + .25 * (i > 2)))[0] for i, d in enumerate(RINGS[kind])]; g = np.stack(np.meshgrid(np.arange(lo[0], gx[-1], FILL), np.arange(lo[1], gy[-1], FILL)), -1).reshape(-1, 2); g = g + rng.uniform(-.004, .004, g.shape); g = g[at(E, g) > RINGS[kind][-1] + .014]; Q = np.concatenate(R + [g]); T = Delaunay(Q).simplices; m = Q[T].mean(1); T = T[at(E, m) > .0002]
    X = c + Q[:, :1] * r + Q[:, 1:] * u + at(Z, Q)[:, None] * n; a, b, d = X[T[:, 0]], X[T[:, 1]], X[T[:, 2]]; sg = np.cross(b - a, d - a) @ n; T = np.where((sg < 0)[:, None], T[:, ::-1], T); k = len(R[0]); o_ = len(X)
    # the edge goes down to the cloth; that of a flap turns under, and there is air below it
    G = np.stack(np.gradient(E, CELL)[::-1], -1); inn = np.c_[at(G[..., 0], R[0]), at(G[..., 1], R[0])]; inn /= np.maximum(np.linalg.norm(inn, axis=1, keepdims=True), 1e-9); low = R[0] + inn * .004; zl = at(bed, low) - .010
    if kind == 'flap': fr = ss(.0, -.5, R[0][:, 1] / (np.ptp(xy[:, 1]) / 2)); low = R[0] + inn * (.004 + .010 * fr)[:, None]; zl = zl * (1 - fr) + (at(Z, R[0]) - .0035) * fr
    Y = c + low[:, :1] * r + low[:, 1:] * u + zl[:, None] * n; X = np.r_[X, Y]; e = np.arange(k); e1 = (e + 1) % k; S = np.r_[np.c_[e, e1, o_ + e], np.c_[e1, o_ + e1, o_ + e]]; f_ = np.cross(X[S[:, 1]] - X[S[:, 0]], X[S[:, 2]] - X[S[:, 0]]); out = np.r_[-inn, -inn]; out = out[:, :1] * r + out[:, 1:] * u; S = np.where(((f_ * out).sum(1) < 0)[:, None], S[:, ::-1], S); T = np.r_[T, S]
    QQ = np.r_[Q, low]; Zs = gaussian_filter(Z, .8); gy_, gx_ = np.gradient(Zs, CELL); nn = unit(n - at(gx_, Q)[:, None] * r - at(gy_, Q)[:, None] * u); o2 = -inn[:, :1] * r - inn[:, 1:] * u; nn[:k] = unit(o2 * .85 + n * .55); nn = np.r_[nn, unit(o2 + n * .08)]
    # the same dye as the cloth about it, paler where the fold is rubbed; the same bones as the cloth right under it
    ring_ = np.flatnonzero(~off & (D['coat'] == np.bincount(D['coat'][q]).argmax())); L = loc(P[ring_]); ea = np.where((L[:, 0] > lo[0]) & (L[:, 0] < gx[-1]) & (L[:, 1] > lo[1]) & (L[:, 1] < gy[-1]), at(E, L[:, :2]), -9.); ring_ = ring_[(ea < -.006) & (np.abs(L[:, 2]) < .2) & (D['n'][ring_] @ n > .3) & (np.hypot(L[:, 0], L[:, 1]) < .45)]; K = cKDTree(loc(P[ring_])[:, :2]); dd, k_ = K.query(QQ, 10); w = 1 / (dd + .03) ** 2; w /= w.sum(1, keepdims=True); mix = lambda v: (v[ring_][k_] * (w if v.ndim == 1 else w[..., None])).sum(1)
    N = {k: np.repeat(v[q[:1]], len(X), axis=0) for k, v in D.items()}; N['p'], N['n'] = X, nn; N['c'] = mix(D['c']); N['ao'] = np.maximum(mix(D['ao']), 120.); N['fur'][:] = 0; N['st'][:] = 0; ee = np.r_[at(E, Q), np.full(k, -1.)]; rub = np.exp(-((ee - .007) / .006) ** 2) * rng.uniform(.5, 1, len(X)); N['c'][:, 0] *= 1 - (.34 if kind != 'scrap' else .12) * rub; N['c'][:, 1] *= 1 - .05 * np.exp(-((ee - .0215) / .006) ** 2)
    if kind == 'scrap': N['c'][:, 0] = np.median(D['c'][q], 0)[0]
    N['ao'] *= np.where(ee < 0, .30, 1 - .30 * np.exp(-((ee - .0215) / .005) ** 2) - .45 * ss(.004, 0, ee)); gxy = lambda p: (np.cumsum(np.hypot(1, np.gradient(Z, CELL, axis=1)), 1) * CELL, np.cumsum(np.hypot(1, np.gradient(Z, CELL, axis=0)), 0) * CELL); sx, sy = gxy(None); med = np.median(D['r'][q], 0) / 32767 * 4; N['r'] = np.c_[(at(sx, QQ) - sx[H // 2, W // 2]) * (1 if c[0] > 0 else -1) + med[0], -(at(sy, QQ) - sy[H // 2, W // 2]) + med[1], np.zeros(len(QQ))] * 32767 / 4; 
    for j, x in enumerate(X):
        h = TC.ray_cast(V(x + n * .03), V(-n), .20)
        if h[0] is None: h = TC.find_nearest(V(x), .2)
        t_ = tri[h[2]]; A = P[t_]; p = np.array(h[0]); v0, v1, v2 = A[1] - A[0], A[2] - A[0], p - A[0]; a, b, d_, e_, f_ = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1; z = a * d_ - b * b + 1e-12; b1, b2 = np.clip((d_ * e_ - b * f_) / z, 0, 1), np.clip((a * f_ - b * e_) / z, 0, 1); bw = {}
        for i, y in zip(t_, (max(1 - b1 - b2, 0), b1, b2)):
            for bb, ww in zip(D['b'][i], D['w'][i]): bw[int(bb)] = bw.get(int(bb), 0) + float(ww) * y
        bw = sorted(bw.items(), key=lambda x: -x[1])[:4]; z = sum(x[1] for x in bw); N['b'][j] = [x[0] for x in bw] + [0] * (4 - len(bw)); N['w'][j] = [x[1] / z for x in bw] + [0.] * (4 - len(bw))
    if kind == 'flap':   # its button in the middle of it: it hung half over the edge
        for b in s.parts(('metal', 'brass', 'horn', 'pb', 'vb')):
            l = loc(P[b]); m_ = l.mean(0); rb = np.ptp(l[:, :2], 0).max() / 2
            if at(E, m_[None, :2])[0] < -.030 or abs(m_[2]) > .09 or not .018 < rb < .07: continue
            own = [b] + [q_ for q_ in s.parts(('thread', 'floss', 'mouth')) if len(q_) < 400 and np.linalg.norm((loc(P[q_]).mean(0) - m_)[:2]) < rb * .5 and np.ptp(P[q_], 0).max() < 2 * rb and abs((loc(P[q_]).mean(0) - m_)[2]) < .03]; to = np.array([0., 0.]); inx = np.flatnonzero(E[:, int((0 - lo[0]) / CELL)] > 0); to[1] = lo[1] + inx[0] * CELL + .0215 + .007 + rb; to[1] = min(to[1], lo[1] + inx[-1] * CELL - .0215 - rb * .9); dz = at(Z, to[None])[0] + .012 - m_[2]; 
            for q_ in own: P[q_] += (to[0] - m_[0]) * r + (to[1] - m_[1]) * u + dz * n
            break
    # its seam: the old stitches go, new ones of the same thread lie in the groove
    gone = mine.copy(); th = s.parts(('thread',)); hit = []
    for k in th:
        l = loc(P[k]).mean(0)
        if not (lo[0] < l[0] < gx[-1] and lo[1] < l[1] < gy[-1]) or len(k) not in (9, 12): continue
        ed, zz = at(E, l[None, :2])[0], at(Z, l[None, :2])[0]
        if -.004 < ed < .075 and -.045 < l[2] - zz < .035: hit.append((k, ed))
    new = [(N, T)]; nst = 0
    if hit:
        k0 = hit[len(hit) // 2][0]; wd = np.median([np.linalg.norm(P[k].reshape(-1, 3, 3)[:, 0] - P[k].reshape(-1, 3, 3)[:, 2], axis=1).max() for k, _ in hit]) / 2; ln = np.clip(np.median([np.linalg.norm(P[k].reshape(-1, 3, 3)[0].mean(0) - P[k].reshape(-1, 3, 3)[-1].mean(0)) for k, _ in hit]), .022, .032); c0 = np.array([D['c'][k].mean(0) for k, _ in hit]); m0 = D['m'][k0[0]]
        for k, _ in hit: gone[k] = True
        line, su, LL = ring(lo, E, .0215, .004); hand = kind == 'scrap'; cnt = int(round(LL / (ln * (1.42 if not hand else 1.62)))); tx = Delaunay(Q); 
        for j in range(cnt):
            a = (j + rng.uniform(-.06, .06)) / cnt * LL; b = a + ln * rng.uniform(.88, 1.08); uu = np.linspace(a, b, 4) % LL; p = np.c_[np.interp(uu, np.r_[su, LL], np.r_[line[:, 0], line[0, 0]]), np.interp(uu, np.r_[su, LL], np.r_[line[:, 1], line[0, 1]])]; d_ = unit(p[-1] - p[0]); sd = np.array([-d_[1], d_[0]]); p = p + sd * rng.uniform(-.0016, .0016) + sd * np.linspace(-1, 1, 4)[:, None] * rng.uniform(-.0011, .0011) * (1 if not hand else 3.5); z = at(Z, p); arch = wd * np.array([-.10, .55, .55, -.10]); K = c + p[:, :1] * r + p[:, 1:] * u + (z + arch)[:, None] * n; side = sd[0] * r + sd[1] * u
            wi = wd * np.array([.62, 1, 1, .62]); Xs = np.stack([K - side * wi[:, None] - n * .35 * wd, K + n * wi[:, None] * .75, K + side * wi[:, None] - n * .35 * wd], 1).reshape(-1, 3); ns = np.tile(np.stack([unit(-side * .9 + n * .45), n, unit(side * .9 + n * .45)]), (4, 1)); near = cKDTree(Q).query(p.repeat(3, 0))[1]; S = {k: np.repeat(v[k0[:1]], 12, axis=0) for k, v in D.items()}; S['p'], S['n'], S['m'] = Xs, unit(ns), np.full(12, m0); S['c'] = np.repeat(c0[rng.integers(len(c0))][None], 12, 0); S['ao'] = np.full(12, 205.) * np.tile([.8, 1, .8], 4); S['b'], S['w'], S['coat'] = N['b'][near], N['w'][near], N['coat'][near]
            tt = np.array([x for i in range(3) for g_ in range(2) for x in ((i * 3 + g_, i * 3 + g_ + 1, i * 3 + g_ + 3), (i * 3 + g_ + 1, i * 3 + g_ + 4, i * 3 + g_ + 3))]); f_ = np.cross(Xs[tt[:, 1]] - Xs[tt[:, 0]], Xs[tt[:, 2]] - Xs[tt[:, 0]]); tt = np.where(((f_ * S['n'][tt].sum(1)).sum(1) < 0)[:, None], tt[:, ::-1], tt); new.append((S, tt)); nst += 1
    was = len(P); add = [s.T] + [s.add(a) + t for a, t in new]; s.T = np.concatenate(add); s.drop(np.r_[gone, np.zeros(len(s.D['p']) - was, bool)]); over = np.maximum(bed - Z, 0)[E > .004]
    return f'{kind} {len(q)} -> {len(X)} corners, {nst} stitches' + (f', cloth over it by {over.max():.3f}' if over.max() > 1e-4 else '')
def run(f, n):
    s = Puppet(f); assert not s.J.get('stud'), n + ': the buttons are on already'; rng = np.random.default_rng(sum(map(ord, n)) + 5); a = len(s.D['p']); say = [made(s, np.array(o), kind, rng) for o, kind in SEWN.get(n, [])]; s.J.pop('stud', None); s.save(); s.J.pop('stud'); import json; json.dump(s.J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print(f'{n}: {a} -> {len(s.D["p"])} corners | ' + ' | '.join(say), flush=True)
if __name__ == '__main__':
    Q = list(SEWN) if sys.argv[1] == 'all' else sys.argv[1].split(','); G_ = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '..', 'game', '3d')
    for n in Q: run(f'{G_}/{n}.json', n)
