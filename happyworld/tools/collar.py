"""python tools/collar.py game/3d [who ...] : a collar such as any jacket has. The old ones were capes: they went out flat to the shoulders, level all round. Now there is a band that stands round
the neck, a fold, and a leaf that falls close over it: short at the back, longer to a point on either side of the opening. The stitching goes round the new edge. The buttons of
the two jackets are set at one distance from each other (two of them had slid together). Once; then coats.py (last of all), weigh.py."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D, *WHO = sys.argv[1:]; sys.argv = ['x', 'x', 'none']
from drape import F, un, names
from pack import tight
from mathutils.bvhtree import BVHTree; from mathutils import Vector
from scipy.spatial import cKDTree; from scipy.ndimage import gaussian_filter1d as g1
F = np.dtype(F); K = 4 / 32767; ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
# piece: how much lower the fold is than it was, how much further down it comes at the front, leaf at the back, leaf at the point, how far the point turns outward, thickness, its own cloth
# A shirt has a small one with points that hang (turn: a number). A jacket has a broad one (turn None): high at the nape, the fold runs down in one long line to the opening, and the leaf lies square to that line, so that its points look outward.
CUT = dict(bang=[('polo1', .045, .080, .075, .150, .62, .013, 'polo0'), ('cord2', 2.555, .200, .185, .275, None, .024, 'body')], nugu=[('denim2', 2.550, .200, .185, .275, None, .023, 'body')], dani=[('melton2', 2.570, .205, .200, .290, None, .030, 'body')], chuk=[('plaid0', 2.565, .140, .125, .215, None, .016, None)])
# For a jacket the first number is the height of the fold at the nape, the second how far down it has come where it meets the front edge. The front edge of the jacket goes straight on up into the fold.
EDGE = dict(bang=.186, nugu=.182, dani=.160, chuk=.070)   # how far from the middle the front edge of the jacket runs
ZC = .05; COL, ST = 48, 6
def side(v): return np.arctan2(v[:, 0], v[:, 2] - ZC)
SLOPE = dict(bang=.115, nugu=.115, dani=.10, chuk=.085)
def front(n, a, J, t):   # the two front edges of the jacket were cut in little steps: each is one line now, and holes torn in the knitting under them are closed
    from scipy.ndimage import median_filter
    k = [i for i, m in enumerate(J['mats']) if m['name'] in ('cord', 'denim', 'melton')][0]; P = a['p'] * K; coat = (a['m'] & 15) == k; T = BVHTree.FromPolygons([tuple(v) for v in P], t[coat[t[:, 0]]].tolist()); Y = np.arange(1.0, 2.46, .012); xs = np.arange(.06, .36, .003); worst = 0
    for sg in (-1, 1):
        raw = np.array([next((x for x in xs if (lambda h: h[0] is not None and h[0][2] > .12)(T.ray_cast(Vector((sg * x, y, 2.)), Vector((0, 0, -1.))))), np.nan) for y in Y]); ok = ~np.isnan(raw); raw = np.interp(Y, Y[ok], raw[ok]); fine = g1(median_filter(raw, 15, mode='nearest'), 5, mode='nearest'); worst = max(worst, np.abs(raw - fine).max())
        v = np.flatnonzero(coat & (P[:, 2] > .12) & (P[:, 0] * sg > .04) & (P[:, 0] * sg < .40) & (P[:, 1] > .96) & (P[:, 1] < 2.46)); x = P[v, 0] * sg; d = np.interp(P[v, 1], Y, fine) - np.interp(P[v, 1], Y, raw); e = x - np.interp(P[v, 1], Y, raw); x2 = x + d * np.exp(-(np.maximum(e, 0) / .050) ** 2); x2 = np.maximum(x2, np.interp(P[v, 1], Y, fine) - .002); a['p'][v, 0] = np.round(x2 * sg / K)
    if n != 'dani': return   # one thickness of knitting; the others wear two
    P = a['p'] * K; v = np.flatnonzero(np.isin(a['m'] & 15, INSIDE[n][0]) & (np.abs(P[:, 0]) < .32) & (P[:, 2] > .20) & (P[:, 1] > 1.075) & (P[:, 1] < 2.38)); m = a['n'][v] / 127.; ok = (m[:, 2] > .55) & (a['ao'][v] > 60); bad = v[~ok]; good = v[ok]; d, h = cKDTree(P[good]).query(P[bad], k=5); w = 1 / (d + .02); w /= w.sum(1, keepdims=True); near = (d[:, 0] < .10) & (np.abs(P[bad, 2] - (P[good[h], 2] * w).sum(1)) < .06); nn = unit((a['n'][good[h]] * w[..., None]).sum(1)); q = bad[near]; a['n'][bad] = np.round(nn * 127); a['ao'][bad] = np.maximum(a['ao'][bad], (a['ao'][good[h]] * w).sum(1) * .8); a['p'][q, 2] = np.round((P[good[h], 2] * w).sum(1)[near] / K); print('  creases pressed flat', len(q))
    print('  front edges, steps of', round(float(worst), 3), 'taken out')
STAND = dict(bang=.060, nugu=.065, dani=.060, chuk=.050)   # and the whole of the shoulders a little, all round: the fold of the collar stays where it was, so there is room for it to stand up before it falls
INSIDE, WD, JACK = {}, {}, {}   # which cloths are worn under the jacket: they stay up
def yoke(n, a, g, N):   # the shoulders were a box, level from the neck to the sleeve, and no collar can hang on a shelf: now they slope, and everything that is worn slopes with them
    d = SLOPE.get(n)
    if not d: return
    v = np.flatnonzero(~np.isin(g, [N.index(q) for q in ('head', 'neck', 'hand', 'face', 'mouth', 'ear') if q in N])); P = a['p'][v] * K; X, Y, Z = P.T; in_, tr_ = INSIDE.get(n, ([], [])); m_ = a['m'][v] & 15; inn = np.isin(m_, in_); tr_ = np.isin(m_, tr_)
    if inn.any() and tr_.any():   # a button or a stitch goes with the cloth it is on, whole
        near = cKDTree(P[inn]).query(P[tr_])[0] < cKDTree(P[~inn & ~tr_ & np.isin(m_, JACK[n])]).query(P[tr_])[0]; w_ = WD[n][v][tr_]; inn[np.flatnonzero(tr_)] = np.bincount(w_, near)[w_] > np.bincount(w_)[w_] / 2
    out_ = 1 - inn * np.maximum((1 - ss(.17, .26, np.abs(X))) * ss(-.02, .10, Z), 1 - ss(.27, .33, np.hypot(X, Z - .04)))
    low = STAND.get(n, 0); F_ = lambda X, Y, Z: -d * ss(.20, .74, np.abs(X)) * ss(1.55, 2.30, Y) - low * out_ * ss(1.70, 2.36, Y); h = 1e-3; gx, gy = (F_(X + h, Y, Z) - F_(X - h, Y, Z)) / (2 * h), (F_(X, Y + h, Z) - F_(X, Y - h, Z)) / (2 * h); m = a['n'][v] / 127.; m1 = m[:, 1] / (1 + gy); m2 = np.stack([m[:, 0] - gx * m1, m1, m[:, 2]], 1); m2 = unit(m2); P[:, 1] += F_(X, Y, Z); a['p'][v] = np.round(P / K); a['n'][v] = np.round(m2 * 127); print('  shoulders', d)
THROAT = dict(bang=(1.16, None), nugu=(1.0, None), dani=(1.0, None), chuk=(1.08, None))
def throat(n, a, g, N, I_):   # the neck goes on down into the clothes as thick as it is above them (it was laced in to a waist just where one looks), and the band of the undershirt lies round it
    P = a['p'] * K; wide, ring = THROAT[n]; q = np.flatnonzero(g == N.index('neck')); p = P[q]; cz = .03; r = np.hypot(p[:, 0], p[:, 2] - cz); an = np.arctan2(p[:, 0], p[:, 2] - cz); y = p[:, 1]
    ya, ra, aa = y, r, an
    def at(y0, h=.05): m = np.abs(ya - y0) < h; m = m if m.sum() > 12 else np.abs(ya - y0) < h * 2; c = np.c_[np.ones(m.sum()), np.cos(aa[m]), np.cos(2 * aa[m])]; return np.linalg.lstsq(c, ra[m], rcond=None)[0]
    B = np.c_[np.ones(len(p)), np.cos(an), np.cos(2 * an)]; hi = B @ at(2.60); wide_ = 1 + (wide - 1) * (1 - ss(2.66, 2.88, y)); full = np.where(y < 2.60, np.maximum(r, hi), r) * wide_; IN = dict(nugu='ribs0', dani='jumper1', chuk='plaid1').get(n)
    if IN:   # it narrows a little to go into the neck band
        tt = I_[g[I_[:, 0]] == N.index(IN)]; TI = BVHTree.FromPolygons([tuple(v) for v in P], tt.tolist()); G_ = np.linspace(-np.pi, np.pi, 73)[:-1]; rr = []
        for c in G_: h = [h[3] for y0 in np.linspace(2.36, 2.48, 9) for h in [TI.ray_cast(Vector((0, y0, cz)), Vector((np.sin(c), 0, np.cos(c))), 1.)] if h[0] is not None]; rr.append(min(h) if h else np.nan)
        rr = np.array(rr); ok = ~np.isnan(rr); rr = np.interp(G_, G_[ok], rr[ok], period=2 * np.pi); rr = np.minimum(g1(rr, 2, mode='wrap'), rr); lim = np.interp(an, np.r_[G_, np.pi], np.r_[rr, rr[0]]) - .010; print('  room for the neck', lim.min().round(3), lim.max().round(3)); t = ss(2.47, 2.62, y); full = np.minimum(full, lim * (1 - t) + full * t); full = np.maximum(full, np.minimum(r, lim) * (1 - t) + 0 * t)
    t = ss(2.34, 2.42, y); r2 = np.where(y < 2.42, r * (1 - t) + full * t, full)
    f_ = r2 / np.maximum(r, 1e-6); p2 = p.copy(); p2[:, 0] *= f_; p2[:, 2] = cz + (p[:, 2] - cz) * f_; a['p'][q] = np.round(p2 / K); a['ao'][q] = np.maximum(a['ao'][q], np.interp(p2[:, 1], (2.40, 2.50, 2.60, 2.75), (30, 62, 60, 30)).astype(int))
    nr = a['n'][q] / 127.; o = np.stack([np.sin(an), 0 * an, np.cos(an)], 1); m = (y > 2.24) & (y < 2.60); nr[m] = unit(o[m] + nr[m] * V_(1, .25, 1) * .5); a['n'][q] = np.round(nr * 127); print('  neck', r.max().round(2), 'filled', int((f_ > 1.03).sum()))
V_ = lambda *v: np.array(v, float)
HOOP = dict(dani=('jumper1', 2.515, .020, .130, .030, ()), bang=('tee0', 2.448, .032, .082, .024, ('tee1',)), nugu=('ribs0', 2.425, .034, .082, .024, ('tee1',)))   # which piece, how high at the side, how much lower in front, its height, its thickness, what it is sewn to
def dress(J, a, g, nb, P, t, k, V, no, uv, wt, W, wrap_=None):
    """A new piece in the colours and the cloth of the old one: uv is how far along and how far up each corner lies."""
    o = np.flatnonzero(g == k); old = a[o]; ot = t[g[t[:, 0]] == k]; ot = ot[np.linalg.norm(np.cross(P[ot[:, 1]] - P[ot[:, 0]], P[ot[:, 2]] - P[ot[:, 0]]), axis=1) > 1e-7]; q = a['r'] * K; e = np.concatenate([ot[:, [0, 1]], ot[:, [1, 2]]]); dr = q[e[:, 1]] - q[e[:, 0]]; dp = P[e[:, 1]] - P[e[:, 0]]; c = P[e[:, 0]]; al = np.stack([c[:, 2] - ZC, 0 * c[:, 0], -c[:, 0]], 1); al /= np.linalg.norm(al, axis=1, keepdims=True) + 1e-6; along = np.abs((dp * al).sum(1)); ok = np.abs(dr[:, :2]).max(1) < .3
    m = along[ok] > .85 * np.linalg.norm(dp[ok], axis=1); ax = 0 if np.median(np.abs(dr[ok][m][:, 0])) > np.median(np.abs(dr[ok][m][:, 1])) else 1; sc = np.median(np.linalg.norm(dr[ok], axis=1) / (np.linalg.norm(dp[ok], axis=1) + 1e-6)); new = np.repeat(old[:1], len(V)); new['p'] = np.round(V / K); new['n'] = np.round(no * 127); R = np.zeros((len(V), 3)); R[:, ax] = uv[:, 0] * sc; R[:, 1 - ax] = uv[:, 1] * sc; R *= min(1, 3.9 / np.abs(R).max()); new['r'] = np.round(R / K); new['c'] = np.median(old['c'], 0); new['fur'] = np.median(old['fur']); new['st'] = np.median(old['st'])
    b4 = np.argsort(-wt, axis=1)[:, :4]; w4 = np.take_along_axis(wt, b4, 1); w4 = np.round(w4 / w4.sum(1, keepdims=True) * 255).astype(int); w4[:, 0] += 255 - w4.sum(1); new['b'], new['w'] = b4, w4; print('  new', k, len(o), '->', len(V), 'cloth runs', 'xy'[ax], round(float(sc), 2)); return o, new
def loop(C, u, w, h, th, m=30):   # a flat band with round edges along C: u is up in the cloth, w out of it
    v = np.linspace(0, 2 * np.pi, m + 1); x = np.sign(np.sin(v)) * np.abs(np.sin(v)) ** .75 * h / 2; y = np.cos(v) * np.abs(np.cos(v)) ** -.55 * th / 2; V = C[:, None] + u[:, None] * x[None, :, None] + w[:, None] * y[None, :, None]; dv = np.gradient(np.stack([x, y], 1), axis=0); dv[0] = dv[-1] = np.array([x[1] - x[-2], y[1] - y[-2]]); nx, ny = dv[:, 1], -dv[:, 0]; no = unit(u[:, None] * nx[None, :, None] + w[:, None] * ny[None, :, None]); mid = 0
    no *= np.sign((no[:, 0] * w).sum(1).mean()); arc = np.r_[0, np.cumsum(np.hypot(np.diff(x), np.diff(y)))]; return V, no, arc
def grid(V, no):
    H_, W = V.shape[:2]; I = np.arange(H_ * W).reshape(H_, W); s = np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 4); tri = np.r_[s[:, [0, 1, 2]], s[:, [0, 2, 3]]]; q = V.reshape(-1, 3); fn = np.cross(q[tri[:, 1]] - q[tri[:, 0]], q[tri[:, 2]] - q[tri[:, 0]]); flip = (fn * no.reshape(-1, 3)[tri[:, 0]]).sum() < 0; every = lambda n_, st: np.unique(np.r_[np.arange(0, n_ - 1, st), n_ - 1])
    return I, flip, tri, dict(i=(every(H_, 1), every(W, 1)), i1=(every(H_, 2), every(W, 3)), i2=(every(H_, 4), every(W, 5)), i3=(every(H_, 8), every(W, 7)))
def hoop(n, J, a, g, N, nb, t, fresh):
    name, yc, dip, h, th, sewn = HOOP[n]; P = a['p'] * K; k = N.index(name); cz = .03; TN = BVHTree.FromPolygons([tuple(v) for v in P], t[g[t[:, 0]] == N.index('neck')].tolist()); m_ = 30 if n == 'bang' else 32; size = int(np.ceil((g == k).sum() / (m_ + 1))) + 2; A = np.linspace(-np.pi, np.pi, size) + np.pi; yy = yc - dip * np.cos(A)
    R = np.array([max([1 - h_[3] for y0 in (y - .03, y, y + .035) for h_ in [TN.ray_cast(Vector((np.sin(c), y0, cz + np.cos(c))), Vector((-np.sin(c), 0, -np.cos(c))), 1.)] if h_[0] is not None]) for c, y in zip(A, yy)]); R = np.maximum(R, g1(R, 3, mode='wrap')); R = g1(R, 2, mode='wrap') + .006 + th / 2; R[-1] = R[0]; o_ = np.stack([np.sin(A), 0 * A, np.cos(A)], 1); C = o_ * R[:, None]; C[:, 1] = yy; C[:, 2] += cz
    T_ = np.gradient(C, axis=0); T_[0] = T_[-1] = C[1] - C[-2]; T_ = unit(T_); lean = .16; u = unit(np.array([0, 1., 0]) - o_ * lean); u = unit(u - T_ * (u * T_).sum(1, keepdims=True)); w = np.cross(T_, u); w *= np.sign((w * o_).sum(1))[:, None]; V, no, arc = loop(C, u, w, h, th, m_); L_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; uv = np.stack([np.repeat(L_ - L_[-1] / 2, len(arc)), np.tile(arc, len(C))], 1); wt = np.zeros((V.shape[0] * V.shape[1], 19)); wt[:, 1] = 1; o, new = dress(J, a, g, nb, P, t, k, V.reshape(-1, 3), no.reshape(-1, 3), uv, wt, len(arc)); I, flip, tri, lists = grid(V, no); fresh.append((k, o, new, lists, I, flip, tri))
    q = np.flatnonzero(np.isin(g, [N.index(z) for z in sewn])); p = P[q]; an = np.arctan2(p[:, 0], p[:, 2] - cz) % (2 * np.pi); r_ = np.hypot(p[:, 0], p[:, 2] - cz); Ra, ya = np.interp(an, A, R), np.interp(an, A, yy); m = (p[:, 1] > ya - .022) & (r_ < Ra + .05) | (r_ < Ra); p[m] = np.stack([np.sin(an) * Ra, ya - .010, cz + np.cos(an) * Ra], 1)[m]; a['p'][q] = np.round(p / K); print('  sewn under the band', int(m.sum()), 'R', R.min().round(3), R.max().round(3))
def vee(J, a, g, N, nb, t, fresh):   # the turned edge of the neck opening of the green shirt
    P = a['p'] * K; k = N.index('polo2'); q = P[g == k]; q = np.concatenate([q, q * [-1, 1, 1]]); T = cKDTree(P[(g == N.index('polo1')) & (P[:, 1] > 2.1) & (P[:, 2] > 0)]); s_ = np.linspace(-1, 1, 41); x = .128 * s_; C = np.array([np.median(q[np.abs(q[:, 0] - x_) < .014], 0) for x_ in x]); C[:, 0] = x; C = g1((C + C[::-1] * [-1, 1, 1]) / 2, 2.2, axis=0, mode='nearest'); o_ = unit(np.stack([C[:, 0], np.full(41, .16), C[:, 2] - .0], 1)); w = o_
    C = C + w * (.008 - .022 * ss(.80, 1., np.abs(s_)))[:, None]; C[:, 1] = g1(np.minimum(C[:, 1], 2.372), 1.2, mode='nearest'); T_ = unit(np.gradient(C, axis=0)); w = unit(w - T_ * (w * T_).sum(1, keepdims=True)); u = np.cross(w, T_); u *= np.sign(u[:, 1])[:, None]
    V, no, arc = loop(C, u, w, .036, .016, 14); L_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; uv = np.stack([np.repeat(L_ - L_[-1] / 2, len(arc)), np.tile(arc, len(C))], 1); wt = np.zeros((len(uv), 19)); wt[:, 1] = 1; o, new = dress(J, a, g, nb, P, t, k, V.reshape(-1, 3), no.reshape(-1, 3), uv, wt, len(arc)); I, flip, tri, lists = grid(V, no); fresh.append((k, o, new, lists, I, flip, tri))
def run(n):
    f = f'{D}/{n}.json'; t0 = open(f).read(); J = json.loads(t0); assert not J.get('leaf'), n + ' has one'; ity = '<u2' if J['verts'] < 65536 else '<u4'
    a = np.frombuffer(un(J['v']), F).copy(); L = {q: np.frombuffer(un(J[q]), ity).reshape(-1, 3).astype(int) for q in ('i', 'i1', 'i2', 'i3') if q in J}; g, N, nb, wd = names(J, a, L['i']); hid = [N.index(q) for q in ('head', 'neck', 'hand', 'face', 'mouth', 'trim', 'ear') if q in N]
    of = lambda q: [i for i, m in enumerate(J['mats']) if m['name'] in q]; INSIDE[n] = (of(('tee', 'polo', 'ribs', 'jumper') if n != 'chuk' else ('plaid', 'shirt')), of(('thread', 'cream', 'stitch', 'pb', 'pearl', 'metal', 'horn'))); WD[n] = wd; JACK[n] = of(('cord', 'denim', 'melton', 'cardi', 'ribs'))
    a['ao'] = a['ao'].copy(); [front(n, a, J, L['i']) for _ in range(3) if n in STAND and n != 'chuk']; yoke(n, a, g, N); throat(n, a, g, N, L['i']); X0 = a['p'] * K; fresh = []; made = [N.index(c[0]) for c in CUT[n]] + ([N.index(HOOP[n][0])] if n in HOOP else []) + ([N.index('polo2')] if n == 'bang' else []); old_all = np.isin(g, made)
    if n in HOOP: hoop(n, J, a, g, N, nb, L['i'], fresh)
    if n == 'bang': vee(J, a, g, N, nb, L['i'], fresh)
    for name, low_, drop, back, tip, turn, th, own in CUT[n]:
        k = N.index(name); o = np.flatnonzero(g == k); P = a['p'] * K; q = P[o]; an = side(q); r = np.hypot(q[:, 0], q[:, 2] - ZC); t = L['i']; tg = g[t[:, 0]]
        nojack = [N.index(q_) for q_ in ('body',)] if own != 'body' and n == 'bang' else []; skip = hid + made + [i for i, s in enumerate(N) if s.startswith('scarf')]; skip = [q_ for q_ in skip if N[q_] != 'neck']
        def tree(no):   # what is there already, with the collars that are done
            PP, tt = [P], [t[~np.isin(tg, no)]]
            for z in fresh: tt.append(z[6] + sum(len(q_) for q_ in PP)); PP.append(z[2]['p'] * K)
            return BVHTree.FromPolygons([tuple(v) for v in np.concatenate(PP)], np.concatenate(tt).tolist())
        # the band stands where it stood, the fold is no higher than it was
        jk = turn is None; own_ = jk; th0 = max(np.abs(an).min(), .42 if jk else .30)
        if own_:
            yf = low_ - drop; fe = P[np.isin(g, [0] if own else [N.index('plaid1')]) & (P[:, 2] > .1) & (np.abs(np.abs(P[:, 0]) - EDGE[n]) < .03) & (np.abs(P[:, 1] - yf) < .07)]; zf = np.percentile(fe[:, 2], 85); th0 = float(np.arctan2(EDGE[n], zf - ZC)); rf = float(np.hypot(EDGE[n], zf - ZC)); print('  front edge', EDGE[n], round(yf, 3), zf.round(3), 'from', round(np.degrees(th0)))
        A = np.linspace(th0, 2 * np.pi - th0, COL); w = (A + np.pi) % (2 * np.pi) - np.pi; R0, Y1, Y0 = [], [], []
        for c in w:
            m = np.abs((an - c + np.pi) % (2 * np.pi) - np.pi) < .16; R0.append(np.percentile(r[m], 4)); Y1.append(np.percentile(q[m, 1], 97)); Y0.append(np.percentile(q[m, 1][r[m] < r[m].min() + .05], 5))
        sm = lambda v: g1((np.array(v) + np.array(v)[::-1]) / 2, 3, mode='nearest'); R0, Y1, Y0 = sm(R0), sm(Y1), sm(Y0); e = np.minimum(np.abs(w) - th0, 1.8); long = back + (tip - back) * np.clip(1 - e / (.80 if jk else 1.15), 0, 1) ** 1.2; long = g1(long, 1, mode='nearest') if not jk else long; Y1 = np.maximum(Y1, np.interp(np.abs(w), (1.2, 2.2), (0, 1)) * 0 + Y1) - low_ - (drop * (1 - np.clip(e / 1.0, 0, 1)) ** 1.35 - .030 * ss(1.0, 2.4, np.abs(w) - th0) if jk else drop * (1 - ss(-.10, 1.05, e))); Y0 = np.minimum(Y0, Y1 - .055); Y0 = np.maximum(Y0, Y1 - .034 - .20 * ss(0, .45, e)) if jk else Y0
        if own_: Y1 = low_ - .020 * (1 - ss(1.0, 2.3, np.abs(w))) - (drop - .020) * (1 - np.clip(e / .95, 0, 1)) ** 1.55; Y0 = np.maximum(np.minimum(2.42, Y1 - .055), Y1 - .046 - .114 * ss(.02, .5, e))
        # it stands close round what is worn inside it
        TI = tree(skip + [N.index('body')]) if own == 'body' else tree(skip + [N.index('body'), N.index('ribs0')]) if own_ else tree(skip + nojack + ([N.index(own)] if own else [])) if own else None; Rn = R0.copy()
        for i in range(COL):
            if TI is None: break
            o_ = np.array([np.sin(w[i]), 0, np.cos(w[i])]); far_ = [1.2 - h[3] for y in np.linspace(Y1[i] - (.10 if own == 'body' else .03), Y1[i] + .01, 6) for h in [TI.ray_cast(Vector((o_[0] * 1.2, y, ZC + o_[2] * 1.2)), Vector(-o_), 1.2)] if h[0] is not None]
            if far_: Rn[i] = np.clip(max(far_) + .016 + th * .5, R0[i] - (.07 if own == 'body' else .02), R0[i] + (.09 if own == 'body' else .035)) if not own_ else np.clip(max(far_) + .010 + th * .5, .27, .37)
        if own_:
            Rn = g1(Rn, 2, mode='nearest'); t_ = ss(0, .55, e); Rn = rf * (1 - t_) + Rn * t_; R0 = Rn.copy()
        elif jk:   # at the opening the fold comes out of the front edge of the jacket itself
            TJ = BVHTree.FromPolygons([tuple(v) for v in P], t[tg == N.index('body')].tolist())
            for i in range(COL):
                if e[i] < .55:
                    b_ = w[i] + np.sign(w[i]) * .06; o_ = np.array([np.sin(b_), 0, np.cos(b_)]); hh = [1.2 - h[3] for y in (Y1[i] - .03, Y1[i] - .07) for h in [TJ.ray_cast(Vector((o_[0] * 1.2, y, ZC + o_[2] * 1.2)), Vector(-o_), 1.2)] if h[0] is not None]
                    if hh: Rn[i] = Rn[i] + (max(Rn[i], min(hh) - .012) - Rn[i]) * (1 - ss(.15, .55, e[i]))
        R0 = (Rn + Rn[::-1]) / 2 if own_ else g1(np.maximum(Rn, g1((Rn + Rn[::-1]) / 2, 2, mode='nearest')), 2.2, mode='nearest')
        if own:   # and the cloth it is sewn to ends inside it: at the back the jacket went up past its own collar
            tr_ = np.flatnonzero((g == N.index('trim')) & (P[:, 1] > 2.30) & (P[:, 1] < 2.75)); v_ = np.flatnonzero(g == N.index(own)); lid = lambda q_: np.interp(side(q_) % (2 * np.pi), A, np.minimum(Y0, Y1 - .07) + .012 if own == 'body' else Y1 - .022); rv = lambda q_: np.hypot(q_[:, 0], q_[:, 2] - ZC) < np.interp(side(q_) % (2 * np.pi), A, R0) + .10
            m = (P[v_, 1] > lid(P[v_])) & rv(P[v_]); q2 = P.copy(); q2[v_[m], 1] = lid(P[v_])[m]; TO_ = BVHTree.FromPolygons([tuple(v) for v in P], t[tg == N.index(own)].tolist())
            for z in np.unique(wd[tr_]):   # a stitch goes down with the cloth it is in, whole
                b_ = np.flatnonzero(wd == z); c_ = P[b_].mean(0)[None]; dn = c_[0, 1] - lid(c_)[0]
                if dn > 0 and rv(c_)[0] and (lambda h: h[0] is not None and h[3] < .03)(TO_.find_nearest(Vector(c_[0]))): q2[b_, 1] -= dn + .02
            if own == 'body':
                q3 = q2[v_]; b_ = side(q3); r3 = np.hypot(q3[:, 0], q3[:, 2] - ZC); lim = np.interp(b_ % (2 * np.pi), A, R0) + .014; m3 = (q3[:, 1] > 2.05) & (r3 < lim) & (np.abs(b_) > th0) & (q3[:, 1] > np.interp(b_ % (2 * np.pi), A, Y1) - .22); q3[m3, 0] = np.sin(b_[m3]) * lim[m3]; q3[m3, 2] = ZC + np.cos(b_[m3]) * lim[m3]; q2[v_] = q3; print('  neck edge under the stand', int(m3.sum()))
            a['p'] = np.round(q2 / K); P = a['p'] * K; print('  tucked in', m.sum())
        T = tree(skip + nojack)
        def off(p, b, fr):   # how far this place must go out to lie on what is under it, seen from outside and a little from above: there is only one outermost cloth that way
            n0 = unit(np.array([np.sin(b) * (.55 + .5 * fr), .60 - .25 * fr, np.cos(b) * (.55 + .5 * fr)])); h = T.ray_cast(Vector(p + n0 * .14), Vector(-n0), .34)
            return n0, None if h[0] is None else .14 - h[3] + (th * .5 + .008) / max(abs(np.array(h[1]) @ n0), .45)
        u = np.linspace(0, 1, 13); C = np.zeros((COL, ST + len(u) + 3, 3)); lay = np.zeros(C.shape[:2])
        top3 = np.stack([np.sin(w) * (R0 + .03), Y1, ZC + np.cos(w) * (R0 + .03)], 1); tan = unit(np.gradient(top3, axis=0)); face = unit(np.stack([np.sin(w), .55 - .25 * (1 - ss(0, .9, e)), np.cos(w)], 1)); sq = unit(np.cross(tan, face)); sq *= np.where(sq[:, 1] > 0, -1, 1)[:, None]; sq = unit(g1(sq, 1.2, axis=0, mode='nearest'))
        if own_:   # the front edge of the leaf goes out to the side and a little down: the point is the outermost corner
            fr_ = unit(np.stack([np.sign(w) * (1. if own else .75), np.full(COL, -.50 if own else -1.), np.full(COL, -.12 if own else .10)], 1)); t_ = ss(0, .62, e)[:, None]; sq = unit(fr_ * (1 - t_) + sq * t_)
        if jk:
            tilt = np.zeros(COL)
            for i in range(COL):
                out = np.array([np.sin(w[i]), 0, np.cos(w[i])]); roll = .010 + th * (.95 if own_ else .6); p0 = np.array([np.sin(w[i]) * (R0[i] + .010 + roll * 2), Y1[i] - th * .5 - roll, ZC + np.cos(w[i]) * (R0[i] + .010 + roll * 2)])
                for q_ in np.radians(np.arange(16, 86, 2)):
                    dn = out * np.sin(q_) - np.array([0, np.cos(q_), 0]); tilt[i] = q_
                    if all((lambda g_: g_ is None or g_ <= .004)(off(p0 + dn * long[i] * v, w[i], 0.)[1]) for v in np.linspace(.3, 1, 8)): break
            hm = e > .30; print('  leaf stands off by', np.degrees(tilt[hm][::5]).round(0)); tilt = np.where(hm, tilt, np.nan); ok = ~np.isnan(tilt); tilt = np.interp(np.arange(COL), np.arange(COL)[ok], tilt[ok]); tilt = np.maximum(tilt, tilt[::-1]); tilt = g1(np.maximum(tilt, g1(tilt, 2, mode='nearest')), 2.5, mode='nearest')
        for i in range(COL):
            sg = np.sign(w[i]); roll = (.010 + th * (.95 if own_ else .6)) * (1 - (.38 if own_ else .55) * (1 - ss(0, .24, e[i]))); H = Y1[i] - th * .5; at = lambda rr, y, b: np.array([np.sin(b) * rr, y, ZC + np.cos(b) * rr])
            band = [at(R0[i] + .010 * v, Y0[i] + (H - roll - Y0[i]) * v, w[i]) for v in np.linspace(0, 1, ST)]; c0 = R0[i] + .010 + roll; fold = [at(c0 - roll * np.cos(v), H - roll + roll * np.sin(v), w[i]) for v in (np.pi * .25, np.pi * .5, np.pi * .75)]
            # and down over it: it falls until it lies on what is under it, then goes along that
            p = at(c0 + roll, H - roll, w[i]); fr = 1 - ss(0, .8, e[i]); line = [p]; m = 60; s_ = long[i] / m; b = w[i]; hang = ss(.25, .85, e[i]) if jk else 0; d = unit(np.array([0, -1., 0]) * (1 - hang) + (np.array([np.sin(b), 0, np.cos(b)]) * np.sin(tilt[i] * .8) - np.array([0, np.cos(tilt[i] * .8), 0])) * hang) if jk else np.array([0, -1., 0])
            for j in range(m):
                if jk: b = np.arctan2(p[0], p[2] - ZC); out = np.array([np.sin(b), 0, np.cos(b)]); aim = unit(unit(sq[i] + (out * .18 + np.array([0, -.22, 0])) * (ss(0, .6, e[i]) if own_ else 1)) * (1 - hang) + (out * np.sin(tilt[i]) - np.array([0, np.cos(tilt[i]), 0])) * hang)
                else: b = w[i] + sg * turn * fr * (j / m) * .8; out = np.array([np.sin(b), 0, np.cos(b)]); aim = unit(out * .50 + np.array([0, -1., 0]) + np.array([sg, 0, 0]) * turn * fr * .9)
                kp = .80 - .30 * hang if jk else .80; d = unit(d * kp + aim * (1 - kp)); p = p + d * s_
                n0, gap = off(p, b, fr)
                if gap is not None and gap > 0 and not (jk and hang > .5): p = p + n0 * gap; d = unit(p - line[-1])
                line.append(p)
            line = np.array(line); C[i] = np.r_[band, fold, np.stack([np.interp(u * m, np.arange(m + 1), line[:, c]) for c in range(3)], 1)]
        def even(C, s, s2):   # along the edge and down the leaf; the two front edges and the rim go straight on
            # done round the neck (how far out, how far round, how high), or a ring that is smoothed draws in
            pol = lambda Q: np.stack([np.hypot(Q[..., 0], Q[..., 2] - ZC), (np.arctan2(Q[..., 0], Q[..., 2] - ZC) - w[:, None] + np.pi) % (2 * np.pi) - np.pi, Q[..., 1]], -1); E = pol(C)[:, ST + 2:]; E = np.concatenate([2 * E[:1] - E[8:0:-1], E, 2 * E[-1:] - E[-2:-10:-1]]); E = np.concatenate([2 * E[:, :1] - E[:, 4:0:-1], E, 2 * E[:, -1:] - E[:, -2:-6:-1]], 1); E = g1(g1(E, s, axis=0), s2, axis=1)[8:-8, 5:-4]; b_ = E[..., 1] + w[:, None]; q_ = C.copy(); q_[:, ST + 3:] = np.stack([np.sin(b_) * E[..., 0], E[..., 2], ZC + np.cos(b_) * E[..., 0]], -1); return q_
        for turn_ in range(5):
            C = even(C, 1.8, .9); push = np.zeros(C.shape[:2]); NN = np.zeros_like(C)
            for i in range(COL):
                for j in range(ST + 3, C.shape[1]):
                    p = C[i, j]; n0, gap = off(p, np.arctan2(p[0], p[2] - ZC), 1 - ss(0, .8, e[i])); NN[i, j] = n0
                    if gap is not None: push[i, j] = gap * (1 - .6 * ss(.4, .9, e[i]) if jk else 1) if gap > 0 else max(gap, -.09) * .75 * ss(.15, .55, u[j - ST - 3]) * (1 - ss(.25, .85, e[i]) if jk else 1)   # and what stands off settles
            push = np.where(push > 0, np.maximum(push * .8, g1(g1(push, 1.5, axis=0, mode='nearest'), 1, axis=1, mode='nearest')), push); C += NN * push[..., None]
        C = even(C, 1.0, .7)
        M = C.shape[1]; du = np.gradient(C, axis=0); dv = np.gradient(C, axis=1); nrm = unit(np.cross(dv, du)); nrm = nrm if (nrm[COL // 2, -4] @ np.array([0, .3, -1.])) > 0 else -nrm
        # cloth has a thickness, and its edges are turned: thin at the very rim
        rim = np.ones((COL, M)); 
        side_ = lambda s: C + nrm * (s * th * .5)[..., None]
        s1 = np.ones((COL, M)); top, bot = side_(s1), side_(-s1)
        def bead(E, O, m_=3):   # half round along an edge: from the upper to the lower side
            v = np.linspace(0, np.pi, m_ + 2)[1:-1]; return E[0][None] * ((1 + np.cos(v)) / 2)[:, None, None] + E[1][None] * ((1 - np.cos(v)) / 2)[:, None, None] + O[None] * (np.sin(v) * th * .5)[:, None, None]
        edge = bead((top[:, -1], bot[:, -1]), unit(C[:, -1] - C[:, -2])); ring = np.concatenate([top, edge.transpose(1, 0, 2), bot[:, ::-1]], 1); W = ring.shape[1]
        cap = [bead((ring[i], ring[i][::-1]), unit(C[i] - C[j])[np.r_[np.arange(M), np.full(3, M - 1), np.arange(M)[::-1]]])[:1] for i, j in ((0, 1), (COL - 1, COL - 2))]
        ring = np.concatenate([cap[0], ring, cap[1]], 0); mid = lambda e: (e + e[::-1]) / 2; ring = np.concatenate([mid(ring[0])[None] * .9 + ring[0][None] * .1, ring, mid(ring[-1])[None] * .9 + ring[-1][None] * .1], 0); H_, W = ring.shape[:2]
        V_ = ring.reshape(-1, 3); I = np.arange(H_ * W).reshape(H_, W)
        def quads(ri, ci): I_ = I[np.ix_(ri, ci)]; s = np.stack([I_[:-1, :-1], I_[1:, :-1], I_[1:, 1:], I_[:-1, 1:]], -1).reshape(-1, 4); return np.r_[s[:, [0, 1, 2]], s[:, [0, 2, 3]]]
        allr, allc = np.arange(H_), np.arange(W); tri = quads(allr, allc); fn = np.cross(V_[tri[:, 1]] - V_[tri[:, 0]], V_[tri[:, 2]] - V_[tri[:, 0]]); m = I[H_ // 2, ST + 6]; flip = sum(fn[x] @ nrm[COL // 2, ST + 6] for x in np.flatnonzero((tri == m).any(1))) < 0
        if flip: fn = -fn
        no = np.zeros_like(V_); [np.add.at(no, tri[:, c], fn) for c in range(3)]; no = unit(no)
        pick = lambda n_, st, keep: np.unique(np.r_[0, 1, np.arange(2, n_ - 2, st), n_ - 2, n_ - 1]); lists = dict(i=(allr, allc), i1=(pick(H_, 2, []), np.unique(np.r_[0, 5, 6, 7, 8, 10, 13, 16, 19, M - 1, M + 1, M + 3, M + 6, M + 10, M + 15, W - 1])), i2=(pick(H_, 4, []), np.r_[0, 6, 8, 13, M - 1, M + 1, M + 3, M + 14, W - 1]), i3=(pick(H_, 7, []), np.r_[0, 7, 13, M - 1, M + 3, W - 1]))
        # dressing: colour as it was, the weave along the edge, the bones of the cloth it lies on
        old = a[o].copy(); ot = t[tg == k]; e1 = P[ot[:, 1]] - P[ot[:, 0]]; e2 = P[ot[:, 2]] - P[ot[:, 0]]; uv = a['r'] * K; f1 = (uv[ot[:, 1]] - uv[ot[:, 0]])[:, :2]; f2 = (uv[ot[:, 2]] - uv[ot[:, 0]])[:, :2]; sc = np.sqrt(np.median(np.abs(f1[:, 0] * f2[:, 1] - f1[:, 1] * f2[:, 0]) / np.maximum(np.linalg.norm(np.cross(e1, e2), axis=1), 1e-9)))
        new = np.repeat(old[:1], len(V_)); new['p'] = np.round(V_ / K); new['n'] = np.round(no * 127); al = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C[:, ST + 5], axis=0), axis=1))]; al -= al[-1] / 2; al = np.r_[al[0] - th, al[0] - th * .5, al, al[-1] + th * .5, al[-1] + th]; ac = np.r_[0, np.cumsum(np.median(np.linalg.norm(np.diff(C, axis=1), axis=2), 0))]; ac = np.r_[ac, ac[-1] + np.array([.25, .5, .75]) * th, ac[-1] + th + (ac[-1] - ac[::-1])]
        R = np.zeros((H_, W, 3)); R[..., 0] = al[:, None] * sc; R[..., 1] = -ac[None] * sc; lim = np.abs(R).max(); R *= min(1, 3.9 / lim); new['r'] = np.round(R.reshape(-1, 3) / K); new['c'] = np.median(old['c'], 0) if not own else np.median(a['c'][(g == 0) & (P[:, 1] > 2.0) & (np.abs(P[:, 0]) < .6)], 0); new['fur'] = np.median(old['fur']); new['st'] = np.median(old['st'])
        body = np.flatnonzero((g == 0)); nn = cKDTree(P[body]).query(V_, k=6); wt = np.zeros((len(V_), 19)); iw = 1 / (nn[0] + .01); iw /= iw.sum(1, keepdims=True); wt = (nb[body][nn[1]] * iw[..., None]).sum(1); v_ = np.zeros(W); v_[:M] = ss(ST + 3, ST + 3 + 6, np.arange(M)); v_[M:M + 3] = 1; v_[M + 3:] = v_[:M][::-1]; wt = wt.reshape(H_, W, 19); wt = wt * v_[None, :, None]; wt[..., 1] += 1 - wt.sum(2); wt = g1(g1(wt, 1.5, axis=0, mode='nearest'), 1.0, axis=1, mode='nearest').reshape(-1, 19)
        b4 = np.argsort(-wt, axis=1)[:, :4]; w4 = np.take_along_axis(wt, b4, 1); w4 /= w4.sum(1, keepdims=True); w4 = np.round(w4 * 255).astype(int); w4[:, 0] += 255 - w4.sum(1); new['b'], new['w'] = b4, w4
        # the thread: what ran along the old edge runs along the new one
        kd = cKDTree(P[o]); near_ = lambda q_, c_: (lambda h: h[3] if h[0] is not None else 9.)(q_.find_nearest(Vector(c_))); TK = BVHTree.FromPolygons([tuple(v) for v in P], ot.tolist()); oth = t[old_all[t[:, 0]] & (tg != k)]; TO = BVHTree.FromPolygons([tuple(v) for v in X0], oth.tolist()) if len(oth) else None; TB = BVHTree.FromPolygons([tuple(v) for v in P], t[tg == 0].tolist()); rest = cKDTree(X0[old_all & (g != k)]) if (old_all & (g != k)).any() else None; tr = np.flatnonzero((g == N.index('trim')) & np.isin(a['m'], [i for i, m in enumerate(J['mats']) if m['name'] in ('thread', 'cream', 'stitch') and (not own_ or not own or i == int(old['m'][0] & 15) + 1)])); bits = [np.flatnonzero(wd == z) for z in np.unique(wd[tr])]; bits = [z for z in bits if len(z) < 40 and (lambda c_: near_(TK, c_) < .016 and near_(TK, c_) < near_(TB, c_) and (TO is None or near_(TK, c_) < near_(TO, c_)))(P[z].mean(0)) and np.hypot(P[z, 0].mean(), P[z, 2].mean() - ZC) > np.interp(side(P[z].mean(0)[None])[0] % (2 * np.pi), A, R0) + .05]
        if bits:
            ins = .030; v = np.linalg.norm(C[:, -1] - C[:, ST + 3], axis=1)
            def rail(ins):
                f_ = 1 - ins / long; row = np.array([[np.interp(f_[i], u, C[i, ST + 3:, c]) for c in range(3)] for i in range(COL)]); nr = np.array([[np.interp(f_[i], u, nrm[i, ST + 3:, c]) for c in range(3)] for i in range(COL)]); sp = np.linalg.norm(np.diff(row, axis=0), axis=1).cumsum(); a0 = np.interp(ins, np.r_[0, sp], np.arange(COL)); a1 = COL - 1 - a0
                fr = lambda x, Y: np.stack([np.interp(x, np.arange(COL), Y[:, c]) for c in range(3)], -1); up = lambda x, Y: np.stack([np.interp(np.linspace(.12, np.interp(x, np.arange(COL), f_), 9), u, np.stack([np.interp(x, np.arange(COL), Y[:, ST + 3 + q_, c]) for q_ in range(len(u))])) for c in range(3)], -1)
                xs = np.linspace(a0, a1, 200); Q = np.r_[up(a0, C), fr(xs, row)[1:-1], up(a1, C)[::-1]]; Z = np.r_[up(a0, nrm), fr(xs, nr)[1:-1], up(a1, nrm)[::-1]]; return Q + unit(Z) * (th * .5 + .002), unit(Z)
            rows = 1 if own_ else min(2, max(1, round(len(bits) * .052 / 2.6))); rails = [rail(ins + .034 * i) for i in range(rows)]; ln = [np.linalg.norm(np.diff(q_[0], axis=0), axis=1).sum() for q_ in rails]; most = int(sum(ln) / .050) if name != 'polo1' else 0; spare = bits[most:]; bits = bits[:most]; cnt = [round(len(bits) * l / sum(ln)) for l in ln]; cnt[-1] = len(bits) - sum(cnt[:-1]); [a['p'].__setitem__(z, np.round(np.array([0, 2.0, 0]) / K)) for z in spare]; z_ = iter(bits); NK = cKDTree(V_)
            for (Q, Z), c_ in zip(rails, cnt):
                d_ = np.r_[0, np.linalg.norm(np.diff(Q, axis=0), axis=1).cumsum()]; tg_ = np.gradient(Q, axis=0)
                for x in (np.arange(c_) + .5) / c_ * d_[-1]:
                    b = next(z_); p = P[b]; c0 = p.mean(0); w_ = np.linalg.svd(p - c0)[2]; n0 = unit(old['n'][kd.query(c0)[1]] * 1.); 
                    if n0 @ (c0 - np.array([0, 2.0, 0])) < 0: n0 = -n0
                    t0_ = unit(w_[0] - n0 * (w_[0] @ n0)); A0 = np.array([t0_, n0, np.cross(t0_, n0)]); c1, t1, n1 = (np.array([np.interp(x, d_, Y[:, q_]) for q_ in range(3)]) for Y in (Q, tg_, Z)); n1 = unit(n1); t1 = unit(t1 - n1 * (t1 @ n1)); A1 = np.array([t1, n1, np.cross(t1, n1)])
                    lift = np.clip((kd.data[kd.query(c0)[1]] - c0) @ -n0, .0, .004); a['p'][b] = np.round((((p - c0) @ A0.T) @ A1 + c1 + n1 * lift) / K); a['n'][b] = np.clip(np.round((a['n'][b] @ A0.T) @ A1), -127, 127); h = NK.query(c1)[1]; a['b'][b], a['w'][b] = new['b'][h], new['w'][h]
        fresh.append((k, o, new, lists, I, flip, tri)); print(n, name, 'corners', len(o), '->', len(new), 'stitches', len(bits), 'uv x', sc.round(2), 'fold', Y1.min().round(2), Y1.max().round(2), 'leaf reaches', C[0, -1].round(2), C[COL // 2, -1].round(2), C[COL // 4, -1].round(2))
    # into the old places, the rest at the end
    for k, o, new, lists, I, flip, _ in fresh:
        idx = np.r_[o[:len(new)], len(a) + np.arange(max(0, len(new) - len(o)))]; assert len(new) >= len(o), 'too few'
        a = np.r_[a, new[len(o):]]; a[idx[:len(o)]] = new[:len(o)]; g = np.r_[g, np.full(len(new) - len(o), k)]
        for q in L:
            ri, ci = lists[q]; I_ = I[np.ix_(ri, ci)]; s = np.stack([I_[:-1, :-1], I_[1:, :-1], I_[1:, 1:], I_[:-1, 1:]], -1).reshape(-1, 4); tr = np.r_[s[:, [0, 1, 2]], s[:, [0, 2, 3]]]; tr = tr[:, ::-1] if flip else tr; w = np.flatnonzero(g[L[q][:, 0]] == k); assert (np.diff(w) == 1).all(); fk = {'i': 'fur', 'i1': 'fur1', 'i2': 'fur2'}.get(q)
            if fk and w[0] * 3 < J[fk]: J[fk] = int(J[fk] + 3 * (len(tr) - len(w)))   # counted in corners
            L[q] = np.r_[L[q][:w[0]], idx[tr], L[q][w[-1] + 1:]]
    # threads that belonged to the old collars and hold nothing now
    P = a['p'] * K; th_m = [i for i, m in enumerate(J['mats']) if m['name'] in ('thread', 'cream', 'stitch')]; tb = L['i']; TT = BVHTree.FromPolygons([tuple(v) for v in P], tb[(g[tb[:, 0]] != N.index('trim')) & ~np.isin(g[tb[:, 0]], [N.index(q) for q in ('neck', 'head', 'face', 'mouth') if q in N])].tolist()); cut_ = 0
    for z in np.unique(wd[np.flatnonzero((g[:len(wd)] == N.index('trim')) & np.isin(a['m'][:len(wd)], th_m) & (P[:len(wd), 1] > 2.0))]):
        b_ = np.flatnonzero(wd == z)
        if len(b_) > 60: continue
        c_ = P[b_].mean(0); h = TT.find_nearest(Vector(c_)); 
        if h[0] is None or h[3] > .013: a['p'][b_] = np.round(np.array([0, 2.0, 0]) / K); cut_ += 1
    print('loose threads', cut_)
    # buttons down the front, at one distance
    if n in ('bang', 'nugu'):
        P = a['p'] * K; mt = [m['name'] for m in J['mats']].index('metal'); wd2 = np.r_[wd, np.full(len(a) - len(wd), -1)]; bt = [np.flatnonzero(wd2 == z) for z in np.unique(wd2[:len(wd)][(a['m'][:len(wd)] == mt)])]; bt = sorted([b for b in bt if 100 < len(b) < 200 and .2 < P[b, 0].mean() < .38], key=lambda b: -P[b, 1].mean()); xs = np.array([P[b].mean(0) for b in bt]); print('buttons', xs[:, 1].round(2)); ln = np.polyfit(xs[:, 1], xs[:, 0], 1)
        t = L['i']; tg = g[t[:, 0]]; T = BVHTree.FromPolygons([tuple(v) for v in P], t[tg == 0].tolist()); small = np.flatnonzero((g == N.index('trim'))); cast = lambda x, y: T.ray_cast(Vector((x, y, 2.)), Vector((0, 0, -1.)))
        cen = {z: P[wd2 == z].mean(0) for z in np.unique(wd2[small])}; Y = np.linspace(2.06, 1.00, len(bt))
        for b, y in zip(bt, Y):
            c0 = P[b].mean(0); y = float(y); x = float(np.polyval(ln, y)) - .022; h0, h1 = cast(*c0[:2]), cast(x, y); mv = np.array(h1[0]) - np.array(h0[0]); mv[:2] = x - c0[0], y - c0[1]; go = [z for z, c in cen.items() if np.linalg.norm(c - c0) < .055]
            from mathutils import Quaternion; n0, n1 = (np.mean([np.array(cast(px + dx, py + dy)[1]) for dx in (-.03, 0, .03) for dy in (-.03, 0, .03)], 0) for px, py in ((c0[0], c0[1]), (x, y))); qn = np.array(Vector(n0).rotation_difference(Vector(n1)).to_matrix()); base = np.array(h0[0]); near = body_w = np.argmin(np.linalg.norm(P[:len(g)] - np.array(h1[0]), axis=1) + (g != 0) * 9)
            for z in go: m = np.flatnonzero(wd2 == z); a['p'][m] = np.round(((P[m] - base) @ qn.T + base + mv) / K); a['n'][m] = np.clip(np.round(a['n'][m] @ qn.T), -127, 127); a['b'][m], a['w'][m] = a['b'][near], a['w'][near]
        print('now', Y.round(2))
    sc_ = [i for i, m in enumerate(J['mats']) if m['name'] == 'scrap']
    if n == 'dani' and sc_:   # the patch and its red stitches move with the cloth under them, or it drowns in the coat when the arm goes up
        P = a['p'] * K; pt = np.flatnonzero((a['m'] & 15) == sc_[0]); lo_, hi_ = P[pt].min(0) - .03, P[pt].max(0) + .03; pt = np.flatnonzero(((a['m'] & 15) == sc_[0]) | ((g == N.index('trim')) & (P > lo_).all(1) & (P < hi_).all(1))); ct = np.flatnonzero((g == 0) & ((a['m'] & 15) == [m['name'] for m in J['mats']].index('melton')) & (P[:, 2] > .1)); t = L['i']; t = t[np.isin(t[:, 0], ct)]; TB = BVHTree.FromPolygons([tuple(v) for v in P], t.tolist())
        for x in pt:
            h = TB.find_nearest(Vector(P[x])); q = t[h[2]]; w_ = 1 / (np.linalg.norm(P[q] - np.array(h[0]), axis=1) + .004); w_ /= w_.sum(); W = np.zeros(19)
            for c_, v_ in zip(w_, q): np.add.at(W, a['b'][v_].astype(int), a['w'][v_] * c_)
            j = np.argsort(-W)[:4]; wi = np.round(W[j] / W[j].sum() * 255).astype(int); wi[0] += 255 - wi.sum(); a['b'][x], a['w'][x] = j, wi; a['p'][x] = np.round((P[x] + unit(np.array(h[1])) * np.sign(h[1][2]) * .008) / K)
        print('  patch', len(pt))
    # light: what the new collar hides and what the old one no longer hides
    P = a['p'] * K; T1 = BVHTree.FromPolygons([tuple(v) for v in P], L['i1'].tolist()); a0 = np.frombuffer(un(J['v']), F); i0 = np.frombuffer(un(J['i1']), ity).reshape(-1, 3).astype(int); T0 = BVHTree.FromPolygons([tuple(v) for v in X0], i0.tolist()); rg = np.random.default_rng(3); z = 1 - 2 * (np.arange(120) + .5) / 120; ph = np.arange(120) * 2.39996; S = np.stack([np.sqrt(1 - z * z) * np.cos(ph), z, np.sqrt(1 - z * z) * np.sin(ph)], 1)
    def sky(T, p, m):
        d = S[(S @ m) > .08]; c = d @ m; o_ = Vector(p + m * .012); return sum(cc for dd, cc in zip(d, c) if T.ray_cast(o_, Vector(dd), 1.0)[0] is None) / c.sum()
    fresh_v = np.isin(g, [f_[0] for f_ in fresh]); nm = unit(a['n'] / 127.); nm0 = unit(a0['n'] / 127.); ob = np.flatnonzero(old_all)[::3]; s_old = np.array([sky(T0, X0[v], nm0[v]) for v in ob]); w = s_old > .15; kf = np.median(a0['ao'][ob][w] / s_old[w]); print('light', kf.round(0), 'spread', np.percentile(a0['ao'][ob][w] / s_old[w], (10, 90)).round(0))
    v = np.flatnonzero(fresh_v)
    a['ao'][v] = np.clip(np.array([sky(T1, P[x], nm[x]) for x in v]) * kf, 6, 235); at_ = len(X0)
    for k, o, new, *_ in fresh:   # even it out over the leaf
        idx = np.r_[o, at_ + np.arange(len(new) - len(o))]; at_ += len(new) - len(o); W_ = _[1].shape[1]; q_ = a['ao'][idx].reshape(-1, W_).astype(float); a['ao'][idx] = np.round(g1(g1(q_, 1.2, axis=0, mode='nearest'), .8, axis=1, mode='nearest')).ravel()
    # what was in the shade of the old collar and is not any more, and the other way round
    C0 = BVHTree.FromPolygons([tuple(v) for v in X0], i0[old_all[i0[:, 0]]].tolist()); C1 = BVHTree.FromPolygons([tuple(v) for v in P], L['i1'][fresh_v[L['i1'][:, 0]]].tolist()); ko = cKDTree(np.r_[X0[old_all], P[fresh_v]]); w = np.flatnonzero(~fresh_v & ~np.isin(g, [N.index(q) for q in ('head', 'face', 'mouth', 'hand', 'trim') if q in N]) & (ko.query(P)[0] < .22))
    s1 = np.array([sky(C1, P[x], nm[x]) for x in w]); s0 = np.array([sky(C0, P[x], nm[x]) for x in w]); was = a['ao'][w].astype(float); now_ = was * np.clip((s1 + .04) / (s0 + .04), .2, 6); a['ao'][w] = np.where(s1 > s0, np.clip(now_, was, np.maximum(was, kf * .95)), now_); print('relit', len(w))
    assert len(a) < 65536 or ity == '<u4'; J['v'] = tight(a.tobytes(), 'v', 32); J['verts'] = len(a); J['tris'] = len(L['i']); [J.__setitem__(q, tight(L[q].astype(ity).tobytes(), 'i', 2 if ity == '<u2' else 4)) for q in L]; J['leaf'] = 1; J.pop('coat', 0); json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print(n, len(X0), '->', len(a), 'corners')
for n in WHO or CUT: run(n)
