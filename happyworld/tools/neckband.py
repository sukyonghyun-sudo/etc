"""python tools/neckband.py band [folder] : the ribbed band round the neck of a jersey. It was as wide on the shoulders as on the chest, lay down flat on them and ran round the neck in scallops; now it is knitted anew,
so far down from the hole for the neck all the way round, its edge one even curve that lies on the jersey, a little plump. Once, after armhole.py."""
import os, sys, json, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); ARG = sys.argv[1:]; sys.argv = ['x', 'x', 'none']
from stud import *
from scipy.ndimage import gaussian_filter1d
WHO = {'band': dict(rib='ribs', cloth='sweater', wide=.108, thick=.017, mid=(0., .033))}
def turned(f, k):   # only the k broadest waves round a ring
    F = np.fft.rfft(f, axis=0); w = np.clip(k + 1.5 - np.arange(len(F)), 0, 1); return np.fft.irfft((F.T * w).T, len(f), axis=0)
def mixed(b1, w1, b2, w2, f):   # the bones of two places, shared
    b = np.concatenate([b1, b2], 1).astype(int); w = np.concatenate([w1 * (1 - f)[:, None], w2 * f[:, None]], 1); W = np.zeros((len(b), 24)); np.add.at(W, (np.arange(len(b))[:, None], b), w); o = np.argsort(-W, 1)[:, :4]; x = np.take_along_axis(W, o, 1); return o, x / x.sum(1, keepdims=True)
def knit(f, n):
    K = WHO[n]; s = Puppet(f); J, D, T = s.J, s.D, s.T; assert not J.get('neckband'), n + ' has it'; P = D['p']; rb, cl = s.names.index(K['rib']), s.names.index(K['cloth']); mid = np.array([K['mid'][0], 0, K['mid'][1]])
    v = np.flatnonzero((D['m'] == rb) & (P[:, 1] > 2.) & (np.abs(P[:, 0]) < .7)); cx, ci = np.unique(D['r'][v, 0], return_inverse=True); ry, ri = np.unique(D['r'][v, 1], return_inverse=True); nc, nr = len(cx), len(ry); G = np.full((nc, nr), -1); G[ci, ri] = v; assert (G >= 0).all()
    y = ry / 32767 * 4; top = np.flatnonzero((y > .02) | ((y > -.02) & (y < -.01))); low = np.array([k for k in range(nr) if k not in top]); low = low[np.argsort(y[low])]; A = G[:, np.argmin(np.abs(y - .023))]; A2 = G[:, np.argmin(np.abs(y - .042))]   # low: the face that shows, from the edge up; top: the fold and what is inside
    if np.linalg.norm(P[G[0, 0]] - P[G[-1, 0]]) < .004: nc -= 1   # the first column is there twice
    G0 = G.copy(); G = G[:nc]; A, A2 = A[:nc], A2[:nc]; q = P[A] - mid; an = np.unwrap(np.arctan2(q[:, 0], q[:, 2])); out = np.stack([np.sin(an), 0 * an, np.cos(an)], 1); up = np.array([0., 1, 0])
    # the jersey in every one of these planes, from the hole for the neck outwards
    tc = T[(D['m'][T] == cl).all(1)]; tc = tc[(np.hypot(P[tc][:, :, 0], P[tc][:, :, 2] - mid[2]) < .75).any(1) & (P[tc][:, :, 1] > 2.05).all(1)]
    u = np.unique(tc); ue = np.unique(np.sort(np.r_[tc[:, :2], tc[:, 1:], tc[:, [0, 2]]], 1), axis=0); wd = np.unique(np.round(P[u] * 8191).astype(int), axis=0, return_inverse=True)[1].ravel(); N_ = wd.max() + 1; ix = np.full(len(P), -1); ix[u] = wd; e = ix[ue]; e = e[e[:, 0] != e[:, 1]]; X = np.zeros((N_, 3)); cnt = np.zeros(N_); np.add.at(X, wd, P[u]); np.add.at(cnt, wd, 1); X /= cnt[:, None]; lap = lambda x: (lambda s_, c_: (np.add.at(s_, e[:, 0], x[e[:, 1]]), np.add.at(s_, e[:, 1], x[e[:, 0]]), np.add.at(c_, e.ravel(), 1), s_ / np.maximum(c_, 1).reshape(-1, *[1] * (x.ndim - 1)))[-1])(np.zeros_like(x), np.zeros(N_))
    was = P[G[:, low[0]]].copy(); do = cKDTree(was).query(X)[0]; near = ss(.075, .03, do)[:, None]; X0 = X.copy(); P0, T0 = P.copy(), tree(P, tc); ec, ek = np.unique(np.sort(np.c_[ix[np.r_[tc[:, :2], tc[:, 1:], tc[:, [0, 2]]]]], 1), axis=0, return_counts=True); near[np.unique(ec[ek == 1])] = 0   # no dent of an edge that will not be there any more
    for _ in range(14): X = X + (lap(X) - X) * .5 * near
    P[u] = X[wd]
    TC = tree(P, tc); E = np.zeros((nc, 2)); NE = np.zeros((nc, 2)); rim = np.zeros((nc, 2))
    for i in range(nc):
        r0 = np.hypot(*(P[A[i]] - mid)[[0, 2]]); pts = []
        for h in np.linspace(.0, 2.35, 110):   # from over the shoulder round to below the chin
            d = -(out[i] * np.sin(h) + up * np.cos(h)); o = mid + out[i] * (r0 - .02) + up * 2.44 - d * .6; x = TC.ray_cast(V(o), V(d), .9)
            if x[0] is not None:
                z = np.array(x[0]); z = np.array([(z - mid) @ out[i], z[1]])
                if pts and np.linalg.norm(z - pts[-1]) > .07: break
                pts.append(z)
        z = np.array(pts); z = gaussian_filter1d(z, 2, axis=0, mode='nearest'); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(z, axis=0), axis=1))]; k0 = np.argmax(z[:, 1] - .9 * z[:, 0]); at = l[k0]; rim[i] = z[k0]; w = at + K['wide']; E[i] = [np.interp(w, l, z[:, j]) for j in (0, 1)]; e1, e0 = [np.array([np.interp(w + t, l, z[:, j]) for j in (0, 1)]) for t in (.02, -.02)]; t = e1 - e0; NE[i] = [-t[1], t[0]] / np.linalg.norm(t) if l[-1] > w + .01 else [np.nan, np.nan]
    bad = np.isnan(NE[:, 0]); i_ = np.arange(nc)
    for j in (0, 1): NE[bad, j], E[bad, j] = np.interp(i_[bad], i_[~bad], NE[~bad, j]), np.interp(i_[bad], i_[~bad], E[~bad, j])   # where the jersey could not be followed so far
    r_old = np.stack([((was - mid) * out).sum(1), was[:, 1]], 1); bump = lambda c: np.abs(c - turned(c, 3)).max(0); E1 = turned(E, 3); NE = unit(turned(NE, 4)); NE *= np.sign(NE[:, 1:2] + NE[:, :1]); tau = np.stack([NE[:, 1], -NE[:, 0]], 1)
    flat = lambda c: mid + out * c[:, :1] + up * c[:, 1:]
    for _ in range(3):   # the jersey is sewn to the band: it comes up, or goes down, to where the band ends
        lies = np.array([np.array(TC.find_nearest(V(x))[0]) for x in flat(E1)]); E2 = np.stack([((lies - mid) * out).sum(1), lies[:, 1]], 1); gap = ((E1 - E2) * NE).sum(1); en = cKDTree(flat(E1)); dn, j = en.query(X); X = X + (out * NE[:, :1] + up * NE[:, 1:])[j] * (gaussian_filter1d(gap, 2, mode='wrap')[j] * np.exp(-(dn / .050) ** 2))[:, None]; P[u] = X[wd]; TC = tree(P, tc)
    th = K['thick']
    a2 = lambda i: np.stack([((P[i] - mid) * out).sum(1), P[i][:, 1]], 1); a, b = a2(A), a2(A2); ta = unit(turned(unit(a - b), 6)); S = np.zeros((nc, len(low), 2)); S[:, 0] = E1 - NE * .003 - tau * .004; S[:, 1] = E1 + NE * th * .50 + tau * .0035; S[:, 2] = E1 + NE * th - tau * .0035; L = np.linalg.norm(a - S[:, 2], axis=1, keepdims=True); h = np.linspace(0, 1, 60)[:, None, None]; H = (1 - h) ** 3 * S[:, 2] + 3 * (1 - h) ** 2 * h * (S[:, 2] - tau * L * .36 + NE * .013) + 3 * (1 - h) * h ** 2 * (a + ta * L * .30) + h ** 3 * a
    sway = lambda c: np.interp(np.arctan2(c[:, 0] - mid[0], c[:, 2] - mid[2]), np.sort(ang0), np.argsort(ang0).astype(float)); ang0 = np.arctan2(q[:, 0], q[:, 2]); hj = np.round(sway(X)).astype(int) % nc; XP = np.stack([((X - mid) * out[hj]).sum(1), X[:, 1]], 1); HJ = H[:, hj]; dH = np.linalg.norm(HJ - XP[None], axis=2); hi = dH.argmin(0); tH = np.gradient(H, axis=0); nH = unit(np.stack([-tH[..., 1], tH[..., 0]], -1)); nH *= np.sign((nH * NE[None]).sum(-1, keepdims=True))
    nn_ = nH[hi, hj]; sd = ((XP - HJ[hi, np.arange(len(XP))]) * nn_).sum(1); under = (hi > 2) & (dH.min(0) < .07); sink = np.where(under, np.clip(sd + .012, 0, .06), 0); X = X - (out[hj] * nn_[:, :1] + up * nn_[:, 1:]) * sink[:, None]; P[u] = X[wd]; TC = tree(P, tc)   # what it hides of the jersey keeps clear of it
    arc = np.concatenate([np.zeros((1, nc)), np.cumsum(np.linalg.norm(np.diff(H, axis=0), axis=2), 0)]); part = (y[low[3:]] - y[low[2]]) / (.023 - y[low[2]])
    for k, x in enumerate(part): S[:, 3 + k] = np.stack([[np.interp(x * arc[-1, i], arc[:, i], H[:, i, j]) for j in (0, 1)] for i in range(nc)])
    new = np.stack([flat(S[:, k]) for k in range(len(low))], 1); old = P[G[:, low]].copy(); D['p'][G[:, low]] = new; d = np.linalg.norm(np.diff(new, axis=1), axis=2); far = np.linalg.norm(P[A] - new[:, -1], axis=1); length = np.cumsum(np.c_[far, d[:, ::-1]], 1)[:, ::-1]; D['r'][G[:, low], 1] = np.round((.023 - length) / 4 * 32767)
    # it goes where the jersey goes at its edge, and where it went before at its fold
    b0, w0 = np.zeros((nc, 4), int), np.zeros((nc, 4))
    for i in range(nc):
        x = TC.find_nearest(V(flat(E1)[i])); t = tc[x[2]]; B = np.linalg.lstsq(np.r_[P[t].T, np.ones((1, 3))], np.r_[np.array(x[0]), 1], rcond=None)[0].clip(0, 1); B /= B.sum(); W = np.zeros(24); np.add.at(W, D['b'][t].astype(int).ravel(), (D['w'][t] * B[:, None]).ravel()); o = np.argsort(-W)[:4]; b0[i], w0[i] = o, W[o] / W[o].sum()
    for k in range(len(low)): i = G[:, low[k]]; fr = np.full(nc, float(np.clip(1 - k / (len(low) - 1), 0, 1))); D['b'][i], D['w'][i] = mixed(D['b'][A], D['w'][A], b0, w0, ss(0, .8, fr))
    # the jersey was moved, its stitches are not pulled along: every corner takes the place in the weave that it has come to
    gone_ = u[np.linalg.norm(P[u] - P0[u], axis=1) > .0015]; R0, S0 = D['r'].copy(), D['st'].copy()
    for i in gone_:
        x = T0.find_nearest(V(P[i])); t = tc[x[2]]; B = np.linalg.lstsq(np.r_[P0[t].T, np.ones((1, 3))], np.r_[np.array(x[0]), 1], rcond=None)[0].clip(0, 1); B /= B.sum()
        if np.ptp(R0[t, :2], 0).max() < 1200: D['r'][i, :2] = B @ R0[t, :2]; D['st'][i] = B @ S0[t]
    # no shade of the old edge on the cloth either, but that of the new one
    ao = np.zeros(N_); np.add.at(ao, wd, D['ao'][u].astype(float)); ao /= cnt; fl = lambda c: ((c - mid)[:, [0, 2]] ** 2).sum(1) ** .5; ang = lambda c: np.arctan2(c[:, 0] - mid[0], c[:, 2] - mid[2]); ed = np.argsort(ang(was)); oe = np.interp(ang(X), ang(was)[ed], ed * 0 + np.linalg.norm((was - mid) * [1, 0, 1], axis=1)[ed]); hide = ss(.062, .030, do); known = hide < .02; val = np.where(known, ao, np.median(ao[known])); 
    for _ in range(300): val = np.where(known, ao, lap(val))
    lower = ((X - flat(E1)[en.query(X)[1]]) * (tau[en.query(X)[1]][:, :1] * out[en.query(X)[1]] + tau[en.query(X)[1]][:, 1:] * up)).sum(1); ao2 = np.maximum(ao, ao * (1 - hide) + val * hide) * (1 - .42 * np.exp(-np.clip(lower, 0, None) / .016)); ao2 = np.where(lower < -.002, np.minimum(ao, ao2) * .8, ao2); D['ao'][u] = np.clip(ao2[wd], 20, 255)
    k = np.arange(len(low)); D['ao'][G[:, low]] = np.clip(np.array([120, 165, 222, 232, 236, 236, 234, 230, 226])[:len(low)][None], 0, 255)
    # what hangs on it goes with it
    sh = new - old; KO = cKDTree(old.reshape(-1, 3)); went = 0
    for p in s.parts(('thread', 'floss')):
        c = P[p].mean(0)
        if abs(c[0]) > .6 or c[1] < 2.2: continue
        d, i = KO.query(c)
        if d < .03: D['p'][p] += sh.reshape(-1, 3)[i]; went += 1
    if len(G0) > nc: a_, z_ = G0[0], G0[-1]; D['p'][z_], D['ao'][z_], D['b'][z_], D['w'][z_] = D['p'][a_], D['ao'][a_], D['b'][a_], D['w'][a_]; D['r'][z_, 1] = D['r'][a_, 1]
    for t in (T[np.isin(T, G0).all(1)], T[np.isin(T, u).all(1)]):   # which way it faces
        P = D['p']; i = np.unique(t); nn = np.zeros((len(P), 3)); fn = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); fn *= np.sign((fn * D['n'][t].sum(1)).sum(1, keepdims=True)); [np.add.at(nn, t[:, j], fn) for j in range(3)]; w_ = np.unique(np.round(P[i] * 8191).astype(int), axis=0, return_inverse=True)[1].ravel(); acc = np.zeros((w_.max() + 1, 3)); np.add.at(acc, w_, nn[i]); new_ = unit(acc[w_]); keep = (new_ * D['n'][i]).sum(1) > .2; near_ = (np.isin(i, G0) | (cKDTree(np.r_[was, flat(E1)]).query(P[i])[0] < .09)) & keep; D['n'][i[near_]] = new_[near_]
    had = J.get('stud'); s.save(); J['neckband'] = 1
    if not had: J.pop('stud', None)
    json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print(f'{n} | the edge of the band strayed up to {bump(r_old)[0]:.3f} out and {bump(r_old)[1]:.3f} up from an even curve, now {bump(E1)[0]:.3f} and {bump(E1)[1]:.3f}; it is {length[:, 0].min():.3f} to {length[:, 0].max():.3f} wide, the cloth round it moved up to {np.linalg.norm(X - X0, axis=1).max():.3f}, {went} threads went along', flush=True)
if __name__ == '__main__':
    d = ARG[1] if len(ARG) > 1 else os.path.join(HERE, '..', 'game', '3d')
    for n in WHO if ARG[0] == 'all' else ARG[0].split(','): knit(f'{d}/{n}.json', n)
