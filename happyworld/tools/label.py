"""python tools/label.py game/3d [name] : the workshop's label. A scrap of cream felt sewn to the back of every puppet's clothes at the four corners, with the puppet's number worked on it in red thread. Once only, at the end."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1]; sys.argv, who = ['x', 'x', 'none'], sys.argv[2:]
from drape import F, un
from pack import tight
from mathutils.bvhtree import BVHTree
from mathutils import Vector
K = 4 / 32767; unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
R = dict(bang=('cord', 1, 1.22), band=('sweater', 2, 1.25), chuk=('cardi', 3, 1.25), nubi=('denim', 4, 1.24), yeong=('floral', 5, 1.22), nugu=('denim', 6, 1.22), oks=('cardi', 7, 1.25), dani=('melton', 8, 1.22))
# the figures as a hand would sew them, in a box one wide and two high
FIG = {1: [(.25, 1.6, .55, 2), (.55, 2, .55, 1), (.55, 1, .55, 0), (.25, 0, .85, 0)], 2: [(.05, 1.6, .5, 2), (.5, 2, .95, 1.5), (.95, 1.5, .5, .8), (.5, .8, .05, 0), (.05, 0, .95, 0)], 3: [(.05, 1.8, .55, 2), (.55, 2, .95, 1.5), (.95, 1.5, .4, 1.05), (.4, 1.05, .95, .55), (.95, .55, .5, 0), (.5, 0, .02, .25)], 4: [(.65, 2, .02, .7), (.02, .7, 1, .7), (.7, 1.3, .7, 0)], 5: [(.9, 2, .15, 2), (.15, 2, .1, 1.1), (.1, 1.1, .65, 1.2), (.65, 1.2, .95, .6), (.95, .6, .5, 0), (.5, 0, .02, .2)], 6: [(.8, 2, .25, 1.4), (.25, 1.4, .05, .6), (.05, .6, .45, 0), (.45, 0, .95, .5), (.95, .5, .5, 1), (.5, 1, .1, .7)], 7: [(.03, 2, .97, 2), (.97, 2, .55, 1), (.55, 1, .35, 0)], 8: [(.5, 2, .1, 1.5), (.1, 1.5, .85, .6), (.85, .6, .5, 0), (.5, 0, .08, .5), (.08, .5, .9, 1.45), (.9, 1.45, .5, 2)]}
for w in who or R:
    cl, num, y0 = R[w]; f = f'{D}/{w}.json'; J = json.load(open(f)); assert not J.get('tag'); big = J['verts'] > 65536; dt = '<u4' if big else '<u2'; a = np.frombuffer(un(J['v']), np.dtype(F)).copy(); n0 = len(a); P = a['p'] * K; mi = a['m'] & 15; M = [q['name'] for q in J['mats']]; LS = {L: np.frombuffer(un(J[L]), dt).reshape(-1, 3).astype(int) for L in ('i', 'i1', 'i2', 'i3') if L in J}; t = LS['i']; T = t[(mi[t] == M.index(cl)).all(1)]; tr = BVHTree.FromPolygons([tuple(p) for p in P], T.tolist()); coat = np.repeat(J['coat'][1::2], J['coat'][::2]); rg = np.random.default_rng(num); tilt = rg.uniform(-.07, .07); cx = rg.uniform(-.02, .02); mo = M.index('mouth')
    def on(u, v):  # u to the right as seen from behind, v up
        x, y = cx - (u * np.cos(tilt) - v * np.sin(tilt)), y0 + u * np.sin(tilt) + v * np.cos(tilt); h = tr.ray_cast(Vector((x, y, -2)), Vector((0, 0, 1)), 2.)
        q = T[h[2]]; o = np.array(h[0]); A = np.linalg.lstsq(np.c_[P[q], np.ones(3)].T, np.r_[o, 1], rcond=None)[0].clip(0, 1); A /= A.sum(); W = np.zeros(19); [np.add.at(W, a['b'][q[i]], a['w'][q[i]] / 255. * A[i]) for i in range(3)]; b = np.argsort(-W)[:4]; g = np.floor(W[b] / W[b].sum() * 255); g[0] += 255 - g.sum(); m = np.array(h[1]); return o, m * -np.sign(m[2]), b, g, float(a['ao'][q] @ A), int(coat[q[0]])
    HW, HH = .092, .062; V, I = [], []; U = np.linspace(-1, 1, 11); Y = np.linspace(-1, 1, 8); H = [[on(u * HW, v * HH) for v in Y] for u in U]; O = np.array([[h[0] for h in r] for r in H]); from scipy.ndimage import gaussian_filter as gf; Z = gf(O[..., 2], 1.2, mode='nearest'); Z -= np.maximum(0, (Z - O[..., 2])).max() * (1. if w == 'dani' else .5); no = unit(gf(np.array([[h[1] for h in r] for r in H]), (1.2, 1.2, 0), mode='nearest'))
    base = lambda u, v: None
    from scipy.interpolate import RegularGridInterpolator as RG; Zi, Ni = RG((U, Y), Z), RG((U, Y), no); wob = rg.normal(0, .0016, (11, 8, 2))
    def put(p, n, h, c, k=1.): V.append((p, n, h[2], h[3], min(255, h[4] * k), c))
    for i, u in enumerate(U):
        for j, v in enumerate(Y):
            p = O[i, j].copy(); p[2] = Z[i, j]; e = i in (0, 10) or j in (0, 7); p[:2] += wob[i, j] * (1 if e else 0); cor = np.exp(-((abs(u) - 1) ** 2 + (abs(v) - 1) ** 2) / .06); n = no[i, j]; put(p + n * (.0085 - .0045 * cor), unit(n + (np.array([-u, v * .7, 0]) * .8 if e else 0)), H[i][j], np.array((226, 214, 186)) * rg.uniform(.95, 1.02))
    G = np.arange(88).reshape(11, 8); I += [q for i in range(10) for j in range(7) for q in ((G[i, j], G[i + 1, j], G[i + 1, j + 1]), (G[i, j], G[i + 1, j + 1], G[i, j + 1]))]
    rim = [G[i, 0] for i in range(11)] + [G[10, j] for j in range(1, 8)] + [G[i, 7] for i in range(9, -1, -1)] + [G[0, j] for j in range(6, 0, -1)]; r0 = len(V)
    for k in rim: i, j = divmod(k, 8); n = no[i, j]; o = unit(np.array([-U[i] * (abs(U[i]) == 1), Y[j] * (abs(Y[j]) == 1), 0])); put(np.array(V[k][0]) - n * .010 + o * .0012, o, H[i][j], (150, 136, 110), .8)
    m = len(rim); I += [q for k in range(m) for q in ((rim[k], rim[(k + 1) % m], r0 + (k + 1) % m), (rim[k], r0 + (k + 1) % m, r0 + k))]
    def stitch(p, q, th, up, col):
        p, q = np.array(p), np.array(q); d = unit(q - p); sd = np.array([-d[1], d[0]]); b0 = len(V)
        for s, hh, wd in ((0, -.001, .6), (.25, up * .8, 1.), (.75, up * .8, 1.), (1, -.001, .6)):
            u, v = p + (q - p) * s; cu, cv = np.clip(u / HW, -1, 1), np.clip(v / HH, -1, 1); h = on(u, v); n = unit(Ni((cu, cv))); o = h[0].copy(); out = max(abs(u) / HW, abs(v) / HH) > 1.02; o[2] = o[2] if out else Zi((cu, cv)); o = o + n * (.0015 if out else .0075); s3 = np.array([-(sd[0] * np.cos(tilt) - sd[1] * np.sin(tilt)), sd[0] * np.sin(tilt) + sd[1] * np.cos(tilt), 0])
            for k, r in ((-1, .1), (0, 1.), (1, .1)): put(o + s3 * k * th * wd + n * hh * (r if k else 1), unit(n + s3 * k * 1.1), h, np.array(col) * rg.uniform(.94, 1.04))
        I.extend(q for i in range(3) for j in range(2) for q in ((b0 + i * 3 + j, b0 + i * 3 + j + 1, b0 + i * 3 + j + 4), (b0 + i * 3 + j, b0 + i * 3 + j + 4, b0 + i * 3 + j + 3)))
    red = (168, 40, 34)
    for x1, y1, x2, y2 in FIG[num]:
        s = .040; a1, a2 = np.array([(x1 - .5) * s, (y1 - 1) * s]), np.array([(x2 - .5) * s, (y2 - 1) * s]); d = a2 - a1; stitch(a1 + d * .02 + rg.normal(0, .0008, 2), a2 - d * .02 + rg.normal(0, .0008, 2), .0036, .0075, red)
    for sx in (-1, 1):  # corners, and a little row either side of the figure
        for sy in (-1, 1): c = np.array([sx * HW, sy * HH]); stitch(c * .84, c * (1.10 + rg.uniform(0, .05)), .0034, .0075, red)
        for k in (-1, 1): stitch((sx * .058 + rg.normal(0, .001), k * .012 - .008), (sx * .058 + rg.normal(0, .001), k * .012 + .008), .0030, .006, red)
    z = np.zeros(len(V), a.dtype); z['m'] = mo | (int(a['m'][T[0, 0]]) & 0xF0); z['p'] = np.round(np.array([v[0] for v in V]) / K); z['r'] = z['p']; z['n'] = np.round(unit(np.array([v[1] for v in V])) * 127); z['b'] = [v[2] for v in V]; z['w'] = [v[3] for v in V]; z['ao'] = [v[4] for v in V]; z['c'] = np.clip(np.array([v[5] for v in V]), 0, 255); a = np.r_[a, z]; assert big or len(a) < 65536, len(a)
    I = np.array(I) + n0; p = a['p'] * K; g = np.cross(p[I[:, 1]] - p[I[:, 0]], p[I[:, 2]] - p[I[:, 0]]); bad = (g * a['n'][I].sum(1)).sum(1) < 0; I[bad] = I[bad][:, ::-1]
    for L in LS: LS[L] = np.r_[LS[L], I] if L in ('i', 'i1', 'i2') else LS[L]; J[L] = tight(LS[L].astype(dt).tobytes(), 'i', 4 if big else 2)
    J['coat'] = J['coat'] + [len(z), H[5][4][5]]; J['tris'] = len(LS['i']); J['verts'] = len(a); J['v'] = tight(a.tobytes(), 'v', 32); J['tag'] = num; json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print(w, num, 'verts', len(z), 'of', len(a), 'tris', len(I))
