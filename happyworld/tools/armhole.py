"""python tools/armhole.py <names..|all> [folder] : the armhole, cut and sewn anew.
Where a sleeve was set in, both cloths ended in the teeth of the grid they were once made on: with the arm up it looked torn open under the arm, and the pattern was crushed there.
An even line is laid through the old edge. A strip of each cloth along it is cut away, and new cloth goes on from there in the same pattern, without stretching it, in rows that follow the seam:
the body's strip ends on the line, a little proud of the sleeve; the sleeve's dips to it and goes on under the body. Seen along the arm the two make one soft bend.
Run it after seen.mjs and wrist.py, before allowance.py, which then only lets both hang on the same bones. Once for each puppet."""
import json, os, sys, numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.sparse import coo_matrix, diags
from scipy.sparse.csgraph import breadth_first_order, connected_components
from scipy.sparse.linalg import splu
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); _a = sys.argv; sys.argv = ['x', 'x', 'none']
from stud import Puppet, unit, tree, V, ss
sys.argv = _a
WHO = {'bang': dict(proud=.0045, pucker=.0011, hollow=.27, near=.13), 'nugu': dict(proud=.0045, pucker=.0011, hollow=.27, near=.13), 'dani': dict(proud=.0040, pucker=.0011, hollow=.24, near=.13), 'band': dict(proud=.0030, pucker=.0012, hollow=.20, near=.13, hoops=True), 'nubi': dict(proud=.0020, pucker=.0013, hollow=.20, near=.13, hoops=True), 'yeong': dict(proud=.0020, pucker=.0013, hollow=.20, near=.13), 'oks': dict(proud=.0030, pucker=.0012, hollow=.20, near=.13), 'chuk': dict(proud=.0030, pucker=.0012, hollow=.20, near=.13, cloth=('cardi', 'ribs'))}   # hoops: `st` counts the stripes of this cloth, not the stitches of its seams. hollow: how far down under the arm the cloth of the body is laid anew; near: and how far from the line all the way round, where it lay crumpled in the corners
WIDE, STITCH, Q = .080, .046, 32767 / 4   # the first two as in engine.js
BODY, SLEEVE, STEP, NB = .055, .045, .020, 240   # how much of each cloth is cut away, how far apart the new columns stand, steps of the line
RB, RS, UNDER = (.046, .036, .026, .017, .009, .003, 0.), (.036, .026, .016, .008, .0025, 0.), (.010, .022, .036)
def smooth(x, s): return gaussian_filter1d(x, s, axis=0, mode='wrap')
NEXT = {0: (1,), 1: (0, 12), 2: (12, 1), 3: (2,), 12: (1, 0), 4: (5, 13, 1), 5: (4, 14, 13), 6: (14, 5), 13: (4, 5, 1), 14: (5, 4, 13), 7: (8, 15, 1), 8: (7, 16, 15), 9: (16, 8), 15: (7, 8, 1), 16: (8, 7, 15)}
def four(W):
    """a corner can hang on four bones. What the least of more than four held goes to the bone next to it: shared out among all the others it made a step in the cloth wherever another bone became the least, and with the arm up the seam had teeth there"""
    W = W / np.maximum(W.sum(1, keepdims=True), 1e-12)
    for _ in range(12):
        k = np.flatnonzero((W > .002).sum(1) > 4)
        if not len(k): break
        X = W[k]; j = np.where(X > .002, X, 9.).argmin(1); to = X.argmax(1); free = np.ones(len(k), bool)
        for b in np.unique(j):
            for c in NEXT.get(int(b), ()): g = free & (j == b) & (X[:, c] > .002); to[g] = c; free[g] = False
        i = np.arange(len(k)); W[k, to] += X[i, j]; W[k, j] = 0
    o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w /= np.maximum(w.sum(1, keepdims=True), 1e-12); return np.where(w > 1e-4, o, 0), w
def rows(t, weld):   # the edges that only one triangle has
    e = np.r_[t[:, :2], t[:, 1:], t[:, [2, 0]]]; o = np.r_[t[:, 2], t[:, 0], t[:, 1]]; k = np.sort(weld[e], 1); _, i, c = np.unique(k, axis=0, return_inverse=True, return_counts=True); g = (c[i.ravel()] == 1) & (k[:, 0] != k[:, 1]); return e[g], o[g]
def line(p):   # an even closed line through a ragged edge, starting at its lowest place
    c = np.array([p[:, 1].max() + p[:, 1].min(), p[:, 2].max() + p[:, 2].min()]) / 2; th = np.arctan2(p[:, 2] - c[1], p[:, 1] - c[0]); b = ((th + np.pi) / (2 * np.pi) * NB).astype(int) % NB; C = np.full((NB, 3), np.nan)
    for i in np.unique(b): C[i] = p[b == i].mean(0)
    g = np.flatnonzero(~np.isnan(C[:, 0])); C = np.stack([np.interp(np.arange(NB), np.r_[g[-1] - NB, g, g[0] + NB], np.r_[C[g[-1], j], C[g, j], C[g[0], j]]) for j in range(3)], 1)
    for k in range(4):
        L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[C, C[:1]], axis=0), axis=1))]; C = np.stack([np.interp(np.arange(NB) / NB * L[-1], L, np.r_[C[:, j], C[0, j]]) for j in range(3)], 1)
        if k == 2: f = np.fft.rfft(C, axis=0); f *= np.exp(-(np.arange(len(f)) / 6.5) ** 4)[:, None]; C = np.fft.irfft(f, NB, axis=0)   # an egg, as armholes are drawn
    C = np.roll(C, -int(C[:, 1].argmin()), 0); return C, np.linalg.norm(np.roll(C, -1, 0) - C, axis=1).sum()
def finer(B, S, X, K, zone, lim):   # an edge that is too long near the line is halved, whichever of its two triangles asks
    for _ in range(5):
        p = np.einsum('nij,njk->nik', B, X[S]); q = np.roll(p, -1, 1); cut = (np.linalg.norm(q - p, axis=2) > lim) & (K.query((p + q) / 2)[0] < zone); c = cut.sum(1)
        if not c.any(): break
        out, src = [B[c == 0]], [S[c == 0]]; M = (B + np.roll(B, -1, 1)) / 2
        k = c == 3; b, m = B[k], M[k]; out += [np.stack(x, 1) for x in ((b[:, 0], m[:, 0], m[:, 2]), (m[:, 0], b[:, 1], m[:, 1]), (m[:, 2], m[:, 1], b[:, 2]), (m[:, 0], m[:, 1], m[:, 2]))]; src += [S[k]] * 4
        for n in (1, 2):
            k = np.flatnonzero(c == n); f = cut[k].argmax(1) if n == 1 else (cut[k].argmin(1) + 1) % 3; o = (f[:, None] + np.arange(3)) % 3; i = np.arange(len(k))[:, None]; b, m = B[k][i, o], M[k][i, o]
            w = ((b[:, 0], m[:, 0], b[:, 2]), (m[:, 0], b[:, 1], b[:, 2])) if n == 1 else ((b[:, 0], m[:, 0], m[:, 1]), (m[:, 0], b[:, 1], m[:, 1]), (b[:, 0], m[:, 1], b[:, 2])); out += [np.stack(x, 1) for x in w]; src += [S[k]] * len(w)
        B, S = np.concatenate(out), np.concatenate(src)
    return B, S
def level(B, S, f):   # every triangle the line runs through is cut along it: f is how far beyond it each corner lies
    f = np.where(np.abs(f) < 1e-4, 0, f); c = (f > 0).any(1) & (f < 0).any(1); b, g, s = B[c], f[c], S[c]; k = np.where((g > 0).sum(1) == 1, (g > 0).argmax(1), (g < 0).argmax(1)); o = (k[:, None] + np.arange(3)) % 3; i = np.arange(len(b))[:, None]; b, g = b[i, o], g[i, o]
    t1, t2 = g[:, 0] / (g[:, 0] - g[:, 1]), g[:, 0] / (g[:, 0] - g[:, 2]); p, q = b[:, 0] + (b[:, 1] - b[:, 0]) * t1[:, None], b[:, 0] + (b[:, 2] - b[:, 0]) * t2[:, None]; z = np.zeros(len(b))
    N = np.concatenate([np.stack([b[:, 0], p, q], 1), np.stack([p, b[:, 1], b[:, 2]], 1), np.stack([p, b[:, 2], q], 1)]); h = np.concatenate([np.c_[g[:, 0], z, z], np.c_[z, g[:, 1], g[:, 2]], np.c_[z, g[:, 2], z]]); ok = np.abs(np.linalg.det(N)) > 1e-8; return np.concatenate([B[~c], N[ok]]), np.r_[S[~c], np.tile(s, 3)[ok]], np.concatenate([f[~c], h[ok]])
def bare(s, t, K, wide, keep):
    """the strip along the line is cut out of these triangles; what is left, and the fresh edge, one piece of cloth after another"""
    D = s.D; P = D['p']; near = (K.query(P[s.T[t]].reshape(-1, 3))[0].reshape(-1, 3).min(1) < .30); z, rest = t[near], t[~near]; X = P[s.T[z]]; B, S = finer(np.repeat(np.eye(3)[None], len(z), 0), np.arange(len(z)), X, K, .13, .030)
    p = np.einsum('nij,njk->nik', B, X[S]); B, S, h = level(B, S, K.query(p.reshape(-1, 3))[0].reshape(-1, 3) - wide); yes = h.sum(1) > 0; B, S, h = B[yes], S[yes], h[yes]; src = s.T[z][S]; whole = B.max(2) > 1 - 1e-9; idx = np.where(whole, np.take_along_axis(src, B.argmax(2), 1), -1); b, q = B[~whole], np.repeat(src[:, None], 3, 1)[~whole]; w_ = np.zeros((len(P), 32)); [np.add.at(w_, (np.arange(len(P)), D['b'][:, k]), D['w'][:, k]) for k in range(4)]
    N = {k: np.einsum('nj,nj...->n...', b, v[q].astype(float)) for k, v in D.items() if k not in ('b', 'w')}; N['n'] = unit(N['n']); N['b'], N['w'] = four(np.einsum('nj,njk->nk', b, w_[q]))
    for k in ('m', 'coat', *s.lay): N[k] = D[k][q[np.arange(len(q)), b.argmax(1)]]
    key = np.c_[np.round(N['p'] * Q), np.round(N['r'] / 4), np.round(N['st'] / 4), np.round(N['n'] * 20), N['m']].astype(int); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); n0 = s.add({k: v[first] for k, v in N.items()}); idx[~whole] = inv.ravel() + n0; line_ = np.unique(idx[h == 0]); idx = idx[(idx[:, 0] != idx[:, 1]) & (idx[:, 1] != idx[:, 2]) & (idx[:, 0] != idx[:, 2])]
    a = np.r_[idx, s.T[rest]]; P = s.D['p']; weld = np.unique(np.round(P * Q).astype(int), axis=0, return_inverse=True)[1].ravel(); e = weld[np.r_[a[:, :2], a[:, 1:]]]; c = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (weld.max() + 1,) * 2), False)[1][weld[a[:, 0]]]; n = np.bincount(c); far = np.zeros(len(n)); np.maximum.at(far, c, K.query(P[a].mean(1))[0]); good = keep(n, far); a = a[good[c]]; lost = int((~good[c]).sum())
    e, o = rows(a, weld); on = np.isin(weld, weld[line_]); g = on[e].all(1); return a, e[g], o[g], lost
def ring(s, e, o, L, K):
    """the fresh edge in order round the line: pieces of cloth, each a row of corners with its place along the line. One goes from corner to corner, as a thread would"""
    P, R = s.D['p'], s.D['r'][:, :2] / Q; w = np.unique(np.round(P * Q).astype(int), axis=0, return_inverse=True)[1].ravel()[e]; far = lambda a, b: np.linalg.norm(a - b); nb = {}
    for i, (a, b) in enumerate(w.tolist()): nb.setdefault(a, []).append(i); nb.setdefault(b, []).append(i)
    left = set(range(len(e))); chains = []
    while left:
        ends = [i for i in left if min(len([x for x in nb[k] if x in left]) for k in w[i]) == 1]; i = ends[0] if ends else min(left); k = next((k for k in w[i] if len([x for x in nb[k] if x in left]) == 1), w[i][0]); z = []
        while i is not None: left.discard(i); z.append((i, w[i][0] == k)); k = w[i][1] if w[i][0] == k else w[i][0]; i = next((x for x in nb[k] if x in left), None)
        chains.append(z)
    chains.sort(key=len, reverse=True); z = chains[0]; lost = sum(len(c) for c in chains[1:]); E_ = np.array([e[i] if f else e[i][::-1] for i, f in z]); O_ = np.array([o[i] for i, _ in z]); at = K.query(P[E_.ravel()])[1].reshape(-1, 2) / len(K.data) * L; d = (at[:, 1] - at[:, 0] + L / 2) % L - L / 2
    if d.sum() < 0: E_, O_, at, d = E_[::-1, ::-1], O_[::-1], at[::-1, ::-1], -d[::-1]
    gap = far(P[E_[0, 0]], P[E_[-1, 1]]); n = len(E_); new = [k for k in range(n) if far(R[E_[k, 0]], R[E_[k - 1, 1]]) > .006] or [0]; out = []
    for j, k in enumerate(new):
        q = [(k + x) % n for x in range(((new[(j + 1) % len(new)] - k - 1) % n) + 1)]; z = np.maximum.accumulate(at[q[0], 0] + np.r_[0, np.cumsum(d[q])]); out.append((np.r_[E_[q[0], 0], E_[q, 1]], z, O_[q]))
    return out, lost, gap
def across(s, v, t, hoops):
    """how fast the stripes run, along either thread of the cloth, at these corners of its edge"""
    D = s.D; R, S = D['r'][:, :2] / Q, D['st'] / 32767 * 8; u = np.unique(t); k = cKDTree(D['p'][u]); out = np.zeros((len(v), 2)); last = None
    for i, (x, r0, s0) in enumerate(zip(D['p'][v], R[v], S[v])):
        q = u[k.query_ball_point(x, .11)]; q = q[(np.linalg.norm(R[q] - r0, axis=1) < .16) & (np.abs(S[q] - s0) < .9)]
        if len(q) > 5:
            X = np.c_[np.ones(len(q)), R[q] - r0]; w = np.exp(-((R[q] - r0) ** 2).sum(1) / .07 ** 2); A = X.T @ (X * w[:, None]) + np.diag([0, 1e-4, 1e-4]); last = np.linalg.solve(A, X.T @ (w * (S[q] - s0)))[1:]
        out[i] = last if last is not None else 0
    return gaussian_filter1d(out, 3, axis=0, mode='nearest')
def strip(s, run, L, body, lie, rz, K_):
    """new cloth on from the fresh edge: lie(u, k) says where row k lies. K_: for a striped cloth, the cloth it goes on from"""
    D = s.D; R = D['r'][:, :2] / Q; T_ = []; n_rows = len(lie.rows); n_st = round(L / STITCH) * STITCH / L
    for v, z, side in run:
        if z[-1] - z[0] < 1e-4: continue
        k0, k1 = np.ceil(z[0] / L - 1e-9), np.floor(z[-1] / L + 1e-9); br = [z[0]] + [k * L for k in np.arange(k0, k1 + 1) if z[0] + .004 < k * L < z[-1] - .004] + [z[-1]]; cols = [np.linspace(a, b, max(int(round((b - a) / STEP)), 1) + 1) for a, b in zip(br[:-1], br[1:])]
        fine = np.linspace(z[0], z[-1], max(int((z[-1] - z[0]) / .004), 2) + 1); zz = np.maximum.accumulate(z + np.arange(len(z)) * 1e-9); rc = np.stack([np.interp(fine, zz, R[v, j]) for j in (0, 1)], 1); sg = .022 / (fine[1] - fine[0]); pad = min(len(fine) - 1, int(3 * sg) + 1); ext = np.r_[2 * rc[:1] - rc[pad:0:-1], rc, 2 * rc[-1:] - rc[-2:-pad - 2:-1]]; rs = gaussian_filter1d(ext, sg, axis=0)[pad:pad + len(fine)]; tg = gaussian_filter1d(np.gradient(ext, axis=0), sg * 1.6, axis=0)[pad:pad + len(fine)]; pr = unit(np.c_[-tg[:, 1], tg[:, 0]])
        mid = (zz[:-1] + zz[1:]) / 2; old = R[side] - (R[v[:-1]] + R[v[1:]]) / 2; pm = np.stack([np.interp(mid, fine, pr[:, j]) for j in (0, 1)], 1); w = np.diff(zz); pr = pr * -np.sign(((old * pm).sum(1) * w).sum())   # the new cloth lies on the other side of the edge than the old
        gs = across(s, v, K_, True) if K_ is not None else None; top, tops, turns, twin = [], [], [], {}; get = lambda x, u: np.stack([np.interp(u, zz, x[v, j]) for j in range(x.shape[1])], 1) if x.ndim == 2 else np.interp(u, zz, x[v]); w_ = np.zeros((len(v), 32)); [np.add.at(w_, (np.arange(len(v)), D['b'][v, k]), D['w'][v, k]) for k in range(4)]
        for c in cols:
            m = len(c); g = np.stack([np.interp(c, fine, pr[:, j]) for j in (0, 1)], 1); r0 = np.stack([np.interp(c, fine, rs[:, j]) for j in (0, 1)], 1); W = np.stack([np.interp(c, zz, w_[:, j]) for j in range(32)], 1); o, w = four(W); mine = v[np.abs(zz[:, None] - c[None]).argmin(0)]; turn = np.round((c[0] + c[-1]) / 2 / L - .5); N = {k: [] for k in D}
            for k in range(n_rows):
                p, n, arc, phi, dark = lie(c, k); N['p'].append(p); N['n'].append(n); N['r'].append(np.c_[(r0 + g * arc[:, None]) * Q, np.full(m, rz * np.clip(WIDE - abs(phi), 0, WIDE) * Q)]); N['st'].append(((c - turn * L) * n_st + 1.) * 32767 / 8 if gs is None else get(D['st'], c) + (np.stack([np.interp(c, zz, gs[:, j]) for j in (0, 1)], 1) * (r0 + g * arc[:, None] - np.stack([np.interp(c, zz, R[v, j]) for j in (0, 1)], 1))).sum(1) * 32767 / 8); N['ao'].append(get(D['ao'], c) * dark); N['c'].append(get(D['c'], c)); N['fur'].append(get(D['fur'], c) if not body else np.zeros(m)); N['b'].append(o); N['w'].append(w)
                for q in ('m', 'coat', *s.lay): N[q].append(D[q][mine])
            n0 = s.add({k: np.concatenate(x) for k, x in N.items()}); D = s.D; i, j = np.mgrid[:n_rows - 1, :m - 1]; q = (i * m + j).ravel() + n0; f = ((i + j) % 2 == 1).ravel()[:, None]; T_ += [np.where(f, np.c_[q, q + 1, q + m], np.c_[q, q + 1, q + m + 1]), np.where(f, np.c_[q + 1, q + m + 1, q + m], np.c_[q, q + m + 1, q + m])]; top += list(range(n0, n0 + m)); tops += list(c); turns += [turn] * m
        i = j = 0; zp = []
        while i < len(v) - 1 or j < len(top) - 1:
            if j == len(top) - 1 or (i < len(v) - 1 and zz[i + 1] <= tops[j + 1]): zp.append((twin.setdefault((i, turns[j]), len(twin)), twin.setdefault((i + 1, turns[j]), len(twin)), top[j] - 10 ** 7)); i += 1
            else: zp.append((twin.setdefault((i, turns[j + 1]), len(twin)), top[j + 1] - 10 ** 7, top[j] - 10 ** 7)); j += 1
        q, tn = np.array(list(twin)).T; N = {k: x[v[q.astype(int)]].copy() for k, x in D.items()}; N['r'][:, 2] = rz * np.clip(WIDE - lie.wide, 0, WIDE) * Q; N['st'] = ((z[q.astype(int)] - tn * L) * n_st + 1.) * 32767 / 8 if gs is None else N['st']; n0 = s.add(N); D = s.D; zp = np.array(zp); T_.append(np.where(zp < 0, zp + 10 ** 7, zp + n0));   # the edge of the old cloth once more, for the picture of this seam: a seam that runs into it used to end in a tangle of thread
        R = D['r'][:, :2] / Q
    t = np.concatenate(T_); P = D['p']; fc = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); ok = np.linalg.norm(fc, axis=1) > 1e-9; fl = (fc * D['n'][t].sum(1)).sum(1) < 0; return np.where(fl[:, None], t[:, ::-1], t)[ok]
class Lie:   # where a place of the new cloth lies: u along the line, row k
    def __init__(s, L, rows, P, N, A, phi, dark, wide): s.L, s.rows, s.P, s.N, s.A, s.phi, s.dark, s.wide = L, rows, P, N, A, phi, dark, wide
    def __call__(s, u, k):
        x = (u / s.L % 1) * NB; i = np.floor(x).astype(int) % NB; f = (x - np.floor(x))[:, None]; g = lambda a: a[i] * (1 - f) + a[(i + 1) % NB] * f; return g(s.P[k]), unit(g(s.N[k])), g(s.A[k][:, None])[:, 0], s.phi[k], s.dark[k]
def cots(x, ar): return np.stack([np.clip(((x[:, (j + 1) % 3] - x[:, j]) * (x[:, (j + 2) % 3] - x[:, j])).sum(1) / (2 * ar), .05, 6) for j in range(3)], 1)
def faced(tri, w, P, N):   # the corners of every triangle in such an order that it turns the same side out as its neighbours; for a whole piece of cloth the side its corners say
    m = len(tri); e = np.r_[w[:, :2], w[:, 1:], w[:, [2, 0]]]; of = np.tile(np.arange(m), 3); k = np.sort(e, 1); _, g, c = np.unique(k, axis=0, return_inverse=True, return_counts=True); o = np.argsort(g.ravel(), kind='stable'); o = o[c[g.ravel()[o]] == 2]; a, b = o[::2], o[1::2]; turned = e[a, 0] == e[b, 0]
    G = coo_matrix((np.r_[turned, turned] + 1, (np.r_[of[a], of[b]], np.r_[of[b], of[a]])), (m, m)).tocsr(); G.data = np.minimum(G.data, 2); n, lab = connected_components(G, False); f = np.zeros(m, bool); cr = np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]); out = (cr * unit(N[tri].sum(1))).sum(1)
    for q in range(n):
        first = np.flatnonzero(lab == q)[0]; order, pre = breadth_first_order(G, first, False)
        for x in order[1:]: f[x] = f[pre[x]] ^ (G[pre[x], x] == 2)
        if (out[order] * np.where(f[order], -1, 1)).sum() < 0: f[order] ^= True
    return np.where(f[:, None], tri[:, ::-1], tri)
def low(x, K, C): return ss(C[:, 1].min() + .36, C[:, 1].min() + .12, K.data[K.query(x)[1], 1])   # 1 under the arm, 0 at the chest and the back
def evenly(e, hem, at, K):   # the corners of a crumpled edge along the line, each after the one before
    e = e[hem[e].all(1)]; nb = {}; [(nb.setdefault(a, []).append(b), nb.setdefault(b, []).append(a)) for a, b in e.tolist()]; left = set(nb); out = np.zeros((len(hem), 3)); out[hem] = K.data[at[hem]]; n = len(K.data)
    while left:
        ends = [k for k in left if sum(x in left for x in nb[k]) == 1]; k = ends[0] if ends else min(left); z = []
        while k is not None: left.discard(k); z.append(k); k = next((x for x in nb[k] if x in left), None)
        if len(z) < 8: continue
        v = at[z].astype(float); d = (np.diff(v) + n / 2) % n - n / 2; v = np.r_[v[0], v[0] + np.cumsum(d)]; g = np.sign(v[-1] - v[0]) or 1.; v = v * g; loop = not ends; w = np.concatenate([v - n, v, v + n]) if loop else v; w = (np.maximum.accumulate(w) + np.minimum.accumulate(w[::-1])[::-1]) / 2; w = gaussian_filter1d(w, 5, mode='nearest'); w = w[len(z):2 * len(z)] if loop else w; out[z] = K.data[np.round(w * g).astype(int) % n]
    return out
def hollow(s, t, K, weld, C, deep, near=0.):
    """under the arm the body used to turn out to the sleeve at a right angle: with the arm up it stood there like a shelf, its pattern crushed. The cloth is laid from the side of the body to the line in one even bend"""
    D = s.D; P = D['p']; t = t[K.query(P[s.T[t]].reshape(-1, 3))[0].reshape(-1, 3).min(1) < deep + .16]; tri = s.T[t] = faced(s.T[t], weld[s.T[t]], P, D['n']); u, inv = np.unique(weld[tri], return_inverse=True); inv = inv.reshape(-1, 3); first = np.zeros(weld.max() + 1, int); first[weld] = np.arange(len(weld)); X = P[first[u]].copy(); X0 = X.copy(); n = len(u); edge, _ = rows(tri, weld); rim = np.isin(u, weld[edge.ravel()]); d, i = K.query(X); l = low(X, K, C); hem = rim & (d < .09); X[hem] += (K.data[i[hem]] - X[hem]) * np.maximum(l, near > 0)[hem][:, None]; free = ~rim & (d < np.maximum(deep * l, near)); f, h = np.flatnonzero(free), np.flatnonzero(~free)
    if near:   # spread evenly first, or the crumples would be taken for cloth
        X[hem] = evenly(np.unique(np.sort(np.searchsorted(u, weld[edge]), 1), axis=0), hem, i, K)[hem]
        e = np.r_[inv[:, :2], inv[:, 1:], inv[:, [2, 0]]]; G = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); G.data[:] = 1; G = diags(np.asarray(G.sum(1)).ravel()) - G; G = G.tocsr(); X[f] = splu(G[f][:, f].tocsc()).solve(-(G[f][:, h] @ X[h]))
    A = (X if near else X0)[inv]; ar = np.linalg.norm(np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]), axis=1) / 2 + 1e-9; c = cots(A, ar); I, J_, W = [np.concatenate([f(j) for j in range(3)]) for f in (lambda j: inv[:, (j + 1) % 3], lambda j: inv[:, (j + 2) % 3], lambda j: c[:, j])]; L = coo_matrix((np.r_[W, W, -W, -W], (np.r_[I, J_, I, J_], np.r_[I, J_, J_, I])), (n, n)).tocsr(); M = np.zeros(n); [np.add.at(M, inv[:, j], ar / 3) for j in range(3)]; E = L.T @ diags(~rim / np.maximum(M, 2e-5)) @ L; X[f] = splu(E[f][:, f].tocsc()).solve(-(E[f][:, h] @ X[h]))
    at = np.full(weld.max() + 1, -1); at[u] = np.arange(n); v = np.unique(tri); P[v] = X[at[weld[v]]]; cr = np.cross(X[inv[:, 1]] - X[inv[:, 0]], X[inv[:, 2]] - X[inv[:, 0]]); N = np.zeros((n, 3)); [np.add.at(N, inv[:, j], cr) for j in range(3)]; N = unit(N); g = np.linalg.norm(X - X0, axis=1); k = ss(0, .004, g)[at[weld[v]]][:, None]; D['n'][v] = unit(D['n'][v] * (1 - k) + N[at[weld[v]]] * k)
    plain = np.array([not x.get('uv') for x in s.J['mats']])[D['m']]; small = np.flatnonzero(plain); dd, ii = cKDTree(X0).query(P[small]); o = dd < .03; other = s.T[(~plain & ~D['run'] & (D['m'] != np.bincount(D['m'][v]).argmax()))[s.T[:, 0]]]
    if o.any() and len(other):   # a thread that lies on it goes with it; the binding of a waistcoat is sewn to the waistcoat, not to the blouse under it
        e = s.T[plain[s.T[:, 0]]]; e = np.r_[weld[e[:, :2]], weld[e[:, 1:]]]; c = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (weld.max() + 1,) * 2), False)[1][weld[small]]; k = np.flatnonzero(o); To, Tt = tree(P, other), tree(X0, inv); g = np.array([(Tt.find_nearest(V(P[i]))[3] or 0.) - (lambda h: h[3] if h[0] is not None else 9.)(To.find_nearest(V(P[i]), .2)) for i in small[k]]); z = np.zeros(c.max() + 1); np.add.at(z, c[k], g); o &= z[c] <= 0
    P[small[o]] += (X - X0)[ii[o]]
    # what goes with the arm and what stays with the chest: one passes into the other over a hand's breadth. It was a step there, and in the step a black fold
    W = np.zeros((n, 32)); cnt = np.zeros(n); [np.add.at(W, (at[weld[v]], D['b'][v, k]), D['w'][v, k]) for k in range(4)]; W /= W.sum(1, keepdims=True); A = X[inv]; ar = np.linalg.norm(np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]), axis=1) / 2 + 1e-9; c = cots(A, ar); w = np.concatenate([c[:, j] for j in range(3)]); L = coo_matrix((np.r_[w, w, -w, -w], (np.r_[I, J_, I, J_], np.r_[I, J_, J_, I])), (n, n)).tocsr(); M = np.zeros(n); [np.add.at(M, inv[:, j], ar / 3) for j in range(3)]; outer = rim & ~hem; f, h = np.flatnonzero(~outer), np.flatnonzero(outer); S = (diags(M) + .11 ** 2 * L / 2).tocsr(); Y = W.copy(); Y[f] = splu(S[f][:, f].tocsc()).solve((M[:, None] * W)[f] - S[f][:, h] @ W[h]); gi = np.maximum(ss(deep + .14, deep - .02, d) * l, ss(near + .10, near - .02, d) * (near > 0))[:, None]; Y = W * (1 - gi) + np.maximum(Y, 0) * gi
    far_ = (diags(M) + .20 ** 2 * L / 2).tocsr(); lu = splu(far_[f][:, f].tocsc())   # its shade and its dirt were those of a place nobody saw
    for k_ in ('ao', 'c'): q = D[k_].reshape(len(P), -1); w = np.zeros((n, q.shape[1])); np.add.at(w, at[weld[v]], q[v]); w /= np.bincount(at[weld[v]], minlength=n)[:, None]; w_ = w.copy(); w_[f] = lu.solve((M[:, None] * w)[f] - far_[f][:, h] @ w[h]); gk = gi[at[weld[v]]]; q[v] = q[v] * (1 - gk) + np.maximum(w_[at[weld[v]]], 92 if k_ == 'ao' else 0) * gk
    o4, y4 = four(Y); ch = gi[:, 0] > .01; k = at[weld[v]]; e_ = ch[k]; D['b'][v[e_]], D['w'][v[e_]] = o4[k[e_]], y4[k[e_]]; o &= ch[ii]; D['b'][small[o]], D['w'][small[o]] = o4[ii[o]], y4[ii[o]]; return g.max()
def calm(s, t, K, weld, C, deep, a=.11, b=.24, anew=False):
    """the cloth beside the seam had been crushed when it was first draped: its dents go out of it, and then the pattern is let go until it lies at its own size again"""
    D = s.D; P = D['p']; wide = max(deep + .05 - b, 0); t = t[K.query(P[s.T[t]].reshape(-1, 3))[0].reshape(-1, 3).min(1) < b + wide + .08]; tri = s.T[t] = faced(s.T[t], weld[s.T[t]], P, D['n']); w = weld[tri]; u, inv = np.unique(w, return_inverse=True); inv = inv.reshape(-1, 3); first = np.zeros(weld.max() + 1, int); first[weld] = np.arange(len(weld)); X = P[first[u]].copy(); n = len(u); e = np.r_[inv[:, :2], inv[:, 1:], inv[:, [2, 0]]]; G = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr(); G.data[:] = 1; deg = np.asarray(G.sum(1)).ravel(); edge, _ = rows(tri, weld); rim = np.isin(u, weld[edge.ravel()]); lam = (1 - ss(a, b, K.query(X)[0])) * ~rim; X0 = X.copy()
    for _ in range(24):
        c = np.cross(X[inv[:, 1]] - X[inv[:, 0]], X[inv[:, 2]] - X[inv[:, 0]]); N = np.zeros((n, 3)); [np.add.at(N, inv[:, j], c) for j in range(3)]; N = unit(N); L = G @ X / deg[:, None] - X; X = X + N * ((L * N).sum(1) * lam * .6)[:, None]
    at = np.full(weld.max() + 1, -1); at[u] = np.arange(n); v = np.unique(tri); P[v] = X[at[weld[v]]]; flat = unit(N); k = lam[at[weld[v]]][:, None]; D['n'][v] = unit(D['n'][v] * (1 - k) + flat[at[weld[v]]] * k); moved = np.linalg.norm(X - X0, axis=1).max()
    # the pattern: every triangle wants to lie as large in it as it is, only turned
    vs = v; _, one, node = np.unique(np.c_[weld[vs], np.round(D['r'][vs, :2])].astype(int), axis=0, return_index=True, return_inverse=True); node = node.ravel(); v = vs[one]; m = len(v); idx = np.full(len(P), -1); idx[vs] = node; q = idx[tri];   # corners that are double only for their light or their stitches are one place of the pattern
    A = P[tri]; e1, e2 = A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]; ux = unit(e1); nn = np.cross(e1, e2); ar = np.linalg.norm(nn, axis=1) / 2; good = ar > 1e-8; q, e1, e2, ux, nn, ar = q[good], e1[good], e2[good], ux[good], unit(nn[good]), ar[good]; uy = np.cross(nn, ux); x = np.zeros((len(q), 3, 2)); x[:, 1, 0] = (e1 * ux).sum(1); x[:, 2, 0], x[:, 2, 1] = (e2 * ux).sum(1), (e2 * uy).sum(1); R = D['r'][v, :2] / Q
    G_ = np.stack([R[q[:, 1]] - R[q[:, 0]], R[q[:, 2]] - R[q[:, 0]]], 2) @ np.linalg.inv(np.stack([x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]], 2)); out = K.query(P[v[q]].mean(1))[0] > b + .5 * wide; own = np.linalg.norm(G_, axis=2); i = np.argsort(own[out], 0); cum = np.cumsum(ar[out][i], 0); size = np.array([own[out][i[:, k], k][np.searchsorted(cum[:, k], cum[-1, k] / 2)] for k in (0, 1)]) if out.sum() > 40 else np.ones(2); R = R / size   # some cloths were laid a little wide or long on purpose
    det = np.linalg.det(np.stack([R[q[:, 1]] - R[q[:, 0]], R[q[:, 2]] - R[q[:, 0]]], 1)); piece = connected_components(coo_matrix((np.ones(len(q) * 2), (np.r_[q[:, 0], q[:, 1]], np.r_[q[:, 1], q[:, 2]])), (m, m)), False)[1]; s_ = np.zeros(piece.max() + 1); np.add.at(s_, piece[q[:, 0]], det); x[..., 1] *= np.where(s_[piece[q[:, 0]]] < 0, -1, 1)[:, None]
    cot = np.zeros((len(q), 3)); [cot.__setitem__((slice(None), j), np.clip(((x[:, (j + 1) % 3] - x[:, j]) * (x[:, (j + 2) % 3] - x[:, j])).sum(1) / (2 * ar), .05, 6)) for j in range(3)]; I, Jd, Wd, dx = [], [], [], []
    for j in range(3): a_, b_ = (j + 1) % 3, (j + 2) % 3; I.append(q[:, a_]); Jd.append(q[:, b_]); Wd.append(cot[:, j]); dx.append(x[:, a_] - x[:, b_])
    I, Jd, Wd, dx = np.concatenate(I), np.concatenate(Jd), np.concatenate(Wd), np.concatenate(dx); tid = np.tile(np.arange(len(q)), 3); d = K.query(P[v])[0] - wide * low(P[v], K, C); free = d < b; f = np.flatnonzero(free); hold = np.flatnonzero(~free); M = coo_matrix((np.r_[Wd, Wd, -Wd, -Wd], (np.r_[I, Jd, I, Jd], np.r_[I, Jd, Jd, I])), (m, m)).tocsr(); stick = .02 + 3. * ss(a, b, d); M_ = M + diags(stick); R0 = R.copy(); lu = splu(M_[f][:, f].tocsc())
    if anew:   # where the cloth was crumpled its old pattern is no guide: what lies round it is carried on evenly
        R[f] = splu((M + diags(np.full(m, 1e-6))).tocsr()[f][:, f].tocsc()).solve(-(M[f][:, hold] @ R[hold])); stick = 1e-4 + .5 * ss(b - .08, b, d); M_ = M + diags(stick); lu = splu(M_[f][:, f].tocsc())
    for _ in range(160 if anew else 40):
        C = np.zeros((len(q), 2, 2)); np.add.at(C, tid, Wd[:, None, None] * (R[I] - R[Jd])[:, :, None] * dx[:, None, :]); U, _, Vt = np.linalg.svd(C); fix = np.linalg.det(U @ Vt) < 0; U[fix, :, 1] *= -1; rot = U @ Vt; y = (rot[tid] @ dx[:, :, None])[:, :, 0] * Wd[:, None]; rhs = np.zeros((m, 2)); np.add.at(rhs, I, y); np.add.at(rhs, Jd, -y); rhs += R0 * stick[:, None]; rhs = rhs[f] - M_[f][:, hold] @ R[hold]; R[f] = np.stack([lu.solve(rhs[:, j]) for j in (0, 1)], 1)
    D['r'][vs, :2] = R[node] * size * Q; return moved, np.linalg.norm(R - R0, axis=1).max()
def straight(s, v, vb, g, weld):
    """the stripes of a sleeve go straight across its pattern, as broad as those of the body, and meet those of the body at the front of the armhole"""
    D = s.D; P, R = D['p'], D['r'][:, :2] / Q; o = v[np.argsort(weld[v], kind='stable')]; i = np.flatnonzero(np.diff(weld[o]) == 0); d = R[o[i + 1]] - R[o[i]]; d = d[np.linalg.norm(d, axis=1) > .4]; d = d * np.sign(d[:, :1]); d = unit(np.median(unit(d), 0)[None])[0]   # both edges of the seam under the arm are as far down the sleeve
    c = np.array([-d[1], d[0]]); c *= np.sign(c @ g) * np.linalg.norm(g); S = D['st'] / 32767 * 8; dd, ii = cKDTree(P[vb]).query(P[v]); k = (dd < .06) & (P[v, 2] > .08) & (P[v, 1] > 1.80) & (P[v, 1] < 2.06); c0 = np.median(S[vb[ii[k]]] - R[v[k]] @ c); new = c0 + R[v] @ c; off = np.abs(new - S[v]).max(); D['st'][v] = new * 32767 / 8; return off
def side(s, sd, K, say):
    D = s.D; P = D['p']; run = D['run']; main = np.bincount(D['m'][run]).argmax(); A = run[s.T].all(1); B = (~run[s.T]).all(1) & np.isin(D['m'][s.T[:, 0]], [s.names.index(c) for c in K['cloth']] if 'cloth' in K else main); x = P[s.T][:, :, 0] * sd; tS, tB = np.flatnonzero(A & (x > .2).all(1)), np.flatnonzero(B & (x > .2).all(1) & (x < .97).all(1)); weld = np.unique(np.round(P * Q).astype(int), axis=0, return_inverse=True)[1].ravel()
    e, _ = rows(s.T[tB], weld); q = np.unique(e); q = q[(P[q, 0] * sd > .4) & (P[q, 1] > 1.36)]; q = q[cKDTree(P[np.unique(s.T[tS])]).query(P[q])[0] < .06]; C, L = line(P[q]); f = np.arange(NB * 10) / 10; dense = np.stack([np.interp(f, np.arange(NB + 1), np.r_[C[:, j], C[0, j]]) for j in range(3)], 1); KC = cKDTree(dense); was = KC.query(P[q])[0]
    k = np.isin(e, q).all(1); w = np.linspace(0, 1, 9)[:, None]; along = lambda x: np.concatenate([x[e[k, 0]] * (1 - f) + x[e[k, 1]] * f for f in w[:, 0]]); rim0, rst = along(P), along(D['st']) / 32767 * 8; over = -1. if np.median(D['r'][q, 2]) < 0 else 1.; oz = -over   # only the cloth that lies on top shows the stitches
    # the picture of the old seam is taken off the cloth first. Where another seam comes near, its thread is counted on a little way: a jump there would be a tangle
    v = np.unique(s.T[tB]); dr, kr = cKDTree(rim0).query(P[v], 8); z = D['r'][v, 2] * over / Q; hoops = K.get('hoops'); old = (z > 0) & (dr[:, 0] < .14) & ((np.abs(rst[kr] - (D['st'][v] / 32767 * 8)[:, None]).min(1) < .05) | bool(hoops)) & (np.abs(WIDE - z - dr[:, 0]) < .03 + .4 * dr[:, 0]); more = v[(np.abs(z) > .002) & ~old]; old = v[old]; D['r'][old, 2] = 0
    if len(more) and not hoops: dm, im = cKDTree(P[more]).query(P[old]); g = dm < .15; D['st'][old[g]] = D['st'][more[im[g]]]
    if hoops: vb = np.unique(s.T[tB]); rb0 = D['r'][vb, :2] / Q; X_ = np.c_[np.ones(len(vb)), rb0]; sb = D['st'][vb] / 32767 * 8; ok_ = np.ones(len(vb), bool); [None for _ in range(4) for c_ in [np.linalg.lstsq(X_[ok_], sb[ok_], rcond=None)[0]] for ok_[:] in [np.abs(sb - X_ @ c_) < .15]]; g_ = np.linalg.lstsq(X_[ok_], sb[ok_], rcond=None)[0]
    if hoops: bent = straight(s, np.unique(s.T[tS]), vb, g_[1:], weld)
    laid = hollow(s, tB, KC, weld, C, K['hollow'], K['near']) if K['hollow'] else 0.; weld = np.unique(np.round(D['p'] * Q).astype(int), axis=0, return_inverse=True)[1].ravel(); soft, slid = calm(s, tB, KC, weld, C, K['hollow'], anew=K['near'] > 0)
    if hoops:   # the stripes go with the threads they are knitted in
        D['st'][vb] = (sb + (D['r'][vb, :2] / Q - rb0) @ g_[1:]) * 32767 / 8
    aB, eB, oB, l1 = bare(s, tB, KC, BODY, lambda n, far: (n > 60) | (far > .16)); TS_ = tree(P, s.T[tS]); CS = smooth(np.array([np.array(TS_.find_nearest(V(x))[0]) for x in C]), .030 / (L / NB)); KS = cKDTree(np.stack([np.interp(f, np.arange(NB + 1), np.r_[CS[:, j], CS[0, j]]) for j in range(3)], 1)); aS, eS, oS, l2 = bare(s, tS, KS, SLEEVE, lambda n, far: n == n.max()); D = s.D; P = D['p']; rB, h1, g1 = ring(s, eB, oB, L, KC); rS, h2, g2 = ring(s, eS, oS, L, KS)
    def round_(r, x, sig):   # something the corners of an edge have, at every step of the line
        u = np.concatenate([a[1] for a in r]) % L; v = np.concatenate([a[0] for a in r]); i = np.argsort(u); u, v = u[i], v[i]; g = np.arange(NB) / NB * L; y = np.stack([np.interp(g, np.r_[u[-1] - L, u, u[0] + L], np.r_[x[v[-1]][j], x[v, j], x[v[0]][j]]) for j in range(x.shape[1])], 1); return smooth(y, sig / (L / NB)) if sig else y
    t = unit(np.roll(C, -1, 0) - np.roll(C, 1, 0)); cB, cS = round_(rB, P, .004), round_(rS, P, .004); nB, nS = unit(round_(rB, D['n'], .030)), unit(round_(rS, D['n'], .030)); tan = lambda c, n: (lambda x: unit(x * np.sign((x * (C - c)).sum(1, keepdims=True))))(unit(np.cross(t, n))); TB, TS = unit(smooth(tan(cB, nB), 4)), unit(smooth(tan(cS, nS), 4)); over_ = cS - cB; TE = unit(smooth(unit(over_ - t * (over_ * t).sum(1, keepdims=True)), 4)); rng = np.random.default_rng(5 if sd < 0 else 6); k = np.arange(28, 70); w = np.arange(NB) / NB * 2 * np.pi; wave = (np.cos(np.outer(w, k) + rng.uniform(0, 6.28, len(k))) * rng.uniform(.4, 1.1, len(k))).sum(1); wave /= wave.std()
    def bend(c, Tc, Te, fs, wide):   # a soft bend from the fresh edge to the line, and places on it at so far from its end
        l = np.linalg.norm(C - c, axis=1, keepdims=True) * 1.15; h = np.linspace(0, 1, 41)[:, None, None]; H = (2 * h ** 3 - 3 * h ** 2 + 1) * c + (h ** 3 - 2 * h ** 2 + h) * l * Tc + (3 * h ** 2 - 2 * h ** 3) * C + (h ** 3 - h ** 2) * l * Te; a = np.concatenate([np.zeros((1, NB)), np.cumsum(np.linalg.norm(np.diff(H, axis=0), axis=2), 0)]); out, arc = [], []
        for f in fs: want = np.maximum(a[-1] - f * a[-1] / wide, 0); out.append(np.stack([[np.interp(want[i], a[:, i], H[:, i, j]) for j in range(3)] for i in range(NB)])); arc.append(want)
        return np.array(out), np.array(arc)
    def normals(Y, ref):   # Y: rows round the line, from the old cloth on; the first row tells which side is out, and there is but one answer for all of them
        du = np.roll(Y, -1, 1) - np.roll(Y, 1, 1); dv = np.gradient(Y, axis=0); n = unit(np.cross(du, dv)); return n * np.sign((n[0] * ref).sum())
    YB, aB_ = bend(cB, TB, TE, RB, BODY); YS, aS_ = bend(cS, TS, -TE, RS, SLEEVE); FB = np.array(RB)[:, None]; FS = np.array(RS)[:, None]; NB0, NS0 = normals(YB, nB), normals(YS, nS)
    lift = K['proud'] * ss(.050, .036, FB) * (1 - .30 * (np.exp(-((FB - .013) / .005) ** 2) + np.exp(-((FB - .039) / .005) ** 2))) + K['pucker'] * wave[None] * np.exp(-FB / .020) * ss(0, .004, FB); dip = -.0026 * np.exp(-FS / .012) + K['pucker'] * 1.3 * np.roll(wave, 9)[None] * np.exp(-FS / .022) * ss(0, .004, FS); YB2, YS2 = YB + NB0 * lift[..., None], YS + NS0 * dip[..., None]; NB1, NS1 = normals(YB2, nB), normals(YS2, nS)
    YU, aU = bend(cB, TB, TE, UNDER, BODY); NU = normals(np.concatenate([YS2, YU]), nS)[len(RS):]; UN = np.array(UNDER)[:, None]; YU = YU - NU * (.0030 + .28 * UN)[..., None]
    end = aS_[-1]; arcS = np.concatenate([aS_, end[None] + UN]); lieB = Lie(L, RB, YB2, NB1, aB_, RB, [1 - .22 * np.exp(-f / .008) for f in RB], BODY); lieS = Lie(L, RS + UNDER, np.concatenate([YS2, YU]), np.concatenate([NS1, NU]), arcS, RS + tuple(-f for f in UNDER), [1 - .30 * np.exp(-f / .010) for f in RS] + [.5] * len(UNDER), SLEEVE)
    old = np.r_[tB, tS]; keep = np.ones(len(s.T), bool); keep[old] = False; T1 = strip(s, rB, L, True, lieB, over, aB if hoops else None); T2 = strip(s, rS, L, False, lieS, oz, aS if hoops else None); s.T = np.r_[s.T[keep], aB, aS, T1, T2]; loose = 0; P = s.D['p']; cloth_ = np.array([bool(x.get('uv')) for x in s.J['mats']])[s.D['m'][s.T[:, 0]]]; tc = s.T[cloth_]; TC_ = tree(P, tc); mine = np.isin(s.D['m'][tc[:, 0]], [main] + [s.names.index(c) for c in K.get('cloth', ())]); gone = np.zeros(len(P), bool)
    for q in s.parts(('thread',)):   # stitches of the old seam, left where it used to be
        if len(q) > 16 or np.ptp(P[q], 0).max() > .06: continue
        c = P[q].mean(0)
        if KC.query(c)[0] > .15: continue
        h = TC_.find_nearest(V(c))
        if h[0] is not None and mine[h[2]]: gone[q] = True; loose += 1
    s.T = s.T[~gone[s.T].any(1)]
    say.append(f'{"left" if sd < 0 else "right"}: the edge strayed up to {was.max():.3f} from the line, {L:.2f} round, {round(L / STITCH)} stitches; {len(rB)} + {len(rS)} pieces of cloth, edges left out {h1} + {h2}, gaps {g1:.3f} {g2:.3f}, {l1} + {l2} scraps thrown away, the hollow of the arm laid anew by up to {laid:.3f}, dents up to {soft:.3f} smoothed, the pattern slid up to {slid:.3f}, {loose} stitches of the old seam picked out' + (f', stripes of the sleeve straightened by up to {bent:.2f}' if hoops else ''))
def run(f, n):
    s = Puppet(f); J = s.J; assert not J.get('setin'), n + ' has it'; n0 = len(s.D['p']); say = []
    for sd in (-1, 1): side(s, sd, WHO[n], say)
    used = np.zeros(len(s.D['p']), bool); used[s.T] = True; s.drop(~used); was = J.get('stud'); s.save(); J['setin'] = 1
    if WHO[n].get('hoops'):   # now that the stripes run evenly with the threads they can go where the cloth goes: when it slides over a raised arm they keep their width. Before, they stayed behind and were drawn broad on one side and narrow on the other
        D = s.D; k = next(i for i, x in enumerate(J['mats']) if x.get('bands')); v = np.flatnonzero((D['m'] == k) & (D['p'][:, 1] > 1.5)); b = D['b'][v, D['w'][v].argmax(1)]; fit = []
        for q in (v[np.isin(b, (4, 5, 13))], v[np.isin(b, (7, 8, 15))]):   # measured on the upper sleeves, where `straight` has just ruled them; the body is of the same cloth
            X = np.c_[D['r'][q, :2] / Q, np.ones(len(q))]; y = D['st'][q] / 32767 * 8; ok = np.ones(len(q), bool)
            for _ in range(9): c = np.linalg.lstsq(X[ok], y[ok], rcond=None)[0]; e = np.abs(X @ c - y); ok = e < max(2.5 * np.median(e), .01)
            fit.append(c[1])
        assert abs(fit[0] - fit[1]) < .1, fit; J['lay']['dye'] = [0, round(float(np.mean(fit)), 4)]; J['lay']['body'] = None; say.append(f'the stripes of the sleeves go with the cloth, {-np.mean(fit):.2f} of them to a length')
    if not was: J.pop('stud', None)
    json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print(f'{n}: {n0} -> {len(s.D["p"])} corners |', ' | '.join(say), flush=True)
if __name__ == '__main__':
    d = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '..', 'game', '3d')
    for n in WHO if sys.argv[1] == 'all' else sys.argv[1].split(','): run(f'{d}/{n}.json', n)
