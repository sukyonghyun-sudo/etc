"""What the photograph said about the finished faces. Brows are thick pieces of felt with blunt ends, set well above the eyes and raised at the nose; the lids of the old man hang over half his eyes; and the pinprick below each ear, where the hollow of the mouth came through the cheek, is closed.
usage: python tools/brows.py game/3d [who ...]      after gape.py, once; then the hair again (wig.py also lays the wool on the brows), hulls.mjs, pack.py, weigh.py"""
import sys, json
D_, WHO_ = sys.argv[1], sys.argv[2:] or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu', 'dani', 'oks']; sys.argv = ['x', D_]
from heads import *
# how far the inner end is raised (degrees), length, thickness, height above the middle of the eye, how far out, how much it is bent: all but the first in halves of an eye, measured in the photograph with the tilt of the head taken out
FELT = dict(bang=(19.5, 1.85, .39, 1.50, .15, .10), band=(27, 2.05, .49, 1.56, .20, .13), nubi=(23, 1.62, .35, 1.78, .20, .10), yeong=(23, 1.85, .33, 1.80, .20, .12), nugu=(21, 2.10, .51, 1.66, .20, .08), dani=(26, 1.95, .43, 1.60, .20, .08), oks=(13, 1.75, .28, 1.74, .20, .16)); SMALL = .93   # the eyes of the photograph are a little smaller than ours
LID = dict(chuk=(.06, -.20))   # how far down it hangs (1 = a sliver, 0 = half shut), and how much lower on the outside
DYE = dict(nugu=(1.10, 1.13, 1.18)); NOSE = dict(bang=(.468, .078, .034), nubi=(.430, .084, .010), yeong=(.840, .190, .180), band=(.222, .116, .278))   # skin: so much more of it; nose: as it is dyed
def smooth_n(p, i):   # normals of a closed little thing whose seam is doubled
    _, w = np.unique(np.round(p, 5), axis=0, return_inverse=True); w = w.ravel(); f = np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]); N = np.zeros((w.max() + 1, 3)); [np.add.at(N, w[i[:, q]], f) for q in range(3)]; return norm(N[w] + 1e-12)
if __name__ == '__main__':
    for n in WHO_:
        H, C_, R, g = cutting(n); f = f'{D_}/{n}.json'; J = json.load(open(f)); assert not J.get('felt'), 'done already'
        a, ix = load(J); k = pieces(a, ix); P = a['p'] / 32767 * 4; fr = a['fur'] / 32767; hd = np.isin(a['b'][:, 0], (2, 3)); N0 = a['n'] / 127.; size = np.bincount(k); q16 = lambda x: np.clip(np.round(x / 4 * 32767), -32767, 32767).astype('<i2'); eye = [V(*e) for e in J['eye']]
        def put(j, p, N): a['p'][j] = q16(p); a['r'][j] = q16(p); a['n'][j] = np.round(N * 127)
        mine = lambda j: (lambda s: np.searchsorted(j, ix[s]))(np.isin(ix, j).all(1))
        skin = hd & (a['m'] == 0) & np.isin(k, np.flatnonzero(size > 5000)); done = []
        # brows
        for q in np.flatnonzero(size == 434):
            j = np.flatnonzero(k == q); m = P[j].mean(0)
            if n not in FELT or not hd[j[0]] or a['m'][j[0]] != 0 or m[2] < .3 or m[1] < eye[0][1] + .08: continue
            deg, ln, th, up, out, bend = FELT[n]; sd = np.sign(m[0]); e = eye[0 if sd < 0 else 1]; r = e[3] * SMALL; c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg)); ax, u2 = V(sd * c, -s, 0), V(sd * s, c, 0); hl, ht = ln * r / 2, th * r / 2; u = np.sin(np.linspace(-np.pi / 2, np.pi / 2, 31)); s_ = u * hl
            Q = V(e[0] + sd * out * r, e[1] + up * r, 0) + np.outer(s_, ax) + np.outer(bend * r * (.6 - u * u), u2); Q[:, 2] = [H.front(x, y) for x, y in Q[:, :2]]; M = norm(grad(H.shell, Q)); T = norm(np.gradient(Q, axis=0)); A1 = norm(np.cross(M, T)); A1 = A1 * np.sign(A1[:, 1:2]); cap_ = np.clip((np.abs(s_) - (hl - ht * .85)) / (ht * .85), 0, 1); t = ht * np.sqrt(np.clip(1 - cap_ ** 2.3, 0, 1)) * (1 - .20 * ss(-.2, 1, u)) * (1 + .05 * np.sin(u * 6 + sd)) + .0004
            i = mine(j)
            for turn in (1, -1):
                an = turn * np.linspace(0, 2 * np.pi, 14)[None, :, None]; p = (Q + M * (.004 + .34 * t)[:, None])[:, None] + (A1[:, None] * np.cos(an) + M[:, None] * np.sin(an) * .78) * t[:, None, None]; p = p.reshape(-1, 3); N = smooth_n(p, i); mid = np.repeat(Q, 14, 0)
                if (N * (p - mid)).sum() > 0: break
            p = p + N * (.0028 * noise(p, 17, 6))[:, None]; h = np.clip(((p - mid) * np.repeat(M, 14, 0)).sum(1) / np.maximum(np.repeat(t, 14), 1e-3), 0, 1); was = P[j].copy(); put(j, p, N); a['ao'][j] = np.clip(np.percentile(a['ao'][j], 85) * (.50 + .50 * h ** .7), 0, 255).astype('u1'); done.append((was, p))
        if done:   # the old ones no longer shade the forehead, the new ones do
            sk = np.flatnonzero(skin & (P[:, 2] > .2) & (P[:, 1] > eye[0][1])); d0, d1 = (cKDTree(np.concatenate([q[w] for q in done])).query(P[sk])[0] for w in (0, 1)); far = d0 > .07; lit = a['ao'][sk][far][cKDTree(P[sk][far]).query(P[sk], 8)[1]].mean(1); x = a['ao'][sk] + (np.maximum(lit, a['ao'][sk]) - a['ao'][sk]) * ss(.07, .03, d0); a['ao'][sk] = np.clip(x * (1 - .34 * ss(.040, .0, d1)), 0, 255).astype('u1')
        # lids: the same cap of velour as heads.py makes, pulled further down
        for q in np.flatnonzero(size == 533) if n in LID else []:
            j = np.flatnonzero(k == q); m = P[j].mean(0)
            if not hd[j[0]] or a['m'][j[0]] != 0 or m[2] < .3: continue
            e = [e for e in eyes(H, g) if e['sd'] == np.sign(m[0])][0]; sd, r, ry, dep = e['sd'], e['r'], e['ry'], e['dep']; cut, drop = LID[n]; off_ = V(*J['eye'][0 if sd < 0 else 1][:3]) - e['c']; w = 1.075; u = np.linspace(-1, 1, 41); tilt = drop * sd
            en = [next((x_ for x_ in np.linspace(.2, .995, 240) * r * w if ry * w * np.sqrt(1 - (x_ / (r * w)) ** 2) <= cut * ry + tilt * x_ * k_ + .0015), r * w * .995) for k_ in (-1, 1)]; X0 = np.where(u < 0, u * en[0], u * en[1]); ye = np.clip(cut * ry + tilt * X0, -ry * w, ry * w); lim = ry * w * np.sqrt(np.clip(1 - (X0 / (r * w)) ** 2, 0, 1)); ye = np.minimum(ye, lim * .995); surf_ = lambda x, y, s_: np.stack([x, y, dep * s_ * 1.03 * np.sqrt(np.clip(1 - (x / (r * s_)) ** 2 - (y / (ry * s_)) ** 2, 0, 1))], -1)
            rows = [surf_(X0 * .955, np.maximum(ye, -9) * .955 + .012, 1.01), surf_(X0 * .975, ye * .975 + .002, 1.035), surf_(X0 * .99, ye * .99 - .003, 1.06)] + [surf_(X0, ye + (lim - ye) * v, w + .012 * np.sin(np.pi * min(v * 3, 1))) for v in (.02, .08, .16, .26, .38, .52, .66, .80, .91, .98)]
            p = np.stack(rows).reshape(-1, 3) @ e['F'].T + e['c'] + off_; i = mine(j); N = smooth_n(p, i); s = np.sign((N * N0[j]).sum()); print('   lid moved', np.linalg.norm(p - P[j], axis=1).max().round(3), 'turned' if s < 0 else ''); put(j, p, N * s)
        # below the ears
        for sd in (-1, 1):
            z = skin & (P[:, 0] * sd > .56) & (P[:, 1] < -.14) & (P[:, 1] > -.60) & (P[:, 2] < .06) & (P[:, 2] > -.42); j = np.flatnonzero(z & (fr < .97)); ring = np.flatnonzero(z & (fr > .985))
            if not len(j): continue
            c = P[j].mean(0); ring = ring[(np.linalg.norm(P[ring] - c, axis=1) < .24) & (cKDTree(P[j]).query(P[ring])[0] > .03)]; j = np.flatnonzero(z & (cKDTree(P[ring]).query(P)[0] > 1e-6) & (np.linalg.norm(P - c, axis=1) < .16)); M = norm(N0[ring].mean(0)); X = norm(np.cross(V(0, 1, 0), M)); Y_ = np.cross(M, X); xy = lambda p: ((p - c) @ X, (p - c) @ Y_); base = lambda x, y: np.stack([np.ones_like(x), x, y, x * x, x * y, y * y], 1); co = np.linalg.lstsq(base(*xy(P[ring])), (P[ring] - c) @ M, rcond=None)[0]; x, y = xy(P[j]); h = base(x, y) @ co; dent = h - (P[j] - c) @ M
            p = c + np.outer(x, X) + np.outer(y, Y_) + np.outer(h, M); N = norm(M - np.outer(co[1] + 2 * co[3] * x + co[4] * y, X) - np.outer(co[2] + co[4] * x + 2 * co[5] * y, Y_)); print('   below the ear', len(j), 'points, deepest', dent.max().round(3)); put(j, p, N); a['fur'][j] = 32767; a['ao'][j] = np.median(a['ao'][ring]); a['st'][j] = 0
        for q in np.flatnonzero((size > 400) & (size < 760)) if n in NOSE else []:
            j = np.flatnonzero(k == q); m = P[j].mean(0)
            if hd[j[0]] and a['m'][j[0]] == 0 and abs(m[0]) < .06 and m[2] > .68 and np.median(fr[j]) > .95: c = (a['c'][j] / 255.) ** 2; a['c'][j] = u8(np.sqrt(np.clip(c / np.median(c, 0) * V(*NOSE[n]), 0, 1))); print('   nose', len(j))
        if n in DYE:
            c = (a['c'] / 255.) ** 2; me = np.median(c[skin & (fr > .9)], 0); on = (a['m'] == 0) & (np.linalg.norm(norm(c + 1e-6) - norm(me), axis=1) < .16); a['c'][on] = u8(np.sqrt(np.clip(c[on] * V(*DYE[n]), 0, 1))); print('   dyed', int(on.sum()))
        [m.update(tint=[.59, .48, .47], scale=2.0, bump=.010) for m in J['mats'] if m['name'] == 'tweed']   # the cap: tools/weave.py tweed
        J.update(v=z_(a.tobytes()), felt=1); json.dump(J, open(f, 'w')); print(n, 'brows', len(done), flush=True)
