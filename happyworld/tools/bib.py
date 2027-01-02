"""python tools/bib.py nubi [folder] : the top edge of Amy's dungarees, all the way round, cut and hemmed anew.
It was a chain of straight pieces with a notch or a spike where the straps are, and its two rows of stitches wandered, over the edge in one place.
Here the edge is one even curve, much the same on the left as on the right; the cloth is cut finer along it and turned in round a soft fold; both rows of stitches run at their distance from it, a stitch and a gap all the way.
Once, after waist.py and before armhole.py."""
import json, os, sys, numpy as np
from scipy.ndimage import gaussian_filter1d, map_coordinates
from scipy.sparse import coo_matrix, diags, identity
from scipy.sparse.linalg import spsolve
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); _a = sys.argv; sys.argv = ['x', 'x', 'none']
from stud import Puppet, unit, tree, V, ss
from armhole import finer, level, rows
sys.argv = _a
WHO = {'nubi': dict(cloth='denim', above=1.45, rows=(.030, .056), step=.0465, deep=.030)}
Q, N, R0, PI2 = 32767 / 4, 1600, .60, 2 * np.pi
def loops(e):   # edges, one after the other
    nb = {}; [(nb.setdefault(a, []).append(b), nb.setdefault(b, []).append(a)) for a, b in e]; left = set(nb); out = []
    while left:
        i = next((x for x in left if len(nb[x]) == 1), None) or next(iter(left)); L = [i]; left.discard(i)
        while (j := next((x for x in nb[L[-1]] if x in left), None)) is not None: L.append(j); left.discard(j)
        out.append(np.array(L))
    return sorted(out, key=len, reverse=True)
def polar(p): return np.arctan2(p[..., 0], p[..., 2]), np.hypot(p[..., 0], p[..., 2])
def even(C, n):   # C: a closed line, turn and height; n places on it at even steps
    C = np.r_[C, C[:1] + [PI2 * R0, 0]]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; g = np.arange(n) / n * l[-1]; return np.stack([np.interp(g, l, C[:, j]) for j in (0, 1)], 1), l[-1]
def wrapped(C): return np.concatenate([C - [PI2 * R0, 0], C, C + [PI2 * R0, 0]])
def curve(C):   # an even curve through a ragged line and its own mirror image: a notch that only one side has counts for little
    own, L = even(C, N); twin = own[::-1] * [-1, 1]; twin = twin - [PI2 * R0 * np.round((twin[0, 0] - own[0, 0]) / (PI2 * R0)), 0]; h = L / N; lam = (.034 / h) ** 4; T = own.copy(); jump = np.zeros((N, 2)); jump[-1, 0] = PI2 * R0; back = np.zeros((N, 2)); back[0, 0] = -PI2 * R0
    i = np.arange(N); D2 = coo_matrix((np.r_[np.full(N, -2.), np.ones(2 * N)], (np.r_[i, i, i], np.r_[i, (i + 1) % N, (i - 1) % N])), (N, N)).tocsr(); K = [cKDTree(wrapped(even(c, 8000)[0])) for c in (own, twin)]
    for k in range(16):
        A = lam * (D2.T @ D2); b = -lam * (D2.T @ (jump + back))
        for t in K: y = t.data[t.query(T)[1]]; e = np.linalg.norm(y - T, axis=1); w = 1 / (1 + (e / (.02 if k < 4 else .004)) ** 2); A = A + diags(w); b = b + w[:, None] * y
        T = np.stack([spsolve(A.tocsc(), b[:, j]) for j in (0, 1)], 1); T = even(T, N)[0]
    off = [t.data[t.query(T)[1]] - T for t in K]; T = T + .35 * gaussian_filter1d((off[0] - off[1]) / 2, .25 / h, axis=0, mode='wrap'); return even(T, N)[0]   # a hand does not cut two sides quite alike
def pocket(s, K):   # the rows of stitches on the patch pocket, each in a line of its own
    D = s.D; P = D['p']; pk = [q for q in s.parts((K['cloth'],)) if 1.35 < P[q][:, 1].min() < 1.5 and P[q][:, 2].min() > .3 and np.ptp(P[q][:, 0]) > .3]
    if not pk: return 'no pocket'
    q = max(pk, key=len); t = s.T[np.isin(s.T, q).all(1)]; TP = tree(P, t); lo, hi = P[q].min(0), P[q].max(0); st = []
    for p in s.parts(('thread', 'floss')):
        c = P[p].mean(0)
        if (c < lo - .02).any() or (c > hi + .02).any(): continue
        h = TP.find_nearest(V(c))
        if h[3] < .03: st.append((p, c, np.linalg.svd(P[p] - c)[2][0]))
    say = []
    for way, other in ((0, 1), (1, 0)):   # rows that run across, rows that run up
        mine = [x for x in st if abs(x[2][way]) > .88 and np.ptp(P[x[0]], 0).max() < .05]; left = sorted(mine, key=lambda x: x[1][way]); chains = []
        while left:
            c = [left.pop(0)]
            while True:
                e = c[-1][1]; k = [x for x in left if .02 < x[1][way] - e[way] < .075 and abs(x[1][other] - e[other]) < .0135]
                if not k: break
                x = min(k, key=lambda x: np.linalg.norm(x[1] - e)); c.append(x); left = [y for y in left if y is not x]
            if len(c) >= 6: chains.append(c)
        for c in chains:
            x, y = np.array([v[1][way] for v in c]), np.array([v[1][other] for v in c]); k = np.ones(len(x), bool)
            for _ in range(5): f = np.polyfit(x[k], y[k], 2 if len(x) > 7 else 1); e = np.abs(np.polyval(f, x) - y); k = e < max(2.5 * np.median(e), .004)
            nx = np.linspace(x[0], x[-1], len(x)); ny = np.polyval(f, nx)
            for (p, c0, ax), a, b in zip(c, nx, ny):
                to = np.zeros(3); to[way], to[other] = a, b; h = TP.ray_cast(V([to[0], to[1], 2.]), V([0, 0, -1.])); h0 = TP.find_nearest(V(c0))
                if h[0] is None: continue
                n0, n1 = np.array(h0[1]), np.array(h[1]); n0, n1 = n0 * np.sign(n0[2]), n1 * np.sign(n1[2]); a0 = ax * np.sign(ax[way]); g = np.zeros(3); g[way], g[other] = 1, np.polyval(np.polyder(f), a); fr = lambda a_, n_: (lambda a2: np.stack([a2, np.cross(n_, a2), n_]))(unit(a_ - n_ * (a_ @ n_))); R = fr(a0, n0).T @ fr(g, n1); c1 = np.array(h[0]) + n1 * max((c0 - np.array(h0[0])) @ n0, .001); P[p] = c1 + (P[p] - c0) @ R; D['n'][p] = D['n'][p] @ R
            say.append(f'{len(x)} {"across" if way == 0 else "up"}, {np.abs(np.polyval(f, x) - y).max():.3f} off')
    return 'pocket: ' + '; '.join(say)
def sew(f, n):
    K = WHO[n]; s = Puppet(f); J, D = s.J, s.D
    if J.get('bib'): print(n, 'done before'); return
    P = D['p']; n0 = len(P); big = max(s.parts((K['cloth'],)), key=len); mine = np.zeros(n0, bool); mine[big] = True; own = mine[s.T].all(1); tri = s.T[own]; w = np.unique(np.round(P * Q).astype(int), axis=0, return_inverse=True)[1].ravel(); pos = np.zeros((w.max() + 1, 3)); pos[w] = P
    wrap = lambda e: np.unique(np.sort(w[e], 1), axis=0); el = wrap(rows(tri, w)[0]); el = el[(pos[el][:, :, 1] > K['above']).all(1)]; lip = np.unique(el); fold = tri[np.isin(w[tri], lip).any(1)]; ef = wrap(rows(fold, w)[0]); ef = ef[~np.isin(ef, lip).any(1)]; C = loops(ef)[0]; phi = np.full(w.max() + 1, -1.); phi[np.unique(ef)] = 0; phi[np.isin(np.arange(len(phi)), w[fold]) & (phi < 0)] = .5; phi[lip] = 1
    th, r = polar(pos[C]); th = np.unwrap(th); o = 1 if th[-1] > th[0] else -1; C, th, r = C[::o], th[::o], r[::o]; was = np.stack([th * R0, pos[C][:, 1]], 1); T = curve(was); k3 = cKDTree(wrapped(T))
    near = lambda p: k3.query(np.stack([polar(p)[0] * R0, p[:, 1]], 1))[1] % N
    turn = lambda a: (a + np.pi) % PI2 - np.pi
    # how far from the axis the edge is, and which way the cloth goes down from it
    i_ = near(pos[C]); rE = np.interp(np.arange(N), np.sort(i_), r[np.argsort(i_)], period=N); rE = gaussian_filter1d(rE, .035 / (4.3 / N), mode='wrap'); tg = (np.roll(T, -1, 0) - np.roll(T, 1, 0) + np.r_[[[PI2 * R0, 0]], np.zeros((N - 2, 2)), [[PI2 * R0, 0]]]) * np.c_[rE / R0, np.ones(N)]; tg = unit(tg); down = np.stack([tg[:, 1], -tg[:, 0]], 1); down *= np.sign(down[N // 2 if abs(turn(T[N // 2, 0] / R0)) < .5 else np.argmin(np.abs(turn(T[:, 0] / R0))), 1]) * -1
    def far(p, i=None):   # how far down the cloth from the edge
        i = near(p) if i is None else i; a, _ = polar(p); return turn(a - T[i, 0] / R0) * rE[i] * down[i, 0] + (p[:, 1] - T[i, 1]) * down[i, 1]
    # the cloth cut finer, and along the fold
    z = tri[(cKDTree(pos[C]).query(P[tri].reshape(-1, 3))[0].reshape(-1, 3).min(1) < .26)]; cut = (np.isin(s.T, z).all(1) & own); z = s.T[cut]; X = P[z]; B, S = np.repeat(np.eye(3)[None], len(z), 0), np.arange(len(z)); ck = cKDTree(np.concatenate([pos[C] * (1 - t) + np.roll(pos[C], -1, 0) * t for t in np.linspace(0, 1, 6)[:-1]])); B, S = finer(B, S, X, ck, .045, .026); B, S = finer(B, S, X, ck, .10, .050)
    gC = far(pos[C]); eS = np.interp(np.arange(N), np.sort(i_), gC[np.argsort(i_)], period=N); ph = phi[w][z]; ph_ = lambda: np.einsum('nij,nj->ni', B, ph[S]); at = lambda: np.einsum('nij,njk->nik', B, X[S])
    fall = lambda g: ss(.15, .03, g)
    def new_far(p): i = near(p); g = far(p, i); return g - eS[i] * fall(g - eS[i]), i, g
    for d in (.009, .021):
        p = at(); h = new_far(p.reshape(-1, 3))[0].reshape(-1, 3) - d; h[ph_() > -.02] = -1; c = (h > 1e-4).any(1) & (h < -1e-4).any(1); B1, S1, _ = level(B[c], S[c], h[c]); B, S = np.concatenate([B[~c], B1]), np.r_[S[~c], S1]
    # every corner of it: what it was made of, and where it lies now
    flat = B.reshape(-1, 3); src = z[np.repeat(S, 3)]; Wd = np.zeros((n0, 32)); [np.add.at(Wd, (np.arange(n0), D['b'][:, k]), D['w'][:, k]) for k in range(4)]; A = {k: np.einsum('nj,nj...->n...', flat, a[src].astype(float)) for k, a in D.items() if k not in ('b', 'w')}; W = np.einsum('nj,njk->nk', flat, Wd[src]); o = np.argsort(-W, 1)[:, :4]; ww = np.take_along_axis(W, o, 1); ww /= ww.sum(1, keepdims=True); A['b'], A['w'] = np.where(ww > 1e-4, o, 0), ww
    for k in ('m', 'coat', *s.lay): A[k] = D[k][src[np.arange(len(flat)), flat.argmax(1)]]
    p = A['p'].copy(); a, rr = polar(p); f_ = ph_().ravel(); g1, i, g = new_far(p); g1 = np.maximum(g1, 0); rng = np.random.default_rng(23); k_ = np.arange(40, 96); wave = (np.cos(np.outer(np.arange(N) / N * PI2, k_) + rng.uniform(0, 6.28, len(k_))) * rng.uniform(.5, 1, len(k_))).sum(1); wave /= wave.std()
    face = f_ < -.02; sh = g1 - g
    # how the cloth bulges, a hand's breadth down from the edge: what a seam once crumpled is ironed out
    js, gs = np.arange(0, N, 8), np.arange(.012, .22, .008); G = np.full((len(js), len(gs)), np.nan); TC = tree(P[:n0], tri)
    for a_, j in enumerate(js):
        for b_, e in enumerate(gs):
            an = T[j, 0] / R0 + down[j, 0] * e / rE[j]; d = np.array([np.sin(an), 0, np.cos(an)]); h = TC.ray_cast(V(d * 1.5 + [0, T[j, 1] + down[j, 1] * e, 0]), V(-d), 1.5)
            if h[0] is not None: G[a_, b_] = 1.5 - h[3]
    G0 = G.copy(); wide = np.stack([np.roll(G, k, 0) for k in range(-4, 5)]); G = np.nanmedian(wide, 0); G = np.where(np.isfinite(G), G, np.nanmean(G, 1, keepdims=True)); G = gaussian_filter1d(gaussian_filter1d(G, 2.2, axis=0, mode='wrap'), 1.2, axis=1, mode='nearest'); fit = np.stack([np.polyfit(gs[1:9], row[1:9], 1) for row in G]); ironed = np.nanmax(np.abs(np.where(np.isfinite(G0), G0 - G, 0))[:, 2:10])
    slope = gaussian_filter1d(np.interp(np.arange(N), js, fit[:, 0], period=N), 24, mode='wrap'); rE = gaussian_filter1d(np.interp(np.arange(N), js, fit[:, 1], period=N), 12, mode='wrap')
    smooth = lambda i, g: map_coordinates(np.r_[np.c_[fit[:, 1], fit[:, 1] + fit[:, 0] * .004, G], [np.r_[fit[0, 1], fit[0, 1] + fit[0, 0] * .004, G[0]]]], [i / 8, np.interp(g, np.r_[0, .004, gs], np.arange(len(gs) + 2))], order=1, mode='nearest')
    hem = lambda g: .0016 * np.exp(-((g - .043) / .010) ** 2) - .0014 * sum(np.exp(-((g - e) / .006) ** 2) for e in K['rows']) - .0042 * np.exp(-(g / .0065) ** 2)   # thicker between the rows, drawn in by the thread, round at the edge
    w_ = ss(.17, .10, g1); r1 = rr + np.where(face, slope[i] * sh * (1 - w_) + (smooth(i, g1) - rr) * w_ + hem(g1) + .0011 * wave[i] * np.exp(-((g1 - .043) / .022) ** 2), 0); q2 = T[i] * [1 / R0, 1] + down[i] * np.c_[1 / rE[i], np.ones(len(i))] * g1[:, None]; t_ = np.clip(f_, 0, 1); on = ~face
    near_ = face & (g1 < .15); a1 = np.where(near_, a + down[i, 0] * sh / rE[i], a); y1 = np.where(near_, p[:, 1] + down[i, 1] * sh, p[:, 1]); side = turn(a - T[i, 0] / R0) * rE[i] * tg[i, 0] + (p[:, 1] - T[i, 1]) * tg[i, 1]   # what it lies to the side of its place on the line, which is but a little
    dp = K['deep'] * t_ + .0042 * (1 - t_); up = .0045 * np.sin(np.pi * np.clip(t_ * .8, 0, 1)) - .004 * t_; j = np.round(i + gaussian_filter1d(np.zeros(1), 1)[0]).astype(int) % N; a1[on] = (T[j, 0] / R0 - down[j, 0] * up / rE[j] + tg[j, 0] * side * .9 / rE[j])[on]; y1[on] = (T[j, 1] - down[j, 1] * up + tg[j, 1] * side * .9)[on]; r1[on] = (rE[j] - dp)[on]
    p1 = np.stack([np.sin(a1) * r1, y1, np.cos(a1) * r1], 1); far_ = ~near_ & face; p1[far_] = p[far_]
    # the weave stays where it was: a corner that moved takes what is printed there
    q = face & (g1 > .02) & (g1 < .14); u3 = a[q] * rr[q]; M = np.linalg.lstsq(np.c_[u3, p[q, 1], np.ones(q.sum())], A['r'][q, :2], rcond=None)[0][:2]; mv = near_ | on; A['r'][mv, :2] += (np.c_[turn(a1 - a) * rr, y1 - p[:, 1]] @ M)[mv]; A['p'] = p1
    key = np.c_[np.round(p1 * Q), np.round(A['r'] / 4), np.round(A['st'] / 4), np.round(A['n'] * 20)].astype(int); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); o0 = s.add({k: v[first] for k, v in A.items()}); nt = (inv.ravel() + o0).reshape(-1, 3); nt = nt[(nt[:, 0] != nt[:, 1]) & (nt[:, 1] != nt[:, 2]) & (nt[:, 0] != nt[:, 2])]; s.T = np.r_[s.T[~cut], nt]; D = s.D; P = D['p']
    # which way it faces
    bt = np.r_[tri[~np.isin(tri, z).all(1)], nt]; v = np.unique(nt); wd = np.unique(np.round(P[bt].reshape(-1, 3) * Q).astype(int), axis=0, return_inverse=True)[1].ravel().reshape(-1, 3); fn = np.cross(P[bt[:, 1]] - P[bt[:, 0]], P[bt[:, 2]] - P[bt[:, 0]]); fn *= np.sign((fn * D['n'][bt].sum(1)).sum(1, keepdims=True)); acc = np.zeros((wd.max() + 1, 3)); [np.add.at(acc, wd[:, j_], fn) for j_ in range(3)]; to = np.zeros(len(P), int); to[bt] = wd; nn = unit(acc[to[v]]); D['n'][v] = np.where(((nn * D['n'][v]).sum(1) > .1)[:, None], nn, D['n'][v])
    # the shirt keeps under it
    TB = tree(P, bt); k = np.flatnonzero((D['m'] == s.names.index('stripes')) & (P[:, 1] > 1.5) & (P[:, 1] < 2.06)) if 'stripes' in s.names else np.zeros(0, int); arms = (D['w'][k] * np.isin(D['b'][k], (4, 5, 6, 7, 8, 9))).sum(1) > .3; k = k[~arms]; k = k[far(P[k]) > .004]; sunk = 0
    for x in k:
        a_, r_ = polar(P[x]); d = np.array([np.sin(a_), 0, np.cos(a_)]); h = TB.ray_cast(V(d * 1.5 + [0, P[x, 1], 0]), V(-d), 1.5)
        if h[0] is not None and -.016 < r_ - (1.5 - h[3]) < .04: P[x] += d * (1.5 - h[3] - .016 - r_); sunk += 1
    # both rows of stitches
    edge3 = np.stack([np.sin(T[:, 0] / R0) * rE, T[:, 1], np.cos(T[:, 0] / R0) * rE], 1); new_t = unit(np.roll(edge3, -3, 0) - np.roll(edge3, 3, 0)); old3 = pos[C]; kc = cKDTree(np.concatenate([old3 * (1 - t) + np.roll(old3, -1, 0) * t for t in np.linspace(0, 1, 6)[:-1]])); ps = [q for q in s.parts(('thread', 'floss')) if P[q][:, 1].mean() > 1.5]; T0 = tree(D['p'][:n0], tri); use = []; others = s.T[np.isin(D['m'][s.T[:, 0]], [x for x, y in enumerate(s.names) if y in (K['cloth'], 'metal')]) & ~np.isin(s.T, bt).any(1) & ~np.isin(s.T, tri).all(1)]; TO = tree(P, others)
    for q in ps:
        c = P[q].mean(0); d, j = kc.query(c)
        if d > .10: continue
        ax = np.linalg.svd(P[q] - c)[2][0]; tt = new_t[near(c[None])[0]]; h = T0.find_nearest(V(c)); up_ = TO.find_nearest(V(c))
        if abs(ax @ tt) < .55 or h[3] > .060 or up_[3] < min(h[3], .012) or (d > .085 and abs(ax @ tt) < .9): continue
        nr = np.array(h[1]); er = unit(np.array([c[0], 0, c[2]])); nr = nr * np.sign(nr @ er); ax = ax * np.sign(ax @ tt); nr = unit(nr - ax * (nr @ ax)); use.append((near(c[None])[0], q, c, np.stack([ax, np.cross(nr, ax), nr]), (c - np.array(h[0])) @ nr))
    lift = np.median([u[4] for u in use]); use.sort(key=lambda u: u[0]); T3 = lambda e: (lambda a_, y_, r_: np.stack([np.sin(a_) * r_, y_, np.cos(a_) * r_], 1))(T[:, 0] / R0 + down[:, 0] * e / rE, T[:, 1] + down[:, 1] * e, rE + slope * e); rim3 = cKDTree(T3(0)); spots = []
    for e in K['rows']:
        c = T3(e); ok = rim3.query(c)[0] > e * .90; c = np.stack([np.interp(np.arange(N), np.flatnonzero(ok), c[ok, j_], period=N) for j_ in range(3)], 1); c = gaussian_filter1d(c, .016 / (4.3 / N), axis=0, mode='wrap'); cc = np.r_[c, c[:1]]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(cc, axis=0), axis=1))]; m = int(round(l[-1] / K['step'])); g = (np.arange(m) + .5 + rng.normal(0, .025, m)) * l[-1] / m; pt = np.stack([np.interp(g, l, cc[:, j_]) for j_ in range(3)], 1); tt = unit(np.stack([np.interp(g + .008, l, cc[:, j_], period=l[-1]) - np.interp(g - .008, l, cc[:, j_], period=l[-1]) for j_ in range(3)], 1))
        for x, t in zip(pt, tt):
            er = unit(np.array([x[0], 0, x[2]])); h = TB.ray_cast(V(x + er * .08), V(-er), .16)
            if h[0] is None: continue
            nr = np.array(h[1]); nr = nr * np.sign(nr @ er); hit = TO.ray_cast(V(np.array(h[0]) + nr * .003), V(nr), .10)
            if hit[0] is not None: continue   # under a strap
            t = unit(t - nr * (t @ nr) + np.cross(nr, t) * rng.normal(0, .035)); spots.append((near(x[None])[0], np.array(h[0]) + nr * lift, np.stack([t, np.cross(nr, t), nr]), bt[h[2]], np.array(h[0])))
    spots.sort(key=lambda u: u[0]); spare = [u[1] for u in use[len(spots):]]; made = 0; shape = [((P[u[1]] - u[2]) @ u[3].T, D['n'][u[1]] @ u[3].T) for u in use]; bent = [np.abs(x[0][:, 1]).max() > .0052 or np.ptp(x[0][:, 2]) > .0095 for x in shape]; good = [x for x, b in zip(shape, bent) if not b]; shape = [next((g for g in good[j % len(good):] + good if len(g[0]) == len(x[0])), x) if b else x for j, (x, b) in enumerate(zip(shape, bent))]   # one that was bent over a crumple takes the shape of a straight one
    for k, (i0, c1, F1, tr, hp) in enumerate(spots):
        u = use[k % len(use)]; q = u[1]; X1, N1 = c1 + shape[k % len(use)][0] @ F1, shape[k % len(use)][1] @ F1; bc = np.linalg.lstsq(np.r_[P[tr].T, np.ones((1, 3))], np.r_[hp, 1], rcond=None)[0].clip(0, 1); bc /= bc.sum(); W = np.zeros(32); np.add.at(W, D['b'][tr].astype(int).ravel(), (D['w'][tr] * bc[:, None]).ravel()); o = np.argsort(-W)[:4]
        if k >= len(use):   # more than there were
            at_ = {x: i_2 for i_2, x in enumerate(q)}; tq = s.T[np.isin(s.T, q).all(1)]; o1 = s.add({kk: v[q] for kk, v in s.D.items()}); s.T = np.r_[s.T, np.vectorize(at_.get)(tq) + o1]; q = np.arange(o1, o1 + len(q)); D = s.D; made += 1
        D['p'][q], D['n'][q] = X1, N1; D['b'][q], D['w'][q] = o, W[o] / W[o].sum()
    if spare: s.T = s.T[~np.isin(s.T, np.concatenate(spare)).any(1)]
    sewn = pocket(s, K)
    gone = np.ones(len(s.D['p']), bool); gone[s.T] = False; s.drop(gone); s.save(); J['bib'] = 1; J.pop('stud', 0); json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)
    print(f'{n}: {n0} -> {len(s.D["p"])} corners | the edge was up to {np.abs(gC).max():.3f} off the curve, dents up to {ironed:.3f} ironed out | {len(use)} stitches picked up, {len(spots)} sewn ({made} new, {len(spare)} left over) | {sunk} corners of the shirt went under | {sewn}', flush=True)
if __name__ == '__main__':
    a = sys.argv[1:]; d = a.pop() if a and os.path.isdir(a[-1]) else os.path.join(HERE, '../game/3d')
    for n in (WHO if a == ['all'] else a): sew(f'{d}/{n}.json', n)
