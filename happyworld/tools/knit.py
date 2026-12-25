"""What is knitted in ribs: the collar and the cuffs of a jumper, the neck of a vest, the cuffs of a cardigan, with the sleeve gathered above them; the
cables of an old man's cardigan come out, because they are knitted into the cloth now. Lucy's waistcoat gets armholes cut in one sweep of the scissors.
And which wool and which dye everything is made of (tools/weave.py).
usage: python tools/knit.py game/3d [who ...]     once, after tuck.py, before seam.py"""
import sys, json
D, WHO = sys.argv[1], sys.argv[2:] or ['band', 'chuk', 'dani', 'oks', 'yeong', 'nugu', 'nubi']; sys.argv = [sys.argv[0], D, 'none']
from live import *
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d as gf
import sew
from turned import Bench, q32
from pack import un, tight
from scipy.ndimage import median_filter
WRIST, ARM = V(1.24, 1.20, .26), norm(V(.24, -.54, .20))
def ribbing(B, M, lift, deep, along):
    """B: rows of points round the neck or the wrist, from the edge outwards; M: which way is up; lift, deep: how high every row lies and how deep its ribs are; along: where a row lies in the cloth."""
    R_, C_ = B.shape[:2]; w = np.cos(np.arange(C_) * np.pi / 2)[None]; g = np.random.default_rng(4).normal(0, 1, C_ // 4); w = w * (1 + .16 * np.repeat(g, 4))[None]; q = B + M * (np.asarray(lift)[:, None] + np.asarray(deep)[:, None] * w)[..., None]; j = np.arange(C_); jn = (j + 1) % C_; r = np.arange(R_ - 1)[:, None] * C_; i = np.concatenate([np.stack([r + j, r + C_ + j, r + jn], -1).reshape(-1, 3), np.stack([r + jn, r + C_ + j, r + C_ + jn], -1).reshape(-1, 3)]); n = sew.normals(q.reshape(-1, 3), i); s_ = np.sign((n * M.reshape(-1, 3))[C_ * 3:-C_ * 2].sum())
    n = (n * s_).reshape(R_, C_, 3); L = np.linalg.norm(np.roll(B, -1, 1) - B, axis=2).mean(0); u = np.r_[0, np.cumsum(L)]; pad = lambda x: np.concatenate([x, x[:, :1]], 1); q, n = pad(q), pad(n); W = C_ + 1; j = np.arange(C_); r = np.arange(R_ - 1)[:, None] * W; i = np.concatenate([np.stack([r + j, r + W + j, r + j + 1], -1).reshape(-1, 3), np.stack([r + j + 1, r + W + j, r + W + j + 1], -1).reshape(-1, 3)]); i = i if s_ > 0 else i[:, ::-1]
    c = np.clip(.80 + .20 * pad(np.broadcast_to(w, (R_, C_))) * (np.asarray(deep)[:, None] > 0), .5, 1.1); return dict(p=q.reshape(-1, 3), n=n.reshape(-1, 3), i=i, r=np.stack([np.broadcast_to(u - u[-1] / 2, (R_, W)), np.broadcast_to(-np.asarray(along)[:, None], (R_, W)), np.zeros((R_, W))], -1).reshape(-1, 3)), c.reshape(-1)
def collar(s, on, old, mat, ribs=66, wide=.150, stand=.045, thick=1., deep=1., foot=0., least=0.):
    """A flat band that lies round the neck and stands up against it a little."""
    s.gone |= old; T = s.tree(on); C_ = ribs * 4; th = np.arange(C_) / C_ * 2 * np.pi; o = V(0, 2.20, .04); el = np.radians(np.linspace(50, -14, 75)); step = np.linspace(0, wide + .02, 24); Rr, Yy = np.zeros((24, C_)), np.zeros((24, C_))
    for k, t in enumerate(th):
        pts = []
        for e in el:
            d = V(np.sin(t) * np.cos(e), np.sin(e), np.cos(t) * np.cos(e)); p, last = o.copy(), None
            for _ in range(6):   # the outermost layer of whatever is there
                h = T.ray_cast(mathutils.Vector(p), mathutils.Vector(d), 1.2)
                if h[0] is None: break
                last = V(*h[0]); p = last + d * 1e-3
            if last is not None and np.hypot(last[0], last[2] - .04) < .74: pts.append((np.hypot(last[0], last[2] - .04), last[1]))
        if len(pts) < 4: Rr[:, k] = np.nan; continue
        q = np.array(pts); top = int(np.argmax(q[:, 1] - .35 * q[:, 0])); q = q[top:]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; Rr[:, k], Yy[:, k] = np.interp(step, l, q[:, 0]), np.interp(step, l, q[:, 1])
    there = np.flatnonzero(~np.isnan(Rr[0]));
    for x in (Rr, Yy): x[:] = np.stack([np.interp(np.arange(C_), np.r_[there - C_, there, there + C_], np.tile(q, 3)) for q in x[:, there]])   # behind, where the back of the shirt was cut away, it goes on as it was
    if least: Rr = np.maximum(Rr, least + np.linspace(0, wide + .02, 24)[:, None] * .45)
    for _ in range(2): Rr, Yy = (gf(gf(x, 3, axis=1, mode='wrap'), 1.0, axis=0, mode='nearest') for x in (Rr, Yy))
    r0, y0 = Rr[0], Yy[0]; at = lambda x: (np.where(x < 0, r0 + x * .42, np.stack([np.interp(max(x, 0), step, Rr[:, k]) for k in range(C_)])), np.where(x < 0, y0 - x * .92, np.stack([np.interp(max(x, 0), step, Yy[:, k]) for k in range(C_)])))
    rows = [(-stand + .060, -.016, 0), (-stand + .014, -.013, .001), (-stand, -.003, .002), (-stand + .003, .010, .004), (-stand + .022, .0165, .0062), (-stand + .050, .0180, .0070), (.030, .0185, .0072), (.060, .0185, .0072), (.090, .0180, .0070), (wide - .030, .0170, .0062), (wide - .010, .0130, .0046), (wide, .0050, .0024), (wide + .006, -.010, 0)]
    rows = [(x, h * thick + (foot if x > 0 else 0), a * deep) for x, h, a in rows] if wide > .11 else [(x, h * thick + (foot if x > 0 else 0), a * deep) for x, h, a in [(-stand + .050, -.016, 0), (-stand + .012, -.013, .001), (-stand, -.003, .002), (-stand + .003, .010, .004), (-stand + .014, .0165, .0062), (.016, .0180, .0070), (wide - .040, .0180, .0070), (wide - .022, .0165, .0062), (wide - .008, .0120, .0044), (wide, .0040, .0020), (wide + .005, -.010, 0)]]
    base = np.stack([np.stack([np.sin(th) * r, y, .04 + np.cos(th) * r], 1) for r, y in (at(x) for x, _, _ in rows)]); fine = [at(x) for x in np.linspace(-stand, wide + .006, 40)]; xs = np.linspace(-stand, wide + .006, 40); nr, ny = np.gradient(np.stack([f[1] for f in fine]), axis=0) * -1, np.gradient(np.stack([f[0] for f in fine]), axis=0); ln = np.hypot(nr, ny); nr, ny = gf(nr / ln, 2.5, axis=0, mode='nearest'), gf(ny / ln, 2.5, axis=0, mode='nearest'); M = []
    for x, _, _ in rows: f = np.interp(x, xs, np.arange(40)); a_, b_ = int(f), min(int(f) + 1, 39); w = f - a_; r_, y_ = nr[a_] * (1 - w) + nr[b_] * w, ny[a_] * (1 - w) + ny[b_] * w; M.append(norm(np.stack([np.sin(th) * r_, y_, np.cos(th) * r_], 1)))
    M = np.stack(M); M = M if (M[5] * np.stack([np.sin(th), th * 0 + .4, np.cos(th)], 1)).sum() > 0 else -M; m, c = ribbing(base, M, [q[1] for q in rows], [q[2] for q in rows], [q[0] for q in rows]); s.put(m, mat, on, c[:, None], 'collar', r=m['r']); print(s.n, 'collar r', base[2][:, 0].max().round(3), 'top', base[2][:, 1].min().round(3), base[2][:, 1].max().round(3), 'foot', base[-2][:, 1].min().round(3), 'points', len(m['p']))
def cuffs(s, on, old, mat, ribs=34, long_=.225, r=.186):
    """The sleeve is drawn together at the wrist and hangs over the ribs a little."""
    s.gone |= old; P0 = s.P.copy(); f = s.ix[on[s.ix].all(1)]; _, w = np.unique(s.a['p'], axis=0, return_inverse=True); w = w.ravel()
    def geo(P): N = np.zeros((w.max() + 1, 3)); c = np.cross(P[f[:, 1]] - P[f[:, 0]], P[f[:, 2]] - P[f[:, 0]]); [np.add.at(N, w[f[:, j]], c) for j in range(3)]; return norm(N[w])
    g0 = geo(P0)
    for sd in (-1, 1):
        fl = V(sd, 1, 1); o, d = WRIST * fl, ARM * fl; e1 = norm(np.cross(d, V(0, 0, 1))); e2 = np.cross(d, e1); rel = s.P - o; v = np.flatnonzero(on & (s.P[:, 0] * sd > .75) & (np.linalg.norm(rel - (rel @ d)[:, None] * d, axis=1) < .42) & (rel @ d > -.60)); q = s.P[v] - o; t = q @ d; x, y = q @ e1, q @ e2; ring_ = (t > -long_ - .10) & (t < -long_ + .02); c0 = V((x[ring_].min() + x[ring_].max()) / 2, (y[ring_].min() + y[ring_].max()) / 2) * .8; mid = lambda t: c0[None] * ss(-.02, -long_ - .02, np.asarray(t))[..., None]
        cx = mid(t); rx = np.hypot(x - cx[:, 0], y - cx[:, 1]); an = np.arctan2(y - cx[:, 1], x - cx[:, 0]); tuck = ss(-long_ - .045, -long_ + .025, t); puff = np.exp(-((t + long_ + .085) / .060) ** 2); fold = .5 + .5 * np.sin(an * 7 + 1.3 * np.sin(an * 3 + sd)); rn = rx * (1 - tuck) + np.minimum(rx, r - .020) * tuck; rn = rn * (1 + puff * (.05 + .05 * fold)); tn = np.minimum(t + puff * (.034 + .014 * fold), 9) * (1 - tuck) + np.minimum(t, -.030) * tuck; s.P[v] = o + d * tn[:, None] + e1 * (cx[:, 0] + rn * np.cos(an))[:, None] + e2 * (cx[:, 1] + rn * np.sin(an))[:, None]; s.a['ao'][v] = np.round(s.a['ao'][v] * (1 - .35 * np.exp(-((t + long_ + .01) / .035) ** 2)))
        C_ = ribs * 4; th = np.arange(C_) / C_ * 2 * np.pi; rows = [(-.075, -.030, 0), (-.012, -.026, .001), (.002, -.014, .002), (.004, .000, .004), (-.010, .008, .0062), (-.045, .009, .0072), (-.085, .006, .0074), (-.125, .004, .0074), (-.165, .005, .0072), (-long_ + .022, .009, .0062), (-long_ + .004, .009, .0040), (-long_ - .006, -.002, .001), (-long_ - .010, -.022, 0)]; wob = 1 + .018 * np.sin(th * 2 + sd) + .010 * np.sin(th * 5 + 2); cen = mid(np.array([q_[0] for q_ in rows])); rad = np.stack([np.cos(th), np.sin(th)], 1); B = np.stack([o + d * a_ + e1 * (c_[0] + (r * wob) * rad[:, 0])[:, None] + e2 * (c_[1] + (r * wob) * rad[:, 1])[:, None] for (a_, _, _), c_ in zip(rows, cen)]); M = np.broadcast_to(e1 * rad[:, :1] + e2 * rad[:, 1:], B.shape); m, c = ribbing(B, M, [q_[1] for q_ in rows], [q_[2] for q_ in rows], [-q_[0] for q_ in rows]); far = on & (P0[:, 0] * sd > .75) & ((P0 - o) @ d > -.12); s.put(m, mat, far, c[:, None], 'cuff', r=m['r'])
    g1 = geo(s.P); n0 = s.a['n'] / 127.; sg = np.sign((g0 * n0)[on].sum()); mv = on & (np.linalg.norm(s.P - P0, axis=1) > 1e-4); n1 = norm(n0 + sg * (g1 - g0) * 1.0); s.a['n'][mv] = np.round(n1[mv] * 127); s.a['p'][mv] = q32(s.P[mv]); print(s.n, 'cuffs, sleeve points moved', int(mv.sum()))
def scoop(P, y1=2.04, y0=1.705, zm=.335):
    """An armhole is round at the bottom, like a spoon."""
    lo = P[:, 1] < y1; r = int(np.flatnonzero(lo & ~np.roll(lo, 1))[0]); Q = np.roll(P, -r, 0).copy(); n = int(lo.sum()); q = Q[:n]; t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q[:, 1:], axis=0), axis=1))]; t /= t[-1]; sd = np.sign(q[0, 2]); an = np.linspace(0, np.pi, 400); c = np.stack([sd * zm * np.cos(an), y1 - (y1 - y0) * np.sin(an) ** .92], 1); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; l /= l[-1]; z, y = np.interp(t, l, c[:, 0]), np.interp(t, l, c[:, 1]); new = np.stack([np.sign(q[:, 0].mean()) * (.669 * np.sqrt(np.clip(1 - (z / .505) ** 2, 0, 1)) + .004), y, z], 1); k = ss(0, .10, t)[:, None] * ss(1, .90, t)[:, None]; Q[:n] = q * (1 - k) + new * k; return np.roll(Q, r, 0)
def sweep(s, name, pick, along, sg=.095, rings=16, shape=None):
    """Cuts an opening again in one round line, without corners and without making it smaller; the cloth beside it, its piping and its stitches come along."""
    on = s.of(name, 1500); g = np.flatnonzero(on); u, w = np.unique(s.a['p'][g], axis=0, return_inverse=True); w = w.ravel(); full = np.full(len(s.a), -1); full[g] = w; f = full[s.ix[on[s.ix].all(1)]]; f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]; p = u / 32767. * 4; D_ = np.zeros_like(p); fix = np.zeros(len(p), bool); far = 0; moved = []
    for L in sew.loops(f, 12):
        fix[L] = True; P = p[L]
        if not pick(P): continue
        a = sew.even(shape(P) if shape else P, sg if not shape else .035); Q = a + ((P - a).mean(0) if not shape else 0); b = sew.even(Q, sg if not shape else .035); Q = Q + (a - b) * .95; D_[L] = Q - P; far = max(far, np.linalg.norm(Q - P, axis=1).max()); moved.append((P, Q - P))
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); F_ = D_.copy()
    for _ in range(rings): q = np.zeros_like(p); n = np.zeros(len(p)); np.add.at(q, e[:, 0], F_[e[:, 1]]); np.add.at(n, e[:, 0], 1); F_ = np.where(fix[:, None], D_, q / np.maximum(n, 1)[:, None] * .93)
    def geo(p): N = np.zeros_like(p); c = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]); [np.add.at(N, f[:, j], c) for j in range(3)]; return norm(N)
    g0, g1 = geo(p), geo(p + F_); n0 = s.a['n'][g] / 127.; sg_ = np.sign((g0[w] * n0).sum()); s.a['n'][g] = np.round(norm(n0 + sg_ * (g1 - g0)[w]) * 127)
    s.P[g] += F_[w]; mv = on.copy(); P = np.concatenate([m[0] for m in moved]); D = np.concatenate([m[1] for m in moved]); T = cKDTree(P); names = [m['name'] for m in s.J['mats']]; like = ~s.hd & ~on & np.isin(s.a['m'], [i for i, n in enumerate(names) if n in along]); v = np.flatnonzero(like); c = np.stack([np.bincount(s.k[v], s.P[v][:, i], s.k.max() + 1) for i in range(3)], 1) / np.maximum(np.bincount(s.k[v], minlength=s.k.max() + 1), 1)[:, None]
    long_ = np.isin(s.k[v], [q for q in np.unique(s.k[v]) if (s.k[v] == q).sum() > 100]); at = np.where(long_[:, None], s.P[v], c[s.k[v]]); d, j = T.query(at, 5); near = d[:, 0] < .10; m = np.stack([D[j][:, :, i].mean(1) for i in range(3)], 1) * ss(.10, .055, d[:, :1]); s.P[v[near]] += m[near]; mv[v[near]] = True; s.a['p'][mv] = q32(s.P[mv]); print(s.n, name, 'cut again, at most', round(float(far), 3), 'things that came along', int(near.sum()))
def wool(s, name, **k): s.J['mats'][s.names.index(name)].update(k)
def ribs_of(s, name, tint, **k):
    own = s.J['mats'][s.names.index(name)]; return s.mat('ribs', own['base'], uv=1, **{**{k_: v_ for k_, v_ in own.items() if k_ not in ('name', 'base', 'uv', 'bands')}, 'tint': list(tint), 'cloth': 'knit_plain', 'scale': 1.5, 'bump': .85, 'con': 1.0, **k})
WINE = [.080, .0085, .0155]
PLAIN = dict(cloth='knit_plain', scale=1.0, bump=1.3, con=1.2)
def band_(s):
    main = s.of('sweater', 3000) & (s.k == s.k[np.argmax(np.where(s.of('sweater'), s.P[:, 0], -9))]) if False else widest(s, 'sweater'); wool(s, 'sweater', **PLAIN); m = ribs_of(s, 'sweater', [.40, .215, .035]); hi = s.of('sweater') & ~main & (lowest(s) > 2.30); cu = s.of('sweater') & ~main & (np.abs(s.P[:, 0]) > .9); collar(s, main, hi, m); cuffs(s, main, cu, m); hem = s.of('sweater') & ~main & ~s.gone; s.a['m'][hem] = m
def chuk(s):
    main = widest(s, 'cardi'); wool(s, 'cardi', cloth='knit_aran', scale=1.10, bump=.80, con=.95, tint=WINE); m = ribs_of(s, 'cardi', WINE); wool(s, 'plaid', cloth='jersey_melange', scale=1.3, bump=.006, con=.55, pic=3); own = s.of('cardi') & ~main; cu = own & (np.abs(s.P[:, 0]) > .9); size = lambda a: np.array([np.ptp(s.P[s.k == q][:, a]) for q in range(s.k.max() + 1)])[s.k]; ropes = own & (size(0) < .16) & (size(1) > .9); s.gone |= ropes; cuffs(s, main, cu, m, r=.190); rest = own & ~s.gone; s.a['m'][rest] = m; print('cables out', len(np.unique(s.k[ropes])))
def yarn(s, P, c, hw, ao, bone=1):
    """More threads for the wig maker's list, but these hang on the clothes. P: (n, m, 3), c: what colour they come out, hw: half how thick."""
    J = s.J; K = J['knots']; n = len(P); x = np.linspace(0, P.shape[1] - 1, K); i = np.minimum(x.astype(int), P.shape[1] - 2); f = (x - i)[None, :, None]; Q = P[:, i] * (1 - f) + P[:, i + 1] * f; A = np.asarray(ao)[:, i] * (1 - f[..., 0]) + np.asarray(ao)[:, i + 1] * f[..., 0]
    hs = np.concatenate([q32(Q), np.round(np.clip(A, 0, 1) * 32767)[..., None].astype('<i2')], 2).astype('<i2'); dye = (np.array(J['root']) + np.array(J['tip'])) / 2; hc = np.concatenate([np.sqrt(np.clip(np.asarray(c) / dye, 0, 1)) * 255, np.broadcast_to(np.asarray(hw, float) / .064 * 255, (n,))[:, None]], 1).round().clip(0, 255).astype('u1'); g = np.random.default_rng(3); hb = np.stack([np.full(n, bone), 32 + g.integers(0, 4, n)], 1).astype('u1')
    for k, v, st in (('hs', hs, 8), ('hc', hc, 4), ('hb', hb, 2)): J[k] = tight(un(J[k]) + np.ascontiguousarray(v).tobytes(), k, st)
    J['strands'] += n; print(s.n, 'threads sewn on', n)
def fringe(s, name, tint, per=8, long_=.20):
    """Both ends of the scarf: loops of the same wool pulled through the last row, drawn tight, cut with the kitchen scissors."""
    size = np.bincount(s.k); own = s.of(name); s.gone |= own & np.isin(s.k, [q for q in np.unique(s.k[own]) if np.ptp(s.P[s.k == q][:, 1]) < .09]); g = np.random.default_rng(11); T, C, W, A = [], [], [], []
    for q in [q for q in np.unique(s.k[own]) if .2 < np.ptp(s.P[s.k == q][:, 0]) < .55 and np.ptp(s.P[s.k == q][:, 1]) > .5]:
        p = s.P[s.k == q]; lo = p[p[:, 1] < p[:, 1].min() + .05]; x0, x1 = lo[:, 0].min() + .020, lo[:, 0].max() - .020
        for x in np.linspace(x0, x1, per):
            m = p[(np.abs(p[:, 0] - x) < .03) & (p[:, 1] < p[:, 1].min() + .09)]; y, zf, zb = m[:, 1].min(), m[:, 2].max(), m[:, 2].min(); zc = (zf + zb) / 2; tw = g.uniform(.86, 1.12)
            for j in range(7):
                a = j / 7 * 2 * np.pi + g.uniform(-.3, .3); front = np.sin(a) > -.2; r = V(np.cos(a), 0, np.sin(a)); L = long_ * tw * g.uniform(.84, 1.10); out = r * g.uniform(.4, 1.) * .034 + V(g.normal(0, .008), 0, .012); u = np.linspace(0, 1, 14)[:, None]; z0 = zf + .010 if front else zb - .010
                up = V(x + r[0] * .007, y + .030, z0); tie = V(x, y - .022, zc + .012) + r * .0085; q0 = np.stack([up, up + V(0, -.016, .003 if front else -.003), V(x + r[0] * .010, y - .004, (z0 + zc) / 2), tie]); w1 = V(np.sin(u[:, 0] * 5 + a) * .006, 0 * u[:, 0], np.cos(u[:, 0] * 6 + a) * .006).T; hang = tie + V(0, -1, 0) * L * u + out * np.sin(u * 1.5) * 1.0 + w1 * u; hang[:, 2] = np.maximum(hang[:, 2], zc + .004)
                T.append(np.concatenate([resample(q0[None], 10)[0][0], hang[1:]])); C.append((np.array(tint) + .020) * g.uniform(.85, 1.30)); W.append(.0108); A.append(np.r_[np.linspace(.85, .55, 10), np.linspace(.55, .95, 13)] * (1. if front else .6))
            th = np.linspace(0, 2 * np.pi * 1.9, 23); T.append(np.stack([x + np.cos(th) * .0175, y - .026 + np.linspace(.007, -.007, 23), zc + .012 + np.sin(th) * .0175], 1)); C.append((np.array(tint) + .020) * 1.15); W.append(.0100); A.append(np.full(23, .8))
    yarn(s, np.stack(T), np.stack(C), np.array(W), np.stack(A))
def dani(s): fringe(s, 'scarf', V(.235, .012, .015)); wool(s, 'scarf', cloth='knit_rib', scale=1.35, bump=.95, con=.9); wool(s, 'jumper', cloth='knit_plain', scale=.80, bump=1.6, con=1.2)
def button_band(s, low=.42, R_=435, K_=9):
    """The front edge of the cardigan was sewn on crooked: it turned over in three places and ended in a knot. Same strip, laid flat, down to the hem."""
    q = max(np.unique(s.k[s.of('ribs')]), key=lambda q: (s.k == q).sum()); v = np.flatnonzero(s.k == q); assert len(v) == R_ * K_; P = s.P[v].reshape(R_, K_, 3); c = P.mean(1); cut = int(np.argmax(np.linalg.norm(np.diff(c, axis=0), axis=1))) + 1; U = s.a['r'][v].reshape(R_, K_, 3).copy()
    good = slice(130, 150); wd = norm((P[:, 4] - P[:, 0])); half = np.median(np.linalg.norm(P[good, 4] - P[good, 0], axis=1)) / 2; N0 = norm(np.cross(wd, norm(np.gradient(c, axis=0)))); front = np.median(((P - c[:, None]) * N0[:, None]).sum(2)[good], 0); side = np.median(((P - c[:, None]) * wd[:, None]).sum(2)[good], 0); out = []; nn = []
    for a, b in ((0, cut), (cut, R_)):
        x = c[a:b].copy(); down = x[-1, 1] < x[0, 1]; x = x if down else x[::-1]; n = N0[a:b] if down else N0[a:b][::-1]; n = n * np.sign((n * (x * V(1, 0, 1))).sum(1))[:, None]; keep = x[:, 1] > .92; m = len(x); y0 = x[keep][-1]; dr = V(np.sign(y0[0]) * .02, -1, .0); tail = y0 + dr * np.linspace(0, y0[1] - low, 40)[1:, None]; tail[:, 2] -= .10 * ss(.75, low, tail[:, 1]); x = resample(np.concatenate([x[keep], tail])[None], m)[0][0]
        n = np.concatenate([n[keep], np.repeat(norm(y0 * V(.7, 0, 1))[None], m - keep.sum(), 0)]); n = median_filter(n, (61, 1), mode='nearest'); n = norm(gf(n, 9, axis=0, mode='nearest')); f = x[:, 2] > .30; rad = norm(x * V(1.0, 0, 1.25)); bl = gf(f.astype(float), 6, mode='nearest')[:, None]; n = norm(n * (1 - bl * .65) + rad * bl * .65); x = gf(x, 2.0, axis=0, mode='nearest'); t = norm(np.gradient(x, axis=0)); n = norm(n - t * (n * t).sum(1, keepdims=True)); w = np.cross(t, n); w = w * np.sign((w * (wd[a:b] if down else wd[a:b][::-1])).sum(1).mean())
        q3 = x[:, None] + w[:, None] * side[None, :, None] + n[:, None] * (front * (1 if front[1] * 1 > front[6] else -1))[None, :, None]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(x, axis=0), axis=1))]; back = lambda z: z if down else z[::-1]; out.append(back(q3)); nn.append(back(n)); h = back(l); U[a:b, :, 1] = np.round((h if down else l[-1] - h)[:, None] / 4 * 32767 + 0)
    Q = np.concatenate(out).reshape(-1, 3); N = np.concatenate(nn); f = s.ix[(s.k[s.ix] == q).all(1)] - v[0]; g = sew.normals(Q, f); g0 = s.a['n'][v] / 127.; f0 = sew.normals(s.P[v], f); sg = np.sign((g0 * f0).sum()); s.P[v] = Q; s.a['p'][v] = q32(Q); s.a['n'][v] = np.round(norm(g * sg + np.repeat(N, K_, 0) * .15) * 127); s.a['r'][v] = U.reshape(-1, 3); s.a['ao'][v] = np.maximum(s.a['ao'][v], 150); like = s.of('cardi', 1000); w = np.flatnonzero(like)[cKDTree(s.P[like]).query(Q)[1]]; s.a['b'][v], s.a['w'][v] = s.a['b'][w], s.a['w'][w]; print(s.n, 'button band laid again, moved at most', np.linalg.norm(np.concatenate(out) - P, axis=2).max().round(3))
def hankie(s, down=.045, r=.146):
    """The handkerchief in her left sleeve comes out from under the ribs now."""
    size = np.bincount(s.k); o, d = WRIST, ARM; q = [q for n in ('crepe', 'floss') for q in np.unique(s.k[s.of(n)]) if (lambda c: c[0] > 1.1 and c[1] < 1.4)(s.P[s.k == q].mean(0))]; v = np.flatnonzero(np.isin(s.k, q)); p = s.P[v] - o; t = p @ d; ax = p - t[:, None] * d; l = np.linalg.norm(ax, axis=1); t = t + down; k = ss(.0, .075, t); n = np.minimum(l, r) * (1 - k) + l * k; s.P[v] = o + d * t[:, None] + ax * (n / l)[:, None]; s.a['p'][v] = q32(s.P[v]); print(s.n, 'handkerchief', len(q), 'pieces')
def oks(s): main = s.of('cardi', 3000); button_band(s); hankie(s); cuffs(s, main, np.zeros(len(s.a), bool), s.names.index('ribs'), ribs=36, long_=.20, r=.178); [wool(s, q, cloth='knit_plain', scale=.80 if q == 'cardi' else 1.3, bump=1.5 if q == 'cardi' else .9, con=1.0) for q in ('cardi', 'ribs')]
def still(s, on, much):
    """What has no sleeves does not go up with the arm."""
    v = np.flatnonzero(on); b, w = s.a['b'][v].astype(int), s.a['w'][v] / 255.; arm = np.isin(b, (4, 5, 6, 7, 8, 9, 13, 14, 15, 16)); w2 = np.where(arm, w * (1 - much), w); left = 1 - w2.sum(1); one = np.argmax((b == 1) & ~arm, 1); has = ((b == 1) & ~arm).any(1); spare = np.argmin(w2, 1); one = np.where(has, one, spare); r = np.arange(len(v)); w2[r[~has], one[~has]] = 0; left = 1 - w2.sum(1); b[r, one] = 1; w2[r, one] += left; wi = np.floor(w2 * 255).astype(int); wi[r, w2.argmax(1)] += 255 - wi.sum(1); s.a['b'][v], s.a['w'][v] = b, wi; print(s.n, 'holds still', len(v))
def yeong(s): f = s.of('floral', 1500); sweep(s, 'floral', lambda P: abs(P[:, 0].mean()) > .3, ('piping', 'thread'), rings=30, shape=scoop); near = cKDTree(s.P[f]).query(s.P)[0] < .03; names = [m['name'] for m in s.J['mats']]; along = near & ~s.hd & np.isin(s.a['m'], [i for i, n in enumerate(names) if n == 'piping' or n == 'thread' and i < names.index('blouse')]); still(s, f | along, .60)
def thick_neck(s, r):
    """The neck was laced in to get it into the collar; now the collar is wide enough."""
    v = np.flatnonzero(~s.hd & (s.a['m'] == 0) & (np.hypot(s.P[:, 0], s.P[:, 2] - .03) < .6) & (s.P[:, 1] > 2.2) & (s.P[:, 1] < 2.6)); x, y, z = s.P[v].T; q = np.hypot(x, z - .03); an = np.arctan2(x, z - .03); f = 1 + .020 * np.sin(an * 3 + y * 30) + .014 * np.sin(an * 7 - y * 46); w = ss(2.355, 2.41, y) * ss(2.62, 2.54, y); n = np.maximum(q, r * f * w); s.P[v, 0], s.P[v, 2] = x / q * n, .03 + (z - .03) / q * n; s.a['p'][v] = q32(s.P[v]); on = np.zeros(len(s.a), bool); on[v] = True
    m = norm(np.stack([np.sin(an), .5 * (y - 2.44) * -4 * 0, np.cos(an)], 1)); c = ((n - q) > .004)[:, None]; s.a['n'][v] = np.round(np.where(c, norm(m + .35 * (s.a['n'][v] / 127. - m)), s.a['n'][v] / 127.) * 127); print(s.n, 'neck let out to', r)
def nugu(s):
    thick_neck(s, .246)
    tee = widest(s, 'tee'); lo = lowest(s); old = s.of('tee') & ~tee & (lo > 2.2); m = s.mat('ribs', [.8] * 3, uv=1, **{**{k: v for k, v in s.J['mats'][s.names.index('tee')].items() if k not in ('name', 'base', 'uv')}, 'cloth': 'knit_plain', 'scale': 3.2, 'bump': .30, 'con': .8}); collar(s, tee, old, m, ribs=92, wide=.078, stand=.022, thick=.72, deep=.52, foot=.004, least=.262); wool(s, 'denim', tint=[.040, .083, .148]); wool(s, 'tee', con=.55)
def nubi(s): wool(s, 'denim', tint=[.041, .076, .138])
def widest(s, name): on = s.of(name, 1500); w = {q: np.ptp(s.P[s.k == q][:, 0]) for q in np.unique(s.k[on])}; return s.k == max(w, key=w.get)
def lowest(s): lo = np.full(s.k.max() + 1, 9.); np.minimum.at(lo, s.k, s.P[:, 1]); return lo[s.k]
if __name__ == '__main__':
    for n in WHO:
        s = Bench(n, late=True); assert not s.J.get('knit'), 'knitted already'; assert not s.J.get('sewn'), 'too late, it is sewn'; dict(band=band_, chuk=chuk, dani=dani, oks=oks, yeong=yeong, nugu=nugu, nubi=nubi)[n](s); s.J['knit'] = 1
        if s.parts or s.gone.any(): s.done()
        else: json.dump(s.J, open(s.f, 'w'))
