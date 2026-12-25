"""Everything a friend could pick up is made of what the friends are made of: fleece, felt, stuffing and thread.
Swaps the paint, enamel and china of stoop.py and places.py for sewn things of the same size. Material names say what the browser does with them:
fleece (nap and pile, near the front), felt (nap), thread; anything else keeps the look it had."""
import numpy as np, stoop
from stoop import V, norm, obj, move, sphere, tube, quads, normals, G, bpy
CACHE = {}; NEAR = 1.2   # nearer the audience than this the pile is worth drawing
def stuff(name, c):
    c = tuple(np.maximum(np.array(c[:3], float), .016)); k = (name, *np.round(c, 4))
    if k not in CACHE: m = stoop.cloth(name, 'polar_fleece', c, .55, .4, .02, con=.8, sheen=.10, dirt=.16); m['cloth'] = True; CACHE[k] = m
    return CACHE[k]
felt = lambda c, *a, **k: stuff('felt', c)
fleece = lambda c, *a, **k: stuff('fleece', c)
def tone(mt):
    n = [k for k, v in CACHE.items() if v == mt]; return np.array(n[0][1:]) if n else None
def thread(c): c = np.array(c); l = c.mean(); return stuff('thread', tuple(np.clip(c * .35 + np.array((1, .93, .80)) * .38 if l < .33 else c ** 1.5 * np.array((.62, .36, .22)), .01, .8)))   # pale on dark cloth, the same colour gone deeper on pale
def stitches(P, mt, step=.15, r=.0135, lift=.010, N=None, slant=0):
    """Running stitches along a line; N says which way is out of the cloth."""
    P = np.asarray(P, float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = max(2, int(s[-1] / step)); M = []; at = lambda u, A: np.stack([np.interp(u, s, A[:, k]) for k in range(3)], -1); N = np.broadcast_to(V(0, 0, 1) if N is None else np.asarray(N, float), P.shape)
    for j in range(n):
        a = (j + .5) / n * s[-1] + G.normal(0, step * .04); h = step * .30 * G.uniform(.85, 1.15); u = np.array([a - h, a - h * .5, a, a + h * .5, a + h]); q = at(u, P); o = norm(at(u, N)); q = q + o * (np.array([-.012, .006, .010, .006, -.012]) + lift)[:, None]; M.append(tube(q, r, 5))
    if M: m = stoop.join(M); obj(m, mt, 'thread', cols=False, rest=m['p'])
def lumps(p, n, a, s=None):   # stuffing never lies quite even
    s = G.uniform(0, 9, 6) if s is None else s; f = 2.4 / max(np.ptp(p, axis=0).max(), .2); return p + n * (a * (np.sin(p[:, 0] * f * 2.1 + s[0]) * np.sin(p[:, 1] * f * 2.6 + s[1]) + .6 * np.sin(p[:, 2] * f * 3.3 + p[:, 1] * f * 1.7 + s[2]) + .35 * np.sin(p[:, 0] * f * 5.1 + p[:, 1] * f * 4.3 + s[3])))[:, None]
def pillow(lo, hi, mt, e=.30, k=None, sew=True):
    """A box with a cushion's corners."""
    lo, hi = V(*lo), V(*hi); c, h = (lo + hi) / 2, (hi - lo) / 2; nu, nv = k or (56, 28); u, v = np.meshgrid(np.linspace(0, 2 * np.pi, nu + 1), np.linspace(-np.pi / 2, np.pi / 2, nv + 1)); sq = lambda t, q: np.sign(t) * np.abs(t) ** q
    # corners need points: walk the angle so that they crowd where it turns
    u = u - .16 * np.sin(4 * u) * 1.0; q = np.stack([sq(np.cos(v), e) * sq(np.cos(u), e), sq(np.sin(v), e), sq(np.cos(v), e) * sq(np.sin(u), e)], -1).reshape(-1, 3); p = q * h; m = normals(dict(p=p, n=p * 0, i=quads(nv + 1, nu + 1))); n = m['n']; n = np.where((n * q).sum(1, keepdims=True) < 0, -n, n); bad = np.linalg.norm(n, axis=1) < .5; n[bad] = norm(q[bad]); p = lumps(p, n, .010 * min(1, h.min() * 2.2)) + c; f = m['i']; x = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]); w = (x * n[f].sum(1)).sum(1) < 0; f = np.where(w[:, None], f[:, ::-1], f); o = obj(normals(dict(p=p, n=n, i=f)), mt, 'pillow', cols=False, rest=p + G.uniform(-30, 30, 3))
    t = tone(mt)
    if sew and t is not None and hi[2] > NEAR and h[0] > .15 and h[1] > .12:   # sewn round the front
        a = np.linspace(0, 2 * np.pi, 120); y = np.stack([sq(np.cos(a), e) * h[0] * .90, sq(np.sin(a), e) * h[1] * .90], 1); z = h[2] * np.maximum(1 - np.maximum(np.abs(y[:, 0] / h[0]), np.abs(y[:, 1] / h[1])) ** (2 / e), .05) ** (e / 2); stitches(np.c_[y, z] + c, thread(t), .13)
    return o
def name_of(mt): return next((k[0] for k, v in CACHE.items() if v == mt), '')
def front(a, b, w, h, up):   # from the middle of a beam to the face the audience sees
    t = norm(b - a); x = norm(np.cross(V(*up), t)) if abs(t @ V(*up)) < .99 else V(1, 0, 0); y = np.cross(t, x); return x * w / 2 * np.sign(x[2]) if abs(x[2]) > abs(y[2]) else y * h / 2 * np.sign(y[2])
_beam, _block = stoop.beam, stoop.block
def beam(a, b, w, h, mt, up=(0, 1, 0), bev=.02, ext=0):
    if tone(mt) is None: return _beam(a, b, w, h, mt, up, bev, ext)
    q = _beam(a, b, w, h, mt, up, max(bev, min(.075, .30 * min(w, h))), ext); q.modifiers['b'].segments = 3; me = q.data; o = G.uniform(-30, 30, 3); co = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', co); me.attributes['rest'].data.foreach_set('vector', (co.reshape(-1, 3) + o).astype('f4').ravel()); me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); z = q.modifiers.new('n', 'WEIGHTED_NORMAL'); z.keep_sharp = False; a, b = V(*a), V(*b); L = np.linalg.norm(b - a)
    if min(a[2], b[2]) > NEAR and L > 1.2 and name_of(mt) != 'thread' and max(w, h) > .2: o = V(0, 0, 1) - (b - a) / L * ((b - a)[2] / L); stitches(np.linspace(a + (b - a) * .02, b - (b - a) * .02, max(12, int(L * 6))) + front(a, b, w, h, up), thread(tone(mt)), .16, N=norm(o))
    return q
def block(lo, hi, mt, bev=.02):
    d = V(*hi) - V(*lo); t = tone(mt)
    if t is None: return _block(lo, hi, mt, bev)
    if .30 < d.min() and d.max() < 2.4: return pillow(lo, hi, mt)
    c = (V(*lo) + V(*hi)) / 2; o = beam((c[0], c[1], lo[2]), (c[0], c[1], hi[2]), d[0], d[1], mt, bev=bev)
    if hi[2] > NEAR and hi[2] < 3.2 and d[0] > .4 and d[1] > .9 and d[0] < 3: e = .10; z = hi[2]; x0, x1, y0, y1 = lo[0] + e, hi[0] - e, lo[1] + e, hi[1] - e; [stitches(np.linspace(V(*p), V(*q), 12), thread(t), .16) for p, q in (((x0, y1, z), (x0, max(y0, -.6), z)), ((x1, y1, z), (x1, max(y0, -.6), z)))]
    elif 1.9 < hi[2] < 3.2 and d[0] > 4 and d[1] < .3 and d[1] > .1: stitches(np.linspace(V(lo[0], c[1], hi[2]), V(hi[0], c[1], hi[2]), 40), thread(t), .17)
    return o
def turn(prof, at, mt, axis=(0, 1, 0), k=48, name='turn'):
    """Round things: rings of cloth over stuffing, one seam up the side."""
    t = np.array(prof, float); g = tone(mt); n = len(t); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(t, axis=0), axis=1))]; u = np.linspace(0, s[-1], max(n * 3, int(s[-1] / .035) if g is not None else n)); t0 = t
    if g is not None:   # soften the profile
        t = np.stack([np.interp(u, s, t[:, 0]), np.interp(u, s, t[:, 1])], 1); e = t[[0, -1]].copy()
        for _ in range(3): t[1:-1] = (t[:-2] + 2 * t[1:-1] + t[2:]) / 4
        t[[0, -1]] = e
    a = np.linspace(0, 2 * np.pi, k + 1)[:-1]; R = stoop.frame(V(*axis)); P = np.concatenate([np.stack([np.cos(a) * r, np.sin(a) * r, a * 0 + h], 1) for r, h in t]); j, i = np.meshgrid(np.arange(len(t) - 1), np.arange(k), indexing='ij'); j, i = j.ravel(), i.ravel(); w = (i + 1) % k; f = np.concatenate([np.stack([j * k + i, j * k + w, j * k + k + i], 1), np.stack([j * k + w, j * k + k + w, j * k + k + i], 1)]); m = outward(normals(dict(p=P @ R.T + V(*at), n=P * 0, i=f)), name)
    if g is not None: m = normals(dict(m, p=lumps(m['p'], m['n'], .011 * min(1, t[:, 0].max() * 2)), n=m['p'] * 0))
    o = obj(m, mt, name, cols=False, rest=m['p'] + G.uniform(-30, 30, 3))
    if g is not None and at[2] > NEAR and t[:, 0].max() > .18 and np.ptp(t[:, 1]) > .2:
        W = lambda r, h, b: np.stack([np.cos(b) * r, np.sin(b) * r, h + b * 0], -1) @ R.T + V(*at); top = t0[np.argmax(t0[:, 0] + t0[:, 1] * 1e-3)]; b = np.linspace(0, 2 * np.pi, 90); Q = W(np.full(90, top[0]), np.full(90, top[1] - .03), b); stitches(Q, thread(g), .13, N=Q - V(*at) - (R @ V(0, 0, 1)) * top[1])
        c = int(np.argmin(np.abs(((R @ np.stack([np.cos(b), np.sin(b), b * 0]))[2]) - .8))); q = t[(t[:, 0] > .10)]; Z = np.stack([W(r, h, b[c]) for r, h in q]); d = norm(W(1., 0., b[c]) - V(*at)); lo = np.linalg.norm(np.diff(Z, axis=0), axis=1).sum()
        if lo > .4: stitches(Z, thread(g), .13, N=np.broadcast_to(d, Z.shape))
    return o
def ball(at, r, mt, s=(1, 1, 1)):
    m = move(sphere(1.0, a=32, b=22), V(*at), s=tuple(r * q for q in s)); g = tone(mt)
    if g is not None and r > .08: m = normals(dict(m, p=lumps(m['p'], norm(m['p'] - V(*at)), .035 * r), n=m['p'] * 0)); n = m['n']; m['n'] = np.where((n * (m['p'] - V(*at))).sum(1, keepdims=True) < 0, -n, n)
    o = obj(m, mt, 'ball', cols=False, rest=m['p'] + G.uniform(-30, 30, 3))
    if g is not None and at[2] > NEAR and r > .16: a = np.linspace(-1.3, 1.3, 40); y = G.uniform(-.5, .5); d = np.stack([np.sin(y) * np.cos(a) + .12 * np.sin(a * 2), np.sin(a), np.cos(y) * np.cos(a)], 1); d = norm(d); Q = V(*at) + d * r * V(*s); stitches(Q, thread(g), .11, N=d)
    return o
def rod(P, r, mt, k=10): return obj(tube(np.array(P, float), r, k), mt, 'rod', cols=False)
def outward(m, name, toward=None):
    p, i = m['p'], m['i']; a, b, c = (p[i[:, k]] - p.mean(0) for k in range(3)); x = np.cross(b - a, c - a); v = (x @ V(*toward)).sum() if toward else (a * x).sum(); return normals(dict(m, i=i[:, ::-1], n=p * 0)) if v < 0 else m
def pot(at, r=.45, h=.75, c=(.36, .125, .055)):
    turn([(0, 0), (.70 * r, 0), (.76 * r, .03 * h), (.93 * r, .78 * h), (1.07 * r, .80 * h), (1.12 * r, .90 * h), (1.05 * r, 1.0 * h), (.90 * r, .98 * h), (.86 * r, .84 * h)], at, fleece(c)); ball(V(*at) + V(0, h * .84, 0), r * .86, felt((.055, .032, .020)), (1, .10, 1))
def tagged(o, m):
    """Where on its own leaf or flower every point lies, so that the browser can sew veins on it: x, y, and how far out (0..1 for a leaf, 2..3 for a flower)."""
    a = o.data.attributes.new('tag', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', np.asarray(m['t'], 'f4').ravel()); return o
def heap(L): n = np.cumsum([0] + [len(m['p']) for m in L]); return dict(p=np.concatenate([m['p'] for m in L]), n=np.concatenate([m['p'] * 0 for m in L]), i=np.concatenate([m['i'] + k for m, k in zip(L, n)]), c=np.concatenate([m['c'] for m in L]), t=np.concatenate([m['t'] for m in L]))
def round_(rings, K):   # a middle, then rings of K points round it
    f = [[0, 1 + j, 1 + (j + 1) % K] for j in range(K)]
    for r in range(rings - 1): f += [x for j in range(K) for a, b, c2, e in [(1 + r * K + j, 1 + r * K + (j + 1) % K, 1 + r * K + K + j, 1 + r * K + K + (j + 1) % K)] for x in ([a, c2, b], [b, c2, e])]
    return np.array(f)
def frond(g, p, F, s, w, near):
    """One leaf of a geranium, cut from felt with small scissors: round, seven shallow scallops, open where the stalk comes in, pulled along the veins."""
    K = 28 if near else 14; a = np.linspace(-np.pi, np.pi, K + 1)[:-1] + np.pi / K; cut = np.exp(-((np.pi - np.abs(a)) / .34) ** 2); rib = np.abs(np.cos(3.5 * a)); wide = (.86 + .17 * rib ** .6 + g.normal(0, .016, K)) * (1 - .62 * cut); ph, pj = g.uniform(0, 6.28, 2); cup = g.uniform(-.06, .30); fold = g.uniform(.02, .10); T, P, C = [V(0, -.12, 0)], [V(0, -.12 * s, -fold * .8 * s)], [.95]
    for u in (.55, 1.0):
        x, y = np.sin(a) * wide * u, np.cos(a) * wide * u - .12 * (1 - u); z = cup * u * u - fold * np.exp(-(x * 5.5) ** 2) - .085 * (1 - rib) * u + (.080 * np.sin(2 * a + ph) + .055 * np.sin(5 * a + pj)) * u ** 2 + g.normal(0, .012, K); P += list(np.stack([x * s, y * s, z * s], 1)); T += list(np.stack([x, y, np.full(K, u)], 1)); C += list(np.full(K, .94 + .20 * u))
    return dict(p=np.array(P) @ F.T + p, i=round_(2, K)[:, ::-1], c=np.array(C)[:, None] * V(*w), t=np.array(T))
def floret(g, p, F, s, w, near, R):
    """Five petals in one snip, gathered in the middle by a knot, lying round a ball of radius R like tiles."""
    n = 5 if near else 3; K = 5 * n; a = np.linspace(0, 2 * np.pi, K + 1)[:-1]; lobe = np.abs(np.cos(2.5 * a)) ** .5; wide = .46 + .54 * lobe + g.normal(0, .015, K); T, P, C = [V(0, 0, 2.)], [V(0, 0, -.16 * s)], [.62]; lift = g.uniform(-.05, .16); ph = g.uniform(0, 6.28)
    for u in (.50, 1.0): x, y = np.cos(a) * wide * u, np.sin(a) * wide * u; z = -.5 * (u * u) * s / R + lift * u + .05 * u * np.sin(2 * a + ph) - .10 * (1 - lobe) * u + g.normal(0, .012, K); P += list(np.stack([x * s, y * s, z * s], 1)); T += list(np.stack([x, y, np.full(K, 2 + u)], 1)); C += list(np.full(K, .86 + .20 * u))
    return dict(p=np.array(P) @ F.T + p, i=round_(2, K), c=np.array(C)[:, None] * V(*w), t=np.array(T))
def geranium(at, r=.55, n=70, heads=7, c=(.62, .030, .035), seed=1):
    """Leaves and flowers cut out of felt one by one. The leaves hang over each other like tiles, tips down; a head is a dozen and a half little flowers on a ball of wool."""
    g = np.random.default_rng(seed); q = np.random.default_rng(seed + 900); at = V(*at); L = []; near = at[2] > 0; [(g.normal(0, 1, 3), g.uniform(), g.uniform(), g.normal(0, .35, 3), g.uniform()) for i in range(int(n * .62))]   # the heads stay where they have always been
    size = .118 * min(1.25, .6 + r * .7); N = int(10.6 * r * r / (2.5 * size * size) * min(1.15, .55 + n / 190)); j = np.arange(N) + .5; h_ = 1 - j / N * 1.55; b = j * 2.39996 + q.uniform(0, 6.28); D = np.stack([np.cos(b) * np.sqrt(1 - h_ * h_), h_, np.sin(b) * np.sqrt(1 - h_ * h_)], 1); D = norm(D + q.normal(0, .06, (N, 3)))
    for e, d in enumerate(D):
        if d[2] < -.45 and near: continue
        s = size * q.uniform(.78, 1.24); p = at + d * r * (.93 + .035 * (e % 3) - (.24 if e % 5 == 0 else 0)) * V(1.15, .85, 1); z = norm(d + V(0, .42, 0) + q.normal(0, .13, 3)); y = V(0, -.75, 0) + d * .35 + q.normal(0, .30, 3); y = norm(y - z * (y @ z)); w = V(.055, .136, .024) * q.uniform(.68, 1.34); w = w * (V(1.65, 1.12, .6) if q.random() < .05 else 1); L.append(frond(q, p, np.stack([np.cross(y, z), y, z], 1), s, w, near))
    m = heap(L); tagged(obj(normals(m), stoop.mat('leaf', attr='col', rough=.9, spec=.15, sss=.05), 'leaf'), m); H = []
    for i in range(heads):
        a = g.uniform(0, 6.28); h = at + V(np.cos(a) * r * g.uniform(.1, .8), r * g.uniform(.85, 1.35), np.sin(a) * r * .7 + .1); obj(tube(np.stack([at, (at + h) / 2 + V(.03, 0, 0), h]), .022, 6), stoop.mat('stem', (.10, .19, .05)), 'stem'); [(g.normal(0, 1, 3), g.uniform(.7, 1.3)) for j in range(15)]
        k = 22 if near else 14; R = q.uniform(.118, .148); up = norm((h - at) * V(.6, 1, .6) + V(0, .1, .15)); j = np.arange(k) + .5; y = 1 - j / k * 1.62; b = j * 2.39996 + q.uniform(0, 6.28); D = np.stack([np.cos(b) * np.sqrt(1 - y * y), y, np.sin(b) * np.sqrt(1 - y * y)], 1); D = norm(D + q.normal(0, .08, (k, 3))); X = norm(np.cross(up, V(.3, .2, 1))); D = D @ np.stack([X, up, np.cross(X, up)]); hue = V(*c) * q.uniform(.82, 1.18)
        for e, d in enumerate(D):   # one above, one below: they overlap and never cut each other
            z = norm(d + q.normal(0, .07, 3)); y = q.normal(0, 1, 3); y = norm(y - z * (y @ z)); up_ = R * (.96 + .055 * (e % 3)); H.append(floret(q, h + d * up_ * V(1, .90, 1), np.stack([np.cross(y, z), y, z], 1), R * q.uniform(.56, .68) * (1 if near else 1.18), hue * q.uniform(.74, 1.24) * (V(1, 1, 1) + V(.0, .10, .08) * q.random()), near, R))
        b = move(sphere(1.0, a=9, b=6), h, None, s=(R * .84, R * .74, R * .84)); b['c'] = np.ones_like(b['p']) * V(*c) * .34; b['t'] = np.zeros_like(b['p']) - 1; H.append(b)
    if H: m = heap(H); tagged(obj(normals(m), stoop.mat('petal', attr='col', rough=.9, sss=.1), 'petal'), m)
def flicker(at, h=.40, seed=3):
    """A candle flame cut out of felt: orange, a yellow one sewn on either side of it, a stitch all the way round. The mesh only."""
    g = np.random.default_rng(seed); at = V(*at); L = []
    def leaf(h, w, z0, th, y0, c, lean, K=26, M=9):   # half as many rows again as anybody needs, so that the wool can be uneven
        u = np.linspace(0, 1, K); half = w * np.sin(np.pi * np.clip(u, 0, 1) ** .62) ** .92 * (1 - .28 * u) + .002; mid = lean * (u ** 1.7 - .55 * np.sin(np.pi * u) * u); s = np.linspace(-1, 1, M); o = []
        for sg in (1, -1):
            x = mid[:, None] + half[:, None] * s; z = z0 + sg * th * np.sqrt(np.clip(1 - np.abs(s) ** 5, 0, 1))[None] * np.minimum(1, np.minimum(u, 1 - u) * 14 + .12)[:, None] + g.normal(0, th * .10, (K, M)); y = y0 + h * np.repeat(u[:, None], M, 1); q = np.stack([x, y, z], -1).reshape(-1, 3); r = np.arange(K - 1)[:, None] * M + np.arange(M - 1); r = r.ravel(); f = np.concatenate([np.stack([r, r + 1, r + M + 1], 1), np.stack([r, r + M + 1, r + M], 1)]); f = f if sg > 0 else f[:, ::-1]
            fleck = 1 + .16 * g.normal(0, 1, len(q)).clip(-1.6, 1.6); edge = np.repeat((1 - .30 * np.abs(s) ** 6)[None], K, 0).ravel(); o.append(dict(p=q, n=q * 0, i=f, c=np.ones((len(q), 3)) * V(*c) * (fleck * edge * (.86 + .22 * np.repeat(u, M)))[:, None]))
        L.extend(o); return lambda v, e: (np.interp(v, u, mid) + e * np.interp(v, u, half), y0 + h * v)
    leaf(h, .105, 0, .020, 0, (.74, .150, .008), .050); at_ = leaf(h * .60, .060, .021, .013, h * .055, (.82, .42, .018), .022); leaf(h * .60, .060, -.021, .013, h * .055, (.82, .42, .018), .022)
    for e in (-.74, .74):
        for v in np.arange(.10, .86, .125):   # one big stitch after another, in darker thread
            (x0, y0), (x1, y1) = at_(v, e), at_(v + .068, e); q = tube(np.array([[x0, y0, .031], [(x0 + x1) / 2, (y0 + y1) / 2, .0385], [x1, y1, .031]]), .0050, 6); L.append(dict(p=q['p'], n=q['p'] * 0, i=q['i'], c=np.ones((len(q['p']), 3)) * V(.50, .070, .006)))
    m = stoop.join(L); m['p'] = m['p'] + at; return normals(m)
def flame(at, h=.40): return obj(flicker(at, h), stoop.mat('petal', attr='col', rough=.9, sss=.1), 'petal')
def wall():
    """A low padded wall hides where the friends end, as on any puppet stage; a trough of felt flowers on top."""
    TEAL, OCHRE, WINE, TAN = (.075, .200, .170), (.52, .300, .070), (.260, .045, .048), (.40, .215, .085); W = lambda c: tuple(np.array(c) * G.uniform(.90, 1.08))
    for k in range(6): y = -2.62 + .66 * k; block((-11.25, y - .325, 2.25), (-.95, y + .325, 2.58), fleece(W(TEAL)), .12); [stitches(np.linspace(V(x, y - .16, 2.582), V(x + .001, y + .16, 2.582), 4), thread(TEAL), .11) for x in np.arange(-10.9, -1.0, .93)] if k > 2 else None
    pillow((-11.3, .98, 2.10), (-.90, 1.16, 2.78), fleece(OCHRE), .22, (150, 14), sew=False); stitches(np.linspace(V(-11.2, 1.07, 2.775), V(-1.0, 1.07, 2.775), 60), thread(OCHRE), .17); [(pillow((x - .17, -2.4, 2.50), (x + .17, 1.0, 2.72), fleece(WINE), .22, (40, 30), sew=False), [stitches(np.linspace(V(x + e, -.2, 2.715), V(x + e, .92, 2.715), 12), thread(WINE), .15) for e in (-.10, .10)]) for x in (-9.4, -6.9, -2.55, -1.2)]
    pillow((-6.42, 1.12, 2.46), (-2.88, 1.56, 3.16), fleece(TAN), .16, (110, 20), sew=False); [stitches(np.linspace(V(-6.3, y, 3.155), V(-3.0, y, 3.155), 30), thread(TAN), .13) for y in (1.21, 1.47)]; block((-6.30, 1.50, 2.56), (-3.0, 1.575, 3.06), felt((.055, .032, .020)), .02)
    for at, r_, n, h, c, s in (((-5.85, 1.95, 2.82), .52, 105, 6, (.62, .03, .035), 31), ((-4.85, 1.90, 2.80), .55, 110, 6, (.68, .20, .26), 32), ((-3.45, 1.84, 2.80), .42, 75, 4, (.62, .03, .035), 33), ((-.62, 1.78, 2.36), .46, 85, 5, (.66, .24, .30), 34)): geranium(at, r_, n, h, c, s)
    pot((-.62, .80, 2.36), .34, .60, (.38, .125, .055))
    for k in range(9): x0, x1 = -.32 + k * .88, -.32 + (k + 1) * .88; g = lambda x: (x + .30) / 7.9; xm = (x0 + x1) / 2; top = .92 + 2.0 * g(xm) - .16; block((xm - .44, -2.6, 1.99 - .75 * g(xm)), (xm + .44, top, 2.10 - .75 * g(xm)), felt(tuple(np.array(TEAL) * G.uniform(.55, .7))))
    for x, y, z, w, d in ((-7.0, .1, -.6, 1.75, 1.6), (-5.25, -.9, .4, 1.3, 1.2)): block((x - w / 2, -2.6, z - d / 2), (x + w / 2, y, z + d / 2), felt(W(TAN)), .1)   # hassocks under the pots
def wear():
    """Puts the cloth over the carpentry; walls, bricks and floors stay painted scenery."""
    stoop.paint = felt; stoop.beam = beam; stoop.block = block; stoop.pot = pot; stoop.geranium = geranium; stoop.PM.clear(); build = stoop.build; stoop.build = lambda: (build(), wall())
