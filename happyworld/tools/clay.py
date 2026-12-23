"""Soft-toy modelling kit: shapes are signed distance fields, turned into meshes, then sewn with real thread geometry.
Units: 1 = 10 cm. y up, puppets face +z."""
import numpy as np, json, struct
from skimage.measure import marching_cubes

rng = np.random.default_rng(7)
V = lambda *a: np.array(a, dtype=np.float64)
def norm(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ---------- fields
def ell(p, c, r):
    r = V(*r); q = (p - V(*c)) / r; k = np.linalg.norm(q, axis=1); g = np.linalg.norm(q / r, axis=1)
    return k * (k - 1) / np.maximum(g, 1e-6)
def ball(p, c, r): return np.linalg.norm(p - V(*c), axis=1) - r
def cap(p, a, b, ra, rb=None):
    a, b = V(*a), V(*b); rb = ra if rb is None else rb; ab = b - a; t = np.clip(((p - a) @ ab) / max(ab @ ab, 1e-12), 0, 1)
    return np.linalg.norm(p - a - t[:, None] * ab, axis=1) - (ra + (rb - ra) * t)
def box(p, c, h, r=0.05):
    q = np.abs(p - V(*c)) - (V(*h) - r)
    return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(1), 0) - r
def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def rotx(p, a, c=(0, 0, 0)):
    c = V(*c); q = p - c; s, k = np.sin(a), np.cos(a); return np.stack([q[:, 0], q[:, 1] * k - q[:, 2] * s, q[:, 1] * s + q[:, 2] * k], 1) + c
def rotz(p, a, c=(0, 0, 0)):
    c = V(*c); q = p - c; s, k = np.sin(a), np.cos(a); return np.stack([q[:, 0] * k - q[:, 1] * s, q[:, 0] * s + q[:, 1] * k, q[:, 2]], 1) + c
def roty(p, a, c=(0, 0, 0)):
    c = V(*c); q = p - c; s, k = np.sin(a), np.cos(a); return np.stack([q[:, 0] * k + q[:, 2] * s, q[:, 1], -q[:, 0] * s + q[:, 2] * k], 1) + c

_L = rng.random((32, 32, 32))
def noise(p, f=1.0, seed=0):
    q = p * f + seed * 7.31 + 100; i = np.floor(q).astype(int); t = q - i; t = t * t * (3 - 2 * t); i &= 31; j = (i + 1) & 31; o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                w = (t[:, 0] if a else 1 - t[:, 0]) * (t[:, 1] if b else 1 - t[:, 1]) * (t[:, 2] if c else 1 - t[:, 2])
                o = o + w * _L[(j if a else i)[:, 0], (j if b else i)[:, 1], (j if c else i)[:, 2]]
    return o * 2 - 1
def fbm(p, f=1.0, seed=0, n=3): return sum(noise(p, f * 2 ** k, seed + k) / 2 ** k for k in range(n)) / 1.75

def grad(f, p, e=.004):
    g = np.stack([f(p + V(*(e if i == k else 0 for i in range(3)))) - f(p - V(*(e if i == k else 0 for i in range(3)))) for k in range(3)], 1)
    return g / (2 * e)
def onto(f, p, it=5):
    for _ in range(it):
        g = grad(f, p); p = p - f(p)[:, None] * g / np.maximum((g * g).sum(1, keepdims=True), .2)
    return p

# ---------- meshes: dict(p, n, i, + per-vertex extras)
def mesh(f, lo, hi, h, relax=3, keep=1.0):
    lo, hi = V(*lo), V(*hi); n = np.ceil((hi - lo) / h).astype(int) + 1
    ax = [lo[k] + np.arange(n[k]) * h for k in range(3)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3)
    d = np.concatenate([f(G[s:s + 400000]) for s in range(0, len(G), 400000)]).reshape(n)
    p, i, _, _ = marching_cubes(d, 0, spacing=(h, h, h)); p = p + lo; i = i[:, ::-1].astype(np.int64)
    for _ in range(relax):   # even out the slivers marching cubes leaves, then settle back on the surface
        s = np.zeros_like(p); c = np.zeros(len(p))
        for a, b in ((0, 1), (1, 2), (2, 0)):
            np.add.at(s, i[:, a], p[i[:, b]]); np.add.at(s, i[:, b], p[i[:, a]]); np.add.at(c, i[:, a], 1); np.add.at(c, i[:, b], 1)
        p = onto(f, p * .35 + .65 * s / c[:, None], 2)
    if keep < 1:   # spend triangles where the face is, not on the back
        import fast_simplification as fs; q, j = fs.simplify(p.astype('f4'), i.astype('i4'), 1 - keep, agg=4); p, i = onto(f, q.astype(float), 2), j.astype(np.int64)
    nrm = norm(grad(f, p)); fn = np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]])
    if (fn * nrm[i[:, 0]]).sum() < 0: i = i[:, ::-1]
    return dict(p=p, n=nrm, i=i)
def normals(m):
    p, i = m['p'], m['i']; fn = np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]); n = np.zeros_like(p)
    for k in range(3): np.add.at(n, i[:, k], fn)
    m['n'] = norm(n); return m
def join(ms):
    ms = [m for m in ms if m is not None and len(m['p'])]; o = {}; b = 0; I = []
    keys = set().union(*[m.keys() for m in ms]) - {'i'}
    for m in ms: I.append(m['i'] + b); b += len(m['p'])
    for k in keys:
        w = next(m[k].shape[1:] for m in ms if k in m)
        o[k] = np.concatenate([m[k] if k in m else (np.ones if k == 'c' else np.zeros)((len(m['p']),) + w) for m in ms])
    o['i'] = np.concatenate(I); return o
def paint(m, c): m['c'] = np.broadcast_to(V(*c), m['p'].shape).copy(); return m
def move(m, t=(0, 0, 0), R=None, s=1.0):
    m = dict(m); p = m['p'] * (V(*s) if np.ndim(s) else s); n = m['n']
    if R is not None: p = p @ R.T; n = n @ R.T
    m['p'] = p + V(*t); m['n'] = norm(n); return m
def frame(z, up=(0, 1, 0)):
    """Rotation whose third column is z."""
    z = norm(V(*z)); x = np.cross(V(*up), z); x = norm(x) if np.linalg.norm(x) > 1e-4 else V(1, 0, 0); return np.stack([x, np.cross(z, x), z], 1)
def sphere(r, c=(0, 0, 0), a=32, b=20, z0=-1.0, z1=1.0, wob=0.0):
    """Sphere (or a cap of it, between heights z0..z1 along +z)."""
    t = np.linspace(np.arccos(z1), np.arccos(z0), b + 1); f = np.linspace(0, 2 * np.pi, a + 1); T, F = np.meshgrid(t, f, indexing='ij')
    if wob: T = T * (1 + wob * (np.sin(F * 3 + 1) * .5 + np.sin(F * 5 + 2) * .3 + np.sin(F * 2) * .4) * (T / t[-1]))
    n = np.stack([np.sin(T) * np.cos(F), np.sin(T) * np.sin(F), np.cos(T)], -1).reshape(-1, 3)
    return dict(p=n * r + V(*c), n=n, i=quads(b + 1, a + 1), uv=np.stack([F / 2 / np.pi, T / np.pi], -1).reshape(-1, 2))
def quads(R, C, flip=False):
    a = (np.arange(R - 1)[:, None] * C + np.arange(C - 1)).ravel(); q = np.stack([a, a + C, a + 1, a + 1, a + C, a + C + 1], 1).reshape(-1, 3); return q[:, ::-1] if flip else q
def tube(pts, r, k=6, close=False, taper=False, uvk=1.0, flat=1.0, up=None):
    pts = np.asarray(pts, float); n = len(pts); t = norm(np.gradient(pts, axis=0)) if not close else norm(np.roll(pts, -1, 0) - np.roll(pts, 1, 0))
    r = np.broadcast_to(np.asarray(r, float), (n,)).copy()
    if taper: r[0] *= .15; r[-1] *= .15
    u = V(.31, .9, .27) if up is None else V(*up); N = []
    for j in range(n):
        u = u - t[j] * (u @ t[j]); u = u / max(np.linalg.norm(u), 1e-6); N.append(u)
    N = np.array(N); B = np.cross(t, N)
    if close: pts, N, B, r = [np.concatenate([x, x[:1]]) for x in (pts, N, B, r)]; n += 1
    a = np.linspace(0, 2 * np.pi, k + 1); d = N[:, None] * np.cos(a)[None, :, None] * flat + B[:, None] * np.sin(a)[None, :, None]
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))])
    uv = np.stack(np.broadcast_arrays(a[None] / 2 / np.pi, L[:, None] * uvk), -1).reshape(-1, 2)
    m = dict(p=(pts[:, None] + d * r[:, None, None]).reshape(-1, 3), n=norm(d.reshape(-1, 3)), i=quads(n, k + 1, True), uv=uv); return m
def slab(w, h, d, r=.03, wob=0.0, seg=6):
    """A cut piece of wood or card: box with softened edges, front +z."""
    f = lambda p: box(p, (0, 0, 0), (w / 2, h / 2, d / 2), r) + (wob * noise(p, 2.1, 5) if wob else 0)
    q = min(w, h, d) / 2.2; return mesh(f, (-w / 2 - .06, -h / 2 - .06, -d / 2 - .06), (w / 2 + .06, h / 2 + .06, d / 2 + .06), max(q, .02), 1)

# ---------- sewing
def lay(f, P, lift=0.0):
    P = onto(f, np.asarray(P, float)); return P + norm(grad(f, P)) * lift
def stitch(f, a, b, r=.018, h=.03, seg=5):
    """One stitch: goes into the cloth at a, arches over, dips at b."""
    t = np.linspace(0, 1, seg + 2)[:, None]; P = lay(f, V(*a) * (1 - t) + V(*b) * t); n = norm(grad(f, P)); P = P + n * (np.sin(t * np.pi) ** .6 * h - .014); return tube(P, r * (.75 + .25 * np.sin(t[:, 0] * np.pi)), 6, uvk=5)
def walk(P, step):
    """Points at even spacing along a polyline."""
    P = np.asarray(P, float); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); s = np.linspace(0, L[-1], max(2, int(round(L[-1] / step)) + 1)); return np.stack([np.interp(s, L, P[:, k]) for k in range(3)], 1)
def running(f, P, ln=.13, gap=.07, r=.018, c=(1, 1, 1), jit=.02, h=.03):
    P = walk(lay(f, P), .02); o = []; k = 0; s = .02
    while k < len(P) - 3:
        l = max(3, int((ln * rng.uniform(.75, 1.2)) / s)); e = min(k + l, len(P) - 1); j = rng.normal(0, jit, (2, 3)); o.append(paint(stitch(f, P[k] + j[0], P[e] + j[1], r, h), V(*c) * rng.uniform(.86, 1.08))); k = e + max(1, int(gap * rng.uniform(.7, 1.4) / s))
    return join(o)
def smooth(P, n=8):
    P = np.array(P, float)
    for _ in range(n): P[1:-1] = P[1:-1] * .4 + .3 * (P[:-2] + P[2:])
    return P
def whip(f, P, wide=.1, step=.13, r=.017, c=(1, 1, 1), slant=.5, h=.035, cross=False):
    """Stitches straddling a seam."""
    P = walk(lay(f, P), step); o = []; n = norm(grad(f, P)); t = norm(np.gradient(P, axis=0)); s = np.cross(n, t)
    for k in range(len(P)):
        w = wide * rng.uniform(.75, 1.2); q = slant * rng.uniform(.5, 1.3) * step
        o.append(paint(stitch(f, P[k] - s[k] * w - t[k] * q, P[k] + s[k] * w + t[k] * q, r, h), V(*c) * rng.uniform(.86, 1.08)))
        if cross: o.append(paint(stitch(f, P[k] - s[k] * w + t[k] * q, P[k] + s[k] * w - t[k] * q, r, h * 1.5), V(*c) * rng.uniform(.86, 1.08)))
    return join(o)
def applique(f, c, R, d=(0, 0, 1), thick=.035, rings=9, seg=40, wob=.05, seed=1):
    """A piece of cloth laid on the body: a wobbly disc (radius R or (Rx,Ry)) around c, facing d. Returns mesh and its rim."""
    M = frame(d); R = (R, R) if np.isscalar(R) else R; a = np.linspace(0, 2 * np.pi, seg + 1); w = 1 + wob * (np.sin(a * 2 + seed) + .6 * np.sin(a * 3 + seed * 2.3) + .4 * np.sin(a * 5 + seed * 5))
    rr = np.concatenate([np.linspace(0, 1, rings), [1.0]]); up = np.concatenate([np.full(rings - 2, 1.), [.96, .7, -.4]]) * thick
    q = np.stack([rr[:, None] * w * np.cos(a) * R[0], rr[:, None] * w * np.sin(a) * R[1], np.zeros((len(rr), seg + 1))], -1).reshape(-1, 3) @ M.T + V(*c)
    q = onto(f, q); n = norm(grad(f, q)); p = q + n * np.repeat(up, seg + 1)[:, None]
    return normals(weld(dict(p=p, n=n, i=quads(len(rr), seg + 1)))), q.reshape(len(rr), seg + 1, 3)[-2]
def weld(m, e=1e-5):
    k = np.round(m['p'] / e).astype(np.int64); _, a, b = np.unique(k, axis=0, return_index=True, return_inverse=True); b = b.ravel()
    o = {q: v[a] for q, v in m.items() if q != 'i'}; i = b[m['i']]; o['i'] = i[(i[:, 0] != i[:, 1]) & (i[:, 1] != i[:, 2]) & (i[:, 2] != i[:, 0])]; return o
def button(R=.3, d=.09, holes=4, seed=0):
    def f(p):
        r = np.hypot(p[:, 0], p[:, 1]); a = np.maximum(r - R + .03, np.abs(p[:, 2]) - d / 2 + .03); a = np.minimum(np.maximum(a, 0), 9) + np.minimum(a, 0) - .03
        dish = np.hypot(np.maximum(r - R * .68, 0), p[:, 2] - d * .75) - .055 * R / .3
        a = smax(a, -dish, .02)
        for k in range(holes):
            t = 2 * np.pi * k / holes + .78; a = smax(a, .042 * R / .3 - np.hypot(p[:, 0] - np.cos(t) * R * .27, p[:, 1] - np.sin(t) * R * .27), .012)
        return a
    return mesh(f, (-R - .05, -R - .05, -d), (R + .05, R + .05, d), max(.011, R * .05), 1)
def button_thread(R=.3, d=.09, c=(1, 1, 1)):
    o = []; q = R * .27
    for (a, b) in ((0, 2), (1, 3)):
        for j in range(3):
            ta, tb = 2 * np.pi * a / 4 + .78, 2 * np.pi * b / 4 + .78; s = np.linspace(0, 1, 7)[:, None]; A = V(np.cos(ta) * q, np.sin(ta) * q, 0) + rng.normal(0, .008, 3); B = V(np.cos(tb) * q, np.sin(tb) * q, 0) + rng.normal(0, .008, 3)
            P = A * (1 - s) + B * s; P[:, 2] = np.sin(s[:, 0] * np.pi) ** .5 * (d * .32 + .012 * j) - .01; o.append(paint(tube(P, .013 * R / .3, 5, uvk=6), V(*c) * rng.uniform(.85, 1.05)))
    return join(o)

# ---------- shading data
def shade(m, f, k=1.0, r=.5):
    """How much open air each point sees, from the field itself."""
    o = np.zeros(len(m['p']))
    for j in range(1, 6): d = r * j / 5; o += (d - np.clip(f(m['p'] + m['n'] * d), -9, d)) / d / 5
    m['ao'] = np.clip(1 - o * k, .08, 1); return m

# ---------- file: a JSON header, then tightly packed arrays
class Pack:
    def __init__(s): s.head = dict(puppets={}); s.b = bytearray()
    def put(s, a): 
        while len(s.b) % 4: s.b.append(0)
        o = len(s.b); s.b += a.tobytes(); return o
    def add(s, name, bones, parts, hair=()):
        J = [b[0] for b in bones]; P = dict(bones=[dict(n=b[0], p=(J.index(b[1]) if b[1] else -1), at=[round(float(x), 4) for x in b[2]]) for b in bones], parts=[])
        lo = np.min([m['p'].min(0) for _, m, _ in parts], 0) - 1e-3; hi = np.max([m['p'].max(0) for _, m, _ in parts], 0) + 1e-3; P['lo'] = [float(x) for x in lo]; P['hi'] = [float(x) for x in hi]; G = {}
        for mat, m, w in parts:
            m = dict(m); N = len(m['p']); W = np.zeros((N, len(J)))
            if isinstance(w, str): W[:, J.index(w)] = 1
            else: [W.__setitem__((slice(None), J.index(k)), v) for k, v in w(m['p']).items() if k]
            W = np.maximum(W, 0); W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
            if W.shape[1] < 4: W = np.pad(W, ((0, 0), (0, 4 - W.shape[1])))
            q = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, q, 1); w4 /= w4.sum(1, keepdims=True); wq = np.round(w4 * 255).astype(int); wq[:, 0] += 255 - wq.sum(1); q[wq == 0] = 0
            c = np.clip(m.get('c', np.ones((N, 3))), 0, 1.6) / 1.6; aux = np.stack([m.get('ao', np.ones(N)), m.get('fz', np.ones(N)), m.get('gl', np.zeros(N)), m.get('id', np.zeros(N))], 1)
            g = G.setdefault(mat, dict(p=[], n=[], c=[], x=[], j=[], w=[], uv=[], i=[], b=0)); g['i'].append(m['i'] + g['b']); g['b'] += N
            g['p'].append(np.round((m['p'] - lo) / (hi - lo) * 65535).astype('<u2')); g['n'].append(np.round(m['n'] * 127).astype('i1')); g['c'].append(np.round(np.sqrt(c) * 255).astype('u1')); g['x'].append(np.round(np.clip(aux, 0, 1) * 255).astype('u1')); g['j'].append(q.astype('u1')); g['w'].append(wq.astype('u1')); g['uv'].append(m.get('uv', np.zeros((N, 2))).astype('<f4'))
        for mat, g in G.items():
            N = g['b']; wide = N > 65535; i = np.concatenate(g['i']).ravel(); d = dict(mat=mat, n=N, k=int(i.size), wide=wide)
            for k in 'pncxjw': d['nn' if k == 'n' else k] = s.put(np.concatenate(g[k]))
            uv = np.concatenate(g['uv']); d['uv'] = s.put(uv) if np.abs(uv).max() > 0 else -1; d['i'] = s.put(i.astype('<u4' if wide else '<u2')); 
            P['parts'].append(d)
        P['hair'] = []
        for h in hair: g = h['g']; a, b = g.reshape(-1, 3).min(0), g.reshape(-1, 3).max(0); P['hair'].append(dict(n=g.shape[0], k=g.shape[1], lo=a.tolist(), hi=b.tolist(), g=s.put(np.round((g - a) / (b - a) * 65535).astype('<u2')), c=s.put(np.round(np.sqrt(np.clip(h['c'], 0, 1)) * 255).astype('u1')), per=h['n'], w=h['w'], s=h['s'], f=h['f'], tip=h['tip'], bone=J.index(h['bone'])))
        s.head['puppets'][name] = P; print(f"{name:8s} bones {len(J):2d} parts {len(parts):2d} verts {sum(x['n'] for x in P['parts']):6d} tris {sum(x['k'] for x in P['parts']) // 3:6d}", flush=True)
    def save(s, path):
        h = json.dumps(s.head, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(path, 'wb').write(struct.pack('<4sI', b'HLW1', len(h)) + h + bytes(s.b)); print(path, (len(h) + len(s.b)) // 1024, 'KB')
