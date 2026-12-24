"""What was wrong with their clothes: python tools/dress.py game/3d [who ...]     once, after tools/heads.py.
Stripes are laid again so that they run straight and meet the sleeve in a clean seam; Lucy's collar is cut down to a child's size;
what is worn under a jacket hangs in folds, and stays under the jacket."""
import sys, json, base64, zlib
D, WHO = sys.argv[1], sys.argv[2:] or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu']; sys.argv = sys.argv[:1] + ['x']
from live import *
from pack import un as unz
from heads import load, pieces, z_
def seam(a, ix, on, B, torso, arm):
    """Cuts the triangles that lie half on the sleeve and half on the body, and gives each side its own stripes."""
    P = a['p'] / 32767 * 4; g = np.full(len(a), 9.); g[on] = B.t(P[on]) - B.a(P[on]); g = np.where(np.abs(g) < 1e-4, 1e-4, g); mine = on[ix].all(1); s = g[ix] > 0; mix = mine & (s.any(1) & ~s.all(1)); keep = ix[~mix]; new, tris = [], []; n0 = len(a); names = a.dtype.names
    for t in ix[mix]:
        k = [i for i in range(3) if (g[t] > 0).sum() == 1 and g[t[i]] > 0 or (g[t] > 0).sum() == 2 and g[t[i]] <= 0][0]; o, p, q = t[k], t[(k + 1) % 3], t[(k + 2) % 3]; r = []
        for v in (p, q):
            f = g[o] / (g[o] - g[v]); e = a[o].copy(); w = a[v]
            for c in names:
                if c in ('m', 'b', 'w'): continue
                e[c] = np.round(e[c].astype(float) * (1 - f) + w[c].astype(float) * f)
            r.append(e)
        i = n0 + len(new); new += [r[0], r[1], r[0].copy(), r[1].copy()]; side = g[o] > 0; tris += [(o, i, i + 1), (i + 2, p, q), (i + 2, q, i + 3)]; g = np.r_[g, [1 if side else -1] * 2, [-1 if side else 1] * 2]
    if new: a = np.concatenate([a, np.array(new, a.dtype)]); ix = np.concatenate([keep, np.array(tris)]); on = np.r_[on, np.ones(len(new), bool)]
    P = a['p'] / 32767 * 4; st = np.where(g > 0, arm(P), torso(P)); a['st'][on] = np.clip(np.round(st[on] / 8 * 32767), -32767, 32767); return a, ix, int(mix.sum())
def folds(a, ix, t, amp, tuck=0., seed=3, k=(6.5, 1.5, 6.5)):
    """Cloth that has been worn for years: long soft folds from the shoulders, a few across the belly; tuck: how far it draws back at the sides, under the jacket."""
    P = a['p'] / 32767 * 4; f = ix[t[ix].all(1)]; _, w = np.unique(a['p'], axis=0, return_inverse=True); w = w.ravel()
    def geo(P):
        N = np.zeros((w.max() + 1, 3)); c = np.cross(P[f[:, 1]] - P[f[:, 0]], P[f[:, 2]] - P[f[:, 0]])
        for j in range(3): np.add.at(N, w[f[:, j]], c)
        return norm(N[w])
    n0 = a['n'] / 127.; g0 = geo(P); sg = np.sign((g0 * n0)[t].sum(1).mean()); q = P[t]; hang = 1.55 * noise(q * V(*k), 1.0, seed) + .9 * noise((q + V(0, 0, 0)) @ np.array([[1, .55, 0], [0, 1, 0], [0, 0, 1]]) * V(4.2, 3.4, 4.2), 1.0, seed + 4) + .35 * noise(q * V(13, 4, 13), 1.0, seed + 9); hang = np.clip(hang, -1.4, 1.4) * ss(2.56, 2.36, q[:, 1]) * ss(.55, .85, q[:, 1]); d = amp * hang - tuck * ss(.13, .27, np.abs(q[:, 0])) * ss(2.5, 2.3, q[:, 1]); P[t] = q + n0[t] * d[:, None]; g1 = geo(P); n1 = norm(n0 + 1.5 * sg * (g1 - g0)); a['p'][t] = np.round(P[t] / 4 * 32767); a['n'][t] = np.round(n1[t] * 127); a['ao'][t] = u8(np.clip(a['ao'][t] / 255. * (1 + .30 * np.clip(hang, -1.2, .8)), 0, 1)); return a
for n in WHO:
    f = f'{D}/{n}.json'; J = json.load(open(f)); assert not J.get('dress'), 'dressed already'; a, ix = load(J); names = [m['name'] for m in J['mats']]; k = pieces(a, ix); size = np.bincount(k); P = a['p'] / 32767 * 4
    if n in ('band', 'nubi'):
        m = names.index(dict(band='sweater', nubi='stripes')[n]); on = (a['m'] == m) & (size[k] > 3000); B = Torso(pose('open', 'open'), WIDE.get(n, 1.0), lite=True); sh = lambda p, y: np.min([np.linalg.norm(p - V(s * .30, y, 0), axis=1) for s in (-1, 1)], 0)
        a, ix, c = seam(a, ix, on, B, *((lambda p: p[:, 1] / .40 + .22 - 2, lambda p: 3.9 - sh(p, 2.55) / .40 - .02) if n == 'band' else (lambda p: p[:, 1] / .27 - 4, lambda p: (2.2 - sh(p, 2.5)) / .27 - 4))); print(n, 'seams cut', c)
        if n == 'nubi': cr = [.72, .65, .53]; J['mats'][m]['bands'] = [[0, *cr], [.20, .56, .145, .055], [.30, *cr], [.53, .045, .150, .170], [.63, *cr], [.86, .52, .270, .040], [.95, *cr]]
    if n in ('bang', 'nugu', 'chuk'):
        on = np.isin(a['m'], [names.index(q) for q in dict(bang=('polo', 'tee'), nugu=('tee',), chuk=('plaid',))[n]]) & (size[k] > 1200); a = folds(a, ix, on, dict(bang=.022, nugu=.030, chuk=.016)[n], dict(bang=.016, nugu=.020, chuk=.012)[n], dict(bang=5, nugu=3, chuk=7)[n]); print(n, 'folds', int(on.sum()))
    if n == 'yeong':   # a small soft collar
        J['mats'][names.index('blouse')]['tint'] = [.80, .645, .485]
        col = [q for q in np.unique(k[a['m'] == names.index('blouse')]) if 500 < size[q] < 1000]; s = np.isin(k, col); from scipy.spatial import cKDTree; near = (a['m'] == names.index('blouse') + 1) & (cKDTree(P[s]).query(P)[0] < .04)   # and its stitches
        w = s | near; x, y, z = P[w].T; zc = np.median(P[s][:, 2]); r = np.hypot(x, z - zc); r0 = np.percentile(np.hypot(P[s][:, 0], P[s][:, 2] - zc), 12); top = np.percentile(P[s][:, 1], 85); print('collar r', r.min().round(2), r.max().round(2), 'y', y.min().round(2), y.max().round(2)); r2 = r0 + np.maximum(r - r0, 0) * .50 + np.minimum(r - r0, 0); q = r2 / np.maximum(r, 1e-6); P[w] = np.stack([x * q, top + (y - top) * .62 + .0, zc + (z - zc) * q], 1); a['p'][w] = np.round(P[w] / 4 * 32767)
    J.update(verts=len(a), tris=len(ix), v=z_(a.tobytes()), dress=True)
    J['i'] = z_(ix.astype('<u2' if len(a) < 65536 else '<u4').tobytes()); json.dump(J, open(f, 'w')); print(n, 'verts', len(a), 'tris', len(ix), flush=True)
