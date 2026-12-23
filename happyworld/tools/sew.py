"""Needle and thread for the living puppets: straightens cut edges, folds knitted borders, closes seams and stitches them by hand."""
import numpy as np
from mathutils.bvhtree import BVHTree
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9); step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def normals(p, i): f = np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]); n = np.zeros_like(p); [np.add.at(n, i[:, k], f) for k in range(3)]; return unit(n)
def loops(i, least=10):
    """Every open edge of a piece of cloth, walked with the cloth on the left."""
    e = np.concatenate([i[:, [0, 1]], i[:, [1, 2]], i[:, [2, 0]]]); _, inv, n = np.unique(np.sort(e, 1), axis=0, return_inverse=True, return_counts=True); b = e[n[inv.ravel()] == 1]; nx = {}; [nx.setdefault(int(u), []).append(int(v)) for u, v in b]; out = []
    while nx:
        s = next(iter(nx)); L = [s]; c = s
        while c in nx:
            v = nx[c].pop(); nx[c] or nx.pop(c)
            if v == s: break
            L.append(v); c = v
        if len(L) >= least: out.append(np.array(L))
    return out
def arc(P): d = np.linalg.norm(np.roll(P, -1, 0) - P, axis=1); return np.r_[0, np.cumsum(d)[:-1]], d.sum()
def even(P, s):
    """A closed line, smoothed along its own length."""
    t, T = arc(P); g = np.abs(t[:, None] - t[None]); g = np.minimum(g, T - g); w = np.exp(-g * g / (2 * s * s)) * (np.roll(np.diff(np.r_[t, T]), 0) + np.roll(np.diff(np.r_[t, T]), 1) + 1e-6)[None] / 2; return w @ P / w.sum(1, keepdims=True)
def tidy(a, s=.085):
    """Trims the ragged edge the scissors left, and lets the cloth beside it follow."""
    p, i = a['p'].copy(), a['i']; lab = np.arange(len(p))   # throw away the snippets
    for _ in range(200):
        m = lab[i].min(1); o = lab.copy(); [np.minimum.at(lab, i[:, k], m) for k in range(3)]; lab = lab[lab]
        if (o == lab).all(): break
    c = np.bincount(lab[i[:, 0]], minlength=len(p)); i = i[c[lab[i[:, 0]]] > max(60, .03 * len(i))]; D = np.zeros_like(p); fix = np.zeros(len(p), bool)
    for L in loops(i):
        P = p[L]; a0 = even(P, .035); t, T = arc(a0); k = max(1, int(len(L) * .13 / max(T, .13))); u = unit(np.roll(a0, -k, 0) - a0); v = unit(a0 - np.roll(a0, k, 0)); bend = np.degrees(np.arccos(np.clip((u * v).sum(1), -1, 1))); w = step(35, 75, bend); w = np.max([np.roll(w, r) for r in range(-k // 2, k // 2 + 1)], 0)[:, None]; w = even(np.repeat(w, 3, 1), .03)[:, :1]; Q = even(P, s) * (1 - w) + a0 * w; D[L] = Q - P; fix[L] = True
    e = np.concatenate([i[:, [0, 1]], i[:, [1, 2]], i[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); F = D.copy()
    for _ in range(14): q = np.zeros_like(p); n = np.zeros(len(p)); np.add.at(q, e[:, 0], F[e[:, 1]]); np.add.at(n, e[:, 0], 1); F = np.where(fix[:, None], D, q / np.maximum(n, 1)[:, None] * .93)
    a = dict(a, p=p + F, i=i); u, inv = np.unique(i, return_inverse=True); return {k: (inv.reshape(-1, 3) if k == 'i' else v[u]) for k, v in a.items()}
def edge(a, L, off, up):
    """The line that runs `off` inside an edge, lying on the cloth: points, normals, along."""
    p, i = a['p'], a['i']; N = normals(p, i); P = even(p[L], .02); n = unit(even(N[L], .03)); t = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0)); T = BVHTree.FromPolygons([tuple(v) for v in p], [tuple(int(v) for v in q) for q in i]); Q = P + np.cross(n, t) * off; Q = even(Q, .025); h = [T.find_nearest(tuple(v)) for v in Q]; q = np.array([tuple(x[0]) for x in h]); m = unit(even(np.array([N[i[x[2]]].mean(0) for x in h]), .03)); return q + m * up, m
def line(P, N, L=.034, gap=.017, r=.0062, high=.0068, closed=True, slant=0, seed=0, part=lambda q: np.ones(len(q), bool)):
    """Stitches: each one a little loaf of thread pulled tight at both ends."""
    if closed: P, N = np.r_[P, P[:1]], np.r_[N, N[:1]]
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; g = np.random.default_rng(seed); s = np.arange(gap, d[-1] - L, L + gap)
    if not len(s): return None
    s = s + g.normal(0, gap * .16, len(s)); l = L * g.uniform(.86, 1.12, len(s)); at = lambda A, t: np.stack([np.interp(t, d, A[:, k]) for k in range(3)], 1); a, b = at(P, s), at(P, s + l); n = unit(at(N, s + l / 2)); t = unit(b - a); x = np.cross(n, t); ok = part((a + b) / 2)
    if not ok.any(): return None
    if slant: a, b = a - x * slant * .5, b + x * slant * .5; t = unit(b - a); x = np.cross(n, t)
    j = g.normal(0, .12, (len(s), 1)); a, b = a + x * j * r * 2, b - x * j * r * 2; a, b, n, t, x = (v[ok] for v in (a, b, n, t, x)); return loaf(a, b, n, t, x, r, high)
def loaf(a, b, n, t, x, r, high):
    m = len(a); p, nn = [], []
    if not m: return dict(p=np.zeros((0, 3)), n=np.zeros((0, 3)), i=np.zeros((0, 3), int))
    for u, w, h in ((0, .45, -.25), (.22, 1, .85), (.78, 1, .85), (1, .45, -.25)):
        c = a + (b - a) * u
        for e in (-1, 0, 1): p.append(c + x * r * w * e + n * high * (h - (abs(e) * .75))); nn.append(unit(x * e * .9 + n * (1.0 if e == 0 else .5) + t * (.55 if u > .9 else -.55 if u < .1 else 0)))
    p, nn = np.stack(p, 1), np.stack(nn, 1); f = np.array([[r_ * 3 + c, r_ * 3 + c + 1, r_ * 3 + c + 3] if k == 0 else [r_ * 3 + c + 1, r_ * 3 + c + 4, r_ * 3 + c + 3] for r_ in range(3) for c in range(2) for k in range(2)]); q = p[0]; s_ = np.cross(q[f[0, 1]] - q[f[0, 0]], q[f[0, 2]] - q[f[0, 0]]) @ n[0] if m else 1; f = f if s_ > 0 else f[:, ::-1]
    return dict(p=p.reshape(-1, 3), n=nn.reshape(-1, 3), i=(f[None] + np.arange(m)[:, None, None] * 12).reshape(-1, 3))
def border(a, L, up, wide=.052, thick=.030, rib=.078, part=None):
    """A ribbed band knitted on to an edge."""
    P, N = edge(a, L, wide * .55, up); t, T = arc(P); m = int(T / rib) * 4; s = np.arange(m) * T / m; I = lambda A: np.stack([np.interp(s, np.r_[t, T], np.r_[A[:, k], A[:1, k]]) for k in range(3)], 1); P, N = even(I(P), .05), unit(even(I(N), .05)); t_ = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0)); x = np.cross(N, t_); k = 9; an = np.linspace(0, 2 * np.pi, k + 1)[:-1]; w = 1 + .16 * np.cos(np.arange(m) * np.pi / 2)[:, None]; c, s_ = np.cos(an)[None], np.sin(an)[None]; q = P[:, None] + x[:, None] * (wide * c * (.94 + .06 * w))[..., None] + N[:, None] * (thick * s_ * w)[..., None]; i = []; r, c_ = np.meshgrid(np.arange(m), np.arange(k), indexing='ij'); A, B, C, D = r * k + c_, r * k + (c_ + 1) % k, (r + 1) % m * k + c_, (r + 1) % m * k + (c_ + 1) % k; i = np.concatenate([np.stack([A, B, C], -1).reshape(-1, 3), np.stack([B, D, C], -1).reshape(-1, 3)]); q = q.reshape(-1, 3); n = normals(q, i); i, n = (i, n) if ((q - np.repeat(P, k, 0)) * n).sum() > 0 else (i[:, ::-1], -n)
    if part is not None: ok = part(np.repeat(P, k, 0))[i].all(1); i = i[ok]
    u, inv = np.unique(i, return_inverse=True); return dict(p=q[u], n=n[u], i=inv.reshape(-1, 3))
def slit(q, f, c, dom):
    """Cuts the triangles of q along f = c, sharing every new point, so that nothing opens up."""
    p, i = q['p'], q['i']; v = f(p) - c; e = np.concatenate([i[:, [0, 1]], i[:, [1, 2]], i[:, [2, 0]]]); s = np.sort(e, 1); u, inv = np.unique(s, axis=0, return_inverse=True); inv = inv.ravel(); a, b = v[u[:, 0]], v[u[:, 1]]; k = a / np.where(np.abs(a - b) < 1e-12, 1, a - b); mk = (a * b < 0) & (k > .04) & (k < .96) & dom((p[u[:, 0]] + p[u[:, 1]]) / 2)
    if not mk.any(): return q
    new = np.full(len(u), -1); new[mk] = len(p) + np.arange(mk.sum()); w = k[mk]; o = {}
    for n, x in q.items():
        if n in ('i', 'head'): o[n] = x; continue
        A, B = x[u[mk, 0]], x[u[mk, 1]]; y = np.where(w < .5, A, B) if n in ('m',) else A if n == 'b' else (A * (1 - w) + B * w if x.ndim == 1 else A * (1 - w[:, None]) + B * w[:, None]); o[n] = np.concatenate([x, y])
    E = new[inv].reshape(3, -1).T; cnt = (E >= 0).sum(1); T = [i[cnt == 0]]
    for r in np.nonzero(cnt)[0]:
        t, m = i[r], E[r]
        for z in range(3):
            t_, m_ = np.roll(t, -z), np.roll(m, -z)   # m_[0]: 0-1, m_[1]: 1-2, m_[2]: 2-0
            if cnt[r] == 1 and m_[0] >= 0: T.append(np.array([[t_[0], m_[0], t_[2]], [m_[0], t_[1], t_[2]]])); break
            if cnt[r] == 2 and m_[0] >= 0 and m_[2] >= 0: T.append(np.array([[t_[0], m_[0], m_[2]], [m_[0], t_[1], t_[2]], [m_[0], t_[2], m_[2]]])); break
    o['i'] = np.concatenate(T); return o
def seam(q, f, dom, w=.020, deep=.013, dark=.50):
    """Two edges of fleece pulled together: a valley, a soft swelling either side, the pile lying down in it. dom(p) fades it out."""
    d = lambda p: dom(p) > .02
    for c in (-w * 1.9, -w * .85, 0, w * .85, w * 1.9): q = slit(q, f, c, d)
    t = f(q['p']); e = dom(q['p']); h = 1e-3; G = np.stack([(f(q['p'] + v) - f(q['p'] - v)) / 2 / h for v in np.eye(3) * h], 1); n = q['n']; G = unit(G - n * (G * n).sum(1, keepdims=True)); g = step(w * .8, 0, np.abs(t)) * e; puff = np.exp(-((np.abs(t) - w) / (w * .7)) ** 2) * e; lean = np.where(np.abs(t) > w * .2, np.sign(t), 0) * np.exp(-((np.abs(t) - w * .6) / (w * .7)) ** 2) * e; q['p'] = q['p'] - n * (g * deep - puff * .0045)[:, None]; q['n'] = unit(n - G * (lean * .55)[:, None]); q['col'] = q['col'] * (1 - dark * g - .10 * puff * (np.abs(t) < w))[:, None]; q['fur'] = q['fur'] * (1 - .82 * g); L = np.nonzero((np.abs(t) < w * .06) & (e > .35))[0]; return q, L
def cord(a, f, th, r=.026):
    """A round seam laid over the line f(rest) = 0 on a garment."""
    p, i = a['p'], a['i']; v = f(a['rest']); N = normals(p, i); nx = {}; at = {}
    def key(u, w): u, w = (u, w) if u < w else (w, u); k = v[u] / (v[u] - v[w]); at[(u, w)] = (p[u] * (1 - k) + p[w] * k, N[u] * (1 - k) + N[w] * k); return (u, w)
    for t in i[(np.sign(v[i]).min(1) < 0) & (np.sign(v[i]).max(1) > 0)]:
        q = [key(int(t[j]), int(t[(j + 1) % 3])) for j in range(3) if v[t[j]] * v[t[(j + 1) % 3]] < 0]
        if len(q) == 2: nx.setdefault(q[0], []).append(q[1]); nx.setdefault(q[1], []).append(q[0])
    out = []; done = set()
    for s in list(nx):
        if s in done: continue
        L = [s]; done.add(s); c = s
        while True:
            m = [q for q in nx[c] if q not in done]
            if not m: break
            c = m[0]; done.add(c); L.append(c)
        P = np.array([at[k][0] for k in L]); n = unit(np.array([at[k][1] for k in L]))
        if len(P) < 24 or arc(P)[1] < 1 or np.linalg.norm(P[0] - P[-1]) > .25: continue
        P = even(P, .07); n = unit(even(n, .07)); t, T = arc(P); m = int(T / .035); s_ = np.arange(m) * T / m; I = lambda A: np.stack([np.interp(s_, np.r_[t, T], np.r_[A[:, k], A[:1, k]]) for k in range(3)], 1); P, n = I(P), unit(I(n)); P = P + n * th * .9; t_ = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0)); x = np.cross(n, t_); k = 7; an = np.linspace(0, 2 * np.pi, k + 1)[:-1]; q = (P[:, None] + x[:, None] * (r * 1.5 * np.cos(an))[None, :, None] + n[:, None] * (r * .8 * np.sin(an))[None, :, None]).reshape(-1, 3); a_, b_ = np.meshgrid(np.arange(m), np.arange(k), indexing='ij'); A, B, C, D = a_ * k + b_, a_ * k + (b_ + 1) % k, (a_ + 1) % m * k + b_, (a_ + 1) % m * k + (b_ + 1) % k; j = np.concatenate([np.stack([A, B, C], -1).reshape(-1, 3), np.stack([B, D, C], -1).reshape(-1, 3)]); g = normals(q, j); j, g = (j, g) if ((q - np.repeat(P, k, 0)) * g).sum() > 0 else (j[:, ::-1], -g); out.append(dict(p=q, n=g, i=j))
    return out
