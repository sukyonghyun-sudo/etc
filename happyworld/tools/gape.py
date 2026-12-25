"""How far each of them can drop his jaw, and what is seen then. A hand puppet's mouth is a folded board on a hand: shut it is one line, open it is half the head, with a dark throat behind a dull red tongue.
usage: python tools/gape.py game/3d [who ...]      after tools/seam.py; then hulls.mjs, pack.py, weigh.py"""
import sys, json
WHO_ = sys.argv[2:]; sys.argv = sys.argv[:2]
from heads import *
from pack import tight
GAPE = dict(bang=1.40, band=1.50, nubi=1.30, chuk=1.50, yeong=1.45, nugu=1.60, oks=1.45, dani=1.50)
def cut(M, t, x0):
    """Cuts a skin along the plane x = x0, so that a line can be drawn there."""
    s = np.sign(np.where(np.abs(M[:, 0] - x0) < 2e-4, 0, M[:, 0] - x0)); M = list(M); new, out = {}, []
    def mid(i, j):
        k = (min(i, j), max(i, j))
        if k not in new: a, b = M[k[0]], M[k[1]]; u = (x0 - a[0]) / (b[0] - a[0]); q = a + (b - a) * u; q[0] = x0; new[k] = len(M); M.append(q)
        return new[k]
    for f in t:
        e = [s[f[k]] * s[f[(k + 1) % 3]] < 0 for k in range(3)]
        if not any(e): out.append(tuple(f)); continue
        if sum(e) == 1: k = e.index(True); i, j, o = f[k], f[(k + 1) % 3], f[(k + 2) % 3]; q = mid(i, j); out += [(i, q, o), (q, j, o)]; continue
        k = [k for k in range(3) if e[k] and e[(k + 2) % 3]][0]; o, i, j = f[k], f[(k + 1) % 3], f[(k + 2) % 3]; q, r = mid(o, i), mid(o, j); out += [(o, q, r), (q, i, j), (q, j, r)]
    return np.array(M), np.array(out)
def sew(J, a, ix, m):
    """The cleft in the tongue is a crease, stitched into the pad with a thread. It was a slot one could have lost a coin in. And the felt is a dusty pink, as in the photograph."""
    L = pieces(a, ix); k = np.bincount(L[(a['m'] == m) & (a['c'].max(1) > 60) & ((a['b'] == 3) & (a['w'] > 60)).any(1)]).argmax(); s = L == k; own = s[ix[:, 0]]; to = np.cumsum(s) - 1; t = to[ix[own]]; f = lambda k, d: a[k][s].astype(float) / d
    M = np.concatenate([f('p', 32767 / 4), f('r', 32767 / 4), (f('c', 255)) ** 2, f('ao', 255)[:, None], f('n', 127)], 1); x, z = np.abs(M[:, 0]), M[:, 2]; tw = x.max(); zc = np.median(z[x > .96 * tw]); zr, zl = zc - z.min(), z.max() - zc; c = .485 * tw; u = np.clip(x / c, 0, 1)
    B, B1 = np.sqrt(np.clip(1 - ((x - c) / (.515 * tw)) ** 2, .05, 1)), 1 - .36 * (1 - u) ** 1.4; back = (z < zc) & (x < c); dz = np.where(back, (z - zc) * (B1 / B - 1), 0); M[:, 2] += dz; M[:, 5] += dz
    for x0 in (-.024, -.007, 0., .007, .024): M, t = cut(M, t, x0)
    x, y, z = np.abs(M[:, 0]), M[:, 1].copy(), M[:, 2]; u = np.clip(x / c, 0, 1); up = M[:, 11]; rel = np.where(z < zc, zc + (z - zc) / (1 - .36 * (1 - u) ** 1.4), z); top = (up > .35) & (x > .30 * tw) & (x < .66 * tw); o = np.argsort(rel[top]); e = np.linspace(rel[top].min(), rel[top].max(), 14); h = np.array([[np.mean(v[top][np.abs(rel[top] - q) < (e[1] - e[0]) * .9]) for q in e] for v in (y, M[:, 6], M[:, 7], M[:, 8])])
    w = ss(.0, .40, up) * (1 - ss(.22 * tw, .36 * tw, x)); fade = 1 - ss(zc + .30 * zl, zc + .74 * zl, z); at = lambda i: np.interp(rel, e, h[i]); line = np.exp(-(x / .0075) ** 2) * fade; y1 = at(0) - .010 * np.exp(-(x / .030) ** 2) * fade - .016 * line; M[:, 1] = y + (y1 - y) * w; M[:, 4] += M[:, 1] - y
    for i in range(3): M[:, 6 + i] += (at(1 + i) - M[:, 6 + i]) * w
    M[:, 6:9] = np.clip(M[:, 6:9] * V(.90, 1.73, 1.86) * (1 - .52 * line * w)[:, None], 0, 1); P = M[:, :3]; fn = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); _, j = np.unique(np.round(P, 5), axis=0, return_inverse=True); j = j.ravel(); N = np.zeros((j.max() + 1, 3))
    for k in range(3): np.add.at(N, j[t[:, k]], fn)
    N = norm(N[j] + 1e-12); q = np.repeat(a[s][:1], len(M)); q['p'], q['r'] = np.round(M[:, :3] / 4 * 32767), np.round(M[:, 3:6] / 4 * 32767); q['c'], q['ao'], q['n'] = np.round(np.sqrt(M[:, 6:9]) * 255), np.round(M[:, 9] * 255), np.round(N * 127)
    n_ = np.cumsum(~s) - 1; fz = (np.arange(len(ix)) < J['fur'] // 3)[~own]; ix = np.concatenate([n_[ix[~own]], t + int((~s).sum())]); a = np.concatenate([a[~s], q]); wide = len(a) >= 65536; J['fur'] = int(fz.sum()) * 3; J['verts'], J['tris'] = len(a), len(ix); J['i'] = tight(ix.astype('<u4' if wide else '<u2').tobytes(), 'i', 4 if wide else 2); J['v'] = tight(a.tobytes(), 'v', 32); J['tongue'] = 2; return int(s.sum()), len(q)
for n in WHO_ or GAPE:
    J = json.load(open(f'{D}/{n}.json')); J['gape'] = GAPE[n]
    if not J.get('tongue'):
        a, ix = load(J); m = [i for i, q in enumerate(J['mats']) if q['name'] == 'mouth'][0]; jaw = ((a['b'] == 3) * (a['w'] > 60)).any(1); q = (a['m'] == m) & jaw; z = a['p'][q][:, 2] / 32767 * 4; u = np.clip((z - z.min()) / (z.max() - z.min()), 0, 1); u = u * u * (3 - 2 * u)
        k = (.42 + .58 * u)[:, None] * np.array([.62, .33, .36]); a['c'][q] = np.clip(np.round(a['c'][q] * np.sqrt(k)), 0, 255); J['v'] = tight(a.tobytes(), 'v', 32); J['tongue'] = 1; print(n, 'tongue', int(q.sum()), 'z', z.min().round(2), z.max().round(2))
    if J['tongue'] < 2: a, ix = load(J); print(n, 'tongue sewn', *sew(J, a, ix, [i for i, q in enumerate(J['mats']) if q['name'] == 'mouth'][0]))
    json.dump(J, open(f'{D}/{n}.json', 'w'), separators=(',', ':'))
