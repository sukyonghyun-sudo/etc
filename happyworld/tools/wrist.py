"""python tools/wrist.py <names..|all> [folder] : the ends of the sleeves, made again.
What was wrong: the band at the end of a shirt sleeve was a second piece laid over the first, and came through it in patches, so that the end looked torn; some of its stitches hung in the air;
the ribs of a jumper ended above in a row of teeth, where each rib ran into the sleeve at another place.
Sewn sleeves (shirt, blouse, jackets): the sleeve itself goes on to its end, is turned in there round a soft fold, and runs back up inside; one row of stitches (two on denim) holds the turning.
Ribbed ones (jumper, cardigans): one knitted tube, centred on the sleeve. Its upper edge is a plain round lip, the ribs begin below it; the sleeve is drawn together there, lies against it and hangs over it a little.
Inside, both are closed by something dark, so that nobody looks through the sleeve. Corners of old pieces that had shrunk to a point are thrown away.
Run it once, after seen.mjs and before allowance.py."""
import json, os, sys, numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components, dijkstra
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); _a = sys.argv; sys.argv = ['x', 'x', 'none']
from stud import Puppet, unit
sys.argv = _a
ARM = unit(np.array([.24, -.54, .20])); ss = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
#        how thick the turned end is, how far it goes past the old end, where its rows of stitches lie (from the fold), how wide the thread is against the old one
SEWN = {'nubi': (.019, .020, (.062,), .74), 'yeong': (.016, .020, (.058,), .9), 'nugu': (.027, .018, (.050, .078), 1.), 'bang': (.027, .016, (.056,), 1.), 'dani': (.030, .016, (.060,), 1.)}
RIBBED = {'band': 34, 'chuk': 34, 'oks': 36}   # how many ribs
def weld(s): u, k = np.unique(np.round(s.D['p'] * 32767 / 4).astype(int), axis=0, return_inverse=True); return k.ravel(), len(u)
def rings(s, sd, rows):   # the sleeve, ring by ring from its end upwards, every ring from the same seam round
    P, on = s.D['p'], s.D['run']; k, n = weld(s); t = s.T[on[s.T].all(1)]; t = t[np.sign(P[t[:, 0], 0]) == sd]; w = k[t]; w = w[(w[:, 0] != w[:, 1]) & (w[:, 1] != w[:, 2]) & (w[:, 0] != w[:, 2])]; at = np.zeros(n, int); at[k] = np.arange(len(P)); Q = P[at]
    e = np.sort(np.r_[w[:, :2], w[:, 1:], w[:, [2, 0]]], 1); u, c = np.unique(e, axis=0, return_counts=True); b = u[c == 1]; A = coo_matrix((np.ones(len(u) * 2), (np.r_[u[:, 0], u[:, 1]], np.r_[u[:, 1], u[:, 0]])), (n, n)).tocsr(); b = b[np.abs(Q[b]).mean(1)[:, 0] > 1.]; D = dijkstra(A, unweighted=True, indices=np.unique(b), min_only=True, limit=rows + 1)
    def walk(ed):
        nb = {}
        for x, y in ed.tolist(): nb.setdefault(x, []).append(y); nb.setdefault(y, []).append(x)
        o = [ed[0, 0]]; was = None
        while True:
            go = [x for x in nb[o[-1]] if x != was]; go = go[0] if len(o) == 1 or go[0] != o[0] else go[0]
            if go == o[0]: return np.array(o)
            was = o[-1]; o.append(go)
    G = [walk(b)]
    for r in range(1, rows):
        o = walk(u[(D[u] == r).all(1)]); assert len(o) == len(G[0]), (r, len(o)); m = len(o); best = min(((np.linalg.norm(Q[np.roll(o[::f], i)] - Q[G[-1]], axis=1).sum(), f, i) for f in (1, -1) for i in range(m))); G.append(np.roll(o[::best[1]], best[2]))
    return np.array(G), Q, k
def low(y, h):   # a closed line of even steps, only its slow waves
    f = np.fft.rfft(y, axis=-1); f[..., h + 1:] = 0; return np.fft.irfft(f, y.shape[-1], axis=-1)
def turnwise(Q, c, e1, e2): q = Q - c; return np.arctan2(q @ e2, q @ e1), np.hypot(q @ e1, q @ e2)
def grid_tri(nr, nc, flip): i, j = np.mgrid[:nr - 1, :nc - 1]; a = (i * nc + j).ravel(); T = np.r_[np.c_[a, a + 1, a + nc], np.c_[a + 1, a + nc + 1, a + nc]]; return T[:, ::-1] if flip else T
def grid_n(X, out):   # X: rows, round (the last column is the first again)
    du = np.gradient(X, axis=0); Y = np.concatenate([X[:, -2:-1], X, X[:, 1:2]], 1); dv = Y[:, 2:] - Y[:, :-2]; n = unit(np.cross(du, dv)); return n * np.sign((n * out).sum())
def fresh(s, q, X, n): N = {k: np.repeat(v[q:q + 1], len(X), axis=0) for k, v in s.D.items()}; N['p'], N['n'] = X, n; N['fur'][:] = 0; N['st'][:] = 0; N['run'][:] = False; return N
def geo(P, t, k, n): N = np.zeros((n, 3)); c = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); [np.add.at(N, k[t[:, j]], c) for j in range(3)]; return unit(N)[k]
def shrunk(s):   # old pieces that are nothing but a point
    k, n = weld(s); t = s.T; c = connected_components(coo_matrix((np.ones(len(t) * 2), (np.r_[t[:, 0], t[:, 1]], np.r_[t[:, 1], t[:, 2]])), (len(k),) * 2), False)[1]; lo, hi = np.full((c.max() + 1, 3), 9.), np.full((c.max() + 1, 3), -9.); np.minimum.at(lo, c, s.D['p']); np.maximum.at(hi, c, s.D['p']); g = (hi - lo).max(1)[c] < 2e-3; s.drop(g); return int(g.sum())
def old_ends(s, sd, c0, d, kinds, far=.30):   # the band that lay over the end, and its stitches
    P, D = s.D['p'], s.D; gone = np.zeros(len(P), bool); nm = np.array(s.names)[D['m']]; fore = (D['w'] * np.isin(D['b'], (5, 8))).sum(1) > .9; st = []
    k, n = weld(s); t = s.T[~D['run'][s.T].any(1) & fore[s.T].all(1) & (np.sign(P[s.T[:, 0], 0]) == sd)]; c = connected_components(coo_matrix((np.ones(len(t) * 2), (k[np.r_[t[:, 0], t[:, 1]]], k[np.r_[t[:, 1], t[:, 2]]])), (n, n)), False)[1][k]; v = np.unique(t); v = v[np.argsort(c[v], kind='stable')]
    for q in np.split(v, np.flatnonzero(np.diff(c[v])) + 1):
        x = P[q] - c0; a = x @ d; r = np.linalg.norm(x - a[:, None] * d, axis=1)
        if nm[q[0]] in kinds and len(q) > 250 and abs(a.mean()) < .15: gone[q] = True
        elif nm[q[0]] == 'thread' and len(q) % 3 == 0 and 9 <= len(q) <= 18 and -.16 < a.mean() < .08 and r.mean() < far and np.ptp(P[q], 0).max() < .09: gone[q] = True; st.append(q)
    return gone, st
def plain(s, tri, z, sl):   # the nearest place in the stripes where the cloth itself shows, not a colour
    B = s.J['mats'][s.D['m'][tri[0, 0]]].get('bands'); 
    if not B: return z
    u = z / 32767 * 8; f = u % 1; on = [(B[i][0], B[i + 1][0] if i + 1 < len(B) else 1.) for i in range(0, len(B), 2)]; mid = [(a + b) / 2 + k for a, b in on for k in (-1, 0, 1)]; return z + min((m - f for m in mid), key=abs) * 32767 / 8
def sewn(s, n, sd, rng):
    D = s.D; T_, past, lines, thick = SEWN[n]; G, Q, k = rings(s, sd, 14); m = G.shape[1]; X = Q[G]; c = X.mean(1); d = unit(c[0] - c[7]); c0 = c[0]; e1 = unit(np.cross(d, [0, 0, 1.])); e2 = np.cross(d, e1); t = (X - c0) @ d; cen = lambda a: c0 + np.stack([np.interp(a, t.mean(1)[::-1], (c - c0)[::-1, j] - (t.mean(1) * d[j])[::-1]) for j in range(3)], -1)
    gone, old = old_ends(s, sd, c0, d, [s.names[D['m'][np.flatnonzero(D['run'])[0]]]]); assert gone.any() and old, n
    K, step = 7, .0285 if T_ < .025 else .0245; w = 1 - ss(np.arange(14) / K); R = np.linalg.norm(X - cen(t) - t[..., None] * d, axis=2); th = np.stack([np.unwrap(np.arctan2((x - cen(a)) @ e2, (x - cen(a)) @ e1)) for x, a in zip(X, t)]); dirn = np.sign(th[:, -1] - th[:, 0]).mean(); th0 = low(th[3] - dirn * np.arange(m) / m * 2 * np.pi, 3) + dirn * np.arange(m) / m * 2 * np.pi
    want = past - step * np.arange(14); wob = .0022 * np.sin(th0 * 2 + rng.uniform(0, 6)) + .0014 * np.sin(th0 * 5 + rng.uniform(0, 6)); base = low(R[5], 3); tap = 1 - .075 * (1 - ss(np.arange(14) / 6)); t2 = t * (1 - w[:, None]) + (want[:, None] + wob) * w[:, None]; r2 = R * (1 - w[:, None]) + (base * tap[:, None]) * w[:, None]; off = ((th - th0 + np.pi) % (2 * np.pi)) - np.pi; th2 = th0 + off * (1 - w[:, None])
    fold = past + T_ * .55   # where the fold is; the turning is a little fuller than the sleeve, and the seam lies in a dip
    for a in lines[:1]: u = fold - t2; r2 = r2 + .0030 * np.exp(-((u - a * .45) / (a * .30)) ** 2) - .0030 * np.exp(-((u - a) / .012) ** 2)
    for a in lines: u = fold - t2; r2 = r2 + .0009 * np.sin(th0 * 37 + 1.7 * np.sin(th0 * 5)) * np.exp(-((u - a) / .020) ** 2)   # puckered a little by the thread
    Y = cen(t2) + t2[..., None] * d + (np.cos(th2)[..., None] * e1 + np.sin(th2)[..., None] * e2) * r2[..., None]
    tri = s.T[D['run'][s.T].all(1)]; nw = k.max() + 1; g0 = geo(D['p'], tri, k, nw); mv = np.zeros((nw, 3)); mv[G[:K]] = (Y - X)[:K]; on = D['run'] & (np.linalg.norm(mv[k], axis=1) > 0); at = np.full(nw, -1); at[G[:K].ravel()] = np.repeat(np.arange(K), m); col = np.full(nw, -1); col[G[:K].ravel()] = np.tile(np.arange(m), K)
    D['p'] = D['p'] + np.where(on[:, None], mv[k], 0); g1 = geo(D['p'], tri, k, nw); sg = np.sign((g0 * D['n'])[D['run']].sum()); near = D['run'] & np.isin(k, G[:K + 1]); f = np.zeros(nw); f[G[:K + 1].ravel()] = np.repeat(1 - ss((np.arange(K + 1) - K + 2) / 3), m); D['n'][near] = unit(D['n'][near] * (1 - f[k[near]])[:, None] + sg * g1[near] * f[k[near]][:, None])
    v = np.flatnonzero(on); dt = (t2 - t)[at[k[v]], col[k[v]]]; D['r'][v, 1] += dt * 32767 / 4; D['ao'][v] = np.maximum(D['ao'][v], 150)
    if np.ptp(D['st'][v]) > 1:   # stripes run along with the end, not across it
        z = D['st'].astype(float); first = np.zeros(nw, int); first[k[D['run']]] = np.flatnonzero(D['run']); Z = z[first[G]]; zm = np.median(Z, 1); sl = np.median((Z[0] - Z[5]) / (t2[0] - t2[5])); ww = 1 - ss(np.arange(14) / 12); at_ = np.median(Z[0]); at_ = plain(s, tri, at_ + sl * T_ * .9, sl) - sl * T_ * .9; Zn = Z * (1 - ww[:, None]) + (at_ + sl * (t2 - t2[0].mean())) * ww[:, None]; f = np.zeros(nw); f[G.ravel()] = (Zn - Z).ravel(); q = D['run'] & np.isin(k, G); D['st'][q] += f[k[q]]
    # the turning: round the fold and up inside
    first = np.zeros(nw, int); first[k[D['run']]] = np.flatnonzero(D['run']); q0 = first[G[0]]; R0, a0, x0 = r2[0], t2[0], th2[0]; prof = [(T_ / 2 * (np.cos(f) - 1), T_ * .55 * np.sin(f), 1 - .62 * f / np.pi) for f in np.linspace(0, np.pi, 6)] + [(-T_, -.022, .30), (-T_ - .002, -.060, .20), (-T_ + .001, -.100, .10), (-.55 * R0.mean(), -.108, .03), (-.9 * R0.mean(), -.112, 0.)]
    jj = np.r_[np.arange(m), 0]; puff = .0012 * low(rng.standard_normal(m), 14)[jj]; Xn = np.stack([cen(a0 + b)[jj] + (a0 + b)[jj][:, None] * d + (np.cos(x0)[jj][:, None] * e1 + np.sin(x0)[jj][:, None] * e2) * (R0[jj] + a + puff * np.sin(np.pi * min(i / 5, 1)))[:, None] for i, (a, b, _) in enumerate(prof)]); out = np.stack([(np.cos(x0)[jj][:, None] * e1 + np.sin(x0)[jj][:, None] * e2) * (1 if i < 3 else 0) for i in range(len(prof))]); N_ = grid_n(Xn, out); N_[0] = D['n'][q0[jj]]; N_[1] = unit(N_[0] + N_[1] * 2)
    nr = len(prof); N = fresh(s, q0[0], Xn.reshape(-1, 3), N_.reshape(-1, 3)); arc = np.r_[0, np.cumsum(np.hypot(*np.diff(np.array([p[:2] for p in prof]), axis=0).T))]; ax = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Xn[0], axis=0), axis=1))]; rx = D['r'][q0, 0]; sx = np.sign(np.median(np.diff(rx))) or 1; N['r'] = np.stack([np.tile(rx[0] + sx * ax * 32767 / 4, nr), np.repeat(D['r'][q0, 1].mean() + arc * 32767 / 4, m + 1), np.zeros(nr * (m + 1))], 1)
    if np.ptp(D['st'][v]) > 1: N['st'] = np.repeat(np.median(D['st'][q0]) + sl * arc, m + 1)
    for z in ('c', 'b', 'w'): N[z] = np.tile(D[z][q0[jj]], (nr, 1))
    sh = np.array([p[2] for p in prof]); N['ao'] = (np.repeat(sh, m + 1) * np.tile(np.maximum(D['ao'][q0[jj]], 170), nr)); rub = np.repeat(np.exp(-((np.arange(nr) - 2.2) / 1.4) ** 2), m + 1) * (.5 + .5 * np.tile(low(rng.standard_normal(m), 9)[jj], nr).clip(-1, 1)); N['c'][:, 0] *= 1 - .22 * rub; F = grid_tri(nr, m + 1, False); f_ = np.cross(N['p'][F[:, 1]] - N['p'][F[:, 0]], N['p'][F[:, 2]] - N['p'][F[:, 0]]); F = F[:, ::-1] if (f_ * N['n'][F].sum(1)).sum() < 0 else F
    # the thread
    P0 = D['p']; wd = np.median([np.linalg.norm(P0[q].reshape(-1, 3, 3)[:, 0] - P0[q].reshape(-1, 3, 3)[:, 2], axis=1).max() for q in old]) / 2 * thick; ln = np.clip(np.median([np.linalg.norm(P0[q][:3].mean(0) - P0[q][-3:].mean(0)) for q in old]), .024, .034); dye = np.array([D['c'][q].mean(0) for q in old]); tm = D['m'][old[0][0]]; tag = old[0][0]; new = [(N, F)]; cnt_ = 0
    for li, a in enumerate(lines):
        goal = fold - a; rr = np.array([np.interp(goal, t2[::-1, j], r2[::-1, j]) for j in range(m)]); L = np.cumsum(np.linalg.norm(np.diff(np.c_[np.cos(x0) * rr, np.sin(x0) * rr][jj], axis=0), axis=1)); L = np.r_[0, L]; cnt = int(round(L[-1] / (ln * 1.45)))
        for i in range(cnt):
            b0 = (i + .5 * li + rng.uniform(-.06, .06)) / cnt * L[-1]; uu = np.linspace(b0, b0 + ln * rng.uniform(.9, 1.08), 4); f = np.interp(uu % L[-1], L, np.arange(m + 1)); i0 = f.astype(int) % m; i1 = (i0 + 1) % m; fr = f - f.astype(int); tha = x0[i0] + (((x0[i1] - x0[i0]) + np.pi) % (2 * np.pi) - np.pi) * fr; ra = rr[i0] * (1 - fr) + rr[i1] * fr; ta = goal + rng.uniform(-.0012, .0012) + np.linspace(-1, 1, 4) * rng.uniform(-.0011, .0011); o = np.cos(tha)[:, None] * e1 + np.sin(tha)[:, None] * e2
            Kc = cen(ta) + ta[:, None] * d + o * (ra + wd * np.array([-.05, .5, .5, -.05]))[:, None]; wi = (wd * np.array([.62, 1, 1, .62]))[:, None]; S = np.stack([Kc - d * wi - o * .35 * wd, Kc + o * wi * .75, Kc + d * wi - o * .35 * wd], 1).reshape(-1, 3); ns = np.stack([unit(-d * .9 + o * .45), o, unit(d * .9 + o * .45)], 1).reshape(-1, 3); A = {z: np.repeat(x[tag:tag + 1], 12, axis=0) for z, x in D.items()}; A['p'], A['n'], A['m'] = S, ns, np.full(12, tm); A['c'] = np.repeat(dye[rng.integers(len(dye))][None], 12, 0); A['ao'] = np.full(12, 205.) * np.tile([.8, 1, .8], 4); A['st'][:] = 0
            jn = q0[i0].repeat(3); A['b'], A['w'] = D['b'][jn], D['w'][jn]; tt = np.array([x for z in range(3) for g_ in range(2) for x in ((z * 3 + g_, z * 3 + g_ + 1, z * 3 + g_ + 3), (z * 3 + g_ + 1, z * 3 + g_ + 4, z * 3 + g_ + 3))]); f_ = np.cross(S[tt[:, 1]] - S[tt[:, 0]], S[tt[:, 2]] - S[tt[:, 0]]); new.append((A, np.where(((f_ * ns[tt].sum(1)).sum(1) < 0)[:, None], tt[:, ::-1], tt))); cnt_ += 1
    was = len(D['p']); add = [s.T] + [s.add(a) + f for a, f in new]; s.T = np.concatenate(add); s.drop(np.r_[gone, np.zeros(len(s.D['p']) - was, bool)]); return f'{"left" if sd < 0 else "right"}: moved {np.linalg.norm(Y - X, axis=2)[:K].max():.3f}, opening {(R0 - T_).min():.3f} to {(R0 - T_).max():.3f}, {len(old)} -> {cnt_} stitches'
def ribbed(s, n, sd, rng):
    D = s.D; P = D['p']; G, Q, k = rings(s, sd, 30); m = G.shape[1]; d = ARM * [sd, 1, 1]; e1 = unit(np.cross(d, [0, 0, 1.])); e2 = np.cross(d, e1); c0 = Q[G[0]].mean(0); gone, _ = old_ends(s, sd, c0, d, ['ribs', 'cardi', 'sweater']); q = np.flatnonzero(gone); assert len(q) > 2000, (n, len(q))
    # where the old one sat: its end stays where it is, its top goes to the middle of the sleeve
    a = (P[q] - c0) @ d; ry = D['r'][q, 1] / 32767 * 4; lo = ry.min(); end, top = a[np.abs(ry - .004) < .002].mean(), a[np.abs(ry - lo - .014) < .006].mean() - .006; Le = end - top; Ce = (P[q][np.abs(ry - .004) < .002] - c0).mean(0); Ce -= d * (Ce @ d); Re = np.linalg.norm(P[q][np.abs(ry + .010) < .002] - c0 - Ce - ((P[q][np.abs(ry + .010) < .002] - c0) @ d)[:, None] * d, axis=1).mean() - .004
    v = np.flatnonzero(D['run'] & (np.sign(P[:, 0]) == sd)); x = P[v] - c0; t = x @ d; x = x - t[:, None] * d; band = np.abs(t - top + .02) < .022; an = np.arctan2(x @ e2, x @ e1); bins = ((an + np.pi) / (2 * np.pi) * 24).astype(int) % 24
    Ct = np.zeros(3)
    for _ in range(6): y = x - Ct; an = np.arctan2(y @ e2, y @ e1); bins = ((an + np.pi) / (2 * np.pi) * 24).astype(int) % 24; M = np.array([y[band & (bins == i)].mean(0) for i in range(24) if (band & (bins == i)).any()]); Ct = Ct + M.mean(0)
    rs = np.linalg.norm(x - Ct, axis=1); Rt = np.clip(rs[band].mean() - .012, Re * 1.0, Re * 1.10); C = lambda f: Ce + (Ct - Ce) * ss((end - f) / Le)[..., None]; h2 = rng.uniform(0, 6, 3); oval = lambda th: 1 + .016 * np.sin(th * 2 + h2[0]) + .008 * np.sin(th * 3 + h2[1]); Rb = lambda f, th: (Re + (Rt - Re) * ss((end - f) / Le * 1.05) - .006 * np.sin(np.pi * np.clip((end - f) / Le, 0, 1))) * oval(th)
    # the sleeve is drawn together into it
    y = x - C(t); th = np.arctan2(y @ e2, y @ e1); r = np.hypot(y @ e1, y @ e2); u = t - top; W_ = .065; lim = Rb(np.full_like(t, top), th) - .007 + .050 * np.sqrt(np.clip(1 - np.clip((u + W_) / W_, 0, 1) ** 2.2, 0, 1)) + 9 * (u < -W_); fl = Rb(np.full_like(t, top), th) - .013 - .16 * np.clip(-u - .004, 0, 9); gath = .0042 * np.sin(th * 13 + 1.1 * np.sin(th * 3 + h2[2])) * np.exp(-((u + .030) / .022) ** 2); r1 = np.minimum(r, lim); r1 = np.maximum(r1, np.minimum(fl, r + .05)); ins = u > 0; r1 = np.where(ins, np.minimum(r1, Rb(t, th) - .0165), r1); r1 = np.where(ins & (u > .05), np.minimum(r1, Rb(t, th) - .018), r1)
    nw = k.max() + 1; d_ = (y / np.maximum(r, 1e-6)[:, None]) * (r1 - r)[:, None]; mv = np.zeros((nw, 3)); mv[k[v]] = d_; tri = s.T[D['run'][s.T].all(1)]; e = np.r_[k[tri[:, :2]], k[tri[:, 1:]], k[tri[:, [2, 0]]]]; A = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (nw, nw)).tocsr(); A.data[:] = 1; dg = np.maximum(np.asarray(A.sum(1)).ravel(), 1); soft = mv.copy(); up = np.zeros(nw); up[k[v]] = ss((-u - .025) / .03)
    for _ in range(4): av = (A @ soft) / dg[:, None]; soft = mv * (1 - up)[:, None] + (.5 * av + .5 * soft) * up[:, None]   # above the seam it dies away softly
    first = np.zeros(nw, int); first[k[v]] = v; own = np.zeros(nw, bool); own[k[v]] = True; w_ = np.zeros(nw); w_[k[v]] = ss((u + .15) / .07); Z = P[first] + soft
    for _ in range(14): Z = Z + ((A @ Z) / dg[:, None] - Z) * (.55 * w_ * own)[:, None]   # the small dents of the old sleeve go; the seam is drawn together in gathers instead
    y = Z[k[v]] - c0 - (t_ := (Z[k[v]] - c0) @ d)[:, None] * d - C(t_); th = np.arctan2(y @ e2, y @ e1); r = np.hypot(y @ e1, y @ e2); u_ = t_ - top; lim = Rb(np.full_like(t, top), th) - .007 + .050 * np.sqrt(np.clip(1 - np.clip((u_ + W_) / W_, 0, 1) ** 2.2, 0, 1)) + 9 * (u_ < -W_); fl = Rb(np.full_like(t, top), th) - .012 - .16 * np.clip(-u_ - .004, 0, 9); gath = .0046 * np.sin(th * 13 + 1.1 * np.sin(th * 3 + h2[2])) * np.exp(-((u_ + .028) / .020) ** 2)
    r1 = np.where(u_ > -.10, np.maximum(np.minimum(r, lim), np.minimum(fl, r + .05)), r) + gath * (u_ < .002); r1 = np.where(u_ > 0, np.minimum(r1, Rb(t_, th) - .0172), r1); Z[k[v]] += (y / np.maximum(r, 1e-6)[:, None]) * (r1 - r)[:, None]; soft = np.where(own[:, None], Z - P[first], 0)
    g0 = geo(P, tri, k, nw); D['p'] = P = P + np.where(D['run'][:, None], soft[k], 0); g1 = geo(P, tri, k, nw); sg = np.sign((g0 * D['n'])[D['run']].sum()); hit = D['run'] & (np.linalg.norm(soft[k], axis=1) > 5e-4); near = np.zeros(nw, bool); near[k[hit]] = True; near = near | ((A @ near.astype(float)) > 0); z = near[k] & D['run']; wz = (w_[k[z]] * .92)[:, None]; D['n'][z] = unit((D['n'][z] + sg * (g1 - g0)[z]) * (1 - wz) + sg * g1[z] * wz)
    dark = np.zeros(len(P)); dark[v] = .42 * np.exp(-(np.maximum(-u, 0) / .014) ** 2) * (u < .01); D['ao'] = D['ao'] * (1 - dark)
    if np.ptp(D['st'][v]) > 1: g = (np.abs(u + .05) < .07); sl, ic = np.polyfit(t[g], D['st'][v][g], 1); ww = ss((u + .13) / .11); D['st'][v] = D['st'][v] * (1 - ww) + (ic + sl * t) * ww   # its stripes run along with the seam
    # the ribs:  how far below the seam (the last ones from the end), how high, how much of a rib, how light
    nb = RIBBED[n]; fine = 4; m2 = nb * fine; col = np.arange(m2 + 1); th = col / m2 * 2 * np.pi; psi = (col % fine) / fine; sh = np.sin(np.pi * psi) ** .62; rows = [(.007, -.030, 0, .2), (.001, -.016, 0, .45), (.0005, -.006, 0, .70), (.004, .0005, .10, .88), (.011, .0030, .45, .97), (.021, .0035, .80, 1), (.036, .0030, 1, 1)]; mid = np.linspace(.060, Le - .034, 7); rows += [(f, .0025, 1, 1) for f in mid] + [(Le - .018, .0030, .95, 1), (Le - .008, .0020, .75, .98), (Le - .002, -.0025, .5, .9), (Le, -.0095, .3, .7), (Le - .003, -.0165, .15, .5), (Le - .018, -.0205, .1, .34), (Le - .055, -.0220, 0, .2), (Le - .095, -.0235, 0, .1), (Le - .102, -.55 * Re, 0, .02), (Le - .106, -.9 * Re, 0, 0)]
    dep = .0088; sway = .010 * np.sin(np.linspace(0, 1, len(rows)) * 3 + h2[0]); X, nn = [], []; slant = lambda i: th + sway[i]
    for i, (a_, h, am, _) in enumerate(rows): f = np.full(m2 + 1, top + a_) + .0016 * np.sin(slant(i) * 3 + h2[2]); o = np.cos(slant(i))[:, None] * e1 + np.sin(slant(i))[:, None] * e2; r_ = np.maximum(Rb(f, slant(i)) + h - dep * am * (1 - sh), .012); X.append(c0 + C(f) + f[:, None] * d + o * r_[:, None]); nn.append(o)
    X, nn = np.array(X), np.array(nn); flat = np.array([c0 + C(np.full(m2 + 1, top + a_)) + (top + a_) * d + nn[i] * np.maximum(Rb(np.full(m2 + 1, top + a_), slant(i)) + h, .012)[:, None] for i, (a_, h, am, _) in enumerate(rows)]); N0 = grid_n(flat, nn * np.array([1. if i < 15 else 0. for i in range(len(rows))])[:, None, None]); side = np.cross(d, nn); am = np.array([x[2] for x in rows]); tilt = np.where(psi == .25, 1, np.where(psi == .75, -1, 0)) * (1 if (side * np.gradient(nn, axis=1)).sum() > 0 else -1); N_ = unit(N0 - side * (tilt[None, :, None] * .78 * am[:, None, None])); nr = len(rows)
    N = fresh(s, q[0], X.reshape(-1, 3), N_.reshape(-1, 3)); arc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(flat[:, 0], axis=0), axis=1))]; rx = D['r'][q, 0]; N['r'] = np.stack([np.tile(np.linspace(rx.min(), rx.max(), m2 + 1), nr), np.repeat(lo * 32767 / 4 + arc * 32767 / 4, m2 + 1), np.zeros(nr * (m2 + 1))], 1); ref = q[D['ao'][q] > 150]; d4, i4 = cKDTree(P[ref]).query(N['p'], 6); N['c'] = np.median(D['c'][ref][i4], 1); N['ao'] = np.repeat([x[3] for x in rows], m2 + 1) * 212 * np.tile(.80 + .20 * sh, nr); N['m'][:] = s.names.index('ribs'); N['c'][:, 0] *= 1 - .10 * np.repeat(am, m2 + 1) * np.tile(sh > .9, nr)
    F = grid_tri(nr, m2 + 1, False); f_ = np.cross(N['p'][F[:, 1]] - N['p'][F[:, 0]], N['p'][F[:, 2]] - N['p'][F[:, 0]]); F = F[:, ::-1] if (f_ * N['n'][F].sum(1)).sum() < 0 else F; was = len(P); o = s.add(N); s.T = np.r_[s.T, F + o]; s.drop(np.r_[gone, np.zeros(len(s.D['p']) - was, bool)]); return f'{"left" if sd < 0 else "right"}: {len(q)} -> {len(X) * (m2 + 1)} corners, round {Rt:.3f} above, {Re:.3f} below, sleeve moved {np.linalg.norm(soft, axis=1).max():.3f}'
def run(f, n):
    s = Puppet(f); assert not s.J.get('wrist') and not s.J.get('stud'), n + ': done already'; rng = np.random.default_rng(sum(map(ord, n)) + 11); a = len(s.D['p']); g = shrunk(s); say = [(sewn if n in SEWN else ribbed)(s, n, sd, rng) for sd in (-1, 1)]; s.save(); s.J.pop('stud'); s.J['wrist'] = 1; json.dump(s.J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print(f'{n}: {a} -> {len(s.D["p"])} corners, {g} of them had shrunk to a point | ' + ' | '.join(say), flush=True)
if __name__ == '__main__':
    N_ = list(SEWN) + list(RIBBED) if sys.argv[1] == 'all' else sys.argv[1].split(','); G_ = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '..', 'game', '3d')
    for n in N_: run(f'{G_}/{n}.json', n)
