"""python tools/waist.py nubi [folder] : the waistband of Amy's dungarees, and the cloth above and below it.
It was a line drawn round a belly full of dents, and its rows of stitches ran zigzag: how far a place is from the seam was known at a few corners only, and guessed in between.
Now the belly is even again. The band is a strip of its own with the grain lying round it, a little prouder than the rest, turned in and stitched down along both edges;
the legs are eased into it in small soft gathers that die out on the way down, the bib is puckered slightly where it was sewn on.
The cloth is cut finer there, in rows that follow the seams, so each stitch lies at its right distance. Run it after seen.mjs and before allowance.py and stud.py."""
import os, sys, numpy as np
from scipy.ndimage import gaussian_filter, gaussian_filter1d, map_coordinates
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); _a = sys.argv; sys.argv = ['x', 'x', 'none']
from stud import Puppet, unit, tree, V, ss
sys.argv = _a
BAND = {'nubi': dict(cloth='denim', low=1.1453, high=1.3247, start=-1.53)}
WIDE = .080; STITCH = .046   # how far from a seam the picture of it reaches, and one stitch with the gap after it: the same numbers as in engine.js
NT, H0, DH = 720, .50, .004
def wave(rng, n, a, b):   # a closed line of waves, a to b of them in one turn
    k = np.arange(a, b); t = np.arange(n) / n * 2 * np.pi; w = (np.cos(np.outer(t, k) + rng.uniform(0, 6.283, len(k))) * rng.uniform(.5, 1.2, len(k))).sum(1); return w / w.std()
def level(B, S, h, v):   # every triangle that crosses this height is cut along it
    f = np.einsum('nij,nj->ni', B, h[S]) - v; f[np.abs(f) < 3e-5] = 0; c = (f > 0).any(1) & (f < 0).any(1)
    if not c.any(): return B, S
    b, g, s = B[c], f[c], S[c]; k = np.where((g > 0).sum(1) == 1, (g > 0).argmax(1), (g < 0).argmax(1)); o = (k[:, None] + np.arange(3)) % 3; i = np.arange(len(b))[:, None]; b, g = b[i, o], g[i, o]
    p = b[:, 0] + (b[:, 1] - b[:, 0]) * (g[:, 0] / (g[:, 0] - g[:, 1]))[:, None]; q = b[:, 0] + (b[:, 2] - b[:, 0]) * (g[:, 0] / (g[:, 0] - g[:, 2]))[:, None]
    N = np.concatenate([np.stack([b[:, 0], p, q], 1), np.stack([p, b[:, 1], b[:, 2]], 1), np.stack([p, b[:, 2], q], 1)]); s = np.tile(s, 3); ok = np.abs(np.linalg.det(N)) > 1e-7; return np.concatenate([B[~c], N[ok]]), np.r_[S[~c], s[ok]]
def run(f, n):
    K = BAND[n]; s = Puppet(f); D, J = s.D, s.J; assert not J.get('waist'), n + ' has it'; rng = np.random.default_rng(11); lo, hi = K['low'], K['high']; P = D['p'].copy(); n0 = len(P)
    big = max(s.parts((K['cloth'],)), key=len); mine = np.zeros(n0, bool); mine[big] = True; own = mine[s.T].all(1); tri, rest = s.T[own], s.T[~own]; TC = tree(P, tri); TH = np.arange(NT) / NT * 2 * np.pi - np.pi; HH = np.arange(H0, 1.56, DH); nh = len(HH); R = np.full((NT // 4, nh // 3), np.nan); A = R.copy(); far = 1.5
    for i in range(R.shape[0]):
        d = np.array([np.sin(TH[i * 4]), 0, np.cos(TH[i * 4])])
        for j in range(R.shape[1]):
            h = TC.ray_cast(V(d * far + [0, HH[j * 3], 0]), V(-d), far)
            if h[0] is None or far - h[3] < .3: continue
            R[i, j] = far - h[3]; A[i, j] = D['ao'][tri[h[2]]].mean()
    def even(G, a, b):   # smoothed round the body and along it, the openings left out
        ok = np.isfinite(G); g = lambda x: gaussian_filter(x, (a / (2 * np.pi / (NT // 4)), b / (DH * 3)), mode=('wrap', 'nearest')); return g(np.where(ok, G, 0)) / np.maximum(g(ok.astype(float)), 1e-3)
    def fine(G): x, y = np.meshgrid(np.arange(NT) / 4, np.arange(nh) / 3, indexing='ij'); return map_coordinates(np.r_[G, G[:1]], [x, y], order=1, mode='nearest')
    E0, E1, EA = fine(np.where(np.isfinite(R), R, even(R, .05, .02))), fine(even(R, .17, .075)), fine(even(A, .25, .10)); h_ = HH[None]; W = ss(.64, .80, h_) * ss(1.47, 1.36, h_)
    ins = np.minimum(h_ - lo, hi - h_); t = .0105 * ss(-.001, .007, ins) - .0040 * np.exp(-(np.minimum(np.abs(h_ - lo), np.abs(h_ - hi)) / .0075) ** 2); near = np.exp(-np.minimum(np.abs(h_ - lo), np.abs(h_ - hi)) / .024)   # the band, and the thread drawing it in
    pk = wave(rng, NT, 46, 92)[:, None]; gt = wave(rng, NT, 17, 46)[:, None]; gt = np.where(gt > 0, gt, gt * .55); un = np.maximum(lo - h_, 0); ab = np.maximum(h_ - hi, 0)
    t = t + .0011 * pk * near + .0068 * gt * ss(.0, .022, un) * np.exp(-un / .105) * ss(.166, .085, un) + .0016 * np.roll(gt, 97, 0) * ss(0, .015, ab) * np.exp(-ab / .05); RR = E1 + t; RR = gaussian_filter(RR, (1, .6), mode=('wrap', 'nearest'))
    def at(G, th, h): th, h = np.atleast_1d(th), np.atleast_1d(h); return map_coordinates(np.r_[G, G[:1]], [(th + np.pi) / (2 * np.pi) * NT, (h - H0) / DH], order=1, mode='nearest')
    WW = np.repeat(W, NT, 0); gt_ = (np.roll(RR, -1, 0) - np.roll(RR, 1, 0)) / (4 * np.pi / NT); gh_ = np.gradient(RR, DH, axis=1)
    # the other seams that run up and down: where they are at each height, which side lies on top, how far along
    z = D['r'][:, 2]; th0 = np.arctan2(P[:, 0], P[:, 2]); sm = big[(np.abs(np.abs(z[big]) - 655) < 2) & (np.abs(P[big, 1] - lo) > .008) & (np.abs(P[big, 1] - hi) > .008) & (P[big, 1] < hi + .1)]; ups = []
    for c in (0., 1.47, -1.5, np.pi):
        q = sm[np.abs(np.angle(np.exp(1j * (th0[sm] - c)))) < .2]
        if len(q) < 8: continue
        o = q[np.argsort(P[q, 1])]; x_ = np.unwrap(th0[o]); k = tri[np.isin(tri, q).sum(1) == 2]; kc = P[k].mean(1); sg = []
        for a, b in zip(k, kc): i = [x for x in a if x in q]; sg.append(np.sign(np.angle(np.exp(1j * (np.arctan2(b[0], b[2]) - th0[i].mean())))) * np.sign(z[i].mean()))
        fit = np.polyfit(P[o, 1], D['st'][o], 1); ups.append((P[o, 1], x_, 1. if np.sum(sg) > 0 else -1., fit))
    # the old cloth there is cut out along two heights
    X = P[tri]; S = np.arange(len(tri)); B = np.repeat(np.eye(3)[None], len(tri), 0); hh = X[..., 1]; h0_, h9 = lo - .17, hi + WIDE
    for v in (h0_ - .07, h0_, h9): B, S = level(B, S, hh, v)
    p = np.einsum('nij,njk->nik', B, X[S]); mid = p[..., 1].mean(1); out = (mid < h0_) | (mid > h9); B, S, p = B[out], S[out], p[out]; src = tri[S]; Wd = np.zeros((n0, 32)); [np.add.at(Wd, (np.arange(n0), D['b'][:, k]), D['w'][:, k]) for k in range(4)]; G = {k: D[k].astype(float) for k in ('st', 'r', 'c', 'ao', 'n')}; G['W'] = Wd
    old = {k: np.einsum('nij,nj...->ni...', B, v[src]).reshape((-1,) + v.shape[1:]) for k, v in G.items()}; old['p'] = p.reshape(-1, 3)
    # along the seam: even steps, a whole number of stitches, starting at the side
    ring = at(E1, TH, np.full(NT, (lo + hi) / 2)); ph = np.linspace(-.6, 2 * np.pi + .6, 2000); a_ = np.cumsum(np.interp((ph + K['start'] + np.pi) % (2 * np.pi), np.arange(NT + 1) / NT * 2 * np.pi, np.r_[ring, ring[0]])) * (ph[1] - ph[0]); a_ -= np.interp(0, ph, a_); full = np.interp(2 * np.pi, ph, a_); a_ *= round(full / STITCH) * STITCH / full
    # the new cloth, panel by panel: where a seam runs up, at every height; and a strip on each side of it where that seam is drawn
    ups.sort(key=lambda u: (np.interp(lo, u[0], u[1]) - K['start'] + .3) % (2 * np.pi)); rows = [(-.17, -.12, -.082, -.050, -.022), (-.022, -.008, 0.), (0., .007, .018, .035, .052), (.052, (hi - lo) / 2, hi - lo - .052), (hi - lo - .052, hi - lo - .035, hi - lo - .018, hi - lo - .007, hi - lo), (hi - lo, hi - lo + .010, hi - lo + .028), (hi - lo + .028, hi - lo + .052, hi - lo + WIDE)]; new = []; Tn = []; cnt = 0
    for k, u in enumerate(ups):
        v = ups[(k + 1) % len(ups)]; span = lambda h: (np.interp(h, u[0], u[1]), np.interp(h, v[0], v[1])); a, b = span((lo + hi) / 2); rr = at(E1, a + .2, (lo + hi) / 2)[0]; m = max(int(round((((b - a) % (2 * np.pi)) * rr - 2 * WIDE) / .036)), 2)
        for g, rw in enumerate(rows):
            h = lo + np.array(rw); a, b = span(h); b = a + (b - a) % (2 * np.pi); rr = at(E1, (a + b) / 2, h); e = WIDE / rr; band = g in (2, 3, 4); up = g in (0, 6) or g == 3
            for side, (x0, x1, c) in enumerate(((a, a + e, 2), (a + e, b - e, m), (b - e, b, 2))):
                q = u if side == 0 else v; here = up and side != 1 and h.min() > q[0][0] - .03 and h.max() < q[0][-1] + .06 and (not band or abs(np.angle(np.exp(1j * (np.interp(lo, q[0], q[1]) - K['start'])))) < .3); w = np.linspace(0, 1, c + 1); th = x0[:, None] + (x1 - x0)[:, None] * w; hg = np.repeat(h[:, None], c + 1, 1); got = {k_: np.zeros(th.shape + v_.shape[1:]) for k_, v_ in G.items()}
                for i_, j_ in np.ndindex(th.shape):
                    t0 = np.clip(th[i_, j_], a[i_] + .004, b[i_] - .004); d = np.array([np.sin(t0), 0, np.cos(t0)]); y = TC.ray_cast(V(d * far + [0, h[i_], 0]), V(-d), far); y = y if y[0] is not None else TC.find_nearest(V(d * .65 + [0, h[i_], 0])); t_ = tri[y[2]]; A_ = P[t_]; f1, f2, f3 = A_[1] - A_[0], A_[2] - A_[0], np.array(y[0]) - A_[0]; n_ = np.cross(f1, f2); q_ = n_ @ n_; b2 = np.cross(f1, f3) @ n_ / q_; b1 = np.cross(f3, f2) @ n_ / q_; bb = np.clip([1 - b1 - b2, b1, b2], 0, 1); bb /= bb.sum()
                    for k_, v_ in G.items(): got[k_][i_, j_] = np.tensordot(bb, v_[t_], 1)
                d = np.minimum(np.abs(hg - lo), np.abs(hg - hi)); got['r'][..., 2] = (-1 if band else 1) * np.clip(WIDE - d, 0, WIDE) * 32767 / 4; pc = (a.mean() - K['start'] + .3) % (2 * np.pi) - .3 + th - a.mean(); sl = np.interp(pc, ph, a_); got['st'] = (sl + 1.) * 32767 / 8
                if here: dx = np.abs(th - np.interp(h, q[0], q[1])[:, None] - (0 if side == 0 else (b - np.interp(h, q[0], q[1]))[:, None])) * rr[:, None]; got['r'][..., 2] = (1 if side == 0 else -1) * q[2] * np.clip(WIDE - dx, 0, WIDE) * 32767 / 4; got['st'] = np.polyval(q[3], hg)
                if band: got['r'][..., 0] = (.40 + hg - lo) * 32767 / 4; got['r'][..., 1] = (sl - full / 2) * 32767 / 4; got['c'][..., 0] -= 10   # its grain runs round
                got['p'] = np.stack([np.sin(th) * .6, hg, np.cos(th) * .6], -1); got['W_'] = np.ones(th.shape); got['dark'] = np.full(th.shape, float(g in (0, 1))); [new.append({k_: v_.reshape((-1,) + v_.shape[2:]) for k_, v_ in got.items()})]; i_, j_ = np.mgrid[:len(h) - 1, :c]; q0 = (i_ * (c + 1) + j_).ravel() + cnt; flip = ((i_ + j_) % 2 == 1).ravel(); n1 = c + 1
                Tn.append(np.where(flip[:, None], np.c_[q0, q0 + 1, q0 + n1], np.c_[q0, q0 + 1, q0 + n1 + 1])); Tn.append(np.where(flip[:, None], np.c_[q0 + 1, q0 + n1 + 1, q0 + n1], np.c_[q0, q0 + n1 + 1, q0 + n1])); cnt += th.size
    k0 = len(old['p']); old['W_'] = np.zeros(k0); old['dark'] = (old['p'][:, 1] < lo).astype(float); A_ = {k: np.concatenate([old[k]] + [x[k] for x in new]) for k in new[0]}; t_ = np.concatenate([np.arange(k0).reshape(-1, 3)] + [x + k0 for x in Tn])
    # where it lies now
    p = A_['p']; th, h = np.arctan2(p[:, 0], p[:, 2]), p[:, 1]; w = np.maximum(at(WW, th, h), A_['W_']); rad = np.where(A_['W_'] > 0, at(E0, th, h), np.hypot(p[:, 0], p[:, 2])); R1 = rad * (1 - w) + at(RR, th, h) * w; q = np.stack([np.sin(th) * R1, h, np.cos(th) * R1], -1)
    er = np.stack([np.sin(th), 0 * th, np.cos(th)], -1); et = np.stack([np.cos(th), 0 * th, -np.sin(th)], -1); nn = er - et * (at(gt_, th, h) / np.maximum(R1, .2))[:, None] - np.array([0, 1., 0]) * at(gh_, th, h)[:, None]; nn = unit(unit(A_['n']) * (1 - w[:, None]) + unit(nn) * w[:, None])
    ao = A_['ao'] * (1 - w) + at(EA, th, h) * w; ao *= 1 - .16 * w * np.exp(-np.maximum(lo - h, 0) / .012) * A_['dark']; wb = A_['W']; o = np.argsort(-wb, 1)[:, :4]; wb = np.take_along_axis(wb, o, 1); wb /= wb.sum(1, keepdims=True); o = np.where(wb > 1e-4, o, 0); nk = len(q)
    N = dict(p=q, n=nn, st=A_['st'], r=A_['r'], ao=ao, c=A_['c'], b=o, w=wb, m=np.full(nk, D['m'][big[0]]), coat=np.full(nk, D['coat'][big[0]]), fur=np.zeros(nk)); N.update({k: np.zeros(nk, bool) for k in s.lay})
    # the last hair's breadth between the old cloth and the new, both at the same height
    for v in (h0_, h9):
        is_new = np.arange(nk) >= k0; on = np.abs(h - v) < 2e-5; loops = []
        for who in (False, True):
            c = np.flatnonzero(on & (is_new == who)); o = c[np.argsort(th[c])]; keep = np.r_[True, np.diff(th[o]) > 1e-4]; loops.append(o[keep])
        a, b = loops; i = j = 0; z_ = []; ta, tb = np.r_[th[a], th[a[0]] + 2 * np.pi], np.r_[th[b], th[b[0]] + 2 * np.pi]
        while i < len(a) or j < len(b):
            if j >= len(b) or (i < len(a) and ta[i + 1] <= tb[j + 1]): z_.append((a[i], a[(i + 1) % len(a)], b[j % len(b)])); i += 1
            else: z_.append((a[i % len(a)], b[(j + 1) % len(b)], b[j])); j += 1
        t_ = np.r_[t_, np.array(z_)]
    fc = np.cross(q[t_[:, 1]] - q[t_[:, 0]], q[t_[:, 2]] - q[t_[:, 0]]); t_ = np.where(((fc * er[t_[:, 0]]).sum(1) < 0)[:, None] & (t_.max(1) >= k0)[:, None], t_[:, ::-1], t_)
    key = np.c_[np.round(N['p'] * 32767 / 4), np.round(N['st'] / 3), np.round(N['r'] / 6), np.round(N['n'] * 12)].astype(int); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); o_ = s.add({k: N[k][first] for k in D}); t_ = inv[t_] + o_; t_ = t_[(t_[:, 0] != t_[:, 1]) & (t_[:, 1] != t_[:, 2]) & (t_[:, 0] != t_[:, 2])]
    # what was sewn on it goes with it, and the shirt stays under it
    P1 = s.D['p']; th1, r1 = np.arctan2(P[:, 0], P[:, 2]), np.hypot(P[:, 0], P[:, 2]); arms = (D['w'][:n0] * np.isin(D['b'][:n0], (4, 5, 6, 7, 8, 9))).sum(1) > .3; old, new = at(E0, th1, P[:, 1]), at(E0 * (1 - W) + RR * W, th1, P[:, 1]); zone = ~mine & ~arms & (P[:, 1] > .64) & (P[:, 1] < 1.47); on = zone & (np.abs(r1 - old) < .045); shirt = D['coat'][:n0] < D['coat'][big[0]]; moved = np.where(on & ~shirt, new - old, 0); under = on & shirt & (r1 > new - .016) & (r1 < new + .04) & (P[:, 1] < 1.40); moved[under] = (new - .016 - r1)[under]
    P1[:n0] += np.c_[np.sin(th1), 0 * th1, np.cos(th1)] * moved[:, None]; s.T = np.r_[rest, t_]; used = np.zeros(len(P1), bool); used[s.T] = True; s.drop(~used)
    s.save(); J.pop('stud', None); J['waist'] = 1; import json; json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print(f'{n}: {n0} -> {len(s.D["p"])} corners | the belly moved up to {np.abs(R1 - rad)[w > .5].max():.3f}, {int(under.sum())} corners of the shirt went under, {int((on & ~shirt).sum())} sewn on it went along | {round(full / STITCH)} stitches round, {len(ups)} seams up and down')
if __name__ == '__main__':
    d = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, '..', 'game', '3d')
    for n in BAND if sys.argv[1] == 'all' else sys.argv[1].split(','): run(f'{d}/{n}.json', n)
