"""What shows when they are turned round, and what the wardrobe does last: necks that go up into the head, knitted neckbands,
buttons with holes in them and thread through the holes, braces that cross behind and are fastened, shirts that stay under their jackets.
usage: python tools/turned.py game/3d [who ...]     once, after tools/dress.py (and tools/guests.py)"""
import sys, json
D, WHO = sys.argv[1], sys.argv[2:] or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu', 'dani']; sys.argv = [sys.argv[0], D, 'none']
from live import *
from pack import un as unz
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d as gf
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
import sew
from heads import load, pieces, z_, outward, outward_tube, shade, cutting, F
from guests import pack, cat, band
q32 = lambda x: np.clip(np.round(np.asarray(x) / 4 * 32767), -32767, 32767).astype('<i2')
def ring(P):   # rows of closed rounds, R x C x 3
    R_, C_ = P.shape[:2]; j = np.arange(C_); jn = (j + 1) % C_; r = np.arange(R_ - 1)[:, None] * C_; return normals(dict(p=P.reshape(-1, 3), i=np.concatenate([np.stack([r + j, r + C_ + j, r + jn], -1).reshape(-1, 3), np.stack([r + jn, r + C_ + j, r + C_ + jn], -1).reshape(-1, 3)])))
def lathe(prof, seg, c, B):   # prof: radius, height, from the middle outwards; the middle is one point
    a = np.linspace(0, 2 * np.pi, seg + 1)[:-1]; q = np.concatenate([[[0, 0, prof[0][1]]]] + [np.stack([np.cos(a) * r, np.sin(a) * r, a * 0 + h], 1) for r, h in prof[1:]]); j = np.arange(seg); jn = (j + 1) % seg; i = [np.stack([j * 0, 1 + j, 1 + jn], 1)]
    for r in range(len(prof) - 2): o = 1 + r * seg; i.append(np.concatenate([np.stack([o + j, o + seg + j, o + jn], 1), np.stack([o + jn, o + seg + j, o + seg + jn], 1)]))
    return outward(normals(dict(p=q @ B.T + c, i=np.concatenate(i))), c - B[:, 2] * .05)
def axes(N, x=(1, 0, 0)): N = norm(V(*N)); X = norm(V(*x) - N * (V(*x) @ N)); return np.stack([X, np.cross(N, X), N], 1)
def cord(P, r, k=7, close=False):
    g = tube(P, r, k, close=close); Q = np.r_[P, P[:1]] if close else P; return outward_tube(normals(dict(p=g['p'], i=g['i'])), Q, len(g['p']) // len(Q))
class Bench:
    def __init__(s, n, late=False):
        s.n = n; s.f = f'{D}/{n}.json'; s.J = json.load(open(s.f)); assert late or not s.J.get('turned'), 'finished already'; s.a, s.ix = load(s.J); s.P = s.a['p'] / 32767. * 4; s.k = pieces(s.a, s.ix); s.size = np.bincount(s.k); s.names = [m['name'] for m in s.J['mats']]; s.hd = np.isin(s.a['b'][:, 0], (2, 3, 10, 11)); s.gone = np.zeros(len(s.a), bool); s.parts = []; H, _, R, g = cutting(n); s.H, s.R, s.C = H, R, V(*s.J['C'])
        # the head as it is with the mouth shut, and as it is with the mouth open, both where they stand on the shoulders
        h = np.isin(s.a['b'][:, 0], (2, 3)); q = s.P[h]; b, w = s.a['b'][h], s.a['w'][h] / 255.; jw = np.where(b == 3, w, 0).sum(1); pv = s.J['jaw']['piv']; t = -s.J['jaw']['ang'] * jw; y, z = q[:, 1] - pv[1], q[:, 2] - pv[2]; new = np.cumsum(h) - 1; s.htri = new[s.ix[h[s.ix].all(1)]]; s.shut = np.stack([q[:, 0], pv[1] + y * np.cos(t) - z * np.sin(t), pv[2] + y * np.sin(t) + z * np.cos(t)], 1) @ R.T + s.C; s.open = q @ R.T + s.C
    def of(s, name, least=0, most=10 ** 9): return ~s.hd & (s.a['m'] == s.names.index(name)) & (s.size[s.k] >= least) & (s.size[s.k] <= most)
    def tree(s, on, P=None): return BVHTree.FromPolygons([tuple(v) for v in (s.P if P is None else P)], [tuple(int(v) for v in t) for t in s.ix[on[s.ix].all(1)]])
    def cloth(s, on): f = s.ix[on[s.ix].all(1)]; u, w = np.unique(s.a['p'], axis=0, return_inverse=True); g = w.ravel()[f]; g = g[(g[:, 0] != g[:, 1]) & (g[:, 1] != g[:, 2]) & (g[:, 0] != g[:, 2])]; v, j = np.unique(g, return_inverse=True); q = dict(p=u[v] / 32767. * 4, i=j.reshape(-1, 3)); n = sew.normals(q['p'], q['i']); return q if ((n * (q['p'] - V(0, 1.6, 0)) * V(1, 0, 1)).sum(1)).mean() > 0 else dict(q, i=q['i'][:, ::-1])
    def mat(s, name, base, **k):
        s.J['mats'].append(dict(dict(base=list(base), coat=0, linked=False, metal=0, name=name, rough=.8, sheen=0, spec=.25, sss=0), **k)); s.names.append(name + '+'); assert len(s.names) <= 16; return len(s.names) - 1
    def put(s, m, mat, like, c=1., tag='', **k):   # it moves with the cloth it is sewn to
        n = len(m['p']); j = cKDTree(s.P[like]).query(m['p'])[1]; w = np.flatnonzero(like)[j]; o = dict(p=m['p'], n=m['n'], i=m['i'], m=mat if isinstance(mat, (int, np.integer)) else s.names.index(mat), c=np.broadcast_to(np.asarray(c, float), (n, 3)), b=s.a['b'][w].astype(int), w=s.a['w'][w] / 255., tag=tag); o.update(k)
        if tag in ('button', 'stitch', 'hole'):   # these are stiff: the whole piece goes with the place it is sewn to
            g = connected_components(coo_matrix((np.ones(len(o['i']) * 2), (np.r_[o['i'][:, 0], o['i'][:, 1]], np.r_[o['i'][:, 1], o['i'][:, 2]])), (n, n)), False)[1]; c_ = np.stack([np.bincount(g, o['p'][:, d]) for d in range(3)], 1) / np.bincount(g)[:, None]; v = np.flatnonzero(like)[cKDTree(s.P[like]).query(c_.mean(0)[None] if tag == 'button' or len(c_) < 8 and tag == 'hole' else c_)[1]]; v = np.full(len(c_), v[0]) if len(v) == 1 else v; o['b'] = s.a['b'][v[g]].astype(int); o['w'] = s.a['w'][v[g]] / 255.
        s.parts.append(o); return o
    def done(s):
        a, ix = s.a, s.ix; keep = ~s.gone; body = ~s.hd & keep; V0 = [s.P, s.shut]; I0 = [ix[body[ix].all(1)], s.htri + len(s.P)]; o = len(s.P) + len(s.shut)
        for q in s.parts: V0.append(q['p']); I0.append(q['i'] + o); o += len(q['p'])
        if not s.parts: new = np.cumsum(keep) - 1; s.J['turned'] = True; a, ix = pack(s.J, a[keep], new[ix[keep[ix].all(1)]], []); json.dump(s.J, open(s.f, 'w')); print(s.n, 'verts', len(a), 'tris', len(ix)); return   # only things taken away
        tris = (np.concatenate(V0), np.concatenate(I0)); at = np.concatenate([q['p'] for q in s.parts]); nn = np.concatenate([q['n'] for q in s.parts]); ao = np.clip(.06 + .94 * shade(at, nn, tris, None, 44, 1.1), 0, 1); o = 0
        for q in s.parts:
            m = len(q['p']); v = ao[o:o + m]; o += m; i = q['i']; e = np.concatenate([i[:, [0, 1]], i[:, [1, 2]], i[:, [2, 0]]]); t = v * 2; c = np.full(m, 2.); [(np.add.at(t, e[:, u], v[e[:, 1 - u]]), np.add.at(c, e[:, u], 1)) for u in (0, 1)]; q['ao'] = t / c * q.get('dim', 1.)
        new = np.cumsum(keep) - 1; ix = new[ix[keep[ix].all(1)]]; a = a[keep]; J = s.J; a, ix = pack(J, a, ix, s.parts); J['turned'] = True; json.dump(J, open(s.f, 'w')); print(s.n, 'verts', len(a), 'tris', len(ix), 'mats', len(J['mats']), {t: sum(len(q['p']) for q in s.parts if q['tag'] == t) for t in dict.fromkeys(q['tag'] for q in s.parts)}, flush=True)
# ---------------------------------------------------------------- the neck
def neck(s, R0, C_=44, rows=17):
    """The sleeve the hand goes up: as wide as the collar allows, and on up into the head, where nobody sees it end."""
    P, a = s.P, s.a; rad = np.hypot(P[:, 0], P[:, 2] - .03); old = ~s.hd & (a['m'] == 0) & (rad < .62) & (P[:, 1] > 2.15); c = np.median((a['c'][old] / 255.) ** 2, 0); s.gone |= old; near = ~s.hd & ~s.gone & (rad < .9) & (P[:, 1] > 2.0); T = s.tree(near); th = np.linspace(0, 2 * np.pi, C_ + 1)[:-1]; ys = np.linspace(2.10, 2.86, 39); lim = np.full((len(ys), C_), 9.)
    for q in s.parts: T2 = BVHTree.FromPolygons([tuple(v) for v in q['p']], [tuple(int(v) for v in t) for t in q['i']]); lim = np.minimum(lim, [[(T2.ray_cast(mathutils.Vector((0, y, .03)), mathutils.Vector((np.sin(t), 0, np.cos(t))), 1.)[3] or 9.) for t in th] for y in ys])
    lim = np.minimum(lim, [[(T.ray_cast(mathutils.Vector((0, y, .03)), mathutils.Vector((np.sin(t), 0, np.cos(t))), 1.)[3] or 9.) for t in th] for y in ys]); l2 = lim.copy()
    for d in (-1, 1): l2 = np.minimum(l2, np.roll(lim, d, 1)); l2[1:] = np.minimum(l2[1:], lim[:-1]); l2[:-1] = np.minimum(l2[:-1], lim[1:])
    l2 = np.maximum(l2 - .015, .16); r = np.minimum(l2, R0)
    for _ in range(12): r = np.minimum(gf(gf(r, 1.6, axis=1, mode='wrap'), 1.3, axis=0, mode='nearest'), l2)
    K = BVHTree.FromPolygons([tuple(v) for v in s.shut], [tuple(int(v) for v in t) for t in s.htri]); ytop = np.zeros(C_)
    for j, t in enumerate(th): h = K.ray_cast(mathutils.Vector((np.sin(t) * R0, 1.7, .03 + np.cos(t) * R0)), mathutils.Vector((0, 1, 0)), 3)[0]; ytop[j] = (h[1] if h else 2.6) + .095
    ytop = gf(ytop, 2., mode='wrap'); v = np.linspace(0, 1, rows)[:, None] ** .9; Y_ = 2.14 + (ytop - 2.14) * v; from scipy.ndimage import map_coordinates; r2 = map_coordinates(np.c_[r, r[:, :1]], [(Y_ - ys[0]) / (ys[1] - ys[0]), np.broadcast_to(np.arange(C_), Y_.shape)], order=1, mode='nearest'); X, Z = np.sin(th) * r2, .03 + np.cos(th) * r2; q = np.stack([X, Y_, Z], -1); f = .007 * noise(q.reshape(-1, 3) * V(1.5, 7, 1.5), 1.0, 4).reshape(Y_.shape) - .004; q = q + np.stack([np.sin(th) * f, f * 0, np.cos(th) * f], -1); m = outward_ring(ring(q)); y = m['p'][:, 1]; up = ss(2.40, 2.60, y); yt = np.tile(ytop, rows); s.parts.append(dict(p=m['p'], n=m['n'], i=m['i'], m=0, c=np.ones_like(m['p']) * c * (1 + .05 * noise(m['p'], 6, 3))[:, None], fur=np.where((y > yt - .055) | (y < 2.30), .03, 1.), b=np.tile([1, 12], (len(y), 1)), w=np.stack([1 - up, up], 1), tag='neck', dim=1 - .42 * ss(-.26, -.03, y - yt))); print(s.n, 'neck r', r2[8:].min().round(2), r2[8:].max().round(2), 'top', ytop.min().round(2), ytop.max().round(2))
def outward_ring(m): return m if (m['n'] * m['p'] * V(1, 0, 1)).sum(1).mean() > 0 else dict(m, i=m['i'][:, ::-1], n=-m['n'])
# ---------------------------------------------------------------- needlework
def loop_at(q, pick):   # the open edge that lies nearest to a place
    L = sew.loops(q['i'], 12); return min(L, key=lambda l: np.linalg.norm(q['p'][l].mean(0) - V(*pick)))
def neckband(s, on, mat, half=.036, thick=.0135, pitch=.040, amp=.30, off=.55, up=.008, st=None, c=1., pick=(0, 2.45, .04), gather=0., tag='band', even=.12, part=None, loop=None, flat=False):
    """A ribbed band knitted on to the neck of a shirt; with gather it is a plain band, a little drawn up by its thread."""
    q = s.cloth(on); L = loop_at(q, pick) if loop is None else loop(q); P, N = sew.edge(q, L, half * off, up) if loop is None else inset(q, L, off, up); t, T = sew.arc(P); per = 4 if not gather else 1; m = int(T / pitch) * 4 if not gather else int(T / .016); u = np.arange(m) * T / m; I = lambda A: np.stack([np.interp(u, np.r_[t, T], np.r_[A[:, k], A[:1, k]]) for k in range(3)], 1); P, N = sew.even(I(P), even), norm(sew.even(I(N), .12)); T_ = norm(np.roll(P, -1, 0) - np.roll(P, 1, 0)); x = np.cross(N, T_); k = 9 if flat else 11; an = np.linspace(0, 2 * np.pi, k + 1)[:-1]; w = (1 + amp * np.cos(np.arange(m) * np.pi / 2)) if not gather else 1 + gather * noise(np.stack([u * 24, u * 0, u * 0], 1), 1.0, 7); cs = np.sign(np.cos(an)) * np.abs(np.cos(an)) ** .8; sn = np.sin(an); Q = P[:, None] + x[:, None] * (half * cs)[None, :, None] + N[:, None] * (thick * sn[None] * (w[:, None] if not gather else w[:, None] * (1 - .55 * np.abs(cs)[None] ** 3)))[..., None]; m_ = ring(np.concatenate([Q, Q[:1]])); m_ = outward_tube(m_, np.r_[P, P[:1]], k); r_ = np.stack([np.tile(np.minimum(an, 2 * np.pi - an) * half * .75, m + 1), np.repeat(np.where(np.r_[u, T] > T / 2, np.r_[u, T] - T, np.r_[u, T]), k), np.zeros((m + 1) * k)], 1); c = np.asarray(c) * np.ones((len(m_['p']), 3)) * (1 if gather else (.72 + .28 * np.clip((np.repeat(np.r_[w, w[:1]], k) - 1 + amp) / amp, 0, 1)))[:, None] if not gather else c
    if part is not None: ok = np.repeat(np.r_[part(P), part(P)[:1]], k); i_ = m_['i'][ok[m_['i']].all(1)]; u_, inv = np.unique(i_, return_inverse=True); m_ = dict(p=m_['p'][u_], n=m_['n'][u_], i=inv.reshape(-1, 3)); c = np.asarray(c)[u_]; r_ = r_[u_]
    if flat: own = s.J['mats'][s.names.index(mat)]; mat = s.mat('ribs', own['base'], uv=1, **{k_: v_ for k_, v_ in own.items() if k_ not in ('name', 'base', 'uv')})   # knitted on its own, with its own straight rows
    o = s.put(m_, mat, on, c, tag, **({} if st is None else dict(st=np.full(len(m_['p']), st))), **(dict(r=r_) if flat else {})); o['edge'] = (P, N, x); return o
def hem(s, on, sg=.060, pick=None, rings=12):
    """Cuts the ragged edge of a finished garment straight; the corners stay where they are and the cloth beside the edge follows."""
    g = np.flatnonzero(on); u, w = np.unique(s.a['p'][g], axis=0, return_inverse=True); w = w.ravel(); full = np.full(len(s.a), -1); full[g] = w; f = full[s.ix[on[s.ix].all(1)]]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]; p = u / 32767. * 4; D_ = np.zeros_like(p); fix = np.zeros(len(p), bool); far = 0
    for L in sew.loops(f, 12):
        P = p[L]; t, T = sew.arc(P)
        if pick and not pick(P): fix[L] = True; continue
        a0 = sew.even(P, .035); k = max(1, int(len(L) * .13 / max(T, .13))); d1 = norm(np.roll(a0, -k, 0) - a0); d0 = norm(a0 - np.roll(a0, k, 0)); b = ss(40, 75, np.degrees(np.arccos(np.clip((d1 * d0).sum(1), -1, 1)))); b = np.max([np.roll(b, r) for r in range(-k // 2, k // 2 + 1)], 0); b = sew.even(np.repeat(b[:, None], 3, 1), .03)[:, :1]; Q = sew.even(P, sg) * (1 - b) + sew.even(P, .02) * b; D_[L] = Q - P; fix[L] = True; far = max(far, np.linalg.norm(Q - P, axis=1).max())
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); F_ = D_.copy()
    for _ in range(rings): q = np.zeros_like(p); n = np.zeros(len(p)); np.add.at(q, e[:, 0], F_[e[:, 1]]); np.add.at(n, e[:, 0], 1); F_ = np.where(fix[:, None], D_, q / np.maximum(n, 1)[:, None] * .90)
    s.P[g] += F_[w]; s.a['p'][g] = q32(s.P[g]); print(s.n, 'edge cut straight, at most', round(float(far), 3))
def unpick(s, thread, near, r=.13, keep=lambda c: np.zeros(len(c), bool)):
    """Takes out the old stitches that lie along a line."""
    z = np.flatnonzero(~s.hd & (s.a['m'] == thread) & ~s.gone); q, j = np.unique(s.k[z], return_inverse=True); c = np.zeros((len(q), 3)); np.add.at(c, j, s.P[z]); c /= np.bincount(j)[:, None]; out = (cKDTree(near).query(c)[0] < r) & (np.bincount(j) <= 16) & ~keep(c); s.gone[z[out[j]]] = True; return int(out.sum())
def inset(q, L, off, up, step=.018):
    """The line that runs `off` inside an edge, walked over the cloth, round the fold of the hem if there is one."""
    p, i = q['p'], q['i']; Nv = sew.normals(p, i); T = BVHTree.FromPolygons([tuple(v) for v in p], [tuple(int(v) for v in t) for t in i]); P = sew.even(p[L], .02); n = norm(sew.even(Nv[L], .03)); k = max(1, int(np.ceil(off / step)))
    for _ in range(k):
        t = norm(np.roll(P, -2, 0) - np.roll(P, 2, 0)); d = np.cross(n, t); d = norm(d); Q = sew.even(P + d * off / k, .022); h = [T.find_nearest(tuple(v)) for v in Q]; P = np.array([tuple(x[0]) for x in h]); n = norm(sew.even(np.array([Nv[i[x[2]]].mean(0) for x in h]), .025))
    return P + n * up, n
def rows(s, on, thread, off, part, L=.034, gap=.017, r=.0062, high=.0068, up=.004, old=.13, keep=lambda c: np.zeros(len(c), bool)):
    """Rows of stitches along the open edges of a garment, off: how far in each row lies."""
    q = s.cloth(on); n = 0
    for l in sew.loops(q['i'], 30):
        P = q['p'][l]
        if not part(P).any(): continue
        n += unpick(s, thread, P[part(P)], old, keep)
        for k, o in enumerate(off):
            Q, N = inset(q, l, o, up); Q, N = sew.even(Q, .04), norm(sew.even(N, .05)); z = sew.line(Q, N, L=L, gap=gap, r=r, high=high, closed=True, seed=7 * k + len(l), part=part)
            if z is not None: s.put(z, thread, on, 1., 'stitch')
    print(s.n, 'old stitches out', n)
def pits(s, on, turns=14, most=1.45, over=None):
    """Under the arms the cloth was torn apart between the sleeve and the body. Measured in the postures he is seen in (tools/poses.json), and shared out over the cloth around it."""
    A = json.load(open(__file__.replace('turned.py', 'poses.json')))[s.n]; Bn = [np.array(A[k]).reshape(-1, 4, 4) for k in A if k != 'spot']; g = np.flatnonzero(on); u, w = np.unique(s.a['p'][g], axis=0, return_inverse=True); w = w.ravel(); full = np.full(len(s.a), -1); full[g] = w; f = full[s.ix[on[s.ix].all(1)]]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]; p = u / 32767. * 4; n = len(p); W = np.zeros((n, 19)); first = np.zeros(n, int); first[w] = g
    for c in range(4): np.add.at(W, (np.arange(n), s.a['b'][first][:, c]), s.a['w'][first][:, c] / 255.)
    e1, e2 = p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]; l = np.linalg.norm(e1, axis=1) + 1e-9; x = (e1 * e2).sum(1) / l; y = np.linalg.norm(np.cross(e1, e2), axis=1) / l + 1e-9; h = np.c_[p, np.ones(n)]; e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); cnt = np.maximum(np.bincount(e[:, 0], minlength=n), 1)[:, None]
    def stretch(W):
        m = np.zeros(len(f))
        for B in Bn:
            q = np.einsum('nb,bij,ni->nj', W, B[:, :, :3], h); a, b = (q[f[:, 1]] - q[f[:, 0]]) / l[:, None], None; b = (q[f[:, 2]] - q[f[:, 0]] - a * x[:, None]) / y[:, None]; aa, bb, ab = (a * a).sum(1), (b * b).sum(1), (a * b).sum(1); m = np.maximum(m, np.sqrt((aa + bb) / 2 + np.sqrt(((aa - bb) / 2) ** 2 + ab ** 2)))
        return m
    m0 = stretch(W); W0 = W.copy()
    for k in range(turns):
        m = stretch(W); t = np.zeros(n); [np.maximum.at(t, f[:, c], ss(most * .85, most * 1.25, m)) for c in range(3)]
        for _ in range(2): z = t.copy(); np.maximum.at(z, e[:, 0], t[e[:, 1]] * .8); t = z
        for _ in range(2): z = np.zeros_like(W); np.add.at(z, e[:, 0], W[e[:, 1]]); W = W + (z / cnt - W) * (.55 * t)[:, None]
    m1 = stretch(W); o = np.argsort(-W, 1)[:, :4]; v = np.take_along_axis(W, o, 1); v /= v.sum(1, keepdims=True); wi = np.floor(v * 255).astype(int); wi[:, 0] += 255 - wi.sum(1); s.a['b'][g] = o[w]; s.a['w'][g] = wi[w]; print(s.n, 'torn', int((m0 > 2).sum()), '->', int((m1 > 2).sum()), 'worst', round(float(m0.max()), 1), '->', round(float(m1.max()), 1))
    # what is sewn on there goes with it: pockets lie on the cloth and move as it does, buttons and stitches are stiff
    T = BVHTree.FromPolygons([tuple(v) for v in p], [tuple(int(v) for v in t) for t in f]); z = np.flatnonzero(~s.hd & ~on & ~s.gone); big = s.size[s.k[z]] > 1000; WZ = np.zeros((len(z), 19)); [np.add.at(WZ, (np.arange(len(z)), s.a['b'][z][:, c]), s.a['w'][z][:, c] / 255.) for c in range(4)]
    def at(q, far):
        l, _, t, d = T.find_nearest(tuple(q), far)
        if l is None: return None
        a, b, c = p[f[t]]; v0, v1, v2 = b - a, c - a, np.array(l) - a; d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1; k = max(d00 * d11 - d01 * d01, 1e-12); v = (d11 * d20 - d01 * d21) / k; u_ = (d00 * d21 - d01 * d20) / k; return (1 - v - u_) * W[f[t][0]] + v * W[f[t][1]] + u_ * W[f[t][2]]
    todo = np.zeros(len(z), bool)
    for q in np.unique(s.k[z[~big]]):
        m = np.flatnonzero(s.k[z] == q); c = s.P[z[m]].mean(0); d = T.find_nearest(tuple(c), .30)[3]
        if d is None or d > .10: continue
        if len(m) <= 62:   # a button, a stitch
            w_ = at(c, .3); WZ[m] = w_; todo[m] = True
        else:
            r = [at(v, .12) for v in s.P[z[m]]]
            for n_, w_ in zip(m, r):
                if w_ is not None: WZ[n_] = w_; todo[n_] = True
    if over is not None:   # a pinafore or a bib over it: the cloth beside the armhole is drawn up by the sleeve under it, but only half as far
        m = np.flatnonzero(over[z]); r = [at(v, .20) for v in s.P[z[m]]]; ARM = np.arange(4, 10); X = np.array([WZ[k] if w_ is None else w_ for k, w_ in zip(m, r)]); arm = X[:, ARM].sum(1); k = np.where(arm > 0, .32 * ss(0, 1.0, arm) / np.maximum(arm, 1e-9), 0); X[:, ARM] *= k[:, None]; X[:, 1] += 1 - X.sum(1); u2, w2 = np.unique(s.a['p'][z[m]], axis=0, return_inverse=True); w2 = w2.ravel(); Y_ = np.zeros((len(u2), 19)); Y_[w2] = X; new = np.full(len(s.a), -1); new[z[m]] = w2; g2 = new[s.ix[over[s.ix].all(1)]]; e2 = np.concatenate([g2[:, [0, 1]], g2[:, [1, 2]], g2[:, [2, 0]]]); e2 = np.concatenate([e2, e2[:, ::-1]]); c2 = np.maximum(np.bincount(e2[:, 0], minlength=len(u2)), 1)[:, None]
        for _ in range(6): q = np.zeros_like(Y_); np.add.at(q, e2[:, 0], Y_[e2[:, 1]]); Y_ = .5 * Y_ + .5 * q / c2
        WZ[m] = Y_[w2]; todo[m] = True; T3 = cKDTree(s.P[z[m]])
        for q in np.unique(s.k[z[~big]]):   # and the stitches in its edges go with it
            j = np.flatnonzero(s.k[z] == q); d, v = T3.query(s.P[z[j]].mean(0))
            if len(j) <= 62 and d < .06: WZ[j] = Y_[w2[v]]; todo[j] = True
    m = np.flatnonzero(todo); o = np.argsort(-WZ[m], 1)[:, :4]; v = np.take_along_axis(WZ[m], o, 1); v /= v.sum(1, keepdims=True); wi = np.floor(v * 255).astype(int); wi[:, 0] += 255 - wi.sum(1); s.a['b'][z[m]] = o; s.a['w'][z[m]] = wi; print(s.n, 'sewn on', len(np.unique(s.k[z[m]])), 'pieces')
def lineof(P, N, off, up): t = norm(np.gradient(P, axis=0)); x = np.cross(N, t); return P + x * off + N * up
def seamline(s, P, N, mat, like, L=.030, gap=.016, r=.0058, high=.0062, seed=0, closed=False): z = sew.line(P, N, L=L, gap=gap, r=r, high=high, closed=closed, seed=abs(int(seed))); return None if z is None else s.put(z, mat, like, 1., 'stitch')
def button(s, c, N, r, mat, like, hole, thread, kind='shirt', x=(1, .15, 0)):
    """kind shirt: turned, with four holes and thread crossed through them. kind jean: hammered through the denim."""
    B = axes(N, x); c = V(*c)
    if kind == 'jean': s.put(lathe([(0, .34 * r), (.30 * r, .33 * r), (.42 * r, .25 * r), (.54 * r, .25 * r), (.66 * r, .36 * r), (.86 * r, .33 * r), (1. * r, .16 * r), (.98 * r, -.02 * r)], 22, c, B), mat, like, 1., 'button'); return
    s.put(lathe([(0, .13 * r), (.46 * r, .13 * r), (.64 * r, .20 * r), (.80 * r, .32 * r), (.94 * r, .27 * r), (1. * r, .13 * r), (.96 * r, -.04 * r)], 22, c, B), mat, like, 1., 'button'); o = .24 * r; H_ = []
    for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)): H_.append(lathe([(0, .02 * r), (.115 * r, 0)], 7, c + B @ V(u * o, v * o, .142 * r), B))
    s.put(cat(H_), hole, like, .012, 'hole'); A, B_ = [], []
    for (u, v), (e, f) in (((-1, -1), (1, 1)), ((1, -1), (-1, 1))): A.append(c + B @ V(u * o * 1.05, v * o * 1.05, .15 * r)); B_.append(c + B @ V(e * o * 1.05, f * o * 1.05, .15 * r))
    A, B_ = np.array(A), np.array(B_); t = norm(B_ - A); n_ = np.tile(B[:, 2], (2, 1)); s.put(sew.loaf(A, B_, n_, t, np.cross(n_, t), .085 * r, .16 * r), thread, like, 1., 'stitch')
def rebutton(s, name, r, like, thread, hole='mouth', kind='shirt', mat=None, line=None):
    """Takes off the plain knobs and sews on proper buttons where they were."""
    old = s.of(name, 40, 60)
    for q in np.unique(s.k[old]):
        w = s.k == q; p = s.P[w]; N = np.linalg.svd(p - p.mean(0), full_matrices=False)[2][2]; N = N * np.sign(N @ (p.mean(0) * V(1, 0, 1))); f = (p - p.mean(0)) @ N; c = p.mean(0) + N * (f.min() + .35 * (f.max() - f.min())); s.gone |= w
        if line is not None:   # line: where on the cloth they belong
            d = np.linalg.norm(line[0] - c, axis=1); j = d.argmin()
            if d[j] < .11: N = line[1][j]; c = line[0][j] + N * .010
        button(s, c, N, r if np.isscalar(r) else r(c), mat or name, like, hole, thread, kind)
    return int(len(np.unique(s.k[old])))
def under(s, on, over, gap=.026, tag='', where=lambda p: (p[:, 2] < .10) & (p[:, 1] > 2.05)):
    """What is worn under a jacket stays under it."""
    T = s.tree(over); q = np.flatnonzero(on); ask = np.zeros(len(s.a), bool); ask[q] = where(s.P[q]); f = s.ix[over[s.ix].all(1)]; fn = np.cross(s.P[f[:, 1]] - s.P[f[:, 0]], s.P[f[:, 2]] - s.P[f[:, 0]]); an = s.a['n'] / 127.; fn = norm(fn) * np.sign((fn * an[f].mean(1)).sum(1, keepdims=True)); d = np.zeros(len(s.a)); dirs = np.zeros((len(s.a), 3))
    for j in q:
        l, _, i, h = T.find_nearest(mathutils.Vector(s.P[j]), .30)
        if l is None or not ask[j]: continue
        N = fn[i]; N = N * (1 if (N * s.P[j] * V(1, 0, 1)).sum() > 0 else -1); v = s.P[j] - np.array(l); e = v @ N
        if np.linalg.norm(v - e * N) < .02 and -gap < e < .10: d[j] = e + gap; dirs[j] = N
    f2 = s.ix[on[s.ix].all(1)]; e = np.concatenate([f2[:, [0, 1]], f2[:, [1, 2]], f2[:, [2, 0]]]); D_ = dirs * d[:, None]; o = D_.copy(); _, w = np.unique(s.a['p'], axis=0, return_inverse=True); w = w.ravel(); nw = w.max() + 1
    W_ = np.zeros((nw, 3)); [np.minimum.at(W_[:, c], w[q], D_[q, c]) or np.maximum.at(W_[:, c], w[q], D_[q, c]) for c in range(3)]
    for _ in range(3): z = np.zeros((nw, 3)); c = np.zeros(nw); [(np.add.at(z, w[e[:, u]], W_[w[e[:, 1 - u]]]), np.add.at(c, w[e[:, u]], 1)) for u in (0, 1)]; z = z / np.maximum(c, 1)[:, None]; big = np.linalg.norm(z, axis=1) * .9 > np.linalg.norm(W_, axis=1); W_ = np.where(big[:, None], z * .9, W_)
    stuck = ~s.hd & ~on & ~over & (s.size[s.k] < 200); g = np.flatnonzero(stuck); t0, h0 = cKDTree(s.P[q]).query(s.P[g]); t1 = cKDTree(s.P[over]).query(s.P[g])[0]; k = (t0 < .035) & (t0 < t1); W2 = W_[w[q]][h0]; gi, gk = np.unique(s.k[g], return_inverse=True); n_ = np.bincount(gk); mv = np.stack([np.bincount(gk, W2[:, c]) for c in range(3)], 1) / n_[:, None] * (np.bincount(gk, k) > n_ * .5)[:, None]; s.P[g] -= mv[gk]; s.a['p'][g] = q32(s.P[g])   # and its stitches go with it
    s.P[q] -= W_[w[q]]; s.a['p'][q] = q32(s.P[q]); print(s.n, tag, 'kept under', int((d > 0).sum()), 'deepest', round(float(d.max()), 3))
def hidden(s, on, r=.375):
    P = s.P; h = np.hypot(P[:, 0], P[:, 2] - .03); s.gone |= on & (((P[:, 2] < .06) & (P[:, 1] < 2.26) & (P[:, 1] > .80)) | ((h > r) & (P[:, 1] > 2.0) & (P[:, 2] < .20)))
def pocket(s, dn, thr, x0, x1, y0, y1):
    """A patch pocket: turned under on three sides, hemmed at the top, where it stands a little open."""
    lay = surface(s, dn); nu, nv = 34, 26; u, v = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); cx, hw, H_ = (x0 + x1) / 2, (x1 - x0) / 2, y1 - y0; W_ = hw * (1 - .26 * ss(.17, 0, v)) * (1 - .03 * (1 - v)); x = cx + u * W_; y = y0 + H_ * v + .006 * noise(np.stack([u, v, u * 0], -1).reshape(-1, 3) * 1.3, 1, 3).reshape(u.shape); q = np.stack([x, y, x * 0 + .5], -1).reshape(-1, 3); Q, N = lay(q, q * V(.8, 1, 0)); N = N.reshape(nv, nu, 3); Q = Q.reshape(nv, nu, 3)
    for _ in range(3): N[1:-1, 1:-1] = (N[1:-1, 1:-1] + N[:-2, 1:-1] + N[2:, 1:-1] + N[1:-1, :-2] + N[1:-1, 2:]) / 5
    N = norm(N); e = np.minimum((1 - np.abs(u)) * W_, v * H_); et = np.minimum(e, (1 - v) * H_); puck = .0030 * np.sin((x * (np.abs(v - .5) < .46) + y * 1.) * 95 + 2 * np.sin(y * 31)) * np.exp(-((e - .034) / .020) ** 2); h = .0135 * (1 - np.clip(1 - e / .010, 0, 1) ** 2.2) + .0045 * ss(.052, .046, et) + .010 * (1 - u * u) * ss(0, .5, v) + .024 * (1 - u * u) ** 1.2 * ss(.62, 1., v) + puck + .004 * noise(np.stack([x * 6, y * 6, x * 0], -1).reshape(-1, 3), 1, 9).reshape(u.shape)
    F_ = Q + N * h[..., None]; row = lambda k, dh, dy: Q[k] + N[k] * dh[:, None] + V(0, dy, 0); G = np.concatenate([row(0, h[0] * 0 - .006, 0)[None], F_, row(-1, h[-1] - .011, .001)[None], row(-3, h[-3] - .013, 0)[None], row(-7, h[-1] * 0 - .004, 0)[None]]); L_ = G[:, :1] * 1.; R_ = G[:, -1:] * 1.; L_[1:-3] = (Q[:, :1] - N[:, :1] * .006); R_[1:-3] = (Q[:, -1:] - N[:, -1:] * .006); G = np.concatenate([L_, G, R_], 1); nr, nc = G.shape[:2]; j = np.arange(nc - 1); r = np.arange(nr - 1)[:, None] * nc; i = np.concatenate([np.stack([r + j, r + j + 1, r + nc + j], -1).reshape(-1, 3), np.stack([r + j + 1, r + nc + j + 1, r + nc + j], -1).reshape(-1, 3)]); m = normals(dict(p=G.reshape(-1, 3), i=i)); m = m if (m['n'].reshape(nr, nc, 3)[1:-3, 1:-1] * N).sum() > 0 else dict(m, i=m['i'][:, ::-1], n=-m['n'])
    pad = lambda z, k: np.pad(z, ((1, 3), (1, 1)), 'edge') if k else z; ee = pad(et, 1); ww = np.clip(.62 * np.exp(-(ee / .013) ** 2) * (.6 + .5 * noise(m['p'], 9, 4).reshape(nr, nc)) + .30 * np.exp(-((ee - .034) / .030) ** 2) * (.6 + .6 * noise(m['p'], 14, 6).reshape(nr, nc)), 0, 1).ravel(); c8 = np.stack([255 - ww * 255, ww * 0 + 238, ww * 0 + 255], 1).astype('u1'); s.put(m, 'denim', dn, 1., 'pocket', c8=c8)
    from scipy.interpolate import RegularGridInterpolator as RG; fp, fn = RG((np.linspace(0, 1, nv), np.linspace(-1, 1, nu)), F_), RG((np.linspace(0, 1, nv), np.linspace(-1, 1, nu)), N)
    for k, o in enumerate((.020, .042)):   # two rows down the sides and along the bottom, two across the hem
        a = np.linspace(0, 1, 60); lft = np.stack([1 - a * (1 - o / H_), a * 0 - 1], 1); bot = np.stack([a * 0 + o / H_, a * 2 - 1], 1); path = np.concatenate([lft, bot, lft[::-1] * V(1, -1)]); wv = np.interp(path[:, 0], v[:, 0], W_[:, 0]); path[:, 1] = np.clip(path[:, 1], -1 + o / wv, 1 - o / wv); keep = np.r_[True, np.linalg.norm(np.diff(path, axis=0), axis=1) > 1e-6]; path = path[keep]; seamline(s, fp(path) + fn(path) * .0035, norm(fn(path)), thr, dn, L=.030, gap=.014, r=.0056, high=.0058, seed=k)
        path = np.stack([np.full(60, 1 - (o + .008) / H_), np.linspace(-1 + .03 / hw, 1 - .03 / hw, 60)], 1); seamline(s, fp(path) + fn(path) * .0035, norm(fn(path)), thr, dn, L=.030, gap=.014, r=.0056, high=.0058, seed=9 + k)
    for sd in (-1, 1):   # and the corners made fast
        for k in range(6): y_ = 1 - (.006 + .0085 * k) / H_; path = np.array([[y_, sd * (1 - .010 / hw)], [y_ - .003, sd * (1 - .046 / hw)]]); q0, n0 = fp(path) + fn(path) * .005, norm(fn(path)); t = norm(q0[1:] - q0[:1]); s.put(sew.loaf(q0[:1], q0[1:], n0[:1], t, np.cross(n0[:1], t), .0048, .0050), thr, dn, 1., 'stitch')
def surface(s, on, extra=()):   # where the hand lands when it is laid on the clothes
    T = s.tree(on); Ts = [T] + [BVHTree.FromPolygons([tuple(v) for v in q['p']], [tuple(int(v) for v in t) for t in q['i']]) for q in extra]
    def lay(P, ax):
        o = []; n_ = []
        for p, q in zip(P, ax):
            d = norm(p - q); best = None
            for t in Ts:
                l, m, _, h = t.ray_cast(mathutils.Vector(q + d * 1.6), mathutils.Vector(-d), 1.6)
                if l is not None and (best is None or h < best[1]): best = (np.array(l), h, np.array(m))
            if best is None: o.append(p); n_.append(d)
            else: m = best[2]; o.append(best[0]); n_.append(m * np.sign(m @ d))
        return np.array(o), np.array(n_)
    return lay
def smoothed(P, sg): return gf(P, sg, axis=0, mode='nearest')
# ---------------------------------------------------------------- one after the other
def nubi(s):
    """Braces: a slider and a wire loop in front, crossed behind, and each held down by a button."""
    st = s.of('stripes', 3000); dn = s.of('denim', 1000); like = st | dn; old = s.of('denim', 90, 111) & (np.abs(s.P[:, 0]) > .2); old |= s.of('metal', 40, 60); s.gone |= old; s.gone |= s.of('stripes', 90, 120) & (np.hypot(s.P[:, 0], s.P[:, 2]) < .5) & (s.P[:, 1] > 2.4); thr = [i for i, m in enumerate(s.J['mats']) if m['name'] == 'thread' and m['base'][0] == .6][0]; met = s.names.index('metal'); s.J['mats'][met].update(base=[.50, .40, .26], rough=.32)
    pk = s.of('denim', 111, 113); ol = s.P[pk]; s.gone |= pk; unpick(s, thr, ol[(np.abs(ol[:, 0]) > .2) | (ol[:, 1] > 1.74) | (ol[:, 1] < 1.47)], .075); pocket(s, dn, thr, -.245, .245, 1.43, 1.80); rows(s, dn, thr, (.036, .062), lambda P: P[:, 1] > 1.2, L=.030, gap=.015, r=.0056, high=.0058, old=.085)
    neckband(s, st, 'stripes', half=.042, thick=.0150, pitch=.036, amp=.26, st=float(np.median(s.a['st'][s.of('stripes', 90, 120)]) / 32767. * 8), off=.35, tag='neckband'); nb = s.parts[-1]
    q = s.cloth(dn); e = q['p'][loop_at(q, (0, 1.75, 0))]; bk = e[(e[:, 2] < -.1) & (np.abs(e[:, 0]) < .3)]; yb = float(np.median(bk[:, 1])); fr = e[(e[:, 2] > .1) & (np.abs(e[:, 0]) < .2)]; yf = float(np.median(fr[:, 1])); print('bib top', round(yf, 2), 'back panel', round(yb, 2)); lay = surface(s, like); over = None
    for sd in (-1, 1):
        K_ = V((.262, yf + .030, .5), (.270, 2.20, .5), (.300, 2.40, .32), (.312, 2.52, .02), (.285, 2.44, -.26), (.225, 2.22, -.5), (.100, 1.90, -.5), (-.030, 1.62, -.5), (-.120, yb + .05, -.5), (-.150, yb - .085, -.5)) * V(sd, 1, 1); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(K_, axis=0), axis=1))]; from scipy.interpolate import CubicSpline; u = np.linspace(0, t[-1], 110); p = CubicSpline(t, K_)(u); ax = np.stack([p[:, 0] * .86, np.minimum(p[:, 1], 2.26), p[:, 2] * 0], 1); Q, N = lay(p, ax); N = norm(smoothed(N, 5)); Q0 = Q.copy(); Q = Q + N * .017
        for _ in range(14): Q = smoothed(Q, 2.2); h = ((Q - Q0) * N).sum(1); Q = Q + N * np.maximum(.015 - h, 0)[:, None]
        if sd > 0: h = np.linalg.norm(Q[:, None] - over[None], axis=2).min(1); Q = Q + N * (.030 * ss(.16, .05, h) * (Q[:, 2] < -.1))[:, None]; Q = smoothed(Q, 1.5)
        over = Q; T_ = norm(np.gradient(Q, axis=0)); up = np.cross(N, T_); m = band(Q, up, .066, .0125, 0, 0, 18); m['r'] = m['r'] * V(1, 1, 1) + V(sd * 2, 0, 0); s.put({k_: m[k_] for k_ in 'pni'}, 'denim', like, 1., 'strap'); N2 = norm(np.cross(T_, norm(up))); N2 *= np.sign((N2 * N).sum(1, keepdims=True)); x = norm(up)
        for e_ in (-.050, .050): seamline(s, Q + x * e_ + N2 * .0118, N2, thr, like, seed=int(e_ * 100) + sd)
        # the slider, some way up, and the bar the end of the strap is folded over
        at = lambda y_: int(np.argmin(np.abs(Q[:60, 1] - y_) + 9 * (Q[:60, 2] < .1)))
        for y_, hh, r_ in ((yf + .235, .030, .0085), (yf + .036, .016, .0080)): j = at(y_); a_ = np.linspace(0, 2 * np.pi, 33)[:-1]; ce = lambda v, p_: np.sign(v) * np.abs(v) ** p_; g = Q[j] + x[j] * (ce(np.cos(a_), .35) * .080)[:, None] + T_[j] * (ce(np.sin(a_), .35) * hh)[:, None] + N2[j] * .0195; s.put(cord(g, r_, 8, True), met, like, 1., 'slider')
        j = at(yf + .235); g = Q[j] + x[j] * np.linspace(-.080, .080, 7)[:, None] + N2[j] * .023; s.put(cord(g, .0085, 8), met, like, 1., 'slider')
        # the loop goes round the button on the bib
        b, bn = lay(V(sd * .262, yf - .075, .5)[None], V(sd * .22, yf - .075, 0)[None]); b, bn = b[0], bn[0]; button(s, b + bn * .012, bn, .046, met, dn, 'mouth', thr, 'jean'); B = axes(bn, (1, 0, 0)); j = at(yf + .036); top = Q[j] + N2[j] * .0195; a_ = np.linspace(-.20 * np.pi, 1.20 * np.pi, 21); lo = b + bn * .024 + (B[:, :1] * np.cos(a_) * .058 - B[:, 1:2] * np.sin(a_) * .056).T; g = np.concatenate([[top + x[j] * .030 * np.sign(x[j] @ B[:, 0])], lo, [top - x[j] * .030 * np.sign(x[j] @ B[:, 0])]]); s.put(cord(smoothed(resample(g[None], 40)[0][0], 1.0), .0075, 7), met, like, 1., 'slider')
        b, bn = Q[-4] + N2[-4] * .012, N2[-4]; button(s, b, bn, .046, met, dn, 'mouth', thr, 'jean')
def yeong(s):
    """No collar: a narrow band, a little gathered; the front of the blouse with its small buttons; and a cord sewn round every edge of the pinafore."""
    bl = s.of('blouse', 3000); fl = s.of('floral', 1000); col = s.of('blouse', 600, 1000); near = ~s.hd & np.array([m['name'] == 'thread' for m in s.J['mats']])[s.a['m']] & (cKDTree(s.P[col]).query(s.P)[0] < .04) & (s.P[:, 1] > 2.35); s.gone |= col | near; th = [i for i, m in enumerate(s.J['mats']) if m['name'] == 'thread' and abs(m['base'][0] - .70) < .001][0]
    o = neckband(s, bl, 'blouse', half=.034, thick=.0115, gather=.55, off=.30, up=.006, tag='neckband'); P, N, x = o['edge']; seamline(s, P + x * .020 + N * .0100, N, th, bl, L=.024, gap=.014, r=.0044, high=.0050, seed=3, closed=True); seamline(s, P - x * .020 + N * .0100, N, th, bl, L=.024, gap=.014, r=.0044, high=.0050, seed=4, closed=True)
    hem(s, fl, .075); q = s.cloth(fl); L = [l for l in sew.loops(q['i'], 12) if q['p'][l][:, 1].max() > 2.2]; pipe = s.mat('piping', (.235, .130, .035), rough=.75)
    vb = 9.
    for l in L:
        P, N = sew.edge(q, l, .004, .010); t, T = sew.arc(P); u = np.linspace(0, T, int(T / .034), endpoint=False); P = np.stack([np.interp(u, np.r_[t, T], np.r_[P[:, k_], P[:1, k_]]) for k_ in range(3)], 1); s.put(cord(P, .0125, 7, True), pipe, fl, 1., 'piping')
        if abs(P[:, 0].mean()) < .1: vb = P[P[:, 2] > .1][:, 1].min()
    rows(s, fl, th, (.066,), lambda P: P[:, 1] > .9, L=.026, gap=.020, r=.0048, high=.0054, old=.14)
    lay = surface(s, bl); y = np.linspace(2.445, vb - .10, 22); p = np.stack([y * 0 + .004, y, y * 0 + .5], 1); Q, N = lay(p, p * V(1, 1, 0)); N = norm(smoothed(N, 3)); Q = smoothed(Q + N * .008, 1.2); m = band(Q, np.tile(V(1, 0, 0), (len(Q), 1)), .040, .0065, 0, 0, 14); s.put({k_: m[k_] for k_ in 'pni'}, 'blouse', bl, 1., 'placket')
    for e_ in (-.031, .031): seamline(s, Q + V(e_, 0, 0) + N * .0060, N, th, bl, L=.022, gap=.014, r=.0042, high=.0048, seed=int(e_ * 1000) % 7)
    pearl = s.mat('pearl', (.74, .66, .52), coat=.45, rough=.32, spec=.35)
    for y_ in np.arange(2.375, vb + .055, -.155): j = np.argmin(np.abs(Q[:, 1] - y_)); button(s, Q[j] + N[j] * .010, N[j], .030, pearl, bl, 'mouth', th)
    print('buttons', rebutton(s, 'vb', .050, fl, th))
def front(P): return (P[:, 2] > .10) & (np.abs(P[:, 0]) < .46) & (P[:, 1] < 2.36) & (P[:, 1] > .50)
def nugu(s):
    tee = s.of('tee', 1200); dn = s.of('denim', 3000); g = dn & (np.hypot(s.P[:, 0], s.P[:, 2]) < .50) & (s.P[:, 1] > 2.47); s.P[g, 1] = 2.47 + (s.P[g, 1] - 2.47) * .30; s.a['p'][g] = q32(s.P[g]); s.gone |= ~s.hd & np.isin(s.a['m'], [i for i, m in enumerate(s.J['mats']) if m['name'] == 'thread']) & (np.hypot(s.P[:, 0], s.P[:, 2]) < .45) & (s.P[:, 1] > 2.52);   # the stand of the collar is low, and hidden by its fall
    th = lambda v: [i for i, m in enumerate(s.J['mats']) if m['name'] == 'thread' and abs(m['base'][0] - v) < .001][0]; under(s, tee, dn, tag='tee'); hidden(s, tee); hem(s, dn); hem(s, tee, .09); s.gone |= s.of('tee', 90, 120); t = th(.7); w = ~s.hd & (s.a['m'] == t) & (np.hypot(s.P[:, 0], s.P[:, 2]) < .5) & (s.P[:, 1] > 2.25); s.gone |= w; neckband(s, tee, 'tee', half=.040, thick=.0140, pitch=.038, amp=.26, off=.45, tag='neckband', even=.16); rows(s, dn, th(.6), (.150, .186), front, old=.20); q = s.cloth(dn); ln = inset(q, max(sew.loops(q['i'], 60), key=len), .100, .0); print('buttons', rebutton(s, 'metal', .043, dn, t, kind='jean', line=ln))
def bang(s):
    tee, polo, co = s.of('tee', 1200), s.of('polo', 1200), s.of('cord', 3000); th = lambda v: [i for i, m in enumerate(s.J['mats']) if m['name'] == 'thread' and abs(m['base'][0] - v) < .001][0]; under(s, polo, co, .026, 'polo'); under(s, tee, polo, .020, 'tee'); hidden(s, polo, .40); hidden(s, tee, .36); hem(s, co); hem(s, tee, .09); t = th(.7); neckband(s, tee, 'tee', half=.030, thick=.0120, pitch=.036, amp=.24, off=.45, tag='neckband', even=.16); rows(s, co, th(.66), (.160,), front, L=.040, gap=.022, old=.20)
    # the buttons of the polo shirt, on its placket
    s.gone |= s.of('pb'); lay = surface(s, ~s.hd & (s.a['m'] == s.names.index('polo'))); y = np.array([2.215, 2.035]); p = np.stack([y * 0, y, y * 0 + .5], 1); Q, N = lay(p, p * V(1, 1, 0))
    for c, n_ in zip(Q, N): button(s, c + n_ * .004, n_, .036, 'pb', polo, 'mouth', t)
    q = s.cloth(co); ln = inset(q, max(sew.loops(q['i'], 60), key=len), .105, .0); print('buttons', rebutton(s, 'metal', .043, co, t, kind='jean', line=ln))
def band_(s): s.gone |= s.of('sweater', 412, 414)   # the cords at the shoulders: a sweater is knitted together there
def chuk(s):
    pl, ca = s.of('plaid', 1200), s.of('cardi', 3000); under(s, pl, ca, .040, 'shirt'); hidden(s, pl); t = [i for i, m in enumerate(s.J['mats']) if m['name'] == 'thread'][-1]; hem(s, ca, .09); big = lambda q: max(sew.loops(q['i'], 60), key=len); q = s.cloth(ca); unpick(s, t, q['p'][big(q)], .10); o = neckband(s, ca, 'cardi', half=.056, thick=.0190, pitch=.052, amp=.30, off=.096, up=.010, tag='front band', even=.08, loop=big, part=lambda P: P[:, 1] > .60); P, N, x = o['edge']
    # a ribbed band down the fronts and round the neck of his cardigan, with the buttons on one side and the holes on the other
    s.gone |= s.of('horn', 40, 60)
    for y_ in (1.66, 1.36, 1.06, .76):
        for sd in (1, -1):
            j = np.argmin(np.abs(P[:, 1] - y_) + 9 * (P[:, 0] * sd < 0) + 9 * (P[:, 2] < .1)); tn = norm(P[(j + 1) % len(P)] - P[j - 1])
            if sd > 0: button(s, P[j] + N[j] * .022, N[j], .047, 'horn', ca, 'mouth', t)
            else: ln = np.stack([P[j] - x[j] * .034, P[j] + x[j] * .034]) + N[j] * .021; s.put(sew.loaf(ln[:1], ln[1:], N[j][None], norm(ln[1:] - ln[:1]), np.cross(N[j][None], norm(ln[1:] - ln[:1])), .0075, .003), 'mouth', ca, .010, 'hole')
    pb = s.mat('pearl', (.62, .57, .47), coat=.45, rough=.32, spec=.35); lay = surface(s, pl); y = np.array([2.30, 2.08, 1.86]); p = np.stack([y * 0, y, y * 0 + .5], 1); Q, N = lay(p, p * V(1, 1, 0))
    for c, n_ in zip(Q, N): button(s, c + n_ * .004, n_, .028, pb, pl, 'mouth', t)
    # his glasses go over the ears and hook behind them, as glasses do
    w = s.names.index('wire'); H = s.H; old = s.hd & (s.a['m'] == w) & (s.size[s.k] < 40); fr = s.P[s.hd & (s.a['m'] == w) & ~old]; s.gone |= old; ax, ay, ar = cutting('chuk')[3]['ears']; W = []
    for sd in (-1, 1):
        f = fr[fr[:, 0] * sd > 0]; hg = f[np.argmax(f[:, 0] * sd + .25 * f[:, 1])]; K_ = np.array([hg, hg + V(sd * .035, .004, -.010), V(sd * .70, .150, .42), V(sd * .80, .160, .14), V(sd * .815, .158, -.06), V(sd * .815, .10, -.165), V(sd * .80, .00, -.225), V(sd * .785, -.10, -.235)]); t_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(K_, axis=0), axis=1))]; from scipy.interpolate import PchipInterpolator; P = PchipInterpolator(t_, K_)(np.linspace(0, t_[-1], 46))
        for _ in range(8): d = H.shell(P); P = P + norm(grad(H.shell, P)) * np.maximum(.030 - d, 0)[:, None]; P[3:] = smoothed(P, 1.2)[3:]
        u = np.linspace(0, 1, 46); m = cord(P, .0088 + .0075 * ss(.62, .72, u), 8); W.append(m); m = cord(np.array([hg - V(sd * .012, .02, 0), hg + V(sd * .004, 0, .004), hg + V(sd * -.012, .02, 0)]), .0125, 7); W.append(m)
    for m in W: n_ = len(m['p']); s.parts.append(dict(p=m['p'], n=m['n'], i=m['i'], m=w, b=np.tile([2, 3], (n_, 1)), w=np.tile([1., 0.], (n_, 1)), tag='glasses', head=True))
def dani(s):
    ju, me = s.of('jumper', 1500, 1600), s.of('melton', 3000); under(s, ju, me, .030, 'jumper', lambda p: (p[:, 1] > 2.05) & (p[:, 2] < .10) | (p[:, 1] < 1.5)); hidden(s, ju); hem(s, me, .07); t = [i for i, m in enumerate(s.J['mats']) if m['name'] == 'thread' and abs(m['base'][0] - .1) < .001][0]; rows(s, me, t, (.105,), front, L=.036, gap=.020, old=.16)
def oks(s):
    """The landlady. A cardigan she knitted herself, with daisies sewn on it; a collar with a crocheted edge; pearls, a brooch, a clean handkerchief, two wedding rings, and glasses cut from red felt."""
    from scipy.interpolate import PchipInterpolator
    J = s.J; g = np.random.default_rng(31); bl, ca = s.of('crepe', 1200), s.of('cardi', 3000); old = [q for q in np.unique(s.k[ca]) if np.abs(s.P[s.k == q][:, 0]).max() < .85]; s.gone |= np.isin(s.k, old); sm = s.of('cardi', 300, 600); s.gone |= sm; bits = s.of('thread') & (s.size[s.k] == 12); c_ = np.stack([np.bincount(s.k[bits], s.P[bits][:, d], minlength=s.k.max() + 1) for d in range(3)], 1) / np.maximum(np.bincount(s.k[bits], minlength=s.k.max() + 1), 1)[:, None]; pk = bits & (np.abs(c_[s.k][:, 0]) > .22) & (np.abs(c_[s.k][:, 0]) < .70) & (c_[s.k][:, 1] > .80) & (c_[s.k][:, 1] < 1.26) & (c_[s.k][:, 2] > .2); s.gone |= pk; ca &= ~s.gone; print('old border and pockets', int(s.gone.sum()), int(sm.sum()), int(pk.sum())); th = [i for i, m in enumerate(J['mats']) if m['name'] == 'thread' and abs(m['base'][0] - .72) < .001][0]; big = lambda q: (lambda L: np.roll(L, -int(np.argmin(q['p'][L][:, 2] - .4 * q['p'][L][:, 1]))))(max(sew.loops(q['i'], 60), key=len))
    J['mats'][s.names.index('cardi')].update(con=.62, bump=.085); under(s, bl, ca, .040, 'blouse'); hidden(s, bl); hem(s, ca, .09); o = neckband(s, ca, 'cardi', half=.054, thick=.0185, pitch=.056, amp=.30, off=.092, up=.010, tag='front band', even=.08, loop=big, part=lambda P: P[:, 1] > .60, flat=True); P, N, x = o['edge']; like = bl | ca
    horn = s.mat('horn', (.30, .115, .022), coat=.5, rough=.30, spec=.30); pearl = s.mat('pearl', (.74, .67, .56), coat=.55, rough=.26, spec=.40); brass = s.mat('brass', (.62, .40, .13), metal=1, rough=.30, spec=.5); floss = s.mat('floss', (1., 1., 1.), rough=.82, sheen=.15, dyed=1); felt = 0; knit = s.names.index('ribs+')
    ball = lambda c, r, a=12, b=8: (lambda k: outward(normals(dict(p=k['p'] * r + V(*c), i=k['i'])), V(*c)))(sphere(1.0, a=a, b=b))
    # the buttons are what was in the tin: three that match and one that does not
    for j_, y_ in enumerate((1.74, 1.45, 1.16, .88)):
        for sd in (1, -1):
            j = np.argmin(np.abs(P[:, 1] - y_) + 9 * (P[:, 0] * sd < 0) + 9 * (P[:, 2] < .1)); tn = norm(P[(j + 1) % len(P)] - P[j - 1])
            if sd > 0: button(s, P[j] + N[j] * .022, N[j], .052 if j_ != 1 else .046, horn if j_ != 1 else pearl, ca, 'mouth', th, x=(1, .3 * np.sin(y_ * 9), 0))
            else:   # a slit, and thread worked round it so that it does not run
                e, f_, o_ = x[j], tn, P[j] + N[j] * .0195; ln = np.stack([o_ - e * .030, o_ + e * .030]); s.put(sew.loaf(ln[:1], ln[1:], N[j][None], e[None], np.cross(N[j][None], e[None]), .0052, .002), 'mouth', ca, .010, 'hole'); A_, B_ = [], []
                for q in (-1, 1):
                    for u in np.linspace(-.028, .028, 6): A_.append(o_ + e * (u + g.normal(0, .0010)) + f_ * q * .0045); B_.append(o_ + e * (u + g.normal(0, .0012)) + f_ * q * (.0190 + g.normal(0, .0012)))
                    for u in (-.42, .42): A_.append(o_ + (e * q * np.cos(u) + f_ * np.sin(u)) * .034 + e * 0); B_.append(o_ + (e * q * np.cos(u) + f_ * np.sin(u)) * .049)
                A_, B_ = np.array(A_) + N[j] * .0060, np.array(B_) + N[j] * .0045; d_ = norm(B_ - A_); M_ = np.repeat(N[j][None], len(A_), 0); s.put(sew.loaf(A_, B_, M_, d_, np.cross(M_, d_), .0050, .0060), floss, ca, V(.155, .080, .270), 'hole')
    lay = surface(s, bl); y = np.array([2.07, 1.91, 1.75]); p = np.stack([y * 0, y, y * 0 + .5], 1); Q, M = lay(p, p * V(1, 1, 0))
    for c, n_ in zip(Q, M): button(s, c + n_ * .004, n_, .030, pearl, bl, 'mouth', th)
    # the collar: two halves, round at both ends, that lie where the shoulders let them
    top = [q for q in s.parts if q['tag'] == 'front band']; Ts = [s.tree(like)] + [BVHTree.FromPolygons([tuple(v) for v in q['p']], [tuple(int(v) for v in t) for t in q['i']]) for q in top]; F0 = V(0, 0, .03)
    def down(A, d, far=1.):   # straight down on to whatever is there
        out = np.full(len(A), np.nan)
        for j, (a_, d_) in enumerate(zip(A, d)):
            h = [t.ray_cast(mathutils.Vector(a_), mathutils.Vector(d_), far)[3] for t in Ts]; h = [v for v in h if v is not None]; out[j] = min(h) if h else np.nan
        return out
    nu, nv = 46, 13; edge_ = []; r0, y0, W0 = .285, 2.535, .235
    for sd in (-1, 1):
        a = np.linspace(.10, np.pi - .03, nu); v = np.linspace(0, 1, nv); e = np.minimum((a - a[0]) / .62, 1); b_ = np.minimum((a[-1] - a) / .40, 1); W = W0 * (1 + .16 * np.cos(a)) * np.sqrt(np.clip(1 - (1 - e) ** 2.6, 0, 1)) * (.55 + .45 * np.sqrt(np.clip(1 - (1 - b_) ** 2.6, 0, 1))) + .012; out = np.stack([np.sin(a) * sd, a * 0, np.cos(a)], 1); r1 = r0 * (1 + .10 * np.sin(a) ** 2); C = F0 + out * r1[:, None] + V(0, y0, 0) - V(0, 1, 0) * (.045 * np.maximum(np.cos(a), 0) ** 2)[:, None]; dr = norm(out * .84 - V(0, 1, 0) * (.54 + .22 * np.maximum(np.cos(a), 0) ** 2)[:, None]); nn = norm(np.cross(np.gradient(C, axis=0), dr)); nn = nn * np.sign(nn[:, 1:2] + .3 * (nn * out).sum(1, keepdims=True)); G = C[None] + (v[:, None] * W)[..., None] * dr[None]; NN = np.broadcast_to(nn, G.shape); h = down((G + NN * .45).reshape(-1, 3), -NN.reshape(-1, 3), .9).reshape(nv, nu); h = .45 - h; bad = np.isnan(h); h[bad] = -.02; h0 = h.copy()
        for _ in range(10): h = np.maximum(gf(gf(h, 2.2, axis=1, mode='nearest'), 1.4, axis=0, mode='nearest'), h0 - .004)
        h = gf(gf(h, 1.6, axis=1, mode='nearest'), 1.2, axis=0, mode='nearest'); wv = .010 * noise(np.stack([a * 3.2 + sd * 7, a * 0, a * 0], 1), 1.0, 8)[None] * v[:, None] ** 1.5 + .010 * v[:, None] * (1 - v[:, None]) * 4; S_ = G + NN * (h + .016 + wv + .004 * v[:, None])[..., None]; N_ = normals(dict(p=S_.reshape(-1, 3), i=quads(nv, nu)))['n'].reshape(nv, nu, 3); N_ = N_ * np.sign((N_ * NN).sum()); th_ = .0105; rim_ = np.minimum.reduce([v[:, None] * W, (1 - v[:, None]) * W, np.broadcast_to((a - a[0]) * r1, (nv, nu)) + .0, np.broadcast_to((a[-1] - a) * r1, (nv, nu)) + .0]); t_ = th_ * np.sqrt(np.clip(rim_ / .012, 0, 1)); U = S_ + N_ * t_[..., None]; L_ = S_ - N_ * t_[..., None]; i = quads(nv, nu); m = normals(dict(p=np.concatenate([U.reshape(-1, 3), L_.reshape(-1, 3)]), i=np.concatenate([i, i[:, ::-1] + nv * nu]))); m = m if (m['n'][:nv * nu] * N_.reshape(-1, 3)).sum() > 0 else dict(m, i=m['i'][:, ::-1], n=-m['n']); s.put({k: m[k] for k in 'pni'}, 'crepe', like, 1., 'collar'); path = np.concatenate([S_[1:, 1], S_[-1, 2:-2], S_[1:, -2][::-1]]); pn = np.concatenate([N_[1:, 1], N_[-1, 2:-2], N_[1:, -2][::-1]]); edge_.append((path, norm(pn), sd, S_, N_))
        # stitches, a finger from the edge
        inn = np.concatenate([S_[2:-3, 3], S_[-3, 4:-4], S_[2:-3, -4][::-1]]); inn_n = np.concatenate([N_[2:-3, 3], N_[-3, 4:-4], N_[2:-3, -4][::-1]]); seamline(s, smoothed(inn, 1.0) + inn_n * (th_ + .001), inn_n, th, like, L=.022, gap=.014, r=.0042, high=.0048, seed=5 + sd)
    # the crocheted edge: shells of chain stitch, each hung on three threads
    for path, pn, sd, _, _ in edge_:
        q, _ = resample(path[None], 400); q = smoothed(q[0], 4); n_ = norm(np.stack([np.interp(np.linspace(0, 1, 400), np.linspace(0, 1, len(pn)), pn[:, k]) for k in range(3)], 1)); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; m = int(L[-1] / .076); at = lambda A, u: np.stack([np.interp(u, L, A[:, k]) for k in range(3)], 1); mid_ = q.mean(0); T_ = norm(np.gradient(q, axis=0)); X_ = np.cross(T_, n_); X_ = X_ * np.sign((X_ * (q - mid_)).sum(1).mean()); P_ = []
        for j in range(m):
            u0, u1 = L[-1] * j / m, L[-1] * (j + 1) / m; uc = (u0 + u1) / 2; c, tn, xn, nn = (at(A, np.array([uc]))[0] for A in (q, T_, X_, n_)); hw_ = (u1 - u0) / 2; k_ = g.uniform(.92, 1.08); dn = -.10
            for r_, w, n_a in ((.96, .0056, 8), (.60, .0045, 6)): an = np.linspace(0, np.pi, n_a); K_ = c + np.outer(np.cos(an) * hw_ * min(r_ * 1.04, 1), tn) + np.outer(np.sin(an) * .046 * r_ * k_, xn) + np.outer(np.sin(an) * .046 * r_ * dn + .003 * np.sin(an * 5), nn); P_.append(cord(K_, w, 4))
            for an in (.62, 1.57, 2.52): P_.append(cord(np.stack([c - xn * .004, c + tn * np.cos(an) * hw_ * .93 + xn * np.sin(an) * .044 * k_ - nn * .002]), .0036, 3))
        P_.append(cord(q[::5] + X_[::5] * .002, .0058, 5)); s.put(cat(P_), floss, like, V(.80, .74, .62), 'lace')
    # her pearls: a string of forty-one, the big ones in front
    S_all = Ts + [BVHTree.FromPolygons([tuple(v) for v in q['p']], [tuple(int(v) for v in t) for t in q['i']]) for q in s.parts if q['tag'] == 'collar']; Ts = S_all; a = np.linspace(0, 2 * np.pi, 400); fr = np.maximum(np.cos(a), 0); out = np.stack([np.sin(a), a * 0, np.cos(a)], 1); R_ = .315 + .070 * fr ** 1.5; C = F0 + out * R_[:, None] + V(0, 1, 0) * (2.545 - .185 * fr ** 1.4 - .010 * (1 - fr))[:, None]; nn = norm(out * (.35 + .55 * fr)[:, None] + V(0, 1, 0) * (1 - .55 * fr)[:, None]); h = .4 - down(C + nn * .4, -nn, .8); h = np.where(np.isnan(h), 0, h); h = gf(np.maximum(h, gf(h, 6, mode='wrap')), 5, mode='wrap'); C = C + nn * h[:, None]; L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; K_ = []; u = 0.; size = lambda u_: .0205 + .0105 * np.maximum(np.cos(u_ / L[-1] * 2 * np.pi), 0) ** 1.2
    while u < L[-1] - .030: r = size(u); c = np.array([np.interp(u, L, C[:, k]) for k in range(3)]); n_ = norm(np.array([np.interp(u, L, nn[:, k]) for k in range(3)])); K_.append((c + n_ * r * .92, r * g.uniform(.97, 1.03))); u += r + size(u + 2 * r) + .003
    s.put(cat([ball(c, r, *((14, 10) if c[2] > .25 else (11, 8) if c[2] > .12 else (7, 5))) for c, r in K_]), pearl, like, 1., 'pearls'); s.put(cord(np.array([c for c, _ in K_]), .0045, 5, True), floss, like, V(.7, .64, .5), 'string'); print('pearls', len(K_))
    # daisies in wool, no two alike, worked over the knitting
    lay2 = surface(s, ca, top); LEAF, WHITE, RED, YOLK = V(.060, .150, .045), V(.82, .78, .68), V(.52, .030, .030), V(.72, .37, .030); B_ = {}
    def bloom(c, dye, r, k, turn, leaves):
        p = V(*c, .5)[None]; Q0, N0 = lay2(p, p * V(.55, 1, 0)); Q0, N0 = Q0[0], N0[0]; A = axes(N0); pet = []
        def loop_(an, L, w, lift): tt = np.linspace(0, 2 * np.pi, 12); u = L * (.10 + .45 * (1 - np.cos(tt))); v = w * np.sin(tt) * (.35 + .65 * (1 - np.cos(tt)) / 2); q = Q0 + np.outer(u * np.cos(an) - v * np.sin(an), A[:, 0]) + np.outer(u * np.sin(an) + v * np.cos(an), A[:, 1]); f, fn = lay2(q + N0 * .06, q - N0 * .4); f = np.where(np.linalg.norm(f - q, axis=1)[:, None] > .10, q, f); return cord(smoothed(f, .6) + N0 * lift, .0100, 5)
        for j in range(k): an = turn + 6.283 * j / k + g.normal(0, .06); pet.append(loop_(an, r * g.uniform(.90, 1.08), r * .27, .0125))
        s.put(cat(pet), floss, ca, dye, 'daisy'); s.put(cat([ball(Q0 + N0 * .016 + A[:, 0] * dx * r * .13 + A[:, 1] * dy * r * .13, r * .15, 6, 5) for dx, dy in ((.7, .5), (-.6, .7), (-.5, -.8), (.7, -.8))]), floss, ca, YOLK if dye is not RED else V(.05, .03, .03), 'daisy')
        lf = [loop_(an, r * 1.05, r * .20, .0085) for an in leaves]
        if lf: m = cat(lf); m['p'] = m['p'] + np.repeat(np.array([A[:, 0] * np.cos(an) + A[:, 1] * np.sin(an) for an in leaves]), len(m['p']) // len(leaves), 0) * r * .72; s.put(m, floss, ca, LEAF, 'daisy')
    for (px, py, dye, r, k, tn, lv) in ((-.345, 2.06, WHITE, .082, 7, .2, (3.9, 5.2)), (-.470, 1.80, RED, .066, 5, .5, (1.0, 3.6)), (-.360, 1.56, WHITE, .076, 6, .1, (2.6, 5.6)), (.440, 1.98, WHITE, .080, 7, .4, (4.3, 5.7)), (.345, 1.72, RED, .064, 5, .1, (.4, 2.3)), (.475, 1.50, WHITE, .074, 6, .7, (1.9, 5.0))): bloom((px, py), dye, r, k, tn, lv)
    # a cameo at her throat, under the pearls: a rose in a gilt rim
    p = V(0, 2.232, .5)[None]; T3 = surface(s, bl, top + [q for q in s.parts if q['tag'] in ('collar', 'button')]); C0, N0 = T3(p, p * V(1, 1, 0)); C0, N0 = C0[0], norm(N0[0] + V(0, -.05, .3)); A = axes(N0); C0 = C0 + N0 * .010; el = lambda a, k, h: C0 + np.outer(np.cos(a) * .050 * k, A[:, 0]) + np.outer(np.sin(a) * .064 * k, A[:, 1]) + np.outer(np.broadcast_to(h, a.shape), N0); an = np.linspace(0, 2 * np.pi, 27)[:-1]
    s.put(cord(el(an, 1., .006), .0080, 6, True), brass, like, 1., 'button'); D3 = np.concatenate([C0[None] + N0 * .0165] + [el(an[::2], k, h) for k, h in ((.45, .0150), (.80, .0105), (.97, .0040))]); ni = 13; i = [[0, 1 + j, 1 + (j + 1) % ni] for j in range(ni)] + [q for r_ in range(2) for j in range(ni) for q in ([1 + r_ * ni + j, 1 + (r_ + 1) * ni + j, 1 + r_ * ni + (j + 1) % ni], [1 + r_ * ni + (j + 1) % ni, 1 + (r_ + 1) * ni + j, 1 + (r_ + 1) * ni + (j + 1) % ni])]; m = normals(dict(p=D3, i=np.array(i))); m = m if (m['n'] @ N0).sum() > 0 else dict(m, i=m['i'][:, ::-1], n=-m['n']); s.put({k: m[k] for k in 'pni'}, floss, like, V(.105, .020, .045), 'button'); ro = []
    tt = np.linspace(0, 1, 26); a = tt * 6.283 * 2.3 + .6; r_ = .005 + .021 * tt; ro.append(cord(C0 + np.outer(np.cos(a) * r_, A[:, 0]) + np.outer(np.sin(a) * r_ + .008, A[:, 1]) + np.outer(.0185 + .004 * (1 - tt), N0), .0054, 5))
    s.put(cat(ro), floss, like, V(.80, .62, .50), 'button'); lv = []
    for w_, L_ in ((-2.65, .036), (-.50, .036), (-1.57, .034)): u = np.linspace(0, 2 * np.pi, 10); a_ = .018 + .5 * L_ * (1 - np.cos(u)) * .75; b_ = .24 * L_ * np.sin(u); d_ = np.cos(w_) * A[:, 0] + np.sin(w_) * A[:, 1]; e_ = -np.sin(w_) * A[:, 0] + np.cos(w_) * A[:, 1]; lv.append(cord(C0 + A[:, 1] * -.006 + np.outer(a_, d_) + np.outer(b_, e_) + N0 * .0140, .0042, 5))
    s.put(cat(lv), floss, like, V(.10, .22, .07), 'button')
    # two pockets knitted on their own and sewn on after; there is always a ball of wool in one of them
    lay3 = surface(s, ca, top); inpocket = {}
    for sd in (-1, 1):
        nu, nv = 22, 17; x0, x1, y0, y1 = .285, .600, .800, 1.150; u, v = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); hw_, H_ = (x1 - x0) / 2, y1 - y0; W_ = hw_ * (1 - .16 * ss(.14, 0, v) ** 2); X = (x0 + x1) / 2 * sd + u * W_ + .004 * np.sin(v * 7 + sd); Yp = y0 + H_ * v + .006 * np.sin(u * 2.2 + sd); q = np.stack([X, Yp, X * 0 + .5], -1).reshape(-1, 3); Q, N_ = lay3(q, q * V(.8, 1, 0)); Q, N_ = Q.reshape(nv, nu, 3), N_.reshape(nv, nu, 3); Q = gf(gf(Q, 1.3, axis=0, mode='nearest'), 1.3, axis=1, mode='nearest')
        N_ = norm(gf(gf(N_, 3, axis=0, mode='nearest'), 3, axis=1, mode='nearest')); e = np.minimum((1 - np.abs(u)) * W_, v * H_); full = (.072 if sd > 0 else .012) * (1 - np.abs(u) ** 2.2) ** .9 * ss(.05, .85, v); h = .020 * np.sqrt(np.clip(e / .016, 0, 1)) + full + .012 * (1 - u * u) * ss(.7, 1, v) - .004; F_ = Q + N_ * h[..., None]; inner = np.stack([F_[-1] - N_[-1] * .016 + V(0, -.002, 0), F_[-2] - N_[-2] * .020, F_[-5] - N_[-5] * .022]); G = np.concatenate([(Q[:1] - N_[:1] * .010), F_, inner]); R_ = np.concatenate([np.stack([u[:1] * W_[:1], v[:1] * H_, u[:1] * 0], -1), np.stack([u * W_, v * H_, u * 0], -1), np.stack([u[-3:] * W_[-3:], np.array([H_, H_ - .02, H_ - .07])[:, None] + 0 * u[-3:], u[-3:] * 0], -1)]); nr = len(G); i = quads(nr, nu); m = normals(dict(p=G.reshape(-1, 3), i=i)); m = m if (m['n'].reshape(nr, nu, 3)[1:nv] * N_[1:]).sum() > 0 else dict(m, i=m['i'][:, ::-1], n=-m['n']); s.put({k: m[k] for k in 'pni'}, knit, ca, V(.86, .86, .86), 'pocket', r=(R_ + V(.5 + sd, .3, 0)).reshape(-1, 3))
        # the welt: ribbed, and it stands a little open
        m_ = 45; k_ = 7; uu = np.linspace(-1, 1, m_); f_ = lambda A_, w: np.stack([np.interp(uu, u[0], A_[w][:, k]) for k in range(3)], 1); up_, dn_ = f_(F_, -1), f_(F_, -4); nn_ = norm(f_(N_, -2)); ax_ = up_ - dn_; an = np.linspace(0, 2 * np.pi, k_ + 1)[:-1]; ww = 1 + .34 * np.cos(np.arange(m_) * np.pi / 2); C_ = (up_ + dn_) / 2 + ax_ * .12 + nn_ * .004; tk = .0125 * np.minimum(1, (1 - np.abs(uu)) * 22 + .25); G = C_[:, None] + ax_[:, None] * (.62 * np.sign(np.cos(an)) * np.abs(np.cos(an)) ** .7)[None, :, None] + nn_[:, None] * ((tk * ww)[:, None] * np.sin(an)[None])[..., None]; m = outward_tube(ring(G), C_, k_); rr = np.stack([np.tile(np.cos(an) * .035, m_), np.repeat(uu * hw_ * 1.2, k_), np.zeros(m_ * k_)], 1); s.put(m, knit, ca, np.repeat(.72 + .28 * np.clip((ww - .66) / .68, 0, 1), k_)[:, None] * V(1, 1, 1), 'pocket', r=rr); inpocket[sd] = (F_, N_, Q)
        path = np.concatenate([F_[1:-1, 1][::-1], F_[1, 2:-2], F_[1:-1, -2]]); pn = norm(np.concatenate([N_[1:-1, 1][::-1], N_[1, 2:-2], N_[1:-1, -2]])); q_, _ = resample(path[None], 70); pn = norm(np.stack([np.interp(np.linspace(0, 1, 70), np.linspace(0, 1, len(pn)), pn[:, k]) for k in range(3)], 1)); m = sew.line(smoothed(q_[0], 1.5) + pn * .003, pn, L=.022, gap=.024, r=.0055, high=.0055, seed=11 + sd); s.put(m, floss, ca, V(.36, .22, .52), 'stitch')
    F_, N_, Q = inpocket[1]; n_ = norm(N_[-1, 10]); bc, br = Q[-1, 10] + V(0, .030, 0) + n_ * .036, .064; wl = []
    for k in range(34): ax_ = norm(g.normal(0, 1, 3)); e1 = norm(np.cross(ax_, norm(g.normal(0, 1, 3)))); e2 = np.cross(ax_, e1); a = np.linspace(0, 6.283 * 1.25, 40) + g.uniform(0, 6); r_ = br * (1 + .10 * k / 34 + g.normal(0, .015)); tilt = g.uniform(-.55, .55); wl.append(bc + r_ * (np.outer(np.cos(a), e1) + np.outer(np.sin(a), e2)) * np.cos(tilt) + r_ * np.outer(np.sin(tilt) + .10 * np.sin(a * .5), ax_))
    fp = F_[-1, 14] + n_ * .020; tl = np.linspace(0, 1, 40)[:, None]; wl.append(bc + V(.02, .075, .02) * (1 - tl) + (fp - bc) * tl + V(.05, .05, .03) * np.sin(tl * np.pi) + V(0, -.22, .012) * tl ** 3); wl = np.array(wl); s.wool = dict(P=wl, c=V(.62, .33, .035) * g.uniform(.80, 1.20, (len(wl), 1)), hw=g.uniform(.0105, .0125, len(wl)), core=(bc, br)); s.put(ball(bc, br * .97, 10, 7), floss, ca, V(.20, .10, .012), 'wool')
    # a clean handkerchief, pushed up the sleeve
    wr = V(*J['arm']['r'][2]); el = V(*J['arm']['r'][1]); d = norm(wr - el); side_ = norm(np.cross(d, V(0, 0, 1))); front_ = norm(np.cross(side_, d)); front_ = front_ * np.sign(front_[2]); side_ = norm(np.cross(front_, d)); side_ = side_ * np.sign(side_[0]); base = wr - d * .070 + front_ * .118 + side_ * .050
    for k_ in range(2):
        nu, nv = 25, 7; a = np.linspace(-1, 1, nu); v = np.linspace(0, 1, nv)[:, None]; ln = (.170 - .030 * k_) * (.74 + .26 * np.cos(a * 2.4 + .9 * k_)); w = .034 + .075 * v ** .8; fold = .021 * np.sin(a * 6.4 + 1.3 * k_ + .6) * v ** .7; q = base + (d * (v * ln)[..., None]) + side_ * (a * w + .018 * k_)[..., None] + front_ * (fold + .020 * k_ + .036 * v * v + .012 - .05 * (a * a) * (1 - .4 * v))[..., None]; i = quads(nv, nu); n_ = normals(dict(p=q.reshape(-1, 3), i=i))['n']; n_ = n_ * np.sign((n_ @ front_).sum()); n3 = n_.reshape(nv, nu, 3); t_ = np.full((nv, nu), .0040); t_[-1] = .0050; t_[-2] = .0085; t_[:, 0] = t_[:, -1] = .0045; U, L_ = q + n3 * t_[..., None], q - n3 * t_[..., None]; rim_ = np.r_[np.arange(nv) * nu, (nv - 1) * nu + np.arange(1, nu), np.arange(nv - 2, -1, -1) * nu + nu - 1]; o_ = nv * nu; sidei = np.concatenate([np.stack([rim_[:-1], rim_[1:], rim_[:-1] + o_], 1), np.stack([rim_[1:], rim_[1:] + o_, rim_[:-1] + o_], 1)]); m = dict(p=np.concatenate([U.reshape(-1, 3), L_.reshape(-1, 3)]), i=np.concatenate([i, i[:, ::-1] + o_])); m = normals(m); m = m if (m['n'][:o_] * n_).sum() > 0 else dict(m, i=m['i'][:, ::-1], n=-m['n']); e_ = m['p'][sidei]; fn = np.cross(e_[:, 1] - e_[:, 0], e_[:, 2] - e_[:, 0]); mid_ = q.mean((0, 1)); fl = (fn * (e_.mean(1) - mid_)).sum(1) < 0; sidei[fl] = sidei[fl][:, ::-1]; m = normals(dict(p=m['p'], i=np.concatenate([m['i'], sidei]))); s.put({k: m[k] for k in 'pni'}, 'crepe', ca, 1.12, 'hanky'); edge2 = q[-1] + d * .002; P2 = [cord(edge2, .0060, 4)]; arcs = []
        for j in range(0, nu - 2, 2): c0, c1 = q[-1, j], q[-1, j + 2]; an = np.linspace(0, np.pi, 6); arcs.append(cord((c0 + c1) / 2 + np.outer(np.cos(an), (c0 - c1) / 2) + np.outer(np.sin(an) * .018, d), .0038, 3))
        s.put(cat(P2 + arcs), floss, ca, V(.80, .74, .62), 'hanky')
    # hands: nails of red felt, glued on; and the rings, one for each
    from human import frame as fr_
    for sd, nm in ((-1, 'l'), (1, 'r')):
        sh, el, wr = (V(*v) for v in J['arm'][nm]); W = wr + norm(wr - el) * .02; D_ = V(sd * .30, -.92, .25); M = fr_(norm(-D_), (0, 0, 1)); B = np.stack([M[:, 0], M[:, 2], np.cross(M[:, 0], M[:, 2])], 1)
        if B[2, 2] < 0: B[:, 2] *= -1; B[:, 0] *= -1
        k = .95; to = lambda q: W + (np.atleast_2d(q) * V(sd, 1, 1) * k) @ B.T; vec = lambda q: (np.atleast_2d(q) * V(sd, 1, 1)) @ B.T; hand = ~s.hd & (s.a['m'] == 0) & (np.linalg.norm(s.P - (W + norm(D_) * .3), axis=1) < .60) & np.isin(s.a['b'][:, 0], (6, 9)); jobs = []
        for i in range(3): x_ = -.095 + .10 * i; L = (.21, .24, .19)[2 - i]; a = V(x_, -.28, 0); c = .45 * (1.1 - .1 * i); b = a + V(x_ * .35, -L * .5 * np.cos(c), L * .5 * np.sin(c)); e = b + V(x_ * .2, -L * .5 * np.cos(c * 2.2), L * .5 * np.sin(c * 2.2)); jobs.append((b, e, .058, .0375, .050)); fing = (a, b) if i == 1 else locals().get('fing')
        jobs.append((V(-.215, -.20, .06), V(-.25, -.31, .085), .060, .036, .046))
        for b, e, rr, hw_, hl_ in jobs:
            ax_ = norm(e - b); dn = norm(V(0, 0, -1) - ax_ * (V(0, 0, -1) @ ax_)); xx = np.cross(ax_, dn); nu, nv = 9, 7; u, v = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(-1, 1, nv)); wd = np.sqrt(np.clip(1 - np.abs(v) ** 2.6, 0, 1)); ph = u * wd * hw_ / rr; al = v * hl_ + .012; drop = np.maximum(al - .010, 0) ** 2 * 7.5; rad = rr + .010 - drop; th2 = .0062 * np.sqrt(np.clip((1 - np.abs(u) ** 3) * wd, 0, 1)); ptsf = lambda h: e + ax_ * al[..., None] + (dn * np.cos(ph)[..., None] + xx * np.sin(ph)[..., None]) * (rad + h)[..., None]; q = np.concatenate([ptsf(th2).reshape(-1, 3), ptsf(-th2).reshape(-1, 3)]); i = quads(nv, nu); m = normals(dict(p=to(q), i=np.concatenate([i, i[:, ::-1] + nu * nv]))); dw = vec(dn)[0]; m = m if (m['n'][:nu * nv] @ dw).sum() > 0 else dict(m, i=m['i'][:, ::-1], n=-m['n']); s.put(m, felt, hand, V(.56, .018, .030), 'nail', fur=np.full(len(m['p']), .05))
        if sd > 0:
            a, b = fing; ax_ = norm(b - a); e1 = norm(np.cross(ax_, V(0, 0, 1))); e2 = np.cross(ax_, e1); an = np.linspace(0, 2 * np.pi, 29)[:-1]
            for f_ in (.50, .86): c = a + (b - a) * f_; s.put(cord(to(c + np.outer(np.cos(an), e1) * .0635 + np.outer(np.sin(an), e2) * .0635), .0092, 7, True), brass, hand, 1., 'ring')
    # ---- what she wears on her head: this is in the space of the head
    H = s.H; ax, ay, ar = cutting('oks')[3]['ears']; hp = []; top_ = lambda m, mat, c=1., fur=0.: hp.append(dict(p=m['p'], n=m['n'], i=m['i'], m=mat, c=np.broadcast_to(np.asarray(c, float), (len(m['p']), 3)), fur=np.full(len(m['p']), fur), b=np.tile([2, 3], (len(m['p']), 1)), w=np.tile([1., 0.], (len(m['p']), 1)), tag='glasses', head=True))
    nr, nsx, nsy = cutting('oks')[3]['nose']; no = H.noseat + V(0, 0, nr * .50); nose = lambda q: ell(q, no, (nr * nsx, nr * nsy, nr * .88)); solid_ = lambda q: np.minimum(H.shell(q), nose(q)); zf = max(e[2] for e in J['eye']) + .62 * J['eye'][0][3] + .040; RIM = V(.50, .014, .016); hinge = {}
    a = np.linspace(0, 2 * np.pi, 73)[:-1]; wing = np.exp(-(((a - .62 + np.pi) % (2 * np.pi) - np.pi) / .30) ** 2); rx_, ry_ = .212, .178; k_ = 1 + .235 * wing + .03 * np.cos(2 * a); X = rx_ * k_ * np.sign(np.cos(a)) * np.abs(np.cos(a)) ** .92; Y_ = ry_ * k_ * np.sign(np.sin(a)) * np.abs(np.sin(a)) ** .90 + .010; hw_ = .0185 + .0095 * np.maximum(np.sin(a), 0) ** .7 + .012 * wing
    for sd in (-1, 1):
        C = np.stack([sd * (.268 + X), .150 + Y_, a * 0], 1); C[:, 2] = zf - .30 * np.maximum(np.abs(C[:, 0]) - .10, 0) ** 2 - .02 * (C[:, 1] - .15)
        for _ in range(6): d_ = solid_(C); gr = grad(solid_, C); C[:, 2] += np.clip(.018 - d_, 0, .05) * .8
        C[:, 2] = gf(C[:, 2], 3, mode='wrap'); T_ = norm(np.roll(C, -1, 0) - np.roll(C, 1, 0)); f_ = norm(V(sd * .30, 0, 1) - T_ * (T_ @ V(sd * .30, 0, 1))[:, None]); r_ = np.cross(T_, f_); r_ = r_ * np.sign((r_ * (C - C.mean(0))).sum(1).mean()); q = np.linspace(0, 2 * np.pi, 11)[:-1]; cu, su = np.sign(np.cos(q)) * np.abs(np.cos(q)) ** .6, np.sign(np.sin(q)) * np.abs(np.sin(q)) ** .6; G = C[:, None] + r_[:, None] * (np.outer(hw_, cu) * (1 + .03 * noise(C, 7, 3))[:, None])[..., None] + f_[:, None] * (.0150 * su)[None, :, None]; m = ring(np.concatenate([G, G[:1]])); m = outward_tube(m, np.r_[C, C[:1]], 10); top_(m, felt, RIM * (1 + .06 * noise(m['p'], 9, 2))[:, None], .06)
        z = sew.line(C + f_ * .0165 + r_ * .002, f_, L=.024, gap=.015, r=.0040, high=.0046, closed=True, seed=3 + sd); top_(z, floss, V(.80, .16, .10)); j = int(np.argmax(C[:, 0] * sd + .55 * C[:, 1])); hinge[sd] = C[j]
        for t_, br in ((0, .0165), (-4, .0125), (4, .0125)): i = (j + t_ * sd) % len(C); top_(ball(C[i] + f_[i] * .019, br, 10, 7), pearl)
    b0 = [V(sd * (.268 - rx_ * .93), .150 + .070, 0) for sd in (-1, 1)]; k = np.linspace(-1, 1, 15); C = np.stack([k * abs(b0[0][0]), .222 + .020 * (1 - k * k), k * 0 + zf - .004], 1)
    for _ in range(8): C[:, 2] += np.clip(.020 - solid_(C), 0, .05)
    top_(outward_tube(ring(np.stack([C + np.outer(np.full(15, .0165) * np.cos(q), V(0, 1, 0)).reshape(15, 3) * 0 + V(0, .0150 * np.cos(q), .0130 * np.sin(q)) for q in np.linspace(0, 2 * np.pi, 11)[:-1]], 1)), C, 10), felt, RIM, .06)
    for sd in (-1, 1):   # the arms go over the ears and hook behind them
        h_ = hinge[sd]; K_ = np.array([h_ + V(sd * -.004, -.012, -.006), h_ + V(sd * .040, -.020, -.055), V(sd * (ax - .07), .175, .36), V(sd * (ax + .020), .125, .10), V(sd * (ax + .045), .105, -.06), V(sd * (ax + .045), .045, -.165), V(sd * (ax + .025), -.055, -.215)]); t_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(K_, axis=0), axis=1))]; Q = PchipInterpolator(t_, K_)(np.linspace(0, t_[-1], 30))
        for _ in range(8): d_ = H.shell(Q); Q = Q + norm(grad(H.shell, Q)) * np.maximum(.030 - d_, 0)[:, None]; Q[2:] = smoothed(Q, 1.2)[2:]
        top_(cord(Q, .0165 - .0050 * ss(.0, .5, np.linspace(0, 1, 30)), 7), felt, RIM, .06)
        # drops in her ears
        e = V(sd * (ax + .085), ay - ar * 1.00, -.045); top_(cord(e + np.stack([[0, np.cos(q) * .024 - .012, np.sin(q) * .024] for q in np.linspace(0, 2 * np.pi, 15)[:-1]]), .0050, 6, True), brass); top_(ball(e - V(0, .052, 0), .0145, 10, 7), pearl); top_(ball(e - V(0, .104, 0), .0400, 13, 9), felt, V(.030, .330, .335), .10); top_(ball(e - V(0, .150, 0), .0110, 8, 6), brass)
    s.parts += hp; from guests import strands; W_ = s.wool; strands(J, W_['P'], W_['c'], W_['hw'], 1, 32 + g.integers(0, 4, len(W_['P'])), .92); J['blush'] = .95
SLEEVES = dict(bang=('cord', 3000), band=('sweater', 3000), nubi=('stripes', 3000), chuk=('cardi', 3000), yeong=('blouse', 3000), nugu=('denim', 3000), dani=('melton', 3000), oks=('cardi', 3000))
OVER = dict(yeong=('floral', 1000), nubi=('denim', 1000))
NECK_R = dict(bang=.275, band=.33, nubi=.285, chuk=.285, yeong=.285, nugu=.325, dani=.30, oks=.285)
if __name__ == '__main__':
    for n in WHO:
        s = Bench(n); pits(s, s.of(*SLEEVES[n]), over=s.of(*OVER[n]) if n in OVER else None); globals()[n if n != 'band' else 'band_'](s); neck(s, NECK_R[n]); hd_ = [q for q in s.parts if q.get('head')]
        for q in hd_: q['p0'], q['n0'] = q['p'], q['n']; q['p'], q['n'] = q['p'] @ s.R.T + s.C, q['n'] @ s.R.T   # their light is measured where they stand
        packed = pack
        def pack(J, a, ix, parts, _p=packed):
            for q in parts:
                if q.get('head'): q['p'], q['n'] = q['p0'], q['n0']
            return _p(J, a, ix, parts)
        s.done(); pack = packed
