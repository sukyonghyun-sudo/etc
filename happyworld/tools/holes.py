"""python tools/holes.py game/3d [name] : buttonholes. Josh's, Sam's and Dani's jackets had buttons but nothing to button them into; each now has a slot across the other front, level with its button. All the slots (Max's and Betty's too) are whipped round by hand in thread. Once only, at the end."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1]; who = sys.argv[2:] or ['bang', 'nugu', 'dani', 'chuk', 'oks']; sys.argv = ['x', 'x', 'none']
from drape import F, un
from pack import tight
from mathutils.bvhtree import BVHTree
from mathutils import Vector
K = 4 / 32767; unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
# cloth, thread (which, colour), button cloth, stitch length and thickness
R = dict(bang=(['cord'], 9, (255, 255, 255), 'metal', .0125, .0030), nugu=(['denim'], 8, (255, 255, 255), 'metal', .0125, .0030), dani=(['melton'], 9, (255, 255, 255), 'horn', .0125, .0032), chuk=(['ribs'], 12, (225, 235, 190), None, .0135, .0040), oks=(['ribs'], 8, (225, 235, 190), None, .0125, .0038))
for w in who:
    cl, tm, col, bt, ln, th = R[w]; f = f'{D}/{w}.json'; J = json.load(open(f)); assert not J.get('holes'); big = J['verts'] > 65536; dt = '<u4' if big else '<u2'; a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); n0 = len(a); P = a['p'] * K; mi = a['m'] & 15; M = [q['name'] for q in J['mats']]; LS = {L: np.frombuffer(un(J[L]), dt).reshape(-1, 3).astype(int) for L in ('i', 'i1', 'i2', 'i3') if L in J}; t = LS['i']; body = ~np.isin(a['b'][np.arange(n0), a['w'].argmax(1)], (2, 3, 10, 11)); T = t[np.isin(mi, [M.index(c) for c in cl])[t].all(1) & body[t].all(1)]; tr = BVHTree.FromPolygons([tuple(p) for p in P], T.tolist())
    def on(x, y):
        h = tr.ray_cast(Vector((x, y, 2)), Vector((0, 0, -1)), 1.9)
        if h[0] is None or h[0][2] < .2: return None
        q = T[h[2]]; p = P[q]; o = np.array(h[0]); A = np.linalg.lstsq(np.c_[p, np.ones(3)].T, np.r_[o, 1], rcond=None)[0].clip(0, 1); A /= A.sum(); W = np.zeros(19); [np.add.at(W, a['b'][q[i]], a['w'][q[i]] / 255. * A[i]) for i in range(3)]; b = np.argsort(-W)[:4]; g = np.floor(W[b] / W[b].sum() * 255); g[0] += 255 - g.sum(); m = np.array(h[1]); return o, m * np.sign(m[2]), b, g, float(a['ao'][q] @ A)
    H = []
    if bt:
        q = np.flatnonzero((mi == M.index(bt)) & (P[:, 0] > .1) & (P[:, 0] < .345) & (P[:, 2] > .2) & body); y = np.sort(P[q, 1]); c = np.split(y, np.flatnonzero(np.diff(y) > .06) + 1); ys = [v.mean() for v in c if len(v) > 60]
        for y in ys:
            e = next((x for x in np.arange(-.02, -.5, -.003) if on(x, y) is not None and on(x - .02, y) is not None), None); print(w, 'button', round(y, 2), 'edge', e)
            if e is not None: H.append((np.array([e - .028, y]), np.array([e - .092, y + .003])))
    else:
        q = np.flatnonzero((mi == M.index('mouth')) & body & (P[:, 0] < -.045)); y = P[q, 1]; o = np.argsort(y); c = np.split(q[o], np.flatnonzero(np.diff(y[o]) > .06) + 1)
        for v in c:
            if np.ptp(P[v, 0]) < .035: continue
            x0, x1 = P[v, 0].max(), P[v, 0].min(); s = np.polyfit(P[v, 0], P[v, 1], 1); H.append((np.array([x0, np.polyval(s, x0)]), np.array([x1, np.polyval(s, x1)])))
    V, I, rg = [], [], np.random.default_rng(11)
    def put(o, m, b, g, ao, mat, c, n): V.append((o, n, b, g, ao, mat, c))
    for A, B in H:
        d = unit(B - A); u = np.array([-d[1], d[0]]); L = np.linalg.norm(B - A)
        if bt:  # the slot itself, a narrow dark leaf just clear of the cloth
            k = 7; b0 = len(V); ok = True
            for s in np.linspace(0, 1, k):
                for side in (-1, 0, 1):
                    q = A + d * L * s + u * side * .0062 * np.sin(np.pi * (.12 + .76 * s)); h = on(*q)
                    if h is None: ok = False; break
                    put(h[0] + h[1] * (.0032 if side else .0022), h[1], h[2], h[3], h[4], M.index('mouth'), (26, 26, 26), h[1])
            if not ok: V[b0:] = []; print('  no room'); continue
            for i in range(k - 1):
                for j in range(2): p = b0 + i * 3 + j; I += [(p, p + 1, p + 4), (p, p + 4, p + 3)]
        # whip stitches: along both lips, close together, and a bar at each end
        N = int(L / .0068); E = []
        for side in (-1, 1):
            for i in range(N): s = (i + .5 + rg.uniform(-.12, .12)) / N * L; l = ln * rg.uniform(.85, 1.15); E.append((A + d * s + u * side * .0030, A + d * (s + rg.uniform(-.0012, .0012)) + u * side * (.0030 + l)))
        for q, r in ((A, -1), (B, 1)):
            for i in range(2): c = q + d * r * (.0015 + .0042 * i); E.append((c - u * .0085, c + u * .0085 * rg.uniform(.9, 1.1)))
        for p, q in E:
            b0 = len(V); hs = [on(*(p + (q - p) * s)) for s in (0, .5, 1)]
            if None in hs: continue
            sd = unit(np.array([-(q - p)[1], (q - p)[0]])); s3 = np.array([sd[0], sd[1], 0]); sh = rg.uniform(.86, 1.06)
            for h, up, wd in zip(hs, (.0030, .0068, .0008), (.8, 1., .7)):
                n = h[1]; c = np.clip(np.array(col) * sh, 0, 255)
                for v, r in ((-1, .15), (0, 1.), (1, .15)): put(h[0] + s3 * v * th * wd + n * up * (r if v else 1), n, h[2], h[3], h[4], tm, c, unit(n + s3 * v * 1.1))
            for i in range(2):
                for j in range(2): k = b0 + i * 3 + j; I += [(k, k + 1, k + 4), (k, k + 4, k + 3)]
    z = np.zeros(len(V), a.dtype); src = a[T[0, 0]]; z['m'] = [v[5] | (int(src['m']) & 0xF0) for v in V]; z['p'] = np.round(np.array([v[0] for v in V]) / K); z['r'] = z['p']; z['n'] = np.round(unit(np.array([v[1] for v in V])) * 127); z['b'] = [v[2] for v in V]; z['w'] = [v[3] for v in V]; z['ao'] = [min(v[4] * 1.0 + 6, 255) for v in V]; z['c'] = np.array([v[6] for v in V]); a = np.r_[a, z]; assert big or len(a) < 65536, len(a)
    I = np.array(I) + n0; p = a['p'] * K; g = np.cross(p[I[:, 1]] - p[I[:, 0]], p[I[:, 2]] - p[I[:, 0]]); bad = (g * a['n'][I].sum(1)).sum(1) < 0; I[bad] = I[bad][:, ::-1]
    for L in LS:
        if L in ('i', 'i1'): LS[L] = np.r_[LS[L], I]
        J[L] = tight(LS[L].astype(dt).tobytes(), 'i', 4 if big else 2)
    J['coat'] = J['coat'] + [len(z), 2]; J['tris'] = len(LS['i']); J['verts'] = len(a); J['v'] = tight(a.tobytes(), 'v', 32); J['holes'] = 1; json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print(w, len(H), 'slots', len(z), 'verts', len(I), 'tris')
