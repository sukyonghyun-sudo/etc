"""Cuts the clothes along the lines a tailor would cut them, and marks where the seams are: round the armholes, over the shoulders, down the
sides and under the sleeves, across a yoke. Every panel is laid flat by itself, so that the weave turns where the cloth was joined.
What a point of cloth keeps for the picture (see `sewn` in game/engine.js), in room that cloth does not use otherwise:
  r.z   how near the nearest seam is: CAP at the seam, nought from CAP away; below nought on the side that lies on top
  st    how far along the seam, for the stitches (cloth with stripes keeps its stripes there); below nought if nobody stitched it down
  r.w   how fast the arm takes over from the body here, along the sleeve: below nought at the shoulder, above it at the elbow.
        With it the cloth knows how much it is pushed together or pulled when the arm moves, and puts itself in folds.
usage: python tools/seam.py game/3d [who ...]     once, after flat.py and tuck.py, before hulls.mjs"""
import sys, json
D, WHO = sys.argv[1], sys.argv[2:] or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu', 'dani', 'oks']; sys.argv = [sys.argv[0], D, 'none']
from live import *
from scipy.spatial import cKDTree
from heads import load, pieces
from pack import tight
import flat
CAP, STEP = .080, .042
AXIS = [norm(V(.48, -.44, .06)), norm(V(.24, -.54, .20))]; SHOULDER, ELBOW = V(.52, 2.18, 0), V(1.0, 1.74, .06)
ORANGE, TONE = (.60, .27, .055), None
# the garment: which cloth, how it is sewn (0 only joined, 1 one row of stitches, 2 two rows; behind the point how pale the edges have been rubbed), what thread, how far in front of the shoulder its seam sits
SEWN = dict(bang=[('cord', 2.22, (.62, .40, .12), .03)], nugu=[('denim', 2.80, ORANGE, .15)], band=[('sweater', .15, None, .03)], chuk=[('cardi', .15, None, .03)], oks=[('cardi', .15, None, .03)], dani=[('melton', 1.15, (.07, .085, .115), .03)],
            nubi=[('stripes', .1, None, .03), ('denim', 2.80, ORANGE, .03)], yeong=[('blouse', .1, None, .03), ('floral', 1.15, (.72, .62, .46), .03)])
class Cloth:
    """One piece of clothing: points, triangles, which panel every triangle belongs to, and the lines it was cut along."""
    def __init__(s, Q, X, F): s.Q, s.X, s.F, s.lines = Q, X, F, []; s.panel = np.zeros(len(F), int)
    def edges(s): e = np.concatenate([s.F[:, [0, 1]], s.F[:, [1, 2]], s.F[:, [2, 0]]]); q = np.sort(e, 1); u, inv = np.unique(q, axis=0, return_inverse=True); return u, inv.ravel().reshape(3, -1).T
    def cut(s, name, fn, on=None, panels=(0,), wall=True, snap=.12, least=.12):
        """fn(points): a number, and the scissors go where it is nought (below nought: the side that lies on top). on(points): where they are allowed, and in which panels."""
        f = fn(s.Q).copy(); E, fe = s.edges(); u, v = E.T; may = np.zeros(len(E), bool); may[fe[np.isin(s.panel, panels)].ravel()] = True; rim = np.bincount(fe.ravel(), minlength=len(E)) == 1; fixed = np.zeros(len(f), bool); fixed[E[rim].ravel()] = True; on = on or (lambda P: np.ones(len(P), bool))
        for l in s.lines: fixed[l['c']] = True
        c = np.flatnonzero(may & (f[u] * f[v] < 0)); t = f[u[c]] / (f[u[c]] - f[v[c]]); m = s.Q[u[c]] + (s.Q[v[c]] - s.Q[u[c]]) * t[:, None]; ok = on(m); best = {}
        for e, k in zip(c[ok], t[ok]):   # a cut that passes close by a point goes through it, or the cloth would be full of slivers
            for x, y, z in ((u[e], v[e], k), (v[e], u[e], 1 - k)):
                if z < snap and z < best.get(x, (9,))[0]: best[x] = (z, y)
        Q0, X0 = s.Q.copy(), s.X.copy(); nought = np.zeros(len(f), bool)
        for x, (z, y) in best.items():
            if y in best and best[y][0] < z: continue
            if not fixed[x]: s.Q[x] = Q0[x] + (Q0[y] - Q0[x]) * z; s.X[x] = X0[x] + (X0[y] - X0[x]) * z
            f[x] = 0; nought[x] = True
        cross = may & (f[u] * f[v] < 0); t = np.where(cross, f[u] / np.where(cross, f[u] - f[v], 1), 0); m = s.Q[u] + (s.Q[v] - s.Q[u]) * t[:, None]; cross &= on(m); new = np.full(len(E), -1); new[cross] = len(s.Q) + np.arange(cross.sum())
        s.Q = np.concatenate([s.Q, m[cross]]); s.X = np.concatenate([s.X, s.X[u[cross]] + (s.X[v[cross]] - s.X[u[cross]]) * t[cross][:, None]]); nought = np.r_[nought, np.ones(cross.sum(), bool)]; n = new[fe]; out, own = [], []
        at = {tuple(e): int(k) for e, k in zip(E[cross].tolist(), new[cross])}
        for l in s.lines:   # an older line that is crossed gets a point there and stays whole
            c = l['c']; l['c'] = [c[0]] + [q for a_, b_ in zip(c[:-1], c[1:]) for q in (([at[tuple(sorted((a_, b_)))]] if tuple(sorted((a_, b_))) in at else []) + [b_])]
        for k in range(len(s.F)):
            a = s.F[k]; w = n[k]; h = np.flatnonzero(w >= 0)
            if len(h) == 0: r = [a]
            elif len(h) == 1: i = h[0]; x, y, z = a[i], a[(i + 1) % 3], a[(i + 2) % 3]; r = [(x, w[i], z), (w[i], y, z)]
            else:
                i = next(i for i in range(3) if w[i] >= 0 and w[(i + 2) % 3] >= 0); x, y, z = a[i], a[(i + 1) % 3], a[(i + 2) % 3]; p, q = w[i], w[(i + 2) % 3]   # x stands alone, between the two cuts
                r = [(x, p, q)] + ([(p, y, z), (p, z, q)] if np.linalg.norm(s.Q[p] - s.Q[z]) < np.linalg.norm(s.Q[y] - s.Q[q]) else [(p, y, q), (y, z, q)])
            out += [tuple(int(j) for j in q) for q in r]; own += [k] * len(r)
        s.F = np.array(out); s.panel = s.panel[own]; E, fe = s.edges(); may = np.zeros(len(E), bool); may[fe[np.isin(s.panel, panels)].ravel()] = True; f = np.r_[f, np.zeros(cross.sum())]; pos = f[s.F].sum(1) >= 0; two = np.zeros((len(E), 2), int); np.add.at(two, (fe.ravel(), np.repeat(pos, 3).astype(int)), 1); L = E[nought[E].all(1) & may & (two == 1).all(1)]; L = L[on(s.Q[L].mean(1))]; got = [dict(name=name, c=c, fn=fn, wall=wall) for c in chains(L) if length(s.Q[c]) > least]; s.lines += got; return got
    def fill(s):
        """Which triangles hang together when nothing holds across the lines between two panels."""
        E, fe = s.edges(); wall = {tuple(sorted(e)) for l in s.lines if l['wall'] for e in zip(l['c'][:-1], l['c'][1:])}; ok = np.array([tuple(e) not in wall for e in E.tolist()]); o = np.argsort(fe.ravel(), kind='stable'); f3 = np.repeat(np.arange(len(s.F)), 3)[o]; e3 = fe.ravel()[o]; same = np.flatnonzero((e3[1:] == e3[:-1]) & ok[e3[1:]]); from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
        return connected_components(coo_matrix((np.ones(len(same)), (f3[same], f3[same + 1])), (len(s.F),) * 2), False)[1]
length = lambda P: np.linalg.norm(np.diff(P, axis=0), axis=1).sum()
def chains(L):
    """Loose edges put end to end."""
    nb = {}
    for a, b in L.tolist(): nb.setdefault(a, set()).add(b); nb.setdefault(b, set()).add(a)
    left = {tuple(sorted(e)) for e in L.tolist()}; out = []
    def walk(a):
        c = [a]
        while True:
            q = [b for b in nb[c[-1]] if tuple(sorted((c[-1], b))) in left]
            if not q: return c
            b = q[0] if len(c) < 2 or len(q) == 1 else q[0]; left.discard(tuple(sorted((c[-1], b)))); c.append(b)
    for a in sorted(nb, key=lambda a: len(nb[a]) == 2):   # the ends first, then what goes round
        while any(tuple(sorted((a, b))) in left for b in nb[a]): out.append(walk(a))
    return out
def dense(P, k=.002, even=0):
    shut = np.linalg.norm(P[0] - P[-1]) < 1e-9
    for _ in range(even): Q = P.copy(); Q[1:-1] = P[1:-1] * .5 + (P[:-2] + P[2:]) * .25; Q[0] = Q[-1] = (P[0] * .5 + (P[1] + P[-2]) * .25) if shut else Q[0]; Q[-1] = Q[0] if shut else P[-1]; P = Q
    d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = np.linspace(0, d[-1], max(int(d[-1] / k), 2)); return np.stack([np.interp(t, d, P[:, i]) for i in range(3)], 1), t
def armhole(B, Q, sd):
    """The line where the sleeve meets the body: from the point of the shoulder down the chest, a little hollowed out, and out again to the fork under the arm."""
    x = sd * Q[:, 0]; low = [(Q[(np.abs(x - v) < .03) & (np.abs(Q[:, 2]) < .28), 1].min(initial=9), v) for v in np.arange(.70, 1.02, .02)]; ys, xs = max(q for q in low if q[0] < 5)
    from scipy.interpolate import PchipInterpolator; X = PchipInterpolator([0, ys, ys + .07, ys + .17, ys + .34, max(2.04, ys + .48), 2.28, 3], [xs, xs, xs - .012, xs - .070, xs - .135, .592, .600, .600]); return (lambda P: sd * P[:, 0] - X(P[:, 1]) + .018 * ss(0, .25, P[:, 2]) * ss(ys, ys + .2, P[:, 1]) * ss(2.35, 2.1, P[:, 1])), (lambda P: (sd * P[:, 0] > .30) & (sd * P[:, 0] < 1.05) & (P[:, 1] > ys - .04))
def sew(n):
    f = f'{D}/{n}.json'; J = json.load(open(f)); assert not J.get('sewn'), 'sewn already'; a, ix = load(J); names = [m['name'] for m in J['mats']]; hd = np.isin(a['b'][:, 0], (2, 3, 10, 11)); B = Torso(pose('open', 'open'), WIDE.get(n, 1.0), lite=True); note = []
    for k, m in enumerate(J['mats']):   # what is not sewn knows nothing of seams
        if m.get('uv'): v = a['m'] == k; a['r'][v, 2] = 0; a['fur'][v] = 0
    if n in ('bang', 'nugu'): note.append(('pockets moved', pockets(J, a, ix, n)))
    keep = np.ones(len(ix), bool); addv, addi, base = [], [], len(a); fresh = 0
    for cloth, rows, thread, front in SEWN[n]:
        mk = names.index(cloth); J['mats'][mk]['seam'] = [*(thread or (0, 0, 0)), rows]; t = np.flatnonzero((a['m'][ix] == mk).all(1) & ~hd[ix[:, 0]]); u, weld = np.unique(a['p'], axis=0, return_inverse=True); weld = weld.ravel(); g = weld[ix[t]]; good = (g[:, 0] != g[:, 1]) & (g[:, 1] != g[:, 2]) & (g[:, 0] != g[:, 2]); comp = flat.parts(g[good], len(u)); wide = lambda c: np.ptp(u[g[good][comp == c], 0]); big = max(np.flatnonzero(np.bincount(comp) > 300), key=wide); q = t[good][comp == big]; G = weld[ix[q]]; keep[q] = False
        vs, F = np.unique(G, return_inverse=True); F = F.reshape(-1, 3); first = np.full(len(u), -1); first[weld[ix[q].ravel()]] = ix[q].ravel(); src = first[vs]; Q = u[vs] / 32767. * 4
        nn = np.zeros((len(u), 3)); np.add.at(nn, weld[ix[q].ravel()], a['n'][ix[q].ravel()] / 127.); W = np.zeros((len(vs), 19)); [np.add.at(W, (np.arange(len(vs)), a['b'][src, j].astype(int)), a['w'][src, j] / 255.) for j in range(4)]; C = Cloth(Q.copy(), np.c_[norm(nn[vs]), a['c'][src] / 255., a['ao'][src] / 255., a['st'][src] / 32767. * 8, W], F); sleeves = Q[:, 0].max() > 1.0
        if sleeves:
            for sd, tag in ((-1, 1), (1, 2)):
                fn, on = armhole(B, C.Q, sd); got = C.cut('arm', fn, on); C.lines = [l for l in C.lines if l not in got]; got = [l for l in got if l['c'][0] == l['c'][-1]]; assert got, (n, cloth, 'the armhole does not close'); l = max(got, key=lambda l: length(C.Q[l['c']])); c = l['c'][:-1]; j = int(np.argmin(C.Q[c][:, 1])); l['c'] = c[j:] + c[:j] + [c[j]]; C.lines.append(l); lab = C.fill(); mid = C.Q[C.F].mean(1); hand = lab == lab[np.argmax(sd * mid[:, 0])]; assert (sd * mid[hand, 0]).min() > .3, (n, cloth, 'the sleeve took the body with it'); C.panel[hand] = tag
        zs = lambda P: .03 + (front - .03) * ss(1.9, 2.25, P[:, 1]); fz = lambda P: P[:, 2] - zs(P); C.cut('side', fz)   # over the shoulder and down the side
        def tube_(tag): sd = -1 if tag == 1 else 1; M = Q0[tag]; o = M.mean(0); d = np.linalg.svd(M - o, full_matrices=False)[2][0]; d = d * np.sign(d @ V(sd, -.4, 0)); back = V(-sd, -.5, -.6); back = norm(back - d * (back @ d)); return o, d, back, np.cross(d, -back)
        Q0 = {t: C.Q[np.unique(C.F[C.panel == t])] for t in (1, 2)} if sleeves else {}
        for tag in Q0: o, d, back, y_ = tube_(tag); C.cut('sleeve', lambda P, o=o, y_=y_: (P - o) @ y_, lambda P, o=o, back=back: (P - o) @ back > 0, (tag,))   # under the sleeve, on the side nobody sees
        for args in extra(n, cloth): C.cut(*args[:3], wall=False)
        for i, k in [(i, k) for i in range(len(C.lines)) for k in range(i)]:   # where two seams meet, the cloth between them is shared out along the middle
            Ti, Tk = (cKDTree(dense(C.Q[C.lines[j]['c']])[0]) for j in (i, k))
            if Ti.query(Tk.data)[0].min() < CAP: keep_ = list(C.lines); C.cut('mitre', lambda P: Ti.query(P)[0] - Tk.query(P)[0], lambda P: Ti.query(P)[0] < CAP * 1.2, (0, 1, 2), False, .10, 0); C.lines = keep_
        lab = C.fill(); mid = C.Q[C.F].mean(1); chart = np.where(C.panel > 0, C.panel, np.where(fz(mid) > 0, 3, 4)); uv = np.zeros((len(C.F), 3, 2)); st = np.zeros((len(C.F), 3)); per = dict(sweater=.40, stripes=.27).get(cloth); stripes = per is not None; log_ = []
        for c in np.unique(lab):
            w = np.flatnonzero(lab == c); h = np.bincount(chart[w]).argmax(); Gc = C.F[w]; key = Gc * 2
            if h in (1, 2): o, d, back, y_ = tube_(h); slit = np.unique([v for l in C.lines if l['name'] == 'sleeve' for v in l['c']]); on_ = np.isin(Gc, slit); key = key + (on_ & (((C.Q[Gc].mean(1) - o) @ y_) > 0)[:, None])   # opened up along its own seam
            else: o, d = V(0, 0, .03), V(0, 1, 0)
            ku, inv = np.unique(key, return_inverse=True); Fk = inv.reshape(-1, 3); v3 = C.Q[ku // 2]; rel = v3 - o
            if h in (1, 2): th = np.arctan2(rel @ y_, rel @ -back); th = np.where(np.isin(ku // 2, slit), np.where(ku % 2 == 1, np.abs(th), -np.abs(th)), th); al = -(rel @ d)
            else: th = np.arctan2(v3[:, 0], v3[:, 2] - .03) if h == 3 else np.arctan2(-v3[:, 0], -(v3[:, 2] - .03)); al = v3[:, 1]
            rad = np.linalg.norm(rel - (rel @ d)[:, None] * d, axis=1); U0 = np.stack([th * rad.mean(), al], 1); e1, e2 = U0[Fk[:, 1]] - U0[Fk[:, 0]], U0[Fk[:, 2]] - U0[Fk[:, 0]]
            if (e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]).sum() < 0: U0[:, 0] *= -1
            U, sv, det, area = flat.lay(v3, Fk, U0); A_, B_ = U - U.mean(0), U0 - U0.mean(0); up = np.linalg.lstsq(np.c_[A_, np.ones(len(A_))], B_[:, 1], rcond=None)[0][:2]; an = np.arctan2(up[0], up[1]); U = A_ @ np.array([[np.cos(an), -np.sin(an)], [np.sin(an), np.cos(an)]]).T
            uv[w] = np.stack([U[:, 0], -U[:, 1]], 1)[Fk]; log_.append((int(h), len(w), round(float((area * (np.abs(sv - 1).max(1) > .25)).sum() / area.sum()), 3), round(float((area * (det < 0)).sum() / area.sum()), 4)))
            if stripes: old = C.X[Gc, 7]; b_ = U[Fk][..., 1] / per; st[w] = b_ + np.median(old - b_)
        # how near is a seam, which one, and how far along it
        near, side, along = np.zeros((len(C.F), 3)), np.ones(len(C.F), int), np.zeros((len(C.F), 3)); D_ = np.full((len(C.lines), len(C.F)), 9.); T_ = []
        for k, l in enumerate(C.lines): P, s_ = dense(C.Q[l['c']], even=6); T_.append((cKDTree(P), s_)); D_[k] = T_[-1][0].query(mid)[0]
        who = D_.argmin(0)
        for k, l in enumerate(C.lines):
            nm, c, fn = l['name'], l['c'], l['fn']; w = np.flatnonzero((who == k) & (D_[k] < CAP * 1.6)); T, s_ = T_[k]; dd, jj = T.query(C.Q[C.F[w]].reshape(-1, 3)); near[w] = np.where(np.isin(C.F[w], c), CAP, np.clip(CAP - dd.reshape(-1, 3), 0, CAP)); L_ = s_[-1]; m0 = s_[T.query(mid[w])[1]][:, None]; al = s_[jj].reshape(-1, 3); shut = np.linalg.norm(C.Q[c[0]] - C.Q[c[-1]]) < 1e-6
            if shut: al = np.where(al - m0 > L_ / 2, al - L_, np.where(m0 - al > L_ / 2, al + L_, al)) + .02
            side[w] = np.where(fn(mid[w]) > 0, 1, -1); along[w] = al + .05 if nm not in PLAIN else -(al + .05)
        # how the arm takes over
        lam, mu = C.X[:, 8 + 4] + C.X[:, 8 + 7] + .5 * (C.X[:, 8 + 13] + C.X[:, 8 + 15]), C.X[:, 8 + 5] + C.X[:, 8 + 8] + .5 * (C.X[:, 8 + 14] + C.X[:, 8 + 16]); lam = lam + mu; sg = np.where(C.Q[:, 0] < 0, -1., 1.); wgt = ss(-.12, .12, ((C.Q * np.stack([sg, sg * 0 + 1, sg * 0 + 1], 1)) - ELBOW) @ norm(AXIS[0] + AXIS[1])); g = []
        for val, ax in ((lam, AXIS[0]), (mu, AXIS[1])):
            p0, p1, p2 = (C.Q[C.F[:, i]] for i in range(3)); e1, e2 = p1 - p0, p2 - p0; fnn = np.cross(e1, e2); A2 = (fnn ** 2).sum(1) + 1e-14; dv1, dv2 = val[C.F[:, 1]] - val[C.F[:, 0]], val[C.F[:, 2]] - val[C.F[:, 0]]; gr = (np.cross(fnn, e1) * -dv2[:, None] * -1 + np.cross(e2, fnn) * dv1[:, None]) / A2[:, None]; ar = np.sqrt(A2); G_ = np.zeros((len(C.Q), 3)); wt = np.zeros(len(C.Q)); [(np.add.at(G_, C.F[:, i], gr * ar[:, None]), np.add.at(wt, C.F[:, i], ar)) for i in range(3)]; G_ /= wt[:, None] + 1e-12; ax_ = np.stack([sg * ax[0], sg * 0 + ax[1], sg * 0 + ax[2]], 1); nv = C.X[:, :3]; tx = norm(ax_ - nv * (ax_ * nv).sum(1, keepdims=True)); g.append((G_ * tx).sum(1))
        E, _ = C.edges(); P_ = C.Q * np.stack([sg, sg * 0 + 1, sg * 0 + 1], 1) - ELBOW; far = np.abs(P_ @ norm(AXIS[0] + AXIS[1])); arms = np.zeros(len(C.Q), bool); arms[np.unique(C.F[C.panel > 0])] = True; crease = np.where(arms & (lam > .05), .22 + .60 * np.exp(-(far / .17) ** 2) + .30 * np.exp(-((lam - .35) / .25) ** 2), 0)
        for i in range(2):
            for _ in range(4): z = g[i].copy(); c_ = np.ones(len(z)); np.add.at(z, E[:, 0], g[i][E[:, 1]]); np.add.at(z, E[:, 1], g[i][E[:, 0]]); np.add.at(c_, E[:, 0], 1); np.add.at(c_, E[:, 1], 1); g[i] = z / c_
        pull = np.where(np.abs(g[0]) > np.abs(g[1]), -np.clip(g[0], 0, 3.9), np.clip(g[1], 0, 3.9)) if sleeves else np.zeros(len(C.Q))
        # put it back, a copy of a point for every panel and every side of a seam that uses it
        cor = np.c_[C.F.reshape(-1, 1).astype(float), np.round(uv.reshape(-1, 2), 5), np.round((near * side[:, None]).reshape(-1, 1), 5), np.round((st if stripes else along * (near.max(1) > 0)[:, None]).reshape(-1, 1), 5)]; cu, inv = np.unique(cor, axis=0, return_inverse=True); inv = inv.ravel(); v = cu[:, 0].astype(int); o = np.zeros(len(cu), a.dtype); q16 = lambda x, k: np.clip(np.round(x / k * 32767), -32767, 32767); o['p'] = q16(C.Q[v], 4); o['r'][:, :2] = q16(cu[:, 1:3], 4); o['r'][:, 2] = q16(cu[:, 3], 4); o['st'] = q16(cu[:, 4], 8); o['fur'] = q16(pull[v], 4); o['n'] = np.round(norm(C.X[v, :3]) * 127); o['m'] = mk; o['c'] = np.clip(np.round(np.c_[C.X[v, 3:5], 1 - np.clip(crease[v], 0, 1) * .8] * 255), 0, 255); o['ao'] = np.clip(np.round(C.X[v, 6] * 255), 0, 255)
        W = C.X[v, 8:]; j = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, j, 1); w4 /= w4.sum(1, keepdims=True); wi = np.round(w4 * 255).astype(int); wi[:, 0] += 255 - wi.sum(1); o['b'] = np.where(wi > 0, j, j[:, :1]); o['w'] = wi; addi.append(inv.reshape(-1, 3) + base + sum(len(x) for x in addv)); addv.append(o); note.append((cloth, 'tris', len(G), '->', len(C.F), 'points', len(vs), '->', len(o), 'seams', [(nm, round(length(C.Q[c]), 2)) for nm, c in ((l['name'], l['c']) for l in C.lines)], 'panels', log_, 'pull', round(float(pull.min()), 2), round(float(pull.max()), 2)))
    a2 = np.concatenate([a, *addv]); i2 = np.concatenate([ix[keep], *addi]); used = np.zeros(len(a2), bool); used[i2] = True; new = np.cumsum(used) - 1; a2, i2 = a2[used], new[i2]; fur = J['fur']; assert (np.cumsum(~keep)[fur // 3 - 1] == 0), 'the fleece comes first'
    J.update(verts=len(a2), tris=len(i2), v=tight(a2.tobytes(), 'v', 32), i=tight(i2.astype('<u2' if len(a2) < 65536 else '<u4').tobytes(), 'i', 2 if len(a2) < 65536 else 4), sewn=1); json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print(n, 'points', len(a), '->', len(a2), 'triangles', len(ix), '->', len(i2)); [print('  ', *x) for x in note]
PLAIN = {'sleeve', 'dart'}   # joined, but nobody stitched it down
def pockets(J, a, ix, n):
    """The breast pockets sat across the armhole; now they sit on the chest, flap, stitches, snap and all, and move with it."""
    names = [m['name'] for m in J['mats']]; cl = SEWN[n][0][0]; k = pieces(a, ix); P = a['p'] / 32767. * 4; size = np.bincount(k); o = np.argsort(k, kind='stable'); c = np.r_[0, np.cumsum(size)[:-1]]; lo, hi = (np.stack([g.reduceat(P[o][:, i], c) for i in range(3)], 1) for g in (np.minimum, np.maximum))
    small = (lo[:, 0] * hi[:, 0] > 0) & (np.minimum(np.abs(lo[:, 0]), np.abs(hi[:, 0])) > .30) & (np.maximum(np.abs(lo[:, 0]), np.abs(hi[:, 0])) < .72) & (lo[:, 1] > 1.36) & (hi[:, 1] < 1.92) & (lo[:, 2] > .15); on = small[k] & ~np.isin(a['b'][:, 0], (2, 3)) & np.isin(a['m'], [i for i, m in enumerate(names) if m in (cl, 'thread', 'metal')]); big = ~on & (a['m'] == names.index(cl)) & (size[k] > 2500) & (P[:, 2] > 0)
    nz = a['n'][:, 2] / 127.; x = np.abs(P[:, 0]); front_ = big & (nz > .25) & (x > .27) & (x < .72) & (P[:, 1] > 1.30) & (P[:, 1] < 2.0); poly = lambda q: np.stack([q[:, 0] ** i * (q[:, 1] - 1.6) ** j for i in range(4) for j in range(3)], 1)
    for sd in (-1, 1):   # over the swell of the chest, as if they had been cut for it
        f = front_ & (P[:, 0] * sd > 0); c = np.linalg.lstsq(poly(np.c_[x[f], P[f, 1]]), P[f, 2], rcond=None)[0]; o = on & (P[:, 0] * sd > 0); nx = .322 + (x[o] - .345) * .80; P[o, 2] += poly(np.c_[nx, P[o, 1]]) @ c - poly(np.c_[x[o], P[o, 1]]) @ c; P[o, 0] = sd * nx; bt = cKDTree(np.c_[x[f], P[f, 1]]); d, j = bt.query(np.c_[nx, P[o, 1]], 4); under = P[f][j, 2].mean(1); P[o, 2] += max(0, float(np.percentile(under - P[o, 2], 97)) + .012)
    q = P[on]; a['p'][on] = np.round(q / 4 * 32767)
    v = np.flatnonzero(big); T = cKDTree(P[big]); j = T.query(q)[1]; stiff = a['m'][on] != names.index(cl); kk = k[on]
    for c in np.unique(kk[stiff]): e = kk == c; j[e] = T.query(q[e].mean(0))[1]
    a['b'][on], a['w'][on] = a['b'][v[j]], a['w'][v[j]]; return int(on.sum()), len(np.unique(kk))
def extra(n, cloth):
    """Lines inside a panel: name, a number that is nought on the line and below nought on the side that lies on top, where."""
    x, y, z = (lambda P: np.abs(P[:, 0])), (lambda P: P[:, 1]), (lambda P: P[:, 2])
    return {'cord': [('yoke', lambda P: 1.90 - y(P), lambda P: (z(P) > .03) & (x(P) < .66)), ('back yoke', lambda P: 2.02 - y(P), lambda P: z(P) < .03), ('welt', lambda P: x(P) - .345 - .07 * (1.42 - y(P)), lambda P: (z(P) > .03) & (y(P) < 1.44)), ('welt', lambda P: .580 - .05 * (1.42 - y(P)) - x(P), lambda P: (z(P) > .03) & (y(P) < 1.44)), ('welt', lambda P: x(P) - .24 - .04 * (2.02 - y(P)), lambda P: (z(P) < .03) & (y(P) < 2.02))],
            'melton': [('back', lambda P: P[:, 0], lambda P: z(P) < -.05)],
            'floral': [('lap', lambda P: P[:, 0] - .075, lambda P: (z(P) > .03) & (y(P) < 1.96)), ('dart', lambda P: x(P) - .33 + .05 * (1.6 - y(P)), lambda P: (z(P) > .03) & (y(P) < 1.62)), ('dart', lambda P: x(P) - .28, lambda P: (z(P) < -.03) & (y(P) < 1.75))],
            'denim': [('back yoke', lambda P: 2.02 - y(P), lambda P: z(P) < .03)] if n == 'nugu' else [('band', lambda P: 1.145 - y(P), None), ('band', lambda P: y(P) - 1.325, None), ('fly', lambda P: P[:, 0] - .004, lambda P: (z(P) > .03) & (y(P) < 1.145)), ('back', lambda P: P[:, 0] - .004, lambda P: (z(P) < -.03) & (y(P) < 1.145))]}.get(cloth, [])
if __name__ == '__main__':
    for n in WHO: sew(n)
